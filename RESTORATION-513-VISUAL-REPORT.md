# RESTORATION-513-VISUAL-REPORT — perbandingan visual

Semua gambar adalah tangkapan layar kode yang dijalankan. Tidak ada gambar buatan AI, dan tidak ada persentase “kemiripan” yang dikarang. Yang dilaporkan hanya jumlah titik gambar yang berbeda.

## Cara mengukur

1. Tiga versi dijalankan di Chromium yang sama: **5.13.0** (tag asli), **8.0.0** (sebelum), dan **hasil restorasi**.
2. Data contoh, tanggal, dan ukuran layar sama. Animasi dipercepat supaya gambar diam.
3. Gambar 1440×2300 (laptop) dan 390×2300 (HP) dikecilkan empat kali, lalu dihitung titik yang terangnya berbeda lebih dari 18 dari 255. Menu samping tidak ikut dihitung karena berisi dua menu baru.

## Hasil

| Keadaan | Halaman | Median beda | < 1% | < 2% | < 5% | ≥ 10% |
|---|---|---|---|---|---|---|
| Laptop, terang | 151 | **0,5%** | 93 | 108 | 130 | 8 |
| Laptop, gelap | 151 | **0,6%** | 89 | 106 | 129 | 6 |
| HP, terang | 151 | **0,6%** | 87 | 103 | 116 | 21 |
| HP, gelap | 151 | **0,8%** | 82 | 96 | 117 | 19 |

Halaman dengan beda besar diperiksa satu per satu. Penyebabnya pergeseran isi, bukan perubahan desain:

| Halaman | Beda terbesar | Penyebab |
|---|---|---|
| Pixel Clinic (game) | 25,7% | Ringkasan 5.13 patah menjadi dua baris; sekarang satu baris, sehingga isi naik |
| Pasien virtual | 23,5% | Tab baru Tanpa batas tampil lebih dulu; kasus gawat yang lama ada di tab kedua |
| MTBS & MTBM interaktif | 20,5% | Di mode gelap, kotak hasil hijau muda menjadi hijau tua agar terbaca |
| Farmakologi | 20,4% | 112 golongan (dulu 109); daftar bergeser |
| Antidot | 19,1% | Jarak 12 px antarkotak hasil ditambahkan (di 5.13 menempel), sehingga isi di bawahnya bergeser |
| Opioid & paliatif | 18,4% | Jarak antarkotak hasil; isi bergeser |
| Peta & pemantauan luka | 18,3% | Satu tombol tambahan “Peta & pemantauan luka”; isi bergeser 48 px |
| Kesehatan kerja | 17,9% | Strip “Terkait” mendapat halaman baru; jarak antarkotak |
| Prosedur klinis | 17,6% | Jarak antarkotak dan ikon; isi bergeser |
| Layar edukasi ruang tunggu | 16,4% | Dua ikon putar menjadi satu; tinggi tombol berubah |
| Gizi klinik & diet | 16,0% | Tab Rencana menu ditambahkan |
| EKG & radiologi | 15,9% | Tab Simulator 12 sadapan ditambahkan |
| Neonatologi | 14,7% | Jarak antarkotak hasil; isi bergeser |
| Kabar buruk & surat empati | 14,6% | Di mode gelap, kotak hasil hijau muda menjadi hijau tua agar terbaca |
| Dermatom & nyeri alih | 14,1% | Jarak antarkotak dan ikon; isi bergeser |
| Atur menu | 13,8% | Daftar menu bertambah panjang |
| Hematologi praktis | 12,8% | Jarak antarkotak hasil; isi bergeser |
| Luka bakar 3D | 11,8% | Model 3D |
| Vertigo | 11,3% | Jarak antarkotak hasil; isi bergeser |
| Lab & AGD | 11,1% | Jarak antarkotak dan ikon; isi bergeser |
| Serah terima & tugas jaga | 11,0% | Tab Papan operan ditambahkan |
| Epidemiologi & KLB | 10,8% | Strip “Terkait” mendapat halaman baru; jarak antarkotak |
| Analisis cairan tubuh (lab) | 10,3% | Jarak antarkotak dan ikon; isi bergeser |
| Kedokteran olahraga | 10,1% | Jarak antarkotak dan ikon; isi bergeser |

## Perbedaan yang memang disengaja di semua halaman

| Perbedaan | Alasan |
|---|---|
| Emoji pada tombol, tab, dan judul menjadi ikon SVG | Emoji tampil berbeda di tiap perangkat, dan ikon medis diminta menjadi ciri MedPro |
| Ikon tab yang tidak aktif berwarna | Tab lebih mudah dikenali; bentuk dan urutannya tetap |
| Jarak 8–12 px di antara kotak yang menempel | Di 5.13 beberapa kotak hasil menempel tanpa jarak |
| Warna teks kecil dan lencana sedikit digelapkan atau diterangkan | Keterbacaan |
| Tombol + di bilah atas laptop | Aksi cepat |
| Nama materi di bilah atas saat materi dibuka | Penanda posisi |
| Dua menu baru di akhir kelompok menu samping | Rehab & olahraga, Alat klinis |

## Gambar

- Galeri interaktif: 24 layar, laptop dan HP, terang dan gelap, dengan geser, berdampingan, dan tukar di tempat.
- Tangkapan semua halaman (5.13.0 dan hasil restorasi) ada di paket laporan.
- Ruang klinis dan 14 halaman setelah 5.13.0 tidak punya gambar asli dan ditandai demikian.

## Ukuran layar

Setiap halaman dibuka di 360×800, 390×844, 412×915, 430×932, 768×1024, 844×390 (lanskap), 620×900 (panel terbelah), 1366×768, 1440×900, dan 1920×1080. Tidak ada halaman yang melebar ke samping.
