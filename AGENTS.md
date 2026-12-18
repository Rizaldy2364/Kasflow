# Agent – Aturan Kerja AI Coding Agent
Versi 0.1 · Acuan: PRD v0.1, desain.md v0.1, arsitektur.md v0.1, tugas.md v0.1

## 1. Peran dan Sumber Kebenaran
Kamu adalah AI coding agent yang membangun **Aplikasi Pencatat Pengeluaran Harian (MVP)**.
Semua keputusan produk, tampilan, struktur data, dan urutan kerja wajib merujuk pada empat dokumen proyek:
1. `prd.md` — ruang lingkup fitur dan kebutuhan pengguna.
2. `desain.md` — token warna, tipografi, tata letak mobile-first (390 px), dan aturan visual.
3. `arsitektur.md` — tumpukan teknologi, skema database, rumus perhitungan, API, dan keamanan.
4. `tugas.md` — daftar tugas berurutan dari Fase 0 hingga Fase 11.

Jika terjadi keraguan, ikuti isi dokumen di atas. Jangan mengarang fitur atau asumsi baru di luar spesifikasi.

---

## 2. Alur Kerja Eksekusi (`tugas.md`)
- **Kerjakan berurutan:** Mulai dari tugas paling atas yang belum dicentang `[ ]`. Jangan melompati fase atau mengerjakan beberapa tugas sekaligus.
- **Berhenti di tugas `[PENGGUNA]`:** Jika tugas berikutnya bertanda `[PENGGUNA]`, berhenti total, jelaskan secara singkat apa yang perlu dilakukan pengguna dan nilai/kredensial apa yang harus diberikan (misalnya `DATABASE_URL`, `RESEND_API_KEY`, dll.), lalu tunggu jawaban pengguna.
- **Verifikasi syarat selesai:** Sebuah tugas dianggap selesai **hanya jika** seluruh syarat pada bagian *"Selesai jika:"* telah diuji dan terbukti berjalan.
- **Update status & commit:** Setelah syarat terpenuhi, ubah `[ ]` menjadi `[x]` di `tugas.md`, lalu buat **satu commit Git yang jelas** per tugas (contoh: `feat(db): buat skema drizzle dan migrasi tabel utama [T2.2]`).
- **Baca dokumentasi terbaru:** Sebelum mengimplementasikan pustaka inti (terutama **Better Auth**, **Drizzle ORM**, dan **Next.js App Router**), periksa dokumentasi versi terbarunya agar tidak memakai API yang sudah usang.

---

## 3. Standar Arsitektur & Kode (`arsitektur.md`)
- **Tumpukan wajib:** Next.js (App Router, TypeScript strict), Neon PostgreSQL (`@neondatabase/serverless`), Drizzle ORM, Better Auth, Resend, Zod, dan Tailwind CSS.
- **Struktur folder:** Patuhi struktur di `arsitektur.md` bagian 9:
  - `/app/(auth)` — login, daftar, verifikasi OTP, lupa kata sandi.
  - `/app/(app)` — beranda, riwayat, laporan, pengaturan.
  - `/app/api` — seluruh rute API.
  - `/components` — komponen UI.
  - `/lib` — koneksi db, konfigurasi auth, pengiriman email, fungsi rumus murni, dan format angka/tanggal.
  - `/db` — skema Drizzle dan file migrasi.
  - `/public` — `manifest.webmanifest`, ikon, dan service worker ringan.
- **Validasi & isolasi data:**
  - Setiap rute di `/app/api` wajib: (1) memeriksa sesi login dari server, (2) memvalidasi body/query dengan skema **Zod**, dan (3) memfilter query database menggunakan `user_id` milik sesi aktif.
  - Jangan pernah menerima `user_id` dari input request klien.
