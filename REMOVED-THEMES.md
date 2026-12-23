# REMOVED-THEMES — tema dan desain yang dihapus

Tampilan MedPro sekarang satu: **5.13.0**, dengan mode terang, gelap, dan ikut Obsidian. Semua tampilan yang dibuat sesudahnya dikeluarkan dari kode, bukan hanya disembunyikan.

| Tampilan | Sejak | Yang dihapus dari kode |
|---|---|---|
| Tampilan 7.2–7.3 (“sistem desain MedPro 8”, belakangan bernama Polos) | 7.2.0 | Folder `css8/` (59 berkas gaya), sidebar pohon `src/shell/sidebar.ts`, bilah atas `topbar.ts`, navigasi bawah `bottomnav.ts`, palet `palette.ts`, ikon duotone `src/ui/icons.ts` |
| Colorful Clinical | 7.4.0 | Mesin pewarna `src/ui/vivify.ts`, ubin `src/ui/tiles.ts`, ilustrasi `src/ui/art6.ts`, `css8/04-tema-b.css`, `css8/halaman/*-b.css` |
| Halaman tiga panel | 7.2.0 | `src/dz/ruang.ts`, `src/obat/ruang.ts`, `src/pf/ruang.ts`, `src/rx/ruang.ts`; `src/kalk/ruang.ts` ditulis ulang menjadi satu tab di Kalkulator klinis 5.13 |
| Pratinjau Classic Reborn, Reborn Plus, desain A/B/C | 8.0.0 | `settings.ui.cr`, `src/shell/sidebar-cr.ts`, `src/dz/klasik.ts`, `src/ui/studio513.ts`, `css8/halaman/zz-zcr.css`, `css8/modul/96-cr-513.css`, `97-cr-a-materi.css`, preset beranda `cr-a/b/c` |
| Pratinjau desain lama | 7.2.0 | Folder `design-preview/` (A/B/C) |
| Warna aksen (8 warna) dan bentuk sudut | 7.2.0 | Pilihan di Pusat tampilan dan variabelnya |
| Ilustrasi WebP | 7.4.0 | `src/ui/v6/illustrations.ts` (asal gambar tidak jelas); diganti ilustrasi SVG buatan sendiri dari 5.13 |

## Yang tetap bisa diatur

Bukan tema, hanya preferensi di **Pusat tampilan**. Nilai bawaannya persis 5.13:

- Terang, gelap, atau ikut Obsidian. Di mode gelap ada sakelar **Latar hitam pekat** untuk layar AMOLED: palet gelap 5.13 yang sama, hanya latarnya hitam.
- Ukuran huruf (terpisah untuk layar lebar dan HP), jenis huruf, kepadatan, gerak, kontras tinggi, lebar sidebar, navigasi bawah HP, pintasan papan ketik, mode privasi.

## Data pengguna lama

- Tema lama apa pun dipetakan ke terang atau gelap yang setara (`normTheme` di `src/theme.ts`). Pilihan gelap tetap gelap.
- Warna aksen, bentuk sudut, kepadatan, dan navigasi bawah bawaan 7.x dipindahkan ke nilai 5.13. Nilai lamanya disimpan di `settings.ui.lama`, tidak dibuang.
- Ukuran huruf, kepadatan yang dipilih sendiri, pintasan, dan navigasi bawah pilihan pribadi tetap dipakai.
- Susunan widget beranda 7.x tetap tersimpan dan dipakai oleh bagian **Ruang kerja saya**.
