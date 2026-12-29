"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import {
  updatePasswordAction,
  updateProfileAction,
} from "@/app/pengaturan/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type ProfileFormProps = {
  email: string;
  initials: string;
  name: string;
  roleLabel: string;
};

export function ProfileForm({
  email: initialEmail,
  initials,
  name: initialName,
  roleLabel,
}: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameError("");
    setEmailError("");
    setFormError("");
    setSuccessMessage("");

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    let hasError = false;

    if (trimmedName.length < 2) {
      setNameError("Nama lengkap minimal terdiri dari 2 karakter.");
      hasError = true;
    } else if (trimmedName.length > 191) {
      setNameError("Nama lengkap maksimal 191 karakter.");
      hasError = true;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Masukkan format alamat email yang valid.");
      hasError = true;
    }

    if (hasError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateProfileAction({
        name: trimmedName,
        email: normalizedEmail,
      });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      setName(result.user.name);
      setEmail(result.user.email);
      setSuccessMessage(result.message);
      router.refresh();
    } catch {
      setFormError(
        "Terjadi gangguan jaringan saat menyimpan profil. Silakan coba kembali.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(19rem,0.65fr)]">
      <Card>
        <div className="mb-6 flex items-center gap-4 border-b border-border pb-5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-heading text-lg font-bold text-primary">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{name}</p>
            <p className="truncate text-sm text-muted-foreground">{email}</p>
            <p className="mt-1 text-xs font-medium text-primary">{roleLabel}</p>
          </div>
        </div>

        <form className="space-y-6" noValidate onSubmit={handleSubmit}>
          <section aria-labelledby="profile-information-heading" className="space-y-4">
            <div>
              <h2
                className="font-heading text-base font-semibold text-foreground"
                id="profile-information-heading"
              >
                Informasi profil
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Nama dan email ini digunakan pada akun Anda.
              </p>
            </div>
            <Input
              autoComplete="name"
              disabled={isSubmitting}
              error={nameError}
              label="Nama lengkap"
              maxLength={191}
              name="name"
              onChange={(event) => {
                setName(event.target.value);
                setNameError("");
                setFormError("");
                setSuccessMessage("");
              }}
              required
              value={name}
            />
            <Input
              autoComplete="email"
              disabled={isSubmitting}
              error={emailError}
              label="Alamat email"
              maxLength={254}
              name="email"
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError("");
                setFormError("");
                setSuccessMessage("");
              }}
              required
              type="email"
              value={email}
            />
          </section>

          {formError ? (
            <p
              aria-live="polite"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
              role="alert"
            >
              {formError}
            </p>
          ) : null}
          {successMessage ? (
            <p
              aria-live="polite"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700"
              role="status"
            >
              {successMessage}
            </p>
          ) : null}

          <div className="flex justify-end border-t border-border pt-5">
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting ? "Menyimpan..." : "Simpan perubahan"}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-6">
        <PasswordForm />
      </div>
    </div>
  );
}

function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visibleFields, setVisibleFields] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [currentPasswordError, setCurrentPasswordError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleVisibility(field: keyof typeof visibleFields) {
    setVisibleFields((current) => ({
      ...current,
      [field]: !current[field],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCurrentPasswordError("");
    setNewPasswordError("");
    setConfirmPasswordError("");
    setFormError("");
    setSuccessMessage("");

    let hasError = false;
    if (!currentPassword) {
      setCurrentPasswordError("Password saat ini wajib diisi.");
      hasError = true;
    }
    if (newPassword.length < 8) {
      setNewPasswordError("Password baru minimal terdiri dari 8 karakter.");
      hasError = true;
    } else if (newPassword.length > 128) {
      setNewPasswordError("Password baru maksimal terdiri dari 128 karakter.");
      hasError = true;
    }
    if (confirmPassword !== newPassword) {
      setConfirmPasswordError("Konfirmasi password baru tidak sesuai.");
      hasError = true;
    }
    if (hasError) return;

    setIsSubmitting(true);
    try {
      const result = await updatePasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccessMessage(result.message);
    } catch {
      setFormError(
        "Terjadi gangguan jaringan saat memperbarui password. Silakan coba kembali.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <div className="mb-5 flex items-start gap-3 border-b border-border pb-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <LockKeyhole aria-hidden="true" className="size-5" />
        </div>
        <div>
          <h2 className="font-heading font-semibold text-foreground">
            Ubah password
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            Gunakan password baru yang kuat dan mudah Anda ingat.
          </p>
        </div>
      </div>

      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <PasswordInput
          autoComplete="current-password"
          error={currentPasswordError}
          label="Password saat ini"
          name="currentPassword"
          onChange={(value) => {
            setCurrentPassword(value);
            setCurrentPasswordError("");
            setFormError("");
            setSuccessMessage("");
          }}
          visible={visibleFields.current}
          onToggle={() => toggleVisibility("current")}
          value={currentPassword}
        />
        <PasswordInput
          autoComplete="new-password"
          error={newPasswordError}
          label="Password baru"
          name="newPassword"
          onChange={(value) => {
            setNewPassword(value);
            setNewPasswordError("");
            setConfirmPasswordError("");
            setFormError("");
            setSuccessMessage("");
          }}
          visible={visibleFields.new}
          onToggle={() => toggleVisibility("new")}
          value={newPassword}
        />
        <PasswordInput
          autoComplete="new-password"
          error={confirmPasswordError}
          label="Konfirmasi password baru"
          name="confirmPassword"
          onChange={(value) => {
            setConfirmPassword(value);
            setConfirmPasswordError("");
            setFormError("");
            setSuccessMessage("");
          }}
          visible={visibleFields.confirm}
          onToggle={() => toggleVisibility("confirm")}
          value={confirmPassword}
        />

        {formError ? (
          <p
            aria-live="polite"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            role="alert"
          >
            {formError}
          </p>
        ) : null}
        {successMessage ? (
          <p
            aria-live="polite"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700"
            role="status"
          >
            {successMessage}
          </p>
        ) : null}

        <div className="flex justify-end border-t border-border pt-4">
          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? "Memperbarui..." : "Ubah password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

type PasswordInputProps = {
  autoComplete: string;
  error: string;
  label: string;
  name: string;
  onChange: (value: string) => void;
  onToggle: () => void;
  value: string;
  visible: boolean;
};

function PasswordInput({
  autoComplete,
  error,
  label,
  name,
  onChange,
  onToggle,
  value,
  visible,
}: PasswordInputProps) {
  return (
    <div className="relative">
      <Input
        autoComplete={autoComplete}
        className="pr-12"
        error={error}
        label={label}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Masukkan password"
        type={visible ? "text" : "password"}
        value={value}
      />
      <button
        aria-label={visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
        aria-pressed={visible}
        className="absolute right-2 top-8 inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        onClick={onToggle}
        type="button"
      >
        {visible ? (
          <EyeOff aria-hidden="true" className="size-4" />
        ) : (
          <Eye aria-hidden="true" className="size-4" />
        )}
      </button>
    </div>
  );
}
