// What a staff member has done: lessons, quizzes, practicals, flashcards,
// resources, and whether they are certified.
//
// Ported from server-express/src/routes/progress.ts. The scoring is unchanged on
// purpose — staff can see their own numbers and would notice a jump.

import { parseContent, currentContent } from './content.js';
import { iso, rows } from './util.js';

/** The food & maridaje quiz is not in the curriculum markdown: its answer key lives here. */
export const FOOD_QUIZ_ID = 'food-maridaje';
const FOOD_QUIZ_ANSWERS = [
  2, // fq1  - Corte graso → tinto de taninos firmes
  1, // fq2  - Mariscos salinos → blanco ácido y mineral
  2, // fq3  - Carne cruda delicada → tinto ligero y joven
  1, // fq4  - Vinagreta → vino igual/más ácido que el aderezo
  0, // fq5  - Picante → fresco, frutal y frío
  2, // fq6  - Hongos/umami → notas terrosas, taninos suaves
  1, // fq7  - Igualar intensidades: delicado↔ligero, intenso↔cuerpo
  1, // fq8  - Vegetariano → siempre con solución, 3+ opciones
  1, // fq9  - Vegetales = orgánicos, locales, de temporada
  2, // fq10 - Tabla de quesos: Grenache→frescos, Tempranillo→curados, Aglianico→añejos
  2, // fq11 - Cítricos/ácido → espejeo de acidez
  2, // fq12 - Describir platillo: textura+temp+sabor+origen
  2, // fq13 - La salsa/preparación manda sobre la proteína
  1, // fq14 - Mesa 4: blanco para entradas + tinto para principales
  1, // fq15 - Platillo del día: preguntar al chef el ingrediente especial
];

/** The twelve practical sessions a manager verifies in person. Ids are referenced by stored rows. */
export const ALL_PRACTICAL_SESSION_IDS = [
  'cata-1', 'cata-2', 'cata-3', 'cata-simulacro',
  'servicio-cap-1', 'servicio-cap-2', 'servicio-cap-3', 'servicio-simulacro',
  'menu-cap-1', 'menu-cap-2', 'menu-cap-3', 'menu-simulacro',
];

export function answerKey(content, quizId) {
  if (quizId === FOOD_QUIZ_ID) return { key: FOOD_QUIZ_ANSWERS, found: true, sectionQuizzes: null, quiz: null };
  const wineQuiz = content.quizzes.find((q) => q.id === quizId);
  const serviceQuiz = content.serviceQuizzes.find((q) => q.id === quizId);
  const quiz = wineQuiz ?? serviceQuiz;
  if (!quiz) return { key: null, found: false, sectionQuizzes: null, quiz: null };
  return { key: quiz.questions.map((q) => q.correctIndex), found: true, sectionQuizzes: wineQuiz ? content.quizzes : content.serviceQuizzes, quiz };
}

function calcLevel(pct, avgScore) {
  if (pct >= 100 && avgScore >= 80) return { level: 4, levelName: 'Expert' };
  if (pct >= 80) return { level: 3, levelName: 'Service Ready' };
  if (pct >= 40) return { level: 2, levelName: 'Intermediate' };
  return { level: 1, levelName: 'Beginner' };
}

/**
 * One staff member's progress.
 *
 * readOnly keeps the integration endpoint from ever writing: without it a poll
 * could hand out a certification.
 *
 * The old server ran these six queries one after another because parallel
 * fan-out through Supabase's connection pooler tripped a SCRAM auth race. D1 has
 * no pooler and no connections to burst, so they go in a single batch instead —
 * one round trip rather than six.
 */
