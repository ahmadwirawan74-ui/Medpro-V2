# Audit Penyakit & Obat (MedPro 7.6.0)

Status: **SUDAH ADA** · **DIKERJAKAN** (upgrade ini) · **SEBAGIAN** · **BELUM**. Rincian berkas per putaran ada di `DISEASE-DRUG-UPGRADE-PROGRESS.md`.

## A. Penyakit
| # | Bagian spesifikasi | Status | Catatan |
|---|---|---|---|
| 3 | Halaman utama (pencarian, kartu organ berwarna, lanjutkan belajar, favorit) | DIKERJAKAN | Daftar ringkas; mode grid/tabel tersendiri belum |
| 4 | Smart search (nama, ICD, gejala, obat) | SUDAH ADA | Fuzzy/typo khusus belum diperluas |
| 5 | Filter lanjutan | SEBAGIAN | Sistem, kompetensi, status, SKD 2026; infeksi/akut-kronis/usia belum (data belum berlabel) |
| 6 | Detail penyakit (kepala ringkas, ICD, sistem, kompetensi, mode baca) | DIKERJAKAN | Tab datar gaya 5.13 termasuk Tata laksana |
| 7 | Ringkasan cepat | SUDAH ADA | "Intinya" + 4 kartu sekilas |
| 8 | Mode buku lengkap (bab, progres, ukuran huruf, catatan) | SUDAH ADA | Bab berwarna berikon (upgrade ini) |
| 9 | Patofisiologi interaktif | SUDAH ADA | Zoom/pan/langkah belum ditingkatkan |
| 10 | Clinical pathway | SEBAGIAN | "Alur klinis" dari data terkurasi; algoritme baru tidak dibuat dari teks bebas |
| 11 | Red flag center | DIKERJAKAN | Kotak tanda bahaya di Ringkasan, Alur klinis, dan kini di atas Tata laksana |
| 12 | Perbandingan penyakit | DIKERJAKAN | 2–4 penyakit, hanya perbedaan, urutkan, Markdown, PDF, simpan |
| 13 | Diagnosis banding | SUDAH ADA | Tabel DDx + tombol Bandingkan |
| 14 | Galeri gambar | SUDAH ADA | Hanya aset berlisensi; galeri baru tidak ditambah |
| 15 | Integrasi anatomi/radiologi/lab | SUDAH ADA | Tautan ke atlas & halaman terkait |
| 16 | Penjelajah tata laksana | DIKERJAKAN | Obat dalam materi: pratinjau, monografi, cek interaksi, kandidat resep (konfirmasi); peringatan "tidak otomatis untuk semua pasien" |
| 17 | Perjalanan penyakit & peta epidemiologi | BELUM | Butuh data waktu/epidemiologi bersumber |
| 18 | OSCE, high yield, kasus | SUDAH ADA | Poin & kasus, kuis, Pixel Clinic |
| 19 | Sistem pengetahuan pribadi | SUDAH ADA | Catatan, bookmark, flashcard, RemNote |

## B. Obat
| # | Bagian spesifikasi | Status | Catatan |
|---|---|---|---|
| 20 | Halaman utama obat | DIKERJAKAN | Alat cepat (Hitung dosis, Interaksi, Golongan, Bandingkan, Farmakokinetik, Formularium) |
| 21 | Smart drug search | SUDAH ADA | |
| 22 | Katalog visual sediaan | SEBAGIAN | Ikon ubin per sediaan; ilustrasi khusus softgel/patch/pen insulin belum |
| 23 | Monografi (kepala, tab, sekilas) | DIKERJAKAN | Gaya 5.13, tab berwarna |
| 24 | Penjelajah golongan | DIKERJAKAN | Kartu, Pohon, Peta (mindmap) |
| 25 | Mekanisme kerja | SEBAGIAN | 9 golongan: ACE-I, CCB (DHP & non-DHP), beta-blocker, PPI, OAINS, insulin, antihistamin H1, penisilin, sefalosporin |
| 26 | Kalkulator dosis terintegrasi | SUDAH ADA | Mesin `calcDrug`, tidak diduplikasi |
| 27 | Populasi khusus | SUDAH ADA | Kehamilan, menyusui, ginjal, hati, anak |
| 28 | Safety center | SUDAH ADA | High-alert, LASA, QT |
| 29 | Interaction checker + matriks | DIKERJAKAN | Matriks di halaman Interaksi |
| 30 | Perbandingan obat | DIKERJAKAN | 2–4 obat, Markdown, PDF; tidak menetapkan obat terbaik |
| 31 | Farmakokinetik | DIKERJAKAN | Simulasi pendidikan berlabel, parameter hipotetis |
| 32 | Persiapan & visual dosis | SEBAGIAN | Pengenceran IV & visual spuit sudah ada; pipet/gelas takar belum |
| 33 | Merek, generik, formularium | SUDAH ADA | Nama dagang → generik, Fornas |
| 34 | Jadwal & konseling | DIKERJAKAN | Jadwal & garis waktu di Resep; edukasi obat |
| 35 | Mode belajar farmakologi | SUDAH ADA | Kuis golongan/antidot/dosis, flashcard |

## C. Integrasi
Penyakit → Tata laksana → obat (pratinjau/monografi) → interaksi → kandidat draf resep (konfirmasi). Status halaman disimpan (`pageState`).

Dua alternatif desain (spesifikasi 41) tidak dibuat ulang karena arah visual sudah dipilih pemilik.
