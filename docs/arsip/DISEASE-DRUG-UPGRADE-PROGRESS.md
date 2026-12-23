# MedPro — Progres Upgrade Penyakit, Obat & Resep (gaya 5.13.0)

Diperbarui: 20 Desember 2026 · cabang lokal `dashboard-widget` · **belum di-push**.

Permintaan pemilik (pesan 20 Des 19.37): *"Buatkan UI/UX seperti versi 5.13.0 … lebih bagus lagi dan keren untuk bagian penyakit, obat dan resep."*
Dua spesifikasi panjang dilampirkan (DISEASE & DRUG EXPLORER, PRESCRIPTION STUDIO). Dokumen ini mencatat apa yang sudah ada, yang dikerjakan di putaran ini, dan yang belum.

Status: **SUDAH ADA** (fitur sudah ada sebelum putaran ini) · **DIKERJAKAN** (putaran ini, sudah diuji dan dipotret) · **SEBAGIAN** · **BELUM**.

## Putaran ini — komposisi 5.13.0 kembali, disempurnakan

| Bagian | Status | Rincian | Berkas |
|---|---|---|---|
| Kepala materi obat gaya 5.13 | DIKERJAKAN | Kicker golongan berwarna, judul besar, cincin "bagian monografi dibuka", chip status (Fornas/Narkotika/High-alert), chip sediaan "+ resep", deret aksi Tulis resep · Hitung dosis · Flashcard · Cek interaksi | `src/obat/ruang.ts`, `css8/halaman/studio513.css` |
| Alur kerja obat 6 langkah | DIKERJAKAN (dipulihkan) | Fungsi `drugFlow` 5.4–5.13 dipasang lagi; ikon emoji diganti ikon ubin MedPro | `src/obat54.ts` |
| Kartu sekilas obat | DIKERJAKAN | Indikasi utama, Dosis dewasa, Dosis anak, Kehamilan, Kontraindikasi; buka/tutup "Tampilkan semua", panah ke bagian lengkap; kosong → "Data belum tersedia" (tidak mengarang) | `src/ui/studio513.ts` |
| Kepala materi penyakit gaya 5.13 | DIKERJAKAN | Kicker sistem · ICD-10, cincin bab dibaca, chip resep/PF terarah/obat terkait | `src/dz/ruang.ts` |
| "Intinya" + kartu sekilas penyakit | DIKERJAKAN | Klinis kunci, Diagnosis, Terapi utama, Rujuk bila — dari database (`klinis`, `dx`, `farm`+`non`, `rujuk`) | `src/dz/ruang.ts` |
| Ubin aksi penyakit | DIKERJAKAN | Kartu jaga 60 detik, Bandingkan, Tulis resep (bila ada resep panduan), Latih di Pixel Clinic | `src/dz/ruang.ts` |
| Ruang baca lega | DIKERJAKAN | Saat materi dibuka, daftar kiri disembunyikan bawaan (bisa dibuka lagi; pilihan pengguna diingat) | `src/ui/kit8.ts` |
| Kartu pasien resep gaya 5.13 | DIKERJAKAN | Avatar, umur · BB · kelompok, chip alergi/eGFR, "Ambil dari pasien" (nama tersamar saat mode privasi) | `src/rx/ruang.ts` |
| Mode gelap & HP | DIKERJAKAN | Diuji 1440×900 dan 390×844, terang & gelap | — |


## Putaran 2 (20 Des, 20.00) — Prescription Studio & tab berwarna

