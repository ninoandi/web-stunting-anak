import Link from "next/link";
import { FileText } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function LearningMaterialNotFound() {
  return (
    <Card className="mx-auto max-w-2xl px-6 py-12 text-center">
      <FileText aria-hidden="true" className="mx-auto size-10 text-neutral" />
      <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
        Materi tidak ditemukan
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Materi mungkin telah dihapus atau tautannya tidak lagi tersedia.
      </p>
      <Link
        className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        href="/learning-material"
      >
        Kembali ke Learning Material
      </Link>
    </Card>
  );
}
