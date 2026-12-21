import { neon, Pool, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import {
  drizzle as drizzlePool,
  type NeonDatabase,
} from "drizzle-orm/neon-serverless";
import * as schema from "@/db/schema";
import { getDatabaseUrl } from "@/lib/env";

let cachedUrl: string | null = null;
let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedDb: NeonHttpDatabase<typeof schema> | null = null;
let cachedPoolUrl: string | null = null;
let cachedPool: Pool | null = null;
let cachedPoolDb: NeonDatabase<typeof schema> | null = null;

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

/**
 * Returns a Drizzle ORM instance backed by a Neon Pool for interactive transactions.
 */
export function getPoolDb(): NeonDatabase<typeof schema> {
  const url = getDatabaseUrl();
  if (!cachedPoolDb || cachedPoolUrl !== url) {
    cachedPoolUrl = url;
    cachedPool = new Pool({ connectionString: url });
    cachedPoolDb = drizzlePool({ client: cachedPool, schema });
  }
  return cachedPoolDb;
}

export * from "@/db/schema";
