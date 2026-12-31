# Kemajuan Pembaruan Atlas Anatomi 3D (MedPro Anatomy Studio) — 7.3.0

Status: **SELESAI** (dikerjakan dan diperiksa dengan tangkapan layar/uji), **SEBAGIAN**, **SUDAH ADA** (fitur lama yang dipertahankan), **BELUM**. Tidak ada bagian yang ditinjau reviewer anatomi.

## 1. Prioritas 1

| Butir | Status | Keterangan |
|---|---|---|
| Bentuk & proporsi model | SELESAI (audit) | Diukur, wajar, tidak diubah; dijaga uji regresi (`ANATOMY-AUDIT.md` §2) |
| Posisi organ | SELESAI (audit) | Semua struktur di dalam amplop kulit kecuali lapisan kehamilan (diberi catatan konseptual) |
| Kualitas mesh | SEBAGIAN | Normal terbalik (79 objek) & sisi kiri–kanan tertukar (5–6 objek) diperbaiki saat dimuat; segitiga degenerat belum dibuang |
| Model laki-laki/perempuan | SUDAH ADA | Keduanya diuji; panggul perempuan lebih lebar (0,313 m vs 0,270 m) |
| Sistem material | SELESAI | 30+ kelas jaringan (`src/anat3d-look.ts`): tulang gading matte, otot merah tua dengan variasi per otot, tendon mutiara, ligamen krem, kartilago kebiruan, arteri/vena warna alami, saraf keemasan, limfoid hijau redup, warna per organ, kulit natural; kekasaran & kilap basah per jaringan; butiran mikro halus |
| Mode warna | SELESAI (6 dari 7) | Medis realistis, Atlas klasik, Kontras tinggi, Kode warna sistem, Monokrom, Fungsi otot & lobus (lama). X-Ray tetap sebagai alat terpisah (sudah ada). "Kustom" ada di kode, **belum** ada antarmuka pemilih warnanya |
| Pencahayaan studio | SELESAI | Rig kunci/isi/tepi yang mengikuti kamera + lingkungan ruangan + Neutral tone mapping; 7 preset (Studio medis, Klinis terang, Atlas gelap, Netral lembut, Ilustrasi, Kontras tinggi, Hemat daya) |
| Oklusi ambien | SELESAI | Dipanggang per verteks di GPU, jalur float32 dan half-float diverifikasi; bisa dimatikan |
| Kepala & mata | SELESAI | Rambut mesh kasar disembunyikan bawaan (opsional); bola mata ditampilkan saat kulit tampil sehingga lubang mata tidak lagi merah muda |
| Kamera | SEBAGIAN | Sudah ada: orbit/geser/zoom, fokus, ketuk 2×, pas ke layar, kubus orientasi, 6 pandangan baku, pintasan keyboard saat kanvas fokus. Baru: 6 pandangan oblik (anterolateral, posterolateral, isometrik kanan/kiri), penanda kamera (maks. 8 per model), kunci kamera. Belum: proyeksi ortografik, near/far dinamis |
| Lapisan & seleksi | SUDAH ADA | Dok lapisan, isolasi, sembunyikan, x-ray, kupas, urai, potongan, pilih banyak |
| Label | SUDAH ADA | Label pintar & nama Latin TA2 (tidak diubah di 7.3) |
| Tata letak desktop | SELESAI | Kepala ringkas, ruang kerja setinggi layar, panel kanan 300–344 px bisa dilipat (tersimpan), panel Tampilan, latar (otomatis, biru tua, arang, abu lembut, putih klinis) |
| Tata letak HP | SELESAI | Kanvas layar penuh, kepala satu baris, lembar bawah 3 posisi (ketuk/geser), naik otomatis ke setengah saat struktur dipilih, mode kidal, sembunyikan antarmuka, kunci kamera; bug kanvas transparan menumpuk panel sudah hilang |

## 2. Alat lanjutan

| Butir | Status |
|---|---|
| Pilih, pilih banyak, isolasi, sembunyikan, x-ray, kupas, potongan sagital/koronal/aksial + balik, anotasi/pin, banding berdampingan, cari & fokus, undo/redo, simpan sesi | SUDAH ADA |
| Tampilan urai + penanda "digeser dari posisi anatomis" | SELESAI (penanda baru) |
| Ukur | SUDAH ADA — skala model dalam meter dari data CT; **belum diverifikasi** terhadap ukuran acuan per struktur |
| Potongan oblik, mode simetri | BELUM |
| Animasi fungsional | BELUM — model tidak memiliki rigging; tidak dibuat animasi palsu |

## 3. Aset & lisensi

| Butir | Status |
|---|---|
| Inventaris lisensi | SELESAI — `ANATOMY-ASSET-LICENSES.md` |
| Masalah NonCommercial vs langganan | **BELUM TERSELESAIKAN** — perlu keputusan pemilik |
| Manajer paket aset (unduh/ulang/perbaiki, checksum) | BELUM |

## 4. Uji & dokumentasi

| Butir | Status |
|---|---|
| Uji otomatis aset (`npm run test:anatomi`) | SELESAI — 118 lulus |
| Regresi mode klinis 3D (luka bakar, dermatom, lesi neuro, elektroda, USG) | SELESAI — dibuka & difoto, berfungsi |
| Tangkapan sebelum/sesudah | SELESAI — 9 pandangan desktop + HP |
| Benchmark perangkat nyata | BELUM |
| Tinjauan reviewer anatomi | BELUM |
