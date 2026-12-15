# Data epidemiologi bawaan (Kemenkes) — sumber, pengolahan & batasan

Mulai MedPro 5.10, GeoHealth membawa data kesehatan resmi per provinsi sehingga peta langsung terisi tanpa impor.

## Sumber

**Profil Kesehatan Indonesia 2025** — Kementerian Kesehatan RI (terbit 1 September 2026).
PDF: https://setjen.kemkes.go.id/uploads/topics/profil-kesehatan-indonesia-2025-oudg5.pdf

Angka diambil dari **tabel lampiran per provinsi** (38 provinsi). Dokumen Profil Kesehatan adalah publikasi terbuka
Kemenkes. Tidak ada data per individu dan tidak ada data per kabupaten/kota.

| Topik | Tabel lampiran | Tahun | Indikator di peta |
|---|---|---|---|
| Tuberkulosis | 6.1 | 2025 | CNR per 100.000 (utama), kasus ditemukan, treatment coverage |
| Malaria | 6.29, 6.30, 6.31 | 2021–2025 (API), 2025 | API per 1.000 (ambang Kemenkes <0,1 · 0,1–1 · 1–5 · 5–50 · ≥50), kasus positif, % kab/kota eliminasi |
| HIV | 6.7 | 2025 | kasus HIV ditemukan (lingkaran), per 100.000 dihitung MedPro |
| Kusta | 6.16 | 2025 | NCDR per 100.000, kasus baru, % tipe MB (dihitung) |
| Pneumonia balita | 6.6 | 2025 | cakupan penemuan, kasus per 100.000 balita, kematian |
| Leptospirosis | 6.35 | 2023–2025 | kasus, kematian, CFR (hanya bila ≥10 kasus) — 21 provinsi yang melapor |
| Filariasis | 6.33 | 2025 | % kab/kota eliminasi, kab/kota endemis |
| Kematian ibu | 5.2 | 2023–2025 | jumlah kematian ibu (lingkaran) |
| Imunisasi dasar lengkap | 5.23 | 2025 | cakupan IDL |
| Puskesmas | 2.2 | 2021–2025 | jumlah, % rawat inap, rasio per 100.000 penduduk (2025) |
| Air minum layak · Sanitasi layak · Rumah layak huni | 7.3, 7.6, 7.10 (data BPS) | 2023–2025 | persentase rumah tangga |
| Demam berdarah dengue | SE Dirjen P2 2026 | 2025 | **hanya angka nasional** (161.752 kasus, IR 50,23/100.000, 673 kematian, CFR 0,42%) |

## Pengolahan (scripts/geo/)

1. Teks tabel lampiran disalin dari PDF ke `scripts/geo/kemenkes-raw/*.txt` (satu berkas per tabel).
2. `kemenkes_build.py` mencocokkan nama provinsi ke kode Kemendagri (11…96), membuang baris total, dan menulis
   `assets/geo/kemenkes.json` (±51 KB; dibundel terkompresi gzip+base64, diurai hanya saat peta dibuka).
3. **Validasi** (`kemenkes_check.py`): jumlah per provinsi dicocokkan dengan baris "Indonesia" di tabel yang sama;
   rate dihitung ulang dari pembilang & penyebut; kolom L+P = total; jumlah kab/kota eliminasi malaria dicocokkan dengan
   jumlah kab/kota Kepmendagri. Selisih yang tercatat (bukan galat ekstraksi):
   - Kematian ibu 2024–2025: jumlah 38 provinsi (4.115; 3.697) sedikit lebih kecil dari baris nasional (4.150; 3.737);
     2023 cocok persis (4.460). Angka per provinsi dipakai apa adanya; KPI nasional memakai baris nasional.
   - Leptospirosis 2025: jumlah provinsi 2.663 kasus / 268 kematian vs baris total 2.643 / 267 (baris total di PDF
     memakai font yang rusak; tiap baris provinsi konsisten secara internal).

## Batasan yang perlu diketahui

- **Batas Papua lama**: untuk 2021–2022 (malaria API, puskesmas) dan 2023 (tabel lingkungan BPS), angka Papua masih
  memakai 1 provinsi induk sebelum pemekaran — provinsi 91–96 tidak dipetakan pada tahun tersebut agar tidak salah tempel.
- **Pneumonia balita**: cakupan Papua Barat Daya tercatat 0,00 walau ada 386 kasus → dikeluarkan; Papua Tengah &
  Papua Pegunungan tidak melapor.
- **DBD per provinsi** hanya tersedia sebagai grafik di Profil 2025, bukan tabel angka — tidak diekstrak agar tidak
  menebak. Pengguna dapat mengimpor CSV sendiri.
- Hipertensi, diabetes, JKN, IPM, dan tempat tidur RS **tidak** dimasukkan (teks tabel rusak/semantik tidak pasti).
- Jumlah absolut (kasus, kematian ibu) ditampilkan sebagai lingkaran, bukan warna; rate dihitung MedPro diberi catatan
  "dihitung MedPro; penyebut …".
- Data bawaan dapat disembunyikan di **Kelola data → Bawaan: data epidemiologi resmi Kemenkes**.
