import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { ScreeningOverview } from "@/components/screening/screening-overview";
import { ScreeningProvider } from "@/components/screening/screening-provider";
import { Card } from "@/components/ui/card";
import { requireUserRole } from "@/lib/auth/current-user";
import { loadScreeningOverviewWorkspace } from "@/lib/services/screening-workspace";

type StuntingScreeningPageProps = {
  searchParams: Promise<{
    created?: string | string[];
    deleted?: string | string[];
  }>;
};

function ScreeningOverviewLoading() {
  return (
    <Card
      aria-live="polite"
      className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted-foreground"
    >
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      Memuat daftar pemeriksaan dari basis data...
    </Card>
  );
}

export default function StuntingScreeningPage({
  searchParams,
}: StuntingScreeningPageProps) {
  return (
    <Suspense fallback={<ScreeningOverviewLoading />}>
      <ScreeningOverviewRoute searchParams={searchParams} />
    </Suspense>
  );
}

async function ScreeningOverviewRoute({
  searchParams,
}: StuntingScreeningPageProps) {
  const actor = await requireUserRole("admin", "mahasiswa");
  const [params, workspace] = await Promise.all([
    searchParams,
    loadScreeningOverviewWorkspace(actor),
  ]);
  const createdScreeningId =
    typeof params.created === "string" ? params.created : undefined;
  const deletedScreeningId =
    typeof params.deleted === "string" ? params.deleted : undefined;

  return (
    <ScreeningProvider initialData={workspace}>
      <ScreeningOverview
        createdScreeningId={createdScreeningId}
        deletedScreeningId={deletedScreeningId}
      />
    </ScreeningProvider>
  );
}
