import type { UserRole } from "@/types/user";

export type DashboardIconKey =
  | "activity"
  | "book"
  | "cases"
  | "graduation"
  | "screening"
  | "users";

export type DashboardStatistic = {
  description: string;
  icon: DashboardIconKey;
  label: string;
  tone: "primary" | "secondary" | "tertiary";
  value: number | string;
};

export type DashboardActivity = {
  day?: "today" | "yesterday" | "earlier";
  detail: string;
  href?: string;
  icon: DashboardIconKey;
  id: string;
  time: string;
  title: string;
};

export type DashboardContent = {
  category: string;
  description: string;
  duration: string;
  href: string;
  id: string;
  kind: "Materi" | "Studi kasus";
  title: string;
};

export type ActivityPeriod = "7hari" | "30hari" | "90hari";

const userCounts: Record<UserRole, number> = {
  admin: 4,
  dosen: 14,
  mahasiswa: 128,
};

const applicationTotals = {
  assessments: 12,
  caseStudies: 18,
  learningMaterials: 32,
  screeningRecords: 236,
};

const totalUsers = Object.values(userCounts).reduce(
  (total, count) => total + count,
  0,
);

const learningMaterials: DashboardContent[] = [
  {
    id: "materi-pertumbuhan",
    kind: "Materi",
    title: "Memahami Pertumbuhan dan Perkembangan Anak",
    category: "Tumbuh kembang",
    description: "Konsep dasar pemantauan tumbuh kembang pada anak.",
    duration: "12 menit",
    href: "/learning-material",
  },
  {
    id: "materi-gizi",
    kind: "Materi",
    title: "Gizi Seimbang pada 1.000 Hari Pertama Kehidupan",
    category: "Gizi",
    description: "Peran gizi dan pendampingan keluarga sejak dini.",
    duration: "16 menit",
    href: "/learning-material",
  },
  {
    id: "materi-komunikasi",
    kind: "Materi",
    title: "Komunikasi Edukatif dengan Keluarga",
    category: "Pemberdayaan keluarga",
    description: "Membangun percakapan yang empatik dan mudah dipahami.",
    duration: "9 menit",
    href: "/learning-material",
  },
  {
    id: "materi-pengukuran",
    kind: "Materi",
    title: "Prinsip Pengukuran Antropometri",
    category: "Skrining edukatif",
    description: "Pengenalan prosedur pengukuran untuk latihan akademik.",
    duration: "14 menit",
    href: "/learning-material",
  },
];

const caseStudies: DashboardContent[] = [
  {
    id: "kasus-posyandu",
    kind: "Studi kasus",
    title: "Pendampingan Keluarga di Posyandu Melati",
    category: "Komunikasi keluarga",
    description: "Latihan menyusun pendekatan edukasi yang kolaboratif.",
    duration: "15 menit",
    href: "/case-studies",
  },
  {
    id: "kasus-pemberian-makan",
    kind: "Studi kasus",
    title: "Diskusi Pola Pemberian Makan Anak",
    category: "Gizi keluarga",
    description: "Analisis situasi dan rencana edukasi berbasis konteks.",
    duration: "18 menit",
    href: "/case-studies",
  },
  {
    id: "kasus-kunjungan",
    kind: "Studi kasus",
    title: "Merancang Kunjungan Rumah yang Bermakna",
    category: "Pemberdayaan keluarga",
    description: "Identifikasi kebutuhan dan sumber daya keluarga.",
    duration: "12 menit",
    href: "/case-studies",
  },
];

