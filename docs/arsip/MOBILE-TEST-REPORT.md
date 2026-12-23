# MOBILE-TEST-REPORT — MedPro 8.0 Classic Reborn (tahap pratinjau)

Diuji 21 Desember 2026 di harness Chromium, viewport **390×844** (terang & gelap), 22 halaman kunci × 5 tampilan (5.13, 7.7, A, B, C). Bukan perangkat Android asli.

| Pemeriksaan | Hasil |
|---|---|
| Galat konsol / galat halaman | 0 di semua tampilan dan halaman |
| Overflow horizontal di wadah gulir utama | 0 halaman (diukur `scrollWidth − clientWidth` wadah gulir) |
| Navigasi bawah (Beranda · Cari · + · Favorit · Menu) | Tampil di A/B/C; tidak menutupi isi terakhir |
| Banner tambahan di materi penyakit HP | Diperbaiki (sebelumnya muncul banner "Penyakit" di atas materi A/B) |
| Sapaan beranda B | Diperbaiki (teks dan tombol sempit karena ruang maskot) |
| Bilah alat materi A/B di HP | Ikon saja, sticky di atas; chip "Lompat ke" bisa digeser |

## Belum diuji (setelah desain dipilih)

360×800, 412×915, 430×932, lanskap, tablet, split view; ukuran target sentuh per tombol (target ±44 px); papan ketik layar; WebView Android asli di Obsidian.
