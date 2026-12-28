"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth/auth-provider";
import { getRoleDashboardPath } from "@/lib/auth/route-access";

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const rememberMeId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setEmailError("");
    setPasswordError("");
    setFormError("");

    const normalizedEmail = email.trim();
    let hasValidationError = false;

    if (!normalizedEmail) {
      setEmailError("Email wajib diisi.");
      hasValidationError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Masukkan alamat email yang valid.");
      hasValidationError = true;
    }

    if (!password) {
      setPasswordError("Password wajib diisi.");
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    setIsSubmitting(true);
    const rememberMe = formData.get("rememberMe") === "on";

    try {
      const result = await login(normalizedEmail, password, rememberMe);
      if (!result.ok) {
        setFormError(result.message);
        setIsSubmitting(false);
        return;
      }

      router.replace(getRoleDashboardPath(result.user.role));
      router.refresh();
    } catch {
      setFormError(
        "Terjadi gangguan jaringan atau server saat memproses login. Silakan coba kembali.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <form className="mt-8 space-y-5" noValidate onSubmit={handleSubmit}>
      <Input
        autoComplete="email"
        error={emailError}
        label="Email"
        name="email"
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailError("");
          setFormError("");
        }}
        placeholder="nama@email.com"
        type="email"
        value={email}
      />

      <div className="relative">
        <Input
          autoComplete="current-password"
          className="pr-12"
          error={passwordError}
          label="Password"
          name="password"
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordError("");
            setFormError("");
          }}
          placeholder="Masukkan password"
          type={isPasswordVisible ? "text" : "password"}
          value={password}
        />
        <button
          aria-label={
            isPasswordVisible ? "Sembunyikan password" : "Tampilkan password"
          }
          aria-pressed={isPasswordVisible}
          className="absolute right-2 top-8 inline-flex size-9 items-center justify-center rounded-lg text-neutral hover:bg-muted-background focus-visible:outline-2 focus-visible:outline-primary"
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

      <div className="flex items-center justify-between gap-4">
        <label
          className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground"
          htmlFor={rememberMeId}
        >
          <input
            className="size-4 rounded border-border accent-primary"
            defaultChecked={false}
            id={rememberMeId}
            name="rememberMe"
            type="checkbox"
          />
          Ingat saya
        </label>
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

      <Button
        className="w-full"
        disabled={isSubmitting}
        size="lg"
        type="submit"
      >
        {isSubmitting ? (
          <>
            <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
            Memproses...
          </>
        ) : (
          "Login"
        )}
      </Button>

      <p className="text-center text-xs leading-5 text-muted-foreground">
        Gunakan akun akademik terdaftar untuk mengakses portal pembelajaran
        StuntEdu.
      </p>
    </form>
  );
}
