"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ScreeningNotFound } from "@/components/screening/screening-not-found";
import { useScreening } from "@/components/screening/screening-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import {
  canManageChildProfile,
  canManageScreeningRecord,
} from "@/lib/utils/screening";
import type {
  ChildGender,
  MeasurementMethod,
} from "@/types/screening";

type ScreeningFormProps = {
  initialSelectedChildId?: string;
  screeningId?: string;
};

type ChildMode = "new" | "existing";
type ConditionField =
  | "breastfeedingHistory"
  | "dietaryPattern"
  | "diseaseHistory"
  | "sanitationCondition"
  | "socioeconomicCondition"
  | "observationNotes";
type FormField =
  | ConditionField
  | "childName"
  | "birthDate"
  | "gender"
  | "examinationDate"
  | "weight"
  | "height"
  | "measurementMethod"
  | "childId"
  | "studentId"
  | "confirmation";
type FormErrors = Partial<Record<FormField, string>>;

type FormValues = {
  childName: string;
  birthDate: string;
  gender: ChildGender | "";
  examinationDate: string;
  weight: string;
  height: string;
  measurementMethod: MeasurementMethod | "";
  breastfeedingHistory: string;
  dietaryPattern: string;
  diseaseHistory: string;
  sanitationCondition: string;
  socioeconomicCondition: string;
  observationNotes: string;
};

const conditionFields: {
  field: ConditionField;
  label: string;
  placeholder: string;
  helper: string;
}[] = [
  {
    field: "breastfeedingHistory",
    label: "Riwayat pemberian ASI",
    placeholder: "Tuliskan informasi yang disampaikan pengasuh...",
    helper: "Opsional. Catat berdasarkan keterangan pengasuh.",
  },
  {
    field: "dietaryPattern",
    label: "Pola makan anak",
    placeholder: "Contoh: kebiasaan waktu makan dan variasi menu...",
    helper: "Opsional. Hindari membuat kesimpulan klinis.",
  },
  {
    field: "diseaseHistory",
    label: "Riwayat penyakit",
    placeholder: "Tuliskan riwayat yang disampaikan pengasuh...",
    helper: "Opsional. Gunakan hanya informasi yang relevan dan disampaikan.",
  },
  {
    field: "sanitationCondition",
    label: "Kondisi sanitasi lingkungan",
    placeholder: "Contoh: sumber air dan fasilitas sanitasi...",
    helper: "Opsional.",
  },
  {
    field: "socioeconomicCondition",
    label: "Kondisi sosial ekonomi keluarga",
    placeholder: "Tuliskan konteks umum yang relevan...",
    helper: "Opsional. Hindari mencatat informasi identitas sensitif.",
  },
  {
    field: "observationNotes",
    label: "Catatan kondisi anak",
    placeholder: "Catatan observasi mahasiswa...",
    helper: "Opsional. Isi dengan catatan faktual dari kegiatan pembelajaran.",
  },
];

function getLocalDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && getLocalDate(date) === value;
}

function formatDateForForm(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function InlineError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p className="text-sm text-rose-700" id={id}>
      {message}
    </p>
  ) : null;
}

