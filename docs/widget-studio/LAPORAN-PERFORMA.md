# Laporan performa 10.0.0, 25 Desember 2026

Diukur di Chromium pada server dua inti **tanpa GPU**, jadi semua gambar 3D dan kanvas dikerjakan prosesor. Angka di perangkat dengan GPU seharusnya lebih ringan, tetapi **belum diukur**. Baterai HP juga belum diukur.

## Membuka Beranda

| | Beranda klasik 9.x | Beranda 10, preset Utama |
|---|---:|---:|
| Desktop 1440×900: kerja sebelum layar bisa dipakai | 130 ms | 55 ms |
| Desktop: semua widget yang terlihat selesai | tidak dipisah | 338 ms |
| Desktop: tugas terpanjang | tidak dicatat | 171 ms |
| Ponsel 412×915 (emulasi): kerja sebelum layar bisa dipakai | 121 ms | 34 ms |
| Ponsel: semua widget yang terlihat selesai | tidak dipisah | 122 ms |

Beranda 10 menampilkan rangka dulu, lalu mengisi widget yang terlihat. Widget di bawah layar baru dibuat saat digulir. Angka antar-pengukuran bisa berbeda sekitar 40%.

## Saat didiamkan

Preset Utama, desktop, animasi menyala. "Skrip" adalah kode MedPro sendiri; sisanya penggambaran oleh peramban tanpa GPU.

| Mode | Utas utama | Skrip | Bingkai per detik | Memori |
|---|---:|---:|---:|---:|
| Kualitas tinggi | 61% | 1,9% | 40 | 53 MB |
| Seimbang (bawaan komputer) | 61% | 1,9% | 41 | 55 MB |
| Hemat baterai | 46% | 1,2% | 12 | 51 MB |
| Perangkat ringan | 22% | 1,2% | 10 | 51 MB |
| Gerak minimal | 3% | 0,1% | 0 | 50 MB |

Pada ukuran ponsel, mode Seimbang memakai 16% utas utama dan 1,1% skrip.

**Istirahat sendiri.** Setelah 60 detik tanpa sentuhan, bingkai turun dari 84 menjadi 0 per dua detik, lalu kembali begitu disentuh. Saat tab tersembunyi: 0 bingkai.

## Kebocoran

15 kali membuka dan meninggalkan Beranda:

| | Desktop | Ponsel |
|---|---:|---:|
| Elemen halaman | 3.865 → 1.403 | 3.070 → 1.266 |
| Pendengar kejadian | 324 → 33 | 214 → 32 |
| Memori | 37,1 → 36,8 MB | 35,6 → 35,4 MB |
| Penjadwal yang tertinggal | 0 | 0 |

## Jaringan

Tiga permintaan saat pertama dibuka (cuaca, udara, peringatan BMKG). Tidak ada permintaan tambahan setelah tiga kali dibuka ulang, karena widget berbagi simpanan yang sama.

## Ukuran

| Berkas | 9.3.0 | 10.0.0 |
|---|---:|---:|
| `main.js` | 33,89 MB | 35,41 MB |
| `styles.css` | 2,76 MB | 3,05 MB |

Tambahan aset: gambar ruang kerja 594 KB dan data dunia 269 KB, keduanya di dalam `main.js`.

## Yang diperbaiki setelah diukur

- GeoPulse melukis ulang peta terus-menerus untuk denyut penandanya: 101% menjadi 0,1% utas utama.
- Label anatomi menghitung ulang tata letak tiap bingkai.
- Penjadwal bersama sempat memeriksa 60 kali per detik walaupun tidak ada yang perlu digambar.
