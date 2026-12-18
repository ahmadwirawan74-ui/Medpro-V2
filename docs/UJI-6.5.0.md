# Pengujian Pixel Clinic 6.5.0

- Build TypeScript dan produksi berhasil. Jalankan bash build-css.sh, npm run test:pixel lalu npm run build dari akar sumber setelah instalasi dependensi.
- Uji logika mencakup versi, tata ruang, migrasi, empat akses penghubung, serta kondisi merah dan hijau saat mengikuti rute.
- Di Chromium dengan lingkungan Obsidian tiruan, motor, sedan dan ambulans diuji dari posisi awal yang sama. Ketiganya bergerak, mengubah orientasi dalam empat arah dunia dan mempertahankan jenis kendaraan yang dipilih.
- Panggilan pertama diuji dari penerimaan sampai titik penjemputan di bandara, perjalanan balik, konsultasi IGD dan pilihan auskultasi paru. Uji menggunakan langkah waktu simulasi yang dipercepat untuk perjalanan.
- Dua pasien IGD berhasil dimunculkan di fasilitas tingkat 2 dengan dua brankar. Karakter berhasil berjalan ke ranjang dan membuka rekam medis. Pengaturan fasilitas ini hanya digunakan dalam uji.
- Pemeriksaan regresi selama pengembangan mencakup pemuatan 530 kasus, lima alat konsultasi, contoh anamnesis, pemeriksaan, diagnosis, lab, resep, serah terima, kuis, OSCE dan pemulihan slot. Tidak ada validasi klinis independen.
- Tangkapan layar berasal dari tampilan uji desktop 1440 × 940 dan HP 390 × 844. Beberapa lokasi, waktu dan posisi diatur langsung selama uji. Belum ada pengujian perangkat Android fisik, mutu audio, performa jangka panjang atau seluruh kombinasi simpanan.
