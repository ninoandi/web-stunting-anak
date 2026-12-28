"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  discussionTopicLabels,
  discussionTopics,
  isDiscussionTopic,
  type DiscussionRoomView,
  type DiscussionTopic,
} from "@/types/discussion";

type DiscussionRoomModalProps = {
  mode: "create" | "edit";
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    description: string;
    topic: DiscussionTopic;
  }) => Promise<void>;
  open: boolean;
  room?: DiscussionRoomView | null;
};

export function DiscussionRoomModal({
  mode,
  onClose,
  onSubmit,
  open,
  room,
}: DiscussionRoomModalProps) {
  const [title, setTitle] = useState(room?.title ?? "");
  const [topic, setTopic] = useState<DiscussionTopic>(
    room?.topic ?? "analisis_stunting",
  );
  const [description, setDescription] = useState(room?.description ?? "");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setErrorMessage("");
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3) {
      setErrorMessage("Judul ruang diskusi minimal 3 karakter.");
      return;
    }
    if (trimmedTitle.length > 150) {
      setErrorMessage("Judul ruang diskusi maksimal 150 karakter.");
      return;
    }
    if (trimmedDescription.length < 10) {
      setErrorMessage("Deskripsi ruang diskusi minimal 10 karakter.");
      return;
    }
    if (trimmedDescription.length > 1000) {
      setErrorMessage("Deskripsi ruang diskusi maksimal 1000 karakter.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        title: trimmedTitle,
        description: trimmedDescription,
        topic,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Ruang diskusi tidak dapat disimpan. Silakan coba kembali.",
      );
      setIsSaving(false);
    }
  }

  return (
    <Modal
      description={
        mode === "edit"
          ? "Perbarui judul, topik fokus, atau deskripsi panduan ruang diskusi."
          : "Buat grup diskusi baru bagi mahasiswa, dosen, dan admin."
      }
      onClose={() => {
        if (!isSaving) {
          onClose();
        }
      }}
      open={open}
      title={mode === "edit" ? "Edit Ruang Diskusi" : "Buat Ruang Diskusi Baru"}
    >
      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <Input
          autoComplete="off"
          hint={`${title.trim().length}/150 karakter`}
          id="discussion-room-title"
          label="Judul ruang diskusi"
          maxLength={150}
          onChange={(event) => {
            setTitle(event.currentTarget.value);
            setErrorMessage("");
          }}
          placeholder="Contoh: Evaluasi Survei Lapangan Minggu Ke-3"
          required
          value={title}
        />

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor="discussion-room-topic"
          >
            Topik diskusi
          </label>
          <select
            className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="discussion-room-topic"
            onChange={(event) => {
              const nextValue = event.currentTarget.value;
              if (isDiscussionTopic(nextValue)) {
                setTopic(nextValue);
              }
            }}
            value={topic}
          >
            {discussionTopics.map((item) => (
              <option key={item} value={item}>
                {discussionTopicLabels[item]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor="discussion-room-description"
          >
            Deskripsi & panduan diskusi
          </label>
          <textarea
            className="min-h-28 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            id="discussion-room-description"
            maxLength={1000}
            onChange={(event) => {
              setDescription(event.currentTarget.value);
              setErrorMessage("");
            }}
            placeholder="Jelaskan fokus bahasan, konteks survei atau studi kasus, serta etika diskusi anonim..."
            required
            rows={4}
            value={description}
          />
          <p className="text-xs text-muted-foreground">
            Minimal 10 karakter ({description.trim().length}/1000 karakter).
          </p>
        </div>

        {errorMessage ? (
          <p
            aria-live="assertive"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={isSaving}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Batal
          </Button>
          <Button disabled={isSaving} type="submit">
            {isSaving ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            ) : (
              <Save aria-hidden="true" className="size-4" />
            )}
            {mode === "edit" ? "Simpan Perubahan" : "Buat Ruang Diskusi"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
