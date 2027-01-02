# Memasang MedPro 12.3.0

## Lewat BRAT (komputer dan HP)

1. Pasang plugin **BRAT** dari plugin komunitas Obsidian.
2. Di BRAT, tambahkan `ahmadwirawan74-ui/Medpro-V2`.
3. Nyalakan **MedPro All In One** di **Setelan › Plugin komunitas**, lalu masuk dengan akun dari admin.

BRAT memasang tiga berkas berukuran 15 MB. Setelah itu MedPro mengunduh gambar dasar (4,8 MB) satu kali. Sebaiknya memakai Wi-Fi.

Yang lain diunduh saat pertama dipakai, dan ukurannya ditampilkan lebih dulu:

| Paket | Ukuran |
|---|---:|
| Model anatomi | 5,2 MB |
| Model anatomi HD (pilihan) | 12,9 MB |
| Model perempuan, ringan atau HD (pilihan) | 5,8 atau 13,9 MB |
| Gambar dan gerak latihan | 8,4 MB |
| Pembaca foto hasil lab | 4,4 MB |
| Pembaca gerak dari kamera | 12,9 MB |
| Citra inti: foto toraks, CT kepala, USG paru | 5,0 MB |
| CT dan MRI lanjutan | 5,7 MB |
| Pengenal alat dari foto | 3,6 MB |

Paket juga bisa dipasang dari berkas, tanpa internet. Untuk paket citra: **Radiologi › Paket citra › Dari berkas**. Tanpa paket pun, 46 kasus sudah bisa dilatih.

## Dari ZIP

1. Cadangkan vault, termasuk `.obsidian/plugins/medpro-all-in-one/data.json`.
2. Tutup Obsidian, atau matikan MedPro di **Setelan › Plugin komunitas**.
3. Ekstrak `medpro-siap-pasang-materi-tahap-2.zip`. Salin isi folder `medpro-all-in-one` ke `.obsidian/plugins/medpro-all-in-one/` dan ganti berkas lama. **Jangan menghapus `data.json`.**
4. Nyalakan MedPro lagi.

ZIP ini sudah memuat gambar dasar dan model anatomi ringan.

## Memperbarui dari versi lama

- Data lama disalin otomatis sebelum diubah. Di atas Beranda muncul pita hasil pemeriksaannya. Tekan **Rincian**, lalu **Setujui**.
- Bila Anda memakai HP dan komputer, perbarui keduanya sebelum menulis catatan baru.
- `anat3d.bin` dari 10.0.1 tetap terbaca. MedPro menawarkan model barunya saat halaman Anatomi dibuka.
- Menu berubah menjadi tujuh kelompok. Letak lama setiap fitur ada di **Semua fitur**.

**Obsidian di HP langsung tertutup sesudah memasang 10.0.0?** Berkas utama versi itu terlalu besar untuk HP. Data Anda tidak hilang. Hapus **hanya** `main.js` di `.obsidian/plugins/medpro-all-in-one/`, buka Obsidian, lalu perbarui lewat BRAT.

## Mengimpor citra sendiri

1. Buka **Radiologi › Paket citra › Impor citra sendiri**. Yang diterima: PNG, JPG, WebP, BMP, seri DICOM, NIfTI (`.nii`, `.nii.gz`), MetaImage (`.mha`), atau ZIP berisi berkas itu.
2. Periksa pratinjaunya, lalu pilih label tiap folder atau volume. Untuk volume, mask yang kisinya sama ditawarkan otomatis.
3. Tekan **Impor**. Berkas yang ditolak disebut satu per satu beserta sebabnya.

Pastikan citranya bebas identitas dan Anda berhak memakainya. Semuanya tinggal di perangkat Anda. Menghapusnya tidak menghapus riwayat latihan.

## Kembali ke versi lama

Pasang lagi berkas 11.0.0. Datanya tetap terbaca di sana, dan kemajuan Radiologi serta Alat Medis tetap tersimpan sampai Anda kembali ke 12.0.0. Untuk mengembalikan isi data ke keadaan sebelum diperbarui, buka **Sinkron & cadangan**, lalu **Data sebelum pembaruan**. Di HP, jangan kembali ke 10.0.0.
