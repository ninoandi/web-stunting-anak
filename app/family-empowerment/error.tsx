"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function FamilyEmpowermentError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Gagal memuat halaman Family Empowerment.", error);
  }, [error]);

  return (
    <Card className="mx-auto max-w-2xl px-6 py-12 text-center">
      <AlertCircle
        aria-hidden="true"
        className="mx-auto size-10 text-rose-700"
      />
      <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
        Family Empowerment gagal dimuat
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Data panduan keluarga dan rencana pendampingan dari server belum dapat
        diakses. Silakan coba lagi atau periksa koneksi database MySQL.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Referensi error: {error.digest}
        </p>
      ) : null}
      <Button className="mt-5" onClick={retry}>
        <RefreshCw aria-hidden="true" className="size-4" />
        Coba lagi
      </Button>
    </Card>
  );
}
