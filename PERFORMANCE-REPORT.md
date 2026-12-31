<!-- v12 -->
# Performa 12.0.0, 31 Desember 2026

Dibandingkan dengan 11.0.0: [docs/12.0.0-UJI.md](docs/12.0.0-UJI.md#performa)
<!-- /v12 -->

<!-- v11 -->
# Performa 11.0.0, 31 Desember 2026

- [Seluruh aplikasi, dibandingkan dengan 10.0.1](docs/11.0.0-PERFORMANCE.md)
- [Anatomy Lab](docs/anatomy-lab/PERFORMA.md)
<!-- /v11 -->

<!-- widget-studio -->
# Performa 10.0.1, 25 Desember 2026

Perbandingan 9.3.0, 10.0.0, dan 10.0.1: [docs/widget-studio/LAPORAN-PERFORMA.md](docs/widget-studio/LAPORAN-PERFORMA.md)
<!-- /widget-studio -->

<!-- pixel-hospital -->
# Performa Pixel Hospital 9.2.0, 24 Desember 2026

Diukur di Chromium pada server 2 inti **tanpa GPU**. "Android" berarti emulasi 412×915, kerapatan 2,625, dan CPU diperlambat 4 kali. Belum diukur di HP sungguhan. 9.1.0 dan 9.2.0 diukur bergantian dalam sesi yang sama, masing-masing dua kali; angka di tabel adalah rata-ratanya.

## Game yang sudah ada: tidak menjadi lebih lambat

Median waktu kerja satu bingkai, milidetik.

| Tempat | Desktop 9.1.0 | Desktop 9.2.0 | Android 9.1.0 | Android 9.2.0 |
|---|---:|---:|---:|---:|
| Rumah | 1,8 | 1,6 | 14,2 | 13,0 |
| Lobi | 2,9 | 2,4 | 19,0 | 16,4 |
| Poli | 2,6 | 1,7 | 14,7 | 13,4 |
| Kota | 2,7 | 2,8 | 20,3 | 20,0 |

| Ukuran lain | 9.1.0 | 9.2.0 |
|---|---:|---:|
| Laju bingkai desktop | 29–30 FPS | 45–46 FPS |
| Laju bingkai Android | 25–29 FPS | 33–45 FPS |
| Memori | 35,7 MB | 36,7 MB |
| Pendengar kejadian setelah 12 kali buka-tutup | 83 | 83 |
| `main.js` | 30,33 MB | 30,73 MB |
| `styles.css` | 2,49 MB | 2,60 MB |

Setelan bawaannya 45 FPS. Di 9.1.0 setelan itu jatuh ke 30 FPS pada layar 60 Hz karena cara membaginya; di 9.2.0 sudah benar.

## Pixel Hospital

| Ukuran | Desktop | Android |
|---|---:|---:|
| Membuka konsultasi | 57 ms | 235 ms |
| Laju bingkai saat bicara | 60 FPS | 42 FPS |
| Laju bingkai saat memeriksa | 60 FPS | 56 FPS |
| Jeda terlama saat memeriksa, dua kali ukur | 33 dan 87 ms | 62 dan 110 ms |
| Memori | 37,6 MB | 37,5 MB |

Buka dan tutup konsultasi 20 kali: jumlah elemen tetap, memori naik kurang dari 1 MB.

## Yang diperbaiki setelah diukur

- Laju bingkai saat memeriksa di Android semula 24 FPS. Dunia yang tertutup panel ternyata ikut digambar terus; sekarang tidak.
- Setiap raut baru semula menggambar ulang seluruh badan pasien. Sekarang badannya dipakai ulang dan hanya wajahnya yang digambar.
- Gambar pasien bergaya chibi yang besar semula membaca ulang seluruh kanvas untuk setiap garis, dengan jeda sampai 596 ms di Android. Sekarang hanya daerah yang tersentuh garis yang dibaca.

## Sisa masalah

- Saat raut tertentu pertama kali muncul, ada jeda sampai sekitar 0,1 detik di emulasi Android.
- Kota dan lobi di emulasi Android masih memakai 16–20 ms per bingkai, hampir sama dengan 9.1.0.
<!-- /pixel-hospital -->

<!-- resep-studio -->
# Performa Resep Studio, 23 Desember 2026

Median 7 kali buka halaman, dalam milidetik. HP memakai CPU yang diperlambat 4 kali.

| Halaman | Desktop, 9.0.0 | Desktop, baru | HP, 9.0.0 | HP, baru |
|---|---:|---:|---:|---:|
| Resep | 110 | 122 | 256 | 287 |
| Dosis | 163 | 153 | 518 | 551 |
| Daftar obat | 217 | 114 | 482 | 340 |
| Interaksi | 62 | 63 | 206 | 201 |

- Memori setelah 192 kali pindah halaman naik kurang dari 2 MB, sama seperti versi lama.
- Tidak ada permintaan ke luar pada 150 layar yang diuji, jadi bagian ini berjalan tanpa internet.
- Angka berubah beberapa persen tiap kali diukur. Belum diukur di HP sungguhan.
<!-- /resep-studio -->

# Laporan performa — MedPro 8.0 Classic Reborn (pratinjau, 21 Des 2026)

Harness Chromium + Obsidian tiruan, CPU server 2 inti, median 3 kali buka halaman (dari Pengaturan tampilan) sampai dua frame tergambar. Fluktuasi ±30–40%; pakai untuk perbandingan relatif.

| Halaman | 7.7 sekarang ms (laptop / HP) | A | B | C | Simpul DOM laptop: 7.7 | A | B | C |
|---|---|---|---|---|---|---|---|---|
| Beranda | 98 / 75 | 133 / 134 | 167 / 137 | 168 / 132 | 2.170 | 1.883 | 2.286 | 2.206 |
| Penyakit (beranda modul) | 313 / 84 | 234 / 226 | 229 / 207 | 302 / 179 | 2.427 | 3.363 | 3.524 | 1.848 |
| Materi DM tipe 2 | 519 / 184 | 272 / 247 | 250 / 222 | 493 / 220 | 4.838 | 3.085 | 3.253 | 4.316 |
| Obat | 263 / 66 | 204 / 119 | 227 / 125 | 224 / 123 | 2.213 | 1.475 | 1.631 | 1.631 |
| Resep | 193 / 50 | 160 / 59 | 172 / 54 | 164 / 53 | 1.727 | 1.023 | 1.177 | 1.177 |
| Pemeriksaan fisik | 268 / 71 | 224 / 158 | 241 / 151 | 259 / 150 | 2.367 | 1.651 | 1.767 | 1.767 |
| Kalkulator klinis | 297 / 146 | 250 / 153 | 278 / 176 | 273 / 168 | 2.614 | 1.881 | 2.049 | 2.049 |
| Lab & AGD | 181 / 60 | 135 / 66 | 142 / 74 | 156 / 68 | 1.645 | 904 | 1.072 | 1.072 |
| Flashcard | 213 / 64 | 142 / 73 | 170 / 75 | 192 / 72 | 1.683 | 943 | 1.111 | 1.111 |

Catatan:
- Beranda modul Penyakit A/B (renderer 5.13) semula 587 ms dan 8.966 simpul karena 300 baris daftar digambar sekaligus; sekarang daftar digambar bertahap (80 baris + tombol "Tampilkan lagi"), menjadi ±230 ms / ±3.400 simpul. 7.7 memakai daftar virtual sehingga di HP tetap lebih ringan (±84 ms).
- Di HP, beranda Obat dan Pemeriksaan fisik pada A/B/C lebih berat (±120–158 ms vs 66–71 ms) karena daftar modul ikut digambar di bawah isi (satu kolom). Akan dioptimalkan di Fase 5 (daftar ditunda sampai terlihat).
- Materi penyakit A/B (struktur 5.13 satu kolom) lebih ringan daripada ruang tiga panel 7.7 (±250 vs ±520 ms laptop).
- Baseline seluruh halaman: median 5.13.0 = 54 ms / 955 simpul, 7.7.0 = 201 ms / 1.655 simpul (laptop, 151 dan 165 halaman).
- `styles.css`: 1.890 KB (7.7.0) → 1.985 KB (pratinjau; +95 KB, terutama CSS materi 5.13 untuk A). Dirapikan setelah desain dipilih.

---

# Laporan performa MedPro 7.7.0

Diukur di harness (Chromium headless, CPU server 2 inti), median 3 kali buka halaman dari Beranda sampai dua frame tergambar. Pengukuran di server ini berfluktuasi ±30–40%.

| Halaman | Laptop 1440×900 (ms) | HP 390×844 (ms) | 7.6.0 laptop / HP |
|---|---|---|---|
| Beranda | 111 | 144 | 88 / 131 |
| Penyakit (beranda modul) | 248 | 100 | 166 / 97 |
| Obat | 197 | 76 | 156 / 76 |
| Resep | 156 | 90 | 170 / 98 |
| Pemeriksaan fisik | 204 | 107 | 148 / 106 |
| Golongan obat | 421 | 337 | 383 / 291 |
| Interaksi | 167 | 146 | 163 / 110 |
| PPI & APD | 184 | 110 | 134 / 94 |
| Kalkulator klinis | 209 | 79 | 218 / 67 |

Pindah tab di halaman penyakit (Pneumonia komunitas, klik sampai frame tergambar):

| Tab | Laptop (ms) | HP (ms) |
|---|---|---|
| Ruang klinis | 122 | 155 |
| Peta pengetahuan | 168 | 128 |
| Materi lengkap | 116 | 255 |
| Tata laksana | 162 | 206 |
| Ringkasan | 145 | 184 |

Memori JS: ±76–81 MB. Simpul DOM: ±2.700 (laptop), ±1.450 (HP). Ukuran: `main.js` 26,2 MB (termasuk database & aset tertanam), `styles.css` 1,9 MB.

Catatan 7.7:
- Beranda Penyakit di laptop lebih lambat ±50–80 ms karena tiga bagian baru (hari ini, koleksi, tabel). Baris tabel (815 penyakit) baru dibuat saat panel dibuka, 60 baris per langkah; tanpa ini beranda ±30 ms lebih lambat lagi.
- Peta pengetahuan: tata letak pelonggaran O(n²) untuk ±25 simpul, di bawah 5 ms.
- Sorotan: pemulihan berjalan sekali setelah materi dirender; perubahan DOM yang dibuat sorotan sendiri tidak memicu pemulihan ulang (tidak ada lingkaran).
- Pencarian salah ketik hanya berjalan bila pencarian biasa kosong, dibatasi 40 hasil.

---

## Arsip: laporan performa 7.6.0

Diukur di harness (Chromium headless, CPU server 2 inti), median 3 kali buka halaman dari Beranda sampai dua frame tergambar.

| Halaman | Laptop 1440×900 (ms) | HP 390×844 (ms) |
|---|---|---|
| Beranda | 88 | 131 |
| Penyakit | 166 | 97 |
| Obat | 156 | 76 |
| Resep | 170 | 98 |
| Pemeriksaan fisik | 148 | 106 |
| Golongan obat | 383 | 291 |
| Interaksi | 163 | 110 |
| PPI & APD | 134 | 94 |
| Kalkulator klinis | 218 | 67 |

Memori JS: ±76–79 MB. Simpul DOM: ±2.700 (laptop), ±1.450 (HP). Ukuran: `main.js` 26,1 MB (termasuk database & aset tertanam), `styles.css` 1,9 MB.

Catatan:
- Pewarnaan "vivify" berjalan sekali per frame hanya bila ada elemen baru, dengan penanda agar tidak diulang; pengamat dilepas saat tampilan ditutup.
- Golongan obat paling lambat karena menghitung anggota tiap golongan saat membuat kartu; kandidat optimasi berikutnya (cache anggota).
- Animasi menghormati `prefers-reduced-motion`; animasi mekanisme berhenti saat diagram tidak lagi ada di halaman.
