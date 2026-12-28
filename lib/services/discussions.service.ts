import "server-only";

import type {
  DiscussionRepository,
  DiscussionRoomFilters,
  DiscussionRoomMessageSummary,
  PageRequest,
  PageResult,
  UserRecord,
  UserRepository,
} from "@/lib/repositories/contracts";
import type {
  DatabaseDiscussionMessage,
  DatabaseDiscussionRoom,
} from "@/types/database";
import {
  isDiscussionMessageType,
  isDiscussionTopic,
  type DiscussionMessageType,
  type DiscussionMessageView,
  type DiscussionRoomView,
  type DiscussionTopic,
} from "@/types/discussion";
import { getRoleLabel, getUserInitials } from "@/types/user";
import { ActorAccess } from "./access-control";
import {
  ConflictError,
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
} from "./errors";
import { normalizePage, requireUuid } from "./validation";

const MIN_ROOM_TITLE_LENGTH = 3;
const MAX_ROOM_TITLE_LENGTH = 150;
const MIN_ROOM_DESCRIPTION_LENGTH = 10;
const MAX_ROOM_DESCRIPTION_LENGTH = 1000;
const MAX_MESSAGE_CONTENT_LENGTH = 4000;
const MAX_SEARCH_LENGTH = 120;

export class DiscussionsService {
  private readonly access: ActorAccess;

  constructor(
    private readonly discussions: DiscussionRepository,
    private readonly users: UserRepository,
  ) {
    this.access = new ActorAccess(users);
  }

  async listRooms(
    actorId: string,
    query: { search?: string; topic?: string } = {},
    page?: Partial<PageRequest>,
  ) {
    await this.access.requireActor(actorId);
    const filters = normalizeRoomFilters(query);
    return this.discussions.listRooms(filters, normalizePage(page));
  }

  async listEnrichedRooms(
    actorId: string,
    query: { search?: string; topic?: string } = {},
    page?: Partial<PageRequest>,
  ): Promise<PageResult<DiscussionRoomView>> {
    const roomPage = await this.listRooms(actorId, query, page);
    if (roomPage.items.length === 0) {
      return {
        ...roomPage,
        items: [],
      };
    }

    const roomIds = roomPage.items.map((room) => room.id);
    const creatorIds = [
      ...new Set(roomPage.items.map((room) => room.createdBy)),
    ];

    const [summaries, creators] = await Promise.all([
      this.discussions.getRoomMessageSummaries(roomIds),
      this.users.findByIds(creatorIds),
    ]);
    const creatorById = new Map(creators.map((user) => [user.id, user]));

    return {
      ...roomPage,
      items: roomPage.items.map((room) =>
        toDiscussionRoomView(
          room,
          creatorById.get(room.createdBy),
          summaries[room.id],
        ),
      ),
    };
  }

  async getRoomById(actorId: string, roomId: string) {
    await this.access.requireActor(actorId);
    const id = requireUuid(roomId, "roomId");
    const room = await this.discussions.findRoomById(id);
    if (!room) {
      throw new NotFoundError("Ruang diskusi tidak ditemukan.");
    }

    return room;
  }

  async getEnrichedRoomById(
    actorId: string,
    roomId: string,
  ): Promise<DiscussionRoomView> {
    const room = await this.getRoomById(actorId, roomId);
    const [summaries, creators] = await Promise.all([
      this.discussions.getRoomMessageSummaries([room.id]),
      this.users.findByIds([room.createdBy]),
    ]);

    return toDiscussionRoomView(room, creators[0], summaries[room.id]);
  }

