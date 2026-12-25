# Laporan uji Rehab & Olahraga

24 Desember 2026, MedPro 9.3.0. Semua pasien, video, rute, dan angka pada uji ini sintetis dan berlabel DEMO.

Pemeriksaan lisensi pada bangku uji Obsidian diganti di memori supaya halaman bisa dibuka. Berkas lisensi plugin tidak diubah, dan alur aktivasi lisensi tidak diuji ulang.

## Ringkasan

| Uji | Hasil |
|---|---|
| Pemeriksaan tipe, build, dan validasi data | lulus |
| `npm run test:rehab` (rumus, data, animasi) | 40 lulus |
| Uji lama MedPro (klinis, pixel, rs, muat, anatomi, resep, kalender, studio, fk, penyakit, f9, alat) | semua lulus |
| Audit gambar 1.286 latihan | 0 rusak, 0 hilang, 0 tanpa gambar |
| Uji klik di Chromium, sebelas rangkaian | 290 pemeriksaan lulus |
| 40 layar × 9 kombinasi ukuran dan tema | tidak ada isi yang keluar dari layar, tidak ada galat skrip |
| Obsidian 1.14.4 di Linux | semua bagian terbuka, tidak ada galat |

Ukuran layar: 360×800, 412×915, 768×1024, 1024×768, 1366×768, dan 1920×1080. Tema terang dan gelap diuji pada 360, 1366, dan 1920; ukuran lain satu tema.

## Uji klik

| Rangkaian | Lulus | Yang diperiksa |
|---|---:|---|
| Latihan | 42 | susun program, sesi langsung, istirahat, superset, simpan, pulih setelah tertutup, pemisahan pribadi dan pasien |
| Klinik | 25 | peta nyeri, ROM, MMT, peta jalan, persetujuan fase, laporan, CPPT |
| Cetak | 17 | PDF latihan rumah, PDF program, PDF protokol, QR dibaca kembali, halaman HP |
| Simulator kasus | 27 | 10 kasus, jawaban terbaik dan terburuk |
| Gizi dan tubuh | 25 | asupan, target, penolakan target terlalu cepat, ukuran tubuh |
| Lari | 27 | GPS tiruan, jeda, split, GPX bolak-balik, penyamaran lokasi, rute terputus |
| Permainan | 61 | delapan permainan, skor sesuai gerakan, jeda, mode pendamping |
| Analisis gerak | 12 | video, repetisi, kamera menyala dan mati |
| Analisis jalan dan postur | 8 | tanda manual, usulan otomatis, dua video, postur |
| Lain-lain | 38 | pustaka, protokol, ADL, kesiapan, pengelola gambar |
| Pengganti latihan dan aksi cepat | 8 | sepuluh alasan, ubah program, draf CPPT |

## Jawaban yang diketahui dibandingkan hasil

Video uji dibuat dari animasi yang sudut sendinya diketahui.

| Alat | Seharusnya | Hasil |
|---|---|---|
| Hitung squat | 3 repetisi | 3 |
| Rentang tekukan lutut | 79,4° | 75–78° |
| Irama jalan, tanda manual | 75 langkah per menit | 75 |
| Irama jalan, otomatis | 73,9 langkah per menit | 72 |
| Bahu dimiringkan 4° | 4° | 4,8° |
| Panggul dimiringkan 4° | 4° | 4,2° |

Ini menguji hitungannya. Ketepatan pada orang sungguhan **belum diuji**. Fase menumpu kiri dan kanan pada video yang sama berbeda (52% dan 39%), padahal animasinya simetris, jadi angka fase dari satu kamera samping belum bisa diandalkan.

## Kebocoran dan performa

| Ukuran | Hasil |
|---|---|
| 4 putaran × 40 layar: simpul DOM | 676 menjadi 687 |
| Pendengar peristiwa | tetap 53 |
| Interval dan bingkai animasi tersisa | 0 |
| Memori JavaScript | 46,8 MB menjadi 51,5 MB |

Diukur di Chromium tanpa GPU pada 2 inti. Belum diukur di ponsel.

## Kesalahan yang ditemukan dan diperbaiki

1. 47 animasi sumber mewarnai otot yang keliru.
2. Tujuh latihan memakai animasi dengan alat yang berbeda.
3. 645 nama latihan setengah Inggris atau salah arti, ditulis ulang.
4. Catatan pasien tersimpan ke data pribadi.
5. Mengganti latihan di tengah sesi mengubah rutinitas asli.
6. RPE bawaan tersimpan walau tidak diisi.
7. Mesin pembaca pose gagal di Obsidian desktop.
8. Data lama yang sebagian kosong membuat halaman gagal dibuka.
9. Pencarian "pundak kaku" dan "stroke tangan" tidak menemukan apa-apa.
10. Fase naik pada hitungan repetisi terbaca lebih cepat dari sebenarnya.

## Yang belum diuji

- Ponsel Android dan iPhone nyata, termasuk GPS, kamera, getar, dan baterai.
- Obsidian di Windows dan macOS.
- Kamera pada orang sungguhan, dengan pakaian dan cahaya yang beragam.
- Tinjauan isi oleh dokter rehabilitasi medik, dokter olahraga, atau fisioterapis.

