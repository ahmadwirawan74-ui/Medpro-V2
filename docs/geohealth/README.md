# MedPro GeoHealth — Indonesia Health Map

Peta kesehatan interaktif Indonesia di MedPro 5.5: widget di Beranda dan halaman GeoHealth (6 sub-halaman).

## 1. Hasil audit proyek (fase 1)

| Aspek | Temuan | Keputusan |
|---|---|---|
| Framework | Plugin Obsidian, TypeScript + DOM API Obsidian (tanpa React), dibundel esbuild menjadi satu `main.js` | Komponen peta ditulis sebagai modul TypeScript biasa (`src/geo/`), bukan React |
| Routing | Union `Page` + `PAGES` + `SPACES` (menu samping) di `hub-view.ts` / `nav-spaces.ts`; `hub.navigate(page)` | 6 halaman baru `mgeo…`; grup menu "🗺️ GeoHealth" di ruang Kesmas |
| Dashboard | `src/pages/dashboard.ts`, kartu-kartu bertumpuk | Widget disisipkan setelah Akses cepat |
| Backend & DB | Tidak ada backend data; data tersimpan lokal (`data.json`) per perangkat; server hanya untuk lisensi | Data GeoHealth disimpan lokal (`plugin.data.geo`); skema PostGIS disiapkan untuk backend kelak |
| Pustaka peta | Belum ada (three.js untuk 3D anatomi) | MapLibre GL JS 5.24.0 dibundel (tanpa CDN) |
| Autentikasi | Lisensi per akun/perangkat, tanpa peran (role) | Fitur mengikuti kunci lisensi; RBAC disiapkan di skema SQL |
| Jaringan | Plugin harus tetap jalan offline | Peta dasar bawaan = offline; peta dasar online opsional |

## 2. Arsitektur

```
src/geo/
  lib.ts     pemuat MapLibre (gzip+base64 di main.js, dijalankan saat peta pertama dibuka), CSS, pelepasan konteks WebGL
  data.ts    geometri (TopoJSON-gaya → GeoJSON), rujukan wilayah, indikator & normalisasi, penyimpanan, impor CSV, DEMO
  map.ts     pengendali peta: lapisan, drill-down, hover/klik, popup, legenda, kontrol, kluster, jangkauan, cadangan SVG
  ui.ts      pilihan indikator, statistik, grafik SVG, peringkat, detail wilayah, laci "Kelola data"
  widget.ts  kartu "Indonesia Health Map" di Beranda (dimuat saat terlihat)
  page.ts    halaman GeoHealth (Indonesia Health Map, Disease Distribution, Healthcare Facilities,
             Epidemiology Analytics, Environmental Health, Regional Comparison)
vendor/maplibre-gl-5.24.0/   berkas dist resmi (SHA-256 sama dengan paket npm — lihat THIRD_PARTY_NOTICES.md)
assets/geo/                  batas 38 provinsi & 514 kab/kota + rujukan (lihat SUMBER-DATA.md)
scripts/geo/                 pipeline pengolahan batas wilayah (dapat diulang, hasil identik)
```

Kinerja: pustaka & data tidak dijalankan saat plugin dimuat. Widget memuat peta ketika kartunya terlihat
(IntersectionObserver). Tampilan nasional memakai provinsi resolusi rendah; batas kab/kota resolusi tinggi baru
didekode saat drill-down. GeoJSON diubin oleh geojson-vt di web worker MapLibre (penyederhanaan per zoom). Fasilitas
dikelompokkan (cluster) saat zoom jauh. Peta yang halamannya sudah ditutup dilepas (`map.remove()`) agar konteks WebGL
tidak menumpuk.

## 3. Fitur yang sudah berjalan

- Peta hanya Indonesia: dibuka berpusat di Indonesia, navigasi dibatasi (maxBounds menyesuaikan bentuk layar),
  zoom minimum = seluruh Indonesia terlihat, zoom maksimum 11 (offline) / 13 (dengan peta dasar online).
- Drill-down Indonesia → provinsi → kab/kota (klik, dropdown provinsi, pencarian wilayah, "Lokasi saya").
- Tombol: perbesar, perkecil, atur ulang tampilan, kembali ke Indonesia, layar penuh, lokasi saya (izin pengguna).
- Widget Beranda: judul & subjudul, dropdown penyakit/provinsi/tahun/indikator, tombol layar penuh & Explore Map,
  5 statistik ringkas, legenda dinamis, popup (provinsi, kab/kota, kasus, fasilitas, indikator, periode, sumber,
  tombol "Lihat Detail Wilayah"), keadaan memuat & galat, cadangan peta SVG bila WebGL tidak ada.
- Halaman GeoHealth: panel lapisan & filter (kiri; laci di layar sedang/HP), peta besar, detail wilayah (kanan; bottom
  sheet di HP), pencarian wilayah (debounce), statistik, peringkat, tren, sebaran nilai, tabel semua wilayah,
  perbandingan hingga 4 wilayah.
- Lapisan: administrasi (provinsi, kab/kota), fasilitas (6 jenis, kluster), sebaran penyakit (koroplet / lingkaran
  proporsional / heatmap), kesehatan masyarakat (kepadatan, penduduk, rasio jenis kelamin + data impor), kesehatan
  lingkungan (data impor), aksesibilitas (lingkaran jangkauan puskesmas/RS, kab/kota tanpa fasilitas).
