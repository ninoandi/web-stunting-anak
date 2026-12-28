import type {
  AIConversationContext,
} from "@/types/ai-conversation";
import type { AIMessage } from "@/types/ai-message";
import type { ChildProfile, ScreeningRecord } from "@/types/screening";

type AIResponseTopic =
  | "factors"
  | "diet"
  | "disease"
  | "sanitation"
  | "socioeconomic"
  | "breastfeeding"
  | "growth"
  | "education"
  | "general";

type MockAIResponseInput = {
  message: string;
  screening: ScreeningRecord;
  child: ChildProfile;
  ageAtExamination: string;
  history: ScreeningRecord[];
  conversationContext: AIConversationContext;
  messages: AIMessage[];
};

const emptyValue = "Belum diisi";

function valueOrMissing(value: string) {
  return value.trim() || emptyValue;
}

function identifyTopic(message: string): AIResponseTopic {
  const normalized = message.toLocaleLowerCase("id-ID");
  if (
    ["faktor", "pengaruh", "berpengaruh", "penyebab", "sebab"].some((word) =>
      normalized.includes(word),
    )
  ) {
    return "factors";
  }
  if (
    ["pola makan", "makan", "menu", "asupan", "makanan", "nutrisi"].some((word) =>
      normalized.includes(word),
    )
  ) {
    return "diet";
  }
  if (
    ["penyakit", "sakit", "infeksi", "riwayat medis"].some((word) =>
      normalized.includes(word),
    )
  ) {
    return "disease";
  }
  if (
    ["sanitasi", "air bersih", "jamban", "lingkungan"].some((word) =>
      normalized.includes(word),
    )
  ) {
    return "sanitation";
  }
  if (
    ["ekonomi", "pendapatan", "sosial", "pekerjaan keluarga"].some((word) =>
      normalized.includes(word),
    )
  ) {
    return "socioeconomic";
  }
  if (
    ["rekomendasi", "saran", "edukasi", "tindak lanjut", "selanjutnya"].some(
      (word) => normalized.includes(word),
    )
  ) {
    return "education";
  }
  const words = normalized.split(/[^a-z0-9]+/);
  if (
    ["asi", "menyusui", "menyusu", "breastfeeding"].some((word) =>
      words.includes(word),
    )
  ) {
    return "breastfeeding";
  }
  if (
    ["tumbuh", "pertumbuhan", "perkembangan", "berat", "tinggi", "antropometri", "dampak"].some(
      (word) => normalized.includes(word),
    )
  ) {
    return "growth";
  }
  return "general";
}

function getTopicValue(
  topic: AIResponseTopic,
  screening: ScreeningRecord,
) {
  switch (topic) {
    case "diet":
      return screening.dietaryPattern;
    case "disease":
      return screening.diseaseHistory;
    case "sanitation":
      return screening.sanitationCondition;
    case "socioeconomic":
      return screening.socioeconomicCondition;
    case "breastfeeding":
      return screening.breastfeedingHistory;
    default:
      return "";
  }
}

function topicLabel(topic: AIResponseTopic) {
  const labels: Partial<Record<AIResponseTopic, string>> = {
    diet: "pola makan",
    disease: "riwayat penyakit",
    sanitation: "kondisi sanitasi",
    socioeconomic: "kondisi sosial ekonomi",
    breastfeeding: "riwayat pemberian ASI",
  };
  return labels[topic] ?? "informasi tersebut";
}

function formatFactor(label: string, value: string) {
  const normalized = valueOrMissing(value);
  const shortValue =
    normalized.length > 150
      ? `${normalized.slice(0, 147).trimEnd()}...`
      : normalized;
  return `${label}: ${shortValue.replace(/\.+$/, "")}`;
}

function isFollowUp(message: string) {
  return [
    "jelaskan lagi",
    "lebih lanjut",
    "maksudnya",
    "bagaimana dengan itu",
    "uraikan",
    "lanjutkan",
    "kenapa begitu",
  ].some((phrase) => message.toLocaleLowerCase("id-ID").includes(phrase));
}

