import type { AIAnalysisSummary } from "@/types/ai-analysis";
import type { AIConversationSession } from "@/types/ai-conversation";
import type { ChildProfile, ScreeningRecord } from "@/types/screening";

const reportedFields = [
  ["Riwayat pemberian ASI", "breastfeedingHistory"],
  ["Pola makan", "dietaryPattern"],
  ["Riwayat penyakit", "diseaseHistory"],
  ["Kondisi sanitasi", "sanitationCondition"],
  ["Kondisi sosial ekonomi", "socioeconomicCondition"],
  ["Catatan kondisi anak", "observationNotes"],
] as const;

function getConversationSummary(
  screeningId: string,
  sessions: AIConversationSession[],
) {
  const conversations = sessions.filter(
    ({ conversation }) => conversation.screeningId === screeningId,
  );
  const userQuestions = conversations.flatMap((session) =>
    session.messages
      .filter((message) => message.role === "user")
      .map((message) => message.content.trim()),
  );

  if (!userQuestions.length) {
    return "Belum ada percakapan AI yang berisi pertanyaan pada pemeriksaan ini.";
  }

  const topics = [...new Set(userQuestions)].slice(0, 4);
  const moreTopics = userQuestions.length > topics.length;
  return `Terdapat ${conversations.length} percakapan dengan ${userQuestions.length} pertanyaan. Topik yang tercatat: ${topics.join("; ")}${moreTopics ? "; dan topik lainnya" : ""}. Ringkasan ini merangkum pertanyaan, bukan kesimpulan klinis.`;
}

export function buildAIAnalysisSummary({
  screening,
  child,
  ageAtExamination,
  history,
  conversations,
}: {
  screening: ScreeningRecord;
  child: ChildProfile;
  ageAtExamination: string;
  history: ScreeningRecord[];
  conversations: AIConversationSession[];
}): AIAnalysisSummary {
  const reportedInformation = reportedFields.map(([label, field]) => ({
    label,
    value: screening[field].trim() || "Belum diisi",
  }));
  const potentialFactors = reportedInformation
    .filter(({ value }) => value !== "Belum diisi")
    .map(({ label, value }) => ({
      label,
      value,
      note: "Aspek untuk dikaji dalam pembelajaran; bukan bukti penyebab atau risiko klinis.",
    }));
  const questionsToVerify = reportedInformation
    .filter(({ value }) => value === "Belum diisi")
    .map(({ label }) => `Lengkapi ${label.toLocaleLowerCase("id-ID")} jika informasinya tersedia.`);

  if (
    screening.breastfeedingHistory.trim() &&
    !/(durasi|lamanya|berapa lama|hingga usia)/i.test(
      screening.breastfeedingHistory,
    )
  ) {
    questionsToVerify.push(
      "Rincian durasi pemberian ASI belum tampak pada catatan; konfirmasikan bila relevan.",
    );
  }
  if (
    screening.dietaryPattern.trim() &&
    !/(frekuensi|jadwal|kali sehari|porsi)/i.test(screening.dietaryPattern)
  ) {
    questionsToVerify.push(
      "Frekuensi, jadwal, atau porsi makan belum tampak pada catatan.",
    );
  }
  questionsToVerify.push(
    "Pastikan tanggal, metode, dan prosedur pengukuran dicatat sesuai panduan yang digunakan.",
  );

  return {
    childSummary: `Ringkasan ini menggunakan data untuk ${child.code} (${child.name}), usia ${ageAtExamination}. Data berasal dari pemeriksaan ${screening.examinationDate} dan keterangan yang dimasukkan mahasiswa.`,
    anthropometry: {
      examinationDate: screening.examinationDate,
      weight: screening.weight,
      height: screening.height,
      measurementMethod:
        screening.measurementMethod === "lying" ? "Terlentang" : "Berdiri",
      clinicalStatus: "Analisis antropometri klinis belum tersedia.",
    },
    reportedInformation,
    educationalInterpretation: [
      "Ringkasan ini mengorganisasi catatan pemeriksaan untuk diskusi akademik; bukan penilaian status gizi atau diagnosis.",
      history.length > 1
        ? `Terdapat ${history.length} catatan pada riwayat anak yang dapat ditinjau secara deskriptif. Perbedaan angka tidak ditafsirkan sebagai perubahan status klinis.`
        : "Riwayat hanya memuat satu catatan pemeriksaan, sehingga tren belum dapat ditinjau.",
    ],
    potentialFactors,
    potentialImpacts:
      "Dampak spesifik terhadap kondisi anak tidak dapat disimpulkan dari catatan ini. Dalam pembelajaran, hubungan antara asupan, kesehatan, lingkungan, dan pertumbuhan perlu dikaji melalui sumber ilmiah serta konteks individual.",
    recommendations: [
      "Tinjau kelengkapan data dan bedakan hasil pengukuran dari laporan pengasuh.",
      "Bahas aspek yang tercatat secara netral bersama dosen pembimbing, tanpa menyatakan hubungan sebab-akibat.",
      "Gunakan sumber pertumbuhan tervalidasi dan arahan tenaga kesehatan untuk pertanyaan klinis.",
    ],
    questionsToVerify: [...new Set(questionsToVerify)],
    conversationSummary: getConversationSummary(screening.id, conversations),
  };
}
