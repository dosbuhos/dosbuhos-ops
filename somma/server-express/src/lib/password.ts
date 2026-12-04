import bcrypt from "bcryptjs";
import crypto from "crypto";

const BCRYPT_ROUNDS = 12;
const LEGACY_SALT = "dos-buhos-salt";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

function legacyHash(password: string): string {
  return crypto.createHash("sha256").update(password + LEGACY_SALT).digest("hex");
}

function isBcryptHash(hash: string): boolean {
  return /^\$2[aby]\$/.test(hash);
}

/**
 * Verify a password against either a bcrypt hash (preferred) or a legacy
 * SHA256 hash (so accounts seeded before the bcrypt migration keep working).
 *
 * Returns:
 *   - matched: whether the password is correct
 *   - needsRehash: true if the stored hash is in the legacy format and should
 *     be upgraded to bcrypt on a successful login
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ matched: boolean; needsRehash: boolean }> {
  if (isBcryptHash(storedHash)) {
    const ok = await bcrypt.compare(password, storedHash);
    return { matched: ok, needsRehash: false };
  }
  // Legacy SHA256 fallback. Use timing-safe comparison.
  const expected = legacyHash(password);
  const a = Buffer.from(expected);
  const b = Buffer.from(storedHash);
  if (a.length !== b.length) return { matched: false, needsRehash: false };
  const matched = crypto.timingSafeEqual(a, b);
  return { matched, needsRehash: matched };
}
