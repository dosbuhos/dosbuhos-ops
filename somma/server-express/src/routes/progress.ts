import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import {
  db,
  lessonCompletionsTable,
  quizScoresTable,
  activityLogTable,
  practicalSessionsTable,
  certificationsTable,
  flashcardSessionsTable,
  resourceCompletionsTable,
} from "@workspace/db";
import { eq, count, and } from "drizzle-orm";
import {
  CompleteLessonBody,
  SubmitQuizBody,
  CompleteResourceBody,
  CompletePracticalSessionBody,
  RecordFlashcardSessionBody,
} from "@workspace/api-zod";
import { parseContent } from "../lib/markdown-parser";
import { getCurrentContent } from "../lib/content-store";

const router = Router();

/* ── Static food & maridaje quiz ─────────────────────────────────────────── */
const FOOD_QUIZ_ID = "food-maridaje";
const FOOD_QUIZ_STATIC = {
  id: FOOD_QUIZ_ID,
  questions: [
    { correctIndex: 2 }, // fq1 - Corte graso → tinto de taninos firmes
    { correctIndex: 1 }, // fq2 - Mariscos salinos → blanco ácido y mineral
    { correctIndex: 2 }, // fq3 - Carne cruda delicada → tinto ligero y joven
    { correctIndex: 1 }, // fq4 - Vinagreta → vino igual/más ácido que aderezo
    { correctIndex: 0 }, // fq5 - Picante → fresco, frutal y frío
    { correctIndex: 2 }, // fq6 - Hongos/umami → notas terrosas, taninos suaves
    { correctIndex: 1 }, // fq7 - Igualar intensidades: delicado↔ligero, intenso↔cuerpo
    { correctIndex: 1 }, // fq8 - Vegetariano → siempre con solución, 3+ opciones
    { correctIndex: 1 }, // fq9 - Vegetales = orgánicos, locales, de temporada
    { correctIndex: 2 }, // fq10 - Tabla quesos: Grenache→frescos, Tempranillo→curados, Aglianico→añejos
    { correctIndex: 2 }, // fq11 - Cítricos/ácido → espejeo de acidez
    { correctIndex: 2 }, // fq12 - Describir platillo: textura+temp+sabor+origen
    { correctIndex: 2 }, // fq13 - La salsa/preparación manda sobre la proteína
    { correctIndex: 1 }, // fq14 - Mesa 4: blanco para entradas + tinto para principales
    { correctIndex: 1 }, // fq15 - Platillo del día: preguntar al chef ingrediente especial
  ],
};

const ALL_PRACTICAL_SESSION_IDS = [
  "cata-1", "cata-2", "cata-3", "cata-simulacro",
  "servicio-cap-1", "servicio-cap-2", "servicio-cap-3", "servicio-simulacro",
  "menu-cap-1", "menu-cap-2", "menu-cap-3", "menu-simulacro",
];

function calcLevel(pct: number, avgScore: number): { level: number; levelName: string } {
  if (pct >= 100 && avgScore >= 80) return { level: 4, levelName: "Expert" };
  if (pct >= 80) return { level: 3, levelName: "Service Ready" };
  if (pct >= 40) return { level: 2, levelName: "Intermediate" };
  return { level: 1, levelName: "Beginner" };
}

