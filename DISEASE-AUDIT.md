# Audit modul Penyakit — MedPro 7.7.0

Audit spesifikasi "MedPro Disease Explorer — Interactive Medical Textbook & Clinical Reference" (34 bagian) terhadap kode di cabang `dashboard-widget`.

Status:
- **Ada**: sudah ada sebelum 7.7, dengan versi asalnya.
- **Baru 7.7**: dibuat di rilis ini.
- **Sebagian**: hanya sebagian yang dibuat, dengan alasannya.
- **Tidak dibuat**: tidak dibuat, dengan alasannya.

## Data yang diaudit

- **Database penyakit:** 815 penyakit (`src/med-dis.ts`), tidak berkurang, id unik (diuji `npm run test:penyakit`). Field yang dipakai: `def`, `epi`, `etio`, `klas`, `pato`, `klinis`, `sub`, `dx`, `lab`, `patol`, `ddx`, `farm`, `non`, `edu`, `komp`, `rujuk`, `pf`, `pfMod`, `drugs`, `rx`, `src`.
- **Metadata yang tersedia:** sistem organ, tingkat SKDI, SKD 2026 (KKI), ICD-10, nama Inggris, alias butir SKDI.
- **Metadata yang tidak tersedia secara terstruktur:** akut/kronis, infeksi/noninfeksi, kelompok usia, emergency, prognosis terstruktur, kriteria diagnosis terstruktur, linimasa perjalanan penyakit, dan data epidemiologi per wilayah. Karena itu filter dan fitur yang membutuhkannya tidak dibuat; mengarangnya melanggar aturan "jangan menampilkan filter tanpa data pendukung".

## Pemetaan per bagian

