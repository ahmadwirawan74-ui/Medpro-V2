# Laporan uji Internsip, MedPro 11.0.0

Diuji di Obsidian 1.14.4 untuk Linux dengan data sintetis berlabel DEMO. Belum diuji di HP asli, dan belum dicoba oleh peserta internsip.

## Alur kerja

Setiap skenario dijalankan dengan menekan tombol dan mengisi kolom yang terlihat, lalu data yang tersimpan diperiksa.

| No | Skenario | Yang diperiksa sesudahnya |
|---:|---|---|
| 1 | Menyiapkan internsip di rumah sakit, memeriksa pasien IGD, menulis CPPT, membuat draf logbook | Satu draf logbook muncul dari CPPT, tanpa nama dan nomor rekam medis |
| 2 | Membuat jadwal kelompok, memasukkan izin, menemukan jadwal bentrok, menyusun ulang, menyimpan ke Excel | Tidak ada jaga pada hari sesudah jaga malam, dan berkas Excel bisa dibuka lagi |
| 3 | Pindah ke puskesmas, menjalankan penyuluhan, mengisi data kegiatan, menyusun laporan, menambahkan ke logbook | Stase aktif berganti dan kegiatannya masuk ke target puskesmas |
| 4 | Mini project: data, tulang ikan, rencana kegiatan, evaluasi, laporan | Berkas Word berisi semua bagian yang diisi |
| 5 | Menutup stase, meninjau target, kegiatan tertunda, portofolio, arsip | Catatan yang belum diverifikasi tetap tertulis belum diverifikasi |

Kelimanya berhasil pada layar 1440×900 dan 390×844. Jumlah kliknya ada di `../11.0.0-WORKFLOW-TEST.md`.

## Keadaan khusus

| Keadaan | Hasil | Cara memeriksa |
|---|---|---|
| Jaga lintas tengah malam | Dihitung 10 jam, bukan minus | Uji otomatis |
| Zona waktu Asia/Makassar | Pukul 01.00 WITA tercatat pada tanggal yang benar | Uji otomatis |
| Jadwal bentrok | Dilaporkan beserta alasannya | Uji otomatis dan skenario 2 |
| Batas 40 jam seminggu dan 160 jam empat minggu | Sesuai pedoman yang dirujuk, IGD dibedakan dari bangsal | Uji otomatis |
| Target kosong atau nol | Tidak menghasilkan persentase palsu | Uji otomatis |
| Target berubah | Capaian dihitung ulang terhadap target baru, catatannya tetap | Uji otomatis |
| Rumah sakit dulu, puskesmas dulu, dan mulai tanggal 31 | Tidak ada celah atau tumpang tindih | Uji otomatis |
| Pergantian wahana | Stase aktif berpindah tepat pada harinya | Uji otomatis dan skenario 3 |
| Catatan ganda | Dua CPPT pasien yang sama menjadi satu kasus | Uji otomatis |
| Tanpa internet | Semua layar terbuka. Peta memakai batas kabupaten | Obsidian dengan jaringan dimatikan |
| Lokasi tidak tersedia atau ditolak | Jam tetap tercatat dan lokasinya kosong | Obsidian |
| Terang dan gelap | Tidak ada tulisan di bawah batas kontras | Pemeriksa bawaan di 80 layar |

## Layar, tombol, dan berkas

| Yang diperiksa | Jumlah | Galat |
|---|---:|---:|
| Layar Internsip dibuka satu per satu | 80 | 0 |
| Tombol ditekan satu per satu | 1.190 | 0 |
| Berkas dibuat dan dibuka lagi: Word, Excel, PowerPoint, PDF, CSV, ICS, PNG, JSON, dan Markdown | 91 | 0 |
| Uji otomatis `npm run test:internsip` | 35 | 0 |
| Rumus statistik dibandingkan dengan SciPy | selisih paling besar 4 × 10⁻¹¹ | 0 |

Ukuran layar yang diperiksa: 360×800, 412×915, 768×1024, 1024×768, 1366×768, dan 1920×1080. Isinya tidak ada yang melewati tepi layar.

## Data pribadi

- Nama pasien, nomor rekam medis, NIK, alamat, telepon, dan foto tidak ikut ke logbook. Pasien ditulis dengan kode tetap.
- Bila nama pasien yang tersimpan di MedPro diketik di kolom bebas, penyimpanannya ditahan sampai diperbaiki.
- Tidak ada pengiriman ke sistem pemerintah.

## Yang belum dibuktikan

- HP, tablet, Windows, macOS, dan iPhone yang sebenarnya.
- Kesesuaian dengan kebiasaan di wahana tertentu.
- Kerja kelompok pada dua perangkat sungguhan. Yang diuji adalah dua salinan data di satu komputer.
