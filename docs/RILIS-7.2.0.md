# MedPro 7.2.0 — Tampilan baru · 14 alat klinis · Diabetes 2026

Catatan rilis lengkap: bagian **7.2.0** di `CHANGELOG.md` (workflow rilis menyalinnya otomatis ke halaman Release).

## Ringkasan
- **Tampilan baru** (sistem desain MedPro 8): sidebar, bilah atas, navigasi HP, tabel/kartu/formulir lebih padat, terang & gelap.
- **14 alat klinis** di menu *Alat klinis*: pengenceran obat IV, monitoring cairan, elektrolit, ventilator (pendidikan), hemodinamik, transfusi, gawat darurat anak, timer banyak pasien, kaliper EKG, neurologis, luka, auskultasi, laporan klinis 17 format, pola laboratorium.
- **Diabetes melitus tipe 2** diperbarui ke konsensus ADA/EASD 2026, 9 obat baru, tab *Terapi DM 2026* di Prolanis.

## Lampiran Release (9 berkas, nama jangan diubah)
`main.js`, `manifest.json`, `styles.css`, `anat3d-hd.bin`, `anat3d-female2.bin`, `anat3d-female2-hd.bin`, `medpro-ocr.bin`, `medpro-rehab.bin`, `SHA256SUMS.txt` — dibuat otomatis oleh workflow **🚀 Rilis plugin** saat tag `7.2.0` di-push.

## Memperbarui tanpa kehilangan data
1. Cadangkan folder `.obsidian/plugins/medpro-all-in-one/` (terutama `data.json`) — langkah pengaman, bukan keharusan.
2. Perbarui lewat BRAT, atau timpa `main.js`, `manifest.json`, `styles.css` secara manual. **Jangan menghapus `data.json`.**
3. Muat ulang Obsidian. Data lama (pasien, CPPT, catatan, favorit, progres belajar, Pixel Clinic) dibaca apa adanya; alat klinis baru menyimpan datanya di kunci baru yang berversi dan dapat dipulihkan dari cadangan otomatis.
4. Login tidak perlu diulang; lisensi dan langganan tidak berubah.

## Keterbatasan yang diketahui
- Alat klinis dan materi DM **belum ditelaah klinisi manusia**; rujukan yang belum dicocokkan ditandai di aplikasi.
- Pengujian dilakukan di rangka uji Chromium dengan Obsidian tiruan; belum diuji di Obsidian sungguhan maupun HP fisik.
- Beberapa modul (Anatomi 3D, EKG, radiologi, IGD, Pasien/CPPT, belajar, GeoHealth) memakai warna & huruf baru tetapi tata letaknya belum dirombak.
- Model anatomi 3D masih memuat bagian turunan Z-Anatomy berlisensi NonCommercial (telinga dalam, ginjal) — lihat `assets/LICENSE-anat3d.md`.
