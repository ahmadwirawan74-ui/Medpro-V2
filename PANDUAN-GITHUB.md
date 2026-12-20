# Merilis MedPro 7.0.0 di GitHub

Gunakan repositori [ahmadwirawan74-ui/Medpro-V2](https://github.com/ahmadwirawan74-ui/Medpro-V2). Nama folder plugin di Obsidian tetap `medpro-all-in-one`. Tag rilis adalah **`7.0.0` tanpa awalan v**. Plugin membentuk alamat unduhan model dan OCR dari versi di manifest.

## 1. Perbarui kode sumber

1. Buka salinan lokal repositori yang sudah disinkronkan. Simpan pekerjaan Anda sebelum menggabungkan pembaruan.
2. Ekstrak `medpro-all-in-one-untuk-github-v7.0.0.zip`. Salin **isi** folder `medpro-all-in-one-github` ke akar repositori, termasuk folder `.github`, `.gitignore`, dan `.npmrc`. Pertahankan folder `.git` milik repositori.
3. Periksa bahwa `manifest.json`, `src/`, `css8/` dan `.github/workflows/` langsung berada di akar repositori. Pastikan semua perubahan sesuai sebelum membuat commit.
4. Hindari menyertakan berkas `data.json`, kunci privat, token, catatan pasien, ZIP, folder rilis lokal, dan `node_modules/`. Kode sumber tidak memerlukan salinan hasil build `main.js` dan `assets/medpro-ocr.bin`. Keduanya dibuat saat build.
5. Buat commit dengan pesan `MedPro 7.0.0 — Beranda yang bisa diatur · Rehab & Olahraga`. Kirim commit ke GitHub dan pastikan pemeriksaan build berhasil.

## 2. Pilih satu cara penerbitan

### Melalui workflow bawaan

Jalankan workflow **Rilis plugin** di tab Actions pada cabang yang berisi commit versi 7.0.0. Biarkan isian tag kosong agar versi diambil dari manifest. Workflow juga dapat dipicu dengan mengirim tag `7.0.0` yang menunjuk ke commit tersebut. Jalankan satu cara saja. Periksa target terlebih dahulu karena workflow dapat memperbarui rilis dan menimpa lampiran dengan nama yang sama.

### Secara manual

1. Ekstrak `medpro-rilis-github-v7.0.0.zip` di luar folder repositori. Buka `rilis-7.0.0/`.
2. Buka [halaman pembuatan rilis](https://github.com/ahmadwirawan74-ui/Medpro-V2/releases/new). Gunakan tag `7.0.0` untuk commit yang memuat versi ini. Jika tag sudah ada, periksa tujuan tag dan status rilis sebelum melanjutkan.
3. Gunakan judul **MedPro 7.0.0 — Beranda yang bisa diatur · Rehab & Olahraga**. Salin isi [catatan rilis](docs/RILIS-7.0.0.md) ke deskripsi.
4. Unggah **sembilan berkas** pada tabel di bawah dalam bentuk terpisah. Simpan `BACA-INI.txt` sebagai panduan lokal. Periksa lampiran sebelum menerbitkan.

## 3. Periksa kelengkapan rilis

| Lampiran | Kegunaan |
| --- | --- |
| `main.js` | Kode plugin produksi |
| `manifest.json` | Identitas plugin dan versi 7.0.0 |
| `styles.css` | Tampilan desktop dan HP |
| `anat3d-hd.bin` | Anatomi HD |
| `anat3d-female2.bin` | Model perempuan ringan |
| `anat3d-female2-hd.bin` | Model perempuan HD |
| `medpro-ocr.bin` | Mesin OCR |
| `medpro-rehab.bin` | Pustaka latihan Rehab & Olahraga (RepDB + MoveKit) |
| `SHA256SUMS.txt` | SHA-256 untuk delapan berkas aplikasi |

Setelah terbit, buka [halaman rilis](https://github.com/ahmadwirawan74-ui/Medpro-V2/releases) dan periksa nama setiap berkas. Unduhan kode sumber otomatis dari GitHub terpisah dari delapan lampiran ini.

Untuk pemeriksaan berkas, jalankan `sha256sum -c SHA256SUMS.txt` dari folder hasil ekstraksi. Di PowerShell, gunakan `Get-FileHash -Algorithm SHA256 -Path .\main.js` dan ulangi untuk setiap berkas dalam daftar.

## Build lokal

Jalankan perintah berikut dari akar proyek di Bash.

```sh
npm ci
bash build-css.sh
npm run validate
npm run test:pixel
npm run build
```

Periksa [cakupan pengujian](docs/UJI-7.0.0.md) dan [panduan lisensi](PANDUAN-LISENSI.md). Uji pembaruan dengan salinan vault sebelum digunakan sehari-hari.
