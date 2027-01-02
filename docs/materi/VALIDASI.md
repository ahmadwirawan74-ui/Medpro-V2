# Validasi materi 12.3.0

Dijalankan 2 Januari 2027 pada kode ini, di Linux tanpa kartu grafis.

| Pemeriksaan | Hasil |
|---|---|
| `tsc -noEmit` dan build produksi | Lulus. `main.js` 13,00 MB (12.2.0: 11,8 MB) |
| 23 rangkaian uji di `package.json` (`test:*`) | Semua lulus |
| `npm run validate` | 0 galat, 0 peringatan |
| `npm run audit:materi` | 0 galat: tidak ada tautan rusak, id ganda, butir ganda, atau sumber tak dikenal. 0 catatan, 9 pasang butir mirip |
| `test:isi` | 20 uji: 6.817 tambahan menemukan tempatnya dan semuanya punya sumber, 592 isian umum menunjuk materi yang ada, dan tidak ada obat atau penyakit dengan bidang wajib yang kosong |
| Semua halaman materi | 1.310 halaman (870 penyakit, 397 obat, 43 panduan) di tiga tampilan (HP 390 px terang dan gelap, laptop 1366 px): 0 galat skrip, 0 isi melebar |
| Pencarian | Sepuluh kata kunci materi baru menemukan halamannya |
| Interaksi | 30 pasangan obat baru dicoba; 28 memberi peringatan interaksi, 1 peringatan duplikasi golongan, 1 tanpa peringatan (febuksostat dan teofilin, karena tidak ada di BNF 85) |
| Berkas lisensi | `src/license.ts` dan `src/license-config.ts` sama persis dengan 12.2.0 |

## Uji yang disesuaikan

Satu uji di `scripts/test-studio-mesin.mjs` memakai contoh "Agonis dopamin: kabergolin" dengan anggapan kabergolin belum ada di database. Contohnya diganti bromokriptin, dan ditambah pemeriksaan bahwa kabergolin kini ditautkan ke obat kabergolin.

Data `src/anatomi/kaitan-data.ts` dibuat ulang oleh alatnya karena daftar penyakit bertambah.

## Yang belum diuji

- Obsidian asli, HP Android atau iPhone asli, Windows, dan macOS. Ukuran HP hanya diuji dengan jendela yang dikecilkan.
- Kecepatan membuka plugin setelah `main.js` bertambah sekitar 1,2 MB.
- Ketepatan klinis oleh dokter atau apoteker.

## Mengulang

```sh
npm ci
npm run validate
npm run test:isi
npm run audit:materi
npm run audit:materi -- --rinci   # daftar catatan dan butir mirip
npm run audit:materi -- --tulis   # perbarui CAKUPAN.md
```
