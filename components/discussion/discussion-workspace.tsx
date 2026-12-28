"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Lock,
  LockOpen,
  MessageCircle,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  createDiscussionRoomAction,
  deleteDiscussionMessageAction,
  deleteDiscussionRoomAction,
  sendDiscussionMessageAction,
  toggleDiscussionRoomLockAction,
  updateDiscussionRoomAction,
} from "@/app/discussion-room/actions";
import { DiscussionRoomModal } from "@/components/discussion/discussion-room-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import {
  discussionMessageTypeLabels,
  discussionMessageTypes,
  discussionTopicLabels,
  discussionTopics,
  type DiscussionMessageType,
  type DiscussionMessageView,
  type DiscussionRoomView,
  type DiscussionTopic,
} from "@/types/discussion";
import type { DemoUser, UserRole } from "@/types/user";

const POLL_INTERVAL_MS = 5000;
const MAX_MESSAGE_LENGTH = 4000;

type DiscussionWorkspaceProps = {
  basePath: "/discussion-room" | "/discussion";
  currentUser: DemoUser;
  initialMessages: DiscussionMessageView[];
  initialRoomId: string | null;
  initialRooms: DiscussionRoomView[];
};

type RoomModalState =
  | { kind: "closed"; nonce: number }
  | { kind: "create"; nonce: number }
  | { kind: "edit"; room: DiscussionRoomView; nonce: number };

const messageTypeDescriptions: Record<DiscussionMessageType, string> = {
  diskusi: "Tanya jawab, klarifikasi konsep, atau tanggapan akademik umum.",
  refleksi_kritis:
    "Refleksi kritis terhadap faktor pertumbuhan, konteks keluarga, atau temuan studi.",
  evaluasi_survei:
    "Catatan evaluasi pengalaman wawancara, pengukuran antropometri, dan kendala lapangan.",
};

function getTopicBadgeTone(
  topic: DiscussionTopic,
): "primary" | "secondary" | "success" | "neutral" {
  switch (topic) {
    case "analisis_stunting":
      return "primary";
    case "evaluasi_survei":
      return "secondary";
    case "refleksi_kritis":
      return "success";
    default:
      return "neutral";
  }
}

function getRoleBadgeTone(role: UserRole): "primary" | "secondary" | "success" {
  if (role === "admin") return "primary";
  if (role === "dosen") return "secondary";
  return "success";
}

function getMessageTypeTone(
  messageType: DiscussionMessageType,
): "primary" | "secondary" | "neutral" {
  if (messageType === "refleksi_kritis") return "primary";
  if (messageType === "evaluasi_survei") return "secondary";
  return "neutral";
}

