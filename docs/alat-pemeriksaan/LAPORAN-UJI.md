# Laporan uji alat pemeriksaan

24 Desember 2026. Obsidian 1.14.4 di Linux, plugin 9.2.0 dengan Alat Pemeriksaan (sekarang bagian dari 9.3.0). Semua pasien, gambar, suara, dan gerakan dalam uji ini sintetis dan berlabel DEMO.

Pemeriksaan lisensi di bangku uji diganti di memori supaya halaman bisa dibuka. Berkas lisensi plugin tidak diubah, dan alur aktivasi lisensi tidak diuji ulang.

## Ringkasan

| Uji | Hasil |
|---|---|
| Uji rumus dan aturan (`npm run test:alat`) | 42 lulus |
| Uji lama MedPro (klinis, pixel, rs, muat, anatomi, resep, kalender, studio, fk, penyakit, f9) | semua lulus |
| Pemeriksaan tipe, build, dan validasi data | lulus |
| 25 alat dijalankan dari persiapan sampai hasil di Obsidian | 25 dari 25 |
| 146 pilihan protokol dinyalakan satu per satu | tidak ada galat, tidak ada aliran yang tertinggal menyala |
| Tata letak 360, 412, 768, 1366 px, tema terang dan gelap | tidak ada isi yang keluar dari layar |

## Jawaban yang diketahui dibandingkan hasil alat

| Alat | Masukan sintetis | Seharusnya | Hasil alat |
|---|---|---|---|
| Ukur luka | elips 24 × 15 mm, digambar bebas | 11,31 cm² | 11,25 cm² |
| Sudut Cobb | kemiringan endplate −16° dan 22° | 38° | 38° |
| Kaliper EKG | RR 800, PR 160, QRS 90, QT 380 ms | sama | 800, 160, 90, 380 ms |
| QTc Bazett | QT 380, RR 800 ms | 425 ms | 425 ms |
| Goyangan berdiri | sinus 0,12 dan 0,20 m/s² | RMS 8,7 dan 14,4 mg | 8,7 dan 14,4 mg |
| Lama fonasi | nada 140 Hz selama 5, 6,5, dan 6 detik | sama | 5,1; 6,6; 6,1 detik; 140 Hz |
| Motorik bicara | 40 suku kata, jarak 180 ms | 5,7 per detik | 40 suku kata, 5,66 per detik |
| Hitung napas | ketukan tiap 3 detik | 20 per menit | 20 per menit |
| Tetesan infus, kamera | video sintetis 50 tetes per menit | 25 tetes dalam 30 detik | 24 kandidat, 48 per menit |
| Bagi garis | ketukan rerata 3% panjang garis ke kanan | 6% dari setengah garis | 4,7–6,3% |
| Waktu reaksi | tekanan tertunda 210–330 ms | median sekitar 270 ms | 267 ms |
| Visus | huruf 6/60 pada 3 m, 3,8 px per mm | 43,6 mm | 43,6 mm, juga saat teks diperbesar 115% dan 130% |

Ketepatan ini berlaku untuk perhitungannya. Ketepatan pada pasien belum diuji.

## Uji alur

| Alur | Hasil |
|---|---|
| Kotak ukur kosong tidak bisa dicatat | lulus |
| CPPT terkunci sebelum hasil ditinjau; hasil DEMO tidak bisa masuk CPPT | lulus |
| CPPT menampilkan pratinjau, lalu mengisi bagian Objektif catatan baru tanpa menyimpannya sendiri | lulus |
| Ekspor PDF, CSV, JSON, Markdown; JSON tanpa identitas | lulus |
| Riwayat dan draf tetap ada setelah plugin dimuat ulang | lulus |
| Mikrofon tertutup saat pindah halaman | lulus |
| Izin kamera dan mikrofon ditolak, sensor tidak ada: pesan jelas dan cara lain ditawarkan | lulus |
| Layar diputar sebelum disentuh: bidang dibuat ulang. Sesudah disentuh: diskalakan dan dicatat pada mutu | lulus |
| Penyegaran latar MedPro tidak menghentikan pemeriksaan | lulus |
| Paket neurologi: maju, lewati, ringkasan | lulus |
| Jendela kedua mengendalikan soal | lulus |
| Remote WebRTC: pasangan kode, angka cocok, izin, perintah | lulus, antara Obsidian dan Chrome pada satu komputer, kode disalin sebagai teks |

## Kesalahan yang ditemukan dan diperbaiki

1. Kode pasangan remote tidak pernah muncul.
2. Kamera infus menghitung ganda karena bingkai video yang sama diproses dua kali.
3. Kotak deteksi kamera infus tidak tepat di atas area yang dihitung.
4. Titik dekat konvergensi berisi 5 dan 7 cm sejak awal. Sekarang kosong.
5. Rasio kardiotoraks dan goniometer bisa dicatat tanpa menggeser garis. Sekarang tidak bisa.
6. Memutar ponsel membuang pemeriksaan yang sedang berjalan.
7. Membuka lagi alat yang hasilnya sudah disimpan menampilkan hasil lama.
8. Balon keterangan Obsidian menutupi rangsang visual.
9. Pilihan protokol terakhir tidak diingat.

## Yang belum diuji

