import type { ScreeningReview } from "@/types/screening";

export const screeningReviews: ScreeningReview[] = [
  {
    id: "review-2026-002",
    screeningId: "skrining-2026-002",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Pencatatan sudah terstruktur. Bedakan dengan jelas informasi pengasuh dari hasil pengukuran.",
    riskFactorFeedback:
      "Bahas pola makan dan riwayat kesehatan sebagai aspek untuk ditinjau, bukan sebagai penyebab yang telah terbukti.",
    recommendation:
      "Lengkapi konteks frekuensi makan dari wawancara dan gunakan sumber pembelajaran yang dapat dipertanggungjawabkan.",
    followUpQuestions:
      "Bagaimana variasi menu dan sumber informasi yang digunakan pengasuh?",
    status: "reviewed",
    createdAt: "2026-09-18T10:00:00+07:00",
    updatedAt: "2026-09-18T10:00:00+07:00",
  },
  {
    id: "review-2026-004",
    screeningId: "skrining-2026-004",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Beberapa informasi masih terlalu umum untuk mendukung refleksi akademik.",
    riskFactorFeedback:
      "Hindari menyebut kondisi sanitasi atau ekonomi sebagai risiko individual tanpa bukti yang memadai.",
    recommendation:
      "Perjelas sumber informasi dan catat hal yang belum dapat dikonfirmasi.",
    followUpQuestions:
      "Informasi apa yang perlu diklarifikasi kembali bersama pengasuh?",
    status: "revision_requested",
    createdAt: "2026-10-03T11:15:00+07:00",
    updatedAt: "2026-10-03T11:15:00+07:00",
  },
  {
    id: "review-2026-005",
    screeningId: "skrining-2026-005",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Ringkasan pemeriksaan telah memisahkan data pengukuran dan keterangan keluarga.",
    riskFactorFeedback:
      "Interpretasi faktor sudah berhati-hati; pertahankan bahasa yang tidak menyatakan sebab-akibat.",
    recommendation:
      "Lanjutkan diskusi edukatif dengan mengacu pada sumber pertumbuhan tervalidasi.",
    followUpQuestions:
      "Apakah prosedur dan alat pengukuran sudah dicatat dengan lengkap?",
    status: "reviewed",
    createdAt: "2026-10-09T14:00:00+07:00",
    updatedAt: "2026-10-09T14:00:00+07:00",
  },
  {
    id: "review-2026-007",
    screeningId: "skrining-2026-007",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Catatan lanjutan membantu menjelaskan konteks pemeriksaan secara akademik.",
    riskFactorFeedback:
      "Gunakan konteks lingkungan untuk menyusun pertanyaan, bukan untuk menyimpulkan penyebab.",
    recommendation:
      "Bandingkan pencatatan antar-kunjungan secara deskriptif dan diskusikan batasannya.",
    followUpQuestions:
      "Bagian mana dari riwayat pengasuhan yang masih membutuhkan konfirmasi?",
    status: "reviewed",
    createdAt: "2026-10-22T09:20:00+07:00",
    updatedAt: "2026-10-22T09:20:00+07:00",
  },
  {
    id: "review-2026-009",
    screeningId: "skrining-2026-009",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Pemeriksaan lanjutan sudah menunjukkan pemisahan antara data aktual dan catatan sebelumnya.",
    riskFactorFeedback:
      "Jangan menarik kesimpulan klinis dari perubahan angka tanpa standar dan konteks yang sesuai.",
    recommendation:
      "Gunakan riwayat ini sebagai latihan pencatatan dan tinjau konsistensi metode pengukuran.",
    followUpQuestions:
      "Apakah posisi pengukuran dan instrumen yang digunakan sama pada kedua kunjungan?",
    status: "reviewed",
    createdAt: "2026-10-16T13:30:00+07:00",
    updatedAt: "2026-10-16T13:30:00+07:00",
  },
  {
    id: "review-2026-010",
    screeningId: "skrining-2026-010",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Data terbaru sudah dicatat dengan ringkas dan konsisten.",
    riskFactorFeedback:
      "Keterangan keluarga tetap merupakan laporan, bukan hasil pemeriksaan klinis.",
    recommendation:
      "Pertahankan pencatatan sumber dan tanggal setiap informasi.",
    followUpQuestions:
      "Kapan informasi pola makan terakhir kali dikonfirmasi?",
    status: "reviewed",
    createdAt: "2026-11-04T08:45:00+07:00",
    updatedAt: "2026-11-04T08:45:00+07:00",
  },
  {
    id: "review-2026-012",
    screeningId: "skrining-2026-012",
    lecturerId: "dosen@example.com",
    lecturerName: "Siti Rahmawati, M.Kes.",
    feedback:
      "Mohon lengkapi konteks beberapa catatan sebelum menyusun interpretasi akademik.",
    riskFactorFeedback:
      "Jangan menganggap perubahan kondisi lingkungan sebagai faktor penyebab tanpa penelusuran lanjutan.",
    recommendation:
      "Klarifikasi informasi sumber air dan riwayat layanan secara netral.",
    followUpQuestions:
      "Apa saja pertanyaan tindak lanjut yang dapat diajukan tanpa mengarahkan jawaban?",
    status: "revision_requested",
    createdAt: "2026-11-13T10:10:00+07:00",
    updatedAt: "2026-11-13T10:10:00+07:00",
  },
];
