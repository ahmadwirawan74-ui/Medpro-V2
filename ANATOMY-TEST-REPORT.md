# Laporan Uji Atlas 3D — 7.3.0

Tanggal: 20 Desember 2026. Lingkungan: Node 22, Chromium headless + SwiftShader (tanpa GPU), Obsidian tiruan (harness). Pasien di semua tangkapan fiktif.

| Uji | Perintah / cara | Hasil |
|---|---|---|
| Tipe TypeScript | `npx tsc -noEmit` | lulus, 0 galat |
| Validasi data | `node scripts/validate-data.mjs` | tidak ada galat |
| Uji klinis | `npm run test:klinis` | 227 lulus, 0 gagal |
| Uji piksel/permainan | `npm run test:pixel` | lulus |
| **Uji aset anatomi (baru)** | `npm run test:anatomi` | **118 lulus, 0 gagal** (4 berkas aset) |
| Build produksi | `npm run build` | berhasil, `main.js` 25.342 KB |
| Semua halaman, desktop terang | 165 halaman, 1440×900 | 0 halaman bermasalah |
| Semua halaman, desktop gelap | 165 halaman | 0 halaman bermasalah |
| Semua halaman, HP | 165 halaman, 390×844 | 0 halaman bermasalah |
| Lembar bawah HP | ketuk pegangan: ringkas → setengah → penuh | berfungsi (tangkapan) |
| Panel Tampilan | buka, ganti mode warna/cahaya/latar | berfungsi; pilihan tersimpan di pengaturan |
| AO float32 vs half-float | jalur half-float dipaksa sementara | hasil identik |
| Pandangan oblik & penanda kamera | isometrik kanan + simpan penanda | berfungsi |
| Penanda urai | urai "Sedang" → catatan muncul; kembali 0 → hilang | berfungsi |
| Catatan lapisan kehamilan | model perempuan + lapisan Hamil + Kulit | catatan muncul |
| Mode klinis 3D | luka bakar, dermatom, lesi neuro, elektroda, USG | tampil benar dengan pencahayaan baru; overlay luka bakar/dermatom tetap |

## Isi uji aset (`scripts/test-anatomi.mjs`)
Magic & panjang data tiap lapisan; tidak ada NaN; tidak ada indeks di luar objek; indeks palet valid; tidak ada nama ganda per lapisan; semua lapisan wajib ada; sisi kiri–kanan konsisten setelah aturan perbaikan (cermin `fixSides`); tinggi 1,50–1,95 m; 7–8,6 kepala; rasio femur & humerus; semua struktur non-kehamilan di dalam amplop kulit; panggul perempuan relatif lebar. Rentang ini penjaga regresi, bukan klaim akurasi anatomis.

## Belum diuji
Perangkat nyata (GPU desktop, HP Android/iOS), Obsidian asli, layar sentuh fisik, pembaca layar.
