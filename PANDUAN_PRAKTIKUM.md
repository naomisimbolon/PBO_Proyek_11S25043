# Panduan Praktikum: Habit Tracker Spring Boot 4.1.2 + Vaadin 25.3.4 (Clean Architecture)

- **Proyek**: `naomi-p6-pbo2026-springboot-habittracker`
- **Base Package**: `org.delcom.naomispringboothabittracker`
- **Java**: `25`

---

## Tahap 1 — Setup Proyek (`pom.xml`, YAML, `.env` & `DotEnv`)
1. Buat proyek Maven dengan parent `spring-boot-starter-parent:4.1.2`, `java.version=25`, dan `vaadin-bom:25.3.4`.
2. Tambahkan dependensi `spring-boot-starter-web`, `spring-boot-starter-jdbc`, `vaadin-spring-boot-starter`, `postgresql`, serta `h2` + `spring-boot-starter-test` untuk unit & integration test.
3. Siapkan `.env` dari `.env.example` berisi `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `ROOT_USERNAME`, `ROOT_PASSWORD`, `ROOT_NAME`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, dan `UPLOAD_DIR`.
4. Muat variabel `.env` melalui `DotEnv.load()` di `Application.main(...)` sebelum memanggil `SpringApplication.run(Application.class, args)`.
5. Konfigurasikan `application.yml` (termasuk `spring.servlet.multipart.enabled: false` agar Vaadin 25 `UploadHandler` menangani unggahan file secara langsung) serta `schema.sql` untuk tabel `users`, `habits`, dan `habit_logs`.

## Tahap 2 — Domain Layer (`domain/`)
Layer murni Java 25 tanpa ketergantungan framework eksternal:
- **Model & Value Object**: `UserRole` (`ADMIN`, `USER`), `HabitFrequency` (`DAILY`, `WEEKLY`), `HabitStatusFilter` (`ALL`, `NOT_DONE_TODAY`, `DONE_TODAY`), `User`, `Habit`, `HabitLog`, `HabitWithProgress`, `HabitSuggestion`, dan `AuthSession`.
- **Utilitas Domain**: `PasswordHasher` (SHA-256 hex digest) dan `StreakCalculator` (menghitung capaian hari ini/minggu ini serta `currentStreak` & `bestStreak` harian maupun mingguan).
- **Port Interface**: `UserRepository`, `HabitRepository`, `HabitLogRepository`, `AiHabitGeneratorPort`, dan `FileStoragePort`.

## Tahap 3 — Use Case Layer (`usecase/`)
Orkestrasi aturan bisnis aplikasi:
- `AuthUseCase`: registrasi akun baru (`USER`), validasi username unik, verifikasi login SHA-256, serta seeding akun `ADMIN` dari konfigurasi `ROOT_*`.
- `UserProfileUseCase`: pembaruan profil dan avatar pengguna, serta daftar pengguna khusus peran `ADMIN`.
- `HabitUseCase`: CRUD habit milik pengguna sendiri, filter status (`ALL` / `NOT_DONE_TODAY` / `DONE_TODAY`), pengurutan bawaan terbaru di atas (`createdAt DESC`), serta akses read-only bagi `ADMIN` untuk melihat habit pengguna lain.
- `HabitLogUseCase`: pencatatan progres (`+1` atau kurangi progres hari ini) dengan agregasi log per tanggal.
- `AiHabitGeneratorUseCase`: memanggil port AI untuk menghasilkan pratinjau `HabitSuggestion`, lalu menyimpan item terpilih secara batch ke repository.

## Tahap 4 — Adapter Layer (`adapter/`)
Implementasi port domain terhadap infrastruktur nyata & test double:
- **Persistence JDBC PostgreSQL**: `JdbcUserRepository`, `JdbcHabitRepository`, `JdbcHabitLogRepository` menggunakan `JdbcTemplate` dan query SQL berparameter (`?`).
- **Persistence InMemory**: `InMemoryUserRepository`, `InMemoryHabitRepository`, `InMemoryHabitLogRepository` untuk unit test cepat tanpa database.
- **Adapter AI**: `OpenAiHabitGeneratorAdapter` memakai `java.net.http.HttpClient` + `tools.jackson.databind.json.JsonMapper` (Jackson 3 di Spring Boot 4) ke endpoint `OPENAI_BASE_URL/chat/completions`.
- **Adapter Storage**: `LocalFileStorageAdapter` menyimpan foto profil & sampul habit ke `UPLOAD_DIR` dengan pengamanan path traversal dan mengembalikan URL `/uploads/<nama-file>`.

## Tahap 5 — Framework Layer (`framework/`)
Antarmuka Vaadin 25.3.4 & integrasi web:
- `SessionManager`: mengelola `AuthSession` pada `VaadinSession`.
- `UploadsResourceConfig`: memetakan `/uploads/**` ke direktori lokal `UPLOAD_DIR`.
- `MainLayout`: tata letak utama minimalis emerald dengan navigasi Habits, Profil, dan Panel Admin (khusus `ADMIN`).
- `LoginView` & `RegisterView`: halaman masuk dan daftar berbasis username + kata sandi.
- `HabitDashboardView`: dasbor utama berisi metrik progres, bilah filter status/frekuensi/cari, daftar habit urut terbaru di atas, aksi `+1 Log`, streak, edit/hapus, unggah cover image dengan `ImageZoomDialog`, serta tombol `Generate AI` yang membuka `AiHabitPreviewDialog`.
- `ProfileView`: ubah nama/bio dan unggah foto profil memakai Vaadin 25 `UploadHandler.inMemory(...)`.
- `AdminUsersView`: inspeksi daftar user dan habit milik user lain secara *read-only* bagi peran `ADMIN`.

## Tahap 6 — Composition Root (`AppConfig`) & Checklist Verifikasi
- `AppConfig` merangkai seluruh bean Use Case, Repository JDBC, `OpenAiHabitGeneratorAdapter`, `LocalFileStorageAdapter`, serta `CommandLineRunner` untuk seed root admin.
- **Checklist Verifikasi**:
  1. Jalankan unit test InMemory & integration test JDBC H2: `mvn test`
  2. Salin `.env.example` ke `.env`, isi kredensial PostgreSQL, `ROOT_*`, dan `OPENAI_API_KEY`.
  3. Jalankan aplikasi: `mvn spring-boot:run` lalu buka `http://localhost:8080`.
  4. Uji registrasi user baru, login, buat habit harian & mingguan, unggah cover image dan klik untuk zoom, catat log hingga streak bertambah, filter status, dan uji `Generate AI` -> Preview -> Simpan.
  5. Login sebagai `ADMIN` (`admin` / `admin123`), verifikasi bahwa Admin memiliki habit pribadi dan dapat melihat habit user lain secara *read-only* di `/admin`.
