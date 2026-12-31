<!-- v12 -->
# Uji 12.0.0, 31 Desember 2026

- [Uji penerimaan A1 sampai A8, kegiatan, simulator, ukuran layar, dan BRAT](docs/12.0.0-UJI.md)
- [Status F01 sampai F40 dan sepuluh pengalaman](docs/alat-medis/STATUS-FITUR.md)
- [Status R01 sampai R24](docs/radiologi/STATUS-FITUR.md)
<!-- /v12 -->

<!-- v11 -->
# Uji 11.0.0, 31 Desember 2026

- [Alur kerja nyata: sepuluh skenario klinis dan lima skenario Internsip](docs/11.0.0-WORKFLOW-TEST.md)
- [Mutu: halaman, ukuran layar, tombol, kebocoran, dan data](docs/11.0.0-QUALITY-REPORT.md)
- [Anatomy Lab: 22 pengujian](docs/anatomy-lab/LAPORAN-UJI.md)
- [Internsip](docs/internsip/LAPORAN-UJI.md)
- [Kompatibilitas](docs/11.0.0-COMPATIBILITY.md)
<!-- /v11 -->

<!-- widget-studio -->
# Uji 10.0.1, 25 Desember 2026

- [Laporan uji 10.0.1, Beranda 10, dan alur kasus](docs/widget-studio/LAPORAN-UJI.md)
- [Matriks kompatibilitas](docs/widget-studio/MATRIKS-KOMPATIBILITAS.md)
<!-- /widget-studio -->

<!-- rehab-studio -->
# Uji 9.3.0, 24 Desember 2026

- Rehab & Olahraga: [docs/rehab-studio/LAPORAN-UJI.md](docs/rehab-studio/LAPORAN-UJI.md)
- Alat Pemeriksaan: [docs/alat-pemeriksaan/LAPORAN-UJI.md](docs/alat-pemeriksaan/LAPORAN-UJI.md)
<!-- /rehab-studio -->

<!-- pixel-hospital -->
# Uji Pixel Hospital 9.2.0, 24 Desember 2026

| Uji | Hasil |
|---|---|
| `npm run build` (tipe, OCR, bundel) | Lulus. Pada 9.1.0 gagal dengan 34 galat tipe |
| `npm run validate` | Lulus |
| `test:rs` (baru): logika encounter, kasus, resep, simpanan | 21 lulus |
| `node pratinjau/uji.mjs` (baru): kasus ekstrem di peramban | 21 lulus |
| `test:klinis`, `test:resep`, `test:penyakit`, `test:f9` | 227, 36, 2.482, 529, 0 gagal |
| `test:anatomi`, `test:fk`, `test:kalender`, `test:studio` | 118, 13, 107, 92 + 460, 0 gagal |
| `test:pixel`, `test:muat` | Lulus |
| Migrasi memakai salinan simpanan buatan 9.1.0 | 10 lulus |

Uji antarmuka berikut memakai data MedPro penuh, bukan potongan data halaman pratinjau. Semuanya tanpa galat halaman.

| Yang dimainkan | Ukuran layar |
|---|---|
| Kunjungan utuh kasus batuk pilek, nilai 100 | 1366×768, 390×844, 844×390 |
| Rekam medis kasus lama dari anamnesis sampai pembahasan, 23 keadaan | 1366×768, 1920×1080, 820×1180, 390×844, 844×390. Tampilan Petualangan dan Lama |
| 66 panel game | 1366×768 terang dan gelap, 820×1180, 390×844, 844×390 |
| 71 layar yang jarang dibuka: 27 mini-game, ponsel, buku jaga, telekonsultasi, surat, OSCE, kuis | 1366×768 terang dan gelap, 390×844, 844×390 |
| Tombol sentuh di poli, kota, dan lobi: tidak ada yang bertumpuk | 390×844, 412×915, 844×390, 820×1180 |

Selain itu, 31 layar konsultasi dibuka di tiga ukuran (1366×768, 390×844, 844×390), dan 40 keadaan pemeriksaan dilihat satu per satu.

## Obsidian asli

Plugin 9.2.0 dipasang di vault kosong pada Obsidian 1.14.4 untuk Linux.

- Plugin memuat tanpa galat dan tanpa pemberitahuan kesalahan.
- Perintah membuka game menampilkan halaman masuk MedPro. Gerbang lisensi bekerja seperti di 9.1.0.
- Untuk memeriksa isi gamenya, status lisensi diganti **di memori bangku uji saja**. Kode lisensi dan berkas plugin tidak diubah. Setelah dimuat ulang, gerbangnya kembali tertutup.
- Layar judul, lobi, menu, pengaturan, klinik, rekam medis, anamnesis, pemeriksaan, tensi, dan resep dibuka di tema terang dan gelap tanpa galat.
- Plugin dimatikan lalu dinyalakan lagi: hari, uang, XP, dan konsultasi yang belum selesai kembali utuh.

## Kunjungan utuh

Pasien datang, mendaftar, menunggu, dipanggil, duduk, 21 pertanyaan (dua diketik sendiri), 11 stasiun pemeriksaan, tiga kejadian tak terduga, diagnosis banding, resep, edukasi, SOAP, evaluasi, pasien pulang, simpan, muat ulang. XP, koin, dan statistik resmi tidak berubah karena kasusnya draf.

## Kasus ekstrem

Keluar di tengah pemeriksaan, tutup game di tengah anamnesis, ganti alat saat menempel, ulangi pengukuran, pindah sebelum selesai, pasien menolak, kembali dari halaman obat, rotasi layar, aplikasi ke latar belakang, tanpa audio, fon gagal dimuat, simpanan rusak, simpanan lama, galat saat membuka, buka-tutup 20 kali, sentuh dan cubit, papan ketik saja.

## Cacat yang ditemukan pengujian ini dan sudah diperbaiki

- Di ponsel mendatar, langkah anamnesis rekam medis tidak menampilkan pertanyaannya. Halaman pratinjau tidak menunjukkan ini karena datanya hanya potongan. Sejak itu semua panel diuji dengan data penuh.
- Nama obat dan aturan pakai di kertas resep tidak terbaca di mode gelap.
- Di tablet tegak, kolom hasil pemeriksaan hanya selebar satu kata.
- Tombol "Ukur tanda vital" patah menjadi lima baris di ponsel.
- Fon yang gagal dimuat menimbulkan galat yang tidak ditangani.
- Gambar yang diperbesar tidak bisa digeser dengan dua jari.
- Cahaya senter keluar dari mulut saat pemain mengambil spatel.
- Pasien lain ikut tampak di ranjang selama konsultasi.
- Galat saat membuka konsultasi bisa meninggalkan layar kosong.

## Belum diuji

HP Android sungguhan, iPhone, Obsidian di Windows dan macOS, dan penilaian bunyi oleh klinisi.
<!-- /pixel-hospital -->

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
