# Pemindahan data Internsip lama

Berjalan sekali saat modul Internsip baru pertama dibuka. Data lama hanya dibaca. Isinya tidak dihapus dan tidak diubah, sehingga versi sebelumnya masih bisa membukanya.

| Data lama | Menjadi |
|---|---|
| Nama, nomor STR, pendamping | Profil peserta |
| Nama rumah sakit dan puskesmas | Dua wahana |
| Tanggal mulai dan lama tiap stase | Stase dengan tanggal mulai dan selesai |
| Target kasus per kode | Target pribadi, bertanda "Modul Internsip versi lama" dan belum terverifikasi |
| Judul, daftar masalah, nilai USG, dan catatan mini project | Satu proyek di Studio mini project |
| Rencana UKM | Tetap di tempatnya dan tampil di layar UKM yang baru |
| Logbook | Tetap di logbook yang sama. Tidak ada yang dipindahkan |

Hanya kolom yang masih kosong yang diisi. Bila Anda sudah mengisi profil baru, isi Anda yang dipakai.

Setelah selesai, MedPro menyebutkan apa saja yang dipakai dari data lama.

## Diuji

Pemindahan diuji pada data sintetis versi 9.3.0, 10.0.0, dan 10.0.1, lalu dijalankan dua kali untuk memastikan tidak ada yang ganda. Rinciannya di `docs/11.0.0-MIGRATION.md`.
