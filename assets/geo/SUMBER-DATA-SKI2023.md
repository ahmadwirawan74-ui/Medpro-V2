# Data SKI 2023 di GeoHealth — sumber, pengolahan & batasan

Mulai MedPro 5.12, peta GeoHealth juga membawa angka per provinsi dari Survei Kesehatan Indonesia (SKI) 2023. Data ini
melengkapi Profil Kesehatan Indonesia 2025 (lihat `SUMBER-DATA-KEMENKES.md`). Keduanya disembunyikan atau ditampilkan
bersama lewat tombol **Sembunyikan/Tampilkan data Kemenkes** di *Kelola data*.

## Sumber

**Laporan Tematik Survei Kesehatan Indonesia Tahun 2023: Potret Kesehatan Indonesia**, Badan Kebijakan Pembangunan
Kesehatan (BKPK), Kementerian Kesehatan RI, 2024.
Repositori resmi: https://www.badankebijakan.kemkes.go.id/repositori/id/eprint/5537/ ·
halaman laporan: https://www.badankebijakan.kemkes.go.id/laporan-tematik-ski

SKI 2023 menggabungkan Riskesdas dan SSGI. Semua angka di sini adalah **estimasi survei per provinsi**: ada sampling error,
dan provinsi dengan sampel kecil bisa bergeser beberapa poin. Tidak ada data per individu dan tidak ada data kab/kota.

| Topik (peta) | Grafik sumber | Tahun | Cara angka diambil | Provinsi |
|---|---|---|---|---|
| Stunting balita | Gambar 4.2 | 2023 (+ SSGI 2022) | label angka di grafik, disalin apa adanya | 38 (2022: 32, lihat catatan Papua) |
| Hipertensi (pengukuran, ≥18 th) | Gambar 5.3 | 2023 (+ Riskesdas 2018) | label angka di grafik | 32 |
| Diabetes (diagnosis dokter, semua umur) | Gambar 5.5 | 2023 (+ Riskesdas 2018) | label angka di grafik | 32 |
| Depresi (MINI, ≥15 th) | Gambar 6.1 | 2023 | **tinggi batang** (grafik tanpa label) | 38 |
| Masalah gigi & mulut (≥3 th) | Gambar 7.1 | 2023 | **tinggi batang** + angka di teks | 38 |
| Antimikroba oral tanpa resep dokter | Gambar 8.2 | 2023 | **tinggi batang** (garis kisi sumbu) | 38 |
| Jaminan kesehatan (punya / tanpa) | Gambar 2.3 | 2023 | label angka di grafik; "punya" = 1 jaminan + >1 jaminan | 38 |

## Pengolahan (`scripts/geo/`)

1. Grafik berlabel disalin ke `scripts/geo/ski2023-raw/*.txt` (satu berkas per grafik) dan dicocokkan dengan teks
   laporan. Contoh: stunting nasional 21,5% (2022: 21,6%), tertinggi Papua Tengah 39,4% dan terendah Bali 7,2%;
   hipertensi nasional 30,8% (2018: 34,1%); diabetes nasional 1,7% (2018: 1,5%); tanpa jaminan nasional 27,8%.
2. Untuk tiga grafik tanpa label angka, `extract_bars.py` membaca batang vektor langsung dari PDF. Skalanya diambil dari
   garis kisi sumbu atau dari angka yang disebut di teks, lalu nilainya dibulatkan 1 desimal (`bars-grafik.json`).
   - **Depresi**: cocok dengan semua angka di teks (Jawa Barat 3,3; Kalimantan Timur 2,2; Banten 1,7; Bali 0,2;
     Kalimantan Tengah, Babel dan Jambi 0,3; nasional 1,4). Batang Sulawesi Selatan sama tinggi dengan Banten (1,7).
   - **Gigi & mulut**: angka yang disebut di teks dipakai apa adanya (Sulawesi Barat dan Sulawesi Selatan 68,4;
     Sulawesi Tengah 66,5; Sulawesi Utara dan Maluku 64,9; Bali 46,5; Babel 46,9; Papua 49,4; nasional 56,9).
     Provinsi lain dibaca dari batang (±0,2 poin).
   - **Antimikroba tanpa resep**: dibaca dari garis kisi (±0,3 poin). Nasional sekitar 41,3% (label di grafik 41).
     Seperti di teks, 18 provinsi berada di atas angka nasional dan yang terendah DI Yogyakarta.
3. `ski2023_build.py` memetakan nama provinsi ke kode Kemendagri (`idn-ref.json`) lalu menulis `assets/geo/ski2023.json`
   (±16 KB). Berkas ini dibundel terkompresi dan digabung dengan data Profil Kesehatan saat peta dibuka
   (`src/geo/kemenkes.ts`).

## Batasan

- **Papua (batas lama).** Grafik hipertensi dan diabetes memakai 34 provinsi. Papua dan Papua Barat di grafik itu
  masih provinsi induk sebelum pemekaran 2022. Karena wilayahnya tidak sama dengan enam provinsi Papua sekarang
  (kode 91–96), keenamnya **tidak diwarnai**. Angka induknya dicantumkan di catatan indikator:
  hipertensi 2023 Papua 22,6% dan Papua Barat 26,4%; diabetes 2023 Papua 0,7% dan Papua Barat 1,0%.
  Hal yang sama berlaku untuk stunting SSGI 2022 (Papua 34,6%, Papua Barat 30,0%). Stunting 2023 sudah memakai
  38 provinsi, jadi semuanya dipetakan.
- **Definisi berbeda dari Profil Kesehatan.** Hipertensi diukur langsung saat survei, sedangkan diabetes hanya
  mencakup yang pernah didiagnosis dokter. Masalah gigi dan depresi berasal dari wawancara atau kuesioner. Jangan
  membandingkan angka ini langsung dengan data program rutin.
- **Antimikroba tanpa resep** dihitung di antara pengguna antimikroba oral (≥15 tahun) dalam 1 tahun terakhir, bukan
  terhadap seluruh penduduk.
- Grafik peta di Gambar 3.8 (kunjungan neonatal lengkap) hanya menampilkan 2 kelas warna tanpa angka, jadi tidak
  dimasukkan.
