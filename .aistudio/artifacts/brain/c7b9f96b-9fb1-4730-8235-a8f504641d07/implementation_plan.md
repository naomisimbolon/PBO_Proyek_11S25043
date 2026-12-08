# Naomi Habit Tracker — Aplikasi Web Langsung & Proyek Spring Boot 4.1.2 + Vaadin 25.3.4

Aplikasi Habit Tracker lengkap berbasis Clean Architecture dengan pelacakan target harian/mingguan, log penyelesaian, perhitungan streak otomatis, manajemen peran Admin/User, generator habit berbasis AI dengan pratinjau sebelum simpan, serta unduhan paket kode sumber proyek Spring Boot 4.1.2 + Vaadin 25.3.4 + Java 25 dalam format ZIP yang siap dijalankan.

## User Review & Critical Decisions

> [!IMPORTANT]
> Seluruh keputusan utama berikut telah dikonfirmasi melalui wawancara awal dan menjadi acuan utama perancangan sistem:

- **Identitas Proyek & Package (`naomi`)**: Proyek Maven dinamai `naomi-p6-pbo2026-springboot-habittracker` dengan base package Java `org.delcom.naomispringboothabittracker` dan target runtime Java 25.
- **Format Pengiriman Ganda (Aplikasi Live + Paket ZIP)**: Sistem menyediakan aplikasi web interaktif yang langsung dapat digunakan di pratinjau sekaligus menyediakan tombol unduh berkas `.zip` berisi proyek penuh Spring Boot 4.1.2 + Vaadin 25.3.4 + JDBC PostgreSQL + unit test InMemory & H2 + panduan praktikum 6 tahap.
- **Model Pelacakan Habit (Target Harian/Mingguan + Log + Streak)**: Setiap habit mendukung frekuensi harian atau mingguan, target capaian per periode, pencatatan log harian, perhitungan streak beruntun otomatis, serta gambar sampul opsional dengan modal perbesaran (zoom).
- **Gaya Visual (Minimalis Bersih Aksen Emerald)**: Antarmuka mengadopsi desain produktivitas minimalis terang dengan dominasi kanvas putih/slate netral, garis batas halus 1px, tipografi berhierarki tegas, angka tabular, dan aksen hijau emerald pada titik aksi utama.

---

## 1. Overview & Core Concept

- **Apa yang Dibangun**: Platform pelacak kebiasaan (*Habit Tracker*) yang memadukan pengalaman web langsung (*live preview*) dengan paket kode sumber Java/Spring Boot/Vaadin berarsitektur *Clean Architecture* (4 layer: Domain, Use Case, Adapter, Framework) dan *Composition Root* terpusat.
- **Target Pengguna**:
  - **Pengguna Reguler (`USER`)**: Mahasiswa atau individu yang ingin membangun rutinitas harian/mingguan, memantau streak, menyusun habit baru lewat asisten AI, serta mengelola profil dan foto pribadi.
  - **Administrator (`ADMIN`)**: Akun root (di-seed dari variabel lingkungan `ROOT_*`) yang tetap dapat mengelola habit miliknya sendiri sekaligus memantau daftar pengguna dan progres habit pengguna lain secara *read-only*.
- **Nilai Utama**: Pengguna dapat langsung mencoba seluruh alur Habit Tracker (autentikasi, CRUD habit, check-in log, streak, filter/sortir, zoom gambar, AI habit generator, manajemen profil, dan panel admin) secara langsung di browser, sekaligus mengunduh arsip `.zip` proyek Spring Boot + Vaadin + panduan praktikum 6 tahap untuk dikompilasi dan diuji lokal dengan Maven.

---

## 2. User Experience & Visual Design

### Alur Pengguna Utama (Zero-State ke Penyelesaian)

1. **Gerbang Autentikasi (`/login` & `/register`)**: Pengguna baru mendaftar dengan nama, email, dan kata sandi (di-hash SHA-256), atau masuk menggunakan akun yang sudah ada maupun akun Admin root.
2. **Dasbor Habit Utama (`/habits`)**:
   - Menampilkan ringkasan progres periode aktif (habit selesai hari ini, rata-rata pemenuhan target, dan streak terpanjang) dalam angka tabular sejajar.
   - Bilah kontrol menyediakan filter status (*Semua*, *Belum Selesai Hari Ini*, *Sudah Selesai Hari Ini*), filter frekuensi (*Harian* / *Mingguan*), pencarian judul, dan pengurutan dengan bawaan **terbaru di atas**.
   - Setiap kartu/baris habit menampilkan judul, kategori dan frekuensi sebagai teks metadata bersih (tanpa kapsul pill berlebih), progres target periode (`2/3 minggu ini` atau `Selesai hari ini`), lencana streak beruntun, tombol check-in cepat (`+1 Log`), dan thumbnail gambar sampul opsional yang membuka **Modal Zoom** saat diklik.
