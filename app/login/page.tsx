import { Inter } from "next/font/google";
import { Suspense } from "react";
import { BookOpen, HeartHandshake, Stethoscope } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Brand } from "@/components/layout/brand";
import { enforceRouteAccess } from "@/lib/auth/current-user";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const platformFeatures = [
  { icon: BookOpen, label: "Pembelajaran berbasis materi dan studi kasus" },
  { icon: Stethoscope, label: "Skrining awal untuk tujuan edukasi" },
  { icon: HeartHandshake, label: "Kolaborasi akademik dan pemberdayaan keluarga" },
];

async function LoginPageContent() {
  await enforceRouteAccess("/login");

  return (
    <main
      className={`${inter.variable} min-h-screen bg-background`}
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-primary px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-20 size-80 rounded-full border-[40px] border-white/10"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-36 -left-20 size-96 rounded-full bg-secondary/20 blur-3xl"
          />
          <div className="relative">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-100">
              Clinical Clarity · Academic Precision
            </p>
            <h2 className="mt-8 max-w-xl font-heading text-4xl font-bold leading-tight xl:text-5xl">
              Belajar, memahami, dan berkolaborasi untuk tumbuh kembang anak.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-7 text-teal-50">
              StuntEdu menghubungkan pembelajaran akademik dengan pemahaman
              stunting dan skrining awal yang bertanggung jawab.
            </p>
          </div>
          <ul className="relative space-y-4">
            {platformFeatures.map(({ icon: Icon, label }) => (
              <li className="flex items-center gap-3 text-sm text-teal-50" key={label}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {label}
              </li>
            ))}
          </ul>
          <p className="relative text-xs text-teal-100">
            Platform pembelajaran STIKes Surya Global Yogyakarta
          </p>
        </section>

        <section className="flex items-center justify-center px-page py-10 sm:py-14">
          <div className="w-full max-w-md">
            <Brand className="mb-10" />
            <div className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-9">
              <p className="text-sm font-semibold text-primary">
                Portal Pembelajaran Akademik
              </p>
              <h1 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground">
                Selamat Datang Kembali
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Masuk ke StuntEdu untuk melanjutkan pembelajaran dan aktivitas
                akademik Anda.
              </p>
              <LoginForm />
            </div>
            <p className="mt-6 text-center text-xs text-muted-foreground">
              Pembelajaran dan skrining awal stunting anak
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}