async function getUserProgress(userId: number, opts: { readOnly?: boolean } = {}) {
  const md = await getCurrentContent();
  const content = parseContent(md);

  // Brand Story chapters are the first wine module (Historia Dos Búhos)
  // and count toward wine progress alongside the regular lessons.
  const wineLessonIds = new Set([
    ...content.lessons.map(l => l.id),
    ...content.brandStory.map(b => b.id),
  ]);
  const serviceLessonIds = new Set(content.serviceTraining.map(l => l.id));

  // Serialize these 6 queries instead of Promise.all. Bursting parallel
  // connections through Supabase's pooler triggers a SCRAM-SHA-256 auth race
  // that produces "password authentication failed for user 'postgres'" even
  // though the credentials are correct. Single-flighting is plenty fast (each
  // query is small and indexed) and keeps the leaderboard reliable.
  const completions = await db.select().from(lessonCompletionsTable).where(eq(lessonCompletionsTable.userId, userId));
  const scores = await db.select().from(quizScoresTable).where(eq(quizScoresTable.userId, userId));
  const practicals = await db.select().from(practicalSessionsTable).where(eq(practicalSessionsTable.userId, userId));
  const flashcardRows = await db.select({ cnt: count() }).from(flashcardSessionsTable).where(eq(flashcardSessionsTable.userId, userId));
  const existingCert = await db.select().from(certificationsTable).where(eq(certificationsTable.userId, userId));
  const resourceRows = await db.select().from(resourceCompletionsTable).where(eq(resourceCompletionsTable.userId, userId));
  const flashcardCount = Number(flashcardRows[0]?.cnt ?? 0);

  const completedLessons = completions.map(c => c.lessonId);
  const practicalSessions = practicals.filter(p => p.status === "verified").map(p => p.sessionId);
  const pendingPracticalSessions = practicals.filter(p => p.status === "pending").map(p => p.sessionId);
  const completedResources = resourceRows.map(r => r.resourceId);

  // Only count completions for lessons that still exist in the current content —
  // removed lessons would otherwise inflate progress percentages.
  const completedWine = completions.filter(c => c.section === "wine" && wineLessonIds.has(c.lessonId)).map(c => c.lessonId);
  const completedService = completions.filter(c => c.section === "service" && serviceLessonIds.has(c.lessonId)).map(c => c.lessonId);

  const totalWine = wineLessonIds.size || 1;
  const totalService = serviceLessonIds.size || 1;

  const wineCompletionPct = Math.min(100, Math.round((completedWine.length / totalWine) * 100));
  const serviceCompletionPct = Math.min(100, Math.round((completedService.length / totalService) * 100));

  const quizScoresMap: Record<string, number> = {};
  for (const s of scores) {
    const pct = Math.round((s.score / s.total) * 100);
    quizScoresMap[s.quizId] = Math.max(quizScoresMap[s.quizId] ?? 0, pct);
  }

  // Quiz proficiency per section: aggregate of the user's best percentage on
  // each sub-quiz, averaged over ALL quizzes that exist in the current content
  // (unattempted quizzes count as 0). This makes the section number reflect
  // real coverage — acing 1 of 13 quizzes shows ~8%, not 100%. Intersecting
  // with current content ids mirrors the lesson-id intersection above so
  // removed quizzes don't linger in the denominator.
  const avgBestFor = (quizIds: string[]): number => {
    if (quizIds.length === 0) return 0;
    const sum = quizIds.reduce((acc, id) => acc + (quizScoresMap[id] ?? 0), 0);
    return Math.round(sum / quizIds.length);
  };
  const wineBest = avgBestFor(content.quizzes.map(q => q.id));
  const serviceBest = avgBestFor(content.serviceQuizzes.map(q => q.id));

  const allPracticalsDone = ALL_PRACTICAL_SESSION_IDS.every(id => practicalSessions.includes(id));
  const allWineDone = wineCompletionPct >= 100;
  const allServiceDone = serviceCompletionPct >= 100;
  const canCertify = allWineDone && allServiceDone && allPracticalsDone;

  let certifiedAt: string | null = null;
  if (existingCert.length > 0) {
    certifiedAt = existingCert[0].certifiedAt.toISOString();
  } else if (canCertify && !opts.readOnly) {
    // Skipped in readOnly mode (integration polling must never write).
    const inserted = await db
      .insert(certificationsTable)
      .values({ userId })
      .onConflictDoNothing({ target: certificationsTable.userId })
      .returning();
    if (inserted.length > 0) {
      certifiedAt = inserted[0].certifiedAt.toISOString();
      await db.insert(activityLogTable).values({ userId, action: "Certificación completa obtenida" });
    } else {
      const [row] = await db.select().from(certificationsTable).where(eq(certificationsTable.userId, userId));
      certifiedAt = row?.certifiedAt.toISOString() ?? null;
    }
  }

  return {
    userId,
    wine: { completionPct: wineCompletionPct, quizAverage: wineBest, ...calcLevel(wineCompletionPct, wineBest) },
    service: { completionPct: serviceCompletionPct, quizAverage: serviceBest, ...calcLevel(serviceCompletionPct, serviceBest) },
    completedLessons,
    quizScores: quizScoresMap,
    practicalSessions,
    pendingPracticalSessions,
    flashcardCount,
    completedResources,
    certifiedAt,
  };
}

