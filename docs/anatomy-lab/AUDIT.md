# Audit modul anatomi sebelum Anatomy Lab

Yang diaudit: MedPro 10.0.1, 25 Desember 2026. Dibaca dari kode dan diukur dari berkas model, bukan dari ingatan.

Audit yang lebih lama ada di `docs/arsip/ANATOMY-AUDIT-sampai-7.3.md`.

| No | Yang diperiksa | Keadaan di 10.0.1 | Keputusan di 11.0.0 |
|---:|---|---|---|
| 1 | Berkas | 60 berkas: 27 mode atlas (`src/anat3`), 13 berkas keterangan struktur (`src/aid`), penampil, penyimpanan, nama, dan materi (`src/anat*.ts`), 6 berkas gaya | Dipertahankan. Rumah barunya `src/anatomi` (29 modul) |
| 2 | Penampil | three.js 0.185.1, satu jaring per lapisan, struktur dipilih lewat gambar nomor di GPU | Dipertahankan dan diperbaiki. Mesin baru dari nol tidak diperlukan |
| 3 | Sumber model | Z-Anatomy, turunan BodyParts3D. Model perempuan digabung dengan HRA "united female" | Dipertahankan. Tidak ditemukan sumber lain yang lebih lengkap dan lisensinya jelas |
| 4 | Format | ZA3D v2: letak 16 bit, warna per titik, indeks, dimampatkan dengan zlib | Diganti v4 (lihat `ARSITEKTUR.md`). Berkas v2 tetap terbaca |
| 5 | Jumlah struktur | 3.169 bentuk pada model laki-laki, 3.216 pada perempuan. 1.865 nama setelah kanan dan kiri digabung | Tidak berkurang |
| 6 | Ketepatan nama | Nama Latin dari Z-Anatomy, belum pernah dicocokkan | Dicocokkan: 1.728 dari 1.865 nama punya nomor Terminologia Anatomica 2 |
| 7 | Koordinat | Meter, sumbu Y ke atas, sisi kiri pasien di X positif. Nama kanan dan kiri tertukar pada enam bentuk (ligamen lateral rahang, bulu mata, ligamen bundar rahim) dan ditukar kembali saat dimuat | Sisi diperiksa otomatis pada keempat paket. Tidak ada yang tertukar |
| 8 | Pencarian | Nama Latin, Inggris, dan Indonesia. 518 dari 1.816 struktur tidak pernah muncul karena namanya sama dengan struktur lain | Ditulis ulang. Semua struktur bernama ditemukan, ditambah 780 penanda tulang, kelompok otot, topik materi, dan keterangan bila yang dicari belum ada di model |
| 9 | Latihan | Kuis tunjuk, kuis nama, spot test, origo dan insersio, penampang, kasus | Tiga yang pertama digantikan dua belas mode baru. Tiga lainnya dipertahankan |
| 10 | Penyimpanan | Sebagian di `data.json`, sebagian di penyimpanan perangkat sehingga tidak ikut sinkron | Disatukan di `data.json` |
| 11 | Penanda | Pin dan tampilan tersimpan | Dipertahankan, ditambah favorit |
| 12 | Catatan pengguna | Hanya lewat pin | Ditambah catatan per struktur |
| 13 | Kemajuan | Jumlah percobaan, jumlah benar, dan jadwal ulangan per struktur, hanya di perangkat itu | Enam tingkat berdasarkan akurasi, hari yang berbeda, dan daya ingat |
| 14 | Flashcard | Ada tombol membuat kartu | Dipertahankan. Yang salah saat latihan bisa langsung dijadikan kartu di dek yang sama |
| 15 | Penyakit | Tautan dua arah lewat topik, menjangkau 424 dari 1.728 struktur | Dipertahankan, ditambah tautan yang dihitung dari isi materi: 180 struktur dengan 425 tautan penyakit |
| 16 | Pemeriksaan fisik | Tautan dari materi PF ke atlas | Dipertahankan, ditambah tautan balik dari kartu struktur, termasuk 143 yang dihitung dari isi materi |
| 17 | Beranda | Satu widget organ 3D | Ditambah lima widget pilihan |
| 18 | Memori | Bayangan celah dihitung di perangkat pada setiap sesi, beberapa detik per lapisan | Dihitung sekali saat model dibuat |
| 19 | Android | Kepala halaman dan alat memakan sekitar 40% layar | Panggung penuh dengan lembar bawah |
| 20 | Kinerja | Otot tampak bergerigi pada peralihan ke tendo karena warnanya menempel pada segitiga | Kadar tendo disimpan per titik |
| 21 | Ketergantungan luar | Gambar klinis dari Wikimedia Commons, diambil saat diminta | Dipertahankan. Tanpa internet halamannya tetap bekerja |
| 22 | Gaya | Enam berkas CSS anatomi, sebagian dengan warna tetap | Gaya baru memakai token MedPro dan hanya berlaku di dalam `.mp-al` |
| 23 | Duplikasi | Kuis tunjuk, kuis nama, spot test, dan peta penguasaan akan bertumpang tindih dengan mode baru | Digabungkan. Alamat lamanya diarahkan ke penggantinya |

## Repositori yang diteliti

| Repositori | Lisensi | Hasil |
|---|---|---|
| [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) | CC BY-SA 4.0 | Dipakai: model, 780 penanda, dan 370 daerah perlekatan otot |
| [three.js](https://github.com/mrdoob/three.js) | MIT | Dipakai |
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | MIT | Tidak dipakai. Format sendiri lebih kecil, karena menyimpan arah serat otot dan kadar tendo per titik yang tidak ada padanannya di glTF |
| [Open3DViewer](https://github.com/djansma/open3dviewer) | GPL 3.0 | Dipelajari cara kerjanya. Tidak ada kode yang diambil |
| [Anatomy Viewer](https://github.com/SustainHawaii/anatomy-viewer) | CC BY-SA 4.0 | Dipelajari cara kerjanya. Tidak ada kode atau model yang diambil |

## Yang dihapus

Hanya `src/anat3/info.ts`, penampil kartu lama yang sudah diganti kartu struktur baru. Empat mode lama (kuis tunjuk, kuis nama, spot test, peta penguasaan) diarahkan ke penggantinya, dan 58 mode lain tetap ada di tempat barunya.
