# Tugas – Aplikasi Pencatat Pengeluaran Harian
 
Versi 0.1 · Acuan: PRD v0.1, `desain.md`, `arsitektur.md`
 
## Cara Memakai
 
- Kerjakan **berurutan**, satu tugas per langkah. Setiap tugas berakhir dengan satu commit yang jelas.
- Sebuah tugas selesai hanya jika syarat "Selesai jika" terpenuhi. Centang `[x]` setelah itu.
- Tugas bertanda **[PENGGUNA]** harus dikerjakan manusia di situs layanan terkait; AI agent berhenti dan meminta nilainya.
- Jika ada hal yang tidak jelas, rujuk dokumen di atas. Jangan mengarang fitur di luar PRD.
 
## Fase 0 – Persiapan Akun [PENGGUNA]
 
- [ ] **T0.1** Buat repositori GitHub kosong untuk proyek. Selesai jika: alamat repo tersedia.
- [ ] **T0.2** Buat proyek di Neon. Selesai jika: `DATABASE_URL` (alamat koneksi) didapat.
- [ ] **T0.3** Buat akun Resend dan kunci API. Selesai jika: `RESEND_API_KEY` didapat. Untuk mengirim ke email pengguna sungguhan, Resend meminta domain terverifikasi; saat pengembangan, email uji ke akun sendiri cukup.
- [ ] **T0.4** Buat kredensial login Google di Google Cloud (OAuth client untuk aplikasi web). Selesai jika: `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` didapat; alamat callback diisi setelah alamat aplikasi diketahui (lokal dan Vercel).
- [ ] **T0.5** Hubungkan repo ke Vercel. Selesai jika: Vercel menampilkan proyek dan alamat aplikasi.
 
## Fase 1 – Fondasi Proyek
 
- [x] **T1.1** Buat proyek Next.js (TypeScript, App Router, Tailwind). Selesai jika: halaman awal berjalan di komputer lokal.
- [x] **T1.2** Susun struktur folder sesuai `arsitektur.md` bagian 9, tambahkan `.env.example`, pastikan `.env` ada di `.gitignore`. Selesai jika: tidak ada rahasia di repo.
- [ ] **T1.3** Masukkan token warna, font (Inter dan Space Grotesk), dan mode gelap otomatis dari `desain.md`. Selesai jika: halaman uji menampilkan warna benar di mode terang dan gelap.
- [x] **T1.4** Tulis fungsi format rupiah dan tanggal Indonesia di `/lib`. Selesai jika: `Rp 1.050.000`, `−60.000`, `215rb` terbentuk benar dan punya uji.
 
## Fase 2 – Database
 
- [x] **T2.1** Sambungkan Drizzle ke Neon. Selesai jika: satu query uji berhasil dari server.
- [x] **T2.2** Buat skema tabel `categories`, `expenses`, `incomes`, `balance_adjustments`, `settings` (bagian 4 `arsitektur.md`) beserta indeks, lalu jalankan migrasi. Selesai jika: tabel ada di Neon.
- [x] **T2.3** Buat fungsi pembuat data awal untuk pengguna baru: baris `settings` (termasuk `timezone`) dan enam kategori awal. Selesai jika: dipanggil dua kali tidak membuat data ganda.
 
## Fase 3 – Rumus Perhitungan
 
- [x] **T3.1** Tulis fungsi murni di `/lib`: total uang, saldo bulan (dengan dan tanpa `carry_over`), penyesuaian saldo, rasio hiburan vs kepentingan, hari paling boros, persentase anggaran (bagian 5 `arsitektur.md`). Selesai jika: ada uji otomatis dengan contoh angka, termasuk bulan tanpa data dan pergantian bulan.
 
## Fase 4 – Akun dan Login
 
