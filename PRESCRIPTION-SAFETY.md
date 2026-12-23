# Keamanan resep

18 pemeriksaan di `src/resep/aman.ts`: alergi, zat aktif ganda, terapi ganda, interaksi obat, makanan dan herbal, dosis dan maksimum, satuan dan letak koma, sediaan dan rute, frekuensi, durasi, usia, berat badan, kehamilan, menyusui, fungsi ginjal, fungsi hati, kontraindikasi, dan aturan resep.

| Warna | Arti |
|---|---|
| Merah | Masalah penting |
| Kuning | Perlu perhatian |
| Biru | Informasi |
| Hijau | Terpenuhi pada data yang ada |
| Abu | Belum dapat dinilai, beserta data yang kurang |

- Data kosong tidak pernah dianggap aman. Tidak ada skor atau persentase keamanan.
- Lembar bertanda DRAF sampai ditinjau pengguna, dan kembali DRAF bila isinya berubah.
- Kolom tanda tangan dan nomor izin dibiarkan kosong bila belum diisi. Tidak ada pengesahan otomatis.
- Memilih diagnosis tidak membuat resep. Resep panduan dimuat hanya bila ditekan.
- Resep latihan disimpan terpisah, bertanda SIMULASI, dan tidak masuk riwayat atau statistik.
- Templat tidak menyimpan identitas pasien.

Perbaikan: obat tanpa data ginjal atau hati dulu ditulis "tidak ada penyesuaian khusus". Sekarang ditulis bahwa datanya belum ada. Catatan yang hanya berbunyi "tidak perlu diubah" tidak lagi berwarna peringatan.

Perbaikan: resep yang sudah ditinjau lalu diubah sempat masih dianggap ditinjau di Jadwal. Sudah diperbaiki dan diuji.
