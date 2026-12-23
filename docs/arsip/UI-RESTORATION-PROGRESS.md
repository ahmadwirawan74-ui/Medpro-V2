# UI-RESTORATION-PROGRESS — MedPro 8.0 Classic Reborn

Nama proyek pengembangan: **MedPro 8.0 — Classic Reborn**. Nomor versi resmi tetap 7.7.0 (belum diubah). Cabang lokal `classic-reborn` (dari `origin/main` 7.7.0). Belum ada commit, push, rilis, atau publikasi.

Label status: **Selesai** = di kode dan sudah dilihat hasil rendernya · **Sebagian** = ada di kode untuk pratinjau, belum untuk semua halaman · **Belum** = belum dikerjakan · **Menunggu** = bergantung pada pilihan desain.

| Fase | Isi | Status | Perkiraan |
|---|---|---|---|
| 1. Audit git & versi | Tag 5.13.0 (37eeb62), 6.0.0 salah tag (= 37eeb62), 7.3.0, 7.7.0; worktree terpisah; tanpa reset | Selesai | 100% |
| 1. Audit visual | 151 halaman 5.13 + 165 halaman 7.7 difoto (laptop & HP, terang) dengan metrik; 22 halaman kunci × 5 tampilan × 2 layar × 2 tema | Selesai | 100% |
| 2. Dokumen audit | UI-RESTORATION-AUDIT, UI-513-INVENTORY, UI-PAGE-COVERAGE, UI-73-REMOVAL-PLAN, UI-COMPONENT-MAPPING, DESIGN-SYSTEM (draf) | Selesai (draf DESIGN-SYSTEM) | 90% |
| 3. Pratinjau A/B/C | Lapisan varian `settings.ui.cr`, sidebar datar, kepala halaman, preset beranda, renderer penyakit 5.13 (`src/dz/klasik.ts`), CSS 5.13 terpindah, pratinjau interaktif | Selesai — menunggu pilihan | 100% |
| 4. Fondasi desain terpilih | Token tunggal, warna modul 8.0 terpusat, hapus Polos + migrasi, refaktor `!important` | Menunggu | 0% |
| 5. Modul inti | Beranda, Penyakit, Obat, Resep, PF, Kalkulator, Lab, EKG, Darurat | Sebagian (pratinjau 4 modul) | 15% |
| 6. Modul lain | 150+ halaman lain, modal, laci, formulir | Menunggu | 0% |
| 7. Penjelajah penyakit (35 fitur) | Audit fitur yang sudah ada di 7.7 vs spesifikasi | Belum | 0% |
| 8. QA | Mobile 360–430 px, lanskap, tablet, gelap, aksesibilitas, performa | Sebagian (baseline 165 halaman) | 10% |
| 9. Rilis | Build, ZIP plugin, dokumen akhir | Menunggu izin | 0% |

## Berkas yang berubah di cabang (belum di-commit)

Baru: `src/dz/klasik.ts`, `src/shell/sidebar-cr.ts`, `css8/modul/96-cr-513.css`, `css8/modul/97-cr-a-materi.css`, `css8/halaman/zz-zcr.css`, dokumen UI-*.md & DESIGN-SYSTEM.md.
Diubah: `src/shell/prefs.ts` (pilihan `cr`), `src/shell/sidebar.ts`, `src/ui/kit8.ts`, `src/ui/art6.ts`, `src/home/presets.ts`, `src/home/engine.ts`, `src/hub-view.ts`, `styles.css` (dibangun ulang).
Tidak disentuh: lisensi, autentikasi, token, database medis, struktur data pengguna.

## Catatan teknis

- Tanpa `cr`, tampilan 7.7 identik dengan rilis (aturan CSS baru dicakup `.mp-cr`/`.mp-cr-a`).
- `styles.css` 1.890 KB → 1.985 KB (+95 KB, terutama CSS materi 5.13 untuk desain A). Dirapikan di Fase 4.
- Skrip pembantu (di luar repo): `pages.mjs`, `capture_all.py`, `matrix.py`, `port_css.py`, `port_page.py`, `gendocs.py`.
