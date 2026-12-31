# Batas dan hal yang perlu divalidasi

## Batas modul Internsip

- Bukan aplikasi resmi. Logbook, absensi, dan verifikasi di sini tidak terhubung ke sistem Kemenkes.
- MedPro tidak menerbitkan sertifikat atau surat tanda selesai, dan tidak menandatangani apa pun untuk orang lain.
- Kerja kelompok berbagi lewat sinkron vault. Tidak ada pembaruan langsung antarperangkat.
- Peta jalan memerlukan internet. Tanpa internet, peta dasarnya hanya batas kabupaten.
- Lokasi kehadiran hanya diminta saat Anda menekannya. Bila ditolak, jam tetap bisa dicatat.
- Teks materi penyuluhan disederhanakan secara otomatis dari database penyakit. Baca ulang sebelum dipakai.
- Pemeriksaan identitas pasien memakai pola nama, nomor, dan nama pasien yang tersimpan. Nama yang tidak pernah dicatat di MedPro bisa lolos, jadi tetap periksa sebelum mengekspor.
- Belum diuji di HP asli. Ukuran HP diuji di Obsidian komputer dengan layar yang dikecilkan.

## Yang memerlukan validasi

| Yang perlu dipastikan | Oleh siapa |
|---|---|
| Angka target kinerja 2026 | Dokter pendamping atau Komite Internsip |
| Isi lengkap KMK 594/2026 dan lampirannya | Dokumen resminya, bila sudah bisa dibaca |
| Pembagian stase dan tanggalnya | Surat penempatan |
| Kode kasus A sampai F dan jenis UKM | Dokter pendamping. Sumbernya Buku Log 2019 |
| Domain kompetensi dan tingkat EPA | Institusi. Yang di MedPro hanya cara mengelompokkan catatan |
| SOP, formularium, dan letak alat | Wahana masing-masing |
| Materi penyuluhan dan soal pre dan post | Petugas promosi kesehatan atau pendamping |
| Rumus statistik | Sudah dicocokkan dengan SciPy, selisih paling besar 4 × 10⁻¹¹. Pilihan ujinya tetap perlu dibicarakan dengan pembimbing |
