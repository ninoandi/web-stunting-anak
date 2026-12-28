import type { UserRole } from "@/types/user";
import type { AIMessage } from "@/types/ai-message";

export type AIConversationOwnerRole = Extract<UserRole, "mahasiswa" | "dosen">;

export interface AIConversation {
  /** Legacy runtime key; database conversations use a UUID `id`. */
  id: string;
  /** Legacy screening key; database conversations use a UUID. */
  screeningId: string;
  /** Legacy email in the mock flow; database conversations use a UUID. */
  ownerId: string;
  ownerRole: AIConversationOwnerRole;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AIConversationContext {
  /** Legacy runtime key; database conversations use a UUID. */
  conversationId: string;
  /** Legacy screening key; database contexts use a UUID. */
  screeningId: string;
  /** Legacy child key retained by the mock flow. */
  childId: string;
  summary: string;
  lastUpdatedAt: string;
}

export interface AIConversationSession {
  conversation: AIConversation;
  context: AIConversationContext;
  messages: AIMessage[];
}

export type {
  DatabaseAIConversation,
  NewDatabaseAIConversation,
} from "@/types/database";
