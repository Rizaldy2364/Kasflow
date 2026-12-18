# Desain – Aplikasi Pencatat Pengeluaran Harian
 
Versi 0.1 · Mengikuti PRD v0.1 · Status: Beranda sudah dibuat sebagai mockup, layar lain belum.
 
## 1. Arah Desain
 
- **Gaya:** Material You, elegan, minimalis, tetap cool.
- **Referensi warna:** dua foto dashboard dari pengguna. Foto 1 gelap dengan aksen hijau, foto 2 terang dengan aksen oranye dan hitam.
- **Ukuran layar acuan:** HP, lebar 390 px.
- **Mode:** terang sebagai bawaan; mode gelap aktif otomatis mengikuti pengaturan HP.
- **Satu kalimat:** angka uang adalah bintangnya, warna oranye hanya muncul untuk hal yang perlu diperhatikan.
 
## 2. Warna
 
| Peran | Mode terang | Mode gelap |
|---|---|---|
| Latar | `#F5F5F7` | `#0B0B0D` |
| Kartu / permukaan | `#FFFFFF` | `#1A1A1D` |
| Kartu utama (hero) | `#111111` | `#1A1A1D` dengan garis `#2A2A2F` |
| Teks utama | `#111111` | `#FFFFFF` |
| Teks sekunder | `#6B6B70` | `#A8A8B0` |
| Garis pemisah | `#E4E4E8` | `#2A2A2F` |
| Aksen utama (oranye) | `#EF6032` | `#F26B3A` |
| Pemasukan / naik | `#1B7F55` | `#3DDC97` |
| Peringatan / turun | `#CE363D` | `#FF6B6B` |
| Batas kontrol dan kurva kosong | `#808087` | `#777780` |
| Penanda hiburan pada latar abu-abu | `#E05323` | `#F26B3A` |
| Latar tombol bahaya dengan teks hitam | `#E5484D` | `#FF6B6B` |
 
Nilai hex adalah perkiraan dari foto referensi dan boleh disesuaikan.
 
### Arti warna
 
| Warna | Dipakai untuk |
|---|---|
| Oranye | Hiburan, hari paling boros, aksi utama (tombol Catat) |
| Hitam / putih | Kepentingan, teks, tombol sekunder |
| Hijau | Pemasukan dan angka naik |
| Merah | Peringatan, misalnya melewati target anggaran |
 
Oranye dipakai sedikit. Kalau semuanya oranye, tidak ada yang menonjol.
 
## 3. Tipografi
 
| Elemen | Font | Ukuran / berat |
|---|---|---|
| Angka total uang | Space Grotesk | 44 px / 700, letter-spacing −1.5 px |
| Angka pemasukan, pengeluaran | Space Grotesk | 18 px / 600 |
| Nominal di daftar | Space Grotesk | 15 px / 600 |
| Judul bagian | Inter | 15 px / 600 |
| Isi dan nama transaksi | Inter | 14 px / 500 |
| Label | Inter | 12–13 px / 400–500 |
| Keterangan kecil | Inter | 11 px |
 
Format angka: `Rp 1.050.000` untuk total, `−60.000` dan `+500.000` di daftar, `215rb` untuk label singkat di grafik.
 
## 4. Bentuk dan Jarak
 
- Jarak tepi layar 20 px; kartu hero 12 px dari tepi.
- Sudut: kartu hero 32 px, tombol dan chip berbentuk pil, batang grafik 10 px.
- Daftar transaksi **tanpa kartu**: hanya garis tipis 1 px, tinggi baris 52 px.
- Tombol dan area ketuk minimal 44 px.
 
## 5. Komponen Utama
 
- **Kartu hero (Beranda):** total uang yang dimiliki, saldo bulan ini, bar kepentingan vs hiburan, pemasukan dan pengeluaran. Tombol kecil "Sesuaikan" untuk fitur Sesuaikan saldo.
- **Grafik per hari:** batang abu-abu, hanya hari paling boros yang oranye dan diberi label nominal.
- **Daftar transaksi:** penanda kotak kecil di kiri (oranye hiburan, hitam kepentingan, hijau pemasukan), nama, tipe dan hari, nominal di kanan.
- **Tombol Catat:** pil oranye melayang di kanan bawah, teks hitam.
- Navigasi bawah dan sidebar memuat Beranda, Riwayat, Laporan, dan Akun. Ikon Akun berupa siluet orang dalam lingkaran. Teks tebal dan titik oranye menandai Akun juga saat membuka Pengaturan.
 
## 6. Daftar Layar
 
| Layar | Isi | Status |
|---|---|---|
| Login | Email dan kata sandi, atau akun Google | Belum |
| Daftar | Nama, email, kata sandi | Belum |
| Verifikasi OTP | Masukkan kode 6 digit dari email, tombol Kirim ulang | Belum |
| Lupa kata sandi | Isi email, kirim link reset | Belum |
| **Beranda** | Ringkasan bulan ini | **Mockup v2 selesai** |
| Catat pengeluaran | Nominal, kategori, tipe (otomatis dari kategori, bisa diubah), tanggal, catatan | Belum |
| Catat pemasukan | Nominal, sumber (uang jajan, gaji, lainnya), tanggal, catatan | Belum |
| Sesuaikan saldo | Ketik jumlah uang sebenarnya, lihat selisih | Belum |
| Riwayat | Daftar semua transaksi, bisa difilter | Belum |
| Laporan bulanan | Total, per kategori, per hari, hiburan vs kepentingan | Belum |
| Laporan tahunan | Total setahun, grafik per bulan | Belum |
| Akun | Profil, target anggaran, saldo awal, cadangan data dan pasang aplikasi (segera hadir), keluar | T8.1b |
| Akun → Pengaturan | Zona waktu, jam setempat dan bawa sisa saldo | T8.1b |
 
## 7. Aturan Supaya Tidak Terlihat Generik
 
- Satu elemen jadi pusat perhatian di setiap layar; sisanya tenang.
- Jangan menumpuk kartu putih bulat yang sama rata.
- Tanpa emoji, tanpa gradasi warna, tanpa kartu dengan garis tebal di sisi kiri.
- Tanpa angka palsu yang mengada-ada; data contoh harus ditandai sebagai contoh.
- Warna selalu punya arti (bagian 2), bukan sekadar hiasan.
 
## 8. Aksesibilitas

- Batas kontrol, grafik, progres dan penanda fokus minimal 3 : 1 terhadap latarnya. Gunakan batas kontrol gelap pada kartu anggaran di kedua tema. Garis pemisah dekoratif tetap memakai warna pemisah.
 
- Kontras teks minimal 4,5 : 1, termasuk teks kecil abu-abu.
- Warna tidak jadi satu-satunya pembeda: penanda tipe selalu disertai teks (Hiburan, Kepentingan, Pemasukan).
- Pakai tombol dan input asli dengan label; tombol berisi ikon saja diberi `aria-label`.
 
## 9. Langkah Berikutnya
 
1. Mockup layar Catat pengeluaran dan Catat pemasukan.
2. Mockup Laporan bulanan dan tahunan.
3. Mockup Login, Daftar, dan Lupa kata sandi.
4. Versi mode gelap dari Beranda.
