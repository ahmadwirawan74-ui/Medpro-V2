# Antrean tinjauan medis

**2 Januari 2027: pemilik proyek menyetujui semua resep dan isi baru untuk dirilis di 12.3.0.** Ini persetujuan untuk merilis, bukan catatan bahwa tiap dosis sudah diperiksa satu per satu. Coret butir di bawah setelah ditinjau, lengkap dengan nama peninjau dan tanggalnya.

**Belum ada tinjauan per butir oleh dokter atau apoteker.** Urutan di bawah dari yang paling berisiko.

## Prioritas 1: dosis dan keselamatan

| Yang ditinjau | Mengapa |
|---|---|
| Templat IGD dan rawat: asetilsistein IV, MgSO₄ dan nifedipin pada HELLP, ampisilin dan gentamisin neonatus, sefepim pada neutropenia febril, kotrimoksazol dosis tinggi, fondaparinuks pada HIT, zoledronat, natrium bikarbonat pada metanol | Dosisnya bergantung pada berat badan, umur, ginjal, dan protokol setempat |
| Semua dosis 41 obat baru | Diambil dari BNF 85 (2023, Inggris). Cocokkan dengan label BPOM, Fornas, dan pedoman Indonesia. Dosis anak tidak dibuat |
| Tindakan pada 35 interaksi baru | Pasangannya ada di BNF 85, tetapi kalimat tindakannya ditulis MedPro |
| Aturan otomatis ginjal dan hati untuk obat baru | Faktor pengalinya penyederhanaan dari kalimat BNF |
| Nama dagang obat baru | Ditulis dari pengetahuan umum, tidak dicocokkan ke daftar BPOM; ketersediaannya belum dipastikan |

## Prioritas 2: diagnosis dan rujukan

| Yang ditinjau | Mengapa |
|---|---|
| 55 penyakit baru | Tingkat kompetensinya **perkiraan MedPro**, karena topiknya tidak tercantum sendiri di SKDI 2019. Lencananya bertulis "Perkiraan", bukan "SKDI" |
| Keracunan parasetamol, metanol, dan karbon monoksida; gigitan ular; melioidosis; tifus scrub | Ketersediaan penawar dan alur rujukan berbeda tiap daerah |
| 11 panduan pemeriksaan baru, terutama HINTS, penilaian risiko bunuh diri, dan strok cepat | Salah tafsir dapat menunda rujukan |
| Diabetes: angka dan pilihan terapi dari Harrison 2027 dan CMDT 2026 | Dapat berbeda dari PERKENI |

## Prioritas 3: mutu rujukan

- Pencocokan halaman dilakukan program lewat kata kunci dan angka yang berdekatan. Pada contoh acak yang dibaca, sekitar sembilan dari sepuluh halaman jelas mendukung butirnya; sisanya membahas topik yang sama tetapi kalimatnya tidak tepat.
- Kalimat kontraindikasi, efek samping, cara pakai, dan sediaan obat baru tidak dicocokkan per baris. Kehamilan, menyusui, ginjal, dan hati dibandingkan langsung dengan BNF 85.
- 1.658 butir dari 12.1.0 dan 12.2.0 memakai aturan lama (angka cukup ada di halaman yang sama). Pemeriksaan ulang angkanya menemukan tiga halaman rujukan yang salah pada empat butir, dan sudah diperbaiki. 52 butir berangka tidak bisa diperiksa karena bukunya tidak ada di sesi ini.
- Angka akurasi tanda klinis berasal dari penelitian dengan kelompok pasien yang berbeda-beda. Jangan dibaca sebagai peluang untuk satu pasien.
- Isian tanpa halaman buku ada di `src/isi/data/umum.json` (592 butir), terutama catatan ginjal dan hati. Dahulukan yang sistemik: pralidoksim, DEC, pentoksifilin, piroksikam, doksisiklin, dan kaptopril.
- 129 templat resep yang ditambahkan terakhir kebanyakan berisi terapi pendukung atau lanjutan dari spesialis.
- Sembilan pasang butir masih mirip isinya. Lihat `npm run audit:materi -- --rinci`.

## Pedoman yang belum dicocokkan

PNPK, PPK FKTP, Fornas, WHO, GOLD, GINA, ESC/AHA, dan ADA tidak dibuka di sesi ini. Isi baru mengikuti buku yang diunggah.
