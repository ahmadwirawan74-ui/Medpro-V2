# Paket model Anatomy Lab

## Yang tersedia

| Berkas | Isi | Ukuran | Segitiga | Bentuk |
|---|---|---:|---:|---:|
| `anatomi.bin` | Laki-laki, ringan. Dipakai semua bagian anatomi | 5,2 MB | 1,10 juta | 3.169 |
| `anatomi-hd.bin` | Laki-laki, HD | 12,9 MB | 3,10 juta | 3.169 |
| `anatomi-perempuan.bin` | Perempuan, ringan | 5,8 MB | 1,21 juta | 3.216 |
| `anatomi-perempuan-hd.bin` | Perempuan, HD | 13,9 MB | 3,33 juta | 3.216 |

Ukuran tepat, sidik SHA-256, dan isi tiap sistem ada di `docs/anatomy-assets-manifest.json`.

## Ukuran sebelum dan sesudah

| Model | 10.0.1 | 11.0.0 | Selisih |
|---|---:|---:|---:|
| Laki-laki, ringan | 6,5 MB | 5,2 MB | 19% lebih kecil |
| Laki-laki, HD | 22,5 MB | 12,9 MB | 43% lebih kecil |
| Perempuan, ringan | 7,8 MB | 5,8 MB | 25% lebih kecil |
| Perempuan, HD | 24,5 MB | 13,9 MB | 43% lebih kecil |

Isinya bertambah: arah serat otot, kadar tendo, bayangan celah, 780 penanda, 370 daerah perlekatan otot, dan data struktur di sekitarnya.

## Memasang

1. Buka **Anatomi**. Bila modelnya belum ada, MedPro menampilkan ukurannya dan menunggu Anda menekan unduh.
2. Untuk HD atau model perempuan, tekan **Model dan mutu** di pojok kanan atas panggung, lalu pilih modelnya.
3. Setelah terpasang, semuanya bekerja tanpa internet.

Model tidak pernah diunduh sendiri. Sebelum disimpan, berkasnya diperiksa bentuk dan sidiknya. Berkas yang rusak, terpotong, atau salah jenis ditolak, dan yang lama tetap dipakai.

## Memasang tanpa internet

Unduh berkasnya dari halaman Release di komputer lain, lalu pilih salah satu:

- Tekan **Pasang dari berkas** di Pengelola model.
- Taruh berkasnya di `.obsidian/plugins/medpro-all-in-one/`, lalu buka lagi halaman Anatomi.

Nama berkasnya jangan diubah.

## Menghapus dan memasang lagi

Buka **Model dan mutu**, lalu **Pengelola model**. Menghapus model tidak menghapus kemajuan belajar, catatan, atau penanda.

## Bila sebelumnya memakai 10.0.1

Berkas `anat3d.bin` yang lama tetap terbaca, jadi atlasnya langsung bisa dibuka. MedPro menawarkan model baru, dan berkas lama dihapus setelah yang baru terpasang. Berkas HD lama tidak dipakai lagi karena model ringan yang baru sudah lebih rapi.
