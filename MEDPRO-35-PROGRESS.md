# Kemajuan fitur 01–35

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
