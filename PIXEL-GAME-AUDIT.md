# Audit Pixel Game MedPro

Basis yang diaudit: 9.1.0 (`03d2514`). Pembanding: 6.0.0. Tanggal: 24 Desember 2026.
Cara: membaca kode, memainkan game di Chromium (desktop dan emulasi Android), mengukur waktu gambar, lalu membandingkan kedua versi dengan alat ukur yang sama.

## Kesimpulan

1. Mesinnya layak diteruskan. Satu kanvas isometrik, 52 tempat termasuk kota, simpanan yang stabil, dan tidak ada kebocoran pendengar. **Tidak perlu mesin baru.**
2. Kelemahannya ada di isi pemeriksaan. Pada 9.1.0 pemeriksaan fisik adalah daftar tombol yang mengeluarkan teks, tanda vital sudah tampil sebelum diukur, diagnosis dipilih dari daftar yang memuat jawabannya, dan tidak ada edukasi pasien.
3. Yang disukai dari 6.0.0 terbukti beralasan: latar kota yang hangat, layar bersih, dan mulai dari rumah. Sejak 6.1 latar itu tertutup bidang biru gelap dan layarnya penuh tombol melayang.
4. 529 kasus otomatis tidak punya status verifikasi maupun sumber. Isinya tidak diubah dan perlu keputusan Anda.

## Mesin

| Aspek | 6.0.0 | 9.1.0 |
|---|---|---|
| Berkas game | 67 berkas, 1,68 MB | 88 berkas, 40.053 baris, 1,93 MB |
| Perbedaan sejak 6.0.0 | – | 44 berkas, +6.132 dan −218 baris |
| Cara tambah fitur | menulis di kelas utama | berkas bernomor yang menimpa metode (`98…`) |
| Median gambar desktop (rumah / lobi / poli / kota) | 1,0 / 1,3 / 1,1 / 1,5 ms | 1,6 / 2,4 / 1,8 / 2,6 ms |
| Memori | 22 MB | 36 MB |
| Pembatas laju | 60 FPS | 30 FPS |

Simpanan game disimpan di `data.game`, terpisah dari data klinis. Rantai penimpaan metode membuat perubahan mudah ditambah, tetapi urutan berkas menentukan hasilnya.

## Diambil dari 6.0.0

| Bagian | Keputusan |
|---|---|
| Latar kota hangat dengan lalu lintas dan burung | Dipakai lagi di seluruh game |
| Layar bersih | HUD satu gaya, hilang saat konsultasi |
| Layar judul dan mulai dari rumah | Dipakai lagi, bisa dimatikan di Pengaturan |

## Masalah yang ditemukan

Status: **Beres** = diperbaiki dan diuji. **Diganti** = alur baru tidak lagi memakainya; alur lama tetap ada untuk kasus lama. **Belum** = belum dikerjakan.

