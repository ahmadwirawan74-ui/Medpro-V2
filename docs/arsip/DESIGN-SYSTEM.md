# DESIGN-SYSTEM — MedPro 8.0 Classic Reborn (draf pratinjau)

Status: **draf.** Tiga arah desain dibuat sebagai lapisan pratinjau di atas tema B 7.7. Setelah satu desain dipilih, lapisannya dirapikan menjadi sistem desain tunggal (tanpa `!important` berlebih) dan dokumen ini diperbarui.

## Fondasi bersama (dari tema B 7.7 dan spesifikasi 8.0)

| Token | Terang | Gelap |
|---|---|---|
| `--b-bg` | #f4f6fd | #0f1320 |
| `--b-card` | #ffffff | #171c2c |
| `--b-ink` | #1f2937 | #e5e7eb |
| `--b-mut` | #78716c | #a8a29e |
| `--mp-surface` | #ffffff | #151b25 |
| `--mp-sunken` | #f0f4f9 | — |
| `--mp-line` | #e2e8f0 | #2a3545 |
| `--mp-text` | #172033 | #f1f5f9 |
| `--mp-text-2` | #526078 | #a2aec0 |
| `--mp-acc` | #2563eb | — |

Huruf: MedPro Poppins (judul) + MedPro Inter (isi) — sama di 5.13 dan 7.7. Gerak: 100–220 ms, `cubic-bezier(.2,.8,.2,1)`, dimatikan saat `prefers-reduced-motion`. Mode gelap: navy, tanpa filter invert pada gambar klinis.

## Tiga arah

| | A · Original Classic 5.13 | B · Classic Reborn | C · Classic Reborn Plus |
|---|---|---|---|
| Sidebar | Biru tua #1d2e75 → #14235d → #0f1b4d, ikon Lucide dalam kotak warna modul, item aktif gradien biru #3b82f6 → #2f6cf0 | Biru tua sama, ubin SVG berwarna 24 px, titik warna kelompok | Terang (putih → #f1f4ff, tinta #1f2a44), ubin 30 px, item aktif diwarnai warna modul + garis kiri; gelap #171d30 → #131a2b |
| Kepala halaman | Banner biru seragam (#2457e6 → #3b82f6 → #5b8cff), radius 22, maskot SVG 5.x | Kartu putih ringkas + garis aksen 4 px warna modul + ubin 84 px | Banner besar warna modul (min 196 px, radius 30, ilustrasi 190 px) |
| Beranda | Preset `cr-a`: akses cepat penuh, Pomodoro, lanjutkan, hari ini, peta | Preset `cr-b`: padat — akses cepat, lanjutkan, ulangan, target, Pomodoro, kalender, penyakit/obat hari ini | Preset `cr-c`: jelajah tubuh + akses cepat, progres, kasus, atlas, peta |
| Materi penyakit | Renderer 5.13 + CSS 5.13 apa adanya | Renderer 5.13 + komponen 7.7 | Ruang 7.7 (5 mode) + daftar isi seperti indeks buku |
| Kepadatan | Sedang (5.13) | Padat | Lega |

## Warna modul

Saat ini pratinjau memakai pemetaan warna modul 7.7 (`src/shell/modul.ts` `ID`) dan warna glif ubin (`src/ui/tiles.ts`). Pemetaan spesifikasi 8.0 **belum diterapkan**; perbedaannya:

| Modul | Spesifikasi 8.0 | 7.7 sekarang (aksen) | Ubin sekarang |
|---|---|---|---|
| Resep | violet/purple | teal | teal |
| Anatomi | rose/pink | violet | merah |
| Lab | cyan/indigo | amber | sian |
| EKG | rose/red | rose | zamrud |
| Interaksi obat | orange/amber | teal | amber |
| Antidot | purple/violet | red | zamrud |
| Farmakologi | indigo/purple | emerald | — |
| Obat | emerald/teal | emerald | biru |
| Kuis | amber/orange | violet | ungu |
| Pomodoro | coral/orange | rose | merah |
| GeoHealth | emerald/teal | green | zamrud |
| Rehab | lime/emerald | turq | batu |
| Kalkulator klinis | blue/indigo | blue | ungu |
| Pixel Clinic, OSCE, SBAR | purple/indigo, teal/blue, indigo/blue | warna lama `PAGES` | lime (Pixel) |

Fase 4: satu tabel `halaman → [warna aksen, pasangan gradien ubin]` di `src/shell/modul.ts`, dibaca `modColor()` dan `tile()` sehingga aksen, banner, dan ubin selalu sama.

## Ikon & ilustrasi

Ubin SVG buatan sendiri (`src/ui/tiles.ts`, ID gradien unik per pemasangan), ikon Lucide (A), maskot SVG 5.x (`src/ui/art.ts`), ilustrasi 6.x (`src/ui/art6.ts`). WebP `src/ui/v6/illustrations.ts` tidak dipakai.
