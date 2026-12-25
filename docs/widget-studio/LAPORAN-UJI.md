# Laporan uji 10.0.1, 25 Desember 2026

Dijalankan di Obsidian 1.14.4 asli untuk Linux, tanpa kartu grafis. **Belum diuji di HP asli, Windows, dan macOS.** Hasil pengukuran ada di `LAPORAN-PERFORMA.md`.

| Uji | Cara | Hasil |
|---|---|---|
| Semua halaman | 199 halaman, masing-masing dibuka sebagai halaman pertama sesudah plugin dimuat ulang, lalu tulisannya dibandingkan dengan 10.0.0 | Sama, selain waktu, nomor versi, dan Pusat Komando yang tadinya gagal |
| Semua tab | 442 tab dan pilihan pada 199 halaman ditekan satu per satu | 0 galat |
| Pemasangan seperti BRAT | Tanpa dua berkas gambar dan tanpa internet: 199 halaman, 401 tab, dan 56 widget | 0 galat. Dua belas halaman dan lima widget menampilkan kartu tunggu; yang lain tetap berjalan |
| Gambar datang belakangan | Dua berkas disalin ke folder plugin, atau diunduh | Halaman dan kartunya tampil sendiri |
| Unduhan bermasalah | Jawaban 404, halaman HTML, berkas terpotong, berkas rusak, tanpa internet, tiga permintaan sekaligus | Yang rusak ditolak, tidak ada berkas setengah jadi, dan hanya satu unduhan (`npm run test:ringan`) |
| Tampilan tidak berubah oleh peringkasan gaya | Gaya terhitung setiap unsur dibandingkan pada 199 halaman, terang dan gelap, 390 dan 1440 px | Sama, selain teks jam yang berganti |
| Animasi masuk dilepas sesudah selesai | 7.681 animasi pada 1.295 keadaan, 390 dan 1440 px: letak, urutan tumpukan, dan kepekatan | Sama. Dua jenis kartu yang akan berubah dibiarkan seperti semula |
| 56 widget dalam keadaan diam | Terang dan gelap, komputer dan ponsel | Semua tampil lengkap |
| Tujuh preset, 56 widget, 84 ubin lama | Obsidian asli | 0 galat, 0 nama pasien pada kartu |
| Matikan dan nyalakan plugin tiga kali | Memori sesudah dibersihkan | Kembali ke 12 MB |
| Data 9.3.0 dan 10.0.1 | 26 kasus sintetis di tiga zona waktu (`npm run uji:pembaruan`) | Sama |
| Perangkat uji lama | klinis, resep, kalender, studio, fk, penyakit, alat, f9, rs, rehab, widget, alur, anatomi, pixel, muat, validate | Lulus |

**Kedipan layar** yang dilaporkan pada 10.0.0 tidak berhasil ditimbulkan di komputer uji. Semua penyebab yang mungkin sudah dibuang, tetapi hilangnya kedipan harus dipastikan di perangkat yang mengalaminya.

**Tertutup paksa di HP** juga tidak bisa ditiru di sini. Kesimpulannya berasal dari ukuran `main.js`: versi 53 MB dan 35 MB gagal, sedangkan versi 17 MB berhasil.

Sisa laporan ini adalah hasil uji 10.0.0.

---

# Laporan uji 10.0.0, 25 Desember 2026

Uji dijalankan di komputer Linux dua inti tanpa GPU. "Emulasi ponsel" berarti Chromium dengan ukuran layar ponsel dan peristiwa sentuh sungguhan, **bukan HP asli**. Data pasien, cuaca, gempa, dan jurnal pada uji semuanya contoh.

## Uji otomatis

| Perintah | Isi | Hasil |
|---|---|---|
| `npm run build` | Tipe, bundel, audit gambar | Lulus |
| `npm run validate` | Data obat, penyakit, dan rujukan | Tidak ada galat |
| `npm run test:widget` (baru) | Tata letak, simpanan, cuaca, langit, salat, privasi, tanaman, jaga lewat tengah malam, zona waktu | 32 lulus, pada zona UTC, Makassar, dan New York |
| `npm run test:alur` (baru) | Alur kasus dan dua perangkat | 19 dan 23 lulus |
| `npm run uji:pembaruan` (baru) | 26 kasus sintetis pada 9.3.0 dan 10.0.0, di WIB, WITA, WIT | Angka, isi dokumen, dan waktu sama |
| `test:klinis`, `test:resep`, `test:penyakit`, `test:f9` | Fitur lama | 227, 36, 2.482, 529 lulus |
| `test:anatomi`, `test:kalender`, `test:fk`, `test:studio` | Fitur lama | 118, 107, 13, 92 + 460 lulus |
| `test:alat`, `test:rehab`, `test:rs`, `test:pixel`, `test:muat` | Fitur lama dan game | 42, 40, 21, lulus, lulus |

