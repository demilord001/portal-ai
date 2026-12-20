import { integer, pgTable, text } from "drizzle-orm/pg-core";

export const appCounters = pgTable("app_counters", {
  key: text("key").primaryKey(),
  value: integer("value").default(0).notNull(),
});

export type AppCounterRow = typeof appCounters.$inferSelect;
export type NewAppCounterRow = typeof appCounters.$inferInsert;
