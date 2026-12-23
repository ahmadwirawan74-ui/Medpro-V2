# Inventaris 70 fitur (MedPro 9.0.0)

Sumber tunggal: `src/f9/katalog.ts`. Tabel ini, galeri di dalam aplikasi, pencarian, dan tombol Cara pakai membaca data yang sama.

## Asisten klinis

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 01 | Papan diagnosis banding | `mnalar` › papan | `src/f9/nalar.ts` | baru |
| 02 | Peta gejala | `mnalar` › gejala | `src/f9/nalar.ts` | baru |
| 03 | Asisten anamnesis | `mnalar` › anamnesis | `src/f9/nalar.ts` | baru |
| 04 | Radar tanda bahaya | `mnalar` › bahaya | `src/f9/nalar.ts` | baru |
| 05 | Langkah klinis berikutnya | `mnalar` › langkah | `src/f9/nalar.ts` | baru |
| 36 | Studio nyeri | `mnyeri` | `src/f9/nyeri.ts` | baru |
| 55 | Bandingkan skor klinis | `mbandskor` | `src/f9/bandskor.ts` | baru |

## Gawat darurat dan tindakan

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 06 | Meja komando IGD | `mkomando` | `src/f9/komando.ts` | baru |
| 07 | Monitor pasien virtual | `mmonitor` › monitor | `src/f9/monitor.ts` | baru |
| 08 | Simulator resusitasi | `mmonitor` › resus | `src/f9/monitor.ts` | baru |
| 09 | Simulasi triase IGD | `msimtriase` | `src/f9/triase.ts` | baru |
| 10 | Peta tubuh trauma | `mtrauma` | `src/f9/trauma.ts` | baru |
| 41 | Simulator jahit luka | `mbedahlab` › jahit | `src/f9/bedahlab.ts` | baru |
| 42 | Atlas instrumen | `mbedahlab` › alat | `src/f9/bedahlab.ts` | baru |
| 43 | Studio perawatan luka | `mluka` | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 44 | Atlas fraktur | `mfraktur` | `src/f9/fraktur.ts` | baru |
| 45 | Papan persiapan tindakan | `mbedahlab` › meja | `src/f9/bedahlab.ts` | baru |
| 51 | Balans cairan | `mbalans` | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 52 | Simulator pompa infus | `mpompa` | `src/f9/pompa.ts` | baru |

## Obat dan farmakologi

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 11 | Studio campur obat IV | `mencer` › studio | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 12 | Dosis ginjal & hati | `mobataman` › organ | `src/f9/obataman.ts` | ditingkatkan dari versi lama |
| 13 | Obat hamil & menyusui | `mobataman` › hamil | `src/f9/obataman.ts` | ditingkatkan dari versi lama |
| 14 | Tinjauan polifarmasi | `mobataman` › poli | `src/f9/obataman.ts` | ditingkatkan dari versi lama |
| 15 | Penatagunaan antibiotik | `mobataman` › abx | `src/f9/obataman.ts` | baru |
| 54 | Konverter satuan medis | `mkonversi` | `src/f9/konversi.ts` | baru |

## Laboratorium

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 16 | Baca hasil laboratorium | `medlab` › baca | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 17 | Diagram asam-basa | `medlab` › asam | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 18 | Mikroskop darah | `mmikroskop` › darah | `src/f9/labvirtual.ts` | baru |
| 19 | Dasbor tren klinis | `mlabtren` › dasbor | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 20 | Urinalisis interaktif | `mmikroskop` › urin | `src/f9/labvirtual.ts` | baru |
| 66 | Laboratorium jaringan | `mmikroskop` › jaringan | `src/f9/labvirtual.ts` | baru |

