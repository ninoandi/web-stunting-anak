"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { updateProfileAction } from "@/app/pengaturan/actions";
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
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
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

      <Card className="h-fit bg-muted-background/50">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UserRound aria-hidden="true" className="size-5" />
        </div>
        <h2 className="mt-4 font-heading font-semibold text-foreground">
          Akun Anda
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Perubahan nama dan email akan langsung digunakan di seluruh aplikasi.
        </p>
      </Card>
    </div>
  );
}
