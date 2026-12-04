// SOMMA — Academia de Servicio. The staff training app at somma.academy.
//
// Ported from the Express server this app ran on at Replit
// (server-express/, kept alongside as the reference until this is in production).
// The route surface, request bodies and response shapes are deliberately
// identical: app/ is the same React PWA, and the staff progress in D1 came over
// from Supabase row for row.
//
// Sign-in is username + password rather than Google, so this app sits outside
// the Hub: most of the floor staff have no Google account.

import bcrypt from 'bcryptjs';
import { whoami, signSession, sessionCookie, clearedCookie } from './auth.js';
import { parseContent, currentContent, publishContent, validateContent, countContent } from './content.js';
import { userProgress, log, answerKey, ALL_PRACTICAL_SESSION_IDS, FOOD_QUIZ_ID } from './progress.js';
import { inviteCode, rotateInviteCode, codesMatch } from './invite.js';
import { json, mal, iso, rows, txt } from './util.js';
import SCENARIOS from './data/table-reading.json';

const BCRYPT_ROUNDS = 12;
const PRACTICAL_COUNT = ALL_PRACTICAL_SESSION_IDS.length;
const CATEGORIES = ['wine_glass', 'plate_progress', 'body_language', 'occasion'];

const SCENARIO_BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));
const CATEGORY_TOTALS = {};
for (const s of SCENARIOS) CATEGORY_TOTALS[s.category] = (CATEGORY_TOTALS[s.category] ?? 0) + 1;

const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role,
  position: u.position ?? null,
  goalType: u.goal_type ?? null,
  goalText: u.goal_text ?? null,
});

const lower = (v) => txt(v, 40).toLowerCase();

// Field limits and enums as lib/api-zod declares them. The old server rejected
// anything outside these with a 400, and the PWA relies on that: a lesson row
// written with a section other than wine/service would never count toward
// progress again, and nothing would ever flag it.
const LIMITS = { username: 40, password: 200, name: 80, position: 80, goalType: 60, goalText: 500, inviteCode: 60 };
const SECTIONS = ['wine', 'service'];
const QUIZ_SECTIONS = ['wine', 'service', 'food'];
const RESOURCE_TYPES = ['video', 'article'];
const DECK_TYPES = ['wine', 'service', 'pairing'];
const oneOf = (v, allowed) => (allowed.includes(v) ? v : null);

async function body(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/* ── routes ──────────────────────────────────────────────────────────────── */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Everything else is the PWA, served from ./public by the assets binding.
    if (!path.startsWith('/api/') && !path.startsWith('/auth/')) return env.ASSETS.fetch(request);

    try {
      return await route(request, env, url, path.replace(/^\/api/, '') || '/');
    } catch (err) {
      // Log the whole error, tell the client nothing: a stack trace is not a
      // response body.
      console.error('unhandled', path, err && err.stack ? err.stack : String(err));
      return mal('Internal server error', 500);
    }
  },
};

