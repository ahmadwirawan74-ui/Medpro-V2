# Pemeriksaan MedPro 6.0.0

## Pemeriksaan yang sudah dijalankan

| Lingkup | Hasil |
| --- | --- |
| Dependensi dan produksi | npm ci dari cache, pemeriksaan TypeScript, pengemasan OCR, esbuild produksi dan node --check main.js berhasil |
| Struktur data | npm run validate berhasil untuk 815 penyakit, 347 obat dan 105 materi pemeriksaan fisik |
| Navigasi simulasi | 151 entri menu dan 3 alias pada lebar 1.400 dan 390 piksel berhasil dirender. Tidak ditemukan luapan horizontal lebih dari 2 piksel pada wadah utama |
| Dua belas uji interaksi | Beranda, ubah pintasan, pemisahan mode, reset, timer 90 menit, mulai dan jeda, pilih hari XP, kuis organ, Escape, pertahankan draf resep saat ganti tema, pintasan klinis, serta layar masuk |
| Aset eksternal | Keempat berkas .bin untuk pemasangan sama dengan yang disertakan dalam rilis 5.13.0 |

Antarmuka diuji dengan kode tampilan plugin di Chromium menggunakan simulasi API Obsidian dan data contoh. Pemeriksaan ini mencakup navigasi dan interaksi terpilih. Belum ada pengujian di aplikasi Obsidian asli, perangkat fisik, atau layanan eksternal. Validasi struktur data tidak menilai akurasi medis.

## Pemeriksaan lanjutan sebelum pemakaian rutin

Gunakan salinan vault dan data fiktif. Periksa masuk akun, pengaturan terdahulu, antrean kartu, progres, pemuatan model 3D dan OCR, ekspor PDF, serta sinkronisasi di perangkat yang digunakan. Pastikan tema Obsidian dan ukuran teks pilihan Anda tetap nyaman. Tinjau kembali seluruh informasi klinis sesuai pedoman dan kebijakan setempat.
