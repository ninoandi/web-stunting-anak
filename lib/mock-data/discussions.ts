import type {
  DiscussionMessageType,
  DiscussionTopic,
} from "@/types/discussion";
import type { UserRole } from "@/types/user";

export type SeedDiscussionRoomTemplate = {
  seedKey: string;
  title: string;
  description: string;
  topic: DiscussionTopic;
  creatorRole: Extract<UserRole, "admin" | "dosen">;
  isLocked: boolean;
  createdAtIso: string;
  updatedAtIso: string;
};

export type SeedDiscussionMessageTemplate = {
  seedKey: string;
  roomSeedKey: string;
  senderRole: UserRole;
  messageType: DiscussionMessageType;
  content: string;
  createdAtIso: string;
};

export const initialDiscussionRooms: readonly SeedDiscussionRoomTemplate[] = [
  {
    seedKey: "room-antropometri",
    title: "Kajian Pola Pertumbuhan dan Konsistensi Pengukuran Antropometri",
    description:
      "Ruang diskusi akademik untuk membahas konsistensi metode ukur terlentang dan berdiri, ketelitian pencatatan buku KIA, serta cara menelaah tren pertumbuhan secara deskriptif tanpa membuat diagnosis medis.",
    topic: "analisis_stunting",
    creatorRole: "dosen",
    isLocked: false,
    createdAtIso: "2026-11-10T08:00:00.000Z",
    updatedAtIso: "2026-11-10T09:15:00.000Z",
  },
  {
    seedKey: "room-evaluasi-survei",
    title: "Evaluasi Pasca Survei Masyarakat dan Etika Wawancara Keluarga",
    description:
      "Forum evaluasi pelaksanaan survei lapangan ke masyarakat, mencakup kelengkapan kuesioner pola makan, sanitasi lingkungan, dan pendekatan komunikasi empatik bersama pengasuh.",
    topic: "evaluasi_survei",
    creatorRole: "dosen",
    isLocked: false,
    createdAtIso: "2026-11-11T07:30:00.000Z",
    updatedAtIso: "2026-11-11T08:50:00.000Z",
  },
  {
    seedKey: "room-refleksi-kritis",
    title: "Refleksi Kritis Faktor Lingkungan dan Pemberdayaan Gizi Keluarga",
    description:
      "Ruang refleksi kritis untuk mengaitkan temuan observasi sanitasi, akses pangan lokal, dan peran keluarga dalam mendukung tumbuh kembang anak pada 1000 Hari Pertama Kehidupan.",
    topic: "refleksi_kritis",
    creatorRole: "dosen",
    isLocked: false,
    createdAtIso: "2026-11-12T06:45:00.000Z",
    updatedAtIso: "2026-11-12T08:10:00.000Z",
  },
];

export const initialDiscussionMessages: readonly SeedDiscussionMessageTemplate[] =
  [
    {
      seedKey: "msg-antropometri-1",
      roomSeedKey: "room-antropometri",
      senderRole: "dosen",
      messageType: "diskusi",
      content:
        "Selamat pagi rekan mahasiswa. Setelah meninjau hasil pencatatan kunjungan kedua pada profil anak ANK-26-001 dan ANK-26-005, mari kita diskusikan hal apa yang paling menantang saat memastikan posisi pengukuran tinggi atau panjang badan di lapangan.",
      createdAtIso: "2026-11-10T08:10:00.000Z",
    },
    {
      seedKey: "msg-antropometri-2",
      roomSeedKey: "room-antropometri",
      senderRole: "mahasiswa",
      messageType: "refleksi_kritis",
      content:
        "Selamat pagi Ibu Siti. Saat pengukuran terlentang pada balita di bawah dua tahun, anak cukup aktif bergerak sehingga diperlukan bantuan pengasuh untuk menenangkan anak agar posisi kepala dan tumit tetap sejajar papan ukur sebelum angka dicatat.",
      createdAtIso: "2026-11-10T08:42:00.000Z",
    },
    {
      seedKey: "msg-antropometri-3",
      roomSeedKey: "room-antropometri",
      senderRole: "dosen",
      messageType: "diskusi",
      content:
        "Refleksi yang tepat, Serenity. Kolaborasi dengan pengasuh memang kunci ketelitian pengukuran, sekaligus menjadi kesempatan baik untuk membangun komunikasi yang menenangkan keluarga.",
      createdAtIso: "2026-11-10T09:15:00.000Z",
    },
    {
      seedKey: "msg-evaluasi-1",
      roomSeedKey: "room-evaluasi-survei",
      senderRole: "dosen",
      messageType: "evaluasi_survei",
      content:
        "Silakan bagikan catatan evaluasi dari kunjungan survei minggu ini, khususnya kendala ketika menggali informasi frekuensi makan harian dan sumber air bersih rumah tangga.",
      createdAtIso: "2026-11-11T07:45:00.000Z",
    },
    {
      seedKey: "msg-evaluasi-2",
      roomSeedKey: "room-evaluasi-survei",
      senderRole: "mahasiswa",
      messageType: "evaluasi_survei",
      content:
        "Dari evaluasi survei kelompok kami, sebagian pengasuh lebih mudah menceritakan menu makan kemarin dibandingkan merinci porsi mingguan. Penggunaan contoh ukuran rumah tangga seperti centong atau mangkuk kecil sangat membantu memperjelas catatan.",
      createdAtIso: "2026-11-11T08:20:00.000Z",
    },
    {
      seedKey: "msg-evaluasi-3",
      roomSeedKey: "room-evaluasi-survei",
      senderRole: "admin",
      messageType: "diskusi",
      content:
        "Terima kasih atas masukannya. Pengingat untuk seluruh tim survei: pastikan kode anonim anak tetap digunakan pada setiap catatan diskusi agar privasi keluarga selalu terjaga.",
      createdAtIso: "2026-11-11T08:50:00.000Z",
    },
    {
      seedKey: "msg-refleksi-1",
      roomSeedKey: "room-refleksi-kritis",
      senderRole: "dosen",
      messageType: "refleksi_kritis",
      content:
        "Dalam kegiatan pembelajaran berbasis masyarakat, mengapa kita perlu berhati-hati agar tidak menyimpulkan kondisi sosial ekonomi keluarga sebagai penyebab tunggal risiko gizi?",
      createdAtIso: "2026-11-12T07:05:00.000Z",
    },
    {
      seedKey: "msg-refleksi-2",
      roomSeedKey: "room-refleksi-kritis",
      senderRole: "mahasiswa",
      messageType: "refleksi_kritis",
      content:
        "Karena pertumbuhan anak dipengaruhi interaksi banyak aspek seperti pola asuh makan responsif, kebersihan lingkungan, riwayat infeksi, dan pemanfaatan layanan posyandu. Keluarga dengan sumber daya sederhana pun sering memiliki praktik pengasuhan pangan lokal yang sangat baik.",
      createdAtIso: "2026-11-12T08:10:00.000Z",
    },
  ];