- Indikator: jumlah kasus, kasus per 100.000 (dihitung), insidensi, prevalensi, kematian per 100.000 / CFR, cakupan.
  Jumlah absolut ditampilkan sebagai lingkaran (bukan warna) dan diberi peringatan agar tidak dibaca sebagai risiko.
- Warna: palet sekuensial netral (biru muda → navy) dengan rentang angka — tidak memakai kata "risiko rendah/tinggi".
- **5.12 — data SKI 2023**: 7 topik per provinsi dari Laporan Tematik Survei Kesehatan Indonesia 2023 (stunting balita +
  SSGI 2022, hipertensi & diabetes 2023 vs Riskesdas 2018, depresi, masalah gigi & mulut, antimikroba tanpa resep,
  jaminan kesehatan). Sumber ditulis per topik; rincian di `assets/geo/SUMBER-DATA-SKI2023.md`.
- **5.10 — data resmi Kemenkes bawaan**: 13 topik per provinsi (Profil Kesehatan Indonesia 2025, tabel lampiran)
  langsung tampil tanpa impor: TBC (CNR), malaria (API 2021–2025, ambang resmi), HIV, kusta (NCDR), pneumonia balita,
  leptospirosis, filariasis, kematian ibu, imunisasi dasar lengkap, puskesmas, air minum, sanitasi, rumah layak huni;
  DBD sebagai angka nasional. Kartu topik (KPI nasional, materi & bagian terkait, latihan Pixel Clinic), profil
  kesehatan per provinsi di detail wilayah, tren antarprovinsi.
- **5.10 — terhubung ke seluruh MedPro**: halaman penyakit (tombol "Peta Indonesia" + kartu "Situasi di Indonesia"),
  bagian klinis ("Data Indonesia"), pencarian Ctrl K (topik peta & wilayah), dan kartu "Peta kesehatan" di sidebar.

## 4. Belum tersedia

- **Batas kecamatan & desa/kelurahan** — data batasnya ±7.000 dan ±83.000 poligon; terlalu besar untuk dibundel.
  Butuh server ubin vektor (lihat skema SQL `mvt_districts`).
- **Data per kabupaten/kota & titik fasilitas resmi** (SATUSEHAT, Dinkes) — butuh izin/akses integrasi. Sementara ini
  diimpor sendiri lewat CSV dengan sumber wajib. (Data **per provinsi** dari Profil Kesehatan Indonesia 2025 sudah
  dibundel sejak 5.10 — lihat `assets/geo/SUMBER-DATA-KEMENKES.md`.)
- **RBAC berbasis server** — MedPro belum punya backend data; skema SQL menyiapkan peran & row-level security.
- **Jarak tempuh nyata** — jangkauan memakai radius garis lurus; jarak tempuh butuh data jaringan jalan.

## 5. Format CSV impor

Indikator (per provinsi atau kab/kota):

```csv
kode,nama,tahun,nilai,penduduk
32,Jawa Barat,2024,1234,
32.73,Kota Bandung,2024,321,2509000
```

- `kode`: kode Kemendagri/BPS (`32`, `32.73`, atau `3273`); boleh hanya `nama`.
- `tahun` opsional (boleh banyak tahun sekaligus); `penduduk` opsional (penyebut dari sumber yang sama).
- Angka gaya Indonesia (`1.234,5`) maupun Inggris (`1,234.5`) diterima; pemisah koma, titik koma, atau tab.
- Metadata wajib di formulir: topik, jenis ukuran, satuan, tingkat wilayah, **sumber**; opsional: periode, tautan, tanggal.

Fasilitas: `nama,jenis,lat,lon,kode,alamat` — titik di luar Indonesia ditolak; kab/kota ditentukan otomatis dari
koordinat bila `kode` kosong.

## 6. Privasi & keamanan data kesehatan

- Hanya data **agregat per wilayah**; tidak ada identitas, alamat, atau titik lokasi pasien.
- Penyamaran sel kecil: jumlah kasus/kematian 1…(k−1) tampil "<k" dan tidak diwarnai (default k = 5); sel yang
  disamarkan tidak ikut dijumlahkan di statistik agar tidak dapat dihitung balik.
- Data simulasi selalu berlabel **DEMO** (nama topik, legenda, statistik, popup, lencana di peta).
- Tidak ada API key di frontend. Peta dasar bawaan tidak membuat permintaan jaringan; peta dasar OpenFreeMap (opsional)
  memuat ubin dari `tiles.openfreemap.org`. "Lokasi saya" memakai izin perangkat dan tidak disimpan.

## 7. Basis data (backend kelak)

`schema-postgis.sql` berisi tabel `provinces`, `regencies`, `districts`, `villages`, `healthcare_facilities`,
`disease_statistics`, `epidemiology_indicators`, `environmental_indicators`, `map_layers`, `data_sources`, peran
(`geo_admin`, `geo_analyst`, `geo_viewer`) dengan row-level security, view publik bersensor sel kecil, dan fungsi
ubin vektor `ST_AsMVT` untuk pemuatan berbasis viewport. Kode wilayah mengikuti format Kemendagri
(`32`, `32.73`, `32.73.01`, `32.73.01.1001`).