| Bagian | Status | Rincian | Berkas |
|---|---|---|---|
| Input resep cepat satu baris (F04) | DIKERJAKAN | Urai nama, kekuatan (mg, mcg, g, mL, mg/5 mL), bentuk, frekuensi (3x1, 3x½, 3x1/2), interval jam, bila perlu, lama, jumlah (romawi/angka), a.c./p.c./d.c./h.s. → pratinjau terstruktur → **wajib konfirmasi**. Nama ambigu tidak dipilih otomatis; sediaan tak cocok harus dipilih; "tiap 8 jam" tidak diubah jadi "3×"; bagian tak ditulis ditandai "dari regimen database" | `src/rx/parse.ts`, `src/rx/studio.ts` |
| Matriks interaksi resep (F09) | DIKERJAKAN | Tabel obat × obat dari database interaksi MedPro (Kontraindikasi/Mayor/Moderat/Minor), "—" = tidak ditemukan pada data tersedia, "?" = obat manual belum dievaluasi; klik sel → efek, mekanisme, tindakan, sumber; daftar ringkas untuk HP; duplikasi golongan | `src/rx/studio.ts` |
| Jadwal minum harian (F14) | DIKERJAKAN | Pagi/Siang/Sore/Malam dari slot waktu etiket yang sudah ada, jumlah per pakai, waktu makan, lama; "bila perlu" & tanpa jam tetap dipisah; catatan bahwa 3× sehari ≠ otomatis tiap 8 jam | `src/rx/studio.ts` |
| Status pemeriksaan keamanan (F08) | SEBAGIAN | "Tidak ada temuan" diganti "tidak ditemukan pada data tersedia"; Alergi/Ginjal/Dosis & usia tampil "belum dievaluasi" bila data pasien kosong | `src/rx/ruang.ts` |
| Tab berwarna berikon ubin | DIKERJAKAN | Mode baca penyakit, sub-bagian, tab monografi obat, panel resep — tiap tab punya warna & ikon sendiri; aktif = terisi warna | `src/ui/studio513.ts`, `css8/halaman/studio513.css` |
| Bab materi berwarna | DIKERJAKAN | 14 bab penyakit masing-masing berikon & berwarna (Pengertian, Epidemiologi, Patofisiologi, …, Kasus) | `src/ui/buku.ts`, `src/ui/studio513.ts` |
| Uji otomatis resep | DIKERJAKAN | `npm run test:resep` — 36 uji (pengurai + database interaksi) | `scripts/test-resep.mjs` |

## Putaran 5 (21 Des, 00.46–) — melengkapi spesifikasi

| Fitur | Perubahan | File |
|---|---|---|
| Penjelajah tata laksana | Tanda bahaya di atas Tata laksana; obat dalam materi dengan pratinjau, monografi, cek interaksi, kandidat resep (konfirmasi) | `src/dz/ruang.ts` |
| Mekanisme kerja | + antihistamin H1, penisilin, sefalosporin (total 9 golongan) | `src/obat/mekanisme.ts` |
| Garis waktu 24 jam | Jam per slot bisa diatur, peringatan urutan, salin jadwal | `src/rx/studio.ts` |
| Kertas PDF resep | A5/A4 | `src/rx-pro.ts`, `src/rx/ruang.ts` |
| Dokumen | PRESCRIPTION-AUDIT/PROGRESS/TEST-REPORT/MEDICAL-REVIEW, DISEASE-DRUG-AUDIT, MEDICAL-CONTENT-REVIEW, TEST-REPORT, PERFORMANCE-REPORT, PANDUAN-PENGGUNAAN | akar repo |

## Putaran 4 (21 Des, 00.00–) — Semua halaman berwarna + fitur spesifikasi

| Fitur | Perubahan | File |
|---|---|---|
| Tema berwarna global | `vivify` (tab, segmen, kartu, hasil, daftar, judul) + pengamat DOM; menu HP & navigasi bawah berubin | `src/ui/vivify.ts`, `css8/halaman/zz-warna-b.css`, `src/shell/bottomnav.ts` |
| Gaya komponen yang hilang | Diambil otomatis dari CSS 5.13.0 hanya untuk kelas tanpa aturan (138 aturan), variabel lama dipetakan | `css8/modul/90-pulih-513.css` |
| Pemeriksaan fisik | Daftar/filter berubin, banner detail + cincin, tab & bab berwarna | `src/pf/ruang.ts`, `src/ui/studio513.ts` |
| Farmakokinetik | Simulasi pendidikan, uji 13 | `src/obat/fk-sim.ts`, `scripts/test-fk.mjs` |
| Mekanisme kerja | 6 golongan, langkah & tanpa/dengan obat | `src/obat/mekanisme.ts` |
| Golongan: pohon & peta | Kartu/Pohon/Peta | `src/medis2.ts` |
| Matriks interaksi di Interaksi | Komponen sama dengan Resep | `src/medis.ts` |
| PDF & simpan perbandingan | A4 lanskap, mesin PDF resep | `src/ui/cmp-pdf.ts`, `src/dz-tools.ts`, `src/obat-x.ts` |
| Beberapa draf resep | Parkir/lanjutkan/gandakan/hapus | `src/rx/drafts.ts`, `src/rx/ruang.ts` |
| Latihan resep | Data fiktif, kunci dari mesin resep | `src/rx/latihan.ts` |
| Pintasan keyboard Resep | Alt+Q/F/P/S/I/J/B/D, ? | `src/rx/ruang.ts` |

