# Arsitektur – Aplikasi Pencatat Pengeluaran Harian
 
Versi 0.1 · Mengikuti PRD v0.1 dan `desain.md` · Bagian bertanda **[usulan]** adalah usulan yang sudah disetujui pengguna dan boleh diubah nanti (daftar di bagian 11).
 
## 1. Ringkasan
 
Aplikasi web PWA yang dipasang ke layar utama HP. Pengguna login, mencatat pemasukan dan pengeluaran, lalu melihat ringkasan bulanan dan tahunan. Data tersimpan per akun di PostgreSQL (Neon). Browser tidak pernah berhubungan langsung dengan database; semua lewat server aplikasi.
 
```
HP (PWA)  ──HTTPS──▶  Server aplikasi (Next.js)  ──▶  Neon PostgreSQL
                          │
                          ├──▶ Google (login)
                          └──▶ Layanan email (link reset kata sandi)
```
 
## 2. Keputusan Dari Pengguna
 
| Hal | Keputusan |
|---|---|
| Bentuk aplikasi | PWA (tombol Pasang Aplikasi, bukan file APK) |
| Database | Neon PostgreSQL |
| Login | Email dan kata sandi (wajib registrasi dulu) atau akun Google |
| Lupa kata sandi | Ada, reset lewat link email |
| Koneksi | Wajib online di MVP; mode offline menyusul |
| Cadangan data | Unduh dan pulihkan lewat browser |
| Tipe pengeluaran | Otomatis dari kategori, bisa diubah per entri |
| Saldo | Pengaturan bawa sisa saldo (ya/tidak), total uang selalu ada, fitur Sesuaikan saldo |
| Zona waktu | Mengikuti zona waktu tempat pengguna berada, bukan satu zona tetap |
| Verifikasi email | Kode OTP dikirim ke email, pengguna memasukkannya di halaman khusus OTP |
 
## 3. Teknologi [usulan]
 
| Lapisan | Pilihan | Alasan singkat |
|---|---|---|
| Aplikasi | Next.js (React, TypeScript, App Router) | Satu proyek untuk tampilan dan API, mudah dipasang sebagai PWA |
| Database | Neon PostgreSQL via driver `@neondatabase/serverless` | Sesuai pilihan pengguna, cocok untuk server tanpa kondisi (serverless) |
| ORM dan migrasi | Drizzle ORM | Ringan, tipe data aman, migrasi jelas |
| Login | Better Auth | Mendukung email dan kata sandi, Google, dan reset kata sandi; agent wajib membaca dokumentasi terbarunya |
| Email | Resend (atau SMTP lain) | Untuk kode OTP dan link reset kata sandi |
| Validasi | Zod | Semua input API divalidasi |
| Gaya | Tailwind CSS | Sesuai token warna di `desain.md` |
| Grafik | Grafik buatan sendiri dari SVG/CSS | Hanya batang sederhana, tanpa pustaka berat |
| PWA | `manifest.webmanifest` + service worker kecil (hanya menyimpan cache tampilan) | Mendukung tombol Pasang Aplikasi |
| Hosting | Vercel (aplikasi) + Neon (database) | Mudah untuk pemula; cek batas paket gratis terbaru sebelum memakai |
 
## 4. Model Data
 
Semua tabel data pengguna punya `user_id` dan selalu difilter dengan itu. Nominal disimpan sebagai **bilangan bulat rupiah** (`bigint`), bukan desimal. Nama tabel memakai bahasa Inggris agar umum di kode; artinya dijelaskan di sini.
 
