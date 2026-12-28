"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, FileSearch } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getScreeningOverviewPath } from "@/lib/utils/screening";

export function ScreeningNotFound() {
  const router = useRouter();
  const { user } = useAuth();
  const overviewPath = getScreeningOverviewPath(user);

  return (
    <Card className="border-dashed py-12 text-center shadow-none">
      <FileSearch
        aria-hidden="true"
        className="mx-auto size-10 text-neutral"
      />
      <h1 className="mt-4 font-heading text-xl font-bold text-foreground">
        Pemeriksaan tidak ditemukan
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
        Data mungkin sudah tidak tersedia atau akun Anda tidak memiliki akses ke
        pemeriksaan ini.
      </p>
      <Button
        className="mt-5"
        onClick={() => router.push(overviewPath)}
        variant="outline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke overview
      </Button>
    </Card>
  );
}