## Daftar uji dari berkas Widget Studio

| Uji | Cara | Hasil |
|---|---|---|
| Kompilasi TypeScript dan build | `npm run build` | Lulus |
| Regresi fitur lama | 16 perangkat uji di atas | Lulus |
| Registrasi widget | 56 widget, 84 ubin lama, dan 7 preset dijalankan di Obsidian 1.14.4 asli | 0 galat |
| Seret dan ubah ukuran | Tetikus (10 langkah), jari (8 langkah menyusun dan 11 gerakan di dalam widget), papan ketik; 2.000 langkah acak pada mesin tata letak | Lulus |
| Simpan dan muat ulang susunan | Gambar ulang, muat ulang plugin, berkas rusak | Lulus |
| Ponsel tegak dan mendatar, tablet, desktop | Lihat tabel ukuran | Lulus |
| Luring, internet lambat, API galat, jawaban rusak | Jawaban tiruan untuk tiap keadaan | Data terakhir atau keadaan galat tampil, tidak ada angka karangan |
| Izin lokasi ditolak, sensor gerak tidak ada | Penolakan izin ditiru; komputer uji tidak punya sensor | Pesan tampil dan pilihan manual tersedia |
| Kamera tidak ada | Kamera hanya dipakai di dalam Alat Pemeriksaan, diuji pada 9.3.0 | Lihat `docs/alat-pemeriksaan/LAPORAN-UJI.md` |
| WebGL tidak ada | WebGL dimatikan | Anatomi menjadi gambar diam, peta menjadi peta datar |
| Terang dan gelap | Semua preset dan 56 widget | Lulus |
| Hemat baterai dan gerak dikurangi | Baterai 12% dan setelan gerak ditiru | Mode berpindah; gerak minimal 0 bingkai |
| Kebocoran memori dan pembersihan | 15 kali buka dan tutup | Jumlah elemen, pendengar, dan memori kembali |
| Permintaan ganda | Tiga widget dengan sumber sama, tiga kali buka ulang | 3 permintaan di awal, 0 tambahan |
| Jaga lintas tengah malam | Jaga 21.00 sampai 07.00 dihitung dari kedua tanggal | Lulus |
| Zona Asia/Makassar | Perangkat di tiga zona, jadwal di WITA | Lulus |
| Migrasi data | 363 butir data berformat 9.3.0 pada salinan, lalu di Obsidian asli | Cocok semua |
| Mode privasi | Nama pasien yang mencolok dipasang, lalu 339 tampilan disisir: setiap widget dan ubin lama, preset, keterangan tombol, dan pemberitahuan timer. Diulang di Obsidian asli | 0 nama tampil pada kartu. Rincian yang sengaja dibuka dan halaman pasien menampilkan nama asli |
| Mode presentasi | 147 tampilan dan kotak rincian disisir | 0 isi klinis dan 0 nama tampil |
| Beranda dibiarkan terbuka melewati tengah malam | 56 widget dibuka 23.57, ditinggal sampai 00.04, lalu dibandingkan dengan yang baru dibuka | Sama, kecuali organ hari ini yang berganti saat dibuka lagi. Kartu yang sedang dipakai tidak direbut |
| Tema diganti selagi terbuka | 56 widget dibandingkan gambar per gambar | Sama |
| Kontras tulisan | Setiap widget, terang dan gelap, dihitung dari warnanya | Minimal 4,5 banding 1. Tulisan di atas gambar langit hanya diperiksa dengan mata |
| Tulisan sangat panjang | Nama 50 huruf dan judul 140 huruf pada lima lebar layar | Dipendekkan dengan titik-titik, tidak ada kolom yang terdorong keluar |
| Pengguna baru tanpa data | 7 preset, Kustom, dan 56 widget | 0 galat |

## Ukuran layar

Setiap widget ditampilkan pada setiap ukurannya, lalu dicari isi yang terpotong.

