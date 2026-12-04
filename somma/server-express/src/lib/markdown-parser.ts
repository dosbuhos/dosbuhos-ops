import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logger } from "./logger";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONTENT_FILE = path.resolve(
  process.env.CONTENT_FILE_PATH ?? path.join(__dirname, "../training-content.md"),
);

export function getContentFilePath() {
  return CONTENT_FILE;
}

/**
 * Reads the bundled training-content.md file. This is used only as the initial
 * seed source for the database (see content-store.ts); at runtime the content
 * source of truth is the `content_versions` table.
 */
export function readContentFile(): string {
  try {
    return fs.readFileSync(CONTENT_FILE, "utf-8");
  } catch (err) {
    logger.error({ err }, "Failed to read content file");
    return "";
  }
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function parseKeyValueBlock(lines: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();
    if (key) result[key] = val;
  }
  return result;
}

function extractSection(md: string, header: string): string {
  const regex = new RegExp(`^## ${header}\\s*$`, "m");
  const match = md.search(regex);
  if (match === -1) return "";
  const start = match;
  const rest = md.slice(start + header.length + 4);
  const nextSection = rest.search(/^## /m);
  if (nextSection === -1) return md.slice(start);
  return md.slice(start, start + header.length + 4 + nextSection);
}

function splitByPrefix(section: string, prefix: string): string[] {
  const regex = new RegExp(`^### ${prefix}:`, "m");
  const parts = section.split(regex).slice(1);
  return parts;
}

export interface ParsedContent {
  lessons: Lesson[];
  wines: Wine[];
  dishes: Dish[];
  scripts: GuestScript[];
  quizzes: Quiz[];
  resources: Resource[];
  brandStory: BrandStoryLesson[];
  serviceTraining: ServiceLesson[];
  serviceQuizzes: Quiz[];
}

export interface Lesson {
  id: string;
  title: string;
  module: string;
  explanation: string;
  mentalShortcut: string[];
  simplePhrase: string;
  polishedPhrase: string;
  errorToAvoid: string;
  miniExercise: string;
  restaurantExample: string;
  guestPhrase: string;
}

export interface Wine {
  id: string;
  name: string;
  style: string;
  body: string;
  acidity: string;
  tannin: string;
  sweetness: string;
  flavors: string[];
  pairings: string[];
  guestDescription: string;
  sellingNote: string;
}

export interface Dish {
  id: string;
  name: string;
  traits: string[];
  primaryWines: string[];
  secondaryWines: string[];
  avoidWines: string[];
  whyItWorks: string;
  guestScript: string;
  altWhyItWorks: string;
  altGuestScript: string;
  staffNote: string;
}

export interface GuestScript {
  id: string;
  question: string;
  simpleAnswer: string;
  polishedAnswer: string;
  followUp: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  lessonId: string;
  section: "wine" | "service";
  questions: QuizQuestion[];
}

export interface Resource {
  id: string;
  title: string;
  category: string;
  link: string;
  duration: string;
  whyWatch: string;
  language: string;
}

export interface BrandStoryLesson {
  id: string;
  title: string;
  content: string;
  keyPoints: string[];
}

export interface ServiceLesson {
  id: string;
  title: string;
  module: string;
  book: string;
  explanation: string;
  format: "steps" | "bullets";
  steps: string[];
  behaviorRules: string[];
  keyPhrases: string[];
  guestImpact: string;
}

export function parseContent(md: string): ParsedContent {
  const lessons = parseLessons(md);
  const wines = parseWines(md);
  const dishes = parseDishes(md);
  const scripts = parseScripts(md);
  const quizzes = parseQuizzes(md, "## Quizzes", "wine");
  const resources = parseResources(md);
  const brandStory = parseBrandStory(md);
  const serviceTraining = parseServiceTraining(md);
  const serviceQuizzes = parseQuizzes(md, "## Service Quizzes", "service");

  return { lessons, wines, dishes, scripts, quizzes, resources, brandStory, serviceTraining, serviceQuizzes };
}

function parseLessons(md: string): Lesson[] {
  const section = extractSection(md, "Lessons");
  const parts = splitByPrefix(section, "Lesson");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    const mentalShortcutRaw = kv["MentalShortcut"] ?? "";
    return {
      id: slugify(title) || `lesson-${i}`,
      title,
      module: kv["Module"] ?? "",
      explanation: kv["Explanation"] ?? "",
      mentalShortcut: mentalShortcutRaw.split("|").map(s => s.trim()).filter(Boolean),
      simplePhrase: kv["SimplePhrase"] ?? "",
      polishedPhrase: kv["PolishedPhrase"] ?? "",
      errorToAvoid: kv["ErrorToAvoid"] ?? "",
      miniExercise: kv["MiniExercise"] ?? "",
      restaurantExample: kv["RestaurantExample"] ?? "",
      guestPhrase: kv["GuestPhrase"] ?? "",
    };
  });
}

