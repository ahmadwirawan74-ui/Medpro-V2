# Satu kasus, satu alur (10.0.0)

Berkas 150 usulan tidak menandai pilihan apa pun. Karena itu 10.0.0 mengerjakan sepuluh prioritas yang ditulis berkas itu sendiri (MP-001 sampai MP-010) ditambah empat prasyaratnya (MP-131, MP-132, MP-133, MP-150). **136 usulan lainnya belum dikerjakan.**

Letaknya mengikuti petunjuk di berkas: satu panel ringkas di rekam pasien, satu tindakan untuk melanjutkan, dan satu daftar tindak lanjut. Tidak ada menu baru.

## Membuka

- **Pasien aktif** atau **CPPT**: panel **Alur kasus** di atas tab pasien.
- **Beranda**: MedPro Today, Shift Companion, Hasil tertunda.
- Halaman **Sinkron PC & HP** (cari dengan Ctrl+K): beda versi, pindah perangkat, dan uji pembaruan.

## Isinya

| Kode | Nama | Yang bisa dilakukan |
|---|---|---|
| MP-001 | Kembali setelah interupsi | Tiap pasien punya draf CPPT sendiri. Berpindah pasien tidak menimpa draf. Saat kembali, isi, posisi kursor, dan pertanyaan yang belum terjawab pulih |
| MP-002 | Apa yang berubah? | Bandingkan dengan terakhir dibuka, catatan sebelumnya, operan, atau waktu pilihan Anda. Data baru, perubahan, dan **yang belum diukur ulang** dipisahkan |
| MP-003 | Dampak koreksi data | Koreksi wajib beralasan. Hitungan dan dokumen yang memakai angka lama didaftar satu per satu. Tidak ada yang dihitung ulang sendiri |
| MP-004 | Satu fakta, empat dokumen | CPPT, SBAR, surat rujukan, dan edukasi disusun dari temuan yang Anda centang. Penilaian dan rencana selalu diisi dokter |
| MP-005 | Telusuri setiap angka | Ketuk angka untuk melihat sumber, waktu diukur, waktu tersedia, pencatat, versi, dan pemakainya |
| MP-006 | Pemeriksa konflik catatan | Alergi, sisi tubuh, dan status obat yang bertentangan disandingkan. Dokter yang memutuskan, sumbernya tidak diubah |
| MP-007 | Hasil susulan sampai tuntas | Diminta, terkirim, hasil, ditinjau, ditindaklanjuti, tuntas. Langkah tidak bisa dilompati. Koreksi laboratorium membukanya lagi |
| MP-008 | Putar ulang satu kasus | Geser waktu. Yang belum tersedia saat itu disembunyikan, dan jumlahnya disebutkan |
| MP-009 | Papan keputusan klinis | Mendukung, berlawanan, belum diketahui, rencana, dan alasan. Tiap keputusan disimpan bersama buktinya saat itu |
| MP-010 | Tutup jaga | Draf, hasil, konsultasi, tugas, dan operan yang masih terbuka diperiksa. Tugas pindah hanya setelah penerima mengonfirmasi dengan kode atau dicatat manual |
| MP-131 | Uji pembaruan pada salinan | Pembaruan dijalankan pada salinan data. Jumlah catatan dan tautan dicocokkan sebelum Anda menyetujui |
| MP-132 | Pusat konflik HP dan PC | Catatan yang diubah di dua perangkat tanpa saling melihat disimpan dua-duanya. Anda memilih per bidang |
| MP-133 | Pemeriksaan sebelum pindah perangkat | Daftar yang belum tersedia di perangkat tujuan, lalu pencocokan isi setelah pindah |
| MP-150 | Ruang uji pembaruan | 26 kasus sintetis dibandingkan antara 9.3.0 dan versi terpasang: angka, isi dokumen, dan waktu |

## Yang sengaja tidak dilakukan

- MedPro tidak mengubah dokumen final. Perbaikan dibuat sebagai adendum.
- MedPro tidak menyatakan sebab akibat, tidak menyarankan terapi, dan tidak mengirim data pasien ke luar.
- Bila dua versi bertabrakan, tidak ada yang ditimpa diam-diam.

## Penghalang rilis dari berkas Anda

| Penghalang | Uji | Hasil |
|---|---|---|
| Kebocoran lintas pasien | Hasil pasien A yang datang saat membuka B tetap milik A. Dokumen A tidak memuat data B | Lulus |
| Draf hilang | Pindah pasien, muat ulang plugin, berkas lama dari sinkronisasi, dua perangkat luring | Lulus |
| Dokumen final berubah diam-diam | Segel isi diperiksa setelah koreksi, sinkron, dan penggabungan pasien | Lulus |
| Tugas hilang | Penolakan, penarikan, serah terima manual, dan tutup jaga dengan tugas terbuka | Lulus |

19 uji alur kasus dan 23 uji dua perangkat berjalan lewat `npm run test:alur`. Dua perangkatnya tiruan di komputer uji, dengan kode sinkronisasi yang sebenarnya.

## Batasnya

1. Fakta dibaca dari CPPT, IGD, poli, lab serial, dan identitas. Lembar lain belum ikut.
2. Pemeriksa konflik membaca pola teks. Kalimat yang tidak lazim bisa terlewat, jadi "tidak ada konflik" bukan jaminan.
3. Kode serah terima dibacakan atau diketik antarorang. MedPro tidak mengirim pesan ke penerima.
4. Pada sinkron lewat server tim, dua perangkat yang mengirim pada detik yang sama masih punya celah sangat pendek. Kedua versi tetap tersimpan di perangkat masing-masing.
5. Obsidian sebelum 1.5.7 tidak memberi tahu plugin bila berkas data diganti. Pada versi itu penggabungan terjadi saat plugin dimuat berikutnya.
6. Belum ditinjau klinisi, dan belum dicoba pada dua perangkat asli.
