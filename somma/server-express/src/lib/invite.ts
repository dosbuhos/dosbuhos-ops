import { randomInt } from "node:crypto";
import { db, appSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const INVITE_KEY = "signup_invite_code";
// Unambiguous alphabet: no O/0, I/1, L to keep the code easy to read and share.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `SOMMA-${suffix}`;
}

/**
 * Returns the current team signup invite code, generating and persisting one
 * on first use. Safe against concurrent callers via onConflictDoNothing.
 */
export async function getInviteCode(): Promise<string> {
  const [row] = await db
    .select()
    .from(appSettingsTable)
    .where(eq(appSettingsTable.key, INVITE_KEY));
  if (row) return row.value;

  const code = generateCode();
  await db
    .insert(appSettingsTable)
    .values({ key: INVITE_KEY, value: code })
    .onConflictDoNothing();

  const [ensured] = await db
    .select()
    .from(appSettingsTable)
    .where(eq(appSettingsTable.key, INVITE_KEY));
  return ensured?.value ?? code;
}

/** Generates a fresh invite code, invalidating the previous one. */
export async function rotateInviteCode(): Promise<string> {
  const code = generateCode();
  await db
    .insert(appSettingsTable)
    .values({ key: INVITE_KEY, value: code, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: appSettingsTable.key,
      set: { value: code, updatedAt: new Date() },
    });
  return code;
}

/** Case-insensitive comparison of a supplied code against the current one. */
export function codesMatch(supplied: string, current: string): boolean {
  return supplied.trim().toUpperCase() === current.trim().toUpperCase();
}
