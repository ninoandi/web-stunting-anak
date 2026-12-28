import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../../lib/db/schema";
import { discussionRooms, users } from "../../lib/db/schema";
import { buildInitialSeedData } from "../../lib/db/seed-data";
import { mockUsersByRole } from "../../lib/mock-data/users";
import { ConflictError, ForbiddenError } from "../../lib/services/errors";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";

dotenv.config({ path: [".env.development.local", ".env"] });

test("buildInitialSeedData includes 3 initial discussion rooms and multi-role conversation messages", async () => {
  const seed = await buildInitialSeedData();

  assert.equal(seed.discussionRooms.length, 3);
  assert.ok(seed.discussionMessages.length >= 6);

  const roomIds = new Set(seed.discussionRooms.map((room) => room.id));
  for (const msg of seed.discussionMessages) {
    assert.ok(roomIds.has(msg.roomId), "Message roomId must reference a seeded room");
  }

  const hasDosenSender = seed.discussionMessages.some(
    (msg) => msg.senderId === mockUsersByRole.dosen.id,
  );
  const hasMahasiswaSender = seed.discussionMessages.some(
    (msg) => msg.senderId === mockUsersByRole.mahasiswa.id,
  );
  assert.equal(hasDosenSender, true);
  assert.equal(hasMahasiswaSender, true);
});

test("MySQL DiscussionsService integration: seeded rooms, CRUD, lock enforcement, and 3-role moderation", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl, "DATABASE_URL wajib diatur untuk uji integrasi MySQL");

  const { createServices } = await import(
    "../../lib/services/create-services"
  );
  const pool = mysql.createPool(databaseUrl);
  const database = drizzle({ client: pool, mode: "default", schema });
  const services = createServices(database);

  const adminId = mockUsersByRole.admin.id;
  const dosenId = mockUsersByRole.dosen.id;
  const mhsId = mockUsersByRole.mahasiswa.id;
  const tempSecondMhsId = databaseUuid("88888888-7777-4666-8555-444444444444");
  let createdRoomId: DatabaseUuid | null = null;

  try {
    await database.insert(users).values({
      id: tempSecondMhsId,
      name: "Mahasiswa Diskusi Kedua",
      email: `diskusi2-${Date.now()}@example.com`,
      passwordHash: "unused-in-service-test",
      role: "mahasiswa",
    });

    // 1. Seeded rooms should have at least 3 rooms readable by mahasiswa
    const seededList = await services.discussions.listEnrichedRooms(mhsId);
    assert.ok(seededList.total >= 3);
    assert.ok(seededList.items.some((room) => room.messageCount >= 2));

    // 2. Dosen creates a room in MySQL; mahasiswa is blocked from creating
    await assert.rejects(
      () =>
        services.discussions.createRoom(mhsId, {
          title: "Ruang Tidak Sah",
          description: "Mahasiswa tidak boleh membuat ruang diskusi baru.",
          topic: "umum",
        }),
      ForbiddenError,
    );

    const createdRoom = await services.discussions.createRoom(dosenId, {
      title: `Diskusi Integrasi MySQL ${Date.now()}`,
      description: "Ruang uji otomatis integrasi fitur diskusi dan refleksi kritis.",
      topic: "refleksi_kritis",
    });
    createdRoomId = createdRoom.id;

    // 3. Both students post messages of different types
    const firstMsg = await services.discussions.sendMessage(
      mhsId,
      createdRoom.id,
      {
        messageType: "refleksi_kritis",
        content: "Refleksi awal dari kunjungan posyandu desa.",
      },
    );
    const secondMsg = await services.discussions.sendMessage(
      tempSecondMhsId,
      createdRoom.id,
      {
        messageType: "evaluasi_survei",
        content: "Catatan evaluasi kelengkapan wawancara pengasuh.",
      },
    );

    // 4. Locking room blocks new messages in MySQL
    await services.discussions.setRoomLocked(dosenId, createdRoom.id, true);
    await assert.rejects(
      () =>
        services.discussions.sendMessage(mhsId, createdRoom.id, {
          messageType: "diskusi",
          content: "Tidak boleh terkirim saat dikunci.",
        }),
      ConflictError,
    );

    // 5. Unlock room & verify message moderation rules
    await services.discussions.setRoomLocked(adminId, createdRoom.id, false);
    await assert.rejects(
      () => services.discussions.deleteMessage(mhsId, secondMsg.id),
      ForbiddenError,
    );

    // First student deletes own message; Dosen moderates second student's message
    await services.discussions.deleteMessage(mhsId, firstMsg.id);
    await services.discussions.deleteMessage(dosenId, secondMsg.id);

    const afterModeration =
      await services.discussions.listEnrichedMessagesByRoom(
        adminId,
        createdRoom.id,
      );
    assert.equal(afterModeration.total, 0);

    // 6. Add one more message then delete room (verifying ON DELETE CASCADE in MySQL)
    await services.discussions.sendMessage(dosenId, createdRoom.id, {
      messageType: "diskusi",
      content: "Penutup diskusi sebelum ruang dihapus pada pengujian.",
    });
    await services.discussions.deleteRoom(adminId, createdRoom.id);
    createdRoomId = null;
  } finally {
    if (createdRoomId) {
      await database
        .delete(discussionRooms)
        .where(eq(discussionRooms.id, createdRoomId));
    }
    await database.delete(users).where(eq(users.id, tempSecondMhsId));
    await pool.end();
  }
});
