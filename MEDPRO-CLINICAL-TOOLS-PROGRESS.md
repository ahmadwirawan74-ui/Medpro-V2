# MedPro 7.2 — kemajuan 14 alat klinis

Status: `BELUM` · `RANCANG` · `JALAN` · `UJI` · `SELESAI`. Kolom telaah medis tetap `BELUM` sampai ditinjau klinisi manusia.
Pembaruan terakhir: 2026-12-20.

| # | Fitur | Halaman | Implementasi | UI | Integrasi | Uji otomatis | Rujukan | Telaah medis |
|---|---|---|---|---|---|---|---|---|
| F01 | Pengenceran obat IV & kompatibilitas | `mencer` | SELESAI | SELESAI | SELESAI | SELESAI | sebagian (label FDA) | BELUM |
| F02 | Monitoring cairan & urine | `mbalans` | SELESAI | SELESAI | SELESAI | SELESAI | sebagian | BELUM |
| F03 | Studio elektrolit & osmolaritas | `melektrolit` | SELESAI | SELESAI | SELESAI | SELESAI | sebagian | BELUM |
| F04 | Simulator ventilator (pendidikan) | `mventsim` | SELESAI | SELESAI | SELESAI | SELESAI | sebagian | BELUM |
| F05 | Hemodinamik & syok | `mhemo` | SELESAI | SELESAI | SELESAI | SEBAGIAN | sebagian | BELUM |
| F06 | Transfusi darah | `mtransfusi` | SELESAI | SELESAI | SELESAI | SEBAGIAN | sebagian | BELUM |
| F07 | Gawat darurat anak | `mpedgawat` | SELESAI | SELESAI | SELESAI | SELESAI | sebagian | BELUM |
| F08 | Timer klinis banyak pasien | `mtimer` | SELESAI | SELESAI | SELESAI | SELESAI | – | BELUM |
| F09 | Peta & pemantauan luka | `mluka` | SELESAI | SELESAI | SELESAI | BELUM | BELUM | BELUM |
| F10 | Kaliper EKG | `mkaliper` | SELESAI | SELESAI | SELESAI | SEBAGIAN | BELUM | BELUM |
| F11 | Pemeriksaan neurologis | `mpfneuro` | SELESAI | SELESAI | SELESAI | BELUM | BELUM | BELUM |
| F12 | Laboratorium auskultasi | `mauskultasi` | SELESAI | SELESAI | SELESAI | BELUM | BELUM | BELUM |
| F13 | Laporan klinis (17 format) | `mlapor` | SELESAI | SELESAI | SELESAI | SELESAI | – | BELUM |
| F14 | Pola laboratorium | `mpolalab` | SELESAI | SELESAI | SELESAI | SEBAGIAN | BELUM | BELUM |
| — | Pusat Alat klinis | `mklinis` | BELUM | BELUM | BELUM | – | – | – |

## Berkas

- Mesin bersama: `src/ct/angka.ts`, `rumus.ts`, `rujukan.ts`, `simpan.ts`, `ui.ts`, `grafik.ts`, `alat.ts`, `sumber.ts`
- F01 `src/ct/encer-data.ts`, `inti-encer.ts`, `ilus-iv.ts`, `encer.ts`
- F02 `src/ct/inti-balans.ts`, `balans.ts`
- F03 `src/ct/inti-elektrolit.ts`, `elektrolit.ts`
- F08 `src/ct/inti-timer.ts`, `timer.ts`
- F13 `src/ct/inti-lapor.ts`, `lapor.ts`
- Gaya: `css8/halaman/alat.css`

## Hambatan

- Uji otomatis (`scripts/test-klinis.mjs`) belum ditulis; nilai pembanding harus dihitung terpisah dari implementasi.
- Sebagian rujukan masih berstatus "belum diverifikasi" (ditandai di antarmuka dan di MEDICAL-REFERENCES.md).
- Tidak ada Obsidian sungguhan di lingkungan kerja ini: pengujian memakai harness peramban.

## Berikutnya

F05, F06, F07 → F10, F11, F14 → F09, F12, F04 → Pusat Alat klinis, widget, perintah → uji otomatis & dokumen.
