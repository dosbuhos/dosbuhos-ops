import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { db, usersTable } from "@workspace/db";
import { env } from "../lib/env";
import { getUserProgress, ALL_PRACTICAL_SESSION_IDS } from "./progress";

const router = Router();

/**
 * Read-only machine-to-machine endpoint for the Connecteam operations portal.
 * Protected by a static bearer token (TEAM_PROGRESS_TOKEN secret) — completely
 * separate from staff JWT auth. Returns per-staff training progress on 0-100
 * scales. Never returns admins, password hashes, or any mutable surface.
 */

function tokenMatches(header: string | undefined, expected: string): boolean {
  if (!header || !header.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice(7));
  const wanted = Buffer.from(expected);
  if (provided.length !== wanted.length) return false;
  return timingSafeEqual(provided, wanted);
}

router.get("/integrations/dos-buhos/team-progress", async (req, res): Promise<void> => {
  const expected = env.TEAM_PROGRESS_TOKEN;
  if (!expected) {
    res.status(503).json({ error: "Integration token is not configured" });
    return;
  }
  if (!tokenMatches(req.headers.authorization, expected)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const users = await db.select().from(usersTable);
  const staff = users.filter(u => u.role === "staff");

  // Sequential on purpose: parallel fan-out trips Supabase pooler SCRAM auth.
  const members: Array<{
    id: number;
    name: string;
    username: string;
    email: string | null;
    active: boolean;
    wineProgress: number;
    serviceProgress: number;
    attendanceProgress: number;
    quizAverage: number;
    certified: boolean;
  }> = [];
  for (const user of staff) {
    const p = await getUserProgress(user.id, { readOnly: true });
    members.push({
      id: user.id,
      name: user.name,
      username: user.username,
      // Somma accounts have no email field; some usernames happen to be
      // emails, surfaced here as a convenience. Match by `id` (stable).
      email: user.username.includes("@") ? user.username : null,
      active: true,
      wineProgress: p.wine.completionPct,
      serviceProgress: p.service.completionPct,
      attendanceProgress: Math.min(
        100,
        Math.round((p.practicalSessions.length / ALL_PRACTICAL_SESSION_IDS.length) * 100),
      ),
      quizAverage: Math.round(((p.wine.quizAverage ?? 0) + (p.service.quizAverage ?? 0)) / 2),
      certified: !!p.certifiedAt,
    });
  }

  res.json({ updatedAt: new Date().toISOString(), members });
});

export default router;
