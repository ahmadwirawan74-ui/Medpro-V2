# Audit Atlas Anatomi 3D — MedPro 7.3.0

Tanggal audit: 20 Desember 2026. Diaudit dengan skrip (`scripts/test-anatomi.mjs`, alat audit geometri), pengukuran piksel, dan tangkapan layar nyata dari Chromium (renderer perangkat lunak SwiftShader). **Audit ini teknis, bukan tinjauan anatomi.** Belum ada reviewer anatomi kompeten yang meninjau model; tidak ada klaim akurasi anatomis.

## 1. Sumber model

| Berkas | Isi | Sumber |
|---|---|---|
| `anat3d.bin` (6,5 MB) / `anat3d-hd.bin` (22,5 MB) | Laki-laki tubuh lengkap, 8 lapisan, 1.816 struktur | Z-Anatomy ← BodyParts3D (CT laki-laki dewasa nyata) |
| `anat3d-female2.bin` (7,8 MB) / `-hd` (24,5 MB) | Perempuan tubuh lengkap, 10 lapisan, 1.847 struktur | Z-Anatomy yang dideformasi + HRA "united female" v1.5 (organ reproduksi, payudara, kehamilan) |

Jumlah segitiga: laki-laki ringan 1,50 juta (HD 6,93 juta); perempuan ringan 1,78 juta.

## 2. Proporsi (diukur dari aset)

| Ukuran | Laki-laki | Perempuan | Catatan |
|---|---|---|---|
| Tinggi kulit (tanpa rambut) | 1,710 m | 1,666 m | dalam rentang dewasa |
| Tinggi ÷ tinggi kepala | 8,0 | 7,6 | rentang umum 7–8 |
| Femur ÷ tinggi (diagonal kotak) | 0,278 | 0,265 | umum ±0,26–0,28 |
| Humerus ÷ tinggi | 0,198 | 0,188 | umum ±0,19–0,20 |
| Lebar panggul (tulang koksa) | 0,270 m | 0,313 m | perempuan lebih lebar, sesuai dimorfisme |
| Lebar bahu (skapula) | 0,347 m | 0,331 m | |

Kesimpulan teknis: proporsi berasal dari data CT nyata dan masuk rentang wajar. **Tidak diubah** — memperbaiki proporsi tanpa data acuan dan reviewer justru berisiko membuatnya kurang akurat. Angka-angka di atas kini dijaga oleh uji regresi.

## 3. Kualitas mesh

| Temuan | Jumlah | Status 7.3 |
|---|---|---|
| Koordinat NaN | 0 | — |
| Indeks di luar objek | 0 | — |
| Nama struktur ganda dalam satu lapisan | 0 | — |
| Segitiga degenerat | 11.437 (ringan), 11.968 (HD), 12.133 (perempuan); ±10.800 pada tabung kurva saraf | **Belum diperbaiki.** Tidak terlihat (luas nol), hanya membuang sedikit kerja GPU. |
| Objek dengan normal menghadap ke dalam (volume bertanda negatif) | 79 pada laki-laki (mis. ventrikel kanan/kiri, sklera, trakea) | **Diperbaiki saat dimuat** (`fixWinding`): objek tertutup dibalik urutan segitiganya; permukaan terbuka (>2% tepi batas) ditandai dua sisi. Lembar terbuka tidak bisa dinilai dengan volume — penilaian ini perkiraan. |
| Nama kiri–kanan tertukar | 5 pada laki-laki: ligamen lateral sendi temporomandibular, bulu mata; 1 tambahan pada perempuan: ligamen bundar rahim | **Diperbaiki saat dimuat** (`fixSides`): hanya pasangan yang keduanya di sisi salah yang ditukar. N. vagus kanan yang memang menyeberang garis tengah tidak disentuh. |
| Struktur di luar amplop kulit | 0, kecuali lapisan kehamilan | Lihat §5 |

## 4. Warna & material (sebelum 7.3)

Akar masalah tampilan "plastik":
- Semua organ dalam satu warna "Organ" (158,77,66) — hati, limpa, ginjal, paru tak terbedakan.
- Semua otot satu merah jenuh (189,61,54) tanpa variasi.
- Arteri (209,33,33) dan vena (51,82,209) sangat jenuh; saraf kuning terang (250,214,82).
- Fasia kebiruan (204,214,224) menutupi tangan.
- Satu nilai kekasaran (0,62) untuk semua jaringan; tanpa oklusi ambien, tanpa peta lingkungan, tanpa tone mapping.
- Pencahayaan: hemisfer 1,25 + cahaya kunci 1,6 dari depan → datar.
- Kepala: rambut berupa mesh runcing hitam; lubang mata memperlihatkan kulit dalam berwarna merah muda.

Perbaikan 7.3: lihat `ANATOMY-PROGRESS.md` §1.

## 5. Lapisan kehamilan (perempuan, lapisan 11)

Plasenta, amnion dan tali pusat berasal dari HRA (kehamilan aterm) dan **tidak diskalakan** ke tubuh perempuan ini: menonjol 12,4 cm di depan kulit perut (diukur). Perut kulit tidak ikut membesar. Penanganan 7.3: catatan "model konseptual" tampil di kanvas setiap kali lapisan ini terlihat. Penyelesaian sebenarnya (model kulit hamil yang sesuai) butuh aset baru — belum dikerjakan.

## 6. Antarmuka (sebelum 7.3)

- Desktop: kartu kepala memakan ±110 px, kanvas `min(78vh, 820px)`, panel kanan 380 px tetap.
- HP: kepala + kontrol memakan ±40% layar; kanvas *sticky* berlatar transparan menumpuk dengan panel saat digulir.

## 7. Lisensi

Bagian aset berasal dari model berlisensi **NonCommercial** (lihat `ANATOMY-ASSET-LICENSES.md`). Ini bertentangan dengan model langganan berbayar MedPro dan **belum terselesaikan**.
