# Laporan performa 10.0.1, 25 Desember 2026

Diukur di **Obsidian 1.14.4 asli** untuk Linux, pada komputer dua inti **tanpa kartu grafis**, dengan data contoh yang sama. Tiga versi diukur bergantian dalam satu sesi, dua atau tiga kali. "4 kali" dan "6 kali lebih pelan" berarti prosesor utas utama diperlambat untuk meniru laptop lama dan HP. Belum diukur di HP asli maupun Windows.

## Koreksi untuk laporan 10.0.0

Laporan 10.0.0 mencatat Beranda memakai 61% utas utama saat didiamkan, lalu menganggapnya wajar untuk komputer tanpa GPU. Penilaian itu keliru. Beban sebesar itu terasa di perangkat pengguna, dan angkanya belum menghitung kerja penggambaran di luar utas utama. Mulai 10.0.1 Beranda tidak menggambar apa pun bila tidak disentuh.

## Memasang dan memuat

| | 9.3.0 | 10.0.0 | 10.0.1 |
|---|---:|---:|---:|
| `main.js` | 33,9 MB | 35,4 MB | **10,6 MB** |
| Memuat plugin saat Obsidian dibuka | 1,2 detik | 1,3 detik | **0,27 detik** |
| Sama, prosesor 6 kali lebih pelan | 8,1 detik | 9,7 detik | **1,7 detik** |
| Memori JavaScript setelah dimuat | 186 MB | 190 MB | **47 MB** |
| Sama, setelah plugin dimatikan lalu dinyalakan | 186 MB | 343 MB | **47 MB** |

`main.js` 10.0.0 juga memuat huruf di luar Latin-1, sehingga teksnya memakan dua bita per huruf di memori, sekitar 71 MB, dan disalin beberapa kali saat BRAT memasangnya. `main.js` 10.0.1 hanya berisi ASCII.

## Membuka Beranda, prosesor 4 kali lebih pelan

| | 9.3.0 | 10.0.0, preset Utama | 10.0.1, preset Utama |
|---|---:|---:|---:|
| Kartu pertama tampil | 3,9 detik | 2,3 detik | **1,0 detik** |
| Semua kartu yang terlihat selesai | 3,9 detik | 7,1 detik | **1,5 detik** |
| Macet paling lama | 3,9 detik | 2,3 detik | **1,0 detik** |

## Pindah halaman, prosesor 4 kali lebih pelan

Rata-rata sembilan halaman: Penyakit, Obat, Lab, Jadwal, CPPT, Resep, EKG, Latihan, dan Beranda.

| 9.3.0 | 10.0.0 | 10.0.1 |
|---:|---:|---:|
| 0,82 detik | 0,82 detik | **0,43 detik** |

Pembukaan pertama sebuah halaman bisa lebih lama, karena bagian kodenya baru dikembangkan saat itu.

## Menggulir tanpa kartu grafis

Bingkai per detik saat halaman digulir dengan roda tetikus. Ini keadaan terberat, karena prosesor mengerjakan tugas GPU. Dengan kartu grafis angkanya akan lebih tinggi pada semua versi.

| | 9.3.0 | 10.0.0 | 10.0.1 |
|---|---:|---:|---:|
| Beranda | 8 | 5 | **11** |
| Daftar penyakit | 4 | 4 | **9–10** |
| Obat | 18–20 | 19–20 | **27–28** |
| Sinkron PC dan HP | 14–17 | 9–12 | **34–36** |

## Saat didiamkan

Beban semua proses Obsidian, dalam persen satu inti prosesor, sepuluh detik setelah halaman dibuka.

| | 9.3.0 | 10.0.0 | 10.0.1 |
|---|---:|---:|---:|
| Beranda | 178% | 190% | **4–9%** |
| Beranda klasik 9.x | 178% | 182% | **0%** |
| Sinkron PC dan HP | 87% | 91% | **0%** |

Dari 199 halaman, tujuh masih bergerak saat didiamkan karena memang itu fungsinya: simulator ventilator, Code Blue, auskultasi, vertigo, gawat darurat, dan dua layar monitor.

## Lapisan GPU

Makin banyak lapisan, makin banyak memori grafis yang terpakai. Bila memorinya habis, bagian layar bisa kosong sekejap.

| | 9.3.0 | 10.0.0 | 10.0.1 |
|---|---:|---:|---:|
| Beranda | 113 | 72 | **43** |
| Daftar penyakit | 75 | 75 | **45** |
| Obat | 108 | 108 | **39** |

## Kebocoran

Plugin dimatikan dan dinyalakan tiga kali, sambil membuka Beranda, Penyakit, dan Obat: memori kembali ke 12 MB setiap kali, dan salinan plugin yang lama hilang dari memori.

## Penyebab yang ditemukan

1. **Gaya dihitung ulang terus.** Pemilih `[class*="mp-kal"] *`, `.mp *::before`, dan `::highlight()` tanpa kelas membuat seluruh jendela, termasuk Obsidian sendiri, dihitung ulang pada tiap perubahan kelas.
2. **Tidak ada yang pernah berhenti.** Kanvas, maskot, blur, dan WebGL Living Anatomy bergerak selama Beranda terbuka.
3. **Area gulir dilukis ulang tiap bingkai.** Latar bergradien membuat Chromium tidak bisa menggulirnya sebagai satu lapisan pada layar 100–125%.
4. **Kaca buram pada bilah yang lengket** harus dikaburkan ulang pada tiap bingkai.
5. **Animasi masuk menahan lapisan GPU** selamanya, sehingga yang menumpuk di atasnya ikut dipisah.
6. **Satu berkas besar.** Semua kode dan gambar diuraikan saat Obsidian dibuka, walau MedPro tidak dibuka.

## Supaya tidak terulang

`npm run test:ringan` gagal bila penyebab nomor 1, 3, 4, 5, atau 6 kembali. GitHub Actions menjalankannya pada setiap perubahan, dan menolak `main.js` di atas 15 MB. Ketika dijalankan pada berkas gaya 10.0.0, uji ini memang gagal.