| Lebar | Hasil |
|---|---|
| 360 dan 412 (ponsel) | Tidak ada yang terpotong |
| 768 dan 834 (tablet), 915 (ponsel mendatar) | Tidak ada yang terpotong |
| 1024, 1120, 1240, 1366, 1440, 1920 | Tidak ada yang terpotong |

Preset juga dilihat satu per satu pada 1366×768, 1440×900, 1920×1080, 834×1112, 1024×768, 360×800, dan 412×915. Pada 800×360 dan 915×412 yang dilihat adalah Beranda, mode ubah, dan galeri.

## Gerakan jari

| Gerakan | Hasil |
|---|---|
| Menggulir halaman di atas widget, peta, dan bola dunia | Halaman bergulir |
| Tekan lama 0,6 detik lalu seret | Masuk mode ubah dan widget berpindah |
| Tarik sudut | Ukuran berubah |
| Geser tumpukan, halaman alat, dan jaga | Berpindah kartu |
| Tahan lalu seret jadwal | Jam atau harinya berubah |
| Menggulir di atas jadwal | Jadwal tidak berubah |
| Dua jari pada peta | Peta bergeser |

## Obsidian asli

MedPro 10.0.0 dipasang di atas data berformat 9.3.0 pada Obsidian 1.14.4 untuk Linux. Status lisensi diganti di memori bangku uji saja; kode lisensi tidak diubah.

- Plugin memuat tanpa galat konsol. Tujuh preset, 56 widget, dan 84 ubin lama tampil.
- Strip pembaruan menampilkan 363 butir data yang cocok. Persetujuan tersimpan.
- `data.json` diganti program lain saat Obsidian terbuka: catatan dari luar dan catatan yang belum ditulis sama-sama selamat.
- Plugin dimatikan dan dinyalakan lagi: enam catatan tetap ada.
- Layanan cuaca, udara, BMKG, radar, dan jurnal diblokir di bangku uji, jadi yang tampil adalah keadaan galatnya.

## Cacat yang ditemukan pengujian ini dan sudah diperbaiki

- Tumpukan tidak bisa digeser dengan jari karena peramban mengambil alih gerakannya.
- Jadwal yang diseret dengan jari hanya bergerak 15 menit, dan pada tampilan pekan jadwal bisa ikut berpindah saat halaman digulir.
- Peta dan bola dunia menahan guliran halaman di ponsel.
- Widget yang diseret ke tetangganya yang seukuran meninggalkan lubang. Sekarang keduanya bertukar tempat.
- Baris terakhir terpotong separuh pada cuaca, jaga, udara, dan lencana di jendela sempit.
- Peta melukis ulang terus-menerus dan memakan satu inti penuh saat diam.
- "Tebak struktur" menanyakan bagian yang tertutup bagian lain.
- Menghapus atau menggabungkan pasien meninggalkan draf dan dokumennya.
- Saran cuaca malam menyebut UV maksimum siang tadi.
- Nama pasien masih muncul pada keterangan tombol, tiga ubin lama, dan pemberitahuan timer walaupun mode privasi menyala. Mode presentasi belum menutup ubin klinis lama.
- Alur kasus, Tutup jaga, dan daftar pilih pasien ikut memakai kode, sehingga pasien bisa tertukar. Sekarang nama asli tampil di sana.
- Beranda yang dibiarkan terbuka semalaman masih menampilkan air minum, gizi, agenda, dan materi hari kemarin.
- Kartu yang baru digulir ke layar bisa menampilkan hitungan yang tertinggal sampai satu menit.
- Tombol berwarna jingga, kuning, dan hijau muda kurang kontras dengan tulisan putihnya. Pada tema gelap, peta aktivitas menonjolkan hari yang paling sepi.
- Judul yang sangat panjang mendorong kolom kedua pada linimasa keluar dari kartu.

## Belum diuji

1. **HP Android dan iPhone asli**, termasuk sensor langkah, kompas, dan getaran.
2. Obsidian untuk Windows dan macOS, serta Obsidian di bawah 1.14.
3. Jawaban asli dari Open-Meteo, BMKG, RainViewer, Europe PMC, dan Bank Dunia. Bentuknya mengikuti dokumentasi resmi, tetapi belum pernah diminta dari sini.
4. Dua perangkat asli yang disinkronkan lewat Obsidian Sync.
5. Tinjauan klinisi atas isi medis.