async function route(request, env, url, p) {
  const method = request.method;
  const seg = p.split('/').filter(Boolean);

  /* ── health ─────────────────────────────────────────────────────────── */
  // Answers before the configuration check below, so it can report the problem
  // rather than being silenced by it. This is what to curl after a deploy.
  if (method === 'GET' && (p === '/health' || p === '/healthz')) {
    const config = secretOk(env) ? 'ok' : 'JWT_SECRET missing or under 32 characters';
    try {
      await env.DB.prepare('SELECT 1').first();
      return config === 'ok' ? json({ status: 'ok', db: 'ok', config })
                             : json({ status: 'degraded', db: 'ok', config }, 503);
    } catch (err) {
      console.error('health', err);
      return json({ status: 'degraded', db: 'down', config }, 503);
    }
  }

  // Fail closed if the session secret was never set on the Worker. Without this
  // every sign-in dies as an opaque 500 — a zero-length HMAC key throws — and a
  // short secret would sign real staff sessions with something guessable.
  // It is a secret, so it is not in wrangler.jsonc: Worker -> Settings ->
  // Variables and Secrets.
  if (!secretOk(env)) {
    console.error('JWT_SECRET is missing or shorter than 32 characters; refusing to serve the API');
    return mal('Server is not configured', 503);
  }

  /* ── the Connecteam integration: bearer token, read-only, never writes ── */
  if (method === 'GET' && p === '/integrations/dos-buhos/team-progress') {
    const expected = env.TEAM_PROGRESS_TOKEN;
    if (!expected) return mal('Integration token is not configured', 503);
    if (!bearerMatches(request.headers.get('authorization'), expected)) return mal('Unauthorized', 401);

    const staff = rows(await env.DB.prepare("SELECT id, username, name FROM users WHERE role = 'staff' ORDER BY id").all());
    const members = [];
    for (const u of staff) {
      const pr = await userProgress(env, u.id, { readOnly: true });
      members.push({
        id: u.id,
        name: u.name,
        username: u.username,
        // somma accounts have no email field; some usernames happen to be
        // emails and are surfaced here as a convenience. Match on id, it is stable.
        email: u.username.includes('@') ? u.username : null,
        active: true,
        wineProgress: pr.wine.completionPct,
        serviceProgress: pr.service.completionPct,
        attendanceProgress: Math.min(100, Math.round((pr.practicalSessions.length / PRACTICAL_COUNT) * 100)),
        quizAverage: Math.round(((pr.wine.quizAverage ?? 0) + (pr.service.quizAverage ?? 0)) / 2),
        certified: !!pr.certifiedAt,
      });
    }
    return json({ updatedAt: new Date().toISOString(), members });
  }

  /* ── signing in ─────────────────────────────────────────────────────── */
  if (method === 'POST' && (p === '/auth/login' || p === '/auth/signup')) {
    const b = await body(request);
    if (!b) return mal('Invalid request');

    if (p === '/auth/login') {
      const username = lower(b.username);
      const password = String(b.password ?? '');
      if (!username || !password) return mal('Invalid request');

      const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
      // Same message either way: never reveal which half was wrong.
      if (!user) return mal('Invalid username or password', 401);
      if (!(await bcrypt.compare(password, user.password_hash))) return mal('Invalid username or password', 401);

      const token = await signSession({ userId: user.id, role: user.role }, env.JWT_SECRET);
      return json({ user: publicUser(user), token }, 200, { 'set-cookie': sessionCookie(token) });
    }

    // Signup is gated on the shared team invite code.
    if (!codesMatch(b.inviteCode, await inviteCode(env))) return mal('Código de invitación inválido.', 403);

    const username = lower(b.username);
    const name = txt(b.name, LIMITS.name);
    const password = String(b.password ?? '');
    if (username.length < 3 || username.length > LIMITS.username) return mal('El usuario debe tener al menos 3 caracteres.');
    if (!name) return mal('El nombre no puede estar vacío.');
    if (password.length < 6 || password.length > LIMITS.password) return mal('La contraseña debe tener al menos 6 caracteres.');

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    // The unique index on username settles the race between two people
    // signing up with the same name at once.
    const created = await env.DB.prepare(
      `INSERT OR IGNORE INTO users (username, password_hash, name, role, position, goal_type, goal_text)
       VALUES (?, ?, ?, 'staff', ?, ?, ?) RETURNING *`,
    ).bind(username, hash, name, txt(b.position, LIMITS.position) || null, txt(b.goalType, LIMITS.goalType) || null, txt(b.goalText, LIMITS.goalText) || null).first();
    if (!created) return mal('Ese usuario ya existe. Elige otro nombre de usuario.', 409);

    const token = await signSession({ userId: created.id, role: created.role }, env.JWT_SECRET);
    return json({ user: publicUser(created), token }, 201, { 'set-cookie': sessionCookie(token) });
  }

  if (method === 'POST' && p === '/auth/logout') {
    return json({ ok: true }, 200, { 'set-cookie': clearedCookie });
  }

  /* ── everything past here needs a session ───────────────────────────── */
  const me = await whoami(request, env);
  if (!me) return mal('Unauthorized', 401);
  const admin = () => me.admin;

  if (p === '/auth/me') {
    if (method === 'GET') {
      const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first();
      if (!user) return mal('User not found', 401);
      return json(publicUser(user));
    }
    if (method === 'PATCH') {
      const b = await body(request);
      if (!b) return mal('Invalid request');
      const sets = [], binds = [];
      if (b.name !== undefined) {
        const name = txt(b.name, LIMITS.name);
        if (!name) return mal('El nombre no puede estar vacío.');
        sets.push('name = ?'); binds.push(name);
      }
      if (b.username !== undefined) {
        const username = lower(b.username);
        if (username.length < 3 || username.length > LIMITS.username) return mal('El usuario debe tener al menos 3 caracteres.');
        sets.push('username = ?'); binds.push(username);
      }
      if (sets.length === 0) return mal('Nada que actualizar.');

      const taken = b.username !== undefined
        ? await env.DB.prepare('SELECT id FROM users WHERE username = ? AND id <> ?').bind(lower(b.username), me.id).first()
        : null;
      if (taken) return mal('Ese usuario ya existe. Elige otro nombre de usuario.', 409);

      const updated = await env.DB.prepare(
        `UPDATE users SET ${sets.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? RETURNING *`,
      ).bind(...binds, me.id).first();
      if (!updated) return mal('User not found', 401);
      return json(publicUser(updated));
    }
  }

  if (method === 'POST' && p === '/auth/me/password') {
    const b = await body(request);
    if (!b) return mal('Invalid request');
    const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first();
    if (!user) return mal('User not found', 401);
    if (!(await bcrypt.compare(String(b.currentPassword ?? ''), user.password_hash))) {
      return mal('La contraseña actual es incorrecta.', 403);
    }
    const next = String(b.newPassword ?? '');
    if (next.length < 6 || next.length > LIMITS.password) return mal('La contraseña debe tener al menos 6 caracteres.');
    await env.DB.prepare(
      "UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?",
    ).bind(await bcrypt.hash(next, BCRYPT_ROUNDS), me.id).run();
    return json({ ok: true });
  }

  /* ── the curriculum ─────────────────────────────────────────────────── */
  if (method === 'GET' && p === '/content') {
    return json(parseContent(await currentContent(env)));
  }

  if (method === 'GET' && p === '/content/download') {
    if (!admin()) return mal('Forbidden', 403);
    return new Response(await currentContent(env), {
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'content-disposition': 'attachment; filename="training-content.md"',
        'cache-control': 'no-store',
      },
    });
  }

  if (method === 'POST' && (p === '/content/upload' || p === '/content/confirm-import')) {
    if (!admin()) return mal('Forbidden', 403);
    const b = await body(request);
    const content = typeof b?.content === 'string' ? b.content : null;
    if (!content) return json({ error: 'Invalid request', missingSections: [] }, 400);

    const check = validateContent(content);
    if (!check.valid) {
      return json({ error: 'Validation failed — required sections are missing', missingSections: check.missingSections }, 400);
    }
    // /upload is the dry run the admin screen shows before committing.
    if (p === '/content/upload') return json({ valid: true, ...countContent(content), errors: [] });

    await publishContent(env, content, me.id);
    return json({ ok: true });
  }

  /* ── a staff member's own progress ──────────────────────────────────── */
  if (method === 'GET' && p === '/progress/me') return json(await userProgress(env, me.id));

  if (method === 'POST' && p === '/progress/lesson') {
    const b = await body(request);
    const lessonId = txt(b?.lessonId, 200);
    const section = oneOf(txt(b?.section, 40), SECTIONS);
    if (!lessonId || !section) return mal('Invalid request');
    // Idempotent: the unique index on (user_id, lesson_id, section) absorbs a
    // double tap, which happens plenty on a phone.
    const r = await env.DB.prepare(
      'INSERT OR IGNORE INTO lesson_completions (user_id, lesson_id, section) VALUES (?, ?, ?)',
    ).bind(me.id, lessonId, section).run();
    if (r.meta.changes > 0) await log(env, me.id, `Completed lesson: ${lessonId}`);
    return json(await userProgress(env, me.id));
  }

  if (method === 'DELETE' && seg[0] === 'progress' && seg[1] === 'lesson' && seg[2]) {
    const lessonId = decodeURIComponent(seg.slice(2).join('/'));
    const r = await env.DB.prepare('DELETE FROM lesson_completions WHERE user_id = ? AND lesson_id = ?').bind(me.id, lessonId).run();
    if (r.meta.changes > 0) await log(env, me.id, `lesson_uncompleted: ${lessonId}`);
    return json(await userProgress(env, me.id));
  }

  if (method === 'POST' && p === '/progress/resource') {
    const b = await body(request);
    const resourceId = txt(b?.resourceId, 200);
    const resourceType = oneOf(txt(b?.resourceType, 40), RESOURCE_TYPES);
    if (!resourceId || !resourceType) return mal('Invalid request');
    const r = await env.DB.prepare(
      'INSERT OR IGNORE INTO resource_completions (user_id, resource_id, resource_type) VALUES (?, ?, ?)',
    ).bind(me.id, resourceId, resourceType).run();
    if (r.meta.changes > 0) await log(env, me.id, `resource_completed: ${resourceId}`);
    return json(await userProgress(env, me.id));
  }

  if (method === 'DELETE' && seg[0] === 'progress' && seg[1] === 'resource' && seg[2]) {
    const resourceId = decodeURIComponent(seg.slice(2).join('/'));
    const r = await env.DB.prepare('DELETE FROM resource_completions WHERE user_id = ? AND resource_id = ?').bind(me.id, resourceId).run();
    if (r.meta.changes > 0) await log(env, me.id, `resource_uncompleted: ${resourceId}`);
    return json(await userProgress(env, me.id));
  }

  if (method === 'POST' && p === '/progress/practical') {
    const b = await body(request);
    const sessionId = txt(b?.sessionId, 100);
    if (!sessionId) return mal('Invalid request');
    if (!ALL_PRACTICAL_SESSION_IDS.includes(sessionId)) return mal('Unknown practical session', 404);
    // Staff ask for verification; a manager grants it. OR IGNORE so asking twice
    // can never downgrade a row a manager already verified.
    const r = await env.DB.prepare(
      "INSERT OR IGNORE INTO practical_sessions (user_id, session_id, status) VALUES (?, ?, 'pending')",
    ).bind(me.id, sessionId).run();
    if (r.meta.changes > 0) await log(env, me.id, `Solicitó verificación: ${sessionId}`);
    return json(await userProgress(env, me.id));
  }

  if (method === 'POST' && p === '/progress/flashcards') {
    const b = await body(request);
    const deckType = oneOf(txt(b?.deckType, 40), DECK_TYPES);
    if (!deckType) return mal('Invalid request');
    const cardsViewed = Number.isFinite(Number(b?.cardsViewed)) ? Math.max(0, Math.trunc(Number(b.cardsViewed))) : 0;
    await env.DB.prepare('INSERT INTO flashcard_sessions (user_id, deck_type, cards_viewed) VALUES (?, ?, ?)')
      .bind(me.id, deckType, cardsViewed).run();
    await log(env, me.id, `Completed flashcard session: ${deckType} (${cardsViewed} cards)`);
    return json(await userProgress(env, me.id));
  }

  if (method === 'POST' && p === '/progress/quiz') {
    const b = await body(request);
    const quizId = txt(b?.quizId, 200);
    const section = oneOf(txt(b?.section, 40), QUIZ_SECTIONS);
    const answers = Array.isArray(b?.answers) ? b.answers : null;
    if (!quizId || !section || !answers) return mal('Invalid request');

    const content = quizId === FOOD_QUIZ_ID ? null : parseContent(await currentContent(env));
    const { key, found, sectionQuizzes, quiz } = answerKey(content ?? { quizzes: [], serviceQuizzes: [] }, quizId);
    if (!found) return mal('Quiz not found', 404);

    // Clients submit one sub-quiz per session under its own id. Older clients
    // flattened every sub-quiz of a section into one submission under the first
    // sub-quiz's id — if the answer count matches the whole flattened section and
    // not this sub-quiz, grade section-wide so a stale phone still works.
    let correctAnswers = key;
    if (sectionQuizzes && quiz) {
      const flattened = sectionQuizzes.flatMap((q) => q.questions);
      if (answers.length === flattened.length && answers.length !== quiz.questions.length) {
        correctAnswers = flattened.map((q) => q.correctIndex);
      }
    }

    let score = 0;
    for (let i = 0; i < correctAnswers.length; i++) if (answers[i] === correctAnswers[i]) score++;
    const total = correctAnswers.length;
    const percentage = Math.round((score / total) * 100);

    // Attempts are append-only: the whole history stays, and the best attempt is
    // what counts toward progress.
    await env.DB.prepare('INSERT INTO quiz_scores (user_id, quiz_id, section, score, total) VALUES (?, ?, ?, ?, ?)')
      .bind(me.id, quizId, section, score, total).run();
    await log(env, me.id, `Completed quiz: ${quizId} (${percentage}%)`);

    return json({ score, total, percentage, passed: percentage >= 70, correctAnswers });
  }

  /* ── the floor: who is where ────────────────────────────────────────── */
  if (method === 'GET' && p === '/leaderboard') {
    const staff = rows(await env.DB.prepare("SELECT id, name FROM users WHERE role = 'staff' ORDER BY id").all());
    const entries = [];
    for (const u of staff) {
      const pr = await userProgress(env, u.id);
      const overallProgress = Math.round((pr.wine.completionPct + pr.service.completionPct) / 2);
      // Quiz proficiency for the composite: the mean of the two section
      // aggregates, each already averaged over all of that section's quizzes.
      // Mirrors the Quiz tile on the home page rather than taking the better half.
      const bestQuizScore = Math.round(((pr.wine.quizAverage ?? 0) + (pr.service.quizAverage ?? 0)) / 2);
      const practicalsDone = pr.practicalSessions.length;
      entries.push({
        userId: u.id,
        name: u.name,
        overallProgress,
        wineProgress: pr.wine.completionPct,
        serviceProgress: pr.service.completionPct,
        bestQuizScore,
        practicalsDone,
        flashcardSessions: pr.flashcardCount,
        certified: !!pr.certifiedAt,
        score: Math.round(overallProgress * 0.4 + bestQuizScore * 0.3 + (practicalsDone / PRACTICAL_COUNT) * 100 * 0.3),
      });
    }
    entries.sort((a, b) => b.score - a.score);
    return json(entries.map((e, i) => ({ ...e, rank: i + 1 })));
  }

  if (method === 'GET' && p === '/activity/recent') {
    const feed = rows(await env.DB.prepare(
      `SELECT a.id, a.user_id, a.action, a.created_at, u.name AS user_name
         FROM activity_log a JOIN users u ON u.id = a.user_id
        ORDER BY a.created_at DESC LIMIT 60`,
    ).all());

    const content = parseContent(await currentContent(env));
    const titles = new Map();
    for (const l of [...content.lessons, ...content.brandStory, ...content.serviceTraining]) titles.set(l.id, l.title);

    const items = [];
    for (const row of feed) {
      const message = humanize(row.action, titles);
      if (!message) continue;
      items.push({ id: row.id, userId: row.user_id, userName: row.user_name, message, timestamp: iso(row.created_at) });
      if (items.length >= 20) break;
    }
    return json(items);
  }

  /* ── lectura de mesa ────────────────────────────────────────────────── */
  if (method === 'GET' && p === '/table-reading/scenarios') return json({ scenarios: SCENARIOS });

  if (method === 'POST' && p === '/table-reading/attempts') {
    const b = await body(request);
    const scenarioId = Number(b?.scenarioId);
    const choiceIndex = Number(b?.choiceIndex);
    const scenario = SCENARIO_BY_ID.get(scenarioId);
    if (!scenario || !Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= scenario.options.length) {
      return mal('Scenario or option not found', 404);
    }
    const correctIndex = scenario.options.findIndex((o) => o.correct);
    const correct = choiceIndex === correctIndex;
    // Append-only, so first-attempt accuracy stays honest.
    await env.DB.prepare(
      'INSERT INTO table_reading_attempts (user_id, scenario_id, category, choice_index, correct) VALUES (?, ?, ?, ?, ?)',
    ).bind(me.id, scenarioId, scenario.category, choiceIndex, correct ? 1 : 0).run();
    return json({ correct, correctIndex });
  }

  if (method === 'GET' && p === '/table-reading/my-stats') {
    const attempts = rows(await env.DB.prepare(
      `SELECT scenario_id, category, correct FROM table_reading_attempts
        WHERE user_id = ? ORDER BY created_at ASC, id ASC`,
    ).bind(me.id).all()).map(asAttempt);
    const { masteredIds, byCategory } = categoryStats(attempts);
    return json({
      totalScenarios: SCENARIOS.length,
      masteredScenarioIds: [...masteredIds].sort((a, b) => a - b),
      totalAttempts: attempts.length,
      byCategory,
    });
  }

  /* ── admin ──────────────────────────────────────────────────────────── */
  if (p.startsWith('/admin')) {
    if (!admin()) return mal('Forbidden', 403);
    return adminRoute(request, env, p, seg, method, me);
  }

  return mal('Not found', 404);
}

