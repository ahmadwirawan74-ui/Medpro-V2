# Audit awal fitur 01–35

Keadaan di kode 8.0.0 sebelum pekerjaan 9.0 dimulai.

| No | Fitur | Keadaan awal | Tempat di 9.0 |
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
