import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Prefer SUPABASE_DATABASE_URL when set so users can swap to Supabase without
// touching the runtime-managed DATABASE_URL secret bound to Replit's built-in
// PostgreSQL ("Helium").
const rawConnectionString =
  process.env.SUPABASE_DATABASE_URL ?? process.env.DATABASE_URL;

if (!rawConnectionString) {
  throw new Error(
    "SUPABASE_DATABASE_URL or DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Supabase exposes two poolers on the same host:
//   - 6543: Transaction pooler (PgBouncer in transaction mode) — does not
//           support session-level features like prepared statements.
//   - 5432: Session pooler — keeps a connection bound to the session and
//           supports all Postgres features. Recommended for long-running
//           Node servers.
// Auto-rewrite 6543 → 5432 so users can paste either URL from Supabase's
// "Connect" dialog without needing to know the difference. Logged on startup
// so the choice is never silent.
const connectionString = rawConnectionString.replace(
  /(pooler\.supabase\.com):6543\b/,
  "$1:5432",
);
if (process.env.SUPABASE_DATABASE_URL) {
  // eslint-disable-next-line no-console
  console.info(
    "[db] Using SUPABASE_DATABASE_URL" +
      (rawConnectionString !== connectionString
        ? " (auto-rewrote port 6543 → 5432 for Supabase session pooler)"
        : ""),
  );
} else {
  // eslint-disable-next-line no-console
  console.info("[db] Using DATABASE_URL");
}

function shouldUseSsl(url: string): boolean {
  if (process.env.PGSSLMODE === "disable") return false;
  if (process.env.DB_SSL === "false") return false;
  try {
    const { hostname } = new URL(url);
    if (!hostname) return false;
    if (hostname === "localhost" || hostname === "127.0.0.1") return false;
    if (hostname.endsWith(".local")) return false;
    return true;
  } catch {
    return false;
  }
}

// Use the postgres-js (`postgres` package) driver instead of node-postgres
// (`pg`). node-postgres has a known SCRAM-SHA-256 race condition when opening
// multiple parallel connections to Supabase's connection poolers — it
// occasionally sends just "postgres" as the username instead of the full
// "postgres.<project-ref>" form, causing intermittent
// "password authentication failed for user 'postgres'" errors under load.
// postgres-js handles SCRAM authentication better, but empirically the same
// failure still surfaces when several brand-new connections open in parallel
// against the Supabase pooler (e.g. on cold start, or when several routes
// concurrently fan out queries).
//
// Mitigations applied here:
//   1. `max: 1` (overridable via DB_POOL_MAX). Forces every query in this
//      process through a single pooled connection, so we only do ONE SCRAM
//      handshake instead of N racing handshakes. App-wide throughput is fine
//      for our scale (a small training app for ~tens of staff).
//   2. `idle_timeout: 600` keeps that single connection warm so we don't
//      have to re-auth every 20s of idleness.
//   3. Pre-warm with bounded retry below — the very first handshake can still
//      fail occasionally; we just retry it until it sticks.
//
// `prepare: false` is required for Supabase's transaction pooler (6543) and
// safe for the session pooler (5432) — it tells postgres-js to use the simple
// query protocol instead of server-side prepared statements.
export const sql = postgres(connectionString, {
  ssl: shouldUseSsl(connectionString) ? "require" : false,
  max: Number(process.env.DB_POOL_MAX ?? "1"),
  prepare: false,
  idle_timeout: 600,
  connect_timeout: 10,
});

export const db = drizzle(sql, { schema });

// Pre-warm the connection pool. Issues `select 1` and retries on the
// Supabase SCRAM auth race so the first real request from a route handler
// arrives at an already-authenticated connection. Fire-and-forget; logs the
// outcome but does not block module load (so callers that import this module
// during, e.g., a script or migration, aren't surprised by top-level await).
const PREWARM_MAX_ATTEMPTS = 6;
const isScramAuthRace = (err: unknown): boolean => {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('password authentication failed for user "postgres"');
};
void (async () => {
  for (let attempt = 1; attempt <= PREWARM_MAX_ATTEMPTS; attempt++) {
    try {
      await sql`select 1`;
      // eslint-disable-next-line no-console
      console.info(
        `[db] Connection pool pre-warmed${attempt > 1 ? ` after ${attempt} attempts` : ""}`,
      );
      return;
    } catch (err) {
      if (!isScramAuthRace(err) || attempt === PREWARM_MAX_ATTEMPTS) {
        // eslint-disable-next-line no-console
        console.warn(
          "[db] Pre-warm failed; first request may need to retry",
          err instanceof Error ? err.message : err,
        );
        return;
      }
      // Backoff before retry: 150ms, 300ms, 450ms, ...
      await new Promise((r) => setTimeout(r, 150 * attempt));
    }
  }
})();

// Backwards-compat: a pg-style `pool` shim with `.end()` so existing teardown
// code (graceful shutdown handlers, tests) keeps working.
export const pool = {
  end: () => sql.end({ timeout: 5 }),
};

export * from "./schema";