3. **Generator Habit AI dengan Pratinjau (`Generate AI`)**:
   - Pengguna menuliskan tujuan bebas (misalnya *"Ingin lebih fokus belajar pemrograman dan menjaga kebugaran pagi"*).
   - Sistem memanggil layanan AI dan menampilkan **Dialog Pratinjau Hasil** berisi daftar rekomendasi habit (judul, deskripsi, kategori, frekuensi, dan target) yang dapat dicentang atau disunting terlebih dahulu sebelum disimpan sekaligus ke penyimpanan data.
4. **Profil & Unggah Foto (`/profile`)**: Pengguna mengubah nama/bio serta mengunggah foto profil yang disimpan pada penyimpanan file lokal dan dilayani melalui rute `/uploads/**`.
5. **Panel Admin (`/admin`)**: Khusus peran `ADMIN`, menampilkan daftar seluruh pengguna terdaftar dan inspeksi habit milik pengguna lain dalam mode *read-only* (tanpa akses ubah/hapus data milik orang lain).
6. **Pusat Panduan & Unduh ZIP (`/practicum`)**: Menyajikan panduan praktikum bertahap (Tahap 1–6) serta satu tombol aksi utama untuk mengunduh arsip `naomi-p6-pbo2026-springboot-habittracker.zip` secara instan.

### Identitas Visual & Tema

- **Arah Estetika**: Minimalis produktivitas modern berorientasi kejelasan data, mengacu pada struktur ruang kerja SaaS/dashboard yang bersih tanpa dekorasi berlebihan.
- **Palet Warna & Proporsi 60-30-10**:
  - **60% Kanvas Netral**: Latar utama `#F8FAFC` (Slate-50) dan permukaan bersih `#FFFFFF`.
  - **30% Struktur & Pembatas**: Garis batas halus 1px `#E2E8F0` (Slate-200), teks utama `#0F172A` (Slate-900), dan metadata sekunder `#64748B` (Slate-500).
  - **10% Aksen Emerald & Semantik**: Aksi primer dan status aktif `#059669` / `#10B981` (Emerald-600/500), peringatan target tertunda `#D97706` (Amber-600), dan destruktif `#DC2626` (Red-600), selalu disertai label teks eksplisit.
- **Tipografi & Hierarki**: Paduan `Plus Jakarta Sans` untuk judul/navigasi, `DM Sans` untuk isi keterbacaan tinggi, serta `JetBrains Mono` (`tabular-nums`) untuk seluruh angka target, log, tanggal, dan hitungan streak.
- **Tata Letak & Kedalaman**: Sidebar navigasi kiri (`256px`) pada desktop + header breadcrumb satu baris di atas area konten utama; kartu ber-elevasi tunggal dengan border 1px tanpa nested-card. Pada sisi Vaadin (`Vaadin 25.3.4`), gaya Lumo dikonfigurasi selaras dengan variabel CSS `--lumo-primary-color: #059669`.
- **Umpan Balik Interaktif**: Transisi hover dan modal berdurasi cepat (`150ms–200ms`), kondisi kosong terarah (*"Belum ada habit — buat habit pertama atau gunakan Generate AI"*), skeleton loading saat memuat data/AI, dan notifikasi toast konfirmasi.

---

## 3. Key Product Decisions & Trade-Offs

