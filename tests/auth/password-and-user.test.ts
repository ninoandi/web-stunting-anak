import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "../../lib/auth/password";
import { databaseUuid } from "../../types/identity";
import { getRoleLabel, getUserInitials, toSessionUser } from "../../types/user";

test("hashPassword produces a bcrypt hash and verifyPassword validates it", async () => {
  const plain = "StuntEdu2026!";
  const hash = await hashPassword(plain);

  assert.notEqual(hash, plain);
  assert.match(hash, /^\$2[aby]\$\d{2}\$/);
  assert.equal(await verifyPassword(plain, hash), true);
  assert.equal(await verifyPassword("SalahPassword123", hash), false);
  assert.equal(await verifyPassword("", hash), false);
});

test("toSessionUser formats roleLabel and initials for all 3 roles", () => {
  const admin = toSessionUser({
    id: databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b"),
    name: "Nino Andi",
    email: "admin@example.com",
    role: "admin",
  });
  assert.equal(admin.roleLabel, "Admin");
  assert.equal(admin.initials, "NA");

  const dosen = toSessionUser({
    id: databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48"),
    name: "Siti Rahmawati, M.Kes.",
    email: "dosen@example.com",
    role: "dosen",
  });
  assert.equal(dosen.roleLabel, "Dosen");
  assert.equal(dosen.initials, "SR");

  const mahasiswa = toSessionUser({
    id: databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6"),
    name: "Serenity",
    email: "mahasiswa@example.com",
    role: "mahasiswa",
  });
  assert.equal(mahasiswa.roleLabel, "Mahasiswa");
  assert.equal(mahasiswa.initials, "SE");
  assert.equal(getRoleLabel("dosen"), "Dosen");
  assert.equal(getUserInitials("A"), "A");
});
