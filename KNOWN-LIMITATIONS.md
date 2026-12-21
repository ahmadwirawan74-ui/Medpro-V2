# KNOWN-LIMITATIONS — MedPro 8.0 Classic Reborn (tahap pratinjau)

1. **Pengujian di Obsidian tiruan.** Semua tangkapan layar dibuat di Chromium dengan Obsidian tiruan (harness), bukan Obsidian desktop atau Android asli. Perbedaan WebView Android (huruf, skala, papan ketik) belum teruji.
2. **Anatomi 3D** dirender dengan SwiftShader (tanpa GPU); kecepatan dan kehalusan di perangkat asli berbeda.
3. **GeoHealth** tanpa jaringan: ubin peta dan paket unduhan tidak dimuat penuh di harness.
4. **Ukuran layar**: pratinjau hanya 1440×900 dan 390×844. 1366×768, 360×800, 412×915, 430×932, lanskap, tablet, dan split view diuji setelah desain dipilih.
5. **Warna modul** di pratinjau masih pemetaan 7.7; pemetaan 8.0 (lihat DESIGN-SYSTEM.md) diterapkan di Fase 4.
6. **Desain A** memakai 681 aturan CSS 5.13 yang dipindahkan otomatis untuk halaman materi penyakit; halaman lain (monografi obat, kalkulator) masih struktur 7.7 dengan gaya A.
7. **`!important`** dipakai di lapisan pratinjau (`zz-zcr.css`) agar varian bisa ditukar tanpa mengubah tema dasar; akan direfaktor setelah desain dipilih.
8. **Halaman yang tidak ada di 5.13** (14 halaman baru 7.x, mis. Rehab, Pusat tampilan, Monitoring cairan) tidak punya pembanding 5.13; desainnya mengikuti pola 5.13 terdekat.
9. **Penjelajah penyakit 35 fitur**: belum diaudit fitur per fitur terhadap spesifikasi; banyak sudah ada di 7.7 (5 mode, ruang klinis, peta pengetahuan, sorotan, koleksi, tabel).
10. **Pengukuran performa** di server 2 inti berfluktuasi ±30–40%; angka dipakai untuk perbandingan relatif.
