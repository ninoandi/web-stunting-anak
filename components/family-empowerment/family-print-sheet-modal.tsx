"use client";

import {
  useId,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { CheckCircle2, Circle, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  familyPillarDefinitions,
  type FamilyEmpowermentPlanView,
  type FamilyGuideCategory,
  type FamilyGuideView,
} from "@/types/family-empowerment";

type FamilyPrintSheetModalProps = {
  guides: FamilyGuideView[];
  onClose: () => void;
  plan: FamilyEmpowermentPlanView | null;
};

function pickSuggestedGuideId(
  plan: FamilyEmpowermentPlanView,
  guides: readonly FamilyGuideView[],
): string {
  if (guides.length === 0) {
    return "";
  }

  let preferredCategory: FamilyGuideCategory = "gizi_mpasi";
  if (!plan.checklistAsiMpasi) {
    preferredCategory = "gizi_mpasi";
  } else if (!plan.checklistSanitasiAir || !plan.checklistPhbs) {
    preferredCategory = "sanitasi_phbs";
  } else if (!plan.checklistPosyandu || !plan.checklistImunisasi) {
    preferredCategory = "pola_asuh_posyandu";
  } else {
    preferredCategory = "seribu_hpk";
  }

  const matched = guides.find((guide) => guide.category === preferredCategory);
  return matched?.id ?? guides[0]?.id ?? "";
}

function formatDateId(dateString: string | null): string {
  if (!dateString) {
    return "Belum dijadwalkan";
  }
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatIsoDateId(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function FamilyPrintSheetModal({
  guides,
  onClose,
  plan,
}: FamilyPrintSheetModalProps) {
  const titleId = useId();
  const guideSelectId = useId();
  const [selectedGuideId, setSelectedGuideId] = useState(() =>
    plan ? pickSuggestedGuideId(plan, guides) : "",
  );

  if (!plan) {
    return null;
  }

  const selectedGuide =
    guides.find((guide) => guide.id === selectedGuideId) ?? null;

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      data-family-print-backdrop=""
      onKeyDown={handleKeyDown}
      onMouseDown={handleBackdropClick}
    >
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl"
        data-family-print-dialog=""
        role="dialog"
      >
        <header
          className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted-background/60 px-5 py-4 sm:px-6"
          data-print-hide=""
        >
          <div>
            <h2
              className="font-heading text-lg font-bold text-foreground"
              id={titleId}
            >
              Pratinjau Cetak Lembar Edukasi Keluarga
            </h2>
            <p className="text-xs text-muted-foreground">
              Siap dicetak atau disimpan sebagai PDF untuk dibagikan kepada orang
              tua atau wali balita.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => window.print()}>
              <Printer aria-hidden="true" className="size-4" />
              Cetak Lembar Edukasi
            </Button>
            <button
              aria-label="Tutup pratinjau cetak"
              className="inline-flex size-9 items-center justify-center rounded-xl text-neutral transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-primary"
              onClick={onClose}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        </header>

        <div
          className="border-b border-border bg-card px-5 py-3 sm:px-6"
          data-print-hide=""
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label
              className="text-xs font-semibold text-muted-foreground"
              htmlFor={guideSelectId}
            >
              Lampiran panduan praktis pada lembar cetak:
            </label>
            <select
              className="min-h-9 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground outline-none focus-visible:border-primary sm:max-w-sm"
              id={guideSelectId}
              onChange={(event) => setSelectedGuideId(event.target.value)}
              value={selectedGuideId}
            >
              <option value="">Tanpa lampiran panduan tambahan</option>
              {guides.map((guide) => (
                <option key={guide.id} value={guide.id}>
                  [{guide.categoryLabel}] {guide.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="overflow-y-auto px-5 py-6 sm:px-8"
          data-family-print-scroll=""
        >
          <article
            className="space-y-5 text-slate-900"
            data-family-print-sheet=""
          >
            <div className="border-b-2 border-teal-700 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-wider text-teal-800 uppercase">
                    STIKes Surya Global Yogyakarta · Program StuntEdu
                  </p>
                  <h3 className="mt-1 font-heading text-xl font-bold text-slate-900">
                    Lembar Edukasi & Pendampingan Kesehatan Keluarga
                  </h3>
                </div>
                <div className="text-left sm:text-right">
                  <span className="inline-block rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800">
                    Status: {plan.statusLabel}
                  </span>
                  <p className="mt-1 text-xs text-slate-600">
                    Diperbarui: {formatIsoDateId(plan.updatedAtIso)}
                  </p>
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-slate-300 p-4">
              <h4 className="font-heading text-sm font-bold text-slate-900">
                1. Identitas Balita & Keluarga Dampingan
              </h4>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Kode & Nama/Inisial Balita
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {plan.childCode} · {plan.childName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Jenis Kelamin & Tanggal Lahir
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {plan.childGender === "male" ? "Laki-laki" : "Perempuan"} ·{" "}
                    {plan.childBirthDate
                      ? formatDateId(plan.childBirthDate)
                      : "Tidak tercatat"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Orang Tua / Wali Balita
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {plan.guardianName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Jadwal Kunjungan Berikutnya
                  </dt>
                  <dd className="mt-0.5 font-semibold text-teal-800">
                    {formatDateId(plan.followUpDate)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-slate-500">
                    Mahasiswa Pendamping
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {plan.studentName}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-300 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-heading text-sm font-bold text-slate-900">
                  2. Checklist 5 Pilar Keluarga Sehat
                </h4>
                <span className="rounded-full border border-teal-700/40 bg-teal-50 px-3 py-0.5 text-xs font-bold text-teal-900">
                  Capaian: {plan.complianceLabel} ({plan.compliancePercent}%)
                </span>
              </div>
              <ul className="mt-3 divide-y divide-slate-200">
                {familyPillarDefinitions.map((pillar) => {
                  const fulfilled = plan[pillar.key];
                  return (
                    <li
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                      key={pillar.key}
                    >
                      <div className="flex items-start gap-2.5">
                        {fulfilled ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-teal-700"
                          />
                        ) : (
                          <Circle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-slate-400"
                          />
                        )}
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {pillar.label}
                          </p>
                          <p className="text-xs leading-5 text-slate-600">
                            {pillar.description}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                          fulfilled
                            ? "border-teal-700/30 bg-teal-50 text-teal-900"
                            : "border-amber-600/40 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {fulfilled ? "Sudah Diterapkan" : "Perlu Pendampingan"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-2xl border border-slate-300 p-4">
                <h4 className="font-heading text-sm font-bold text-slate-900">
                  3. Rencana Edukasi & Tindak Lanjut
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                  {plan.actionPlan}
                </p>
              </section>

              <section className="rounded-2xl border border-slate-300 p-4">
                <h4 className="font-heading text-sm font-bold text-slate-900">
                  4. Kesepakatan & Komitmen Keluarga
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                  {plan.familyCommitment}
                </p>
              </section>
            </div>

            {selectedGuide ? (
              <section className="rounded-2xl border border-slate-300 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-heading text-sm font-bold text-slate-900">
                    5. Panduan Praktis Pilihan: {selectedGuide.title}
                  </h4>
                  <span className="text-xs font-semibold text-teal-800">
                    {selectedGuide.categoryLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-slate-600">
                  {selectedGuide.summary}
                </p>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs leading-5 text-slate-800">
                  {selectedGuide.actionStepList.map((step, index) => (
                    <li key={`${selectedGuide.id}-print-${index}`}>{step}</li>
                  ))}
                </ol>
              </section>
            ) : null}

            <section className="grid grid-cols-2 gap-6 pt-3 text-center text-xs text-slate-700">
              <div className="space-y-12 rounded-xl border border-dashed border-slate-300 p-3">
                <p className="font-semibold text-slate-900">
                  Orang Tua / Wali Balita
                </p>
                <p className="font-medium text-slate-800">
                  ({plan.guardianName})
                </p>
              </div>
              <div className="space-y-12 rounded-xl border border-dashed border-slate-300 p-3">
                <p className="font-semibold text-slate-900">
                  Mahasiswa Pendamping
                </p>
                <p className="font-medium text-slate-800">
                  ({plan.studentName})
                </p>
              </div>
            </section>

            <p className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
              <strong>Catatan Edukasi Kesehatan:</strong> Lembar ini merupakan
              media edukasi dan pendampingan pembelajaran kesehatan keluarga
              mahasiswa STIKes Surya Global Yogyakarta, bukan merupakan dokumen
              diagnosis medis klinis. Untuk penentuan status gizi klinis dan
              penanganan medis anak, silakan berkonsultasi langsung dengan bidan,
              ahli gizi, atau dokter di Puskesmas terdekat.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
