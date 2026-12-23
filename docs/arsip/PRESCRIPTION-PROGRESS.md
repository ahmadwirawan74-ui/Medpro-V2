# Prescription Studio — progres 25 fitur (MedPro 7.6.0)

Status: **SUDAH ADA** (ada sebelum upgrade, dipertahankan) · **DIKERJAKAN** (dibuat/ditingkatkan dalam upgrade ini dan diuji) · **SEBAGIAN** · **BELUM**.
Tidak ada fitur yang dinyatakan selesai bila masih ada bagian yang belum berfungsi; bagian yang belum ada tercatat di kolom "Belum".

| # | Fitur | Status | Yang ada sekarang | Belum |
|---|---|---|---|---|
| 01 | Smart drug search | SEBAGIAN | Cari nama generik/dagang/golongan, sumber Cari · Templat · Favorit · Riwayat, navigasi keyboard | Toleransi salah ketik khusus, status ketersediaan lokal di setiap hasil |
| 02 | Visual drug picker | SEBAGIAN | Ikon ubin per bentuk sediaan (tablet, kapsul, sirup, tetes, salep, injeksi, inhaler, supositoria, infus) berubah sesuai sediaan | Ilustrasi terpisah tablet oval/berskor, softgel, patch, puyer |
| 03 | Live prescription preview | SEBAGIAN | Pratinjau real-time dari data yang sama dengan PDF, kop & identitas dokter hanya dari pengaturan pengguna, A5/A4 | Zoom, kertas kustom, sorot obat yang sedang diedit, watermark DRAF |
| 04 | Quick prescription input | DIKERJAKAN | Satu baris → pratinjau terstruktur → wajib konfirmasi; ambigu tidak dipilih otomatis; bagian tak tertulis ditandai | — |
| 05 | Patient context | DIKERJAKAN | Kartu pasien, ambil dari Rekam pasien, sumber data & waktu catatan terakhir, "belum diisi" | Penanda "data sudah lama" otomatis |
| 06 | Integrated dose calculator | SEBAGIAN | Dosis dari regimen database + halaman Dosis & racikan (mesin `calcDrug`) | Tampilan rumus & selisih pembulatan di dalam baris resep |
| 07 | Visual dosage | SEBAGIAN | Tablet/kapsul utuh & pecahan (dengan peringatan data boleh-dibagi belum ada), spuit oral berskala, slot waktu | Pipet, gelas takar, tube, kemasan puyer, layar edukasi penuh |
| 08 | Safety center | SEBAGIAN | Alergi, interaksi, duplikasi, dosis & usia, ginjal & hati, hamil & menyusui; status "belum dievaluasi"/"tidak ditemukan pada data tersedia"; tidak pernah "100% aman" | Tanggal peninjauan per aturan, data tidak-boleh-digerus/dibagi |
| 09 | Interaction matrix | DIKERJAKAN | Tabel obat × obat + daftar ringkas di HP; juga di halaman Interaksi | — |
| 10 | Template | SEBAGIAN | Templat per penyakit, favorit, tanpa identitas pasien | Ekspor/impor, kategori pribadi |
| 11 | Racikan & puyer | SUDAH ADA | Halaman racik (puyer, salep), etiket, resep | Studio racikan visual baru, diagram distribusi dosis |
| 12 | Cost estimation | SUDAH ADA | Panel Fornas & biaya dari harga/stok yang diisi pengguna; tanpa harga → ditandai | Harga per hari |
| 13 | Quantity calculator | SUDAH ADA | Jumlah No. dari dosis × frekuensi × hari; bila perlu tanpa jumlah pasti | Jumlah kemasan/strip/sisa volume |
| 14 | Medication timeline | DIKERJAKAN | Grid Pagi–Malam + garis waktu 24 jam dengan jam yang bisa diatur, peringatan urutan jam, salin jadwal | Kalender mingguan |
| 15 | Smart label & etiket | SUDAH ADA | Etiket bergambar | Ukuran etiket kustom |
| 16 | Drug quick reference | SEBAGIAN | Pratinjau ringkas saat hover di daftar; tombol monografi | Panel samping di dalam editor |
| 17 | Drug comparison | DIKERJAKAN | 2–4 obat (halaman Obat), hanya perbedaan, Markdown, PDF; tidak menetapkan obat terbaik | Langsung dari editor resep |
| 18 | Inline editing | SUDAH ADA | Isian langsung, gandakan, geser urutan (Alt+↑/↓, seret) | Menu konteks |
| 19 | Multiple drafts | DIKERJAKAN | Simpan otomatis, daftar draf berinisial, kelengkapan, lanjutkan/gandakan/hapus (konfirmasi) | Arsip draf |
| 20 | Undo/redo | DIKERJAKAN | Ctrl+Z / Ctrl+Shift+Z, riwayat dipisah per draf/pasien | — |
| 21 | Prescription history | SEBAGIAN | Tab Riwayat, buat draf dari resep lama | Bandingkan resep, filter tanggal bergaris waktu |
| 22 | Print studio | SEBAGIAN | PDF A5/A4, etiket, pesan WhatsApp | A6, thermal, margin/font, pilihan isi cetak |
| 23 | Training mode | SEBAGIAN | MODE LATIHAN — DATA FIKTIF: tulis/baca signa, jumlah obat; kunci dari mesin resep; riwayat & ulasan kesalahan; XP | Resep anak, racikan, timer OSCE, flashcard kesalahan |
| 24 | Patient education | SUDAH ADA | Edukasi obat & pratinjau WhatsApp (tidak dikirim otomatis) | Tampilan teks besar layar penuh |
| 25 | Keyboard workflow | DIKERJAKAN | Alt+Q/F/P/S/I/J/B/D, Ctrl+Z, Ctrl+Enter, "?" daftar pintasan; tidak bentrok dengan palet "/" | — |

Dua alternatif desain (A/B): tidak dibuat ulang. Pemilik memilih arah visual "Colorful Clinical" + komposisi 5.13 di putaran sebelumnya; seluruh pekerjaan mengikuti pilihan itu.
