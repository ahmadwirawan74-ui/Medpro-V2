<!-- resep-studio -->
# Uji Resep Studio, 23 Desember 2026

| Uji | Hasil |
|---|---|
| `tsc --noEmit`, `npm run build`, `npm run validate` | Lulus |
| `test:studio` (baru) | 92 hitungan, 460 integrasi, 0 gagal |
| `test:muat` (baru): `main.js` hasil build dapat dimuat | Lulus |
| `test:resep` | 36, 0 gagal |
| `test:klinis` | 227, 0 gagal |
| `test:penyakit` | 2.482, 0 gagal |
| `test:f9` | 529, 0 gagal |
| `test:anatomi`, `test:fk`, `test:pixel` | 118, 13, lulus |
| Alur lewat antarmuka | 120, 0 gagal |
| Sapuan ukuran layar | 150 layar, 0 temuan |

Tidak ada uji lama yang dihapus atau dilonggarkan. `license.ts` dan `license-config.ts` tidak berubah. Semua data pasien uji fiktif.
<!-- /resep-studio -->

# TEST-REPORT — laporan uji

Dijalankan 23 Desember 2026 di cabang `restorasi-513`. Tidak ada uji yang dihapus, dilewati, atau dilonggarkan. Laporan versi lama ada di `docs/arsip/`.

## Rangkaian bawaan

| Rangkaian | Perintah | Hasil |
|---|---|---|
| Pemeriksaan tipe | `npx tsc -noEmit` | Lulus |
| Build produksi | `npm run build` | Lulus |
| Validasi data | `npm run validate` | Tidak ada galat |
| Klinis | `npm run test:klinis` | 227 lulus, 0 gagal |
| Anatomi | `npm run test:anatomi` | 118 lulus, 0 gagal |
| Resep | `npm run test:resep` | 36 lulus, 0 gagal |
| Farmakokinetik | `npm run test:fk` | 13 lulus, 0 gagal |
| Penyakit | `npm run test:penyakit` | 2.482 lulus, 0 gagal |
| Pixel Clinic | `npm run test:pixel` | Lulus |
| Mesin 70 fitur | `npm run test:f9` | 529 lulus, 0 gagal |

`package.json` tidak memiliki perintah lint.

## Penjaga restorasi

| Pemeriksaan | Hasil |
|---|---|
| 71 berkas `css/` identik dengan tag 5.13.0 | Ya |
| `src/license.ts` dan `src/license-config.ts` identik dengan versi terakhir | Ya |
| Nomor versi di `manifest.json` | 9.0.0 |
| Halaman dibuka di laptop dan HP, terang dan gelap | 165 dari 165 tanpa galat konsol |
| Halaman melebar ke samping di 10 ukuran layar | 0 |
| Urutan tab, menu, ubin terhadap 5.13.0 | 268 deret, urutan lama utuh; 8 deret mendapat tab atau menu baru |
| Alur kerja dengan ketukan sungguhan, 5.13.0 dan sekarang | 14 dari 14 lulus, jumlah ketukan sama |
| Elemen halaman lama yang tertahan di memori | 0 halaman |

## Uji interaksi

Dijalankan di laptop 1440×900 dan HP 390×844, sebagian juga di mode gelap.

| Uji | Yang dipastikan |
|---|---|
| Gerak | Penanda tab bergeser, salin menjadi centang, hapus di kolom cari, menu tekan lama, mati saat gerak dikurangi |
| Panel | Fokus tidak keluar dari laci setelah 40 kali Tab, Esc menutup |
| Dialog | Esc dan Batal tidak menghapus apa pun; Kosongkan menghapus; tidak ada dialog bawaan peramban |
| Sorotan | Pilih teks, warnai, buka ulang, hapus; 53 singkatan dikenali; hanya satu bilah teks terpilih |
| Resep | Pintasan panel, status tiap kategori, “belum dievaluasi” saat data kosong |
| Daftar isi bab | Judul tidak tertutup; angka posisi benar; hilang saat pindah tab |
| Patofisiologi | Putar, jeda, mundur, ketuk langkah, sorot jalur, ciutkan, perbesar, geser, layar penuh, buka bab, simpan SVG |
| Cari di materi | Jumlah hasil, lompat, frasa yang terpotong huruf tebal, mode bab per bab, tidak mengubah isi |
| Kuis | Tombol 1–4 dan Enter, tandai soal, keyakinan, tinjauan, performa per topik tersimpan |
| Riwayat kalkulator | Kosong sampai hasil disalin; hapus satu; kosongkan |

## Yang belum diuji

Obsidian desktop dan HP Android asli, model anatomi HD, layanan daring (masuk akun, sinkron, unduhan paket), dan plugin lain di vault yang sama. Lihat `KNOWN-LIMITATIONS.md`.
