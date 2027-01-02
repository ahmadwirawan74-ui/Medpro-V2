# Audit materi: sebelum dan sesudah

Dasar hitungannya kode 12.2.0 dari GitHub (commit `cd60d1d`) dan kode ini. Semua angka dihitung dari database, bukan perkiraan. Cakupan per bidang ada di [CAKUPAN.md](CAKUPAN.md) dan dapat dihitung ulang dengan `npm run audit:materi`.

| Modul | Sebelum | Materi baru | Materi lama yang diperkaya | Sesudah |
|---|---:|---:|---:|---:|
| Penyakit | 815 | 55 | 806 | 870 |
| Obat | 356 | 41 | 259 | 397 |
| Regimen dosis | 887 | 46 | – | 933 |
| Templat resep | 1.008 | 186 | 22 | 1.194 |
| Panduan pemeriksaan fisik | 105 | 11 | 103 | 116 |
| Temuan abnormal pada panduan | 557 | 229 | – | 786 |
| Tanda klinis dengan angka akurasi | 0 | 77 | – | 77 |
| Bab pendalaman | 13 | 27 | – | 40 |
| Kartu hafalan di bab | 83 | 142 | – | 225 |
| Soal dan kasus di bab | 63 | 110 | – | 173 |
| Butir OSCE di bab | 80 | 162 | – | 242 |

"Diperkaya" berarti materi lama yang mendapat sedikitnya satu butir baru. Tidak ada penyakit, obat, atau panduan lama yang dihapus.

## Butir bersumber yang ditambahkan

5.163 butir baru, masing-masing dengan judul buku dan nomor halaman.

| Jenis | Jumlah |
|---|---:|
| Pertanyaan anamnesis beserta maknanya | 1.646 |
| Rantai patofisiologi bertahap | 902 |
| Interpretasi pemeriksaan penunjang | 432 |
| Temuan abnormal | 228 |
| Edukasi obat | 210 |
| Tips klinis obat | 192 |
| Templat resep | 186 |
| Tips pemeriksaan | 111 |
| Tautan penyakit ke obat | 82 |
| Catatan gangguan hati | 81 |
| Catatan gangguan ginjal | 68 |
| Pemantauan obat | 63 |
| Perhatian saat memeriksa | 31 |
| Penalaran hasil | 18 |
| Bidang lain | 913 |

Di luar itu ada 592 isian tanpa halaman buku (`src/isi/data/umum.json`), berisi pengetahuan klinis umum: 389 catatan ginjal dan hati (obat topikal, minum, dan suntik), sisanya edukasi, tips, cara kerja, dan peringatan obat.

## Yang masih kosong

| Kekurangan | Sebelum | Sesudah |
|---|---:|---:|
| Penyakit tanpa epidemiologi | 0 | 0 |
| Penyakit dengan < 2 pertanyaan anamnesis yang ada maknanya | 776 | 0 |
| Penyakit dengan rantai patofisiologi < 4 langkah | 680 | 0 |
| Penyakit tanpa interpretasi penunjang | 357 | 0 |
| Penyakit tanpa templat resep | 333 | 230 |
| Penyakit tanpa tautan obat | 138 | 134 |
| Penyakit tanpa diagnosis banding | 2 | 0 |
| Penyakit tanpa komplikasi | 4 | 0 |
| Penyakit tanpa terapi obat tertulis | 1 | 0 |
| Obat tanpa catatan ginjal | 208 | 0 |
| Obat tanpa catatan hati | 248 | 0 |
| Obat tanpa tips | 217 | 0 |
| Obat tanpa edukasi | 291 | 0 |
| Obat tanpa pemantauan | 24 | 0 |
| Obat tanpa mekanisme | 19 | 0 |

Jumlah penyakit tanpa resep dan tanpa tautan obat bertambah karena sebagian dari 55 penyakit baru ditangani di IGD atau kamar operasi dan sengaja tidak diberi templat resep.
