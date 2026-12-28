import {
  boolean,
  index,
  mysqlEnum,
  mysqlTable,
  text,
  varchar,
} from "drizzle-orm/mysql-core";
import {
  discussionMessageTypes,
  discussionTopics,
} from "@/types/discussion";
import { idColumn, timestamps, uuidColumn } from "./common";
import { users } from "./users";

export const discussionRooms = mysqlTable(
  "discussion_rooms",
  {
    id: idColumn(),
    title: varchar("title", { length: 191 }).notNull(),
    description: text("description").notNull(),
    topic: mysqlEnum("topic", discussionTopics).notNull(),
    createdBy: uuidColumn("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    isLocked: boolean("is_locked").notNull().default(false),
    ...timestamps(),
  },
  (table) => [
    index("discussion_rooms_topic_idx").on(table.topic),
    index("discussion_rooms_created_by_idx").on(table.createdBy),
    index("discussion_rooms_updated_at_idx").on(table.updatedAt),
  ],
);

export const discussionMessages = mysqlTable(
  "discussion_messages",
  {
    id: idColumn(),
    roomId: uuidColumn("room_id")
      .notNull()
      .references(() => discussionRooms.id, { onDelete: "cascade" }),
    senderId: uuidColumn("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    messageType: mysqlEnum("message_type", discussionMessageTypes)
      .notNull()
      .default("diskusi"),
    content: text("content").notNull(),
    ...timestamps(),
  },
  (table) => [
    index("discussion_messages_room_created_idx").on(
      table.roomId,
      table.createdAt,
    ),
    index("discussion_messages_sender_idx").on(table.senderId),
  ],
);
