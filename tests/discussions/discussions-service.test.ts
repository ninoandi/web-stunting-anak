import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import type {
  DiscussionRepository,
  DiscussionRoomFilters,
  DiscussionRoomMessageSummary,
  DiscussionRoomUpdate,
  ManagedUserRecord,
  NewDiscussionMessage,
  NewDiscussionRoom,
  PageRequest,
  PageResult,
  UserAuthRecord,
  UserListFilters,
  UserRecord,
  UserRepository,
  UserRoleSummary,
} from "../../lib/repositories/contracts";
import { DiscussionsService } from "../../lib/services/discussions.service";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../lib/services/errors";
import type {
  DatabaseDiscussionMessage,
  DatabaseDiscussionRoom,
} from "../../types/database";
import { databaseUuid, type DatabaseUuid } from "../../types/identity";
import type { UserRole } from "../../types/user";

const ADMIN_ID = databaseUuid("06c4367f-d1f9-5b0b-8f12-fb685d4b6f0b");
const DOSEN_ID = databaseUuid("d9e817c0-3a05-5115-90e3-48b75ee10b48");
const MHS_A_ID = databaseUuid("f81b1d13-ccbe-5d15-ad5c-9ae3be311ff6");
const MHS_B_ID = databaseUuid("22222222-3333-4444-8555-666666666666");

class StubUsersRepository implements UserRepository {
  private readonly users: UserRecord[] = [
    { id: ADMIN_ID, name: "Nino Andi", email: "admin@example.com", role: "admin" },
    {
      id: DOSEN_ID,
      name: "Siti Rahmawati, M.Kes.",
      email: "dosen@example.com",
      role: "dosen",
    },
    {
      id: MHS_A_ID,
      name: "Serenity",
      email: "mahasiswa@example.com",
      role: "mahasiswa",
    },
    {
      id: MHS_B_ID,
      name: "Raka Pratama",
      email: "raka@example.com",
      role: "mahasiswa",
    },
  ];

  async findById(id: DatabaseUuid) {
    return this.users.find((u) => u.id === id);
  }
  async findManagedById(id: DatabaseUuid): Promise<ManagedUserRecord | undefined> {
    const u = await this.findById(id);
    return u ? { ...u, createdAt: new Date(0), updatedAt: new Date(0) } : undefined;
  }
  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email);
  }
  async findAuthByEmail(): Promise<UserAuthRecord | undefined> {
    return undefined;
  }
  async findByIds(ids: readonly DatabaseUuid[]) {
    return this.users.filter((u) => ids.includes(u.id));
  }
  async listByRole(role: UserRole, page: PageRequest): Promise<PageResult<UserRecord>> {
    const items = this.users.filter((u) => u.role === role);
    return { items, total: items.length, limit: page.limit, offset: page.offset };
  }
  async list(_filters: UserListFilters, page: PageRequest): Promise<PageResult<ManagedUserRecord>> {
    return { items: [], total: 0, limit: page.limit, offset: page.offset };
  }
  async countByRole(): Promise<UserRoleSummary> {
    return { total: 4, admin: 1, dosen: 1, mahasiswa: 2 };
  }
  async create(): Promise<ManagedUserRecord> {
    throw new Error("Unused");
  }
  async update(): Promise<ManagedUserRecord | undefined> {
    return undefined;
  }
  async delete(): Promise<boolean> {
    return false;
  }
}

class InMemoryDiscussionRepository implements DiscussionRepository {
  readonly rooms = new Map<DatabaseUuid, DatabaseDiscussionRoom>();
  readonly messages = new Map<DatabaseUuid, DatabaseDiscussionMessage>();
  private tick = 0;

  private nextTimestamp() {
    this.tick += 1;
    return new Date(1798000000000 + this.tick * 1000);
  }

  async findRoomById(id: DatabaseUuid) {
    return this.rooms.get(id);
  }

