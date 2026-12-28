import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import { users } from "../../lib/db/schema";
import { mockUsersByRole } from "../../lib/mock-data/users";
import { ConflictError, ValidationError } from "../../lib/services/errors";

dotenv.config({ path: [".env.development.local", ".env"] });

test("MySQL UsersService integration: CRUD, search/filter, lecturer assignment, and delete guards", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);
  const adminId = mockUsersByRole.admin.id;
  const seededDosenId = mockUsersByRole.dosen.id;

  const tempStudentEmail = `uji.mhs.${Date.now()}@stuntedu.test`;
  const tempUpdatedEmail = `uji.mhs.edit.${Date.now()}@stuntedu.test`;
  let createdStudentId: string | null = null;

  try {
    // 1. Create student
    const created = await services.users.createUser(adminId, {
      name: "Mahasiswa Uji Integrasi",
      email: tempStudentEmail,
      role: "mahasiswa",
      password: "PasswordUji123!",
    });
    createdStudentId = created.id;
    assert.equal(created.email, tempStudentEmail);
    assert.equal("passwordHash" in created, false);

    // 2. Authenticate newly created student via AuthService
    const authFirst = await services.auth.authenticate(
      tempStudentEmail,
      "PasswordUji123!",
    );
    assert.ok(authFirst);
    assert.equal(authFirst.id, created.id);

    // 3. Assign lecturer and verify in listUsersForAdmin
    const assigned = await services.users.setLecturersForStudent(
      adminId,
      created.id,
      [seededDosenId],
    );
    assert.equal(assigned.length, 1);
    assert.equal(assigned[0]?.id, seededDosenId);

    const searchPage = await services.users.listUsersForAdmin(adminId, {
      search: tempStudentEmail,
      role: "mahasiswa",
      page: { limit: 10, offset: 0 },
    });
    assert.equal(searchPage.total, 1);
    assert.equal(searchPage.items[0]?.id, created.id);
    assert.equal(searchPage.items[0]?.assignedLecturers[0]?.id, seededDosenId);
    assert.ok(searchPage.summary.total >= 4);

    // 4. Duplicate email must throw ConflictError
    await assert.rejects(
      () =>
        services.users.createUser(adminId, {
          name: "Duplikat",
          email: tempStudentEmail,
          role: "mahasiswa",
          password: "PasswordUji123!",
        }),
      ConflictError,
    );

    // 5. Update profile + reset password
    const updated = await services.users.updateUser(adminId, created.id, {
      name: "Mahasiswa Uji Terbarui",
      email: tempUpdatedEmail,
      role: "mahasiswa",
      newPassword: "PasswordReset456!",
    });
    assert.equal(updated.name, "Mahasiswa Uji Terbarui");
    assert.equal(updated.email, tempUpdatedEmail);

    const authAfterReset = await services.auth.authenticate(
      tempUpdatedEmail,
      "PasswordReset456!",
    );
    assert.ok(authAfterReset);
    assert.equal(
      await services.auth.authenticate(tempUpdatedEmail, "PasswordUji123!"),
      null,
    );

    // 6. Self-delete guard
    await assert.rejects(
      () => services.users.deleteUser(adminId, adminId),
      ValidationError,
    );

    // 7. Delete temporary student cleanly
    await services.users.deleteUser(adminId, created.id);
    createdStudentId = null;
  } finally {
    if (createdStudentId) {
      await database
        .delete(users)
        .where(eq(users.id, createdStudentId as typeof mockUsersByRole.admin.id));
    }
    await pool.end();
  }
});
