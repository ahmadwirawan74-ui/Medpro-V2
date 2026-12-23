# RESTORATION-513-PROGRESS — status pekerjaan

Cabang lokal `restorasi-513`, dasar `ed8b3bf` (tag 8.0.0). Diperbarui 22 Desember 2026.

| Tahap | Status |
|---|---|
| Audit sumber 5.13.0, kondisi terakhir, dan daftar halaman | Selesai |
| Gaya 5.13.0 dikembalikan tanpa perubahan | Selesai |
| Kerangka: sidebar, bilah atas, navigasi bawah, tab, pencarian | Selesai |
| Beranda 5.13 + Ruang kerja saya | Selesai |
| Penyakit, Obat, Resep, Pemeriksaan fisik, Kalkulator | Selesai |
| 151 halaman 5.13 lainnya dan 14 halaman setelahnya | Selesai |
| Tema lama dihapus dari kode, preferensi lama dimigrasikan | Selesai |
| Penyempurnaan: ikon, gerak, kontras, HP, mode gelap | Selesai |
| Audit fitur tiga lapis terhadap 8.0.0 | Selesai |
| Patofisiologi interaktif, cari di materi, kuis, riwayat kalkulator | Selesai |
| Uji otomatis, uji alur, ukuran layar, memori | Selesai |
| Galeri Original vs Enhanced | Selesai |
| Uji di Obsidian desktop dan HP Android asli | **Belum**: perlu perangkat |
| Nomor versi, push, rilis GitHub | **Belum**: menunggu keputusan pemilik |

## Untuk melanjutkan di sesi lain

1. Bangun: `bash build-css.sh && npm run build`.
2. Uji: `npm run validate`, `test:klinis`, `test:anatomi`, `test:resep`, `test:fk`, `test:penyakit`, `test:pixel`.
3. Aturan: `css/*.css` tidak boleh diubah; semua tambahan di `css/enhanced/`. Tab dan menu baru diletakkan sesudah yang asli. `src/license.ts` dan `src/license-config.ts` tidak disentuh.
4. Pengamat dan pendengar global harus didaftarkan lewat `saatLepas` (`src/ui/lepas.ts`) supaya halaman yang ditutup tidak tertahan di memori.
5. Selektor `> * + *` jangan dipakai: memaksa gaya seluruh halaman dihitung ulang. Pakai `> :where(:not(:first-child))`.
