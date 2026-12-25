# Audit gambar latihan

Dibuat otomatis oleh `scripts/audit-gambar.mjs` setiap kali plugin dibangun. Angka dihitung dari isi paket, bukan ditulis tangan. Ikon umum tidak dihitung sebagai gambar latihan.

## Cakupan

| Jenis gambar | Latihan | Bagian |
|---|---:|---:|
| Animasi 3D | 914 | 71,1% |
| Dua pose (awal dan puncak) | 239 | 18,6% |
| Satu pose | 132 | 10,3% |
| Diagram anatomi | 1 | 0,1% |
| Belum ada gambar | 0 | 0% |
| **Jumlah latihan** | **1.286** | 100% |

Dari 914 latihan beranimasi, 841 memakai animasi GitHub apa adanya dan 73 memakai tubuh GitHub yang sama dengan urutan gerak susunan MedPro. 773 animasi berbeda dipakai. Pewarnaan otot pada 47 animasi sumber dibetulkan oleh MedPro karena menunjuk otot yang keliru (daftar di `src/rehab/gerak/paket.ts`).

| Sumber gambar | Latihan |
|---|---:|
| Exercise Markup Language / 3D Human Exercise Model (GitHub, Agrim) | 841 |
| RepDB (repdb.co) | 371 |
| Tubuh: 3D Human Exercise Model (GitHub, Agrim). Gerak disusun MedPro | 73 |
| Z-Anatomy dan BodyParts3D | 1 |

| Petunjuk langkah | Latihan |
|---|---:|
| Ditulis MedPro dalam bahasa Indonesia | 500 |
| Terjemahan petunjuk animasi | 786 |
| Hanya panduan umum pola gerak | 0 |

## Pemeriksaan berkas

| Pemeriksaan | Hasil |
|---|---:|
| Gambar pose diperiksa | 1.231 |
| Gambar rusak | 0 |
| Animasi hilang | 0 |
| Animasi dengan data atau posisi sendi tidak wajar | 0 |
| Animasi dengan sendi lebih dari 8 cm di bawah lantai | 0 |
| Kelompok gambar kembar | 18 |
| Latihan program yang tidak ditemukan atau tanpa gambar | 0 |

Ukuran gambar: 384×384 (1.231).

## Gambar rusak

Berkas yang tidak terbaca sebagai WebP utuh.

Tidak ada.

## Animasi bermasalah

Klip yang hilang, datanya tidak lengkap, atau posisinya tidak wajar.

Tidak ada.

## Sendi di bawah lantai

Latihan yang memang turun lebih rendah dari lantai acuan, misalnya di antara dua alas. Perlu dilihat satu per satu.

Tidak ada.

## Gambar kembar

Berkas yang isinya sama persis dan dipakai lebih dari satu latihan di sumbernya (RepDB). Gambarnya benar untuk gerakan dasarnya, tetapi tidak memperlihatkan bedanya.

- barbell-curl, cheat-curl
- bench-press, paused-bench-press, spoto-press
- bird-dog, bird-dog-hold
- clamshells, clamshells-hold
- crab-dips, reverse-tabletop-hold
- dead-bug, dead-bug-hold
- deadlift, pause-deadlift
- ez-bar-romanian-deadlift, romanian-deadlift
- glute-bridge, glute-bridge-hold
- glute-kickback, glute-kickback-hold
- incline-bench-press, paused-incline-bench-press
- machine-calf-raise, standing-calf-raise
- ohp, paused-ohp
- pause-squat, squat
- side-lying-hip-abduction, side-lying-hip-abduction-hold
- side-lying-hip-adduction, side-lying-hip-adduction-hold
- side-plank-leg-lift, side-plank-leg-lift-hold
- single-leg-glute-bridge, single-leg-glute-bridge-hold

## Petunjuk belum khusus

Latihan yang baru memakai panduan umum pola gerak.

Tidak ada.

## Otot utama berbeda antar sumber

Tidak satu pun otot utama di pustaka muncul di animasi. MedPro menampilkan otot dari animasi supaya warna dan tulisannya sama.

- mk-band-internal-rotation-endurance-test: pustaka Bahu depan, Bahu samping, Bahu belakang; animasi Rotator cuff

## Alat berbeda antar sumber

Alat di data pustaka tidak tampak di animasinya.

- sumo-squat: pustaka menyebut barbell, animasinya memakai dumbbell

## Latihan tanpa catatan otot

Sumber tidak mencatat ototnya.

- kegel
- wajah
- lib:savasana

## Nama ganda di pustaka

Nama yang sama pada dua sumber (RepDB dan MoveKit).

Tidak ada.

## Kategori tidak dikenal

Kategori yang belum punya nama Indonesia.

Tidak ada.
