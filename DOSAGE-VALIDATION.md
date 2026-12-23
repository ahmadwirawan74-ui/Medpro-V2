# Validasi hitungan dosis

- Rumus ada di `src/resep/hitung.ts`, terpisah dari tampilan. 92 uji hitungan lulus.
- Setiap obat dan sediaan dijalankan lewat mesin resep untuk dewasa, anak, dan pasien tanpa data. Tidak ada hasil NaN atau tak terhingga.
- Per kali, per hari, per kg per kali, dan per kg per hari dibedakan di kalkulator beserta langkahnya.
- "3 kali sehari" dan "tiap 8 jam" disimpan sebagai dua hal berbeda.
- Angka negatif ditolak. Dugaan salah koma (sekitar 10 kali lipat) diberi tanda merah.

Perbaikan: supositoria dulu dapat dihitung menjadi ¾ atau 1¼. Sekarang hanya utuh atau setengah, dan setengah selalu disertai peringatan.

Yang diuji adalah hitungannya terhadap data MedPro. Kebenaran angka rujukan di database belum ditinjau klinisi.
