# Kemajuan 70 fitur (MedPro 9.0.0)

Diperbarui 2026-12-23. Status mengikuti pengujian yang benar-benar dijalankan. **Pengujian lulus** berarti dibuka pada 1280 dan 390 piksel tanpa galat dan tanpa isi keluar layar, lalu interaksi utamanya dijalankan, di Chromium dengan tiruan Obsidian. HP sungguhan belum diuji.

| No | Fitur | Status | Uji yang dijalankan | Batas |
|---|---|---|---|---|
| 01 | Papan diagnosis banding | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; seret kartu, matriks, tema gelap | Urutan memakai kecocokan temuan dengan materi MedPro, bukan peluang penyakit. Tidak menetapkan diagnosis. |
| 02 | Peta gejala | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; pilih regio, penjalaran | Hubungan lokasi dan organ bersifat umum; nyeri alih bisa menyimpang. |
| 03 | Asisten anamnesis | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; alur wawancara sampai draf SOAP | Jawaban tidak pernah diisi otomatis. |
| 04 | Radar tanda bahaya | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; tema gelap | Bukan skor risiko. Butir kosong berarti belum dinilai, bukan aman. |
| 05 | Langkah klinis berikutnya | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; algoritme dijalankan | – |
| 06 | Meja komando IGD | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; timer dan catatan berjam | Alat pencatat. Keputusan tetap mengikuti pemeriksaan dan pedoman setempat. |
| 07 | Monitor pasien virtual | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; ganti skenario, bekukan | Gelombang sintetis untuk belajar, bukan monitor pasien. |
| 08 | Simulator resusitasi | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; permainan otomatis VF dan PPH sampai ROSC | Kasus hiperkalemia, tension pneumotoraks, tenggelam, dan pVT belum dimainkan sampai selesai satu per satu |
| 09 | Simulasi triase IGD | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; penilaian sampai umpan balik | Memakai Australasian Triage Scale saja. Semua pasien fiktif. |
| 10 | Peta tubuh trauma | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; ekspor PNG | Ukuran diisi dari pemeriksaan, tidak dihitung dari gambar. |
| 11 | Studio campur obat IV | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; alur penuh dengan seret di 390 px | Skala spuit di layar hanya ilustrasi. |
| 12 | Dosis ginjal & hati | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat | Tidak mengubah resep. Metode estimasi tidak saling menggantikan. |
| 13 | Obat hamil & menyusui | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat | Data yang kosong ditulis belum ada data, bukan aman. |
| 14 | Tinjauan polifarmasi | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat | – |
| 15 | Penatagunaan antibiotik | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat | Spektrum umum, bukan hasil uji kepekaan pasien. Pola resistansi lokal tidak disediakan. |
| 16 | Baca hasil laboratorium | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; pola antarparameter | Hasil baca foto dan tempelan wajib Anda periksa sebelum dipakai. |
| 17 | Diagram asam-basa | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; contoh dan titik diagram | – |
| 18 | Mikroskop darah | Pengujian lulus | 18 sediaan darah, 15 sedimen urin, dan 20 jaringan dilihat satu per satu; jelajah, banding, latihan, hitung jenis 20 sel, indeks | Semua gambar dilukis program, bukan foto mikroskop |
| 19 | Dasbor tren klinis | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; garis baca, penanda kejadian | Satuan berbeda selalu digambar di grafik terpisah. |
| 20 | Urinalisis interaktif | Pengujian lulus | 15 sedimen dan 11 kasus carik celup; pembacaan 10 bantalan | Gambar sintetis |
| 21 | Workstation radiologi | Pengujian lulus | Pembaca DICOM diuji dengan 6 berkas sintetis; penggaris 100 px × 0,7 mm = 70 mm; anotasi, kalibrasi, ekspor | JPEG 2000 belum didukung; bukan alat diagnostik tersertifikasi |
| 22 | Studio stetoskop | Pengujian lulus | 29 kasus jantung, paru, dan perut; seret stetoskop, bel atau diafragma, tahan napas, banding, tebak kasus, cari titik; bunyi benar-benar berjalan di penguji | Semua bunyi sintetis. Letak titik di halaman lama yang terbalik kiri-kanan sudah diperbaiki |
| 23 | Pemeriksaan saraf kranial | Pengujian lulus | 23 sindrom: tiap sindrom punya kelainan, tanpa lesi semua normal; OSCE dan kuis | – |
| 24 | Rakit lesi kulit | Pengujian lulus | 18 bentuk, 33 contoh penyakit, 6 warna kulit; deskripsi, pencocokan dengan materi, galeri, banding, dan dua jenis kuis | Gambar dilukis program; hanya membandingkan ciri dengan materi, tidak menilai foto |
| 25 | Mesin patofisiologi | Pengujian lulus | 24 peta mekanisme digambar tanpa simpul bertumpuk; pemutar langkah, sorot jalur, penjelasan, tautan obat dan penyakit; ekspor PNG ditambahkan juga ke mindmap penyakit | Hubungan ditulis satu per satu; belum ditelaah klinisi |
| 26 | Studio surat rujukan | Pengujian lulus | Isi, pratinjau, impor CPPT terpilih, label DRAF, 1280 dan 390 gelap | Cetak langsung hanya di komputer; di ponsel lewat PDF |
| 27 | Studio edukasi pasien | Pengujian lulus | Templat, database penyakit, penyederhana istilah, mode lansia, WhatsApp | Isi dari database penyakit berbahasa tenaga kesehatan dan harus disunting |
| 28 | Papan operan | Pengujian lulus | Lima lajur, per kasus, garis waktu, privasi, tinjauan ekspor | Tidak mengirim data; status diisi manual |
| 29 | Toolkit Puskesmas & internsip | Pengujian lulus | 20 program, jadwal, rekap, laporan | Sebagian besar rujukan aturan belum dicocokkan isinya; target adalah target pribadi |
| 30 | Logbook medis | Pengujian lulus | Kalender, garis waktu, tabel, analisis, ekspor | Pencocokan sistem tubuh memakai nama atau kode ICD |
| 31 | Pasien virtual tanpa batas | Pengujian lulus | 22 skenario x 60 variasi tanpa galat, 8 mode, 1280 dan 390 | skenario belum ditinjau klinisi |
| 32 | Escape room medis | Pengujian lulus | 10 misi, 4 jenis teka-teki, permainan penuh diuji otomatis | materi belum ditinjau klinisi |
| 33 | Analisis belajar | Pengujian lulus | radar, peta panas, tren, rencana 7 hari diuji dengan data uji | tidak memperkirakan kelulusan |
| 34 | Semesta pengetahuan | Pengujian lulus | 22 simpul awal, buka cabang, alasan garis, saring | catatan vault dibaca dari metadata saja |
| 35 | Karier dokter di Pixel Clinic | Pengujian lulus | 7 jenjang karier, sif, operan, 3 ruang baru, 3 mini game, tabrakan kendaraan, 47 peta diaudit | kontrol sentuh belum diuji pada HP Android sungguhan |
| 36 | Studio nyeri | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; tarik gambar nyeri | Hasil instrumen berbeda tidak digabung dalam satu garis. |
| 37 | Buku tumbuh kembang | Pengujian lulus | Tujuh indikator WHO, umur koreksi, geser dan perbesar, pembanding, PNG dan PDF; 1280 dan 390 gelap | Kurva khusus bayi prematur tidak disertakan |
| 38 | Linimasa vaksin | Pengujian lulus | Program nasional dan IDAI dipisah, kalender, kartu PDF, pengingat | KMK 35/2025 dibaca sebagian; pengingat hanya muncul selama Obsidian terbuka |
| 39 | Perjalanan kehamilan | Pengujian lulus | Cincin 40 minggu, 12 ilustrasi janin diperiksa, grafik berat dan tekanan darah | Ilustrasi skematis; rujukan selain rumus belum dicocokkan ulang |
| 40 | Studio partograf | Pengujian lulus | Dua metode terpisah, enam kasus, seret titik, putar, bandingkan | Hanya simulasi; dokumentasi pasien tetap di tab Partograf lama |
| 41 | Simulator jahit luka | Pengujian lulus | terpandu, 5 teknik, potret 1280 dan 390 | penilaian hanya letak titik di layar |
| 42 | Atlas instrumen | Pengujian lulus | atlas, banding, tebak, label | gambar vektor buatan sendiri, bukan foto |
| 43 | Studio perawatan luka | Pengujian lulus | diagram, pembanding kunjungan, balutan, ceklis, 1280 dan 390 | persetujuan foto dicatat per pasien |
| 44 | Atlas fraktur | Pengujian lulus | 11 tulang × jenis patah dilihat dalam gambar tulang dan sinar-X; dua proyeksi, seret fragmen, kuis | Sinar-X dihitung dari model 3D dewasa; lempeng tumbuh digambar di atasnya |
| 45 | Papan persiapan tindakan | Pengujian lulus | ceklis, meja, OSCE, tantangan waktu | isi set mengikuti fasilitas |
| 46 | Simulator EKG 12 sadapan | Pengujian lulus | 42 pola EKG dilihat satu per satu; ketuk gelombang, kaliper (PR 0,290 detik cocok dengan model), banding, kuis, atur sendiri; 56 bingkai per detik di perender perangkat lunak | Model satu dipol dengan matriks Dower; kelainan yang sangat setempat (Brugada) tidak ditiru |
| 47 | Funduskopi virtual | Pengujian lulus | 15 kelainan fundus; jelajah, banding, latihan | Gambar sintetis |
| 48 | Otoskopi virtual | Pengujian lulus | 18 kelainan telinga; jelajah, banding, kasus | Gambar sintetis |
| 49 | Simulator USG | Pengujian lulus | 19 kasus simulasi CT/MRI; jendela, irisan tiga arah, tebak struktur | Volume dibuat dari model 3D, bukan pasien |
| 50 | Navigator irisan CT/MRI | Pengujian lulus | 18 jendela USG; cari bidang, tebak kasus | Gambar sintetis |
| 51 | Balans cairan | Pengujian lulus | wadah, sif, peta jam, antarhari | jam tanpa catatan ditandai |
| 52 | Simulator pompa infus | Pengujian lulus | dua pompa, 5 jenis soal, 6 kasus kesalahan | rentang laju khas simulasi |
| 53 | Perencana menu | Pengujian lulus | Papan enam waktu makan, piring, penukar, recall, mingguan, PDF | Nilai gizi perkiraan per porsi dari daftar yang sudah ada |
| 54 | Konverter satuan medis | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat; hasil konversi | Satuan yang tidak sejenis ditolak. |
| 55 | Bandingkan skor klinis | Pengujian lulus | Potret 1280 & 390 px, tanpa luber dan galat | Skor yang sekelompok belum tentu bisa saling menggantikan. |
| 56 | Studio surat keterangan | Pengujian lulus | Delapan templat, pengesahan pemeriksa, tiga ukuran kertas | Tanda tangan dan stempel dibubuhkan sendiri |
| 57 | Catatan suara | Pengujian lulus | Rekam, jeda, penanda, putar, saran ejaan diuji dengan mikrofon tiruan | Transkripsi otomatis bergantung peramban dan biasanya memakai internet; belum diuji di Android |
| 58 | Kamus istilah medis | Pengujian lulus | 716 entri, arti ganda, pemecahan kata, teks pilihan | Arti umum kebahasaan, belum ditelaah klinisi |
| 59 | Penjelajah ICD | Pengujian lulus | Pohon 22 bab dan 274 blok, pembanding, jejak | Catatan inklusi dan eksklusi dibuka di peramban resmi WHO karena lisensinya; ICD-9-CM hanya tindakan yang sering dipakai |
| 60 | Penyusun protokol | Pengujian lulus | Penyunting, urung, jalankan, tinjau, sajikan, versi, impor JSON | Pemeriksaan otomatis hanya untuk susunan alur |
| 61 | Ujian lisan | Pengujian lulus | 15 stase, 7 bentuk ujian, ketersediaan soal diuji per stase | nilai berasal dari centang rubrik pengguna |
| 62 | Istana memori | Pengujian lulus | 8 ruangan, jalan, susun, ingat, tinjau, sumber FSRS baru | gambar piksel dibuat dari kode |
| 63 | Penyusun mind map | Pengujian lulus | susun, belajar, presentasi, pilihan ganda, impor dan ekspor | pratinjau PDF belum dicek di perangkat nyata |
| 64 | Studio oklusi gambar | Pengujian lulus | kotak, elips, poligon, bebas, kelompok; 6 cara belajar; koordinat pecahan | format lama tetap terbaca |
| 65 | Buku kesalahan | Pengujian lulus | sumber: 9 kuis lama, ujian, Pixel Clinic, dan semua simulasi 9.0 | kesalahan sebelum 9.0 tidak tercatat |
| 66 | Laboratorium jaringan | Pengujian lulus | 20 jaringan normal dan sakit; pembesaran, label, banding | Gambar sintetis |
| 67 | Simulator fisiologi | Pengujian lulus | 10 model, 43 skenario dihitung dan diperiksa kewajarannya; animasi, grafik, pembanding, isian angka | Model statis pendidikan; pangkat pada model glukosa, hormon, dan pencernaan dipilih untuk belajar dan ditulis sebagai asumsi |
| 68 | Simulasi bencana | Pengujian lulus | 8 bencana, 5 mode, mesin diuji 48 putaran otomatis, putar ulang | peta dan fasilitas fiktif |
| 69 | Mesin waktu kedokteran | Pengujian lulus | 60 tonggak, 9 perbandingan pedoman, garis datar dan tegak | rujukan ditulis dari ingatan umum, perlu dicek pustakawan |
| 70 | Rakit simulasi | Pengujian lulus | 19 jenis simpul, pemeriksa struktur, pemutar, 1200 putaran acak tanpa macet, impor dibersihkan | isi medis kasus buatan pengguna tidak dapat diperiksa otomatis |

