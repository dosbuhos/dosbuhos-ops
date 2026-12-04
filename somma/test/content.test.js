// The curriculum parser. Lesson, quiz and resource ids are derived from their
// titles, and the staff progress carried over from Replit references those ids,
// so a change in how a title becomes an id silently orphans years of progress.
// These are the ids that were live in D1 on 2026-12-03.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseContent, validateContent, countContent } from '../src/content.js';

const md = readFileSync(new URL('../server-express/training-content.md', import.meta.url), 'utf-8');
const content = parseContent(md);

test('the bundled curriculum has every required section', () => {
  assert.deepEqual(validateContent(md), { valid: true, missingSections: [] });
});

test('a document missing a section names it', () => {
  const r = validateContent('# Dos Búhos Wine Training Content\n\n## Lessons\n');
  assert.equal(r.valid, false);
  assert.ok(r.missingSections.includes('## Wines'));
});

test('counts match what the admin screen reported at Replit', () => {
  assert.deepEqual(countContent(md), {
    lessonCount: 24,
    wineCount: 24,
    dishCount: 18,
    scriptCount: 10,
    quizCount: 31,
    resourceCount: 25,
    serviceCount: 74,
  });
});

test('wine progress counts the 4 brand story chapters alongside the 24 lessons', () => {
  assert.equal(content.lessons.length, 24);
  assert.equal(content.brandStory.length, 4);
  assert.equal(content.serviceTraining.length, 74);
});

test('ids keep the accent-stripping shape the stored rows use', () => {
  const ids = new Set([
    ...content.lessons.map((l) => l.id),
    ...content.brandStory.map((b) => b.id),
    ...content.serviceTraining.map((s) => s.id),
  ]);
  // 102 distinct lesson_id values exist in lesson_completions; all of them are here.
  assert.equal(ids.size, 102);
  for (const id of [
    'introduccin-al-vino',               // "Introducción al Vino" — ó dropped, not transliterated
    'cmo-leer-un-vino',
    'los-orgenes-de-dos-bhos',
    'pequeos-gestos-gran-efecto',
    'reconocer-y-escuchar---resolucin-de-conflictos',
    'la-regla-955',
  ]) assert.ok(ids.has(id), `missing lesson id ${id}`);
});

test('quiz ids and answer keys survive the port', () => {
  const quizIds = new Set([...content.quizzes.map((q) => q.id), ...content.serviceQuizzes.map((q) => q.id)]);
  assert.equal(quizIds.size, 31);
  for (const id of ['historia-dos-bhos', 'cmo-catar-vino', 'biblioteca-el-poder-de-los-momentos',
    'quiz-de-lneas-y-catlogo-set-1-identificacin-de-lnea']) {
    assert.ok(quizIds.has(id), `missing quiz id ${id}`);
  }
  for (const q of [...content.quizzes, ...content.serviceQuizzes]) {
    assert.ok(q.questions.length > 0, `${q.id} has no questions`);
    for (const question of q.questions) {
      assert.ok(Number.isInteger(question.correctIndex), `${q.id} ${question.id} has no correct index`);
      assert.ok(question.correctIndex >= 0 && question.correctIndex < question.options.length,
        `${q.id} ${question.id} correctIndex ${question.correctIndex} is outside its ${question.options.length} options`);
    }
  }
});

test('lessons keep the fields the app renders', () => {
  const lesson = content.lessons.find((l) => l.id === 'introduccin-al-vino');
  assert.equal(lesson.module, 'Wine Basics');
  assert.ok(lesson.explanation.length > 50);
  assert.ok(lesson.mentalShortcut.length >= 2, 'mental shortcut splits on |');
  assert.ok(lesson.simplePhrase.startsWith('"'));
});

test('service lessons pick up their format, steps and phrases', () => {
  const withSteps = content.serviceTraining.filter((s) => s.steps.length > 0);
  assert.ok(withSteps.length > 0);
  for (const s of content.serviceTraining) assert.ok(s.format === 'steps' || s.format === 'bullets');
});

test('resources carry an explicit Id when the markdown gives one', () => {
  const ids = content.resources.map((r) => r.id);
  assert.equal(ids.length, 25);
  assert.ok(ids.includes('hugo-dacosta-tedx'));
  assert.ok(ids.includes('dosbuhos-recorrido-sma'));
});

test('an empty document parses to empty lists rather than throwing', () => {
  const empty = parseContent('');
  assert.deepEqual(empty.lessons, []);
  assert.deepEqual(empty.quizzes, []);
  assert.deepEqual(empty.serviceTraining, []);
});