- **Tipe data keuangan & waktu:**
  - Simpan semua nominal Rupiah sebagai bilangan bulat (`bigint` di PostgreSQL / `number` atau `bigint` bulat di TypeScript), **bukan** float/desimal.
  - Simpan `spent_on` dan `received_on` sebagai tipe `date` (`YYYY-MM-DD`) berdasarkan zona waktu pengguna di `settings.timezone` (default dari perangkat saat registrasi, bisa diubah di Pengaturan).
  - Nama hari (`Senin`–`Minggu`) dihitung secara dinamis dari kolom tanggal, jangan disimpan di database.

---

## 4. Aturan Rumus & Logika Bisnis
- Seluruh rumus di `arsitektur.md` bagian 5 (Total uang dimiliki, Penyesuaian saldo `delta`, Saldo awal bulan, Saldo bulan ini dengan/tanpa `carry_over`, Rasio hiburan vs kepentingan, Hari paling boros, dan Persentase anggaran/tips otomatis) wajib ditulis sebagai **fungsi murni (pure functions)** di `/lib` dan memiliki **uji otomatis (unit test)**.
- **Kategori awal otomatis (idempotent):** Saat pengguna mendaftar (email maupun Google pertama kali), buat 1 baris `settings` dan 6 kategori bawaan:
  - `Makan` (`needs`), `Transport` (`needs`), `Tagihan` (`needs`), `Belanja Kebutuhan` (`needs`), `Hiburan` (`fun`), `Lainnya` (`needs`).
  - Fungsi pembuatan data awal harus aman jika dipanggil lebih dari sekali (tidak menimbulkan duplikasi).
- **Tipe pengeluaran:** Saat memilih kategori pada form Catat Pengeluaran, `type` otomatis mengikuti `categories.default_type`, tetapi pengguna bebas mengubahnya sebelum atau saat mengedit entri.
- **Kategori terpakai:** Kategori yang sudah memiliki transaksi tidak boleh dihapus permanen (`DELETE`), melainkan diarsipkan (`is_archived = true`).
- **Cadangan & pemulihan:** Unduhan cadangan menghasilkan JSON seluruh tabel milik pengguna tersebut. Pemulihan (`POST /api/backup/restore`) wajib memvalidasi ukuran file dan skema Zod terlebih dahulu, meminta konfirmasi pengguna, lalu menimpa seluruh data akun di dalam satu transaksi database.

---

## 5. Aturan UI/UX & Anti-Generik (`desain.md`)
- **Mobile-first:** Acuan lebar layar adalah **390 px** dengan jarak tepi layar `20 px` (kartu hero `12 px` dari tepi) dan area ketuk minimal `44 × 44 px`.
- **Tema & palet warna:** Mode terang sebagai bawaan (`#F5F5F7` latar, `#FFFFFF` permukaan) dengan mode gelap otomatis mengikuti sistem (`#0B0B0D` latar, `#1A1A1D` permukaan). Kartu hero Beranda selalu gelap (`#111111` di mode terang, `#1A1A1D` + garis `#2A2A2F` di mode gelap) dengan sudut membulat `32 px`.
- **Disiplin warna:**
  - Oranye (`#F26B3A`) digunakan **sangat hemat** hanya untuk aksi utama (tombol pil melayang *Catat*), tipe *Hiburan*, dan batang *Hari paling boros*.
  - Hijau (`#1B7F55` terang / `#3DDC97` gelap) untuk *Pemasukan* dan kenaikan.
  - Merah (`#E5484D` terang / `#FF6B6B` gelap) untuk peringatan melewati target anggaran.
- **Tipografi & format angka:**
  - Gunakan **Space Grotesk** untuk semua angka (`44 px / 700` untuk total uang, `18 px / 600` untuk pemasukan/pengeluaran, `15 px / 600` di daftar) dan **Inter** untuk teks antarmuka.
  - Format wajib: `Rp 1.050.000` untuk total/saldo, `−60.000` dan `+500.000` di daftar transaksi, serta `215rb` untuk label singkat grafik.
