import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword } from "../../lib/auth/password";
import {
  getSessionSecret,
  signSessionToken,
  verifySessionToken,
} from "../../lib/auth/session-token";
import type {
  ManagedUserRecord,
  NewUserRecord,
  PageRequest,
  PageResult,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRecordUpdate,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import { AuthService } from "../../lib/services/auth.service";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

const TEST_SECRET = "stuntedu-unit-test-secret-key-at-least-32-chars";

class InMemoryAuthUserRepository implements UserRepository {
  constructor(private readonly records: readonly UserAuthRecord[]) {}

  async findById(id: DatabaseUuid): Promise<UserRecord | undefined> {
    const found = this.records.find((record) => record.id === id);
    if (!found) return undefined;
    return {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
    };
  }

  async findByEmail(email: string): Promise<UserRecord | undefined> {
    const found = this.records.find((record) => record.email === email);
    if (!found) return undefined;
    return {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
    };
  }

  async findAuthByEmail(email: string): Promise<UserAuthRecord | undefined> {
    return this.records.find((record) => record.email === email);
  }

  async findByIds(ids: readonly DatabaseUuid[]): Promise<UserRecord[]> {
    return this.records
      .filter((record) => ids.includes(record.id))
      .map(({ id, name, email, role }) => ({ id, name, email, role }));
  }

  async listByRole(
    role: UserRole,
    page: PageRequest,
  ): Promise<PageResult<UserRecord>> {
    const items = this.records
      .filter((record) => record.role === role)
      .slice(page.offset, page.offset + page.limit)
      .map(({ id, name, email, role: userRole }) => ({
        id,
        name,
        email,
        role: userRole,
      }));
    return { items, total: items.length, limit: page.limit, offset: page.offset };
  }

  async findManagedById(id: DatabaseUuid): Promise<ManagedUserRecord | undefined> {
    const found = await this.findById(id);
    if (!found) return undefined;
    const now = new Date(0);
    return { ...found, createdAt: now, updatedAt: now };
  }

  async list(
    _filters: UserListFilters,
    page: PageRequest,
  ): Promise<PageResult<ManagedUserRecord>> {
    void _filters;
    return { items: [], total: 0, limit: page.limit, offset: page.offset };
  }

  async countByRole(): Promise<UserRoleSummary> {
    return { total: this.records.length, admin: 0, dosen: 0, mahasiswa: 0 };
  }

  async create(_input: NewUserRecord): Promise<ManagedUserRecord> {
    void _input;
    throw new Error("Not used in AuthService unit test");
  }

  async update(
    _id: DatabaseUuid,
    _input: UserRecordUpdate,
  ): Promise<ManagedUserRecord | undefined> {
    void _id;
    void _input;
    return undefined;
  }

  async delete(_id: DatabaseUuid): Promise<boolean> {
    void _id;
    return false;
  }
}

test("signSessionToken and verifySessionToken round-trip valid session and reject tampered or expired tokens", async () => {
  const userId = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
  const token = await signSessionToken(
    { userId, role: "admin" },
    { secret: TEST_SECRET, expiresInSeconds: 3600 },
  );

  const verified = await verifySessionToken(token, TEST_SECRET);
  assert.deepEqual(verified, { userId, role: "admin" });

  const tampered = `${token.slice(0, -4)}xxxx`;
  assert.equal(await verifySessionToken(tampered, TEST_SECRET), null);
  assert.equal(await verifySessionToken(token, "wrong-secret-key-at-least-32-characters"), null);

  const expiredToken = await signSessionToken(
    { userId, role: "admin" },
    { secret: TEST_SECRET, expiresInSeconds: -10 },
  );
  assert.equal(await verifySessionToken(expiredToken, TEST_SECRET), null);
});

test("getSessionSecret reads AUTH_SESSION_SECRET primarily and falls back to SESSION_SECRET", () => {
  const prevAuthSecret = process.env.AUTH_SESSION_SECRET;
  const prevLegacySecret = process.env.SESSION_SECRET;

  try {
    process.env.AUTH_SESSION_SECRET =
      "auth-session-secret-primary-key-32-chars-minimum";
    delete process.env.SESSION_SECRET;
    assert.equal(
      getSessionSecret(),
      "auth-session-secret-primary-key-32-chars-minimum",
    );

    delete process.env.AUTH_SESSION_SECRET;
    process.env.SESSION_SECRET =
      "legacy-session-secret-fallback-32-chars-minimum";
    assert.equal(
      getSessionSecret(),
      "legacy-session-secret-fallback-32-chars-minimum",
    );

    delete process.env.SESSION_SECRET;
    assert.throws(() => getSessionSecret());
  } finally {
    if (prevAuthSecret === undefined) {
      delete process.env.AUTH_SESSION_SECRET;
    } else {
      process.env.AUTH_SESSION_SECRET = prevAuthSecret;
    }
    if (prevLegacySecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = prevLegacySecret;
    }
  }
});

test("AuthService.authenticate verifies credentials and strips passwordHash", async () => {
  const passwordHash = await hashPassword("StuntEdu2026!");
  const repo = new InMemoryAuthUserRepository([
    {
      id: databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48"),
      name: "Siti Rahmawati, M.Kes.",
      email: "dosen@example.com",
      role: "dosen",
      passwordHash,
    },
  ]);

  const authService = new AuthService(repo);

  const success = await authService.authenticate(
    "  DOSEN@example.com ",
    "StuntEdu2026!",
  );
  assert.deepEqual(success, {
    id: databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48"),
    name: "Siti Rahmawati, M.Kes.",
    email: "dosen@example.com",
    role: "dosen",
  });
  assert.equal("passwordHash" in (success ?? {}), false);

  assert.equal(
    await authService.authenticate("dosen@example.com", "WrongPass"),
    null,
  );
  assert.equal(
    await authService.authenticate("unknown@example.com", "StuntEdu2026!"),
    null,
  );
  assert.equal(await authService.authenticate("", "StuntEdu2026!"), null);
  assert.equal(await authService.authenticate("dosen@example.com", ""), null);
});
