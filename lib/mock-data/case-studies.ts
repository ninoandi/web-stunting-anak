import type { CaseStudy } from "@/types/case-study";

export type { CaseDifficulty, CaseStudy } from "@/types/case-study";

export const caseStudyCategories = [
  "Pertumbuhan Anak",
  "Gizi Keluarga",
  "Sanitasi dan Lingkungan",
  "Pola Asuh",
  "Antropometri",
  "Pencegahan Stunting",
];

export const caseStudies: CaseStudy[] = [
  {
    id: "analisis-pertumbuhan-anak-dua-tahun",
    slug: "analisis-pertumbuhan-anak-dua-tahun",
    title: "Analisis Pertumbuhan Anak Usia 2 Tahun",
    description:
      "Latihan membaca catatan pertumbuhan dan merancang tindak lanjut bersama keluarga.",
    category: "Pertumbuhan Anak",
    difficulty: "Pemula",
    author: "Dra. Rina Wulandari, M.Kes.",
    publishedAt: "2026-10-12",
    estimatedDuration: 20,
    background:
      "Kasus pembelajaran fiktif ini berlatar kegiatan posyandu di sebuah desa di Kabupaten Sleman. Tujuannya adalah melatih mahasiswa meninjau informasi pertumbuhan secara menyeluruh, bukan menetapkan diagnosis.",
    caseDescription:
      "Seorang anak berusia sekitar dua tahun datang bersama pengasuhnya untuk kunjungan rutin. Keluarga membawa sebagian catatan sebelumnya, tetapi beberapa kunjungan tidak terdokumentasi. Pengasuh ingin memahami cara memantau pertumbuhan secara teratur.",
    supportingData: [
      "Catatan pengukuran pada buku KIA belum lengkap untuk seluruh kunjungan.",
      "Keluarga tinggal cukup jauh dari lokasi posyandu.",
      "Pengasuh bersedia mengikuti jadwal pemantauan yang lebih teratur.",
    ],
    riskFactors: [
      "Riwayat pemantauan pertumbuhan tidak berkesinambungan.",
      "Akses keluarga ke layanan posyandu menjadi tantangan.",
    ],
    analysisQuestions: [
      "Informasi tambahan apa yang perlu dikumpulkan sebelum menyusun tindak lanjut?",
      "Bagaimana tenaga kesehatan dapat membantu keluarga menjaga kesinambungan pemantauan?",
      "Bagaimana menyampaikan hasil pemantauan secara jelas dan tidak menghakimi?",
    ],
    discussion:
      "Catatan yang tidak lengkap perlu ditindaklanjuti dengan komunikasi yang empatik dan pengumpulan informasi secara bertahap. Mahasiswa sebaiknya membedakan data yang tersedia dari asumsi, lalu mengajak keluarga menyepakati rencana pemantauan.",
    recommendations: [
      "Tinjau catatan yang tersedia bersama keluarga dan lengkapi sesuai prosedur layanan.",
      "Sepakati pengingat atau jadwal kunjungan yang realistis.",
      "Koordinasikan tindak lanjut dengan kader atau petugas kesehatan setempat.",
    ],
    references: [
      "Kementerian Kesehatan Republik Indonesia, Buku Kesehatan Ibu dan Anak.",
      "WHO Child Growth Standards: Methods and Development.",
    ],
  },
  {
    id: "faktor-risiko-gizi-keluarga",
    slug: "faktor-risiko-gizi-keluarga",
    title: "Faktor Risiko Gizi dalam Keluarga",
    description:
      "Identifikasi kebiasaan makan, ketersediaan pangan, dan dukungan keluarga.",
    category: "Gizi Keluarga",
    difficulty: "Menengah",
    author: "Ns. Dimas Pratama, M.Gizi.",
    publishedAt: "2026-10-15",
    estimatedDuration: 25,
    background:
      "Skenario fiktif ini digunakan untuk membahas bagaimana rutinitas rumah tangga dan akses pangan dapat memengaruhi kebiasaan makan anak.",
    caseDescription:
      "Di sebuah keluarga di Kota Semarang, orang tua bekerja dengan jadwal berbeda. Anak lebih sering diasuh oleh anggota keluarga lain, sehingga waktu makan dan pilihan menu berubah-ubah.",
    supportingData: [
      "Keluarga menyiapkan makanan berdasarkan bahan yang tersedia pada hari itu.",
      "Anak kadang melewatkan waktu makan saat pengasuh berganti.",
      "Anggota keluarga menyampaikan keinginan untuk menyusun rutinitas makan.",
    ],
    riskFactors: [
      "Jadwal makan belum konsisten.",
      "Pembagian peran pengasuh belum disepakati.",
    ],
    analysisQuestions: [
      "Bagaimana cara menggali kebiasaan makan tanpa menyalahkan pengasuh?",
      "Sumber daya keluarga apa yang dapat dimanfaatkan untuk memperbaiki rutinitas?",
      "Siapa saja yang sebaiknya terlibat dalam penyusunan rencana keluarga?",
    ],
    discussion:
      "Pendekatan keluarga perlu mempertimbangkan waktu, kebiasaan, serta bahan pangan yang tersedia. Rencana yang disepakati bersama biasanya lebih mudah diterapkan daripada anjuran umum yang tidak sesuai konteks.",
    recommendations: [
      "Petakan rutinitas dan bahan pangan yang biasa digunakan keluarga.",
      "Susun jadwal makan sederhana bersama seluruh pengasuh.",
      "Rujuk keluarga ke konseling gizi bila diperlukan.",
    ],
    references: ["Kementerian Kesehatan Republik Indonesia, Pedoman Gizi Seimbang."],
  },
  {
    id: "sanitasi-pertumbuhan-anak",
    slug: "sanitasi-pertumbuhan-anak",
    title: "Pengaruh Sanitasi terhadap Pertumbuhan Anak",
    description:
      "Bahas hubungan kondisi lingkungan, kebiasaan higienis, dan layanan masyarakat.",
    category: "Sanitasi dan Lingkungan",
    difficulty: "Menengah",
    author: "Dr. Maya Lestari, SKM., M.Kes.",
    publishedAt: "2026-10-18",
    estimatedDuration: 30,
    background:
      "Kasus fiktif ini mengajak mahasiswa meninjau faktor lingkungan bersama faktor keluarga dan layanan, tanpa menyimpulkan hubungan sebab-akibat dari satu pengamatan.",
    caseDescription:
      "Sebuah keluarga di wilayah pinggiran Kabupaten Bantul tinggal di lingkungan dengan akses air yang berubah pada musim kemarau. Warga mulai berdiskusi dengan kader tentang kebersihan lingkungan.",
    supportingData: [
      "Ketersediaan air rumah tangga tidak selalu sama sepanjang tahun.",
      "Warga memiliki kegiatan kerja bakti yang berjalan berkala.",
      "Keluarga telah menerima informasi kebersihan, tetapi belum semua anggota menerapkannya.",
    ],
    riskFactors: [
      "Akses air bersih berfluktuasi.",
      "Informasi kesehatan belum menjangkau semua pengasuh.",
    ],
    analysisQuestions: [
      "Data lingkungan dan layanan apa yang perlu dikonfirmasi?",
      "Bagaimana mengidentifikasi dukungan yang sudah dimiliki masyarakat?",
      "Apa bentuk kolaborasi yang dapat dilakukan keluarga, kader, dan pemerintah setempat?",
    ],
    discussion:
      "Kondisi sanitasi perlu dipahami melalui informasi yang memadai dan dialog dengan warga. Upaya edukasi akan lebih berkelanjutan bila disertai pemetaan sumber daya serta koordinasi lintas pihak.",
    recommendations: [
      "Lakukan pemetaan kebutuhan air dan sanitasi secara partisipatif.",
      "Perkuat komunikasi kebersihan yang sesuai kondisi setempat.",
      "Koordinasikan kebutuhan infrastruktur dengan pihak berwenang.",
    ],
    references: [
      "WHO, Water, Sanitation and Hygiene Strategy 2018–2025.",
      "Kementerian Kesehatan Republik Indonesia, Sanitasi Total Berbasis Masyarakat.",
    ],
  },
  {
    id: "pola-asuh-pemenuhan-nutrisi",
    slug: "pola-asuh-pemenuhan-nutrisi",
    title: "Pola Asuh dan Pemenuhan Nutrisi",
    description:
      "Latihan menggali pola asuh serta dukungan praktis untuk pengasuh anak.",
    category: "Pola Asuh",
    difficulty: "Pemula",
    author: "Dra. Rina Wulandari, M.Kes.",
    publishedAt: "2026-10-21",
    estimatedDuration: 18,
    background:
      "Skenario fiktif ini membahas komunikasi dengan pengasuh dan pentingnya dukungan keluarga dalam membangun kebiasaan makan yang baik.",
    caseDescription:
      "Seorang pengasuh di Kota Yogyakarta merasa kesulitan mengenalkan variasi makanan karena anak sering menolak menu baru. Anggota keluarga lain memiliki pandangan berbeda tentang cara merespons penolakan tersebut.",
    supportingData: [
      "Pengasuh utama ingin mencoba pendekatan yang lebih terstruktur.",
      "Keluarga belum memiliki kesepakatan saat anak menolak makanan.",
      "Anak menikmati makan bersama ketika suasana lebih tenang.",
    ],
    riskFactors: [
      "Respons pengasuh terhadap waktu makan belum konsisten.",
      "Perbedaan pandangan keluarga dapat menyulitkan penerapan kebiasaan baru.",
    ],
    analysisQuestions: [
      "Pertanyaan terbuka apa yang dapat membantu memahami pengalaman pengasuh?",
      "Bagaimana keluarga dapat menyepakati respons yang konsisten?",
      "Dukungan apa yang dapat diberikan tanpa membuat pengasuh merasa disalahkan?",
    ],
    discussion:
      "Pengasuh membutuhkan ruang untuk menceritakan tantangan dan keberhasilan. Edukasi sebaiknya berbasis dialog, realistis, serta menguatkan praktik positif yang telah dilakukan keluarga.",
    recommendations: [
      "Dengarkan pengalaman pengasuh dan identifikasi hal yang sudah berjalan baik.",
      "Ajak keluarga menyepakati suasana dan rutinitas makan.",
      "Jadwalkan tindak lanjut untuk meninjau pengalaman mencoba kebiasaan baru.",
    ],
    references: ["Kementerian Kesehatan Republik Indonesia, Pedoman Gizi Seimbang."],
  },
  {
    id: "pemantauan-pertumbuhan-anak",
    slug: "pemantauan-pertumbuhan-anak",
    title: "Analisis Pemantauan Pertumbuhan Anak",
    description:
      "Tinjau alur pencatatan, komunikasi hasil, dan tindak lanjut pemantauan.",
    category: "Pertumbuhan Anak",
    difficulty: "Menengah",
    author: "Ns. Dimas Pratama, M.Gizi.",
    publishedAt: "2026-10-24",
    estimatedDuration: 24,
    background:
      "Latihan fiktif ini menekankan pencatatan yang tertib dan tindak lanjut terkoordinasi dalam layanan pemantauan pertumbuhan.",
    caseDescription:
      "Kader di sebuah posyandu di Kabupaten Kulon Progo menemukan beberapa catatan pengukuran yang belum disalin ke buku keluarga. Tim ingin memperbaiki alur pencatatan tanpa menambah beban yang tidak perlu.",
    supportingData: [
      "Pencatatan dilakukan oleh beberapa petugas secara bergantian.",
      "Belum ada pemeriksaan rutin untuk memastikan catatan telah dilengkapi.",
      "Kader bersedia menguji alur pencatatan yang lebih sederhana.",
    ],
    riskFactors: [
      "Perbedaan kebiasaan pencatatan antarpetugas.",
      "Belum ada langkah pemeriksaan kelengkapan data.",
    ],
    analysisQuestions: [
      "Pada bagian mana alur pencatatan paling mungkin terputus?",
      "Bagaimana membuat pemeriksaan kelengkapan yang mudah dilakukan?",
      "Bagaimana menyampaikan hasil kepada keluarga dengan menjaga privasi?",
    ],
    discussion:
      "Perbaikan proses dapat dimulai dengan memetakan tahapan dan tanggung jawab yang sudah berjalan. Setiap perubahan perlu diuji bersama petugas dan tetap mengikuti prosedur layanan yang berlaku.",
    recommendations: [
      "Petakan alur pencatatan dari pengukuran hingga buku keluarga.",
      "Gunakan daftar periksa sederhana untuk meninjau kelengkapan catatan.",
      "Lakukan evaluasi bersama setelah uji coba alur baru.",
    ],
    references: [
      "Kementerian Kesehatan Republik Indonesia, Buku Kesehatan Ibu dan Anak.",
      "WHO Child Growth Standards: Methods and Development.",
    ],
  },
  {
    id: "edukasi-kesehatan-keluarga",
    slug: "edukasi-kesehatan-keluarga",
    title: "Edukasi Kesehatan pada Keluarga",
    description:
      "Rancang komunikasi kesehatan yang mudah dipahami dan sesuai kebutuhan keluarga.",
    category: "Pencegahan Stunting",
    difficulty: "Pemula",
    author: "Dr. Maya Lestari, SKM., M.Kes.",
    publishedAt: "2026-10-27",
    estimatedDuration: 16,
    background:
      "Kasus fiktif ini digunakan untuk berlatih menyusun edukasi singkat yang menghormati pengalaman dan pilihan keluarga.",
    caseDescription:
      "Kader di Kota Surakarta akan mengadakan pertemuan keluarga. Peserta memiliki tingkat pemahaman dan pengalaman yang beragam, sementara waktu pertemuan terbatas.",
    supportingData: [
      "Peserta meminta contoh yang dekat dengan kegiatan sehari-hari.",
      "Sebagian peserta lebih nyaman belajar melalui diskusi kelompok.",
      "Kader memiliki materi edukasi cetak yang dapat disesuaikan.",
    ],
    riskFactors: [
      "Materi yang terlalu umum dapat sulit diterapkan.",
      "Waktu pertemuan membatasi kesempatan untuk menjawab semua pertanyaan.",
    ],
    analysisQuestions: [
      "Bagaimana menentukan kebutuhan belajar peserta sebelum pertemuan?",
      "Metode apa yang dapat membantu peserta aktif berdiskusi?",
      "Bagaimana mengevaluasi pemahaman tanpa membuat peserta tertekan?",
    ],
    discussion:
      "Edukasi yang efektif dimulai dari kebutuhan peserta, menggunakan bahasa sederhana, dan memberi ruang bagi pertanyaan. Evaluasi dapat dilakukan melalui diskusi atau rangkuman peserta.",
    recommendations: [
      "Tentukan satu atau dua tujuan belajar yang realistis.",
      "Gunakan contoh keseharian dan diskusi dua arah.",
      "Kumpulkan umpan balik untuk memperbaiki pertemuan berikutnya.",
    ],
    references: ["WHO, Health Promotion: A Discussion Document."],
  },
  {
    id: "lingkungan-risiko-stunting",
    slug: "lingkungan-risiko-stunting",
    title: "Kondisi Lingkungan dan Risiko Stunting",
    description:
      "Identifikasi kebutuhan lingkungan dan potensi kolaborasi lintas sektor.",
    category: "Sanitasi dan Lingkungan",
    difficulty: "Lanjutan",
    author: "Dr. Maya Lestari, SKM., M.Kes.",
    publishedAt: "2026-10-30",
    estimatedDuration: 35,
    background:
      "Skenario fiktif ini mendorong mahasiswa melihat isu pertumbuhan anak dari perspektif keluarga, komunitas, dan layanan publik.",
    caseDescription:
      "Di sebuah kelurahan di Kabupaten Cirebon, warga menyampaikan kendala akses air dan pengelolaan sampah pada forum warga. Puskesmas dan kelurahan sedang merencanakan diskusi bersama.",
    supportingData: [
      "Masukan warga terkumpul melalui forum lingkungan.",
      "Beberapa wilayah memiliki kondisi akses yang berbeda.",
      "Kelurahan dan puskesmas bersedia berkoordinasi dalam pemetaan kebutuhan.",
    ],
    riskFactors: [
      "Kondisi lingkungan berbeda antarwilayah.",
      "Kebutuhan warga belum dipetakan secara terstruktur.",
      "Koordinasi lintas sektor masih dalam tahap awal.",
    ],
    analysisQuestions: [
      "Informasi apa yang perlu dipilah sebelum menentukan prioritas?",
      "Bagaimana melibatkan kelompok warga yang belum terwakili?",
      "Indikator proses apa yang dapat digunakan untuk meninjau kolaborasi?",
    ],
    discussion:
      "Perencanaan lintas sektor perlu bertumpu pada pemetaan yang inklusif, kejelasan peran, dan indikator proses. Mahasiswa perlu menghindari kesimpulan yang mengaitkan satu kondisi lingkungan dengan hasil kesehatan tanpa data memadai.",
    recommendations: [
      "Lakukan pemetaan partisipatif dengan kelompok warga yang beragam.",
      "Sepakati peran dan jalur komunikasi antarinstansi.",
      "Tinjau kemajuan secara berkala dan sesuaikan rencana berdasarkan umpan balik.",
    ],
    references: [
      "WHO, Water, Sanitation and Hygiene Strategy 2018–2025.",
      "Kementerian Kesehatan Republik Indonesia, Sanitasi Total Berbasis Masyarakat.",
    ],
  },
  {
    id: "analisis-pola-konsumsi-anak",
    slug: "analisis-pola-konsumsi-anak",
    title: "Analisis Pola Konsumsi Anak",
    description:
      "Latihan menelaah rutinitas konsumsi anak dan menyusun dukungan yang realistis.",
    category: "Gizi Keluarga",
    difficulty: "Menengah",
    author: "Ns. Dimas Pratama, M.Gizi.",
    publishedAt: "2026-11-02",
    estimatedDuration: 22,
    background:
      "Kasus pembelajaran fiktif ini membahas pengumpulan informasi konsumsi anak melalui percakapan yang tidak menghakimi.",
    caseDescription:
      "Orang tua di Kabupaten Klaten khawatir menu anak kurang bervariasi. Keluarga mengandalkan bahan yang tersedia di pasar mingguan dan ingin mengetahui pilihan yang sesuai dengan kebiasaan setempat.",
    supportingData: [
      "Keluarga dapat menyebutkan beberapa menu yang biasa disiapkan.",
      "Akses ke pasar lebih mudah pada hari tertentu.",
      "Orang tua terbuka untuk berdiskusi tentang alternatif bahan lokal.",
    ],
    riskFactors: [
      "Variasi bahan pangan mengikuti ketersediaan pasar mingguan.",
      "Belum ada pencatatan sederhana tentang rutinitas makan.",
    ],
    analysisQuestions: [
      "Bagaimana menggali variasi menu tanpa membuat kesimpulan dari satu hari?",
      "Bahan pangan lokal apa yang dapat menjadi pilihan keluarga?",
      "Kapan perlu melibatkan tenaga gizi untuk konseling lebih lanjut?",
    ],
    discussion:
      "Informasi konsumsi sebaiknya dikumpulkan untuk beberapa kesempatan dan dibahas dalam konteks akses keluarga. Alternatif menu perlu disesuaikan dengan ketersediaan serta kebiasaan setempat.",
    recommendations: [
      "Gunakan catatan makan sederhana sebagai bahan diskusi, bukan alat penilaian tunggal.",
      "Jajaki pilihan bahan lokal bersama keluarga.",
      "Rujuk ke tenaga gizi untuk saran yang lebih individual bila diperlukan.",
    ],
    references: ["Kementerian Kesehatan Republik Indonesia, Pedoman Gizi Seimbang."],
  },
  {
    id: "pentingnya-pemeriksaan-antropometri",
    slug: "pentingnya-pemeriksaan-antropometri",
    title: "Pentingnya Pemeriksaan Antropometri",
    description:
      "Pelajari kesiapan alat, ketelitian pengukuran, dan pencatatan yang konsisten.",
    category: "Antropometri",
    difficulty: "Lanjutan",
    author: "Dra. Rina Wulandari, M.Kes.",
    publishedAt: "2026-11-05",
    estimatedDuration: 32,
    background:
      "Kasus fiktif ini digunakan untuk membahas mutu proses pengukuran dan pentingnya mengikuti prosedur resmi dalam layanan.",
    caseDescription:
      "Dalam kegiatan praktikum di Kota Malang, mahasiswa mengamati bahwa alat ukur disiapkan oleh beberapa kelompok secara bergantian. Dosen meminta mereka meninjau kesiapan alat dan alur pencatatan sebelum sesi berikutnya.",
    supportingData: [
      "Daftar pemeriksaan alat belum digunakan secara konsisten.",
      "Mahasiswa telah mendapatkan pengenalan prosedur pengukuran.",
      "Dosen menyediakan waktu untuk latihan ulang secara berpasangan.",
    ],
    riskFactors: [
      "Kesiapan alat dan pencatatan belum diperiksa dengan pola yang sama.",
      "Perbedaan pemahaman prosedur dapat memengaruhi konsistensi latihan.",
    ],
    analysisQuestions: [
      "Bagaimana menyusun daftar periksa sebelum, selama, dan setelah pengukuran?",
      "Bagaimana mahasiswa dapat memeriksa konsistensi prosedur secara kolaboratif?",
      "Mengapa hasil pengukuran harus ditafsirkan mengikuti pedoman yang berlaku?",
    ],
    discussion:
      "Pengukuran antropometri membutuhkan alat yang sesuai, prosedur yang konsisten, serta pencatatan yang teliti. Latihan akademik bukan pengganti pemeriksaan dan interpretasi oleh tenaga kesehatan sesuai pedoman.",
    recommendations: [
      "Gunakan alat dan prosedur sesuai pedoman resmi yang berlaku.",
      "Lakukan demonstrasi dan praktik ulang dengan supervisi dosen.",
      "Periksa kelengkapan pencatatan sebelum hasil digunakan untuk pembelajaran.",
    ],
    references: [
      "WHO Child Growth Standards: Training Course on Child Growth Assessment.",
      "Kementerian Kesehatan Republik Indonesia, Buku Kesehatan Ibu dan Anak.",
    ],
  },
  {
    id: "strategi-pencegahan-masyarakat",
    slug: "strategi-pencegahan-masyarakat",
    title: "Strategi Pencegahan Stunting di Masyarakat",
    description:
      "Rancang kegiatan komunitas dengan sasaran, peran, dan evaluasi yang jelas.",
    category: "Pencegahan Stunting",
    difficulty: "Lanjutan",
    author: "Dr. Maya Lestari, SKM., M.Kes.",
    publishedAt: "2026-11-08",
    estimatedDuration: 40,
    background:
      "Skenario fiktif ini membahas perencanaan program komunitas yang melibatkan warga, layanan kesehatan, dan pemangku kepentingan lokal.",
    caseDescription:
      "Kelompok warga di Kabupaten Banyumas ingin membuat kegiatan edukasi keluarga dan pemantauan rutin. Mereka meminta mahasiswa membantu menyusun rancangan awal yang sesuai dengan kebutuhan setempat.",
    supportingData: [
      "Warga telah menyampaikan beberapa prioritas dalam pertemuan awal.",
      "Kader dan puskesmas bersedia berdiskusi tentang dukungan kegiatan.",
      "Kelompok warga ingin mengetahui cara meninjau keberlanjutan program.",
    ],
    riskFactors: [
      "Kegiatan berisiko tidak berkelanjutan bila peran belum jelas.",
      "Prioritas program belum dibandingkan dengan kebutuhan seluruh kelompok.",
      "Rencana evaluasi belum disusun.",
    ],
    analysisQuestions: [
      "Bagaimana memvalidasi kebutuhan bersama warga yang beragam?",
      "Apa saja peran yang perlu disepakati sebelum kegiatan dimulai?",
      "Bagaimana mengukur keterlibatan dan keberlanjutan program?",
    ],
    discussion:
      "Program pencegahan yang baik dirancang bersama masyarakat, memiliki pembagian peran yang jelas, dan menggunakan evaluasi untuk perbaikan. Keberhasilan tidak seharusnya disimpulkan hanya dari jumlah kegiatan.",
    recommendations: [
      "Lakukan diskusi kebutuhan yang inklusif dan dokumentasikan prioritas.",
      "Susun pembagian peran, jadwal, dan dukungan sumber daya bersama.",
      "Gunakan indikator proses dan umpan balik warga untuk meninjau program.",
    ],
    references: [
      "WHO, Global Nutrition Targets 2025: Stunting Policy Brief.",
      "Kementerian Kesehatan Republik Indonesia, Strategi Nasional Percepatan Pencegahan Stunting.",
    ],
  },
];
