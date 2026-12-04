// The training curriculum: one markdown document, parsed into lessons, wines,
// dishes, guest scripts, quizzes, resources, the brand story and the service
// track. Admins publish a new version from the app; the newest row in
// content_versions wins.
//
// Ported from server-express/src/lib/markdown-parser.ts. The parsing is
// deliberately unchanged — lesson and quiz ids are derived from their titles by
// slugify(), and lesson_completions, quiz_scores and resource_completions rows
// carried over from Replit reference those ids. Changing how a title becomes an
// id would silently orphan five years of staff progress.

/* ── the document ────────────────────────────────────────────────────────── */

/** The current curriculum markdown. Newest published version wins. */
export async function currentContent(env) {
  const row = await env.DB.prepare('SELECT content FROM content_versions ORDER BY id DESC LIMIT 1').first();
  return row ? row.content : '';
}

/** Saves a new published version. History is kept: nothing is overwritten. */
export async function publishContent(env, content, userId) {
  await env.DB.prepare('INSERT INTO content_versions (content, created_by) VALUES (?, ?)').bind(content, userId ?? null).run();
}

/* ── parsing ─────────────────────────────────────────────────────────────── */

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
}

function parseKeyValueBlock(lines) {
  const result = {};
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();
    if (key) result[key] = val;
  }
  return result;
}

function extractSection(md, header) {
  const regex = new RegExp(`^## ${header}\\s*$`, 'm');
  const match = md.search(regex);
  if (match === -1) return '';
  const start = match;
  const rest = md.slice(start + header.length + 4);
  const nextSection = rest.search(/^## /m);
  if (nextSection === -1) return md.slice(start);
  return md.slice(start, start + header.length + 4 + nextSection);
}

function splitByPrefix(section, prefix) {
  const regex = new RegExp(`^### ${prefix}:`, 'm');
  return section.split(regex).slice(1);
}

const list = (v, sep) => (v ?? '').split(sep).map((s) => s.trim()).filter(Boolean);

function parseLessons(md) {
  return splitByPrefix(extractSection(md, 'Lessons'), 'Lesson').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: slugify(title) || `lesson-${i}`,
      title,
      module: kv['Module'] ?? '',
      explanation: kv['Explanation'] ?? '',
      mentalShortcut: list(kv['MentalShortcut'], '|'),
      simplePhrase: kv['SimplePhrase'] ?? '',
      polishedPhrase: kv['PolishedPhrase'] ?? '',
      errorToAvoid: kv['ErrorToAvoid'] ?? '',
      miniExercise: kv['MiniExercise'] ?? '',
      restaurantExample: kv['RestaurantExample'] ?? '',
      guestPhrase: kv['GuestPhrase'] ?? '',
    };
  });
}

function parseWines(md) {
  return splitByPrefix(extractSection(md, 'Wines'), 'Wine').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const name = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: slugify(name) || `wine-${i}`,
      name,
      style: kv['Style'] ?? '',
      body: kv['Body'] ?? '',
      acidity: kv['Acidity'] ?? '',
      tannin: kv['Tannin'] ?? '',
      sweetness: kv['Sweetness'] ?? '',
      flavors: list(kv['Flavors'], ','),
      pairings: list(kv['Pairings'], ','),
      guestDescription: kv['GuestDescription'] ?? '',
      sellingNote: kv['SellingNote'] ?? '',
    };
  });
}

function parseDishes(md) {
  return splitByPrefix(extractSection(md, 'Dishes'), 'Dish').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const name = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: slugify(name) || `dish-${i}`,
      name,
      traits: list(kv['Traits'], ','),
      primaryWines: list(kv['PrimaryWines'], ','),
      secondaryWines: list(kv['SecondaryWines'], ','),
      avoidWines: list(kv['AvoidWines'], ','),
      whyItWorks: kv['WhyItWorks'] ?? '',
      guestScript: kv['GuestScript'] ?? '',
      altWhyItWorks: kv['AltWhyItWorks'] ?? '',
      altGuestScript: kv['AltGuestScript'] ?? '',
      staffNote: kv['StaffNote'] ?? '',
    };
  });
}

function parseScripts(md) {
  return splitByPrefix(extractSection(md, 'Guest Scripts'), 'Script').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const question = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: slugify(question) || `script-${i}`,
      question: kv['Question'] ?? question,
      simpleAnswer: kv['SimpleAnswer'] ?? '',
      polishedAnswer: kv['PolishedAnswer'] ?? '',
      followUp: kv['FollowUp'] ?? '',
    };
  });
}

