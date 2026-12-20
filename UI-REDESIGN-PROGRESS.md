# MedPro 7.2 — Progres perombakan UI (sistem desain MedPro 8)

Status diperbarui setiap tahap. "Selesai" berarti sudah diimplementasikan di source **dan** dilihat hasil render-nya di harness uji (Chromium + Obsidian tiruan).

| Tahap | Isi | Status |
|---|---|---|
| 1 Audit | 152 halaman difoto (desktop terang/gelap, HP), metrik kontras/target sentuh/overflow/DOM/waktu render | Selesai (data dasar), dokumen ditulis di akhir |
| 2 Fondasi | Token desain (`css/00-token.css`), 57 ikon duotone, komponen `ui/kit8.ts`, normalisasi 13.505 aturan CSS lama ke token | Selesai |
| 3 Kerangka | Sidebar, bilah tab, topbar, palet Ctrl K, navigasi bawah HP, lembar menu, Pusat tampilan, riwayat & keadaan per tab | Selesai, perlu uji regresi |
| 4 Modul inti | Beranda: selesai. Penyakit (tiga panel, lima mode): selesai. Obat, Resep, Kalkulator, PF, Lab, Pasien/CPPT: berjalan | Berjalan |
| 5 Modul lain | Memakai token baru; tata letak Anatomi, EKG, radiologi, IGD, belajar, GeoHealth, Pasien/CPPT belum dirombak | Sebagian |
| 6 QA visual | 165 halaman dibuka di desktop terang, desktop gelap, dan HP 390 px tanpa galat; matriks lebar penuh 320–1920 & AMOLED belum | Sebagian |
| 7 Regresi | tsc, validate-data, test:klinis (227), test:pixel, gerbang login, 165 halaman | Selesai (rangka uji; belum di Obsidian sungguhan) |
| 8 Rilis | Digabung sebagai versi 7.2.0; CHANGELOG, catatan rilis, ZIP | Selesai |

## Catatan teknis
- CSS dikerjakan di `css8/` dan sejak 7.2.0 menggantikan `css/` sepenuhnya; dirakit oleh `bash build-css.sh` → `scripts/build-css.mjs`.
- Data pengguna: kunci penyimpanan lama dipakai apa adanya; tambahan baru hanya `settings.ui`, `panel`, `med.x.dzRuang`, `med.x.dzBook.mk`.
- Lisensi/login tidak disentuh.