| # | Bagian spesifikasi | Status | Implementasi / alasan |
|---|---|---|---|
| 1 | Audit repository | Baru 7.7 | Dokumen ini. |
| 2 | Design direction | Ada (7.3–7.6) | Tema B "Colorful Clinical" yang dipilih pengguna; ubin berwarna per sistem. |
| 3 | Halaman utama: header & smart search | Ada + **Baru 7.7** | **Sebelumnya:** cari nama Indonesia/Inggris, ICD, alias SKDI, isi materi (gejala/obat), sorotan kata kunci. **Baru di 7.7:** toleran salah ketik (jarak edit Damerau, berlabel "Ejaan mirip"); label "Cocok dengan isi materi — bukan diagnosis" untuk hasil dari gejala; riwayat pencarian (8 kata kunci, bisa dihapus); placeholder sesuai spesifikasi. Nama Latin dan istilah awam hanya sejauh ada di data. |
| 4 | Organ system explorer | Ada | Baris ubin berwarna per sistem (tiap sistem berbeda) dan kartu sistem di beranda dengan jumlah penyakit aktual dan progres. Belum ada: favorit dengan tekan lama dan klik ganda. |
| 5 | Multiple view mode | Ada + **Baru 7.7** | Daftar ringkas virtual (ada). **Baru:** Tabel penyakit dengan kolom nama, sistem, ICD, SKDI, status, dan favorit; urutan A–Z, Z–A, terakhir dibuka, dan SKDI; saring sistem dan status; preferensi disimpan; dirender bertahap 60 baris; tampil sebagai kartu di HP. Grid bergambar per penyakit tidak dibuat karena tidak ada ilustrasi per penyakit yang sah lisensinya. "Paling sering dilihat" tidak dibuat karena jumlah kunjungan tidak pernah dicatat. |
| 6 | Advanced filter | Ada | Sistem, SKDI, SKD 2026, dan status (belum, dipelajari, favorit, riwayat, penanda bab, ada resep, catatan saya, materi mendalam). Emergency, infeksi, usia, dan akut/kronis tidak dibuat karena tidak ada metadatanya. Filter tersimpan dan pilihan ganda belum ada. |
| 7 | Personal learning | Ada + **Baru 7.7** | Lanjutkan, riwayat, dan favorit sudah ada. **Baru:** kartu Penyakit hari ini dan Kasus klinis hari ini (Pixel Clinic, data fiktif); Koleksi saya (buat, ubah nama, hapus dengan konfirmasi; contoh Stase Bedah, Jaga IGD, dll.), panel dapat dilipat. |
| 8 | Disease detail page | Ada + **Baru 7.7** | Header (nama, Inggris, ICD, sistem, SKDI, SKD 2026, bintang, menu, Aa, suara) sudah ada. **Baru:** chip Koleksi, sorotan dan catatan lewat seleksi teks, header ringkas di HP (482 → 295 px), dan posisi gulir tiap tab diingat. |
| 9 | Mode ringkas | Ada | Tab Ringkasan. |
| 10 | Mode materi (20 bab) | Ada | Materi lengkap per bab dengan daftar isi; bab yang datanya kosong tidak ditampilkan, tidak dikarang. |
| 11 | Smart reading | Ada + **Baru 7.7** | Daftar isi, bab sebelum/berikut, estimasi waktu baca, ciutkan/buka semua, mode Fokus, ukuran huruf/jarak baris (Aa), pembaca suara, dan lanjut ke bab terakhir sudah ada. **Baru:** bilah alat seleksi teks (sorot, catatan, salin, Markdown, cari, dengar). |
| 12 | Interactive pathophysiology | Ada | Tab Patofisiologi (peta dari data `pato`). |
| 13 | Mode klinis — clinical workspace | **Baru 7.7** | Ruang klinis: tanda bahaya, anamnesis, pemeriksaan fisik, dan penunjang dengan 4 status (Positif, Negatif, Belum diperiksa, Tidak dapat dinilai), tersimpan per penyakit. Lalu diagnosis banding, tata laksana, rujukan, dan edukasi dari materi, plus aksi (SOAP, obat, resep panduan, draf resep, PF, CPPT, gawat darurat, kosongkan). |
| 14 | Interactive diagnostic criteria | Tidak dibuat | Tidak ada kriteria diagnosis terstruktur yang terverifikasi di database. Aturan: jangan mengarang kriteria. |
| 15 | Clinical pathway | Ada | Tab Alur klinis dari data yang ada; tidak ada alur baru. |
| 16 | Disease comparison | Ada (7.4–7.5) | Hingga 4 penyakit, hanya beda, Markdown/PDF, simpan perbandingan. |
| 17 | Differential diagnosis explorer | Ada + **Baru 7.7** | Tabel DDx dan perbandingan sudah ada. **Baru:** simpul DDx di peta pengetahuan bisa dibuka bila penyakitnya ada di database. |
| 18 | Mode visual | Ada + **Baru 7.7** | Patofisiologi, gambar, dan anatomi sudah ada. **Baru:** Peta pengetahuan. |
| 19 | Disease timeline | Tidak dibuat | Tidak ada data perjalanan penyakit terverifikasi. |
| 20 | Epidemiology map | Tidak dibuat | Tidak ada data epidemiologi per wilayah terverifikasi. |
| 21 | Treatment explorer | Ada (7.6) | Tab Tata laksana. |
| 22 | Integrated calculator | **Baru 7.7** | Chip "Kalkulator terkait" di Ruang klinis dan Tata laksana. 20 aturan memetakan penyakit ke kalkulator MedPro yang sudah ada; tidak ada rumus baru. Diuji end-to-end 20/20. |
| 23 | SOAP assistant | **Baru 7.7** | Draf S/O hanya dari butir yang ditandai. A berisi "Pertimbangan … — diagnosis kerja ditetapkan dokter". P hanya berisi "[Rencana — belum dilakukan]" dan pemeriksaan yang belum dilakukan; pertimbangan terapi dari materi disisipkan manual dengan tombol. Kirim ke CPPT untuk ditinjau tanpa mengisi diagnosis CPPT. |
| 24 | Smart medical tooltip | Sebagian | Tooltip singkatan dari kamus `src/ui/singkatan.ts` sudah ada; "Cari" pada bilah seleksi membuka pencarian MedPro. Glosarium terkurasi (definisi, sinonim, ilustrasi, flashcard) belum dibuat karena butuh kamus yang ditinjau. |
| 25 | Mode latihan | Ada | Mode Ujian: poin & kasus, kuis & kartu, RemNote, latihan per penyakit. |
| 26 | Highlight & personal notes | **Baru 7.7** | 5 warna kategori, catatan, daftar sorotan, salin Markdown, dan jangkar teks + konteks. Sorotan yang teksnya berubah tidak dihapus; ditandai "tidak ditemukan". Catatan per penyakit dan stabilo ketuk-ganda sudah ada. |
| 27 | Knowledge graph | **Baru 7.7** | Peta radial dari isi materi (gejala, pemeriksaan, DDx, obat, komplikasi, faktor risiko) dengan filter kategori, panel info, simpul yang bisa dibuka, ekspor ke Obsidian Canvas, dan tata letak bebas tumpang tindih (0 tumpang tindih di 9 penyakit uji). |
| 28 | Patient education | Ada | Tab Edukasi & bagikan. |
| 29 | Evidence & references | Ada | Tab Sumber; tidak ada rujukan atau DOI baru yang ditambahkan. |
| 30 | Mobile | Ada + **Baru 7.7** | Sapuan 165 halaman di 390×844: 0 masalah. **Baru:** header ringkas, tabel kartu, beranda penyakit lewat tombol topi toga, dan bilah seleksi yang menyesuaikan lebar layar. |
| 31 | Performance | **Baru 7.7** | Baris tabel dibuat saat panel dibuka; lihat PERFORMANCE-REPORT.md. |
| 32 | Dua alternatif preview | Tidak dibuat | Pengguna sudah memilih gaya B dan meminta tema yang ada dipakai di semua fitur; pratinjau alternatif akan bertentangan dengan pilihan itu. |
| 33 | Quality assurance | Baru 7.7 | TEST-REPORT.md. |
| 34 | Output akhir | Baru 7.7 | Paket ZIP, dokumen, dan tangkapan layar terang/gelap laptop/HP. |