function formatShortTime(isoString: string | null): string {
  if (!isoString) return "Belum ada pesan";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatFullDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function DiscussionWorkspace({
  basePath,
  currentUser,
  initialMessages,
  initialRoomId,
  initialRooms,
}: DiscussionWorkspaceProps) {
  const router = useRouter();
  const isModerator =
    currentUser.role === "admin" || currentUser.role === "dosen";

  const [prevInitialRooms, setPrevInitialRooms] = useState(initialRooms);
  const [rooms, setRooms] = useState<DiscussionRoomView[]>(initialRooms);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(
    initialRoomId,
  );
  const [messagesByRoom, setMessagesByRoom] = useState<
    Record<string, DiscussionMessageView[]>
  >(() =>
    initialRoomId ? { [initialRoomId]: initialMessages } : {},
  );

  if (prevInitialRooms !== initialRooms) {
    setPrevInitialRooms(initialRooms);
    setRooms(initialRooms);
    if (
      activeRoomId &&
      !initialRooms.some((room) => room.id === activeRoomId)
    ) {
      setActiveRoomId(initialRooms[0]?.id ?? null);
    } else if (!activeRoomId && initialRooms[0]) {
      setActiveRoomId(initialRooms[0].id);
    }
    if (initialRoomId) {
      setMessagesByRoom((current) => ({
        ...current,
        [initialRoomId]: initialMessages,
      }));
    }
  }

  const [mobilePane, setMobilePane] = useState<"rooms" | "chat">("rooms");
  const [searchQuery, setSearchQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<"" | DiscussionTopic>("");
  const [messageType, setMessageType] =
    useState<DiscussionMessageType>("diskusi");
  const [draftContent, setDraftContent] = useState("");
  const [isLoadingRoomMessages, setIsLoadingRoomMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isTogglingLock, setIsTogglingLock] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(
    null,
  );
  const [roomToDelete, setRoomToDelete] = useState<DiscussionRoomView | null>(
    null,
  );
  const [isDeletingRoom, setIsDeletingRoom] = useState(false);
  const [deleteRoomError, setDeleteRoomError] = useState("");
  const [roomModal, setRoomModal] = useState<RoomModalState>({
    kind: "closed",
    nonce: 0,
  });
  const [composerError, setComposerError] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const bottomAnchorRef = useRef<HTMLDivElement>(null);

  const filteredRooms = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase("id-ID");
    return rooms.filter((room) => {
      if (topicFilter && room.topic !== topicFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = [
        room.title,
        room.description,
        room.creatorName,
        discussionTopicLabels[room.topic],
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID");
      return haystack.includes(normalizedQuery);
    });
  }, [rooms, searchQuery, topicFilter]);

  const activeRoom =
    rooms.find((room) => room.id === activeRoomId) ?? null;
  const activeMessages = useMemo(
    () => (activeRoomId ? (messagesByRoom[activeRoomId] ?? []) : []),
    [activeRoomId, messagesByRoom],
  );
  const lastMessageId =
    activeMessages.length > 0
      ? (activeMessages[activeMessages.length - 1]?.id ?? null)
      : null;

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [activeRoomId, lastMessageId]);

  useEffect(() => {
    if (!activeRoomId) {
      return;
    }

    let cancelled = false;
    let activeController: AbortController | null = null;

    async function pollRoomMessages() {
      if (
        cancelled ||
        !activeRoomId ||
        (typeof document !== "undefined" &&
          document.visibilityState === "hidden")
      ) {
        return;
      }

      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const response = await fetch(
          `/api/discussions/${encodeURIComponent(activeRoomId)}/messages`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (cancelled) return;

        if (response.status === 404) {
          setRooms((current) => {
            const remaining = current.filter(
              (room) => room.id !== activeRoomId,
            );
            setActiveRoomId(remaining[0]?.id ?? null);
            return remaining;
          });
          setIsLoadingRoomMessages(false);
          return;
        }

        if (!response.ok) {
          setIsLoadingRoomMessages(false);
          return;
        }

        const payload = (await response.json()) as {
          room: DiscussionRoomView;
          messages: DiscussionMessageView[];
        };
        if (cancelled) return;

        setMessagesByRoom((current) => ({
          ...current,
          [activeRoomId]: payload.messages,
        }));
        setRooms((current) =>
          current.map((room) =>
            room.id === payload.room.id ? payload.room : room,
          ),
        );
        setIsLoadingRoomMessages(false);
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === "AbortError"
        ) {
          return;
        }
        if (!cancelled) {
          setIsLoadingRoomMessages(false);
        }
      }
    }

    void pollRoomMessages();
    const timer = window.setInterval(() => {
      void pollRoomMessages();
    }, POLL_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void pollRoomMessages();
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      activeController?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeRoomId]);

  function handleSelectRoom(roomId: string) {
    setComposerError("");
    if (!messagesByRoom[roomId]) {
      setIsLoadingRoomMessages(true);
    }
    setActiveRoomId(roomId);
    setMobilePane("chat");
  }

  async function handleToggleLock() {
    if (!activeRoom || !isModerator || isTogglingLock) return;
    setIsTogglingLock(true);
    setComposerError("");

    try {
      const result = await toggleDiscussionRoomLockAction({
        roomId: activeRoom.id,
        isLocked: !activeRoom.isLocked,
      });
      if (!result.ok) {
        setComposerError(result.message);
        return;
      }

      setRooms((current) =>
        current.map((room) =>
          room.id === result.room.id ? result.room : room,
        ),
      );
      setFeedbackMessage(result.message);
      router.refresh();
    } finally {
      setIsTogglingLock(false);
    }
  }

  async function handleDeleteRoom() {
    if (!roomToDelete || !isModerator || isDeletingRoom) return;
    setDeleteRoomError("");
    setIsDeletingRoom(true);

    try {
      const result = await deleteDiscussionRoomAction({
        roomId: roomToDelete.id,
      });
      if (!result.ok) {
        setDeleteRoomError(result.message);
        setIsDeletingRoom(false);
        return;
      }

      const deletedId = result.deletedRoomId;
      const nextRooms = rooms.filter((room) => room.id !== deletedId);
      setRooms(nextRooms);
      if (activeRoomId === deletedId) {
        const fallbackId = nextRooms[0]?.id ?? null;
        if (fallbackId && !messagesByRoom[fallbackId]) {
          setIsLoadingRoomMessages(true);
        }
        setActiveRoomId(fallbackId);
        setMobilePane("rooms");
      }
      setRoomToDelete(null);
      setIsDeletingRoom(false);
      setFeedbackMessage(result.message);
      router.refresh();
    } catch {
      setDeleteRoomError(
        "Terjadi kendala saat menghapus ruang diskusi. Silakan coba kembali.",
      );
      setIsDeletingRoom(false);
    }
  }

  async function handleSendMessage() {
    if (!activeRoom || activeRoom.isLocked || isSending) return;
    const trimmed = draftContent.trim();
    if (!trimmed) {
      setComposerError("Tulis isi pesan terlebih dahulu sebelum mengirim.");
      return;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setComposerError(
        `Isi pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`,
      );
      return;
    }

    setComposerError("");
    setIsSending(true);

    try {
      const result = await sendDiscussionMessageAction({
        roomId: activeRoom.id,
        messageType,
        content: trimmed,
      });
      if (!result.ok) {
        setComposerError(result.message);
        return;
      }

      setDraftContent("");
      setMessagesByRoom((current) => {
        const existing = current[activeRoom.id] ?? [];
        const alreadyPresent = existing.some(
          (item) => item.id === result.sentMessage.id,
        );
        return {
          ...current,
          [activeRoom.id]: alreadyPresent
            ? existing
            : [...existing, result.sentMessage],
        };
      });
      setRooms((current) =>
        [
          result.room,
          ...current.filter((room) => room.id !== result.room.id),
        ],
      );
    } catch {
      setComposerError(
        "Gagal mengirim pesan diskusi. Periksa koneksi lalu coba kembali.",
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleSendMessage();
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void handleSendMessage();
    }
  }

  async function handleDeleteMessage(messageId: string) {
    if (!activeRoom || deletingMessageId) return;
    setDeletingMessageId(messageId);
    setComposerError("");

    try {
      const result = await deleteDiscussionMessageAction({
        messageId,
        roomId: activeRoom.id,
      });
      if (!result.ok) {
        setComposerError(result.message);
        return;
      }

      setMessagesByRoom((current) => ({
        ...current,
        [activeRoom.id]: (current[activeRoom.id] ?? []).filter(
          (item) => item.id !== result.deletedMessageId,
        ),
      }));
      setRooms((current) =>
        current.map((room) =>
          room.id === result.room.id ? result.room : room,
        ),
      );
    } finally {
      setDeletingMessageId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        action={
          isModerator ? (
            <Button
              onClick={() =>
                setRoomModal((prev) => ({
                  kind: "create",
                  nonce: prev.nonce + 1,
                }))
              }
            >
              <MessageSquarePlus aria-hidden="true" className="size-4" />
              Buat Ruang Diskusi
            </Button>
          ) : undefined
        }
        description="Ruang kolaborasi akademik mahasiswa, dosen, dan admin untuk diskusi analisis pertumbuhan anak, refleksi kritis, dan evaluasi pasca survei masyarakat."
        eyebrow="Critical Reflection & Discussion"
        title={
          basePath === "/discussion"
            ? "Moderasi & Ruang Diskusi"
            : "Discussion Room"
        }
      />

      {feedbackMessage ? (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          <span className="inline-flex items-center gap-2.5 font-medium">
            <CheckCircle2
              aria-hidden="true"
              className="size-5 shrink-0 text-emerald-700"
            />
            {feedbackMessage}
          </span>
          <button
            aria-label="Tutup pemberitahuan"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => setFeedbackMessage("")}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="grid min-w-0 gap-4 lg:grid-cols-[350px_minmax(0,1fr)]">
        <Card
          aria-label="Daftar ruang diskusi"
          className={`flex min-w-0 flex-col gap-4 p-4 sm:p-5 ${
            mobilePane === "chat" && activeRoom ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Grup Diskusi ({filteredRooms.length})
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Pilih ruang untuk membaca atau mengirim tanggapan.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
              <RefreshCw aria-hidden="true" className="size-3" />
              Sinkron 5 dtk
            </span>
          </div>

          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-neutral"
            />
            <Input
              aria-label="Cari ruang diskusi"
              className="pl-10 pr-9"
              onChange={(event) => setSearchQuery(event.currentTarget.value)}
              placeholder="Cari judul atau topik grup..."
              value={searchQuery}
            />
            {searchQuery ? (
              <button
                aria-label="Bersihkan pencarian ruang diskusi"
                className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-lg text-neutral hover:bg-muted-background focus-visible:outline-2 focus-visible:outline-primary"
                onClick={() => setSearchQuery("")}
                type="button"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>

          <div
            aria-label="Filter topik ruang diskusi"
            className="flex flex-wrap gap-1.5"
            role="group"
          >
            <button
              aria-pressed={topicFilter === ""}
              className={`min-h-9 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                topicFilter === ""
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-muted-background"
              }`}
              onClick={() => setTopicFilter("")}
              type="button"
            >
              Semua
            </button>
            {discussionTopics.map((topic) => {
              const isSelected = topicFilter === topic;
              return (
                <button
                  aria-pressed={isSelected}
                  className={`min-h-9 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground hover:bg-muted-background"
                  }`}
                  key={topic}
                  onClick={() => setTopicFilter(topic)}
                  type="button"
                >
                  {discussionTopicLabels[topic]}
                </button>
              );
            })}
          </div>

          <div className="flex max-h-[62vh] flex-col gap-2.5 overflow-y-auto pr-1">
            {filteredRooms.length > 0 ? (
              filteredRooms.map((room) => {
                const isSelected = room.id === activeRoom?.id;
                return (
                  <button
                    aria-current={isSelected ? "true" : undefined}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                      isSelected
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-card hover:bg-muted-background/60"
                    }`}
                    key={room.id}
                    onClick={() => handleSelectRoom(room.id)}
                    type="button"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={getTopicBadgeTone(room.topic)}>
                        {discussionTopicLabels[room.topic]}
                      </Badge>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {room.isLocked ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
                            title="Ruang diskusi terkunci"
                          >
                            <Lock aria-hidden="true" className="size-3" />
                            Terkunci
                          </span>
                        ) : null}
                        <span className="rounded-full bg-muted-background px-2 py-0.5 font-semibold text-foreground">
                          {room.messageCount} pesan
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-2 font-heading text-sm font-bold text-foreground">
                      {room.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {room.lastMessagePreview ?? room.description}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                      <span className="truncate">Oleh {room.creatorName}</span>
                      <span className="shrink-0">
                        {formatShortTime(
                          room.lastMessageAtIso ?? room.updatedAtIso,
                        )}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center">
                <MessageCircle
                  aria-hidden="true"
                  className="mx-auto size-8 text-neutral"
                />
                <p className="mt-3 text-sm font-semibold text-foreground">
                  {rooms.length === 0
                    ? "Belum ada ruang diskusi"
                    : "Ruang diskusi tidak ditemukan"}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {rooms.length === 0
                    ? isModerator
                      ? "Buat ruang diskusi pertama untuk memulai kolaborasi akademik."
                      : "Pengajar belum membuka ruang diskusi saat ini."
                    : "Tidak ada grup yang sesuai dengan kata kunci atau filter topik."}
                </p>
                {searchQuery || topicFilter ? (
                  <Button
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery("");
                      setTopicFilter("");
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Reset Filter
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        </Card>

        <Card
          aria-label="Panel percakapan ruang diskusi"
          className={`flex min-w-0 flex-col gap-4 p-4 sm:p-6 ${
            mobilePane === "rooms" ? "hidden lg:flex" : "flex"
          }`}
        >
          {activeRoom ? (
            <>
              <header className="space-y-3 border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      className="lg:hidden"
                      onClick={() => setMobilePane("rooms")}
                      size="sm"
                      variant="outline"
                    >
                      <ArrowLeft aria-hidden="true" className="size-4" />
                      Daftar Grup
                    </Button>
                    <Badge tone={getTopicBadgeTone(activeRoom.topic)}>
                      {discussionTopicLabels[activeRoom.topic]}
                    </Badge>
                    <Badge tone={activeRoom.isLocked ? "neutral" : "success"}>
                      {activeRoom.isLocked ? (
                        <span className="inline-flex items-center gap-1">
                          <Lock aria-hidden="true" className="size-3" />
                          Diskusi Terkunci
                        </span>
                      ) : (
                        "Diskusi Terbuka"
                      )}
                    </Badge>
                  </div>

                  {isModerator ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        onClick={() =>
                          setRoomModal((prev) => ({
                            kind: "edit",
                            room: activeRoom,
                            nonce: prev.nonce + 1,
                          }))
                        }
                        size="sm"
                        variant="outline"
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        disabled={isTogglingLock}
                        onClick={() => void handleToggleLock()}
                        size="sm"
                        variant="outline"
                      >
                        {isTogglingLock ? (
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                          />
                        ) : activeRoom.isLocked ? (
                          <LockOpen aria-hidden="true" className="size-3.5" />
                        ) : (
                          <Lock aria-hidden="true" className="size-3.5" />
                        )}
                        {activeRoom.isLocked ? "Buka Kunci" : "Kunci Diskusi"}
                      </Button>
                      <Button
                        className="border-rose-200 text-rose-700 hover:bg-rose-50"
                        onClick={() => {
                          setDeleteRoomError("");
                          setRoomToDelete(activeRoom);
                        }}
                        size="sm"
                        variant="outline"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                        Hapus Grup
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div>
                  <h2 className="font-heading text-lg font-bold text-foreground sm:text-xl">
                    {activeRoom.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {activeRoom.description}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Dibuat oleh{" "}
                    <span className="font-semibold text-foreground">
                      {activeRoom.creatorName}
                    </span>{" "}
                    · {activeRoom.messageCount} pesan tercatat
                  </p>
                </div>
              </header>

              <div
                aria-label="Daftar pesan diskusi"
                aria-live="polite"
                className="flex min-h-[320px] max-h-[56vh] min-w-0 flex-col gap-4 overflow-y-auto overscroll-contain px-1 py-2"
                role="log"
              >
                {isLoadingRoomMessages && activeMessages.length === 0 ? (
                  <div className="m-auto flex items-center gap-3 py-12 text-sm text-muted-foreground">
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-5 animate-spin text-primary"
                    />
                    Memuat percakapan ruang diskusi...
                  </div>
                ) : activeMessages.length > 0 ? (
                  activeMessages.map((message) => {
                    const isOwnMessage = message.senderId === currentUser.id;
                    const canDelete = isOwnMessage || isModerator;
                    const isDeletingThis = deletingMessageId === message.id;

                    return (
                      <article
                        className={`flex min-w-0 gap-3 ${
                          isOwnMessage ? "flex-row-reverse" : ""
                        }`}
                        key={message.id}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            message.senderRole === "admin"
                              ? "bg-primary/15 text-primary"
                              : message.senderRole === "dosen"
                                ? "bg-secondary/15 text-secondary"
                                : "bg-tertiary/15 text-teal-900"
                          }`}
                        >
                          {message.senderInitials}
                        </span>

                        <div
                          className={`flex min-w-0 max-w-[90%] flex-col sm:max-w-[82%] ${
                            isOwnMessage ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`mb-1.5 flex flex-wrap items-center gap-1.5 ${
                              isOwnMessage ? "justify-end" : "justify-start"
                            }`}
                          >
                            <span className="text-xs font-bold text-foreground">
                              {isOwnMessage
                                ? `${message.senderName} (Anda)`
                                : message.senderName}
                            </span>
                            <Badge tone={getRoleBadgeTone(message.senderRole)}>
                              {message.senderRoleLabel}
                            </Badge>
                            <Badge
                              tone={getMessageTypeTone(message.messageType)}
                            >
                              {discussionMessageTypeLabels[message.messageType]}
                            </Badge>
                            <time
                              className="text-[11px] text-muted-foreground"
                              dateTime={message.createdAtIso}
                              title={formatFullDateTime(message.createdAtIso)}
                            >
                              {formatShortTime(message.createdAtIso)}
                            </time>
                          </div>

                          <div
                            className={`group relative max-w-full rounded-2xl border px-4 py-3 text-sm leading-6 ${
                              isOwnMessage
                                ? "rounded-tr-md border-primary/30 bg-primary/10 text-foreground"
                                : "rounded-tl-md border-border bg-muted-background/55 text-foreground"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {message.content}
                            </p>

                            {canDelete ? (
                              <div className="mt-2 flex justify-end border-t border-border/60 pt-1.5">
                                <button
                                  aria-label={`Hapus pesan dari ${message.senderName}`}
                                  className="inline-flex min-h-7 items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100/70 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
                                  disabled={Boolean(deletingMessageId)}
                                  onClick={() =>
                                    void handleDeleteMessage(message.id)
                                  }
                                  type="button"
                                >
                                  {isDeletingThis ? (
                                    <LoaderCircle
                                      aria-hidden="true"
                                      className="size-3.5 animate-spin"
                                    />
                                  ) : (
                                    <Trash2
                                      aria-hidden="true"
                                      className="size-3.5"
                                    />
                                  )}
                                  Hapus
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <div className="m-auto max-w-md py-12 text-center">
                    <MessageCircle
                      aria-hidden="true"
                      className="mx-auto size-9 text-primary"
                    />
                    <h3 className="mt-3 font-heading text-base font-bold text-foreground">
                      Belum ada pesan di ruang ini
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                      Mulai diskusi pertama dengan memilih jenis pesan di bawah
                      ini untuk berbagi analisis, refleksi kritis, atau evaluasi
                      survei lapangan.
                    </p>
                  </div>
                )}
                <div ref={bottomAnchorRef} />
              </div>

              {composerError ? (
                <p
                  aria-live="assertive"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
                  role="alert"
                >
                  {composerError}
                </p>
              ) : null}

              {activeRoom.isLocked ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Lock
                      aria-hidden="true"
                      className="mt-0.5 size-5 shrink-0 text-amber-800"
                    />
                    <div>
                      <p className="text-sm font-semibold text-amber-950">
                        Ruang diskusi sedang dikunci
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-amber-900">
                        Pesan yang sudah ada tetap dapat dibaca, tetapi
                        pengiriman pesan baru dinonaktifkan sementara.
                      </p>
                    </div>
                  </div>
                  {isModerator ? (
                    <Button
                      disabled={isTogglingLock}
                      onClick={() => void handleToggleLock()}
                      size="sm"
                      variant="outline"
                    >
                      {isTogglingLock ? (
                        <LoaderCircle
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <LockOpen aria-hidden="true" className="size-4" />
                      )}
                      Buka Kunci Diskusi
                    </Button>
                  ) : null}
                </div>
              ) : (
                <form
                  className="space-y-3 border-t border-border pt-4"
                  noValidate
                  onSubmit={handleFormSubmit}
                >
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-foreground">
                      Jenis pesan
                    </span>
                    <div
                      aria-label="Pilih jenis pesan diskusi"
                      className="flex flex-wrap gap-2"
                      role="group"
                    >
                      {discussionMessageTypes.map((type) => {
                        const isSelected = messageType === type;
                        return (
                          <button
                            aria-pressed={isSelected}
                            className={`min-h-9 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                              isSelected
                                ? "bg-primary text-primary-foreground"
                                : "border border-border bg-card text-foreground hover:bg-muted-background"
                            }`}
                            disabled={isSending}
                            key={type}
                            onClick={() => setMessageType(type)}
                            type="button"
                          >
                            {discussionMessageTypeLabels[type]}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {messageTypeDescriptions[messageType]}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      className="sr-only"
                      htmlFor="discussion-message-input"
                    >
                      Tulis pesan diskusi
                    </label>
                    <div className="flex min-w-0 items-end gap-2.5">
                      <textarea
                        className="min-h-20 max-h-44 min-w-0 flex-1 resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background"
                        disabled={isSending}
                        id="discussion-message-input"
                        maxLength={MAX_MESSAGE_LENGTH}
                        onChange={(event) => {
                          setDraftContent(event.currentTarget.value);
                          if (composerError) {
                            setComposerError("");
                          }
                        }}
                        onKeyDown={handleComposerKeyDown}
                        placeholder={`Tulis ${discussionMessageTypeLabels[messageType].toLocaleLowerCase("id-ID")} Anda di ruang ini (gunakan kode anonim anak bila merujuk data survei)...`}
                        rows={3}
                        value={draftContent}
                      />
                      <Button
                        aria-label="Kirim pesan diskusi"
                        className="min-h-12 shrink-0 px-4"
                        disabled={isSending || !draftContent.trim()}
                        type="submit"
                      >
                        {isSending ? (
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-4 animate-spin"
                          />
                        ) : (
                          <Send aria-hidden="true" className="size-4" />
                        )}
                        <span className="hidden sm:inline">Kirim</span>
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        Enter untuk mengirim · Shift+Enter untuk baris baru
                      </span>
                      <span>
                        {draftContent.trim().length}/{MAX_MESSAGE_LENGTH}{" "}
                        karakter
                      </span>
                    </div>
                  </div>
                </form>
              )}
            </>
          ) : (
            <div className="m-auto max-w-md py-16 text-center">
              <MessageCircle
                aria-hidden="true"
                className="mx-auto size-10 text-neutral"
              />
              <h2 className="mt-4 font-heading text-lg font-bold text-foreground">
                Pilih ruang diskusi
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {rooms.length === 0
                  ? isModerator
                    ? "Belum ada ruang diskusi di basis data. Klik tombol Buat Ruang Diskusi di kanan atas untuk membuat grup pertama."
                    : "Belum ada ruang diskusi yang tersedia saat ini."
                  : "Pilih salah satu grup di panel sebelah kiri untuk membaca dan mengikuti percakapan."}
              </p>
            </div>
          )}
        </Card>
      </div>

      {roomModal.kind !== "closed" ? (
        <DiscussionRoomModal
          key={`room-modal-${roomModal.nonce}`}
          mode={roomModal.kind === "edit" ? "edit" : "create"}
          onClose={() =>
            setRoomModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }))
          }
          onSubmit={async (values) => {
            if (roomModal.kind === "edit") {
              const result = await updateDiscussionRoomAction({
                roomId: roomModal.room.id,
                title: values.title,
                description: values.description,
                topic: values.topic,
              });
              if (!result.ok) {
                throw new Error(result.message);
              }
              setRooms((current) =>
                current.map((room) =>
                  room.id === result.room.id ? result.room : room,
                ),
              );
              setFeedbackMessage(result.message);
            } else {
              const result = await createDiscussionRoomAction(values);
              if (!result.ok) {
                throw new Error(result.message);
              }
              setRooms((current) => [result.room, ...current]);
              setMessagesByRoom((current) => ({
                ...current,
                [result.room.id]: [],
              }));
              setActiveRoomId(result.room.id);
              setMobilePane("chat");
              setFeedbackMessage(result.message);
            }
            setRoomModal((prev) => ({
              kind: "closed",
              nonce: prev.nonce + 1,
            }));
            router.refresh();
          }}
          open
          room={roomModal.kind === "edit" ? roomModal.room : null}
        />
      ) : null}

      <Modal
        description="Seluruh pesan refleksi dan diskusi di dalam grup ini juga akan terhapus secara permanen dari MySQL."
        onClose={() => {
          if (!isDeletingRoom) {
            setRoomToDelete(null);
            setDeleteRoomError("");
          }
        }}
        open={Boolean(roomToDelete)}
        title="Hapus ruang diskusi?"
      >
        <div className="space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            Anda akan menghapus ruang diskusi{" "}
            <span className="font-semibold text-foreground">
              {roomToDelete?.title}
            </span>
            . Tindakan ini tidak dapat dibatalkan.
          </p>

          {deleteRoomError ? (
            <p
              aria-live="assertive"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              role="alert"
            >
              {deleteRoomError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              disabled={isDeletingRoom}
              onClick={() => {
                setRoomToDelete(null);
                setDeleteRoomError("");
              }}
              type="button"
              variant="outline"
            >
              Batal
            </Button>
            <Button
              className="bg-rose-700 text-white hover:bg-rose-800"
              disabled={isDeletingRoom}
              onClick={() => void handleDeleteRoom()}
              type="button"
            >
              {isDeletingRoom ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  Menghapus...
                </>
              ) : (
                "Hapus Ruang Diskusi"
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
