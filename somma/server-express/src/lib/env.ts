function readSecret(...names: string[]): string | undefined {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.length > 0) return value;
  }
  return undefined;
}

const isProduction = process.env.NODE_ENV === "production";

// Same precedence as lib/db: Supabase first (when present), Helium fallback.
// This keeps the api-server bootable on either database without forcing the
// user to keep the runtime-managed DATABASE_URL secret around.
const databaseUrl = readSecret("SUPABASE_DATABASE_URL", "DATABASE_URL");
if (!databaseUrl) {
  throw new Error(
    "SUPABASE_DATABASE_URL or DATABASE_URL environment variable is required.",
  );
}

const jwtSecret = readSecret("JWT_SECRET", "SESSION_SECRET");
if (!jwtSecret) {
  throw new Error(
    "JWT_SECRET (or SESSION_SECRET as fallback) environment variable is required.",
  );
}
if (isProduction && jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters in production.");
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  isProduction,
  DATABASE_URL: databaseUrl,
  JWT_SECRET: jwtSecret,
  FRONTEND_URL: process.env.FRONTEND_URL ?? "",
  // Static bearer token for the read-only Connecteam integration endpoint.
  // Optional: when unset, /api/integrations/* responds 503.
  TEAM_PROGRESS_TOKEN: readSecret("TEAM_PROGRESS_TOKEN") ?? "",
  ADMIN_USERNAME: process.env.ADMIN_USERNAME ?? "",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ?? "",
} as const;