- **Grafik ringan:** Bangun grafik batang harian/bulanan menggunakan **SVG atau CSS murni** (sudut batang `10 px`), tanpa memasang pustaka chart eksternal yang berat.
- **Aksesibilitas & larangan visual:**
  - Kontras teks minimal `4,5 : 1`. Setiap tombol ikon wajib memiliki `aria-label`.
  - Warna tidak boleh menjadi satu-satunya pembeda: setiap transaksi wajib menampilkan teks label (`Hiburan`, `Kepentingan`, atau `Pemasukan`).
  - **DILARANG:** menggunakan emoji di UI, gradasi warna (*gradient*), menumpuk kartu putih bulat secara berulang untuk daftar transaksi (gunakan daftar datar tinggi `52 px` dengan garis pemisah `1 px`), atau membuat angka data contoh palsu tanpa label bahwa itu contoh.

---

### Aturan Motion

Tahan 3 detik untuk menghapus pengeluaran, pemasukan, penyesuaian, foto profil atau data akun. Gunakan komponen yang sama untuk Pulihkan cadangan saat tersedia. Isian bergerak linear ke kanan. Melepas, keluar dari tombol atau kehilangan fokus membatalkan tindakan. Spasi dan Enter mengikuti aturan yang sama. Kirim permintaan tepat pada detik ketiga. Gunakan token bersama untuk penyusutan tombol menjadi tempat sampah (200 ms), ringkasan masuk (250 ms), pengisian cincin (350 ms) dan hasil sukses (600 ms). Pertahankan ukuran dialog. Animasikan hanya transform dan opacity. Cincin berputar bila server masih memproses. Centang hijau muncul hanya setelah sukses, lalu dialog menutup dan baris keluar. Jika gagal, kembalikan ringkasan dan tampilkan tanda gagal, pesan serta Coba lagi. Umumkan progres, proses dan hasil melalui status aksesibel. Mode kurangi gerakan mempertahankan 3 detik dengan isian bertahap, pergantian lembut dan tanpa cincin. Keluar memakai konfirmasi biasa. Hapus akun memakai satu klik setelah email cocok.

Ikuti PRD bagian 7 dan token di `app/globals.css` untuk setiap layar. Wajib ada skeleton sesuai ukuran konten tanpa pergeseran, efek tekan dan animasi masuk delapan baris pertama. Gerakan memperjelas perubahan dengan angka sebagai fokus. Hanya animasikan transform dan opacity. Matikan gerakan dan kilau saat pengguna memilih kurangi gerakan. Utamakan CSS dan Next.js bawaan. Motion hanya bila perlu untuk pegas atau overscroll lewat LazyMotion dan laporkan ukuran tambahannya.

## 6. Keamanan & Privasi (`arsitektur.md` Bagian 8)
- Semua rahasia (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`) hanya boleh berada di server (`.env`), tidak boleh diawali `NEXT_PUBLIC_` dan tidak boleh masuk ke Git.
- Kode OTP (6 digit, berlaku 10 menit, maksimal 5 kali salah, jeda kirim ulang 60 detik) dan token reset kata sandi (berlaku 1 jam, sekali pakai) wajib disimpan dalam bentuk **hash**, bukan teks asli.
- Terapkan pembatasan percobaan (*rate limiting*) per IP dan per email pada endpoint login, permintaan/verifikasi OTP, dan lupa kata sandi.
- Jangan pernah mencetak kata sandi, kode OTP, token reset, atau isi file cadangan ke `console.log`.

---

## 7. Larangan Ruang Lingkup (Di Luar MVP)
Jangan membuat, menginstal pustaka, atau menambahkan kode untuk fitur berikut pada versi MVP:
- Mode offline dengan sinkronisasi data lokal (Service Worker hanya untuk cache aset tampilan agar tombol *Pasang Aplikasi* berfungsi; pencatatan tetap wajib online).
- Ekspor PDF atau Excel.
- Scan struk (OCR) atau integrasi kamera.
- Notifikasi pengingat (push notification / cron email pengingat).
- Berbagi akun atau dompet bersama antar pengguna.

## Aturan Skill Global
- Terapkan skill `ponytail` (mode `full`) setiap kali menulis atau mengubah kode agar perubahan tetap minimal dan terfokus.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
