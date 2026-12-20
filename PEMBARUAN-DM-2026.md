# Pembaruan materi & obat diabetes melitus tipe 2 — konsensus ADA/EASD 2026

Tanggal pengerjaan: **20 Desember 2026**. Dikerjakan atas permintaan pemilik repositori; belum ditelaah klinisi manusia.

## Sumber utama

| Sumber | Status pemeriksaan |
|---|---|
| Davies MJ, Aroda VR, Bajaj M, ElSayed NA, Giorgino F, Green J, Kalyani RR, Maruthur NM, Mathieu C, Rosas SE, Rossing P, Slater T, Tankova T, Topsever P, Tsapas A, Buse JB. **Management of Type 2 Diabetes, 2026. A Consensus Report by the American Diabetes Association (ADA) and the European Association for the Study of Diabetes (EASD).** *Diabetes Care* 2026;49(12):2166–2210. doi:10.2337/dci26-0141 | **Isi dibaca langsung** dari berkas PDF yang dikirim pemilik repositori (teks lengkap halaman 2166–2195, Tabel 1, Gambar 2–5) |
| Informasi produk resmi (FDA/EMA) untuk tirzepatid, semaglutid suntik, semaglutid oral, liraglutid, dulaglutid, finerenon, insulin degludec | **Isi dibaca daring** pada 20 Des 2026 (DailyMed/accessdata.fda.gov/EMA) untuk memastikan angka dosis dan titrasi |
| Informasi produk resmi (FDA/EMA) untuk linagliptin dan kanagliflozin | **Isi dibaca daring** pada 20 Des 2026 |
| PERKENI 2021, CMDT 2026, SKDI 2019 | Dipertahankan sebagai sumber lama yang sudah ada di aplikasi |

Rujukan konsensus terdaftar pada `src/ct/rujukan.ts` dengan kunci `adaeasd26`, status `isi`.

## Apa yang berubah

### 1. Materi penyakit (`src/med-dis-base.ts`, entri `dm2`)
- **Tata laksana farmakologis** ditulis ulang: tujuan terapi adalah mencegah komplikasi jangka panjang, bukan sekadar menurunkan glukosa; SGLT2i dan/atau terapi berbasis GLP-1 diberikan dini — berpotensi sejak diagnosis; metformin tetap bernilai tetapi tidak lagi wajib menjadi obat pertama bagi semua orang.
- Alur per komorbiditas: ASCVD, gagal jantung (EF turun/terjaga), PGK (termasuk finerenon bila UACR > 30 mg/g dan eGFR > 25), MASLD/MASH, obesitas; kombinasi dini SGLT2i + GLP-1 bila penyakit kardiovaskular, PGK, dan gagal jantung menyertai.
- Peringkat efikasi glukosa dan berat badan menurut Gambar 4 konsensus.
- Insulin: basal dulu, umumnya setelah terapi berbasis GLP-1, tanpa menghentikan obat pelindung jantung-ginjal; deintensifikasi pada kerapuhan; skrining penyebab sekunder (hiperkortisolisme) pada hiperglikemia resistan.
- **Non-farmakologis**: terapi nutrisi medis perorangan (Mediterania diutamakan bila ada ASCVD; rendah karbohidrat; puasa berselang; diet energi sangat rendah), suplemen tidak dianjurkan, perilaku 24 jam "5 S", latihan beban saat berat badan turun banyak, sasaran berat badan ≥ 5% (≥ 10–15% untuk peluang remisi), ambang bedah metabolik, DSMES pada 4 titik penting, skrining kesehatan jiwa.
- **Pemeriksaan**: skrining MASLD dan risiko fibrosis (FIB-4), CGM, pemantauan kalium & eGFR setelah memulai SGLT2i atau finerenon.
- **Komplikasi** diperluas dengan kondisi jangka panjang penyerta (MLTC): MASLD/MASH, apnea tidur, osteoartritis, gangguan kognitif, depresi/distres diabetes, sarkopenia.
- Tiga contoh resep baru (GLP-1 mingguan pada ASCVD + obesitas; SGLT2i + finerenon pada PGK albuminurik) dan catatan aturan hari sakit.

### 2. Materi pendalaman (`src/dz51/endokrin-a.ts`)
Narasi, langkah tata laksana, dan mutiara klinis `dm2` diperbarui mengikuti butir di atas.

### 3. Basis data obat
Berkas baru `src/med-data-dm26.ts` (disambung ke `DRUGS` di `src/med-data.ts`). Jumlah obat **347 → 356**.