| # | Masalah | Bukti | Status |
|---|---|---|---|
| 1 | `npm run build` gagal: 34 galat tipe pada 10 berkas yang tidak dipakai siapa pun | `src/dz/klasik.ts`, `src/shell/sidebar.ts`, dan lain-lain | **Beres**: 19 berkas tak terpakai dikeluarkan dari pemeriksaan tipe, tidak dihapus |
| 2 | Tanda vital tampil begitu rekam medis dibuka | `10b_emr.js` | **Beres** di alur lama dan baru |
| 3 | Pemeriksaan fisik berupa tombol dan teks di atas gambar 18×30 piksel yang diperbesar 7 kali | `10e_emr2.js` | **Diganti** 17 stasiun interaktif |
| 4 | Auskultasi ada di dua tempat dengan hasil berbeda | tab Pemeriksaan dan panel stetoskop | **Diganti** satu tempat |
| 5 | Diagnosis dipilih dari daftar yang selalu memuat jawabannya | `10b_emr.js` | **Diganti** papan penalaran dan pencarian diagnosis |
| 6 | Resep cukup satu ketukan, aturan pakainya terisi sendiri | `10b_emr.js` | **Diganti** dosis, frekuensi, lama, dan pemeriksaan keamanan |
| 7 | Tidak ada edukasi pasien | – | **Beres**: 7 topik dan teach-back |
| 8 | SOAP terisi otomatis, termasuk yang tidak pernah ditanyakan | `emrNotes` | **Diganti** hanya dari catatan pemain |
| 9 | Pasien langsung berbaring, tidak ada pendaftaran | `10_game_clinic.js` | **Diganti** datang, mendaftar, menunggu, dipanggil, duduk |
| 10 | Panel ganda: Penunjang/Sampel, Diagnosis/Penalaran, Resep/Farmasi, Disposisi/SBAR | menu rekam medis | **Diganti** enam tab tanpa pengulangan |
| 11 | Kepala terlalu besar, wajah tanpa ekspresi | `04_char.js` | **Dibatalkan**: Anda lebih menyukai karakter 9.1, jadi karakter itu dipertahankan. Raut muka kini ada di potret dan pemeriksaan |
| 12 | Latar biru gelap menutupi kota sejak 6.1 | `98x_station.js` | **Beres** di seluruh game |
| 13 | Papan nama ruangan tidak terbaca karena hurufnya dimiringkan | `03_iso.js` | **Beres** di semua ruangan dan kota |
| 14 | Pasien berambut pirang dan merah | `04_char.js` | **Beres**; pilihan warna pemain tidak dibatasi |
| 15 | Daftar antrean dan panel motor tertutup tombol Jaga/Peta | `93-permainan-65.css` | **Beres** |
| 16 | Nama pasien hilang bila sapaannya "Sdr." | `98zc_ward.js` | **Beres** |
| 17 | Petunjuk aksi dan nama tempat tertimpa tombol di ponsel tegak | HUD | **Beres** |
| 18 | Monitor memakai rumus buatan (nadi + 3 × risiko, SpO₂ − risiko). Layarnya memang menyebut "angka ilustratif" | `98n_consult.js` | **Belum** di alur lama. Alur baru hanya memakai angka dari kasus |
| 19 | 927 dari 2.116 pengecoh diagnosis (44%) tidak ada di diagnosis banding penyakitnya; 24 kasus seluruh pengecohnya begitu | `src/game/bridge.ts` | **Belum**, perlu tinjauan medis |
| 20 | Kasus selesma lama menawarkan edema kornea dan hifema, serta tanda bahaya anak pada orang dewasa | kasus otomatis | **Diganti** satu skenario baru; kasus lamanya tidak diubah |
| 21 | 529 kasus tanpa status verifikasi dan sumber | `src/game/bridge.ts` | **Diberi label** "Belum diverifikasi". Isi dan nilainya tidak diubah |
| 22 | Setelan 45 FPS nyatanya 30 FPS di layar 60 Hz | pembatas laju | **Beres** |
| 23 | Emoji sebagai ikon utama di rekam medis lama | `10b_emr.js` | **Beres**: 190 lambang piksel sendiri, di semua panel |
| 24 | Tombol arah menutupi tombol lain di ponsel tegak | HUD lama | **Beres** di tampilan Petualangan, diukur di 3 ukuran ponsel dan tablet |
| 25 | Ponsel mendatar hampir tidak menyisakan ruang periksa | rekam medis lama | **Beres**: langkah pindah ke rel kiri, isi mendapat sekitar separuh tinggi layar |

## Keputusan teknis

- **Satu encounter untuk satu pasien.** Setiap tindakan dicatat sebagai kejadian. Buku catatan, SOAP, linimasa, dan nilai dihitung dari catatan itu, sehingga hasil tidak bisa muncul tanpa tindakan.
- **Kasus adalah data JSON.** Tidak ada fungsi di dalamnya dan tidak ada kode yang dijalankan dari berkas kasus.
- **Mesin suara stetoskop dipakai bersama.** Dipindah ke `src/f9/mesin-bunyi.ts` tanpa mengubah perilaku halaman auskultasi MedPro.
- **Database obat tetap satu.** Resep simulasi membaca `src/med-data.ts` dan pemeriksa interaksi yang sudah ada.
- **Tampilan baru hanya mengganti gambar.** Teks, tombol, dan cara main panel lama tidak berubah. Pengaturan → Tampilan game → Lama (9.1) mengembalikan semuanya.
