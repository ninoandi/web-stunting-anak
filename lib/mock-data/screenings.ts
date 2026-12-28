import type { ScreeningRecord } from "@/types/screening";

export const screeningRecords: ScreeningRecord[] = [
  {
    id: "skrining-2026-001",
    childId: "anak-001",
    studentId: "mahasiswa@example.com",
    studentName: "Serenity",
    examinationDate: "2026-09-10",
    weight: 10.1,
    height: 79.4,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Pengasuh menyampaikan anak pernah mendapat ASI; rincian durasi belum dicatat.",
    dietaryPattern:
      "Keluarga menyampaikan anak makan bersama keluarga dengan menu rumahan.",
    diseaseHistory:
      "Tidak ada riwayat yang dicatat pada kunjungan simulasi ini.",
    sanitationCondition:
      "Keluarga menggunakan jamban rumah tangga dan sumber air yang tersedia di lingkungan.",
    socioeconomicCondition:
      "Keluarga mengandalkan penghasilan tidak tetap dan memiliki dukungan keluarga sekitar.",
    observationNotes:
      "Catatan simulasi anonim untuk latihan pengisian dan peninjauan data.",
    reviewStatus: "pending",
    createdAt: "2026-09-10T09:10:00+07:00",
    updatedAt: "2026-09-10T09:10:00+07:00",
  },
  {
    id: "skrining-2026-002",
    childId: "anak-002",
    studentId: "mhs-002",
    studentName: "Nadia Putri",
    examinationDate: "2026-09-17",
    weight: 12.6,
    height: 88.1,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Pengasuh menyampaikan ASI diberikan pada masa awal kehidupan.",
    dietaryPattern:
      "Anak makan tiga kali sehari dengan variasi menu yang berubah mengikuti ketersediaan bahan.",
    diseaseHistory:
      "Pengasuh menyampaikan pernah ada keluhan ringan; rincian tidak dicatat.",
    sanitationCondition:
      "Keluarga memiliki akses air rumah tangga dan jamban.",
    socioeconomicCondition:
      "Keluarga bekerja di sektor perdagangan kecil.",
    observationNotes:
      "Kunjungan edukatif fiktif; catatan tidak digunakan untuk diagnosis.",
    reviewStatus: "reviewed",
    createdAt: "2026-09-17T08:30:00+07:00",
    updatedAt: "2026-09-18T10:00:00+07:00",
  },
  {
    id: "skrining-2026-003",
    childId: "anak-003",
    studentId: "mhs-003",
    studentName: "Rizky Maulana",
    examinationDate: "2026-09-23",
    weight: 8.5,
    height: 72.8,
    measurementMethod: "lying",
    breastfeedingHistory:
      "Pengasuh menyampaikan riwayat pemberian ASI, tanpa rincian durasi.",
    dietaryPattern:
      "Keluarga sedang mengenalkan beberapa pilihan makanan keluarga secara bertahap.",
    diseaseHistory:
      "Tidak ada informasi riwayat penyakit yang dicatat pada simulasi.",
    sanitationCondition:
      "Keluarga menggunakan fasilitas sanitasi bersama di lingkungan.",
    socioeconomicCondition:
      "Keluarga tinggal bersama kerabat dan berbagi pengeluaran rumah tangga.",
    observationNotes:
      "Mahasiswa mencatat bahwa riwayat konsumsi perlu dikonfirmasi kembali.",
    reviewStatus: "pending",
    createdAt: "2026-09-23T10:20:00+07:00",
    updatedAt: "2026-09-23T10:20:00+07:00",
  },
  {
    id: "skrining-2026-004",
    childId: "anak-004",
    studentId: "mhs-004",
    studentName: "Ayu Lestari",
    examinationDate: "2026-10-02",
    weight: 13.2,
    height: 95.0,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Informasi riwayat ASI belum dilengkapi pada catatan simulasi.",
    dietaryPattern:
      "Pengasuh menyampaikan jadwal makan berubah saat hari kerja.",
    diseaseHistory:
      "Pengasuh menyampaikan pernah ada kunjungan layanan kesehatan; detail tidak dicatat.",
    sanitationCondition:
      "Sumber air rumah tangga tersedia, tetapi pasokan dapat berubah pada musim kemarau.",
    socioeconomicCondition:
      "Keluarga memiliki beberapa sumber pendapatan informal.",
    observationNotes:
      "Diperlukan klarifikasi pada beberapa kolom survei untuk latihan akademik.",
    reviewStatus: "revision_requested",
    createdAt: "2026-10-02T09:05:00+07:00",
    updatedAt: "2026-10-03T11:15:00+07:00",
  },
  {
    id: "skrining-2026-005",
    childId: "anak-005",
    studentId: "mahasiswa@example.com",
    studentName: "Serenity",
    examinationDate: "2026-10-08",
    weight: 9.9,
    height: 76.4,
    measurementMethod: "lying",
    breastfeedingHistory:
      "Pengasuh menyampaikan anak pernah menerima ASI dan makanan pendamping.",
    dietaryPattern:
      "Menu harian mencakup bahan pangan lokal yang tersedia di rumah.",
    diseaseHistory:
      "Tidak ada riwayat yang dicatat dalam simulasi pemeriksaan ini.",
    sanitationCondition:
      "Keluarga menggunakan jamban dan mengakses air dari fasilitas lingkungan.",
    socioeconomicCondition:
      "Keluarga memiliki dukungan kerabat untuk kebutuhan pengasuhan.",
    observationNotes:
      "Data anonim untuk demonstrasi. Informasi sosial tidak mewakili keluarga nyata.",
    reviewStatus: "reviewed",
    createdAt: "2026-10-08T08:45:00+07:00",
    updatedAt: "2026-10-09T14:00:00+07:00",
  },
  {
    id: "skrining-2026-006",
    childId: "anak-006",
    studentId: "mhs-002",
    studentName: "Nadia Putri",
    examinationDate: "2026-10-14",
    weight: 11.6,
    height: 84.6,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Pengasuh menyampaikan anak pernah mendapat ASI; catatan durasi tidak tersedia.",
    dietaryPattern:
      "Anak mengonsumsi makanan rumah dan sesekali makanan yang dibeli di sekitar rumah.",
    diseaseHistory:
      "Tidak ada informasi yang dicatat mengenai riwayat penyakit.",
    sanitationCondition:
      "Keluarga menggunakan jamban rumah tangga.",
    socioeconomicCondition:
      "Orang tua bekerja dengan jam kerja yang bervariasi.",
    observationNotes:
      "Pengasuh bersedia melengkapi cerita pola makan pada sesi edukasi berikutnya.",
    reviewStatus: "pending",
    createdAt: "2026-10-14T10:05:00+07:00",
    updatedAt: "2026-10-14T10:05:00+07:00",
  },
  {
    id: "skrining-2026-007",
    childId: "anak-007",
    studentId: "mhs-003",
    studentName: "Rizky Maulana",
    examinationDate: "2026-10-21",
    weight: 8.4,
    height: 68.5,
    measurementMethod: "lying",
    breastfeedingHistory:
      "Riwayat pemberian ASI dicatat berdasarkan keterangan pengasuh.",
    dietaryPattern:
      "Keluarga sedang menyesuaikan jadwal makan dengan rutinitas harian.",
    diseaseHistory:
      "Pengasuh tidak menyebutkan riwayat yang perlu dicatat pada kunjungan simulasi.",
    sanitationCondition:
      "Keluarga menggunakan jamban bersama di lingkungan.",
    socioeconomicCondition:
      "Keluarga tinggal dekat kerabat yang membantu pengasuhan.",
    observationNotes:
      "Pengukuran dicatat sebagai data latihan dan perlu mengikuti prosedur pengukuran resmi.",
    reviewStatus: "reviewed",
    createdAt: "2026-10-21T08:50:00+07:00",
    updatedAt: "2026-10-22T09:20:00+07:00",
  },
  {
    id: "skrining-2026-008",
    childId: "anak-008",
    studentId: "mhs-004",
    studentName: "Ayu Lestari",
    examinationDate: "2026-10-30",
    weight: 14.1,
    height: 98.2,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Catatan riwayat ASI belum tersedia pada formulir simulasi.",
    dietaryPattern:
      "Keluarga menyiapkan makanan di rumah dan menyesuaikan menu dengan bahan yang ada.",
    diseaseHistory:
      "Tidak ada informasi riwayat penyakit yang dicantumkan.",
    sanitationCondition:
      "Keluarga memiliki akses jamban rumah tangga dan sumber air lingkungan.",
    socioeconomicCondition:
      "Keluarga menjalankan usaha rumahan.",
    observationNotes:
      "Mahasiswa mencatat perlunya menanyakan kembali riwayat ASI dengan persetujuan pengasuh.",
    reviewStatus: "pending",
    createdAt: "2026-10-30T09:40:00+07:00",
    updatedAt: "2026-10-30T09:40:00+07:00",
  },
  {
    id: "skrining-2026-009",
    childId: "anak-001",
    studentId: "mahasiswa@example.com",
    studentName: "Serenity",
    examinationDate: "2026-10-15",
    weight: 10.4,
    height: 80.2,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Pengasuh mengonfirmasi kembali ringkasan riwayat ASI sebelumnya.",
    dietaryPattern:
      "Keluarga mencoba mempertahankan waktu makan bersama.",
    diseaseHistory:
      "Tidak ada tambahan informasi riwayat yang dicatat.",
    sanitationCondition:
      "Kondisi sanitasi dicatat sama seperti kunjungan sebelumnya dan perlu dikonfirmasi berkala.",
    socioeconomicCondition:
      "Keterangan umum keluarga ditinjau kembali bersama pengasuh.",
    observationNotes:
      "Pemeriksaan lanjutan fiktif untuk menunjukkan riwayat pengukuran pada satu anak.",
    reviewStatus: "reviewed",
    createdAt: "2026-10-15T09:15:00+07:00",
    updatedAt: "2026-10-16T13:30:00+07:00",
  },
  {
    id: "skrining-2026-010",
    childId: "anak-002",
    studentId: "mhs-002",
    studentName: "Nadia Putri",
    examinationDate: "2026-11-03",
    weight: 12.8,
    height: 89.2,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Riwayat ASI merujuk pada catatan kunjungan sebelumnya.",
    dietaryPattern:
      "Pengasuh menyampaikan variasi menu keluarga bertambah pada beberapa hari.",
    diseaseHistory:
      "Tidak ada informasi baru yang dicatat.",
    sanitationCondition:
      "Keluarga menggunakan fasilitas sanitasi yang sama.",
    socioeconomicCondition:
      "Keluarga menyampaikan jadwal kerja masih berubah-ubah.",
    observationNotes:
      "Pencatatan fiktif untuk melengkapi contoh pemeriksaan berkala.",
    reviewStatus: "reviewed",
    createdAt: "2026-11-03T10:00:00+07:00",
    updatedAt: "2026-11-04T08:45:00+07:00",
  },
  {
    id: "skrining-2026-011",
    childId: "anak-005",
    studentId: "mahasiswa@example.com",
    studentName: "Serenity",
    examinationDate: "2026-11-09",
    weight: 10.2,
    height: 77.1,
    measurementMethod: "lying",
    breastfeedingHistory:
      "Pengasuh menyampaikan tidak ada perubahan informasi pada riwayat ASI.",
    dietaryPattern:
      "Keluarga menyebutkan anak ikut makan bersama pada sebagian besar waktu makan.",
    diseaseHistory:
      "Riwayat penyakit tidak diperbarui pada kunjungan simulasi ini.",
    sanitationCondition:
      "Keluarga menyampaikan akses sanitasi masih sama.",
    socioeconomicCondition:
      "Dukungan pengasuhan keluarga masih tersedia.",
    observationNotes:
      "Pemeriksaan terbaru fiktif; hasil hanya menyimpan data pengukuran dan survei.",
    reviewStatus: "pending",
    createdAt: "2026-11-09T08:35:00+07:00",
    updatedAt: "2026-11-09T08:35:00+07:00",
  },
  {
    id: "skrining-2026-012",
    childId: "anak-004",
    studentId: "mhs-004",
    studentName: "Ayu Lestari",
    examinationDate: "2026-11-12",
    weight: 13.6,
    height: 96.1,
    measurementMethod: "standing",
    breastfeedingHistory:
      "Informasi riwayat ASI masih perlu dilengkapi melalui konfirmasi pengasuh.",
    dietaryPattern:
      "Pengasuh menyampaikan jadwal makan mulai lebih teratur.",
    diseaseHistory:
      "Catatan kunjungan layanan belum dilengkapi.",
    sanitationCondition:
      "Kondisi sumber air musiman masih perlu ditanyakan.",
    socioeconomicCondition:
      "Keluarga menyampaikan dukungan tetangga untuk pengasuhan.",
    observationNotes:
      "Tindak lanjut akademik berfokus pada kelengkapan informasi, bukan penilaian klinis.",
    reviewStatus: "revision_requested",
    createdAt: "2026-11-12T09:25:00+07:00",
    updatedAt: "2026-11-13T10:10:00+07:00",
  },
];
