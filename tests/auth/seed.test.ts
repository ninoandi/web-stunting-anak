import assert from "node:assert/strict";
import test from "node:test";
import { verifyPassword } from "../../lib/auth/password";
import { buildInitialSeedData, DEFAULT_SEED_PASSWORD } from "../../lib/db/seed-data";
import { mockUsersByRole } from "../../lib/mock-data/users";

test("buildInitialSeedData builds 3 role users with identity-mapping UUIDs and hashed passwords", async () => {
  const seed = await buildInitialSeedData();

  assert.equal(DEFAULT_SEED_PASSWORD, "StuntEdu2026!");
  assert.equal(seed.users.length, 3);

  for (const role of ["admin", "dosen", "mahasiswa"] as const) {
    const expected = mockUsersByRole[role];
    const actual = seed.users.find((user) => user.role === role);
    assert.ok(actual, `Expected seeded user for role ${role}`);
    assert.equal(actual.id, expected.id);
    assert.equal(actual.email, expected.email);
    assert.equal(actual.name, expected.name);
    assert.equal(
      await verifyPassword(DEFAULT_SEED_PASSWORD, actual.passwordHash),
      true,
    );
  }

  assert.equal(seed.assignments.length, 1);
  assert.equal(seed.assignments[0]?.lecturerId, mockUsersByRole.dosen.id);
  assert.equal(seed.assignments[0]?.studentId, mockUsersByRole.mahasiswa.id);
});
