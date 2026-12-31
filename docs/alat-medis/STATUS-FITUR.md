# Status F01 sampai F40 dan sepuluh pengalaman

Status: **siap dan diuji** berarti dijalankan sampai selesai di Obsidian 1.14.4 untuk Linux, pada ukuran komputer dan HP. Belum ada yang diuji di HP Android, iPhone, Windows, atau macOS asli. Hasil ujinya ada di [12.0.0-UJI.md](../12.0.0-UJI.md).

| ID | Fitur | Status | Kode | Cara mencoba | Bukti | Kekurangan |
|---|---|---|---|---|---|---|
| F01 | 3D Instrument Explorer | siap dan diuji | `src/il/panggung.ts`, `kerja.ts` | Alat Medis › pilih alat › Jelajah | 114 dari 124 alat. Satu mesin WebGL dipakai bergantian; perpindahan tidak meninggalkan objek lama | 10 alat belum bermodel 3D: Forseps aligator, Cermin laring, Pengait benda asing, Spekulum kelopak, Klem kalazion, Set partus, Raspatorium, Rongeur, Gergaji Gigli, Gunting gips |
| F02 | Interactive Hotspot | siap dan diuji | `src/il/kerja.ts` (Bagian) | Meja Kerja › Bagian | Penanda mengikuti model; bagian yang tertutup model tidak bisa dipilih | – |
| F03 | Exploded View | siap dan diuji | `src/il/panggung.ts` (urai) | Meja Kerja › Urai | Garis penghubung tampil, kembali rapat ke posisi awal | Hanya untuk alat yang modelnya terdiri dari beberapa bagian |
| F04 | Virtual Disassembly | siap dan diuji | `src/il/rakit.ts` | Meja Kerja › Rakit | 64 alat. Terpandu atau bebas, arah keliru ditolak, urungkan dan ulang | – |
| F05 | Mechanism Simulator | siap dan diuji | `src/il/model-*.ts` (gerak) | Meja Kerja › Gerak | 65 alat; gerak mengikuti poros, batas, dan pengunci | – |
| F06 | X-Ray View | siap dan diuji | `src/il/panggung.ts` (tembus) | Meja Kerja › Tembus | Struktur dalam hanya pada 21 alat yang bagian dalamnya dibuat | Alat lain hanya punya transparansi dan isolasi bagian |
| F07 | Real Size Mode | sebagian | `src/il/ukuran.ts`, `kerja.ts` | Meja Kerja › Ukuran, lalu kalibrasi dengan kartu | Perhitungan dan ketidakpastian diuji | Hanya 6 alat yang ukurannya punya sumber. Hasil di layar fisik belum diukur dengan penggaris |
| F08 | Instrument Comparison | siap dan diuji | `src/il/kerja.ts` (Banding) | Meja Kerja › Banding, 2 sampai 4 alat | Kamera serentak dan ciri pembeda dari 72 pasangan | Skala sama hanya aktif bila ukuran kedua alat diketahui |
| F09 | Macro Inspection | siap dan diuji | `src/il/kerja.ts` (Dekat) | Meja Kerja › Dekat | Memberi tahu bila model tidak cukup rinci | – |
| F10 | Virtual Hand Grip | sebagian | `src/il/tangan.ts`, `data/genggam.json` | Meja Kerja › Pegang | Kanan dan kiri, jeda, putar, dan perlambat | 41 alat genggam. Posenya dihitung, belum diperiksa instruktur |
| F11 | Guess the Instrument | siap dan diuji | `src/il/soal.ts`, `sesi.ts` | Latihan › Tebak alat | Pilihan atau ketik; sinonim diterima | – |
| F12 | Guess the Tip | siap dan diuji | `src/il/soal.ts` | Latihan › Tebak dari ujungnya | Petunjuk bertahap, lalu alat utuh | – |
| F13 | Spot the Difference | siap dan diuji | `src/il/soal.ts` | Latihan › Cari bedanya | Hanya pasangan yang cirinya terlihat pada model | – |
| F14 | Instrument Anatomy Quiz | siap dan diuji | `src/il/soal.ts`, `panggung.ts` | Latihan › Tunjuk bagiannya | Toleransi sentuh; sisi tersembunyi tidak bisa dipilih | – |
| F15 | Blind Identification | siap dan diuji | `src/il/soal.ts` | Latihan › Siluet | Sudut yang membuat dua jawaban sama-sama benar dibuang | – |
| F16 | Flashcard 3D | siap dan diuji | `src/il/kartu.ts`, `src/rl/kartu.ts` | Latihan › Kartu 3D | Model bisa diputar di sisi depan; jadwal FSRS yang ada | – |
| F17 | Function Matching | siap dan diuji | `src/il/soal.ts` | Latihan › Cocokkan fungsi | Lebih dari satu jawaban benar bila katalog mendukung | – |
| F18 | Medical Pronunciation | sebagian | `src/il/suara.ts` | Meja Kerja › tombol pelafalan pada keterangan | Penggalan suku kata selalu tampil; kecepatan bisa diubah | Suara memakai mesin suara perangkat. Di komputer uji tidak ada suara Indonesia, jadi bunyinya belum didengar |
| F19 | Adaptive Learning | siap dan diuji | `src/rl/inti.ts` (antrean, tertukar) | Latihan › Latihan 3 menit | Alasan pemilihan soal ditulis di atas soalnya | – |
| F20 | Instrument Mastery | siap dan diuji | `src/il/halaman.ts`, `src/rl/inti.ts` | Latihan, bagian Penguasaan | Nama, bagian, fungsi, dan penerapan dihitung terpisah, dengan jumlah percobaan | Bukan pernyataan kompetensi klinis |
| F21 | Virtual Instrument Tray | siap dan diuji | `src/il/sim-baki.ts` | Simulator › Susun baki | Seret atau ketuk; susunan sendiri disimpan | – |
| F22 | Scrub Nurse Simulator | siap dan diuji | `src/il/sim-perawat.ts` | Simulator › Asisten kamar operasi | Ketepatan dan waktu dipisah, sampai 20 alat | – |
| F23 | OSCE Equipment Station | siap dan diuji | `src/rl/osce.ts` | Simulator › Stasiun OSCE | Daftar alat tersembunyi pada ujian, ulasan per butir | 5 stasiun |
| F24 | Missing Instrument | siap dan diuji | `src/il/sim-baki.ts` | Simulator › Alat yang kurang | Set berasal dari daftar alat tindakan MedPro | – |
| F25 | Wrong Instrument | siap dan diuji | `src/il/sim-baki.ts` | Simulator › Alat yang keliru | Tandai, jelaskan, lalu ganti | – |
| F26 | Sterile Field | siap dan diuji | `src/il/sim-steril.ts` | Simulator › Lapangan steril | Lintasan direkam dan titik pelanggaran bisa diputar ulang | Rubrik mengikuti Nursing Skills 2e bab 4.4, belum ditinjau perawat kamar operasi |
| F27 | Instrument Counting | siap dan diuji | `src/il/sim-hitung.ts` | Simulator › Hitung instrumen | Awal, tambahan, kembali, dan akhir per jenis; selisih tidak bisa ditutup tanpa keputusan | – |
| F28 | Clinical Case Integration | siap dan diuji | `src/rl/alur.ts`, `alur-dz.ts` | Halaman penyakit › Alur belajar | A1 dan alur efusi pleura penuh dari awal sampai kembali | – |
| F29 | Equipment Troubleshooting | siap dan diuji | `src/il/sim-rusak.ts` | Simulator › Alat bermasalah | 5 gangguan; penyebabnya diacak dan tiap pilihan memberi respons berbeda | – |
| F30 | Multiplayer OSCE | siap dan diuji | `src/rl/osce.ts` | Stasiun OSCE › Berdua | Satu perangkat bergantian, layar peralihan, rubrik penguji terpisah | Ditandai jelas sebagai mode lokal |
| F31 | AI Instrument Scanner | sebagian | `src/il/kenali.ts`, `sim-kamera.ts` | Simulator › Kamera pengenal alat (paket 3,6 MB) | Model berjalan di perangkat dan keluarannya sama dengan TensorFlow Lite pada 60 foto. Foto buram dan benda lain menjadi "Tidak dikenali" | Hanya enam kelompok alat, satu foto uji per alat. Kamera HP asli belum dicoba |
| F32 | Augmented Reality | sebagian | `src/il/sim-ar.ts` | Simulator › Alat di ruang nyata | Penampil 3D di atas gambar kamera dan saat kamera ditolak sudah diuji | Deteksi bidang (WebXR) dibuat tetapi belum pernah dijalankan di perangkat yang mendukung |
| F33 | Virtual Pocket | siap dan diuji | `src/il/saku.ts` | Tombol saku di Meja Kerja, atau pencarian "Saku" | Model, catatan, dan latihan terakhir dari halaman mana pun | – |
| F34 | Instrument Time Machine | siap dan diuji | `src/il/sim-waktu.ts` | Simulator › Mesin waktu alat | Tahun hanya yang tertulis pada sumbernya | 4 alat |
| F35 | Voice Control | sebagian | `src/il/perintah.ts`, `sim-perawat.ts` | Asisten kamar operasi › Perintah | Semua perintah punya padanan ketikan, dan padanan itu diuji | Pengenal suara bergantung pada perangkat. Tidak tersedia di Obsidian komputer uji, jadi belum dicoba dengan suara |
| F36 | Digital Twin Equipment | siap dan diuji | `src/il/sim-perangkat.ts`, `sim-monitor.ts` | Simulator › Tensimeter, Defibrilator, Oksimeter, Monitor pasien | Tombol, tampilan, dan alarm saling memengaruhi. Pompa infus dan ventilator memakai simulator yang sudah ada | Perangkat generik, bukan replika merek |
| F37 | Instrument Sound Library | siap dan diuji | `src/il/suara.ts`, `sim-suara.ts` | Simulator › Perpustakaan suara | 35 suara; 16 rekaman manekin dan 19 buatan, dibedakan di layar | Tidak ada rekaman stridor dan bising usus dari pasien |
| F38 | Build Your Own Medical Kit | siap dan diuji | `src/il/sim-tas.ts` | Simulator › Tas darurat | 6 lokasi; batas berat, ruang, dan jumlah | Berat dan ruang ditandai perkiraan |
| F39 | Anatomy × Instrument | siap dan diuji | `src/il/tubuh.ts`, `sim-tubuh.ts` | Simulator › Alat pada tubuh | 8 alat pada geometri anatomi MedPro, dengan lapisan, potongan, dan label | Posisi ilustratif, bukan panduan tindakan. Butuh model anatomi |
| F40 | Clinical Equipment RPG | siap dan diuji | `src/game/…`, `src/il/data/ruang.ts` | Pixel Hospital › dekati alat, atau Simulator › Rumah sakit virtual | 24 misi; koin hanya sekali dan posisi di game pulih | – |

