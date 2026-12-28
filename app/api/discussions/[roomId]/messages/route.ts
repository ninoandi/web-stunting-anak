import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/services/errors";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ roomId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      { message: "Autentikasi diperlukan untuk membaca pesan diskusi." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { roomId } = await context.params;
  const services = createServices();

  try {
    const [room, messagePage] = await Promise.all([
      services.discussions.getEnrichedRoomById(user.id, roomId),
      services.discussions.listEnrichedMessagesByRoom(user.id, roomId, {
        limit: 100,
        offset: 0,
      }),
    ]);

    return Response.json(
      {
        room,
        messages: messagePage.items,
        total: messagePage.total,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Response.json(
        { message: "Ruang diskusi tidak ditemukan." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    if (error instanceof ForbiddenError) {
      return Response.json(
        { message: error.message },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    throw error;
  }
}