Catatan: "/" tidak dipakai karena sudah membuka palet perintah MedPro. Simulasi farmakokinetik tidak memakai parameter obat nyata (database belum punya data PK bersumber).

## Putaran 3 (20 Des, 20.15) — Resep berwarna, Tata laksana kembali, Bandingkan 4

| Fitur | Perubahan | File |
|---|---|---|
| Tab penyakit datar gaya 5.13 | Semua bagian (Materi lengkap … Tata laksana … Fokus) langsung terlihat dengan ikon berwarna, tidak lagi tersembunyi di bawah mode. Tema polos tetap memakai mode lama. | `src/dz/ruang.ts`, `src/ui/studio513.ts`, `css8/halaman/studio513.css` |
| Kartu obat resep | Warna per bentuk sediaan, ikon ubin, kolom berlabel | `src/rx/ruang.ts`, `src/rx/studio.ts` |
| Visual dosis | Tablet/kapsul utuh dan pecahan (dengan peringatan data boleh-dibagi belum tersedia), spuit oral berskala, slot waktu | `src/rx/studio.ts` (`doseVisual`) |
| Bandingkan penyakit | 4 kolom, hanya perbedaan, geser kolom, salin Markdown | `src/dz-tools.ts` |
| Bandingkan obat | 4 kolom, hanya perbedaan, ubah urutan, salin Markdown; tidak menetapkan obat terbaik | `src/obat-x.ts` |
| Versi | 7.4.0 (manifest, package, versions, mesin game, kartu "Baru") | — |

Catatan keselamatan: jumlah per pakai diambil dari mesin resep yang sama (`lineOut`), tidak dihitung ulang. Data "boleh dibagi / tidak boleh digerus" belum ada di database, sehingga pecahan tablet selalu diberi peringatan.

## Audit spesifikasi DISEASE & DRUG EXPLORER (ringkas)

| Fitur spesifikasi | Status | Catatan |
|---|---|---|
| Kategori sistem organ berilustrasi + jumlah + progres | SUDAH ADA (7.4 awal) | Kartu sistem berubin, progres per sistem |
| Pencarian penyakit (nama, ICD, gejala, obat) | SUDAH ADA | Pencarian daftar; fuzzy/typo khusus penyakit **BELUM** diperluas |
| Filter (sistem, kompetensi, status, SKD 2026) | SEBAGIAN | Filter infeksi/akut-kronis/usia/memiliki gambar **BELUM** |
| Mode Ringkas/Klinis/Lengkap/Ujian/Fokus | SUDAH ADA | — |
| Daftar isi, bab, penanda, catatan, TTS, ukuran huruf | SUDAH ADA | — |
| Peta patofisiologi | SUDAH ADA | Zoom/pan/step-by-step **BELUM** ditingkatkan |
| Clinical pathway interaktif tervalidasi | BELUM | Butuh algoritme bersumber; tidak dibuat dari teks bebas |
| Perbandingan penyakit | DIKERJAKAN (putaran 3–4) | Hingga 4 penyakit, hanya perbedaan, geser kolom, salin Markdown, ekspor PDF, simpan perbandingan |
| Diagnosis banding | SUDAH ADA | — |
| Galeri gambar | SUDAH ADA (sebagian) | Hanya gambar berlisensi; banyak penyakit belum bergambar |
| Integrasi anatomi, GeoHealth, Pixel Clinic, resep | SUDAH ADA | — |
| Monografi obat (ringkas, dosis, keamanan, interaksi, farmakologi, klinis, edukasi) | SUDAH ADA | Spesifikasi meminta 5 tab; saat ini 7 tab (tidak diringkas agar tidak ada isi yang hilang) |
| Penjelajah golongan obat | DIKERJAKAN (putaran 4) | Kartu, Pohon, dan Peta (mindmap) |
| Perbandingan obat | DIKERJAKAN (putaran 3–4) | Hingga 4 obat, hanya perbedaan, ubah urutan, salin Markdown, ekspor PDF |
| Cek interaksi + daftar | DIKERJAKAN (putaran 4) | Matriks interaksi di halaman Interaksi; teks "tidak ditemukan pada data" |
| Diagram mekanisme kerja beranimasi | SEBAGIAN (putaran 4) | 6 golongan (ACE-I, CCB, beta-blocker, PPI, OAINS, insulin) dari teks mekanisme di database; golongan lain belum |
| Farmakokinetik (kurva konsentrasi-waktu) | DIKERJAKAN (putaran 4) | Simulasi pendidikan berlabel, parameter hipotetis; diuji `test:fk` |
| Mode belajar farmakologi (kuis, flashcard) | SEBAGIAN | Kuis & flashcard per obat ada; "tebak mekanisme/antidot" **BELUM** |

