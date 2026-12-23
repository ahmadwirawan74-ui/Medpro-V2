# RESTORATION-513-PAGE-COVERAGE — cakupan halaman

165 halaman diperiksa: 151 halaman yang ada di 5.13.0 dan 14 halaman yang datang sesudahnya. Dibuka satu per satu di laptop (1440×900) dan HP (390×844), terang dan gelap.

## Cara membaca

- **Sumber**: berkas penggambar di 5.13.0. “baru setelah 5.13” berarti tidak ada versi aslinya dan tidak dibuatkan pembanding.
- **Beda gambar**: persentase titik gambar yang berbeda jelas dari 5.13.0 pada tangkapan setinggi 2.300 piksel, urut *laptop terang / laptop gelap / HP terang / HP gelap*. Angka besar bukan berarti desainnya berbeda; satu baris tambahan menggeser semua isi di bawahnya. Penjelasannya di `RESTORATION-513-VISUAL-REPORT.md`.
- **Kendali 5.13**: tombol, tab, tautan, judul, dan isian 5.13.0 yang masih ada, dari jumlah aslinya.
- **Kendali 8.0**: jumlah kendali di versi terakhir. Kelengkapannya diaudit di `FEATURE-PARITY.md`.
- **Alur**: nomor alur di `RESTORATION-513-WORKFLOW.md`.
- **Galat**: galat konsol di keempat keadaan.
- **Dilihat**: “ya” berarti gambarnya juga saya bandingkan langsung dengan mata, bukan hanya diukur.

## Daftar periksa yang berlaku untuk semua halaman

| Butir | Cara memastikan | Hasil |
|---|---|---|
| Sumber ditemukan | Tag 5.13.0 | 151 dari 151 |
| Tata letak, komponen, warna | Gaya 5.13.0 dipakai tanpa diubah; beda gambar diukur | 151 halaman |
| Alur kerja | Urutan tab dan menu diperiksa otomatis; 14 alur diketuk | Lulus |
| Fitur terbaru tetap ada | Audit tiga lapis | Lihat FEATURE-PARITY |
| Fitur baru menyatu | Selalu sesudah isi asli | Lulus |
| Laptop, HP, mode gelap | Dibuka di empat keadaan | 165 dari 165 tanpa galat |
| Tidak melebar ke samping | 10 ukuran layar dari 360×800 sampai 1920×1080 | 0 halaman bermasalah |
| Memori | Dibuka empat kali berturut-turut | 0 halaman bertambah terus |

## Rincian

