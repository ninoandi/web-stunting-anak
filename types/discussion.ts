import type { UserRole } from "./user";

export const discussionTopics = [
  "analisis_stunting",
  "evaluasi_survei",
  "refleksi_kritis",
  "umum",
] as const;

export type DiscussionTopic = (typeof discussionTopics)[number];

export const discussionMessageTypes = [
  "diskusi",
  "refleksi_kritis",
  "evaluasi_survei",
] as const;

export type DiscussionMessageType = (typeof discussionMessageTypes)[number];

export const discussionTopicLabels: Record<DiscussionTopic, string> = {
  analisis_stunting: "Analisis Stunting",
  evaluasi_survei: "Evaluasi Survei",
  refleksi_kritis: "Refleksi Kritis",
  umum: "Diskusi Umum",
};

export const discussionMessageTypeLabels: Record<
  DiscussionMessageType,
  string
> = {
  diskusi: "Diskusi",
  refleksi_kritis: "Refleksi Kritis",
  evaluasi_survei: "Evaluasi Survei",
};

export function isDiscussionTopic(value: unknown): value is DiscussionTopic {
  return discussionTopics.some((topic) => topic === value);
}

export function isDiscussionMessageType(
  value: unknown,
): value is DiscussionMessageType {
  return discussionMessageTypes.some((type) => type === value);
}

export type DiscussionRoomView = {
  id: string;
  title: string;
  description: string;
  topic: DiscussionTopic;
  createdBy: string;
  creatorName: string;
  creatorRole: UserRole;
  isLocked: boolean;
  messageCount: number;
  lastMessageAtIso: string | null;
  lastMessagePreview: string | null;
  createdAtIso: string;
  updatedAtIso: string;
};

export type DiscussionMessageView = {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderRole: UserRole;
  senderRoleLabel: string;
  messageType: DiscussionMessageType;
  content: string;
  createdAtIso: string;
  updatedAtIso: string;
};
