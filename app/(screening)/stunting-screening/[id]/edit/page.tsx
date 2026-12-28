import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { ScreeningForm } from "@/components/screening/screening-form";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { ScreeningProvider } from "@/components/screening/screening-provider";
import { Card } from "@/components/ui/card";
import { requireUserRole } from "@/lib/auth/current-user";
import { loadScreeningFormWorkspace } from "@/lib/services/screening-workspace";

function ScreeningEditRouteLoading() {
  return (
    <Card className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      Memuat form pemeriksaan...
    </Card>
  );
}

async function ScreeningEditRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireUserRole("admin", "mahasiswa");
  const { id } = await params;
  const workspace = await loadScreeningFormWorkspace(actor, id);

  if (!workspace.targetScreeningId) {
    return <ScreeningNotFound />;
  }

  return (
    <ScreeningProvider initialData={workspace}>
      <ScreeningForm screeningId={workspace.targetScreeningId} />
    </ScreeningProvider>
  );
}

export default function ScreeningEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ScreeningEditRouteLoading />}>
      <ScreeningEditRoute params={params} />
    </Suspense>
  );
}
