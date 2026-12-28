"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { CheckSquare, LoaderCircle, PlusCircle, Save } from "lucide-react";
import {
  createEmpowermentPlanAction,
  updateEmpowermentPlanAction,
} from "@/app/family-empowerment/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  calculateFamilyPillarCompliance,
  empowermentPlanStatuses,
  empowermentPlanStatusLabels,
  familyPillarDefinitions,
  isEmpowermentPlanStatus,
  type EmpowermentPlanStatus,
  type FamilyEmpowermentPlanView,
  type FamilyPillarKey,
  type SelectableChildOption,
} from "@/types/family-empowerment";

type PlanFormModalProps = {
  initialPlan?: FamilyEmpowermentPlanView;
  onClose: () => void;
  onSaved: (
    plan: FamilyEmpowermentPlanView,
    message: string,
    isNew: boolean,
  ) => void;
  open: boolean;
  selectableChildren: SelectableChildOption[];
};

function formatGenderLabel(gender: "male" | "female"): string {
  return gender === "male" ? "Laki-laki" : "Perempuan";
}

export function PlanFormModal({
  initialPlan,
  onClose,
  onSaved,
  open,
  selectableChildren,
}: PlanFormModalProps) {
  const isEditing = Boolean(initialPlan);
  const childSelectId = useId();
  const statusSelectId = useId();
  const actionPlanTextareaId = useId();
  const commitmentTextareaId = useId();

  const [childId, setChildId] = useState(
    initialPlan?.childId ?? selectableChildren[0]?.id ?? "",
  );
  const [guardianName, setGuardianName] = useState(
    initialPlan?.guardianName ?? "",
  );
  const [status, setStatus] = useState<EmpowermentPlanStatus>(
    initialPlan?.status ?? "direncanakan",
  );
  const [followUpDate, setFollowUpDate] = useState(
    initialPlan?.followUpDate ?? "",
  );
  const [pillars, setPillars] = useState<Record<FamilyPillarKey, boolean>>({
    checklistAsiMpasi: initialPlan?.checklistAsiMpasi ?? false,
    checklistImunisasi: initialPlan?.checklistImunisasi ?? false,
    checklistSanitasiAir: initialPlan?.checklistSanitasiAir ?? false,
    checklistPhbs: initialPlan?.checklistPhbs ?? false,
    checklistPosyandu: initialPlan?.checklistPosyandu ?? false,
  });
  const [actionPlan, setActionPlan] = useState(initialPlan?.actionPlan ?? "");
  const [familyCommitment, setFamilyCommitment] = useState(
    initialPlan?.familyCommitment ?? "",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const compliance = calculateFamilyPillarCompliance(pillars);

  function togglePillar(key: FamilyPillarKey) {
    setPillars((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!childId) {
      setErrorMessage("Silakan pilih profil anak hasil skrining terlebih dahulu.");
      return;
    }
    if (guardianName.trim().length < 2) {
      setErrorMessage("Nama orang tua atau wali minimal 2 karakter.");
      return;
    }
    if (actionPlan.trim().length < 10) {
      setErrorMessage("Rencana tindak lanjut keluarga minimal 10 karakter.");
      return;
    }
    if (familyCommitment.trim().length < 5) {
      setErrorMessage("Kesepakatan atau komitmen keluarga minimal 5 karakter.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        childId,
        guardianName,
        checklistAsiMpasi: pillars.checklistAsiMpasi,
        checklistImunisasi: pillars.checklistImunisasi,
        checklistSanitasiAir: pillars.checklistSanitasiAir,
        checklistPhbs: pillars.checklistPhbs,
        checklistPosyandu: pillars.checklistPosyandu,
        actionPlan,
        familyCommitment,
        followUpDate: followUpDate.trim() ? followUpDate.trim() : null,
        status,
      };

      const result = initialPlan
        ? await updateEmpowermentPlanAction({
            planId: initialPlan.id,
            ...payload,
          })
        : await createEmpowermentPlanAction(payload);

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onSaved(result.plan, result.message, !initialPlan);
    } catch {
      setErrorMessage(
        "Terjadi gangguan jaringan saat menyimpan rencana pendampingan keluarga.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      description={
        isEditing
          ? "Perbarui checklist 5 pilar sehat keluarga, rencana edukasi, dan komitmen kunjungan berikutnya."
          : "Hubungkan hasil skrining anak dengan rencana edukasi keluarga dan checklist 5 pilar pencegahan risiko stunting."
      }
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      open={open}
      title={
        isEditing
          ? "Edit Rencana Pendampingan Keluarga"
          : "Buat Rencana Pendampingan Keluarga"
      }
    >
      {selectableChildren.length === 0 && !isEditing ? (
        <div className="space-y-4 py-2">
          <div className="rounded-2xl border border-border bg-muted-background/70 p-4 text-sm leading-6 text-foreground">
            Anda belum memiliki profil anak hasil survei pada modul{" "}
            <strong>Stunting Screening</strong>. Buat profil dan pemeriksaan anak
            terlebih dahulu agar rencana pendampingan keluarga tercatat terhubung
            ke data balita.
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <Button onClick={onClose} variant="outline">
              Tutup
            </Button>
            <Link
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              href="/stunting-screening/new"
            >
              <PlusCircle aria-hidden="true" className="size-4" />
              Input Skrining Anak Baru
            </Link>
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {errorMessage ? (
            <div
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="grid gap-2">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor={childSelectId}
            >
              Profil Balita Hasil Skrining
            </label>
            <select
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
              disabled={isSubmitting}
              id={childSelectId}
              onChange={(event) => setChildId(event.target.value)}
              value={childId}
            >
              {selectableChildren.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.childCode} · {child.name} (
                  {formatGenderLabel(child.gender)}, lahir {child.birthDate})
                </option>
              ))}
            </select>
          </div>

          <Input
            disabled={isSubmitting}
            label="Nama Orang Tua / Wali Balita"
            maxLength={191}
            onChange={(event) => setGuardianName(event.target.value)}
            placeholder="Contoh: Ibu Lestari (Wali Anak A)"
            required
            value={guardianName}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <label
                className="text-sm font-medium text-foreground"
                htmlFor={statusSelectId}
              >
                Status Pendampingan
              </label>
              <select
                className="min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
                disabled={isSubmitting}
                id={statusSelectId}
                onChange={(event) => {
                  if (isEmpowermentPlanStatus(event.target.value)) {
                    setStatus(event.target.value);
                  }
                }}
                value={status}
              >
                {empowermentPlanStatuses.map((item) => (
                  <option key={item} value={item}>
                    {empowermentPlanStatusLabels[item]}
                  </option>
                ))}
              </select>
            </div>

            <Input
              disabled={isSubmitting}
              label="Target Kunjungan Berikutnya (Opsional)"
              onChange={(event) => setFollowUpDate(event.target.value)}
              type="date"
              value={followUpDate}
            />
          </div>

          <fieldset className="space-y-2.5 rounded-2xl border border-border bg-muted-background/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CheckSquare aria-hidden="true" className="size-4 text-primary" />
                Checklist 5 Pilar Sehat Keluarga
              </legend>
              <Badge
                tone={
                  compliance.fulfilledPillars >= 4
                    ? "success"
                    : compliance.fulfilledPillars >= 2
                      ? "secondary"
                      : "neutral"
                }
              >
                {compliance.complianceLabel} ({compliance.compliancePercent}%)
              </Badge>
            </div>
            <div className="space-y-2 pt-1">
              {familyPillarDefinitions.map((pillar) => {
                const checked = pillars[pillar.key];
                return (
                  <label
                    className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                      checked
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-card hover:bg-muted-background/60"
                    }`}
                    key={pillar.key}
                  >
                    <input
                      checked={checked}
                      className="mt-1 size-4 shrink-0 accent-primary"
                      disabled={isSubmitting}
                      onChange={() => togglePillar(pillar.key)}
                      type="checkbox"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">
                        {pillar.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                        {pillar.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-2">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor={actionPlanTextareaId}
            >
              Rencana Tindak Lanjut & Edukasi Keluarga
            </label>
            <textarea
              className="min-h-24 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
              disabled={isSubmitting}
              id={actionPlanTextareaId}
              maxLength={4000}
              onChange={(event) => setActionPlan(event.target.value)}
              placeholder="Tuliskan fokus edukasi gizi, sanitasi, atau jadwal layanan kesehatan yang disepakati..."
              required
              rows={3}
              value={actionPlan}
            />
          </div>

          <div className="grid gap-2">
            <label
              className="text-sm font-medium text-foreground"
              htmlFor={commitmentTextareaId}
            >
              Kesepakatan & Komitmen Keluarga
            </label>
            <textarea
              className="min-h-24 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-70"
              disabled={isSubmitting}
              id={commitmentTextareaId}
              maxLength={2500}
              onChange={(event) => setFamilyCommitment(event.target.value)}
              placeholder="Tuliskan langkah nyata yang disanggupi orang tua atau pengasuh di rumah..."
              required
              rows={3}
              value={familyCommitment}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button
              disabled={isSubmitting}
              onClick={onClose}
              type="button"
              variant="outline"
            >
              Batal
            </Button>
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save aria-hidden="true" className="size-4" />
                  {isEditing ? "Simpan Perubahan" : "Simpan Rencana"}
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
