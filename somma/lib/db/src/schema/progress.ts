import { pgTable, text, serial, integer, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const lessonCompletionsTable = pgTable(
  "lesson_completions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id").notNull(),
    section: text("section").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("lesson_completions_user_lesson_section_uniq").on(table.userId, table.lessonId, table.section),
    index("lesson_completions_user_idx").on(table.userId),
    index("lesson_completions_lesson_idx").on(table.lessonId),
    index("lesson_completions_completed_at_idx").on(table.completedAt),
  ],
);

export const quizScoresTable = pgTable(
  "quiz_scores",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    quizId: text("quiz_id").notNull(),
    section: text("section").notNull(),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("quiz_scores_user_idx").on(table.userId),
    index("quiz_scores_quiz_idx").on(table.quizId),
    index("quiz_scores_user_quiz_idx").on(table.userId, table.quizId),
    index("quiz_scores_completed_at_idx").on(table.completedAt),
  ],
);

export const activityLogTable = pgTable(
  "activity_log",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activity_log_user_idx").on(table.userId),
    index("activity_log_created_at_idx").on(table.createdAt),
  ],
);

export const practicalSessionsTable = pgTable(
  "practical_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull(),
    status: text("status").notNull().default("pending"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedBy: integer("verified_by").references(() => usersTable.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("practical_sessions_user_session_uniq").on(table.userId, table.sessionId),
    index("practical_sessions_user_idx").on(table.userId),
    index("practical_sessions_status_idx").on(table.status),
    index("practical_sessions_completed_at_idx").on(table.completedAt),
  ],
);

export const certificationsTable = pgTable(
  "certifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .unique()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    certifiedAt: timestamp("certified_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("certifications_certified_at_idx").on(table.certifiedAt)],
);

export const flashcardSessionsTable = pgTable(
  "flashcard_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    deckType: text("deck_type").notNull().default("wine"),
    cardsViewed: integer("cards_viewed").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("flashcard_sessions_user_idx").on(table.userId),
    index("flashcard_sessions_completed_at_idx").on(table.completedAt),
  ],
);

export const resourceCompletionsTable = pgTable(
  "resource_completions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    resourceId: text("resource_id").notNull(),
    resourceType: text("resource_type").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("resource_completions_user_resource_uniq").on(table.userId, table.resourceId),
    index("resource_completions_user_idx").on(table.userId),
    index("resource_completions_completed_at_idx").on(table.completedAt),
  ],
);

export const insertLessonCompletionSchema = createInsertSchema(lessonCompletionsTable).omit({ id: true, completedAt: true });
export const insertQuizScoreSchema = createInsertSchema(quizScoresTable).omit({ id: true, completedAt: true });
export const insertActivityLogSchema = createInsertSchema(activityLogTable).omit({ id: true, createdAt: true });
export const insertPracticalSessionSchema = createInsertSchema(practicalSessionsTable).omit({ id: true, completedAt: true });
export const insertCertificationSchema = createInsertSchema(certificationsTable).omit({ id: true, certifiedAt: true });
export const insertResourceCompletionSchema = createInsertSchema(resourceCompletionsTable).omit({ id: true, completedAt: true });

export type InsertLessonCompletion = z.infer<typeof insertLessonCompletionSchema>;
export type InsertQuizScore = z.infer<typeof insertQuizScoreSchema>;
export type LessonCompletion = typeof lessonCompletionsTable.$inferSelect;
export type QuizScore = typeof quizScoresTable.$inferSelect;
export type PracticalSession = typeof practicalSessionsTable.$inferSelect;
export type Certification = typeof certificationsTable.$inferSelect;
export type ResourceCompletion = typeof resourceCompletionsTable.$inferSelect;
