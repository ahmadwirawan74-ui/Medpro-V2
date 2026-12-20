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