- Ponsel Android dan iPhone nyata: sensor gerak, kamera, mikrofon, pena, dan sentuhan sungguhan.
- Windows dan macOS.
- Remote antara dua perangkat dan pemindaian QR lewat kamera sungguhan.
- Kartu fisik pada layar sungguhan.
- Pasien. Tidak ada validasi klinis.
- Pemakaian memori dan baterai pada sesi panjang di ponsel.

## Daftar periksa 25 alat

| No | Alat | Status | Yang sudah berfungsi | Kalibrasi | Desktop | Android | Validasi klinis |
|---|---|---|---|---|---|---|---|
| 1 | Sensitivitas kontras | perlu kalibrasi | soal adaptif E, HOTV, simbol, kisi; ambang; grafik | ukuran layar | diuji ujung ke ujung | belum diuji | belum ada |
| 2 | Persepsi warna | eksperimental | pelat angka dan simbol, susun, padan, bedakan | - | diuji ujung ke ujung | belum diuji | belum ada |
| 3 | Lapang pandang digital | eksperimental | rangsang acak, uji fiksasi dan kosong, ulang titik terlewat, peta | ukuran layar, wajib | diuji ujung ke ujung | belum diuji | belum ada |
| 4 | Visus dan visus anak | perlu kalibrasi | E, Snellen, HOTV, pengapit, cermin, visus per huruf | ukuran layar, wajib | diuji ujung ke ujung | belum diuji | belum ada |
| 5 | Kecepatan baca | perlu kalibrasi | waktu baca, kata salah, ukuran kritis | ukuran layar, wajib | diuji ujung ke ujung | belum diuji | belum ada |
| 6 | Ketukan jari | alat bantu ukur | satu target dan bergantian, irama, sebaran | - | diuji ujung ke ujung | belum diuji | belum ada |
| 7 | Spiral dan tremor | eksperimental | spiral, bebas, garis, lingkaran, tulisan; simpangan, kecepatan | ukuran layar | diuji ujung ke ujung | belum diuji | belum ada |
| 8 | Waktu reaksi | alat bantu ukur | sederhana, pilihan, tahan respons, suara | - | diuji ujung ke ujung | belum diuji | belum ada |
| 9 | Bagi garis | perlu kalibrasi | arah dan besar simpangan per posisi | ukuran layar | diuji ujung ke ujung | belum diuji | belum ada |
| 10 | Pencoretan visual | eksperimental | 4 bahan, kiri dan kanan, pusat pencoretan | - | diuji ujung ke ujung | belum diuji | belum ada |
| 11 | Goniometer sendi | alat bantu ukur | busur, sensor, foto; rentang gerak | nol sensor | diuji ujung ke ujung | belum diuji; mode sensor perlu dicoba | belum ada |
| 12 | Ukur luka dari foto | perlu kalibrasi | skala, pojok kartu, garis bebas, sampai 4 luka | skala gambar | diuji ujung ke ujung | belum diuji | belum ada |
| 13 | Kaliper EKG | perlu kalibrasi | interval, QTc 4 rumus, ST, putar, luruskan | skala gambar | diuji ujung ke ujung | belum diuji | belum ada |
| 14 | Hitung napas dan nadi | alat bantu ukur | 15, 30, 60 detik atau bebas, napas, nadi, bebas | - | diuji ujung ke ujung | belum diuji | belum ada |
| 15 | Pencatat kontraksi | alat bantu ukur | mulai, selesai, koreksi waktu, linimasa, partograf | - | diuji ujung ke ujung | belum diuji | belum ada |
| 16 | Skoliometer | perlu kalibrasi | empat tingkat, bekukan, peta punggung | nol sensor | diuji ujung ke ujung | belum diuji; mode sensor perlu dicoba | belum ada |
| 17 | Sudut Cobb | alat bantu ukur | sampai 4 kurva, DICOM, anotasi | tidak perlu | diuji ujung ke ujung | belum diuji | belum ada |
| 18 | Rasio kardiotoraks | alat bantu ukur | A, B, C, ulangan, DICOM, anotasi | tidak perlu | diuji ujung ke ujung | belum diuji | belum ada |
| 19 | Hitung tetesan infus | alat bantu ukur | ketukan, kamera, target, selisih | - | diuji ujung ke ujung | belum diuji; kamera perlu dicoba | belum ada |
| 20 | Goyangan berdiri | eksperimental | sensor dan stopwatch, kondisi berdiri | - | diuji ujung ke ujung | belum diuji; mode sensor perlu dicoba | belum ada |
| 21 | Lama fonasi | eksperimental | /a/, /s/ dan /z/, pangkas, stopwatch | derau | diuji ujung ke ujung | belum diuji; mikrofon perlu dicoba | belum ada |
| 22 | Motorik bicara | eksperimental | pa, ta, ka, pa-ta-ka, koreksi batas, ketukan | derau | diuji ujung ke ujung | belum diuji; mikrofon perlu dicoba | belum ada |
| 23 | Gambar jam | alat bantu ukur | goresan, jeda, hapus, pengamatan pemeriksa | - | diuji ujung ke ujung | belum diuji | belum ada |
| 24 | Jejak angka dan huruf | eksperimental | bagian A dan B, waktu, salah, jeda | - | diuji ujung ke ujung | belum diuji | belum ada |
| 25 | Titik dekat konvergensi | alat bantu ukur | 3 percobaan atau lebih, pecah, pulih, gejala | ukuran layar | diuji ujung ke ujung | belum diuji | belum ada |