| Obat | Dosis yang dicantumkan | Sumber dosis |
|---|---|---|
| Semaglutid injeksi | 0,25 mg/minggu × 4 minggu → 0,5 → 1 → maks 2 mg/minggu; 1 mg untuk indikasi ginjal | Label resmi, dibaca 20 Des 2026 |
| Semaglutid oral | 3 mg/hari × 30 hari → 7 mg → 14 mg; perut kosong, air ≤ 120 mL, tunggu ≥ 30 menit | Label resmi, dibaca 20 Des 2026 |
| Liraglutid | 0,6 mg/hari × 1 minggu → 1,2 → maks 1,8 mg/hari | Label resmi, dibaca 20 Des 2026 |
| Dulaglutid | 0,75 mg/minggu → 1,5 → naik 1,5 mg tiap ≥ 4 minggu → maks 4,5 mg/minggu | Label resmi, dibaca 20 Des 2026 |
| Tirzepatid | 2,5 mg/minggu × 4 minggu → 5 mg → naik 2,5 mg tiap ≥ 4 minggu → maks 15 mg (anak ≥ 10 th maks 10 mg) | Label resmi, dibaca 20 Des 2026 |
| Finerenon | eGFR ≥ 60: 20 mg/hari; eGFR 25–59: 10 mg/hari; titrasi 4 minggu menurut kalium (≤ 4,8 naik; > 5,5 hentikan) | Label resmi, dibaca 20 Des 2026 |
| Insulin degludec | Belum pernah insulin pada DM tipe 2: 10 unit/hari; jarak kenaikan 3–4 hari; ganti dari basal lain: unit sama (80% pada basal-bolus/anak) | Label resmi, dibaca 20 Des 2026 |
| Linagliptin | 5 mg/hari dengan atau tanpa makanan, tanpa penyesuaian ginjal/hati | Label resmi, dibaca 20 Des 2026 |
| Kanagliflozin | 100 mg/hari sebelum makan pertama; 300 mg bila ditoleransi dan eGFR ≥ 60; maks 100 mg pada eGFR 30–59 | Label resmi, dibaca 20 Des 2026 |

Entri lama yang diperbarui: metformin, empagliflozin, dapagliflozin, pioglitazon, sitagliptin, gliklazid, insulin glargin (lihat CHANGELOG).
Golongan baru pada rujukan farmakologi (`src/med-ref.ts`): terapi berbasis GLP-1, penghambat DPP-4, antagonis reseptor mineralokortikoid.

### 4. Alat bantu baru: tab "Terapi DM 2026"
- Mesin logika murni `src/dm26.ts` (`saranDm`, `targetHba1c`, `ambangBedah`, `adaPgk`, `adaAlbuminuria`, `perluKombinasi`) — tanpa ketergantungan Obsidian sehingga dapat diuji otomatis.
- Tampilan pada halaman **Penyakit kronis (Prolanis)** `mkronis`, tab **Terapi DM 2026** (hanya muncul bila pasien ditandai DM). Tidak ada menu sidebar baru.
- Masukan diambil dari data yang sudah ada (kreatinin → eGFR, UACR, HbA1c, BB + TB → IMT) ditambah kondisi penyerta yang dapat dicentang di tab Data pasien.
- Keluaran: kartu **Fondasi / Pertimbangkan / Perhatian / Catatan**, tautan ke halaman obat, tabel peringkat efikasi, serta catatan bahwa saran ini bahan pertimbangan dan perlu dicek ketersediaannya setempat.
- Data pasien lama tetap terbaca: seluruh medan baru bersifat opsional.

### 5. Uji otomatis
`npm run test:klinis` → **227 pemeriksaan lulus**, termasuk 40 pemeriksaan khusus mesin terapi DM: ambang PGK (eGFR < 60 atau UACR ≥ 30), albuminuria (> 30), batas kalium finerenon, batas eGFR 25, ambang IMT bedah metabolik umum vs keturunan Asia, target HbA1c pada kerapuhan, interaksi sulfonilurea–GLP-1, DPP-4i–GLP-1, aturan hari sakit SGLT2i, serta urutan kartu. Nilai pembanding ditulis terpisah dari implementasi.

## Yang belum dikerjakan / perlu telaah manusia

1. **Telaah klinisi** untuk seluruh materi dan saran DM di atas — belum dilakukan. Status "disetujui peninjau klinis" tetap BELUM.
2. **Ketersediaan dan izin edar di Indonesia** tidak diperiksa: tirzepatid, finerenon, semaglutid oral, dan insulin degludec belum tentu tersedia atau ditanggung di semua fasilitas. Aplikasi menampilkan peringatan ini, tetapi daftar obat tidak disaring menurut Fornas/BPOM.
3. Obat yang disebut konsensus tetapi **sengaja belum dimasukkan** ke basis data: orforglipron (di AS baru untuk pengelolaan berat badan), resmetirom (MASH, inisiasi oleh spesialis), insulin icodec dan efsitora alfa (efsitora belum disetujui per Juni 2026), kombinasi tetap IDegLira/iGlarLixi, serta mifepriston untuk hiperkortisolisme. Semuanya disebut dalam teks materi, bukan sebagai entri obat.
4. Materi **DM tipe 1, DM gestasional, KAD/HHS, dan prediabetes** belum ditinjau ulang pada pembaruan ini.
5. Belum diuji pada **Obsidian sungguhan** (hanya pada rangka uji lokal); belum ada uji di perangkat HP nyata.
