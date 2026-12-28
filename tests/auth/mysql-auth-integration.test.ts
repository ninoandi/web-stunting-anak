import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import { DEFAULT_SEED_PASSWORD } from "../../lib/db/seed-data";
import { mockUsersByRole } from "../../lib/mock-data/users";

dotenv.config({ path: [".env.development.local", ".env"] });

test("MySQL AuthService authenticates all 3 seeded roles (admin, dosen, mahasiswa)", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL harus diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const seedPassword =
    process.env.SEED_DEFAULT_PASSWORD?.trim() || DEFAULT_SEED_PASSWORD;
  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);

  try {
    for (const role of ["admin", "dosen", "mahasiswa"] as const) {
      const expected = mockUsersByRole[role];
      const authenticated = await services.auth.authenticate(
        expected.email,
        seedPassword,
      );
      assert.ok(authenticated, `Login gagal untuk role ${role}`);
      assert.equal(authenticated.id, expected.id);
      assert.equal(authenticated.role, role);
      assert.equal(authenticated.email, expected.email);
      assert.equal(authenticated.name, expected.name);
      assert.equal("passwordHash" in authenticated, false);
    }

    const wrongPassword = await services.auth.authenticate(
      mockUsersByRole.admin.email,
      "PasswordSalah123!",
    );
    assert.equal(wrongPassword, null);
  } finally {
    await pool.end();
  }
});
