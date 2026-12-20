import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "@/db/schema";
import { getDatabaseUrl } from "@/lib/env";

let cachedUrl: string | null = null;
let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedDb: NeonHttpDatabase<typeof schema> | null = null;

/**
 * Returns the Neon HTTP SQL client validated from DATABASE_URL.
 * Re-creates the client only if DATABASE_URL changes.
 */
export function getSql(): NeonQueryFunction<false, false> {
  const url = getDatabaseUrl();
  if (!cachedSql || cachedUrl !== url) {
    cachedUrl = url;
    cachedSql = neon(url);
    cachedDb = drizzle({ client: cachedSql, schema });
  }
  return cachedSql;
}

/**
 * Returns the Drizzle ORM instance using the Neon serverless HTTP driver.
 */
export function getDb(): NeonHttpDatabase<typeof schema> {
  getSql();
  return cachedDb!;
}

export * from "@/db/schema";