| Tabel | Isi | Kolom utama |
|---|---|---|
| `users`, `accounts`, `sessions`, `verifications` | Akun, tautan login Google, sesi, token reset | Dikelola Better Auth |
| `categories` | Kategori pengeluaran per pengguna | `id`, `user_id`, `name`, `default_type` (`needs` / `fun`), `icon`, `is_archived` |
| `expenses` | Pengeluaran | `id`, `user_id`, `amount`, `category_id`, `type` (`needs` / `fun`), `spent_on` (tanggal), `note`, `created_at` |
| `incomes` | Pemasukan | `id`, `user_id`, `amount`, `source` (`allowance` / `salary` / `bonus` / `other`), `received_on`, `note`, `created_at` |
| `balance_adjustments` | Hasil fitur Sesuaikan saldo | `id`, `user_id`, `adjusted_on`, `app_total`, `actual_total`, `delta` |
| `settings` | Pengaturan (satu baris per pengguna) | `user_id`, `opening_balance`, `carry_over` (boolean), `pct_needs`, `pct_fun`, `pct_saving` (jumlah 100), `timezone` (contoh `Asia/Jakarta`), `last_backup_at` (timestamptz, boleh kosong) |
| `profile_photos` | Satu foto opsional per pemilik, terpisah dari sesi dan tabel autentikasi | `user_id` (PK, FK ke user dengan ON DELETE CASCADE), `mime_type`, `data` (WebP dalam Base64), `version` (UUID), `updated_at` |
| `deletion_limits` | Pembatas penghapusan lintas instans server | PK gabungan `user_id` dan `scope`, `started_at`, `attempts`. Migrasi `0002_deletion_limits.sql`. |
 
Kategori awal (dibuat otomatis saat pengguna mendaftar): Makan, Transport, Tagihan, Belanja Kebutuhan (tipe `needs`); Hiburan (tipe `fun`); Lainnya (tipe `needs`, bisa diubah).
 
Aturan data:
 
- `type` pada `expenses` terisi dari `categories.default_type` saat entri dibuat, lalu boleh diubah per entri.
- `spent_on` dan `received_on` bertipe `date` dan diisi dari tanggal lokal pengguna. Hari dalam seminggu dihitung dari kolom ini, tidak disimpan.
- **Zona waktu mengikuti pengguna.** Saat registrasi, aplikasi membaca zona waktu perangkat (`Intl.DateTimeFormat().resolvedOptions().timeZone`) dan menyimpannya di `settings.timezone`. Pengguna bisa mengubahnya di Pengaturan [usulan]. Server memakai zona ini untuk menentukan "hari ini" dan batas awal-akhir bulan; tanggal transaksi yang sudah tersimpan tidak berubah jika zona diganti.
- Indeks: `(user_id, spent_on)` dan `(user_id, received_on)`.
 
## 5. Rumus Perhitungan
 
- **Total uang yang dimiliki** = `opening_balance` + Σ pemasukan − Σ pengeluaran + Σ `delta` penyesuaian (semua sejak awal).
- **Sesuaikan saldo:** pengguna mengetik `actual_total`. Server menghitung `app_total` saat itu, menyimpan `delta = actual_total − app_total`, sehingga total uang menjadi sama dengan `actual_total`.
- **Saldo awal bulan:** jika `carry_over` aktif, sama dengan total uang di akhir bulan sebelumnya; jika tidak, 0.
- **Saldo bulan ini** = saldo awal bulan + pemasukan bulan − pengeluaran bulan + `delta` bulan itu. Pengaturan `carry_over` hanya memengaruhi angka ini, tidak memengaruhi total uang.
- **Hiburan vs kepentingan:** Σ pengeluaran per `type` dibagi total pengeluaran bulan.
- **Hari paling boros:** jumlah pengeluaran dikelompokkan per hari dalam seminggu (Senin–Minggu); ambil yang terbesar.
- **Persentase anggaran:** dihitung terhadap total pemasukan bulan itu; dibandingkan dengan `pct_*` di pengaturan untuk membuat tips otomatis. Pos tabungan dihitung dari target, karena tabungan tidak dicatat sebagai pengeluaran.
 
## 6. API
 
Semua rute di bawah `/api`, membutuhkan sesi login kecuali rute auth. Respons berupa JSON.
 
