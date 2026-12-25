"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function AssessmentErrorCard({
  error,
  retry,
  title = "Data evaluasi gagal dimuat",
}: {
  error: Error & { digest?: string };
  retry: () => void;
  title?: string;
}) {
  useEffect(() => {
    console.error(title, error);
  }, [error, title]);

  return (
    <Card className="mx-auto max-w-2xl px-6 py-12 text-center">
      <AlertCircle
        aria-hidden="true"
        className="mx-auto size-10 text-rose-700"
      />
      <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
        {title}
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Sumber data evaluasi pembelajaran pada server belum dapat diakses.
        Silakan coba lagi atau periksa koneksi database MySQL.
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
