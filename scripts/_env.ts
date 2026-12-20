import dotenv from "dotenv";
import { isDatabaseConfigured } from "@/lib/env";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

export function requireTestDatabase(): void {
  if (!isDatabaseConfigured()) {
    console.error(
      "DATABASE_URL is not configured. Add your Neon connection string to .env.local before running credit tests."
    );
    process.exit(1);
  }
}

export function makeTestClerkId(prefix: string): string {
  return `test_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