const adminActivities: DashboardActivity[] = [
  {
    id: "admin-activity-1",
    title: "Materi pembelajaran diperbarui",
    detail: "Siti Rahmawati memperbarui materi Prinsip Pengukuran Antropometri.",
    time: "09:42",
    day: "today",
    icon: "book",
    href: "/learning-material",
  },
  {
    id: "admin-activity-2",
    title: "Aktivitas skrining edukatif dicatat",
    detail: "Nadia Putri menambahkan catatan latihan untuk kegiatan kelas.",
    time: "09:18",
    day: "today",
    icon: "screening",
    href: "/stunting-screening",
  },
  {
    id: "admin-activity-3",
    title: "Diskusi akademik dimulai",
    detail: "Topik Gizi Seimbang mendapat ruang diskusi baru.",
    time: "08:56",
    day: "today",
    icon: "activity",
    href: "/discussion",
  },
  {
    id: "admin-activity-4",
    title: "Studi kasus diterbitkan",
    detail: "Kasus Pendampingan Keluarga di Posyandu Melati tersedia.",
    time: "Kemarin",
    day: "yesterday",
    icon: "cases",
    href: "/case-studies",
  },
  {
    id: "admin-activity-5",
    title: "Evaluasi pembelajaran diselesaikan",
    detail: "Kelompok Praktik A menyelesaikan evaluasi modul tumbuh kembang.",
    time: "Kemarin",
    day: "yesterday",
    icon: "graduation",
    href: "/learning-assessment",
  },
  {
    id: "admin-activity-6",
    title: "Akun dosen baru ditambahkan",
    detail: "Akun pengajar untuk kelas Kesehatan Anak telah diaktifkan.",
    time: "12 Nov 2026",
    day: "earlier",
    icon: "users",
    href: "/manajemen-pengguna",
  },
];

const chartActivity = {
  "7hari": [
    { label: "Sen", value: 42 },
    { label: "Sel", value: 58 },
    { label: "Rab", value: 51 },
    { label: "Kam", value: 76 },
    { label: "Jum", value: 64 },
    { label: "Sab", value: 88 },
    { label: "Min", value: 72 },
  ],
  "30hari": [
    { label: "20 Okt", value: 180 },
    { label: "25 Okt", value: 216 },
    { label: "30 Okt", value: 194 },
    { label: "4 Nov", value: 258 },
    { label: "9 Nov", value: 231 },
    { label: "14 Nov", value: 302 },
  ],
  "90hari": [
    { label: "Sep 1", value: 680 },
    { label: "Sep 15", value: 742 },
    { label: "Okt 1", value: 810 },
    { label: "Okt 15", value: 778 },
    { label: "Nov 1", value: 914 },
    { label: "Nov 15", value: 986 },
  ],
} satisfies Record<ActivityPeriod, { label: string; value: number }[]>;

const evaluationSummary = [
  { label: "Tuntas", count: 72, tone: "bg-tertiary" },
  { label: "Dalam proses", count: 39, tone: "bg-secondary" },
  { label: "Perlu pendampingan", count: 17, tone: "bg-amber-400" },
];

export const activityPeriods: { id: ActivityPeriod; label: string }[] = [
  { id: "7hari", label: "7 hari" },
  { id: "30hari", label: "30 hari" },
  { id: "90hari", label: "90 hari" },
];

export const adminDashboardData = {
  stats: [
    {
      label: "Total Mahasiswa",
      value: userCounts.mahasiswa,
      description: "Akun mahasiswa terdaftar",
      icon: "users",
      tone: "primary",
    },
    {
      label: "Total Dosen",
      value: userCounts.dosen,
      description: "Pengajar aktif di platform",
      icon: "graduation",
      tone: "secondary" as const,
    },
    {
      label: "Learning Material",
      value: applicationTotals.learningMaterials,
      description: "Materi tersedia",
      icon: "book",
      tone: "tertiary",
    },
    {
      label: "Case Studies",
      value: applicationTotals.caseStudies,
      description: "Studi kasus tersedia",
      icon: "cases",
      tone: "secondary",
    },
    {
      label: "Screening Records",
      value: applicationTotals.screeningRecords,
      description: "Catatan simulasi tersimpan",
      icon: "screening",
      tone: "primary",
    },
  ] satisfies DashboardStatistic[],
  userDistribution: [
    { label: "Mahasiswa", count: userCounts.mahasiswa, tone: "bg-primary" },
    { label: "Dosen", count: userCounts.dosen, tone: "bg-secondary" },
    { label: "Admin", count: userCounts.admin, tone: "bg-tertiary" },
  ],
  totalUsers,
  chartActivity,
  activities: adminActivities,
  systemSummary: [
    {
      label: "Aktivitas pengguna hari ini",
      value: adminActivities.filter((activity) => activity.day === "today").length,
      description: "Aktivitas terbaru yang tercatat",
    },
    {
      label: "Total akun terdaftar",
      value: totalUsers,
      description: "Seluruh role dalam platform",
    },
    {
      label: "Konten pembelajaran",
      value:
        applicationTotals.learningMaterials + applicationTotals.caseStudies,
      description: "Materi dan studi kasus tersedia",
    },
  ],
  latestMaterials: learningMaterials.slice(0, 3),
  latestCaseStudies: caseStudies.slice(0, 2),
};

