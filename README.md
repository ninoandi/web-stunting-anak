# StuntEdu: Platform Pembelajaran dan Skrining Stunting Anak

**StuntEdu** adalah aplikasi web pembelajaran digital untuk mahasiswa dan dosen **STIKes Surya Global Yogyakarta** yang mengintegrasikan materi pembelajaran gizi dan stunting, studi kasus berbasis lapangan, simulasi skrining awal pertumbuhan anak, ruang refleksi kritis dan diskusi grup, serta evaluasi pembelajaran terpadu berbasis **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Drizzle ORM**, dan **MySQL**.

> **Catatan Etika & Keamanan Edukasi**: Fitur skrining pertumbuhan dan asisten simulasi AI di dalam StuntEdu ditujukan untuk latihan pencatatan akademik serta pemantauan pembelajaran, bukan untuk penegakan diagnosis medis klinis dan tidak menggantikan penilaian tenaga kesehatan kompeten berstandar WHO.

---

## Status 7 Modul Fitur

| No | Modul Fitur | Route Utama | Status Integrasi | Keterangan |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Authentication & Manajemen Pengguna** | `/login`, `/manajemen-pengguna` | **Aktif (MySQL)** | Login 3 peran berbasis HTTP-only signed session cookie, CRUD pengguna oleh Admin, dan pengaturan dosen pembimbing akademik. |
| 2 | **Learning Material + PDF** | `/learning-material`, `/learning-material/[id]` | **Aktif (MySQL)** | Katalog materi, CRUD materi oleh Dosen/Admin, serta unggah dan pratinjau dokumen PDF tervalidasi (`storage/uploads/learning-materials/`). |
| 3 | **Case Based Learning** | `/case-studies`, `/case-studies/[id]` | **Aktif (MySQL)** | CRUD studi kasus oleh Dosen/Admin, pengumpulan analisis dan refleksi mahasiswa ke MySQL, serta pemantauan hasil oleh dosen pembimbing. |
| 4 | **Stunting Screening & Review Dosen** | `/stunting-screening`, `/screening-monitoring` | **Aktif (MySQL)** | Pencatatan profil anak anonim dan antropometri oleh mahasiswa, grafik riwayat pertumbuhan, diskusi simulasi AI tersimpan di MySQL, dan sinkronisasi status review dosen. |
| 5 | **Critical Reflection & Discussion** | `/discussion-room`, `/discussion` | **Aktif (MySQL)** | Chat grup kolaboratif antara Mahasiswa, Dosen, dan Admin dengan kategori refleksi/evaluasi survei, fitur kunci diskusi, moderasi pesan, dan polling otomatis tiap 5 detik. |
| 6 | **Learning Assessment** | `/my-assessment`, `/assessment-management`, `/student-evaluation`, `/learning-assessment` | **Aktif (MySQL)** | Kelola kuis dan soal pilihan ganda (tanpa kebocoran kunci jawaban ke browser sebelum submit), penilaian otomatis di server, pembahasan tiap soal, serta rekap nilai mahasiswa. |
| 7 | **Family Empowerment** | `/family-empowerment` | **Aktif (MySQL)** | Panduan praktis edukasi orang tua, rencana pendampingan keluarga terhubung profil anak hasil skrining, checklist 5 pilar sehat keluarga, dan lembar cetak edukasi keluarga. |

---

## Panduan Menjalankan Proyek

Pilih salah satu dari dua metode berikut sesuai lingkungan kerja Anda.

### Penting: Lokasi Folder Proyek
Pastikan path folder tempat Anda menyimpan repositori ini **tidak mengandung karakter `#`** (contoh yang harus dihindari: `D:\Kuliah\Semester#6\web-stunting-anak`). Bundler Turbopack pada Next.js memperlakukan tanda `#` sebagai penanda subpath import package sehingga resolusi CSS dan modul internal akan gagal jika nama folder induk memuat karakter `#`.

---

### Cara 1: Menjalankan Secara Lokal (Node.js 22+ & MySQL Laragon/XAMPP)

1. **Siapkan Prasyarat**:
   - Node.js versi **22** ke atas dan `npm`.
   - Layanan MySQL 8.x aktif (misalnya melalui Laragon atau XAMPP di port `3306`).

