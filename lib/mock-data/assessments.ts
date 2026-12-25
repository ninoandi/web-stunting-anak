import type {
  AssessmentCategory,
  AssessmentOptionKey,
  AssessmentStatus,
} from "@/types/assessment";
import type { UserRole } from "@/types/user";

export type SeedAssessmentQuestionTemplate = {
  seedKey: string;
  orderIndex: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AssessmentOptionKey;
  explanation: string;
};

export type SeedAssessmentTemplate = {
  seedKey: string;
  title: string;
  description: string;
  category: AssessmentCategory;
  durationMinutes: number;
  passingScore: number;
  status: AssessmentStatus;
  creatorRole: Extract<UserRole, "admin" | "dosen">;
  createdAtIso: string;
  updatedAtIso: string;
  questions: readonly SeedAssessmentQuestionTemplate[];
};

export type SeedAssessmentAttemptTemplate = {
  seedKey: string;
  assessmentSeedKey: string;
  studentRole: Extract<UserRole, "mahasiswa">;
  submittedAtIso: string;
  selectedByQuestionSeedKey: Readonly<Record<string, AssessmentOptionKey>>;
};

export const initialAssessments: readonly SeedAssessmentTemplate[] = [
  {
    seedKey: "quiz-antropometri-who",
    title: "Evaluasi Konsep Dasar Stunting dan Standar Antropometri WHO",
    description:
      "Evaluasi pemahaman mengenai definisi stunting, pemilihan indeks serta instrumen antropometri balita, ketelitian pencatatan usia, dan etika rujukan tenaga kesehatan.",
    category: "antropometri",
    durationMinutes: 20,
    passingScore: 70,
    status: "published",
    creatorRole: "dosen",
    createdAtIso: "2026-11-05T08:00:00.000Z",
    updatedAtIso: "2026-11-05T09:00:00.000Z",
    questions: [
      {
        seedKey: "q-antro-1",
        orderIndex: 1,
        questionText:
          "Indeks antropometri utama pada standar pertumbuhan WHO yang digunakan oleh tenaga kesehatan untuk menilai gangguan pertumbuhan linier terkait stunting pada balita adalah...",
        optionA: "Berat Badan menurut Tinggi Badan (BB/TB)",
        optionB:
          "Panjang Badan atau Tinggi Badan menurut Umur (PB/U atau TB/U)",
        optionC: "Lingkar Lengan Atas sewaktu tanpa melihat usia",
        optionD: "Indeks Massa Tubuh orang dewasa",
        correctOption: "B",
        explanation:
          "Stunting berkaitan dengan gangguan pertumbuhan linier kronis sehingga dinilai menggunakan indeks Panjang Badan menurut Umur (PB/U) atau Tinggi Badan menurut Umur (TB/U) berdasarkan standar WHO oleh tenaga kesehatan.",
      },
      {
        seedKey: "q-antro-2",
        orderIndex: 2,
        questionText:
          "Menurut prosedur standar pengukuran antropometri balita, pengukuran panjang badan dalam posisi terlentang menggunakan infantometer atau papan ukur panjang dilakukan pada kelompok usia...",
        optionA: "Anak berusia di bawah 24 bulan",
        optionB: "Anak berusia 36 hingga 60 bulan",
        optionC: "Remaja usia sekolah menengah",
        optionD: "Hanya pada bayi baru lahir usia 0 hingga 7 hari",
        correctOption: "A",
        explanation:
          "Anak berusia kurang dari 24 bulan diukur panjang badannya dalam posisi terlentang (recumbent length), sedangkan anak usia 24 bulan ke atas yang mampu berdiri tegak diukur tinggi badannya dalam posisi berdiri.",
      },
      {
        seedKey: "q-antro-3",
        orderIndex: 3,
        questionText:
          "Mengapa angka Indeks Massa Tubuh (IMT) atau satu kali penimbangan berat badan tidak boleh dijadikan dasar tunggal untuk menyimpulkan seorang anak mengalami stunting?",
        optionA:
          "Karena penimbangan berat badan hanya boleh dilakukan satu kali dalam setahun",
        optionB:
          "Karena IMT selalu bernilai sama pada seluruh kelompok usia balita",
        optionC:
          "Karena stunting mencerminkan masalah pertumbuhan linier jangka panjang yang memerlukan penilaian PB/U atau TB/U sesuai standar WHO dan pemeriksaan klinis tenaga kesehatan",
        optionD:
          "Karena berat badan sama sekali tidak dicatat pada Kartu Menuju Sehat",
        correctOption: "C",
        explanation:
          "IMT menggambarkan proporsi berat terhadap tinggi saat pengukuran, bukan riwayat pertumbuhan linier menurut umur. Penilaian stunting harus mengacu pada standar PB/U atau TB/U WHO serta evaluasi tenaga kesehatan.",
      },
      {
        seedKey: "q-antro-4",
        orderIndex: 4,
        questionText:
          "Hal apa yang menjadi alasan utama pentingnya memverifikasi tanggal lahir anak secara tepat sebelum membaca grafik pertumbuhan pada Buku KIA?",
        optionA:
          "Agar kode anonim anak di dalam formulir survei menjadi lebih pendek",
        optionB:
          "Agar metode pengukuran berdiri tidak perlu mencatat satuan sentimeter",
        optionC:
          "Karena tanggal lahir menentukan jenis timbangan dewasa yang dipakai",
        optionD:
          "Karena pertumbuhan bayi berlangsung cepat sehingga selisih usia beberapa minggu dapat mengubah posisi rujukan kurva pertumbuhan menurut umur",
        correctOption: "D",
        explanation:
          "Pada dua tahun pertama kehidupan, pertambahan panjang dan berat badan per bulan berlangsung pesat. Kesalahan perhitungan usia bulan dapat menyebabkan salah tafsir saat membandingkan hasil ukur dengan kurva standar.",
      },
      {
        seedKey: "q-antro-5",
        orderIndex: 5,
        questionText:
          "Sikap akademik dan etis yang paling tepat bagi mahasiswa ketika menemukan tren panjang badan anak yang tampak mendatar pada kegiatan survei pembelajaran masyarakat adalah...",
        optionA:
          "Langsung memberikan label diagnosis medis stunting kepada keluarga di tempat",
        optionB:
          "Mencatat hasil ukur secara objektif, memeriksa kembali ketepatan prosedur ukur, serta menyarankan keluarga berkonsultasi ke puskesmas atau posyandu tanpa membuat diagnosis sendiri",
        optionC:
          "Merahasiakan angka hasil penimbangan dari orang tua maupun dosen pembimbing",
        optionD:
          "Memberikan resep suplemen dosis terapi tanpa supervisi tenaga medis",
        correctOption: "B",
        explanation:
          "Skrining mahasiswa bersifat edukatif dan pendahuluan. Mahasiswa wajib menjaga objektivitas data, memverifikasi teknik pengukuran, dan mengarahkan keluarga ke tenaga kesehatan yang berwenang untuk penilaian klinis.",
      },
    ],
  },
  {
    seedKey: "quiz-gizi-1000-hpk",
    title:
      "Evaluasi Gizi 1000 Hari Pertama Kehidupan dan Edukasi MPASI Keluarga",
    description:
      "Evaluasi penguasaan konsep periode emas 1000 HPK, praktik pemberian ASI dan MPASI kaya protein hewani, peran sanitasi lingkungan, serta komunikasi pemberdayaan keluarga.",
    category: "gizi_mpasi",
    durationMinutes: 20,
    passingScore: 75,
    status: "published",
    creatorRole: "dosen",
    createdAtIso: "2026-11-08T08:00:00.000Z",
    updatedAtIso: "2026-11-08T10:00:00.000Z",
    questions: [
      {
        seedKey: "q-gizi-1",
        orderIndex: 1,
        questionText:
          "Periode 1000 Hari Pertama Kehidupan (1000 HPK) yang menjadi jendela kritis pencegahan stunting mencakup rentang waktu...",
        optionA:
          "Sejak awal kehamilan (konsepsi) hingga anak berusia 24 bulan",
        optionB:
          "Sejak bayi lahir hingga anak menyelesaikan pendidikan sekolah dasar",
        optionC: "Sejak anak berusia 12 bulan hingga berusia 60 bulan",
        optionD: "Hanya selama tiga bulan pertama setelah kelahiran bayi",
        correctOption: "A",
        explanation:
          "Periode 1000 HPK terdiri dari sekitar 270 hari masa kehamilan ditambah 730 hari pada dua tahun pertama kehidupan anak, saat perkembangan otak dan pertumbuhan fisik berlangsung sangat pesat.",
      },
      {
        seedKey: "q-gizi-2",
        orderIndex: 2,
        questionText:
          "Prinsip pemberian makan bayi dan anak (PMBA) yang direkomendasikan Kementerian Kesehatan dan WHO terkait ASI serta MPASI adalah...",
        optionA:
          "Memberikan makanan padat sejak usia 2 bulan agar bayi cepat kenyang",
        optionB:
          "Menghentikan pemberian ASI segera setelah bayi mulai makan MPASI pada usia 6 bulan",
        optionC:
          "Memberikan ASI eksklusif selama 6 bulan pertama, lalu memulai MPASI adekuat tepat waktu sejak usia 6 bulan sambil melanjutkan ASI hingga usia 2 tahun atau lebih",
        optionD:
          "Menunda pengenalan makanan pendamping hingga anak berusia 12 bulan penuh",
        correctOption: "C",
        explanation:
          "ASI eksklusif memenuhi kebutuhan gizi bayi hingga usia 6 bulan. Sejak usia 6 bulan, kesenjangan energi dan zat gizi seperti zat besi perlu dipenuhi melalui MPASI adekuat sambil tetap meneruskan pemberian ASI.",
      },
      {
        seedKey: "q-gizi-3",
        orderIndex: 3,
        questionText:
          "Mengapa sumber pangan protein hewani seperti telur, ikan, ayam, atau hati dianjurkan hadir secara rutin dalam menu MPASI balita?",
        optionA:
          "Karena protein hewani tidak memerlukan proses pengolahan atau pemasakan",
        optionB:
          "Karena mengandung asam amino esensial lengkap serta zat besi dan seng dengan bioavailabilitas tinggi untuk mendukung pertumbuhan jaringan",
        optionC:
          "Karena dapat menggantikan seluruh kebutuhan air minum harian anak",
        optionD:
          "Karena bahan pangan nabati dilarang diberikan sama sekali pada balita",
        correctOption: "B",
        explanation:
          "Pangan hewani menyediakan asam amino esensial yang lengkap serta mikronutrien penting (seperti zat besi heme dan seng) yang lebih mudah diserap tubuh dibandingkan sumber nabati semata.",
      },
      {
        seedKey: "q-gizi-4",
        orderIndex: 4,
        questionText:
          "Bagaimana keterkaitan antara kondisi sanitasi lingkungan yang kurang memadai dan kejadian infeksi berulang terhadap pertumbuhan anak?",
        optionA:
          "Sanitasi lingkungan hanya memengaruhi orang dewasa dan tidak berdampak pada balita",
        optionB:
          "Infeksi saluran cerna berulang justru meningkatkan efisiensi penyerapan vitamin",
        optionC:
          "Kualitas air minum tidak berkaitan dengan kebersihan peralatan makan anak",
        optionD:
          "Paparan patogen akibat sanitasi buruk memicu diare atau infeksi berulang yang mengganggu penyerapan zat gizi sekaligus meningkatkan kebutuhan energi tubuh",
        correctOption: "D",
        explanation:
          "Intervensi gizi sensitif seperti akses air bersih, jamban sehat, dan cuci tangan pakai sabun penting untuk mencegah infeksi berulang yang menghambat penyerapan nutrisi pada saluran cerna anak.",
      },
      {
        seedKey: "q-gizi-5",
        orderIndex: 5,
        questionText:
          "Pendekatan komunikasi yang paling tepat saat melakukan edukasi variasi MPASI bersama keluarga di masyarakat adalah...",
        optionA:
          "Mendengarkan kebiasaan makan keluarga secara empatik lalu mendiskusikan pilihan menu bergizi menggunakan bahan pangan lokal yang mudah dijangkau",
        optionB:
          "Menyalahkan pola asuh orang tua di depan warga lain agar keluarga segera berubah",
        optionC:
          "Mewajibkan pembelian bahan makanan impor berharga mahal sebagai satu-satunya solusi",
        optionD:
          "Menggunakan istilah medis rumit tanpa memberikan contoh porsi rumah tangga",
        correctOption: "A",
        explanation:
          "Pemberdayaan keluarga yang efektif bertumpu pada dialog dua arah yang menghargai konteks keluarga serta memanfaatkan pangan lokal bergizi (seperti telur, ikan lokal, tempe, dan sayur sekitar) secara realistis.",
      },
    ],
  },
];

export const initialAssessmentAttempts: readonly SeedAssessmentAttemptTemplate[] =
  [
    {
      seedKey: "attempt-serenity-antropometri-1",
      assessmentSeedKey: "quiz-antropometri-who",
      studentRole: "mahasiswa",
      submittedAtIso: "2026-11-14T09:30:00.000Z",
      selectedByQuestionSeedKey: {
        "q-antro-1": "B",
        "q-antro-2": "A",
        "q-antro-3": "C",
        "q-antro-4": "A", // 1 wrong answer on purpose -> 4/5 correct = 80 (passed >= 70)
        "q-antro-5": "B",
      },
    },
  ];
