import { Suspense } from "react";
import { DiscussionLoadingState } from "@/components/discussion/discussion-loading";
import { DiscussionWorkspace } from "@/components/discussion/discussion-workspace";
import { requireUserRole } from "@/lib/auth/current-user";
import { loadDiscussionWorkspace } from "@/lib/services/discussion-workspace";

type AdminDiscussionPageProps = {
  searchParams: Promise<{
    room?: string | string[];
  }>;
};

async function AdminDiscussionRoute({
  searchParams,
}: AdminDiscussionPageProps) {
  const actor = await requireUserRole("admin");
  const params = await searchParams;
  const requestedRoomId =
    typeof params.room === "string" ? params.room : undefined;
  const workspace = await loadDiscussionWorkspace(actor, requestedRoomId);

  return (
    <DiscussionWorkspace
      basePath="/discussion"
      currentUser={actor}
      initialMessages={workspace.initialMessages}
      initialRoomId={workspace.initialRoomId}
      initialRooms={workspace.rooms}
    />
  );
}

export default function AdminDiscussionPage({
  searchParams,
}: AdminDiscussionPageProps) {
  return (
    <Suspense fallback={<DiscussionLoadingState />}>
      <AdminDiscussionRoute searchParams={searchParams} />
    </Suspense>
  );
}
