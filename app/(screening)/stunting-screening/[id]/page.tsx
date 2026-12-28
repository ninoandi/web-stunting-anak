import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { AIConversationProvider } from "@/components/screening/ai-conversation-provider";
import { ScreeningDetail } from "@/components/screening/screening-detail";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { ScreeningProvider } from "@/components/screening/screening-provider";
import { Card } from "@/components/ui/card";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { loadScreeningDetailWorkspace } from "@/lib/services/screening-workspace";

type ScreeningDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    updated?: string | string[];
  }>;
};

function ScreeningRouteLoading() {
  return (
    <Card className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      Memuat detail pemeriksaan...
    </Card>
  );
}

async function ScreeningDetailRoute({
  params,
  searchParams,
}: ScreeningDetailPageProps) {
  const actor = await requireCurrentUser();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const workspace = await loadScreeningDetailWorkspace(actor, id);

  if (!workspace) {
    return <ScreeningNotFound />;
  }

  const showUpdatedNotice = query.updated === "1";

  return (
    <ScreeningProvider initialData={workspace}>
      <AIConversationProvider initialSessions={workspace.aiSessions}>
        <ScreeningDetail
          screeningId={workspace.targetScreeningId}
          showUpdatedNotice={showUpdatedNotice}
        />
      </AIConversationProvider>
    </ScreeningProvider>
  );
}

export default function ScreeningDetailPage({
  params,
  searchParams,
}: ScreeningDetailPageProps) {
  return (
    <Suspense fallback={<ScreeningRouteLoading />}>
      <ScreeningDetailRoute params={params} searchParams={searchParams} />
    </Suspense>
  );
}
