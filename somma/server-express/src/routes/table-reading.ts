import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import { db, tableReadingAttemptsTable, usersTable } from "@workspace/db";
import { asc, eq } from "drizzle-orm";
import { SubmitTableReadingAttemptBody } from "@workspace/api-zod";
import { TABLE_READING_SCENARIOS, type TableReadingCategory } from "../data/tableReadingScenarios";

const router = Router();

const CATEGORIES: TableReadingCategory[] = ["wine_glass", "plate_progress", "body_language", "occasion"];

const CATEGORY_TOTALS: Record<string, number> = {};
for (const scenario of TABLE_READING_SCENARIOS) {
  CATEGORY_TOTALS[scenario.category] = (CATEGORY_TOTALS[scenario.category] ?? 0) + 1;
}

const SCENARIOS_BY_ID = new Map(TABLE_READING_SCENARIOS.map(s => [s.id, s]));

interface AttemptRow {
  scenarioId: number;
  category: string;
  correct: boolean;
}

/** Per-category stats from a user's attempts, ordered oldest-first. */
function computeCategoryStats(attempts: AttemptRow[]) {
  const masteredIds = new Set<number>();
  const firstByScenario = new Map<number, boolean>();
  for (const a of attempts) {
    if (a.correct) masteredIds.add(a.scenarioId);
    if (!firstByScenario.has(a.scenarioId)) firstByScenario.set(a.scenarioId, a.correct);
  }
  const byCategory = CATEGORIES.map(category => {
    let mastered = 0;
    let firstAttempts = 0;
    let firstCorrect = 0;
    for (const [scenarioId, wasCorrect] of firstByScenario) {
      const scenario = SCENARIOS_BY_ID.get(scenarioId);
      if (!scenario || scenario.category !== category) continue;
      firstAttempts++;
      if (wasCorrect) firstCorrect++;
      if (masteredIds.has(scenarioId)) mastered++;
    }
    return { category, total: CATEGORY_TOTALS[category] ?? 0, mastered, firstAttempts, firstCorrect };
  });
  return { masteredIds, byCategory };
}

router.get("/table-reading/scenarios", requireAuth, async (_req, res): Promise<void> => {
  res.json({ scenarios: TABLE_READING_SCENARIOS });
});

router.post("/table-reading/attempts", requireAuth, async (req, res): Promise<void> => {
  const parsed = SubmitTableReadingAttemptBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { scenarioId, choiceIndex } = parsed.data;
  const scenario = SCENARIOS_BY_ID.get(scenarioId);
  if (!scenario || choiceIndex < 0 || choiceIndex >= scenario.options.length) {
    res.status(404).json({ error: "Scenario or option not found" });
    return;
  }

  const correctIndex = scenario.options.findIndex(o => o.correct);
  const correct = choiceIndex === correctIndex;

  // Append-only: every attempt is kept so first-attempt accuracy stays honest.
  await db.insert(tableReadingAttemptsTable).values({
    userId: req.user!.id,
    scenarioId,
    category: scenario.category,
    choiceIndex,
    correct,
  });

  res.json({ correct, correctIndex });
});

router.get("/table-reading/my-stats", requireAuth, async (req, res): Promise<void> => {
  const attempts = await db
    .select({
      scenarioId: tableReadingAttemptsTable.scenarioId,
      category: tableReadingAttemptsTable.category,
      correct: tableReadingAttemptsTable.correct,
    })
    .from(tableReadingAttemptsTable)
    .where(eq(tableReadingAttemptsTable.userId, req.user!.id))
    .orderBy(asc(tableReadingAttemptsTable.createdAt), asc(tableReadingAttemptsTable.id));

  const { masteredIds, byCategory } = computeCategoryStats(attempts);

  res.json({
    totalScenarios: TABLE_READING_SCENARIOS.length,
    masteredScenarioIds: [...masteredIds].sort((a, b) => a - b),
    totalAttempts: attempts.length,
    byCategory,
  });
});

