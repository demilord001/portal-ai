import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { creditReasonEnum } from "./enums";
import { users } from "./users";

export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: creditReasonEnum("reason").notNull(),
    assistant: text("assistant"),
    tool: text("tool"),
    referenceId: text("reference_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("credit_ledger_user_reason_ref_uidx")
      .on(table.userId, table.reason, table.referenceId)
      .where(sql`${table.referenceId} is not null`),
    index("credit_ledger_user_created_idx").on(table.userId, table.createdAt),
  ]
);

export type CreditLedgerRow = typeof creditLedger.$inferSelect;
export type NewCreditLedgerRow = typeof creditLedger.$inferInsert;