  async listRooms(filters: DiscussionRoomFilters, page: PageRequest) {
    const items = [...this.rooms.values()]
      .filter((room) => {
        if (filters.topic && room.topic !== filters.topic) return false;
        if (filters.search) {
          const q = filters.search.toLowerCase();
          if (
            !room.title.toLowerCase().includes(q) &&
            !room.description.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async createRoom(input: NewDiscussionRoom) {
    const id = databaseUuid(randomUUID());
    const now = this.nextTimestamp();
    const row: DatabaseDiscussionRoom = {
      id,
      title: input.title,
      description: input.description,
      topic: input.topic,
      createdBy: input.createdBy,
      isLocked: input.isLocked ?? false,
      createdAt: now,
      updatedAt: now,
    };
    this.rooms.set(id, row);
    return row;
  }

  async updateRoom(id: DatabaseUuid, input: DiscussionRoomUpdate) {
    const existing = this.rooms.get(id);
    if (!existing) return undefined;
    const updated: DatabaseDiscussionRoom = {
      ...existing,
      ...input,
      updatedAt: this.nextTimestamp(),
    };
    this.rooms.set(id, updated);
    return updated;
  }

  async touchRoom(id: DatabaseUuid) {
    const existing = this.rooms.get(id);
    if (!existing) return;
    this.rooms.set(id, { ...existing, updatedAt: this.nextTimestamp() });
  }

  async deleteRoom(id: DatabaseUuid) {
    for (const [msgId, msg] of this.messages.entries()) {
      if (msg.roomId === id) {
        this.messages.delete(msgId);
      }
    }
    return this.rooms.delete(id);
  }

  async findMessageById(id: DatabaseUuid) {
    return this.messages.get(id);
  }

  async listMessagesByRoom(roomId: DatabaseUuid, page: PageRequest) {
    const items = [...this.messages.values()]
      .filter((m) => m.roomId === roomId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return {
      items: items.slice(page.offset, page.offset + page.limit),
      total: items.length,
      limit: page.limit,
      offset: page.offset,
    };
  }

  async getRoomMessageSummaries(
    roomIds: readonly DatabaseUuid[],
  ): Promise<Record<string, DiscussionRoomMessageSummary>> {
    const summaries: Record<string, DiscussionRoomMessageSummary> = {};
    for (const roomId of roomIds) {
      const msgs = [...this.messages.values()]
        .filter((m) => m.roomId === roomId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      const latest = msgs[0];
      summaries[roomId] = {
        messageCount: msgs.length,
        lastMessageAt: latest?.createdAt ?? null,
        lastMessageContent: latest?.content ?? null,
      };
    }
    return summaries;
  }

  async createMessage(input: NewDiscussionMessage) {
    const id = databaseUuid(randomUUID());
    const now = this.nextTimestamp();
    const row: DatabaseDiscussionMessage = {
      id,
      roomId: input.roomId,
      senderId: input.senderId,
      messageType: input.messageType,
      content: input.content,
      createdAt: now,
      updatedAt: now,
    };
    this.messages.set(id, row);
    return row;
  }

  async deleteMessage(id: DatabaseUuid) {
    return this.messages.delete(id);
  }
}

function buildService() {
  return new DiscussionsService(
    new InMemoryDiscussionRepository(),
    new StubUsersRepository(),
  );
}

test("DiscussionsService allows dosen and admin to manage rooms while blocking mahasiswa from room mutations", async () => {
  const service = buildService();

  // Mahasiswa cannot create room
  await assert.rejects(
    () =>
      service.createRoom(MHS_A_ID, {
        title: "Diskusi Mahasiswa",
        description: "Deskripsi minimal sepuluh karakter untuk ruang diskusi.",
        topic: "umum",
      }),
    ForbiddenError,
  );

  // Dosen creates room (control chars stripped & whitespace normalized)
  const room = await service.createRoom(DOSEN_ID, {
    title: "  Evaluasi\u0000   Pasca Survei Posyandu  ",
    description: "  Ruang diskusi refleksi temuan survei masyarakat bersama tim.\u0007 ",
    topic: "evaluasi_survei",
  });
  assert.equal(room.title, "Evaluasi Pasca Survei Posyandu");
  assert.equal(room.isLocked, false);
  assert.equal(room.createdBy, DOSEN_ID);

  // Mahasiswa can list & read enriched rooms
  const listedForMhs = await service.listEnrichedRooms(MHS_A_ID, {
    topic: "evaluasi_survei",
    search: "Posyandu",
  });
  assert.equal(listedForMhs.total, 1);
  assert.equal(listedForMhs.items[0]?.creatorName, "Siti Rahmawati, M.Kes.");
  assert.equal(listedForMhs.items[0]?.creatorRole, "dosen");

  // Mahasiswa cannot edit, lock, or delete room
  await assert.rejects(
    () =>
      service.updateRoom(MHS_A_ID, room.id, {
        title: "Judul Diubah Mahasiswa",
      }),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.setRoomLocked(MHS_A_ID, room.id, true),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.deleteRoom(MHS_A_ID, room.id),
    ForbiddenError,
  );

  // Admin can update room metadata
  const updated = await service.updateRoom(ADMIN_ID, room.id, {
    title: "Evaluasi Pasca Survei Posyandu Desa",
    topic: "refleksi_kritis",
  });
  assert.equal(updated.title, "Evaluasi Pasca Survei Posyandu Desa");
  assert.equal(updated.topic, "refleksi_kritis");
});

test("DiscussionsService enforces isLocked rule and 3-role message moderation permissions", async () => {
  const service = buildService();

  const room = await service.createRoom(DOSEN_ID, {
    title: "Analisis Data Antropometri Lapangan",
    description: "Diskusi hasil pencatatan berat dan tinggi badan balita.",
    topic: "analisis_stunting",
  });

  // Mahasiswa A sends refleksi_kritis message
  const msgA = await service.sendMessage(MHS_A_ID, room.id, {
    messageType: "refleksi_kritis",
    content: "  Kami menemukan perbedaan metode ukur berdiri dan terlentang.\u0000 ",
  });
  assert.equal(msgA.messageType, "refleksi_kritis");
  assert.equal(msgA.content, "Kami menemukan perbedaan metode ukur berdiri dan terlentang.");
  assert.equal(msgA.senderRole, "mahasiswa");
  assert.equal(msgA.senderName, "Serenity");

  // Mahasiswa B sends evaluasi_survei message
  const msgB = await service.sendMessage(MHS_B_ID, room.id, {
    messageType: "evaluasi_survei",
    content: "Perlu konfirmasi ulang usia bulan anak pada buku KIA.",
  });

  // Lock the room -> blocks new messages from mahasiswa (and everyone until unlocked)
  const locked = await service.setRoomLocked(DOSEN_ID, room.id, true);
  assert.equal(locked.isLocked, true);

  await assert.rejects(
    () =>
      service.sendMessage(MHS_A_ID, room.id, {
        messageType: "diskusi",
        content: "Pesan saat ruang terkunci",
      }),
    ConflictError,
  );

  // Unlock room -> allows sending again
  await service.setRoomLocked(ADMIN_ID, room.id, false);
  const msgDosen = await service.sendMessage(DOSEN_ID, room.id, {
    messageType: "diskusi",
    content: "Terima kasih, mari kita bahas prosedur standar pengukurannya.",
  });
  assert.equal(msgDosen.senderRole, "dosen");

  // Enriched room summary reflects 3 messages
  const enrichedRoom = await service.getEnrichedRoomById(MHS_A_ID, room.id);
  assert.equal(enrichedRoom.messageCount, 3);
  assert.ok(enrichedRoom.lastMessagePreview?.includes("prosedur standar"));

  // Mahasiswa A CANNOT delete Mahasiswa B's message or Dosen's message
  await assert.rejects(
    () => service.deleteMessage(MHS_A_ID, msgB.id),
    ForbiddenError,
  );
  await assert.rejects(
    () => service.deleteMessage(MHS_A_ID, msgDosen.id),
    ForbiddenError,
  );

  // Mahasiswa A CAN delete their own message
  await service.deleteMessage(MHS_A_ID, msgA.id);

  // Dosen CAN delete Mahasiswa B's message for moderation
  await service.deleteMessage(DOSEN_ID, msgB.id);

  const remainingMessages = await service.listEnrichedMessagesByRoom(
    ADMIN_ID,
    room.id,
  );
  assert.equal(remainingMessages.total, 1);
  assert.equal(remainingMessages.items[0]?.id, msgDosen.id);

  // Deleting the room removes it cleanly
  await service.deleteRoom(ADMIN_ID, room.id);
  await assert.rejects(
    () => service.getEnrichedRoomById(ADMIN_ID, room.id),
    NotFoundError,
  );
});

test("DiscussionsService validates text length bounds and enum values strictly", async () => {
  const service = buildService();

  // Short title (<3 chars)
  await assert.rejects(
    () =>
      service.createRoom(DOSEN_ID, {
        title: "AB",
        description: "Deskripsi valid untuk pengujian batas minimal judul.",
        topic: "umum",
      }),
    ValidationError,
  );

  // Short description (<10 chars)
  await assert.rejects(
    () =>
      service.createRoom(DOSEN_ID, {
        title: "Judul Valid",
        description: "Pendek",
        topic: "umum",
      }),
    ValidationError,
  );

  const room = await service.createRoom(DOSEN_ID, {
    title: "Ruang Validasi Pesan",
    description: "Deskripsi ruang validasi batas panjang pesan diskusi.",
    topic: "umum",
  });

  // Empty / control-char-only message rejected
  await assert.rejects(
    () =>
      service.sendMessage(MHS_A_ID, room.id, {
        messageType: "diskusi",
        content: "   \u0000\u0007  ",
      }),
    ValidationError,
  );

  // Overlong message (>4000 chars) rejected
  await assert.rejects(
    () =>
      service.sendMessage(MHS_A_ID, room.id, {
        messageType: "diskusi",
        content: "a".repeat(4001),
      }),
    ValidationError,
  );
});