## Daftar periksa

**DB** memakai isi database MedPro yang sudah ada. **Lewat halaman** berarti logikanya diuji dengan menjalankan halamannya, bukan uji unit terpisah. Kolom validasi medis berisi **belum** untuk semua isi klinis karena belum ada klinisi yang menelaahnya.

| No | Audit awal | Data | Layar laptop | Layar HP 390 px | Terang | Gelap | Fungsi inti | Interaksi | Integrasi | Luring | Tersimpan | Rujukan medis | Validasi medis | Galat tertangani | Uji unit | Uji fungsi | Uji visual | Tangkapan layar | Dokumentasi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 02 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 03 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 04 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 05 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 06 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 07 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 08 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 09 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 10 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 11 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 12 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 13 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 14 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 15 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 16 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 17 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 18 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 19 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 20 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 21 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 22 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 23 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 24 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 25 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 26 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 27 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 28 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 29 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 30 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 31 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 32 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 33 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 34 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 35 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 36 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 37 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 38 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 39 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 40 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 41 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 42 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 43 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 44 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 45 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 46 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 47 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 48 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 49 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 50 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 51 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 52 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 53 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 54 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 55 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 56 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 57 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 58 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 59 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 60 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 61 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | DB | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 62 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 63 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 64 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 65 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 66 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | sebagian | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 67 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 68 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 69 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | belum | ✓ | lewat halaman | ✓ | ✓ | ✓ | ✓ |
| 70 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
