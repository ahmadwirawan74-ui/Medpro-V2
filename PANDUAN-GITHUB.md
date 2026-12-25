# Mengunggah dan merilis MedPro di GitHub

Repositori: [ahmadwirawan74-ui/Medpro-V2](https://github.com/ahmadwirawan74-ui/Medpro-V2). Nama folder plugin di Obsidian tetap `medpro-all-in-one`.

## Aturan terpenting: tag = versi di manifest

Obsidian dan plugin sendiri membaca `version` di `manifest.json`. Paket model anatomi, OCR, dan rehab dicari dulu di rilis dengan angka itu, baru di rilis terbaru. Karena itu **tag rilis harus sama persis dengan angka di manifest, tanpa awalan v**.

Kode ini bermanifest **10.0.0**, jadi tag rilisnya **`10.0.0`**. Versi 9.2.0 dan 9.3.0 tergabung di kode ini, jadi cukup terbitkan 10.0.0. Tag `8.0.0` yang sudah ada di GitHub menunjuk ke kode bermanifest 7.7.0. Biarkan tag itu, jangan dipakai untuk rilis ini.

## 1. Perbarui kode sumber

1. Buka salinan lokal repositori yang sudah disinkronkan. Simpan pekerjaan Anda sebelum menggabungkan pembaruan.
2. Ekstrak ZIP `medpro-all-in-one-untuk-github-…`. Salin **isi** folder `medpro-all-in-one-github` ke akar repositori, termasuk `.github`, `.gitignore`, dan `.npmrc`. Pertahankan folder `.git` milik repositori.
3. Dari 9.1.0 ke atas tidak ada berkas yang perlu dihapus.
4. Jangan menyertakan `data.json`, kunci privat, token, catatan pasien, ZIP, folder rilis lokal, dan `node_modules/`.
5. Buat commit, kirim ke GitHub, dan pastikan pemeriksaan build berhasil.

## 2. Terbitkan dengan satu cara

**Lewat workflow bawaan.** Jalankan **Rilis plugin** di tab Actions pada cabang yang berisi commit tersebut. Biarkan isian tag kosong agar versi diambil dari manifest.

**Secara manual.** Buka [halaman pembuatan rilis](https://github.com/ahmadwirawan74-ui/Medpro-V2/releases/new), isi tag `10.0.0`, lalu unggah sepuluh berkas berikut satu per satu.

| Lampiran | Kegunaan |
| --- | --- |
| `main.js` | Kode plugin |
| `manifest.json` | Identitas dan versi plugin |
| `styles.css` | Tampilan |
| `anat3d-hd.bin` | Anatomi HD |
| `anat3d-female2.bin` | Model perempuan ringan |
| `anat3d-female2-hd.bin` | Model perempuan HD |
| `medpro-ocr.bin` | Mesin OCR |
| `medpro-rehab.bin` | Pustaka latihan Rehab & olahraga |
| `medpro-pose.bin` | Pembaca kerangka untuk analisis gerak, jalan, dan postur |
| `SHA256SUMS.txt` | SHA-256 sembilan berkas di atas |

`main.js` membaca versi dari manifest saat dijalankan. Jadi bila nomor versi diganti, cukup ganti `manifest.json`, lalu perbarui baris `manifest.json` di `SHA256SUMS.txt`. Workflow bawaan melakukannya sendiri.

Untuk memeriksa berkas: `sha256sum -c SHA256SUMS.txt`, atau di PowerShell `Get-FileHash -Algorithm SHA256 -Path .\main.js`.

## Membangun di komputer sendiri

```sh
npm ci
bash build-css.sh
npm run validate
npm run test:klinis && npm run test:anatomi && npm run test:resep
npm run test:fk && npm run test:penyakit && npm run test:pixel && npm run test:f9 && npm run test:rs
npm run test:alat && npm run test:rehab
npm run test:widget && npm run test:alur && npm run uji:pembaruan
npm run build
```

Cakupan pengujian ada di [TEST-REPORT.md](TEST-REPORT.md). Coba pembaruan di salinan vault sebelum dipakai sehari-hari.
