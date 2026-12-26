# Aturan kerja Kashflow

## Identitas dan bahasa

Kashflow adalah PWA pencatat uang harian dengan Next.js, Drizzle, Neon dan Better Auth.
Pengguna bukan programmer. Jelaskan hasil dalam bahasa Indonesia sederhana tanpa istilah teknis yang tidak perlu.

## Peta dokumen

Baca hanya bagian yang relevan dengan tugas.
- `docs/tugas.md` untuk uraian dan status tugas yang sedang dikerjakan.
- `docs/desain.md` saat mengubah tampilan, termasuk token warna, font, komponen dan aksesibilitas.
- `docs/arsitektur.md` saat menyentuh data, rumus keuangan, API atau keamanan.
- `docs/prd.md` untuk kebutuhan fitur dan Aturan Motion di bagian 7.
- `docs/mockup/` untuk acuan visual. Jika berkas acuan yang disebut pengguna tidak ada, **berhenti dan tanyakan**. Jangan gunakan pengganti.

## Cara kerja

- Satu tugas per sesi. Kerjakan hanya permintaan pengguna. Jangan menambah fitur atau mengubah layar dan perilaku lain. Berhenti setelah selesai.
- Jika permintaan ambigu atau bertentangan dengan dokumen, tanyakan dahulu. Jangan menebak.
- Jangan commit atau push. Pengguna melakukannya sendiri.
- Saat menulis atau mengubah kode, gunakan skill `ponytail` mode `full`.
- Gunakan kembali komponen, fungsi dan token yang ada. Gunakan hanya fungsi keuangan di `/lib`. Jangan membuat rumus baru.
- Utamakan CSS dan fitur bawaan. Tambah dependensi hanya dengan alasan kuat.
- Cari bagian berkas yang diperlukan. Ringkas log panjang dan jangan mengulang permintaan pengguna dalam laporan.
- Centang tugas di `docs/tugas.md` hanya jika syaratnya terbukti terpenuhi.

## Database

- Aplikasi lokal pengguna memakai database asli (`DATABASE_URL`). Tes otomatis agent hanya boleh memakai `DATABASE_URL_TEST`. Jangan pernah menguji dengan database asli.
- Tes integrasi wajib menolak berjalan jika URL uji kosong atau sama dengan URL asli.
- Migrasi database asli tanpa persetujuan hanya boleh menambahkan tabel, kolom atau indeks tanpa mengubah atau menghapus data.
- Untuk migrasi lain, berhenti dan minta persetujuan. Jangan pernah menghapus data asli tanpa persetujuan eksplisit.

## Pengujian

- Pengguna memeriksa hasil langsung di aplikasi. Agent hanya membuat perubahan.
- Setelah selesai, jalankan hanya lint dan typecheck. Perbaiki galat yang ditemukan. Jalankan build hanya jika diminta.
- Jangan menjalankan pengujian browser, pemeriksaan ukuran layar, tangkapan layar, audit kontras, uji performa, tes integrasi atau seluruh rangkaian tes.
- Jangan menulis tes baru kecuali diminta. Jangan mengaku telah menguji tampilan atau perilaku.

## Aturan tampilan

- Terapkan setiap revisi tampilan atau gaya pada kedua tema, terang dan gelap. Pastikan kartu tetap terlihat terpisah dari latar di HP (360–430 px), tablet (768 px), laptop (1024 px) dan desktop lebar (1440 px ke atas).
- Gunakan navigasi bawah di bawah 1024 px dan sidebar kiri mulai 1024 px. Jangan biarkan halaman bergulir horizontal. Area ketuk minimal 44 × 44 px. Ikuti kontras di `docs/desain.md`.
- Pusatkan token warna dan font di `app/globals.css`. Satu fokus per layar, gunakan oranye secukupnya tanpa emoji.
- Setiap layar baru wajib menampilkan skeleton saat memuat, keadaan kosong dan keadaan gagal dengan tombol Coba lagi. Jangan gunakan tanda "..." atau layar kosong saat memuat.
- Hormati `prefers-color-scheme` dan `prefers-reduced-motion`. Pasang LampuTema di kanan atas kecuali di halaman Catat, dialog dan halaman autentikasi.

### Aturan Motion

Gunakan `IntersectionObserver` agar setiap bagian muncul saat pertama terlihat. Bagian di bawah layar menunggu guliran. Tampilkan baris satu per satu dengan jeda 35 ms untuk delapan baris pertama, kecuali jika PRD menentukan lain.

LampuTema di kanan atas memiliki area ketuk minimal 44 × 44 px. Ketukan, Enter, Spasi atau tarikan ke bawah lebih dari 12 px (maksimal 26 px) mengganti tema saat dilepas. Tali kembali dengan pegas 550 ms. Lampu mengikuti tema efektif. Saat mengikuti sistem, tarikan memilih tema eksplisit sebaliknya. Khusus perubahan tema, izinkan clip-path pada ::view-transition-new(root) untuk lingkaran dari lampu selama 850 ms. Terapkan tema langsung jika API tidak tersedia atau kurangi gerakan aktif.

Tampilkan tombol Batal dan tindakan konfirmasi berdampingan. Tahan 1 detik untuk menghapus pengeluaran, pemasukan, penyesuaian, pindah dana, foto profil atau data akun. Pulihkan cadangan tetap memakai komponen yang sama dengan durasi 3 detik. Isian bergerak linear ke kanan. Melepas, keluar dari tombol atau kehilangan fokus membatalkan tindakan. Spasi dan Enter mengikuti aturan yang sama. Kirim permintaan saat durasi tahan terpenuhi. Gunakan token bersama untuk penyusutan tombol menjadi tempat sampah (200 ms), ringkasan masuk (250 ms), pengisian cincin (350 ms) dan hasil sukses (600 ms). Pertahankan ukuran dialog. Animasikan hanya transform dan opacity. Cincin berputar bila server masih memproses. Centang hijau muncul hanya setelah sukses, lalu dialog menutup dan baris keluar. Jika gagal, kembalikan ringkasan dan tampilkan tanda gagal, pesan serta Coba lagi. Umumkan progres, proses dan hasil melalui status aksesibel. Mode kurangi gerakan mempertahankan durasi masing-masing dengan isian bertahap, pergantian lembut dan tanpa cincin. Keluar memakai konfirmasi biasa. Hapus akun memerlukan email yang cocok lalu tahan tombol selama 3 detik.

Ikuti PRD bagian 7 dan token di `app/globals.css` untuk setiap layar. Wajib ada skeleton sesuai ukuran konten tanpa pergeseran, efek tekan dan animasi masuk delapan baris pertama. Gerakan memperjelas perubahan dengan angka sebagai fokus. Hanya animasikan transform dan opacity. Matikan gerakan dan kilau saat pengguna memilih kurangi gerakan. Utamakan CSS dan Next.js bawaan. Motion hanya bila perlu untuk pegas atau overscroll lewat LazyMotion dan laporkan ukuran tambahannya.

## Format laporan akhir

Maksimal 8 baris. Sebutkan apa yang dibuat, hal yang perlu diperiksa pengguna dan cara mengeceknya dengan bahasa sederhana.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
