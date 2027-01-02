# Batasan materi 12.3.0

1. Belum ada tinjauan per butir oleh dokter atau apoteker. Lihat `docs/materi/TINJAUAN-MEDIS.md`.
2. Tidak ada buku yang dibaca halaman demi halaman sampai habis; butirnya dicari per topik lalu dicocokkan ke satu halaman oleh program.
3. Tingkat kompetensi 55 penyakit baru adalah perkiraan MedPro.
4. Dosis 41 obat baru mengikuti BNF 85 (2023) untuk dewasa. Dosis anak tidak dibuat.
5. 592 isian berasal dari pengetahuan klinis umum tanpa halaman buku, 230 penyakit tidak punya templat resep, dan 790 penyakit belum punya bab pendalaman.
6. Pedoman Indonesia dan internasional terbaru tidak dibuka saat penyusunan.

# Batasan 12.0.0

## Radiologi

1. **Untuk belajar, bukan untuk membaca citra pasien.** Materi temuan disusun dari rujukan yang tercantum dan belum ditinjau radiolog.
2. Dari 70 sumber pada daftar, satu dipakai di paket (NIH ChestX-ray14). 28 berlisensi terbuka tetapi berkasnya disimpan di server yang tidak bisa dijangkau dari lingkungan pembuatan. 24 memerlukan akun atau perjanjian atas nama Anda (`docs/radiologi/SUMBER-CITRA.md`).
3. Label foto toraks NIH dibuat dari teks laporan. Label itu hanya dipakai untuk interpretasi, tidak pernah untuk menilai letak. Kunci letak hanya ada pada 26 foto dengan kotak radiolog.
4. 22 CT kepala memakai lesi simulasi pada satu CT asli, dan 18 kasus lain dihitung dari model anatomi. Keduanya tidak bisa dipakai untuk mengukur kemampuan membaca citra pasien.
5. MRI lutut, fraktur asli, EDH asli, dan pencitraan payudara belum tersedia sebagai paket.
6. Impor membaca NIfTI-1, MetaImage satu berkas, dan DICOM tanpa kompresi atau RLE. NIfTI-2, MAT, TIFF, dan DICOM JPEG 2000 belum didukung. Tulisan identitas yang tercetak di gambar hanya dikenali bila metadatanya menyebutkan, jadi periksa pratinjaunya.

## Alat medis

7. Semua model 3D adalah **model ilustratif** buatan sendiri, bukan replika merek tertentu. Ukuran milimeter hanya disediakan untuk enam alat yang definisinya punya sumber.
8. Sepuluh alat belum punya model 3D. 88 dari 124 keterangan alat masih draf tanpa rujukan khusus.
9. Rekaman jantung dan paru berasal dari manekin klinis, bukan pasien. Suara alat dan alarm dibuat sendiri.
10. Pengenal alat dari foto hanya mengenali enam kelompok alat dan diuji pada satu foto per alat. Jangan dipakai untuk memilih alat pada pasien.
11. Alat di ruang nyata memakai mode kamera tanpa pelacakan bidang bila perangkat tidak mendukung WebXR. Deteksi bidang belum pernah dicoba di perangkat asli.

## Batasan yang sama dengan 11.0.0

## Yang belum diuji

1. **HP asli, Windows, macOS, dan iPhone.** Semua pengujian dijalankan di Obsidian 1.14.4 untuk Linux, tanpa kartu grafis. Ukuran HP diuji dengan jendela yang dikecilkan dan sentuhan tiruan.
2. **Tertutup paksa di HP dan layar berkedip** yang dilaporkan pada 10.0.0 belum bisa dipastikan hilang. Yang dibuang adalah penyebab yang ditemukan.
3. Alur kerja diuji oleh skrip dengan pasien sintetis. Dokter belum mencobanya pada pekerjaan sehari-hari.
4. Layanan cuaca, BMKG, radar, jurnal, dan Wikimedia tidak bisa dihubungi dari komputer uji.

## Isi

