import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { db, usersTable } from "@workspace/db";
import { getUserProgress } from "./progress";

const router = Router();

const ALL_PRACTICAL_COUNT = 12;

router.get("/leaderboard", requireAuth, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  const staffUsers = users.filter(u => u.role === "staff");

  // Serialize per-user calls. Each getUserProgress fans out into 6 parallel
  // DB queries; running them all in parallel for every staff user can burst
  // ~60 simultaneous connections through Supabase's pooler and trigger a
  // SCRAM auth race ("password authentication failed for user 'postgres'").
  // Sequential is well within the connection-pool budget and still fast for
  // realistic staff counts (<1s for ~20 users).
  const entries: Array<{
    userId: number;
    name: string;
    overallProgress: number;
    wineProgress: number;
    serviceProgress: number;
    bestQuizScore: number;
    practicalsDone: number;
    flashcardSessions: number;
    certified: boolean;
    score: number;
  }> = [];
  for (const user of staffUsers) {
    const progress = await getUserProgress(user.id);
    const overallProgress = Math.round((progress.wine.completionPct + progress.service.completionPct) / 2);
    // Quiz proficiency for the composite score: mean of the wine and service
    // aggregates (each already averaged over ALL of that section's quizzes,
    // unattempted = 0) — mirrors the home page Quiz tile instead of taking
    // the max of the two sections.
    const bestQuizScore = Math.round(((progress.wine.quizAverage ?? 0) + (progress.service.quizAverage ?? 0)) / 2);
    const practicalsDone = progress.practicalSessions.length;
    const score = Math.round(
      overallProgress * 0.4 +
      bestQuizScore * 0.3 +
      (practicalsDone / ALL_PRACTICAL_COUNT) * 100 * 0.3,
    );
    entries.push({
      userId: user.id,
      name: user.name,
      overallProgress,
      wineProgress: progress.wine.completionPct,
      serviceProgress: progress.service.completionPct,
      bestQuizScore,
      practicalsDone,
      flashcardSessions: progress.flashcardCount,
      certified: !!progress.certifiedAt,
      score,
    });
  }

  entries.sort((a, b) => b.score - a.score);
  const ranked = entries.map((e, i) => ({ ...e, rank: i + 1 }));

  res.json(ranked);
});

export default router;