- [x] **T4.1** Pasang Better Auth dengan adaptor Drizzle dan Neon; baca dokumentasi terbarunya. Selesai jika: tabel akun terbentuk.
- [x] **T4.2** Registrasi email dan kata sandi: simpan zona waktu perangkat, buat data awal (T2.3), kirim OTP 6 digit lewat Resend. Selesai jika: email OTP masuk.
- [ ] **T4.3** Halaman verifikasi OTP: aturan di `arsitektur.md` bagian 7 (berlaku 10 menit, maksimal 5 kali salah, kirim ulang setelah 60 detik). Selesai jika: kode benar membuka Beranda; kode salah, kedaluwarsa, dan terlalu sering salah ditolak dengan pesan jelas.
- [ ] **T4.4** Login email dan kata sandi; akun belum terverifikasi diarahkan ke halaman OTP. Selesai jika: kedua kasus diuji.
- [ ] **T4.5** Login Google (tanpa OTP; tautkan ke akun email sama hanya jika email Google terverifikasi). Selesai jika: pengguna baru dan pengguna lama sama-sama berhasil masuk.
- [ ] **T4.6** Lupa kata sandi: kirim link reset berlaku 1 jam dan sekali pakai; pesan di layar sama untuk email terdaftar maupun tidak. Selesai jika: kata sandi baru bisa dipakai dan link tidak bisa dipakai dua kali.
- [ ] **T4.7** Batasi percobaan (login, OTP, lupa kata sandi) dan lindungi semua halaman aplikasi dan rute API dengan sesi. Selesai jika: akses tanpa login ditolak.
- [ ] **T4.8** Layar Login, Daftar, Verifikasi OTP, dan Lupa kata sandi sesuai `desain.md`. Selesai jika: semua alur T4.2–T4.6 bisa dijalankan dari tampilan.
  - Tombol mata Login, Daftar, dan Reset diuji di Chrome pada 360, 390, 768, 1024, 1440, dan 1920 px dalam kedua tema. Kata sandi awalnya tersembunyi. Klik dan keyboard mengubah tampilan serta label tanpa mengubah nilai atau mengirim formulir. Area ketuk minimal 44 × 44 px. Atribut autocomplete terjaga.
 
## Fase 5 – API Data
 
- [x] **T5.1** API pengeluaran (daftar, tambah, ubah, hapus) dengan validasi Zod dan `user_id` dari sesi. Selesai jika: ada uji bahwa pengguna A tidak bisa membaca atau mengubah data pengguna B.
- [x] **T5.2** API pemasukan, dengan aturan yang sama. Selesai jika: lulus uji yang sama.
- [x] **T5.3** API kategori (daftar, tambah, ubah, arsipkan). Selesai jika: kategori yang sudah dipakai tidak bisa dihapus, hanya diarsipkan.
- [x] **T5.4** API Sesuaikan saldo. Selesai jika: setelah penyesuaian, total uang sama dengan jumlah yang diketik.
- [x] **T5.5** API ringkasan bulan dan tahun. Selesai jika: hasilnya cocok dengan fungsi di Fase 3 untuk data uji.
- [x] **T5.6** API pengaturan (baca dan simpan, termasuk validasi persentase berjumlah 100 dan zona waktu valid). Selesai jika: input tidak valid ditolak.

Verifikasi Fase 5 (16 Desember 2026) — `pnpm test:integration` lulus 7 uji pada branch Neon khusus uji. Handler API dipanggil langsung dengan sesi Better Auth. Cakupan meliputi isolasi dua pengguna, penolakan akses tanpa sesi di luar rute auth, penyesuaian bersamaan, dan ringkasan di batas bulan serta tahun Jakarta dan Makassar. Pembersihan kedua akun dan data terkait diperiksa setelah uji.

Untuk menjalankan ulang, isi `DATABASE_URL_TEST` di `.env.local` dengan URL branch Neon uji yang sudah memiliki skema aplikasi. Perintah menolak URL kosong atau endpoint yang sama dengan `DATABASE_URL`, termasuk versi pooler. `pnpm test` menjalankan uji biasa secara terpisah.
 
## Fase 6 – Layar Utama
 
