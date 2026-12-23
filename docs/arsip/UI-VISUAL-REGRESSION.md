# UI-VISUAL-REGRESSION — matriks tangkapan layar pratinjau

Semua gambar dibuat dari kode asli masing-masing versi di Chromium + Obsidian tiruan, dengan data uji yang sama (vault kosong, lisensi disimulasikan aktif), tanggal 21 Desember 2026.

## Matriks

| Sumbu | Nilai |
|---|---|
| Tampilan | 5.13.0 asli (tag 5.13.0) · 7.7.0 sekarang · Desain A · Desain B · Desain C |
| Halaman (22) | Dashboard, Menu seluruh fitur, Penyakit, Detail Hematoma epidural, Detail DM tipe 2, Detail TB paru, Obat, Monografi Parasetamol, Resep, Pemeriksaan fisik, Kalkulator klinis, Kalkulator dosis, Laboratorium, EKG, Gawat darurat, Flashcard, Kuis & latihan, Pomodoro, GeoHealth, CPPT, Anatomi, Pengaturan tampilan |
| Layar | Laptop 1440×900 · HP 390×844 |
| Tema | Terang · gelap |
| Jumlah | 436 gambar (5.13 tidak punya Pengaturan tampilan) |

Berkas: `img/<tampilan>-<d|m>-<t|g>-<halaman>.webp` di paket pratinjau. Selain itu tersedia foto **semua** halaman 5.13 (151) dan 7.7 (165) di laptop & HP terang (`all513/`, `all77/`).

## Temuan & perbaikan selama pratinjau

| Temuan | Penyebab | Perbaikan |
|---|---|---|
| Ruang kosong ±52 px di atas bilah alat materi klasik; chip "Lompat ke" tertutup | Offset sticky 5.13 memakai tinggi topbar (`--mp-tb: 48px`), padahal topbar 7.7 di luar wadah gulir | `--mp-tb: 0px` di lapisan klasik + offset HP disetel ulang |
| Kartu inti tidak dipotong dan angka tidak diberi penekanan | Aturan 5.13 untuk kelas yang juga ada di 7.7 tidak ikut terpindah; 7.7 menetralkan `mp-hl-*` | Porter CSS memindahkan aturan halaman `.mp-mx-page` dan penekanan; desain A memakai 681 aturan 5.13 khusus halaman materi |
| 4 kartu inti hanya mengisi ±60% lebar (juga terjadi di 5.13) | Kartu lebar `grid-column: 1 / -1` mencegah `auto-fit` menciutkan kolom kosong | Kisi 4/3/2 kolom menurut jumlah kartu |
| Banner "Penyakit" muncul di atas materi penyakit di HP | `heroify()` membuat banner bila judul > 200 px dari atas | Dilewati bila halaman klasik punya kepala sendiri (hanya mode pratinjau) |
| Banner Lab & EKG putih dengan judul putih (desain C) | Aturan permukaan 5.13 `.mp-mx-pagehead` ikut terpindah karena pencocokan substring | Pencocokan kelas utuh + gradien C dipulihkan |
| Sapaan beranda B sempit di HP | Ruang kanan 120 px untuk maskot | Maskot disembunyikan ≤ 520 px |
| Peringatan esbuild "Unexpected {" | Pemisah selektor koma tidak memperhitungkan kurung bersarang | Pemisah sadar kedalaman |

## Belum

Perbandingan piksel otomatis (diff) antar versi belum dibuat; penilaian dilakukan visual per halaman kunci. Setelah desain dipilih, matriks diperluas ke 165 halaman dan 1366×768 / 360×800 / 412×915 / 430×932 / lanskap.
