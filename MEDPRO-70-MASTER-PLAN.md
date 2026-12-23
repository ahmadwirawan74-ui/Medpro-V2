# Rencana induk 70 fitur (MedPro 9.0.0)

Dasar: audit kode pada cabang `restorasi-513` setelah tampilan 5.13.0 dipulihkan. Tampilan 5.13.0 tetap menjadi satu-satunya identitas visual.

## Aturan kerja

- Fitur yang sudah ada ditingkatkan di halamannya sendiri; tidak dibuat menu kembar.
- Halaman baru hanya untuk kemampuan yang benar-benar belum ada, dan selalu diletakkan sesudah menu asli 5.13.0.
- Database penyakit, obat, resep, anatomi, rumus, lisensi, dan data pengguna tidak diubah. Konten tambahan disimpan di `src/f9/data/` dengan sumber dan status tinjauan.
- Data belajar, simulasi, permainan, klinis, konten pengguna, aset, dan preferensi disimpan terpisah (`med.x.f9_*`).
- Mesin bersama dipakai ulang: peta tubuh, papan simpul, mikroskop, penampil gambar, gelombang, pemain skenario.

## Audit dan penempatan

Status awal: **ada** (sudah berfungsi, perlu ditingkatkan), **sebagian**, **belum**.

| No | Fitur | Status awal di 8.0 | Tempat di 9.0 |
|---|---|---|---|
| 01 | Diagnosis banding | ada (`mddx`) | Asisten klinis › Papan diagnosis; `mddx` tetap |
| 02 | Jelajah gejala lewat peta tubuh | belum | Asisten klinis › Peta gejala |
| 03 | Asisten anamnesis | sebagian (SOAP per keluhan di Poli) | Asisten klinis › Anamnesis |
| 04 | Radar tanda bahaya | sebagian (checklist per penyakit) | Asisten klinis › Tanda bahaya |
| 05 | Langkah klinis berikutnya | sebagian (`mkeluhan`, `malgo`) | Asisten klinis › Langkah |
| 06 | Pusat komando IGD | sebagian (`migd`, `mgadar`, `mtimer`) | Meja komando IGD |
| 07 | Monitor pasien virtual | sebagian (`mlayar`, `mvpasien`) | Monitor virtual |
| 08 | Simulator resusitasi | sebagian (`mresus`, megacode) | Monitor virtual › Resusitasi |
| 09 | Simulator triase | belum (yang ada: triase bencana START) | Simulasi triase IGD |
| 10 | Peta tubuh trauma | sebagian (`mvisum` 3D, `mluka`) | Peta tubuh trauma |
| 11 | Studio campur obat IV | ada (`mencer`) | `mencer` › Studio campur |
| 12 | Dosis ginjal dan hati | sebagian (`mdosis`) | Keamanan obat › Ginjal & hati |
| 13 | Obat hamil dan menyusui | sebagian (data di halaman obat) | Keamanan obat › Hamil & menyusui |
| 14 | Tinjauan polifarmasi | sebagian (`medinter`, `mcekresep`) | Keamanan obat › Polifarmasi |
| 15 | Penatagunaan antibiotik | sebagian (`mantibiotik`) | Keamanan obat › Antibiotik |
| 16 | Interpretasi laboratorium | sebagian (`medlab`, `mpolalab`) | `medlab` › Baca hasil |
| 17 | Analisis gas darah | ada (`medlab`) | `medlab` › Diagram asam-basa |
| 18 | Jelajah hematologi | sebagian (`mhemato`) | Laboratorium virtual › Darah |
| 19 | Dasbor tren klinis | sebagian (`mlabtren`) | `mlabtren` › Dasbor tren |
| 20 | Jelajah urinalisis | sebagian (`mcairan`) | Laboratorium virtual › Urin |
| 21 | Workstation radiologi | sebagian (`mradio`) | Workstation radiologi |
| 22 | Studio auskultasi | ada (`mauskultasi`) | `mauskultasi` › Studio stetoskop |
| 23 | Pemeriksaan saraf kranial | sebagian (`mpfneuro`, atlas 3D) | Saraf kranial |
| 24 | Atlas dermatologi | sebagian (`mkulit`, `mdermo`) | `mkulit` › Rakit lesi |
| 25 | Mesin patofisiologi | ada (peta pikiran interaktif) | `mpato` dan halaman penyakit: ekspor PNG, Markdown, Canvas |
| 26 | Surat rujukan | ada (`msurat`) | `msurat` › Studio surat |
| 27 | Studio edukasi pasien | sebagian (`mleaflet`) | `mleaflet` › Studio edukasi |
| 28 | Operan pasien | ada (`medjaga`) | `medjaga` › Papan operan |
| 29 | Toolkit Puskesmas & internsip | sebagian (`minternsip`, `mposyandu`, dll.) | Toolkit Puskesmas |
| 30 | Logbook | ada (`mlogbook`) | `mlogbook` › Kalender, Linimasa, Analisis |
| 31 | Pasien virtual | sebagian (`mvpasien`, Pixel Clinic) | `mvpasien` › Tanpa batas |
| 32 | Escape room medis | belum | Escape room |
| 33 | Analisis belajar pribadi | sebagian (XP, retensi FSRS) | Analisis belajar |
| 34 | Semesta pengetahuan | sebagian (peta per penyakit) | Semesta pengetahuan |
| 35 | Karier dokter di Pixel Clinic | sebagian (Pixel Clinic 6.5) | Pixel Clinic › Karier |
| 36 | Studio nyeri | sebagian (`masesmen`) | Studio nyeri |
| 37 | Pemantauan pertumbuhan | ada (`mpediatri`, `mposyandu`) | `mpediatri` › Buku tumbuh |
| 38 | Perencana imunisasi | ada (`mimun`, `mvaksin`) | `mvaksin` › Linimasa vaksin |
| 39 | Perjalanan kehamilan | sebagian (`mobstetri`) | `mobstetri` › Perjalanan hamil |
| 40 | Studio partograf | ada (`mobstetri`) | `mobstetri` › Studio partograf |
| 41 | Simulator jahit luka | sebagian (`mprosim`) | Studio prosedur › Jahit luka |
| 42 | Atlas instrumen | belum | Studio prosedur › Instrumen |
| 43 | Perawatan luka | ada (`mluka`) | `mluka`: komposisi jaringan dan sebelum/sesudah |
| 44 | Atlas fraktur | sebagian (`mortho`) | Atlas fraktur |
| 45 | Papan persiapan tindakan | sebagian (`mprosedur`) | Studio prosedur › Meja alat |
| 46 | Simulator EKG 12 sadapan | sebagian (`medekg`, `mkaliper`) | `medekg` › Simulator 12 sadapan |
| 47 | Funduskopi virtual | sebagian (gambar di atlas) | Funduskopi & otoskopi |
| 48 | Otoskopi virtual | sebagian (gambar di atlas) | Funduskopi & otoskopi |
| 49 | Simulator USG | sebagian (`mpocus`) | Workstation radiologi › USG |
| 50 | Navigator irisan CT/MRI | sebagian (potongan model 3D) | Workstation radiologi › Irisan |
| 51 | Balans cairan | ada (`mbalans`) | `mbalans`: per sif, peta panas jam, wadah |
| 52 | Simulator pompa infus | belum | Simulator pompa infus |
| 53 | Studio nutrisi | ada (`mgiziklinis`) | `mgiziklinis` › Perencana menu |
| 54 | Konverter satuan medis | sebagian (`melektrolit`) | Konverter satuan |
| 55 | Perbandingan skor klinis | belum | Bandingkan skor |
| 56 | Surat keterangan medis | ada (`msurat`) | `msurat` › Studio surat |
| 57 | Catatan suara | belum | Catatan suara |
| 58 | Kamus singkatan & istilah | sebagian (kepanjangan singkatan) | Kamus istilah |
| 59 | Penjelajah ICD | ada (`micd`) | `micd` › Penjelajah |
| 60 | Penyusun protokol | belum | Penyusun protokol |
| 61 | Ujian lisan | belum | Ujian lisan |
| 62 | Istana memori | belum | Istana memori |
| 63 | Penyusun mind map | belum | Mind map |
| 64 | Studio image occlusion | ada (`mremnote`) | Studio oklusi gambar |
| 65 | Buku kesalahan | sebagian (soal salah per penyakit) | Analisis belajar › Buku kesalahan |
| 66 | Laboratorium virtual | belum | Laboratorium virtual › Jaringan |
| 67 | Simulator fisiologi | belum | Simulator fisiologi |
| 68 | Simulasi bencana | sebagian (`mbencana`, `mtriase`) | Simulasi bencana |
| 69 | Mesin waktu kedokteran | belum | Mesin waktu |
| 70 | Rakit simulasi sendiri | belum | Rakit simulasi |

