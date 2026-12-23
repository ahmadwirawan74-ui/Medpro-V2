# Resep Studio: status

Cabang `resep-studio`, dibuat dari 9.0.0. Versi 9.1.0 atas permintaan pemilik. Belum di-push dan belum dirilis oleh Claude. Diperbarui 23 Desember 2026.

| Bagian | Keadaan | Berkas |
|---|---|---|
| Editor resep, dua desain | Jadi. Klasik dan Studio memakai draf yang sama | `studio.ts`, `kartu.ts`, `pasien.ts` |
| Pencarian obat tahan salah ketik | Jadi. Hasil yang mirip harus dipilih sendiri | `cari.ts` |
| Dosis, spuit, konversi sediaan | Jadi | `hitung.ts`, `dosis.ts`, `dosisvis.ts` |
| Racikan puyer, kapsul, oral cair | Jadi. Data stabilitas tidak ada | `racik.ts` |
| Pusat keamanan | Jadi. 18 pemeriksaan | `aman.ts` |
| Lembar cetak dan PDF | Jadi. 4 gaya, A5, A4, F4, ukuran sendiri | `kertas.ts` |
| Jadwal, informasi pasien | Jadi | `jadwal.ts`, `pio.ts` |
| Templat, latihan | Jadi. 8 kasus, 10 soal cari kesalahan | `templat.ts`, `belajar.ts` |
| Katalog, bandingkan, jaringan interaksi | Ditingkatkan dari yang ada | `medis.ts`, `obat-x.ts`, `obataman.ts` |
| Tautan obat di tata laksana penyakit | Jadi | `taut.ts`, `kilat.ts` |
| Pusat referensi | Jadi | `rujukan.ts` |
| Data label resmi | 50 dari 356 obat | `src/label-fda.ts`, `label.ts` |
| Materi penyakit | 18 penyakit dilengkapi | `src/dz-plus-r.ts` |

Keputusan pemilik, 23 Desember 2026: desain A (Klasik) menjadi bawaan, dan database obat boleh dilengkapi. Studio terbuka bila dipilih sendiri, dan tampilan Klasik punya jalan pintas ke Racikan, Pemeriksaan keamanan, Jadwal minum, Templat, dan Latihan.
