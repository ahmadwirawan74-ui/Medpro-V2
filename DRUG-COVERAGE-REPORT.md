# Kelengkapan data obat

| | Sebelum | Sesudah |
|---|---:|---:|
| Obat | 356 | 356 |
| Obat dengan data label resmi | 0 | 64 |
| Pemantauan | 93 | 356 |
| Penyesuaian ginjal | 132 | 149 |
| Penyesuaian hati | 102 | 119 |

Tiga baris terakhir menggabungkan kolom database dan tabel terpisah (`obat-x-data.ts`, `rx-data.ts`, `renal-dose.ts`). Laporan pertama hanya menghitung kolom database, sehingga pemantauan tertulis 43 dan hati 91. Angka itu terlalu rendah.

Tabel berikut hanya menghitung kolom database, sesudah diisi:

| Bagian | Terisi | Dari |
|---|---:|---:|
| Indikasi | 356 | 356 |
| Dosis | 356 | 356 |
| Cara pakai | 350 | 356 |
| Kontraindikasi | 348 | 356 |
| Peringatan | 348 | 356 |
| Efek samping | 356 | 356 |
| Kehamilan | 356 | 356 |
| Menyusui | 356 | 356 |
| Mekanisme | 329 | 356 |
| Penyesuaian ginjal | 148 | 356 |
| Penyesuaian hati | 108 | 356 |
| Edukasi | 62 | 356 |
| Pemantauan | 306 | 356 |
| Antidot | 20 | 356 |

Celah terbesar: pemantauan, edukasi, hati, dan ginjal. Bagian kosong ditampilkan sebagai "Belum tersedia".

Kategori: analgesik 14, antibiotik 32, antiinfeksi 33, napas 25, gi 23, kardio 39, endo 25, neuro 29, darurat 25, obgyn 19, nutrisi 14, topikal 75, imun 3.
