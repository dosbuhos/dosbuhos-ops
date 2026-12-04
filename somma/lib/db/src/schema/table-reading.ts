import { pgTable, serial, integer, text, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const tableReadingAttemptsTable = pgTable(
  "table_reading_attempts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    scenarioId: integer("scenario_id").notNull(),
    category: text("category").notNull(),
    choiceIndex: integer("choice_index").notNull(),
    correct: boolean("correct").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("table_reading_attempts_user_idx").on(table.userId),
    index("table_reading_attempts_user_scenario_idx").on(table.userId, table.scenarioId),
    index("table_reading_attempts_created_at_idx").on(table.createdAt),
  ],
);

export const insertTableReadingAttemptSchema = createInsertSchema(tableReadingAttemptsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertTableReadingAttempt = z.infer<typeof insertTableReadingAttemptSchema>;
export type TableReadingAttempt = typeof tableReadingAttemptsTable.$inferSelect;
