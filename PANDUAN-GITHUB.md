# Mengunggah dan merilis MedPro di GitHub

Repositori: [ahmadwirawan74-ui/Medpro-V2](https://github.com/ahmadwirawan74-ui/Medpro-V2). Nama folder plugin di Obsidian tetap `medpro-all-in-one`.

## Aturan terpenting: tag = versi di manifest

Obsidian dan plugin sendiri membaca `version` di `manifest.json`. Paket model anatomi, OCR, dan rehab dicari dulu di rilis dengan angka itu, baru di rilis terbaru. Karena itu **tag rilis harus sama persis dengan angka di manifest, tanpa awalan v**.

Kode ini bermanifest **12.2.0**, jadi tag rilisnya **`12.2.0`**. Perubahan 12.0.0 dan 12.1.0 sudah termasuk di dalamnya, jadi cukup terbitkan 12.2.0. Bila rilis 10.0.0 terlanjur diterbitkan, hapus rilis itu atau tandai sebagai pra-rilis: `main.js`-nya 35 MB dan menutup paksa Obsidian di HP. Tag `8.0.0` yang sudah ada di GitHub menunjuk ke kode bermanifest 7.7.0. Biarkan tag itu, jangan dipakai untuk rilis ini.

## 1. Perbarui kode sumber

1. Buka salinan lokal repositori yang sudah disinkronkan. Simpan pekerjaan Anda sebelum menggabungkan pembaruan.
2. Ekstrak ZIP `medpro-all-in-one-untuk-github-…`. Salin **isi** folder `medpro-all-in-one-github` ke akar repositori, termasuk `.github`, `.gitignore`, dan `.npmrc`. Pertahankan folder `.git` milik repositori.
3. Hapus berkas yang tercantum di `BERKAS-YANG-DIHAPUS.txt` dari repositori. Isinya berkas yang sudah dipindah atau tidak dipakai lagi.
4. Jangan menyertakan `data.json`, kunci privat, token, catatan pasien, ZIP, folder rilis lokal, dan `node_modules/`.
5. Buat commit, kirim ke GitHub, dan pastikan pemeriksaan build berhasil.

## 2. Terbitkan dengan satu cara

**Lewat workflow bawaan.** Jalankan **Rilis plugin** di tab Actions pada cabang yang berisi commit tersebut. Biarkan isian tag kosong agar versi diambil dari manifest.

**Secara manual.** Buka [halaman pembuatan rilis](https://github.com/ahmadwirawan74-ui/Medpro-V2/releases/new), isi tag `12.2.0`, lalu unggah lima belas berkas berikut satu per satu. **Jangan lewatkan `medpro-dasar.bin` dan `anatomi.bin`.** Plugin yang dipasang lewat BRAT mengunduhnya dari rilis ini.

| Lampiran | Kegunaan |
| --- | --- |
| `main.js` | Kode plugin |
| `manifest.json` | Identitas dan versi plugin |
| `styles.css` | Tampilan |
| `medpro-dasar.bin` | Gambar bawaan: atlas 2D, gerak latihan, batas kabupaten, ruang kerja, potret organ (wajib) |
| `anatomi.bin` | Model anatomi (wajib) |
| `anatomi-hd.bin` | Model anatomi HD |
| `anatomi-perempuan.bin` | Model perempuan |
| `anatomi-perempuan-hd.bin` | Model perempuan HD |
| `medpro-ocr.bin` | Pembaca foto hasil lab |
| `medpro-rehab.bin` | Pustaka latihan Rehab & olahraga |
| `medpro-pose.bin` | Pembaca kerangka untuk analisis gerak, jalan, dan postur |
| `medpro-radiologi.bin` | Citra inti: foto toraks, CT kepala, USG paru |
| `medpro-radiologi-lanjut.bin` | CT perut dan MRI otak |
| `medpro-kamera.bin` | Pengenal alat dari foto |
| `SHA256SUMS.txt` | SHA-256 empat belas berkas di atas |

Jangan mengubah nama berkasnya. Ukuran dan sidik model anatomi tercatat di dalam `main.js`, dan unduhan yang tidak cocok ditolak.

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
npm run test:padu && npm run test:naik && npm run test:internsip && npm run test:anatomilab
npm run test:modul12
npm run audit:mutu
npm run build
npm run test:ringan
```

Bila model anatomi dibuat ulang, jalankan `node scripts/paket-anatomi.mjs` supaya ukuran dan sidiknya ikut diperbarui (`tools/anat-lab/README.md`).

Bila gambar di `assets/atlas2d.bin`, `assets/gerak3d.bin`, `assets/geo/idn-hi.json`, `assets/widgets/ruang.bin`, atau `assets/widgets/organ/` diubah, jalankan `node scripts/pak-dasar.mjs` supaya `assets/medpro-dasar.bin` ikut diperbarui.

Cakupan pengujian ada di [TEST-REPORT.md](TEST-REPORT.md). Coba pembaruan di salinan vault sebelum dipakai sehari-hari.