function parseQuizzes(md, sectionHeader, section) {
  const regex = new RegExp(`^${sectionHeader}\\s*$`, 'm');
  const start = md.search(regex);
  if (start === -1) return [];
  const afterHeader = md.slice(start + sectionHeader.length);
  const nextSection = afterHeader.search(/^## /m);
  const sectionText = nextSection === -1 ? afterHeader : afterHeader.slice(0, nextSection);

  return sectionText.split(/^### Quiz:/m).slice(1).map((part, qi) => {
    const lines = part.split('\n');
    const title = lines[0].trim();
    const kv = parseKeyValueBlock(lines.slice(1));
    const questions = part.split(/^Q:/m).slice(1).map((qBlock, qIdx) => {
      const qLines = qBlock.split('\n');
      const pick = (label) => qLines.find((l) => l.startsWith(label))?.replace(label, '').trim() ?? '';
      return {
        id: `q-${qi}-${qIdx}`,
        question: qLines[0].trim(),
        options: list(pick('Options:'), '|'),
        correctIndex: parseInt(pick('Correct:') || '0', 10),
        explanation: pick('Explanation:'),
      };
    });
    return { id: slugify(title) || `quiz-${qi}`, title, lessonId: kv['LessonId'] ?? '', section, questions };
  });
}

function parseResources(md) {
  return splitByPrefix(extractSection(md, 'Resources'), 'Resource').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: kv['Id'] || slugify(title) || `resource-${i}`,
      title,
      category: kv['Category'] ?? '',
      link: kv['Link'] ?? '',
      duration: kv['Duration'] ?? '',
      whyWatch: kv['WhyWatch'] ?? '',
      language: kv['Language'] ?? 'es',
    };
  });
}

function parseBrandStory(md) {
  return splitByPrefix(extractSection(md, 'Brand Story'), 'Brand Story Lesson').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: slugify(title) || `brand-${i}`,
      title,
      content: list(kv['Content'], '||').join('\n\n'),
      keyPoints: list(kv['KeyPoints'], '|'),
    };
  });
}

function parseServiceTraining(md) {
  return splitByPrefix(extractSection(md, 'Service Training'), 'Service Lesson').map((part, i) => {
    const [titleLine, ...rest] = part.trim().split('\n');
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter((l) => l.trim()));
    return {
      id: slugify(title) || `service-${i}`,
      title,
      module: kv['Module'] ?? '',
      book: kv['Book'] ?? '',
      explanation: kv['Explanation'] ?? '',
      format: kv['Format']?.trim().toLowerCase() === 'bullets' ? 'bullets' : 'steps',
      steps: list(kv['Steps'], '|'),
      behaviorRules: list(kv['BehaviorRules'], '|'),
      keyPhrases: list(kv['KeyPhrases'], '|'),
      guestImpact: kv['GuestImpact'] ?? '',
    };
  });
}

export function parseContent(md) {
  return {
    lessons: parseLessons(md),
    wines: parseWines(md),
    dishes: parseDishes(md),
    scripts: parseScripts(md),
    quizzes: parseQuizzes(md, '## Quizzes', 'wine'),
    resources: parseResources(md),
    brandStory: parseBrandStory(md),
    serviceTraining: parseServiceTraining(md),
    serviceQuizzes: parseQuizzes(md, '## Service Quizzes', 'service'),
  };
}

const REQUIRED = [
  '# Dos Búhos Wine Training Content',
  '## Lessons',
  '## Wines',
  '## Dishes',
  '## Guest Scripts',
  '## Quizzes',
  '## Resources',
  '## Brand Story',
  '## Service Training',
  '## Service Quizzes',
];

export function validateContent(md) {
  const missingSections = REQUIRED.filter((s) => !md.includes(s));
  return { valid: missingSections.length === 0, missingSections };
}

export function countContent(md) {
  const p = parseContent(md);
  return {
    lessonCount: p.lessons.length,
    wineCount: p.wines.length,
    dishCount: p.dishes.length,
    scriptCount: p.scripts.length,
    quizCount: p.quizzes.length + p.serviceQuizzes.length,
    resourceCount: p.resources.length,
    serviceCount: p.serviceTraining.length,
  };
}
