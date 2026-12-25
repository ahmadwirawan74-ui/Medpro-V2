# Daftar periksa widget (10.0.0)

56 widget: 10 utama, 40 pendukung, dan 6 pelengkap. Semuanya **selesai dan berfungsi**; tidak ada yang berupa gambar diam atau contoh.

## Berlaku untuk setiap widget

| Hal | Keadaan |
|---|---|
| Status | Selesai |
| Desktop | Dijalankan di Obsidian 1.14.4 asli untuk Linux dan di Chromium |
| Android | Tampilan ponsel 360 dan 412 px diuji di emulasi Chromium dengan sentuhan. **Belum diuji di HP asli** |
| Diuji pada tiap widget | Tampil di setiap ukurannya pada lebar 360, 412, 834, 1024, 1120, 1240, 1366, 1440, dan 1920 px tanpa isi terpotong; setiap tombolnya ditekan; terang dan gelap; dimuat dan dilepas tanpa sisa |

Kolom "Luring" berarti yang tetap bekerja tanpa internet.

## Sepuluh widget utama

| No | Widget | Ukuran | Fungsi yang bekerja | Sumber data | Luring | Keterbatasan |
|---:|---|---|---|---|---|---|
| 1 | **MedPro Atmosphere** | 2×2 4×2 4×3 4×4 6×3 6×4 8×4 | Cuaca kini, 24 jam, 5 hari; pita jam yang mengubah pemandangan; grafik suhu, udara, UV, hujan, angin; saran harian menurut jadwal; ganti kota; peringatan BMKG; lembar penuh | Open-Meteo, BMKG; posisi matahari dan bulan dihitung di perangkat | Data terakhir dengan umurnya; pemandangan tetap mengikuti matahari | Saran memakai aturan ambang, bukan nasihat medis. Kota bawaan Makassar. Izin: lokasi (opsional) |
| 2 | **MedPro Living Anatomy** | 2×2 4×3 4×4 6×4 | 13 organ 3D: putar, perbesar, label, denyut, napas, aliran, tekuk lutut, tebak struktur, layar penuh | Model Z-Anatomy yang sudah ada di MedPro | Penuh | Gerak organ adalah ilustrasi. Tanpa WebGL tampil gambar diam dengan label. Ginjal dan telinga berlisensi nonkomersial |
| 3 | **MedPro GeoPulse** | 4×3 4×4 6×3 6×4 8×4 | Pilih topik kesehatan, gempa, peringatan cuaca, cuaca, fasilitas; cari daerah; rincian provinsi; perbesar; ke lokasi sendiri; buka GeoHealth | Profil Kesehatan Indonesia dan SKI 2023 (terbundel), BMKG, Open-Meteo | Peta dan data kesehatan penuh; gempa dan cuaca dari simpanan | Data kesehatan tahunan, bukan wabah terkini. Fasilitas hanya dari daftar bawaan atau impor Anda. Izin: lokasi (opsional) |
| 4 | **MedPro Shift Companion** | 2×2 4×2 4×3 4×4 6×3 | Sisa jaga, garis waktu, tandai tugas, tambah tugas, pindah ke jaga lain, rincian jaga, tutup jaga | Kalender dokter, Buku jaga, alur kasus | Penuh | Perlu jadwal jaga di Kalender |
| 5 | **MedPro Smart Agenda** | 2×2 4×3 4×4 6×3 6×4 | Hari, pekan, bulan, nanti, mundur; tambah, seret, dan tandai jadwal; saring kelompok; tanggal Hijriah; jadwal berulang lewat kalimat; impor dan ekspor ICS | Kalender dokter | Penuh | Tanggal Hijriah hisab, bisa beda 1 sampai 2 hari |
| 6 | **MedPro Pocket Instruments** | 2×2 4×2 4×3 4×4 6×3 | Cari dan buka 32 alat, favorit dan urutan, empat penghitung cepat | Alat Pemeriksaan MedPro | Penuh | Belum ada alat yang divalidasi klinis. Izin: kamera atau sensor, hanya saat alatnya dibuka |
| 7 | **MedPro Knowledge Garden** | 2×2 4×3 4×4 6×3 6×4 | Tanaman tumbuh dari hari belajar, rincian target, peta aktivitas, cincin, buka ulangan, pilih jenis tanaman | Catatan belajar, fokus, dan flashcard Anda | Penuh | Tanaman tidak pernah mati atau menyusut |
| 8 | **MedPro Today** | 4×2 6×2 4×3 4×4 6×3 6×4 | Saran teratas dengan alasan, langsung ke tempatnya, tunda satu saran, enam mode, aksi cepat | Tugas, hasil susulan, agenda, belajar, dan cuaca di perangkat | Penuh | Aturan tetap, bukan AI. Tidak memberi saran terapi |
| 9 | **MedPro Health Globe** | 4×3 4×4 6×4 8×4 | 10 indikator, geser dan putar tahun, cari negara, peringkat dengan posisi Indonesia, layar penuh | World Bank WDI (terbundel); pembaruan opsional | Penuh dengan data terbundel | Data tahunan yang sudah terbit. Sebagian negara tidak punya data |
| 10 | **My Medical Workspace** | 4×3 4×4 6×3 6×4 8×4 | 20 benda yang berfungsi, suasana mengikuti waktu dan cuaca, lampu, warna, tanaman, hiasan; tampilan daftar | Ringkasan modul MedPro; cuaca dari Open-Meteo | Penuh; langit dihitung di perangkat | Gambar ruangan sudah dirender, jadi sudut pandangnya tetap |