/* ── admin routes ────────────────────────────────────────────────────────── */

async function adminRoute(request, env, p, seg, method, me) {
  if (method === 'GET' && p === '/admin/invite') return json({ code: await inviteCode(env) });
  if (method === 'POST' && p === '/admin/invite/rotate') return json({ code: await rotateInviteCode(env) });

  if (method === 'GET' && p === '/admin/users') {
    const staff = rows(await env.DB.prepare("SELECT * FROM users WHERE role = 'staff' ORDER BY id").all());
    const out = [];
    for (const user of staff) {
      const pr = await userProgress(env, user.id);
      const last = await env.DB.prepare(
        'SELECT created_at FROM activity_log WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      ).bind(user.id).first();
      out.push({
        user: { id: user.id, username: user.username, name: user.name, role: user.role },
        wine: pr.wine,
        service: pr.service,
        lastActivity: last ? iso(last.created_at) : null,
        createdAt: iso(user.created_at),
        weakAreas: Object.entries(pr.quizScores).filter(([, s]) => s < 70).map(([id]) => id),
        quizScores: pr.quizScores,
        practicalSessions: pr.practicalSessions,
        pendingPracticalSessions: pr.pendingPracticalSessions,
        flashcardCount: pr.flashcardCount,
      });
    }
    return json(out);
  }

  if (method === 'GET' && p === '/admin/practical-requests') {
    const reqs = rows(await env.DB.prepare(
      `SELECT ps.user_id, u.name AS user_name, u.username, ps.session_id, ps.completed_at
         FROM practical_sessions ps JOIN users u ON u.id = ps.user_id
        WHERE ps.status = 'pending' ORDER BY ps.completed_at DESC`,
    ).all());
    return json(reqs.map((r) => ({
      userId: r.user_id, userName: r.user_name, username: r.username, sessionId: r.session_id, requestedAt: iso(r.completed_at),
    })));
  }

  if (method === 'POST' && p === '/admin/practical/verify') {
    const b = await body(request);
    const userId = Number(b?.userId);
    const sessionId = txt(b?.sessionId, 100);
    if (!Number.isInteger(userId) || !sessionId) return mal('Invalid request');
    if (!ALL_PRACTICAL_SESSION_IDS.includes(sessionId)) return mal('Session not found', 404);

    const target = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(userId).first();
    if (!target) return mal('User not found', 404);

    const existing = await env.DB.prepare(
      'SELECT status FROM practical_sessions WHERE user_id = ? AND session_id = ?',
    ).bind(userId, sessionId).first();

    await env.DB.prepare(
      `INSERT INTO practical_sessions (user_id, session_id, status, verified_at, verified_by)
       VALUES (?, ?, 'verified', strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?)
       ON CONFLICT(user_id, session_id) DO UPDATE SET
         status = 'verified', verified_at = excluded.verified_at, verified_by = excluded.verified_by`,
    ).bind(userId, sessionId, me.id).run();

    // Logged under the staff member's id so it lands in their own history.
    // Skipped when it was already verified, so repeated clicks stay quiet.
    if (!existing || existing.status !== 'verified') await log(env, userId, `Sesión verificada: ${sessionId}`);
    return json({ ok: true });
  }

  if (method === 'POST' && p === '/admin/practical/reject') {
    const b = await body(request);
    const userId = Number(b?.userId);
    const sessionId = txt(b?.sessionId, 100);
    if (!Number.isInteger(userId) || !sessionId) return mal('Invalid request');
    // Guarded on 'pending' so a stale reject can never wipe a verified row.
    const r = await env.DB.prepare(
      "DELETE FROM practical_sessions WHERE user_id = ? AND session_id = ? AND status = 'pending'",
    ).bind(userId, sessionId).run();
    if (r.meta.changes > 0) await log(env, userId, `Verificación rechazada: ${sessionId}`);
    return json({ ok: true });
  }

  if (method === 'GET' && p === '/admin/dashboard') {
    const users = rows(await env.DB.prepare('SELECT id, name, role FROM users ORDER BY id').all());
    const staff = users.filter((u) => u.role === 'staff');
    const all = [];
    for (const u of staff) all.push(await userProgress(env, u.id));

    const totalStaff = staff.length;
    const mean = (pick) => (totalStaff > 0 ? Math.round(all.reduce((a, p) => a + pick(p), 0) / totalStaff) : 0);

    const feed = rows(await env.DB.prepare(
      'SELECT user_id, action, created_at FROM activity_log ORDER BY created_at DESC LIMIT 10',
    ).all());

    const weak = {};
    for (const pr of all) {
      for (const [quizId, s] of Object.entries(pr.quizScores)) if (s < 70) weak[quizId] = (weak[quizId] ?? 0) + 1;
    }

    return json({
      totalStaff,
      averageWineProgress: mean((p) => p.wine.completionPct),
      averageServiceProgress: mean((p) => p.service.completionPct),
      staffAtLevel3Plus: all.filter((p) => p.wine.level >= 3 || p.service.level >= 3).length,
      recentActivity: feed.map((row) => ({
        userId: row.user_id,
        userName: users.find((u) => u.id === row.user_id)?.name ?? 'Unknown',
        action: row.action,
        timestamp: iso(row.created_at),
      })),
      topWeakAreas: Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id),
    });
  }

  if (method === 'POST' && p === '/admin/users') {
    const b = await body(request);
    const username = lower(b?.username);
    const name = txt(b?.name, LIMITS.name);
    const password = String(b?.password ?? '');
    const role = b?.role === 'admin' ? 'admin' : 'staff';
    if (username.length < 3 || username.length > LIMITS.username || !name || password.length < 6) return mal('Invalid request');

    const created = await env.DB.prepare(
      `INSERT OR IGNORE INTO users (username, password_hash, name, role, position, goal_type, goal_text)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    ).bind(username, await bcrypt.hash(password, BCRYPT_ROUNDS), name, role,
      txt(b?.position, LIMITS.position) || null, txt(b?.goalType, LIMITS.goalType) || null, txt(b?.goalText, LIMITS.goalText) || null).first();
    if (!created) return mal('Ese nombre de usuario ya está en uso.', 409);
    return json(publicUser(created), 201);
  }

  if (seg[0] === 'admin' && seg[1] === 'users' && seg[2]) {
    const id = parseInt(seg[2], 10);
    if (Number.isNaN(id)) return mal('Invalid id');
    const existing = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
    if (!existing) return mal('User not found', 404);

    const lastAdmin = async () => {
      const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").first();
      return Number(r.n) <= 1;
    };

    if (method === 'PATCH') {
      const b = await body(request);
      if (!b) return mal('Invalid request');
      // Never let the last admin be demoted: somebody has to be able to get back in.
      if (b.role === 'staff' && existing.role === 'admin' && (await lastAdmin())) {
        return mal('No puedes quitar el último administrador.');
      }
      const sets = ["updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')"], binds = [];
      if (b.name !== undefined) { sets.push('name = ?'); binds.push(txt(b.name, LIMITS.name)); }
      if (b.role !== undefined) { sets.push('role = ?'); binds.push(b.role === 'admin' ? 'admin' : 'staff'); }
      if (b.position !== undefined) { sets.push('position = ?'); binds.push(txt(b.position, LIMITS.position) || null); }
      if (b.goalType !== undefined) { sets.push('goal_type = ?'); binds.push(txt(b.goalType, LIMITS.goalType) || null); }
      if (b.goalText !== undefined) { sets.push('goal_text = ?'); binds.push(txt(b.goalText, LIMITS.goalText) || null); }
      if (b.password) { sets.push('password_hash = ?'); binds.push(await bcrypt.hash(String(b.password), BCRYPT_ROUNDS)); }

      const updated = await env.DB.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ? RETURNING *`)
        .bind(...binds, id).first();
      return json(publicUser(updated));
    }

    if (method === 'DELETE') {
      if (id === me.id) return mal('No puedes eliminar tu propio usuario.');
      if (existing.role === 'admin' && (await lastAdmin())) return mal('No puedes eliminar al último administrador.');
      // The schema cascades: their completions, scores and activity go too.
      await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  if (method === 'GET' && p === '/admin/table-reading') {
    const staff = rows(await env.DB.prepare("SELECT id, name, username FROM users WHERE role = 'staff' ORDER BY id").all());
    const staffIds = new Set(staff.map((u) => u.id));
    // Staff-only report: drop admin and test attempts so the team numbers match the list.
    const attempts = rows(await env.DB.prepare(
      `SELECT user_id, scenario_id, category, correct, created_at FROM table_reading_attempts
        ORDER BY created_at ASC, id ASC`,
    ).all()).filter((a) => staffIds.has(a.user_id)).map((a) => ({ ...asAttempt(a), userId: a.user_id, createdAt: a.created_at }));

    const byUser = new Map();
    for (const a of attempts) byUser.set(a.userId, [...(byUser.get(a.userId) || []), a]);

    // Team-wide first-attempt accuracy, all staff pooled.
    const teamFirst = new Map();
    for (const a of attempts) {
      const k = `${a.userId}:${a.scenarioId}`;
      if (!teamFirst.has(k)) teamFirst.set(k, a.correct);
    }
    const teamByCategory = CATEGORIES.map((category) => {
      const masteredKeys = new Set();
      for (const a of attempts) {
        if (a.category !== category) continue;
        const k = `${a.userId}:${a.scenarioId}`;
        if (a.correct) masteredKeys.add(k);
      }
      let firstAttempts = 0, firstCorrect = 0;
      for (const [k, wasCorrect] of teamFirst) {
        const scenario = SCENARIO_BY_ID.get(Number(k.split(':')[1]));
        if (!scenario || scenario.category !== category) continue;
        firstAttempts++;
        if (wasCorrect) firstCorrect++;
      }
      return { category, total: CATEGORY_TOTALS[category] ?? 0, mastered: masteredKeys.size, firstAttempts, firstCorrect };
    });

    const users = staff.map((user) => {
      const mine = byUser.get(user.id) ?? [];
      const { masteredIds, byCategory } = categoryStats(mine);
      let firstAttempts = 0, firstCorrect = 0;
      for (const c of byCategory) { firstAttempts += c.firstAttempts; firstCorrect += c.firstCorrect; }
      // Weakest = lowest first-attempt accuracy among the categories they tried.
      let weakestCategory = null, weakest = Number.POSITIVE_INFINITY;
      for (const c of byCategory) {
        if (c.firstAttempts === 0) continue;
        const acc = c.firstCorrect / c.firstAttempts;
        if (acc < weakest) { weakest = acc; weakestCategory = c.category; }
      }
      const last = mine.length > 0 ? mine[mine.length - 1] : null;
      return {
        userId: user.id,
        name: user.name,
        username: user.username,
        totalAttempts: mine.length,
        mastered: masteredIds.size,
        firstAttempts,
        firstCorrect,
        weakestCategory,
        lastAttemptAt: last ? iso(last.createdAt) : null,
      };
    });
    users.sort((a, b) => b.mastered - a.mastered || b.totalAttempts - a.totalAttempts);

    return json({
      totalScenarios: SCENARIOS.length,
      participants: users.filter((u) => u.totalAttempts > 0).length,
      teamByCategory,
      users,
    });
  }

  return mal('Not found', 404);
}

/* ── helpers ─────────────────────────────────────────────────────────────── */

const secretOk = (env) => typeof env.JWT_SECRET === 'string' && env.JWT_SECRET.length >= 32;

// D1 stores the boolean as 0/1.
const asAttempt = (a) => ({ scenarioId: a.scenario_id, category: a.category, correct: !!a.correct });

/** Per-category stats from one person's attempts, oldest first. */
function categoryStats(attempts) {
  const masteredIds = new Set();
  const firstByScenario = new Map();
  for (const a of attempts) {
    if (a.correct) masteredIds.add(a.scenarioId);
    if (!firstByScenario.has(a.scenarioId)) firstByScenario.set(a.scenarioId, a.correct);
  }
  const byCategory = CATEGORIES.map((category) => {
    let mastered = 0, firstAttempts = 0, firstCorrect = 0;
    for (const [scenarioId, wasCorrect] of firstByScenario) {
      const scenario = SCENARIO_BY_ID.get(scenarioId);
      if (!scenario || scenario.category !== category) continue;
      firstAttempts++;
      if (wasCorrect) firstCorrect++;
      if (masteredIds.has(scenarioId)) mastered++;
    }
    return { category, total: CATEGORY_TOTALS[category] ?? 0, mastered, firstAttempts, firstCorrect };
  });
  return { masteredIds, byCategory };
}

/** Constant-time bearer token comparison. */
function bearerMatches(header, expected) {
  if (!header || !header.startsWith('Bearer ')) return false;
  const a = new TextEncoder().encode(header.slice(7));
  const b = new TextEncoder().encode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const QUIZ_NAMES = {
  wine: 'Quiz de Vinos',
  service: 'Quiz de Servicio',
  'food-maridaje': 'Quiz de Alimentos y Maridaje',
};

const PRACTICAL_LABELS = {
  'cata-1': 'Cata Nv.1', 'cata-2': 'Cata Nv.2', 'cata-3': 'Cata Nv.3', 'cata-simulacro': 'Simulacro Cata',
  'servicio-cap-1': 'Servicio Nv.1', 'servicio-cap-2': 'Servicio Nv.2', 'servicio-cap-3': 'Servicio Nv.3',
  'servicio-simulacro': 'Simulacro Servicio',
  'menu-cap-1': 'Menú Nv.1', 'menu-cap-2': 'Menú Nv.2', 'menu-cap-3': 'Menú Nv.3', 'menu-simulacro': 'Simulacro Menú',
};

const humanizeSlug = (slug) => {
  const t = slug.replace(/[-_]+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/**
 * The activity feed, in Spanish, as staff read it. Returns null for actions that
 * should not be shown at all — an undo, or a rejected verification.
 */
function humanize(action, lessonTitles) {
  if (action.startsWith('resource_uncompleted')) return null;
  if (action.startsWith('lesson_uncompleted')) return null;
  if (action.startsWith('Verificación rechazada')) return null;

  const lesson = action.match(/^Completed lesson: (.+)$/);
  if (lesson) return `completó la lección «${lessonTitles.get(lesson[1]) ?? humanizeSlug(lesson[1])}»`;

  const quiz = action.match(/^Completed quiz: (.+) \((\d+)%\)$/);
  if (quiz) return `obtuvo ${quiz[2]}% en el ${QUIZ_NAMES[quiz[1]] ?? `Quiz de ${humanizeSlug(quiz[1])}`}`;

  if (action.startsWith('resource_completed')) {
    return action.includes('lectura-') ? 'leyó un artículo de la biblioteca' : 'vio un video de formación';
  }
  if (action.startsWith('Solicitó verificación')) return 'solicitó verificación de una práctica';
  if (action.startsWith('Sesión verificada')) {
    const s = action.match(/^Sesión verificada: (.+)$/);
    if (!s) return 'completó una sesión práctica';
    return `completó la práctica «${PRACTICAL_LABELS[s[1]] ?? humanizeSlug(s[1])}»`;
  }
  if (action === 'Certificación completa obtenida') return 'obtuvo la certificación completa';
  // Flashcard sessions are logged but deliberately not shown, as before.

  return null;
}
