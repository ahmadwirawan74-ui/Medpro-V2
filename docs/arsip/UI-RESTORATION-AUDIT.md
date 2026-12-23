# UI-RESTORATION-AUDIT — MedPro 8.0 Classic Reborn

Tanggal audit: 21 Desember 2026 · cabang kerja `classic-reborn` (dibuat dari `origin/main` = 7.7.0, commit efa2fad). Nomor versi resmi **tidak diubah**, tidak ada push atau rilis.

## 1. Sejarah git yang diperiksa

| Hal | Temuan |
|---|---|
| Cabang | `main`, `v7` (lokal), `origin/main`. Cabang `dashboard-widget` **tidak ada** di remote; isinya sudah tergabung ke `main` (7.7.0). |
| Tag | 2.2.0 … 5.13.0, 6.0.0, 6.1.0, 6.5.0, 7.0.0, 7.3.0, 7.7.0 |
| 5.13.0 | Ditemukan: tag `5.13.0` → commit **37eeb62** (manifest `5.13.0`). Dijalankan apa adanya dari worktree terpisah. |
| 6.0.0 | Tag `6.0.0` menunjuk commit yang **sama** dengan 5.13.0 (37eeb62) — salah tag. Kode 6.0 ada di commit 6.1.0 (df88d07). |
| 7.3.0 | Tag `7.3.0` → merge 968e285 (berisi PR #1 `desain-8`, commit dc8ee35 & b041cd2). Tampilan polos 7.3 masih bisa diaktifkan di 7.7 lewat gaya dashboard **"Polos (gaya 7.3)"** (`home7.st.skin = "x"`). |
| 7.7.0 | `origin/main` HEAD efa2fad. 165 halaman, CSS baru di `css8/` (742 KB sumber, `styles.css` 1,89 MB), shell baru `src/shell/*`. |
| Perubahan 5.13 → 7.7 | 182 berkas `src` berubah (+17.257/−4.246 baris); `css/` (71 berkas) diganti `css8/` (51 berkas); dihapus: `src/ui/sidenav.ts`, `src/ui/banner.ts`, `src/med-home.ts`, `src/home-spaces.ts`, `src/f-kalk.ts`; renderer Penyakit 5.13 (683 baris di `medis3.ts`) diganti `src/dz/ruang.ts` (tiga panel). |

Cara kerja: `git worktree add --detach /home/claude/mp513 5.13.0` dan `git worktree add -b classic-reborn /home/claude/mp8 origin/main` — direktori kerja lama tidak disentuh, tanpa `reset --hard`.

## 2. Metode visual forensik

- Kedua versi dibangun dari sumbernya masing-masing (`bash build-css.sh` + esbuild) dan dijalankan di Chromium dengan **Obsidian tiruan** (harness), lisensi disimulasikan aktif, data uji kosong yang sama.
- **Semua halaman** difoto: 165 (7.7) dan 151 (5.13) pada 1440×900 dan 390×844, tema terang → `all77/`, `all513/`. Metrik per halaman: waktu render (navigasi → 2 frame), jumlah simpul DOM, galat konsol, elemen melewati tepi kanan HP.
- **22 halaman kunci** difoto dalam matriks: 5.13 · 7.7 · Desain A · B · C × desktop 1440×900 & HP 390×844 × terang & gelap → pratinjau interaktif.
- Keterbatasan: bukan Obsidian asli (Electron/Android), tanpa WebGL GPU (Anatomi 3D memakai SwiftShader), tanpa jaringan (peta & paket unduhan tidak dimuat penuh).

## 3. Hasil pengukuran (median, harness)

| Ukuran | 5.13.0 | 7.7.0 |
|---|---|---|
| Halaman terdaftar | 151 | 165 |
| Waktu render halaman, desktop | 54 ms | 201 ms |
| Waktu render halaman, HP | 53 ms | 76 ms |
| Simpul DOM per halaman, desktop | 955 | 1.655 |
| Halaman dengan galat konsol | 0 | 0 |
| `styles.css` | 1,92 MB | 1,89 MB |

## 4. Perbandingan halaman kunci (penilaian manual dari tangkapan layar)

| Modul | ID | File sumber 7.7 | Tampilan 5.13.0 | Tampilan 7.7.0 | Masalah | Dikembalikan | Dipertahankan | Rencana | Implementasi | Pengujian |
|---|---|---|---|---|---|---|---|---|---|---|
| Sidebar | — | src/shell/sidebar.ts | Biru tua, 3 kelompok datar, ikon Lucide dalam kotak warna, chip *Terakhir dibuka*, kartu progres | Biru tua, 15 kategori dengan sub-bagian bertingkat (contoh *Penyakit & diagnosis* berisi 8 anak) | Menu bertingkat panjang, sulit dipindai | Kelompok datar 5.13 + *Semua fitur* | Favorit seret, rail, sembunyi, mode Belajar/Klinis, saring menu, progres | `src/shell/sidebar-cr.ts` | Sebagian (pratinjau) | Render A/B/C lulus |
| Bilah atas | — | src/shell/topbar.ts | Kembali/maju, remah roti, kapsul cari, Pasien aktif | Sama + tombol tambahan | Sedikit lebih padat | Proporsi 5.13 | Palet Ctrl K, riwayat, tab | Fase 4 | Gaya varian | Render lulus |
| Beranda | `med` | src/home/engine.ts | Banner sapaan + Pomodoro + 10 ikon chubby + peta | Banner + jelajah tubuh + ubin + widget | Ilustrasi organ WebP (asal tidak jelas), banyak kotak serupa | Susunan 5.13 (A), ringkas (B), jelajah organ (C) | Mesin widget, preset, seret, ukuran | Preset `cr-a/b/c` | Sebagian (pratinjau) | Render lulus |
| Penyakit | `medpenyakit` | src/dz/ruang.ts | Katalog satu kolom + Bagian klinis + Arena | Tiga panel: daftar kiri · kartu sistem · konteks | Tiga panel permanen, kartu besar | A/B: renderer 5.13 (`src/dz/klasik.ts`); C: ruang bergaya buku | Lima mode, koleksi, sorotan, ruang klinis | Fase 5 | Sebagian (pratinjau) | Render lulus |
| Detail penyakit | (deep link) | src/dz/ruang.ts | Bilah alat, kicker, SKDI/SKD, INTINYA, 4 kartu inti, aksi berwarna | Header mp5 + panel daftar & daftar isi permanen | Ruang baca sempit (3 panel) | Satu kolom (A/B), indeks buku (C) | Mode baca, catatan, SOAP, bandingkan | Fase 5/7 | Sebagian (pratinjau) | Render lulus |
| Obat | `medobat` | src/obat/ruang.ts | Banner + chip alat + tip + Arena | Daftar kiri + banner + kelompok terapi | Daftar terpisah dari isi | Satu kolom: daftar di bawah isi | Monografi, filter, bandingkan | Fase 5 | Sebagian (pratinjau) | Render lulus |
| Resep | `medresep` | src/rx/ruang.ts | Banner + tab + formulir + kertas resep | Daftar obat kiri · editor · pratinjau | Tiga panel permanen | Editor + kertas (dua panel), daftar lewat tombol | Cek keamanan, templat, riwayat, PDF | Fase 5 | Sebagian (pratinjau) | Render lulus |
| PF, Kalkulator klinis/dosis, Lab, EKG, Darurat, Flashcard, Kuis, Pomodoro, GeoHealth, CPPT, Anatomi, Pengaturan | lihat UI-PAGE-COVERAGE.md | — | Banner biru + kartu | Banner warna modul + panel | Bervariasi | Kepala, kartu, tab, warna 5.13 lewat lapisan varian | Semua fungsi 7.7 | Fase 5–6 | Menunggu pilihan desain | Render lulus (pratinjau) |

## 5. Akar masalah "polos, monoton, membingungkan"

1. **Struktur 7.3 masih hidup** walau warnanya sudah diganti di 7.4–7.7: `split()` tiga panel (`src/ui/kit8.ts`) dipakai 17 halaman; sidebar pohon kategori; tab bertumpuk di detail penyakit.
2. **Pewarnaan tempelan**: `vivify.ts` mewarnai elemen dari kata kunci teks (MutationObserver), `heroify()` mengubah kepala halaman setelah digambar — warnanya ada tetapi hierarki 5.13 hilang.
3. **Pilihan "Polos (gaya 7.3)"** masih tersedia dan mematikan seluruh tema B.
4. **Ilustrasi WebP** `src/ui/v6/illustrations.ts` (4 gambar organ, asal-usul tidak tercatat) masih dipakai `src/home/widgets.ts` & `src/license-ui.ts`.

## 6. Keputusan sementara (menunggu pilihan desain)

- Basis tetap 7.7.0; desain & pola interaksi diambil dari 5.13.0; tidak ada penggantian repositori.
- Tiga desain dibuat sebagai lapisan pratinjau (`settings.ui.cr` = a/b/c, kelas `mp-cr-*`), memakai renderer produksi. Tampilan bawaan pengguna tidak berubah sampai desain dipilih.
- Setelah dipilih: Fase 4–8 (lihat `NEXT-STEPS.md`).