Mockup tersedia untuk Beranda. Layar lain mengikuti `desain.md`; jika perlu, buat mockup dulu (lihat `desain.md` bagian 9).
 
- [x] **T6.1** Kerangka aplikasi: navigasi bawah (Beranda, Riwayat, Laporan, Pengaturan) dan tombol Catat. Selesai jika: perpindahan halaman berjalan.
- [x] **T6.2** Layar Beranda sesuai mockup, memakai API ringkasan. Selesai jika: data nyata tampil, termasuk kondisi kosong untuk pengguna baru.
  - T6.1–T6.2 diuji di Chrome dalam mode terang dan gelap pada 360×800, 390×844, 768×1024, 960×600, 1024×768, dan 1440×900 px. Navigasi bawah berpindah ke sidebar dan Beranda menjadi dua kolom mulai lebar 1024 px.
  - Urutan Tab dan fokus di Beranda lulus di semua ukuran. Efek hover tautan diuji pada desktop. Respons contoh kosong, berisi transaksi, dan dengan teks panjang serta nominal besar tidak menimbulkan gulir horizontal.
  - Uji ulang Chrome pada lebar 360, 390, 768, 1024, 1440, dan 1920 px dalam kedua tema. Beranda kosong dan berisi data contoh tidak bergulir horizontal. Pada desktop, jarak kedua sisi konten sama dan batas atas serta bawah kedua kolom sejajar.
  - Pada enam lebar yang sama dan kedua tema, Chrome mendeteksi animasi isi dan perpindahan titik di empat menu. Tidak terdeteksi bingkai tanpa isi. Saat gerakan dikurangi, kedua animasi tidak berjalan.
- [x] **T6.3** Layar Catat pengeluaran: tipe terisi otomatis dari kategori dan bisa diubah, tanggal default hari ini menurut zona waktu pengguna. Selesai jika: entri tersimpan dan Beranda ikut berubah.
  - Chrome dan Neon uji pada 360, 390, 768, 1024, dan 1440 px dalam kedua tema. Sepuluh entri tersimpan dan total Beranda berubah tanpa muat ulang manual. Tanggal mengikuti Asia/Makassar saat browser memakai Asia/Jakarta. Uji kirim ganda dan coba lagi setelah simulasi gagal simpan lulus.
- [x] **T6.4** Layar Catat pemasukan (sumber: uang jajan, gaji, bonus, lainnya). Selesai jika: total uang bertambah.
  - Chrome dan Neon uji pada 360, 390, 768, 1024, dan 1440 px dalam kedua tema. Nominal tetap saat berganti jenis. Sepuluh pemasukan masing-masing Rp 15.000 menaikkan total uang dan pemasukan di Beranda menjadi Rp 150.000. Setelah pengeluaran Rp 10.000, total uang menjadi Rp 140.000 dan pemasukan tetap Rp 150.000.
- [x] **T6.5** Layar Sesuaikan saldo (tampilkan total di aplikasi, selisih, dan konfirmasi). Selesai jika: selisih tercatat sebagai penyesuaian.
  - Chrome dan Neon uji pada 360, 390, 768, 1024, dan 1440 px dalam kedua tema. Sepuluh penyesuaian cocok dengan konfirmasi dan total Beranda, termasuk penurunan ke Rp 0. Selisih nol dan pembatalan tidak mengirim permintaan. Klik ganda hanya menyimpan sekali dan input tetap ada setelah simulasi gagal simpan.
