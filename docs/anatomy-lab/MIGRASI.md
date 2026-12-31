# Pemindahan data anatomi dari versi lama

Pemindahan berjalan sendiri saat Anatomy Lab pertama kali dibuka. Aslinya tidak dihapus.

| Data lama | Tempat lama | Tempat baru |
|---|---|---|
| Percobaan, jumlah benar, dan jadwal ulangan per struktur | Penyimpanan perangkat (sejak 5.8) | `med.x.anatomi.k` |
| Struktur yang pernah dibuka | `anatSeen` di pengaturan | `med.x.anatomi.buka` |
| Skor terbaik | `anatBest` di pengaturan | `med.x.anatomi.pb` |
| Tampilan tersimpan, pin, sesi, dan slide | Tempat semula | Tetap di tempat semula dan terbaca |

Aturannya:

- Setiap catatan hanya dipindahkan satu kali. Tanda `pindah` mencegah pengulangan.
- Bila struktur yang sama sudah punya catatan baru, catatan baru yang dipakai.
- Catatan lama yang banyak benarnya tidak langsung menjadi "dikuasai". Penguasaan memerlukan beberapa hari berbeda, dan data itu tidak tercatat di versi lama.

Tautan `obsidian://medpro-anat`, blok kode `medpro-anat`, dan tautan dari materi penyakit tetap bekerja. ID strukturnya adalah nama asli Z-Anatomy, sama seperti sebelumnya.

## Kembali ke 10.0.1

Catatan baru ada di kunci yang tidak dibaca 10.0.1, jadi tidak mengganggunya. Yang perlu diunduh lagi hanya `anat3d.bin` milik 10.0.1.
