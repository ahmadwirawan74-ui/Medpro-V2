# Data peta Indonesia (GeoHealth) — sumber & pengolahan

Berkas di folder ini dibundel ke `main.js`, kecuali `idn-hi.json` yang sejak 10.0.1 ada di `medpro-dasar.bin` (keduanya terkompresi), dan dipakai fitur **Indonesia Health Map / GeoHealth**.

| Berkas | Isi | Ukuran |
|---|---|---|
| `idn-lo.json` | Batas 38 provinsi, resolusi rendah (±57 ribu titik) — tampilan seluruh Indonesia | 585 KB (gzip ±194 KB) |
| `idn-hi.json` | Batas 514 kab/kota + 38 provinsi, resolusi sedang (±404 ribu titik) — dimuat saat drill-down | 2,8 MB (gzip ±869 KB) |
| `idn-ref.json` | Nama, kode, penduduk (L/P/total), luas, titik label, kotak batas tiap wilayah | 74 KB |

## Sumber

1. **Geometri batas provinsi & kab/kota** — repositori [Alf-Anas/batas-administrasi-indonesia](https://github.com/Alf-Anas/batas-administrasi-indonesia), pembaruan 13 Juni 2023 (38 provinsi, 514 kab/kota, format SHP).
   Menurut README repositori tersebut, data diekstrak dari portal GIS Kemendagri (Dukcapil) dan portal BIG (PPBW).
   Repositori itu **tidak mencantumkan lisensi**; datanya berasal dari instansi pemerintah. Batas di peta MedPro bersifat
   **indikatif untuk visualisasi, bukan rujukan hukum** batas wilayah. Bila diperlukan kepastian, ganti dengan unduhan resmi
   dari Geoportal BIG (tanahair.indonesia.go.id) lalu jalankan ulang pipeline di `scripts/geo/`.
2. **Kode & nama wilayah, jumlah penduduk** — Kepmendagri No 300.2.2-2138 Tahun 2025, melalui basis data
   [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah) (lisensi MIT). Total penduduk 38 provinsi: 284.973.643 jiwa;
   jumlah per kab/kota cocok dengan jumlah per provinsi.
3. **Luas wilayah** — Badan Informasi Geospasial, Surat Deputi Bidang IGD No B-16.10/DIGD-BIG/IGD.04.04/12/2024
   (16 Desember 2024), melalui cahyadsn/wilayah (MIT). Kosong di sumber untuk: DKI Jakarta (MedPro menjumlahkan luas
   6 kab/kota-nya dan memberi tanda), Kab. Aceh Singkil, Kab. Labuhanbatu, Kab. Padang Lawas Utara, Kab. Kepulauan Meranti
   (kepadatan wilayah ini tampil "—").

Kode provinsi Papua mengikuti Kepmendagri terbaru: 91 Papua, 92 Papua Barat, 93 Papua Selatan, 94 Papua Tengah,
95 Papua Pegunungan, 96 Papua Barat Daya (data batas sumber masih memakai kode lama — dipetakan ulang lewat nama).

## Pengolahan (scripts/geo/)

1. `extract_ref.py` — ambil kode, nama, penduduk, luas tingkat 1–2 dari SQL cahyadsn/wilayah.
2. `topo.py` — baca shapefile kab/kota (14,2 juta titik), pasang ke grid 0,0005° (±55 m), buang titik ganda & "paku",
   cari titik simpul, potong cincin menjadi **busur bersama** (batas dua wilayah bertetangga hanya disimpan sekali),
   hitung peringkat Visvalingam tiap titik, cocokkan 514 kab/kota ke kode Kepmendagri 2025 lewat nama (3 nama ejaan berbeda
   dipetakan manual: Kota Padang Sidempuan, Kep. Siau Tagulandang Biaro, Pangkajene dan Kepulauan).
3. `build.py 6 400 16` — sederhanakan busur (ambang luas 6 dan 400 satuan grid²), buang pulau < ±0,05 km² (kecuali pulau
   terbesar tiap wilayah), gabungkan kab/kota menjadi provinsi dari arah bersih busur (provinsi dan kab/kota dijamin berimpit),
   kodekan busur dengan delta bilangan bulat (gaya TopoJSON).
4. `ref.py` — titik label (pole of inaccessibility), kotak batas, gabung penduduk & luas.

Karena busur dipakai bersama, peta tidak punya celah atau tumpang-tindih antarwilayah. Menjalankan ulang pipeline
menghasilkan berkas yang identik byte-per-byte.

## Data kesehatan bawaan (5.10)

Data epidemiologi & fasilitas **per provinsi** dari *Profil Kesehatan Indonesia 2025* (Kemenkes) kini dibundel —
TBC, malaria, HIV, kusta, pneumonia balita, leptospirosis, filariasis, kematian ibu, imunisasi, puskesmas, air minum,
sanitasi & rumah layak huni. Rincian tabel, cara ekstraksi, validasi, dan batasannya: **SUMBER-DATA-KEMENKES.md**.

Sejak 5.12 ditambah 7 topik dari *Laporan Tematik Survei Kesehatan Indonesia (SKI) 2023* (Kemenkes/BKPK): stunting balita,
hipertensi, diabetes, depresi, masalah gigi & mulut, antimikroba tanpa resep, dan jaminan kesehatan. Rinciannya:
**SUMBER-DATA-SKI2023.md**.

## Yang TIDAK dibundel

Data **per kabupaten/kota**, titik/daftar fasilitas kesehatan, DBD per provinsi, kualitas udara/banjir/iklim, dan batas
kecamatan/desa tidak dibundel — belum ada sumber resmi yang dapat diverifikasi tanpa koneksi ke sistem instansi
(SATUSEHAT, Kemenkes, BPS, BNPB, KLHK, BMKG). Pengguna mengimpornya sendiri (CSV) dengan metadata sumber wajib, atau
memuat contoh **DEMO** yang selalu berlabel DEMO.
