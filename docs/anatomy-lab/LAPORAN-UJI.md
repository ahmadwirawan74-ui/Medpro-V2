# Laporan uji Anatomy Lab, MedPro 11.0.0

Dijalankan pada 31 Desember 2026 dengan berkas yang dirilis, di Obsidian 1.14.4 untuk Linux. Komputer ujinya memakai dua inti prosesor dan **tidak punya kartu grafis**, jadi WebGL digambar oleh prosesor (SwiftShader).

**Belum diuji di HP Android, Windows, macOS, dan iPhone yang sebenarnya.** Ukuran HP diuji dengan jendela 412×915 dan sentuhan tiruan.

## Dua puluh dua pengujian

| No | Pengujian | Hasil | Yang diperiksa |
|---:|---|---|---|
| 1 | TypeScript | Lulus | `tsc -noEmit` tanpa galat |
| 2 | Rakitan produksi | Lulus | `npm run build`. Semua modul bisa dijalankan sebagai modul pertama |
| 3 | Memuat aset | Lulus | Keempat model terbaca dan sidiknya cocok. Model tampil 6,1 detik sesudah halaman pertama kali dibuka di komputer uji, dan 484.411 segitiga digambar |
| 4 | Memilih struktur | Lulus | 8 dari 8 klik memilih struktur yang memang berada di bawah penunjuk, dibandingkan dengan perhitungan terpisah |
| 5 | Kamera | Lulus | Putar, geser, dekatkan, dan pindah ke pandangan belakang |
| 6 | Label bertumpuk | Lulus | 90 label pada 24 pandangan. 0 yang bertumpuk dan 0 yang keluar layar |
| 7 | Jawaban latihan | Lulus | 6 soal dijawab benar dan salah dengan sengaja, dan semuanya dinilai sesuai harapan |
| 8 | Sinonim | Lulus | Nama Indonesia, Inggris, Latin, bentuk tulisan yang biasa dipakai, dan salah ketik kecil. Nama struktur lain di dekatnya ditolak |
| 9 | Kanan dan kiri | Lulus | Sisi yang salah atau tidak disebut dibedakan dari nama yang salah |
| 10 | Nilai | Lulus | Skor hanya bertambah pada jawaban yang benar, dan skor akhir sama dengan jumlahnya |
| 11 | Kemajuan tersimpan | Lulus | Tetap sama setelah plugin dimatikan dan dinyalakan |
| 12 | Favorit | Lulus | Tetap sama setelah plugin dimatikan dan dinyalakan |
| 13 | Pembaruan data | Lulus | Data 9.3.0, 10.0.0, dan 10.0.1 dinaikkan tanpa butir yang hilang, dan bisa dikembalikan |
| 14 | Tanpa internet | Lulus | Model tampil 108 ms sesudah dibuka lagi, 1.192 struktur, dan latihan berjalan |
| 15 | Sentuhan | Lulus | Putar satu jari, cubit dua jari, dan ketuk untuk memilih. Sentuhan tiruan |
| 16 | Tata letak Android | Lulus | 412×915. Isi tidak melebihi lebar layar |
| 17 | Tata letak komputer | Lulus | 1024×768, 1440×900, dan 1920×1080 |
| 18 | Memori | Lulus | Dibuka dan ditutup 10 kali: 196 MB menjadi 201 MB, dan isi GPU tetap 6 geometri dan 4 tekstur |
| 19 | Tanpa WebGL | Lulus | Halaman tetap berisi 3.520 huruf, dan pencarian “femur” memberi 2 hasil |
| 20 | Mematikan dan menyalakan plugin | Lulus | Tidak ada gambar yang masih berjalan, dan konteks WebGL dilepas. Tampil lagi dalam 120 ms |
| 21 | Kaitan dengan modul lain | Lulus | Dari kartu Nervus medianus ke penyakit Sindrom terowongan karpal, pemeriksaan pergelangan tangan, dan flashcard |
| 22 | Terang dan gelap | Lulus | Keenam bagian dilihat pada kedua tema |

Nomor 3 sampai 7, 10 sampai 12, dan 14 sampai 22 dijalankan di Obsidian. Nomor 8 dan 9 oleh `npm run test:anatomilab`, yang berisi 28 uji. Nomor 13 oleh `npm run test:naik` dan pembaruan sungguhan di Obsidian.

## Kesalahan yang ditemukan dan diperbaiki saat pengujian

| Yang ditemukan | Perbaikan |
|---|---|
| 518 dari 1.816 struktur tidak muncul di pencarian | Pencarian dibuat ulang dan diuji dengan setiap nama |
| Halaman berhenti beberapa detik saat pertama dibuka | Penyusunan gambar dikerjakan di latar belakang |
| Label bisa menutupi label lain atau keluar dari tepi | Letaknya dihitung terhadap label lain dan tepi layar |
| Usapan di HP lambat dianggap tekan lama | Batas waktunya mengikuti gerak jari |
| Tombol bagian terpotong pada lebar 1024 | Baris tombol menyesuaikan |

## Cara mengulang

```
npm run test:anatomilab
npm run test:anatomi
npm run test:naik
```

Pengujian di Obsidian memakai skrip yang mengendalikan aplikasinya dan tidak disertakan di repositori.

Kecepatan, memori, dan ukuran berkas ada di [PERFORMA.md](PERFORMA.md).