## Empat puluh widget pendukung

| No | Widget | Ukuran | Fungsi yang bekerja | Sumber data | Luring | Keterbatasan |
|---:|---|---|---|---|---|---|
| 11 | **Kualitas udara** | 2×2 4×2 4×3 | Indeks, enam polutan dengan anjuran WHO, grafik 24 jam | Open-Meteo (model CAMS) | Data terakhir | Hasil model wilayah luas, bukan alat ukur di tempat Anda |
| 12 | **Indeks UV** | 2×2 4×2 4×3 | Indeks kini, grafik sehari, jam perlindungan | Open-Meteo | Data terakhir | Prakiraan, bukan pengukuran |
| 13 | **Terbit dan terbenam** | 2×2 4×2 4×3 | Geser matahari pada lintasannya, terbit, terbenam, panjang siang | Dihitung di perangkat | Penuh | Tidak memperhitungkan gunung atau gedung |
| 14 | **Jadwal salat** | 2×2 4×2 4×3 | Hitung mundur, delapan waktu, tanda sudah salat, arah kiblat, pemberitahuan opsional | Dihitung di perangkat (Subuh 20°, Isya 18°) | Penuh | Cocokkan dengan jadwal Kemenag setempat. Pemberitahuan hanya saat Obsidian terbuka |
| 15 | **Jam zona waktu** | 2×2 4×2 4×3 | Jam analog atau digital, zona pilihan Anda, geser waktu untuk membandingkan | Dihitung di perangkat | Penuh | Tidak ada yang diketahui |
| 16 | **Siaga bencana** | 4×2 4×3 4×4 | Gempa M5+ dan yang dirasakan, peringatan cuaca, urut menurut waktu atau jarak, rincian | BMKG | Data terakhir dengan umurnya | Bukan sistem peringatan dini. Ikuti saluran resmi BMKG |
| 17 | **Radar hujan** | 4×2 4×3 4×4 | Putar radar dua jam terakhir, geser waktu, perbesar, ganti lokasi | RainViewer; garis provinsi terbundel | Tidak, hanya keterangan dan waktu terakhir | Zoom paling besar 7. Hanya untuk pemakaian pribadi dan pendidikan. Ubin asli belum diuji |
| 18 | **Fase bulan** | 2×1 2×2 4×2 | Bentuk bulan, geser hari, fase berikutnya | Dihitung di perangkat | Penuh | Tidak ada yang diketahui |
| 19 | **Suhu terasa** | 2×2 4×2 4×3 | Suhu terasa per jam, kategori, saran umum | Open-Meteo, rumus indeks panas NWS | Data terakhir | Rumus untuk tempat teduh |
| 20 | **Pasien per ruangan** | 2×2 4×2 4×3 6×3 | Kelompok menurut ruangan, warna NEWS2, buka kartu pasien, tambah pasien | CPPT | Penuh | NEWS2 kosong bila tanda vital belum lengkap. NEWS2 bukan untuk anak |
| 21 | **Hasil tertunda** | 4×2 4×3 4×4 6×3 | Tambah pemeriksaan, isi hasil, tinjau, lihat langkahnya | Alur kasus | Penuh | Tidak tersambung ke sistem laboratorium |
| 22 | **Evaluasi klinis** | 4×2 4×3 6×3 | Tugas dan timer klinis, tanda selesai, timer cepat, timer sendiri | Buku jaga dan timer klinis | Penuh | Pengingat berjalan hanya saat Obsidian terbuka |
| 23 | **Resep cepat** | 4×2 4×3 | Cari templat, buka di penulis resep | Templat resep MedPro | Penuh | Membuka draf saja. Dosis tetap diperiksa di halaman Resep |
| 24 | **Kalkulator cepat** | 4×2 4×3 4×4 | Hitung langsung: fungsi ginjal, IMT, tetesan, MAP; pilih kalkulator yang tampil | Kalkulator MedPro | Penuh | Rumus sama dengan halaman Kalkulator |
| 25 | **Gawat darurat** | 4×3 4×4 6×3 | Tujuh bagan per langkah, mulai RJP, buka bagan lengkap | Bagan gawat darurat MedPro | Penuh | Alat bantu ingatan. Protokol tempat kerja tetap didahulukan |
| 26 | **Linimasa klinis** | 4×3 4×4 6×3 | Kejadian per jam, saring, pindah hari, catat tindakan | CPPT, tugas, hasil susulan, jaga | Penuh | Hanya kejadian yang dicatat di MedPro |
| 27 | **Status operan** | 4×2 4×3 | Tandai pasien sudah dioper, salin SBAR, tutup jaga | CPPT dan Buku jaga | Penuh | Nama ikut disamarkan pada SBAR bila privasi aktif |
| 28 | **Jaga berikutnya** | 2×2 4×2 | Hitung mundur, strip tujuh hari, rincian | Kalender dokter | Penuh | Perlu jadwal jaga |
| 29 | **Air minum** | 2×2 4×2 | Ketuk botol untuk mencatat, ukuran lain, batalkan, target | Catatan Anda | Penuh | Target bawaan 35 mL/kg. Ikuti anjuran dokter bila cairan dibatasi |
| 30 | **Tidur** | 2×2 4×2 4×3 | Catat jam tidur, tujuh malam, rata-rata | Catatan Anda | Penuh | Tidak membaca jam tangan pintar |
| 31 | **Langkah** | 2×2 4×2 | Isi angka atau hitung dengan sensor gerak, target | Sensor gerak perangkat atau isian | Penuh | Sensor hanya menghitung selama MedPro terbuka dan **belum diuji di HP asli**. Izin: sensor gerak (opsional) |
| 32 | **Cincin aktivitas** | 2×2 4×2 4×3 | Tiga cincin, tambah latihan, langkah, berdiri; tujuh hari | Catatan kebugaran Anda | Penuh | Berdiri ditandai sendiri |
| 33 | **Nadi** | 2×2 4×2 | Ketuk mengikuti denyut atau isi angka, grafik | Ketukan Anda | Penuh | Ketukan bukan alat ukur medis |
| 34 | **Gizi harian** | 4×2 4×3 | Cari dan catat makanan, kalori dan makro | Data makanan di Rehab & Olahraga | Penuh | Perkiraan porsi |
| 35 | **Kafein** | 2×2 4×2 | Catat minuman, kurva sisa kafein sampai jam tidur | Model waktu paruh, bawaan 5 jam | Penuh | Rata-rata orang dewasa, tiap orang berbeda |
| 36 | **Suasana hati** | 2×2 4×2 | Lima pilihan, pola sampai dua pekan, urungkan | Catatan Anda | Penuh | Bukan skrining kejiwaan |
| 37 | **Peregangan** | 2×1 2×2 4×2 | Gerakan terpandu 30 detik, ganti gerakan, pengingat | Animasi latihan MedPro | Penuh | Pengingat hanya saat Obsidian terbuka |
| 38 | **Pemulihan harian** | 4×2 4×3 | Lima pertanyaan, skor dengan rumus terbuka, saran umum untuk latihan hari itu | Rehab & Olahraga | Penuh | Nilai subjektif |
| 39 | **Penyakit hari ini** | 4×2 4×3 4×4 | Tebak dari petunjuk, buka jawaban, buka materi, penyakit lain | 815 materi penyakit MedPro | Penuh | Isi belum semua ditinjau klinisi |
| 40 | **Obat hari ini** | 4×2 4×3 | Indikasi, kewaspadaan, hamil, sediaan, buka monografi, favorit | Database obat MedPro | Penuh | Sama dengan database utama, tidak ada database kedua |
| 41 | **EKG hari ini** | 4×3 4×4 6×3 | Tebak irama, ukur dengan dua titik, putar sebagai monitor, strip lain | Sinyal EKG simulasi MedPro | Penuh | Sinyal simulasi, bukan rekaman pasien |
| 42 | **Tantangan radiologi** | 4×3 4×4 6×3 | Geser irisan, tebak temuan, pembahasan | Citra sintetis MedPro | Penuh | Citra sintetis, bukan foto pasien |
| 43 | **Mutiara klinis** | 4×2 4×3 | Klinis, obat, pemeriksaan; simpan, salin, buka materi | Materi MedPro | Penuh | Isi belum semua ditinjau klinisi |
| 44 | **Flashcard** | 2×2 4×3 4×4 | Tampilkan jawaban, nilai ingatan, lanjut | Studio Flashcard | Penuh | Tidak ada yang diketahui |
| 45 | **Kuis singkat** | 4×3 4×4 6×3 | Satu soal, penjelasan, soal berikutnya, pilih sistem | Bank soal MedPro | Penuh | Isi belum semua ditinjau klinisi |
| 46 | **Peta penguasaan** | 4×3 4×4 6×3 | Jumlah yang dikuasai tiap sistem, buka sistemnya | Penyakit yang Anda tandai | Penuh | Mengikuti tanda Anda, bukan nilai ujian |
| 47 | **Jurnal kedokteran** | 4×3 4×4 6×3 | Topik, jenis artikel, artikel terbuka, rak simpan, buka sumber | Europe PMC | Rak dan pencarian terakhir | Judul dan metadata saja, tanpa ringkasan buatan |
| 48 | **Frasa medis** | 4×2 4×3 6×3 | Cari, isi bagian kosong, salin, frasa baru | Frasa medis MedPro | Penuh | Tidak ada yang diketahui |
| 49 | **Internship** | 4×2 4×3 | Stase sekarang, entri logbook, tingkat kemandirian, sisa hari | Kalender dan logbook | Penuh | Jangan menulis identitas pasien di logbook |
| 50 | **Pencapaian** | 2×2 4×2 4×3 | 17 lencana, kemajuan, syaratnya | Catatan belajar, olahraga, dan klinis | Penuh | Tidak ada yang diketahui |