- **Keputusan 1 — Pengiriman Ganda: Live Web App + Proyek Spring Boot ZIP**:
  - *Pendekatan*: Lingkungan pratinjau AI Studio berjalan di atas runtime Node.js/Vite/Express pada port 3000, sementara paket tugas praktikum menuntut proyek Maven Java 25 + Spring Boot 4.1.2 + Vaadin 25.3.4. Oleh karena itu, seluruh proyek Spring Boot lengkap dibangun utuh di ruang kerja dan dikemas otomatis menjadi arsip `.zip` siap unduh, didampingi aplikasi web live yang mereplikasi seluruh alur fitur secara fungsional penuh.
  - *Alasan*: Pengguna mendapatkan dua manfaat sekaligus—aplikasi langsung yang bisa diuji sekarang juga di browser dan proyek Spring Boot/Vaadin murni yang siap dibuka di IDE / dijalankan dengan Maven serta PostgreSQL lokal.
  - *Alternatif yang Ditinggalkan*: Hanya menampilkan teks kode statis (tidak memenuhi permintaan aplikasi jadi) atau hanya membangun aplikasi React tanpa struktur Spring Boot/Vaadin (tidak memenuhi spesifikasi modul praktikum).

- **Keputusan 2 — Pemisahan Tegas 4 Layer Clean Architecture pada Proyek Java**:
  - *Pendekatan*: Domain murni (POJO, record/enum, dan interface repository) tidak memiliki dependensi Spring/Vaadin/JDBC; Use Case hanya bergantung pada Domain; Adapter mengimplementasikan port Domain untuk JDBC PostgreSQL, InMemory test double, klien OpenAI-compatible, dan `FileStorage`; Framework berisi sesi Vaadin, view UI, dan handler `/uploads/**`; seluruh wiring disatukan di `AppConfig`.
  - *Alasan*: Memungkinkan pengujian logika bisnis secara cepat menggunakan `InMemory` repository tanpa database, serta pengujian query SQL secara akurat menggunakan H2 mode PostgreSQL.

- **Keputusan 3 — Perhitungan Streak & Target Periode Berbasis Log**:
  - *Pendekatan*: Alih-alih sekadar boolean tunggal `completed`, sistem mencatat entitas `HabitLog` (tanggal & jumlah progres). Untuk habit harian (`DAILY`), streak menghitung hari berturut-turut dengan jumlah log mencapai `targetCount`; untuk habit mingguan (`WEEKLY`), sistem menghitung pekan ISO berturut-turut yang memenuhi `targetCount`.
  - *Alasan*: Mendukung target harian dan mingguan secara akurat sekaligus menjaga riwayat progres tetap konsisten lintas hari.

- **Keputusan 4 — Pengamanan Autentikasi, Upload, dan Kunci API**:
  - *Pendekatan*: Kata sandi pengguna di-hash dengan SHA-256 (sesuai spesifikasi praktikum pada proyek Java, dan mekanisme verifikasi sesi server-side dengan token Bearer in-memory pada aplikasi live). Unggahan berkas memvalidasi tipe gambar serta mengonfinasi jalur direktori lokal agar aman terhadap path traversal. Kunci API AI dikelola sepenuhnya di sisi server (`OPENAI_API_KEY` pada proyek Spring Boot; `GEMINI_API_KEY` pada endpoint server aplikasi live).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Diagram Arsitektur 4-Layer (Proyek Spring Boot 4.1.2 + Vaadin 25.3.4)

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                         FRAMEWORK LAYER (Vaadin & Web)                    │
│  LoginView · RegisterView · HabitDashboardView · ProfileView · AdminView  │
│  AiHabitPreviewDialog · ImageZoomDialog · SessionManager · UploadConfig   │
└──────────────────────────────────┬────────────────────────────────────────┘
                                   │ memanggil
                                   ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                        COMPOSITION ROOT (AppConfig)                       │
│     Merangkai Bean UseCase ◄── Port Interface ◄── Adapter Terpilih        │
└──────────────────────────────────┬────────────────────────────────────────┘
                                   │ menyuntikkan
          ┌────────────────────────┴────────────────────────┐
          ▼                                                 ▼
┌───────────────────────────────────┐     ┌─────────────────────────────────┐
│          USE CASE LAYER           │     │          ADAPTER LAYER          │
│  AuthUseCase · UserProfileUseCase │────►│ JdbcUserRepo · JdbcHabitRepo    │
│  HabitUseCase · HabitLogUseCase   │     │ JdbcHabitLogRepo · InMemoryRepo │
│  AiHabitGeneratorUseCase          │     │ OpenAiHabitAdapter · LocalStore │
└─────────────────┬─────────────────┘     └────────────────┬────────────────┘
                  │ menggunakan                            │ mengimplementasi
                  └────────────────────┬───────────────────┘
                                       ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                      DOMAIN LAYER (Pure Java 25)                          │