5. Isi medis susunan MedPro belum ditinjau klinisi. Isi anatomi dicocokkan otomatis dengan sumber kedua, bukan oleh ahli anatomi (`docs/anatomy-lab/PEMERIKSAAN-SILANG.md`).
6. Beberapa struktur tidak ada di model anatomi (`docs/anatomy-lab/STRUKTUR-BELUM-ADA.md`).
7. Angka target internsip 2026 belum ditemukan di dokumen resmi, dan teks lengkap KMK 594/2026 belum terbaca langsung (`docs/internsip/REGULASI-DAN-SUMBER.md`).
8. Internsip adalah alat bantu pribadi. Tidak tersambung ke sistem Kemenkes.

## Cara kerja

9. Pemeriksaan data yang terdampak hanya mengenali hitungan, draf, dan dokumen yang dibuat di MedPro. Salinan di aplikasi lain tidak ikut diperiksa.
10. Pemeriksaan identitas pasien sebelum ekspor memakai pola nama dan nomor. Tetap baca sebelum membagikan.
11. Kerja kelompok dan sinkron memakai sinkron vault. Tidak ada pembaruan langsung antarperangkat.
12. `styles.css` masih sekitar 3,4 MB karena tampilan lama tetap dipertahankan.
13. Pembukaan pertama sebuah halaman setelah Obsidian dinyalakan lebih lambat daripada berikutnya.
14. Cadangan sebelum pembaruan berisi data pasien dan tersimpan di folder plugin tanpa enkripsi, sama seperti `data.json`.

<!-- widget-studio -->
# Batasan Beranda 10 dan alur kasus

1. **Belum diuji di HP asli**, Windows, dan macOS. Sensor langkah, kompas, dan getaran belum pernah dicoba. Sudah dijalankan di Obsidian 1.14.4 untuk Linux.
2. Bangku uji tidak punya akses ke Open-Meteo, BMKG, RainViewer, Europe PMC, dan Bank Dunia. Bentuk jawabannya mengikuti dokumentasi resmi, tetapi belum dicocokkan dengan jawaban asli.
3. Open-Meteo gratis dan RainViewer **tidak boleh dipakai untuk produk berbayar**. Semua paket MedPro gratis. Bila kelak ada yang berbayar, isi kunci langganan Open-Meteo dan lepas widget radar. Izin BMKG untuk aplikasi pihak ketiga belum dipastikan.
4. Data kesehatan pada peta dan bola dunia adalah data tahunan yang sudah terbit, bukan keadaan wabah hari ini.
5. Pengingat di Beranda hanya berjalan selama Obsidian terbuka.
6. Salinan draf dan catatan klinis terbaru disimpan di penyimpanan lokal perangkat selama 30 hari, tidak terenkripsi, sama seperti `data.json`.
7. Pemeriksa konflik catatan membaca pola teks dan bisa melewatkan kalimat yang tidak lazim.
8. Penyamaran nama hanya berlaku pada kartu Beranda; rincian yang Anda buka memakai nama asli. Nama panggilan pada tugas yang tidak ditautkan ke pasien tidak dikenali.
9. Beranda klasik tidak lagi mendapat widget baru.
10. Isi medis baru belum ditinjau klinisi. 136 dari 150 usulan belum dikerjakan.

Rincian per widget: `docs/widget-studio/DAFTAR-PERIKSA-WIDGET.md`.
<!-- /widget-studio -->

<!-- rehab-studio -->
# Batasan Rehab & Olahraga dan Alat Pemeriksaan 9.3.0

1. Belum diuji di ponsel sungguhan, Windows, dan macOS. Sudah dijalankan di Obsidian 1.14.4 untuk Linux.
2. Isi program, atlas cedera, simulator, dan 73 gerakan susunan MedPro belum ditinjau klinisi. 74 rujukan baru belum dicocokkan satu per satu (`docs/rehab-studio/RUJUKAN.md`).
3. Analisis gerak, jalan, dan postur baru dicocokkan dengan animasi yang sudutnya diketahui, belum dengan orang sungguhan.
4. Obsidian desktop tidak menyediakan lokasi. Lari direkam dari ponsel, GPX, atau catatan manual.
5. 372 latihan belum punya animasi: 239 dua pose, 132 satu pose, 1 diagram. 18 kelompok gambar RepDB sama persis untuk latihan yang sedikit berbeda.
6. 36 kelompok latihan muncul dua kali karena ada di dua sumber.
7. Paket `medpro-pose.bin` baru bisa diunduh setelah rilis 9.3.0 Anda terbitkan. Sebelum itu, impor dari berkas.
8. Tidak ada satu pun dari 25 alat pemeriksaan yang sudah divalidasi klinis (`docs/alat-pemeriksaan/BATAS-KLINIS.md`).

