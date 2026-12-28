import "server-only";

import { asc, count, desc, eq } from "drizzle-orm";
import { aiConversations, aiMessages } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  AIConversationUpdate,
  AIRepository,
  NewAIConversation,
  NewAIMessage,
  PageRequest,
} from "../contracts";
import { executeQuery, newDatabaseId, pageQuery, type MySqlDatabase } from "./shared";

export class MySqlAIRepository implements AIRepository {
  constructor(private readonly database: MySqlDatabase) {}

  async findConversationById(id: DatabaseUuid) {
    const rows = await executeQuery(
      this.database
        .select()
        .from(aiConversations)
        .where(eq(aiConversations.id, id))
        .limit(1),
    );
    return rows[0];
  }

  async listConversationsByOwner(ownerId: DatabaseUuid, page: PageRequest) {
    const where = eq(aiConversations.ownerId, ownerId);
    return pageQuery(
      this.database
        .select()
        .from(aiConversations)
        .where(where)
        .orderBy(desc(aiConversations.updatedAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(aiConversations)
        .where(where),
      page,
    );
  }

  async listConversationsByScreening(
    screeningId: DatabaseUuid,
    page: PageRequest,
  ) {
    const where = eq(aiConversations.screeningId, screeningId);
    return pageQuery(
      this.database
        .select()
        .from(aiConversations)
        .where(where)
        .orderBy(desc(aiConversations.updatedAt))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(aiConversations)
        .where(where),
      page,
    );
  }

  async createConversation(input: NewAIConversation) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(aiConversations).values({ ...input, id }),
    );
    const created = await this.findConversationById(id);
    if (!created) {
      throw new Error("Conversation insert succeeded but the row could not be read.");
    }

    return created;
  }

  async updateConversation(id: DatabaseUuid, input: AIConversationUpdate) {
    if (Object.keys(input).length > 0) {
      await executeQuery(
        this.database
          .update(aiConversations)
          .set(input)
          .where(eq(aiConversations.id, id)),
      );
    }

    return this.findConversationById(id);
  }

  async deleteConversation(id: DatabaseUuid) {
    const existing = await this.findConversationById(id);
    if (!existing) {
      return false;
    }

    await executeQuery(
      this.database.delete(aiConversations).where(eq(aiConversations.id, id)),
    );
    return true;
  }

  async listMessages(conversationId: DatabaseUuid, page: PageRequest) {
    const where = eq(aiMessages.conversationId, conversationId);
    return pageQuery(
      this.database
        .select()
        .from(aiMessages)
        .where(where)
        .orderBy(asc(aiMessages.createdAt), asc(aiMessages.id))
        .limit(page.limit)
        .offset(page.offset),
      this.database
        .select({ total: count() })
        .from(aiMessages)
        .where(where),
      page,
    );
  }

  async createMessage(input: NewAIMessage) {
    const id = newDatabaseId();
    await executeQuery(
      this.database.insert(aiMessages).values({ ...input, id }),
    );
    const rows = await executeQuery(
      this.database
        .select()
        .from(aiMessages)
        .where(eq(aiMessages.id, id))
        .limit(1),
    );
    if (!rows[0]) {
      throw new Error("Message insert succeeded but the row could not be read.");
    }

    return rows[0];
  }
}
