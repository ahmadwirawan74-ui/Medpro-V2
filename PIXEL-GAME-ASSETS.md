# Aset Pixel Game

Hampir semua gambar baru dibuat oleh kode saat game berjalan, jadi tidak ada berkas gambar yang ikut dikirim. Lembar sprite dihasilkan dari fungsi yang sama dengan `node pratinjau/simpan-lembar.mjs`.

| Aset | Sumber | Ukuran asli | Jumlah |
|---|---|---|---|
| Potret pasien, versi besar karakter 9.1 | `src/game/rs/seni/chibi.ts`, `wajah.ts` | 120×128 | 3 pasien × 12 raut; warna kulit, rambut, jilbab, umur, dan baju bisa diatur |
| Karakter dunia | `src/game/engine/04_char.js` (karakter 9.1), `04c_char_gerak.js` | 18×30 | 4 arah; pose duduk, batuk, bersin, lemas, menahan perut, menulis, memeriksa, dan lainnya ditambahkan |
| Animasi gejala | `hidup.ts` + `wajah.ts` | 120×128 | 10 gejala |
| Tubuh | `seni/tubuh.ts` | 400×452, 176×262 | dada, punggung, perut, duduk |
| Tampilan dekat | `seni/dekat.ts`, `latar.ts` | sampai 330×240 | mata, mulut, hidung, telinga, leher, lengan, pergelangan, jari, lutut |
| Alat medis | `seni/alat.ts` | 48×48 | 23 |
| Ikon konsultasi | `seni/ui.ts` | 20×20 | 33 |
| Lambang pengganti emoji dan ikon garis | `seni/lambang.ts` | 20×20 | 190, mencakup semua emoji di panel game |
| Bingkai kayu, terang dan malam | `seni/ui.ts` | 24×24 | kayu, kertas, pelat, tombol, slot, kartu, isian, alas |
| Foto toraks, EKG, strip tes | `seni/hasil.ts` | 200×210, 624×176, 180×60 | normal, bendungan paru, sadapan II, strip |
| Fon "MedPro Piksel" | `scripts/font/buat-font-piksel.py` | 8 piksel | 129 huruf dan tanda, 3,8 KB |
| Suara | `suara.ts`, `src/f9/mesin-bunyi.ts` | sintesis | batuk, bersin, Korotkoff, perkusi, paru, jantung, monitor |
| Ruangan, kendaraan, benda | `src/game/engine/` (sudah ada) | isometrik 32×16 | tidak digambar ulang; papan nama diperbaiki |

Bila satu gambar gagal dibuat, bagian lain tetap jalan. Bila fon gagal dimuat, huruf bawaan sistem dipakai.
