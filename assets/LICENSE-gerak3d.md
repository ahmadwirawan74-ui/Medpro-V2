# Lisensi `gerak3d.bin` (salinannya ada di `medpro-dasar.bin` sejak 10.0.1)

Berkas ini berisi model manusia 3D, 728 animasi latihan, dan alat latihannya. Semuanya diambil apa adanya dari dua repositori GitHub milik Agrim, lisensi **MIT** (© 2026 Agrim, teks lengkap: `licenses/LICENSE-3d-human-exercise-model-MIT.txt`):

- 3D Human Exercise Model: https://github.com/agrim/3d-human-exercise-model
- Exercise Markup Language (EML): https://github.com/agrim/exercise-markup-language

Kredit yang diminta sumbernya:

- Permukaan tubuh, mata, titik bantu sendi, dan bobot kulit awal berasal dari **MPFB / MakeHuman Community**, mesh dasar oleh Data Collection AB, Joel Palmius, dan Jonas Hauquier, **CC0 1.0** (https://github.com/makehumancommunity/mpfb2).
- Nama dan nomor latihan dicocokkan dengan **MoveKit Exercise Database**, **CC BY 4.0** ("Exercise data by MoveKit, licensed under CC BY 4.0", https://github.com/movekit-dev/exercise-database).

## Perubahan oleh MedPro

Hanya pengemasan: verteks disimpan sebagai bilangan 16-bit, kunci waktu dan rotasi dikuantisasi, lalu dikompresi (`tools/rehab/pack_gerak.py`). Bentuk tubuh, warna, wajah, dan gerakan tidak diubah. Warna otot yang bekerja mengikuti kelompok otot bawaan model; pada 47 animasi daftar otot sumbernya keliru dan dibetulkan saat ditampilkan (`OTOT_BETUL` di `src/rehab/gerak/paket.ts`), tanpa mengubah isi paket.

## Gerakan yang disusun MedPro

Latihan yang tidak ada di repositori mana pun yang diperiksa (misalnya heel slide, wall slide jari, latihan duduk, dan transfer) memakai tubuh yang sama, sedangkan urutan posenya ditulis di `src/rehab/gerak/klinis.ts`, `klinis2.ts`, `klinis3.ts`, dan `harian.ts`. Di aplikasi, latihan ini diberi keterangan bahwa geraknya disusun MedPro dan belum ditinjau klinisi.

# Lisensi `medpro-pose.bin` (paket opsional)

Mesin deteksi pose **MediaPipe Pose** (`@mediapipe/pose` 0.5.1675469404, © Google LLC), lisensi **Apache 2.0** (`licenses/LICENSE-mediapipe-pose-Apache-2.0.txt`). Dibuat dengan `scripts/pack-pose.mjs` dari paket npm resmi: delapan berkas aslinya dikompresi tanpa diubah.

Saat dimuat, MedPro mematikan pemeriksaan Node.js di dua berkas `.js` (fungsi `tanpaNode` di `src/rehab/studio/pose9.ts`) karena Obsidian desktop menyediakan `process`, dan tanpa itu mesinnya mencari berkas lewat sistem berkas. Isi paket di penyimpanan tetap asli.

Semua perhitungan berjalan di perangkat. Tidak ada foto atau video yang dikirim keluar.
