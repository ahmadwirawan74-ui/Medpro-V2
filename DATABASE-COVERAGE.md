# Cakupan data

Database utama tidak diubah di 9.0: 815 penyakit, database obat, resep, anatomi, dan ICD-10 sama dengan 8.0.0. Isi tambahan berada di `src/f9/data/` agar bisa ditinjau terpisah.

| Bank data | Jumlah | Berkas |
|---|---|---|
| Skenario pasien virtual | 22 | `virtual.ts` |
| Misi escape room | 10 | `misi.ts` |
| Instrumen medis | 69 | `alat.ts` |
| Keluhan pada asisten anamnesis | 20 | `anamnesis.ts` |
| Peta mekanisme penyakit | 24 | `mekanisme.ts` |
| Tonggak sejarah | 60 | `sejarah.ts` |
| Perbandingan pedoman | 9 | `sejarah.ts` |
| Topik ujian lisan tambahan | 27 | `lisan.ts` |
| Skenario bencana | 8 | `bencana-inti.ts` |
| Program layanan primer | 20 | `puskesmas.ts` |
| Tulang pada atlas fraktur | 11 | `fraktur.ts` |
| Rujukan | 78 | `src/f9/rujuk.ts` |

## Yang sengaja tidak tersedia

- Pola resistansi antibiotik lokal. Pengguna dapat mengisi antibiogram fasilitasnya sendiri.
- Catatan inklusi dan eksklusi ICD-10 dari WHO, karena lisensinya tidak mengizinkan penyertaan bebas.
- Probabilitas penyakit. Papan diagnosis hanya menunjukkan kecocokan dengan materi.
