import "server-only";
import { createHash } from "node:crypto";
import { sql as dsql } from "drizzle-orm";
import {
  AI_GLOBAL_DAILY_CAP,
  AI_GLOBAL_DAILY_CAP_MESSAGE,
  AI_USER_HOURLY_LIMIT,
  AI_USER_HOURLY_LIMIT_MESSAGE,
} from "@/config/ai-limits";
import { CREDITS_TIMEZONE } from "@/config/credits";
import { appCounters, getDb } from "@/db";

export interface RateLimitCheckResult {
  allowed: boolean;
  count: number;
  limit: number;
  message?: string;
}

export function getLagosDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CREDITS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  if (!year || !month || !day) {
    return date.toISOString().slice(0, 10);
  }
  return `${year}-${month}-${day}`;
}

export function getAiUserHourlyCounterKey(
  clerkUserId: string,
  now: Date = new Date()
): string {
  const hourKey = now.toISOString().slice(0, 13);
  const hash = createHash("sha256")
    .update(clerkUserId)
    .digest("hex")
    .slice(0, 16);
  return `ai_rl:${hourKey}:${hash}`;
}

export function getAiGlobalDailyCounterKey(now: Date = new Date()): string {
  return `ai_global_daily:${getLagosDateKey(now)}`;
}

async function incrementCounter(key: string): Promise<number> {
  const db = getDb();
  const [row] = await db
    .insert(appCounters)
    .values({ key, value: 1 })
    .onConflictDoUpdate({
      target: appCounters.key,
      set: {
        value: dsql`${appCounters.value} + 1`,
      },
    })
    .returning({ value: appCounters.value });

  return Number(row?.value ?? 1);
}

export async function checkAndIncrementUserHourlyLimit(
  clerkUserId: string,
  limit: number = AI_USER_HOURLY_LIMIT
): Promise<RateLimitCheckResult> {
  const key = getAiUserHourlyCounterKey(clerkUserId);
  const count = await incrementCounter(key);
  if (count > limit) {
    return {
      allowed: false,
      count,
      limit,
      message: AI_USER_HOURLY_LIMIT_MESSAGE,
    };
  }
  return { allowed: true, count, limit };
}

export async function checkAndIncrementGlobalDailyCap(
  cap: number = AI_GLOBAL_DAILY_CAP
): Promise<RateLimitCheckResult> {
  const key = getAiGlobalDailyCounterKey();
  const count = await incrementCounter(key);
  if (count > cap) {
    return {
      allowed: false,
      count,
      limit: cap,
      message: AI_GLOBAL_DAILY_CAP_MESSAGE,
    };
  }
  return { allowed: true, count, limit: cap };
}
