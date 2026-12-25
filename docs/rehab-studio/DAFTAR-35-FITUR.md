# Daftar 35 fitur

Status per 24 Desember 2026, MedPro 9.3.0.

- **Berfungsi**: sudah dijalankan dari awal sampai hasil tersimpan di Chromium dan dibuka di Obsidian Linux.
- **Eksperimental**: berjalan, tetapi ketepatannya pada orang sungguhan belum diketahui.
- **Sebagian diuji**: berjalan dengan masukan tiruan, belum dengan sensor sungguhan.

Jumlah: **31 berfungsi, 3 eksperimental, 1 sebagian diuji, 0 belum dikerjakan.** Tidak satu pun sudah diuji di ponsel sungguhan atau ditinjau klinisi.

| No | Fitur | Status | Letak | Yang bisa dilakukan | Batas |
|---:|---|---|---|---|---|
| 1 | Peta otot interaktif | berfungsi | Pustaka › Peta otot | putar 360°, perbesar, geser, pilih satu atau beberapa otot, cari, label, daftar latihan, tautan ke anatomi 3D | Otot kecil yang menyatu pada model dipilih sebagai kelompok dan layar menyebutkannya. Warna stabilisator tidak ditampilkan karena datanya tidak ada. |
| 2 | Studio gerakan | berfungsi | Detail latihan | putar, jeda, 0,25× sampai 2×, per bingkai, geser waktu, ulang, layar penuh, lima arah pandang, sudut sendi, arah gerak, warna otot, fase kontraksi | 372 latihan belum punya animasi dan diberi label dua pose, satu pose, atau diagram. |
| 3 | Analisis gerak dengan kamera | eksperimental | Gerak › Analisis gerak | kamera depan dan belakang, video, kerangka, sudut, repetisi, tempo, simetri, kejelasan titik, koreksi manual, video berdampingan, delapan gerakan | Belum dicocokkan dengan orang sungguhan. Perlu paket pose 13 MB. |
| 4 | Teknik benar dan keliru | berfungsi | Detail › Kesalahan umum | dua animasi serentak, garis acuan, penggeser, penyebab, dampak, perbaikan, alternatif | Tersedia untuk pola gerak utama. Pola lain memakai daftar periksa teknik. |
| 5 | Penjelajah anatomi latihan | berfungsi | Detail latihan | delapan tab, origo, insersio, inervasi, fungsi, sendi, bidang gerak, tautan ke anatomi, tes khusus, cedera, penyakit, dan program | Data anatomi berasal dari modul Anatomi MedPro yang sudah ada. |
| 6 | Penyusun program latihan | berfungsi | Latihan › Penyusun | tujuan, pengalaman, usia, jadwal, alat, batasan, otot prioritas; hasil bisa diubah; alasan dan sumber dibuka | Berhenti dan menyarankan skrining bila ada gejala atau penyakit tertentu. |
| 7 | Latihan menurut alat | berfungsi | Pustaka › Alat | penjelajah alat, profil rumah, gym, klinik, rumah sakit, kos, perjalanan; ganti latihan | - |
| 8 | Perencana minggu | berfungsi | Latihan › Jadwal | seret antarhari, salin minggu, gandakan, ulangi, hari istirahat, kirim ke Kalender MedPro, pengingat, kalender 3 bulan, rencana dan kenyataan | Pengingat berbunyi hanya saat Obsidian terbuka. |
| 9 | Pencatat beban bertahap | berfungsi | Latihan › Progres beban | beban, repetisi, RPE, RIR, tempo, istirahat, perkiraan 1RM, volume, rekor, lima grafik | Beban tidak dinaikkan otomatis. |
| 10 | Latihan langsung | berfungsi | tombol Mulai | layar penuh, set kini dan sebelumnya, hitung istirahat, superset, drop set, sirkuit, interval, jeda, simpan otomatis, pulih setelah tertutup | Getar dan layar tetap menyala bergantung perangkat; belum dicoba di ponsel. |
| 11 | Peta beban otot | berfungsi | Pulih › Peta beban otot | lima warna, garis waktu, banding minggu, grafik per otot, keluhan, cara menghitung | Menunjukkan riwayat beban, bukan pemulihan biologis. |
| 12 | Kesiapan harian | berfungsi | Pulih › Kesiapan harian | tujuh isian, banding dengan median sendiri, tren 28 hari | Tidak ada skor gabungan. |
| 13 | Pemantau beban latihan | berfungsi | Analitik › Beban latihan | menit × RPE, beban eksternal, 7, 28, 90 hari, intensitas, hubungan dengan tidur, lelah, dan nyeri | Tidak ada persentase risiko cedera. |
| 14 | Lab lari dan jalan | sebagian diuji | Olahraga › Lari & jalan | GPS, laju, split, interval, ketinggian, GPX, rekor, putar ulang, banding rute, penyamaran lokasi | GPS baru diuji dengan lokasi tiruan. Obsidian desktop tidak menyediakan lokasi. |
| 15 | Atlas cedera olahraga | berfungsi | Olahraga › Atlas cedera | 40 cedera, 11 cabang olahraga, peta tubuh, mekanisme, pemeriksaan, tes khusus, tanda bahaya, rehabilitasi, kembali olahraga | Animasi mekanisme cedera tidak tersedia di sumber yang lisensinya jelas. |
| 16 | Dasbor pasien | berfungsi | Klinis › Pasien | profil, tanggal cedera dan operasi, fase, target, nyeri, ROM, MMT, tes, kepatuhan, catatan dokter dan fisioterapis, riwayat revisi | Catatan lama tanpa pasien tidak dihubungkan otomatis. |
| 17 | Peta jalan rehabilitasi | berfungsi | Pasien › Peta jalan | tujuan, latihan, kriteria naik dan mundur, kontraindikasi, catatan, persetujuan pemeriksa | Fase tidak terbuka karena jumlah hari. |
| 18 | Peta nyeri | berfungsi | Pasien › Nyeri | titik, arsir, garis jalaran, NRS, sifat, pencetus, sebelum dan sesudah latihan, peta panas, garis waktu, putar perubahan | - |
| 19 | ROM dan kekuatan | berfungsi | Pasien › ROM & kekuatan | ROM aktif dan pasif, MMT, genggam, dinamometer, dua sisi, target, busur, grafik; ambil dari goniometer Alat Pemeriksaan | Satuan derajat, ordinal, dan kilogram tidak dicampur. |
| 20 | Latihan di rumah | berfungsi | Pasien › Latihan rumah | dosis, jadwal, batas, tanda berhenti, PDF bergambar, halaman HP, QR tanpa identitas, resep dan pelaksanaan | - |
| 21 | Analisis jalan | eksperimental | Gerak › Analisis jalan | video, tanda tumit dan jari, irama, waktu langkah, simetri, sudut per siklus, kalibrasi, dua video | Usulan otomatis harus ditinjau. Angka fase menumpu belum bisa diandalkan. |
| 22 | Permainan rehabilitasi | berfungsi | Rehab › Permainan rehab | delapan permainan dengan tingkat, lama, target, jeda, pendamping, kontras tinggi, riwayat | Manfaat klinis permainan ini belum diuji. |
| 23 | Kembali berolahraga | berfungsi | Olahraga › Kembali berolahraga | tiga tahap, kriteria terpenuhi, belum, dan belum diperiksa, keputusan bersama | Tidak ada izin otomatis. |
| 24 | Penyusun protokol | berfungsi | Rehab › Penyusun protokol | seret fase, dosis, kriteria, versi, draf, tinjau, setujui, JSON, PDF | Protokol yang dipakai pasien tidak berubah saat versi baru dibuat. |
| 25 | Perkembangan dan laporan | berfungsi | Pasien › Perkembangan & laporan | garis waktu, grafik garis, rentang, radar, peta kepatuhan, target, banding video, laporan ke draf CPPT | CPPT baru tersimpan setelah dokter menyimpannya. |
| 26 | Pengelola gambar | berfungsi | Analitik › Gambar latihan | audit, status, gambar rusak dan hilang, kembar, ganti gambar sendiri, sumber dan lisensi, laporan saat build | Status tinjauan medis semuanya masih "belum ditinjau". |
| 27 | Laboratorium perbandingan | berfungsi | Pustaka › Bandingkan | 2–4 latihan, animasi serentak, otot, alat, sendi, keseimbangan, pertimbangan klinis | - |
| 28 | Pengganti latihan | berfungsi | tombol Ganti latihan | sepuluh alasan: alat, terlalu sulit, terlalu mudah, ruangan, waktu, posisi, gerak terbatas, tidak nyaman, nyeri, variasi; tiap usulan membawa alasannya | Nyeri didahului pemeriksaan tanda bahaya. 318 latihan belum punya data posisi tubuh, jadi tidak muncul pada alasan posisi. |
| 29 | Komposisi tubuh | berfungsi | Analitik › Komposisi tubuh | berat, IMT, lingkar, rasio, peta ukur di tubuh, target, banding bulanan, foto dengan persetujuan | Lemak tubuh dari pita ukur adalah perkiraan. |
| 30 | Gizi olahraga | berfungsi | Pulih › Gizi olahraga | kebutuhan energi, cincin makro, minum, hari latihan dan istirahat, sekitar latihan, basis pangan MedPro | Bukan resep diet klinis. |
| 31 | Analisis postur | eksperimental | Gerak › Postur | tiga arah, kisi, garis tegak, titik diseret, kemiringan, kalibrasi, tumpuk foto | Tidak mendiagnosis kelainan struktur. |
| 32 | Studio napas | berfungsi | Rehab › Studio napas | enam pola, paru dan diafragma bergerak, aliran udara, irama diatur, sesak, frekuensi napas, SpO2 manual | Animasi panduan, bukan pengukuran. |
| 33 | Pelatih aktivitas harian | berfungsi | Rehab › Aktivitas harian | 12 aktivitas bertahap, alat bantu, tingkat bantuan, panduan pendamping, risiko jatuh, indeks Barthel | - |
| 34 | Simulator kasus | berfungsi | Rehab › Simulator kasus | 10 kasus, 12 langkah, umpan balik per pilihan, FITT-VP | Belum ditinjau klinisi. Pasien sintetis. |
| 35 | Pusat kendali | berfungsi | Pasien › Pusat kendali | rantai diagnosis sampai laporan, target, perubahan, jadwal, sembilan aksi cepat | Perubahan klinis tidak mengubah program sendiri. |

## Sebelum dan sesudah

Angka 9.2.0 dihitung dari paket dan data versi itu. Angka 9.3.0 berasal dari audit saat build ([AUDIT-GAMBAR.md](AUDIT-GAMBAR.md)).

| Parameter | 9.2.0 | 9.3.0 |
|---|---:|---:|
| Latihan di pustaka | 1.185 | 1.286 |
| Program rehabilitasi | 23 | 48 |
| Latihan bergambar | 708 pustaka, 54 dari 89 rehab | 1.286 |
| Dengan animasi | 0 | 914 |
| Dua pose tanpa animasi | 523 | 239 |
| Satu pose | 185 | 132 |
| Diagram | 0 | 1 |
| Tanpa gambar | 477 pustaka, 35 rehab | 0 |
| Gambar rusak | tidak diperiksa | 0 |
| Petunjuk berbahasa Indonesia | 89 | 1.286 |
| Fitur berfungsi | - | 31 |
| Fitur eksperimental atau sebagian diuji | - | 4 |
| Fitur belum dikerjakan | - | 0 |

Jumlah 1.286 adalah gabungan 1.185 latihan pustaka dan 101 latihan rehab. Gerakan yang sama di kedua daftar masih dihitung dua kali pada 36 kelompok nama.