- [x] **T6.6** Layar Riwayat: daftar transaksi, filter bulan, ubah dan hapus dengan konfirmasi. Selesai jika: perubahan langsung tercermin di ringkasan.
  - Chrome dan Neon khusus uji, 17 Desember 2026. Riwayat diperiksa pada 360, 390, 768, 1024, 1440, dan 1920 px dalam kedua tema tanpa luapan horizontal halaman. Fokus keyboard, hover, panel ringkasan yang tetap terlihat, dan baris terakhir setelah memuat 35 transaksi diperiksa.
  - Filter jenis, tiga periode, rincian tahunan, keadaan kosong, dan coba lagi lulus. Uji otomatis mencakup minggu lintas bulan dan tahun. Subtotal harian mengecualikan penyesuaian, sedangkan bersih periode menyertakannya.
  - Ubah dan hapus ketiga jenis transaksi memperbarui Beranda. Konfirmasi dapat dibatalkan dan penghapusan langsung berlaku setelah disetujui. Uji Neon membuktikan isolasi dua akun serta perhitungan ulang total, saldo bulan dan saldo awal berikutnya saat bawa sisa saldo aktif.
 
- [ ] **T6.7** (tambahan) Sistem animasi dan keadaan memuat seluruh aplikasi. Selesai jika aturan motion, komponen bersama, skeleton, transisi dan perilaku gulir teruji termasuk mode kurangi gerakan dan perangkat sentuh.
  - Aturan Motion ada di PRD bagian 7 dan AGENTS.md. Token bersama ada di `app/globals.css`. Tidak ada dependensi animasi baru.
  - Chrome dengan CPU diperlambat 4 kali, 17 Desember 2026. Sepuluh layar diperiksa pada lebar 360, 390, 768, 1024, 1440 dan 1920 px dalam tema terang dan gelap tanpa luapan horizontal halaman. Pada pemuatan awal 390 px, pengukuran terakhir tidak mencatat pergeseran tata letak. Mode kurangi gerakan diuji termasuk skeleton dan pergantian periode Riwayat.
  - Uji Chrome dan Neon khusus uji mencakup penyesuaian, ubah dan hapus transaksi, konsistensi angka Beranda, periode dan filter. Data lama tetap terlihat saat periode dimuat. Uji komponen mencakup skeleton, jeda delapan baris pertama dan status tombol.
  - Kelancaran pada CPU 4 kali lebih lambat belum terbukti. Pengukuran di dalam halaman mencatat jeda di atas 50 ms saat diam dan saat mengganti periode. Periksa ulang di Chrome DevTools Performance dengan rekaman layar.
  - Gulir utama tetap milik dokumen. Tidak ditemukan pemblokiran overscroll pada html atau body. Simulasi sentuh Chrome menggulir daftar panjang tanpa menggeser tombol Catat. Tidak ada efek regang buatan karena risiko gerakan ganda dan gangguan pada tarik untuk memuat ulang. Pantulan bawaan mengikuti browser dan sistem operasi.

### Uji manual T6.7 di HP

1. Buka Riwayat berisi daftar panjang di Safari iPhone dan Chrome Android. Ulangi dari ikon layar utama jika aplikasi sudah terpasang.
2. Di batas atas tarik ke bawah perlahan lalu lepas. Di batas bawah tarik ke atas lalu lepas. Catat apakah isi meregang, memantul, atau hanya muncul indikator bawaan. Pastikan tidak ada gerakan ganda.
3. Gulir di tengah daftar. Geser chip yang meluap dan gulir formulir ubah yang tinggi. Pastikan area yang disentuh bergerak, menu bawah dan Catat dapat diketuk, serta tarik untuk memuat ulang tetap berfungsi jika didukung browser.
4. Aktifkan Kurangi Gerakan pada perangkat lalu ulangi. Periksa bahwa kilau dan animasi aplikasi berhenti. Catat perangkat, versi browser, mode browser atau layar utama dan hasilnya.

## Fase 7 – Laporan
 
