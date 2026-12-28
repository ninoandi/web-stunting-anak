"use client";

import { CheckCircle2, Pencil, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type {
  FamilyGuideCategory,
  FamilyGuideView,
} from "@/types/family-empowerment";
import { getRoleLabel } from "@/types/user";

type GuideDetailModalProps = {
  guide: FamilyGuideView | null;
  onClose: () => void;
  onEdit: (guide: FamilyGuideView) => void;
};

export function getGuideCategoryBadgeTone(
  category: FamilyGuideCategory,
): "primary" | "secondary" | "success" | "neutral" {
  switch (category) {
    case "gizi_mpasi":
      return "primary";
    case "seribu_hpk":
      return "secondary";
    case "sanitasi_phbs":
      return "success";
    case "pola_asuh_posyandu":
      return "neutral";
  }
}

function formatReadableDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function GuideDetailModal({
  guide,
  onClose,
  onEdit,
}: GuideDetailModalProps) {
  if (!guide) {
    return null;
  }

  return (
    <Modal
      description={`Disusun oleh ${guide.creatorName} (${getRoleLabel(guide.creatorRole)}) · Diperbarui ${formatReadableDate(guide.updatedAtIso)}`}
      onClose={onClose}
      open={Boolean(guide)}
      title={guide.title}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={getGuideCategoryBadgeTone(guide.category)}>
            {guide.categoryLabel}
          </Badge>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted-background px-3 py-1 text-xs font-medium text-foreground">
            <Users aria-hidden="true" className="size-3.5 text-primary" />
            Sasaran: {guide.targetAudience}
          </span>
        </div>

        <section className="rounded-2xl border border-border bg-muted-background/60 p-4">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Ringkasan Panduan
          </h3>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-foreground">
            {guide.summary}
          </p>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2
              aria-hidden="true"
              className="size-4 shrink-0 text-primary"
            />
            <h3 className="font-heading text-base font-bold text-foreground">
              Langkah Praktis untuk Orang Tua & Pengasuh
            </h3>
          </div>
          {guide.actionStepList.length > 0 ? (
            <ol className="space-y-2.5">
              {guide.actionStepList.map((step, idx) => (
                <li
                  className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3.5"
                  key={`${guide.id}-step-${idx}`}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {idx + 1}
                  </span>
                  <p className="text-sm leading-6 text-foreground">{step}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="whitespace-pre-wrap rounded-2xl border border-border bg-card p-4 text-sm leading-6 text-foreground">
              {guide.actionSteps}
            </p>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
          {guide.canManage ? (
            <Button
              onClick={() => {
                onClose();
                onEdit(guide);
              }}
              variant="outline"
            >
              <Pencil aria-hidden="true" className="size-4" />
              Edit Panduan
            </Button>
          ) : null}
          <Button onClick={onClose}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
}