function parseWines(md: string): Wine[] {
  const section = extractSection(md, "Wines");
  const parts = splitByPrefix(section, "Wine");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const name = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    return {
      id: slugify(name) || `wine-${i}`,
      name,
      style: kv["Style"] ?? "",
      body: kv["Body"] ?? "",
      acidity: kv["Acidity"] ?? "",
      tannin: kv["Tannin"] ?? "",
      sweetness: kv["Sweetness"] ?? "",
      flavors: (kv["Flavors"] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      pairings: (kv["Pairings"] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      guestDescription: kv["GuestDescription"] ?? "",
      sellingNote: kv["SellingNote"] ?? "",
    };
  });
}

function parseDishes(md: string): Dish[] {
  const section = extractSection(md, "Dishes");
  const parts = splitByPrefix(section, "Dish");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const name = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    return {
      id: slugify(name) || `dish-${i}`,
      name,
      traits: (kv["Traits"] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      primaryWines: (kv["PrimaryWines"] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      secondaryWines: (kv["SecondaryWines"] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      avoidWines: (kv["AvoidWines"] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      whyItWorks: kv["WhyItWorks"] ?? "",
      guestScript: kv["GuestScript"] ?? "",
      altWhyItWorks: kv["AltWhyItWorks"] ?? "",
      altGuestScript: kv["AltGuestScript"] ?? "",
      staffNote: kv["StaffNote"] ?? "",
    };
  });
}

function parseScripts(md: string): GuestScript[] {
  const section = extractSection(md, "Guest Scripts");
  const parts = splitByPrefix(section, "Script");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const question = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    return {
      id: slugify(question) || `script-${i}`,
      question: kv["Question"] ?? question,
      simpleAnswer: kv["SimpleAnswer"] ?? "",
      polishedAnswer: kv["PolishedAnswer"] ?? "",
      followUp: kv["FollowUp"] ?? "",
    };
  });
}