- [x] **T7.1** Laporan bulanan: total akhir bulan, per kategori, per hari, hiburan vs kepentingan, hari paling boros. Selesai jika: angka cocok dengan Riwayat.
  - Tata letak diperiksa di Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam dua tema. Grafik mendahului kategori di HP dan tablet. Hari paling boros berada di dalam grafik, catatan penyesuaian terpisah dan bisa digulir hingga bebas dari tombol Catat.
  - Chrome dan Neon khusus uji, 17 Desember 2026. Pengeluaran Rp 250.000 dan penyesuaian negatif Rp 10.000 cocok dengan Riwayat. Kenaikan 25%, penurunan 50%, kategori, komposisi, puncak tanggal dan total per hari dalam seminggu diperiksa. Uji integrasi membandingkan data laporan dengan Riwayat di zona Jakarta dan Makassar.
  - Diuji pada 360, 390, 768, 1024, 1440 dan 1920 px dalam dua tema tanpa luapan horizontal. Kontrol laporan minimal 44 px. Skeleton, data lama saat berganti bulan, bulan kosong, batas bulan berjalan, coba lagi, kurangi gerakan dan tab Tahunan sementara diperiksa.
- [x] **T7.2** Laporan tahunan: total setahun, grafik per bulan, bulan paling hemat dan paling boros, kategori terbesar. Selesai jika: jumlah 12 bulan sama dengan total setahun.
  - Neon khusus uji, 17 Desember 2026. Nilai tiap bulan cocok dengan 12 laporan bulanan dan jumlahnya sama dengan total setahun serta pengeluaran Riwayat. Batas 31 Desember dan 1 Januari diuji untuk Jakarta dan Makassar. Peringkat mengecualikan bulan sebelum transaksi pertama dan sesudah bulan berjalan, serta tidak muncul untuk satu bulan.
  - Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px, kedua tema. Tidak ada luapan horizontal halaman dan tombol laporan minimal 44 px. Total Rp 850.000 cocok dengan Riwayat. Grafik berlabel, tiga kategori, selisih penyesuaian, pemilihan bulan dengan keyboard, tahun kosong, skeleton, data lama saat memuat, coba lagi dan kurangi gerakan diperiksa.
 
## Fase 8 – Pengaturan dan Tips
 
- [x] **T8.1** Layar Pengaturan: saldo awal, bawa sisa saldo (ya/tidak), target persentase, zona waktu. Selesai jika: perubahan tersimpan dan memengaruhi hitungan.
  - Chrome dan Neon khusus uji. Menonaktifkan bawa sisa saldo mengubah saldo bulan dari Rp 1.050.000 ke Rp 50.000 dengan total uang tetap Rp 1.050.000. Setelah saldo awal naik Rp 50.000, Beranda menampilkan Rp 1.100.000 tanpa muat ulang manual. Data mencakup penyesuaian negatif Rp 50.000.
  - Uji integrasi memeriksa rumus Fase 3, penolakan input tidak valid, isolasi akun serta batas Desember dan Januari di Jakarta dan Makassar tanpa mengubah transaksi lama.
  - Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam dua tema tanpa luapan horizontal. Diuji juga peringatan saat meninggalkan halaman, konfirmasi saldo dan keluar, gagal simpan dan coba lagi, klik ganda, toast, serta mode kurangi gerakan.
- [x] **T8.1b** Tugas tambahan Akun dan profil. Selesai jika navigasi dan alihan bekerja, kedua formulir tersimpan mandiri, foto dapat dipangkas, diganti dan dihapus hanya oleh pemilik, serta tampilan responsif teruji.
  - 18 Desember 2026. Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam kedua tema. Akun dan Pengaturan tidak meluap horizontal. Kontrol minimal 44 px. Diuji juga alihan, navigasi bawah dan sidebar, roda gigi, peringatan perubahan, penyimpanan kedua halaman, saldo di Beranda dan keluar.
  - Neon khusus uji dan Chrome. Inisial, pangkas, geser, zoom, unggah, ganti, gagal unggah tanpa kehilangan foto, hapus dan penolakan file tidak valid teruji. Tes API memeriksa isolasi akun, ukuran dan ketiadaan EXIF. Sentuhan disimulasikan di Chrome. Kamera HP fisik belum diuji.
  - Migrasi tabel foto hanya dijalankan di Neon uji. Database asli menunggu persetujuan pengguna.