export const dosenDashboardData = {
  stats: [
    {
      label: "Total Mahasiswa",
      value: userCounts.mahasiswa,
      description: "Mahasiswa pada platform",
      icon: "users",
      tone: "primary",
    },
    {
      label: "Learning Material",
      value: applicationTotals.learningMaterials,
      description: "Materi yang dapat dikelola",
      icon: "book",
      tone: "tertiary",
    },
    {
      label: "Case Studies",
      value: applicationTotals.caseStudies,
      description: "Studi kasus pembelajaran",
      icon: "cases",
      tone: "secondary",
    },
    {
      label: "Screening Activities",
      value: 84,
      description: "Aktivitas kelas periode ini",
      icon: "screening",
      tone: "primary",
    },
    {
      label: "Assessments",
      value: applicationTotals.assessments,
      description: "Evaluasi pembelajaran tersedia",
      icon: "graduation",
      tone: "secondary",
    },
  ] satisfies DashboardStatistic[],
  recentScreenings: [
    {
      id: "skrining-1",
      student: "Nadia Putri",
      group: "Praktik Komunitas A",
      date: "16 Nov 2026",
      status: "Menunggu tinjauan edukatif",
      tone: "secondary" as const,
    },
    {
      id: "skrining-2",
      student: "Rizky Maulana",
      group: "Praktik Komunitas B",
      date: "15 Nov 2026",
      status: "Catatan dilengkapi",
      tone: "success" as const,
    },
    {
      id: "skrining-3",
      student: "Ayu Lestari",
      group: "Praktik Komunitas A",
      date: "14 Nov 2026",
      status: "Menunggu tinjauan edukatif",
      tone: "secondary" as const,
    },
  ],
  discussions: [
    {
      id: "diskusi-1",
      title: "Pendekatan edukasi gizi bersama keluarga",
      author: "Dian Puspita",
      replies: 8,
      time: "12 menit lalu",
    },
    {
      id: "diskusi-2",
      title: "Refleksi studi kasus Posyandu Melati",
      author: "Fajar Hidayat",
      replies: 5,
      time: "1 jam lalu",
    },
    {
      id: "diskusi-3",
      title: "Pengalaman praktik komunikasi empatik",
      author: "Nadia Putri",
      replies: 3,
      time: "Kemarin",
    },
  ],
  evaluationSummary,
  latestMaterials: learningMaterials.slice(0, 3),
  studentsNeedingAttention: [
    {
      id: "perhatian-1",
      name: "Rizky Maulana",
      reason: "Belum menyelesaikan evaluasi modul tumbuh kembang.",
      group: "Praktik Komunitas B",
    },
    {
      id: "perhatian-2",
      name: "Dian Puspita",
      reason: "Belum melanjutkan materi selama beberapa hari.",
      group: "Praktik Komunitas A",
    },
  ],
};

const studentCompletedMaterials = [
  "Mengenal Tumbuh Kembang Anak",
  "Gizi Seimbang untuk Keluarga",
  "Komunikasi Edukatif",
  "Dasar Pemantauan Pertumbuhan",
  "Peran Keluarga dalam Pencegahan",
  "Pengenalan Skrining Edukatif",
  "Refleksi Praktik Komunitas",
  "Pendampingan Berbasis Keluarga",
];

const studentCompletedCases = [
  "Pendampingan Keluarga di Posyandu",
  "Diskusi Pola Pemberian Makan",
  "Refleksi Kunjungan Rumah",
  "Komunikasi Edukatif di Komunitas",
];

const studentScreeningHistory = [
  {
    id: "riwayat-skrining-1",
    title: "Latihan pengisian skrining edukatif",
    date: "12 Nov 2026",
  },
  {
    id: "riwayat-skrining-2",
    title: "Refleksi hasil praktik kelas",
    date: "5 Nov 2026",
  },
];

