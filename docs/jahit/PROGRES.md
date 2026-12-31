# MedPro Surgical Skills Lab: progres

Simulator jahit 3D yang menggantikan tab **Jahit luka** di Studio prosedur. Cabang kerja: `jahit-3d`, dasar 12.0.0. Nomor versi menunggu persetujuan.

## Audit simulator lama (`src/f9/jahit.ts`, 35 KB)

| Yang diperiksa | Temuan | Keputusan |
|---|---|---|
| Mesin gambar | Kanvas 2D dengan proyeksi blok kulit; warna datar, tanpa cahaya dan bayangan | Diganti Three.js |
| Luka | Garis pada permukaan; celah mengecil dengan rumus Gauss | Diganti jaringan yang berubah bentuk (XPBD) |
| Jarum | Tarik garis lurus dari titik masuk ke titik keluar; gambar jarum ditempel | Diganti jarum lengkung dengan posisi, rotasi, dan tabrakan |
| Benang | Garis antara dua titik, putus-putus di bawah kulit | Diganti rantai partikel dengan panjang nyata |
| Simpul | Muncul sendiri sesudah gigitan | Diganti lilitan yang dikerjakan pengguna |
| Penilaian | Jarak tepi, simetri, kemiringan, jarak antarjahitan, ujung luka | Aturannya dipakai lagi dan diperluas; ambang diberi rujukan |
| HP | Titik kerja tertutup jari, tanpa pembesar, tanpa cubit | Alat digeser dari jari, ada kaca pembesar |
| Potongan melintang | Gambar tersendiri, tidak mengikuti gerak sungguhan | Diganti potongan dari keadaan simulasi |
| Lima teknik, empat bentuk luka | Isinya benar tetapi tanpa rujukan halaman | Dipertahankan, ditambah, dan diberi rujukan |
| Data latihan | `f9.simulasi.jahit` (teknik, luka, mode, gigitan terakhir) dan catatan jawaban modul "Simulator jahit" | Dibaca dan dipindahkan ke riwayat baru, yang lama tidak dihapus |

## Rancangan mesin

- Satuan milimeter, kulit pada z = 0, x sepanjang luka, y menjauhi operator.
- `src/sk/inti/`: hitungan murni tanpa Three.js, jadi bisa diuji di Node.
  - `jala.ts` luka berbentuk apa saja menjadi jala segitiga yang terbelah sepanjang luka.
  - `jaringan.ts` dua lapis partikel, langkah tetap 1/60 detik dengan sublangkah.
  - `jarum.ts` busur kaku. Titik saluran jarum diikat ke badan jarum, jadi gerak yang tidak mengikuti lengkung menarik jaringan.
  - `benang.ts` rantai partikel dengan pemecah langsung (tridiagonal). Lubang jarum adalah simpul yang panjang bahannya bergeser.
  - `simpul.ts` lilitan mengitari ujung alat, arah lilitan, tarikan, dan daya tahan simpul.
  - `dunia.ts` menyatukan semuanya; masukan pengguna direkam per langkah untuk putar ulang.
- `src/sk/tampil/`: Three.js. `src/sk/ui/`: halaman dan kendali.
- Kendali bantuan dan manual memakai fisika yang sama. Bantuan hanya menghitung sikap alat dari gerak penunjuk.

## Sumber teknis

