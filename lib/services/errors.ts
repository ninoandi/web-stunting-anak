export type DatabaseErrorKind =
  | "unique"
  | "foreign-key"
  | "invalid-data"
  | "unavailable"
  | "unknown";

export class ServiceError extends Error {
  constructor(
    message: string,
    readonly code:
      | "VALIDATION"
      | "NOT_FOUND"
      | "FORBIDDEN"
      | "CONFLICT"
      | "DATABASE",
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends ServiceError {
  constructor(message: string) {
    super(message, "VALIDATION");
  }
}

export class NotFoundError extends ServiceError {
  constructor(message = "Data tidak ditemukan.") {
    super(message, "NOT_FOUND");
  }
}

export class ForbiddenError extends ServiceError {
  constructor(message = "Anda tidak memiliki akses ke data ini.") {
    super(message, "FORBIDDEN");
  }
}

export class ConflictError extends ServiceError {
  constructor(message: string) {
    super(message, "CONFLICT");
  }
}

export class DatabaseError extends ServiceError {
  readonly databaseKind: DatabaseErrorKind;
  readonly cause: unknown;

  constructor(kind: DatabaseErrorKind, cause: unknown) {
    super(
      kind === "unavailable"
        ? "Database tidak tersedia. Silakan coba kembali."
        : "Operasi database gagal.",
      "DATABASE",
    );
    this.databaseKind = kind;
    this.cause = cause;
  }
}

export function mapDatabaseConflict(error: unknown): never {
  if (error instanceof DatabaseError) {
    if (error.databaseKind === "unique") {
      throw new ConflictError("Data dengan identitas tersebut sudah ada.");
    }

    if (error.databaseKind === "foreign-key") {
      throw new ConflictError(
        "Relasi data tidak valid atau masih digunakan oleh data lain.",
      );
    }
  }

  throw error;
}