| Rute | Fungsi |
|---|---|
| `POST /api/auth/*` | Daftar, kirim dan verifikasi OTP, masuk, keluar, Google, lupa dan reset kata sandi (ditangani Better Auth) |
| `GET /api/history?period=week&date=2026-12-17` | Transaksi pengguna sesi dari yang terbaru untuk `week` (Senin sampai Minggu), `month`, atau `year`. Tanggal opsional mengikuti hari ini di zona waktu pengguna. Periode yang seluruhnya di masa depan ditolak. |
| `GET /api/summary/month?ym=2026-12` | Total uang, saldo bulan, pemasukan, pengeluaran, per kategori, per hari, per tipe, hari paling boros, saldo awal bulan (`monthOpeningBalance`), jumlah bersih penyesuaian (`totalAdjustments`), daftar `adjustments` (tanggal, saldo lama, saldo baru, selisih), dan lima `recentTransactions` terbaru termasuk penyesuaian. Parameter opsional `history=1` menyertakan `transactions` lengkap bulan tersebut, diurutkan dari yang terbaru. Nominal di luar batas bilangan aman JSON dikirim sebagai string. |
| `GET /api/summary/year?y=2026` | Total pengeluaran, 12 bulan, kategori terbesar dan tiga teratas, bulan berjalan lokal, status transaksi, serta selisih bersih penyesuaian (null jika tidak ada). Peringkat membandingkan minimal dua bulan sejak transaksi pertama pengguna sampai bulan berjalan dalam tahun pilihan. |
| `GET /api/expenses?from=&to=` · `POST` · `PATCH /:id` · `DELETE /:id` | Kelola pengeluaran |
| `GET /api/incomes?from=&to=` · `POST` · `PATCH /:id` · `DELETE /:id` | Kelola pemasukan |
| `GET /api/categories` · `POST` · `PATCH /:id` | Kelola kategori (arsipkan, tidak dihapus jika sudah dipakai) |
| `POST /api/balance/adjust` | Body: `actual_total`; menyimpan penyesuaian saldo |
| `PATCH /api/balance/adjust/:id` | Ubah `delta` (rupiah bulat bertanda selain nol) atau `adjustedOn` (YYYY-MM-DD) milik pengguna sesi. Saldo dihitung dari selisih terbaru. Saldo lama dan baru saat pencatatan hanya arsip. |
| `DELETE /api/balance/adjust/:id` | Hapus penyesuaian milik pengguna sesi. |
| `GET /api/settings` · `PUT /api/settings` | Baca dan simpan pengaturan |
| `GET /api/data` | Jumlah seluruh pengeluaran, pemasukan dan penyesuaian saldo pengguna sesi untuk konfirmasi. |
| `DELETE /api/data` | Tanpa isi permintaan. Ketiga jenis catatan dihapus dalam satu transaksi Neon. Saldo awal, akun, kategori, foto dan pengaturan tetap ada. |
| `DELETE /api/account` | Hanya menerima `email`. Server membandingkannya dengan email sesi setelah membuang spasi tepi dan mengabaikan kapitalisasi. Penghapusan akun, data terkait melalui FK, semua sesi, tautan login dan token verifikasi berlangsung dalam satu transaksi. Cookie autentikasi diakhiri setelah berhasil. |
| `GET /api/profile/photo` · `PUT /api/profile/photo` · `DELETE /api/profile/photo` | Baca, ganti atau hapus foto milik sesi. PUT menerima biner JPEG, PNG atau WebP maksimal 200.000 byte. Respons JSON memuat photo (mimeType, data, version) atau null dengan Cache-Control private, no-store. |
| `GET /api/backup` | Unduh JSON Kashflow versi 1 dengan waktu pembuatan, pengaturan, kategori, pengeluaran, pemasukan dan penyesuaian. Nominal berupa string bilangan bulat. Tanpa autentikasi, user_id, foto dan waktu unduhan terakhir. Unduhan berhasil memperbarui last_backup_at (migrasi 0003_last_backup_at.sql). Maksimal 5 permintaan per menit per akun. |
| `POST /api/backup/restore` | JSON Kashflow versi 1, maksimal 4 MB dan 20.000 baris, 5 permintaan per menit per akun. Validasi Zod di klien dan server. Setelah pratinjau dan tahan 3 detik, satu transaksi mengganti pengaturan, kategori, pengeluaran, pemasukan dan penyesuaian dengan ID baru sesuai sesi. ID kategori dipetakan ulang. Foto, autentikasi dan last_backup_at tetap. Kegagalan membatalkan semua perubahan. |
 