## Sepuluh pengalaman

| No | Pengalaman | Fitur | Status | Isi | Catatan |
|---|---|---|---|---|---|
| 1 | Meja kerja virtual | F01–F10, F37 | siap dan diuji | Stetoskop: periksa, lepas, rakit, lalu Studio stetoskop. Kesalahan pemasangan ditunjukkan dan bisa dibetulkan | Tensimeter, laringoskop, dan BVM juga bisa dirakit |
| 2 | Asisten kamar operasi | F21–F27, F35 | siap dan diuji | Mulai dari baki kecil sampai 20 alat. Belajar memberi umpan balik langsung, ujian menahannya sampai selesai | Perintah suara belum diuji dengan suara |
| 3 | Kamera pengenal | F31, F08 | sebagian | Alat dikenal, benda di luar kelas, dan foto buram diuji dengan foto nyata. Kandidat bisa dibandingkan dan dibetulkan | Enam kelompok alat |
| 4 | Monitor pasien virtual | F36, F37 | siap dan diuji | EKG, SpO2, tekanan darah, napas, suhu, alarm, sadapan lepas. Jeda membekukan semuanya | Data sintetis, bertanda di layar |
| 5 | Stetoskop virtual | F37, F39 | siap dan diuji | Studio stetoskop yang sudah ada: lokasi pada dada, pembanding, dan ujian tanpa label | Stridor dan bising usus adalah suara buatan |
| 6 | Detektif alat | F11–F15, F19 | siap dan diuji | Siluet atau ujung, petunjuk bertahap, penjelasan, lalu soal yang menyasar pasangan tertukar | – |
| 7 | Perbaikan alat | F04, F29, F36 | siap dan diuji | Manset bocor, stetoskop tanpa suara, monitor hilang sinyal, laringoskop padam, oksimeter tanpa sinyal | Terbatas pada pemeriksaan pengguna |
| 8 | Tas darurat | F33, F38 | siap dan diuji | Internsip Puskesmas, jaga IGD, acara olahraga, ambulans, daerah terpencil, dan bencana | Bukan standar universal, dan ditulis begitu |
| 9 | Anatomi dan alat | F28, F39 | siap dan diuji | Stetoskop, otoskop, oftalmoskop, ETT, NGT, Foley, USG, dan laringoskop | Posisi ilustratif |
| 10 | Rumah sakit virtual | F28, F33, F36, F40 | siap dan diuji | Delapan ruangan, 24 misi, posisi terakhir disimpan. Ada di Simulator dan di dalam Pixel Hospital | – |

Tidak ada fitur yang belum dimulai.
