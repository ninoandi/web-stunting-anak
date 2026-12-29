import "server-only";

import { connection } from "next/server";
import { db } from "@/lib/db";
import { buildActivityChartData, getActivityChartStartDate } from "@/lib/dashboard/activity-chart";
import { createMysqlRepositories } from "@/lib/repositories/mysql";
import { createServices } from "@/lib/services/create-services";
import type {
  AdminDashboardData,
  DashboardActivity,
  DashboardContent,
  DosenDashboardData,
  MahasiswaDashboardData,
  RoleDashboardData,
} from "@/types/dashboard";
import type { DatabaseCaseStudy, DatabaseLearningMaterial } from "@/types/database";
import type { SessionUser } from "@/types/user";

const CONTENT_LIMIT = 3;
const ACTIVITY_LIMIT = 5;

function formatDate(value: string | Date) {
  const date =
    value instanceof Date
      ? value
      : new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatRelativeTime(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 60_000),
  );

  if (elapsedMinutes < 1) return "Baru saja";
  if (elapsedMinutes < 60) return `${elapsedMinutes} menit lalu`;

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Hari ini";
  if (date.toDateString() === yesterday.toDateString()) return "Kemarin";

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours} jam lalu`;

  return formatDate(date);
}

function toMaterialContent(material: DatabaseLearningMaterial): DashboardContent {
  return {
    id: material.id,
    kind: "Materi",
    title: material.title,
    category: material.category,
    description: material.description,
    duration: `${material.readingDuration} menit`,
    href: `/learning-material/${material.slug}`,
  };
}

function toCaseContent(caseStudy: DatabaseCaseStudy): DashboardContent {
  return {
    id: caseStudy.id,
    kind: "Studi kasus",
    title: caseStudy.title,
    category: caseStudy.category,
    description: caseStudy.description,
    duration: `${caseStudy.estimatedDuration} menit`,
    href: `/case-studies/${caseStudy.slug}`,
  };
}

function toActivity(input: {
  detail: string;
  href: string;
  icon: DashboardActivity["icon"];
  id: string;
  time: string | Date;
  title: string;
}) {
  return { ...input, time: formatRelativeTime(input.time) };
}

function sortActivities(activities: Array<DashboardActivity & { sortAt: Date }>) {
  return activities
    .sort((left, right) => right.sortAt.getTime() - left.sortAt.getTime())
    .slice(0, 8)
    .map((activity) => ({
      detail: activity.detail,
      href: activity.href,
      icon: activity.icon,
      id: activity.id,
      time: activity.time,
      title: activity.title,
    }));
}

function mapDiscussion(room: {
  createdAtIso: string;
  creatorName: string;
  id: string;
  lastMessageAtIso: string | null;
  messageCount: number;
  title: string;
  updatedAtIso: string;
}) {
  return {
    id: room.id,
    title: room.title,
    author: room.creatorName,
    messageCount: room.messageCount,
    time: formatRelativeTime(room.lastMessageAtIso ?? room.updatedAtIso),
  };
}

async function loadAdminDashboard(
  actor: SessionUser,
): Promise<AdminDashboardData> {
  const services = createServices();
  const repositories = createMysqlRepositories(db);
  const [users, materials, cases, screenings, assessments, discussions, recentMaterials, recentCases, dailyActivity] =
    await Promise.all([
      repositories.users.countByRole(),
      services.learningMaterials.listCatalog({}, { limit: 1, offset: 0 }),
      services.caseStudies.listPublishedCatalog({}, { limit: 1, offset: 0 }),
      services.screenings.list(actor.id, {}, { limit: ACTIVITY_LIMIT, offset: 0 }),
      services.assessments.listManagedAssessments(
        actor.id,
        {},
        { limit: ACTIVITY_LIMIT, offset: 0 },
      ),
      services.discussions.listEnrichedRooms(
        actor.id,
        {},
        { limit: ACTIVITY_LIMIT, offset: 0 },
      ),
      repositories.dashboard.listRecentMaterials(CONTENT_LIMIT),
      repositories.dashboard.listRecentPublishedCases(CONTENT_LIMIT),
      repositories.dashboard.listDailyActivityCounts(
        getActivityChartStartDate(),
      ),
    ]);
  const activityChart = buildActivityChartData(dailyActivity);
  const screeningStudentIds = [
    ...new Set(screenings.items.map((screening) => screening.studentId)),
  ];
  const screeningStudents = await repositories.users.findByIds(screeningStudentIds);
  const studentNameById = new Map(
    screeningStudents.map((student) => [student.id, student.name]),
  );

  const activities: Array<DashboardActivity & { sortAt: Date }> = [
    ...screenings.items.map((screening) => ({
      ...toActivity({
        id: `screening-${screening.id}`,
        title: "Aktivitas skrining edukatif dicatat",
        detail: `${studentNameById.get(screening.studentId) ?? "Mahasiswa"} menambahkan catatan latihan.`,
        time: screening.createdAt,
        icon: "screening",
        href: `/stunting-screening/${screening.id}`,
      }),
      sortAt: screening.createdAt,
    })),
    ...discussions.items.map((room) => ({
      ...toActivity({
        id: `discussion-${room.id}`,
        title: "Ruang diskusi diperbarui",
        detail: `${room.creatorName} · ${room.title}`,
        time: room.lastMessageAtIso ?? room.updatedAtIso,
        icon: "activity",
        href: `/discussion-room?room=${room.id}`,
      }),
      sortAt: new Date(room.lastMessageAtIso ?? room.updatedAtIso),
    })),
    ...assessments.items.map((assessment) => ({
      ...toActivity({
        id: `assessment-${assessment.id}`,
        title: "Evaluasi pembelajaran diperbarui",
        detail: assessment.title,
        time: assessment.updatedAtIso,
        icon: "graduation",
        href: "/assessment-management",
      }),
      sortAt: new Date(assessment.updatedAtIso),
    })),
    ...recentMaterials.map((material) => ({
      ...toActivity({
        id: `material-${material.id}`,
        title: "Materi pembelajaran diperbarui",
        detail: `${material.authorName ?? "Pengajar"} · ${material.title}`,
        time: material.updatedAt,
        icon: "book",
        href: `/learning-material/${material.slug}`,
      }),
      sortAt: material.updatedAt,
    })),
    ...recentCases.map((caseStudy) => ({
      ...toActivity({
        id: `case-${caseStudy.id}`,
        title: "Studi kasus diperbarui",
        detail: `${caseStudy.authorName ?? "Pengajar"} · ${caseStudy.title}`,
        time: caseStudy.updatedAt,
        icon: "cases",
        href: `/case-studies/${caseStudy.slug}`,
      }),
      sortAt: caseStudy.updatedAt,
    })),
  ];

  const totalContent = materials.total + cases.total;
  const activityToday =
    activityChart["7hari"][activityChart["7hari"].length - 1]?.value ?? 0;

  return {
    stats: [
      {
        label: "Total Mahasiswa",
        value: users.mahasiswa,
        description: "Akun mahasiswa terdaftar",
        icon: "users",
        tone: "primary",
      },
      {
        label: "Total Dosen",
        value: users.dosen,
        description: "Pengajar aktif di platform",
        icon: "graduation",
        tone: "secondary",
      },
      {
        label: "Learning Material",
        value: materials.total,
        description: "Materi tersimpan",
        icon: "book",
        tone: "tertiary",
      },
      {
        label: "Case Studies",
        value: cases.total,
        description: "Studi kasus terbit",
        icon: "cases",
        tone: "secondary",
      },
      {
        label: "Screening Records",
        value: screenings.total,
        description: "Catatan edukatif tersimpan",
        icon: "screening",
        tone: "primary",
      },
    ],
    userDistribution: [
      { label: "Mahasiswa", count: users.mahasiswa, tone: "bg-primary" },
      { label: "Dosen", count: users.dosen, tone: "bg-secondary" },
      { label: "Admin", count: users.admin, tone: "bg-tertiary" },
    ],
    totalUsers: users.total,
    chartActivity: activityChart,
    activities: sortActivities(activities),
    systemSummary: [
      {
        label: "Aktivitas pengguna hari ini",
        value: activityToday,
        description: "Skrining, evaluasi, diskusi, dan perubahan data",
      },
      {
        label: "Total akun terdaftar",
        value: users.total,
        description: "Seluruh role dalam database",
      },
      {
        label: "Konten pembelajaran",
        value: totalContent,
        description: "Materi dan studi kasus terbit",
      },
    ],
    latestMaterials: recentMaterials.slice(0, CONTENT_LIMIT).map(toMaterialContent),
    latestCaseStudies: recentCases.slice(0, CONTENT_LIMIT).map(toCaseContent),
  };
}

async function loadDosenDashboard(actor: SessionUser): Promise<DosenDashboardData> {
  const services = createServices();
  const repositories = createMysqlRepositories(db);
  const assignedStudentIds =
    await repositories.assignments.findStudentIdsByLecturer(actor.id);
  const [
    materials,
    cases,
    screenings,
    discussions,
    outcomes,
    managedAssessments,
  ] =
    await Promise.all([
      services.learningMaterials.listCatalog({}, { limit: 1, offset: 0 }),
      services.caseStudies.listPublishedCatalog({}, { limit: 1, offset: 0 }),
      services.screenings.list(actor.id, {}, { limit: ACTIVITY_LIMIT, offset: 0 }),
      services.discussions.listEnrichedRooms(
        actor.id,
        {},
        { limit: ACTIVITY_LIMIT, offset: 0 },
      ),
      repositories.dashboard.countAssessmentOutcomes(assignedStudentIds),
      services.assessments.listManagedAssessments(
        actor.id,
        {},
        { limit: 1, offset: 0 },
      ),
    ]);
  const pendingScreenings = await Promise.all([
    services.screenings.list(
      actor.id,
      { reviewStatus: "pending" },
      { limit: ACTIVITY_LIMIT, offset: 0 },
    ),
    services.screenings.list(
      actor.id,
      { reviewStatus: "revision_requested" },
      { limit: ACTIVITY_LIMIT, offset: 0 },
    ),
  ]);
  const recentMaterials = await repositories.dashboard.listRecentMaterials(
    CONTENT_LIMIT,
  );
  const recentRecords = [
    ...new Map(
      [...screenings.items, ...pendingScreenings.flatMap((page) => page.items)].map(
        (screening) => [screening.id, screening],
      ),
    ).values(),
  ];
  const uniqueStudentIds = [
    ...new Set(recentRecords.map((screening) => screening.studentId)),
  ];
  const uniqueChildIds = [
    ...new Set(recentRecords.map((screening) => screening.childId)),
  ];
  const [recentStudents, childRows] = await Promise.all([
    repositories.users.findByIds(uniqueStudentIds),
    Promise.all(uniqueChildIds.map((id) => repositories.children.findById(id))),
  ]);
  const studentNameById = new Map(
    recentStudents.map((student) => [student.id, student.name]),
  );
  const childNameById = new Map(
    childRows.filter((child) => child !== undefined).map((child) => [
      child.id,
      child.name ?? child.childCode,
    ]),
  );
  const toScreeningEntry = (screening: (typeof recentRecords)[number]) => ({
    id: screening.id,
    student: studentNameById.get(screening.studentId) ?? "Mahasiswa",
    group: `Anak: ${childNameById.get(screening.childId) ?? "Data anak"}`,
    date: formatDate(screening.examinationDate),
    status:
      screening.reviewStatus === "reviewed"
        ? "Sudah ditinjau"
        : screening.reviewStatus === "revision_requested"
          ? "Perlu revisi"
          : "Menunggu tinjauan edukatif",
    tone:
      screening.reviewStatus === "reviewed"
        ? ("success" as const)
        : ("secondary" as const),
  });
  const needsAttention = recentRecords
    .filter((screening) => screening.reviewStatus !== "reviewed")
    .reduce<Array<DosenDashboardData["studentsNeedingAttention"][number]>>(
      (items, screening) => {
        if (items.some((item) => item.id === screening.studentId)) return items;
        items.push({
          id: screening.studentId,
          name: studentNameById.get(screening.studentId) ?? "Mahasiswa",
          group: childNameById.get(screening.childId) ?? "Skrining edukatif",
          reason:
            screening.reviewStatus === "revision_requested"
              ? "Catatan skrining memerlukan revisi."
              : "Catatan skrining menunggu tinjauan edukatif.",
        });
        return items;
      },
      [],
    );
  const latestScreenings = screenings.items.map(toScreeningEntry);

  return {
    stats: [
      {
        label: "Mahasiswa Bimbingan",
        value: assignedStudentIds.length,
        description: "Mahasiswa yang terhubung ke akun Anda",
        icon: "users",
        tone: "primary",
      },
      {
        label: "Learning Material",
        value: materials.total,
        description: "Materi tersedia",
        icon: "book",
        tone: "tertiary",
      },
      {
        label: "Case Studies",
        value: cases.total,
        description: "Studi kasus terbit",
        icon: "cases",
        tone: "secondary",
      },
      {
        label: "Screening Activities",
        value: screenings.total,
        description: "Catatan mahasiswa bimbingan",
        icon: "screening",
        tone: "primary",
      },
      {
        label: "Assessments",
        value: managedAssessments.total,
        description: "Evaluasi yang Anda kelola",
        icon: "graduation",
        tone: "secondary",
      },
    ],
    recentScreenings: latestScreenings.slice(0, CONTENT_LIMIT),
    studentsNeedingAttention: needsAttention,
    discussions: discussions.items.map(mapDiscussion),
    evaluationSummary: [
      { label: "Percobaan lulus", count: outcomes.passed, tone: "bg-tertiary" },
      {
        label: "Percobaan belum lulus",
        count: outcomes.notPassed,
        tone: "bg-amber-400",
      },
    ],
    latestMaterials: recentMaterials.map(toMaterialContent),
  };
}

async function loadMahasiswaDashboard(
  actor: SessionUser,
): Promise<MahasiswaDashboardData> {
  const services = createServices();
  const repositories = createMysqlRepositories(db);
  const [materials, cases, screenings, discussions, assessments, analyses, publishedAssessmentCount] =
    await Promise.all([
      services.learningMaterials.listCatalog({}, { limit: 1, offset: 0 }),
      services.caseStudies.listPublishedCatalog({}, { limit: 1, offset: 0 }),
      services.screenings.list(actor.id, {}, { limit: ACTIVITY_LIMIT, offset: 0 }),
      services.discussions.listEnrichedRooms(
        actor.id,
        {},
        { limit: ACTIVITY_LIMIT, offset: 0 },
      ),
      services.assessments.listPublishedCatalogForStudent(actor.id),
      services.caseStudies.listMyAnalyses(actor.id, {
        limit: ACTIVITY_LIMIT,
        offset: 0,
      }),
      repositories.assessments.list(
        { status: "published", requireQuestions: true },
        { limit: 1, offset: 0 },
      ),
    ]);
  const [recentMaterials, recentCases] = await Promise.all([
    repositories.dashboard.listRecentMaterials(CONTENT_LIMIT),
    repositories.dashboard.listRecentPublishedCases(CONTENT_LIMIT),
  ]);
  const completedAssessments = assessments.filter(
    (assessment) => assessment.myAttemptCount > 0,
  ).length;
  const latestAttempts = assessments
    .flatMap((assessment) =>
      assessment.latestAttempt ? [assessment.latestAttempt] : [],
    )
    .sort(
      (left, right) =>
        new Date(right.submittedAtIso).getTime() -
        new Date(left.submittedAtIso).getTime(),
    );
  const latestAttempt = latestAttempts[0];
  const pendingAssessments = assessments
    .filter((assessment) => assessment.myAttemptCount === 0)
    .slice(0, CONTENT_LIMIT)
    .map((assessment) => ({
      id: assessment.id,
      title: assessment.title,
      detail: `${assessment.durationMinutes} menit · ${assessment.questionCount} soal`,
      href: "/my-assessment",
    }));
  const progressTotal = publishedAssessmentCount.total;
  const progressPercent =
    progressTotal > 0
      ? Math.min(100, Math.round((completedAssessments / progressTotal) * 100))
      : 0;
  const screeningHistory = screenings.items.map((screening) => ({
    id: screening.id,
    title: "Latihan pengisian skrining edukatif",
    date: formatDate(screening.examinationDate),
  }));
  const activities: Array<DashboardActivity & { sortAt: Date }> = [
    ...screenings.items.map((screening) => {
      const activity = toActivity({
        id: `screening-${screening.id}`,
        title: "Mengisi latihan skrining edukatif",
        detail: "Catatan skrining edukatif tersimpan",
        time: screening.createdAt,
        icon: "screening",
        href: `/stunting-screening/${screening.id}`,
      });
      return { ...activity, sortAt: screening.createdAt };
    }),
    ...latestAttempts.slice(0, ACTIVITY_LIMIT).map((attempt) => {
      const submittedAt = new Date(attempt.submittedAtIso);
      const activity = toActivity({
        id: `assessment-${attempt.id}`,
        title: "Menyelesaikan evaluasi",
        detail: `${attempt.assessmentTitle} · nilai ${attempt.score}`,
        time: submittedAt,
        icon: "graduation",
        href: `/my-assessment/${attempt.assessmentId}`,
      });
      return { ...activity, sortAt: submittedAt };
    }),
    ...analyses.items.map((analysis) => {
      const activity = toActivity({
        id: `case-analysis-${analysis.id}`,
        title: "Menyimpan analisis studi kasus",
        detail: "Refleksi studi kasus tersimpan",
        time: analysis.updatedAt,
        icon: "cases",
        href: "/case-studies",
      });
      return { ...activity, sortAt: analysis.updatedAt };
    }),
  ];

  return {
    stats: [
      {
        label: "Progress Evaluasi",
        value: `${progressPercent}%`,
        description: `${completedAssessments} dari ${progressTotal} evaluasi dikerjakan`,
        icon: "activity",
        tone: "primary",
      },
      {
        label: "Materi Tersedia",
        value: materials.total,
        description: "Materi pembelajaran",
        icon: "book",
        tone: "tertiary",
      },
      {
        label: "Studi Kasus",
        value: cases.total,
        description: "Kasus pembelajaran terbit",
        icon: "cases",
        tone: "secondary",
      },
      {
        label: "Screening",
        value: screenings.total,
        description: "Aktivitas edukatif Anda",
        icon: "screening",
        tone: "primary",
      },
      {
        label: "Nilai Evaluasi Terakhir",
        value: latestAttempt ? latestAttempt.score : "—",
        description: latestAttempt
          ? `${latestAttempt.assessmentTitle} · ${formatDate(latestAttempt.submittedAtIso)}`
          : "Belum ada evaluasi",
        icon: "graduation",
        tone: "secondary",
      },
    ],
    progress: {
      completed: completedAssessments,
      total: progressTotal,
      percent: progressPercent,
      nextTopic: pendingAssessments[0]?.title ?? "Tidak ada evaluasi tertunda",
    },
    latestMaterials: recentMaterials.map(toMaterialContent),
    recommendedCases: recentCases.map(toCaseContent),
    pendingAssessments,
    activities: sortActivities(activities),
    recentDiscussions: discussions.items.map(mapDiscussion),
    screeningHistory,
  };
}

export async function loadRoleDashboardData(
  actor: SessionUser,
): Promise<RoleDashboardData> {
  await connection();

  switch (actor.role) {
    case "admin":
      return { role: actor.role, data: await loadAdminDashboard(actor) };
    case "dosen":
      return { role: actor.role, data: await loadDosenDashboard(actor) };
    case "mahasiswa":
      return { role: actor.role, data: await loadMahasiswaDashboard(actor) };
  }
}
