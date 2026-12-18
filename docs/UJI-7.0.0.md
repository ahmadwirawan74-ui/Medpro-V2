# Pengujian MedPro 7.0.0

- `npx tsc -noEmit`, `npm run test:pixel` dan `npm run build` berhasil (main.js ±25,4 MB, styles.css ±2,0 MB).
- Validasi data: 89 latihan terkurasi (54 bergambar RepDB), 23 program, semua ID latihan dan ID penyakit di program terverifikasi, semua format dosis terurai; paket `medpro-rehab.bin` 708 RepDB + 477 MoveKit + 29 ikon otot + 64 ikon alat.
- Uji di Chromium dengan lingkungan Obsidian tiruan, desktop 1280–1440 px dan HP 400–420 px, tema terang dan gelap:
  - Beranda: tata letak bawaan Belajar & Klinis, mode sunting (ubah ukuran, sembunyikan, geser tombol, seret dengan penunjuk), galeri tambah widget, gaya (latar, kerapatan), preset Jaga IGD berpindah ke mode Klinis dan mode sunting tetap terbuka, penyimpanan tata letak per mode/bentuk layar.
  - Logo di sidebar, bilah atas, layar masuk; ikon ribbon `medpro-logo`.
  - Rehab & Olahraga: semua tab, detail program, laci latihan (pose awal ↔ puncak), pemutar sesi sampai selesai dan tersimpan ke jurnal, pustaka lengkap (filter otot “Dada” 214 latihan, cari “push up” 35 latihan), detail pustaka, resep latihan, tes 6MWT/SPPB, jurnal, tombol Rehab & latihan dari halaman penyakit Osteoartritis.
- Belum diuji di aplikasi Obsidian asli (desktop/Android/iOS): unduh paket dari GitHub Release, kunci layar (Wake Lock), suara pengingat timer, cetak PDF handout, dan seret widget dengan sentuhan jari.