<!-- /rehab-studio -->

<!-- pixel-hospital -->
# Batasan Pixel Hospital

1. Sudah dijalankan di Obsidian 1.14.4 untuk Linux. Belum diuji di Obsidian Windows dan macOS, HP Android sungguhan, atau iPhone. Tangkapan Android adalah emulasi Chromium.
2. Belum ada isi yang ditinjau dokter. Semua kasus berstatus draf.
3. Satu kasus bisa dituntaskan. Nyeri perut dan sesak baru cuplikan: bisa ditanya dan diperiksa, belum bisa diselesaikan.
4. Semua bunyi disintesis dan belum dinilai klinisi. Foto toraks dan EKG adalah ilustrasi.
5. Mode ujian, pasien anak, kehamilan, kulit, muskuloskeletal, ABCDE bertahap, kunjungan ulang, dan pembuat kasus belum ada.
6. Ruangan dan kendaraan masih gambar 9.1. Yang berganti gaya adalah panel, HUD, dan layar judul.
7. Raut muka baru digambar saat pertama kali muncul. Di HP lambat bisa terasa jeda sekitar 0,1 detik.
8. Di perangkat tanpa Web Audio, bunyi diganti teks, sehingga latihan tebak bunyi tidak berguna.
9. Pencocokan pertanyaan bebas memakai kata kunci. Pertanyaan di luar isi kasus dijawab "maksudnya bagaimana, ya?".
10. Isi mini-game lama (tensi, cuci tangan, EKG, dan lainnya) masih gambar 9.1 di dalam bingkai baru.
11. Paket anatomi HD, OCR, dan rehab dicari dulu di rilis 9.3.0, lalu di rilis terbaru. Selama 9.3.0 belum Anda terbitkan di GitHub, paketnya diambil dari rilis terbaru yang ada.

## Fitur yang perlu ditinjau

- Kasus batuk pilek dan penilaian obatnya (dokter).
- Titik auskultasi, urutan pemeriksaan perut, dan toleransi hasil ukur (dokter).
- Bunyi paru, jantung, dan Korotkoff (dokter yang terbiasa mengajar auskultasi).
- 17 kasus lama yang mewajibkan pasang infus karena salah baca teks (daftarnya di `MEDICAL-CONTENT-REVIEW.md`, keputusan pemilik).
- Rumus monitor lama dan 529 kasus otomatis (keputusan pemilik).
<!-- /pixel-hospital -->

# Batasan Kalender dokter

1. Pengingat hanya berjalan selama Obsidian terbuka. Untuk pengingat saat tertutup, ekspor ICS ke kalender ponsel.
2. ICS adalah pertukaran sekali jalan. Tidak ada sinkronisasi dua arah dengan Google, Apple, atau Outlook.
3. Libur nasional hanya tersedia untuk 2026 dan 2027 sesuai SKB. Tahun berikutnya diisi setelah keputusannya terbit.
4. Tanggal Hijriah memakai hisab tabular dan bisa berbeda 1 sampai 2 hari dari penetapan Kementerian Agama.
5. Jam giliran, kebutuhan orang, dan batas istirahat pada contoh bukan ketentuan resmi. Isi sesuai tempat Anda.
6. Persetujuan tukar dinas dicatat manual. MedPro tidak mengirim permintaan ke orang lain.
7. Seret, cubit, dan usap diuji di Chromium, belum di HP sungguhan.

<!-- resep-studio -->
# Batasan Resep Studio

