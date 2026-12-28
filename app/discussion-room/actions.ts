"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser, requireUserRole } from "@/lib/auth/current-user";
import { createServices } from "@/lib/services/create-services";
import { ServiceError } from "@/lib/services/errors";
import type {
  DiscussionMessageType,
  DiscussionMessageView,
  DiscussionRoomView,
  DiscussionTopic,
} from "@/types/discussion";

type ActionFailure = {
  ok: false;
  message: string;
};

export type DiscussionRoomMutationResult =
  | {
      ok: true;
      message: string;
      room: DiscussionRoomView;
    }
  | ActionFailure;

export type DeleteDiscussionRoomResult =
  | {
      ok: true;
      message: string;
      deletedRoomId: string;
    }
  | ActionFailure;

export type SendDiscussionMessageResult =
  | {
      ok: true;
      sentMessage: DiscussionMessageView;
      room: DiscussionRoomView;
    }
  | ActionFailure;

export type DeleteDiscussionMessageResult =
  | {
      ok: true;
      message: string;
      deletedMessageId: string;
      room: DiscussionRoomView;
    }
  | ActionFailure;

function formatActionError(
  error: unknown,
  fallbackMessage: string,
): ActionFailure {
  if (error instanceof ServiceError) {
    return {
      ok: false,
      message: error.message,
    };
  }

  console.error(fallbackMessage, error);
  return {
    ok: false,
    message: fallbackMessage,
  };
}

function revalidateDiscussionRoutes() {
  revalidatePath("/discussion-room");
  revalidatePath("/discussion");
}

export async function createDiscussionRoomAction(input: {
  title: string;
  description: string;
  topic: DiscussionTopic;
}): Promise<DiscussionRoomMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    const created = await services.discussions.createRoom(actor.id, {
      title: input.title,
      description: input.description,
      topic: input.topic,
    });
    const room = await services.discussions.getEnrichedRoomById(
      actor.id,
      created.id,
    );

    revalidateDiscussionRoutes();

    return {
      ok: true,
      message: `Ruang diskusi "${room.title}" berhasil dibuat.`,
      room,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat membuat ruang diskusi baru.",
    );
  }
}

export async function updateDiscussionRoomAction(input: {
  roomId: string;
  title: string;
  description: string;
  topic: DiscussionTopic;
}): Promise<DiscussionRoomMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.discussions.updateRoom(actor.id, input.roomId, {
      title: input.title,
      description: input.description,
      topic: input.topic,
    });
    const room = await services.discussions.getEnrichedRoomById(
      actor.id,
      input.roomId,
    );

    revalidateDiscussionRoutes();

    return {
      ok: true,
      message: "Informasi ruang diskusi berhasil diperbarui.",
      room,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat memperbarui ruang diskusi.",
    );
  }
}

export async function toggleDiscussionRoomLockAction(input: {
  roomId: string;
  isLocked: boolean;
}): Promise<DiscussionRoomMutationResult> {
  const actor = await requireUserRole(["admin", "dosen"]);
  const services = createServices();

  try {
    await services.discussions.setRoomLocked(
      actor.id,
      input.roomId,
      input.isLocked,
    );
    const room = await services.discussions.getEnrichedRoomById(
      actor.id,
      input.roomId,
    );

    revalidateDiscussionRoutes();

    return {
      ok: true,
      message: input.isLocked
        ? "Ruang diskusi telah dikunci."
        : "Kunci ruang diskusi telah dibuka.",
      room,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat mengubah status kunci ruang diskusi.",
    );
  }
}

export async function deleteDiscussionRoomAction(input: {
  roomId: string;
}): Promise<DeleteDiscussionRoomResult> {
  const actor = await requireUserRole(["admin", "dosen"]);

  try {
    await createServices().discussions.deleteRoom(actor.id, input.roomId);

    revalidateDiscussionRoutes();

    return {
      ok: true,
      message: "Ruang diskusi berhasil dihapus.",
      deletedRoomId: input.roomId,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus ruang diskusi.",
    );
  }
}

export async function sendDiscussionMessageAction(input: {
  roomId: string;
  messageType: DiscussionMessageType;
  content: string;
}): Promise<SendDiscussionMessageResult> {
  const actor = await requireCurrentUser();
  const services = createServices();

  try {
    const sentMessage = await services.discussions.sendMessage(
      actor.id,
      input.roomId,
      {
        messageType: input.messageType,
        content: input.content,
      },
    );
    const room = await services.discussions.getEnrichedRoomById(
      actor.id,
      input.roomId,
    );

    revalidateDiscussionRoutes();

    return {
      ok: true,
      sentMessage,
      room,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat mengirim pesan diskusi.",
    );
  }
}

export async function deleteDiscussionMessageAction(input: {
  messageId: string;
  roomId: string;
}): Promise<DeleteDiscussionMessageResult> {
  const actor = await requireCurrentUser();
  const services = createServices();

  try {
    await services.discussions.deleteMessage(actor.id, input.messageId);
    const room = await services.discussions.getEnrichedRoomById(
      actor.id,
      input.roomId,
    );

    revalidateDiscussionRoutes();

    return {
      ok: true,
      message: "Pesan diskusi berhasil dihapus.",
      deletedMessageId: input.messageId,
      room,
    };
  } catch (error) {
    return formatActionError(
      error,
      "Terjadi kendala saat menghapus pesan diskusi.",
    );
  }
}
