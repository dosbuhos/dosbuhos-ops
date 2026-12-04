import jwt from "jsonwebtoken";
import { env } from "./env";

const ISSUER = "dos-buhos-staff";
const AUDIENCE = "dos-buhos-staff-app";
const TOKEN_TTL = "7d";

export interface SessionPayload {
  userId: number;
  role: string;
}

export function signSession(payload: SessionPayload): string {
  return jwt.sign(
    { sub: String(payload.userId), role: payload.role },
    env.JWT_SECRET,
    { expiresIn: TOKEN_TTL, issuer: ISSUER, audience: AUDIENCE },
  );
}

export function verifySession(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      issuer: ISSUER,
      audience: AUDIENCE,
    }) as { sub?: string; role?: string };
    if (!decoded.sub || !decoded.role) return null;
    const userId = parseInt(decoded.sub, 10);
    if (Number.isNaN(userId)) return null;
    return { userId, role: decoded.role };
  } catch {
    return null;
  }
}
