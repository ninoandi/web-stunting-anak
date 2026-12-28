import type { UserRole } from "@/types/user";

export const familyGuideCategories = [
  "gizi_mpasi",
  "seribu_hpk",
  "sanitasi_phbs",
  "pola_asuh_posyandu",
] as const;

export type FamilyGuideCategory = (typeof familyGuideCategories)[number];

export const familyGuideCategoryLabels: Record<FamilyGuideCategory, string> = {
  gizi_mpasi: "Gizi & MPASI",
  seribu_hpk: "1000 HPK",
  sanitasi_phbs: "Sanitasi & PHBS",
  pola_asuh_posyandu: "Pola Asuh & Posyandu",
};

export function isFamilyGuideCategory(
  value: unknown,
): value is FamilyGuideCategory {
  return (
    typeof value === "string" &&
    (familyGuideCategories as readonly string[]).includes(value)
  );
}

export const empowermentPlanStatuses = [
  "direncanakan",
  "berjalan",
  "selesai",
] as const;

export type EmpowermentPlanStatus = (typeof empowermentPlanStatuses)[number];

export const empowermentPlanStatusLabels: Record<
  EmpowermentPlanStatus,
  string
> = {
  direncanakan: "Direncanakan",
  berjalan: "Berjalan",
  selesai: "Selesai",
};

export function isEmpowermentPlanStatus(
  value: unknown,
): value is EmpowermentPlanStatus {
  return (
    typeof value === "string" &&
    (empowermentPlanStatuses as readonly string[]).includes(value)
  );
}

export const familyPillarKeys = [
  "checklistAsiMpasi",
  "checklistImunisasi",
  "checklistSanitasiAir",
  "checklistPhbs",
  "checklistPosyandu",
] as const;

export type FamilyPillarKey = (typeof familyPillarKeys)[number];

export type FamilyPillarsChecklist = Record<FamilyPillarKey, boolean>;

export const familyPillarDefinitions: ReadonlyArray<{
  key: FamilyPillarKey;
  shortLabel: string;
  label: string;
  description: string;
}> = [
  {
    key: "checklistAsiMpasi",
    shortLabel: "ASI & MPASI",
    label: "Pemberian ASI & MPASI Bergizi Harian",
    description:
      "ASI sesuai usia serta MPASI padat gizi dengan porsi protein hewani terjangkau setiap hari.",
  },
  {
    key: "checklistImunisasi",
    shortLabel: "Imunisasi",
    label: "Kelengkapan Imunisasi Dasar & Lanjutan",
    description:
      "Jadwal imunisasi balita tercatat di buku KIA dan dilengkapi sesuai usia.",
  },
  {
    key: "checklistSanitasiAir",
    shortLabel: "Sanitasi & Air",
    label: "Air Minum Matang & Jamban Sehat",
    description:
      "Keluarga memakai air minum yang direbus mendidih serta akses jamban dan pengelolaan limbah tertutup.",
  },
  {
    key: "checklistPhbs",
    shortLabel: "PHBS Keluarga",
    label: "PHBS & Cuci Tangan Pakai Sabun",
    description:
      "Cuci tangan pakai sabun sebelum menyiapkan makan dan memberi makan anak, serta lingkungan bebas asap rokok.",
  },
  {
    key: "checklistPosyandu",
    shortLabel: "Posyandu Rutin",
    label: "Kunjungan & Penimbangan Rutin di Posyandu",
    description:
      "Balita ditimbang berat dan diukur panjang/tinggi badan secara berkala di Posyandu setiap bulan.",
  },
];

export type FamilyPillarCompliance = {
  fulfilledPillars: number;
  totalPillars: 5;
  compliancePercent: number;
  complianceLabel: string;
};

