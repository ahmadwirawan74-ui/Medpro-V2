# NEXT-STEPS — MedPro 8.0 Classic Reborn

Diperbarui: 21 Desember 2026. **Menunggu pemilik memilih desain A, B, atau C.** Jangan menerapkan tata letak ke seluruh halaman produksi, mengubah nomor versi, push, membuat rilis, atau publikasi sebelum ada izin.

## Untuk melanjutkan di sesi lain

1. Ambil cabang lokal `classic-reborn` (atau terapkan berkas yang tercantum di UI-RESTORATION-PROGRESS.md di atas 7.7.0).
2. Pratinjau varian di harness: `settings.ui.cr = "a" | "b" | "c"` (kelas akar `mp-cr mp-cr-<v>`), preset beranda `cr-a/b/c` lewat `applyHomePreset`.
3. Bangun: `bash build-css.sh`, `npx tsc -noEmit`, `npm run build`; uji: `npm run validate`, `test:klinis`, `test:anatomi`, `test:resep`, `test:fk`, `test:penyakit`, `test:pixel`.

## Setelah desain dipilih (urutan kerja)

1. **Fase 4 — fondasi**: jadikan varian terpilih bawaan; migrasi `home7.st.skin` (`x`, `a`, `c` → terpilih, catat `skinFrom`); hapus pilihan Polos dan cabang `!mp-b`; satukan warna modul 8.0 di `src/shell/modul.ts` + `tile()`; refaktor `zz-zcr.css` tanpa `!important`; ganti WebP `src/ui/v6/illustrations.ts` di `home/widgets.ts` & `license-ui.ts` dengan SVG.
2. **Fase 5 — modul inti**: Beranda (20 widget, tata letak Belajar/Klinis terpisah, alternatif tanpa seret), Penyakit, Obat (monografi dengan bilah alat + Lompat ke ala 5.13), Resep, PF, Kalkulator klinis & dosis, Lab, EKG, Darurat, Antidot, Interaksi.
3. **Fase 6 — semua halaman lain** (165 halaman; daftar dan status di UI-PAGE-COVERAGE.md), modal, laci, formulir, tabel.
4. **Fase 7 — Penjelajah penyakit**: audit 35 fitur; tambah yang belum ada tanpa mengarang isi medis.
5. **Fase 8 — QA**: 360×800, 390×844, 412×915, 430×932, lanskap, tablet, split view; gelap; target sentuh ±44 px; tanpa overflow horizontal; performa sebelum/sesudah.
6. **Fase 9**: dokumen akhir (CHANGELOG, INSTALLATION-GUIDE, laporan uji), ZIP plugin & ZIP sumber — nomor versi hanya setelah disetujui.
