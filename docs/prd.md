# PRD – Aplikasi Pencatat Pengeluaran Harian
**Versi 0.1** · *Draft awal untuk didiskusikan*

---

## 1. Latar Belakang
Pengguna merasa uangnya cepat habis tetapi tidak tahu persis berapa yang keluar, untuk apa, dan pada hari apa. Aplikasi ini membantu mencatat pengeluaran harian dengan cepat, lalu merangkumnya per bulan dan per tahun, serta memberi panduan pembagian anggaran yang sehat.

## 2. Tujuan
- Mencatat pengeluaran harian dalam waktu kurang dari 10 detik per entri.
- Menampilkan total pengeluaran per bulan dan per tahun.
- Menunjukkan pola pengeluaran: per kategori, per hari dalam seminggu, dan hiburan vs kepentingan.
- Memberi tips alokasi anggaran (makan, kepentingan, tabungan) dan membandingkannya dengan kondisi nyata pengguna.

## 3. Target Pengguna
Individu (pelajar, mahasiswa, pekerja) yang ingin mulai mengatur keuangan pribadi tanpa aplikasi yang rumit. Pada tahap awal, satu pengguna per perangkat.

## 4. Ruang Lingkup MVP

### Termasuk:
1. **Tambah, ubah, hapus pengeluaran** (nominal, kategori, tanggal, catatan opsional).
2. **Kategori:** Makan, Transport, Tagihan, Belanja Kebutuhan, Hiburan, Lainnya (bisa diubah).
3. **Tipe pengeluaran:** Kepentingan atau Hiburan (otomatis dari kategori sebagai bawaan, dapat diubah per entri).
4. **Ringkasan bulanan:** total, rincian per kategori, grafik harian.
5. **Ringkasan tahunan:** total setahun dan grafik per bulan.
6. **Analisis hari:** hari apa pengeluaran paling besar (Senin–Minggu).
7. **Input pemasukan (uang awal):** uang jajan, gaji, atau sumber lain, dicatat per tanggal, serta pengaturan target pembagian anggaran dan pilihan bawa sisa saldo ke bulan berikutnya (ya/tidak), serta fitur **Sesuaikan saldo** untuk mengoreksi total uang yang dimiliki.
8. **Tips otomatis** berdasarkan perbandingan target vs realisasi.
9. **Pasang aplikasi (PWA):** tombol *Pasang Aplikasi* agar bisa dipasang ke layar utama dan dibuka seperti aplikasi biasa.
10. **Cadangan data:** unduh file cadangan dan pulihkan data saat ganti HP atau browser dibersihkan.
11. **Akun dan login:** pengguna masuk dengan email dan kata sandi (setelah registrasi) atau dengan akun Google, agar data tersimpan per akun.
12. **Lupa kata sandi:** reset kata sandi lewat link yang dikirim ke email.

### Belum termasuk (versi berikutnya):
- Berbagi akun antar pengguna
- Scan struk
- Ekspor PDF/Excel
- Notifikasi pengingat
- Mode offline

## 5. Fitur Utama

### 5.1 Input Pengeluaran
Form singkat: nominal, kategori, tipe (kepentingan/hiburan), tanggal (default hari ini), catatan. Tombol cepat untuk kategori yang sering dipakai.

### 5.2 Input Pemasukan (Uang Awal)
Pengguna mencatat uang masuk seperti uang jajan atau gaji: nominal, sumber (uang jajan, gaji, bonus, lainnya), tanggal, dan catatan. Pemasukan boleh dicatat lebih dari sekali dalam sebulan, misalnya uang jajan mingguan.

Saldo dihitung dari total pemasukan dikurangi total pengeluaran, dan menjadi dasar sisa uang serta persentase anggaran. Di **Pengaturan**, pengguna memilih apakah sisa saldo bulan ini dibawa ke bulan berikutnya atau tidak; pilihan ini hanya memengaruhi saldo bulanan.

Total uang yang dimiliki selalu dihitung dari saldo awal ditambah seluruh pemasukan dikurangi seluruh pengeluaran sejak aplikasi dipakai, dan ditampilkan di dashboard. Jika angka ini tidak cocok dengan uang sebenarnya, pengguna memakai fitur **Sesuaikan saldo**: cukup mengetik jumlah uang yang sebenarnya, lalu aplikasi mencatat selisihnya sebagai penyesuaian dan total uang yang dimiliki ikut berubah.

### 5.3 Dashboard Bulan Ini
- Total pengeluaran bulan berjalan
- Saldo bulan ini (mengikuti pengaturan bawa sisa saldo)
- Total uang yang dimiliki
- Pembagian per kategori
- Maksimal 10 transaksi terakhir dalam daftar bergulir. Penyesuaian hanya bisa dibaca di Beranda.

### 5.4 Laporan Bulanan
- Total akhir bulan
- Grafik batang per hari
- Rincian kategori
- Persentase hiburan vs kepentingan
- Hari paling boros

