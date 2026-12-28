import "server-only";

import {
  buildAIContextSummary,
  generateMockAIResponse,
} from "@/lib/mock-data/ai-responses";
import type {
  AIRepository,
  ChildRepository,
  LecturerStudentAssignmentRepository,
  PageRequest,
  ScreeningRepository,
  UserRepository,
} from "@/lib/repositories/contracts";
import { formatAgeAtExamination } from "@/lib/utils/screening";
import type { AIConversationOwnerRole } from "@/types/ai-conversation";
import type { AIMessage } from "@/types/ai-message";
import type {
  DatabaseAIConversation,
  DatabaseAIMessage,
  DatabaseChild,
  DatabaseScreeningRecord,
} from "@/types/database";
import type { ChildProfile, ScreeningRecord } from "@/types/screening";
import { AccessControl } from "./access-control";
import {
  ConflictError,
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
} from "./errors";
import { normalizePage, requireText, requireUuid } from "./validation";

export class AIService {
  private readonly access: AccessControl;

  constructor(
    private readonly ai: AIRepository,
    private readonly screenings: ScreeningRepository,
    private readonly children: ChildRepository,
    users: UserRepository,
    assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new AccessControl(users, assignments, screenings);
  }

  async listMyConversations(actorId: string, page?: Partial<PageRequest>) {
    const actor = await this.access.requireActor(actorId);
    return this.ai.listConversationsByOwner(actor.id, normalizePage(page));
  }

  async listByScreening(
    actorId: string,
    screeningId: string,
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    await this.access.requireScreeningAccess(actor, screeningId);
    const normalizedPage = normalizePage(page);
    const result = await this.ai.listConversationsByScreening(
      requireUuid(screeningId, "screeningId"),
      normalizedPage,
    );
    if (actor.role === "mahasiswa") {
      const items = result.items.filter(
        (conversation) => conversation.ownerId === actor.id,
      );
      return {
        ...result,
        items,
        total: items.length,
      };
    }

    return result;
  }

  async getConversation(actorId: string, conversationId: string) {
    const actor = await this.access.requireActor(actorId);
    const conversation = await this.findConversation(conversationId);
    await this.assertConversationReadAccess(actor, conversation);
    return conversation;
  }

  async listMessages(
    actorId: string,
    conversationId: string,
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const conversation = await this.findConversation(conversationId);
    await this.assertConversationReadAccess(actor, conversation);
    return this.ai.listMessages(conversation.id, normalizePage(page));
  }

