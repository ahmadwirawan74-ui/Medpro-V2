# Aturan klinis fitur 9.0

Batas yang berlaku di semua fitur:

- Aplikasi menunjukkan alasan dan sumber, tidak menetapkan diagnosis dan tidak menulis persentase peluang.
- Kolom kosong berarti belum dinilai atau belum ada data, bukan normal atau aman.
- Resep, CPPT, dan surat tidak pernah terisi atau tersimpan tanpa tombol yang Anda tekan. Tanda tangan dan stempel tidak dibuat.
- Simulasi, gim, dan latihan diberi label dan memakai pasien fiktif.

## Batas per fitur

| No | Fitur | Batas yang ditulis di aplikasi |
|---|---|---|
| 01 | Papan diagnosis banding | Urutan memakai kecocokan temuan dengan materi MedPro, bukan peluang penyakit. Tidak menetapkan diagnosis. |
| 02 | Peta gejala | Hubungan lokasi dan organ bersifat umum; nyeri alih bisa menyimpang. |
| 03 | Asisten anamnesis | Jawaban tidak pernah diisi otomatis. |
| 04 | Radar tanda bahaya | Bukan skor risiko. Butir kosong berarti belum dinilai, bukan aman. |
| 06 | Meja komando IGD | Alat pencatat. Keputusan tetap mengikuti pemeriksaan dan pedoman setempat. |
| 07 | Monitor pasien virtual | Gelombang sintetis untuk belajar, bukan monitor pasien. |
| 08 | Simulator resusitasi | Latihan urutan berpikir; tidak menggantikan pelatihan ACLS/BHL. |
| 09 | Simulasi triase IGD | Memakai Australasian Triage Scale saja. Semua pasien fiktif. |
| 10 | Peta tubuh trauma | Ukuran diisi dari pemeriksaan, tidak dihitung dari gambar. |
| 11 | Studio campur obat IV | Skala spuit di layar hanya ilustrasi. |
| 12 | Dosis ginjal & hati | Tidak mengubah resep. Metode estimasi tidak saling menggantikan. |
| 13 | Obat hamil & menyusui | Data yang kosong ditulis belum ada data, bukan aman. |
| 15 | Penatagunaan antibiotik | Spektrum umum, bukan hasil uji kepekaan pasien. Pola resistansi lokal tidak disediakan. |
| 16 | Baca hasil laboratorium | Hasil baca foto dan tempelan wajib Anda periksa sebelum dipakai. |
| 18 | Mikroskop darah | Gambar digital buatan, bukan foto mikroskop. |
| 19 | Dasbor tren klinis | Satuan berbeda selalu digambar di grafik terpisah. |
| 20 | Urinalisis interaktif | Warna di layar tidak boleh dipakai membaca carik celup asli. |
| 21 | Workstation radiologi | Bukan alat diagnostik. DICOM terkompresi JPEG 2000/JPEG-LS belum didukung. |
| 22 | Studio stetoskop | Bunyi sintetis untuk pendidikan, bukan rekaman pasien. |
| 24 | Rakit lesi kulit | Tidak menilai foto pasien. |
| 26 | Studio surat rujukan | Berlabel DRAF; tanda tangan dan stempel tidak dibuat otomatis. |
| 29 | Toolkit Puskesmas & internsip | Target adalah target pribadi yang Anda isi, bukan indikator resmi. |
| 31 | Pasien virtual tanpa batas | Semua pasien fiktif. |
| 33 | Analisis belajar | Menggambarkan performa latihan, bukan kemampuan klinis atau peluang lulus. |
| 36 | Studio nyeri | Hasil instrumen berbeda tidak digabung dalam satu garis. |
| 38 | Linimasa vaksin | Riwayat kosong berarti belum tercatat, bukan belum pernah divaksin. |
| 40 | Studio partograf | Tidak memberi keputusan tindakan otomatis. |
| 41 | Simulator jahit luka | Tidak menggantikan latihan langsung dengan supervisi. |
| 43 | Studio perawatan luka | Jenis dan derajat luka diisi pemeriksa, tidak ditebak dari foto. |
| 44 | Atlas fraktur | Citra sinar-X dihitung dari model 3D, bukan foto pasien. |
| 45 | Papan persiapan tindakan | Susunan alat bisa berbeda menurut SOP fasilitas. |
| 46 | Simulator EKG 12 sadapan | Sinyal sintetis dari model dipol, bukan rekaman pasien. |
| 47 | Funduskopi virtual | Retina digambar, bukan foto fundus. |
| 48 | Otoskopi virtual | Membran timpani digambar, bukan foto. |
| 49 | Simulator USG | Gema dihitung dari model anatomi; tidak ada pantulan nyata seperti pada pasien. |
| 50 | Navigator irisan CT/MRI | Volume dibuat dari model anatomi, bukan pemindaian pasien. |
| 51 | Balans cairan | Jam tanpa catatan ditandai kosong, tidak dihitung nol. |
| 52 | Simulator pompa infus | Tidak terhubung ke pompa sungguhan. |
| 54 | Konverter satuan medis | Satuan yang tidak sejenis ditolak. |
| 55 | Bandingkan skor klinis | Skor yang sekelompok belum tentu bisa saling menggantikan. |
| 57 | Catatan suara | Transkripsi bawaan peramban dapat memakai internet; ada peringatan sebelum dipakai. |
| 59 | Penjelajah ICD | Tidak menetapkan kode akhir klaim. |
| 60 | Penyusun protokol | Status disetujui hanya diisi setelah pengesahan yang sebenarnya. |
| 61 | Ujian lisan | Penilaian diri; tidak setara penilaian penguji. |
| 66 | Laboratorium jaringan | Preparat digambar komputer, bukan foto histologi. |
| 67 | Simulator fisiologi | Model sederhana untuk belajar, bukan perkiraan respons pasien. |
| 68 | Simulasi bencana | Lokasi dan fasilitas pada peta tidak nyata. |
| 69 | Mesin waktu kedokteran | Isi lama ditampilkan sebagai sejarah, bukan anjuran. |
| 70 | Rakit simulasi | Pemeriksaan struktur tidak menilai kebenaran medis isi kasus. |
