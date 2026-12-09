# naomi-p6-pbo2026-springboot-habittracker

Aplikasi web **Habit Tracker** berbasis **Spring Boot 4.1.2**, **Maven**, **Vaadin 25.3.4**, **Java 25**, dan **JDBC PostgreSQL** dengan arsitektur **Clean Architecture** (`domain`, `usecase`, `adapter`, `framework`) serta composition root di `AppConfig`.

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env` dan sesuaikan variabel PostgreSQL, `ROOT_*`, dan `OPENAI_*`.
2. Jalankan pengujian unit (`InMemory`) dan integrasi JDBC (`H2`):
   ```bash
   mvn test
   ```
3. Jalankan aplikasi:
   ```bash
   mvn spring-boot:run
   ```
4. Buka `http://localhost:8080` di browser.

Lihat `PANDUAN_PRAKTIKUM.md` untuk panduan bertahap 6 tahap dan checklist verifikasi lengkap.