- [x] **T8.1c** Tugas tambahan Zona bahaya di Pengaturan. Selesai jika Keluar, tombol tahan lima detik, hapus data dan hapus akun dengan konfirmasi email berfungsi, dibatasi lajunya dan terisolasi antar akun.
  - 18 Desember 2026. Tes dengan waktu simulasi membuktikan pelepasan pada 4,9 detik membatalkan, sedangkan 5 detik diikuti penyelesaian animasi memicu satu penghapusan. Diuji juga pembatalan saat bergeser, Spasi, Enter dan mode kurangi gerakan.
  - Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam dua tema. Zona bahaya dan kedua dialog tanpa luapan horizontal, kontrol minimal 44 px. Penghapusan di Riwayat, foto, data dan akun, coba lagi setelah gagal, Keluar, cookie dan pesan Masuk teruji. Sentuhan disimulasikan di Chrome. Getaran perangkat fisik belum diuji.
  - Neon khusus uji. Penghapusan data mempertahankan akun, kategori, foto dan pengaturan. Total kembali ke saldo awal. Penghapusan akun membersihkan data, sesi, tautan Google uji dan verifikasi. Login lama gagal dan pendaftaran baru dengan email yang sama berhasil. Isolasi pengguna, penolakan tanpa sesi dan pembatasan semua rute hapus teruji. Migrasi 0002 hanya diterapkan ke cabang uji.
- [x] **T8.1d** Tugas tambahan tombol tahan 3 detik. Selesai jika permintaan dikirim pada detik ketiga, animasi mengikuti hasil server, pembatalan, coba lagi, mode kurangi gerakan dan pengumuman aksesibel teruji.
  - Pengujian waktu simulasi membuktikan pelepasan pada 2,9 detik membatalkan, sedangkan 3 detik mengirim satu permintaan. Urutan animasi, status aksesibel, server lambat, gagal dan coba lagi teruji.
  - Chrome dengan Neon uji untuk pengeluaran, pemasukan, penyesuaian, foto profil dan data akun pada 360, 390, 768, 1024, 1440 dan 1920 px dalam mode terang dan gelap tanpa luapan horizontal. Hapus akun tetap memakai email. Pembaca layar fisik belum diuji.
- [x] **T8.2** Tips anggaran otomatis (target vs realisasi) di Beranda atau Laporan. Selesai jika: tips berubah sesuai data uji yang melewati dan tidak melewati target.
 
## Fase 9 – Cadangan Data
 
- [x] **T9.1** Unduh cadangan (file JSON seluruh data akun). Selesai jika: file berisi semua tabel data milik pengguna saja.
  - Chrome dan Neon uji. File JSON Kashflow versi 1 berisi lima kelompok data pengguna tanpa foto, autentikasi dan user_id. Nama mengikuti zona waktu pengguna dan last_backup_at diperbarui setelah berhasil.
- [x] **T9.2** Pulihkan dari file: validasi skema, batasi ukuran, tampilkan konfirmasi bahwa data akun akan **ditimpa**. Selesai jika: unduh lalu pulihkan menghasilkan data yang sama persis, dan file rusak ditolak tanpa mengubah data.
  - Neon uji. Data, hubungan kategori, saldo serta ringkasan bulan dan tahun cocok setelah pemulihan. File tidak valid ditolak. Kegagalan sebelum commit membatalkan seluruh transaksi. Isolasi dua akun, foto, waktu cadangan, sesi dan pembatasan laju teruji.
  - Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam mode terang dan gelap. Bagian cadangan dan pratinjau tanpa luapan horizontal, tombol minimal 44 px. Alur unduh, pilih file, seret dan lepas, batal, tahan 3 detik dan pembaruan empat layar teruji.
 
## Fase 10 – PWA dan Tampilan Akhir
 
