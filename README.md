<div align="center">

<img src="docs/logo/medpro-logo.svg" width="96" alt="Logo MedPro">

# MedPro All In One

**Plugin Obsidian untuk dokter & mahasiswa kedokteran Indonesia:** penyakit dengan label **Standar Kompetensi Dokter 2026**, **atlas anatomi 3D** (luka bakar, dermatom, lesi neurologis), **Code Blue**, prosedur klinis, obstetri, pediatri, penyakit tropis, ICD-10 & Fornas, CPPT, surat medis, resep pintar, lab, EKG — semua di satu tempat dengan materi utama yang dapat digunakan luring.

![versi](https://img.shields.io/github/v/release/ahmadwirawan74-ui/Medpro-V2?label=versi)
![lisensi](https://img.shields.io/badge/lisensi-MIT-green)
![Obsidian](https://img.shields.io/badge/Obsidian-%E2%89%A5%201.4.0-0d9488)

<img src="docs/screenshots/klasik-beranda.webp" width="900" alt="Beranda MedPro dengan tampilan 5.13.0 dan ikon medis baru">
</div>

## 12.3.0 — Materi dari 58 buku

[Riwayat perubahan](CHANGELOG.md) · [Audit sebelum dan sesudah](docs/materi/AUDIT.md) · [Progres per buku](docs/materi/PROGRES.md) · [Antrean tinjauan medis](docs/materi/TINJAUAN-MEDIS.md)

- **Lebih banyak materi.** 870 penyakit, 397 obat, 116 panduan pemeriksaan fisik, dan 1.194 templat resep.
- **Lengkap di setiap halaman.** Semua penyakit punya pertanyaan anamnesis beserta maknanya, patofisiologi bertahap, dan interpretasi penunjang. Semua obat punya catatan ginjal, hati, edukasi, dan tips.
- **40 bab pendalaman** dengan kartu, soal, kasus, dan latihan OSCE.
- **Kekuatan tanda klinis.** Sensitivitas, spesifisitas, dan rasio kemungkinan untuk 77 tanda.

## 12.2.0 — Materi dari 38 buku

[Riwayat perubahan](CHANGELOG.md) · [Isi yang ditambahkan dari buku](docs/materi/DARI-BUKU.md)

- **Penyakit, obat, dan pemeriksaan fisik lebih lengkap.** 1.658 tambahan pada 731 penyakit, 274 obat, dan 98 panduan pemeriksaan fisik.
- **Resep dan dosis tambahan.** 41 resep dan 41 regimen dosis, dengan angka yang dicocokkan ke halaman bukunya.
- **Sumbernya terlihat.** Nama buku dan nomor halaman ada di ujung baris yang ditambahkan.

## 12.1.0 — Surgical Skills Lab dan materi dari buku

[Panduan simulator jahit](docs/jahit/PANDUAN.md) · [Laporan dan batasnya](docs/jahit/LAPORAN.md) · [Isi yang ditambahkan dari buku](docs/materi/DARI-BUKU.md)

- **Menjahit dalam 3D.** Dua belas teknik, enam simpul, dan lima belas mode, dimainkan sendiri dan dinilai per gerakan.
- **Materi lebih lengkap.** Tambahan pada penyakit, obat, resep, dan pemeriksaan fisik dengan judul buku dan halamannya.

## 12.0.0 — Radiologi interaktif dan Alat medis 3D

[Pemasangan](INSTALLATION-GUIDE.md) · [Panduan](PANDUAN-PENGGUNAAN.md) · [Riwayat perubahan](CHANGELOG.md) · [Hubungan antarmodul](docs/12.0.0-INTEGRASI.md) · [Status radiologi](docs/radiologi/STATUS-FITUR.md) · [Status alat medis](docs/alat-medis/STATUS-FITUR.md) · [Hasil uji](docs/12.0.0-UJI.md) · [Sumber citra](docs/radiologi/SUMBER-CITRA.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **Alur belajar di setiap penyakit.** Citra, alat, anatomi, diagnosis banding, dan stasiun OSCE dalam satu urutan, lalu kembali ke tempat Anda membaca.
- **Radiologi yang dilatih, bukan dibaca.** 24 kegiatan dan 130 kasus. Jawaban dikunci dulu, baru acuannya dibuka, dan asal setiap citra selalu tertulis.
- **124 alat medis.** 114 bermodel 3D yang bisa diputar, diurai, dirakit, dan dibandingkan, ditambah 19 simulator.
- **Impor citra sendiri.** Gambar, DICOM, NIfTI, dan MetaImage, tetap di perangkat Anda.
- **Tetap ringan.** `main.js` 11,8 MB. Paket citra dan pengenal alat hanya diunduh bila dipasang.

<img src="docs/screenshots/v12-alur.webp" width="900" alt="Alur belajar pada halaman penyakit, sesi membaca foto toraks, dan pembahasannya">

<img src="docs/screenshots/v12-alat.webp" width="900" alt="Meja kerja alat medis, bongkar rakit stetoskop, monitor pasien, dan lapangan steril">

<img src="docs/screenshots/v12-ponsel.webp" width="900" alt="Radiologi dan alat medis di layar HP, terang dan gelap">

Gambar diambil dari plugin yang berjalan di Obsidian. Belum diuji di HP asli, belum ditinjau radiolog, dan bukan alat diagnosis.

## 11.0.0 — Satu alur klinis, Internsip, dan Anatomy Lab

[Pemasangan](INSTALLATION-GUIDE.md) · [Panduan](PANDUAN-PENGGUNAAN.md) · [Riwayat perubahan](CHANGELOG.md) · [Letak lama ke baru](docs/11.0.0-FEATURE-MAP.md) · [Hasil uji](docs/11.0.0-QUALITY-REPORT.md) · [Performa](docs/11.0.0-PERFORMANCE.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **Menu menjadi tujuh kelompok.** Tidak ada halaman yang hilang. Letak lamanya tercantum di Semua fitur.
- **Pilih pasien sekali.** Resep, kalkulator, lab, SBAR, dan CPPT mengikuti pasien yang sama, dan isian tiap pasien disimpan terpisah.
- **Data dikoreksi, akibatnya terlihat.** Hitungan, draf, dan resep yang memakai angka lama ditunjukkan. Dokumen final tidak diubah.
- **Internsip.** 75 fitur untuk stase rumah sakit dan puskesmas, dari logbook tanpa identitas pasien sampai portofolio. Ini alat bantu pribadi, bukan aplikasi resmi Kemenkes.
- **Anatomy Lab.** Model yang lebih halus dan lebih kecil, dua belas cara berlatih, peta penguasaan, dan pilihan HD.
- **Tetap ringan.** `main.js` 10,0 MB, lebih kecil daripada 10.0.1, dan paket besar baru diunduh saat dipakai setelah ukurannya ditampilkan.

<img src="docs/screenshots/v11-klinis.webp" width="900" alt="Beranda, ruang pasien, panel cepat di samping CPPT, dan dampak koreksi data di MedPro 11">

<img src="docs/screenshots/v11-anatomi.webp" width="900" alt="Anatomy Lab: jelajah otot, latihan menyebut nama, peta penguasaan, dan kasus klinis">

<img src="docs/screenshots/v11-internsip.webp" width="900" alt="Internsip: ringkasan, denah rumah sakit, jadwal kelompok, dan mini project">

<img src="docs/screenshots/v11-ponsel.webp" width="900" alt="MedPro 11 di layar HP, terang dan gelap">

Gambar diambil dari plugin yang berjalan di Obsidian, dengan data DEMO. [Semua tangkapan layar](docs/screenshots/11.0.0/README.md). Belum diuji di HP asli, dan isi medisnya belum ditinjau klinisi.

## 10.0.1 — Lebih ringan dan aman dipasang di HP

[Pemasangan](INSTALLATION-GUIDE.md) · [Riwayat perubahan](CHANGELOG.md) · [Hasil pengukuran](docs/widget-studio/LAPORAN-PERFORMA.md) · [Hasil uji](docs/widget-studio/LAPORAN-UJI.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **Pemasangan lewat BRAT di HP.** `main.js` turun dari 35 MB menjadi 10 MB. Gambar dan model anatomi diunduh satu kali sesudah plugin terpasang.
- **Diam bila tidak dipakai.** Kartu Beranda bergerak saat disorot atau disentuh. Beban Beranda yang didiamkan turun dari 190% menjadi di bawah 10% satu inti prosesor.
- **Lebih cepat.** Di komputer uji tanpa kartu grafis, Beranda terbuka hampir lima kali lebih cepat daripada 10.0.0, dan pindah halaman sekitar dua kali lebih cepat.
- **Tidak ada data yang berubah.** Catatan, pasien, progres, game, akun, dan paket tetap sama.

Belum diuji di HP asli dan Windows.

## 10.0.0 — Beranda widget dan satu alur kasus

[Pemasangan](INSTALLATION-GUIDE.md) · [Panduan widget](docs/widget-studio/PANDUAN-WIDGET.md) · [Alur kasus](docs/widget-studio/ALUR-KASUS.md) · [Riwayat perubahan](CHANGELOG.md) · [Hasil uji](docs/widget-studio/LAPORAN-UJI.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **Beranda yang bisa disusun.** 56 widget baru dan 84 widget lama, tujuh preset, tumpukan, galeri dengan pratinjau hidup, dan susunan terpisah untuk komputer, tablet, dan ponsel. Beranda 9.x tetap ada sebagai Beranda klasik.
- **Sepuluh widget utama.** Cuaca dengan langit yang sebenarnya, organ 3D, peta kesehatan Indonesia, sisa jaga, agenda, alat periksa, kebun belajar, saran harian, bola dunia, dan ruang kerja mini.
- **Satu kasus, satu alur.** Yang berubah sejak terakhir dilihat, asal setiap angka, dampak koreksi, empat dokumen dari temuan yang sama, papan keputusan, hasil susulan, putar ulang, dan tutup jaga.
- **HP dan komputer.** Catatan yang diubah di dua perangkat disimpan dua-duanya sampai Anda memilih. Pembaruan dicoba dulu pada salinan data.
- **Privasi.** Nama pasien di kartu Beranda disamarkan secara bawaan. Tidak ada data pasien yang dikirim ke layanan cuaca, peta, atau jurnal.

<img src="docs/screenshots/v10-beranda.webp" width="900" alt="Beranda 10: preset Utama, Klinis, dan Kebugaran">

<img src="docs/screenshots/v10-widget.webp" width="900" alt="Sepuluh widget utama, termasuk ruang kerja siang dan malam serta cuaca senja dan hujan">

<img src="docs/screenshots/v10-ponsel.webp" width="900" alt="Beranda di ponsel, tema terang dan gelap">

<img src="docs/screenshots/v10-alur.webp" width="900" alt="Alur kasus: telusuri angka, dampak koreksi, papan keputusan, tutup jaga, putar ulang, dan beda versi HP dan PC">

Gambar diambil dari plugin yang berjalan, dengan data DEMO. Belum diuji di HP asli, dan isi medisnya belum ditinjau klinisi.

## 9.3.0 — Rehab & Olahraga dan Alat Pemeriksaan

[Pemasangan](INSTALLATION-GUIDE.md) · [Panduan rehab](docs/rehab-studio/PANDUAN-PENGGUNA.md) · [Panduan 25 alat](docs/alat-pemeriksaan/PANDUAN-25-ALAT.md) · [Riwayat perubahan](CHANGELOG.md) · [Hasil uji](TEST-REPORT.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **1.286 latihan, semuanya bergambar.** 914 berupa animasi 3D yang bisa diputar, diperlambat, dan dilihat dari semua sisi. Langkahnya berbahasa Indonesia.
- **Mode pribadi.** Penyusun program, jadwal, latihan langsung, beban per otot, lari dengan GPS atau GPX, gizi, dan ukuran tubuh.
- **Mode klinis.** Peta jalan rehabilitasi, peta nyeri, rentang gerak, latihan rumah bergambar, 48 program, penyusun protokol, dan laporan ke draf CPPT. Terpisah dari data pribadi.
- **Kamera dan video.** Repetisi, sudut sendi, irama jalan, dan postur, diproses di perangkat. Masih eksperimental.
- **Belajar.** Atlas 40 cedera olahraga dan 10 simulasi kasus rehabilitasi.
- **Alat Pemeriksaan.** 25 alat ukur di layar, sensor, kamera, dan mikrofon, dengan kalibrasi, putar ulang, dan perbandingan.

<img src="docs/screenshots/v93-rehab.webp" width="900" alt="Pustaka latihan, detail latihan dengan anatomi, pusat kendali pasien, dan perbandingan latihan">

<img src="docs/screenshots/v93-ponsel.webp" width="900" alt="Rehab dan olahraga di ponsel: beranda, pustaka, detail latihan, dan pasien">

<img src="docs/screenshots/v93-alat.webp" width="900" alt="Alat Pemeriksaan: halaman utama, putar ulang spiral, goniometer, dan sudut Cobb">

Gambar diambil dari plugin yang berjalan, dengan data DEMO. Isi medis belum ditinjau klinisi, dan alat ukurnya belum divalidasi untuk diagnosis.

## 9.2.0 — Pixel Hospital dan tampilan game baru

[Pemasangan](INSTALLATION-GUIDE.md) · [Cara bermain](PIXEL-GAME-PANDUAN-BERMAIN.md) · [Riwayat perubahan](CHANGELOG.md) · [Hasil uji](TEST-REPORT.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **Pixel Hospital.** Satu kunjungan pasien dari menyapa sampai memantau. Pertanyaan bisa diketik sendiri, tekanan darah diukur dengan memompa manset, dan bunyi jantung dicari dengan stetoskop. Setelah itu ada diagnosis banding, resep simulasi, edukasi, SOAP, dan evaluasi.
- **Skills Lab.** 15 keterampilan pemeriksaan tanpa nilai, tebak bunyi paru, dan tebak bunyi jantung.
- **Seluruh game satu gaya.** Bingkai kayu, 190 lambang piksel, layar judul, tema terang dan gelap. Karakternya tetap karakter 9.1. Tampilan lama bisa dipilih di Pengaturan game.
- **Ponsel.** Tombol arah tidak lagi menutupi tombol lain, dan rekam medis bisa dipakai saat ponsel mendatar.

<img src="docs/screenshots/v92-pixel-hospital.webp" width="900" alt="Layar judul, anamnesis, pengukuran tekanan darah, auskultasi paru, dan pemeriksaan tenggorok di ponsel">

<img src="docs/screenshots/v92-panel.webp" width="900" alt="Rekam medis, pembahasan kasus, dan ponsel game dalam tampilan Petualangan, terang dan gelap">

Gambar diambil dari game yang berjalan di Chromium. Satu kasus sudah lengkap, dua lagi masih cuplikan. Semuanya berstatus draf dan belum ditinjau dokter, jadi nilainya tidak masuk statistik resmi.

## 9.1.0 — Resep, racikan, dosis, obat, penyakit, dan kalender dokter

[Pemasangan](INSTALLATION-GUIDE.md) · [Riwayat perubahan](CHANGELOG.md) · [Hasil uji](TEST-REPORT.md) · [Keterbatasan](KNOWN-LIMITATIONS.md) · [Kelengkapan obat](DRUG-COVERAGE-REPORT.md) · [Kelengkapan penyakit](DISEASE-COVERAGE-REPORT.md)

- **Resep.** Klasik tetap tampilan utama. Jalan pintasnya membuka racikan, 18 pemeriksaan keamanan, jadwal minum, templat, dan latihan dengan pasien fiktif. Lembar resep punya 4 gaya dan bisa dicetak A5, A4, atau F4.
- **Racikan** puyer, kapsul, dan oral cair, dengan dosis per bungkus dan pembulatan yang Anda pilih.
- **Dosis.** Langkah hitungan, konversi antarsediaan, dan latihan membaca spuit.
- **Obat.** Daftar bergambar, ringkas, atau tabel. Data label resmi FDA untuk 64 obat. Interaksi sebagai jaringan atau matriks.
- **Penyakit.** Seluruh 815 materi kini punya pemeriksaan penunjang, tanda bahaya, prognosis, jadwal kontrol, dan pencegahan. Catatan anak, hamil, menyusui, dan lansia ada di 786 penyakit. Tata laksana dapat dibaca per tahap, pembanding penyakit memuat 14 parameter. Nama obat di tata laksana dapat ditekan.
- **Pusat referensi** mengumpulkan semua sumber dan menunjukkan bagian yang belum bersumber.
- **Kalender dokter.** Delapan tampilan, tulis jadwal dengan kalimat, jadwal dinas kelompok yang bisa disusun otomatis, tukar dinas, rencana belajar, rotasi internship, tugas, kebiasaan, dan statistik. Impor dan ekspor ICS, Excel, CSV, PDF, dan gambar.

<img src="docs/screenshots/v91-kalender.webp" width="900" alt="Kalender bulan, susunan Perencana, jadwal dinas kelompok, dan tampilan HP">

<img src="docs/screenshots/v91-resep.webp" width="900" alt="Resep Klasik dengan jalan pintas, lembar resep, pemeriksaan keamanan, dan racikan di HP">

<img src="docs/screenshots/v91-penyakit.webp" width="900" alt="Tata laksana per tahap, tautan obat, pembanding penyakit, dan materi yang dilengkapi">

Gambar memakai data contoh pada simulasi Obsidian di Chromium. Isi medis baru belum ditelaah klinisi.

## 9.0.0 — Tampilan 5.13.0 kembali, 70 fitur interaktif baru

[Pemasangan](INSTALLATION-GUIDE.md) · [Panduan](PANDUAN-PENGGUNAAN.md) · [Riwayat perubahan](CHANGELOG.md) · [70 fitur](FEATURE-GALLERY.md) · [Hasil uji](TEST-REPORT.md) · [Keterbatasan](KNOWN-LIMITATIONS.md)

- **70 fitur baru atau ditingkatkan**, dari papan diagnosis banding, meja komando IGD, dan atlas yang bisa dioperasikan sampai penyusun kasus sendiri. Buka **Studio & simulator** untuk melihat semuanya.
- **Pixel Clinic: karier dokter.** Tujuh jenjang, sif, tugas, dan operan.
- **Pusat modul** untuk mematikan modul, memasang paket aset, dan melihat penyimpanan. **33 widget** opsional di beranda.
- **Tampilan 5.13.0 kembali di semua halaman**: tata letak, urutan tab dan menu, warna, huruf, dan animasinya. 71 berkas gaya 5.13.0 dipakai tanpa diubah. Tema yang dibuat sesudahnya dihapus.
- **Fitur 6.0–8.0 tetap ada** dan dipasang di dalam tampilan itu: penjelajah penyakit, lembar obat, ruang kerja resep, 14 alat klinis, Rehab & Olahraga, dan Pixel Clinic 6.5. Tab dan menu baru berada sesudah yang asli.
- **Baru**: patofisiologi interaktif, pencarian di dalam materi, kuis dengan tingkat keyakinan dan performa per topik, riwayat hasil kalkulator, serta ikon medis SVG di semua halaman.
- **Terang dan gelap, laptop dan HP.** Lisensi, akun, database medis, rumus, dan data pengguna tidak berubah.

<img src="docs/screenshots/klasik-modul.webp" width="900" alt="Materi penyakit, lembar obat, resep, dan patofisiologi interaktif">

<img src="docs/screenshots/klasik-hp.webp" width="900" alt="Beranda, Penyakit, Obat, dan Resep di layar HP, terang dan gelap">

<img src="docs/screenshots/v9-atlas.webp" width="900" alt="Stetoskop, mikroskop, EKG 12 sadapan, dan irisan CT di MedPro 9">

<img src="docs/screenshots/v9-simulasi.webp" width="900" alt="Pasien virtual, simulasi bencana, rakit simulasi, dan Pixel Clinic di MedPro 9">

Gambar memakai data contoh pada simulasi Obsidian di Chromium. Isi medis baru di 9.0 belum ditelaah klinisi.

## 7.0.0 — Beranda yang bisa diatur · Rehab & Olahraga

[Catatan rilis 7.0.0](docs/RILIS-7.0.0.md) · [Panduan Rehab & Olahraga](docs/REHAB-7.0.0.md)

- **Beranda baru berbasis widget.** Ketuk **Sesuaikan beranda** untuk menyeret widget, mengubah ukuran (kecil, sedang, besar, penuh), menyembunyikan, atau menambah widget dari galeri. Pilih **Preset** (Belajar harian, UKMPPD intensif, Koas di bangsal, Jaga IGD, Puskesmas/FKTP, Rehab & kebugaran, Minimalis) dan **Gaya** (enam latar sapaan, kerapatan, sudut kartu, nama panggilan). Tata letak disimpan per mode Belajar/Klinis dan terpisah untuk HP dan layar lebar.
- **Sapaan dengan ringkasan angka**: XP hari ini, hari beruntun, kartu jatuh tempo dan menit latihan minggu ini (mode Klinis: pasien aktif, antrean poli, IGD). Widget baru: **Catatan cepat** dan **Rehab & olahraga**.
- **Logo MedPro baru**: huruf “M” yang sekaligus gelombang EKG di sidebar, bilah atas, layar masuk dan ikon ribbon/tab Obsidian.
- **Rehab & Olahraga** (menu Klinik & obat): 23 program rehabilitasi bertahap berbahasa Indonesia (punggung bawah, leher, bahu, frozen shoulder, tennis elbow, OA lutut, patelofemoral, ACL, sprain, fasiitis plantaris, Achilles, pascastroke, Parkinson, jantung, paru, diabetes, hipertensi, obesitas, osteoporosis, lansia, kehamilan, kanker, dekondisi) lengkap dengan tanda bahaya, kriteria naik fase dan rujukan pedoman.
- **Pemutar sesi** dengan set/repetisi, timer tahan dan istirahat, ganti sisi, bacakan langkah, skala nyeri dan RPE, layar tetap menyala, XP dan jurnal.
- **Pustaka 1.185 latihan**: 89 latihan rehab berbahasa Indonesia + 708 latihan berilustrasi RepDB (pose awal/puncak, otot, alat, keamanan) + 477 metadata MoveKit. Filter kelompok otot bergambar, alat, tingkat, keamanan lutut/punggung/bahu dan “ramah rehab”. Paket gambar (±8 MB) diunduh sekali dari Release lalu dipakai luring.
- **Resep latihan**: skrining pra-partisipasi ACSM, zona Karvonen + RPE + uji bicara, tabel FITT-VP (aerobik, kekuatan, kelenturan, neuromotor), catatan per penyakit, kalori MET, IMT Asia-Pasifik dan perkiraan 1RM.
- **Tes fungsional** dengan stopwatch: 6MWT (prediksi Enright & Sherrill), TUG, 30-second chair stand (norma STEADI), 5× sit-to-stand, kecepatan jalan, kekuatan genggam & SPPB (AWGS 2019), SARC-F/SARC-CalF. **Jurnal**: grafik menit aerobik 8 minggu, tren nyeri, ekspor ke catatan.
- Program bisa **diberikan ke pasien** dan dicetak sebagai **PDF handout** berkop klinik, disalin ke WhatsApp, atau disimpan sebagai rutinitas sendiri. Halaman penyakit terkait kini punya tombol **Rehab & latihan**.

<img src="docs/screenshots/medpro70-rehab.png" width="900" alt="Rehab & Olahraga: program, pustaka bergambar dan pemutar sesi">

## 6.5.0 — Pixel Clinic · Living Medical City

[Panduan dan cakupan fitur](docs/PIXEL-CLINIC-6.5.0.md) · [Rilis 6.5.0](docs/RILIS-6.5.0.md) · [Pengujian](docs/UJI-6.5.0.md) · [GitHub](PANDUAN-GITHUB.md)

Pilih **Pixel Clinic (game)** di MedPro. Buka **Pasien** untuk latihan dari bank 530 kasus atau pilih **Akademi** untuk OSCE, kuis, prosedur dan evaluasi. Saat berjalan, tekan **Y** atau ketuk **Sentosa**. Tombol **G** membuka tas.

- Di **Garasi → Bengkel**, atur cat motor dan mobil serta warna helm. Di **Ponsel → Darurat**, terima panggilan untuk menjalankan misi ambulans.
- Ketuk **Jaga** lalu pilih penanda **Sif** atau **Garasi**. Gunakan **Bangsal** untuk visite dan **Ponsel → GPS** untuk mencari gedung di timur.
- Buka Ponsel untuk panggilan lapangan, GPS, relasi petugas, antrean dan jurnal. Jelajahi enam ruang tambahan.
- Lakukan konsultasi dari dialog sampai SBAR, jadwalkan kontrol lalu tinjau kronologi dan kartu kesalahan dengan FSRS.
- Atur kualitas grafis dan joystick. Pindahkan progres secara manual melalui tiga slot vault.

Game memakai skenario pendidikan dan data fiktif. Referensi radiologi daring bersifat opsional. Progres latihan disimpan terpisah dari rekam medis dan resep klinis.

<img src="docs/screenshots/medpro62-editor.png" width="900" alt="Editor rumah sakit Pixel Clinic">

## 6.0.0 — Beranda Belajar dan Klinis

[Panduan GitHub](PANDUAN-GITHUB.md) · [Catatan rilis 6.0.0](docs/RILIS-6.0.0.md)

- **Belajar** menampilkan progres XP tujuh hari, agenda, Pomodoro, Studio Flashcard, dan pintasan materi serta kuis dari ilustrasi jantung, paru-paru, dan otak.
- **Klinis** menghubungkan antrean, catatan CPPT, visite, serah terima SBAR, alat per sistem, farmasi, dan kegawatdaruratan.
- **Atur** menyimpan hingga sepuluh pintasan per mode di perangkat. Gunakan **Semua fitur** untuk menemukan modul lain. Navigasi, formulir, kartu, dan tema terang atau gelap memakai gaya bersama di desktop dan HP.
- Ilustrasi organ di beranda adalah penunjuk topik. Gunakan **Atlas 3D** untuk membuka model anatomi interaktif.

<img src="docs/screenshots/medpro60-klinis.png" width="900" alt="Beranda Klinis dengan tema gelap, alat respirasi dan pintasan pelayanan">

Kedua gambar menggunakan data contoh dalam simulasi tampilan Obsidian di Chromium.

**Pembaruan dari versi sebelumnya** — Cadangkan vault, nonaktifkan plugin, lalu salin tujuh berkas aplikasi ke `.obsidian/plugins/medpro-all-in-one/` tanpa menghapus `data.json`. Lihat [petunjuk pemasangan](BACA-INI-RILIS.txt) dan [cakupan pengujian](docs/UJI-6.5.0.md).

Untuk membangun dari kode sumber, jalankan `npm ci`, `bash build-css.sh`, `npm run validate`, `npm run test:f9`, lalu `npm run build` dari akar proyek.


> **Pemberitahuan (disclosures):**
> - **Perlu akun** untuk akses penuh — akun dibuat oleh admin MedPro setelah verifikasi STR/SIP/KTM (tidak ada pendaftaran mandiri).
> - **Perlu paket langganan aktif** untuk akses penuh (bulanan, 6 bulan, 1 tahun, atau seumur hidup). **Semua paket gratis** untuk akun terverifikasi. MedPro tidak dijual. Paket dipakai admin untuk memantau siapa saja yang memakainya, karena isinya untuk dokter, bukan orang awam. Data yang diterima admin tertulis di bagian [Privasi](#-privasi).
> - **Akses jaringan:** cek lisensi ke server Google Apps Script admin (tanpa data pasien); widget Beranda yang mengambil cuaca dan kualitas udara dari Open-Meteo, peringatan cuaca dan gempa dari BMKG, radar hujan dari RainViewer, jurnal dari Europe PMC, serta data Bank Dunia bila diminta (rinciannya di [SUMBER-DATA-DAN-API.md](docs/widget-studio/SUMBER-DATA-DAN-API.md)); gambar medis berlisensi bebas dari Wikimedia Commons saat atlas pertama kali menampilkannya (lalu disimpan offline); gambar penyakit dari Wikipedia/Wikimedia Commons saat halaman penyakit dibuka (yang dikirim hanya nama penyakit, bisa dimatikan di menu ⋯ kartu Gambar); dan pengiriman ke SATUSEHAT/PCare **hanya** bila Anda mengisi kredensial dan menekan tombol kirim. **Peta GeoHealth** bekerja tanpa internet; peta dasar online OpenFreeMap bersifat opsional (mati secara bawaan) dan bila dinyalakan memuat ubin peta dari `tiles.openfreemap.org`.

---

## ✨ Fitur

| Bagian | Isi |
|---|---|
| 🗂️ **Studio Flashcard + FSRS (5.13)** | Flashcard dari **materi apa saja** (penyakit, bagian, obat, pemeriksaan fisik, catatan RemNote, catatan Obsidian `#flashcards`, image occlusion) — **berurutan, acak, atau jatuh tempo dulu**, disimpan sebagai dek. Jadwal **FSRS** (10 menit → 1 jam → hari → bulan), layar kartu membalik dengan geser di HP, statistik, **pengingat** (notifikasi, status bar, .ics kalender), dan **sinkron HP ↔ laptop** lewat catatan di `MedPro/Kartu/` dengan **log penyimpanan, cadangan harian & Pulihkan**. |
| 📒 **20 fitur catatan RemNote (5.13)** | Tautan obat & pemeriksaan fisik di catatan, catatan per bab di Materi lengkap, tautkan/lepas sendiri, label SKDI, catatan OSCE, Pixel Clinic (Catatanku & koin belajar), cari dengan ejaan bebas, sesi fokus 15 menit, soal kasus, bandingkan penyakit, ujian UKMPPD berwaktu, dengarkan catatan, image occlusion dari vault/Atlas 3D (oval, grup, berurutan, ketik jawaban), target belajar, impor ulang cerdas & ekspor ke RemNote. |
| 📒 **Catatan RemNote + image occlusion (5.12)** | Impor ekspor RemNote (.zip JSON) di halaman **Catatan RemNote**: catatan tertaut otomatis ke penyakit MedPro (tab *Catatan RemNote* di halaman penyakit, kartu di bagian klinis), **kartu hafalan** (tanya-jawab, cloze, **image occlusion**, jadwal RemNote ikut dipakai), **kuis pilihan ganda dari catatan**, dan **image occlusion buatan sendiri** dari gambar apa saja. Tersimpan di vault (`MedPro/RemNote/`); data akun RemNote tidak disimpan. |
| 🗺️ **Data SKI 2023 di peta (5.12)** | GeoHealth menambah 7 topik per provinsi dari *Laporan Tematik Survei Kesehatan Indonesia 2023* (Kemenkes): stunting balita, hipertensi, diabetes, depresi, masalah gigi & mulut, antimikroba tanpa resep, jaminan kesehatan — terhubung ke halaman penyakit & bagian klinis. Sumber & batasan: `assets/geo/SUMBER-DATA-SKI2023.md` |
| 🎮 **Pixel Clinic 5.1 (5.12)** | **Karakter chibi** baru (gaya Klasik tetap ada), **rak buku/rak obat/lemari/meja & kursi digambar ulang**, benda dirapikan ke tempatnya; **8 mini-game baru** (jahit luka, triase START, pewarnaan Gram, ukur CTR, dosis sirup anak, Isi Piringku, senam pagi, susun balok) dan **12 sistem baru** (kebun TOGA, telekonsultasi, penyuluhan, kotak saran, hadiah pasien, album pasien, emote, antrean prioritas, radio lobi, rapor mingguan, studio foto, pekan kesehatan); **layar penuh (⛶/F) & HUD ringkas (👁/H)** untuk HP. |
| 🎮 **Pixel Clinic 5 — klinik hidup (5.11)** | **35 fitur baru**: buka–tutup klinik kapan saja lewat **Papan Jam Praktik** di lobi & tombol **O** (jam praktik, istirahat siang, hari libur, buka otomatis, lembur +15%, janji temu besok), klinik tutup terasa nyata (staf pulang, lampu padam, layar antrean & gedung kota berubah), ritme kedatangan pasien realistis; **kebersihan** (noda & sampah dari lalu-lalang, petugas kebersihan), kebutuhan pasien (haus/bosan) dan **rating ★ & ulasan**; hampir semua benda bisa dipakai (handrub, dispenser, lampu & AC nyala/mati, layar antrean, **rak brosur 8 leaflet Kemenkes**); **11 mini-game dari alatnya**: pilah limbah medis, rantai dingin vaksin, stok FEFO, mikroskop BTA, sentrifus, urutan tabung flebotomi, tetesan infus, terapi oksigen, IMT & status gizi, kuis tulang, sterilisasi alat. Tampilan lebih halus: garis tepi selektif & sorot tepi pada semua sprite, bayangan lembut. |
| 🗺️ **Data Kemenkes di peta + MedPro terhubung (5.10)** | **Data epidemiologi resmi per provinsi bawaan** dari *Profil Kesehatan Indonesia 2025* (Kemenkes, tabel lampiran; diekstrak & divalidasi terhadap baris total) — peta langsung terisi tanpa impor: **TBC** (CNR, kasus, treatment coverage), **malaria** (API 2021–2025 dengan ambang resmi, kasus, eliminasi), **HIV**, **kusta** (NCDR, MB), **pneumonia balita**, **leptospirosis**, **filariasis**, **kematian ibu**, **imunisasi dasar lengkap**, **puskesmas** (jumlah, rawat inap, rasio), **air minum, sanitasi & rumah layak huni**; DBD sebagai angka nasional. Kartu topik (KPI nasional, materi & bagian terkait, latihan Pixel Clinic), **profil kesehatan per provinsi**, tren antarprovinsi. **Saling terhubung**: halaman penyakit punya tombol *Peta Indonesia* & kartu *Situasi di Indonesia*, bagian klinis menampilkan *Data Indonesia*, Ctrl K menemukan topik peta & provinsi. **Sidebar baru**: menu per kelompok yang bisa diciutkan, ikon berwarna, *Terakhir dibuka*, kartu *Peta kesehatan*, Pusat kerja berbentuk kisi; di HP laci tidak lagi tertutup navigasi bawah. Sumber & batasan: `assets/geo/SUMBER-DATA-KEMENKES.md` |
| 🫀 **Anatomi 3D 5.8 — 40 fitur klinis, citra, belajar & mengajar** | **Simulator klinis**: lintasan jarum tindakan lapis demi lapis (pungsi lumbal, torakosentesis, WSD, perikardiosentesis, CVC), lesi saraf tepi dengan pose anggota gerak, teritori stroke, koroner & EKG STEMI, gerak bola mata & palsi, refleks & miotom, insisi bedah, pelvimetri & mekanisme persalinan, otot agonis/antagonis di ROM. **Citra & PF**: potongan bergaya CT/MRI (jendela, T1/T2), USG tiruan, kuis irisan, proyeksi organ di kulit, perkusi virtual bersuara, saraf kutaneus vs dermatom, saraf otonom. **Belajar**: tur diseksi terpandu, segmen paru & Couinaud, odontogram pasien (DMF-T, simpan ke catatan), kartu O-I-N-A + animasi gerak, peta penguasaan + pengulangan berjarak, jembatan keledai, variasi anatomi, model anak & bayi, ♂/♀ berdampingan, pita suara & Cormack–Lehane. **Mengajar & berbagi**: mode mengajar (laser, coretan, slide, QR), sematkan tampilan ke catatan (`obsidian://` & blok ` ```medpro-anat``` `), label gaya atlas + ekspor pelat, ekspor STL/GLB, urungkan/ulangi, bahasa label + lafal Latin, palet buta warna & warna kulit, muat lebih cepat (web worker). |
| 🫀 **Anatomi 3D 5.7 — tubuh lengkap, regio lengkap & tampilan baru** | **Model perempuan diganti dengan tubuh LENGKAP** (komposit Z-Anatomy/BodyParts3D yang dibentuk ulang ke tubuh perempuan + organ reproduksi, payudara & plasenta HRA; HD 7,2 juta / Ringan 1,8 juta segitiga, 1.847 struktur) — semua 40 mode kini jalan di model perempuan. **Penampang padat** (potongan berwarna jaringan, bukan kopong), potongan sagital diperbaiki, irisan aksial **seperti CT** + **label irisan** & level vertebra. **Regio lengkap**: mata & orbita, hidung & sinus, **mulut & gigi (odontogram FDI)**, **faring & laring (laringoskopi, krikotirotomi)**, telinga, leher & tiroid, lambung, kandung kemih, bahu, tangan, kaki, tulang belakang, KGB. Mode baru **Saraf kranial & jaras penglihatan** (12 saraf, cara periksa, tanda lesi, simulasi defek lapang pandang, kuis kasus). **Diseksi lapis demi lapis**, kubus orientasi 3D, dok lapisan, nama saat kursor diam, pintasan keyboard. |
| 🫀 **Anatomi 3D 5.6 — model perempuan & fitur klinisi** | Tombol **♂/♀**: model organ perempuan **HRA/HuBMAP** (CC BY 4.0, 888 struktur: rahim, tuba, ovarium, payudara, plasenta & tali pusat, otak ±280 parsel, ginjal, hati per segmen, mata, lutut) dengan nama & penjelasan klinis Indonesia. **Studio organ** (penanda berlabel, urai/explode, kupas lapis, potong, putar otomatis, kuis ketuk bagian), **Penalaran klinis** (keluhan & 9 regio perut → diagnosis banding, tanda bahaya, pemeriksaan awal; organ menyala di 3D), **Obgin klinis** (ektopik, histerektomi & ureter, skrining serviks, SADANIS, perdarahan antepartum, torsio, prolaps, tinggi fundus), **Urai** di mode Jelajah, label penanda anti-tumpuk, panggung 3D lengket di HP. |
| 🗺️ **Indonesia Health Map / GeoHealth (5.5)** | **Peta Indonesia interaktif di Beranda** (MapLibre GL JS, tanpa internet): 38 provinsi & 514 kab/kota, klik provinsi untuk masuk ke kab/kota, popup data wilayah, legenda dinamis, layar penuh, lokasi saya. Data nyata bawaan: **penduduk, luas, kepadatan, rasio jenis kelamin** (Kepmendagri 2025, BIG 2024). Halaman **GeoHealth**: sebaran penyakit (koroplet per 100.000, lingkaran jumlah kasus, heatmap), fasilitas kesehatan (kluster, area jangkauan, wilayah tanpa fasilitas), analitik epidemiologi, kesehatan lingkungan, perbandingan hingga 4 wilayah. Sejak 5.10 data penyakit & puskesmas **per provinsi** dari Kemenkes sudah dibundel; data kab/kota & titik fasilitas **diimpor lewat CSV dengan sumber wajib**; contoh DEMO selalu berlabel. Hanya data agregat — tanpa lokasi pasien, angka kecil disamarkan |
| 💊 **Obat lengkap & HP lebih ringan (5.4)** | Halaman obat dengan **alur kerja** (indikasi → dosis → keamanan → interaksi → resep → edukasi) yang otomatis memeriksa pasien aktif (hamil, menyusui, usia, eGFR, daftar cek interaksi); tab **⚙️ Farmakologi** dengan profil **109 golongan** (343 dari 347 obat — mekanisme, penggunaan, efek samping, perhatian, mutiara klinis; tanpa dosis karangan); tab **🩺 Pemakaian klinis** berisi semua penyakit + baris resep yang bisa dimuat sekali ketuk; FAQ & cek interaksi cepat · Tampilan **HP** diperbaiki (bilah atas, kartu tidak terpotong, layar penuh tanpa area putih, tombol **Aa** benar-benar mengubah isi materi, daftar panjang lebih ringan) · **tema lama dihapus** agar plugin lebih ringan. |
| 📐 **Ringkas, kutipan harian & animasi (5.3)** | Beranda **muat satu layar PC**, kartu lebih kecil, banner modul lebih pendek; **kutipan & tips yang berganti setiap hari** (kutipan semangat, tips farmakoterapi, tips pemeriksaan fisik); **animasi halus** (kartu muncul bertahap, maskot melambai/berkedip, paru bernapas, jantung berdetak, angka berjalan) yang bisa dimatikan di menu profil. |
| 🎨 **Tampilan baru "Klinis Ceria" (5.2)** | Tema **Klinis** terang/gelap/otomatis dengan huruf Inter & Poppins tertanam, sidebar navy yang bisa diciutkan jadi ikon, bilah atas (Ctrl K, notifikasi, profil), **dashboard belajar** (Pomodoro, insight 7H/30H/1T, daftar belajar hari ini, akses cepat bergambar), **maskot & ilustrasi orisinal**, ikon organ, halaman baru **Favorit** dan **Kuis & latihan**, navigasi bawah di HP. (Sejak 5.4 tema lama dihapus.) |
| 📘 **Materi lengkap penyakit & PF (5.1)** | Tab **📘 Materi lengkap** untuk **seluruh 870 penyakit** (14 bab: inti, epidemiologi, patofisiologi bertahap, gejala, PF terarah, penunjang & interpretasi, klasifikasi, diagnosis banding + pembeda, tata laksana bertahap, edukasi, komplikasi, rujukan, pearl, kasus latihan) dan **105 pemeriksaan fisik** (dasar teori, indikasi, contoh komunikasi, "💡 Mengapa?" di tiap langkah, interpretasi, kesalahan umum & tips OSCE, kasus, urutkan langkah, mode penguji); mode baca utuh atau bab per bab dengan uji cepat & progres; **kuis fokus ke penyakit** (15 jenis soal, tanpa soal kode ICD/tingkat SKDI) |
| 🎮 **Pixel Clinic — game simulasi klinik (5.0; Kota Sentosa 5.9)** | Bagian tersendiri (menu samping, paling akhir di Beranda, tab game terpisah): **530 kasus** dari seluruh penyakit SKDI 4A/3A/3B MedPro — **anamnesis ±130 pertanyaan** (OLDCARTS, gejala per sistem, riwayat, sosial, haid-kehamilan, ICE; jawaban awam & negatif pertinen dari diagnosis banding), **pemeriksaan fisik ±80 item per regio & teknik** dengan suara auskultasi, penunjang, diagnosis ICD-10, resep (347 obat MedPro), tindakan, rujukan ke spesialis; pembahasan dengan resep panduan & tautan ke materi penyakit/obat/PF/prosedur; alur periksa bertahap (anamnesis seperti percakapan, tubuh pasien yang bisa diketuk, kertas resep, surat rujukan) dengan catatan klinis SOAP otomatis, tampilan nyaman di mata (tema terang/gelap, ukuran teks, filter mata), latar pemandangan dengan cuaca harian (hujan, badai, kabut) & lalu lintas, **Pusat Latihan** (mini-game ukur tensi Korotkoff, RJP & AED, baca EKG 12 ritme, kuis kilat diagnosis, cuci tangan WHO), 36 pencapaian & trofi, event harian, oleh-oleh pasien, karakter & 14 item rumah beranimasi, kucing kesayangan, 3 lagu latar, mode belajar 💡 (petunjuk ★ & peringatan ⚠), latihan langsung, pasien harian 🎯, XP belajar Arena, Buku Kasus & kompetensi per sistem. **5.9 — Kota Sentosa:** kota luas dengan lampu lalu lintas, kendaraan & warga yang hidup; 9 gedung bisa dimasuki (klinik, rumah, toko kelontong, apotek, warung, SD/UKS, balai warga/posyandu, RSUD, rumah warga); belanja & tas, peta kota & ojek, posyandu (KMS N/T/2T), penjaringan UKS, kunjungan rumah, warga sakit yang bisa dirujuk ke klinik; semua benda bisa dilihat/disentuh |
| 🏥 **Bagian klinis (4.7)** | 11 bagian (Psikiatri, Indera, Respirasi, Kardiovaskular, Gastro, Ginjal, Obgyn, Endokrin, Hemato-Imuno-Infeksi, Bedah, Integumen) dengan 36 alat interaktif bergambar, daftar penyakit per subbagian, keterampilan SKDI, dan latihan khusus tiap bagian |
| 🏷️ **Etiket bergambar di resep (4.7)** | Etiket putih/biru dengan gambar jumlah tablet, sendok, tetes, puyer & salep, jadwal jam minum yang bisa diketuk, catat pemakaian obat bila perlu |
| 📋 **CPPT 4.6** | Ubin status (belum SOAP hari ini, kritis NEWS2), kartu pasien dengan tombol SOAP, form pasien dengan pratinjau & chip, editor SOAP dengan NEWS2 langsung, navigasi bagian, pratinjau & draf otomatis |
| 🎮 **Arena belajar (4.6)** | Kuis kilat 60 detik, benar/salah geser, urutkan langkah, kasus misteri, kartu flash berjarak — untuk PF, obat, penyakit & prosedur; XP, level, target harian |
| 📖 **Materi enak dibaca (4.6)** | Tipografi baca baru, penekanan otomatis (dosis/angka tebal, peringatan merah, kata kunci distabilo), tombol Aa (ukuran, jarak, Serif), stabilo pribadi, latih materi ini & lanjut ke materi berikutnya |
| 💊 **Visual takaran (4.6)** | Gambar tablet terbelah, sendok takar terisi, spuit & pipet berskala, kantong infus, supositoria; alur puyer bergambar & pot salep berlapis + cara memberikan |
| 📅 **Kalender 4.6** | Hero hari ini (sedang berlangsung & berikutnya), tambah cepat bahasa sehari-hari, libur nasional & cuti bersama 2026–2027, pola jadwal jaga, ekspor .ics |
| 🎨 **Tampilan Aurora (4.5)** | Sistem desain v3 di seluruh fitur: hero berwarna per halaman, kartu & kolom isian baru, tombol beriak, hasil hitung beranimasi & ketuk-untuk-salin |
| 🧭 **Navigasi 4.5** | Tombol kembali (posisi gulir diingat), "Lompat ke" bagian di halaman panjang, progres baca, kembali ke atas, Ctrl K mencari bagian halaman |
| 📝 **Draf melayang (4.5)** | Resep, ronde, racikan & puyer yang belum selesai bisa dilanjutkan dari halaman mana pun; kartu Lanjutkan pekerjaan di Beranda |
| 📝 **Resep 4.4 — sediaan lengkap** | Penulis resep baru: sediaan & kekuatan berikon, signa Latin + awam otomatis, tetes mata/telinga/hidung, inhaler, krim (FTU), supositoria, racikan puyer/kapsul & salep, Cito/P.I.M., kertas resep berdampingan, dok HP |
| 🩺 **Penyakit interaktif (4.4)** | Kartu jaga 60 detik (uji diri), bandingkan 2–3 penyakit, tulis resep sekali ketuk untuk pasien aktif, resep panduan baru |
| 🚶 **Mode ronde & laporan jaga (4.3)** | Visite kartu per pasien: tren TTV, FAST HUGS BID, rencana → tugas, kesiapan pulang → CPPT; to-do tim; laporan jaga per shift → WA/PDF |
| 🩹⚡💼 **Asesmen, frasa cepat & karier (4.3)** | Morse, Humpty Dumpty, NRS/FLACC/CPOT/NIPS, MST/STRONGkids, Braden; template ";;" di semua kolom teks; CV dokter, target PPDS & berkas, latihan wawancara, surat lamaran |
| 🎖️ **Internsip PIDI (4.2)** | Dasbor stase, portofolio kasus A–F + laporan kasus PDF, UKM puskesmas, mini project + skor USG, konsul DPJP SBAR + TBaK, rujuk atau tuntas (SKDI + TACC), laporan kinerja |
| 🗣️🚨 **Bahasa daerah & bencana/KLB (4.2)** | Frasa anamnesis & edukasi 6 bahasa daerah (layar besar untuk pasien); logistik pengungsian Sphere, sitrep harian, daftar kasus & kurva epidemi |
| 🧭 **12 Pusat kerja (4.1)** | 129 menu disederhanakan jadi 12 pusat (Gawat Darurat, Pasien, Poli, Obat, Kalkulator, Diagnosis, Ibu & Anak, Spesialistik, Dokumen, Belajar, Kesmas, Saya); menu kembar digabung; beranda ringkas; mode lengkap tetap ada |
| 🔗 **Alur terhubung (4.1)** | Pasien aktif lintas fitur + isi otomatis kolom, langkah berikutnya di tiap halaman, catat hasil ke CPPT, *Perlu perhatian*, perintah cepat bahasa sehari-hari, data contoh |
| 🗂️ **Rekam pasien terpadu (4.0)** | Profil & garis waktu per pasien, skor otomatis (NEWS2, qSOFA, CURB-65, eGFR…), **dosis ginjal & hati (Child-Pugh) otomatis**, papan bed + checklist pulang, dasbor praktik |
| 🎮 **Megacode & algoritme bergambar (4.0)** | Simulasi kasus resusitasi dengan monitor hidup, skor & debriefing; algoritme bradikardia, takikardia, anafilaksis, status epileptikus, KAD, syok anak |
| 📺 **Antrean layar TV & aksesibilitas (4.0)** | Meja panggil + layar ruang tunggu layar penuh, pencarian berbasis gejala, konversi & tapering steroid, huruf besar & kontras tinggi |
| 🏥 **Ekspor RME (2.3)** | FHIR R4 untuk **SATUSEHAT** (cari IHS via NIK, kirim beta), bridging **PCare BPJS** (cek peserta, pendaftaran, kunjungan), CSV untuk eClinic/DoctorTool/SIMKlinik/SIMRS lain |
| 🖋️ **Kop surat & TTD (2.3)** | Logo klinik/RS, tanda tangan & stempel, format nomor surat — otomatis di semua PDF |
| 🧠 **Patofisiologi & menu ringkas (2.5)** | Mindmap patofisiologi semua 797 penyakit (ekspor Canvas), atlas & latihan alur, mekanisme tanda klinis & EKG, 30 penyakit baru SKD 2026, profil kerja + mode menu ringkas |
| 🌌 **CPPT tim & sinkron (3.2)** | **Navigasi bawah di HP** · **CPPT tim**: semua pasien tersinkron otomatis dengan rekan lewat Google Sheets milik Anda · kalender, to-do, kebiasaan, jadwal jaga & riwayat fokus **tersinkron antar perangkat via Obsidian Sync** · **Fokus** jadi menu utama tersendiri |
| 📅 **Kalender, Pomodoro & CPPT pintar (3.1)** | Kalender bulan/minggu/agenda + widget *Hari ini* (jaga, kontrol, ujian, stase, to-do, kebiasaan, pengingat, rekap bulanan & peta aktivitas) · Pomodoro dengan mini-timer melayang, kuis kilat & kartu ulang · OCR foto hasil lab luring · visite per ruangan/bed · statistik kasus SKDI · serah terima multi-pasien via Google Sheets |
| 🫀 **Anatomi 3D 3.0** | Tampilan atlas baru bergaya atlas profesional: kanvas gelap, bilah alat, kubus pandang, potongan sekali ketuk, panel lapisan dengan opasitas per sistem, 36 mode (kuis, klinis, pencitraan, animasi, belajar), model HD dalam satu file |
| 💊 **Dosis, puyer & cairan (2.6)** | Satu halaman dosis obat: puyer otomatis (dosis per BB, jumlah tablet, SL, resep dtd), 14 obat baru (ranitidin, triamsinolon, dll); kalkulator klinis terpadu dengan kalkulator cairan & infus anak/dewasa (rumatan, dehidrasi, syok, DBD, luka bakar, tetesan) |
| 🏠 **Posyandu digital (2.4)** | Timbang dengan koma, BB/TB/LiLA/LK, status gizi Permenkes 2/2020 (BB/U, TB/U stunting, BB/TB wasting), grafik KMS, imunisasi, daftar rujukan, laporan SKDN PDF/CSV |
| 🧰 **23 alat baru (2.3)** | Merek → generik, harga resep, obat tidak boleh digerus, jadwal obat puasa & WhatsApp, tabung O₂, dermatoskopi, olahraga, usia koreksi, checklist bedah WHO, SPIKES, posyandu SKDN, penjaringan sekolah & BIAS, kesling, mikrobiologi, peta endemis, SKP/SIP, lencana, kartu kasus medsos, layar ruang tunggu, sebelum tidur; kasus harian 71 |
| 🔐 **Akun & langganan (2.2)** | Akun dibuat admin + bukti dokter/mahasiswa kedokteran, **login sekali per perangkat**, token paket sekali pakai (bulanan / 6 bulan / 1 tahun / seumur hidup), **token darurat 3 hari tanpa internet**, maks 2 perangkat per akun, ban/suspend dari admin — server gratis di Google Spreadsheet (lihat `PANDUAN-LISENSI.md`) |
| 🧩 **37 modul klinis baru (2.2)** | Skor klinis (GRACE, TIMI, SOFA/qSOFA, MELD-Na, GBS, PESI, NIHSS…), gigitan ular & SABU, cairan tubuh, antikoagulan perioperatif, opioid & paliatif, ortopedi, neonatologi (AAP 2022), endokrin, nefrologi, HIV & IMS, gigi, radiologi, imunisasi kejar, skrining kanker, KLB, kesehatan kerja, keluhan utama, vertigo & Epley 3D, hematologi, TPT, HT & gagal jantung, asma/PPOK, luka & kaki diabetik, berhenti merokok, kegawatan obstetri, ginekologi, urologi, MTBS/MTBM, enteral & parenteral, TDM antibiotik, simulasi prosedur, PPI & APD, kedokteran keluarga (genogram), etika & medikolegal, kasus klinis harian |
| 🏠 **Beranda** | Pencarian universal (penyakit, obat, anatomi, pemeriksaan, nilai lab, irama EKG, pasien), pasien CPPT aktif, tugas jaga, kartu hafalan harian |
| 🦠 **Penyakit** | **870 materi penyakit** (mencakup daftar SKDI 2019, penyakit THT, dan penyakit muskuloskeletal layanan primer seperti LBP; berlabel SKD 2026 *tuntas* / *awal & rujuk*): definisi, gambaran klinis, diagnosis & pemeriksaan fisik, tata laksana, resep per penyakit, edukasi pasien — kini dengan **anatomi terkait** |
| 🫀 **Atlas anatomi 3D** | Model 3D **Z-Anatomy** (turunan BodyParts3D): **8 lapisan** (kulit, otot, tulang, sendi & ligamen, jantung & pembuluh, saraf & indra, organ dalam, limfoid), **±1.800 struktur / 3.169 objek 3D**, **model HD 6,9 juta segitiga (diunduh sekali)** + mode ringan 1,5 juta segitiga untuk HP lama. Putar, perbesar, ketuk, sembunyikan, isolasi, **tembus pandang (X-ray)**, **potongan koronal/sagital/aksial**, warna fungsi otot & lobus otak, hierarki Terminologia Anatomica. Nama Indonesia/Latin, nama Latin + **penjelasan Indonesia untuk 1.814 struktur**, pencarian istilah awam ("tulang kering" → tibia), **166 materi**, 5 jenis kuis (tunjuk, nama, spot test OSCE, klinis, OIIA), 18 mode klinis (injeksi, blok saraf, palpasi, nadi & torniket, NGT/kateter, nyeri alih, limfe, trauma, fraktur, ROM, jalur saraf), pencitraan (rontgen dari model, CT berdampingan, funduskopi/otoskopi), animasi (siklus jantung + EKG, napas, aliran, organ sakit, embriologi, kehamilan & Leopold), tur bersuara, edukasi pasien, AR, pin & sesi belajar, penggaris 3D, ekspor gambar beranotasi |
| 🔍 **Pemeriksaan fisik** | 116 materi (105 dari SKDI 2019) dengan materi lengkap 5.1 (dasar teori, alasan tiap langkah, kesalahan umum, kasus), 286 keterampilan, latihan ingat-langkah & urutkan langkah (gaya OSCE), mode penguji, kuis temuan, tautan ke anatomi |
| 🏛️ **Standar Kompetensi Dokter 2026** | Kepkonsil KKI 2183/2026: 505 penyakit per sistem (tuntas / awal & rujuk) tertaut ke materi, 518 keterampilan klinis & 119 prosedur klinis berkode ICD dengan pelacak progres |
| 💊 **Obat & farmakologi** | 346 obat (dosis dewasa & anak dicocokkan BNF 85, kontraindikasi, kehamilan, ginjal, edukasi), 38 golongan farmakologi, racik salep & krim otomatis, kuis obat |
| 🚨 **IGD** | Papan pasien live (geser kartu), triase ATS/ESI → rekam pasien, primary survey ABCDE, TTV + **NEWS2/PEWS** & grafik, **timer waktu kritis** berbunyi, **code blue**, 12 bundel kegawatan berdosis BB, catatan tindakan ICD-9-CM, disposisi & edukasi pulang otomatis, **SBAR** serah terima |
| 🏥 **Poli Klinik** | Antrean + panggilan suara, riwayat ringkas pasien lama, **SOAP per keluhan** (16 keluhan), satu klik selesai kunjungan, pengingat kontrol, Prolanis, KIA/ANC, anak, lansia, KB, skrining otomatis, **rekap 10 besar ICD-10** & CSV |
| 🥗 **Gizi klinik** | Target kalori per tujuan (turun/jaga/naik BB, otot, rekomposisi, ketahanan) + kondisi medis, 11 gaya diet berperingkat, **menu 30 hari** + daftar belanja + **cetak PDF untuk pasien**, pantau BB & air, olahraga (MET), bahan penukar, 12 diet medis, enteral |
| 📋 **Rawat & CPPT** | **Papan visite** (status kritis/waspada/stabil otomatis dari NEWS2, belum-divisit hari ini, tombol *Visite berikutnya*), SOAP, tanda vital & tren, diagnosis ICD-10, sisip resep, peringatan alergi, **ekspor PDF** |
| 🔁 **Serah terima SBAR + I-PASS** | Tugas jaga dengan jam & **pengingat**; **SBAR otomatis dari CPPT** dalam 4 blok yang bisa diedit, tingkat keparahan, rencana *jika… maka…*, tanda diserahkan & **read-back**, **mode presentasi** di samping tempat tidur, riwayat serah terima, salin/WhatsApp/**PDF** |
| 📝 **Resep** | Format resep Indonesia, dosis anak otomatis dari BB, puyer, **ekspor PDF** |
| 🧪 **Lab & AGD** | Analisis gas darah bertahap (status pH, gangguan primer & campuran, kompensasi Winter, anion gap terkoreksi albumin, delta ratio, P/F, gradien A-a), koreksi Na/Ca, osmolalitas, defisit air bebas, tabel Adrogué-Madias, kalium, defisit bikarbonat, **82 nilai rujukan** |
| 📈 **EKG & radiologi** | Panduan baca EKG sistematis, **16 irama** dengan strip EKG, kuis irama, kalkulator laju, **QTc** (Bazett/Fridericia/Framingham) & **aksis**; foto toraks skematis 6 kondisi, panduan ABCDE, CTR, templat laporan |
| ☠️ **Antidot** | **22 kalkulator antidot**: nalokson, atropin, pralidoksim, flumazenil, bikarbonat, kalsium, insulin dosis tinggi, glukagon, emulsi lipid, digoxin-Fab, fomepizol/etanol, deferoksamin, vitamin K/protamin/idarusizumab, hidroksokobalamin, metilen biru, dekstrosa/oktreotid, piridoksin, magnesium, dantrolen, levokarnitin, serum antibisa ular (SABU), **N-asetilsistein** |
| 💊 **Dosis, puyer, gizi, anestesi, neuro** | Dosis & sediaan RS/PKM yang bisa diubah, puyer + SL, modul anestesi, diagnosis neurologi 3 pilar, EKG 12 sadapan, tifoid, dosis obstetri |
| 📚 **Rak buku taktil** | Materi & folder/MOC vault sebagai **rak buku** (punggung buku bervariasi, YAML `spine_color`/`spine_font`/`spine_width`), **sampul 3D akordeon**, **arsip map bertab**, dan **mode baca binder dua halaman** dengan balik halaman, kliping, polaroid & catatan tempel |
| 🌊 **Darurat laut & triase bencana** | Ubur-ubur, ikan batu, bulu babi, ular laut, ciguatera, scombroid, dekompresi, tenggelam; triase START/JumpSTART/SALT dengan kartu digital, papan korban & laporan SMS |
| 🔊 **USG POCUS & pasien virtual** | FAST/eFAST, BLUE, RUSH dengan posisi probe di model 3D; 6 kasus simulasi dengan monitor hidup & debriefing |
| 📲 **Serah terima QR/SMS** | CPPT, SBAR, lab, rujukan lewat QR/SMS tanpa internet; impor tanpa duplikat; cek pasien ganda; foto klinis di CPPT; PF terstruktur langsung ke CPPT |
| ⚖️ **Visum & sertifikat kematian** | Peta luka 3D + kalimat VeR otomatis + PDF Pro Justitia; rantai penyebab kematian + ICD-10 + cek kualitas + autopsi verbal |
| 🧠 **Jiwa, geriatri, kulit, alat periksa** | SRQ-20/PHQ-9/GAD-7 & risiko bunuh diri; Barthel/AMT/TUG; atlas efloresensi & DD kulit; kartu visus, Amsler, nada pendengaran, penggaris pupil di layar |
| 🖨️ **Leaflet & dengarkan materi** | Leaflet edukasi & kartu minum obat bergambar (PDF); materi dibacakan suara perangkat |
| 🫀 **Resusitasi interaktif** | **Neonatus (alur IDAI 2022)**, **anak (PALS 2025)**, **dewasa (ACLS 2025)**: algoritme bergambar (langkah aktif disorot, simpan PNG/PDF) + mode langkah demi langkah dengan pencatat waktu, target SpO₂ per menit, hitung mundur penilaian ulang, metronom kompresi, pengingat epinefrin, dosis otomatis per BB & log |
| 🚨 **Gawat darurat** | **Pusat Gawat Darurat**: satu layar untuk 17 skenario (henti jantung, sesak, nyeri dada, syok, kejang, stroke, anafilaksis, keracunan, trauma, dll.) dengan daftar 60 detik pertama, pertanyaan kunci, dosis per BB, dan tombol langsung ke IGD/bundel/algoritma · **Pencatat Code Blue** (timer RJP 2 menit berbunyi, pengingat epinefrin 3–5 menit, tombol cepat kejut/obat/ROSC, H&T, panduan langkah berikutnya, mode anak per BB) → ekspor PDF & CPPT; **algoritma interaktif** BLS, ACLS, pasca-ROSC, bradikardia, takikardia, anafilaksis, status epileptikus, KAD/HHS |
| 🖐️ **Prosedur klinis** | 10 tindakan langkah demi langkah (infus, NGT, kateter urin, jahit luka, anestesi lokal, intubasi RSI, pungsi lumbal, WSD, dekompresi jarum, AGD): alat (dicentang), indikasi, kontraindikasi, komplikasi, tabel ukuran/dosis, **mode tindakan**, PDF, catat ke logbook |
| 🔥 **Luka bakar 3D** | Oles area luka bakar di kulit model 3D → **%TBSA** (Lund–Browder per usia atau rule of nines), cairan **Parkland** per 8 & 16 jam, kriteria rujuk otomatis, simpan ke CPPT |
| 🗺️ **Dermatom & nyeri alih** | Peta dermatom V1–S5 di kulit 3D, titik kunci ASIA & miotom, **17 pola nyeri alih** organ, kuis dermatom |
| 🧠 **Lesi neurologis** | Pilih defisit → lokasi lesi (27 sindrom: korteks, kapsula interna, batang otak, serebelum, medula spinalis, saraf perifer) & pembuluh darah **disorot di otak 3D** |
| 🩺 **Auskultasi** | 20 bunyi jantung & paru **disintesis aplikasi** (tanpa rekaman), fonokardiogram bergerak, titik auskultasi di dada 3D, kuis tebak bunyi |
| 🤰 **Obstetri** | **Skor Poedji Rochjati**, **KB (WHO MEC)** + pengingat, HPL & usia kehamilan (Naegele + koreksi USG), **partograf digital** (garis waspada/bertindak, peringatan DJJ), ANC 10T, skor Bishop, TBJ, keamanan obat hamil & menyusui |
| 👶 **Pediatri** | Grafik bergaya **lembar resmi WHO & CDC** + lingkar kepala, **hasil baca otomatis** (arah kurva, N/T KMS) & **PDF**, tata laksana **gizi buruk** (F75/F100/ReSoMal); grafik pertumbuhan **WHO** (BB/U, PB-TB/U, BB/TB, IMT/U, 0–19 th) & **CDC 2000** dengan z-score & status gizi (Permenkes 2/2020), riwayat per anak, jadwal **imunisasi IDAI**, milestone, skrining **KPSP** |
| 🦟 **Penyakit tropis** | Malaria (DHP + primakuin, artesunat), TB (OAT KDT dewasa & anak), kusta (MDT), cairan DBD per derajat, profilaksis rabies (VAR/SAR) — pedoman Kemenkes |
| 🛡️ **Antibiotik empiris** | 21 jenis infeksi: pilihan pertama, alternatif, alergi penisilin, durasi; dosis ginjal (CrCl); **antibiogram lokal** yang diisi sendiri |
| 💧 **Infus, ventilator, transfusi** | Insulin drip KAD, nomogram heparin aPTT, koreksi K & Mg, titrasi vasopresor (+ pengingat lab); setelan ventilator ARDS, FiO₂ alat, indeks ROX, penyesuaian dari AGD; kebutuhan PRC/TC/FFP/kriopresipitat, golongan darah, reaksi transfusi, pembalikan antikoagulan, transfusi masif |
| 🏷️ **ICD & Fornas** | **ICD-10 WHO** (±12.000 kode) dengan pencarian bahasa Indonesia, ICD-9-CM tindakan umum, status **Formularium Nasional** per obat; kode langsung ke CPPT |
| ✅ **Cek resep pintar** | Satu panel: alergi, duplikasi, dosis maksimal, ginjal (kreatinin dari lab CPPT), kehamilan/menyusui, usia, interaksi |
| 🧭 **Diagnosis banding** | Keluhan bebas → gejala terdeteksi otomatis, temuan positif/negatif, **pertanyaan pembeda** berikutnya, daftar *jangan sampai terlewat*, bandingkan berdampingan, jadikan dx kerja → simpan ke pasien IGD/Poli, CPPT & resep |
| 📈 **Tren lab & penyakit kronis** | Lab serial per pasien (grafik, abnormal ditandai, masuk SBAR & PDF CPPT); kartu Prolanis DM/HT/PGK dengan target, grafik HbA1c/TD/eGFR, jadwal kontrol |
| ✉️ **Surat medis** | Keterangan sakit, rujukan BPJS, keterangan sehat, informed consent, resume medis — terisi dari CPPT → PDF |
| 📒 **Logbook, kontak, kartu saku** | Logbook internsip/koas + PDF portofolio; kontak rujukan & konsulen (siapa jaga sekarang), kalender jaga & pengingat shift; kartu saku PDF siap cetak |
| 🧮 **Kalkulator** | Kalkulator dosis (mL, tablet, syringe pump, CrCl/eGFR), kalkulator klinis (skor, konversi opioid/steroid), cek interaksi (aturan kurasi + 588 pasangan BNF 85), kartu darurat anak (PALS) |

<details open><summary><b>📸 Tampilan 5.8 — 40 fitur atlas: simulator klinis, citra, belajar & mengajar</b></summary>

| Lintasan jarum: pungsi lumbal lapis demi lapis | Potongan bergaya MRI T2 (sagital) |
|---|---|
| <img src="docs/screenshots/medpro58-jarum.png" width="420" alt="Mode lintasan jarum: jarum pungsi lumbal menembus kulit, ligamen, ruang epidural hingga ruang subaraknoid dengan titik-titik lapisan dan tabel kedalaman"> | <img src="docs/screenshots/medpro58-mri.png" width="420" alt="Potongan sagital tubuh bergaya MRI T2 di panggung 3D dan gambar irisan 2D di panel"> |
| **Proyeksi organ di permukaan tubuh** | **Segmen bronkopulmonal berwarna** |
| <img src="docs/screenshots/medpro58-proyeksi.png" width="420" alt="Batas paru, jantung dan hati digambar di kulit dada dengan garis midklavikula dan nomor iga"> | <img src="docs/screenshots/medpro58-segmen.png" width="420" alt="Paru kanan dan kiri dengan segmen S1–S10 berwarna dan berlabel"> |

</details>

<details><summary><b>📸 Tampilan 5.7 — Anatomi 3D tubuh lengkap, regio & saraf kranial</b></summary>

| Saraf kranial & jaras penglihatan | Mulut & gigi: odontogram FDI |
|---|---|
| <img src="docs/screenshots/medpro57-kranial.png" width="420" alt="Mode saraf kranial: jaras penglihatan menyala dilihat dari atas, lesi kiasma optikum dan gambar hemianopia bitemporal"> | <img src="docs/screenshots/medpro57-regio.png" width="420" alt="Studio regio mulut: gigi 36 menyala di model 3D, odontogram FDI dengan kartu erupsi, akar, persarafan dan catatan klinis"> |
| **Irisan aksial seperti CT + label irisan** | **HP: bilah potong ringkas, dok lapisan** |
| <img src="docs/screenshots/medpro57-potongan.png" width="420" alt="Irisan aksial setinggi T5 dilihat dari kaki seperti CT, penampang padat dengan label paru, bronkus, skapula, humerus, vertebra"> | <img src="docs/screenshots/medpro57-hp.png" width="260" alt="Model perempuan di HP dengan potongan sagital berlabel dan dok lapisan"> |

</details>

<details><summary><b>📸 Tampilan 5.6 — Anatomi 3D: model perempuan, Studio organ, fitur klinisi</b></summary>

| Model perempuan (Jelajah) | Penalaran klinis: nyeri perut 9 regio |
|---|---|
| <img src="docs/screenshots/medpro56-perempuan.png" width="420" alt="Atlas 3D model perempuan HRA dengan tombol Laki-laki/Perempuan dan tautan cepat Studio organ, Obgin klinis, Penalaran klinis"> | <img src="docs/screenshots/medpro56-keluhan.png" width="420" alt="Penalaran klinis: regio iliaka kanan, diagnosis banding kehamilan ektopik terganggu dengan ciri pembeda dan pemeriksaan awal; organ terkait disorot"> |
| **Obgin klinis: kehamilan ektopik** | **HP: panggung 3D tetap terlihat** |
| <img src="docs/screenshots/medpro56-obgin.png" width="420" alt="Obgin klinis: lokasi kehamilan ektopik pada tuba dengan penanda berwarna dan legenda"> | <img src="docs/screenshots/medpro56-hp.png" width="260" alt="Studio organ jantung di HP: model tetap di atas saat panel kendali digulir"> |

</details>

<details><summary><b>📸 Tampilan 5.5 — Indonesia Health Map</b></summary>

| Widget di Beranda | Sebaran penyakit (contoh DEMO) |
|---|---|
| <img src="docs/screenshots/medpro55-beranda.png" width="420" alt="Widget Indonesia Health Map di Beranda: filter penyakit, provinsi, tahun, indikator; statistik ringkas; peta kepadatan penduduk"> | <img src="docs/screenshots/medpro55-penyakit.png" width="420" alt="Disease Distribution dengan data DEMO berlabel: lingkaran jumlah kasus per provinsi dan peringkat dengan peringatan angka absolut"> |
| **GeoHealth di HP** | |
| <img src="docs/screenshots/medpro55-hp.png" width="260" alt="Halaman GeoHealth di HP: peta hampir layar penuh dengan kontrol mengambang"> | Data penyakit pada gambar kanan atas adalah **DEMO (simulasi)**, bukan data nyata. Peta & data bawaan lain (penduduk, luas, kepadatan) berasal dari Kepmendagri 2025 dan BIG — lihat [assets/geo/SUMBER-DATA.md](assets/geo/SUMBER-DATA.md) dan [docs/geohealth](docs/geohealth/README.md). |

</details>

<details><summary><b>📸 Tampilan 5.4</b></summary>

| Farmakologi golongan | Pemakaian klinis |
|---|---|
| <img src="docs/screenshots/medpro54-farmakologi.png" width="420" alt="Tab Farmakologi: profil golongan dengan penggunaan klinis, efek samping khas, perhatian, dan mutiara klinis"> | <img src="docs/screenshots/medpro54-klinis.png" width="420" alt="Tab Pemakaian klinis: daftar penyakit dengan baris resep dan tombol pakai resep"> |
| **Beranda** | **HP** |
| <img src="docs/screenshots/medpro54-beranda.png" width="420" alt="Beranda ringkas satu layar"> | <img src="docs/screenshots/medpro54-hp.png" width="420" alt="Tampilan HP: halaman obat ringkas dan lembar tampilan baca Aa"> |

</details>

Navigasi yang sederhana: **pencarian di atas beranda**, menu samping per kategori yang **bisa dicari**, **favorit ☆** & menu terakhir dibuka, serta **cari cepat Ctrl/⌘ K** dari halaman mana pun — nyaman di desktop maupun HP.

<table>
<tr><td><img src="docs/screenshots/pixel-clinic-kota.png" alt="Pixel Clinic 5.9: Kota Sentosa — pasar pagi, taman, lampu lalu lintas, kendaraan & warga"></td><td><img src="docs/screenshots/pixel-clinic-kota-malam.png" alt="Pixel Clinic 5.9: kota di malam hari dengan lampu jalan & jendela yang menyala"></td></tr>
<tr><td><img src="docs/screenshots/pixel-clinic-anamnesis-59.png" alt="Pixel Clinic 5.9: anamnesis ±130 pertanyaan dengan catatan SOAP otomatis"></td><td><img src="docs/screenshots/pixel-clinic-pemeriksaan-59.png" alt="Pixel Clinic 5.9: pemeriksaan fisik per regio & teknik dengan suara auskultasi"></td></tr>
<tr><td><img src="docs/screenshots/pixel-clinic-toko.png" alt="Pixel Clinic 5.9: Toko Kelontong Rezeki Jaya — gedung kota bisa dimasuki"></td><td><img src="docs/screenshots/pixel-clinic-posyandu.png" alt="Pixel Clinic 5.9: Posyandu Mawar — menentukan status penimbangan N/T/2T"></td></tr>
<tr><td><img src="docs/screenshots/pixel-clinic-lobi.png" alt="Pixel Clinic: lobi rumah sakit dengan latar pemandangan (5.0)"></td><td><img src="docs/screenshots/pixel-clinic-anamnesis.png" alt="Pixel Clinic: anamnesis berupa percakapan & catatan klinis otomatis (5.0)"></td></tr>
<tr><td><img src="docs/screenshots/pixel-clinic-pemeriksaan.png" alt="Pixel Clinic: pemeriksaan fisik dengan tubuh pasien yang bisa diketuk (5.0)"></td><td><img src="docs/screenshots/pixel-clinic-rekam-medis.png" alt="Pixel Clinic: kertas resep dengan aturan pakai dari MedPro (5.0)"></td></tr>
<tr><td><img src="docs/screenshots/pixel-clinic-hujan.png" alt="Pixel Clinic: cuaca hujan, genangan, dokter berpayung & lalu lintas di kejauhan (5.0)"></td><td><img src="docs/screenshots/pixel-clinic-rumah.png" alt="Pixel Clinic: rumah malam hari dengan item beranimasi & kucing tidur di kasurnya (5.0)"></td></tr>
<tr><td><img src="docs/screenshots/pixel-clinic-baca-ekg.png" alt="Pixel Clinic: mini-game Baca EKG dengan monitor berjalan (5.0)"></td><td><img src="docs/screenshots/pixel-clinic-ukur-tensi.png" alt="Pixel Clinic: mini-game Ukur Tensi metode Korotkoff (5.0)"></td></tr>
<tr><td><img src="docs/screenshots/medpro211-menu.png" alt="Menu samping bisa dicari"></td><td><img src="docs/screenshots/medpro211-cari.png" alt="Cari cepat Ctrl K"></td></tr>
<tr><td><img src="docs/screenshots/medpro211-gizi-menu.png" alt="Susun menu gizi sendiri"></td><td><img src="docs/screenshots/medpro21-ekg.png" alt="EKG 12 sadapan"></td></tr>
<tr><td><img src="docs/screenshots/medpro211-elektroda.png" alt="Elektroda EKG di model 3D"></td><td><img src="docs/screenshots/medpro2-monitor.png" alt="Monitor tanda vital"></td></tr>
<tr><td><img src="docs/screenshots/rak-buku.png" alt="Rak buku taktil"></td><td><img src="docs/screenshots/binder.png" alt="Mode baca binder dua halaman"></td></tr>
<tr><td><img src="docs/screenshots/arsip-map.png" alt="Arsip map bertab"></td><td><img src="docs/screenshots/grafik-who.png" alt="Grafik pertumbuhan bergaya WHO"></td></tr>
<tr><td><img src="docs/screenshots/triase.png" alt="Triase bencana"></td><td><img src="docs/screenshots/pasien-virtual.png" alt="Pasien virtual"></td></tr>
<tr><td><img src="docs/screenshots/code-blue.png" alt="Pencatat Code Blue"></td><td><img src="docs/screenshots/algoritma-acls.png" alt="Algoritma ACLS interaktif"></td></tr>
<tr><td><img src="docs/screenshots/luka-bakar-3d.png" alt="Luka bakar 3D"></td><td><img src="docs/screenshots/dermatom-3d.png" alt="Dermatom 3D"></td></tr>
<tr><td><img src="docs/screenshots/lesi-neuro-3d.png" alt="Lokalisasi lesi neurologis"></td><td><img src="docs/screenshots/auskultasi.png" alt="Simulasi auskultasi"></td></tr>
<tr><td><img src="docs/screenshots/prosedur.png" alt="Mode tindakan prosedur"></td><td><img src="docs/screenshots/pediatri-who.png" alt="Grafik pertumbuhan WHO"></td></tr>
<tr><td><img src="docs/screenshots/partograf.png" alt="Partograf digital"></td><td><img src="docs/screenshots/cek-resep.png" alt="Cek resep pintar"></td></tr>
<tr><td><img src="docs/screenshots/prolanis.png" alt="Penyakit kronis Prolanis"></td><td><img src="docs/screenshots/icd-fornas.png" alt="ICD-10 & Fornas"></td></tr>
<tr><td><img src="docs/screenshots/anatomi-3d-organ.png" alt="Atlas 3D: organ dalam"></td><td><img src="docs/screenshots/anatomi-3d-jantung.png" alt="Atlas 3D: jantung"></td></tr>
<tr><td><img src="docs/screenshots/anatomi-3d-xray.png" alt="Atlas 3D: otot tembus pandang"></td><td><img src="docs/screenshots/anatomi-3d-kuis.png" alt="Atlas 3D: kuis"></td></tr>
<tr><td><img src="docs/screenshots/penyakit-anatomi.png" alt="Penyakit dengan anatomi terkait"></td><td><img src="docs/screenshots/antidot.png" alt="Kalkulator antidot"></td></tr>
<tr><td><img src="docs/screenshots/lab-agd.png" alt="Analisis gas darah"></td><td><img src="docs/screenshots/ekg.png" alt="Galeri irama EKG"></td></tr>
<tr><td><img src="docs/screenshots/foto-toraks.png" alt="Foto toraks"></td><td><img src="docs/screenshots/jaga.png" alt="Tugas jaga"></td></tr>
<tr><td><img src="docs/screenshots/sbar.png" alt="Serah terima SBAR"></td><td><img src="docs/screenshots/cppt.png" alt="CPPT"></td></tr>
<tr><td colspan="2"><img src="docs/screenshots/tampilan-hp.png" alt="Tampilan HP"></td></tr>
</table>

## 📦 Instalasi

### Lewat BRAT
1. Pasang plugin **BRAT** dari *Settings → Community plugins → Browse*.
2. Buka *Settings → BRAT → Add Beta plugin*.
3. Masukkan `ahmadwirawan74-ui/Medpro-V2`, lalu aktifkan **MedPro All In One**.

### Yang diunduh sesudah dipasang
BRAT hanya memasang `main.js` (10,0 MB), `manifest.json`, dan `styles.css`. Berkasnya sengaja kecil, karena BRAT di Android memuat `main.js` sebagai satu teks dan berkas puluhan MB menutup paksa Obsidian. Sisanya diunduh dari Release GitHub, satu kali, lalu dipakai tanpa internet:

| Paket | Ukuran | Kapan |
|---|---:|---|
| `medpro-dasar.bin` | 4,8 MB | Beberapa detik sesudah MedPro aktif |
| `anatomi.bin` | 5,2 MB | Saat halaman Anatomi pertama dibuka, setelah Anda setuju |
| `anatomi-hd.bin` | 12,9 MB | Bila Anda memilih HD |
| `anatomi-perempuan.bin`, `anatomi-perempuan-hd.bin` | 5,8 MB, 13,9 MB | Bila Anda memilih model perempuan |
| `medpro-rehab.bin` | 8,4 MB | Saat pustaka latihan dibuka |
| `medpro-ocr.bin` | 4,4 MB | Saat membaca foto hasil lab |
| `medpro-pose.bin` | 12,9 MB | Saat analisis gerak dari kamera dipakai |

Selama paketnya belum ada, halaman yang memerlukannya menampilkan keterangan dan tombol untuk mengunduh atau memilih berkas. Bagian lain MedPro tetap bisa dipakai.

### Manual
1. Unduh `main.js`, `manifest.json`, `styles.css`, `medpro-dasar.bin`, dan `anatomi.bin` dari [Release terbaru](https://github.com/ahmadwirawan74-ui/Medpro-V2/releases/latest). Dua berkas `.bin` itu boleh dilewati bila perangkatnya tersambung internet.
2. Salin semuanya ke `<vault>/.obsidian/plugins/medpro-all-in-one/`.
3. Muat ulang Obsidian, lalu aktifkan plugin di *Settings → Community plugins*.

Buka MedPro lewat ikon 🩺 di ribbon atau perintah **"MedPro All In One: Buka MedPro"**. Setiap bagian juga punya perintah sendiri.

**Pixel Clinic (5.0):** buka lewat ikon 🎮 di ribbon, menu **Belajar**, bagian **Gim**, tombol **Latih di Pixel Clinic** di halaman penyakit, atau perintah **"Buka Pixel Clinic (game simulasi klinik)"**. Game berjalan di tab sendiri; progresnya tersimpan di data MedPro (kunci `game`) dan bisa dihapus di *Pengaturan MedPro → Pixel Clinic*.

## 🔄 Pindah dari Flashcard Hafalan

Fitur Medis sebelumnya ada di plugin **Flashcard Hafalan**. Mulai Flashcard Hafalan 23.0.0, semuanya pindah ke MedPro.

Data lama **tidak hilang**. Saat MedPro pertama dibuka, muncul tombol **Impor sekarang** yang menyalin pasien & catatan CPPT, obat favorit, catatan pribadi, identitas dokter, progres pemeriksaan fisik, dan riwayat dari `flashcard-hafalan/data.json`. Impor bisa diulang kapan saja di *Settings → MedPro All In One → Impor dari Flashcard Hafalan* — data digabung tanpa menduplikasi.

## 🔒 Privasi

- Semua data (pasien CPPT, catatan, tugas jaga, progres) tersimpan **lokal** di `.obsidian/plugins/medpro-all-in-one/data.json`. Tidak ada telemetri. Akses jaringan hanya untuk **cek lisensi** (mengirim username, ID perangkat acak, nama/platform perangkat, dan versi MedPro ke server lisensi admin — **tanpa data pasien**), **widget Beranda** (Open-Meteo, BMKG, RainViewer, Europe PMC, dan Bank Dunia; yang dikirim hanya koordinat yang dibulatkan sekitar 1 km, nama kota yang Anda cari, atau topik jurnal — **tanpa akun dan tanpa data pasien**), pengambilan gambar medis dari Wikimedia Commons (hanya saat atlas menampilkannya; tanpa data pasien), server **CPPT tim** Google Sheets **milik Anda sendiri** (opsional; bila diaktifkan, data pasien CPPT disinkronkan otomatis ke spreadsheet itu dan ke rekan yang memegang kunci ruangan yang sama), unduhan sekali paket gambar dan model bawaan, model HD, serta mesin OCR dari Release GitHub MedPro (tanpa data apa pun), dan — **hanya bila Anda mengisi kredensial dan menekan tombol kirim** di halaman Ekspor RME — pengiriman data kunjungan ke **SATUSEHAT Kemenkes** (api-satusehat.kemkes.go.id) atau **PCare BPJS Kesehatan** (apijkn.bpjs-kesehatan.go.id). Selain itu data pasien tidak pernah dikirim ke mana pun; saat lisensi terkunci, tombol *Ekspor cadangan data* tetap tersedia. Kamera hanya dipakai bila Anda memindai QR, memotret foto klinis/hasil lab (OCR berjalan di perangkat), atau menyalakan mode AR atlas (video kamera tidak disimpan); foto disimpan di vault Anda (`MedPro/Foto klinis/`). Sinkron kalender antar perangkat memakai Obsidian Sync Anda sendiri lewat file kecil di `MedPro/Sinkron/` (agenda, to-do umum, kebiasaan, jadwal jaga, riwayat fokus — **tanpa data pasien**).
- **GeoHealth** hanya memetakan data **agregat per wilayah** (tidak ada identitas, alamat, atau titik lokasi pasien); jumlah kasus/kematian di bawah 5 disamarkan; data impor tersimpan lokal di `data.json`.
- **Jangan pernah mengunggah `data.json`** ke GitHub atau tempat publik lain, karena berisi data pasien. `.gitignore` di repo ini sudah mengabaikannya.
- Cadangan JSON (*Settings → MedPro All In One → Cadangkan data*, disimpan di folder `MedPro/`) dan PDF CPPT/resep/serah terima disimpan di vault kamu sendiri — perlakukan sebagai dokumen medis rahasia.

## ⚕️ Penafian

MedPro adalah **alat bantu referensi dan belajar**, bukan pengganti penilaian klinis dokter. Dosis, interaksi, dan interpretasi harus selalu dicocokkan dengan pedoman terkini, label produk, dan kondisi pasien. Diagram anatomi bersifat skematis untuk belajar, bukan atlas presisi.

## 📚 Sumber & lisensi pihak ketiga

Materi medis ditulis ulang dengan bahasa sendiri dari referensi standar (SKDI 2019 & Standar Kompetensi Dokter 2026 KKI, Porth's Essentials of Pathophysiology, Huppert's Notes, Mechanisms of Clinical Signs, Rook's Dermatology Handbook, Clinical Parasitology, ECG Interpretation, PNPK/PPK Kemenkes, BNF 85, Macleod's Clinical Examination, Bates' Guide, CMDT, Moore *Clinically Oriented Anatomy*, Netter, Snell, Sobotta). Diagram anatomi dan strip EKG digambar sendiri secara prosedural.

**Model 3D anatomi** berasal dari [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) (Gauthier Kervyn, Marcin Zielinski), turunan [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) © The Database Center for Life Science (CC BY-SA 2.1 JP). Model disederhanakan (decimate) dan dikonversi untuk MedPro, lalu **dibagikan ulang dengan lisensi CC BY-SA 4.0** — lihat [`assets/LICENSE-anat3d.md`](assets/LICENSE-anat3d.md). Definisi struktur berasal dari Wikipedia (CC BY-SA). Sebagian kecil model yang diadaptasi Z-Anatomy (ginjal, telinga dalam) berlisensi **NonCommercial**, jadi MedPro tidak boleh dijual.

Peta memakai [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) 5.24.0 (BSD-3-Clause); batas wilayah dari [Alf-Anas/batas-administrasi-indonesia](https://github.com/Alf-Anas/batas-administrasi-indonesia) (Kemendagri/BIG, indikatif), kode/penduduk/luas dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah) (MIT; Kepmendagri 2025, BIG 2024).

Ekspor PDF memakai [jsPDF](https://github.com/parallax/jsPDF) (MIT), tampilan 3D memakai [three.js](https://threejs.org) (MIT), dan dekompresi memakai [fflate](https://github.com/101arrowz/fflate) (MIT). Rincian di [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) dan folder [`licenses/`](licenses/).

**Animasi latihan**: [3D Human Exercise Model](https://github.com/agrim/3d-human-exercise-model) dan [Exercise Markup Language](https://github.com/agrim/exercise-markup-language) © 2026 Agrim (MIT), tubuh dari MakeHuman Community (CC0). Pembaca kerangka video: [MediaPipe Pose](https://github.com/google-ai-edge/mediapipe) © Google (Apache 2.0). Rincian di [docs/rehab-studio/LISENSI-ASET.md](docs/rehab-studio/LISENSI-ASET.md).

**Pustaka latihan** (Rehab & Olahraga): Exercise data by [RepDB (repdb.co)](https://repdb.co) — RepDB Free Tier License v1.0, hanya untuk pemakaian di dalam aplikasi dengan atribusi, tidak boleh dipublikasikan ulang sebagai dataset; dan Exercise data by [MoveKit](https://movekit.com), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (metadata saja; media MoveKit tidak dibundel). [ExerciseDB](https://github.com/ExerciseDB/exercisedb-api) tidak dibundel karena datanya berupa API berbayar. Program rehab dan teks latihan berbahasa Indonesia ditulis oleh MedPro berdasarkan pedoman yang dicantumkan di tiap program.

## 🛠️ Pengembangan

```bash
npm install
./build-css.sh  # rakit css/ (gaya asli 5.13) + css/enhanced/ (penyempurnaan) → styles.css
npm run dev     # build otomatis saat file berubah
npm run build   # build produksi → main.js
```

Model anatomi (`assets/anatomi*.bin`) dibuat dari Z-Anatomy dengan [`tools/anat3d-pipeline/`](tools/anat3d-pipeline/README.md), lalu [`tools/anat-lab/`](tools/anat-lab/README.md). Susunannya dijelaskan di [`docs/anatomy-lab/ARSITEKTUR.md`](docs/anatomy-lab/ARSITEKTUR.md). Nama Indonesia dan materi dibuat ulang dengan:

```bash
python3 tools/anat3d_names.py -w     # nama Indonesia → src/anat3d-names.ts
python3 tools/anat3d_content.py -w   # materi Indonesia ↔ struktur 3D → src/anat3d-content.ts
```

**Pixel Clinic (5.0):** kode game ada di `src/game/` — `engine/*.js` (mesin game; digabung urut nama berkas menjadi modul virtual `pcl-engine` oleh `pclEnginePlugin` di `esbuild.config.mjs`; kota 5.9: `05d_city.js` gedung & properti, `06c_city.js` peta & interior, `09c_city.js` lalu lintas/warga/toko/kegiatan, `98_city_hooks.js` kaitan ke mesin, `10e_emr2.js` layar anamnesis & PF baru), `klinis/` (5.9: `hx-bank.ts` bank pertanyaan, `hx-gen.ts` generator jawaban, `pf.ts` item & temuan PF, `overlay.ts` obstetri/jiwa/trauma/konsistensi, `enrich.ts` penggabung per kasus), `casegen.ts` (kasus otomatis dari database penyakit SKDI), `bridge.ts` (data obat/PF/prosedur & navigasi ke MedPro), `view.ts` (tab game), `launcher.ts` (halaman bagian, menu samping & kartu beranda), dan `daily.ts` (pasien harian). Gayanya di `css/99zz99-pcl4.css`, `css/99zzz3-pcl5.css`, `css/99zzz4-pcl51.css`, dan `css/enhanced/9x-permainan-*.css`.

**Merilis versi baru:** `npm version patch` (atau `minor`/`major`), lalu `git push && git push --tags`. GitHub Actions membangun plugin dan membuat Release berisi `main.js`, `manifest.json`, `styles.css`, dan semua paket `.bin`.

## 📄 Lisensi

Kode plugin berlisensi [MIT](LICENSE). Aset model 3D (`assets/anatomi*.bin`), gambar yang dibuat darinya (atlas 2D dan potret organ di `assets/medpro-dasar.bin`), dan daftar nama strukturnya berlisensi [CC BY-SA 4.0](licenses/CC-BY-SA-4.0-legalcode.txt).
