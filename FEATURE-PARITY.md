# FEATURE-PARITY — kelengkapan fitur

## Ringkasan

| Pemeriksaan | Hasil |
|---|---|
| Halaman 5.13.0 yang masih ada | 151 dari 151 |
| Halaman 8.0.0 yang masih ada | 165 dari 165 |
| Kendali 5.13.0 (tombol, tab, tautan, judul, isian) yang masih tampil di halaman yang sama | 5.017 dari 5.129 tampil saat halaman dibuka |
| Kendali 8.0.0 | 4.758 dari 5.614 bernama sama di halaman yang sama |
| Uji penyakit, klinis, anatomi, resep, farmakokinetik | Sama dengan 8.0.0, semuanya lulus (`TEST-REPORT.md`) |

Sisa 112 kendali 5.13.0 sudah diperiksa: 97 adalah baris daftar penyakit yang kini digambar bertahap saat digulir, sedangkan lainnya adalah saran struktur dan soal acak yang berganti tiap kali dibuka, serta tombol “Warna fungsi otot” yang sejak 7.3 menjadi pilihan di panel Tampilan atlas.

Sisa 856 kendali 8.0.0 sebagian besar adalah milik tata letak 8.0 itu sendiri: katalog tiga panel, pohon menu, pilihan warna aksen, dan nama halaman terkait yang dulu dipendekkan. Setiap kelompok ditelusuri sampai fungsinya ditemukan di tempat lain, atau dikembalikan bila memang hilang.

## Fitur 8.0.0 yang ditemukan hilang lalu dikembalikan

Selama audit, sejumlah hal kecil dari 6.0–8.0 ternyata ikut hilang saat tampilannya diganti. Semuanya sudah dikembalikan:

- 46 penyakit di luar daftar SKDI tidak muncul di daftar (sekarang di “Tambahan di luar daftar SKDI”).
- Nama panggilan pada sapaan beranda.
- Sorotan 5 warna, catatan pada sorotan, dan kepanjangan singkatan di materi.
- Salin, tandai, dan lipat bab.
- Pintasan panel Resep (Alt+P/S/I/J/B) dan status “belum dievaluasi” per kategori.
- Pemberitahuan saat tidak ada hasil untuk disalin.

## Yang sengaja tidak dikembalikan

Warna aksen, bentuk sudut, tema Polos dan Colorful Clinical, desain A/B/C, serta tata letak tiga panel. Alasannya ada di `REMOVED-THEMES.md`.

## 30 interaksi kecil

“5.13” berarti sudah ada di versi asli. “Baru” berarti ditambahkan atau diperluas di restorasi ini.

| # | Interaksi | Status | Tempat |
|---|---|---|---|
| 1 | Kartu naik saat diarahkan | 5.13, diseragamkan | Semua kartu dan ubin |
| 2 | Tombol mengecil saat ditekan | Baru | `25-gerak.css` |
| 3 | Penanda tab bergeser | Baru | Tab dan segmen, `src/ui/gerak.ts` |
| 4 | Akordeon halus | Baru | Semua lipatan |
| 5 | Bagian dibuka/ditutup | 5.13; bab materi baru | Kartu, bab materi |
| 6 | Cincin progres | 5.13 | Kepala materi, Pomodoro, fokus |
| 7 | Bilah progres | 5.13, diseragamkan | Tab materi, kuis, arena |
| 8–9 | Penanda dan favorit “meletup” sekali | Baru | Semua tombol bintang/penanda |
| 10 | Salin berhasil | Baru | Ikon menjadi centang 1,3 detik |
| 11–12 | Dialog, laci, lembar bawah | 5.13; tutup halus dan tarik turun baru | `src/ui/ds.ts` |
| 13 | Hasil cari muncul lembut | Baru | Daftar penyakit dan obat |
| 14 | Chip filter | 5.13 | Semua chip |
| 15 | Pindah halaman | 5.13 | Animasi masuk berjenjang |
| 16 | Tooltip interaktif | Baru | Singkatan medis di materi |
| 17 | Popover kontekstual | Setelah 5.13 | Mekanisme obat, alat klinis |
| 18 | Seret dan lepas | Setelah 5.13 | Obat dalam resep, favorit, widget, tab |
| 19 | Perbesar gambar | Baru | Penampil gambar penyakit |
| 20 | Garis SVG tergambar | Baru | Jalur patofisiologi, ikon EKG |
| 21 | Daftar cek selesai | 5.13; centang bergerak baru | Langkah tata laksana, persiapan |
| 22 | Kartu dibalik | 5.13 | Flashcard, “mengapa muncul” |
| 23 | Peralihan timer | 5.13 | Pomodoro |
| 24 | Gulir ke bab | 5.13, posisinya diperbaiki | Materi lengkap |
| 25 | Konfirmasi berhasil | Setelah 5.13 | Pemberitahuan dengan “Urungkan” bila bisa |
| 26 | Kerangka memuat | 5.13 | Gambar penyakit |
| 27 | Usap | 5.13; lembar bawah baru | Tab materi, flashcard, kuis geser |
| 28 | Sorot diagram | Baru | Patofisiologi; peta pengetahuan sejak 7.7 |
| 29 | Menu tekan lama / klik kanan | Baru | Kartu penyakit dan obat, menu samping |
| 30 | Pratinjau cepat | Setelah 5.13 | Pencarian, penyakit banding |

Durasi: arah 120–180 ms, tekan 90 ms, tab 190 ms, panel 170–250 ms, dengan `cubic-bezier(.2,.8,.2,1)`. Semuanya mati bila perangkat atau Pusat tampilan meminta gerak dikurangi.

## 20 penyempurnaan UX global

| # | Butir | Status |
|---|---|---|
| 1 | Palet perintah | Ada (Ctrl K) |
| 2 | Pratinjau cepat | Ada di pencarian dan tautan materi |
| 3 | Halaman terakhir | 5.13, menu samping |
| 4 | Posisi gulir dipulihkan | Ada, per halaman dan per tab |
| 5 | Sematkan favorit | 5.13; urutannya bisa diseret |
| 6 | Aksi cepat bisa diatur | Ada (Atur menu, pintasan beranda) |
| 7 | Remah roti cerdas | Ada: judul materi yang dibuka tampil di bilah atas |
| 8 | Navigasi kontekstual | 5.13: “Langkah berikutnya” dan “Terkait” |
| 9 | Pintasan papan ketik | Ada, bisa diubah; kuis 1–4 dan Ctrl+F materi baru |
| 10 | Menu tekan lama | Baru |
| 11 | Usap antar tab | 5.13 |
| 12 | Mode fokus | Ada: fokus membaca dan layar penuh |
| 13 | Tampilan terpisah | Ada: “Buka di samping” (laptop) |
| 14 | Tooltip cerdas | Baru: singkatan medis |
| 15 | Umpan balik salin | Baru |
| 16 | Urungkan | Ada: hapus obat, timer, tata tampilan, tab tertutup |
| 17 | Ingat tab terakhir | Ada |
| 18 | Lompat ke bagian | 5.13 |
| 19 | Alat baca melayang | 5.13; bilah teks terpilih bisa ditutup |
| 20 | Ruang kerja pribadi | Ada: Ruang kerja saya, tersembunyi sampai dipakai |
