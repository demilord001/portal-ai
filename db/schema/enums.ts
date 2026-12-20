import { pgEnum } from "drizzle-orm/pg-core";

export const planEnum = pgEnum("plan", ["free", "starter", "pro"]);

export const creditReasonEnum = pgEnum("credit_reason", [
  "monthly_grant",
  "promo_bonus",
  "usage_charge",
  "refund",
  "purchase",
  "adjustment",
]);

export const paidPlanEnum = pgEnum("paid_plan", ["starter", "pro"]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "success",
  "failed",
  "abandoned",
]);
