# Audit UI/UX MedPro — versi lama vs 7.3 (tahap 1)

Tanggal: 20 Desember 2026. Metode: setiap versi dibangun dari commit-nya di **git worktree terpisah** (`/home/claude/wt/<versi>`, repo utama tidak disentuh), dijalankan di rangka uji Chromium dengan Obsidian tiruan dan data fiktif yang sama, lalu dipotret di halaman yang sama: beranda, daftar & detail penyakit, daftar & detail obat, resep, di desktop 1440×900 dan HP 390×844. Gambar perbandingan ada di folder `versi/`.

## Versi yang diperiksa

| Diminta | Yang tersedia di repo | Catatan |
|---|---|---|
| 5.2 | 5.0.0 (commit `ca07a98`) | Tidak ada commit/tag 5.2 tersendiri |
| 5.3 | 5.3.0 (`0806eee`) | `package.json` di commit ini kosong dan `styles.css` tidak cocok, sehingga tampil tanpa gaya. Bukan gambaran yang dirilis. |
| 5.4 | 5.4.0 (`f4cd7c9`) | |
| 5.8 | 5.7.0 (`0815db1`) dan 5.9.1 (`e94ca8a`) | Tidak ada 5.8 |
| 6.0 | 6.0.0 (commit 5.13.0 `37eeb62`) | |
| 6.5 / 6.6 | 6.5.0 (`9c26f85`) | Tidak ada 6.6 |
| 7.0 (sebelum perombakan) | 7.0.0 (`4efefaf`) | |
| Terbaru | 7.3.0 (`dc8ee35` / main `b041cd2`) | |

## Tiga era tampilan

1. **5.0–5.4 "gelap"**: latar biru tua penuh, sidebar berlabel, hero sapaan + kolom cari besar. Berkesan, tetapi berat dan kurang ramah di siang hari.
2. **5.7–6.0 "Ceria"** (paling berkarakter): sidebar biru tua berlabel dengan ikon, hero biru bermaskot dokter, kartu Pomodoro tomat, baris ikon cepat, kartu kutipan bermaskot, banner modul bergambar. Di HP: kartu besar, tombol cari bundar di tengah navigasi bawah.
3. **6.5–7.0 "Pro terang"**: rel ikon tanpa label, ilustrasi 3D (jantung, kapsul), kartu gradien terang, grid ikon organ berwarna di halaman Penyakit.
4. **7.2–7.3 (perombakan terakhir)**: sistem desain token yang rapi, tetapi padat, kecil dan keabu-abuan.

## Angka yang menjelaskan kesan "monoton"

| | 5.0 | 5.4 | 5.9 | 6.5 | 7.0 | 7.3 |
|---|---|---|---|---|---|---|
| Gradien di `styles.css` | 591 | 636 | 619 | 732 | 745 | **171** |
| Variabel desain `--mp-*` | 31 | 33 | 35 | 35 | 35 | 139 |

Perombakan 7.2 memangkas sekitar 77% gradien dan **menghapus** modul identitas visual:
- `src/ui/banner.ts`: banner modul bergambar (Penyakit, Obat, Resep, Interaksi, Dosis, Latihan, Flashcard, PF) + kartu kutipan/tips harian bermaskot.
- `src/ui/v6/illustrations.ts`: 4 ilustrasi WebP 3D (jantung, kapsul, dll.). **Asal dan lisensinya tidak tercatat** (ditambahkan di 6.1.0 tanpa catatan). Jangan dipakai lagi sebelum asalnya dipastikan.
- `src/ui/v7/home.ts`: beranda 7.0 dengan "Jelajah organ" dan Pomodoro hijau.

Yang **masih ada** dan bisa dipakai lagi: `src/ui/art.ts` (dibuat sendiri, sejak 5.2): maskot dokter chibi, tomat Pomodoro, otak, kapsul, paru, resep, rumah sakit, jantung, EKG; 13 ikon organ; 7 ikon sediaan; 21 ikon modul 3D lembut.

## Temuan

**Bagian lama yang lebih menarik**
- Hero biru bermaskot + Pomodoro tomat (5.7–6.0). Langsung terasa "MedPro", ramah dibuka setiap hari.
- Banner modul bergambar dengan kolom cari di dalamnya (Penyakit, Obat, Resep).
- Grid "Bagian klinis" berikon organ berwarna (7.0).

**Bagian lama yang lebih mudah dipahami**
- Sidebar berlabel dengan ikon berwarna (5.x–6.0). Di 6.5–7.0 menjadi ikon saja (sulit ditebak), dan di 7.3 menjadi pohon teks bertingkat.
- Ringkasan "Intinya" di halaman penyakit: 4 kartu berwarna (Klinis kunci, Diagnosis, Terapi utama, Rujuk bila).
- Kartu dosis obat yang menonjol dan "Alur kerja obat" bernomor (Indikasi → Dosis → Keamanan → Interaksi → Resep → Edukasi).

**Bagian 7.3 yang membingungkan**
- Halaman penyakit langsung membuka **tiga panel**: pohon menu + daftar + bacaan + daftar isi. Area baca sempit.
- Sidebar 7.3 bertingkat (Favorit, Penyakit & diagnosis ▸ 8 submenu, Obat & resep ▸ …), dengan istilah antarmuka teknis.
- Beranda 7.3 menumpuk 6 widget kecil dengan teks kecil (11–12 px), ikon 16–20 px tanpa warna kategori.

**Bagian 7.3 yang terlalu monoton / kehilangan identitas**
- Hampir semua permukaan putih/abu dengan satu aksen. Tidak ada maskot, ilustrasi, banner atau warna per modul.
- Semua halaman berbentuk sama: daftar + kartu putih bergaris tipis.

**Komponen 7.3 yang sebaiknya disederhanakan atau dihapus**
- Panel kanan (daftar isi) yang selalu terbuka di halaman penyakit → jadikan chip "lompat ke" di atas bacaan.
- Pohon sidebar bertingkat → kategori sederhana yang bisa dilipat, satu tingkat.
- Banner "MedPro 7.3.0 …" di beranda → cukup sekali, lalu hilang.

**Komponen lama yang sebaiknya dikembalikan** (diadaptasi ke data & arsitektur terbaru, bukan mengembalikan kode lama)
- Hero sapaan + kolom cari besar + Pomodoro bermaskot.
- Banner modul berilustrasi SVG (bukan WebP yang asalnya belum jelas).
- Sidebar berlabel dengan ikon berwarna + navigasi bawah HP dengan tombol cari bundar di tengah.
- Ringkasan 4 kartu "Intinya" dan kartu dosis dewasa/anak yang menonjol.

## Yang belum dikerjakan di tahap ini
- Evaluasi 12 skenario alur kerja (jumlah klik, perpindahan halaman, gulir). Direncanakan setelah arah desain dipilih, karena diukur pada desain terpilih.
- Pustaka ikon (`icons.js`, 52 ikon) baru dipakai di pratinjau, belum di aplikasi.
- Tidak ada perubahan pada kode produksi MedPro.
