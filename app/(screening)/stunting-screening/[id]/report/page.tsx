import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { AIConversationProvider } from "@/components/screening/ai-conversation-provider";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { ScreeningProvider } from "@/components/screening/screening-provider";
import { ScreeningReport } from "@/components/screening/screening-report";
import { Card } from "@/components/ui/card";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { loadScreeningDetailWorkspace } from "@/lib/services/screening-workspace";

function ReportRouteLoading() {
  return (
    <Card className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      Memuat laporan...
    </Card>
  );
}

async function ReportRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireCurrentUser();
  const { id } = await params;
  const workspace = await loadScreeningDetailWorkspace(actor, id);

  if (!workspace) {
    return <ScreeningNotFound />;
  }

  return (
    <ScreeningProvider initialData={workspace}>
      <AIConversationProvider initialSessions={workspace.aiSessions}>
        <ScreeningReport screeningId={workspace.targetScreeningId} />
      </AIConversationProvider>
    </ScreeningProvider>
  );
}

export default function ScreeningReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ReportRouteLoading />}>
      <ReportRoute params={params} />
    </Suspense>
  );
}
