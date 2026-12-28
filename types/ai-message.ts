export interface AIMessage {
  /** Legacy runtime key; database messages use a UUID `id`. */
  id: string;
  /** Legacy runtime key; database messages use a UUID. */
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export type {
  DatabaseAIMessage,
  NewDatabaseAIMessage,
} from "@/types/database";
