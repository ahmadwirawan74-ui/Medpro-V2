# Laporan Surgical Skills Lab

Simulator ini alat belajar. Perilaku jaringan, jarum, dan benangnya model edukatif yang belum divalidasi secara biomekanik atau klinis. Skornya hanya menilai gerakan di dalam simulator.

## Lama dan baru

| | Simulator lama (12.0.0) | Surgical Skills Lab |
|---|---|---|
| Gambar | Kanvas 2D, balok kulit warna datar | 3D dengan pencahayaan, bayangan, tekstur kulit dan logam; ada mode tanpa GPU |
| Luka | Garis di permukaan yang mengecil dengan rumus | Jaringan dua lapis yang meregang, terangkat, dan memucat |
| Jarum | Garis dari titik masuk ke titik keluar | Jarum lengkung kaku dengan posisi, rotasi, dan tumbukan |
| Benang | Garis antara dua titik | Rantai partikel dengan panjang nyata, berat, gesekan, dan tegangan |
| Simpul | Muncul sendiri | Dililit, dijemput, dan ditarik pengguna; bentuknya dibaca dari silangan tali |
| Interaksi | Tarik garis, atau tonton langkahnya | Masuk, putar, keluar, ambil, tarik, ikat, potong, semuanya dikerjakan sendiri |
| Teknik | 5 | 12, masing-masing dengan rujukan halaman |
| Bentuk luka | 4 | 8, dengan kode supaya bisa diulang persis |
| Penilaian | 5 butir jarak | 6 kelompok, 18 butir, bobot bisa diatur, kesalahan ditandai di luka |
| Putar ulang | Tidak ada | Ada, termasuk mengulang dari satu titik dan membandingkan dua rekaman |
| HP | Titik kerja tertutup jari | Alat muncul di atas jari, kaca pembesar, panel yang bisa ditarik |

Isi simulator lama yang benar tetap dipakai: jarak tepi, kesimetrisan, jarak antarjahitan, dan ujung luka. Riwayatnya dipindahkan, data asalnya tidak dihapus.

## Yang sudah berfungsi

- **Ruang latihan**: alas kulit, duk, kasa, baki, needle holder, pinset sirurgis, Adson, dan anatomis, klem mosquito, gunting benang, gunting hecting, Mayo, dan iris. Modelnya sama dengan Alat Medis 3D.
- **Jaringan**: empat bahan (kulit, silikon, lunak, elastis), potongan melintang, tembus pandang, dan peta regangan.
- **Jarum**: tujuh jarum latihan, empat jenis ujung, tiga lengkung. Bisa dilepas, diambil lagi, dan diputar.
- **Benang**: 13 bahan di Lab benang, enam di antaranya bisa dipakai menjahit. Perbandingan sampai tiga bahan, grafik kekuatan, dan kuis.
- **Dua belas teknik** dengan tujuan, ciri, kegunaan, batas, kesalahan umum, peragaan, latihan, rubrik, dan rujukan.
- **Enam simpul**, termasuk simpul nenek sebagai contoh yang salah.
- **Lima belas mode**, sepuluh tantangan, tantangan harian dan mingguan, sepuluh kasus, tiga stasiun OSCE, tujuh latihan dasar, dan lima skenario bonus.
- **Instruktur bayangan** dan layar terbagi.
- **Umpan balik berbasis aturan** dari data simulasi. Tidak ada AI.
- **Putar ulang**: garis waktu, lambat, satu bingkai, lompat ke kesalahan, sebelum dan sesudah, ulang dari satu titik, dan bandingkan dengan yang terbaik.
- **Kemajuan**: XP dan catatan jawaban memakai sistem belajar MedPro yang sama, jenjang sepuluh tingkat, penguasaan per teknik, dan dua belas pencapaian.
- **Berhenti dan teruskan**: jahitan dan benangnya tetap di tempat.
- **Kaitan** dengan penyakit, tindakan, alat, pemeriksaan fisik, anatomi, OSCE, Internsip, bagian klinis, pencarian, daftar Lanjutkan, widget Beranda, kartu hafalan, catatan Obsidian, dan Pixel Hospital.

