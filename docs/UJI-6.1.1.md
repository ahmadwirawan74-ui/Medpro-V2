# Pengujian Pixel Clinic 6.1.1

- npm run test:pixel memeriksa data dan tata ruang, termasuk jalur bebas dan pintu pada 12 wilayah dan 9 templat lantai.
- npm run build memeriksa TypeScript dan membuat paket produksi.
- Uji lokal dengan Chromium dan tiruan API Obsidian mencakup data 530 kasus, pemuatan lima alat konsultasi, alur pasien faringitis, pemulihan sesi, OSCE, kuis, serta simpan dan pulihkan melalui adaptor vault tiruan.
- Pemeriksaan tampilan dilakukan pada 1440 × 940 dan 390 × 844. Interaksi petugas diuji di bandara dan dinas kesehatan.
- Belum diuji di instalasi Obsidian asli atau perangkat Android fisik. Pemeriksaan teknis tidak memvalidasi akurasi medis kasus.
