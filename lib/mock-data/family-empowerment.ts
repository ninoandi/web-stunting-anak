import type {
  EmpowermentPlanStatus,
  FamilyGuideCategory,
} from "@/types/family-empowerment";
import type { UserRole } from "@/types/user";

export type SeedFamilyGuideFixture = {
  seedKey: string;
  title: string;
  category: FamilyGuideCategory;
  targetAudience: string;
  summary: string;
  actionSteps: string;
  creatorRole: Extract<UserRole, "admin" | "dosen">;
  createdAtIso: string;
  updatedAtIso: string;
};

export type SeedFamilyEmpowermentPlanFixture = {
  seedKey: string;
  childCode: string;
  studentRole: Extract<UserRole, "mahasiswa">;
  guardianName: string;
  checklistAsiMpasi: boolean;
  checklistImunisasi: boolean;
  checklistSanitasiAir: boolean;
  checklistPhbs: boolean;
  checklistPosyandu: boolean;
  actionPlan: string;
  familyCommitment: string;
  followUpDate: string | null;
  status: EmpowermentPlanStatus;
  createdAtIso: string;
  updatedAtIso: string;
};

export const initialFamilyGuides: SeedFamilyGuideFixture[] = [
  {
    seedKey: "guide-gizi-mpasi-lokal",
    title: "Panduan Gizi Seimbang & MPASI Lokal Terjangkau",
    category: "gizi_mpasi",
    targetAudience: "Ibu dan pengasuh balita usia 6 sampai 24 bulan",
    summary:
      "Panduan menyiapkan Makanan Pendamping ASI (MPASI) harian berbasis bahan pangan lokal yang mudah dibeli di pasar tradisional dengan penekanan protein hewani di setiap waktu makan.",
    actionSteps: [
      "1. Sertakan minimal satu sumber protein hewani setiap makan utama, seperti telur ayam, ikan kembung, ikan lele, atau hati ayam.",
      "2. Sesuaikan tekstur MPASI secara bertahap menurut usia anak: bubur kental saring (6 sampai 8 bulan), makanan cincang halus (9 sampai 11 bulan), dan menu keluarga iris lembut (12 sampai 24 bulan).",
      "3. Tambahkan 1 sendok teh minyak kelapa, minyak sayur, atau santan matang pada bubur MPASI untuk mencukupi kebutuhan lemak dan energi pertumbuhan.",
      "4. Batasi camilan kemasan tinggi gula serta garam sebelum jam makan utama agar nafsu makan anak tetap optimal.",
    ].join("\n"),
    creatorRole: "dosen",
    createdAtIso: "2026-10-05T08:30:00.000Z",
    updatedAtIso: "2026-10-05T08:30:00.000Z",
  },
  {
    seedKey: "guide-seribu-hpk-keluarga",
    title: "Pendampingan Gizi 1000 Hari Pertama Kehidupan (HPK)",
    category: "seribu_hpk",
    targetAudience: "Ibu hamil, ibu menyusui, dan keluarga bayi 0 sampai 24 bulan",
    summary:
      "Langkah kolaboratif keluarga dalam menjaga kecukupan nutrisi sejak masa kehamilan hingga anak berusia dua tahun sebagai jendela kritis pencegahan gagal tumbuh.",
    actionSteps: [
      "1. Dampingi ibu hamil mengonsumsi Tablet Tambah Darah (TTD) sesuai anjuran bidan atau Puskesmas serta menjalani pemeriksaan kehamilan rutin.",
      "2. Dukung pelaksanaan Inisiasi Menyusu Dini (IMD) setelah persalinan dan pemberian ASI eksklusif penuh selama 6 bulan pertama tanpa tambahan air putih, madu, atau susu kental manis.",
      "3. Lanjutkan pemberian ASI hingga anak berusia 2 tahun berdampingan dengan MPASI adekuat mulai usia genap 6 bulan.",
      "4. Libatkan ayah dan anggota keluarga dalam membantu pekerjaan rumah tangga agar ibu menyusui cukup istirahat dan makan bergizi seimbang.",
    ].join("\n"),
    creatorRole: "dosen",
    createdAtIso: "2026-10-08T09:15:00.000Z",
    updatedAtIso: "2026-10-08T09:15:00.000Z",
  },
  {
    seedKey: "guide-sanitasi-phbs-rumah",
    title: "Air Bersih, Sanitasi Rumah Tangga, & Kebiasaan PHBS",
    category: "sanitasi_phbs",
    targetAudience: "Seluruh anggota keluarga yang tinggal bersama balita",
    summary:
      "Pencegahan diare dan infeksi saluran pernapasan berulang pada balita melalui pengelolaan air minum matang, jamban sehat, dan perilaku hidup bersih di rumah.",
    actionSteps: [
      "1. Cuci tangan menggunakan sabun dan air mengalir pada 5 waktu penting: sebelum menyiapkan MPASI, sebelum menyuapi anak, sebelum makan, setelah buang air, dan setelah membersihkan popok balita.",
      "2. Rebus air minum hingga mendidih penuh minimal 1 sampai 2 menit, kemudian simpan di wadah bersih yang tertutup rapat.",
      "3. Gunakan jamban sehat serta buang popok sekali pakai dan sampah dapur ke tempat sampah tertutup agar tidak dihinggapi lalat.",
      "4. Terapkan rumah bebas asap rokok dengan tidak merokok di dalam rumah maupun di dekat balita dan ibu hamil.",
    ].join("\n"),
    creatorRole: "admin",
    createdAtIso: "2026-10-12T10:00:00.000Z",
    updatedAtIso: "2026-10-12T10:00:00.000Z",
  },
  {
    seedKey: "guide-pola-asuh-posyandu",
    title: "Pola Asuh Responsif & Pemantauan Rutin di Posyandu",
    category: "pola_asuh_posyandu",
    targetAudience: "Orang tua, kakek-nenek, dan pengasuh utama balita",
    summary:
      "Panduan pemberian makan secara sabar dan terjadwal disertai disiplin pemantauan kurva pertumbuhan bulanan menggunakan Buku KIA di Posyandu.",
    actionSteps: [
      "1. Terapkan pemberian makan responsif: ciptakan suasana makan yang tenang tanpa gawai atau paksaan, dan kenali sinyal lapar serta kenyang anak.",
      "2. Hadir setiap bulan ke Posyandu dengan membawa Buku KIA agar berat badan dan panjang atau tinggi badan anak tercatat pada grafik KMS.",
      "3. Periksa kelengkapan jadwal imunisasi dasar dan imunisasi lanjutan bersama kader atau bidan desa.",
      "4. Segera konsultasikan ke tenaga kesehatan Puskesmas apabila berat badan anak tidak naik dalam dua penimbangan berturut-turut atau anak tampak lesu.",
    ].join("\n"),
    creatorRole: "dosen",
    createdAtIso: "2026-10-15T11:20:00.000Z",
    updatedAtIso: "2026-10-15T11:20:00.000Z",
  },
];

