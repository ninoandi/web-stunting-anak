import type {
  ChildProfile,
  ScreeningRecord,
  ScreeningReviewStatus,
} from "@/types/screening";
import type { DemoUser } from "@/types/user";

export function isScreeningReviewStatus(
  value: string,
): value is ScreeningReviewStatus {
  return (
    value === "pending" ||
    value === "reviewed" ||
    value === "revision_requested"
  );
}

export type AgeAtExamination = {
  years: number;
  months: number;
};

export const screeningReviewStatusLabels: Record<
  ScreeningReviewStatus,
  string
> = {
  pending: "Menunggu Tinjauan",
  reviewed: "Ditinjau",
  revision_requested: "Perlu Revisi",
};

export function getScreeningStatusTone(
  status: ScreeningReviewStatus,
): "success" | "secondary" | "neutral" {
  if (status === "reviewed") return "success";
  if (status === "pending") return "secondary";
  return "neutral";
}

export function canViewScreening(
  screening: ScreeningRecord,
  user: DemoUser | null,
): boolean {
  if (!user) return false;
  if (user.role === "admin" || user.role === "dosen") return true;
  return screening.studentId === user.id || screening.studentId === user.email;
}

export function canManageScreeningRecord(
  screening: ScreeningRecord,
  user: DemoUser | null,
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "mahasiswa") {
    return screening.studentId === user.id;
  }
  return false;
}

export function canManageChildProfile(
  child: ChildProfile,
  user: DemoUser | null,
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "mahasiswa") {
    return child.ownerStudentId === user.id;
  }
  return false;
}

export function canReviewScreening(user: DemoUser | null): boolean {
  return Boolean(user && (user.role === "dosen" || user.role === "admin"));
}

export function getScreeningOverviewPath(user: DemoUser | null): string {
  return user?.role === "dosen" ? "/screening-monitoring" : "/stunting-screening";
}

function parseLocalDate(value: string) {
  return new Date(`${value}T00:00:00`);
}

export function getAgeAtExamination(
  birthDate: string,
  examinationDate: string,
): AgeAtExamination {
  const birth = parseLocalDate(birthDate);
  const examination = parseLocalDate(examinationDate);
  let years = examination.getFullYear() - birth.getFullYear();
  let months = examination.getMonth() - birth.getMonth();

  if (examination.getDate() < birth.getDate()) {
    months -= 1;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months };
}

export function formatAgeAtExamination(
  birthDate: string,
  examinationDate: string,
) {
  const { years, months } = getAgeAtExamination(birthDate, examinationDate);

  if (years > 0) {
    return months > 0
      ? `${years} tahun ${months} bulan`
      : `${years} tahun`;
  }

  return `${months} bulan`;
}
