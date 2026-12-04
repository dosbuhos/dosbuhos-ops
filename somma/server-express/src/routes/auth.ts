import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { LoginBody, SignupBody, UpdateMeBody, ChangeMyPasswordBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { hashPassword, verifyPassword } from "../lib/password";
import { signSession } from "../lib/jwt";
import { env } from "../lib/env";
import { getInviteCode, codesMatch } from "../lib/invite";

const router = Router();

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.isProduction,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function publicUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    position: user.position ?? null,
    goalType: user.goalType ?? null,
    goalText: user.goalText ?? null,
  };
}

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { username, password } = parsed.data;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase().trim()));

  if (!user) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  const result = await verifyPassword(password, user.passwordHash);
  if (!result.matched) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  // Auto-upgrade legacy SHA256 hashes to bcrypt on successful login.
  if (result.needsRehash) {
    try {
      const newHash = await hashPassword(password);
      await db
        .update(usersTable)
        .set({ passwordHash: newHash, updatedAt: new Date() })
        .where(eq(usersTable.id, user.id));
    } catch (err) {
      req.log?.warn({ err }, "Failed to upgrade legacy password hash");
    }
  }

  const token = signSession({ userId: user.id, role: user.role });
  res.cookie("token", token, COOKIE_OPTS);
  res.json({ user: publicUser(user), token });
});

router.post("/auth/signup", async (req, res): Promise<void> => {
  const parsed = SignupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }

  // Gate self-signup behind the shared team invite code.
  const currentInvite = await getInviteCode();
  if (!codesMatch(parsed.data.inviteCode, currentInvite)) {
    res.status(403).json({ error: "Código de invitación inválido." });
    return;
  }

  const username = parsed.data.username.toLowerCase().trim();
  const name = parsed.data.name.trim();
  const position = parsed.data.position?.trim() || null;
  const goalType = parsed.data.goalType?.trim() || null;
  const goalText = parsed.data.goalText?.trim() || null;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing) {
    res.status(409).json({ error: "Ese usuario ya existe. Elige otro nombre de usuario." });
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);

  let created: typeof usersTable.$inferSelect;
  try {
    [created] = await db
      .insert(usersTable)
      .values({
        username,
        name,
        passwordHash,
        role: "staff",
        position,
        goalType,
        goalText,
      })
      .returning();
  } catch (err) {
    // Race: concurrent signup with same username. Postgres unique_violation.
    // Drizzle wraps the original error; check both top-level and .cause.
    const code = (err as { code?: string })?.code
      ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      res.status(409).json({ error: "Ese usuario ya existe. Elige otro nombre de usuario." });
      return;
    }
    throw err;
  }

  const token = signSession({ userId: created.id, role: created.role });
  res.cookie("token", token, COOKIE_OPTS);
  res.status(201).json({ user: publicUser(created), token });
});

router.post("/auth/logout", (_req, res): void => {
  res.clearCookie("token");
  res.json({ ok: true });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json(publicUser(user));
});

router.patch("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) {
    const name = parsed.data.name.trim();
    if (!name) {
      res.status(400).json({ error: "El nombre no puede estar vacío." });
      return;
    }
    updates.name = name;
  }
  if (parsed.data.username !== undefined) {
    const username = parsed.data.username.toLowerCase().trim();
    if (username.length < 3) {
      res.status(400).json({ error: "El usuario debe tener al menos 3 caracteres." });
      return;
    }
    updates.username = username;
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Nada que actualizar." });
    return;
  }

  let updated: typeof usersTable.$inferSelect | undefined;
  try {
    [updated] = await db
      .update(usersTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(usersTable.id, req.user!.id))
      .returning();
  } catch (err) {
    const code = (err as { code?: string })?.code
      ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      res.status(409).json({ error: "Ese usuario ya existe. Elige otro nombre de usuario." });
      return;
    }
    throw err;
  }

  if (!updated) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json(publicUser(updated));
});

router.post("/auth/me/password", requireAuth, async (req, res): Promise<void> => {
  const parsed = ChangeMyPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  const result = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!result.matched) {
    res.status(403).json({ error: "La contraseña actual es incorrecta." });
    return;
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  await db
    .update(usersTable)
    .set({ passwordHash: newHash, updatedAt: new Date() })
    .where(eq(usersTable.id, user.id));

  res.json({ ok: true });
});

export default router;