export function calculateFamilyPillarCompliance(
  pillars: FamilyPillarsChecklist,
): FamilyPillarCompliance {
  const fulfilledPillars = familyPillarKeys.reduce(
    (acc, key) => (pillars[key] ? acc + 1 : acc),
    0,
  );
  const totalPillars = 5 as const;
  const compliancePercent = Math.round((fulfilledPillars / totalPillars) * 100);

  return {
    fulfilledPillars,
    totalPillars,
    compliancePercent,
    complianceLabel: `${fulfilledPillars}/${totalPillars} pilar terpenuhi`,
  };
}

export function splitActionSteps(actionSteps: string): string[] {
  return actionSteps
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((line) => line.length > 0);
}

export type FamilyGuideView = {
  id: string;
  title: string;
  category: FamilyGuideCategory;
  categoryLabel: string;
  targetAudience: string;
  summary: string;
  actionSteps: string;
  actionStepList: string[];
  createdBy: string;
  creatorName: string;
  creatorRole: UserRole;
  canManage: boolean;
  createdAtIso: string;
  updatedAtIso: string;
};

export type SelectableChildOption = {
  id: string;
  childCode: string;
  name: string;
  birthDate: string;
  gender: "male" | "female";
  ownerStudentId: string | null;
};

export type FamilyEmpowermentPlanView = {
  id: string;
  childId: string;
  childCode: string;
  childName: string;
  childBirthDate: string;
  childGender: "male" | "female";
  studentId: string;
  studentName: string;
  studentEmail: string;
  guardianName: string;
  checklistAsiMpasi: boolean;
  checklistImunisasi: boolean;
  checklistSanitasiAir: boolean;
  checklistPhbs: boolean;
  checklistPosyandu: boolean;
  fulfilledPillars: number;
  totalPillars: 5;
  compliancePercent: number;
  complianceLabel: string;
  actionPlan: string;
  familyCommitment: string;
  followUpDate: string | null;
  status: EmpowermentPlanStatus;
  statusLabel: string;
  canManage: boolean;
  createdAtIso: string;
  updatedAtIso: string;
};

export type PillarBreakdownItem = {
  key: FamilyPillarKey;
  shortLabel: string;
  label: string;
  fulfilledCount: number;
  totalPlans: number;
  percent: number;
};

export type FamilyEmpowermentSummaryStats = {
  totalGuides: number;
  totalPlans: number;
  plannedCount: number;
  inProgressCount: number;
  completedCount: number;
  averageFulfilledPillars: number;
  averageCompliancePercent: number;
  pillarBreakdown: PillarBreakdownItem[];
};

export function computeFamilyEmpowermentSummaryStats(
  totalGuides: number,
  plans: readonly FamilyEmpowermentPlanView[],
): FamilyEmpowermentSummaryStats {
  const totalPlans = plans.length;
  let plannedCount = 0;
  let inProgressCount = 0;
  let completedCount = 0;
  let sumFulfilled = 0;

  for (const plan of plans) {
    if (plan.status === "direncanakan") plannedCount += 1;
    if (plan.status === "berjalan") inProgressCount += 1;
    if (plan.status === "selesai") completedCount += 1;
    sumFulfilled += plan.fulfilledPillars;
  }

  const averageFulfilledPillars =
    totalPlans > 0 ? Math.round((sumFulfilled / totalPlans) * 10) / 10 : 0;
  const averageCompliancePercent =
    totalPlans > 0 ? Math.round((sumFulfilled / (totalPlans * 5)) * 100) : 0;

  const pillarBreakdown = familyPillarDefinitions.map((pillar) => {
    const fulfilledCount = plans.reduce(
      (acc, plan) => (plan[pillar.key] ? acc + 1 : acc),
      0,
    );
    const percent =
      totalPlans > 0 ? Math.round((fulfilledCount / totalPlans) * 100) : 0;

    return {
      key: pillar.key,
      shortLabel: pillar.shortLabel,
      label: pillar.label,
      fulfilledCount,
      totalPlans,
      percent,
    };
  });

  return {
    totalGuides,
    totalPlans,
    plannedCount,
    inProgressCount,
    completedCount,
    averageFulfilledPillars,
    averageCompliancePercent,
    pillarBreakdown,
  };
}
