# Aset Alat Medis dan Radiologi

| Berkas | Isi | Sumber | Lisensi | Ukuran | SHA-256 | Pembuat |
|---|---|---|---|---:|---|---|
| `assets/medpro-radiologi.bin` | 78 kasus: foto toraks asli, CT kepala, USG paru | NIH ChestX-ray14; 3D Slicer CT-MR Brain; Born dkk. | Lihat SUMBER-CITRA.md | 5020456 | `411f8b71fd23154dbeed738b93d02d7561b74bbd0323b356d34f5688ced9ab04` | `scripts/radiologi/buat-paket.py` |
| `assets/medpro-radiologi-lanjut.bin` | 6 kasus: CT perut berkontras dan MRI otak | MSD Task03; Lesjak dkk. | CC BY-SA 4.0; CC BY | 5679663 | `d28aacbf6c45eacc429e3ab037d52674fe41301f7ce35dd62846788d074a1805` | `scripts/radiologi/buat-paket.py` |
| `assets/medpro-kamera.bin` | Pengenal gambar umum 1.000 kelas | MobileNetV2, google-coral/test_data | Apache 2.0 | 3568480 | `cca7b109c5a325ff897e717cf4a3bae63f3e45b34df4102b727e8f236b429904` | `scripts/alatmedis/buat-kamera.py` |
| `src/rad/data/mula.bin` | 28 kasus contoh awal | Sama dengan paket citra inti | Lihat SUMBER-CITRA.md | 354025 | `c0807943f0620f0a9e73ef5ebf15c4a5cfbf1ad69345bac2d61e43014bb000c5` | `scripts/radiologi/buat-paket.py` |
| `src/il/data/suara.bin` | 16 rekaman jantung dan paru dari manekin | HLS-CMDS, Torabi dkk. | MIT | 250376 | `0f904d84fc898fd9dec60a2bd5ffe44654e27aed8e01c8e5ea40af6a219e9396` | `scripts/alatmedis/buat-suara.py` |
| `src/il/data/tangan.bin` | Model tangan berkerangka | @webxr-input-profiles/assets 1.0 | MIT | 39320 | `4da3cfc25176af1ec9cd873f46bd768618578388741f0b80473d04ae8669dbfb` | `scripts/alatmedis/buat-tangan.py` |
| `src/il/data/mini.bin` | Potret kecil 114 alat untuk daftar | Dirender dari model MedPro | Karya MedPro | 570495 | `c17fd482732d1a85422bb97f392ff173672b8e5c151f3eb05afb4eff64c9cc29` | `scripts/alatmedis/buat-mini.mjs` |
| `src/il/data/genggam.json` | Pose tangan tiap alat genggam | Dihitung dengan pencarian kinematika | Karya MedPro | 5939 | `cd54071f484a77dc7561f06ccd87b5e044d8c18437cd87c36ff3d17d8ec777ae` | `scripts/alatmedis/cari-pegangan.mjs` |

## Model 3D

- 114 model dibentuk dari rumus di `src/il/model-*.ts`. Tidak ada berkas model yang diunduh atau disalin.
- Semuanya bertanda **Model ilustratif**. Proporsinya mengikuti bentuk umum alat, bukan produk tertentu.
- `npm run test:modul12` memeriksa bahwa tidak ada dua alat dengan geometri yang sama, tidak ada koordinat rusak, dan setiap bagian yang ditanyakan memang ada pada modelnya.
- Struktur dalam hanya ditampilkan pada 21 alat yang bagian dalamnya benar-benar dibuat.

## Yang sengaja tidak dipakai

| Sumber | Alasan |
|---|---|
| 3D-COSI, MedShapeNet | Berkasnya di Zenodo dan server lain yang tidak bisa dijangkau dari lingkungan pembuatan. Tidak ada geometri pengganti yang dinamai seolah-olah berasal dari sana |
| Foto dan gambar produk alat | Izin memakai ulang tidak jelas |
| Kartu Snellen dan pelat Ishihara asli | Dilindungi hak cipta. MedPro memakai peraga yang digambar sendiri dan tidak untuk pemeriksaan |

## Suara

| Jenis | Jumlah | Keterangan di aplikasi |
|---|---:|---|
| Rekaman stetoskop digital dari manekin klinis | 16 | Rekaman manekin |
| Dibuat oleh aplikasi: mekanisme alat, alarm, bunyi Korotkoff | 19 | Suara buatan |

Tidak ada suara sintetis yang disebut rekaman klinis.
