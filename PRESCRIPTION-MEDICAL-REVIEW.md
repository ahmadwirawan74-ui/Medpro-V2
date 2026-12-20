# Tinjauan konten medis — Resep (MedPro 7.6.0)

**Status: belum ditinjau oleh apoteker/dokter peninjau.** Tidak ada klaim persetujuan klinis.

## Prinsip yang diterapkan
- Dosis, kekuatan sediaan, interaksi, kontraindikasi, dan harga hanya dari database MedPro atau isian pengguna; tidak ada nilai baru yang dikarang.
- Input cepat tidak mengisi dosis/aturan pakai yang tidak ditulis; bagian dari regimen database ditandai agar diperiksa; obat ambigu tidak dipilih otomatis; obat masuk hanya setelah konfirmasi.
- "Tidak ditemukan pada data tersedia" ≠ aman. Pemeriksaan tanpa data pasien ditampilkan "belum dievaluasi". Tidak ada tulisan "Resep 100% aman".
- 3× sehari tidak disamakan dengan tiap 8 jam; jam di garis waktu hanya contoh dan bisa diubah.
- Pecahan tablet selalu diberi peringatan karena data boleh-dibagi belum ada di database.
- Latihan resep memakai pasien fiktif, ditandai MODE LATIHAN — DATA FIKTIF, tidak masuk ke draf, CPPT, atau pasien nyata.

## Data yang masih memerlukan verifikasi / belum tersedia
- Tablet yang boleh dibagi/tidak boleh digerus, modified-release/enteric-coated.
- Stabilitas & kompatibilitas racikan dan IV.
- Tanggal peninjauan per aturan interaksi.
- Harga resmi (saat ini hanya harga yang diisi pengguna).
- Kunci latihan resep anak dan racikan (belum dibuat).
