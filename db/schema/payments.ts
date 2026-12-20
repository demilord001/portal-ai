import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { paidPlanEnum, paymentStatusEnum } from "./enums";
import { users } from "./users";

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reference: text("reference").notNull().unique(),
    plan: paidPlanEnum("plan").notNull(),
    amountKobo: integer("amount_kobo").notNull(),
    currency: text("currency").default("NGN").notNull(),
    status: paymentStatusEnum("status").default("pending").notNull(),
    paystackId: text("paystack_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (table) => [
    index("payments_user_created_at_idx").on(table.userId, table.createdAt),
  ]
);

export const webhookEvents = pgTable("webhook_events", {
  eventKey: text("event_key").notNull().unique(),
  receivedAt: timestamp("received_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type NewWebhookEvent = typeof webhookEvents.$inferInsert;
