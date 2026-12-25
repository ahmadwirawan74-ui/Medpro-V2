# Kemajuan Pixel Hospital

Keadaan 24 Desember 2026, cabang lokal `pixel-hospital`, versi 9.2.0. Nomor bagian mengikuti berkas instruksi.
"Diuji" berarti dimainkan di Chromium (desktop dan emulasi Android). Plugin-nya juga sudah dijalankan di Obsidian 1.14.4 untuk Linux. **Belum ada yang diuji di HP sungguhan.**

| Bagian | Status | Yang sudah ada | Yang belum |
|---|---|---|---|
| 1 Audit | Sudah diuji | `PIXEL-GAME-AUDIT.md`, ukuran sebelum dan sesudah | – |
| 3 Pixel art | Sudah diimplementasikan | Potret, tubuh, tampilan dekat, 23 alat, 190 lambang, bingkai, fon sendiri. Karakter dunia memakai karakter 9.1 | Ruangan dan kendaraan masih aset lama |
| 4 Pasien hidup | Sudah diuji | Bernapas, berkedip, melirik, bicara, 12 raut muka, reaksi terhadap tindakan | Pasien anak dan lansia laki-laki |
| 5 Animasi penyakit | Implementasi parsial | Batuk, bersin, ingus, lemas, pusing, sesak, nyeri perut, nyeri dada, menggigil, gatal | Kejang, muntah, pincang, tremor, dan lainnya |
| 6 Kepribadian dan emosi | Sudah diuji | 6 sifat, 7 emosi, penolakan yang bisa ditangani; emosi tidak menutup informasi klinis | – |
| 7 Alur klinis | Sudah diuji | Datang sampai evaluasi untuk kasus batuk pilek | Triase dan kunjungan ulang |
| 8 Ruang konsultasi | Sudah diuji | 12 benda di ruangan bisa diketuk | – |
| 9 Anamnesis | Sudah diuji | 49 pertanyaan, pencarian, ketik bebas, mode Mandiri tanpa petunjuk | – |
| 10 Buku catatan | Sudah diuji | Terisi dari jawaban dan temuan, lima status, tanda dan catatan sendiri | – |
| 11–12 Pemeriksaan dan baki alat | Sudah diuji | 17 stasiun, 15 alat berfungsi, seret alat, cubit, papan ketik | Oftalmoskop, monofilamen, goniometer, dan Snellen baru berupa gambar, belum ditaruh di baki |
| 13 Tanda vital | Sudah diuji | Suhu, nadi, napas, tensi manual dan digital, saturasi, berat, tinggi, lingkar lengan | – |
| 14–18 Inspeksi, palpasi, perkusi, auskultasi, kepala-leher | Sudah diuji, memerlukan review medis | Mata, telinga, hidung, mulut, leher, paru, jantung, perut | Funduskopi rinci |
| 19 Neurologis | Implementasi parsial | Wajah, lidah, jatuh lengan, refleks patela, rasa raba | Koordinasi, kaku kuduk, refleks patologis |
| 20 Muskuloskeletal | Belum dimulai | – | Semua |
| 21 Kulit | Belum dimulai | Mesin gambar sudah bisa menampilkan ruam | Stasiun dan kasus |
| 22 Anak dan obstetri | Belum dimulai | – | Semua |
| 23 Gawat darurat | Dalam pengembangan | Pasien di ruang IGD, monitor, oksigen | ABCDE bertahap, tim, obat darurat |
| 24 Monitor | Sudah diuji | Angka muncul setelah alat dipasang, gelombang, gangguan sinyal, alarm, jeda, riwayat | – |
| 25 Laboratorium | Implementasi parsial | Permintaan beralasan, waktu tunggu, laporan dengan rujukan | Tren dan perbandingan hasil lama |
| 26 Radiologi | Sudah diuji untuk foto toraks dan EKG | Perbesar, geser, kontras, negatif, penanda, ukur, bandingkan, baca sendiri | CT, MRI, USG: **terhambat oleh ketersediaan aset** |
| 27–28 Penalaran dan diagnosis | Sudah diuji | Papan bukti, diagnosis banding, cari diagnosis dengan ICD-10 | – |
| 29 Tatalaksana | Implementasi parsial | Perawatan umum, cairan, tindakan, rujukan, surat | Tindakan yang diperagakan (infus, nebulisasi) |
| 30 Resep simulasi | Sudah diuji | Database MedPro, dosis, alergi, obat ganda, interaksi, kehamilan, tanda RESEP SIMULASI | – |
| 31 Edukasi | Sudah diuji | 7 topik, bahasa awam atau medis, teach-back | – |
| 32 SOAP | Sudah diuji | Ditarik dari catatan pemain, terpisah dari CPPT asli | – |
| 33 Kondisi berubah | Implementasi parsial | Saturasi naik bertahap setelah oksigen, nyeri dan cemas berubah | Perburukan bila terlambat ditangani |
| 34 Kunjungan ulang | Belum dimulai | Hanya kabar kemudian di evaluasi | Pasien datang lagi |
| 35 Mode | Implementasi parsial | Belajar, Mandiri, Skills Lab | Ujian, tantangan, IGD, lainnya |
| 36 Skills Lab | Sudah diuji | 15 keterampilan, tebak bunyi paru dan jantung | – |
| 37 Pustaka 50 kasus | Dalam pengembangan | 1 kasus lengkap, 2 cuplikan | 47 kasus |
| 38 Pembuat kasus | Belum dimulai | Format dan pemeriksa kasus sudah ada | Layar pembuat |
| 39–41 Dunia, kendaraan, NPC | Implementasi parsial | Papan nama terbaca, rambut wajar, latar hangat, gerak duduk, batuk, menulis | Ruangan khusus dan kendaraan baru |
| 42–43 Karier dan misi | Belum dimulai | Fitur lama tetap jalan | Dihubungkan ke kasus baru setelah kasusnya ditinjau |
| 44 Evaluasi | Sudah diuji | 10 kategori, umpan balik, linimasa, kabar kemudian, riwayat | Bandingkan percobaan |
| 45 Integrasi belajar | Implementasi parsial | Buka penyakit dan obat di MedPro | Kartu ulang, jadwal, logbook |
| 46 Suara | Sudah diuji | 5 volume terpisah, teks bunyi, semuanya disintesis | Didengarkan dan dinilai klinisi |
| 47–48 Tampilan dan Android | Sudah diuji di emulasi | Satu gaya di 66 panel, 27 mini-game, rekam medis, pembahasan, HUD, dan layar judul; terang dan gelap; tegak dan mendatar; kidal; sentuh | HP sungguhan |
| 49 Teknis | Sudah diuji | Modul TypeScript, pembersihan sumber daya, ukuran kinerja | – |
| 50 Simpanan | Sudah diuji | Cadangan sekali sebelum format baru dipakai, simpanan rusak tidak membuat macet | – |
| 51 Akurasi medis | Memerlukan review medis | 7 sumber untuk kasus 1, status draf, tidak masuk nilai resmi | Peninjau |
| 52 Kasus demonstrasi | Sudah diuji | Semua langkah, di dalam dunia game | – |
| 53 Dua desain | Sudah diuji | Desain A dipilih dan diterapkan ke seluruh game. Desain B dihapus | – |
