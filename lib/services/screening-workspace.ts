import "server-only";

import { db } from "@/lib/db";
import { resolveLegacyScreeningId } from "@/lib/migrations/identity-mapping";
import { createMysqlRepositories } from "@/lib/repositories/mysql";
import type { MySqlDatabase } from "@/lib/repositories/mysql/shared";
import type { AIConversationSession } from "@/types/ai-conversation";
import type { AIMessage } from "@/types/ai-message";
import type {
  DatabaseAIConversation,
  DatabaseAIMessage,
  DatabaseChild,
  DatabaseScreeningRecord,
  DatabaseScreeningReview,
} from "@/types/database";
import { isDatabaseUuid, type DatabaseUuid } from "@/types/identity";
import type {
  ChildProfile,
  ScreeningRecord,
  ScreeningReview,
  ScreeningStudentOption,
} from "@/types/screening";
import type { DemoUser } from "@/types/user";
import { createServices } from "./create-services";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";

export type ScreeningWorkspaceData = {
  children: ChildProfile[];
  screenings: ScreeningRecord[];
  reviews: ScreeningReview[];
  students: ScreeningStudentOption[];
  aiSessions: AIConversationSession[];
};

const PAGE_LIMIT = 100;

export function toChildProfileView(row: DatabaseChild): ChildProfile {
  return {
    id: row.id,
    code: row.childCode,
    name: row.name ?? row.childCode,
    birthDate: row.birthDate,
    gender: row.gender,
    ownerStudentId: row.ownerStudentId,
  };
}

