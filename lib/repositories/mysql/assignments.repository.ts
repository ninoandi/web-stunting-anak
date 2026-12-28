import "server-only";

import { and, asc, eq, inArray, or } from "drizzle-orm";
import { lecturerStudentAssignments, users } from "@/lib/db/schema";
import type { DatabaseUuid } from "@/types/identity";
import type {
  LecturerStudentAssignmentRepository,
  UserRecord,
} from "../contracts";
import {
  executeQuery,
  newDatabaseId,
  rowCount,
  type MySqlDatabase,
} from "./shared";

export class MySqlLecturerStudentAssignmentRepository
  implements LecturerStudentAssignmentRepository
{
  constructor(private readonly database: MySqlDatabase) {}

  async findStudentIdsByLecturer(
    lecturerId: DatabaseUuid,
  ): Promise<DatabaseUuid[]> {
    const rows = await executeQuery(
      this.database
        .select({ studentId: lecturerStudentAssignments.studentId })
        .from(lecturerStudentAssignments)
        .where(eq(lecturerStudentAssignments.lecturerId, lecturerId)),
    );
    return rows.map(({ studentId }) => studentId);
  }

  async findLecturerIdsByStudent(
    studentId: DatabaseUuid,
  ): Promise<DatabaseUuid[]> {
    const rows = await executeQuery(
      this.database
        .select({ lecturerId: lecturerStudentAssignments.lecturerId })
        .from(lecturerStudentAssignments)
        .where(eq(lecturerStudentAssignments.studentId, studentId)),
    );
    return rows.map(({ lecturerId }) => lecturerId);
  }

  async exists(
    lecturerId: DatabaseUuid,
    studentId: DatabaseUuid,
  ): Promise<boolean> {
    const rows = await executeQuery(
      this.database
        .select({ id: lecturerStudentAssignments.id })
        .from(lecturerStudentAssignments)
        .where(
          and(
            eq(lecturerStudentAssignments.lecturerId, lecturerId),
            eq(lecturerStudentAssignments.studentId, studentId),
          ),
        )
        .limit(1),
    );
    return rows.length > 0;
  }

  async listAssignmentsForStudents(
    studentIds: readonly DatabaseUuid[],
  ): Promise<Array<{ studentId: DatabaseUuid; lecturer: UserRecord }>> {
    if (studentIds.length === 0) {
      return [];
    }

    const rows = await executeQuery(
      this.database
        .select({
          studentId: lecturerStudentAssignments.studentId,
          lecturerId: users.id,
          lecturerName: users.name,
          lecturerEmail: users.email,
          lecturerRole: users.role,
        })
        .from(lecturerStudentAssignments)
        .innerJoin(
          users,
          eq(lecturerStudentAssignments.lecturerId, users.id),
        )
        .where(
          and(
            inArray(lecturerStudentAssignments.studentId, [...studentIds]),
            eq(users.role, "dosen"),
          ),
        )
        .orderBy(asc(users.name)),
    );

    return rows.map((row) => ({
      studentId: row.studentId,
      lecturer: {
        id: row.lecturerId,
        name: row.lecturerName,
        email: row.lecturerEmail,
        role: row.lecturerRole,
      },
    }));
  }

  async countStudentsByLecturerIds(
    lecturerIds: readonly DatabaseUuid[],
  ): Promise<Record<string, number>> {
    if (lecturerIds.length === 0) {
      return {};
    }

    const rows = await executeQuery(
      this.database
        .select({
          lecturerId: lecturerStudentAssignments.lecturerId,
          total: rowCount(),
        })
        .from(lecturerStudentAssignments)
        .where(inArray(lecturerStudentAssignments.lecturerId, [...lecturerIds]))
        .groupBy(lecturerStudentAssignments.lecturerId),
    );

    const counts: Record<string, number> = {};
    for (const row of rows) {
      counts[row.lecturerId] = Number(row.total) || 0;
    }

    return counts;
  }

  async setLecturersForStudent(
    studentId: DatabaseUuid,
    lecturerIds: readonly DatabaseUuid[],
  ): Promise<void> {
    const uniqueLecturerIds = [...new Set(lecturerIds)];

    await executeQuery(
      this.database.transaction(async (tx) => {
        await tx
          .delete(lecturerStudentAssignments)
          .where(eq(lecturerStudentAssignments.studentId, studentId));

        if (uniqueLecturerIds.length > 0) {
          await tx.insert(lecturerStudentAssignments).values(
            uniqueLecturerIds.map((lecturerId) => ({
              id: newDatabaseId(),
              lecturerId,
              studentId,
            })),
          );
        }
      }),
    );
  }

  async deleteByUserId(userId: DatabaseUuid): Promise<void> {
    await executeQuery(
      this.database
        .delete(lecturerStudentAssignments)
        .where(
          or(
            eq(lecturerStudentAssignments.lecturerId, userId),
            eq(lecturerStudentAssignments.studentId, userId),
          ),
        ),
    );
  }
}
