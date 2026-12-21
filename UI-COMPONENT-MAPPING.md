# UI-COMPONENT-MAPPING — komponen 5.13.0 ↔ 7.7.0 ↔ 8.0 Classic Reborn

Kolom 8.0 menjelaskan apa yang sudah dibuat di cabang `classic-reborn` untuk pratinjau (A = Original Classic, B = Classic Reborn, C = Classic Reborn Plus).

| Komponen | 5.13.0 (berkas) | 7.7.0 (berkas) | 8.0 pratinjau |
|---|---|---|---|
| Sidebar | `src/ui/sidenav.ts` (dihapus di 7.x): kelompok datar, ikon Lucide dalam kotak warna, chip terakhir, kartu progres | `src/shell/sidebar.ts`: pohon 15 kategori bertingkat, ubin SVG, favorit seret, rail | `src/shell/sidebar-cr.ts` (baru): kelompok datar *Belajar · Klinik & obat · Pasien & jaga · Jelajah* + *Semua fitur*; A ikon Lucide, B ubin SVG di sidebar biru tua, C sidebar terang. Fitur 7.7 (favorit, terakhir, rail, sembunyi, mode) tetap |
| Bilah atas | di dalam halaman (`.mp-topbar`) | `src/shell/topbar.ts` (di luar wadah gulir) | 7.7 dipertahankan; offset sticky komponen 5.13 disetel ke 0 (`--mp-tb: 0px`) |
| Kepala halaman | `src/ui/banner.ts` (dihapus): banner biru + maskot | `src/ui/art6.ts` `heroify()`: banner warna modul | A: banner biru 5.13 + maskot SVG `art.ts`; B: kartu putih ringkas + aksen warna modul; C: banner besar warna modul. Materi klasik tidak diberi banner tambahan |
| Ikon modul | Lucide + kotak warna; ikon *chubby* di beranda | `src/ui/tiles.ts` ubin SVG duotone | A Lucide, B/C ubin SVG (ID gradien unik dari tiles.ts) |
| Beranda | `src/pages/dashboard.ts` + `med-home.ts` (dihapus) | `src/home/engine.ts` widget 12 kolom | Preset tersembunyi `cr-a`, `cr-b`, `cr-c` di `src/home/presets.ts` (mesin widget, seret, ukuran, simpan tetap) |
| Katalog penyakit | `src/medis3.ts` satu kolom | `src/dz/ruang.ts` tiga panel | A/B: `src/dz/klasik.ts` (port renderer 5.13); C: ruang 7.7, daftar pindah ke bawah isi |
| Materi penyakit | `medis3.ts` + `med-ui.ts` (bilah alat, Lompat ke, INTINYA, 4 kartu inti, aksi, tab berikon) | `dz/ruang.ts` + `dz-book.ts` (5 mode, daftar isi kanan) | A: tampilan 5.13 apa adanya (`css8/modul/97-cr-a-materi.css`, 681 aturan 5.13 dicakup ke halaman materi); B: struktur 5.13 + gaya 7.7; C: ruang 7.7 + daftar isi seperti indeks buku |
| Kartu inti | `.mp-mx-glance` 4 kotak, dipotong 4 baris + "Ketuk untuk selengkapnya" | kartu mp5 tanpa potong | Dikembalikan; kisi dibetulkan agar 4 kartu mengisi satu baris |
| Penekanan baca | `b.mp-hl-num`, `mark.mp-hl-key/warn` berwarna | dinetralkan (`02-komponen.css:324`) | Warna 5.13 dikembalikan + pasangan gelap |
| Tata letak tiga panel | — | `src/ui/kit8.ts` `split()` (17 halaman) | Halaman beranda modul jadi satu kolom (`is-cr-land`); panel kanan disembunyikan bawaan di mode baca (kecuali C) |
| Komponen materi 5.13 lain | `.mp-ml-*`, `.mp-dzh-*`, `.mp-kj-*`, `.mp-ar-*` … | tidak bergaya | `css8/modul/96-cr-513.css` (182 aturan + 10 token, dicakup `.mp.mp8.mp-cr`) |
| Pusat tampilan | pengaturan tema | `src/shell/tampilan.ts` | Belum diubah (Fase 4: pilihan Polos dihapus, desain terpilih jadi bawaan) |
| Bottom nav HP | 5 tombol | `src/shell/bottomnav.ts` | Dipertahankan |

## Kelas akar

`.mp.mp8.mp-b` (tema B 7.7) + `mp-cr` + `mp-cr-a|b|c` (dari `settings.ui.cr`, `src/shell/prefs.ts`). Tanpa `cr`, tampilan 7.7 tidak berubah.
