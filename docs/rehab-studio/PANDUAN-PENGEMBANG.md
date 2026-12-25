# Panduan pengembang: Rehab & Olahraga

## Letak kode

| Berkas | Isi |
|---|---|
| `src/rehab/ui.ts` | pintu masuk halaman `mrehab` |
| `src/rehab/data.ts`, `lib.ts` | 101 latihan rehab, program lama, pembaca `medpro-rehab.bin` |
| `src/rehab/studio/inti.ts` | data `rehab9` (`p` pribadi, `k` klinis), navigasi `N9`, rumus dasar |
| `src/rehab/studio/katalog.ts` | satu daftar 1.286 latihan, pencarian, saringan |
| `src/rehab/studio/halaman.ts` | kerangka halaman dan sepuluh bagian |
| `src/rehab/studio/*.ts` | satu berkas per bagian; baris pertama menjelaskan isinya |
| `src/rehab/gerak/paket.ts` | membaca `gerak3d.bin`, memetakan latihan ke animasi, koreksi otot |
| `src/rehab/gerak/mesin.ts` | satu mesin WebGL2 bersama untuk semua gambar 3D |
| `src/rehab/gerak/klinis*.ts`, `harian.ts` | gerak yang urutannya disusun MedPro |
| `src/rehab/gerak/susun.ts` | pengubah resep gerak menjadi klip, dengan kontak kaki dan tangan |
| `css/enhanced/99-rs-studio.css`, `99-rt-studio-khusus.css` | gaya modul, semuanya di bawah `.mp-r9` |

## Data

- `data.med.x.rehab9.p`: latihan, rutinitas, jadwal, sesi, lari, gizi, ukuran tubuh milik pengguna.
- `data.med.x.rehab9.k`: pasien rehab dengan `pid` yang sama dengan pasien CPPT, protokol, dan pasien aktif.
- `rehab7` adalah data versi lama. Dibaca, tidak diubah. Tes lama tanpa pasien tidak dihubungkan otomatis.
- `S9(h)` melengkapi kunci yang belum ada dan tidak menimpa isi lama.

## Menambah animasi

1. Bila gerakannya ada di sumber GitHub, tambahkan pemetaan di `SAMA` pada `paket.ts`.
2. Bila tidak ada, tulis `ResepGerak` di `klinis3.ts`: sudut sendi per tahap, kontak kaki atau tangan dengan lantai, alat, dan otot. Tubuhnya tidak diubah.
3. Satuan meter, +X sisi kiri pasien, +Y atas, +Z depan.
4. Jalankan `npm run test:rehab` dan `npm run audit:gambar`.

## Perintah

```sh
npm run build          # membangun plugin dan memperbarui laporan gambar
npm run test:rehab     # 40 uji hitungan, data, dan animasi
npm run audit:gambar   # audit saja
node scripts/audit-gambar.mjs --cek   # hanya memeriksa, dipakai CI
```

Build gagal bila ada gambar rusak, animasi hilang, atau latihan program tanpa gambar.

## Paket

| Paket | Ukuran | Dimuat |
|---|---:|---|
| `gerak3d.bin` | 3,4 MB | di dalam `medpro-dasar.bin` sejak 10.0.1 (susun ulang dengan `node scripts/pak-dasar.mjs`), dibuka saat animasi pertama dibutuhkan |
| `medpro-rehab.bin` | 8,4 MB | diunduh sekali dari rilis atau diimpor |
| `medpro-pose.bin` | 12,9 MB | diunduh hanya bila membaca kerangka dari video |

Dua paket terakhir dicatat di pengelola unduhan. Isi paket diperiksa saat dibuka: tanda pengenal, versi, dan panjang tiap bagian. Paket yang rusak ditolak dengan pesan. SHA-256 semua lampiran rilis ada di `SHA256SUMS.txt`.