export function ScreeningForm({
  initialSelectedChildId,
  screeningId,
}: ScreeningFormProps) {
  const router = useRouter();
  const { isLoading, user } = useAuth();
  const {
    createScreening,
    getChildById,
    getChildren,
    getScreeningById,
    getStudents,
    updateScreening,
  } = useScreening();

  const children = getChildren();
  const students = getStudents();
  const editingScreening = screeningId
    ? getScreeningById(screeningId)
    : undefined;
  const editingChild = editingScreening
    ? getChildById(editingScreening.childId)
    : undefined;
  const isEditing = Boolean(screeningId);
  const isAdmin = user?.role === "admin";
  const hasPreselectedChild = Boolean(
    !isEditing &&
      initialSelectedChildId &&
      children.some((item) => item.id === initialSelectedChildId),
  );

  const hasFormAccess = isEditing
    ? Boolean(
        editingScreening &&
          editingChild &&
          canManageScreeningRecord(editingScreening, user),
      )
    : Boolean(user && (user.role === "mahasiswa" || user.role === "admin"));

  const canEditLinkedChild = Boolean(
    isEditing && editingChild && canManageChildProfile(editingChild, user),
  );

  const [childMode, setChildMode] = useState<ChildMode>(
    hasPreselectedChild ? "existing" : "new",
  );
  const [selectedChildId, setSelectedChildId] = useState(
    hasPreselectedChild ? (initialSelectedChildId ?? "") : "",
  );
  const [selectedStudentId, setSelectedStudentId] = useState(
    students[0]?.id ?? "",
  );
  const [confirmed, setConfirmed] = useState(Boolean(screeningId));
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [editedValues, setEditedValues] = useState<FormValues | null>(null);

  const emptyValues: FormValues = {
    childName: "",
    birthDate: "",
    gender: "",
    examinationDate: "",
    weight: "",
    height: "",
    measurementMethod: "",
    breastfeedingHistory: "",
    dietaryPattern: "",
    diseaseHistory: "",
    sanitationCondition: "",
    socioeconomicCondition: "",
    observationNotes: "",
  };
  const initialValues =
    isEditing && editingScreening && editingChild
      ? {
          childName: editingChild.name,
          birthDate: editingChild.birthDate,
          gender: editingChild.gender,
          examinationDate: editingScreening.examinationDate,
          weight: String(editingScreening.weight),
          height: String(editingScreening.height),
          measurementMethod: editingScreening.measurementMethod,
          breastfeedingHistory: editingScreening.breastfeedingHistory,
          dietaryPattern: editingScreening.dietaryPattern,
          diseaseHistory: editingScreening.diseaseHistory,
          sanitationCondition: editingScreening.sanitationCondition,
          socioeconomicCondition: editingScreening.socioeconomicCondition,
          observationNotes: editingScreening.observationNotes,
        }
      : emptyValues;
  const values = editedValues ?? initialValues;

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
    } else if (!isEditing && !hasFormAccess) {
      router.replace(`/${user.role}`);
    }
  }, [hasFormAccess, isEditing, isLoading, router, user]);

  const activeChildMode = isEditing ? "existing" : childMode;
  const activeChildId = isEditing
    ? (editingScreening?.childId ?? "")
    : selectedChildId;
  const selectedChild = children.find((child) => child.id === activeChildId);

  if (
    isEditing &&
    !isLoading &&
    (!editingScreening || !editingChild || !hasFormAccess)
  ) {
    return <ScreeningNotFound />;
  }

  if (isLoading || !hasFormAccess) {
    return (
      <div
        aria-live="polite"
        className="flex min-h-60 items-center justify-center gap-3 text-sm text-muted-foreground"
      >
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
        Memeriksa akses pengguna...
      </div>
    );
  }

  function setField<K extends keyof FormValues>(
    field: K,
    value: FormValues[K],
  ) {
    setEditedValues((current) => ({
      ...(current ?? values),
      [field]: value,
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setSubmitError("");
  }

  function validateForm() {
    const nextErrors: FormErrors = {};
    const examinationDate = values.examinationDate;
    const isEditingChildFields =
      activeChildMode === "new" || (isEditing && canEditLinkedChild);
    const birthDate = isEditingChildFields
      ? values.birthDate
      : (selectedChild?.birthDate ?? "");

    if (!isEditing && activeChildMode === "existing" && !selectedChild) {
      nextErrors.childId = "Pilih profil anak terlebih dahulu.";
    }
    if (!isEditing && isAdmin && !selectedStudentId.trim()) {
      nextErrors.studentId =
        "Pilih mahasiswa pemeriksa untuk catatan skrining ini.";
    }
    if (isEditingChildFields && !values.childName.trim()) {
      nextErrors.childName = "Nama panggilan atau inisial anak wajib diisi.";
    }
    if (isEditingChildFields && !birthDate) {
      nextErrors.birthDate = "Tanggal lahir wajib diisi.";
    } else if (isEditingChildFields && !isValidDate(birthDate)) {
      nextErrors.birthDate = "Tanggal lahir tidak valid.";
    }
    if (isEditingChildFields && !values.gender) {
      nextErrors.gender = "Pilih jenis kelamin anak.";
    }
    if (!examinationDate) {
      nextErrors.examinationDate = "Tanggal pemeriksaan wajib diisi.";
    } else if (!isValidDate(examinationDate)) {
      nextErrors.examinationDate = "Tanggal pemeriksaan tidak valid.";
    } else if (examinationDate > getLocalDate(new Date())) {
      nextErrors.examinationDate =
        "Tanggal pemeriksaan tidak boleh melewati hari ini.";
    }
    if (
      examinationDate &&
      birthDate &&
      isValidDate(examinationDate) &&
      isValidDate(birthDate) &&
      birthDate > examinationDate
    ) {
      nextErrors.birthDate =
        "Tanggal lahir tidak boleh setelah tanggal pemeriksaan.";
    }
    if (!values.weight.trim()) {
      nextErrors.weight = "Berat badan wajib diisi.";
    } else if (
      !Number.isFinite(Number(values.weight)) ||
      Number(values.weight) <= 0
    ) {
      nextErrors.weight = "Berat badan harus berupa angka positif dalam kg.";
    }
    if (!values.height.trim()) {
      nextErrors.height = "Tinggi atau panjang badan wajib diisi.";
    } else if (
      !Number.isFinite(Number(values.height)) ||
      Number(values.height) <= 0
    ) {
      nextErrors.height =
        "Tinggi atau panjang badan harus berupa angka positif dalam cm.";
    }
    if (!values.measurementMethod) {
      nextErrors.measurementMethod = "Pilih metode pengukuran.";
    }
    if (!confirmed) {
      nextErrors.confirmation = "Konfirmasi data sebelum menyimpan.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !hasFormAccess || isSaving) return;

    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setSubmitError("Periksa kembali data yang ditandai sebelum menyimpan.");
      return;
    }

    const measurementMethod =
      values.measurementMethod === "standing" ||
      values.measurementMethod === "lying"
        ? values.measurementMethod
        : undefined;
    const gender =
      values.gender === "male" || values.gender === "female"
        ? values.gender
        : undefined;

    if (!measurementMethod) {
      setSubmitError("Pilih metode pengukuran.");
      return;
    }

    setIsSaving(true);
    setSubmitError("");

    try {
      if (screeningId) {
        await updateScreening({
          screeningId,
          ...(canEditLinkedChild
            ? {
                childName: values.childName.trim(),
                birthDate: values.birthDate,
                gender,
              }
            : {}),
          examinationDate: values.examinationDate,
          weight: Number(values.weight),
          height: Number(values.height),
          measurementMethod,
          breastfeedingHistory: values.breastfeedingHistory.trim(),
          dietaryPattern: values.dietaryPattern.trim(),
          diseaseHistory: values.diseaseHistory.trim(),
          sanitationCondition: values.sanitationCondition.trim(),
          socioeconomicCondition: values.socioeconomicCondition.trim(),
          observationNotes: values.observationNotes.trim(),
        });
        router.push(
          `/stunting-screening/${encodeURIComponent(screeningId)}?updated=1`,
        );
        router.refresh();
        return;
      }

      const created = await createScreening({
        childMode: activeChildMode,
        childId:
          activeChildMode === "existing" ? selectedChild?.id : undefined,
        childName:
          activeChildMode === "new" ? values.childName.trim() : undefined,
        birthDate: activeChildMode === "new" ? values.birthDate : undefined,
        gender: activeChildMode === "new" ? gender : undefined,
        studentId: isAdmin ? selectedStudentId : user.id,
        examinationDate: values.examinationDate,
        weight: Number(values.weight),
        height: Number(values.height),
        measurementMethod,
        breastfeedingHistory: values.breastfeedingHistory.trim(),
        dietaryPattern: values.dietaryPattern.trim(),
        diseaseHistory: values.diseaseHistory.trim(),
        sanitationCondition: values.sanitationCondition.trim(),
        socioeconomicCondition: values.socioeconomicCondition.trim(),
        observationNotes: values.observationNotes.trim(),
      });
      router.push(
        `/stunting-screening?created=${encodeURIComponent(created.screening.id)}`,
      );
      router.refresh();
    } catch (error) {
      setIsSaving(false);
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Pemeriksaan tidak dapat disimpan. Silakan coba kembali.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        description={
          isEditing
            ? "Perbarui data identitas anak, antropometri, dan catatan observasi pada basis data MySQL."
            : "Catat data pengukuran dan informasi yang diperoleh saat kegiatan pembelajaran ke basis data MySQL."
        }
        eyebrow="Skrining edukatif"
        title={isEditing ? "Edit Pemeriksaan" : "Tambah Pemeriksaan"}
      />

      <p className="rounded-xl border border-secondary/20 bg-secondary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
        Data simulasi ini bukan diagnosis medis. Gunakan nama panggilan atau
        inisial anonim dan jangan masukkan informasi yang dapat mengidentifikasi
        keluarga.
      </p>

      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-heading text-sm font-bold text-primary">
              A
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                Identitas Anak
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {isEditing
                  ? "Profil anak terhubung dengan pemeriksaan ini. Anda dapat memperbarui nama panggilan, tanggal lahir, dan jenis kelamin jika diperlukan."
                  : "Pilih profil yang tersedia atau buat profil baru. Profil baru akan memperoleh kode anonim secara otomatis dari server."}
              </p>
            </div>
          </div>

          {!isEditing && isAdmin ? (
            <div className="grid gap-2">
              <label
                className="text-sm font-medium text-foreground"
                htmlFor="screening-student-id"
              >
                Mahasiswa pemeriksa
              </label>
              <select
                aria-describedby={
                  errors.studentId ? "screening-student-error" : undefined
                }
                aria-invalid={Boolean(errors.studentId)}
                className={`min-h-11 w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 ${errors.studentId ? "border-rose-500" : "border-border"}`}
                id="screening-student-id"
                onChange={(event) => {
                  setSelectedStudentId(event.currentTarget.value);
                  setErrors((current) => {
                    const next = { ...current };
                    delete next.studentId;
                    return next;
                  });
                  setSubmitError("");
                }}
                required
                value={selectedStudentId}
              >
                <option value="">Pilih mahasiswa pemeriksa</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} ({student.email})
                  </option>
                ))}
              </select>
              <InlineError
                id="screening-student-error"
                message={errors.studentId}
              />
            </div>
          ) : null}

          {!isEditing ? (
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Pilih sumber profil anak</legend>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <input
                  checked={childMode === "new"}
                  className="mt-1 accent-primary"
                  name="child-mode"
                  onChange={() => {
                    setChildMode("new");
                    setErrors((current) => {
                      const next = { ...current };
                      delete next.childId;
                      return next;
                    });
                  }}
                  type="radio"
                  value="new"
                />
                <span>
                  <span className="block text-sm font-semibold text-foreground">
                    Profil anak baru
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    Masukkan identitas anonim untuk pemeriksaan baru.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <input
                  checked={childMode === "existing"}
                  className="mt-1 accent-primary"
                  disabled={children.length === 0}
                  name="child-mode"
                  onChange={() => {
                    setChildMode("existing");
                    setErrors((current) => {
                      const next = { ...current };
                      delete next.childName;
                      delete next.birthDate;
                      delete next.gender;
                      return next;
                    });
                  }}
                  type="radio"
                  value="existing"
                />
                <span>
                  <span className="block text-sm font-semibold text-foreground">
                    Profil anak terdaftar
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    Gunakan profil yang sudah ada untuk pemeriksaan lanjutan.
                  </span>
                </span>
              </label>
            </fieldset>
          ) : null}

          {isEditing && editingChild ? (
            canEditLinkedChild ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted-background px-4 py-3 text-sm">
                  <Badge tone="primary">{editingChild.code}</Badge>
                  <span className="text-muted-foreground">
                    Kode anonim bersifat tetap untuk menjaga kesinambungan
                    riwayat pertumbuhan.
                  </span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Input
                      autoComplete="off"
                      error={errors.childName}
                      hint="Gunakan nama panggilan atau inisial anonim, bukan nama lengkap."
                      id="child-name"
                      label="Nama panggilan atau inisial anak"
                      maxLength={100}
                      onChange={(event) =>
                        setField("childName", event.currentTarget.value)
                      }
                      placeholder="Contoh: Anak A"
                      required
                      value={values.childName}
                    />
                  </div>
                  <Input
                    error={errors.birthDate}
                    id="child-birth-date"
                    label="Tanggal lahir"
                    max={values.examinationDate || getLocalDate(new Date())}
                    onChange={(event) =>
                      setField("birthDate", event.currentTarget.value)
                    }
                    required
                    type="date"
                    value={values.birthDate}
                  />
                  <div className="grid gap-2">
                    <label
                      className="text-sm font-medium text-foreground"
                      htmlFor="child-gender"
                    >
                      Jenis kelamin
                    </label>
                    <select
                      aria-describedby={
                        errors.gender ? "child-gender-error" : undefined
                      }
                      aria-invalid={Boolean(errors.gender)}
                      className={`min-h-11 w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 ${errors.gender ? "border-rose-500" : "border-border"}`}
                      id="child-gender"
                      onChange={(event) =>
                        setField(
                          "gender",
                          event.currentTarget.value === "male"
                            ? "male"
                            : event.currentTarget.value === "female"
                              ? "female"
                              : "",
                        )
                      }
                      required
                      value={values.gender}
                    >
                      <option value="">Pilih jenis kelamin</option>
                      <option value="male">Laki-laki</option>
                      <option value="female">Perempuan</option>
                    </select>
                    <InlineError
                      id="child-gender-error"
                      message={errors.gender}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-muted-background p-4 text-sm">
                <p className="font-semibold text-foreground">
                  {editingChild.name} · {editingChild.code}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Tanggal lahir: {formatDateForForm(editingChild.birthDate)} ·
                  Jenis kelamin:{" "}
                  {editingChild.gender === "male" ? "Laki-laki" : "Perempuan"}
                </p>
              </div>
            )
          ) : activeChildMode === "new" ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  autoComplete="off"
                  error={errors.childName}
                  hint="Gunakan nama panggilan atau inisial anonim, bukan nama lengkap."
                  id="child-name"
                  label="Nama panggilan atau inisial anak"
                  maxLength={100}
                  onChange={(event) =>
                    setField("childName", event.currentTarget.value)
                  }
                  placeholder="Contoh: Anak I"
                  required
                  value={values.childName}
                />
              </div>
              <Input
                error={errors.birthDate}
                id="child-birth-date"
                label="Tanggal lahir"
                max={values.examinationDate || getLocalDate(new Date())}
                onChange={(event) =>
                  setField("birthDate", event.currentTarget.value)
                }
                required
                type="date"
                value={values.birthDate}
              />
              <div className="grid gap-2">
                <label
                  className="text-sm font-medium text-foreground"
                  htmlFor="child-gender"
                >
                  Jenis kelamin
                </label>
                <select
                  aria-describedby={
                    errors.gender ? "child-gender-error" : undefined
                  }
                  aria-invalid={Boolean(errors.gender)}
                  className={`min-h-11 w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 ${errors.gender ? "border-rose-500" : "border-border"}`}
                  id="child-gender"
                  onChange={(event) =>
                    setField(
                      "gender",
                      event.currentTarget.value === "male"
                        ? "male"
                        : event.currentTarget.value === "female"
                          ? "female"
                          : "",
                    )
                  }
                  required
                  value={values.gender}
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="male">Laki-laki</option>
                  <option value="female">Perempuan</option>
                </select>
                <InlineError id="child-gender-error" message={errors.gender} />
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <label
                  className="text-sm font-medium text-foreground"
                  htmlFor="existing-child"
                >
                  Profil anak
                </label>
                <select
                  aria-describedby={
                    errors.childId ? "existing-child-error" : undefined
                  }
                  aria-invalid={Boolean(errors.childId)}
                  className={`min-h-11 w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 ${errors.childId ? "border-rose-500" : "border-border"}`}
                  id="existing-child"
                  onChange={(event) => {
                    const nextChildId = event.currentTarget.value;
                    setSelectedChildId(nextChildId);
                    const matched = children.find(
                      (item) => item.id === nextChildId,
                    );
                    if (isAdmin && matched?.ownerStudentId) {
                      setSelectedStudentId(matched.ownerStudentId);
                    }
                    setErrors((current) => {
                      const next = { ...current };
                      delete next.childId;
                      return next;
                    });
                    setSubmitError("");
                  }}
                  required
                  value={activeChildId}
                >
                  <option value="">Pilih profil anak</option>
                  {children.map((child) => (
                    <option key={child.id} value={child.id}>
                      {child.name} · {child.code}
                    </option>
                  ))}
                </select>
                <InlineError
                  id="existing-child-error"
                  message={errors.childId}
                />
              </div>
              {selectedChild ? (
                <div className="rounded-xl bg-muted-background p-4 text-sm sm:col-span-2">
                  <p className="font-semibold text-foreground">
                    {selectedChild.name} · {selectedChild.code}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Tanggal lahir: {formatDateForForm(selectedChild.birthDate)}{" "}
                    · Jenis kelamin:{" "}
                    {selectedChild.gender === "male"
                      ? "Laki-laki"
                      : "Perempuan"}
                  </p>
                </div>
              ) : null}
            </div>
          )}
        </Card>

        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary/10 font-heading text-sm font-bold text-secondary">
              B
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                Data Antropometri
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Masukkan hasil pengukuran beserta metode yang digunakan.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              error={errors.examinationDate}
              hint="Tanggal tidak boleh melewati hari ini."
              id="examination-date"
              label="Tanggal pemeriksaan"
              max={getLocalDate(new Date())}
              onChange={(event) =>
                setField("examinationDate", event.currentTarget.value)
              }
              required
              type="date"
              value={values.examinationDate}
            />
            <Input
              error={errors.weight}
              id="screening-weight"
              label="Berat badan (kg)"
              min="0"
              onChange={(event) =>
                setField("weight", event.currentTarget.value)
              }
              placeholder="Contoh: 10.5"
              required
              step="any"
              type="number"
              value={values.weight}
            />
            <Input
              error={errors.height}
              id="screening-height"
              label="Tinggi/panjang badan (cm)"
              min="0"
              onChange={(event) =>
                setField("height", event.currentTarget.value)
              }
              placeholder="Contoh: 80.2"
              required
              step="any"
              type="number"
              value={values.height}
            />
            <div className="grid gap-2">
              <label
                className="text-sm font-medium text-foreground"
                htmlFor="measurement-method"
              >
                Metode pengukuran tinggi badan
              </label>
              <select
                aria-describedby={
                  errors.measurementMethod
                    ? "measurement-method-error"
                    : undefined
                }
                aria-invalid={Boolean(errors.measurementMethod)}
                className={`min-h-11 w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 ${errors.measurementMethod ? "border-rose-500" : "border-border"}`}
                id="measurement-method"
                onChange={(event) =>
                  setField(
                    "measurementMethod",
                    event.currentTarget.value === "standing"
                      ? "standing"
                      : event.currentTarget.value === "lying"
                        ? "lying"
                        : "",
                  )
                }
                required
                value={values.measurementMethod}
              >
                <option value="">Pilih metode</option>
                <option value="standing">Berdiri</option>
                <option value="lying">Terlentang</option>
              </select>
              <InlineError
                id="measurement-method-error"
                message={errors.measurementMethod}
              />
            </div>
          </div>
        </Card>

        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-tertiary/10 font-heading text-sm font-bold text-teal-800">
              C
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                Informasi Kondisi Anak
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Informasi berikut bersifat opsional dan dapat menjadi konteks
                pembelajaran pada tahap selanjutnya.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {conditionFields.map(({ field, helper, label, placeholder }) => (
              <div className="grid gap-2" key={field}>
                <label
                  className="text-sm font-medium text-foreground"
                  htmlFor={field}
                >
                  {label}
                  <span className="ml-1 font-normal text-muted-foreground">
                    (opsional)
                  </span>
                </label>
                <textarea
                  className="min-h-28 w-full resize-y rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
                  id={field}
                  maxLength={1500}
                  onChange={(event) =>
                    setField(field, event.currentTarget.value)
                  }
                  placeholder={placeholder}
                  rows={4}
                  value={values[field]}
                />
                <p className="text-xs leading-5 text-muted-foreground">
                  {helper}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted-background font-heading text-sm font-bold text-neutral">
              D
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                Konfirmasi Data
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Tinjau ringkasan sebelum pemeriksaan disimpan ke server.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted-background/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-foreground">
                Ringkasan pemeriksaan
              </h3>
              <Badge tone="secondary">Belum ada penilaian klinis</Badge>
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <SummaryItem
                label="Anak"
                value={
                  isEditing && editingChild
                    ? `${canEditLinkedChild ? values.childName.trim() || editingChild.name : editingChild.name} · ${editingChild.code}`
                    : activeChildMode === "existing"
                      ? selectedChild
                        ? `${selectedChild.name} · ${selectedChild.code}`
                        : "Belum dipilih"
                      : values.childName.trim() || "Belum diisi"
                }
              />
              <SummaryItem
                label="Tanggal lahir"
                value={
                  isEditing && editingChild
                    ? (canEditLinkedChild
                        ? values.birthDate
                        : editingChild.birthDate) || "Belum diisi"
                    : activeChildMode === "existing"
                      ? (selectedChild?.birthDate ?? "Belum dipilih")
                      : values.birthDate || "Belum diisi"
                }
              />
              <SummaryItem
                label="Tanggal pemeriksaan"
                value={values.examinationDate || "Belum diisi"}
              />
              <SummaryItem
                label="Berat badan"
                value={values.weight ? `${values.weight} kg` : "Belum diisi"}
              />
              <SummaryItem
                label="Tinggi/panjang badan"
                value={values.height ? `${values.height} cm` : "Belum diisi"}
              />
              <SummaryItem
                label="Metode pengukuran"
                value={
                  values.measurementMethod === "standing"
                    ? "Berdiri"
                    : values.measurementMethod === "lying"
                      ? "Terlentang"
                      : "Belum dipilih"
                }
              />
            </dl>
          </div>

          <div>
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-foreground">
              <input
                checked={confirmed}
                className="mt-1 size-4 shrink-0 accent-primary"
                onChange={(event) => {
                  setConfirmed(event.currentTarget.checked);
                  setErrors((current) => {
                    const next = { ...current };
                    delete next.confirmation;
                    return next;
                  });
                  setSubmitError("");
                }}
                type="checkbox"
              />
              <span>
                Saya telah memastikan data yang dimasukkan sesuai informasi yang
                diperoleh dan tidak memuat identitas sensitif.
              </span>
            </label>
            <InlineError
              id="confirmation-error"
              message={errors.confirmation}
            />
          </div>

          {submitError ? (
            <p
              aria-live="assertive"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <Button
              disabled={isSaving}
              onClick={() =>
                router.push(
                  isEditing && screeningId
                    ? `/stunting-screening/${encodeURIComponent(screeningId)}`
                    : "/stunting-screening",
                )
              }
              type="button"
              variant="outline"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Batal
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <Save aria-hidden="true" className="size-4" />
              )}
              {isEditing ? "Simpan Perubahan" : "Simpan Pemeriksaan"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium text-foreground">{value}</dd>
    </div>
  );
}
