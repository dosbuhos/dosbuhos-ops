import { db, contentVersionsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { readContentFile } from "./markdown-parser";
import { logger } from "./logger";

/**
 * Returns the current training content markdown.
 *
 * Source of truth is the `content_versions` table (latest row wins). This
 * survives autoscale restarts and is shared across instances, unlike the old
 * file-based approach.
 *
 * On first run (empty table) we lazily seed from the bundled
 * `training-content.md` file so nothing is lost during the migration. We never
 * seed an empty string — that would permanently poison the DB — so an empty
 * read just returns "" and lets a later successful read do the seeding.
 */
export async function getCurrentContent(): Promise<string> {
  const [latest] = await db
    .select({ content: contentVersionsTable.content })
    .from(contentVersionsTable)
    .orderBy(desc(contentVersionsTable.id))
    .limit(1);

  if (latest) {
    return latest.content;
  }

  const seed = readContentFile();
  if (!seed.trim()) {
    logger.warn("No content in DB and bundled seed file is empty; returning empty content");
    return "";
  }

  await db.insert(contentVersionsTable).values({ content: seed, createdBy: null });
  logger.info("Seeded content_versions from bundled training-content.md");
  return seed;
}

/** Persists a new published version of the training content. */
export async function publishContent(content: string, userId: number | null): Promise<void> {
  await db.insert(contentVersionsTable).values({ content, createdBy: userId });
}
