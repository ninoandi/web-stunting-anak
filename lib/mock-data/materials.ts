import type { LearningMaterial, MaterialCategory } from "@/types/learning-material";

export type {
  LearningMaterial,
  MaterialCategory,
  MaterialDocumentType,
} from "@/types/learning-material";

export const materialCategories: MaterialCategory[] = [
  "Dasar Stunting",
  "Faktor Penyebab",
  "Antropometri",
  "Gizi dan Nutrisi",
  "Pencegahan",
  "Penanganan",
];

export const learningMaterials: LearningMaterial[] = [
  {
    id: "pengantar-stunting",
    slug: "pengantar-stunting",
    title: "Pengantar Stunting",
    description:
      "Mengenal konsep stunting, dampaknya, serta pentingnya pendekatan yang berpusat pada anak dan keluarga.",
    fullDescription:
      "Materi pengantar ini membantu mahasiswa memahami stunting sebagai isu tumbuh kembang yang dipengaruhi beragam faktor. Pembahasan mencakup istilah dasar, dampak lintas tahap kehidupan, serta peran tenaga kesehatan dalam komunikasi dan edukasi yang empatik. Materi ini bersifat akademik dan tidak digunakan untuk menetapkan diagnosis.",
    category: "Dasar Stunting",
    author: "Siti Rahmawati, M.Kes.",
    publishedAt: "2026-10-12",
    documentType: "PDF",
    fileName: "pengantar-stunting.pdf",
    fileSize: "1,1 KB",
    fileUrl: "/documents/pengantar-stunting.pdf",
    readingDuration: 12,
    summary: [
      "Pengertian dan istilah dasar terkait stunting.",
      "Dampak stunting terhadap tumbuh kembang sepanjang kehidupan.",
      "Peran edukasi dan kolaborasi dalam pendampingan keluarga.",
    ],
  },
  {
    id: "faktor-risiko-stunting",
    slug: "faktor-risiko-stunting",
    title: "Faktor Risiko Stunting",
    description:
      "Tinjauan faktor yang saling berkaitan pada tingkat individu, keluarga, lingkungan, dan layanan.",
    fullDescription:
      "Bahan ajar ini mengulas faktor risiko secara menyeluruh, bukan sebagai penyebab tunggal. Mahasiswa diajak mengenali hubungan antara kondisi kesehatan ibu dan anak, praktik pengasuhan, ketahanan pangan keluarga, sanitasi, serta akses terhadap layanan. Diskusi menekankan pentingnya memahami konteks keluarga tanpa menyederhanakan masalah.",
    category: "Faktor Penyebab",
    author: "Dewi Anggraini, S.Gz., M.Kes.",
    publishedAt: "2026-10-18",
    documentType: "Artikel",
    readingDuration: 15,
    summary: [
      "Faktor risiko dapat berinteraksi dan berubah sepanjang waktu.",
      "Kondisi keluarga dan lingkungan perlu dipahami secara kontekstual.",
      "Pendekatan lintas sektor mendukung upaya pencegahan.",
    ],
  },
  {
    id: "antropometri-anak",
    slug: "antropometri-anak",
    title: "Antropometri Anak",
    description:
      "Pengenalan prinsip pengukuran antropometri dan pentingnya prosedur yang konsisten.",
    fullDescription:
      "Materi ini memperkenalkan antropometri sebagai salah satu bagian dari pemantauan pertumbuhan. Mahasiswa mempelajari persiapan alat, prinsip ketelitian, pencatatan hasil, dan sumber kesalahan pengukuran. Interpretasi klinis harus menggunakan standar pertumbuhan yang tervalidasi dan dilakukan sesuai kewenangan.",
    category: "Antropometri",
    author: "Rina Kurniasih, S.Kep., Ns., M.Kep.",
    publishedAt: "2026-10-22",
    documentType: "Artikel",
    readingDuration: 18,
    summary: [
      "Persiapan alat dan lingkungan pengukuran yang sesuai.",
      "Konsistensi prosedur membantu mengurangi kesalahan pencatatan.",
      "Pengukuran edukatif bukan pengganti penilaian tenaga kesehatan.",
    ],
  },
  {
    id: "gizi-seimbang-anak",
    slug: "gizi-seimbang-anak",
    title: "Gizi Seimbang pada Anak",
    description:
      "Prinsip pemenuhan gizi anak melalui pilihan pangan beragam dan praktik makan yang responsif.",
    fullDescription:
      "Bahan pembelajaran ini mengajak mahasiswa meninjau prinsip gizi seimbang dalam kehidupan sehari-hari. Materi meliputi keragaman pangan, pola makan sesuai tahap tumbuh kembang, kebersihan pangan, dan komunikasi yang tidak menghakimi. Contoh yang diberikan perlu disesuaikan dengan kebutuhan serta sumber daya keluarga.",
    category: "Gizi dan Nutrisi",
    author: "Dewi Anggraini, S.Gz., M.Kes.",
    publishedAt: "2026-10-26",
    documentType: "Artikel",
    readingDuration: 14,
    summary: [
      "Pola makan beragam mendukung pemenuhan kebutuhan gizi.",
      "Praktik makan perlu memperhatikan tahap tumbuh kembang anak.",
      "Edukasi mempertimbangkan budaya dan sumber daya keluarga.",
    ],
  },
  {
    id: "pencegahan-stunting",
    slug: "pencegahan-stunting",
    title: "Pencegahan Stunting",
    description:
      "Mengenal upaya promotif dan preventif yang melibatkan keluarga serta komunitas.",
    fullDescription:
      "Materi ini menyajikan gambaran upaya pencegahan stunting melalui edukasi, dukungan keluarga, lingkungan yang sehat, dan pemanfaatan layanan kesehatan. Mahasiswa diajak melihat pencegahan sebagai proses berkelanjutan yang memerlukan kerja sama antarprofesi dan keterlibatan masyarakat.",
    category: "Pencegahan",
    author: "Siti Rahmawati, M.Kes.",
    publishedAt: "2026-10-30",
    documentType: "Artikel",
    readingDuration: 16,
    summary: [
      "Pencegahan memerlukan kesinambungan dukungan untuk keluarga.",
      "Peran komunitas dan layanan saling melengkapi.",
      "Komunikasi yang jelas membantu keluarga mengambil keputusan.",
    ],
  },
  {
    id: "pemantauan-pertumbuhan",
    slug: "pemantauan-pertumbuhan",
    title: "Pemantauan Pertumbuhan Anak",
    description:
      "Memahami tujuan pemantauan berkala dan cara menyampaikan informasi secara bertanggung jawab.",
    fullDescription:
      "Bahan ini menguraikan tujuan pemantauan pertumbuhan dalam mendukung deteksi dini dan tindak lanjut oleh tenaga kesehatan. Mahasiswa mempelajari pentingnya pencatatan yang tertib, komunikasi hasil yang mudah dimengerti, dan rujukan sesuai prosedur apabila ditemukan kebutuhan tindak lanjut.",
    category: "Antropometri",
    author: "Rina Kurniasih, S.Kep., Ns., M.Kep.",
    publishedAt: "2026-11-02",
    documentType: "Artikel",
    readingDuration: 13,
    summary: [
      "Pemantauan dilakukan berkala dengan pencatatan yang konsisten.",
      "Hasil perlu dijelaskan dengan bahasa yang mudah dipahami.",
      "Tindak lanjut mengikuti prosedur dan kewenangan tenaga kesehatan.",
    ],
  },
  {
    id: "1000-hari-pertama",
    slug: "1000-hari-pertama",
    title: "Dukungan pada 1.000 Hari Pertama Kehidupan",
    description:
      "Ringkasan dukungan kesehatan dan pengasuhan sejak masa kehamilan hingga awal kehidupan anak.",
    fullDescription:
      "Topik ini membahas kesinambungan dukungan selama masa kehamilan, persalinan, dan periode awal kehidupan anak. Mahasiswa meninjau komunikasi antar layanan, dukungan menyusui, pemenuhan gizi, dan keterlibatan keluarga sebagai bagian dari pembelajaran kesehatan masyarakat.",
    category: "Pencegahan",
    author: "Maya Puspitasari, S.Tr.Keb., M.Kes.",
    publishedAt: "2026-11-04",
    documentType: "Artikel",
    readingDuration: 17,
    summary: [
      "Dukungan kesehatan dimulai sejak masa kehamilan.",
      "Layanan dan keluarga berperan sepanjang tahap awal kehidupan.",
      "Kebutuhan setiap keluarga perlu dipahami secara individual.",
    ],
  },
  {
    id: "sanitasi-lingkungan",
    slug: "sanitasi-lingkungan",
    title: "Sanitasi Lingkungan dan Kesehatan Anak",
    description:
      "Mengenal kaitan lingkungan sehat, kebersihan, dan dukungan tumbuh kembang anak.",
    fullDescription:
      "Materi ini memberikan pengantar tentang kondisi lingkungan yang mendukung kesehatan anak, termasuk akses air bersih, sanitasi, dan kebiasaan kebersihan. Diskusi kelas menekankan pendekatan yang memahami kondisi setempat dan menghindari menyalahkan keluarga.",
    category: "Faktor Penyebab",
    author: "Bambang Santoso, SKM., M.Kes.",
    publishedAt: "2026-11-06",
    documentType: "Artikel",
    readingDuration: 11,
    summary: [
      "Lingkungan sehat merupakan bagian dari dukungan tumbuh kembang.",
      "Kondisi sanitasi berkaitan dengan faktor kesehatan yang lebih luas.",
      "Edukasi perlu mempertimbangkan akses dan kondisi setempat.",
    ],
  },
  {
    id: "komunikasi-keluarga",
    slug: "komunikasi-keluarga",
    title: "Komunikasi Edukatif dengan Keluarga",
    description:
      "Strategi percakapan empatik untuk mendukung keluarga dalam memahami tumbuh kembang anak.",
    fullDescription:
      "Materi ini membantu mahasiswa berlatih menyampaikan informasi kesehatan dengan empati, mendengarkan kebutuhan keluarga, dan memeriksa pemahaman. Contoh percakapan digunakan sebagai bahan latihan dan perlu disesuaikan dengan latar belakang serta pilihan keluarga.",
    category: "Penanganan",
    author: "Ayu Lestari, S.Kep., Ns., M.Kep.",
    publishedAt: "2026-11-08",
    documentType: "Artikel",
    readingDuration: 10,
    summary: [
      "Dengarkan kebutuhan dan prioritas keluarga terlebih dahulu.",
      "Gunakan bahasa sederhana dan hindari istilah yang menghakimi.",
      "Ajak keluarga menyusun langkah yang realistis bersama.",
    ],
  },
  {
    id: "pemberian-makan-responsif",
    slug: "pemberian-makan-responsif",
    title: "Praktik Pemberian Makan Responsif",
    description:
      "Pengenalan suasana makan yang positif dan respons terhadap isyarat anak.",
    fullDescription:
      "Topik ini membahas pendekatan pemberian makan yang memperhatikan isyarat lapar dan kenyang serta menciptakan interaksi positif. Materi merupakan pengantar akademik; saran khusus mengenai kesulitan makan perlu melibatkan tenaga kesehatan yang sesuai.",
    category: "Gizi dan Nutrisi",
    author: "Dewi Anggraini, S.Gz., M.Kes.",
    publishedAt: "2026-11-10",
    documentType: "Artikel",
    readingDuration: 12,
    summary: [
      "Suasana makan yang positif mendukung kebiasaan makan anak.",
      "Pengasuh dapat memperhatikan isyarat lapar dan kenyang.",
      "Kebutuhan khusus memerlukan konsultasi dengan tenaga kesehatan.",
    ],
  },
  {
    id: "kolaborasi-layanan",
    slug: "kolaborasi-layanan",
    title: "Kolaborasi Layanan untuk Tumbuh Kembang",
    description:
      "Contoh kolaborasi tenaga kesehatan, kader, dan keluarga dalam pendampingan anak.",
    fullDescription:
      "Bahan ajar ini mengulas koordinasi antar pihak dalam mendukung tumbuh kembang. Mahasiswa diajak memetakan peran layanan kesehatan, kader, dan keluarga, serta berlatih menyusun komunikasi rujukan yang menjaga privasi dan menghormati keputusan keluarga.",
    category: "Penanganan",
    author: "Bambang Santoso, SKM., M.Kes.",
    publishedAt: "2026-11-12",
    documentType: "Artikel",
    readingDuration: 15,
    summary: [
      "Kolaborasi memperjelas peran dan kesinambungan dukungan.",
      "Informasi keluarga disampaikan dengan memperhatikan privasi.",
      "Komunikasi rujukan yang baik membantu koordinasi layanan.",
    ],
  },
  {
    id: "edukasi-komunitas",
    slug: "edukasi-komunitas",
    title: "Merancang Edukasi Kesehatan di Komunitas",
    description:
      "Langkah awal merancang kegiatan edukasi yang relevan dengan kebutuhan komunitas.",
    fullDescription:
      "Materi penutup ini membahas identifikasi kebutuhan belajar, penyusunan tujuan kegiatan, pemilihan media, serta evaluasi sederhana. Mahasiswa berlatih membuat rancangan edukasi yang partisipatif bersama komunitas dan menghargai konteks lokal.",
    category: "Pencegahan",
    author: "Ayu Lestari, S.Kep., Ns., M.Kep.",
    publishedAt: "2026-11-14",
    documentType: "Artikel",
    readingDuration: 14,
    summary: [
      "Kegiatan dimulai dengan memahami kebutuhan belajar komunitas.",
      "Tujuan dan media disesuaikan dengan peserta.",
      "Umpan balik membantu memperbaiki kegiatan selanjutnya.",
    ],
  },
];
