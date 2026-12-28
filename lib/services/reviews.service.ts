import "server-only";

import type {
  LecturerStudentAssignmentRepository,
  PageRequest,
  ScreeningRepository,
  ScreeningReviewRepository,
  UserRepository,
} from "@/lib/repositories/contracts";
import type { DatabaseScreeningReview } from "@/types/database";
import type { DatabaseUuid } from "@/types/identity";
import { AccessControl } from "./access-control";
import {
  ForbiddenError,
  mapDatabaseConflict,
  NotFoundError,
  ValidationError,
} from "./errors";
import {
  normalizePage,
  requireText,
  requireUuid,
} from "./validation";

type ReviewStatus = DatabaseScreeningReview["status"];

type ReviewInput = Pick<
  DatabaseScreeningReview,
  | "feedback"
  | "riskFactorFeedback"
  | "recommendation"
  | "followUpQuestions"
  | "status"
>;

export class ScreeningReviewsService {
  private readonly access: AccessControl;

  constructor(
    private readonly reviews: ScreeningReviewRepository,
    private readonly screenings: ScreeningRepository,
    users: UserRepository,
    private readonly assignments: LecturerStudentAssignmentRepository,
  ) {
    this.access = new AccessControl(users, assignments, screenings);
  }

  async listByScreening(
    actorId: string,
    screeningId: string,
    page?: Partial<PageRequest>,
  ) {
    const actor = await this.access.requireActor(actorId);
    const { screeningId: id } = await this.access.requireScreeningAccess(
      actor,
      screeningId,
    );
    return this.reviews.listByScreening(id, normalizePage(page));
  }

  async listMyReviews(actorId: string, page?: Partial<PageRequest>) {
    const actor = await this.access.requireRole(actorId, "dosen", "admin");
    const studentIds =
      actor.role === "dosen"
        ? await this.assignments.findStudentIdsByLecturer(actor.id)
        : undefined;
    return this.reviews.listByLecturer(
      actor.id,
      normalizePage(page),
      studentIds,
    );
  }

  async createOrUpdate(
    actorId: string,
    screeningId: string,
    input: ReviewInput,
  ) {
    const reviewer = await this.access.requireRole(actorId, "dosen", "admin");
    const { screeningId: id, screening } =
      await this.access.requireScreeningAccess(reviewer, screeningId);
    if (
      reviewer.role === "dosen" &&
      !(await this.assignments.exists(reviewer.id, screening.studentId))
    ) {
      throw new ForbiddenError();
    }

    const normalized = normalizeReviewInput(input);
    const existing = await this.reviews.findByScreeningAndLecturer(
      id,
      reviewer.id,
    );
    try {
      const saved = existing
        ? await this.reviews.update(existing.id, normalized)
        : await this.reviews.create({
            screeningId: id,
            lecturerId: reviewer.id,
            ...normalized,
          });
      if (!saved) {
        throw new NotFoundError("Review tidak ditemukan.");
      }

      await this.syncScreeningReviewStatus(id);
      return saved;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async update(
    actorId: string,
    reviewId: string,
    input: Partial<ReviewInput>,
  ) {
    const reviewer = await this.access.requireRole(actorId, "dosen", "admin");
    const id = requireUuid(reviewId, "reviewId");
    const existing = await this.reviews.findById(id);
    if (!existing) {
      throw new NotFoundError("Review tidak ditemukan.");
    }
    if (reviewer.role === "dosen") {
      if (existing.lecturerId !== reviewer.id) {
        throw new ForbiddenError();
      }
      const { screening } = await this.access.requireScreeningAccess(
        reviewer,
        existing.screeningId,
      );
      if (!(await this.assignments.exists(reviewer.id, screening.studentId))) {
        throw new ForbiddenError();
      }
    }

    const normalized = normalizeReviewInput(input, true);
    if (Object.keys(normalized).length === 0) {
      throw new ValidationError("Setidaknya satu properti review harus diperbarui.");
    }

    try {
      const updated = await this.reviews.update(id, normalized);
      if (!updated) {
        throw new NotFoundError("Review tidak ditemukan.");
      }

      await this.syncScreeningReviewStatus(existing.screeningId);
      return updated;
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  async delete(actorId: string, reviewId: string) {
    const actor = await this.access.requireRole(actorId, "dosen", "admin");
    const id = requireUuid(reviewId, "reviewId");
    const review = await this.reviews.findById(id);
    if (!review) {
      throw new NotFoundError("Review tidak ditemukan.");
    }
    if (actor.role === "dosen") {
      if (review.lecturerId !== actor.id) {
        throw new ForbiddenError();
      }
      const { screening } = await this.access.requireScreeningAccess(
        actor,
        review.screeningId,
      );
      if (!(await this.assignments.exists(actor.id, screening.studentId))) {
        throw new ForbiddenError();
      }
    }

    try {
      if (!(await this.reviews.delete(id))) {
        throw new NotFoundError("Review tidak ditemukan.");
      }

      await this.syncScreeningReviewStatus(review.screeningId);
    } catch (error) {
      mapDatabaseConflict(error);
    }
  }

  private async syncScreeningReviewStatus(
    screeningId: DatabaseUuid,
  ): Promise<void> {
    const allReviews = await this.reviews.listByScreening(screeningId, {
      limit: 100,
      offset: 0,
    });
    const statuses = allReviews.items.map((item) => item.status);
    const nextStatus = computeAggregatedReviewStatus(statuses);
    await this.screenings.update(screeningId, { reviewStatus: nextStatus });
  }
}

export function computeAggregatedReviewStatus(
  statuses: readonly ReviewStatus[],
): ReviewStatus {
  if (statuses.includes("revision_requested")) {
    return "revision_requested";
  }
  if (statuses.includes("reviewed")) {
    return "reviewed";
  }
  return "pending";
}

function normalizeReviewInput(input: ReviewInput): ReviewInput;
function normalizeReviewInput(
  input: Partial<ReviewInput>,
  partial: true,
): Partial<ReviewInput>;
function normalizeReviewInput(
  input: Partial<ReviewInput>,
  partial = false,
): Partial<ReviewInput> {
  const normalized: {
    feedback?: string;
    riskFactorFeedback?: string;
    recommendation?: string;
    followUpQuestions?: string;
    status?: ReviewStatus;
  } = {};

  if (input.feedback !== undefined) {
    normalized.feedback = requireText(input.feedback, "feedback", 10000);
  } else if (!partial) {
    throw new ValidationError("feedback wajib diisi.");
  }

  const optionalFields = [
    "riskFactorFeedback",
    "recommendation",
    "followUpQuestions",
  ] as const;
  for (const field of optionalFields) {
    const value = input[field];
    if (value !== undefined) {
      normalized[field] = requireText(value, field, 10000, {
        allowEmpty: true,
      });
    } else if (!partial) {
      normalized[field] = "";
    }
  }

  if (input.status !== undefined) {
    normalized.status = requireReviewStatus(input.status);
  } else if (!partial) {
    normalized.status = "reviewed";
  }

  return normalized;
}

function requireReviewStatus(value: unknown): ReviewStatus {
  if (
    value !== "pending" &&
    value !== "reviewed" &&
    value !== "revision_requested"
  ) {
    throw new ValidationError("status review tidak valid.");
  }

  return value;
}
