import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function CaseStudyNotFound() {
  return (
    <Card className="mx-auto max-w-2xl border-dashed py-12 text-center shadow-none">
      <BookOpenCheck aria-hidden="true" className="mx-auto size-9 text-neutral" />
      <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
        Studi kasus tidak ditemukan
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Studi kasus mungkin sudah dihapus, tidak dipublikasikan, atau tautannya
        tidak valid.
      </p>
      <Link
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
        href="/case-studies"
      >
        Kembali ke daftar studi kasus
      </Link>
    </Card>
  );
}
