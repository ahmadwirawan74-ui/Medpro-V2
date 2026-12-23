# Sistem desain 5.13

- Ke-71 berkas gaya 5.13.0 di `css/` dipakai tanpa diubah. Tambahan 9.0 ada di `css/enhanced/` dan hanya memakai awalan `.mp[data-mp-theme]`.
- Token: `--ds-primary`, `--ds-surface`, `--ds-sunken`, `--ds-border`, `--ds-text`, `--ds-text-2`, `--ds-text-3`, `--ds-display`, `--ds-shadow-xs`.
- Komponen bersama: `src/f9/dasar.ts` (isian, pilihan, panel, chip, laci, popover, geseran, lensa) dan `src/f9/simpul.ts` (papan simpul untuk protokol, peta pikiran, semesta, mekanisme, dan rakit simulasi).
- Gerak 100–220 ms dengan `cubic-bezier(.2,.8,.2,1)`, dan berhenti bila perangkat meminta gerak dikurangi.
- Kontras teks isi diperiksa otomatis, batas 4,3:1 untuk teks biasa dan 3:1 untuk teks besar.
- Lebar mengikuti panel Obsidian lewat container query, sehingga panel terbelah tetap rapi.
