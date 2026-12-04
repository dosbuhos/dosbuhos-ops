import { pgTable, text, serial, integer, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const contentVersionsTable = pgTable(
  "content_versions",
  {
    id: serial("id").primaryKey(),
    content: text("content").notNull(),
    createdBy: integer("created_by").references(() => usersTable.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("content_versions_created_at_idx").on(table.createdAt)],
);

export const insertContentVersionSchema = createInsertSchema(contentVersionsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertContentVersion = z.infer<typeof insertContentVersionSchema>;
export type ContentVersion = typeof contentVersionsTable.$inferSelect;