Setiap rute memeriksa sesi dan memvalidasi input dengan Zod. Identitas pemilik hanya berasal dari sesi.

Setiap DELETE dihitung secara atomik di PostgreSQL per pengguna selama 60 detik. Batasnya 20 percobaan bersama untuk penghapusan satuan, 5 untuk data akun dan 5 untuk akun. Permintaan berlebih mendapat HTTP 429. Jika pemeriksaan batas gagal, penghapusan ditolak.
 
## 7. Alur Penting
 
**Registrasi email:** isi nama, email, kata sandi → akun dibuat dengan status belum terverifikasi, `settings` (termasuk `timezone`) dan kategori awal dibuat → server mengirim kode OTP 6 digit ke email → aplikasi membuka **halaman OTP** → pengguna memasukkan kode → email terverifikasi → masuk ke Beranda. Akun yang belum terverifikasi selalu diarahkan ke halaman OTP saat mencoba masuk, dan tidak bisa membuka Beranda.
 
**Aturan OTP [usulan]:** 6 digit angka acak, disimpan sebagai hash, berlaku 10 menit dan sekali pakai; maksimal 5 kali salah lalu kode hangus dan harus minta kode baru; tombol Kirim ulang aktif setelah 60 detik; permintaan kode dibatasi per email dan per alamat IP.
 
**Login Google:** akun dibuat otomatis saat pertama kali masuk, `timezone` diisi dari perangkat, dan tidak perlu OTP karena email Google sudah terverifikasi. Jika email Google sama dengan akun email yang sudah ada, tautkan ke akun yang sama hanya bila email Google terverifikasi [usulan].
 
**Lupa kata sandi:** isi email → server membuat token acak, menyimpan hash-nya dengan masa berlaku 1 jam dan sekali pakai → kirim link lewat email → pengguna membuat kata sandi baru → token dihapus. Pesan di layar selalu sama, baik email terdaftar maupun tidak.
 
**Catat pengeluaran:** pilih kategori → tipe terisi otomatis → nominal, tanggal (default hari ini), catatan → simpan → Beranda diperbarui.
 
### PWA

Manifest di `app/manifest.webmanifest` membuka `/` dalam mode standalone. Pemeriksaan sesi di Beranda mengarahkan pengguna yang belum masuk ke Masuk. Ikon PNG dan favicon berasal dari logo K di `app/icon.svg`.

Service worker `public/sw.js` hanya didaftarkan di produksi. Cache hanya untuk ikon yang terdaftar, satu halaman publik `/offline.html` dan JS, CSS serta font WOFF build yang bertanda immutable. Navigasi membutuhkan jaringan. Saat koneksi terputus, tampilkan halaman offline tanpa data akun. Jangan menyimpan halaman aplikasi, autentikasi, respons RSC, API, unduhan cadangan atau transaksi tertunda. Pencatatan wajib online.

Naikkan versi `kashflow-static-` saat mengganti aset atau strategi cache. Worker baru menunggu tab lama ditutup, lalu membersihkan hanya versi lama Kashflow. Untuk melepasnya, buka Chrome DevTools > Application > Service Workers > Unregister dan hapus cache Kashflow di Cache Storage. Gunakan origin terpisah untuk pengembangan agar worker produksi tidak mengontrolnya.