## Batasnya

1. **Belum divalidasi klinis.** Belum ada penilaian dari dokter bedah atau pembanding dengan latihan di alas sungguhan.
2. **Belum diuji di HP dan tablet sungguhan.** Yang diuji adalah ukuran layar HP di Obsidian desktop dengan sentuhan buatan. Getar, pena, dan suhu perangkat belum dicoba.
3. **Kecepatan pada GPU sungguhan belum terukur** karena lingkungan pembuatan tidak punya GPU. Angka di bawah berasal dari prosesor saja.
4. **Mode cadangan** bukan 2.5D dengan kamera tetap, melainkan 3D yang dihitung prosesor. Kameranya bebas, tetapi bayangannya lebih sederhana dan resolusinya lebih rendah.
5. **Simpul dari luka** memakai lilitan yang dihitung terpisah dari benang bebas. Fisika simpul penuh ada di ruang Latihan simpul.
6. **Tarikan tali pada simpul bebas** hanya mengenali enam pola di atas. Pola lain dilaporkan sebagai lilitan yang belum dikenali.
7. **WebGPU tidak dipakai.** Three.js dengan WebGL sudah cukup dan lebih luas dukungannya.
8. **Tautan ke Perpustakaan referensi** dan antrean audit menunggu modul audit pengetahuan digabungkan. Sampai saat itu rujukan tampil sebagai teks dengan nomor halaman.

## Performa

Diukur 1 Januari 2027 di Obsidian 1.14.4 untuk Linux, 2 inti prosesor, tanpa GPU. Seluruh gambar, termasuk tampilan Obsidian, dihitung prosesor. Operator otomatis menjahit selama pengukuran, dan mutu gambar memilih **Tanpa GPU** sendiri.

| | Ukuran komputer (1280 × 800) | Ukuran HP (390 × 844) |
|---|---|---|
| Bingkai per detik, mutu otomatis | 26 | 39 |
| Jarak antarbingkai, tengah dan persentil 95 | 38 dan 50 ms | 25 dan 39 ms |
| Menggambar satu bingkai | 9 ms | 9 ms |
| Satu langkah simulasi (jatahnya 16,7 ms) | 1,5 ms | 1,5 ms |
| Ditekan sampai bisa dipakai | 2,1 dtk | 1,3 dtk |

- Ruang simpul: 27 bingkai per detik, 16 ms per gambar, pada mutu tetap **Tanpa GPU**.
- Dua belas kali buka dan tutup: memori JavaScript 104 MB di awal, 134 MB di akhir, naik turun di antara 108 dan 137 MB tanpa bertambah terus. Jumlah elemen halaman kembali sama (1.404).
- WebGL lewat emulasi prosesor hanya 2 bingkai per detik. Angka itu tidak mewakili perangkat dengan GPU, dan justru sebabnya mode **Tanpa GPU** ada.
- **Belum diketahui**: kecepatan di HP Android dan di komputer dengan GPU. Lihat angka yang berjalan di **Pengaturan** di dalam ruang latihan.
- Yang dimuat hanya saat simulator dibuka. `main.js` menjadi 12,45 MB dari 11,76 MB.

Yang dilakukan supaya ringan: langkah waktu tetap, jumlah partikel dibatasi, jala lebih renggang pada mutu rendah, tekstur dibuat di perangkat (tidak ada berkas tekstur), resolusi mengikuti kecepatan, simulasi berhenti saat aplikasi di latar, dan halaman di belakang ruang latihan tidak digambar.

## Uji

- `npm run test:jahit`: 44 uji untuk jaringan, jarum, benang, dua belas teknik, simpul, penilaian, putar ulang, jeda, pemindahan riwayat, material, dan kaitan.
- Semua mode dan latihan dasar dijalankan di Obsidian 1.14.4 dengan operator otomatis, pada ukuran komputer dan HP.
- Robot dengan peristiwa tetikus dan sentuh sungguhan menyelesaikan jahitan terputus dari awal sampai akhir.
- Gambar dan rekaman di laporan ini berasal dari plugin yang berjalan, bukan rancangan.
