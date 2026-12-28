import { Suspense } from "react";
import { DiscussionLoadingState } from "@/components/discussion/discussion-loading";
import { DiscussionWorkspace } from "@/components/discussion/discussion-workspace";
import { requireUserRole } from "@/lib/auth/current-user";
import { loadDiscussionWorkspace } from "@/lib/services/discussion-workspace";

type DiscussionRoomPageProps = {
  searchParams: Promise<{
    room?: string | string[];
  }>;
};

async function DiscussionRoomRoute({ searchParams }: DiscussionRoomPageProps) {
  const actor = await requireUserRole("admin", "dosen", "mahasiswa");
  const params = await searchParams;
  const requestedRoomId =
    typeof params.room === "string" ? params.room : undefined;
  const workspace = await loadDiscussionWorkspace(actor, requestedRoomId);

  return (
    <DiscussionWorkspace
      basePath="/discussion-room"
      currentUser={actor}
      initialMessages={workspace.initialMessages}
      initialRoomId={workspace.initialRoomId}
      initialRooms={workspace.rooms}
    />
  );
}

export default function DiscussionRoomPage({
  searchParams,
}: DiscussionRoomPageProps) {
  return (
    <Suspense fallback={<DiscussionLoadingState />}>
      <DiscussionRoomRoute searchParams={searchParams} />
    </Suspense>
  );
}
