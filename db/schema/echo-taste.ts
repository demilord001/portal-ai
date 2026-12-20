import { boolean, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

export const echoTaste = pgTable("echo_taste", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  voiceMonth: text("voice_month").notNull(),
  voiceUsed: integer("voice_used").default(0).notNull(),
  videoUsed: boolean("video_used").default(false).notNull(),
});

export type EchoTasteRow = typeof echoTaste.$inferSelect;
export type NewEchoTasteRow = typeof echoTaste.$inferInsert;
