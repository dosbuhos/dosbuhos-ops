import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { db } from "@workspace/db";
import { activityLogTable, usersTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { parseContent } from "../lib/markdown-parser";
import { getCurrentContent } from "../lib/content-store";

const router = Router();

const QUIZ_NAMES: Record<string, string> = {
  wine: "Quiz de Vinos",
  service: "Quiz de Servicio",
  "food-maridaje": "Quiz de Alimentos y Maridaje",
};

const PRACTICAL_SESSION_LABELS: Record<string, string> = {
  "cata-1": "Cata Nv.1",
  "cata-2": "Cata Nv.2",
  "cata-3": "Cata Nv.3",
  "cata-simulacro": "Simulacro Cata",
  "servicio-cap-1": "Servicio Nv.1",
  "servicio-cap-2": "Servicio Nv.2",
  "servicio-cap-3": "Servicio Nv.3",
  "servicio-simulacro": "Simulacro Servicio",
  "menu-cap-1": "Menú Nv.1",
  "menu-cap-2": "Menú Nv.2",
  "menu-cap-3": "Menú Nv.3",
  "menu-simulacro": "Simulacro Menú",
};

function humanizeSlug(slug: string): string {
  const text = slug.replace(/[-_]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function humanizeAction(action: string, lessonTitles: Map<string, string>): string | null {
  if (action.startsWith("resource_uncompleted")) return null;
  if (action.startsWith("Verificación rechazada")) return null;

  const lesson = action.match(/^Completed lesson: (.+)$/);
  if (lesson) {
    const title = lessonTitles.get(lesson[1]) ?? humanizeSlug(lesson[1]);
    return `completó la lección «${title}»`;
  }

  const quiz = action.match(/^Completed quiz: (.+) \((\d+)%\)$/);
  if (quiz) {
    const quizName = QUIZ_NAMES[quiz[1]] ?? `Quiz de ${humanizeSlug(quiz[1])}`;
    return `obtuvo ${quiz[2]}% en el ${quizName}`;
  }

  if (action.startsWith("resource_completed")) {
    return action.includes("lectura-")
      ? "leyó un artículo de la biblioteca"
      : "vio un video de formación";
  }
  if (action.startsWith("Solicitó verificación")) return "solicitó verificación de una práctica";
  if (action.startsWith("Sesión verificada")) {
    const session = action.match(/^Sesión verificada: (.+)$/);
    if (!session) return "completó una sesión práctica";
    const label = PRACTICAL_SESSION_LABELS[session[1]] ?? humanizeSlug(session[1]);
    return `completó la práctica «${label}»`;
  }
  if (action === "Certificación completa obtenida") return "obtuvo la certificación completa";

  return null;
}

router.get("/activity/recent", requireAuth, async (_req, res) => {
  const rows = await db
    .select({
      id: activityLogTable.id,
      userId: activityLogTable.userId,
      action: activityLogTable.action,
      createdAt: activityLogTable.createdAt,
      userName: usersTable.name,
    })
    .from(activityLogTable)
    .innerJoin(usersTable, eq(activityLogTable.userId, usersTable.id))
    .orderBy(desc(activityLogTable.createdAt))
    .limit(60);

  const md = await getCurrentContent();
  const content = parseContent(md);
  const lessonTitles = new Map<string, string>();
  for (const l of content.lessons) lessonTitles.set(l.id, l.title);
  for (const l of content.brandStory) lessonTitles.set(l.id, l.title);
  for (const l of content.serviceTraining) lessonTitles.set(l.id, l.title);

  const items = [];
  for (const row of rows) {
    const message = humanizeAction(row.action, lessonTitles);
    if (!message) continue;
    items.push({
      id: row.id,
      userId: row.userId,
      userName: row.userName,
      message,
      timestamp: row.createdAt.toISOString(),
    });
    if (items.length >= 20) break;
  }

  res.json(items);
});

export default router;