function requestedDetailIsMissing(
  topic: AIResponseTopic,
  message: string,
  value: string,
) {
  const normalizedMessage = message.toLocaleLowerCase("id-ID");
  const normalizedValue = value.toLocaleLowerCase("id-ID");

  if (
    topic === "breastfeeding" &&
    ["berapa lama", "durasi", "kapan berhenti"].some((phrase) =>
      normalizedMessage.includes(phrase),
    ) &&
    ["belum dicatat", "belum tersedia", "tidak tersedia"].some((phrase) =>
      normalizedValue.includes(phrase),
    )
  ) {
    return "Rincian durasi pemberian ASI belum dicatat. Saya tidak dapat menentukan lamanya dari data ini. Informasi tersebut perlu dikonfirmasi kepada pengasuh.";
  }

  if (
    topic === "diet" &&
    ["berapa kali", "frekuensi", "jadwal makan", "jam makan"].some((phrase) =>
      normalizedMessage.includes(phrase),
    ) &&
    !["kali", "jadwal", "waktu"].some((phrase) =>
      normalizedValue.includes(phrase),
    )
  ) {
    return "Frekuensi atau jadwal makan belum dijelaskan pada catatan pemeriksaan ini. Saya tidak dapat menyimpulkannya; informasi tersebut perlu ditanyakan kembali.";
  }

  if (
    topic === "disease" &&
    ["penyakit apa", "sakit apa", "diagnosis"].some((phrase) =>
      normalizedMessage.includes(phrase),
    ) &&
    ["tidak ada riwayat yang dicatat", "belum dicatat", "belum tersedia"].some(
      (phrase) => normalizedValue.includes(phrase),
    )
  ) {
    return "Catatan ini tidak menyebutkan penyakit tertentu. Itu tidak cukup untuk menyimpulkan ada atau tidaknya penyakit; informasi tersebut perlu dikonfirmasi kepada pengasuh atau tenaga kesehatan.";
  }

  return "";
}

export function buildAIContextSummary(
  screening: ScreeningRecord,
  child: ChildProfile,
  ageAtExamination: string,
) {
  return [
    `Kode anak: ${child.code}`,
    `Usia saat pemeriksaan: ${ageAtExamination}`,
    `Tanggal pemeriksaan: ${screening.examinationDate}`,
    `Jenis kelamin: ${child.gender === "male" ? "Laki-laki" : "Perempuan"}`,
    `Berat: ${screening.weight} kg`,
    `Tinggi/panjang: ${screening.height} cm`,
    `Riwayat ASI: ${valueOrMissing(screening.breastfeedingHistory)}`,
    `Pola makan: ${valueOrMissing(screening.dietaryPattern)}`,
    `Riwayat penyakit: ${valueOrMissing(screening.diseaseHistory)}`,
    `Sanitasi: ${valueOrMissing(screening.sanitationCondition)}`,
    `Sosial ekonomi: ${valueOrMissing(screening.socioeconomicCondition)}`,
    `Catatan observasi: ${valueOrMissing(screening.observationNotes)}`,
  ].join("; ");
}

