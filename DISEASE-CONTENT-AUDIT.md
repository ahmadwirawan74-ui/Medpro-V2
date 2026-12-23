# Audit materi penyakit

815 penyakit, tidak bertambah. Materi tersusun dari tiga lapisan: materi dasar, lapisan pendalaman (`dz-plus-*.ts`), dan uraian bab (`dz51/`).

Laporan pertama hanya membaca lapisan dasar, sehingga laboratorium tertulis ada pada 105 penyakit. Setelah lapisan pendalaman dihitung, angkanya 798. Laporan ini memakai cara hitung yang benar.

- Celah nyata sebelum 9.1: 10 penyakit tanpa lapisan pendalaman dan 8 penyakit dengan bagian kosong. Semuanya sudah diisi.
- 9 penyakit tingkat 4 belum punya jadwal kontrol. Sekarang semua 171 punya.
- 155 penyakit tidak punya tautan obat. 17 di antaranya kini tertaut. Sisanya kebanyakan ditangani dengan tindakan, atau obatnya tidak ada di database.
- Tautan otomatis tidak dipakai. Pada botulisme, misalnya, klindamisin disebut justru untuk dihindari.
- Setelah itu tersisa 561 penyakit tanpa jadwal kontrol, 599 tanpa pencegahan, dan 737 tanpa catatan kelompok khusus. Dua yang pertama kini penuh, yang ketiga tersisa 29. Uji otomatis memeriksa bahwa tidak ada dua penyakit dengan isi baru yang sama persis.
