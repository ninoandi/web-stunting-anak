import "server-only";

import { db } from "@/lib/db";
import type { MySqlDatabase } from "@/lib/repositories/mysql/shared";
import type {
  DiscussionMessageView,
  DiscussionRoomView,
} from "@/types/discussion";
import type { DemoUser } from "@/types/user";
import { createServices } from "./create-services";

export type DiscussionWorkspaceData = {
  rooms: DiscussionRoomView[];
  initialRoomId: string | null;
  initialMessages: DiscussionMessageView[];
};

export async function loadDiscussionWorkspace(
  actor: DemoUser,
  requestedRoomId?: string,
  database: MySqlDatabase = db,
): Promise<DiscussionWorkspaceData> {
  const services = createServices(database);
  const roomsPage = await services.discussions.listEnrichedRooms(
    actor.id,
    {},
    { limit: 100, offset: 0 },
  );
  const rooms = roomsPage.items;

  const matchedRequested =
    requestedRoomId && rooms.some((room) => room.id === requestedRoomId)
      ? requestedRoomId
      : null;
  const initialRoomId = matchedRequested ?? rooms[0]?.id ?? null;

  if (!initialRoomId) {
    return {
      rooms,
      initialRoomId: null,
      initialMessages: [],
    };
  }

  const messagesPage = await services.discussions.listEnrichedMessagesByRoom(
    actor.id,
    initialRoomId,
    { limit: 100, offset: 0 },
  );

  return {
    rooms,
    initialRoomId,
    initialMessages: messagesPage.items,
  };
}
