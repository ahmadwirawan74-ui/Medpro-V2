# RESTORATION-513-WORKFLOW — alur kerja

Alur diuji dengan ketukan sungguhan (posisi tombol diklik di layar, bukan fungsi dipanggil) oleh skrip yang sama di 5.13.0 asli dan di hasil restorasi. Skrip gagal bila tombol tertutup elemen lain atau hasilnya tidak muncul.

| # | Alur | Ketukan 5.13.0 (laptop / HP) | Ketukan sekarang (laptop / HP) |
|---|---|---|---|
| 1 | Beranda → Penyakit → cari “hematoma epidural” → buka | 3 / 3 | 3 / 3 |
| 2 | Detail penyakit → tab Tata laksana | 1 / 1 | 1 / 1 |
| 3 | Detail penyakit → tandai dipelajari | 1 / 1 | 1 / 1 |
| 4 | Detail penyakit → Materi lengkap | 1 / 1 | 1 / 1 |
| 5 | Beranda → Obat → cari warfarin → monografi | 3 / 3 | 3 / 3 |
| 6 | Monografi → Interaksi | 1 / 1 | 1 / 1 |
| 7 | Beranda → Resep → cari diagnosis → resep panduan masuk editor | 3 / 3 | 3 / 3 |
| 8 | Beranda → Pemeriksaan fisik → GCS | 3 / 3 | 3 / 3 |
| 9 | Beranda → Kalkulator klinis → cari skor GRACE | 3 / 3 | 3 / 3 |
| 10 | Pomodoro: mulai lalu jeda | 2 / 2 | 2 / 2 |
| 11 | Studio Flashcard: mulai | 1 / 1 | 1 / 1 |
| 12 | Cari “lab” di menu samping → buka Lab | 2 / 3 | 2 / 3 |
| 13 | Ganti terang/gelap dari menu samping | 1 / 2 | 1 / 2 |
| 14 | Pencarian global: ketik, Enter | 1 / 1 | 1 / 1 |

Semua 14 alur lulus di kedua versi dan kedua ukuran layar. Tidak ada alur yang bertambah ketukannya.

## Urutan tab, menu, dan ubin

Urutan 5.13.0 dibandingkan otomatis di 151 halaman, 4 halaman detail, 12 pusat kerja, dan menu samping. Hasilnya **268 deret, semuanya mempertahankan urutan asli**. Isi baru hanya boleh berada sesudah isi asli. Dalam pemeriksaan ini ditemukan dan diperbaiki:

- “Rehab & olahraga” dan “Alat klinis” semula menyela di tengah menu samping; sekarang di akhir kelompoknya.
- Kelompok baru di Pusat kerja (Peta kesehatan, Pemantauan, Alat klinis) semula di atas; sekarang di bawah kelompok asli.
- Strip “Terkait” di bawah halaman semula mendorong keluar tautan lama; sekarang tautan asli tampil dulu, lalu paling banyak empat halaman baru.

Tab detail penyakit: Materi lengkap, Ringkasan, Patofisiologi, Diagnosis & PF, Tata laksana, Populasi khusus, Resep, Obat, Gambar, Pasien & bagikan, Kuis & kartu, Sumber (asli), lalu Ruang klinis, Alur klinis, Peta pengetahuan, Poin & kasus (tambahan).

## Perbedaan yang disengaja

| Perubahan | Alasan |
|---|---|
| Menghapus data atau mengosongkan resep meminta konfirmasi di dalam aplikasi, bukan kotak bawaan sistem | `window.prompt` tidak didukung Electron. Esc dan “Batal” selalu tersedia |
| Tombol bulat “Lompat ke bagian” di Materi lengkap membuka daftar isi bab | Tombolnya sama; isinya lebih berguna dan menampilkan posisi (mis. 3/14) |
| Peta pikiran di HP terbuka pada ukuran yang terbaca, bukan sekecil layar | Tombol “Pas” menampilkan seluruh peta seperti dulu |