- [x] **T10.1** Manifest, ikon, dan service worker kecil (hanya cache tampilan; pencatatan tetap wajib online). Selesai jika: Lighthouse atau pemeriksaan PWA di Chrome menyatakan bisa dipasang.
  - Build produksi dan Chrome 154 dengan Neon uji. DevTools Protocol melaporkan manifest tanpa galat dan daftar galat pemasangan kosong. Ikon, cakupan, arah masuk, cache statis, penutupan data saat offline dan Coba lagi setelah tersambung teruji. Lighthouse tidak tersedia.
- [x] **T10.2** Tombol Pasang Aplikasi di Chrome Android dan petunjuk Tambah ke Layar Utama di iPhone. Selesai jika: keduanya diuji di perangkat atau emulator.
  - Emulasi perangkat di Chrome melalui Playwright untuk Pixel 5, iPhone 13 dan iPad Pro. Dialog dipicu lewat kejadian tiruan, panduan Safari, saran browser lain, mode standalone dan toast sukses teruji. Tombol, panduan dan halaman offline tanpa luapan horizontal pada 360, 390, 768, 1024, 1440 dan 1920 px di kedua tema. Pemasangan nyata di HP dan Safari asli belum diuji.
- [x] **T10.3** Periksa mode gelap dan terang di semua layar, jarak, kontras, dan area ketuk minimal 44 px. Selesai jika: tidak ada teks yang sulit dibaca.
  - Diuji di Chrome dengan Neon uji pada lebar 360, 390, 768, 1024, 1440 dan 1920 px dalam dua tema. Pemeriksaan mencakup ukuran teks hingga 200%, orientasi mendatar, area aman simulasi, area ketuk, fokus dialog dan pengurangan gerakan. Pemeriksaan axe pada 390 px dan uji rasio token di `lib/contrast.test.ts`. HP fisik dan Safari asli belum diuji.
 
## Fase 11 – Rilis
 
- [ ] **T11.1** Isi variabel lingkungan di Vercel (`arsitektur.md` bagian 10) dan perbarui alamat callback Google. Selesai jika: aplikasi di Vercel bisa login Google dan menerima email OTP.
- [ ] **T11.2** Jalankan migrasi ke database produksi. Selesai jika: tabel ada di Neon produksi.
- [ ] **T11.3** Uji alur lengkap di HP sungguhan: daftar → OTP → catat pemasukan dan pengeluaran → laporan → cadangan → pasang aplikasi. Selesai jika: semua berjalan tanpa galat.
- [ ] **T11.4** Tinjau keamanan menurut `arsitektur.md` bagian 8: tidak ada rahasia di kode, kata sandi di-hash, cookie aman, isolasi data antar pengguna. Selesai jika: setiap poin dicentang dengan bukti.
 
## Fase R - Perombakan tampilan v5

- [x] **R1** Perbarui palet dan font seluruh aplikasi, tambahkan tema tersimpan dan lampu di Akun serta Pengaturan, pindahkan cadangan dan rapikan Zona bahaya. Verifikasi alur akun, kontras, gerakan dan enam lebar layar dalam dua tema.
  - Lint, pemeriksaan TypeScript, 130 tes unit, 18 tes integrasi dan build produksi lulus.
  - Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam tema terang dan gelap. Perbandingan tampilan sebelum dan sesudah mencakup 12 halaman. Pemeriksaan lebar halaman dan target ketuk 44 px mencakup pratinjau cadangan. Pemeriksaan kontras memakai axe pada 390 px dan uji token di `lib/contrast.test.ts`. Rasio tercatat di `desain.md` bagian 8.
  - Ketiga pilihan tema, perubahan tema sistem, cookie pada HTML setelah muat ulang, warna PWA, ketuk, tarik, Enter, Spasi, transisi 850 ms, mode kurangi gerakan dan browser tanpa View Transitions teruji. Bagian yang tertutup navigasi menunggu guliran.
  - Akun sementara di Neon uji dipakai untuk menyimpan anggaran, saldo awal, zona waktu dan bawa sisa saldo, mengunggah dan menghapus foto, mengunduh dan memulihkan cadangan, menyeret file, membatalkan tindakan, menahan 3 detik, keluar, menghapus data dan mengonfirmasi penghapusan akun dengan email.