## Audit spesifikasi PRESCRIPTION STUDIO (ringkas)

| Fitur spesifikasi | Status | Catatan |
|---|---|---|
| Editor + pratinjau langsung + panel kanan | SUDAH ADA | Tata letak 3 area (cari obat · editor · pratinjau & pemeriksaan) |
| Kartu konteks pasien | DIKERJAKAN | Sumber data & waktu catatan terakhir ditampilkan (putaran 4) |
| Pencarian obat cepat, favorit, templat, riwayat | SUDAH ADA | — |
| Urungkan/ulangi, simpan otomatis | SUDAH ADA | — |
| Racikan, puyer, salep | SUDAH ADA | Studio racikan visual baru **BELUM** |
| Etiket, PDF resep, kertas pratinjau | SUDAH ADA | Watermark DRAF dan pilihan A4/A5 perlu diperiksa ulang |
| Biaya resep | SUDAH ADA (dari harga pengguna) | Tidak ada harga karangan |
| Pemeriksaan keamanan (alergi, interaksi, high-alert, ginjal, hamil) | SUDAH ADA | Status "belum dievaluasi" vs "lulus" perlu dipisahkan tegas |
| Matriks interaksi resep | DIKERJAKAN (putaran 2) | — |
| Input cepat satu baris (parser) | DIKERJAKAN (putaran 2) | Wajib konfirmasi pengguna; tidak mengarang dosis |
| Jadwal harian | DIKERJAKAN (putaran 2) | Visual dosis tablet/kapsul/spuit oral DIKERJAKAN (putaran 3); pipet, gelas takar, tube **BELUM** |
| Mode latihan resep (data fiktif, watermark simulasi) | SEBAGIAN (putaran 4) | Signa & jumlah obat, kunci dari mesin resep; latihan racikan/anak/timer OSCE belum |
| Dua alternatif desain (A Compact / B Interactive) | BELUM | Pemilik meminta gaya 5.13; dikerjakan langsung sesuai permintaan terbaru |

## Data yang masih perlu verifikasi
- Kartu sekilas hanya menampilkan isi database yang sudah ada; isi database tidak diubah di putaran ini.
- Ilustrasi 3D 6.x lama tidak dipakai (asal-usul tidak tercatat); semua ikon/ilustrasi baru dibuat orisinal.

## Pengujian putaran ini
- `tsc`, validasi data (tanpa galat), uji klinis 227/227, anatomi 118/118, Pixel Clinic lulus.
- 165 halaman dibuka tanpa galat di 1440×900 dan 390×844.
- Potret: detail Fentanil, Paracetamol, Hipertensi esensial, Resep — desktop terang/gelap dan HP.