const studentLessons = {
  completed: 18,
  total: 26,
};

const progressPercent = Math.round(
  (studentLessons.completed / studentLessons.total) * 100,
);

export const mahasiswaDashboardData = {
  stats: [
    {
      label: "Learning Progress",
      value: `${progressPercent}%`,
      description: `${studentLessons.completed} dari ${studentLessons.total} topik`,
      icon: "activity",
      tone: "primary",
    },
    {
      label: "Materi Dipelajari",
      value: studentCompletedMaterials.length,
      description: "Materi telah diselesaikan",
      icon: "book",
      tone: "tertiary",
    },
    {
      label: "Studi Kasus",
      value: studentCompletedCases.length,
      description: "Kasus telah dipelajari",
      icon: "cases",
      tone: "secondary",
    },
    {
      label: "Screening",
      value: studentScreeningHistory.length,
      description: "Aktivitas edukatif dilakukan",
      icon: "screening",
      tone: "primary",
    },
    {
      label: "Nilai Evaluasi Terakhir",
      value: 88,
      description: "Evaluasi Tumbuh Kembang · 8 Nov",
      icon: "graduation",
      tone: "secondary",
    },
  ] satisfies DashboardStatistic[],
  progress: {
    completed: studentLessons.completed,
    total: studentLessons.total,
    percent: progressPercent,
    nextTopic: "Prinsip komunikasi edukatif",
  },
  latestMaterials: learningMaterials.slice(0, 3),
  recommendedCases: caseStudies,
  pendingAssessments: [
    {
      id: "evaluasi-1",
      title: "Evaluasi Dasar Tumbuh Kembang",
      dueDate: "Batas pengerjaan 20 Nov 2026",
      questionCount: 12,
      href: "/my-assessment",
    },
    {
      id: "evaluasi-2",
      title: "Refleksi Studi Kasus Komunitas",
      dueDate: "Batas pengerjaan 24 Nov 2026",
      questionCount: 8,
      href: "/my-assessment",
    },
  ],
  activities: [
    {
      id: "mahasiswa-activity-1",
      title: "Menyelesaikan materi",
      detail: "Pendampingan Berbasis Keluarga",
      time: "Hari ini",
      icon: "book",
      href: "/learning-material",
    },
    {
      id: "mahasiswa-activity-2",
      title: "Mengikuti diskusi",
      detail: "Pendekatan edukasi gizi bersama keluarga",
      time: "Kemarin",
      icon: "activity",
      href: "/discussion-room",
    },
    {
      id: "mahasiswa-activity-3",
      title: "Mempelajari studi kasus",
      detail: "Refleksi Kunjungan Rumah",
      time: "14 Nov 2026",
      icon: "cases",
      href: "/case-studies",
    },
    {
      id: "mahasiswa-activity-4",
      title: "Mengisi latihan skrining edukatif",
      detail: "Latihan pengisian skrining edukatif",
      time: "12 Nov 2026",
      icon: "screening",
      href: "/stunting-screening",
    },
    {
      id: "mahasiswa-activity-5",
      title: "Menyelesaikan evaluasi",
      detail: "Evaluasi Tumbuh Kembang · nilai 88",
      time: "8 Nov 2026",
      icon: "graduation",
      href: "/my-assessment",
    },
  ] satisfies DashboardActivity[],
  recentDiscussions: [
    {
      id: "mahasiswa-diskusi-1",
      title: "Pendekatan edukasi gizi bersama keluarga",
      author: "Dian Puspita",
      time: "12 menit lalu",
      replies: 8,
    },
    {
      id: "mahasiswa-diskusi-2",
      title: "Refleksi studi kasus Posyandu Melati",
      author: "Fajar Hidayat",
      time: "1 jam lalu",
      replies: 5,
    },
    {
      id: "mahasiswa-diskusi-3",
      title: "Pengalaman praktik komunikasi empatik",
      author: "Nadia Putri",
      time: "Kemarin",
      replies: 3,
    },
  ],
  screeningHistory: studentScreeningHistory,
};