## Atlas medis

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 21 | Workstation radiologi | `mpacs` › tampil | `src/f9/pacs.ts` | baru |
| 22 | Studio stetoskop | `mauskultasi` › studio | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 23 | Pemeriksaan saraf kranial | `mkranial` | `src/f9/kranial.ts` | baru |
| 24 | Rakit lesi kulit | `mkulit` › rakit | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 25 | Mesin patofisiologi | `mpato` › mesin | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 46 | Simulator EKG 12 sadapan | `medekg` › sim12 | halaman lama + `src/f9` | baru |
| 47 | Funduskopi virtual | `mskopi` › fundus | `src/f9/skopi.ts` | baru |
| 48 | Otoskopi virtual | `mskopi` › otos | `src/f9/skopi.ts` | baru |
| 49 | Simulator USG | `mpacs` › usg | `src/f9/pacs.ts` | baru |
| 50 | Navigator irisan CT/MRI | `mpacs` › irisan | `src/f9/pacs.ts` | baru |
| 67 | Simulator fisiologi | `mfisiologi` | `src/f9/fisiologi.ts` | baru |

## Ruang kerja dokter

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 26 | Studio surat rujukan | `msurat` › studio | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 27 | Studio edukasi pasien | `mleaflet` › studio | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 28 | Papan operan | `medjaga` › papan | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 29 | Toolkit Puskesmas & internsip | `mpuskesmas` | `src/f9/puskesmas.ts` | baru |
| 30 | Logbook medis | `mlogbook` › analisis | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 56 | Studio surat keterangan | `msurat` › studio | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 57 | Catatan suara | `msuara` | `src/f9/suara.ts` | baru |
| 58 | Kamus istilah medis | `mistilah` | `src/f9/istilah.ts` | baru |
| 59 | Penjelajah ICD | `micd` › pohon | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 60 | Penyusun protokol | `mprotokol` | `src/f9/protokol.ts` | baru |

## Ibu, anak, dan gizi

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 37 | Buku tumbuh kembang | `mpediatri` › buku | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 38 | Linimasa vaksin | `mvaksin` › linimasa | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 39 | Perjalanan kehamilan | `mobstetri` › hamil | halaman lama + `src/f9` | baru |
| 40 | Studio partograf | `mobstetri` › partograf | halaman lama + `src/f9` | ditingkatkan dari versi lama |
| 53 | Perencana menu | `mgiziklinis` › rencana | halaman lama + `src/f9` | ditingkatkan dari versi lama |

## Belajar

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 31 | Pasien virtual tanpa batas | `mvpasien` › bebas | `src/f9/virtual.ts` | ditingkatkan dari versi lama |
| 32 | Escape room medis | `mescape` | `src/f9/escape.ts` | baru |
| 33 | Analisis belajar | `mcerdas` › ringkas | `src/f9/cerdas.ts` | baru |
| 34 | Semesta pengetahuan | `msemesta` | `src/f9/semesta.ts` | baru |
| 61 | Ujian lisan | `mlisan` | `src/f9/lisan.ts` | baru |
| 62 | Istana memori | `mistana` | `src/f9/istana.ts` | baru |
| 63 | Penyusun mind map | `mpetapikir` | `src/f9/petapikir.ts` | baru |
| 64 | Studio oklusi gambar | `moklusi` | `src/f9/oklusi.ts` | ditingkatkan dari versi lama |
| 65 | Buku kesalahan | `mcerdas` › salah | `src/f9/cerdas.ts` | baru |
| 69 | Mesin waktu kedokteran | `msejarah` | `src/f9/sejarah.ts` | baru |

## Gim dan simulasi

| No | Fitur | Tempat | Kode | Asal |
|---|---|---|---|---|
| 35 | Karier dokter di Pixel Clinic | `mgame` › karier | `src/game/engine/98zd_karier.js` | ditingkatkan dari versi lama |
| 68 | Simulasi bencana | `msimbencana` | `src/f9/simbencana.ts` | baru |
| 70 | Rakit simulasi | `mrakit` | `src/f9/rakit.ts` | baru |
