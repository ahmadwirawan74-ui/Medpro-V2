# MedPro 7.3.0 — Anatomy Studio

Catatan rilis lengkap: bagian **7.3.0** di `CHANGELOG.md`. Versi ini memuat seluruh isi 7.2.0 (tampilan baru, 14 alat klinis, diabetes 2026) ditambah pembaruan Atlas Anatomi 3D.

## Ringkasan
- **Atlas 3D lebih alami:** warna per jaringan dan per organ, pencahayaan studio, bayangan halus di celah antarstruktur, mata tampil, rambut kasar disembunyikan.
- **Panel Tampilan:** 6 mode warna, 7 preset cahaya, 5 pilihan latar, mode kidal. Pilihan tersimpan.
- **Ruang kerja:** kanvas setinggi layar, panel samping bisa dilipat; di HP kanvas layar penuh dengan lembar bawah tiga posisi.
- **Pandangan oblik & penanda kamera**, kunci kamera, sembunyikan antarmuka.
- Uji otomatis aset anatomi (`npm run test:anatomi`) dan enam dokumen ANATOMY-*.md.

## Lampiran Release (9 berkas, nama jangan diubah)
`main.js`, `manifest.json`, `styles.css`, `anat3d-hd.bin`, `anat3d-female2.bin`, `anat3d-female2-hd.bin`, `medpro-ocr.bin`, `medpro-rehab.bin`, `SHA256SUMS.txt` — dibuat otomatis oleh workflow **🚀 Rilis plugin** saat tag `7.3.0` di-push. Berkas aset `.bin` tidak berubah sejak 7.2.0.

## Memperbarui tanpa kehilangan data (dari 7.0.0 atau 7.2.0)
1. Cadangkan folder `.obsidian/plugins/medpro-all-in-one/` (terutama `data.json`) — langkah pengaman.
2. Perbarui lewat BRAT, atau timpa `main.js`, `manifest.json`, `styles.css` secara manual. **Jangan menghapus `data.json`.** Berkas aset anatomi yang sudah terunduh tidak perlu diunduh ulang.
3. Muat ulang Obsidian. Pengaturan atlas baru (`anatLook`, `anatLight`, `anatAO`, `anatHair`, `anatBg`, `anatLefty`, `anatPanelOff`, `anatCams`) bersifat opsional; bila belum ada, atlas memakai bawaan "Medis realistis + Studio medis".
4. Login, lisensi, dan langganan tidak berubah.
5. Ingin tampilan atlas seperti sebelumnya? Buka **Tampilan** → Warna "Atlas klasik", Cahaya "Klinis terang", matikan "Bayangan halus", nyalakan "Rambut model".

## Keterbatasan yang diketahui
- Model 3D **belum ditinjau reviewer anatomi**; warna adalah konvensi ilustrasi edukatif.
- Diuji di rangka uji Chromium tanpa GPU dengan Obsidian tiruan; belum diuji di Obsidian asli, GPU nyata, maupun HP fisik. Kinerja nyata belum diukur.
- Lapisan kehamilan model perempuan berasal dari model terpisah dan menembus kulit perut (catatan tampil di aplikasi).
- **Lisensi:** aset anatomi masih memuat bagian turunan Z-Anatomy dari model berlisensi NonCommercial (telinga dalam, ginjal). Selama MedPro dijual sebagai langganan, hal ini perlu diselesaikan — lihat `ANATOMY-ASSET-LICENSES.md`.
- Belum ada: proyeksi ortografik, potongan oblik, mode simetri, pemilih warna kustom, pilihan kualitas bertingkat, manajer paket aset.