router.get("/progress/me", requireAuth, async (req, res): Promise<void> => {
  const progress = await getUserProgress(req.user!.id);
  res.json(progress);
});

router.post("/progress/lesson", requireAuth, async (req, res): Promise<void> => {
  const parsed = CompleteLessonBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { lessonId, section } = parsed.data;
  const userId = req.user!.id;

  // Idempotent insert via unique constraint on (user_id, lesson_id, section).
  const inserted = await db
    .insert(lessonCompletionsTable)
    .values({ userId, lessonId, section })
    .onConflictDoNothing({
      target: [lessonCompletionsTable.userId, lessonCompletionsTable.lessonId, lessonCompletionsTable.section],
    })
    .returning();

  if (inserted.length > 0) {
    await db.insert(activityLogTable).values({ userId, action: `Completed lesson: ${lessonId}` });
  }

  const progress = await getUserProgress(userId);
  res.json(progress);
});

router.delete("/progress/lesson/:lessonId", requireAuth, async (req, res): Promise<void> => {
  const lessonId = typeof req.params.lessonId === "string" ? req.params.lessonId : "";
  if (!lessonId) {
    res.status(400).json({ error: "Missing lessonId" });
    return;
  }

  const userId = req.user!.id;

  const deleted = await db
    .delete(lessonCompletionsTable)
    .where(
      and(
        eq(lessonCompletionsTable.userId, userId),
        eq(lessonCompletionsTable.lessonId, lessonId),
      ),
    )
    .returning();

  if (deleted.length > 0) {
    await db.insert(activityLogTable).values({ userId, action: `lesson_uncompleted: ${lessonId}` });
  }

  const progress = await getUserProgress(userId);
  res.json(progress);
});

router.post("/progress/resource", requireAuth, async (req, res): Promise<void> => {
  const parsed = CompleteResourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { resourceId, resourceType } = parsed.data;
  const userId = req.user!.id;

  const inserted = await db
    .insert(resourceCompletionsTable)
    .values({ userId, resourceId, resourceType })
    .onConflictDoNothing({
      target: [resourceCompletionsTable.userId, resourceCompletionsTable.resourceId],
    })
    .returning();

  if (inserted.length > 0) {
    await db.insert(activityLogTable).values({ userId, action: `resource_completed: ${resourceId}` });
  }

  const progress = await getUserProgress(userId);
  res.json(progress);
});

router.delete("/progress/resource/:resourceId", requireAuth, async (req, res): Promise<void> => {
  const rawResourceId = req.params.resourceId;
  const resourceId = typeof rawResourceId === "string" ? rawResourceId : "";
  if (!resourceId) {
    res.status(400).json({ error: "Missing resourceId" });
    return;
  }

  const userId = req.user!.id;

  const deleted = await db
    .delete(resourceCompletionsTable)
    .where(
      and(
        eq(resourceCompletionsTable.userId, userId),
        eq(resourceCompletionsTable.resourceId, resourceId),
      ),
    )
    .returning();

  if (deleted.length > 0) {
    await db.insert(activityLogTable).values({ userId, action: `resource_uncompleted: ${resourceId}` });
  }

  const progress = await getUserProgress(userId);
  res.json(progress);
});

