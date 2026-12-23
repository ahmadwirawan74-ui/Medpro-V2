# Progres upgrade modul Penyakit — MedPro 7.7.0

Lanjutan dari DISEASE-DRUG-UPGRADE-PROGRESS.md (7.4–7.6). Rincian per bagian spesifikasi ada di DISEASE-AUDIT.md.

## Selesai di 7.7.0

| Fitur | Berkas | Cara mencoba |
|---|---|---|
| **Ruang klinis.** Checklist 4 status per butir, tersimpan per penyakit, dengan ringkasan jumlah positif, negatif, belum diperiksa, dan tidak dapat dinilai. | `src/dz/klinis.ts` | Penyakit › tab Ruang klinis |
| **Draf SOAP**, ditinjau dulu lalu dikirim ke CPPT. | `src/dz/klinis.ts` | Ruang klinis › Buat draf SOAP |
| **Kalkulator terkait** (20 aturan) | `src/dz/kalk-map.ts` | Ruang klinis atau Tata laksana |
| **Peta pengetahuan** dan ekspor ke Canvas | `src/dz/klinis.ts` | tab Peta pengetahuan |
| **Sorotan & catatan** (5 warna), bilah seleksi teks | `src/dz/sorot.ts` | Materi lengkap › pilih teks |
| **Koleksi pribadi** | `src/dz/koleksi.ts` | chip Koleksi di header penyakit; panel Koleksi saya di beranda penyakit |
| **Penyakit & kasus hari ini** | `src/dz/koleksi.ts` | Beranda penyakit (HP: tombol topi toga) |
| **Tabel penyakit**, bisa diurutkan dan disaring | `src/dz/koleksi.ts` | Beranda penyakit › Tabel penyakit |
| **Pencarian toleran salah ketik** dan label "bukan diagnosis" | `src/dz/cari.ts`, `src/dz/ruang.ts` | ketik mis. "pnemonia" |
| **Riwayat pencarian** | `src/dz/ruang.ts` | klik kolom cari yang kosong |
| **Posisi gulir per tab** | `src/dz/ruang.ts` | pindah tab lalu kembali |
| **Header penyakit ringkas di HP; tabel jadi kartu di HP** | `css8/halaman/studio513.css` | layar ≤ 560 px |
| **Teks materi bisa dipilih.** Obsidian mematikan seleksi di seluruh aplikasi. | `css8/halaman/studio513.css` | Materi lengkap |
| **Uji otomatis baru:** `npm run test:penyakit` | `scripts/test-penyakit.mjs` | 2.482 pemeriksaan |

## Data pengguna baru (lokal, di data plugin)
| Kunci | Isi |
|---|---|
| `dzWs` | status checklist per penyakit (bukan rekam medis; tanpa identitas pasien) |
| `dzGraph` | kategori peta yang disembunyikan |
| `dzColl` | koleksi pribadi (nama + daftar id penyakit) |
| `dzTable` | urutan/saringan tabel |
| `dzHl` | sorotan: id penyakit, id bab, teks, konteks pendek, warna, catatan, waktu |
| `dzQHist` | 8 kata kunci pencarian terakhir |

Tidak ada migrasi yang menghapus data lama. Favorit, riwayat, status dipelajari, penanda bab, dan catatan tetap dipakai apa adanya.

## Belum / tidak dibuat
Lihat "Daftar keterbatasan" di PANDUAN-PENGGUNAAN.md dan tabel di DISEASE-AUDIT.md.