Ditambah: widget Beranda opsional, Pusat modul, dan Studio MedPro (galeri 70 fitur di dalam aplikasi).

## Aset baru

`assets/atlas2d.bin` dibuat dari model 3D MedPro sendiri (Z-Anatomy/BodyParts3D, CC BY-SA 4.0) dengan skrip di `tools/atlas2d/`:

- peta tubuh laki-laki dan perempuan (depan, belakang, samping), kepala, tangan, kaki, dengan zona yang mengikuti batas regio anatomi;
- lapisan organ dan rangka, torso untuk auskultasi, dasar otak dengan 12 saraf kranial;
- 16 potret tulang beserta citra sinar-X sintetisnya;
- volume berlabel kepala (2 mm) dan badan (2,5 mm) untuk irisan CT/MRI dan USG simulasi. Ginjal digambar prosedural karena jala aslinya berlisensi nonkomersial.

## Urutan pengerjaan

1. Fondasi: aset, penyimpanan, mesin bersama, pendaftaran halaman.
2. Asisten klinis (01–05, 36, 55).
3. Gawat darurat (06–10).
4. Obat (11–15, 54).
5. Laboratorium (16–20, 66).
6. Atlas dan pencitraan (21–25, 44, 46–50, 67).
7. Ruang kerja dokter (26–30, 56–60).
8. Ibu, anak, gizi (37–40, 53).
9. Prosedur dan cairan (41–43, 45, 51–52).
10. Belajar dan simulasi (31–35, 61–65, 68–70).
11. Integrasi: widget, pencarian, Pusat modul, galeri.
12. Uji, dokumen, versi 9.0.0, paket.
