import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import { CreateAdminUserBody, UpdateAdminUserBody } from "@workspace/api-zod";
import { hashPassword } from "../lib/password";

const router = Router();

function publicUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    role: u.role,
    position: u.position ?? null,
    goalType: u.goalType ?? null,
    goalText: u.goalText ?? null,
  };
}

router.post("/admin/users", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateAdminUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }
  const username = parsed.data.username.toLowerCase().trim();
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing) {
    res.status(409).json({ error: "Ese nombre de usuario ya está en uso." });
    return;
  }
  const passwordHash = await hashPassword(parsed.data.password);
  try {
    const [created] = await db
      .insert(usersTable)
      .values({
        username,
        name: parsed.data.name.trim(),
        passwordHash,
        role: parsed.data.role ?? "staff",
        position: parsed.data.position?.trim() || null,
        goalType: parsed.data.goalType?.trim() || null,
        goalText: parsed.data.goalText?.trim() || null,
      })
      .returning();
    res.status(201).json(publicUser(created));
  } catch (err) {
    // Race: another request inserted the same username between our check and
    // insert. Postgres unique_violation = 23505. Drizzle wraps the original
    // error; check both top-level and .cause.
    const code = (err as { code?: string })?.code
      ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      res.status(409).json({ error: "Ese nombre de usuario ya está en uso." });
      return;
    }
    throw err;
  }
});

router.patch("/admin/users/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsed = UpdateAdminUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const update: Partial<typeof usersTable.$inferInsert> = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) update.name = parsed.data.name.trim();
  if (parsed.data.role !== undefined) update.role = parsed.data.role;
  if (parsed.data.position !== undefined) update.position = parsed.data.position.trim() || null;
  if (parsed.data.goalType !== undefined) update.goalType = parsed.data.goalType.trim() || null;
  if (parsed.data.goalText !== undefined) update.goalText = parsed.data.goalText.trim() || null;
  if (parsed.data.password) update.passwordHash = await hashPassword(parsed.data.password);

  // Don't allow demoting the last remaining admin to keep the system usable.
  if (parsed.data.role === "staff" && existing.role === "admin") {
    const admins = await db.select().from(usersTable).where(eq(usersTable.role, "admin"));
    if (admins.length <= 1) {
      res.status(400).json({ error: "No puedes quitar el último administrador." });
      return;
    }
  }

  const [updated] = await db.update(usersTable).set(update).where(eq(usersTable.id, id)).returning();
  res.json(publicUser(updated));
});

router.delete("/admin/users/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  if (id === req.user!.id) {
    res.status(400).json({ error: "No puedes eliminar tu propio usuario." });
    return;
  }
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (existing.role === "admin") {
    const admins = await db.select().from(usersTable).where(eq(usersTable.role, "admin"));
    if (admins.length <= 1) {
      res.status(400).json({ error: "No puedes eliminar al último administrador." });
      return;
    }
  }
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.json({ ok: true });
});

export default router;
