# Laporan uji Resep (MedPro 7.6.0)

Lingkungan: harness Obsidian tiruan (Chromium headless), 1440×900 laptop dan 390×844 mode HP (`is-mobile`), terang & gelap.

| Uji | Cara | Hasil |
|---|---|---|
| Pengurai input cepat | `npm run test:resep` — 36 kasus (nama, kekuatan mg/mcg/mL, mg/5 mL, 3x1, 3x½, 3x1/2, tiap N jam, bila perlu, a.c./p.c./d.c./h.s., romawi, ambigu, interaksi) | 36 lulus |
| Input cepat di UI | Ketik 3 baris → Enter → baris obat bertambah | Lulus |
| Matriks interaksi | Alt+I dengan ≥2 obat → `.mprx-mx` tampil; halaman Interaksi menampilkan matriks | Lulus |
| Beberapa draf | Isi → Resep baru → isi lain → Lanjutkan draf pertama: obat & jumlah draf benar | Lulus |
| Draf klinis tidak tersentuh latihan | Latihan 8 soal; jumlah baris resep sebelum = sesudah | Lulus |
| Pintasan | Alt+Q fokus input cepat; Alt+I panel interaksi; "?" daftar (15 baris) | Lulus |
| Sumber data pasien | Pilih pasien CPPT → teks sumber & waktu catatan | Lulus |
| Garis waktu 24 jam | 3 obat → 8 titik dosis; lebar panel sempit tetap terbaca | Lulus |
| PDF resep A5/A4 | Pilihan kertas tersimpan dan dipakai `rxPdf` | Lulus (tipe & build) |
| Sapuan halaman | 165 halaman laptop & HP, galat konsol | 0 masalah |

Belum diuji pada perangkat Android fisik; mode HP diuji lewat emulasi harness.
