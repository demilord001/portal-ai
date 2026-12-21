import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

function pickMigrationUrl(): string {
  const unpooled = process.env.DATABASE_URL_UNPOOLED?.trim();
  const pooled = process.env.DATABASE_URL?.trim();

  // Prefer the direct (non-pooler) URL for DDL migrations.
  if (unpooled && !unpooled.includes("-pooler")) return unpooled;
  if (pooled && !pooled.includes("-pooler")) return pooled;
  if (unpooled) return unpooled;
  if (pooled) return pooled;

  throw new Error("Missing DATABASE_URL (or DATABASE_URL_UNPOOLED).");
}

async function main() {
  const url = pickMigrationUrl();
  const sql = neon(url);
  const db = drizzle({ client: sql });

  console.log("Applying Drizzle migrations from ./drizzle ...");
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Migrations applied successfully.");
}

main().catch((err) => {
  console.error(
    "Migration failed:",
    err instanceof Error ? err.message : "Unknown database error"
  );
  process.exit(1);
});