function parseQuizzes(md: string, sectionHeader: string, section: "wine" | "service"): Quiz[] {
  const regex = new RegExp(`^${sectionHeader}\\s*$`, "m");
  const start = md.search(regex);
  if (start === -1) return [];
  const afterHeader = md.slice(start + sectionHeader.length);
  const nextSection = afterHeader.search(/^## /m);
  const sectionText = nextSection === -1 ? afterHeader : afterHeader.slice(0, nextSection);

  const quizParts = sectionText.split(/^### Quiz:/m).slice(1);
  return quizParts.map((part, qi) => {
    const lines = part.split("\n");
    const title = lines[0].trim();
    const kv = parseKeyValueBlock(lines.slice(1));
    const lessonId = kv["LessonId"] ?? "";

    const questionBlocks = part.split(/^Q:/m).slice(1);
    const questions: QuizQuestion[] = questionBlocks.map((qBlock, qIdx) => {
      const qLines = qBlock.split("\n");
      const questionText = qLines[0].trim();
      const optionsLine = qLines.find(l => l.startsWith("Options:"))?.replace("Options:", "").trim() ?? "";
      const options = optionsLine.split("|").map(o => o.trim()).filter(Boolean);
      const correctLine = qLines.find(l => l.startsWith("Correct:"))?.replace("Correct:", "").trim() ?? "0";
      const correctIndex = parseInt(correctLine, 10);
      const explanation = qLines.find(l => l.startsWith("Explanation:"))?.replace("Explanation:", "").trim() ?? "";

      return {
        id: `q-${qi}-${qIdx}`,
        question: questionText,
        options,
        correctIndex,
        explanation,
      };
    });

    return {
      id: slugify(title) || `quiz-${qi}`,
      title,
      lessonId,
      section,
      questions,
    };
  });
}

function parseResources(md: string): Resource[] {
  const section = extractSection(md, "Resources");
  const parts = splitByPrefix(section, "Resource");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    return {
      id: kv["Id"] || slugify(title) || `resource-${i}`,
      title,
      category: kv["Category"] ?? "",
      link: kv["Link"] ?? "",
      duration: kv["Duration"] ?? "",
      whyWatch: kv["WhyWatch"] ?? "",
      language: kv["Language"] ?? "es",
    };
  });
}

function parseBrandStory(md: string): BrandStoryLesson[] {
  const section = extractSection(md, "Brand Story");
  const parts = splitByPrefix(section, "Brand Story Lesson");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    const keyPointsStr = kv["KeyPoints"] ?? "";
    return {
      id: slugify(title) || `brand-${i}`,
      title,
      content: (kv["Content"] ?? "")
        .split("||")
        .map(s => s.trim())
        .filter(Boolean)
        .join("\n\n"),
      keyPoints: keyPointsStr.split("|").map(s => s.trim()).filter(Boolean),
    };
  });
}

function parseServiceTraining(md: string): ServiceLesson[] {
  const section = extractSection(md, "Service Training");
  const parts = splitByPrefix(section, "Service Lesson");
  return parts.map((part, i) => {
    const [titleLine, ...rest] = part.trim().split("\n");
    const title = titleLine.trim();
    const kv = parseKeyValueBlock(rest.filter(l => l.trim()));
    return {
      id: slugify(title) || `service-${i}`,
      title,
      module: kv["Module"] ?? "",
      book: kv["Book"] ?? "",
      explanation: kv["Explanation"] ?? "",
      format: kv["Format"]?.trim().toLowerCase() === "bullets" ? "bullets" as const : "steps" as const,
      steps: (kv["Steps"] ?? "").split("|").map(s => s.trim()).filter(Boolean),
      behaviorRules: (kv["BehaviorRules"] ?? "").split("|").map(s => s.trim()).filter(Boolean),
      keyPhrases: (kv["KeyPhrases"] ?? "").split("|").map(s => s.trim()).filter(Boolean),
      guestImpact: kv["GuestImpact"] ?? "",
    };
  });
}

export function validateContent(md: string): { valid: boolean; missingSections: string[] } {
  const required = [
    "# Dos Búhos Wine Training Content",
    "## Lessons",
    "## Wines",
    "## Dishes",
    "## Guest Scripts",
    "## Quizzes",
    "## Resources",
    "## Brand Story",
    "## Service Training",
    "## Service Quizzes",
  ];
  const missingSections: string[] = [];
  for (const section of required) {
    if (!md.includes(section)) {
      missingSections.push(section);
    }
  }
  return { valid: missingSections.length === 0, missingSections };
}

export function countContent(md: string) {
  const parsed = parseContent(md);
  return {
    lessonCount: parsed.lessons.length,
    wineCount: parsed.wines.length,
    dishCount: parsed.dishes.length,
    scriptCount: parsed.scripts.length,
    quizCount: parsed.quizzes.length + parsed.serviceQuizzes.length,
    resourceCount: parsed.resources.length,
    serviceCount: parsed.serviceTraining.length,
  };
}
