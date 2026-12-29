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
export type ActivityChartEntry = { label: string; value: number };
export type ActivityChartData = Record<ActivityPeriod, ActivityChartEntry[]>;

export type AdminDashboardData = {
  activities: DashboardActivity[];
  chartActivity: ActivityChartData;
  latestCaseStudies: DashboardContent[];
  latestMaterials: DashboardContent[];
  stats: DashboardStatistic[];
  systemSummary: Array<{
    description: string;
    label: string;
    value: number;
  }>;
  totalUsers: number;
  userDistribution: Array<{
    count: number;
    label: string;
    tone: string;
  }>;
};

export type DosenDashboardData = {
  discussions: Array<{
    author: string;
    id: string;
    messageCount: number;
    time: string;
    title: string;
  }>;
  evaluationSummary: Array<{
    count: number;
    label: string;
    tone: string;
  }>;
  latestMaterials: DashboardContent[];
  recentScreenings: Array<{
    date: string;
    group: string;
    id: string;
    status: string;
    student: string;
    tone: "secondary" | "success";
  }>;
  stats: DashboardStatistic[];
  studentsNeedingAttention: Array<{
    group: string;
    id: string;
    name: string;
    reason: string;
  }>;
};

export type MahasiswaDashboardData = {
  activities: DashboardActivity[];
  latestMaterials: DashboardContent[];
  pendingAssessments: Array<{
    detail: string;
    href: string;
    id: string;
    title: string;
  }>;
  progress: {
    completed: number;
    nextTopic: string;
    percent: number;
    total: number;
  };
  recentDiscussions: Array<{
    author: string;
    id: string;
    messageCount: number;
    time: string;
    title: string;
  }>;
  recommendedCases: DashboardContent[];
  screeningHistory: Array<{
    date: string;
    id: string;
    title: string;
  }>;
  stats: DashboardStatistic[];
};

export type RoleDashboardData =
  | { role: "admin"; data: AdminDashboardData }
  | { role: "dosen"; data: DosenDashboardData }
  | { role: "mahasiswa"; data: MahasiswaDashboardData };