- [x] **R2** Sesuaikan Beranda dengan mockup v5, navigasi HP dan tablet, lampu serta animasi saat terlihat. Pertahankan kolom dan sidebar desktop.
  - Lint, pemeriksaan TypeScript, 133 tes unit, 18 tes integrasi dan build produksi lulus. Tes integrasi dan alur Chrome memakai akun sementara di database uji.
  - Sapaan pada batas jam dan zona waktu berbeda, layar pembuka, grafik kosong, satu hari dan 31 hari, label puncak di kedua tepi, pemilihan titik lewat sentuhan, kursor dan keyboard, serta guliran daftar 10 transaksi sudah diuji.
  - Chrome memverifikasi fokus dan kedua pilihan menu tambah, arah transisi tab, lokasi lampu, kemunculan bagian Riwayat dan Laporan saat digulir, serta mode kurangi gerakan. Pada pengukuran grafik 390 px dengan CPU diperlambat 4×, tidak ada jeda di atas 50 ms dalam 144 interval antarframe.
  - Chrome pada 360, 390, 768, 1024, 1440 dan 1920 px dalam tema terang dan gelap tidak menunjukkan guliran horizontal atau tombol dan tautan di bawah 44 × 44 px. Dua kolom desktop tetap 1,25fr dan 1fr. Perbandingan piksel sidebar Beranda termasuk tombol Catat dengan R1 identik pada ketiga lebar desktop di kedua tema.

- [ ] **R3** Sesuaikan tampilan dengan mockup v5 tanpa mengubah tata letak desktop atau perhitungan.
  - [x] **Bagian 1** Satukan grafik pengeluaran Beranda dan Laporan. Rapikan rincian kategori, komposisi, daftar bulan serta Anggaran vs realisasi.
    - Lint dan typecheck lulus. Pemeriksaan tampilan dan interaksi dilakukan pengguna.
  - [x] **Bagian 2** Rapikan Catat pengeluaran, pemasukan dan Sesuaikan saldo.
    - Lint dan typecheck lulus. Tampilan, interaksi dan penyimpanan belum diperiksa di aplikasi.
  - [x] **Bagian 3** Rapikan Riwayat, filter dan ringkasan periode.
    - Animasi menunggu React memasang tiap elemen. Penyesuaian saldo tetap bisa diubah dan dihapus di Riwayat, serta hanya dibaca di Beranda.
    - Lint dan typecheck lulus. Pemeriksaan konsol, tampilan dan interaksi di aplikasi dilakukan pengguna.
  - [x] **Bagian 4** Rapikan Laporan Bulanan dan Tahunan serta Tips anggaran.
    - Lint dan typecheck lulus. Tampilan dan interaksi belum diperiksa di aplikasi.

- [x] **R4a** Fondasi anggaran per kategori, tipe Tabungan, kartu Dana per kategori, API pindah dana dan cadangan versi 2.
  - Migrasi 0004 diterapkan ke database asli. Empat tes rumus, lint dan typecheck lulus. Tampilan dan alur di aplikasi belum diperiksa.

- [x] **R4b** Donat dan batang dana, Total semua dana di Akun, mode bersama, pratinjau anggaran serta pindah dana dari Beranda dan Akun dengan pengelolaan di Riwayat.
  - Migrasi 0005 diterapkan ke database asli. Tiga tes rumus, lint dan typecheck lulus. Tampilan dan alur penyimpanan belum diuji di aplikasi.

## MVP Dianggap Selesai Jika
 
- Semua tugas di atas tercentang.
- Pengguna bisa mencatat pengeluaran dalam waktu singkat (target PRD: kurang dari 10 detik per entri).
- Total bulanan, total tahunan, hari paling boros, dan perbandingan hiburan vs kepentingan tampil benar.
- Login email dengan OTP, login Google, lupa kata sandi, dan cadangan data berfungsi.