Penawaran pemasangan `beforeinstallprompt` ditangkap sejak aplikasi dibuka. Di Akun, Chrome Android dan browser desktop yang mendukungnya dapat membuka dialog bawaan. Safari iPhone dan iPad menampilkan petunjuk Tambah ke Layar Utama. Kejadian `appinstalled` atau mode standalone menandai aplikasi terpasang.
 
## 8. Keamanan
 
- Kunci rahasia hanya di variabel lingkungan server; tidak boleh ada di kode atau di variabel yang dikirim ke browser (misalnya berawalan `NEXT_PUBLIC_`).
- Kata sandi disimpan sebagai hash (argon2id atau bcrypt), tidak pernah sebagai teks asli.
- Cookie sesi: `httpOnly`, `secure`, `sameSite=lax`.
- Batasi percobaan login, permintaan OTP, dan permintaan lupa kata sandi per alamat IP dan per email.
- OTP dan token reset hanya disimpan sebagai hash, dan tidak pernah muncul di log.
- Setiap query data wajib memakai `user_id` dari sesi; uji bahwa pengguna A tidak bisa membaca data pengguna B.
- File cadangan yang diunggah divalidasi dengan skema yang sama dengan API biasa dan dibatasi ukurannya.
- Foto profil dikecualikan dari cadangan dan pemulihan. Tinjau kembali keputusan ini pada Fase 9. Klien membatasi berkas asli hingga 10 MiB dan memangkasnya menjadi 512 × 512. Server memeriksa isi, mendekode dan menyandikan ulang gambar tanpa EXIF. Migrasi tabel tersedia di `db/migrations/0001_profile_photos.sql`.
- Jangan mencatat (log) kata sandi, token, atau isi cadangan.
 
## 9. Struktur Folder [usulan]
 
```
/app            halaman dan rute API (App Router)
  /(auth)       login, daftar, verifikasi OTP, lupa kata sandi
  /(app)        beranda, riwayat, laporan, akun, akun/pengaturan (pengaturan lama dialihkan ke akun)
  /api          rute API
/components     komponen tampilan
/lib            db, auth, email, rumus perhitungan, format rupiah
/db             skema Drizzle dan migrasi
/public         manifest, ikon, service worker
```
 
Rumus di bagian 5 ditulis sebagai fungsi murni di `/lib` dan wajib punya uji otomatis.
 
## 10. Variabel Lingkungan
 
| Nama | Isi |
|---|---|
| `DATABASE_URL` | Alamat koneksi Neon |
| `BETTER_AUTH_SECRET` | Kunci rahasia sesi |
| `BETTER_AUTH_URL` / `APP_URL` | Alamat aplikasi |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login Google |
| `RESEND_API_KEY`, `EMAIL_FROM` | Pengiriman email |
 
Sediakan `.env.example` tanpa nilai asli; `.env` masuk `.gitignore`.
 
## 11. Keputusan Usulan yang Disetujui
 
Disetujui pengguna dan boleh diubah nanti jika ada kebutuhan baru:
 
1. Tumpukan teknologi di bagian 3 (Next.js, Drizzle, Better Auth, Resend, Vercel).
2. Pemulihan cadangan **menimpa** seluruh data akun, bukan menggabungkan.
3. Akun Google ditautkan otomatis ke akun email yang sama jika emailnya terverifikasi.
4. Aturan OTP di bagian 7 (6 digit, berlaku 10 menit, maksimal 5 kali salah, kirim ulang setelah 60 detik) dan pengguna boleh mengubah zona waktu di Pengaturan.
 
## 12. Di Luar MVP
 
Mode offline dengan sinkronisasi, notifikasi pengingat, ekspor PDF/Excel, scan struk, dan berbagi data antar pengguna.
