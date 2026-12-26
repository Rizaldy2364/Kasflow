# Desain – Aplikasi Pencatat Pengeluaran Harian
 
Tampilan v5 - R2
 
## 1. Arah Desain
 
- **Gaya:** Material You, elegan, minimalis, tetap cool.
- **Referensi warna** mengikuti mockup Beranda v5 di `mockup/beranda-v5-mockup.html`.
- **Ukuran layar acuan:** HP, lebar 390 px.
- **Mode** mengikuti sistem secara bawaan. Pilihan Terang atau Gelap tersimpan dalam cookie tema yang dibaca server.
- **Satu kalimat:** angka uang adalah bintangnya, warna oranye hanya muncul untuk hal yang perlu diperhatikan.
 
## 2. Warna
 
| Peran | Mode terang | Mode gelap |
|---|---|---|
| Latar (`--bg`) | `#F3EFE8` | `#0F0E0C` |
| Permukaan (`--surface`) | `#FBF9F5` | `#181613` |
| Kartu utama (`--hero-bg`) | `#16130F` | `#181613` |
| Garis kartu utama (`--hero-border`) | `#16130F` | `#2A2723` |
| Teks utama (`--text-primary`) | `#16130F` | `#F4EFE6` |
| Teks sekunder (`--text-secondary`) | `#6E675D` | `#A39B8E` |
| Garis pemisah (`--border`) | `#DDD6CA` | `#2A2723` |
| Batas kontrol dan kurva kosong (`--control`) | `#777065` | `#91897C` |
| Penanda di atas garis (`--marker`) | `#D04E1A` | `#FF7440` |
| Oranye dekoratif (`--orange`) | `#F2602A` | `#FF7440` |
| Oranye aksi dan grafik (`--accent`) | `#E85923` | `#FF7440` |
| Oranye lembut (`--accent-soft`) | `#F9DCCD` | `#3A2418` |
| Pemasukan (`--income`) | `#2E7A57` | `#5FD3A0` |
| Hijau lembut (`--income-soft`) | `#D8E8DC` | `#17301F` |
| Abu hangat (`--warm`) | `#E6E0D4` | `#26231F` |
| Tabungan (`--saving`) | `#668E1D` | `#B4DB4E` |
| Bohlam (`--bulb`) | `#FFC24A` | `#5A5346` |
| Peringatan (`--danger`) | `#B52F36` | `#FF6B6B` |
| Tombol bahaya dengan teks hitam (`--danger-fill`) | `#E5484D` | `#FF6B6B` |

Pada latar terang, oranye acuan hanya mencapai 2,83:1, hijau pemasukan 4,48:1 dan hijau tabungan 2,92:1. Gunakan nilai tabel untuk aksi, angka dan grafik.
 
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
| Angka total uang | Instrument Serif | hingga 52 px di Beranda, 400, letter-spacing −1 px |
| Angka pemasukan, pengeluaran | Hanken Grotesk | 18 px / 600 |
| Nominal di daftar | Hanken Grotesk | 15 px / 600 |
| Judul utama | Instrument Serif | 400, ukuran mengikuti layar |
| Judul bagian | Hanken Grotesk | 15 px / 600 |
| Isi dan nama transaksi | Hanken Grotesk | 14 px / 500 |
| Label | Hanken Grotesk | 12–13 px / 400–500 |
| Keterangan kecil | Hanken Grotesk | 11 px |

Gunakan angka tabular untuk nominal kecil. Muat font lokal melalui next/font, dengan Georgia dan system-ui sebagai cadangan.

Format angka: `Rp 1.050.000` untuk total, `−60.000` dan `+500.000` di daftar, `215rb` untuk label singkat di grafik.
 
## 4. Bentuk dan Jarak
 
- Jarak tepi layar 20 px; kartu hero 12 px dari tepi.
- Sudut: kartu hero 32 px, tombol dan chip berbentuk pil, batang grafik 10 px.
- Daftar transaksi **tanpa kartu**: hanya garis tipis 1 px, tinggi baris 52 px.
- Tombol dan area ketuk minimal 44 px.
 
## 5. Komponen Utama
 
- Di Beranda, layar pembuka menampilkan K dan Kashflow selama 1,5 detik sambil data dimuat. Sapaan mengikuti zona waktu pengguna. Lampu tema ada di Beranda, Riwayat, Laporan, Akun dan Pengaturan.
- Total uang menjadi fokus utama. Bulan dan tahun berada di kanan label. Saldo awal bulan, saldo bulan ini, Sesuaikan, perbandingan jenis pengeluaran dan statistik tampil di bawahnya.
- Grafik harian berada di kartu terpisah. Kurva mengikuti nilai asli dengan penanda oranye dan nominal pada tanggal tertinggi. Ketuk, arahkan kursor atau gunakan tombol panah untuk membaca titik. Esc menutup keterangan.
- Transaksi terakhir berisi maksimal sepuluh baris dengan ikon kategori. Area setinggi lima baris dapat digulir sendiri. Penyesuaian hanya dapat diubah lewat Riwayat.
- Di bawah 1024 px, navigasi pil menampilkan nama tab aktif. Tombol + menawarkan Catat pengeluaran dan Tambah dana. Pada 1024 px ke atas, pertahankan dua kolom, sidebar dan tombol Catat.
 
## 6. Daftar Layar
 
| Layar | Isi | Status |
|---|---|---|
| Login | Email dan kata sandi, atau akun Google | Belum |
| Daftar | Nama, email, kata sandi | Belum |
| Verifikasi OTP | Masukkan kode 6 digit dari email, tombol Kirim ulang | Belum |
| Lupa kata sandi | Isi email, kirim link reset | Belum |
| **Beranda** | Ringkasan bulan ini | R2 |
| Catat pengeluaran | Nominal, kategori, tipe (otomatis dari kategori, bisa diubah), tanggal, catatan | Belum |
| Catat pemasukan | Nominal, sumber (uang jajan, gaji, lainnya), tanggal, catatan | Belum |
| Sesuaikan saldo | Ketik jumlah uang sebenarnya, lihat selisih | Belum |
| Riwayat | Daftar semua transaksi, bisa difilter | Belum |
| Laporan bulanan | Total, per kategori, per hari, hiburan vs kepentingan | Belum |
| Laporan tahunan | Total setahun, grafik per bulan | Belum |
| Akun | Lampu, profil, target anggaran, saldo awal dan pasang aplikasi | R1 |
| Akun → Pengaturan | Lampu, tampilan, zona waktu, saldo, cadangan data dan zona bahaya | R1 |
 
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
 
Rasio terendah pada latar dan permukaan, diuji di `lib/contrast.test.ts`.

| Elemen | Terang | Gelap |
|---|---:|---:|
| Teks utama | 16,16:1 | 15,77:1 |
| Teks sekunder | 4,87:1 | 6,57:1 |
| Pemasukan | 4,54:1 | 9,73:1 |
| Peringatan | 5,35:1 | 6,51:1 |
| Kontrol | 4,27:1 | 5,22:1 |
| Oranye aksi | 3,11:1 | 6,73:1 |
| Tabungan | 3,36:1 | 11,34:1 |

## 9. Langkah Berikutnya
 
1. Mockup layar Catat pengeluaran dan Catat pemasukan.
2. Mockup Laporan bulanan dan tahunan.
3. Mockup Login, Daftar, dan Lupa kata sandi.
4. Versi mode gelap dari Beranda.
