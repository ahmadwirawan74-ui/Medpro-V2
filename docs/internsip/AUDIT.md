# Audit sebelum modul Internsip dibuat

Yang diaudit: MedPro 10.0.1, 25 Desember 2026.

## Yang sudah ada

| Kebutuhan | Modul di 10.0.1 | Keputusan |
|---|---|---|
| Dasbor internsip | **Internsip (PIDI)**: portofolio kasus A sampai F, UKM, mini project, laporan kinerja | Diganti modul baru. Datanya dipakai lagi |
| Logbook | **Logbook** dan pembaruannya di 9.0: kasus, tindakan, rekap stase, PDF | Tetap satu logbook. Internsip hanya menambah isian |
| Pasien | **Rekam pasien terpadu**, IGD, Poli, Rawat dan CPPT | Dipakai. Internsip tidak punya data pasien sendiri |
| IGD | Papan, triase, ABCDE, timer, bundel | Dipakai. Internsip menampilkan tahapnya dan menawarkan draf logbook |
| Bed dan visite | **Papan bed**, **Mode ronde** | Dipakai, ditambah persiapan visite |
| Konsul dan operan | **Konsul DPJP**, **Serah terima** | Dipakai, ditambah riwayat dan tindak lanjut konsul |
| Hasil lab | Hasil susulan di alur kasus 10.0 | Dipakai sebagai pelacak hasil tertunda |
| Kalender | **Kalender**, penyusun jadwal kelompok 9.1 | Dipakai. Internsip menambah aturan jam kerja, izin, dan ekspor Excel |
| Puskesmas | Posyandu, MTBS, KIA, gizi, epidemiologi, PPI, keluarga dan UKS | Dipakai lewat tautan |
| Peta | **GeoHealth** dengan MapLibre | Mesin petanya dipakai untuk wilayah kerja |
| Dokumen | Pembuat PDF, Word, Excel, dan PowerPoint | Dipakai |
| Beranda | **Widget Studio** | Dua belas widget didaftarkan ke galerinya |
| Belajar | Materi penyakit, flashcard, kuis | Dipakai dari kasus yang tercatat |

## Yang diperbaiki

- Logbook lama tidak bisa menandai peran, supervisi, dan status verifikasi.
- Rencana UKM hanya berupa daftar tanpa hasil kegiatan.
- Mini project berhenti di penilaian USG.
- Jadwal kelompok belum memeriksa batas jam kerja.

## Yang belum ada

Profil wahana, orientasi, dokumen, denah, letak alat darurat, formularium RS, pustaka SOP, laporan kasus, studio mini project, penyuluhan, kuesioner, statistik, kunjungan rumah dengan genogram, target, kompetensi, EPA, verifikasi, keuangan, portofolio, dan arsip.

## Risiko duplikasi dan cara menghindarinya

| Risiko | Penanganan |
|---|---|
| Dua logbook | Catatan internsip disimpan di logbook yang sama, dengan bidang tambahan yang boleh kosong |
| Dua data pasien | Internsip hanya membaca rekam pasien. Di layar bersama yang tampil kode, bukan nama |
| Dua kalender | Kehadiran dan dinas dibaca dari Kalender. Kegiatan baru ditulis ke sana |
| Dua peta | Memakai MapLibre yang sudah ada |
| Dua kalkulator atau materi | Semuanya tautan |

## Penyimpanan

Catatan internsip ada di `data.json`, kunci `med.x.internsip`: profil, wahana, stase, target, kehadiran, umpan balik, refleksi, dokumen, kontak, keuangan, kesejahteraan, tim, museum, dan daftar per bagian. Setiap butir punya ID tetap, sehingga sinkron dua perangkat menggabungkannya satu per satu.

Berkas dokumen yang Anda lampirkan disimpan sebagai berkas vault. `data.json` hanya menyimpan letaknya.
