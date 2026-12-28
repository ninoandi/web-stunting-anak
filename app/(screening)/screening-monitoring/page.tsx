import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { ScreeningOverview } from "@/components/screening/screening-overview";
import { ScreeningProvider } from "@/components/screening/screening-provider";
import { Card } from "@/components/ui/card";
import { requireUserRole } from "@/lib/auth/current-user";
import { loadScreeningOverviewWorkspace } from "@/lib/services/screening-workspace";

type ScreeningMonitoringPageProps = {
  searchParams: Promise<{
    deleted?: string | string[];
  }>;
};

function ScreeningMonitoringLoading() {
  return (
    <Card
      aria-live="polite"
      className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted-foreground"
    >
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      Memuat data monitoring pemeriksaan...
    </Card>
  );
}

async function ScreeningMonitoringRoute({
  searchParams,
}: ScreeningMonitoringPageProps) {
  const actor = await requireUserRole("dosen", "admin");
  const [params, workspace] = await Promise.all([
    searchParams,
    loadScreeningOverviewWorkspace(actor),
  ]);
  const deletedScreeningId =
    typeof params.deleted === "string" ? params.deleted : undefined;

  return (
    <ScreeningProvider initialData={workspace}>
      <ScreeningOverview
        deletedScreeningId={deletedScreeningId}
        mode="monitoring"
      />
    </ScreeningProvider>
  );
}

export default function ScreeningMonitoringPage({
  searchParams,
}: ScreeningMonitoringPageProps) {
  return (
    <Suspense fallback={<ScreeningMonitoringLoading />}>
      <ScreeningMonitoringRoute searchParams={searchParams} />
    </Suspense>
  );
}