### 5.5 Laporan Tahunan
- Total setahun
- Grafik per bulan
- Bulan paling hemat dan paling boros
- Kategori terbesar

### 5.6 Pembagian Anggaran dan Tips
Pemasukan diambil dari data **Input Pemasukan** bulan berjalan. Aplikasi menyarankan pembagian awal lalu membandingkan dengan pengeluaran nyata.

| Pos | Saran Awal | Isi |
| :--- | :---: | :--- |
| **Kebutuhan** (makan, transport, tagihan) | 50% | Kepentingan hidup sehari-hari |
| **Hiburan dan keinginan** | 30% | Jajan, nongkrong, hobi |
| **Tabungan dan dana darurat** | 20% | Disisihkan di awal bulan |

Variasi untuk kondisi pelajar atau penghasilan terbatas, misalnya `60/20/20` atau makan dipisah: **Makan 40% · Kepentingan lain 30% · Hiburan 10% · Tabungan 20%**. Persentase bisa diubah sendiri oleh pengguna. *Ini panduan umum, bukan nasihat keuangan profesional.*

> **Contoh tips otomatis:** *"Pengeluaran hiburan bulan ini 38% dari pemasukan, melebihi target 30%."*

### 5.7 Pasang Aplikasi (PWA)
Aplikasi dibuat sebagai PWA: website yang dapat dipasang ke layar utama HP, tampil layar penuh, dan terbuka cepat seperti aplikasi biasa.
- **Chrome Android:** aplikasi menampilkan tombol *Pasang Aplikasi* yang memasangnya dengan satu ketukan, tanpa Play Store.
- **iPhone (Safari):** tombol ini tidak tersedia, jadi aplikasi menampilkan petunjuk *Tambah ke Layar Utama*.

Hasilnya bukan file APK; pembungkusan menjadi APK dapat dilakukan nanti tanpa menulis ulang aplikasi.

### 5.8 Cadangan Data
Selain tersimpan di akun, pengguna dapat mengunduh file cadangan lewat browser dan memulihkannya dengan mengunggah file tersebut kembali, misalnya saat ganti HP atau data browser terhapus. Aplikasi menampilkan tanggal cadangan terakhir.

### 5.9 Akun dan Login
Pengguna dapat masuk dengan dua cara:
1. **Email dan kata sandi:** Pengguna harus registrasi dulu dengan mengisi nama, email, dan kata sandi. Setelah itu aplikasi mengirim kode OTP ke email, dan pengguna memasukkannya di halaman verifikasi OTP. Setelah email terverifikasi, pengguna dapat masuk dengan email dan kata sandi tersebut.
2. **Akun Google:** Pengguna masuk dengan satu ketukan lewat akun Google tanpa registrasi terpisah; akun aplikasi dibuat otomatis saat pertama kali masuk.

**Lupa kata sandi:** Untuk pengguna yang login dengan email, tersedia tombol *Lupa kata sandi*. Pengguna memasukkan email, lalu aplikasi mengirim link reset ke email tersebut. Link berlaku sementara dan hanya sekali pakai; lewat link itu pengguna membuat kata sandi baru. Pengguna yang login dengan Google tidak memerlukan fitur ini.

## 6. Kebutuhan Data
- **Pengeluaran:** `id`, `nominal`, `kategori`, `tipe`, `tanggal`, `catatan`
- **Kategori:** `id`, `nama`, `tipe_bawaan`, `ikon`
- **Akun** menampilkan profil dengan foto atau inisial, nama dan email. Pengguna dapat memangkas, mengganti dan menghapus fotonya, mengatur target anggaran dan saldo awal. Pasang aplikasi tersedia di bawah saldo awal.
- **Zona bahaya** di bagian bawah Pengaturan memuat Keluar, Hapus data akun dan Hapus akun. Hapus data akun hanya membersihkan seluruh pengeluaran, pemasukan dan penyesuaian saldo. Konfirmasi menampilkan jumlah masing-masing. Hapus akun menghapus seluruh data dan akses akun secara permanen.
- **Akun → Pengaturan** dibuka lewat roda gigi di profil. Tampilan menyediakan Ikuti sistem (bawaan), Terang dan Gelap. Cadangan data tersedia sebelum Zona bahaya. Zona waktu dan pilihan bawa sisa saldo disimpan terpisah dari formulir Akun. Tanggal transaksi lama tetap sama.
- **Pemasukan:** `id`, `nominal`, `sumber` (uang jajan, gaji, bonus, lainnya), `tanggal`, `catatan`
- **Penyesuaian saldo:** `id`, `tanggal`, `jumlah_di_aplikasi`, `jumlah_sebenarnya`, `selisih`
- **Pengguna:** `id`, `nama`, `email`, `metode_login` (email atau Google), `kata_sandi` (disimpan terenkripsi / hash, bukan teks asli)

*Catatan: Hari dalam seminggu dihitung dari tanggal, tidak perlu disimpan terpisah.*

