import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import { db, usersTable, quizScoresTable, activityLogTable, practicalSessionsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { VerifyPracticalSessionBody, RejectPracticalSessionBody } from "@workspace/api-zod";
import { getUserProgress, ALL_PRACTICAL_SESSION_IDS } from "./progress";
import { getInviteCode, rotateInviteCode } from "../lib/invite";

const router = Router();

router.get("/admin/users", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);

  const staffProgress = await Promise.all(
    users
      .filter(u => u.role === "staff")
      .map(async (user) => {
        const progress = await getUserProgress(user.id);

        const lastActivity = await db
          .select()
          .from(activityLogTable)
          .where(eq(activityLogTable.userId, user.id))
          .orderBy(desc(activityLogTable.createdAt))
          .limit(1);

        const quizScores = await db
          .select()
          .from(quizScoresTable)
          .where(eq(quizScoresTable.userId, user.id));

        const weakAreas: string[] = [];
        for (const [quizId, score] of Object.entries(progress.quizScores)) {
          if (typeof score === "number" && score < 70) {
            weakAreas.push(quizId);
          }
        }

        return {
          user: { id: user.id, username: user.username, name: user.name, role: user.role },
          wine: progress.wine,
          service: progress.service,
          lastActivity: lastActivity[0]?.createdAt?.toISOString() ?? null,
          createdAt: user.createdAt?.toISOString() ?? null,
          weakAreas,
          quizScores: progress.quizScores,
          practicalSessions: progress.practicalSessions,
          pendingPracticalSessions: progress.pendingPracticalSessions,
          flashcardCount: progress.flashcardCount,
        };
      }),
  );

  res.json(staffProgress);
});

router.get("/admin/invite", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  const code = await getInviteCode();
  res.json({ code });
});

router.post("/admin/invite/rotate", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  const code = await rotateInviteCode();
  res.json({ code });
});

router.get("/admin/practical-requests", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      userId: practicalSessionsTable.userId,
      userName: usersTable.name,
      username: usersTable.username,
      sessionId: practicalSessionsTable.sessionId,
      requestedAt: practicalSessionsTable.completedAt,
    })
    .from(practicalSessionsTable)
    .innerJoin(usersTable, eq(practicalSessionsTable.userId, usersTable.id))
    .where(eq(practicalSessionsTable.status, "pending"))
    .orderBy(desc(practicalSessionsTable.completedAt));

  res.json(rows.map(r => ({ ...r, requestedAt: r.requestedAt.toISOString() })));
});

router.post("/admin/practical/verify", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = VerifyPracticalSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { userId, sessionId } = parsed.data;
  if (!ALL_PRACTICAL_SESSION_IDS.includes(sessionId)) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const [target] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(practicalSessionsTable)
    .where(and(eq(practicalSessionsTable.userId, userId), eq(practicalSessionsTable.sessionId, sessionId)));

  const adminId = req.user!.id;
  const now = new Date();

  await db
    .insert(practicalSessionsTable)
    .values({ userId, sessionId, status: "verified", verifiedAt: now, verifiedBy: adminId })
    .onConflictDoUpdate({
      target: [practicalSessionsTable.userId, practicalSessionsTable.sessionId],
      set: { status: "verified", verifiedAt: now, verifiedBy: adminId },
    });

  // Log under the staff member's id so it shows in their history. Skip if it was
  // already verified (avoids noise from repeated verify clicks).
  if (existing?.status !== "verified") {
    await db.insert(activityLogTable).values({ userId, action: `Sesión verificada: ${sessionId}` });
  }

  res.json({ ok: true });
});

router.post("/admin/practical/reject", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = RejectPracticalSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { userId, sessionId } = parsed.data;

  // Guard on status='pending' so a stale reject can never delete a verified row.
  const deleted = await db
    .delete(practicalSessionsTable)
    .where(
      and(
        eq(practicalSessionsTable.userId, userId),
        eq(practicalSessionsTable.sessionId, sessionId),
        eq(practicalSessionsTable.status, "pending"),
      ),
    )
    .returning();

  if (deleted.length > 0) {
    await db.insert(activityLogTable).values({ userId, action: `Verificación rechazada: ${sessionId}` });
  }

  res.json({ ok: true });
});

router.get("/admin/dashboard", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  const staffUsers = users.filter(u => u.role === "staff");

  const allProgress = await Promise.all(staffUsers.map(u => getUserProgress(u.id)));

  const totalStaff = staffUsers.length;
  const averageWineProgress = totalStaff > 0
    ? Math.round(allProgress.reduce((a, p) => a + p.wine.completionPct, 0) / totalStaff)
    : 0;
  const averageServiceProgress = totalStaff > 0
    ? Math.round(allProgress.reduce((a, p) => a + p.service.completionPct, 0) / totalStaff)
    : 0;
  const staffAtLevel3Plus = allProgress.filter(p => p.wine.level >= 3 || p.service.level >= 3).length;

  const recentActivityRows = await db
    .select()
    .from(activityLogTable)
    .orderBy(desc(activityLogTable.createdAt))
    .limit(10);

  const recentActivity = recentActivityRows.map(row => {
    const user = users.find(u => u.id === row.userId);
    return {
      userId: row.userId,
      userName: user?.name ?? "Unknown",
      action: row.action,
      timestamp: row.createdAt.toISOString(),
    };
  });

  const allWeakAreas: string[] = [];
  for (const progress of allProgress) {
    for (const [quizId, score] of Object.entries(progress.quizScores)) {
      if (typeof score === "number" && score < 70) {
        allWeakAreas.push(quizId);
      }
    }
  }

  const weakAreaCounts: Record<string, number> = {};
  for (const area of allWeakAreas) {
    weakAreaCounts[area] = (weakAreaCounts[area] ?? 0) + 1;
  }
  const topWeakAreas = Object.entries(weakAreaCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([area]) => area);

  res.json({
    totalStaff,
    averageWineProgress,
    averageServiceProgress,
    staffAtLevel3Plus,
    recentActivity,
    topWeakAreas,
  });
});

export default router;
