import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { ScreeningForm } from "@/components/screening/screening-form";
import { ScreeningProvider } from "@/components/screening/screening-provider";
import { Card } from "@/components/ui/card";
import { requireUserRole } from "@/lib/auth/current-user";
import { loadScreeningFormWorkspace } from "@/lib/services/screening-workspace";

type NewScreeningPageProps = {
  searchParams: Promise<{
    childId?: string | string[];
  }>;
};

function NewScreeningLoading() {
  return (
    <Card
      aria-live="polite"
      className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted-foreground"
    >
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      Memuat formulir pemeriksaan...
    </Card>
  );
}

async function NewScreeningRoute({ searchParams }: NewScreeningPageProps) {
  const actor = await requireUserRole("admin", "mahasiswa");
  const [params, workspace] = await Promise.all([
    searchParams,
    loadScreeningFormWorkspace(actor),
  ]);
  const preselectedChildId =
    typeof params.childId === "string" ? params.childId : undefined;

  return (
    <ScreeningProvider initialData={workspace}>
      <ScreeningForm initialSelectedChildId={preselectedChildId} />
    </ScreeningProvider>
  );
}

export default function NewScreeningPage({
  searchParams,
}: NewScreeningPageProps) {
  return (
    <Suspense fallback={<NewScreeningLoading />}>
      <NewScreeningRoute searchParams={searchParams} />
    </Suspense>
  );
}
