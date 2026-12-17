# Catatan pengujian MedPro 6.1.0

## Cakupan

Pengujian menggunakan kode plugin di Chromium dengan pengganti API Obsidian dan data simulasi. Tampilan desktop memakai ukuran 1.440 × 940 untuk game dan lebar 1.400 untuk halaman MedPro. Tampilan HP memakai lebar 390 piksel. Sebagian tangkapan layar memakai skala keluaran 1,25 kali.

| Pengujian | Hasil |
| --- | --- |
| Versi dan build | Manifest, package, lockfile, daftar versi dan mesin game menggunakan 6.1.0. TypeScript, validasi struktur data dan build produksi lulus. |
| Navigasi umum | 154 tujuan MedPro berhasil dirender pada masing-masing lebar 1.400 dan 390 piksel. Pengujian memeriksa pembukaan halaman, bukan setiap tombol, input atau keadaan kosong. |
| Sentosa | 19 halaman dibuka. Tidak ditemukan luapan horizontal pada wadah utama dalam uji lebar 390 piksel. |
| Ruangan dan tim | Uji akses 12 lokasi dan sembilan templat. Verifikasi penolakan pintu tertutup atau benda bertumpuk, rekrutmen, biaya dan pelatihan. |
| Bank kasus | Tujuh fungsi pembentuk panel konsultasi dipanggil pada masing-masing dari 530 skenario. 3.710 fungsi panel dirender tanpa galat pada data awal. Pengujian bukan penyelesaian seluruh jalur keputusan. |
| Konsultasi | Uji alur dialog, persetujuan, pemeriksaan, pengelompokan bukti, sampel, dua obat, tren, SBAR, jeda, muat ulang, baca hasil dan evaluasi. |
| Prosedur | Baki dan urutan yang sesuai data atlas diuji pada 22 prosedur. |
| Latihan | Pengujian mencakup waktu habis yang dipercepat, kuis lima kasus, penilaian kartu FSRS, jadwal kontrol dan identitas kunjungan lanjutan. |
| Radiologi | Penanda dan pengukuran piksel dicoba pada pola uji luring. |
| Penyimpanan | Progres format lama disimulasikan dengan menghilangkan data perluasan. Riwayat, antrean dan konsultasi aktif diuji melalui serialisasi dan muat ulang. Tulis dan baca slot memakai adaptor vault tiruan di memori. |

## Pengujian yang dapat dijalankan dari kode sumber

Jalankan dari akar proyek setelah dependensi tersedia.

```sh
bash build-css.sh
npm run validate
npm run test:pixel
npm run build
node --check main.js
```

Perintah `test:pixel` menguji logika dasar mesin tanpa antarmuka. Uji Chromium terpisah dilakukan untuk penyiapan paket. Hasilnya didokumentasikan di atas.

## Batas dan pemeriksaan lanjutan

Belum diuji pada aplikasi Obsidian desktop atau HP fisik, tema pihak ketiga, aktivasi lisensi nyata, sinkronisasi lintas perangkat, unduhan citra daring, maupun GitHub Actions secara langsung. Tidak ada pengukuran performa jangka panjang atau validasi klinis. Gunakan salinan vault saat uji penerimaan. Pertahankan berkas data lama sebelum memperbarui.
