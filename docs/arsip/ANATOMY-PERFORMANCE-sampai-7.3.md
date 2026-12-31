# Kinerja Atlas 3D — Hasil Pengukuran

**Batasan penting:** semua angka diukur di sandbox tanpa GPU (Chromium + SwiftShader, renderer perangkat lunak di 2 inti CPU). Waktu frame di sini **tidak mewakili** GPU laptop/HP sungguhan dan tidak dilaporkan sebagai FPS. Pengukuran di perangkat nyata (desktop iGPU, HP kelas menengah) **belum dilakukan** — tidak ada klaim target FPS tercapai.

## Diukur (laki-laki ringan, 1440×900, tampilan awal)

| Metrik | Nilai |
|---|---|
| Lapisan tampil awal | Tulang, Pembuluh, Organ |
| Draw call per frame | 3 (satu mesh gabungan per lapisan) |
| Segitiga per frame | 580.772 |
| Geometri / tekstur di GPU | 4 / 2 |
| Kanvas | 757×677 px, pixel ratio 1 |
| Halaman siap (harness) | ±3,0 s |
| AO selesai: tulang & pembuluh / organ | 4,3 s / 7,8 s setelah model tampil (renderer perangkat lunak; bertahap 10 ms per langkah, antarmuka tetap responsif) |
| Hasil AO jalur float32 vs half-float | identik (rerata tulang 0,498; pembuluh 0,752; organ 0,418) |
| Ukuran `main.js` produksi | 25.342 KB (7.2.0: 25.302 KB; +40 KB) |
| Ukuran `styles.css` | 1.704 KB |

## Mekanisme hemat daya (ada di kode, perilaku diperiksa)

- **Gambar sesuai kebutuhan:** frame hanya digambar bila kamera/objek berubah (`dirty`).
- **Berhenti saat tersembunyi (baru 7.3):** tidak menggambar saat dokumen tersembunyi atau kanvas tidak tampil (tab Obsidian lain di depan). Loop berhenti total saat kanvas dilepas.
- **AO dipanggang sekali** per lapisan dan disimpan di memori untuk sesi itu; preset "Hemat daya" mematikan AO dan peta lingkungan.
- **HP:** AO 32 arah pada peta 512 px (desktop 48 arah, 1024 px).

## Belum dikerjakan

- Pilihan kualitas Battery Saver/Low/Balanced/High/Ultra/Auto (yang ada: Ringan/HD + preset cahaya "Hemat daya").
- Benchmark FPS di perangkat nyata, pengukuran memori GPU, penyimpanan AO ke disk.
- Pembuangan 11–12 ribu segitiga degenerat di aset.