export function toScreeningRecordView(
  row: DatabaseScreeningRecord,
  studentName: string,
): ScreeningRecord {
  return {
    id: row.id,
    childId: row.childId,
    studentId: row.studentId,
    studentName,
    examinationDate: row.examinationDate,
    weight: row.weight,
    height: row.height,
    measurementMethod: row.measurementMethod,
    breastfeedingHistory: row.breastfeedingHistory,
    dietaryPattern: row.dietaryPattern,
    diseaseHistory: row.diseaseHistory,
    sanitationCondition: row.sanitationCondition,
    socioeconomicCondition: row.socioeconomicCondition,
    observationNotes: row.observationNotes,
    reviewStatus: row.reviewStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toScreeningReviewView(
  row: DatabaseScreeningReview,
  lecturerName: string,
): ScreeningReview {
  return {
    id: row.id,
    screeningId: row.screeningId,
    lecturerId: row.lecturerId,
    lecturerName,
    feedback: row.feedback,
    riskFactorFeedback: row.riskFactorFeedback,
    recommendation: row.recommendation,
    followUpQuestions: row.followUpQuestions,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toAIMessageView(row: DatabaseAIMessage): AIMessage {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toAIConversationSessionView(
  conversation: DatabaseAIConversation,
  childId: string,
  messages: readonly DatabaseAIMessage[],
): AIConversationSession {
  return {
    conversation: {
      id: conversation.id,
      screeningId: conversation.screeningId,
      ownerId: conversation.ownerId,
      ownerRole: conversation.ownerRole,
      title: conversation.title,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    },
    context: {
      conversationId: conversation.id,
      screeningId: conversation.screeningId,
      childId,
      summary: conversation.contextSummary,
      lastUpdatedAt: conversation.updatedAt.toISOString(),
    },
    messages: messages.map(toAIMessageView),
  };
}

export function resolveScreeningParamToUuid(
  rawId: string,
): DatabaseUuid | null {
  const trimmed = rawId.trim();
  if (isDatabaseUuid(trimmed)) {
    return trimmed;
  }

  const legacy = resolveLegacyScreeningId(trimmed);
  return legacy.status === "mapped" ? legacy.databaseId : null;
}

async function collectAllPages<T>(
  fetchPage: (offset: number) => Promise<{ items: T[]; total: number }>,
): Promise<T[]> {
  const allItems: T[] = [];
  let offset = 0;

  while (true) {
    const page = await fetchPage(offset);
    allItems.push(...page.items);
    offset += page.items.length;
    if (page.items.length === 0 || offset >= page.total) {
      break;
    }
  }

  return allItems;
}

async function loadStudentOptionsForActor(
  actor: DemoUser,
  repositories: ReturnType<typeof createMysqlRepositories>,
): Promise<ScreeningStudentOption[]> {
  if (actor.role !== "admin") {
    return [];
  }

  const students = await collectAllPages((offset) =>
    repositories.users.listByRole("mahasiswa", {
      limit: PAGE_LIMIT,
      offset,
    }),
  );

  return students.map((student) => ({
    id: student.id,
    name: student.name,
    email: student.email,
  }));
}

export async function loadScreeningOverviewWorkspace(
  actor: DemoUser,
  database: MySqlDatabase = db,
): Promise<ScreeningWorkspaceData> {
  const services = createServices(database);
  const repositories = createMysqlRepositories(database);

  const [rawScreenings, rawChildren, students] = await Promise.all([
    collectAllPages((offset) =>
      services.screenings.list(actor.id, {}, { limit: PAGE_LIMIT, offset }),
    ),
    collectAllPages((offset) =>
      services.children.list(actor.id, { limit: PAGE_LIMIT, offset }),
    ),
    loadStudentOptionsForActor(actor, repositories),
  ]);

  const childById = new Map<string, DatabaseChild>(
    rawChildren.map((child) => [child.id, child]),
  );

  const missingChildIds = [
    ...new Set(
      rawScreenings
        .map((record) => record.childId)
        .filter((childId) => !childById.has(childId)),
    ),
  ];
  if (missingChildIds.length > 0) {
    const fetchedMissing = await Promise.all(
      missingChildIds.map((childId) => repositories.children.findById(childId)),
    );
    for (const child of fetchedMissing) {
      if (child) {
        childById.set(child.id, child);
      }
    }
  }

  const uniqueStudentIds = [
    ...new Set(rawScreenings.map((record) => record.studentId)),
  ];
  const studentRows = await repositories.users.findByIds(uniqueStudentIds);
  const studentNameById = new Map(
    studentRows.map((student) => [student.id, student.name]),
  );

  return {
    children: [...childById.values()].map(toChildProfileView),
    screenings: rawScreenings.map((record) =>
      toScreeningRecordView(
        record,
        studentNameById.get(record.studentId) ?? "Mahasiswa",
      ),
    ),
    reviews: [],
    students,
    aiSessions: [],
  };
}

export async function loadScreeningFormWorkspace(
  actor: DemoUser,
  rawScreeningId?: string,
  database: MySqlDatabase = db,
): Promise<ScreeningWorkspaceData & { targetScreeningId: string | null }> {
  const services = createServices(database);
  const repositories = createMysqlRepositories(database);

  const [rawChildren, students] = await Promise.all([
    collectAllPages((offset) =>
      services.children.list(actor.id, { limit: PAGE_LIMIT, offset }),
    ),
    loadStudentOptionsForActor(actor, repositories),
  ]);

  const childById = new Map<string, DatabaseChild>(
    rawChildren.map((child) => [child.id, child]),
  );

  if (!rawScreeningId) {
    return {
      children: [...childById.values()].map(toChildProfileView),
      screenings: [],
      reviews: [],
      students,
      aiSessions: [],
      targetScreeningId: null,
    };
  }

  const resolvedScreeningId = resolveScreeningParamToUuid(rawScreeningId);
  if (!resolvedScreeningId) {
    return {
      children: [...childById.values()].map(toChildProfileView),
      screenings: [],
      reviews: [],
      students,
      aiSessions: [],
      targetScreeningId: null,
    };
  }

  try {
    const screening = await services.screenings.getById(
      actor.id,
      resolvedScreeningId,
    );
    if (!childById.has(screening.childId)) {
      const child = await repositories.children.findById(screening.childId);
      if (child) {
        childById.set(child.id, child);
      }
    }

    const studentRows = await repositories.users.findByIds([
      screening.studentId,
    ]);
    const studentName = studentRows[0]?.name ?? "Mahasiswa";

    return {
      children: [...childById.values()].map(toChildProfileView),
      screenings: [toScreeningRecordView(screening, studentName)],
      reviews: [],
      students,
      aiSessions: [],
      targetScreeningId: screening.id,
    };
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof ForbiddenError ||
      error instanceof ValidationError
    ) {
      return {
        children: [...childById.values()].map(toChildProfileView),
        screenings: [],
        reviews: [],
        students,
        aiSessions: [],
        targetScreeningId: null,
      };
    }

    throw error;
  }
}

export async function loadScreeningDetailWorkspace(
  actor: DemoUser,
  rawScreeningId: string,
  database: MySqlDatabase = db,
): Promise<(ScreeningWorkspaceData & { targetScreeningId: string }) | null> {
  const resolvedScreeningId = resolveScreeningParamToUuid(rawScreeningId);
  if (!resolvedScreeningId) {
    return null;
  }

  const services = createServices(database);
  const repositories = createMysqlRepositories(database);

  let screening: DatabaseScreeningRecord;
  try {
    screening = await services.screenings.getById(
      actor.id,
      resolvedScreeningId,
    );
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof ForbiddenError ||
      error instanceof ValidationError
    ) {
      return null;
    }

    throw error;
  }

  const child = await repositories.children.findById(screening.childId);
  if (!child) {
    return null;
  }

  const [historyRows, reviewRows, conversationRows] = await Promise.all([
    collectAllPages((offset) =>
      services.screenings.list(
        actor.id,
        { childId: child.id },
        { limit: PAGE_LIMIT, offset },
      ),
    ),
    collectAllPages((offset) =>
      services.reviews.listByScreening(actor.id, screening.id, {
        limit: PAGE_LIMIT,
        offset,
      }),
    ),
    collectAllPages((offset) =>
      services.ai.listByScreening(actor.id, screening.id, {
        limit: PAGE_LIMIT,
        offset,
      }),
    ),
  ]);

  const messagesByConversation = await Promise.all(
    conversationRows.map(async (conversation) => {
      const messages = await collectAllPages((offset) =>
        services.ai.listMessages(actor.id, conversation.id, {
          limit: PAGE_LIMIT,
          offset,
        }),
      );
      return { conversation, messages };
    }),
  );

  const userIdsToResolve = [
    ...new Set([
      screening.studentId,
      ...historyRows.map((row) => row.studentId),
      ...reviewRows.map((row) => row.lecturerId),
    ]),
  ];
  const userRows = await repositories.users.findByIds(userIdsToResolve);
  const userNameById = new Map(userRows.map((user) => [user.id, user.name]));

  const historyMap = new Map<string, DatabaseScreeningRecord>();
  historyMap.set(screening.id, screening);
  for (const row of historyRows) {
    historyMap.set(row.id, row);
  }

  return {
    targetScreeningId: screening.id,
    children: [toChildProfileView(child)],
    screenings: [...historyMap.values()].map((row) =>
      toScreeningRecordView(
        row,
        userNameById.get(row.studentId) ?? "Mahasiswa",
      ),
    ),
    reviews: reviewRows
      .map((row) =>
        toScreeningReviewView(
          row,
          userNameById.get(row.lecturerId) ?? "Pengajar",
        ),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    students: [],
    aiSessions: messagesByConversation.map(({ conversation, messages }) =>
      toAIConversationSessionView(conversation, child.id, messages),
    ),
  };
}
