import { defineConfig } from "drizzle-kit";
import path from "path";

const rawConnectionString =
  process.env.SUPABASE_DATABASE_URL ?? process.env.DATABASE_URL;

if (!rawConnectionString) {
  throw new Error(
    "SUPABASE_DATABASE_URL or DATABASE_URL must be set; ensure the database is provisioned",
  );
}

// Auto-route Supabase users from the transaction pooler (6543) to the session
// pooler (5432), which is more reliable for long-running Node servers and
// drizzle-kit migrations. See lib/db/src/index.ts for details.
const connectionString = rawConnectionString.replace(
  /(pooler\.supabase\.com):6543\b/,
  "$1:5432",
);

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
});