│  User · Habit · HabitLog · AuthSession · UserRole · HabitFrequency        │
│  UserRepository · HabitRepository · HabitLogRepository · AiPort · Storage │
└───────────────────────────────────────────────────────────────────────────┘
```

### Diagram Aplikasi Web Live & Generator ZIP (Port 3000)

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                    REACT + TAILWIND FRONTEND (Port 3000)                  │
│  Sidebar Navigasi · Dasbor Habit · Modal Zoom · Dialog Preview AI         │
│  Halaman Profil · Panel Admin Read-Only · Panduan 6 Tahap & Unduh ZIP     │
└──────────────────────────────────┬────────────────────────────────────────┘
                                   │ HTTP + Bearer Token
                                   ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                      EXPRESS SERVER BACKEND (/api/*)                      │
│  /api/auth/*       (Register, Login, SHA-256, Seed Admin ROOT_*)          │
│  /api/habits/*     (CRUD Habit, Toggle/Tambah Log, Filter, Sort, Streak)  │
│  /api/profile/*    (Update Profil & Upload Foto ke /uploads/**)           │
│  /api/admin/*      (Daftar User & Habit Read-Only khusus ADMIN)           │
│  /api/ai/generate  (Generator Habit AI via @google/genai di Server)       │
│  /api/download-zip (Menghasilkan & Mengirim Arsip ZIP Proyek Spring Boot) │
└───────────────────────────────────────────────────────────────────────────┘
```

### Model Data & Relasi Entitas

- **`User` (`users`)**: `id` (UUID), `name`, `email` (unik), `passwordHash` (SHA-256), `role` (`ADMIN` / `USER`), `bio`, `avatarUrl`, `createdAt`.
- **`Habit` (`habits`)**: `id` (UUID), `userId` (FK ke `users`), `title`, `description`, `category`, `frequency` (`DAILY` / `WEEKLY`), `targetCount` (int ≥ 1), `coverImageUrl` (opsional), `createdAt`, `updatedAt`.
- **`HabitLog` (`habit_logs`)**: `id` (UUID), `habitId` (FK ke `habits`), `userId`, `logDate` (`LocalDate`), `completedCount` (int), `note`, `createdAt`.
- **`HabitSuggestion` (DTO Pratinjau AI)**: `title`, `description`, `category`, `frequency`, `targetCount`, `selected` (boolean saat pratinjau sebelum simpan).

### Pemetaan Interaksi & Perubahan State

- **Autentikasi & Otorisasi**: Setiap mutasi dan akses data memeriksa sesi aktif di server. Pemilik data diverifikasi berdasarkan `userId` sesi; peran `ADMIN` diizinkan membaca daftar user dan habit milik user lain pada mode *read-only*, namun operasi edit/hapus tetap dibatasi pada pemiliknya.
- **Log & Streak Real-Time**: Menekan tombol log pada kartu habit mengirimkan permintaan penambahan progres untuk tanggal hari ini, memperbarui `completedCount` pada `HabitLog`, menghitung ulang capaian periode (`todayCount` / `weekCount`), dan memperbarui hitungan `currentStreak` dan `bestStreak` secara langsung.
- **Filter & Pengurutan**: Pemilihan filter status (*Semua*, *Belum Selesai Hari Ini*, *Sudah Selesai Hari Ini*), kategori, dan pencarian memfilter koleksi habit dengan urutan default `createdAt DESC` (terbaru di atas).
- **Unggah Foto & Zoom Modal**: Komponen unggah mengirim file multipart (Vaadin `UploadHandler` di proyek Java; endpoint `/api/upload` di aplikasi live) ke `LocalFileStorage` dengan validasi ekstensi/ukuran dan resolusi path yang terkonfinasi di folder `uploads`, lalu merender gambar melalui `/uploads/**` dengan modal lightbox saat diklik.
- **Alur Generate AI**: Mengirim prompt teks bebas ke server -> menampilkan daftar `HabitSuggestion` di modal pratinjau -> pengguna dapat mencentang/mengubah item -> konfirmasi simpan memanggil pembuatan habit batch ke database.
- **Unduh Proyek ZIP**: Menekan tombol unduh memicu permintaan ke `/api/download-zip` yang mengemas direktori lengkap `naomi-p6-pbo2026-springboot-habittracker` (beserta seluruh 6 tahapan implementasi, `pom.xml`, `.env.example`, `schema.sql`, unit test `InMemory`, dan integration test `H2`) menjadi arsip `.zip` untuk diunduh langsung.
