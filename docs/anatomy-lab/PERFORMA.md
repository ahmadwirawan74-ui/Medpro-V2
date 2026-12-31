# Performa Anatomy Lab, MedPro 11.0.0

Diukur pada 31 Desember 2026 di Obsidian 1.14.4 untuk Linux, pada komputer dua inti **tanpa kartu grafis**. Semua gambar 3D dikerjakan prosesor (SwiftShader), jauh lebih lambat daripada kartu grafis HP atau laptop biasa.

## Target bingkai per detik belum bisa dibuktikan

Permintaannya 30 bingkai per detik di Android dan 60 di komputer. Bangku uji ini tidak punya kartu grafis, jadi angka di bawah **tidak menunjukkan** apakah target itu tercapai di perangkat Anda. Yang bisa diperiksa adalah beban yang diberikan ke perangkat, dan beban itu turun.

## Berkas

| Model | 10.0.1 | 11.0.0 | Segitiga di 11.0.0 |
|---|---:|---:|---:|
| Laki-laki, ringan | 6,5 MB | 5,2 MB | 1,1 juta |
| Laki-laki, HD | 22,5 MB | 12,9 MB | 3,1 juta |
| Perempuan, ringan | 7,8 MB | 5,8 MB | 1,2 juta |
| Perempuan, HD | 24,5 MB | 13,9 MB | 3,3 juta |

Model lama tidak punya penanda tulang dan daerah perlekatan otot. Model baru sudah memuatnya.

## Membuka halaman

| | 10.0.1 | 11.0.0 |
|---|---:|---:|
| Pertama kali, sampai model tampil | 4,4 detik | 5,2 detik |
| Aplikasi berhenti paling lama saat itu | 3,9 detik | **2,0 detik** |
| Dibuka lagi | 0,15 detik | 0,43 detik |
| Dibuka lagi, ukuran HP, prosesor 4 kali lebih pelan | 1,2 detik | 0,6 detik |

Pembukaan pertama sedikit lebih lama daripada 10.0.1 karena bahan gambarnya lebih rinci. Penyusunannya dikerjakan di latar belakang, sehingga aplikasi lebih singkat berhentinya dan tanda memuat tetap bergerak.

## Beban gambar

| | 10.0.1 | 11.0.0 |
|---|---:|---:|
| Segitiga setiap bingkai, tampilan otot | 580.772 | **484.411** |
| Data yang dikirim ke kartu grafis | 33 MB | **22 MB** |
| Memori JavaScript sesudah model tampil | 80 MB | 87 MB |
| Bingkai per detik saat diputar, layar komputer | 3,7 | 3,2 |
| Bingkai per detik saat diputar, ukuran HP | 6,5 | 3,3 |

Pada ukuran HP, panggung 3D 11.0.0 sekitar 1,7 kali lebih luas (368×640 dibanding 334×421), jadi di bangku uji tanpa kartu grafis ini bingkainya lebih sedikit. Bila gerakannya tersendat di HP, MedPro menurunkan ketajaman gambar sendiri selama model diputar.

## Yang membuatnya ringan

- Hanya sistem yang dinyalakan yang dibaca dan digambar.
- Tidak ada gambar baru selama tidak ada yang bergerak, dan tidak ada sama sekali saat halaman lain dibuka.
- Kanvas dan model dipakai ulang saat halaman dibuka lagi. Setelah 10 kali buka dan tutup, memorinya tetap.
- Saat plugin dimatikan, konteks WebGL dilepas.
- HD tidak pernah diunduh sendiri. Ukurannya ditampilkan dan Anda yang memutuskan.

## Cara mengukur di perangkat Anda

Buka Anatomy Lab, putar model sekitar sepuluh detik, lalu perhatikan apakah gerakannya mulus. Bila tersendat, pakai model ringan dan matikan sistem yang tidak sedang dipelajari.