## 7. Kebutuhan Non-Fungsional
- Sederhana dan cepat; dapat dipakai di layar HP.
- Data tersimpan per akun di database online PostgreSQL (Neon). Pencatatan membutuhkan koneksi internet; mode offline menyusul di versi berikutnya.
- Format rupiah dan tanggal Indonesia; zona waktu mengikuti tempat pengguna berada.
- Data pribadi tidak dikirim ke pihak lain.

### Aturan Motion

Di Beranda, Riwayat, Laporan, Akun dan Pengaturan, gunakan IntersectionObserver untuk memunculkan setiap bagian saat pertama kali terlihat. Bagian di bawah layar menunggu guliran. Tampilkan baris berurutan dengan jeda 35 ms untuk delapan baris pertama. Di daftar transaksi terakhir, gunakan jeda 80 ms saat baris masuk dari kiri. Pertahankan ruang konten dengan skeleton. Matikan gerakan dan kilau saat pengguna memilih kurangi gerakan.

LampuTema di kanan atas memiliki area ketuk minimal 44 × 44 px. Ketukan, Enter, Spasi atau tarikan ke bawah lebih dari 12 px (maksimal 26 px) mengganti tema saat dilepas. Tali kembali dengan pegas 550 ms. Lampu mengikuti tema efektif. Saat mengikuti sistem, tarikan memilih tema eksplisit sebaliknya. Khusus perubahan tema, izinkan clip-path pada ::view-transition-new(root) untuk lingkaran dari lampu selama 850 ms. Terapkan tema langsung jika API tidak tersedia atau kurangi gerakan aktif.

Tampilkan tombol Batal dan tindakan konfirmasi berdampingan. Tahan 1 detik untuk menghapus pengeluaran, pemasukan, penyesuaian, pindah dana, foto profil atau data akun. Pulihkan cadangan tetap memakai komponen yang sama dengan durasi 3 detik. Isian bergerak linear ke kanan. Melepas, keluar dari tombol atau kehilangan fokus membatalkan tindakan. Spasi dan Enter mengikuti aturan yang sama. Kirim permintaan saat durasi tahan terpenuhi. Gunakan token bersama untuk penyusutan tombol menjadi tempat sampah (200 ms), ringkasan masuk (250 ms), pengisian cincin (350 ms) dan hasil sukses (600 ms). Pertahankan ukuran dialog. Animasikan hanya transform dan opacity. Cincin berputar bila server masih memproses. Centang hijau muncul hanya setelah sukses, lalu dialog menutup dan baris keluar. Jika gagal, kembalikan ringkasan dan tampilkan tanda gagal, pesan serta Coba lagi. Umumkan progres, proses dan hasil melalui status aksesibel. Mode kurangi gerakan mempertahankan durasi masing-masing dengan isian bertahap, pergantian lembut dan tanpa cincin. Keluar memakai konfirmasi biasa. Hapus akun memerlukan email yang cocok lalu tahan tombol selama 3 detik.

Gerakan membantu pengguna memahami perubahan. Jaga agar halus, cepat dan tenang sehingga angka uang tetap menjadi pusat perhatian. Semua layar baru wajib menyediakan skeleton sesuai bentuk konten, efek tekan dan animasi masuk daftar.

Gunakan token bersama di `app/globals.css`. Gerakan masuk melambat menjelang akhir, gerakan keluar mempercepat, dan penanda berpindah dengan mulus.

| Interaksi | Durasi |
| --- | --- |
| Tekan dan lepas | 120 ms |
| Kartu kecil, toast dan snackbar | Masuk 240 ms, keluar 180 ms, tampil 3,5 detik |
| Halaman dan tab | 220 ms |
| Daftar | Jeda 35 ms per baris untuk delapan pertama, sisanya langsung terlihat |
| Kilau skeleton | Berulang setiap 1,4 detik |

Animasikan hanya transform dan opacity. Sisakan ruang sesuai isi agar tata letak tidak bergeser. Saat `prefers-reduced-motion: reduce` aktif, matikan gerakan dan kilau atau gunakan fade singkat. Utamakan CSS dan fitur bawaan Next.js sesuai dokumentasi lokal. Hindari pustaka animasi besar. Motion hanya boleh dimuat lewat LazyMotion bila pegas atau overscroll benar-benar memerlukannya, dengan laporan tambahan ukuran paket.

## 8. Metrik Keberhasilan
- Pengguna mencatat minimal 5 hari dalam seminggu.
- Waktu input per entri di bawah 10 detik.
- Pengguna dapat menyebut total pengeluaran bulan lalu tanpa menghitung manual.

## 9. Rencana Tahapan
1. **PRD** (dokumen ini)
2. **Desain:** alur layar dan mockup UI
3. **Arsitektur dan data:** pilih teknologi dan struktur penyimpanan
4. **Agent dan aturan kerja:** instruksi untuk AI coding agent (struktur proyek, gaya kode, urutan tugas)
5. **Implementasi MVP**
6. **Uji coba dan perbaikan**

## 10. Pertanyaan Terbuka
- Tidak ada pertanyaan terbuka saat ini.