export async function userProgress(env, userId, opts = {}) {
  const md = await currentContent(env);
  const content = parseContent(md);

  // The Brand Story chapters are the first wine module (Historia Dos Búhos) and
  // count toward wine progress alongside the regular lessons.
  const wineLessonIds = new Set([...content.lessons.map((l) => l.id), ...content.brandStory.map((b) => b.id)]);
  const serviceLessonIds = new Set(content.serviceTraining.map((l) => l.id));

  const [completionsR, scoresR, practicalsR, flashR, certR, resourcesR] = await env.DB.batch([
    env.DB.prepare('SELECT lesson_id, section FROM lesson_completions WHERE user_id = ?').bind(userId),
    env.DB.prepare('SELECT quiz_id, score, total FROM quiz_scores WHERE user_id = ?').bind(userId),
    env.DB.prepare('SELECT session_id, status FROM practical_sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare('SELECT COUNT(*) AS cnt FROM flashcard_sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare('SELECT certified_at FROM certifications WHERE user_id = ?').bind(userId),
    env.DB.prepare('SELECT resource_id FROM resource_completions WHERE user_id = ?').bind(userId),
  ]);

  const completions = rows(completionsR);
  const scores = rows(scoresR);
  const practicals = rows(practicalsR);
  const resources = rows(resourcesR);
  const flashcardCount = Number(rows(flashR)[0]?.cnt ?? 0);
  let cert = rows(certR)[0] ?? null;

  const completedLessons = completions.map((c) => c.lesson_id);
  const practicalSessions = practicals.filter((p) => p.status === 'verified').map((p) => p.session_id);
  const pendingPracticalSessions = practicals.filter((p) => p.status === 'pending').map((p) => p.session_id);
  const completedResources = resources.map((r) => r.resource_id);

  // Only count completions for lessons that still exist in the current
  // curriculum — a lesson an admin deleted would otherwise inflate the bar.
  const completedWine = completions.filter((c) => c.section === 'wine' && wineLessonIds.has(c.lesson_id));
  const completedService = completions.filter((c) => c.section === 'service' && serviceLessonIds.has(c.lesson_id));

  const winePct = Math.min(100, Math.round((completedWine.length / (wineLessonIds.size || 1)) * 100));
  const servicePct = Math.min(100, Math.round((completedService.length / (serviceLessonIds.size || 1)) * 100));

  // Best percentage per quiz, keyed by quiz id.
  const quizScores = {};
  for (const s of scores) {
    const pct = Math.round((s.score / s.total) * 100);
    quizScores[s.quiz_id] = Math.max(quizScores[s.quiz_id] ?? 0, pct);
  }

  // Quiz proficiency per section: the best score on each quiz, averaged over
  // EVERY quiz in the current curriculum, so an unattempted quiz counts as zero.
  // Acing one of thirteen reads ~8%, not 100%.
  const avgBest = (ids) => (ids.length === 0 ? 0 : Math.round(ids.reduce((a, id) => a + (quizScores[id] ?? 0), 0) / ids.length));
  const wineBest = avgBest(content.quizzes.map((q) => q.id));
  const serviceBest = avgBest(content.serviceQuizzes.map((q) => q.id));

  const canCertify =
    winePct >= 100 && servicePct >= 100 && ALL_PRACTICAL_SESSION_IDS.every((id) => practicalSessions.includes(id));

  if (!cert && canCertify && !opts.readOnly) {
    const inserted = await env.DB.prepare(
      'INSERT OR IGNORE INTO certifications (user_id) VALUES (?) RETURNING certified_at',
    ).bind(userId).first();
    if (inserted) {
      cert = inserted;
      await log(env, userId, 'Certificación completa obtenida');
    } else {
      cert = await env.DB.prepare('SELECT certified_at FROM certifications WHERE user_id = ?').bind(userId).first();
    }
  }

  return {
    userId,
    wine: { completionPct: winePct, quizAverage: wineBest, ...calcLevel(winePct, wineBest) },
    service: { completionPct: servicePct, quizAverage: serviceBest, ...calcLevel(servicePct, serviceBest) },
    completedLessons,
    quizScores,
    practicalSessions,
    pendingPracticalSessions,
    flashcardCount,
    completedResources,
    certifiedAt: cert ? iso(cert.certified_at) : null,
  };
}

/** Appends to the activity feed. Staff see these on the home page. */
export function log(env, userId, action) {
  return env.DB.prepare('INSERT INTO activity_log (user_id, action) VALUES (?, ?)').bind(userId, action).run();
}