export function generateMockAIResponse({
  message,
  screening,
  child,
  ageAtExamination,
  history,
  conversationContext,
  messages,
}: MockAIResponseInput) {
  if (
    conversationContext.screeningId !== screening.id ||
    conversationContext.childId !== child.id
  ) {
    throw new Error("Konteks percakapan tidak sesuai dengan pemeriksaan ini.");
  }
  if (!conversationContext.summary.trim()) {
    throw new Error("Ringkasan konteks pemeriksaan belum tersedia.");
  }

  const previousQuestion = [...messages]
    .slice(0, -1)
    .reverse()
    .find((item) => item.role === "user");
  const directTopic = identifyTopic(message);
  const continuesConversation =
    isFollowUp(message) && Boolean(previousQuestion);
  const topic =
    directTopic === "general" && continuesConversation && previousQuestion
      ? identifyTopic(previousQuestion.content)
      : directTopic;
  const examinationLabel = `${child.code} (${ageAtExamination})`;

  if (topic === "factors") {
    if (continuesConversation) {
      return `Melanjutkan pembahasan faktor pada pemeriksaan ${examinationLabel}, catatan pola makan dan riwayat penyakit dapat dikaji bersama kondisi lingkungan serta sosial ekonomi yang tercatat. Keterangan tersebut membantu menyusun pertanyaan lanjutan, tetapi tidak membuktikan penyebab. Bagian mana yang ingin dibahas secara khusus?`;
    }

    const factors = [
      formatFactor("Pola makan", screening.dietaryPattern),
      formatFactor("Riwayat penyakit", screening.diseaseHistory),
      formatFactor("Kondisi sanitasi", screening.sanitationCondition),
      formatFactor("Kondisi sosial ekonomi", screening.socioeconomicCondition),
      formatFactor("Riwayat ASI", screening.breastfeedingHistory),
    ];
    return `Untuk pemeriksaan ${examinationLabel}, hal yang dapat dikaji dari catatan adalah ${factors.join("; ")}. Data ini hanya menjadi bahan diskusi, bukan bukti hubungan sebab-akibat atau diagnosis. Informasi mana yang ingin Anda telusuri lebih lanjut?`;
  }

  if (
    topic === "diet" ||
    topic === "disease" ||
    topic === "sanitation" ||
    topic === "socioeconomic" ||
    topic === "breastfeeding"
  ) {
    const value = getTopicValue(topic, screening).trim();
    if (!value) {
      return `Informasi ${topicLabel(topic)} belum tersedia pada pemeriksaan ${child.code}. Saya belum dapat mengulas bagian tersebut tanpa data. Anda dapat menambahkan keterangan yang diperoleh dari wawancara atau observasi, lalu meninjaunya bersama dosen pembimbing.`;
    }

    const missingDetail = requestedDetailIsMissing(topic, message, value);
    if (missingDetail) {
      return missingDetail;
    }
    if (continuesConversation) {
      return `Melanjutkan pembahasan ${topicLabel(topic)} pada pemeriksaan ${child.code}, catatan yang tersedia adalah: “${value}” Untuk kajian pembelajaran, Anda dapat membedakan informasi yang benar-benar tercatat dari hal yang masih perlu dikonfirmasi.`;
    }

    return `Pada pemeriksaan ${child.code}, catatan ${topicLabel(topic)} berbunyi: “${value}” Ini adalah informasi yang tercatat, bukan kesimpulan klinis. Untuk kajian pembelajaran, apa yang masih perlu dikonfirmasi dari pengasuh?`;
  }

  if (topic === "growth") {
    const historyDescription =
      history.length > 1
        ? `Terdapat ${history.length} catatan pemeriksaan yang dapat dibandingkan secara deskriptif pada tanggal pemeriksaan masing-masing.`
        : "Saat ini hanya ada satu catatan yang dapat ditinjau, sehingga belum cukup untuk menggambarkan tren.";
    return `Pada ${screening.examinationDate}, catatan ${child.code} memuat berat ${screening.weight} kg dan tinggi/panjang ${screening.height} cm. ${historyDescription} Angka ini tidak menetapkan status pertumbuhan; gunakan sumber pertumbuhan tervalidasi dan arahan tenaga kesehatan untuk penilaian klinis.`;
  }

  if (topic === "education") {
    return `Untuk pembelajaran pada pemeriksaan ${child.code}, Anda dapat: (1) memeriksa apakah informasi wawancara sudah lengkap, (2) membahas pola makan dan kondisi keluarga secara netral bersama dosen, dan (3) merujuk pertanyaan klinis kepada tenaga kesehatan yang kompeten. Respons ini tidak menentukan diagnosis atau tindakan medis.`;
  }

  return `Saya adalah StuntEdu AI, asisten pembelajaran untuk pemeriksaan ${child.code}. Saya dapat membantu mengkaji data yang tercatat seperti pola makan, riwayat penyakit, kondisi lingkungan, dan pengukuran, tanpa mendiagnosis. Apakah pertanyaan Anda berkaitan dengan salah satu bagian pemeriksaan ini?`;
}