| Halaman | ID | Sumber 5.13 | Beda gambar % | Kendali 5.13 | Kendali 8.0 | Alur | Galat | Dilihat |
|---|---|---|---|---|---|---|---|---|
| Alat klinis | `mklinis` | baru setelah 5.13 | — / — / — / — | — | 45 |  | 0 | otomatis |
| Alat periksa layar | `malat` | f-alat.ts) | 0,1 / 0,2 / 0,1 / 0,1 | 14/14 | 16 |  | 0 | otomatis |
| Algoritme kegawatan bergambar | `malgo` | resus.ts) | 0,2 / 0,2 / 0,3 / 0,2 | 22/22 | 22 |  | 0 | otomatis |
| Analisis cairan tubuh (lab) | `mcairan` | f-g1.ts) | 5,0 / 3,8 / 10,3 / 9,1 | 21/21 | 25 |  | 0 | otomatis |
| Anatomi 3D | `medanat` | med-anat.ts) | 2,3 / 2,5 / 1,4 / 1,5 | 83/90 | 98 |  | 0 | otomatis |
| Anestesi | `manestesi` | f-anestesi.ts) | 0,1 / 0,1 / 0,1 / 0,0 | 21/21 | 21 |  | 0 | otomatis |
| Antibiotik empiris | `mantibiotik` | f-abx.ts) | 0,2 / 0,2 / 0,3 / 0,3 | 42/42 | 57 |  | 0 | otomatis |
| Antidot | `medtox` | medis2.ts) | 19,1 / 17,0 / 15,3 / 13,9 | 96/96 | 96 |  | 0 | otomatis |
| Antikoagulan perioperatif | `mantikoag` | f-g1.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 24/24 | 23 |  | 0 | otomatis |
| Antrean poli (layar TV) | `mantrean` | antrean.ts) | 0,2 / 0,2 / 0,4 / 0,3 | 17/17 | 21 |  | 0 | otomatis |
| Asesmen standar | `masesmen` | asesmen.ts) | 0,3 / 0,3 / 0,4 / 0,4 | 34/34 | 34 |  | 0 | otomatis |
| Asma, PPOK & berhenti merokok | `mparu` | f-g4.ts) | 8,5 / 7,6 / 5,8 / 5,7 | 32/32 | 32 |  | 0 | otomatis |
| Atlas kulit | `mkulit` | f-kulit.ts) | 2,1 / 1,9 / 4,2 / 4,2 | 14/14 | 14 |  | 0 | otomatis |
| Atlas patofisiologi | `mpato` | f-pato.ts) | 0,4 / 0,4 / 0,9 / 0,9 | 24/24 | 25 |  | 0 | otomatis |
| Atur menu | `msetmenu` | nav-profile.ts) | 13,8 / 6,5 / 0,5 / 0,4 | 137/137 | 136 |  | 0 | otomatis |
| Bagian klinis | `mbagian` | bagian.ts) | 0,9 / 2,0 / 1,9 / 2,5 | 56/56 | 57 |  | 0 | otomatis |
| Bahasa daerah | `mbahasa` | bahasa.ts) | 0,7 / 0,7 / 0,9 / 0,9 | 24/24 | 27 |  | 0 | otomatis |
| Beranda | `med` | dashboard.ts) | 1,2 / 1,2 / 1,8 / 1,7 | 100/100 | 76 | 1, 5, 7–10, 13, 14 | 0 | otomatis |
| Cairan, transfusi & nebulisasi | `mcairan37` | cairan.ts) | 2,5 / 2,0 / 0,7 / 0,8 | 52/52 | 36 |  | 0 | otomatis |
| Catatan RemNote | `mremnote` | ui.ts) | 1,0 / 1,0 / 3,8 / 3,5 | 3/3 | 12 |  | 0 | otomatis |
| Cek resep pintar | `mcekresep` | f-rxcheck.ts) | 3,4 / 3,6 / 7,2 / 7,9 | 27/27 | 32 |  | 0 | otomatis |
| Checklist keselamatan bedah WHO | `mbedahwho` | f-g7a.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 37/37 | 36 |  | 0 | otomatis |
| Code Blue & algoritma | `mdarurat` | f-emerg.ts) | 2,7 / 2,4 / 5,0 / 4,6 | 22/22 | 21 |  | 0 | otomatis |
| Darurat laut | `mlaut` | f-laut.ts) | 1,9 / 1,6 / 3,6 / 3,1 | 16/16 | 16 |  | 0 | otomatis |
| Dasbor praktik | `mdasbor` | dasbor.ts) | 0,3 / 0,4 / 0,7 / 0,8 | 18/18 | 18 |  | 0 | otomatis |
| Dermatom & nyeri alih | `mdermatom` | ada | 1,0 / 1,0 / 14,1 / 14,0 | 89/90 | 98 |  | 0 | otomatis |
| Dermatoskopi | `mdermo` | f-g7a.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 28/28 | 30 |  | 0 | otomatis |
| Diagnosis banding | `mddx` | f-ddx.ts) | 0,3 / 0,3 / 0,5 / 0,4 | 33/33 | 33 |  | 0 | otomatis |
| Diagnosis neurologi | `mneurodx` | f-neurodx.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 81/81 | 80 |  | 0 | otomatis |
| Disease Distribution | `mgeopenyakit` | ada | 0,5 / 0,6 / 0,1 / 0,1 | 67/67 | 73 |  | 0 | otomatis |
| Dosis darurat anak | `medemerg` | medis.ts) | 0,4 / 0,4 / 0,4 / 0,4 | 26/26 | 27 |  | 0 | otomatis |
| Dosis, puyer & racikan | `mdosis` | f-dosis2.ts) | 1,2 / 1,4 / 2,0 / 2,2 | 76/76 | 76 |  | 0 | otomatis |
| Durasi tabung oksigen | `mo2` | f-g7a.ts) | 3,0 / 2,0 / 5,0 / 4,0 | 22/22 | 26 |  | 0 | otomatis |
| EKG & radiologi | `medekg` | med-ekg.ts) | 0,4 / 0,4 / 13,2 / 15,9 | 27/27 | 28 |  | 0 | otomatis |
| Ekspor RME, SATUSEHAT & PCare | `mrme` | f-rme.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 15/15 | 15 |  | 0 | otomatis |
| Elektroda & titik prosedur 3D | `melektroda` | med-anat.ts) | 0,5 / 0,5 / 1,8 / 1,7 | 73/74 | 82 |  | 0 | otomatis |
| Elektrolit & osmolaritas | `melektrolit` | baru setelah 5.13 | — / — / — / — | — | 67 |  | 0 | otomatis |
| Endokrin praktis | `mendo` | f-g2.ts) | 3,9 / 3,4 / 7,7 / 7,2 | 17/17 | 18 |  | 0 | otomatis |
| Environmental Health | `mgeoling` | ada | 0,5 / 0,6 / 0,1 / 0,1 | 60/60 | 66 |  | 0 | otomatis |
| Epidemiologi & KLB | `mepid` | f-g3.ts) | 10,2 / 8,0 / 10,8 / 9,2 | 21/21 | 22 |  | 0 | otomatis |
| Epidemiology Analytics | `mgeoepid` | ada | 0,5 / 0,6 / 0,0 / 0,0 | 56/56 | 61 |  | 0 | otomatis |
| Etika & medikolegal | `metik` | f-g6b.ts) | 1,3 / 1,4 / 0,5 / 0,5 | 28/28 | 29 |  | 0 | otomatis |
| Farmakologi | `medclass` | medis2.ts) | 5,1 / 5,2 / 20,4 / 20,3 | 25/25 | 27 |  | 0 | otomatis |
| Favorit | `mfavorit` | favorit.ts) | 0,1 / 0,1 / 0,0 / 0,0 | 15/15 | 16 |  | 0 | otomatis |
| Fokus | `mpomodoro` | f-pomo.ts) | 0,5 / 0,6 / 0,8 / 0,9 | 27/27 | 28 |  | 0 | otomatis |
| Frasa cepat | `mfrasa` | frasa.ts) | 2,2 / 1,8 / 0,1 / 0,3 | 24/24 | 24 |  | 0 | otomatis |
| Gawat darurat anak | `mpedgawat` | baru setelah 5.13 | — / — / — / — | — | 16 |  | 0 | otomatis |
| Geriatri | `mgeriatri` | f-geriatri.ts) | 0,3 / 0,3 / 0,5 / 0,5 | 47/47 | 48 |  | 0 | otomatis |
| Gigi & mulut | `mgigi` | f-g2.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 9/9 | 13 |  | 0 | otomatis |
| Gigitan ular & hewan | `mbisa` | f-g1.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 17/17 | 17 |  | 0 | otomatis |
| Ginekologi | `mgine` | f-g5.ts) | 0,1 / 0,1 / 0,1 / 0,0 | 12/12 | 13 |  | 0 | otomatis |
| Gizi klinik & diet | `mgiziklinis` | gizi.ts) | 5,9 / 9,4 / 16,0 / 15,0 | 42/42 | 46 |  | 0 | otomatis |
| Healthcare Facilities | `mgeofaskes` | ada | 0,5 / 0,6 / 0,1 / 0,1 | 66/66 | 72 |  | 0 | otomatis |
| Hematologi praktis | `mhemato` | f-g4.ts) | 12,8 / 10,5 / 12,0 / 11,2 | 19/19 | 19 |  | 0 | otomatis |
| Hemodinamik & syok | `mhemo` | baru setelah 5.13 | — / — / — / — | — | 5 |  | 0 | otomatis |
| Hipertensi & gagal jantung | `mkardio` | f-g4.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 11/11 | 14 |  | 0 | otomatis |
| HIV & IMS | `mhiv` | f-g2.ts) | 1,7 / 2,0 / 1,8 / 2,5 | 11/11 | 15 |  | 0 | otomatis |
| ICD & Fornas | `micd` | f-icd.ts) | 0,3 / 0,3 / 0,5 / 0,5 | 13/13 | 14 |  | 0 | otomatis |
| IGD | `migd` | igd.ts) | 0,5 / 0,5 / 0,7 / 0,7 | 24/24 | 23 |  | 0 | otomatis |
| Imunisasi kejar & vaksin dewasa | `mvaksin` | f-g3.ts) | 0,8 / 0,8 / 1,2 / 1,2 | 11/11 | 13 |  | 0 | otomatis |
| Indonesia Health Map | `mgeo` | ada | 0,5 / 0,6 / 0,1 / 0,1 | 64/64 | 69 |  | 0 | otomatis |
| Inspeksi kesehatan lingkungan | `mkesling` | f-g7b.ts) | 1,0 / 0,9 / 1,7 / 1,7 | 38/38 | 39 |  | 0 | otomatis |
| Interaksi & cek resep | `medinter` | tab-hub.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 17/17 | 18 |  | 0 | otomatis |
| Internsip (PIDI) | `minternsip` | internsip.ts) | 0,4 / 0,4 / 0,3 / 0,2 | 27/27 | 24 |  | 0 | otomatis |
| Jadwal imunisasi IDAI 2027 | `mimun` | f-imun27.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 19/19 | 20 |  | 0 | otomatis |
| Jadwal minum obat → WhatsApp | `mjadwalwa` | tab-hub.ts) | 3,6 / 2,2 / 7,0 / 5,6 | 20/20 | 24 |  | 0 | otomatis |
| Jadwal obat saat puasa | `mpuasa` | f-obat2.ts) | 3,4 / 2,6 / 7,5 / 6,7 | 14/14 | 19 |  | 0 | otomatis |
| Kabar buruk & surat empati | `mspikes` | f-g7a.ts) | 0,2 / 11,6 / 0,4 / 14,6 | 18/18 | 20 |  | 0 | otomatis |
| Kalender & agenda | `magenda` | f-agenda.ts) | 0,2 / 0,3 / 0,2 / 0,4 | 67/67 | 58 |  | 0 | otomatis |
| Kaliper EKG | `mkaliper` | baru setelah 5.13 | — / — / — / — | — | 6 |  | 0 | otomatis |
| Kalkulator klinis | `medtools` | f-kalk.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 35/35 | 113 | 9 | 0 | otomatis |
| Karier & PPDS | `mkarier` | karier.ts) | 0,4 / 0,4 / 0,6 / 0,6 | 37/37 | 30 |  | 0 | otomatis |
| Kartu kasus media sosial | `mkartu` | f-pribadi.ts) | 0,2 / 0,2 / 0,2 / 0,1 | 22/22 | 25 |  | 0 | otomatis |
| Kartu saku | `mkartusaku` | f-pocket.ts) | 7,4 / 7,5 / 0,2 / 0,1 | 20/20 | 21 |  | 0 | otomatis |
| Kasus klinis harian | `mkasus` | f-g6c.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 15/15 | 16 |  | 0 | otomatis |
| Kedokteran keluarga | `mkeluarga` | f-g6b.ts) | 1,7 / 2,2 / 2,7 / 2,8 | 37/37 | 38 |  | 0 | otomatis |
| Kedokteran olahraga | `molahraga` | f-g7a.ts) | 5,8 / 4,5 / 10,1 / 9,1 | 23/23 | 26 |  | 0 | otomatis |
| Kesehatan jiwa | `mjiwa` | f-jiwa.ts) | 0,3 / 0,3 / 0,5 / 0,5 | 39/39 | 40 |  | 0 | otomatis |
| Kesehatan kerja | `mkerja` | f-g3.ts) | 11,4 / 9,3 / 17,9 / 17,0 | 13/13 | 18 |  | 0 | otomatis |
| Konsul DPJP (SBAR) | `mkonsul` | ada | 0,4 / 0,4 / 0,3 / 0,2 | 30/30 | 32 |  | 0 | otomatis |
| Kontak & jadwal | `mkontak` | f-kontak.ts) | 1,9 / 1,3 / 3,0 / 2,3 | 13/13 | 9 |  | 0 | otomatis |
| Konversi steroid & tapering | `msteroid` | steroid.ts) | 0,3 / 3,4 / 0,4 / 3,9 | 25/25 | 26 |  | 0 | otomatis |
| Kop surat & tanda tangan | `mkop` | letterhead.ts) | 4,3 / 3,6 / 0,2 / 0,3 | 45/45 | 44 |  | 0 | otomatis |
| Kuis & latihan | `mlatihan` | latihan.ts) | 0,6 / 0,5 / 1,1 / 1,1 | 36/36 | 37 |  | 0 | otomatis |
| Kuis obat | `medquiz` | medis2.ts) | 1,8 / 1,9 / 9,5 / 5,6 | 15/19 | 18 |  | 0 | otomatis |
| Lab & AGD | `medlab` | med-lab.ts) | 0,3 / 0,5 / 11,1 / 9,3 | 32/32 | 33 | 12 | 0 | otomatis |
| Laboratorium auskultasi | `mauskultasi` | f-ausk.ts) | 0,2 / 0,3 / 0,4 / 0,5 | 27/27 | 44 |  | 0 | otomatis |
| Laporan klinis | `mlapor` | baru setelah 5.13 | — / — / — / — | — | 40 |  | 0 | otomatis |
| Layar edukasi ruang tunggu | `mkios` | f-pribadi.ts) | 6,6 / 5,3 / 16,4 / 14,8 | 24/24 | 28 |  | 0 | otomatis |
| Leaflet & kartu obat | `mleaflet` | f-leaflet.ts) | 0,2 / 0,2 / 0,3 / 0,3 | 24/24 | 24 |  | 0 | otomatis |
| Lencana & jenjang karier | `mlevel` | f-pribadi.ts) | 0,5 / 0,7 / 1,2 / 1,4 | 11/11 | 13 |  | 0 | otomatis |
| Lesi neurologis | `mneuro` | ada | 0,6 / 0,6 / 1,4 / 1,8 | 113/114 | 121 |  | 0 | otomatis |
| Logbook | `mlogbook` | f-logbook.ts) | 2,7 / 2,0 / 0,2 / 0,3 | 62/62 | 58 |  | 0 | otomatis |
| Luka bakar 3D | `mlukabakar` | ada | 0,7 / 0,7 / 11,8 / 11,8 | 81/82 | 88 |  | 0 | otomatis |
| Mekanisme tanda klinis | `mtanda` | f-pato.ts) | 0,1 / 0,7 / 0,1 / 0,8 | 20/20 | 21 |  | 0 | otomatis |
| Mikrobiologi interaktif | `mmikro` | f-g7b.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 24/24 | 22 |  | 0 | otomatis |
| Mode baca | `mbinder` | f-binder.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 2/2 | 3 |  | 0 | otomatis |
| Mode bencana & KLB | `mbencana` | bencana.ts) | 0,3 / 0,3 / 0,5 / 0,6 | 33/33 | 33 |  | 0 | otomatis |
| Mode ronde (visite) | `mronde` | ronde.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 4/4 | 5 |  | 0 | otomatis |
| Monitor pasien | `mlayar` | ada | 0,2 / 0,2 / 0,2 / 0,2 | 8/8 | 9 |  | 0 | otomatis |
| Monitoring cairan | `mbalans` | baru setelah 5.13 | — / — / — / — | — | 5 |  | 0 | otomatis |
| MTBS & MTBM interaktif | `mmtbs` | f-g5.ts) | 1,8 / 20,5 / 0,1 / 13,4 | 44/44 | 45 |  | 0 | otomatis |
| Nama dagang → generik | `mmerek` | f-obat2.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 20/20 | 22 |  | 0 | otomatis |
| Nefrologi | `mnefro` | f-g2.ts) | 8,1 / 6,3 / 4,0 / 3,3 | 26/26 | 28 |  | 0 | otomatis |
| Neonatologi | `mneonat` | f-g2.ts) | 7,1 / 6,6 / 14,7 / 14,6 | 20/20 | 23 |  | 0 | otomatis |
| Obat | `medobat` | medis.ts) | 1,1 / 1,4 / 0,6 / 1,1 | 55/55 | 34 | 5, 6 | 0 | otomatis |
| Obat yang tidak boleh digerus | `mgerus` | f-obat2.ts) | 0,3 / 0,3 / 0,3 / 0,3 | 31/31 | 33 |  | 0 | otomatis |
| Obstetri | `mobstetri` | f-obs.ts) | 0,4 / 0,4 / 0,3 / 0,3 | 22/22 | 26 |  | 0 | otomatis |
| Opioid & paliatif | `mpaliatif` | f-g1.ts) | 13,1 / 11,2 / 18,4 / 17,3 | 21/21 | 22 |  | 0 | otomatis |
| Ortopedi & fraktur | `mortho` | f-g2.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 22/22 | 25 |  | 0 | otomatis |
| Papan bed & pulang | `mbed` | bed.ts) | 0,2 / 0,2 / 0,4 / 0,3 | 17/17 | 18 |  | 0 | otomatis |
| Pasien virtual | `mvpasien` | f-vpasien.ts) | 10,3 / 5,3 / 23,5 / 16,4 | 9/9 | 9 |  | 0 | otomatis |
| Pediatri | `mpediatri` | f-ped.ts) | 0,4 / 0,4 / 0,3 / 0,3 | 39/39 | 38 |  | 0 | otomatis |
| Pemeriksaan fisik | `medpf` | med-pfui.ts) | 6,6 / 6,5 / 2,2 / 2,2 | 342/342 | 64 | 8 | 0 | otomatis |
| Pemeriksaan neurologis | `mpfneuro` | baru setelah 5.13 | — / — / — / — | — | 35 |  | 0 | otomatis |
| Pendekatan keluhan utama | `mkeluhan` | f-g4.ts) | 1,7 / 2,2 / 2,6 / 3,0 | 15/15 | 15 |  | 0 | otomatis |
| Pengenceran obat IV | `mencer` | baru setelah 5.13 | — / — / — / — | — | 95 |  | 0 | otomatis |
| Penjaringan anak sekolah & BIAS | `msekolah` | f-g7b.ts) | 0,2 / 0,2 / 0,3 / 0,3 | 34/34 | 38 |  | 0 | otomatis |
| Penyakit | `medpenyakit` | medis3.ts) | 0,6 / 0,6 / 1,0 / 1,1 | 132/229 | 54 | 1–4 | 0 | otomatis |
| Penyakit kronis | `mkronis` | f-kronis.ts) | 0,2 / 0,2 / 0,3 / 0,2 | 10/10 | 14 |  | 0 | otomatis |
| Penyakit tropis | `mtropis` | f-tropis.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 32/32 | 33 |  | 0 | otomatis |
| Perkiraan harga resep | `mharga` | f-obat2.ts) | 0,3 / 0,3 / 0,6 / 0,5 | 13/13 | 14 |  | 0 | otomatis |
| Peta & pemantauan luka | `mluka` | f-g5.ts) | 0,2 / 0,2 / 18,3 / 16,1 | 11/11 | 9 |  | 0 | otomatis |
| Peta penyakit endemis | `mendemis` | f-g7b.ts) | 0,2 / 0,2 / 0,1 / 0,1 | 15/15 | 18 |  | 0 | otomatis |
| Pixel Clinic (game) | `mgame` | launcher.ts) | 7,4 / 7,1 / 25,7 / 25,3 | 5/5 | 14 |  | 0 | otomatis |
| Pola laboratorium | `mpolalab` | baru setelah 5.13 | — / — / — / — | — | 28 |  | 0 | otomatis |
| Poli Klinik | `mpoli` | poli.ts) | 0,7 / 0,7 / 1,3 / 1,2 | 28/28 | 33 |  | 0 | otomatis |
| Posyandu digital | `mposyandu` | f-posyandu.ts) | 1,6 / 1,1 / 2,2 / 1,8 | 24/24 | 24 |  | 0 | otomatis |
| PPI & APD | `mppi` | f-g6a.ts) | 2,9 / 3,3 / 6,0 / 6,5 | 19/19 | 18 |  | 0 | otomatis |
| Prosedur klinis | `mprosedur` | f-proc.ts) | 16,9 / 15,4 / 17,6 / 16,4 | 27/27 | 27 |  | 0 | otomatis |
| Pusat Gawat Darurat | `mgadar` | gadar.ts) | 1,7 / 1,9 / 3,4 / 4,2 | 41/41 | 41 |  | 0 | otomatis |
| Pusat kerja | `mpusat` | pusat.ts) | 0,5 / 0,5 / 1,0 / 1,1 | 1/1 | 179 |  | 0 | otomatis |
| Pusat tampilan | `mtampilan` | baru setelah 5.13 | — / — / — / — | — | 58 |  | 0 | otomatis |
| Racik salep & krim | `mracik` | racik.ts) | 1,2 / 1,4 / 2,0 / 2,2 | 76/76 | 76 |  | 0 | otomatis |
| Radiologi interaktif | `mradio` | f-g2.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 15/15 | 17 |  | 0 | otomatis |
| Rak buku & catatan | `mrak` | f-shelf.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 59/59 | 59 |  | 0 | otomatis |
| Rawat & CPPT | `medcppt` | rawat.ts) | 0,5 / 3,4 / 0,7 / 3,5 | 22/22 | 22 |  | 0 | otomatis |
| Regional Comparison | `mgeobanding` | page.ts) | 0,5 / 0,6 / 0,4 / 0,5 | 56/56 | 61 |  | 0 | otomatis |
| Rehab & olahraga | `mrehab` | baru setelah 5.13 | — / — / — / — | — | 27 |  | 0 | otomatis |
| Rekam pasien terpadu | `mpasien` | pasien.ts) | 0,2 / 0,2 / 0,3 / 0,3 | 21/21 | 21 |  | 0 | otomatis |
| Resep | `medresep` | medis3.ts) | 3,5 / 3,4 / 6,9 / 7,5 | 42/42 | 53 | 7 | 0 | otomatis |
| Resusitasi interaktif | `mresus` | resus.ts) | 0,3 / 0,2 / 0,3 / 0,3 | 22/22 | 22 |  | 0 | otomatis |
| Rujuk atau tuntas? | `mrujuk` | ada | 0,4 / 0,4 / 0,3 / 0,2 | 17/17 | 17 |  | 0 | otomatis |
| Sebelum tidur | `mtidur` | f-pribadi.ts) | 0,2 / 0,2 / 0,1 / 0,1 | 11/11 | 15 |  | 0 | otomatis |
| Serah terima & tugas jaga | `medjaga` | med-jaga.ts) | 8,2 / 7,3 / 11,0 / 10,2 | 30/30 | 30 |  | 0 | otomatis |
| Serah terima QR/SMS | `mqr` | f-qr.ts) | 2,0 / 2,4 / 3,2 / 3,7 | 15/15 | 15 |  | 0 | otomatis |
| Sertifikat kematian | `mkematian` | f-kematian.ts) | 0,6 / 0,6 / 2,2 / 2,2 | 38/38 | 39 |  | 0 | otomatis |
| Simulasi prosedur klinis | `mprosim` | f-g6a.ts) | 2,1 / 2,6 / 0,6 / 0,7 | 16/16 | 16 |  | 0 | otomatis |
| Simulator ventilator | `mventsim` | baru setelah 5.13 | — / — / — / — | — | 34 |  | 0 | otomatis |
| Sinkron PC & HP | `msinkron` | sync-ui.ts) | 0,2 / 0,2 / 0,3 / 0,3 | 10/10 | 5 |  | 0 | otomatis |
| SKP, SIP & STR | `mskp` | f-pribadi.ts) | 0,1 / 0,1 / 0,1 / 0,1 | 13/13 | 10 |  | 0 | otomatis |
| Skrining kanker | `mskrining` | f-g3.ts) | 0,2 / 0,1 / 0,1 / 0,1 | 9/9 | 13 |  | 0 | otomatis |
| Standar Kompetensi Dokter 2026 | `mskd` | f-skd26.ts) | 0,5 / 0,5 / 0,6 / 0,7 | 33/33 | 48 |  | 0 | otomatis |
| Studio Flashcard | `mflash` | studio.ts) | 0,6 / 0,7 / 1,0 / 1,2 | 15/15 | 24 | 11 | 0 | otomatis |
| Surat medis | `msurat` | f-surat.ts) | 4,6 / 3,8 / 9,7 / 8,2 | 12/12 | 13 |  | 0 | otomatis |
| Timer klinis | `mtimer` | baru setelah 5.13 | — / — / — / — | — | 34 |  | 0 | otomatis |
| Transfusi darah | `mtransfusi` | f-icu.ts) | 2,5 / 2,0 / 0,7 / 0,8 | 52/52 | 29 |  | 0 | otomatis |
| Tren lab | `mlabtren` | f-labtren.ts) | 3,2 / 2,6 / 5,5 / 4,9 | 15/15 | 14 |  | 0 | otomatis |
| Triase bencana | `mtriase` | f-triase.ts) | 4,0 / 3,5 / 7,8 / 7,2 | 18/18 | 19 |  | 0 | otomatis |
| Urologi | `muro` | f-g5.ts) | 6,5 / 5,9 / 3,0 / 3,0 | 23/23 | 25 |  | 0 | otomatis |
| USG POCUS | `mpocus` | med-anat.ts) | 0,8 / 0,8 / 0,6 / 0,6 | 17/17 | 18 |  | 0 | otomatis |
| Usia koreksi bayi prematur | `mkoreksi` | f-g7a.ts) | 4,8 / 4,3 / 9,9 / 9,7 | 14/14 | 20 |  | 0 | otomatis |
| Ventilator & O₂ | `mventilator` | f-icu.ts) | 0,2 / 0,2 / 0,2 / 0,2 | 25/25 | 33 |  | 0 | otomatis |
| Vertigo | `mvertigo` | f-g4.ts) | 8,8 / 8,8 / 11,2 / 11,3 | 29/29 | 27 |  | 0 | otomatis |
| Visum et repertum | `mvisum` | med-anat.ts) | 0,3 / 0,3 / 0,5 / 0,5 | 35/35 | 37 |  | 0 | otomatis |

## Bagian di dalam halaman

| Bagian | Pemeriksaan |
|---|---|
| 12 tab asli dan 4 tab tambahan detail penyakit | Dibuka di laptop dan HP; urutan sama dengan 5.13.0 |
| 8 tab monografi obat, 7 tab materi pemeriksaan fisik | Dibuka di laptop dan HP; urutan sama dengan 5.13.0 |
| 12 pusat kerja | Urutan isi dibandingkan otomatis |
| Dialog, laci, lembar bawah, popover | Fokus, Esc, dan tutup diuji di laptop dan HP |
| Keadaan kosong, memuat, galat | Komponen 5.13.0; galat jaringan diuji karena lingkungan uji tanpa internet |