  async createRoom(
    actorId: string,
    input: {
      title: string;
      description: string;
      topic: DiscussionTopic;
    },
  ) {
    const actor = await this.access.requireRole(actorId, "admin", "dosen");
    const title = sanitizeBoundedText(input.title, {
      fieldLabel: "Judul ruang diskusi",
      minLength: MIN_ROOM_TITLE_LENGTH,
      maxLength: MAX_ROOM_TITLE_LENGTH,
      multiline: false,
    });
    const description = sanitizeBoundedText(input.description, {
      fieldLabel: "Deskripsi ruang diskusi",
      minLength: MIN_ROOM_DESCRIPTION_LENGTH,
      maxLength: MAX_ROOM_DESCRIPTION_LENGTH,
      multiline: true,
    });
    const topic = requireDiscussionTopic(input.topic);

    try {
      return await this.discussions.createRoom({
        title,
        description,
        topic,
        createdBy: actor.id,
        isLocked: false,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async updateRoom(
    actorId: string,
    roomId: string,
    input: {
      title?: string;
      description?: string;
      topic?: DiscussionTopic;
    },
  ) {
    await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(roomId, "roomId");
    const existing = await this.discussions.findRoomById(id);
    if (!existing) {
      throw new NotFoundError("Ruang diskusi tidak ditemukan.");
    }

    const updates: {
      title?: string;
      description?: string;
      topic?: DiscussionTopic;
    } = {};

    if (input.title !== undefined) {
      updates.title = sanitizeBoundedText(input.title, {
        fieldLabel: "Judul ruang diskusi",
        minLength: MIN_ROOM_TITLE_LENGTH,
        maxLength: MAX_ROOM_TITLE_LENGTH,
        multiline: false,
      });
    }
    if (input.description !== undefined) {
      updates.description = sanitizeBoundedText(input.description, {
        fieldLabel: "Deskripsi ruang diskusi",
        minLength: MIN_ROOM_DESCRIPTION_LENGTH,
        maxLength: MAX_ROOM_DESCRIPTION_LENGTH,
        multiline: true,
      });
    }
    if (input.topic !== undefined) {
      updates.topic = requireDiscussionTopic(input.topic);
    }
    if (Object.keys(updates).length === 0) {
      throw new ValidationError(
        "Setidaknya satu properti ruang diskusi harus diperbarui.",
      );
    }

    try {
      const updated = await this.discussions.updateRoom(id, updates);
      if (!updated) {
        throw new NotFoundError("Ruang diskusi tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async setRoomLocked(actorId: string, roomId: string, isLocked: boolean) {
    await this.access.requireRole(actorId, "admin", "dosen");
    if (typeof isLocked !== "boolean") {
      throw new ValidationError("Status kunci ruang diskusi tidak valid.");
    }

    const id = requireUuid(roomId, "roomId");
    const existing = await this.discussions.findRoomById(id);
    if (!existing) {
      throw new NotFoundError("Ruang diskusi tidak ditemukan.");
    }

    try {
      const updated = await this.discussions.updateRoom(id, { isLocked });
      if (!updated) {
        throw new NotFoundError("Ruang diskusi tidak ditemukan.");
      }
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteRoom(actorId: string, roomId: string) {
    await this.access.requireRole(actorId, "admin", "dosen");
    const id = requireUuid(roomId, "roomId");
    try {
      if (!(await this.discussions.deleteRoom(id))) {
        throw new NotFoundError("Ruang diskusi tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async listMessagesByRoom(
    actorId: string,
    roomId: string,
    page?: Partial<PageRequest>,
  ) {
    const room = await this.getRoomById(actorId, roomId);
    return this.discussions.listMessagesByRoom(room.id, normalizePage(page));
  }

  async listEnrichedMessagesByRoom(
    actorId: string,
    roomId: string,
    page?: Partial<PageRequest>,
  ): Promise<PageResult<DiscussionMessageView>> {
    const messagePage = await this.listMessagesByRoom(actorId, roomId, page);
    if (messagePage.items.length === 0) {
      return {
        ...messagePage,
        items: [],
      };
    }

    const senderIds = [
      ...new Set(messagePage.items.map((msg) => msg.senderId)),
    ];
    const senders = await this.users.findByIds(senderIds);
    const senderById = new Map(senders.map((user) => [user.id, user]));

    return {
      ...messagePage,
      items: messagePage.items.map((message) =>
        toDiscussionMessageView(message, senderById.get(message.senderId)),
      ),
    };
  }

  async sendMessage(
    actorId: string,
    roomId: string,
    input: {
      messageType?: DiscussionMessageType;
      content: string;
    },
  ): Promise<DiscussionMessageView> {
    const actor = await this.access.requireActor(actorId);
    const id = requireUuid(roomId, "roomId");
    const room = await this.discussions.findRoomById(id);
    if (!room) {
      throw new NotFoundError("Ruang diskusi tidak ditemukan.");
    }
    if (room.isLocked) {
      throw new ConflictError(
        "Ruang diskusi sedang dikunci sehingga tidak dapat menerima pesan baru.",
      );
    }

    const messageType =
      input.messageType === undefined
        ? "diskusi"
        : requireDiscussionMessageType(input.messageType);
    const content = sanitizeBoundedText(input.content, {
      fieldLabel: "Isi pesan diskusi",
      minLength: 1,
      maxLength: MAX_MESSAGE_CONTENT_LENGTH,
      multiline: true,
    });

    try {
      const created = await this.discussions.createMessage({
        roomId: room.id,
        senderId: actor.id,
        messageType,
        content,
      });
      await this.discussions.touchRoom(room.id);
      return toDiscussionMessageView(created, actor);
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteMessage(actorId: string, messageId: string): Promise<void> {
    const actor = await this.access.requireActor(actorId);
    const id = requireUuid(messageId, "messageId");
    const message = await this.discussions.findMessageById(id);
    if (!message) {
      throw new NotFoundError("Pesan diskusi tidak ditemukan.");
    }

    const isModerator = actor.role === "admin" || actor.role === "dosen";
    const isOwner = message.senderId === actor.id;
    if (!isModerator && !isOwner) {
      throw new ForbiddenError(
        "Anda hanya dapat menghapus pesan yang Anda kirim sendiri.",
      );
    }

    try {
      if (!(await this.discussions.deleteMessage(id))) {
        throw new NotFoundError("Pesan diskusi tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }
}

export function sanitizeDiscussionText(
  raw: unknown,
  fieldLabel: string,
  multiline: boolean,
): string {
  if (typeof raw !== "string") {
    throw new ValidationError(`${fieldLabel} harus berupa teks.`);
  }

  // Strip ASCII control chars except newline (\n) and carriage return (\r)
  const withoutControls = raw.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    "",
  );

  if (!multiline) {
    return withoutControls.replace(/\s+/g, " ").trim();
  }

  return withoutControls
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function sanitizeBoundedText(
  raw: unknown,
  options: {
    fieldLabel: string;
    minLength: number;
    maxLength: number;
    multiline: boolean;
  },
): string {
  const sanitized = sanitizeDiscussionText(
    raw,
    options.fieldLabel,
    options.multiline,
  );
  if (sanitized.length === 0) {
    throw new ValidationError(`${options.fieldLabel} wajib diisi.`);
  }
  if (sanitized.length < options.minLength) {
    throw new ValidationError(
      `${options.fieldLabel} minimal ${options.minLength} karakter.`,
    );
  }
  if (sanitized.length > options.maxLength) {
    throw new ValidationError(
      `${options.fieldLabel} maksimal ${options.maxLength} karakter.`,
    );
  }

  return sanitized;
}

function normalizeRoomFilters(query: {
  search?: string;
  topic?: string;
}): DiscussionRoomFilters {
  const filters: DiscussionRoomFilters = {};

  if (query.topic !== undefined && query.topic !== "") {
    filters.topic = requireDiscussionTopic(query.topic);
  }

  if (query.search !== undefined) {
    const search = sanitizeDiscussionText(
      query.search,
      "Kata kunci pencarian",
      false,
    );
    if (search.length > MAX_SEARCH_LENGTH) {
      throw new ValidationError(
        `Kata kunci pencarian maksimal ${MAX_SEARCH_LENGTH} karakter.`,
      );
    }
    if (search.length > 0) {
      filters.search = search;
    }
  }

  return filters;
}

function requireDiscussionTopic(value: unknown): DiscussionTopic {
  if (!isDiscussionTopic(value)) {
    throw new ValidationError("Topik ruang diskusi tidak valid.");
  }

  return value;
}

function requireDiscussionMessageType(value: unknown): DiscussionMessageType {
  if (!isDiscussionMessageType(value)) {
    throw new ValidationError("Jenis pesan diskusi tidak valid.");
  }

  return value;
}

function toMessagePreview(content: string | null | undefined): string | null {
  if (!content) {
    return null;
  }
  const singleLine = content.replace(/\s+/g, " ").trim();
  if (!singleLine) {
    return null;
  }

  return singleLine.length > 96
    ? `${singleLine.slice(0, 93).trimEnd()}...`
    : singleLine;
}

export function toDiscussionRoomView(
  room: DatabaseDiscussionRoom,
  creator: UserRecord | undefined,
  summary: DiscussionRoomMessageSummary | undefined,
): DiscussionRoomView {
  return {
    id: room.id,
    title: room.title,
    description: room.description,
    topic: room.topic,
    createdBy: room.createdBy,
    creatorName: creator?.name ?? "Pengajar StuntEdu",
    creatorRole: creator?.role ?? "dosen",
    isLocked: room.isLocked,
    messageCount: summary?.messageCount ?? 0,
    lastMessageAtIso: summary?.lastMessageAt
      ? summary.lastMessageAt.toISOString()
      : null,
    lastMessagePreview: toMessagePreview(summary?.lastMessageContent),
    createdAtIso: room.createdAt.toISOString(),
    updatedAtIso: room.updatedAt.toISOString(),
  };
}

export function toDiscussionMessageView(
  message: DatabaseDiscussionMessage,
  sender: UserRecord | undefined,
): DiscussionMessageView {
  const senderName = sender?.name ?? "Pengguna";
  const senderRole = sender?.role ?? "mahasiswa";

  return {
    id: message.id,
    roomId: message.roomId,
    senderId: message.senderId,
    senderName,
    senderInitials: getUserInitials(senderName),
    senderRole,
    senderRoleLabel: getRoleLabel(senderRole),
    messageType: message.messageType,
    content: message.content,
    createdAtIso: message.createdAt.toISOString(),
    updatedAtIso: message.updatedAt.toISOString(),
  };
}