| Kode | Sumber | Dipakai untuk |
|---|---|---|
| MSD | Streitz MJ. How To Repair a Laceration With Simple Interrupted Sutures. MSD Manual Professional, Januari 2026 | Pegang jarum di batas sepertiga belakang, masuk 90°, jarak antarjahitan sama dengan jarak dari tepi, sisa benang 2–3 cm, lilitan pertama dua kali, sekitar empat simpul bergantian arah, sisa ujung sekitar 1 cm, waktu buka jahitan |
| WHO | Manual for male circumcision under local anaesthesia, 2018, bab 8 | Simpul persegi dan simpul ahli bedah (hlm. 8-3, 8-4), sisa 3 mm (8-5), matras vertikal 4–5 mm dan 1–2 mm (8-12), matras horizontal (8-13) |
| AFP | Zuber TJ. The mattress sutures. Am Fam Physician 2002;66:2231–6 | Matras vertikal jauh 4–8 mm dan dekat 1–2 mm, matras horizontal 4–8 mm, jahitan sudut |
| CWW | Campbell-Walsh-Wein Urology ed. 13, bab 14, hlm. PDF 223–228 | Jenis jarum, bahan benang, teknik terputus, jelujur, angka delapan, matras, subkutikuler, dermis dalam |
| OHCM | Oxford Handbook of Clinical Medicine, hlm. PDF 588–589 | Bahan benang, ukuran, waktu buka jahitan |
| OHO | Oxford Handbook of Ophthalmology ed. 3, hlm. PDF 983–988 | Ujung jarum, posisi pegang jarum, diameter USP |
| GTT | Gynaecology by Ten Teachers ed. 21, hlm. PDF 266–267 | Sifat benang, lama kekuatan |
| LOG | Abyaneh MAY, Levitt JO. Dermatol Online J 2015;21(6):5 | Logika matras, risiko strangulasi |
| RAP | Raposio E, dkk. World J Surg Oncol 2014;12:263 (CC BY 4.0) | Purse-string |

Halaman buku dibaca dari berkas PDF milik pengguna; isinya diparafrasakan.

## Status

Semua tahap selesai: audit, mesin, satu jahitan utuh, teknik dan simpul, instruktur dan putar ulang, lima belas mode, kaitan, optimasi, dan uji. Rinciannya di `LAPORAN.md`, cara pakainya di `PANDUAN.md`.

## Peta berkas

| Letak | Isi |
|---|---|
| `src/sk/inti/` | Fisika dan penilaian tanpa Three.js: luka, jala, jaringan, jarum, benang, dunia, teknik, pemandu (operator otomatis), pelatih (arahan), nilai, rekam, material, rujukan |
| `src/sk/tampil/` | Adegan, kulit, alat, sekitar, tekstur, dan `lunak.ts` (pelukis tanpa GPU) |
| `src/sk/simpul/` | Tali, gerak tiap simpul, peraga, panggung, ruang, penilaian, manset tangan |
| `src/sk/benang/` | Lab benang dan jarum |
| `src/sk/ui/` | Ruang latihan, lapisan petunjuk, halaman hasil, latihan dasar, bunyi |
| `src/sk/mode.ts`, `mulai.ts`, `halaman.ts`, `maju.ts` | Mode, pembuka sesi, halaman utama, kemajuan |
| `src/sk/kait.ts`, `pintu.ts` | Hubungan dengan modul lain. Ringan, ikut dimuat di awal |
| `src/sk/data.ts` | Simpanan di `data.med.x.f9_belajar.sk`; rekaman dan jeda di `sk-rekaman.json` |
| `css/enhanced/99-z-jahit*.css` | Gaya |
| `scripts/test-jahit.mjs` | 44 uji |

## Aturan yang dijaga

- Hitungan harus sama persis dari masukan yang sama. Urungkan, putar ulang, instruktur, jeda, dan perbandingan semuanya bergantung pada itu, jadi jangan memakai waktu nyata atau angka acak di `src/sk/inti/`.
- Ukuran dan ambang harus punya kode rujukan di `rujukan.ts`. Yang hanya aturan simulator ditulis sebagai aturan simulator.
- Kaitan ke modul lain disusun satu per satu dengan id di `kait.ts`, bukan dari kemiripan nama.
- Alat memakai model Alat Medis 3D, jadi jangan membuat salinan bentuknya di sini.

## Yang bisa dilanjutkan

1. Uji di HP dan tablet Android sungguhan: kecepatan, getar, pena, dan panas perangkat.
2. Tinjauan dokter bedah untuk ambang nilai dan kalimat arahan.
3. Sesudah modul audit pengetahuan digabungkan: rujukan di halaman teknik membuka bukunya di halaman yang tepat, dan usulan perubahan teknik masuk antrean audit.
4. Simpul bebas langsung di atas luka, dengan fisika tali yang sekarang hanya ada di ruang simpul.
