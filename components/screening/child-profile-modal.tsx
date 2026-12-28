"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type {
  ChildGender,
  ChildProfile,
  ScreeningStudentOption,
} from "@/types/screening";

type ChildProfileModalProps = {
  child?: ChildProfile | null;
  isAdmin: boolean;
  mode: "create" | "edit";
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    birthDate: string;
    gender: ChildGender;
    ownerStudentId?: string | null;
  }) => Promise<void>;
  open: boolean;
  students?: ScreeningStudentOption[];
};

function getLocalDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ChildProfileModal({
  child,
  isAdmin,
  mode,
  onClose,
  onSubmit,
  open,
  students = [],
}: ChildProfileModalProps) {
  const [name, setName] = useState(child?.name ?? "");
  const [birthDate, setBirthDate] = useState(child?.birthDate ?? "");
  const [gender, setGender] = useState<ChildGender | "">(child?.gender ?? "");
  const [ownerStudentId, setOwnerStudentId] = useState(
    child?.ownerStudentId ?? students[0]?.id ?? "",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Nama panggilan atau inisial anak wajib diisi.");
      return;
    }
    if (!birthDate) {
      setErrorMessage("Tanggal lahir anak wajib diisi.");
      return;
    }
    if (birthDate > getLocalDate(new Date())) {
      setErrorMessage("Tanggal lahir anak tidak boleh melewati hari ini.");
      return;
    }
    if (gender !== "male" && gender !== "female") {
      setErrorMessage("Pilih jenis kelamin anak.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        name: trimmedName,
        birthDate,
        gender,
        ownerStudentId:
          isAdmin && mode === "create"
            ? ownerStudentId.trim() || null
            : undefined,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Profil anak belum dapat disimpan. Silakan coba kembali.",
      );
      setIsSaving(false);
    }
  }

  return (
    <Modal
      description={
        mode === "edit"
          ? `Perbarui identitas anonim untuk ${child?.code ?? "profil anak"}.`
          : "Buat profil anak baru dengan kode anonim otomatis untuk survei pembelajaran."
      }
      onClose={() => {
        if (!isSaving) {
          onClose();
        }
      }}
      open={open}
      title={mode === "edit" ? "Edit Profil Anak" : "Tambah Profil Anak"}
    >
      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <Input
          autoComplete="off"
          hint="Gunakan nama panggilan atau inisial anonim, tanpa identitas sensitif."
          id="modal-child-name"
          label="Nama panggilan atau inisial anak"
          maxLength={100}
          onChange={(event) => setName(event.currentTarget.value)}
          placeholder="Contoh: Anak A"
          required
          value={name}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="modal-child-birth-date"
            label="Tanggal lahir"
            max={getLocalDate(new Date())}
            onChange={(event) => setBirthDate(event.currentTarget.value)}
            required
            type="date"
            value={birthDate}
          />

          <div className="grid gap-2">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor="modal-child-gender"
            >
              Jenis kelamin
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
              id="modal-child-gender"
              onChange={(event) =>
                setGender(
                  event.currentTarget.value === "male"
                    ? "male"
                    : event.currentTarget.value === "female"
                      ? "female"
                      : "",
                )
              }
              required
              value={gender}
            >
              <option value="">Pilih jenis kelamin</option>
              <option value="male">Laki-laki</option>
              <option value="female">Perempuan</option>
            </select>
          </div>
        </div>

        {isAdmin && mode === "create" ? (
          <div className="grid gap-2">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor="modal-child-owner"
            >
              Pemilik profil (mahasiswa)
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
              id="modal-child-owner"
              onChange={(event) =>
                setOwnerStudentId(event.currentTarget.value)
              }
              value={ownerStudentId}
            >
              <option value="">Tanpa pemilik khusus (umum/admin)</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} ({student.email})
                </option>
              ))}
            </select>
          </div>
        ) : null}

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
            {mode === "edit" ? "Simpan Perubahan" : "Simpan Profil Anak"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
