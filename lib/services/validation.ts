import { databaseUuid, isDatabaseUuid, type DatabaseUuid } from "@/types/identity";
import { ForbiddenError, ValidationError } from "./errors";
import type { PageRequest } from "@/lib/repositories/contracts";
import type { UserRole } from "@/types/user";
import type { UserRecord } from "@/lib/repositories/contracts";

const MAX_PAGE_SIZE = 100;

export function requireUuid(value: unknown, fieldName: string): DatabaseUuid {
  if (!isDatabaseUuid(value)) {
    throw new ValidationError(`${fieldName} harus berupa UUID yang valid.`);
  }

  return databaseUuid(value);
}

export function normalizePage(
  input: Partial<PageRequest> | undefined,
): PageRequest {
  const limit = input?.limit ?? 20;
  const offset = input?.offset ?? 0;

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new ValidationError(`limit harus bilangan bulat antara 1-${MAX_PAGE_SIZE}.`);
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new ValidationError("offset harus bilangan bulat non-negatif.");
  }

  return { limit, offset };
}

export function requireText(
  value: unknown,
  fieldName: string,
  maxLength: number,
  options: { allowEmpty?: boolean } = {},
): string {
  if (typeof value !== "string") {
    throw new ValidationError(`${fieldName} harus berupa teks.`);
  }

  const normalized = value.trim();
  if (!options.allowEmpty && normalized.length === 0) {
    throw new ValidationError(`${fieldName} wajib diisi.`);
  }

  if (normalized.length > maxLength) {
    throw new ValidationError(`${fieldName} melebihi ${maxLength} karakter.`);
  }

  return normalized;
}

export function getCurrentDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function requireDate(value: unknown, fieldName: string): string {
  const date = requireText(value, fieldName, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ValidationError(`${fieldName} harus menggunakan format YYYY-MM-DD.`);
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new ValidationError(`${fieldName} bukan tanggal yang valid.`);
  }

  return date;
}

export function requirePositiveNumber(
  value: unknown,
  fieldName: string,
  maximum: number,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    value > maximum
  ) {
    throw new ValidationError(`${fieldName} harus lebih besar dari 0 dan maksimal ${maximum}.`);
  }

  const rounded = Math.round(value * 100) / 100;
  if (rounded <= 0) {
    throw new ValidationError(`${fieldName} terlalu kecil untuk disimpan.`);
  }

  return rounded;
}

export function requirePositiveInteger(
  value: unknown,
  fieldName: string,
  maximum: number,
): number {
  const number = requirePositiveNumber(value, fieldName, maximum);
  if (!Number.isInteger(number)) {
    throw new ValidationError(`${fieldName} harus berupa bilangan bulat.`);
  }

  return number;
}

export function requireStringArray(
  value: unknown,
  fieldName: string,
  maxItems = 100,
  maxItemLength = 2000,
): string[] {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new ValidationError(`${fieldName} harus berupa daftar teks yang valid.`);
  }

  return value.map((item, index) =>
    requireText(item, `${fieldName}[${index}]`, maxItemLength),
  );
}

export function requireAnswers(
  value: unknown,
): Record<string, string> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new ValidationError("answers harus berupa objek jawaban.");
  }

  const entries = Object.entries(value);
  if (entries.length > 500) {
    throw new ValidationError("answers memuat terlalu banyak jawaban.");
  }

  return Object.fromEntries(
    entries.map(([question, answer]) => {
      const key = requireText(question, "Kunci jawaban", 2000);
      return [
        key,
        requireText(answer, `Jawaban ${key}`, 4000, { allowEmpty: true }),
      ];
    }),
  );
}

export function requireRole(
  user: UserRecord,
  ...allowedRoles: readonly UserRole[]
): void {
  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError();
  }
}

export function requireSlug(value: unknown): string {
  const slug = requireText(value, "slug", 191);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new ValidationError(
      "slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.",
    );
  }

  return slug;
}