1. Belum diuji di Obsidian asli atau HP Android sungguhan.
2. Isi medis dan kasus latihan belum ditinjau dokter atau apoteker.
3. Dosis di database belum punya sitasi masing-masing.
4. Data label resmi baru 64 obat dan berasal dari FDA, bukan BPOM.
5. Stabilitas dan masa simpan racikan tidak tersedia.
6. Jadwal kontrol, pencegahan, dan catatan kelompok khusus yang baru (`src/dz-plus-t.ts`) serta pemantauan obat (`src/pantau91.ts`) belum ditelaah klinisi dan tidak punya sitasi per kalimat.
7. Batas ginjal famotidin di database (CrCl di bawah 50) berbeda dari label FDA terbaru (di bawah 60). Data lama tidak ditimpa dan perlu diputuskan apoteker.
8. 225 regimen berupa teks sehingga tidak dihitung otomatis.
<!-- /resep-studio -->

# KNOWN-LIMITATIONS — batasan yang diketahui

1. **Belum diuji di Obsidian asli.** Semua tangkapan layar dan uji dijalankan di Chromium dengan tiruan Obsidian. HP Android sungguhan, WebView-nya, papan ketik layar, dan plugin lain di vault Anda belum teruji.
2. **Anatomi 3D** diuji dengan penggambar perangkat lunak (tanpa GPU) dan model ringan. Kehalusan, model HD, dan pemakaian baterai di HP belum diukur.
3. **Tanpa internet di lingkungan uji.** Gambar Wikipedia, ubin peta, unduhan paket (HD, OCR, rehab), masuk akun, dan sinkron tidak diuji terhadap layanan aslinya. Kodenya tidak diubah.
4. **Ukuran huruf ikon dan tata letak bisa berbeda** beberapa piksel di Windows, macOS, iOS, dan Android karena mesin huruf masing-masing.
5. **Sorotan warna pada pencarian materi** memakai CSS Custom Highlight (Chromium 105+, iOS 17.2+). Di WebView lebih lama, pencarian tetap melompat ke hasil, hanya tanpa warna.
6. **Animasi lipatan** memakai `::details-content` (Chromium 131+). Di versi lama lipatan tetap berfungsi, hanya tanpa gerak.
7. **Diagram patofisiologi**: penyakit yang belum punya data rinci memakai peta yang disusun otomatis dari materinya. Keterangan ini tampil di bawah peta.
8. **14 halaman setelah 5.13** tidak punya pembanding asli. Tampilannya mengikuti komponen 5.13, jadi kemiripannya adalah penilaian, bukan pengukuran.
9. **Kontras**: teks di atas gambar SVG dan cincin progres tidak dapat dinilai otomatis dan diperiksa dengan mata.
10. **Alat klinis dan materi medis** tetap alat bantu. Status telaah setiap rujukan tertulis di aplikasi dan di `MEDICAL-CONTENT-REVIEW.md`; restorasi ini tidak mengubah isi medis.
11. **Lisensi aset anatomi**: sebagian aset telinga dalam dan ginjal berlisensi NonCommercial (`ANATOMY-ASSET-LICENSES.md`). Ini perlu diputuskan bila MedPro dijual.
12. **Tag 8.0.0 di GitHub** berisi manifest 7.7.0. Rilis ini memakai tag 9.0.0.
13. **Isi medis baru belum ditelaah klinisi.** Ini berlaku untuk pasien virtual, escape room, ujian lisan, anamnesis, tanda bahaya, atlas, dan simulator.
14. **62 dari 78 rujukan baru belum dicocokkan dengan sumber aslinya.** Status tiap rujukan tertulis di `MEDICAL-REFERENCES.md`. Tahun pada Mesin waktu kedokteran juga ditulis dari pengetahuan umum.
15. **Gambar atlas dibuat dengan kode atau dihitung dari model 3D**, bukan foto pasien. Warna carik celup dan preparat di layar tidak boleh dipakai untuk membaca sampel asli.
16. **DICOM** terkompresi JPEG 2000, JPEG-LS, dan JPEG lossless belum dapat dibuka.
17. **Transkripsi suara** bergantung pada mesin bawaan peramban dan tidak tersedia di semua perangkat. Bila tersedia, sebagian peramban mengirim suara ke layanannya; aplikasi memberi tahu sebelum dinyalakan.
18. **Paket aset tambahan** hanya dapat dipasang dari berkas. Belum ada katalog unduhan.
19. **Pixel Clinic**: kontrol sentuh, kamera, dan laju gambar belum diukur di HP sungguhan.
