# Panduan penggunaan MedPro — tampilan 5.13.0 dengan fitur terbaru

Bila Anda pernah memakai 5.13.0, tidak ada yang perlu dipelajari ulang: menu, tab, dan tombol berada di tempat yang sama. Panduan ini hanya menjelaskan cara memasang dan letak kemampuan yang datang sesudahnya.

## Memasang dan memperbarui

**Pertama kali**
1. Ekstrak ZIP plugin. Isinya satu folder `medpro-all-in-one`.
2. Salin folder itu ke `<vault>/.obsidian/plugins/`.
3. Buka Obsidian → Pengaturan → Plugin komunitas → aktifkan **MedPro All In One**.

**Memperbarui dari versi lama**
1. Cadangkan `<vault>/.obsidian/plugins/medpro-all-in-one/data.json`. Semua progres, catatan, resep, flashcard, dan pasien ada di berkas ini.
2. Timpa `main.js`, `manifest.json`, `styles.css`, `anat3d.bin`, dan `medpro-dasar.bin`. **Jangan hapus `data.json`.**
3. Tutup lalu buka lagi Obsidian.

Saat pertama dibuka, setelan tampilan 7.x dipindahkan ke nilai 5.13. Nilai lamanya tetap disimpan. Untuk kembali ke versi sebelumnya, pasang lagi berkas versi lama dan pulihkan `data.json` cadangan.

## Letak fitur baru

| Yang dicari | Letaknya |
|---|---|
| Semua 70 fitur 9.0 dengan cara pakai dan batasannya | Menu → **Studio & simulator**, atau ketik namanya di pencarian (Ctrl+K) |
| Mematikan modul, paket aset, penyimpanan | **Data & pengaturan** → **Pusat modul** |
| Latihan untuk satu penyakit | Detail penyakit → tab **Kuis** → **Latih penyakit ini** |
| Karier dokter | Pixel Clinic → **Ponsel** → **Karier** |
| Membuat kasus sendiri | **Rakit simulasi** |
| Menyusun Beranda, preset, dan 140 widget | Tombol **Ubah** di Beranda. Panduannya di `docs/widget-studio/PANDUAN-WIDGET.md` |
| Beranda 9.x | Pengaturan Beranda → **Pakai Beranda klasik 9.x** |
| Alur kasus, hasil susulan, papan keputusan | Halaman pasien → **Buka alur kasus** |
| Beda versi HP dan PC, uji pembaruan | Cari **Sinkron PC & HP** |
| Terang, gelap, ukuran huruf, pintasan | Menu profil → **Pusat tampilan** |
| Alat klinis (pengenceran, balans cairan, timer, dan lainnya) | Menu samping, akhir kelompok **Klinik & obat** |
| Rehab & olahraga | Menu samping, akhir kelompok **Belajar** |
| Ruang klinis, alur klinis, peta pengetahuan, poin & kasus | Detail penyakit, tab setelah **Sumber** |
| Koleksi, daftar ringkas, kisi bergambar, tabel | Halaman Penyakit, di bawah kepala dan di kanan atas daftar |
| Bandingkan, koleksi, mode fokus, baca sebagai buku | Detail penyakit → **… Lainnya** |
| Simulasi kadar obat | Halaman Obat → **Simulasi kadar obat** |
| Semua kalkulator | Kalkulator klinis → tab terakhir |
| Auskultasi, luka, dan transfusi versi lanjutan | Tombol di halaman aslinya |

## Penyakit

- **Pilih teks** di Materi lengkap untuk menyorot (5 warna), memberi catatan, menyalin, atau mendengarkan. Singkatan bergaris titik menampilkan kepanjangannya saat disentuh.
- **Kepala bab**: salin, tandai, dan ciutkan. Tombol bulat di kanan bawah membuka daftar isi dan menunjukkan posisi, misalnya 3/14.
- **Cari di materi**: ikon kaca pembesar di samping “Belajar bab per bab”, atau Ctrl+F. Enter ke hasil berikutnya, Shift+Enter ke sebelumnya, Esc menutup.
- **Patofisiologi**: tombol putar mengikuti mekanisme langkah demi langkah. Di **Peta pikiran**, ketuk simpul untuk menyorot jalurnya dan membuka bab terkait, ketuk nama cabang untuk menciutkan, seret untuk menggeser, cubit atau Ctrl+roda untuk memperbesar. Ada layar penuh dan simpan sebagai SVG.
- **Kuis**: tombol 1–4 memilih jawaban, Enter ke soal berikutnya. Soal bisa ditandai. Di akhir kuis ada tinjauan jawaban salah dan performa per topik.

## Resep

- **Input cepat**: ketik satu baris, misalnya `amoksisilin 500 mg kap 3x1 5 hari no XV`.
- Beberapa draf, matriks interaksi, jadwal minum 24 jam, dan latihan resep ada di dalam penulis resep yang sama.
- Tulisan “tidak ditemukan pada data tersedia” bukan berarti aman. Kategori yang datanya belum diisi ditulis **belum dievaluasi**.

## Pintasan papan ketik

| Tombol | Fungsi |
|---|---|
| Ctrl/Cmd + K | Cari dan perintah |
| / | Cari cepat |
| Alt + ← / → | Kembali / maju |
| Alt + H, Alt + P, Alt + F, Alt + B | Beranda, pasien aktif, fokus, menu samping |
| Alt + T, Alt + W | Tab baru, tutup tab |
| Ctrl/Cmd + F | Cari di materi (tab Materi lengkap) |
| ? di halaman Resep | Daftar pintasan Resep |

Semua pintasan umum bisa diubah di Pusat tampilan.

## Bila ada masalah

- **Tampilan tidak berubah**: `styles.css` belum tertimpa. Salin ulang lalu mulai ulang Obsidian.
- **Terasa berat di HP lama**: Pusat tampilan → Gerak: Mati, dan pakai model anatomi Ringan.
- **Paket HD, OCR, atau rehab gagal diunduh**: nomor versi pada manifest harus sama dengan tag rilis di GitHub.