export const initialFamilyEmpowermentPlans: SeedFamilyEmpowermentPlanFixture[] =
  [
    {
      seedKey: "plan-ank-26-001",
      childCode: "ANK-26-001",
      studentRole: "mahasiswa",
      guardianName: "Ibu Lestari (Wali Anak A)",
      checklistAsiMpasi: true,
      checklistImunisasi: true,
      checklistSanitasiAir: true,
      checklistPhbs: false,
      checklistPosyandu: true,
      actionPlan:
        "Pendampingan penyusunan jadwal makan utama 3 kali sehari dengan tambahan 1 butir telur rebus atau ikan segar lokal, disertai penguatan kebiasaan cuci tangan pakai sabun sebelum menyiapkan makanan anak.",
      familyCommitment:
        "Keluarga sepakat menyediakan tempat cuci tangan bersabun di area dapur, membatasi jajanan manis sebelum makan siang, dan membawa Buku KIA pada jadwal Posyandu bulan berikutnya.",
      followUpDate: "2026-12-18",
      status: "berjalan",
      createdAtIso: "2026-11-10T08:45:00.000Z",
      updatedAtIso: "2026-11-14T09:30:00.000Z",
    },
    {
      seedKey: "plan-ank-26-005",
      childCode: "ANK-26-005",
      studentRole: "mahasiswa",
      guardianName: "Ibu Rahayu (Wali Anak E)",
      checklistAsiMpasi: true,
      checklistImunisasi: true,
      checklistSanitasiAir: false,
      checklistPhbs: true,
      checklistPosyandu: false,
      actionPlan:
        "Edukasi cara merebus dan menyimpan air minum rumah tangga secara tertutup, penyesuaian tekstur bubur MPASI cincang halus kaya zat besi, serta pengingat jadwal penimbangan bulanan di Posyandu RW.",
      familyCommitment:
        "Orang tua berkomitmen merebus air minum hingga mendidih setiap pagi, mengganti wadah air terbuka menjadi teko bertutup, dan hadir pada penimbangan Posyandu bersama nenek pengasuh.",
      followUpDate: "2026-12-22",
      status: "direncanakan",
      createdAtIso: "2026-11-12T10:15:00.000Z",
      updatedAtIso: "2026-11-12T10:15:00.000Z",
    },
  ];
