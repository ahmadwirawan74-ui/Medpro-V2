# Memasang MedPro 10.0.1

## Laptop

1. Cadangkan vault, termasuk `.obsidian/plugins/medpro-all-in-one/data.json`.
2. Tutup Obsidian atau matikan MedPro di **Setelan › Plugin komunitas**.
3. Ekstrak `medpro-plugin-siap-pasang-v10.0.1.zip`. Salin isi folder `medpro-all-in-one` ke `.obsidian/plugins/medpro-all-in-one/` dan ganti berkas lama. **Jangan menghapus `data.json`.**
4. Nyalakan MedPro lagi.
5. Bila datanya dari versi 9 atau sebelumnya, muncul strip di atas Beranda. Tekan **Rincian** untuk melihat jumlah data sebelum dan sesudah, lalu **Setujui**.

Tidak cocok dengan Beranda baru? Pilih **Beranda klasik** di strip itu atau di Pengaturan Beranda.

## Android dan iPhone

Cara termudah adalah BRAT: tambahkan `ahmadwirawan74-ui/Medpro-V2`, lalu periksa pembaruan setelah rilis 10.0.1 terbit. Sesudah terpasang, MedPro mengunduh dua paket gambar (11 MB) satu kali. Sebaiknya memakai Wi-Fi. Tanpa BRAT, salin berkas yang sama ke folder plugin di vault memakai pengelola berkas.

**Obsidian langsung tertutup sesudah memasang 10.0.0?** Berkas utama versi itu terlalu besar untuk HP. Data Anda tidak hilang.

1. Buka folder vault dengan pengelola berkas, lalu masuk ke `.obsidian/plugins/medpro-all-in-one/`. Nyalakan "tampilkan berkas tersembunyi" bila folder `.obsidian` tidak terlihat.
2. Hapus **hanya** `main.js`. Jangan hapus foldernya dan jangan hapus `data.json`; semua data MedPro ada di sana.
3. Buka Obsidian, lalu perbarui MedPro ke 10.0.1 lewat BRAT.

Bila Anda memakai HP dan komputer, perbarui **keduanya** sebelum menulis catatan baru. Versi 9.x tidak mengenal nomor versi catatan yang dipakai sejak 10.0.0 untuk mendeteksi perubahan bersamaan.

Model anatomi HD, pembaca foto, gambar rehab, dan pembaca kerangka video diunduh sekali dari rilis ketika dipakai. Paket itu juga bisa dipasang dari berkas, misalnya `medpro-rehab.bin` lewat **Pustaka › Impor berkas .bin**. ZIP siap pasang sudah memuat paket gambar dasar, jadi tidak perlu mengunduhnya lagi.

## Kembali ke versi lama

Pasang lagi berkas versi lama. Di HP, jangan kembali ke 10.0.0. Data 10.x berada di kunci terpisah, sehingga versi lama mengabaikannya. Catatan, tugas, dan pasien yang ditulis di 10.x tetap terbaca di 9.3.0.