  async startConversation(
    actorId: string,
    screeningId: string,
    input: { title?: string },
  ) {
    const actor = await this.access.requireActor(actorId);
    if (actor.role !== "mahasiswa" && actor.role !== "dosen") {
      throw new ForbiddenError(
        "Hanya mahasiswa atau dosen yang dapat membuat percakapan skrining.",
      );
    }

    const { screening } = await this.access.requireScreeningAccess(
      actor,
      screeningId,
    );
    const child = await this.children.findById(screening.childId);
    if (!child) {
      throw new NotFoundError("Anak pada skrining tidak ditemukan.");
    }

    const title =
      input.title === undefined
        ? "Percakapan baru"
        : requireText(input.title, "title", 191);
    const ownerRole: AIConversationOwnerRole = actor.role;
    const uiScreening = toSimulationScreening(screening, actor.name);
    const uiChild = toSimulationChild(child);
    const ageAtExamination = formatAgeAtExamination(
      uiChild.birthDate,
      uiScreening.examinationDate,
    );
    const contextSummary = buildAIContextSummary(
      uiScreening,
      uiChild,
      ageAtExamination,
    );

    try {
      return await this.ai.createConversation({
        screeningId: screening.id,
        ownerId: actor.id,
        ownerRole,
        title,
        contextSummary,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async addUserMessage(
    actorId: string,
    conversationId: string,
    content: string,
  ) {
    const actor = await this.access.requireActor(actorId);
    const conversation = await this.findConversation(conversationId);
    await this.access.requireScreeningAccess(actor, conversation.screeningId);
    if (
      actor.id !== conversation.ownerId ||
      actor.role !== conversation.ownerRole
    ) {
      throw new ForbiddenError("Hanya pemilik percakapan yang dapat mengirim pesan.");
    }

    const normalizedContent = requireText(content, "content", 20000);
    try {
      return await this.ai.createMessage({
        conversationId: conversation.id,
        role: "user",
        content: normalizedContent,
      });
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async sendSimulatedMessage(
    actorId: string,
    conversationId: string,
    content: string,
  ) {
    const actor = await this.access.requireActor(actorId);
    const conversation = await this.findConversation(conversationId);
    const { screening } = await this.access.requireScreeningAccess(
      actor,
      conversation.screeningId,
    );
    if (
      actor.id !== conversation.ownerId ||
      actor.role !== conversation.ownerRole
    ) {
      throw new ForbiddenError(
        "Hanya pemilik percakapan yang dapat mengirim pesan.",
      );
    }

    const child = await this.children.findById(screening.childId);
    if (!child) {
      throw new NotFoundError("Anak pada skrining tidak ditemukan.");
    }

    const normalizedContent = requireText(content, "content", 20000);
    const existingMessages = await this.ai.listMessages(conversation.id, {
      limit: 100,
      offset: 0,
    });
    const hasPriorUserMessage = existingMessages.items.some(
      (message) => message.role === "user",
    );
    const historyPage = await this.screenings.list(
      actor.role === "mahasiswa"
        ? { childId: child.id, studentId: actor.id }
        : { childId: child.id },
      { limit: 100, offset: 0 },
    );

    try {
      const userMessage = await this.ai.createMessage({
        conversationId: conversation.id,
        role: "user",
        content: normalizedContent,
      });

      const uiScreening = toSimulationScreening(screening, actor.name);
      const uiChild = toSimulationChild(child);
      const ageAtExamination = formatAgeAtExamination(
        uiChild.birthDate,
        uiScreening.examinationDate,
      );
      const contextSummary = buildAIContextSummary(
        uiScreening,
        uiChild,
        ageAtExamination,
      );

      const replyContent = generateMockAIResponse({
        message: normalizedContent,
        screening: uiScreening,
        child: uiChild,
        ageAtExamination,
        history: historyPage.items.map((item) =>
          toSimulationScreening(item, actor.name),
        ),
        conversationContext: {
          conversationId: conversation.id,
          screeningId: screening.id,
          childId: child.id,
          summary: contextSummary,
          lastUpdatedAt: new Date().toISOString(),
        },
        messages: [...existingMessages.items, userMessage].map(
          toSimulationMessage,
        ),
      });

      const assistantMessage = await this.ai.createMessage({
        conversationId: conversation.id,
        role: "assistant",
        content: replyContent,
      });

      const nextTitle = hasPriorUserMessage
        ? conversation.title
        : createConversationTitle(normalizedContent);
      const updatedConversation =
        (await this.ai.updateConversation(conversation.id, {
          title: nextTitle,
          contextSummary,
        })) ?? conversation;

      return {
        conversation: updatedConversation,
        userMessage,
        assistantMessage,
      };
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async deleteConversation(
    actorId: string,
    conversationId: string,
    options: { confirmMessageDeletion: boolean },
  ) {
    const actor = await this.access.requireActor(actorId);
    if (options.confirmMessageDeletion !== true) {
      throw new ConflictError(
        "Penghapusan percakapan juga menghapus seluruh pesannya; konfirmasi eksplisit diperlukan.",
      );
    }

    const conversation = await this.findConversation(conversationId);
    await this.access.requireScreeningAccess(actor, conversation.screeningId);
    if (actor.role !== "admin" && actor.id !== conversation.ownerId) {
      throw new ForbiddenError();
    }

    try {
      if (!(await this.ai.deleteConversation(conversation.id))) {
        throw new NotFoundError("Percakapan tidak ditemukan.");
      }
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  private async findConversation(conversationId: string) {
    const id = requireUuid(conversationId, "conversationId");
    const conversation = await this.ai.findConversationById(id);
    if (!conversation) {
      throw new NotFoundError("Percakapan tidak ditemukan.");
    }

    return conversation;
  }

  private async assertConversationReadAccess(
    actor: Awaited<ReturnType<AccessControl["requireActor"]>>,
    conversation: DatabaseAIConversation,
  ) {
    await this.access.requireScreeningAccess(actor, conversation.screeningId);
    if (actor.role === "mahasiswa" && actor.id !== conversation.ownerId) {
      throw new ForbiddenError();
    }
  }
}

function createConversationTitle(content: string): string {
  const title = content.trim().replace(/\s+/g, " ");
  return title.length > 52 ? `${title.slice(0, 49).trimEnd()}...` : title;
}

function toSimulationChild(child: DatabaseChild): ChildProfile {
  return {
    id: child.id,
    code: child.childCode,
    name: child.name ?? child.childCode,
    birthDate: child.birthDate,
    gender: child.gender,
  };
}

function toSimulationScreening(
  screening: DatabaseScreeningRecord,
  studentName: string,
): ScreeningRecord {
  return {
    id: screening.id,
    childId: screening.childId,
    studentId: screening.studentId,
    studentName,
    examinationDate: screening.examinationDate,
    weight: screening.weight,
    height: screening.height,
    measurementMethod: screening.measurementMethod,
    breastfeedingHistory: screening.breastfeedingHistory,
    dietaryPattern: screening.dietaryPattern,
    diseaseHistory: screening.diseaseHistory,
    sanitationCondition: screening.sanitationCondition,
    socioeconomicCondition: screening.socioeconomicCondition,
    observationNotes: screening.observationNotes,
    reviewStatus: screening.reviewStatus,
    createdAt: screening.createdAt.toISOString(),
    updatedAt: screening.updatedAt.toISOString(),
  };
}

function toSimulationMessage(message: DatabaseAIMessage): AIMessage {
  return {
    id: message.id,
    conversationId: message.conversationId,
    role: message.role,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}