2. **Buat Database MySQL**:
   Jalankan perintah SQL berikut pada klien MySQL Anda (HeidiSQL, phpMyAdmin, atau terminal MySQL):
   ```sql
   CREATE DATABASE IF NOT EXISTS stuntedu_db
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

3. **Konfigurasi Environment Variable**:
   Salin berkas `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   Pada Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
   Sesuaikan `DATABASE_URL` dengan user/password MySQL lokal Anda dan pastikan `AUTH_SESSION_SECRET` berisi minimal 32 karakter acak.

4. **Instal Dependency, Jalankan Migrasi, dan Isi Data Awal**:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   ```

5. **Jalankan Server Pengembangan**:
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) pada browser.

---

### Cara 2: Menjalankan dengan Docker Compose (Aplikasi + MySQL 8.4)

Konfigurasi `docker-compose.yml` sudah menyediakan container `app` (Next.js) dan `db` (MySQL 8.4 dengan charset `utf8mb4`, volume persisten `mysql_data`, dan `healthcheck`). Secara bawaan MySQL dipetakan ke port host **`3307:3306`** agar tidak bentrok apabila Laragon/XAMPP lokal sedang aktif di port `3306`. Folder unggahan PDF `storage/` juga dipasang ke container agar berkas PDF tetap tersimpan saat container direstart.

1. **Bangun dan Jalankan Container**:
   ```bash
   docker compose up --build -d
   ```
   Tunggu hingga container `web-stunting-anak-db` berstatus `healthy` dan `web-stunting-anak` berjalan.

2. **Jalankan Migrasi Schema dan Seeder di Dalam Container**:
   Pada Bash / macOS / Linux:
   ```bash
   docker compose exec app npm run db:migrate && docker compose exec app npm run db:seed
   ```
   Pada Windows PowerShell:
   ```powershell
   docker compose exec app npm run db:migrate; if ($LASTEXITCODE -eq 0) { docker compose exec app npm run db:seed }
   ```

3. **Akses Aplikasi**:
   Buka [http://localhost:3000](http://localhost:3000) pada browser. Untuk melihat log server:
   ```bash
   docker compose logs -f app
   ```
   Untuk menghentikan container tanpa menghapus data MySQL:
   ```bash
   docker compose down
   ```

---

## Akun Awal Hasil Seeder (`npm run db:seed`)

Seeder bersifat **idempotent** (aman dijalankan berulang kali tanpa menggandakan data) dan menyiapkan 3 akun awal, relasi dosen pembimbing ke mahasiswa, 12 materi pembelajaran, 10 studi kasus, 8 profil anak beserta 4 catatan skrining dan 2 review akademik, 3 ruang diskusi aktif, 4 panduan keluarga beserta 2 rencana pendampingan keluarga, serta 2 kuis evaluasi terbit.

| Peran | Nama Akun | Email Login | Catatan Relasi |
| :--- | :--- | :--- | :--- |
| **Admin** | Nino Andi | `admin@example.com` | Akses penuh manajemen pengguna, konten, skrining, diskusi, dan rekap evaluasi. |
| **Dosen** | Siti Rahmawati, M.Kes. | `dosen@example.com` | Dosen pembimbing akademik untuk akun mahasiswa `Serenity`. |
| **Mahasiswa** | Serenity | `mahasiswa@example.com` | Mahasiswa bimbingan `dosen@example.com` dengan contoh data skrining dan kuis awal. |

- **Password Awal**: Mengikuti nilai `SEED_DEFAULT_PASSWORD` pada berkas `.env` Anda (nilai bawaan di `.env.example` adalah `StuntEdu2026!`).

---

## Daftar Perintah Pengembangan & Pengujian

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Next.js (Turbopack) di port `3000`. |
| `npm run db:generate` | Menghasilkan berkas migrasi SQL baru di folder `drizzle/` setelah perubahan schema Drizzle. |
| `npm run db:migrate` | Menerapkan seluruh migrasi Drizzle yang belum dijalankan ke database MySQL. |
| `npm run db:check` | Memeriksa konsistensi metadata dan snapshot migrasi Drizzle. |
| `npm run db:seed` | Mengisi atau menyinkronkan akun awal beserta seluruh data contoh StuntEdu secara idempotent. |
| `npm test` | Menjalankan seluruh unit test dan MySQL integration test (`tests/`). |
| `npx tsc --noEmit` | Memeriksa keamanan tipe TypeScript secara menyeluruh tanpa menghasilkan berkas build. |
| `npm run lint` | Menjalankan pemeriksaan kualitas kode ESLint. |
| `npm run build` | Membangun bundel produksi Next.js dan memverifikasi seluruh route App Router. |
| `npm start` | Menjalankan hasil build produksi Next.js. |
