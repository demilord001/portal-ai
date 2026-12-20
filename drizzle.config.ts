import dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load .env.local first (matching Next.js precedence), then fall back to .env.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

export default defineConfig({
  schema: "./db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Prefer direct/unpooled URL for migrations when provided.
    url:
      process.env.DATABASE_URL_UNPOOLED ||
      process.env.DATABASE_URL ||
      "postgresql://placeholder-url",
  },
  tablesFilter: ["!pg_stat_monitor*", "!pg_stat_statements*"],
});
