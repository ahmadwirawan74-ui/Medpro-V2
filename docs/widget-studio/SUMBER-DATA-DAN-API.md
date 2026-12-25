# Sumber data dan API (10.0.0)

Semua alamat di bawah diambil dari dokumentasi resmi tiap layanan. Pengujian di bangku uji memakai **jawaban tiruan** dengan bentuk yang sama, karena lingkungan uji tidak punya akses ke layanan ini. Bentuk jawaban asli perlu dicek sekali di perangkat Anda.

## Layanan daring

| Layanan | Dipakai untuk | Alamat | Yang dikirim | Diminta ulang paling cepat |
|---|---|---|---|---|
| Open-Meteo, prakiraan | Cuaca, UV, suhu terasa, langit | `api.open-meteo.com/v1/forecast` | Koordinat dibulatkan 2 desimal (sekitar 1 km) | 30 menit |
| Open-Meteo, udara | Kualitas udara (model CAMS) | `air-quality-api.open-meteo.com/v1/air-quality` | Koordinat yang sama | 60 menit |
| Open-Meteo, pencarian tempat | Ganti kota | `geocoding-api.open-meteo.com/v1/search` | Nama kota yang Anda ketik | 1 hari untuk kata yang sama |
| BMKG, gempa | Siaga bencana, GeoPulse | `www.bmkg.go.id/publik/gempa/m5` dan `/dirasakan` | Tidak ada | 15 menit |
| BMKG, peringatan dini cuaca | Atmosphere, Siaga, GeoPulse | `www.bmkg.go.id/alerts/nowcast/id` | Tidak ada | 10 menit |
| RainViewer | Radar hujan | `api.rainviewer.com/public/weather-maps.json` dan ubin gambarnya | Nomor ubin peta | 10 menit |
| Europe PMC | Jurnal kedokteran | `www.ebi.ac.uk/europepmc/webservices/rest/search` | Topik yang Anda pilih | 6 jam |
| Bank Dunia | Health Globe, pembaruan opsional | `api.worldbank.org/v2/country/all/indicator/…` | Kode indikator | 1 hari |

Beberapa widget yang membutuhkan data sama hanya membuat satu permintaan. Setelah gagal, percobaan berikutnya diberi jeda 2 menit yang terus melipat sampai 30 menit.

**Tidak pernah dikirim:** nama, catatan, tugas, jadwal, atau hasil pasien. Tidak ada layanan AI yang dipakai.

## Yang terlihat di widget

| Tanda | Arti |
|---|---|
| Titik hijau dan jam | Data baru |
| Titik kuning, "luring" | Tidak bisa menghubungi layanan, memakai data terakhir |
| Titik kuning, "lama" | Data sudah melewati umur wajarnya |
| Titik merah, "gagal" | Layanan tidak menjawab dan belum ada data tersimpan |
| Titik abu-abu | Dihitung di perangkat |

Ketuk tanda itu untuk melihat nama sumber, jenis datanya (aktual, prakiraan, historis, atau hasil model), waktu pembaruan, dan tautan ke sumbernya.

## Syarat pemakaian yang perlu Anda perhatikan

1. **Open-Meteo gratis hanya untuk pemakaian nonkomersial.** [Syaratnya](https://open-meteo.com/en/terms) menganggap aplikasi yang punya langganan atau iklan sebagai komersial, dan tidak membahas akun verifikasi atau paket gratis. Semua paket MedPro gratis dan dipakai untuk memantau pengguna. Bila kelak ada paket yang dipungut bayaran, gunakan langganan Open-Meteo. Kuncinya diisi di **Pengaturan Beranda › Data daring**, disimpan di perangkat itu saja, dan tidak ikut tersinkron. Batas versi gratis: 600 permintaan per menit, 5.000 per jam, dan 10.000 per hari.
2. **RainViewer hanya untuk pemakaian pribadi, pendidikan, dan komunitas kecil** ([syarat](https://www.rainviewer.com/api.html)), zoom paling besar 7. Namanya harus tampil. Bila kelak ada paket berbayar, matikan widget Radar hujan atau minta izin RainViewer.
3. **BMKG mewajibkan namanya disebut.** Nama itu tampil di widget dan jangan dihapus. [Ketentuan umum situsnya](https://www.bmkg.go.id/ketentuan-penggunaan), diperbarui 11 Desember 2026, juga meminta **izin tertulis** sebelum datanya dipasang di aplikasi pihak ketiga, tanpa mengecualikan yang gratis. Akses otomatis ke Data Terbuka yang dipakai MedPro diatur terpisah, tetapi halaman itu tidak menjelaskan apakah izin tetap diperlukan. Tanyakan ke cc196@bmkg.go.id. Logo BMKG belum dipasang.
4. Data Open-Meteo dan Bank Dunia berlisensi CC BY 4.0. Atribusinya sudah tampil.

## Data yang sudah ada di dalam plugin

| Data | Asal | Lisensi |
|---|---|---|
| Sepuluh indikator untuk 241 negara dan wilayah, 2000 sampai 2025. Tidak semua wilayah punya data | World Development Indicators, Bank Dunia | CC BY 4.0 |
| Bentuk negara | Natural Earth 1:110m lewat `world-atlas` 2.0.2 | Domain publik; paketnya ISC |
| Provinsi dan data kesehatan Indonesia | Sama dengan GeoHealth 9.x, lihat `assets/geo/SUMBER-DATA.md` | Menurut sumber |
| Garis provinsi pada radar | Data provinsi yang sama | Menurut sumber |

## Dihitung di perangkat

- Posisi matahari dan bulan, terbit, terbenam, fase bulan.
- Waktu salat: Subuh 20° dan Isya 18° di bawah ufuk, Asar menurut pilihan Anda, ihtiyat 2 menit. Arah kiblat dengan lingkaran besar.
- Indeks panas dengan rumus NWS.
- Sisa kafein dengan waktu paruh yang bisa Anda ubah, bawaan 5 jam.

Lokasi bawaan adalah Makassar. MedPro meminta izin lokasi hanya saat Anda menekan **Pakai lokasi perangkat**.

## Yang disimpan di perangkat

| Isi | Tempat | Masa simpan |
|---|---|---|
| Susunan, pilihan, catatan kebugaran, alur kasus | `data.json` plugin | Sampai Anda hapus |
| Data daring terakhir | Penyimpanan lokal Obsidian di perangkat itu | Diganti data baru |
| Salinan draf CPPT dan catatan klinis yang baru diubah | Penyimpanan lokal Obsidian di perangkat itu | 30 hari, paling besar sekitar 1,2 MB |

Salinan pada baris terakhir dipakai untuk memulihkan tulisan bila berkas data tertimpa sinkronisasi. Isinya data pasien dan **tidak terenkripsi**, sama seperti `data.json`. Menghapus pasien ikut menghapusnya.
