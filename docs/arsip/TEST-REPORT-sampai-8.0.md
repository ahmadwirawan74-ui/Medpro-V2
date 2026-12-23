# Laporan uji — MedPro 8.0 Classic Reborn (cabang `classic-reborn`, pratinjau desain)

Dijalankan 21 Desember 2026 di atas kode 7.7.0 + lapisan pratinjau A/B/C. Nomor versi tetap 7.7.0.

| Rangkaian | Perintah | Hasil |
|---|---|---|
| Pemeriksaan tipe | `npx tsc -noEmit` | Lulus |
| Build produksi | `npm run build` | Lulus (main.js 26,2 MB) |
| Gaya | `bash build-css.sh` | Lulus, tanpa peringatan; styles.css 1.985 KB |
| Validasi data | `npm run validate` | Tidak ada galat |
| Klinis | `npm run test:klinis` | 227 lulus, 0 gagal |
| Anatomi | `npm run test:anatomi` | 118 lulus, 0 gagal |
| Resep | `npm run test:resep` | 36 lulus, 0 gagal |
| Farmakokinetik | `npm run test:fk` | 13 lulus, 0 gagal |
| Penyakit | `npm run test:penyakit` | 2.482 lulus, 0 gagal |
| Pixel Clinic | `npm run test:pixel` | Lulus |
| Render | 22 halaman kunci × 5 tampilan × laptop/HP × terang/gelap di harness | Tanpa galat halaman (lihat UI-VISUAL-REGRESSION.md) |

Tidak ada uji yang dihapus atau dilewati.

---

# Laporan uji MedPro 7.7.0

| Rangkaian | Perintah | Hasil |
|---|---|---|
| Pemeriksaan tipe | `npx tsc -noEmit` | Lulus |
| Validasi data | `node scripts/validate-data.mjs` | Tidak ada galat |
| Klinis | `npm run test:klinis` | 227 lulus |
| Anatomi | `npm run test:anatomi` | 118 lulus |
| Resep | `npm run test:resep` | 36 lulus |
| Farmakokinetik | `npm run test:fk` | 13 lulus |
| **Penyakit (baru)** | `npm run test:penyakit` | 2.482 lulus |
| Pixel Clinic | `npm run test:pixel` | Lulus |
| Build | `npm run build` | Berhasil |
| Sapuan 165 halaman | harness, 1440×900 & 390×844 (mode HP) | 0 masalah |
| Mesin widget dasbor | harness `dops.mjs` | Berfungsi, tanpa galat konsol |

`test:penyakit` memeriksa:
- jumlah penyakit (≥ 815) dan id unik;
- setiap aturan kalkulator cocok dengan ≥ 1 penyakit (menemukan 1 aturan mati, sudah diperbaiki);
- kalkulator hanya dipilih dari daftar, tanpa duplikat, maksimal 6, dan kosong bila tidak cocok;
- jarak edit dan pencarian salah ketik ("pnemonia", "tuberkolosis", "diabtes", dll.);
- kueri acak tidak menghasilkan tebakan.

## Uji end-to-end fitur 7.7 (harness)

| Uji | Hasil |
|---|---|
| Ruang klinis: tandai positif/negatif/tidak dapat dinilai → draf SOAP | S/O hanya berisi butir yang ditandai; P = "[Rencana — belum dilakukan]" saja sebelum tombol sisip |
| Kirim SOAP ke CPPT | Pindah ke CPPT, kolom diagnosis kosong (dipilih dokter) |
| Kalkulator terkait, 20 aturan × penyakit contoh | 20/20 menampilkan kalkulator yang sesuai. Ditemukan dan diperbaiki: "Glasgow-Blatchford" salah muncul untuk stroke, MELD untuk hepatitis A akut, cairan luka bakar untuk DBD, aturan Alvarado/IPSS tanpa kalkulator. |
| Peta pengetahuan, 9 penyakit | 0 simpul bertumpuk |
| Sorotan: pilih teks → warna → pindah tab → kembali | Sorotan dipulihkan; tidak ada lingkaran mutasi |
| Koleksi: buat dari saran → tampil di beranda | Berfungsi |
| Tabel: 815 penyakit, 60 baris pertama, tampilkan lagi | Berfungsi; kartu di HP |
| Pencarian "pnemonia" | Label "Ejaan mirip", 4 hasil pneumonia |
| Pencarian "sesak napas" | Label "Cocok dengan isi materi — bukan diagnosis" |
| Riwayat pencarian | Muncul saat kolom kosong difokuskan; bisa dihapus |
| Posisi gulir per tab | Kembali ke posisi sebelumnya |
| Mode gelap & terang, laptop & HP | 32 tangkapan layar, tanpa galat konsol |

Belum diuji: perangkat Android fisik (seleksi teks native Android dan pembaca suara), iPad, layar 320 px, Obsidian versi lama (< 1.4).

---

## Arsip: laporan uji 7.6.0

| Rangkaian | Perintah | Hasil |
|---|---|---|
| Pemeriksaan tipe | `npx tsc -noEmit` | Lulus |
| Validasi data | `node scripts/validate-data.mjs` | Tidak ada galat |
| Klinis | `npm run test:klinis` | 227 lulus |
| Anatomi | `npm run test:anatomi` | 118 lulus |
| Resep | `npm run test:resep` | 36 lulus |
| Farmakokinetik | `npm run test:fk` | 13 lulus |
| Pixel Clinic | `npm run test:pixel` | Lulus |
| Build | `npm run build` | Berhasil |
| Sapuan 165 halaman | harness, 1440×900 & 390×844 (mode HP) | 0 masalah |
| Mesin widget dasbor | harness `dops.mjs` | Sunting/galeri/tambah/urungkan/batal/simpan berfungsi |
| Mode gelap | tangkapan layar halaman utama | Konsisten |

Uji visual per fitur (tangkapan layar): tema berwarna di HP & laptop, Pemeriksaan fisik, Lab/EKG/Antidot/Favorit/Prosedur, perbandingan + PDF, pohon & peta golongan, farmakokinetik, 9 diagram mekanisme, draf & latihan resep, garis waktu 24 jam, penjelajah tata laksana.

Belum diuji: perangkat Android fisik, iPad, layar 320 px & 1920 px secara menyeluruh, cetak fisik.