router.post("/progress/practical", requireAuth, async (req, res): Promise<void> => {
  const parsed = CompletePracticalSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { sessionId } = parsed.data;
  const userId = req.user!.id;

  if (!ALL_PRACTICAL_SESSION_IDS.includes(sessionId)) {
    res.status(404).json({ error: "Unknown practical session" });
    return;
  }

  // Staff requests verification: insert a PENDING row. If a row already exists
  // (pending or verified) this is a no-op so we never downgrade a verified row.
  const inserted = await db
    .insert(practicalSessionsTable)
    .values({ userId, sessionId, status: "pending" })
    .onConflictDoNothing({
      target: [practicalSessionsTable.userId, practicalSessionsTable.sessionId],
    })
    .returning();

  if (inserted.length > 0) {
    await db.insert(activityLogTable).values({ userId, action: `Solicitó verificación: ${sessionId}` });
  }

  const progress = await getUserProgress(userId);
  res.json(progress);
});

router.post("/progress/flashcards", requireAuth, async (req, res): Promise<void> => {
  const parsed = RecordFlashcardSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { deckType, cardsViewed } = parsed.data;
  const userId = req.user!.id;

  await db.insert(flashcardSessionsTable).values({ userId, deckType, cardsViewed });
  await db
    .insert(activityLogTable)
    .values({ userId, action: `Completed flashcard session: ${deckType} (${cardsViewed} cards)` });

  const progress = await getUserProgress(userId);
  res.json(progress);
});

router.post("/progress/quiz", requireAuth, async (req, res): Promise<void> => {
  const parsed = SubmitQuizBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { quizId, answers, section } = parsed.data;
  const userId = req.user!.id;

  let correctAnswers: number[];

  if (quizId === FOOD_QUIZ_ID) {
    correctAnswers = FOOD_QUIZ_STATIC.questions.map(q => q.correctIndex);
  } else {
    const md = await getCurrentContent();
    const content = parseContent(md);
    const wineQuiz = content.quizzes.find(q => q.id === quizId);
    const serviceQuiz = content.serviceQuizzes.find(q => q.id === quizId);
    const targetQuiz = wineQuiz ?? serviceQuiz;

    if (!targetQuiz) {
      res.status(404).json({ error: "Quiz not found" });
      return;
    }

    // Clients now submit one sub-quiz per session under its own id, so grade
    // against that sub-quiz's questions in order. Legacy fallback: older
    // sessions flattened EVERY sub-quiz of the section into one submission
    // under the first sub-quiz's id — if the answer count matches the full
    // flattened section (and not the sub-quiz itself), grade section-wide so
    // stale clients keep working.
    const sectionQuizzes = wineQuiz ? content.quizzes : content.serviceQuizzes;
    const flattened = sectionQuizzes.flatMap(q => q.questions);
    const isLegacySectionSubmission =
      answers.length === flattened.length && answers.length !== targetQuiz.questions.length;
    correctAnswers = isLegacySectionSubmission
      ? flattened.map(q => q.correctIndex)
      : targetQuiz.questions.map(q => q.correctIndex);
  }
  let score = 0;
  for (let i = 0; i < correctAnswers.length; i++) {
    if (answers[i] === correctAnswers[i]) score++;
  }
  const total = correctAnswers.length;
  const percentage = Math.round((score / total) * 100);

  // Quiz attempts are intentionally append-only so we keep the full history.
  await db.insert(quizScoresTable).values({ userId, quizId, section, score, total });
  await db.insert(activityLogTable).values({ userId, action: `Completed quiz: ${quizId} (${percentage}%)` });

  res.json({
    score,
    total,
    percentage,
    passed: percentage >= 70,
    correctAnswers,
  });
});

export { getUserProgress, ALL_PRACTICAL_SESSION_IDS };
export default router;