router.get("/admin/table-reading", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  // Sequential awaits on purpose — Supabase pooler chokes on parallel fan-out.
  const staff = await db.select().from(usersTable);
  const staffUsers = staff.filter(u => u.role === "staff");

  const staffIds = new Set(staffUsers.map(u => u.id));

  const rawAttempts = await db
    .select({
      userId: tableReadingAttemptsTable.userId,
      scenarioId: tableReadingAttemptsTable.scenarioId,
      category: tableReadingAttemptsTable.category,
      correct: tableReadingAttemptsTable.correct,
      createdAt: tableReadingAttemptsTable.createdAt,
    })
    .from(tableReadingAttemptsTable)
    .orderBy(asc(tableReadingAttemptsTable.createdAt), asc(tableReadingAttemptsTable.id));

  // The report is staff-only; drop admin/test attempts so team aggregates match the user list.
  const allAttempts = rawAttempts.filter(a => staffIds.has(a.userId));

  const attemptsByUser = new Map<number, typeof allAttempts>();
  for (const a of allAttempts) {
    const list = attemptsByUser.get(a.userId);
    if (list) list.push(a);
    else attemptsByUser.set(a.userId, [a]);
  }

  // Team-level first-attempt accuracy per category (all staff pooled).
  const teamFirst = new Map<string, boolean>(); // "userId:scenarioId" -> first correct
  for (const a of allAttempts) {
    const key = `${a.userId}:${a.scenarioId}`;
    if (!teamFirst.has(key)) teamFirst.set(key, a.correct);
  }
  const teamByCategory = CATEGORIES.map(category => {
    let firstAttempts = 0;
    let firstCorrect = 0;
    let mastered = 0;
    const masteredKeys = new Set<string>();
    for (const a of allAttempts) {
      if (a.category !== category) continue;
      const key = `${a.userId}:${a.scenarioId}`;
      if (a.correct && !masteredKeys.has(key)) {
        masteredKeys.add(key);
        mastered++;
      }
    }
    for (const [key, wasCorrect] of teamFirst) {
      const scenarioId = Number(key.split(":")[1]);
      const scenario = SCENARIOS_BY_ID.get(scenarioId);
      if (!scenario || scenario.category !== category) continue;
      firstAttempts++;
      if (wasCorrect) firstCorrect++;
    }
    return { category, total: CATEGORY_TOTALS[category] ?? 0, mastered, firstAttempts, firstCorrect };
  });

  const users = staffUsers.map(user => {
    const attempts = attemptsByUser.get(user.id) ?? [];
    const { masteredIds, byCategory } = computeCategoryStats(attempts);
    let firstAttempts = 0;
    let firstCorrect = 0;
    for (const c of byCategory) {
      firstAttempts += c.firstAttempts;
      firstCorrect += c.firstCorrect;
    }
    // Weakest category = lowest first-attempt accuracy among attempted ones.
    let weakestCategory: string | null = null;
    let weakestAccuracy = Number.POSITIVE_INFINITY;
    for (const c of byCategory) {
      if (c.firstAttempts === 0) continue;
      const accuracy = c.firstCorrect / c.firstAttempts;
      if (accuracy < weakestAccuracy) {
        weakestAccuracy = accuracy;
        weakestCategory = c.category;
      }
    }
    const lastAttempt = attempts.length > 0 ? attempts[attempts.length - 1] : null;
    return {
      userId: user.id,
      name: user.name,
      username: user.username,
      totalAttempts: attempts.length,
      mastered: masteredIds.size,
      firstAttempts,
      firstCorrect,
      weakestCategory,
      lastAttemptAt: lastAttempt ? lastAttempt.createdAt.toISOString() : null,
    };
  });

  users.sort((a, b) => b.mastered - a.mastered || b.totalAttempts - a.totalAttempts);

  res.json({
    totalScenarios: TABLE_READING_SCENARIOS.length,
    participants: users.filter(u => u.totalAttempts > 0).length,
    teamByCategory,
    users,
  });
});

export default router;
