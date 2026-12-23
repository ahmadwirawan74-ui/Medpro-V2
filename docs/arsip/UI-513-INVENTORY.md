# UI-513-INVENTORY — inventaris tampilan MedPro 5.13.0

Sumber: tag `5.13.0` (commit 37eeb62) dari repositori, dijalankan di worktree terpisah (`git worktree add --detach … 5.13.0`). 151 halaman terdaftar di `PAGES` (src/hub-view.ts). Waktu render = navigasi sampai dua frame tergambar di harness (bukan Obsidian asli). Tangkapan layar: `all513/<id>-d.jpg` (1440×900) dan `-m.jpg` (390×844).

## Ciri visual 5.13 yang dipulihkan

- **Sidebar** biru tua (#1d2e75 → #0f1b4d) dengan kelompok datar *Belajar · Klinik & obat · Kerja harian*, ikon Lucide dalam kotak berwarna modul, chip *Terakhir dibuka*, kartu *Progres belajar* di bawah, tanpa pohon bertingkat.
- **Bilah atas**: kembali/maju, remah roti berikon, kapsul pencarian putih, *Pasien aktif*, bintang, lonceng, profil.
- **Kepala halaman**: banner biru bergradien (#2457e6 → #3b82f6 → #5b8cff, radius 22) dengan maskot SVG buatan sendiri (`src/ui/art.ts`: dokter, paru, kapsul, papan Rx, jantung, otak), kolom pencarian di dalam banner dan chip statistik.
- **Beranda**: banner sapaan + kutipan + *Mulai belajar sekarang* + pencarian; kartu Pomodoro ungu; strip pengumuman; baris 10 ikon *chubby* (akses cepat); Peta Kesehatan Indonesia.
- **Penyakit**: katalog satu kolom (chip Acak/Materi mendalam/Favorit/Terakhir dibuka, kutipan, *Bagian klinis* berikon organ, Arena belajar, daftar per sistem); materi dengan bilah alat (Daftar · n/N · Simpan · Tandai dipelajari · Mode hafalan · Dengarkan · Aa · Lainnya), kicker SISTEM · ICD, label SKDI/SKD, cincin progres, Gambar, INTINYA, empat kartu inti (Klinis kunci, Diagnosis, Terapi utama, Rujuk bila), baris aksi berwarna, tab materi berikon.
- **Tipografi**: MedPro Poppins (judul) + MedPro Inter (isi) — sama dengan 7.7.

## Daftar halaman

| Halaman | ID | Renderer (berkas) | Ikon | Warna | Render ms (desktop) | Simpul DOM | Elemen melewati tepi kanan HP (termasuk baris geser) |
|---|---|---|---|---|---|---|---|
| Alat periksa layar | `malat` | renderAlat (src/f-alat.ts) | eye | #0e7490 | 61 | 861 | 4 |
| Algoritme kegawatan bergambar | `malgo` | renderAlgo (src/resus.ts) | git-fork | #6366f1 | 48 | 929 | 4 |
| Analisis cairan tubuh (lab) | `mcairan` | renderCairan (src/f-g1.ts) | test-tube | #0891b2 | 44 | 967 | 4 |
| Anatomi 3D | `medanat` | renderAnatomy (src/med-anat.ts) | person-standing | #e11d48 | 310 | 1115 | 4 |
| Anestesi | `manestesi` | renderAnestesi (src/f-anestesi.ts) | syringe | #475569 | 51 | 1051 | 4 |
| Antibiotik empiris | `mantibiotik` | renderAbx (src/f-abx.ts) | shield-plus | #0f766e | 89 | 1543 | 4 |
| Antidot | `medtox` | renderMedTox (src/medis2.ts) | skull | #475569 | 90 | 1348 | 4 |
| Antikoagulan perioperatif | `mantikoag` | renderAntikoag (src/f-g1.ts) | droplet | #be123c | 58 | 1019 | 4 |
| Antrean poli (layar TV) | `mantrean` | renderAntrean (src/antrean.ts) | monitor | #0d9488 | 41 | 856 | 4 |
| Asesmen standar | `masesmen` | renderAsesmen (src/asesmen.ts) | clipboard-check | #0891b2 | 48 | 988 | 4 |
| Asma, PPOK & berhenti merokok | `mparu` | renderParu (src/f-g4.ts) | wind | #0284c7 | 52 | 1023 | 4 |
| Atlas kulit | `mkulit` | renderKulit (src/f-kulit.ts) | hand | #c2410c | 48 | 1078 | 4 |
| Atlas patofisiologi | `mpato` | renderPatoAtlas (src/f-pato.ts) | network | #7c3aed | 88 | 2063 | 4 |
| Atur menu | `msetmenu` | renderMenuSettings (src/nav-profile.ts) | sliders-horizontal | #475569 | 85 | 1698 | 4 |
| Auskultasi | `mauskultasi` | renderAusk (src/f-ausk.ts) | audio-lines | #e11d48 | 51 | 943 | 4 |
| Bagian klinis | `mbagian` | renderBagian (src/bagian.ts) | layout-grid | #7c3aed | 118 | 1196 | 4 |
| Bahasa daerah | `mbahasa` | renderBahasa (src/bahasa.ts) | languages | #ca8a04 | 58 | 1174 | 4 |
| Beranda | `med` | renderDashboard (src/pages/dashboard.ts) | home | #0d9488 | 172 | 2125 | 4 |
| Cairan, transfusi & nebulisasi | `mcairan37` | renderCairanHub (src/cairan.ts) | droplets | #0284c7 | 83 | 1305 | 4 |
| Catatan RemNote | `mremnote` | renderRemNote (src/rn/ui.ts) | book-marked | #7c3aed | 33 | 765 | 0 |
| Cek resep pintar | `mcekresep` | renderRxCheck (src/f-rxcheck.ts) | shield-check | #0e7490 | 58 | 1019 | 4 |
| Checklist keselamatan bedah WHO | `mbedahwho` | renderBedahWho (src/f-g7a.ts) | shield-check | #0f766e | 47 | 993 | 4 |
| Code Blue & algoritma | `mdarurat` | renderEmerg (src/f-emerg.ts) | siren | #dc2626 | 47 | 952 | 4 |
| Darurat laut | `mlaut` | renderLaut (src/f-laut.ts) | waves | #0369a1 | 47 | 906 | 4 |
| Dasbor praktik | `mdasbor` | renderDasbor (src/dasbor.ts) | bar-chart-3 | #7c3aed | 50 | 957 | 4 |
| Dermatom & nyeri alih | `mdermatom` | — | map | #8b5cf6 | 230 | 1151 | 4 |
| Dermatoskopi | `mdermo` | renderDermo (src/f-g7a.ts) | scan-search | #a16207 | 42 | 944 | 4 |
| Diagnosis banding | `mddx` | renderDdx (src/f-ddx.ts) | list-tree | #15803d | 45 | 921 | 4 |
| Diagnosis neurologi | `mneurodx` | renderNeuroDx (src/f-neurodx.ts) | brain-circuit | #7c3aed | 52 | 1000 | 4 |
| Disease Distribution | `mgeopenyakit` | — | biohazard | #dc2626 | 86 | 1407 | 4 |
| Dosis darurat anak | `medemerg` | renderMedEmerg (src/medis.ts) | heart-pulse | #dc2626 | 69 | 1201 | 4 |
| Dosis, puyer & racikan | `mdosis` | renderDosisHub (src/f-dosis2.ts) | calculator | #0d9488 | 113 | 1370 | 4 |
| Durasi tabung oksigen | `mo2` | renderO2 (src/f-g7a.ts) | cylinder | #0284c7 | 42 | 933 | 4 |
| EKG & radiologi | `medekg` | renderEkg (src/med-ekg.ts) | activity | #ef4444 | 48 | 957 | 4 |
| Ekspor RME, SATUSEHAT & PCare | `mrme` | renderRme (src/f-rme.ts) | database | #0e7490 | 39 | 860 | 4 |
| Elektroda & titik prosedur 3D | `melektroda` | renderAnatomy (src/med-anat.ts) | zap | #dc2626 | 1114 | 1146 | 4 |
| Endokrin praktis | `mendo` | renderEndo (src/f-g2.ts) | droplet | #f59e0b | 40 | 881 | 4 |
| Environmental Health | `mgeoling` | — | leaf | #16a34a | 82 | 1295 | 4 |
| Epidemiologi & KLB | `mepid` | renderEpid (src/f-g3.ts) | trending-up | #ea580c | 88 | 1045 | 4 |
| Epidemiology Analytics | `mgeoepid` | — | chart-line | #7c3aed | 102 | 1587 | 4 |
| Etika & medikolegal | `metik` | renderEtik (src/f-g6b.ts) | scale | #4f46e5 | 53 | 933 | 4 |
| Farmakologi | `medclass` | renderMedClass (src/medis2.ts) | book-open | #8b5cf6 | 170 | 1708 | 4 |
| Favorit | `mfavorit` | renderFavorit (src/pages/favorit.ts) | star | #d97706 | 58 | 948 | 4 |
| Fokus | `mpomodoro` | renderPomo (src/f-pomo.ts) | timer | #e11d48 | 46 | 845 | 1 |
| Frasa cepat | `mfrasa` | renderFrasa (src/frasa.ts) | zap | #ca8a04 | 58 | 1220 | 4 |
| Geriatri | `mgeriatri` | renderGeriatri (src/f-geriatri.ts) | accessibility | #a16207 | 57 | 1032 | 4 |
| Gigi & mulut | `mgigi` | renderGigi (src/f-g2.ts) | smile | #0ea5e9 | 46 | 917 | 4 |
| Gigitan ular & hewan | `mbisa` | renderBisa (src/f-g1.ts) | bug | #b91c1c | 53 | 1058 | 4 |
| Ginekologi | `mgine` | renderGine (src/f-g5.ts) | venus | #db2777 | 46 | 954 | 4 |
| Gizi klinik & diet | `mgiziklinis` | renderGizi (src/gizi.ts) | salad | #16a34a | 61 | 1065 | 4 |
| Healthcare Facilities | `mgeofaskes` | — | hospital | #2563eb | 96 | 1342 | 4 |
| Hematologi praktis | `mhemato` | renderHemato (src/f-g4.ts) | droplet | #b91c1c | 53 | 971 | 4 |
| Hipertensi & gagal jantung | `mkardio` | renderKardio (src/f-g4.ts) | heart-pulse | #e11d48 | 58 | 933 | 4 |
| HIV & IMS | `mhiv` | renderHiv (src/f-g2.ts) | shield-plus | #dc2626 | 43 | 900 | 4 |
| ICD & Fornas | `micd` | renderIcd (src/f-icd.ts) | file-badge | #4f46e5 | 56 | 887 | 4 |
| IGD | `migd` | renderIgd (src/igd.ts) | siren | #dc2626 | 100 | 1000 | 4 |
| Imunisasi kejar & vaksin dewasa | `mvaksin` | renderVaksin (src/f-g3.ts) | syringe | #16a34a | 36 | 832 | 4 |
| Indonesia Health Map | `mgeo` | — | map | #0b5bd3 | 85 | 1367 | 4 |
| Inspeksi kesehatan lingkungan | `mkesling` | renderKesling (src/f-g7b.ts) | trees | #15803d | 59 | 1112 | 4 |
| Interaksi & cek resep | `medinter` | tabHub (src/tab-hub.ts) | zap | #f97316 | 92 | 885 | 4 |
| Internsip (PIDI) | `minternsip` | renderIntern (src/internsip.ts) | graduation-cap | #0f766e | 45 | 892 | 4 |
| Jadwal imunisasi IDAI 2027 | `mimun` | renderImun27 (src/f-imun27.ts) | syringe | #0f766e | 58 | 1218 | 4 |
| Jadwal minum obat → WhatsApp | `mjadwalwa` | tabHub (src/tab-hub.ts) | alarm-clock | #16a34a | 46 | 879 | 4 |
| Jadwal obat saat puasa | `mpuasa` | renderPuasa (src/f-obat2.ts) | moon-star | #0f766e | 35 | 876 | 4 |
| Kabar buruk & surat empati | `mspikes` | renderSpikes (src/f-g7a.ts) | heart-handshake | #be185d | 75 | 884 | 4 |
| Kalender & agenda | `magenda` | renderAgenda (src/f-agenda.ts) | calendar-days | #4f46e5 | 69 | 1247 | 4 |
| Kalkulator klinis | `medtools` | renderKalkulator (src/f-kalk.ts) | gauge | #6366f1 | 73 | 1111 | 4 |
| Karier & PPDS | `mkarier` | renderKarier (src/karier.ts) | briefcase | #7c3aed | 46 | 931 | 4 |
| Kartu kasus media sosial | `mkartu` | renderKartu (src/f-pribadi.ts) | image | #db2777 | 60 | 898 | 4 |
| Kartu saku | `mkartusaku` | renderPocket (src/f-pocket.ts) | id-card | #0f766e | 76 | 1209 | 4 |
| Kasus klinis harian | `mkasus` | renderKasus (src/f-g6c.ts) | calendar-check | #ea580c | 48 | 861 | 4 |
| Kedokteran keluarga | `mkeluarga` | renderKeluarga (src/f-g6b.ts) | users | #16a34a | 53 | 966 | 4 |
| Kedokteran olahraga | `molahraga` | renderOlahraga (src/f-g7a.ts) | dumbbell | #ea580c | 45 | 947 | 4 |
| Kesehatan jiwa | `mjiwa` | renderJiwa (src/f-jiwa.ts) | brain-circuit | #7c3aed | 52 | 992 | 4 |
| Kesehatan kerja | `mkerja` | renderKerja (src/f-g3.ts) | hard-hat | #ca8a04 | 48 | 934 | 4 |
| Konsul DPJP (SBAR) | `mkonsul` | — | phone-call | #0891b2 | 49 | 934 | 4 |
| Kontak & jadwal | `mkontak` | renderKontak (src/f-kontak.ts) | contact | #0369a1 | 45 | 857 | 4 |
| Konversi steroid & tapering | `msteroid` | renderSteroid (src/steroid.ts) | pill | #d97706 | 54 | 994 | 4 |
| Kop surat & tanda tangan | `mkop` | renderKop (src/letterhead.ts) | stamp | #4338ca | 60 | 1066 | 4 |
| Kuis & latihan | `mlatihan` | renderLatihan (src/pages/latihan.ts) | list-checks | #0f9488 | 68 | 1158 | 4 |
| Kuis obat | `medquiz` | renderMedQuiz (src/medis2.ts) | target | #db2777 | 95 | 855 | 4 |
| Lab & AGD | `medlab` | renderLab (src/med-lab.ts) | flask-conical | #f59e0b | 64 | 903 | 4 |
| Layar edukasi ruang tunggu | `mkios` | renderKios (src/f-pribadi.ts) | monitor-play | #0891b2 | 44 | 897 | 0 |
| Leaflet & kartu obat | `mleaflet` | renderLeaflet (src/f-leaflet.ts) | newspaper | #ea580c | 89 | 935 | 4 |
| Lencana & jenjang karier | `mlevel` | renderLevel (src/f-pribadi.ts) | trophy | #ca8a04 | 60 | 1006 | 4 |
| Lesi neurologis | `mneuro` | — | brain | #6d28d9 | 378 | 1147 | 4 |
| Logbook | `mlogbook` | renderLogbook (src/f-logbook.ts) | notebook-pen | #9333ea | 47 | 943 | 4 |
| Luka bakar 3D | `mlukabakar` | — | flame | #ea580c | 1348 | 1184 | 4 |
| Luka kronis & kaki diabetik | `mluka` | renderLuka (src/f-g5.ts) | bandage | #c2410c | 41 | 936 | 4 |
| Mekanisme tanda klinis | `mtanda` | renderTanda (src/f-pato.ts) | lightbulb | #0f766e | 57 | 1118 | 4 |
| Mikrobiologi interaktif | `mmikro` | renderMikro (src/f-g7b.ts) | microscope | #7c3aed | 43 | 974 | 4 |
| Mode baca | `mbinder` | renderBinder (src/f-binder.ts) | book-open-text | #0f766e | 60 | 712 | 0 |
| Mode bencana & KLB | `mbencana` | renderBencana (src/bencana.ts) | siren | #b91c1c | 53 | 947 | 4 |
| Mode ronde (visite) | `mronde` | renderRonde (src/ronde.ts) | footprints | #0284c7 | 39 | 768 | 0 |
| Monitor pasien | `mlayar` | — | monitor | #16a34a | 61 | 780 | 0 |
| MTBS & MTBM interaktif | `mmtbs` | renderMtbs (src/f-g5.ts) | baby | #15803d | 46 | 954 | 4 |
| Nama dagang → generik | `mmerek` | renderMerek (src/f-obat2.ts) | tags | #9333ea | 38 | 853 | 4 |
| Nefrologi | `mnefro` | renderNefro (src/f-g2.ts) | filter | #0d9488 | 52 | 989 | 4 |
| Neonatologi | `mneonat` | renderNeonat (src/f-g2.ts) | baby | #db2777 | 51 | 953 | 4 |
| Obat | `medobat` | renderMedDrugs (src/medis.ts) | pill | #7c3aed | 671 | 4752 | 4 |
| Obat yang tidak boleh digerus | `mgerus` | renderGerus (src/f-obat2.ts) | ban | #dc2626 | 60 | 1147 | 4 |
| Obstetri | `mobstetri` | renderObs (src/f-obs.ts) | heart | #db2777 | 53 | 952 | 4 |
| Opioid & paliatif | `mpaliatif` | renderPaliatif (src/f-g1.ts) | heart-handshake | #7c3aed | 54 | 983 | 4 |
| Ortopedi & fraktur | `mortho` | renderOrtho (src/f-g2.ts) | bone | #a16207 | 40 | 912 | 4 |
| Papan bed & pulang | `mbed` | renderBed (src/bed.ts) | bed-double | #0284c7 | 39 | 897 | 4 |
| Pasien virtual | `mvpasien` | renderVPasien (src/f-vpasien.ts) | monitor-dot | #be123c | 37 | 845 | 4 |
| Pediatri | `mpediatri` | renderPed (src/f-ped.ts) | baby | #16a34a | 75 | 1262 | 4 |
| Pemeriksaan fisik | `medpf` | renderMedPf (src/med-pfui.ts) | scan-eye | #db2777 | 182 | 4058 | 4 |
| Pendekatan keluhan utama | `mkeluhan` | renderKeluhan (src/f-g4.ts) | git-branch | #2563eb | 35 | 804 | 4 |
| Penjaringan anak sekolah & BIAS | `msekolah` | renderSekolah (src/f-g7b.ts) | school | #2563eb | 83 | 1003 | 4 |
| Penyakit | `medpenyakit` | renderMedDisease (src/medis3.ts) | stethoscope | #16a34a | 360 | 4253 | 4 |
| Penyakit kronis | `mkronis` | renderKronis (src/f-kronis.ts) | heart-handshake | #be123c | 39 | 815 | 4 |
| Penyakit tropis | `mtropis` | renderTropis (src/f-tropis.ts) | bug | #65a30d | 54 | 1056 | 4 |
| Perkiraan harga resep | `mharga` | renderHarga (src/f-obat2.ts) | receipt | #16a34a | 75 | 907 | 4 |
| Peta penyakit endemis | `mendemis` | renderEndemis (src/f-g7b.ts) | map | #b45309 | 45 | 973 | 4 |
| Pixel Clinic (game) | `mgame` | renderGameLauncher (src/game/launcher.ts) | gamepad-2 | #7c3aed | 50 | 804 | 2 |
| Poli Klinik | `mpoli` | renderPoli (src/poli.ts) | stethoscope | #16a34a | 47 | 903 | 4 |
| Posyandu digital | `mposyandu` | renderPosyandu (src/f-posyandu.ts) | home | #16a34a | 42 | 894 | 4 |
| PPI & APD | `mppi` | renderPpi (src/f-g6a.ts) | shield-check | #0284c7 | 70 | 880 | 4 |
| Prosedur klinis | `mprosedur` | renderProc (src/f-proc.ts) | hand | #0d9488 | 85 | 1231 | 4 |
| Pusat Gawat Darurat | `mgadar` | renderGadar (src/gadar.ts) | siren | #e11d48 | 69 | 1199 | 4 |
| Pusat kerja | `mpusat` | renderPusat (src/pusat.ts) | layout-grid | #0ea5e9 | 50 | 781 | 0 |
| Racik salep & krim | `mracik` | renderRacik (src/racik.ts) | flask-conical | #db2777 | 84 | 1370 | 4 |
| Radiologi interaktif | `mradio` | renderRadio (src/f-g2.ts) | scan | #475569 | 42 | 920 | 4 |
| Rak buku & catatan | `mrak` | renderRak (src/f-shelf.ts) | library-big | #a3b800 | 143 | 1427 | 4 |
| Rawat & CPPT | `medcppt` | renderRawat (src/rawat.ts) | clipboard-list | #0ea5e9 | 61 | 920 | 4 |
| Regional Comparison | `mgeobanding` | renderGeoHealth (src/geo/page.ts) | git-compare | #0d9488 | 62 | 1126 | 4 |
| Rekam pasien terpadu | `mpasien` | renderPasien (src/pasien.ts) | contact | #0ea5e9 | 48 | 892 | 4 |
| Resep | `medresep` | renderMedRx (src/medis3.ts) | file-text | #0891b2 | 68 | 1122 | 4 |
| Resusitasi interaktif | `mresus` | renderResus (src/resus.ts) | heart-pulse | #e11d48 | 51 | 944 | 4 |
| Rujuk atau tuntas? | `mrujuk` | — | route | #7c3aed | 41 | 855 | 4 |
| Sebelum tidur | `mtidur` | renderTidur (src/f-pribadi.ts) | moon | #4338ca | 71 | 909 | 4 |
| Serah terima & tugas jaga | `medjaga` | renderJaga (src/med-jaga.ts) | repeat | #0284c7 | 40 | 949 | 4 |
| Serah terima QR/SMS | `mqr` | renderQr (src/f-qr.ts) | qr-code | #0f766e | 73 | 876 | 4 |
| Sertifikat kematian | `mkematian` | renderKematian (src/f-kematian.ts) | file-x-2 | #475569 | 56 | 955 | 4 |
| Simulasi prosedur klinis | `mprosim` | renderProsim (src/f-g6a.ts) | hand | #0d9488 | 81 | 954 | 4 |
| Sinkron PC & HP | `msinkron` | renderSync (src/sync-ui.ts) | cloud | #0284c7 | 40 | 877 | 4 |
| SKP, SIP & STR | `mskp` | renderSkp (src/f-pribadi.ts) | id-card | #0369a1 | 38 | 848 | 4 |
| Skrining kanker | `mskrining` | renderSkrining (src/f-g3.ts) | scan-search | #e11d48 | 40 | 908 | 4 |
| Standar Kompetensi Dokter 2026 | `mskd` | renderSkd26 (src/f-skd26.ts) | landmark | #1d4ed8 | 149 | 3194 | 4 |
| Studio Flashcard | `mflash` | renderStudio (src/fc/studio.ts) | layers | #7c3aed | 43 | 869 | 4 |
| Surat medis | `msurat` | renderSurat (src/f-surat.ts) | mail | #7c3aed | 42 | 881 | 4 |
| Transfusi | `mtransfusi` | renderTransfusi (src/f-icu.ts) | droplet | #b91c1c | 96 | 1306 | 4 |
| Tren lab | `mlabtren` | renderLabTren (src/f-labtren.ts) | chart-line | #d97706 | 76 | 857 | 4 |
| Triase bencana | `mtriase` | renderTriase (src/f-triase.ts) | users-round | #b91c1c | 40 | 909 | 4 |
| Urologi | `muro` | renderUro (src/f-g5.ts) | droplet | #0891b2 | 55 | 1090 | 4 |
| USG POCUS | `mpocus` | renderPocus (src/f-pocus.ts) / openAnatMode (src/med-anat.ts) | scan-line | #0f766e | 57 | 1123 | 4 |
| Usia koreksi bayi prematur | `mkoreksi` | renderKoreksi (src/f-g7a.ts) | baby | #db2777 | 42 | 886 | 4 |
| Ventilator & O₂ | `mventilator` | renderVent (src/f-icu.ts) | wind | #0284c7 | 93 | 1080 | 4 |
| Vertigo | `mvertigo` | renderVertigo (src/f-g4.ts) | rotate-3d | #7c3aed | 145 | 967 | 4 |
| Visum et repertum | `mvisum` | renderVisum (src/f-visum.ts) / openAnatMode (src/med-anat.ts) | scale | #334155 | 51 | 960 | 4 |
