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
