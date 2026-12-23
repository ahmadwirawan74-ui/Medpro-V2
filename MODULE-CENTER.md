# Pusat modul

Buka **Data & pengaturan › Pusat modul**.

- **Modul**: sakelar untuk menyembunyikan modul dari menu. Datanya tetap ada dan halamannya tetap dapat dibuka lewat pencarian.
- **Paket aset**: lima paket bawaan opsional (tiga model anatomi, pembaca foto, pustaka rehab) dan paket dari berkas Anda.
- **Penyimpanan**: ukuran kode, paket, dan data menurut jenisnya.
- **Luring dan lisensi**: yang memerlukan internet, pemeriksaan rilis, dan lisensi aset.

## Membuat paket sendiri

Berkas `.zip` berisi `paket.json` dan media.

```json
{ "id": "bunyi-jantung-saya", "nama": "Bunyi jantung", "versi": "1.0.0", "jenis": "auskultasi",
  "lisensi": "CC BY 4.0", "sumber": "Nama pembuat atau tautan",
  "berkas": [{ "f": "s3-gallop.mp3", "t": "S3 gallop", "sha256": "…" }] }
```

Yang diperiksa sebelum disimpan: jenis berkas (PNG, JPG, WebP, MP3, OGG, WAV, M4A, JSON, TXT, MD), isi sesuai jenisnya, sidik SHA-256, nama dan jalur, lisensi, sumber, dan ukuran. JavaScript, HTML, dan SVG ditolak. Menghapus paket tidak menghapus progres.

MedPro belum menyediakan paket tambahan untuk diunduh selain lima paket bawaan, jadi tidak ada tombol unduh untuk itu.