## Pelengkap

| | Widget | Ukuran | Fungsi yang bekerja | Sumber data | Luring | Keterbatasan |
|---|---|---|---|---|---|---|
|  | **Tugas** | 4×2 4×3 4×4 | Tambah, selesaikan, tunda 1 jam, saring, kaitkan pasien dan waktu | Buku jaga | Penuh | Tidak ada yang diketahui |
|  | **Latihan** | 4×2 4×3 | Rencana hari ini, mulai, catat latihan luar, grafik sepekan | Rehab & Olahraga | Penuh | Anjuran umum WHO 150 sampai 300 menit |
|  | **Cari** | 4×1 4×2 4×3 6×2 | Penyakit, obat, ICD, fitur, catatan vault; pencarian terakhir | Indeks MedPro dan nama berkas vault | Penuh | Data pasien sengaja tidak ikut dicari |
|  | **Catatan cepat** | 2×2 4×2 4×3 4×4 | Tersimpan sendiri, kirim ke vault, salin, kosongkan dengan urungkan | Catatan Anda | Penuh | Satu lembar saja |
|  | **Terakhir dibuka** | 4×2 4×3 | Buka lagi, sematkan | Riwayat halaman | Penuh | Tidak ada yang diketahui |
|  | **Fokus** | 2×2 4×2 4×3 | Mulai, jeda, lewati, berhenti, topik, lama sesi, tujuh hari | Pomodoro MedPro | Penuh | Tidak ada yang diketahui |

## Widget 9.x

84 widget lama tetap ada di galeri dengan fungsi aslinya, dan Beranda klasik tidak berubah. Yang punya pengganti di atas (misalnya Agenda hari ini, Pomodoro, Tugas klinis, Kalkulator cepat) tidak dihapus.
