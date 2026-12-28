"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import {
  createUserAction,
  updateUserAction,
} from "@/app/manajemen-pengguna/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getRoleLabel, type UserRole } from "@/types/user";
import type { ManagedUserView } from "@/types/user-management";

type UserFormModalProps = {
  isSelf: boolean;
  mode: "create" | "edit";
  onClose: () => void;
  onSuccess: (message: string) => void;
  open: boolean;
  user: ManagedUserView | null;
};

const roleChoices: ReadonlyArray<{
  role: UserRole;
  description: string;
}> = [
  {
    role: "admin",
    description: "Mengelola pengguna, konten akademik, dan konfigurasi sistem.",
  },
  {
    role: "dosen",
    description:
      "Mengelola materi, studi kasus, dan memantau hasil skrining mahasiswa bimbingan.",
  },
  {
    role: "mahasiswa",
    description:
      "Mengakses materi, studi kasus, serta menginput pemeriksaan skrining awal.",
  },
];

export function UserFormModal({
  isSelf,
  mode,
  onClose,
  onSuccess,
  open,
  user,
}: UserFormModalProps) {
  const isEdit = mode === "edit" && user !== null;
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? "mahasiswa");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameError("");
    setEmailError("");
    setPasswordError("");
    setFormError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    let hasError = false;

    if (trimmedName.length < 2) {
      setNameError("Nama lengkap minimal terdiri dari 2 karakter.");
      hasError = true;
    } else if (trimmedName.length > 191) {
      setNameError("Nama lengkap maksimal 191 karakter.");
      hasError = true;
    }

    if (!trimmedEmail) {
      setEmailError("Alamat email wajib diisi.");
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Masukkan format alamat email yang valid.");
      hasError = true;
    }

    if (!isEdit) {
      if (!password) {
        setPasswordError("Password awal wajib diisi.");
        hasError = true;
      } else if (password.length < 8) {
        setPasswordError("Password minimal terdiri dari 8 karakter.");
        hasError = true;
      }
    } else if (password.length > 0 && password.length < 8) {
      setPasswordError("Password baru minimal terdiri dari 8 karakter.");
      hasError = true;
    }

    if (hasError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isEdit
        ? await updateUserAction({
            userId: user.id,
            name: trimmedName,
            email: trimmedEmail,
            role,
            ...(password ? { newPassword: password } : {}),
          })
        : await createUserAction({
            name: trimmedName,
            email: trimmedEmail,
            role,
            password,
          });

      if (!result.ok) {
        setFormError(result.message);
        setIsSubmitting(false);
        return;
      }

      onSuccess(result.message);
    } catch {
      setFormError(
        "Terjadi gangguan jaringan saat menyimpan pengguna. Silakan coba kembali.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      description={
        isEdit
          ? "Perbarui identitas profil, peran akses, atau atur ulang password akun ini."
          : "Buat akun baru di MySQL untuk Admin, Dosen, atau Mahasiswa."
      }
      onClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
      open={open}
      title={isEdit ? "Edit Pengguna & Reset Password" : "Tambah Pengguna Baru"}
    >
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <Input
          autoComplete="name"
          disabled={isSubmitting}
          error={nameError}
          label="Nama Lengkap"
          name="name"
          onChange={(event) => {
            setName(event.target.value);
            setNameError("");
            setFormError("");
          }}
          placeholder="Contoh: Siti Rahmawati, M.Kes."
          value={name}
        />

        <Input
          autoComplete="email"
          disabled={isSubmitting}
          error={emailError}
          label="Alamat Email"
          name="email"
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError("");
            setFormError("");
          }}
          placeholder="nama@stikessuryaglobal.ac.id"
          type="email"
          value={email}
        />

        <fieldset className="space-y-2.5" disabled={isSubmitting || isSelf}>
          <legend className="text-sm font-medium text-foreground">
            Peran Pengguna
          </legend>
          {isSelf ? (
            <p className="text-xs leading-5 text-muted-foreground">
              Peran akun Anda sendiri dikunci sebagai Admin untuk mencegah
              kehilangan hak akses administrasi.
            </p>
          ) : null}
          <div className="grid gap-2.5">
            {roleChoices.map((choice) => {
              const isSelected = role === choice.role;
              return (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:bg-muted-background/60"
                  } ${isSelf || isSubmitting ? "cursor-not-allowed opacity-75" : ""}`}
                  key={choice.role}
                >
                  <input
                    checked={isSelected}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                    name="role"
                    onChange={() => {
                      setRole(choice.role);
                      setFormError("");
                    }}
                    type="radio"
                    value={choice.role}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">
                      {getRoleLabel(choice.role)}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                      {choice.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="relative">
          <Input
            autoComplete="new-password"
            className="pr-12"
            disabled={isSubmitting}
            error={passwordError}
            hint={
              isEdit
                ? "Kosongkan kolom ini apabila tidak ingin mengubah password saat ini."
                : "Gunakan minimal 8 karakter. Password akan disimpan dalam bentuk hash."
            }
            label={
              isEdit ? "Reset / Ganti Password (Opsional)" : "Password Awal"
            }
            name="password"
            onChange={(event) => {
              setPassword(event.target.value);
              setPasswordError("");
              setFormError("");
            }}
            placeholder={
              isEdit
                ? "Masukkan password baru (minimal 8 karakter)"
                : "Minimal 8 karakter"
            }
            type={isPasswordVisible ? "text" : "password"}
            value={password}
          />
          <button
            aria-label={
              isPasswordVisible
                ? "Sembunyikan password"
                : "Tampilkan password"
            }
            aria-pressed={isPasswordVisible}
            className="absolute right-2 top-8 inline-flex size-9 items-center justify-center rounded-lg text-neutral hover:bg-muted-background focus-visible:outline-2 focus-visible:outline-primary"
            disabled={isSubmitting}
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            type="button"
          >
            {isPasswordVisible ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>

        {formError ? (
          <p
            aria-live="polite"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Batal
          </Button>
          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Menyimpan...
              </>
            ) : isEdit ? (
              "Simpan Perubahan"
            ) : (
              "Tambah Pengguna"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
