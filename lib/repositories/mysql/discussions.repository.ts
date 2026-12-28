import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  like,
  or,
} from "drizzle-orm";
import { discussionMessages, discussionRooms } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  DiscussionRepository,
  DiscussionRoomFilters,
  DiscussionRoomMessageSummary,
  DiscussionRoomUpdate,
  NewDiscussionMessage,
  NewDiscussionRoom,
  PageRequest,
} from "../contracts";
import {
  executeQuery,
  newDatabaseId,
  pageQuery,
  type MySqlDatabase,
} from "./shared";

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export class MySqlDiscussionRepository implements DiscussionRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findRoomById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(discussionRooms)
        .where(eq(discussionRooms.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listRooms(filters: DiscussionRoomFilters, page: PageRequest) {
    const conditions = [
      filters.topic ? eq(discussionRooms.topic, filters.topic) : undefined,
      filters.search
        ? or(
            like(
              discussionRooms.title,
              `%${escapeLikePattern(filters.search)}%`,
            ),
            like(
              discussionRooms.description,
              `%${escapeLikePattern(filters.search)}%`,
            ),
          )
        : undefined,
    ].filter((condition) => condition !== undefined);

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    return pageQuery(
      this.database
        .select()
        .from(discussionRooms)
        .where(where)
        .orderBy(
          desc(discussionRooms.updatedAt),
          desc(discussionRooms.createdAt),
        )
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(discussionRooms)
        .where(where),
      page,
    );
  }

  async createRoom(input: NewDiscussionRoom) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(discussionRooms).values({
        id,
        title: input.title,
        description: input.description,
        topic: input.topic,
        createdBy: input.createdBy,
        isLocked: input.isLocked ?? false,
      }),
    );
    const created = await this.findRoomById(id);
    if (!created) {
      throw new Error(
        "Discussion room insert succeeded but the row could not be read.",
      );
    }

    return created;
  }

  async updateRoom(id: DatabaseUuid, input: DiscussionRoomUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(discussionRooms)
          .set(input)
          .where(eq(discussionRooms.id, id)),
      );
    }

    return this.findRoomById(id);
  }

  async touchRoom(id: DatabaseUuid) {
    await executeQuery(
      this.database
        .update(discussionRooms)
        .set({ updatedAt: new Date() })
        .where(eq(discussionRooms.id, id)),
    );
  }

  async deleteRoom(id: DatabaseUuid) {
    const existing = await this.findRoomById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database.delete(discussionRooms).where(eq(discussionRooms.id, id)),
    );
    return true;
  }

  async findMessageById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(discussionMessages)
        .where(eq(discussionMessages.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listMessagesByRoom(roomId: DatabaseUuid, page: PageRequest) {
    const where = eq(discussionMessages.roomId, roomId);
    return pageQuery(
      this.database
        .select()
        .from(discussionMessages)
        .where(where)
        .orderBy(
          asc(discussionMessages.createdAt),
          asc(discussionMessages.id),
        )
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(discussionMessages)
        .where(where),
      page,
    );
  }

  async getRoomMessageSummaries(
    roomIds: readonly DatabaseUuid[],
  ): Promise<Record<string, DiscussionRoomMessageSummary>> {
    const summaries: Record<string, DiscussionRoomMessageSummary> = {};
    if (roomIds.length === 0) {
      return summaries;
    }

    for (const roomId of roomIds) {
      summaries[roomId] = {
        messageCount: 0,
        lastMessageAt: null,
        lastMessageContent: null,
      };
    }

    const rows = await executeQuery(
      this.database
        .select({
          roomId: discussionMessages.roomId,
          content: discussionMessages.content,
          createdAt: discussionMessages.createdAt,
        })
        .from(discussionMessages)
        .where(inArray(discussionMessages.roomId, [...roomIds]))
        .orderBy(
          desc(discussionMessages.createdAt),
          desc(discussionMessages.id),
        ),
    );

    for (const row of rows) {
      const entry = summaries[row.roomId];
      if (!entry) continue;
      entry.messageCount += 1;
      if (entry.lastMessageAt === null) {
        entry.lastMessageAt = row.createdAt;
        entry.lastMessageContent = row.content;
      }
    }

    return summaries;
  }

  async createMessage(input: NewDiscussionMessage) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(discussionMessages).values({ ...input, id }),
    );
    const created = await this.findMessageById(id);
    if (!created) {
      throw new Error(
        "Discussion message insert succeeded but the row could not be read.",
      );
    }

    return created;
  }

  async deleteMessage(id: DatabaseUuid) {
    const existing = await this.findMessageById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database
        .delete(discussionMessages)
        .where(eq(discussionMessages.id, id)),
    );
    return true;
  }
}
