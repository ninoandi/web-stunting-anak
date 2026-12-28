"use client";

import { useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { deleteUserAction } from "@/app/manajemen-pengguna/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { ManagedUserView } from "@/types/user-management";

type DeleteUserModalProps = {
  onClose: () => void;
  onSuccess: (message: string) => void;
  open: boolean;
  user: ManagedUserView | null;
};

export function DeleteUserModal({
  onClose,
  onSuccess,
  open,
  user,
}: DeleteUserModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!user) {
    return null;
  }

  async function handleConfirmDelete() {
    if (!user) {
      return;
    }

    setErrorMessage("");
    setIsDeleting(true);

    try {
      const result = await deleteUserAction({ userId: user.id });
      if (!result.ok) {
        setErrorMessage(result.message);
        setIsDeleting(false);
        return;
      }

      onSuccess(result.message);
    } catch {
      setErrorMessage(
        "Terjadi gangguan jaringan saat menghapus pengguna. Silakan coba kembali.",
      );
      setIsDeleting(false);
    }
  }

  const badgeTone =
    user.role === "admin"
      ? "primary"
      : user.role === "dosen"
        ? "secondary"
        : "success";

  return (
    <Modal
      description="Tindakan ini akan menghapus akses login akun dari basis data StuntEdu secara permanen."
      onClose={() => {
        if (!isDeleting) {
          onClose();
        }
      }}
      open={open}
      title="Konfirmasi Hapus Pengguna"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-900">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-amber-700"
          />
          <p className="text-xs leading-5">
            Akun yang sudah memiliki keterkaitan data akademik (materi, studi
            kasus, analisis, atau pemeriksaan skrining) dilindungi oleh sistem
            agar integritas riwayat tetap terjaga.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted-background/50 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
          <Badge tone={badgeTone}>{user.roleLabel}</Badge>
        </div>

        {errorMessage ? (
          <p
            aria-live="polite"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            disabled={isDeleting}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Batal
          </Button>
          <Button
            className="bg-rose-600 text-white hover:bg-rose-700"
            disabled={isDeleting}
            onClick={handleConfirmDelete}
            type="button"
          >
            {isDeleting ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Menghapus...
              </>
            ) : (
              "Hapus Akun"
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
