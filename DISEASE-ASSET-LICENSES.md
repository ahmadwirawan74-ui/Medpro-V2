# Lisensi aset modul Penyakit — MedPro 7.7.0

## Aset baru di 7.7.0

7.7.0 tidak menambah gambar, foto, ilustrasi raster, font, atau pustaka pihak ketiga.

| Unsur | Asal | Lisensi |
|---|---|---|
| Peta pengetahuan (SVG) | Digambar oleh kode `src/dz/klinis.ts` saat runtime dari data materi | Bagian dari kode MedPro |
| Ubin ikon sistem/organ yang dipakai di kartu hari ini, koleksi, tabel, dan kalkulator terkait | `src/ui/tiles.ts`, digambar orisinal dalam kode (sejak 7.3) | Bagian dari kode MedPro |
| Berkas `.canvas` hasil ekspor | Ditulis ke vault pengguna dalam format JSON Canvas milik Obsidian | Hanya format berkas; tidak ada kode pihak lain yang disalin |
| Ikon antarmuka (mis. `folder-heart`, `highlighter`, `table`) | Set ikon Lucide bawaan Obsidian, dipanggil lewat `setIcon` | Disediakan aplikasi Obsidian; tidak dibundel ulang oleh MedPro |

## Masalah lisensi yang masih terbuka (tidak berubah dari rilis sebelumnya)
- Ilustrasi WebP di `src/ui/v6/illustrations.ts`: asal-usulnya tidak diketahui. Tidak dipakai ulang di fitur baru. Perlu dikonfirmasi pemilik repositori sebelum distribusi komersial.
- Aset anatomi berlisensi NonCommercial (lihat ANATOMY-ASSET-LICENSES.md): perlu keputusan pemilik bila MedPro dijual.
