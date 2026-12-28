"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  ChevronDown,
  LoaderCircle,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AIAnalysisSummary } from "@/components/screening/ai-analysis-summary";
import { useAIConversations } from "@/components/screening/ai-conversation-provider";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { useScreening } from "@/components/screening/screening-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { buildAIAnalysisSummary } from "@/lib/mock-data/ai-analysis";
import {
  canViewScreening,
  formatAgeAtExamination,
} from "@/lib/utils/screening";
import type {
  AIConversationOwnerRole,
  AIConversationSession,
} from "@/types/ai-conversation";
import type { AIMessage } from "@/types/ai-message";
import type { UserRole } from "@/types/user";

const promptSuggestions = [
  "Apa faktor yang dapat dikaji dari pemeriksaan ini?",
  "Bagaimana catatan pola makan anak?",
  "Informasi apa yang masih perlu dilengkapi?",
];

function formatDate(value: string) {
  const date =
    value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMessageDate(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function contextValue(value: string) {
  return value.trim() || "Belum diisi";
}

function ContextItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}

function MessageBubble({
  message,
  ownerRole,
  viewerRole,
}: {
  message: AIMessage;
  ownerRole: AIConversationOwnerRole;
  viewerRole: UserRole;
}) {
  const isUserMessage = message.role === "user";
  const authorLabel = isUserMessage
    ? ownerRole === viewerRole
      ? "Anda"
      : ownerRole === "mahasiswa"
        ? "Mahasiswa"
        : "Dosen"
    : "StuntEdu AI";
  const Icon = isUserMessage ? UserRound : Bot;

  return (
    <article
      className={`flex min-w-0 gap-3 ${isUserMessage ? "flex-row-reverse" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
          isUserMessage
            ? "bg-secondary/10 text-secondary"
            : "bg-primary/10 text-primary"
        }`}
      >
        <Icon className="size-4" />
      </span>
      <div
        className={`flex min-w-0 max-w-[88%] flex-col ${
          isUserMessage ? "items-end" : "items-start"
        }`}
      >
        <div className="mb-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-xs font-semibold text-foreground">
            {authorLabel}
          </span>
          <time
            className="text-[11px] text-muted-foreground"
            dateTime={message.createdAt}
            title={formatMessageDate(message.createdAt)}
          >
            {formatTime(message.createdAt)}
          </time>
        </div>
        <p
          className={`max-w-full whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
            isUserMessage
              ? "rounded-tr-md bg-primary text-white"
              : "rounded-tl-md border border-border bg-card text-foreground"
          }`}
        >
          {message.content}
        </p>
      </div>
    </article>
  );
}

function ConversationListItem({
  conversation,
  isActive,
  isDisabled,
  label,
  onSelect,
}: {
  conversation: AIConversationSession["conversation"];
  isActive: boolean;
  isDisabled: boolean;
  label?: string;
  onSelect: () => void;
}) {
  return (
    <button
      aria-current={isActive ? "true" : undefined}
      className={`w-full min-w-0 rounded-xl border p-3 text-left transition-colors disabled:cursor-wait ${
        isActive
          ? "border-primary/40 bg-primary/5"
          : "border-transparent hover:border-border hover:bg-muted-background"
      }`}
      disabled={isDisabled}
      onClick={onSelect}
      type="button"
    >
      <span className="flex min-w-0 items-start gap-2">
        <MessageCircle
          aria-hidden="true"
          className={`mt-0.5 size-4 shrink-0 ${
            isActive ? "text-primary" : "text-neutral"
          }`}
        />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-medium text-foreground">
            {conversation.title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {label ? <span>{label}</span> : null}
            <time dateTime={conversation.updatedAt}>
              {formatDate(conversation.updatedAt)}
            </time>
          </span>
        </span>
      </span>
    </button>
  );
}

export function AIChat({ screeningId }: { screeningId: string }) {
  const router = useRouter();
  const { isLoading, user } = useAuth();
  const { getChildById, getScreeningById, getScreeningsByChild } =
    useScreening();
  const {
    createConversation,
    getConversationSession,
    getConversationsForScreening,
    sendMessage,
  } = useAIConversations();

  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [draft, setDraft] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const bottomAnchorRef = useRef<HTMLDivElement>(null);

  const screening = getScreeningById(screeningId);
  const child = screening ? getChildById(screening.childId) : undefined;

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [selectedConversationId, isResponding]);

  if (isLoading) {
    return (
      <p aria-live="polite" className="text-sm text-muted-foreground">
        Memeriksa sesi pengguna...
      </p>
    );
  }

  if (
    !screening ||
    !child ||
    !user ||
    (user.role !== "mahasiswa" &&
      user.role !== "dosen" &&
      user.role !== "admin") ||
    !canViewScreening(screening, user)
  ) {
    return <ScreeningNotFound />;
  }

  const currentScreening = screening;
  const currentChild = child;
  const currentUserId = user.id;
  const viewerRole: UserRole = user.role;
  const viewer = {
    id: currentUserId,
    role: viewerRole,
  };
  const conversations = getConversationsForScreening(
    currentScreening.id,
    viewer,
  );
  const conversationSessions = conversations.flatMap((conversation) => {
    const session = getConversationSession(
      conversation.id,
      currentScreening.id,
      viewer,
    );
    return session ? [session] : [];
  });
  const selectedConversationIsAvailable = conversations.some(
    (conversation) => conversation.id === selectedConversationId,
  );
  const activeConversationId = selectedConversationIsAvailable
    ? selectedConversationId
    : (conversations[0]?.id ?? null);
  const activeSession = activeConversationId
    ? getConversationSession(activeConversationId, currentScreening.id, viewer)
    : undefined;
  const canWrite = Boolean(
    activeSession &&
      activeSession.conversation.ownerId === currentUserId &&
      activeSession.conversation.ownerRole === viewerRole,
  );
  const isReadOnlyConversation = Boolean(activeSession && !canWrite);
  const ownedConversations = conversations.filter(
    (conversation) =>
      conversation.ownerId === currentUserId &&
      conversation.ownerRole === viewerRole,
  );
  const readOnlyConversations =
    viewerRole === "dosen"
      ? conversations.filter(
          (conversation) => conversation.ownerRole === "mahasiswa",
        )
      : viewerRole === "admin"
        ? conversations
        : [];
  const childHistory = getScreeningsByChild(currentScreening.childId).filter(
    (record) => canViewScreening(record, user),
  );
  const ageAtExamination = formatAgeAtExamination(
    currentChild.birthDate,
    currentScreening.examinationDate,
  );
  const analysisSummary = buildAIAnalysisSummary({
    screening: currentScreening,
    child: currentChild,
    ageAtExamination,
    history: childHistory,
    conversations: conversationSessions,
  });

  async function handleCreateConversation() {
    if (viewerRole !== "mahasiswa" || isCreating || isResponding) return;
    setErrorMessage("");
    setIsCreating(true);
    try {
      const conversation = await createConversation(currentScreening.id);
      setSelectedConversationId(conversation.id);
      setDraft("");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Percakapan baru tidak dapat dibuat. Silakan coba kembali.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleSendMessage() {
    const content = draft.trim();
    if (!content || !activeSession || !canWrite || isResponding) {
      return;
    }

    setErrorMessage("");
    setDraft("");
    setIsResponding(true);

    try {
      await sendMessage(activeSession.conversation.id, content);
      router.refresh();
    } catch (error) {
      setDraft(content);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Respons simulasi tidak dapat dibuat. Silakan coba kembali.",
      );
    } finally {
      setIsResponding(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        action={
          <Button
            onClick={() =>
              router.push(
                `/stunting-screening/${encodeURIComponent(currentScreening.id)}`,
              )
            }
            variant="outline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke detail
          </Button>
        }
        description="Asisten pembelajaran analisis pertumbuhan anak dengan riwayat percakapan tersimpan di MySQL."
        eyebrow="Stunting Screening"
        title="StuntEdu AI"
      />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Sparkles aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground">
                Asisten pembelajaran analisis pertumbuhan anak
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentChild.code} · {currentChild.name} · pemeriksaan{" "}
                {formatDate(currentScreening.examinationDate)}
              </p>
            </div>
          </div>
          <Badge tone="primary">Simulasi AI</Badge>
        </div>

        <details
          className="group rounded-xl border border-border bg-muted-background/60 p-4"
          open
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            <span>Ringkasan konteks pemeriksaan</span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-3">
            <ContextItem
              label="Usia saat pemeriksaan"
              value={ageAtExamination}
            />
            <ContextItem
              label="Jenis kelamin"
              value={
                currentChild.gender === "male" ? "Laki-laki" : "Perempuan"
              }
            />
            <ContextItem
              label="Berat badan"
              value={`${currentScreening.weight} kg`}
            />
            <ContextItem
              label="Tinggi/panjang badan"
              value={`${currentScreening.height} cm`}
            />
            <ContextItem
              label="Tanggal pemeriksaan"
              value={formatDate(currentScreening.examinationDate)}
            />
            <ContextItem
              label="Riwayat ASI"
              value={contextValue(currentScreening.breastfeedingHistory)}
            />
            <ContextItem
              label="Pola makan"
              value={contextValue(currentScreening.dietaryPattern)}
            />
            <ContextItem
              label="Riwayat penyakit"
              value={contextValue(currentScreening.diseaseHistory)}
            />
            <ContextItem
              label="Kondisi sanitasi"
              value={contextValue(currentScreening.sanitationCondition)}
            />
            <ContextItem
              label="Kondisi sosial ekonomi"
              value={contextValue(currentScreening.socioeconomicCondition)}
            />
            <ContextItem
              label="Catatan kondisi anak"
              value={contextValue(currentScreening.observationNotes)}
            />
          </div>
        </details>
      </Card>

      <p className="rounded-xl border border-secondary/20 bg-secondary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
        AI ini merupakan asisten pembelajaran untuk membantu memahami data
        pemeriksaan. Respons bukan diagnosis medis dan perlu dikaji berdasarkan
        sumber ilmiah serta arahan tenaga kesehatan yang kompeten.
      </p>

      <details className="group">
        <summary className="cursor-pointer rounded-xl border border-border bg-card px-4 py-3 font-semibold text-foreground">
          Lihat ringkasan hasil analisis AI
        </summary>
        <div className="mt-3">
          <AIAnalysisSummary summary={analysisSummary} />
        </div>
      </details>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        <Card className="min-w-0 space-y-4 lg:self-start">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-base font-bold text-foreground">
              Riwayat percakapan
            </h2>
            {viewerRole === "mahasiswa" ? (
              <Button
                aria-label="Buat percakapan baru"
                disabled={isCreating || isResponding}
                onClick={() => void handleCreateConversation()}
                size="sm"
                variant="outline"
              >
                {isCreating ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <Plus aria-hidden="true" className="size-4" />
                )}
                Baru
              </Button>
            ) : null}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Daftar ini hanya berisi percakapan untuk pemeriksaan{" "}
            {currentChild.code}.
          </p>

          {ownedConversations.length ? (
            <section aria-label="Percakapan saya" className="space-y-2">
              {viewerRole === "dosen" ? (
                <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral">
                  Percakapan saya
                </h3>
              ) : null}
              {ownedConversations.map((conversation) => (
                <ConversationListItem
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  isDisabled={isResponding}
                  key={conversation.id}
                  onSelect={() => {
                    setErrorMessage("");
                    setSelectedConversationId(conversation.id);
                  }}
                />
              ))}
            </section>
          ) : null}

          {readOnlyConversations.length ? (
            <section
              aria-label="Percakapan mahasiswa"
              className="space-y-2 border-t border-border pt-3"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral">
                Percakapan mahasiswa
              </h3>
              {readOnlyConversations.map((conversation) => (
                <ConversationListItem
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  isDisabled={isResponding}
                  key={conversation.id}
                  label={
                    viewerRole === "admin"
                      ? `${conversation.ownerRole === "mahasiswa" ? "Mahasiswa" : "Dosen"} · Baca saja`
                      : "Baca saja"
                  }
                  onSelect={() => {
                    setErrorMessage("");
                    setSelectedConversationId(conversation.id);
                  }}
                />
              ))}
            </section>
          ) : null}

          {!conversations.length ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center">
              <MessageCircle
                aria-hidden="true"
                className="mx-auto size-6 text-neutral"
              />
              <p className="mt-2 text-sm font-medium text-foreground">
                Belum ada percakapan
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {viewerRole === "mahasiswa"
                  ? "Buat percakapan untuk mulai mengkaji pemeriksaan ini."
                  : "Belum ada percakapan mahasiswa yang tersedia untuk pemeriksaan ini."}
              </p>
            </div>
          ) : null}
        </Card>

        <Card className="flex min-w-0 flex-col gap-4">
          {activeSession ? (
            <div className="flex min-w-0 items-start justify-between gap-3 border-b border-border pb-3">
              <div className="min-w-0">
                <h2 className="break-words font-heading text-base font-bold text-foreground">
                  {activeSession.conversation.title}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Diperbarui {formatDate(activeSession.conversation.updatedAt)}
                </p>
              </div>
              <Badge tone={isReadOnlyConversation ? "neutral" : "success"}>
                {isReadOnlyConversation ? "Mode baca" : "Aktif"}
              </Badge>
            </div>
          ) : (
            <div className="border-b border-border pb-3">
              <h2 className="font-heading text-base font-bold text-foreground">
                {viewerRole === "mahasiswa"
                  ? "Percakapan baru"
                  : "Percakapan mahasiswa"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {viewerRole === "mahasiswa"
                  ? "Buat percakapan untuk mulai bertanya tentang data ini."
                  : "Tidak ada percakapan mahasiswa yang tersedia untuk pemeriksaan ini."}
              </p>
            </div>
          )}

          {isReadOnlyConversation ? (
            <p className="rounded-lg border border-border bg-muted-background px-3 py-2 text-xs leading-5 text-muted-foreground">
              Percakapan ini hanya dapat dibaca dan tidak dapat diubah.
            </p>
          ) : null}

          <div
            aria-label="Pesan percakapan"
            aria-live="polite"
            className="flex min-h-[300px] max-h-[55vh] min-w-0 flex-col gap-5 overflow-y-auto overscroll-contain px-1 py-2"
            role="log"
          >
            {activeSession?.messages.length ? (
              activeSession.messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  ownerRole={activeSession.conversation.ownerRole}
                  viewerRole={viewerRole}
                />
              ))
            ) : activeSession ? (
              <div className="m-auto max-w-xl py-6 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Bot aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-4 font-heading text-base font-bold text-foreground">
                  Apa yang ingin Anda kaji?
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Tanyakan tentang informasi yang tercatat. Respons simulasi
                  hanya menggunakan konteks pemeriksaan ini dan tersimpan ke
                  basis data.
                </p>
                {canWrite ? (
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {promptSuggestions.map((prompt) => (
                      <button
                        className="rounded-full border border-border bg-card px-3 py-2 text-xs text-foreground hover:bg-muted-background"
                        key={prompt}
                        onClick={() => setDraft(prompt)}
                        type="button"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="m-auto max-w-sm py-12 text-center">
                <Sparkles
                  aria-hidden="true"
                  className="mx-auto size-8 text-primary"
                />
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {viewerRole === "mahasiswa"
                    ? "Pilih percakapan dari riwayat atau buat percakapan baru."
                    : "Belum ada percakapan mahasiswa yang dapat ditampilkan."}
                </p>
              </div>
            )}

            {isResponding ? (
              <div
                aria-label="StuntEdu AI sedang merespons"
                className="flex items-center gap-3 text-sm text-muted-foreground"
                role="status"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                </span>
                StuntEdu AI sedang menyusun respons...
              </div>
            ) : null}
            <div ref={bottomAnchorRef} />
          </div>

          {errorMessage ? (
            <p
              aria-live="assertive"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              role="alert"
            >
              {errorMessage}
            </p>
          ) : null}

          {canWrite && activeSession ? (
            <form
              className="space-y-2 border-t border-border pt-4"
              onSubmit={handleSubmit}
            >
              <label
                className="text-sm font-semibold text-foreground"
                htmlFor="ai-chat-input"
              >
                Pesan Anda
              </label>
              <div className="flex min-w-0 items-end gap-2">
                <textarea
                  aria-label="Tulis pesan untuk StuntEdu AI"
                  className="min-h-12 max-h-40 min-w-0 flex-1 resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted-background disabled:opacity-70"
                  disabled={isResponding}
                  id="ai-chat-input"
                  onChange={(event) => setDraft(event.currentTarget.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="Tanyakan tentang data pemeriksaan ini..."
                  rows={2}
                  value={draft}
                />
                <Button
                  aria-label="Kirim pesan"
                  className="size-12 shrink-0 px-0"
                  disabled={!draft.trim() || isResponding}
                  type="submit"
                >
                  {isResponding ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <Send aria-hidden="true" className="size-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Enter untuk mengirim · Shift+Enter untuk baris baru · teks saja
              </p>
            </form>
          ) : isReadOnlyConversation ? (
            <p className="border-t border-border pt-4 text-xs text-muted-foreground">
              Input dinonaktifkan untuk percakapan ini.
            </p>
          ) : viewerRole !== "mahasiswa" ? (
            <p className="border-t border-border pt-4 text-xs text-muted-foreground">
              Akun ini memiliki akses baca saja dan tidak dapat membuat atau
              mengubah percakapan mahasiswa.
            </p>
          ) : (
            <div className="border-t border-border pt-4">
              <Button
                className="w-full sm:w-auto"
                disabled={isCreating}
                onClick={() => void handleCreateConversation()}
              >
                {isCreating ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <Plus aria-hidden="true" className="size-4" />
                )}
                Buat Percakapan Baru
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
