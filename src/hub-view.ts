/**
 * MedPro All In One — tampilan utama (shell): navigasi samping (laptop) / laci (HP), kepala halaman, dan router.
 */
import { renderDosisHub, setDosisTab } from "./f-dosis2";
import { renderRacik } from "./racik";
import { renderSync } from "./sync-ui";
import { renderCairanHub } from "./cairan";
import { herbalTab } from "./obat-x";
import { setHubTab, tabHub } from "./tab-hub";
import { renderKalkulator, setKalkTab } from "./f-kalk";
import { ItemView, Platform, WorkspaceLeaf, setIcon } from "obsidian";
import { logoLockup, logoMark } from "./ui/logo";
import type MedProPlugin from "./main";
import { renderMedDrugs, renderMedEmerg, renderMedInter } from "./medis";
import { renderMedClass, renderMedQuiz, renderMedTox } from "./medis2";
import { renderMedDisease, renderMedRx } from "./medis3";
import { renderFavorit } from "./pages/favorit";
import { renderDashboard } from "./pages/dashboard";
import { renderGeoHealth } from "./geo/page";
import { sweepMaps } from "./geo/lib";
import { renderLatihan } from "./pages/latihan";
import { renderRemNote } from "./rn/ui";
import { renderStudio } from "./fc/studio";
import { renderRawat } from "./rawat";
import { renderAlgo, renderResus } from "./resus";
import { renderAntrean } from "./antrean";
import { renderPasien } from "./pasien";
import { renderBed } from "./bed";
import { renderDasbor } from "./dasbor";
import { renderSteroid } from "./steroid";
import { renderMedPf } from "./med-pfui";
import { renderAnatomy } from "./med-anat";
import { renderLab } from "./med-lab";
import { renderEkg } from "./med-ekg";
import { renderJaga } from "./med-jaga";
import { renderEmerg } from "./f-emerg";
import { renderProc } from "./f-proc";
import { renderLogbook } from "./f-logbook";
import { renderTransfusi, renderVent } from "./f-icu";
import { renderPed } from "./f-ped";
import { renderObs } from "./f-obs";
import { renderTropis } from "./f-tropis";
import { renderAbx } from "./f-abx";
import { renderKronis } from "./f-kronis";
import { renderLabTren } from "./f-labtren";
import { renderIcd } from "./f-icd";
import { renderRxCheck } from "./f-rxcheck";
import { renderImun27 } from "./f-imun27";
import { renderSurat } from "./f-surat";
import { renderDdx } from "./f-ddx";
import { renderKontak } from "./f-kontak";
import { renderPocket } from "./f-pocket";
import { renderAusk, stopAusk } from "./f-ausk";
import { openAnatMode, setAnatMode } from "./med-anat";
import { renderRak } from "./f-shelf";
import { renderBinder } from "./f-binder";
import { renderLaut } from "./f-laut";
import { renderTriase } from "./f-triase";
import { renderPocus } from "./f-pocus";
import { renderVPasien } from "./f-vpasien";
import { renderVisum } from "./f-visum";
import { renderKematian } from "./f-kematian";
import { renderJiwa } from "./f-jiwa";
import { renderGeriatri } from "./f-geriatri";
import { renderKulit } from "./f-kulit";
import { renderAlat } from "./f-alat";
import { renderLeaflet } from "./f-leaflet";
import { renderQr } from "./f-qr";
import { lcdMonitor } from "./f-monitor";
import { pageHead } from "./kit";
import { renderGizi } from "./gizi";
import { FORYOU, NAV_GROUPS, SPACES, spaceOf } from "./nav-spaces";
import { renderIgd } from "./igd";
import { renderGadar } from "./gadar";
import { renderPoli } from "./poli";
import { renderBisa, renderCairan, renderAntikoag, renderPaliatif } from "./f-g1";
import { renderOrtho, renderNeonat, renderEndo, renderNefro, renderHiv, renderGigi, renderRadio } from "./f-g2";
import { renderVaksin, renderSkrining, renderEpid, renderKerja } from "./f-g3";
import { renderKeluhan, renderVertigo, renderHemato, renderKardio, renderParu } from "./f-g4";
import { renderLuka, renderGine, renderUro, renderMtbs } from "./f-g5";
import { renderProsim, renderPpi } from "./f-g6a";
import { renderKeluarga, renderEtik } from "./f-g6b";
import { renderKasus } from "./f-g6c";
import { renderBagian } from "./bagian";
import { gameNav, renderGameLauncher } from "./game/launcher";
import { bumpUsage, corePages, isHidden, profileOf, topUsed } from "./nav-profile";
import { renderMenuSettings } from "./nav-profile";
import { renderTanda } from "./f-pato";
import { renderPatoAtlas } from "./f-pato";
import { renderSkd26 } from "./f-skd26";
import { renderTidur } from "./f-pribadi";
import { renderAgenda } from "./f-agenda";
import { renderPomo } from "./f-pomo";
import { mountFloat } from "./float";
import { mmss, onPomo, PHASE, pomo, remaining } from "./pomo";
import { renderKios } from "./f-pribadi";
import { renderKartu } from "./f-pribadi";
import { renderLevel } from "./f-pribadi";
import { renderSkp } from "./f-pribadi";
import "./f-cases2";
import { renderEndemis } from "./f-g7b";
import { renderMikro } from "./f-g7b";
import { renderKesling } from "./f-g7b";
import { renderSekolah } from "./f-g7b";
import { renderPosyandu } from "./f-posyandu";
import { renderSpikes } from "./f-g7a";
import { renderRehab } from "./rehab/ui";
import { renderBedahWho } from "./f-g7a";
import { renderKoreksi } from "./f-g7a";
import { renderOlahraga } from "./f-g7a";
import { renderDermo } from "./f-g7a";
import { renderO2 } from "./f-g7a";
import { renderJadwalWa } from "./f-obat2";
import { renderPuasa } from "./f-obat2";
import { renderGerus } from "./f-obat2";
import { renderHarga } from "./f-obat2";
import { renderMerek } from "./f-obat2";
import { renderRme } from "./f-rme";
import { renderKop } from "./letterhead";
import { renderAnestesi } from "./f-anestesi";
import { renderNeuroDx } from "./f-neurodx";
import { openQuickSearch } from "./nav-search";
import { afterRender, ctxChip, ctxPop } from "./smart";
import { openPusat, pusatOf, renderPusat } from "./pusat";
import { renderIntern } from "./internsip";
import { renderBahasa } from "./bahasa";
import { renderBencana } from "./bencana";
import { renderRonde } from "./ronde";
import { renderAsesmen } from "./asesmen";
import { frasaInput, renderFrasa } from "./frasa";
import { renderKarier } from "./karier";
import { enhancePage, settleAnimations } from "./v45";
import { SHORT, ofDay } from "./ui/quotes";
import { renderLogin } from "./license-ui";
import { isDarkNow, themeAttr } from "./theme";
import { moduleTools, workspaceHeader } from "./ui/v6/workspace";
import { dsRing } from "./ui/ds";
import { learnedCount } from "./dz-learn";
import { DISEASES } from "./med-dis";
import { avatarButton, bellButton, navLabel, notifications, topSearch } from "./ui/shell";
import { NAV_SECTIONS, navBlock, navGeoCard, navPusatGrid, navRecent } from "./ui/sidenav";

export const VIEW_TYPE_MEDPRO = "medpro-all-in-one";

export type Page = "med" | "medpenyakit" | "medanat" | "medpf" | "medobat" | "medclass" | "medcppt" | "medjaga" | "medresep" | "medlab" | "medekg" | "medcalc" | "medtools" | "medtox" | "medinter" | "medemerg" | "medquiz"
	| "mdarurat" | "minfus" | "mventilator" | "mtransfusi" | "mcairan37" | "migd" | "mpoli" | "mgadar" | "mresus" | "malgo" | "mantrean" | "mpusat" | "minternsip" | "mkonsul" | "mrujuk" | "mbahasa" | "mbencana" | "mronde" | "masesmen" | "mfrasa" | "mkarier" | "mpasien" | "mbed" | "mdasbor" | "msteroid" | "mcekresep" | "mlabtren" | "mkronis" | "msurat" | "mddx" | "mprosedur" | "mauskultasi"
	| "mobstetri" | "mpediatri" | "mimun" | "mtropis" | "mantibiotik" | "mlukabakar" | "mdermatom" | "mneuro" | "micd" | "mkartusaku" | "mlogbook" | "mkontak"
	| "mrak" | "mbinder" | "mlaut" | "mtriase" | "mpocus" | "mvpasien" | "mvisum" | "mkematian" | "mjiwa" | "mgeriatri" | "mkulit" | "malat" | "mleaflet" | "mqr" | "mlayar" | "msetmenu" | "mtanda" | "mpato" | "mskd" | "mtidur" | "mkios" | "mkartu" | "mlevel" | "mskp" | "mendemis" | "mmikro" | "mkesling" | "msekolah" | "mposyandu" | "mspikes" | "mbedahwho" | "mkoreksi" | "molahraga" | "mrehab" | "mdermo" | "mo2" | "mjadwalwa" | "mpuasa" | "mgerus" | "mharga" | "mmerek" | "mrme" | "mkop" | "msinkron" | "magenda" | "mpomodoro"
	| "mgiziklinis" | "mdosis" | "mracik" | "manestesi" | "mneurodx" | "melektroda" | "mbisa" | "mcairan" | "mskor" | "mantikoag" | "mpaliatif" | "mortho" | "mneonat" | "mendo" | "mnefro" | "mhiv" | "mgigi" | "mradio" | "mvaksin" | "mskrining" | "mepid" | "mkerja" | "mkeluhan" | "mvertigo" | "mhemato" | "mkardio" | "mparu" | "mluka" | "mgine" | "muro" | "mmtbs" | "mprosim" | "mppi" | "mkeluarga" | "metik" | "mkasus" | "mbagian" | "mgame" | "mfavorit" | "mlatihan"
	| "mgeo" | "mgeopenyakit" | "mgeofaskes" | "mgeoepid" | "mgeoling" | "mgeobanding" | "mremnote" | "mflash";
/** Halaman yang membuka atlas 3D pada mode klinis tertentu. */
const ANAT_MODE: Partial<Record<Page, "bakar" | "dermatom" | "neuro" | "lead">> = { mlukabakar: "bakar", mdermatom: "dermatom", mneuro: "neuro", melektroda: "lead" };

export const PAGES: Partial<Record<Page, { label: string; icon: string; desc: string; color: string }>> = {
	med: { label: "Beranda", icon: "home", desc: "Cari apa saja: penyakit, obat, anatomi, pemeriksaan fisik, pasien & alat klinis", color: "#0d9488" },
	medpenyakit: { label: "Penyakit", icon: "stethoscope", desc: "960 penyakit + label SKD 2026 (tuntas / awal & rujuk): definisi hingga tata laksana & resep", color: "#16a34a" },
	medanat: { label: "Anatomi 3D", icon: "person-standing", desc: "Atlas anatomi 3D Z-Anatomy: ±1.800 struktur, terhubung ke penyakit & pemeriksaan", color: "#e11d48" },
	medpf: { label: "Pemeriksaan fisik", icon: "scan-eye", desc: "Materi pemeriksaan fisik lengkap sesuai SKDI 2019: langkah, OSCE & temuan abnormal", color: "#db2777" },
	medobat: { label: "Obat", icon: "pill", desc: "Database obat: dosis, cara pakai, kontraindikasi, kehamilan, interaksi", color: "#7c3aed" },
	medclass: { label: "Farmakologi", icon: "book-open", desc: "Golongan obat: mekanisme, prototipe, efek samping, mutiara klinis", color: "#8b5cf6" },
	medcppt: { label: "Rawat & CPPT", icon: "clipboard-list", desc: "Papan visite, CPPT (SOAP), tugas jaga & serah terima SBAR dalam satu alur", color: "#0ea5e9" },
	medjaga: { label: "Serah terima & tugas jaga", icon: "repeat", desc: "Serah terima SBAR + I-PASS per tingkat keparahan, read-back, mode presentasi, tugas jaga", color: "#0284c7" },
	medresep: { label: "Resep", icon: "file-text", desc: "Resep lengkap berdasarkan penyakit, dosis anak otomatis, ekspor PDF", color: "#0891b2" },
	medlab: { label: "Lab & AGD", icon: "flask-conical", desc: "Nilai rujukan lab, analisis gas darah, anion gap, koreksi elektrolit", color: "#f59e0b" },
	medekg: { label: "EKG & radiologi", icon: "activity", desc: "Baca EKG sistematis dengan contoh gelombang, kalkulator QTc/aksis, foto toraks", color: "#ef4444" },
	medtools: { label: "Kalkulator klinis", icon: "gauge", desc: "Satu halaman: cairan & infus anak/dewasa (rumatan, dehidrasi, syok, DBD, luka bakar, tetesan), ginjal, IMT/BSA, elektrolit, syringe pump, skor klinis, insulin/heparin/kalium drip", color: "#6366f1" },
	medtox: { label: "Antidot", icon: "skull", desc: "Keracunan & antidot dengan kalkulator dosis tiap antidot", color: "#475569" },
	medinter: { label: "Interaksi & cek resep", icon: "zap", desc: "Cek interaksi & duplikasi beberapa obat sekaligus + cek resep pintar (alergi, dosis maks, ginjal, hamil)", color: "#f97316" },
	medemerg: { label: "Dosis darurat anak", icon: "heart-pulse", desc: "Dosis resusitasi & kejang anak berdasarkan berat badan", color: "#dc2626" },
	medquiz: { label: "Kuis obat", icon: "target", desc: "Kuis farmakologi otomatis dari database obat", color: "#db2777" },
	mdarurat: { label: "Code Blue & algoritma", icon: "siren", desc: "Pencatat Code Blue (timer RJP & epinefrin) + algoritma ACLS, anafilaksis, kejang, KAD", color: "#dc2626" },
	mventilator: { label: "Ventilator & O₂", icon: "wind", desc: "Setelan awal ventilator (ARDS), FiO₂ alat oksigen, HFNC & indeks ROX, penyesuaian dari AGD", color: "#0284c7" },
	mtransfusi: { label: "Transfusi", icon: "droplet", desc: "Kebutuhan PRC/TC/FFP/kriopresipitat, golongan darah, reaksi transfusi, pembalikan antikoagulan", color: "#b91c1c" },
	mcekresep: { label: "Cek resep pintar", icon: "shield-check", desc: "Alergi, duplikasi, dosis maksimal, ginjal, kehamilan, & interaksi dalam satu panel", color: "#0e7490" },
	mlabtren: { label: "Tren lab", icon: "chart-line", desc: "Grafik lab serial per pasien; nilai abnormal ditandai; masuk ke SBAR & PDF", color: "#d97706" },
	mkronis: { label: "Penyakit kronis", icon: "heart-handshake", desc: "Kartu Prolanis DM, hipertensi, PGK: grafik, status target, pengingat kontrol", color: "#be123c" },
	msurat: { label: "Surat medis", icon: "mail", desc: "Keterangan sakit, rujukan BPJS, keterangan sehat, informed consent, resume medis → PDF", color: "#7c3aed" },
	mddx: { label: "Diagnosis banding", icon: "list-tree", desc: "Masukkan gejala & temuan → kemungkinan penyakit dari 960 penyakit SKDI", color: "#15803d" },
	mprosedur: { label: "Prosedur klinis", icon: "hand", desc: "22 tindakan: RJP & AED, resusitasi neonatus, infus, injeksi, EKG, kateter, jahit, sirkumsisi, abses, tampon — langkah, latihan & checklist", color: "#0d9488" },
	mauskultasi: { label: "Auskultasi", icon: "audio-lines", desc: "Simulasi bunyi jantung & paru sintetis, fonokardiogram, titik auskultasi 3D, kuis", color: "#e11d48" },
	mobstetri: { label: "Obstetri", icon: "heart", desc: "HPL & usia kehamilan, partograf digital, ANC, skor Bishop, obat saat hamil & menyusui", color: "#db2777" },
	mpediatri: { label: "Pediatri", icon: "baby", desc: "Grafik pertumbuhan WHO & CDC (z-score), imunisasi IDAI, milestone, KPSP", color: "#16a34a" },
	mtropis: { label: "Penyakit tropis", icon: "bug", desc: "Malaria, TB (OAT KDT), kusta (MDT), cairan DBD, profilaksis rabies — pedoman Kemenkes", color: "#65a30d" },
	mantibiotik: { label: "Antibiotik empiris", icon: "shield-plus", desc: "Pilihan per infeksi, alternatif alergi, dosis ginjal, antibiogram lokal", color: "#0f766e" },
	mlukabakar: { label: "Luka bakar 3D", icon: "flame", desc: "Oles area luka bakar di model 3D → %TBSA, cairan Parkland, kriteria rujuk", color: "#ea580c" },
	mdermatom: { label: "Dermatom & nyeri alih", icon: "map", desc: "Peta dermatom di kulit 3D, nyeri alih organ, kuis dermatom", color: "#8b5cf6" },
	mneuro: { label: "Lesi neurologis", icon: "brain", desc: "Pilih defisit → lokasi lesi & pembuluh darah disorot di otak 3D", color: "#6d28d9" },
	micd: { label: "ICD & Fornas", icon: "file-badge", desc: "Kode ICD-10 & ICD-9-CM untuk klaim BPJS, status Formularium Nasional", color: "#4f46e5" },
	mkartusaku: { label: "Kartu saku", icon: "id-card", desc: "PDF kartu saku: dosis darurat sesuai BB, skor, nilai lab, algoritma singkat", color: "#0f766e" },
	mlogbook: { label: "Logbook", icon: "notebook-pen", desc: "Logbook internsip/koas: kasus & tindakan, kompetensi, rekap stase, PDF portofolio", color: "#9333ea" },
	mgiziklinis: { label: "Gizi klinik & diet", icon: "salad", desc: "Target kalori per tujuan (turun/jaga/naik BB, otot), pilihan diet, menu 14 hari + daftar belanja, pantau BB & air, olahraga, bahan penukar, diet medis", color: "#16a34a" },
	mracik: { label: "Racik salep & krim", icon: "flask-conical", desc: "Racikan topikal interaktif: 16 contoh racikan, gram bahan & basis ad otomatis, cek kadar & keamanan, kebutuhan gram (FTU), aturan pakai, etiket & resep", color: "#db2777" },
	mdosis: { label: "Dosis, puyer & racikan", icon: "calculator", desc: "Satu halaman: dosis per BB (mL, tablet, resep), puyer otomatis, racik salep & krim, ginjal & hati, konversi obat, tapering, obat program, dosis darurat anak, obat yang tidak boleh digerus, dosis manual, TDM", color: "#0d9488" },
	manestesi: { label: "Anestesi", icon: "syringe", desc: "ASA, jalan napas sulit, ETT/LMA, obat induksi, regional & lokal, cairan, kartu krisis", color: "#475569" },
	mneurodx: { label: "Diagnosis neurologi", icon: "brain-circuit", desc: "Tiga pilar: klinis → topis → etiologis, dengan alur pemeriksaan", color: "#7c3aed" },
	mbisa: { label: "Gigitan ular & hewan", icon: "bug", desc: "Identifikasi bisa hemotoksik/neurotoksik, uji 20WBCT, dosis SABU, imobilisasi, tanda bahaya", color: "#b91c1c" },
	mcairan: { label: "Analisis cairan tubuh (lab)", icon: "test-tube", desc: "Pleura (kriteria Light), LCS, asites (SAAG & PMN), urinalisis, analisis sperma WHO", color: "#0891b2" },
	mantikoag: { label: "Antikoagulan perioperatif", icon: "droplet", desc: "Kapan stop & mulai lagi warfarin, DOAC, LMWH, antiplatelet; bridging & agen pembalik", color: "#be123c" },
	mpaliatif: { label: "Opioid & paliatif", icon: "heart-handshake", desc: "Kalkulator morfin ekuivalen & rotasi opioid, tangga analgesik WHO, gejala akhir hayat", color: "#7c3aed" },
	mortho: { label: "Ortopedi & fraktur", icon: "bone", desc: "Ottawa ankle/knee, Salter-Harris, Gustilo, bidai & gips, sindrom kompartemen", color: "#a16207" },
	mneonat: { label: "Neonatologi", icon: "baby", desc: "Ambang fototerapi AAP 2022, cairan & GIR neonatus, BBLR & kanguru, timer resusitasi neonatus", color: "#db2777" },
	mendo: { label: "Endokrin praktis", icon: "droplet", desc: "Titrasi insulin basal-bolus, DM saat puasa Ramadan, stress-dose steroid, krisis tiroid (Burch-Wartofsky)", color: "#f59e0b" },
	mnefro: { label: "Nefrologi", icon: "filter", desc: "AKI prerenal/renal/postrenal, FENa & FEUrea, eGFR Schwartz & CKD-EPI, indikasi dialisis", color: "#0d9488" },
	mhiv: { label: "HIV & IMS", icon: "shield-plus", desc: "PEP & PrEP, tata laksana IMS sindromik, sifilis VDRL/TPHA, ARV ibu hamil", color: "#dc2626" },
	mgigi: { label: "Gigi & mulut", icon: "smile", desc: "Pulpitis, abses & angina Ludwig, rujukan ekstraksi, dosis analgesik & antibiotik odontogenik", color: "#0ea5e9" },
	mradio: { label: "Radiologi interaktif", icon: "scan", desc: "Sistematika CT kepala (ASPECTS), BNO 3 posisi, foto fraktur + kasus latihan beranotasi", color: "#475569" },
	mimun: { label: "Jadwal imunisasi IDAI 2027", icon: "syringe", desc: "Tabel interaktif 0–18 tahun, status per anak dari tanggal lahir, jadwal berikutnya, WA orang tua & kartu PDF", color: "#0f766e" },
	mvaksin: { label: "Imunisasi kejar & vaksin dewasa", icon: "syringe", desc: "Jadwal kejar otomatis dari tanggal lahir & riwayat, vaksin dewasa, umrah/haji, profilaksis malaria", color: "#16a34a" },
	mskrining: { label: "Skrining kanker", icon: "scan-search", desc: "IVA & Pap smear, SADANIS & mamografi, kolorektal FIT/kolonoskopi, alur rujukan", color: "#e11d48" },
	mepid: { label: "Epidemiologi & KLB", icon: "trending-up", desc: "Langkah penyelidikan KLB, attack rate & CFR, kurva epidemi otomatis, laporan W1 & W2", color: "#ea580c" },
	mgeo: { label: "Indonesia Health Map", icon: "map", desc: "GeoHealth: peta interaktif 38 provinsi & 514 kab/kota dengan data epidemiologi resmi Kemenkes 2021–2025 (TBC, malaria, HIV, kusta, KIA, lingkungan)", color: "#0b5bd3" },
	mgeopenyakit: { label: "Disease Distribution", icon: "biohazard", desc: "GeoHealth: sebaran penyakit per wilayah — koroplet per 100.000 penduduk, lingkaran jumlah kasus, heatmap, tren & peringkat", color: "#dc2626" },
	mgeofaskes: { label: "Healthcare Facilities", icon: "hospital", desc: "GeoHealth: jumlah & rasio puskesmas per provinsi (Kemenkes 2021–2025), titik fasilitas impor, area jangkauan, wilayah minim akses", color: "#2563eb" },
	mgeoepid: { label: "Epidemiology Analytics", icon: "chart-line", desc: "GeoHealth: tabel & sebaran indikator semua wilayah, median/rentang, normalisasi per penduduk", color: "#7c3aed" },
	mgeoling: { label: "Environmental Health", icon: "leaf", desc: "GeoHealth: air minum layak, sanitasi layak & rumah layak huni per provinsi 2023–2025, ditambah data impor", color: "#16a34a" },
	mgeobanding: { label: "Regional Comparison", icon: "git-compare", desc: "GeoHealth: bandingkan hingga 4 provinsi/kab-kota berdampingan pada semua indikator", color: "#0d9488" },
	mkerja: { label: "Kesehatan kerja", icon: "hard-hat", desc: "Surat laik kerja, laik terbang, laik menyelam, penyakit akibat kerja, paparan bising NAB/TWA", color: "#ca8a04" },
	mkeluhan: { label: "Pendekatan keluhan utama", icon: "git-branch", desc: "Algoritma bercabang: nyeri dada, sesak, sakit kepala (SNOOP10), sinkop, nyeri punggung, demam anak", color: "#2563eb" },
	mvertigo: { label: "Vertigo", icon: "rotate-3d", desc: "HINTS sentral vs perifer, Dix-Hallpike, simulasi manuver Epley 3D", color: "#7c3aed" },
	mhemato: { label: "Hematologi praktis", icon: "droplet", desc: "Anemia menurut MCV, indeks Mentzer & retikulosit, apusan darah tepi, trombositopenia & pansitopenia", color: "#b91c1c" },
	mkardio: { label: "Hipertensi & gagal jantung", icon: "heart-pulse", desc: "Pilihan antihipertensi per komorbid, risiko KV WHO, titrasi 4 pilar GDMT gagal jantung", color: "#e11d48" },
	mparu: { label: "Asma, PPOK & berhenti merokok", icon: "wind", desc: "GINA & GOLD, skor ACT/CAT, pemilihan inhaler, konseling 5A/5R, Fagerström & NRT", color: "#0284c7" },
	mluka: { label: "Luka kronis & kaki diabetik", icon: "bandage", desc: "Wagner & PEDIS, skala Braden, pemilihan balutan modern (konsep TIME)", color: "#c2410c" },
	mgine: { label: "Ginekologi", icon: "venus", desc: "PALM-COEIN, kontrasepsi darurat, menopause, keputihan fisiologis vs patologis", color: "#db2777" },
	muro: { label: "Urologi", icon: "droplet", desc: "IPSS & QoL, retensi urin akut, jenis & ukuran kateter, batu saluran kemih", color: "#0891b2" },
	mmtbs: { label: "MTBS & MTBM interaktif", icon: "baby", desc: "Klasifikasi warna otomatis (merah/kuning/hijau) → tindakan, dosis, konseling ibu", color: "#15803d" },
	mprosim: { label: "Simulasi prosedur klinis", icon: "hand", desc: "NGT, kateter urin, infus, jahit luka: visual, langkah kritis, uji urutan dengan skor", color: "#0d9488" },
	mppi: { label: "PPI & APD", icon: "shield-check", desc: "Urutan memakai/melepas APD beranimasi, jenis isolasi, kebersihan tangan, bundel infeksi", color: "#0284c7" },
	mkeluarga: { label: "Kedokteran keluarga", icon: "users", desc: "Genogram interaktif, Family APGAR, kunjungan rumah, laporan pembinaan keluarga", color: "#16a34a" },
	metik: { label: "Etika & medikolegal", icon: "scale", desc: "Persetujuan/penolakan tindakan, rahasia kedokteran, format visum, ringkasan UU 17/2023", color: "#4f46e5" },
	mkasus: { label: "Kasus klinis harian", icon: "calendar-check", desc: "71 kasus bergilir: 1 kasus setiap hari lintas spesialisasi, pembahasan, streak & XP", color: "#ea580c" },
	mgame: { label: "Pixel Clinic (game)", icon: "gamepad-2", desc: "Game simulasi klinik: semua penyakit SKDI 4A/3A/3B jadi pasien — anamnesis, PF, penunjang, resep, tindakan & rujukan (tab tersendiri)", color: "#7c3aed" },
	mfavorit: { label: "Favorit", icon: "star", desc: "Semua yang Anda simpan: penyakit, obat, alat & kalkulator, kartu darurat, plus terakhir dibuka", color: "#d97706" },
	mflash: { label: "Studio Flashcard", icon: "layers", desc: "Flashcard dari materi apa saja (penyakit, obat, pemfis, RemNote, catatan Obsidian, gambar) — berurutan atau acak, dijadwalkan FSRS, pengingat & sinkron antarperangkat", color: "#7c3aed" },
	mremnote: { label: "Catatan RemNote", icon: "book-marked", desc: "Catatan RemNote-mu sebagai materi tambahan: tertaut ke penyakit, kartu hafalan (cloze & image occlusion), kuis dari catatan", color: "#7c3aed" },
	mlatihan: { label: "Kuis & latihan", icon: "list-checks", desc: "Arena kuis penyakit, obat, PF & prosedur: kuis kilat, benar/salah, kasus misteri, kartu ulang berjarak, latihan per sistem", color: "#0f9488" },
	mbagian: { label: "Bagian klinis", icon: "layout-grid", desc: "11 bagian (Psikiatri s.d. Integumen): 36 alat interaktif bergambar, penyakit, keterampilan SKDI & latihan per bagian", color: "#7c3aed" },
	msetmenu: { label: "Atur menu", icon: "sliders-horizontal", desc: "Pilih profil kerja, sembunyikan menu yang tidak dipakai, mode ringkas", color: "#475569" },
	mtanda: { label: "Mekanisme tanda klinis", icon: "lightbulb", desc: "Mengapa tanda/gejala muncul: tanda kunci, temuan EKG & mekanisme gejala seluruh penyakit", color: "#0f766e" },
	mpato: { label: "Atlas patofisiologi", icon: "network", desc: "Mindmap mekanisme semua penyakit + latihan menyusun alur patofisiologi", color: "#7c3aed" },
	mskd: { label: "Standar Kompetensi Dokter 2026", icon: "landmark", desc: "SKD 2026 (KKI): 505 penyakit tuntas/rujuk, 518 keterampilan & 119 prosedur klinis", color: "#1d4ed8" },
	mtidur: { label: "Sebelum tidur", icon: "moon", desc: "3 hal yang dipelajari hari ini + 1 pertanyaan kilat", color: "#4338ca" },
	mkios: { label: "Layar edukasi ruang tunggu", icon: "monitor-play", desc: "Slide edukasi kesehatan berputar otomatis di TV ruang tunggu (layar penuh)", color: "#0891b2" },
	mkartu: { label: "Kartu kasus media sosial", icon: "image", desc: "Kasus menarik dianonimkan otomatis jadi gambar 1080×1350 untuk Instagram/Threads", color: "#db2777" },
	mlevel: { label: "Lencana & jenjang karier", icon: "trophy", desc: "Naik level Mahasiswa → Koas → Internsip → Dokter Umum → Konsulen dari aktivitas belajar", color: "#ca8a04" },
	mskp: { label: "SKP, SIP & STR", icon: "id-card", desc: "Catat SKP, kecukupan SKP untuk perpanjangan SIP, pengingat sebelum SIP/sertifikat habis", color: "#0369a1" },
	mendemis: { label: "Peta penyakit endemis", icon: "map", desc: "Malaria, DBD, filariasis, kusta, rabies, schistosomiasis per provinsi", color: "#b45309" },
	mmikro: { label: "Mikrobiologi interaktif", icon: "microscope", desc: "Pewarnaan Gram & bentuk kuman → dugaan bakteri & antibiotik empiris", color: "#7c3aed" },
	mkesling: { label: "Inspeksi kesehatan lingkungan", icon: "trees", desc: "Rumah sehat, inspeksi sumur, jamban sehat & 5 pilar STBM", color: "#15803d" },
	msekolah: { label: "Penjaringan anak sekolah & BIAS", icon: "school", desc: "Formulir pemeriksaan murid (IMT/U, TB/U, mata, gigi) + jadwal BIAS", color: "#2563eb" },
	mposyandu: { label: "Posyandu digital", icon: "home", desc: "Penimbangan, status N/T (KBM), BB/U, rekap SKDN bulanan & CSV", color: "#16a34a" },
	mspikes: { label: "Kabar buruk & surat empati", icon: "heart-handshake", desc: "SPIKES, kalimat empatik, permintaan maaf terbuka, surat ucapan duka", color: "#be185d" },
	mbedahwho: { label: "Checklist keselamatan bedah WHO", icon: "shield-check", desc: "Sign in, time out, sign out interaktif → PDF", color: "#0f766e" },
	mkoreksi: { label: "Usia koreksi bayi prematur", icon: "baby", desc: "Usia kronologis, PMA & usia koreksi untuk tumbuh kembang dan imunisasi", color: "#db2777" },
	mrehab: { label: "Rehab & olahraga", icon: "dumbbell", desc: "Program rehabilitasi 23 kondisi, pustaka 1.185 latihan bergambar, pemutar sesi, resep FITT-VP, tes fungsional & jurnal", color: "#0d9488" },
	molahraga: { label: "Kedokteran olahraga", icon: "dumbbell", desc: "PAR-Q+, evaluasi pra-partisipasi, resep FITT & zona denyut, cedera olahraga", color: "#ea580c" },
	mdermo: { label: "Dermatoskopi", icon: "scan-search", desc: "ABCD (Total Dermoscopy Score) & 7-point checklist — lesi jinak vs ganas", color: "#a16207" },
	mo2: { label: "Durasi tabung oksigen", icon: "cylinder", desc: "Berapa menit tabung O₂ bertahan pada aliran tertentu — transport & rujukan", color: "#0284c7" },
	mjadwalwa: { label: "Jadwal minum obat → WhatsApp", icon: "alarm-clock", desc: "Jam minum obat harian & saat puasa Ramadan, aturan makan & tanda bahaya jadi pesan WA siap kirim", color: "#16a34a" },
	mpuasa: { label: "Jadwal obat saat puasa", icon: "moon-star", desc: "Atur obat rutin ke sahur, berbuka & malam selama Ramadan + pesan WA", color: "#0f766e" },
	mgerus: { label: "Obat yang tidak boleh digerus", icon: "ban", desc: "Lepas lambat, salut enterik, kapsul khusus — alternatif untuk NGT & puyer anak", color: "#dc2626" },
	mharga: { label: "Perkiraan harga resep", icon: "receipt", desc: "Estimasi biaya obat generik per resep; tabel harga bisa disesuaikan apotek/e-katalog", color: "#16a34a" },
	mmerek: { label: "Nama dagang → generik", icon: "tags", desc: "Ketik merek obat Indonesia → zat aktif, sediaan, dosis & halaman obat", color: "#9333ea" },
	mrme: { label: "Ekspor RME, SATUSEHAT & PCare", icon: "database", desc: "FHIR SATUSEHAT, bridging PCare BPJS, CSV untuk eClinic/DoctorTool/SIMKlinik", color: "#0e7490" },
	magenda: { label: "Kalender & agenda", icon: "calendar-days", desc: "Kalender jaga, kontrol pasien, ujian & stase, to-do & kebiasaan, pengingat, rekap bulanan & peta aktivitas", color: "#4f46e5" },
	mpomodoro: { label: "Fokus", icon: "timer", desc: "Timer fokus 25/5–90/20, topik SKDI, kuis kilat, kartu ulang, musik latar & statistik belajar", color: "#e11d48" },
	mpasien: { label: "Rekam pasien terpadu", icon: "contact", desc: "Satu profil per pasien: CPPT, IGD, Poli, resep, lab, foto & tugas di garis waktu + skor klinis & penyesuaian dosis ginjal/hati otomatis", color: "#0ea5e9" },
	mbed: { label: "Papan bed & pulang", icon: "bed-double", desc: "Denah bangsal visual (kosong, terisi, rencana pulang, isolasi) + checklist & ringkasan pasien pulang (PDF)", color: "#0284c7" },
	mdasbor: { label: "Dasbor praktik", icon: "bar-chart-3", desc: "Jumlah pasien, diagnosis terbanyak, IGD/Poli/rawat, lama rawat, kasus SKD untuk logbook — per minggu/bulan/tahun", color: "#7c3aed" },
	msteroid: { label: "Konversi steroid & tapering", icon: "pill", desc: "Ekuivalensi kortikosteroid, potensi glukokortikoid/mineralokortikoid, jadwal turun dosis siap cetak/WA", color: "#d97706" },
	minternsip: { label: "Internsip (PIDI)", icon: "graduation-cap", desc: "Dasbor internsip: portofolio kasus A–F, UKM puskesmas, mini project, konsul DPJP, rujuk/tuntas & laporan kinerja", color: "#0f766e" },
	mkonsul: { label: "Konsul DPJP (SBAR)", icon: "phone-call", desc: "Susun pesan konsul SBAR dari data pasien, kirim WA, lalu catat advis DPJP ke CPPT (TBaK)", color: "#0891b2" },
	mrujuk: { label: "Rujuk atau tuntas?", icon: "route", desc: "Cek tingkat kompetensi SKDI & kriteria TACC — boleh dirujuk atau wajib tuntas di layanan primer, plus alasan rujukan", color: "#7c3aed" },
	mbahasa: { label: "Bahasa daerah", icon: "languages", desc: "Frasa anamnesis & edukasi pasien dalam bahasa Jawa, Sunda, Bugis, Makassar, Minang & Banjar — tampil besar untuk pasien", color: "#ca8a04" },
	mronde: { label: "Mode ronde (visite)", icon: "footprints", desc: "Visite pasien satu per satu: tren TTV, lab, FAST HUGS BID, rencana → tugas, kesiapan pulang → CPPT sekali ketuk", color: "#0284c7" },
	masesmen: { label: "Asesmen standar", icon: "clipboard-check", desc: "Risiko jatuh (Morse, Humpty Dumpty), nyeri (NRS, FLACC, CPOT, NIPS), gizi (MST, STRONGkids), Braden → CPPT", color: "#0891b2" },
	mfrasa: { label: "Frasa cepat", icon: "zap", desc: "Ketik ;; di kolom teks mana pun untuk menyisipkan template PF, edukasi, instruksi, informed consent — terisi data pasien", color: "#ca8a04" },
	mkarier: { label: "Karier & PPDS", icon: "briefcase", desc: "CV dokter otomatis, target PPDS & checklist berkas, skor TOEFL/TPA, latihan wawancara, surat lamaran kerja", color: "#7c3aed" },
	mbencana: { label: "Mode bencana & KLB", icon: "siren", desc: "Insiden, logistik pengungsian (standar Sphere), laporan situasi harian, daftar kasus KLB & kurva epidemi", color: "#b91c1c" },
	mpusat: { label: "Pusat kerja", icon: "layout-grid", desc: "Semua alat MedPro dikelompokkan ke 12 pusat kerja — pilih yang sedang Anda kerjakan", color: "#0ea5e9" },
	malgo: { label: "Algoritme kegawatan bergambar", icon: "git-fork", desc: "Bradikardia, takikardia, anafilaksis, status epileptikus, KAD, syok anak — diagram + mode langkah demi langkah", color: "#6366f1" },
	mantrean: { label: "Antrean poli (layar TV)", icon: "monitor", desc: "Ambil nomor, panggil dengan suara, layar ruang tunggu layar penuh, estimasi waktu tunggu", color: "#0d9488" },
	mresus: { label: "Resusitasi interaktif", icon: "heart-pulse", desc: "Algoritme bergambar + mode langkah demi langkah: neonatus (IDAI 2022), anak (PALS 2025), dewasa (ACLS 2025) — timer, metronom, dosis per BB", color: "#e11d48" },
	mgadar: { label: "Pusat Gawat Darurat", icon: "siren", desc: "Satu pintu kegawatan: pilih skenario (henti jantung, sesak, syok, kejang, stroke…) → 60 detik pertama + semua alat tersambung, dosis darurat cepat", color: "#e11d48" },
	migd: { label: "IGD", icon: "siren", desc: "Papan pasien live, triase → rekam, ABCDE, grafik TTV + NEWS2/PEWS, timer kritis, code blue, bundel kegawatan, tindakan, disposisi & SBAR", color: "#dc2626" },
	mpoli: { label: "Poli Klinik", icon: "stethoscope", desc: "Antrean + panggil bersuara, riwayat ringkas, SOAP per keluhan, satu klik selesai, kontrol, Prolanis, KIA/anak/lansia/KB, skrining, rekap ICD-10", color: "#16a34a" },
	mcairan37: { label: "Cairan, transfusi & nebulisasi", icon: "droplets", desc: "Jenis cairan infus (kristaloid, dekstrosa, koloid) & perbandingannya, hitung cairan, obat drip, pengenceran & kompatibilitas obat IV, komponen darah & reaksi transfusi, nebulisasi bergambar", color: "#0284c7" },
	msinkron: { label: "Sinkron PC & HP", icon: "cloud", desc: "Semua data MedPro (pasien, CPPT, resep, belajar, kalender) tersinkron antar perangkat lewat Obsidian Sync — aman untuk paket Standard", color: "#0284c7" },
	mkop: { label: "Kop surat & tanda tangan", icon: "stamp", desc: "Logo klinik/RS, tanda tangan & stempel, format nomor surat — otomatis di semua PDF", color: "#4338ca" },
	melektroda: { label: "Elektroda & titik prosedur 3D", icon: "zap", desc: "Pasang elektroda EKG 12 sadapan, V3R–V9, monitor, pad defibrilator, suntikan IM, dan titik prosedur darurat di model 3D", color: "#dc2626" },
	mrak: { label: "Rak buku & catatan", icon: "library-big", desc: "Materi & catatan vault sebagai rak buku taktil: sampul 3D, arsip map bertab, baca dua halaman", color: "#a3b800" },
	mbinder: { label: "Mode baca", icon: "book-open-text", desc: "Buku dua halaman dengan kliping & catatan tempel", color: "#0f766e" },
	mlaut: { label: "Darurat laut", icon: "waves", desc: "Ubur-ubur, ikan batu, bulu babi, ular laut, ciguatera, scombroid, dekompresi, tenggelam", color: "#0369a1" },
	mtriase: { label: "Triase bencana", icon: "users-round", desc: "START/JumpSTART/SALT, kartu triase digital, papan korban, laporan", color: "#b91c1c" },
	mpocus: { label: "USG POCUS", icon: "scan-line", desc: "FAST/eFAST, BLUE, RUSH dengan posisi probe di model 3D", color: "#0f766e" },
	mvpasien: { label: "Pasien virtual", icon: "monitor-dot", desc: "Kasus bercabang dengan monitor hidup; tindakan mengubah tanda vital", color: "#be123c" },
	mvisum: { label: "Visum et repertum", icon: "scale", desc: "Peta luka 3D, deskripsi luka otomatis, kesimpulan, PDF Pro Justitia", color: "#334155" },
	mkematian: { label: "Sertifikat kematian", icon: "file-x-2", desc: "Rantai penyebab kematian + ICD-10, cek kualitas, autopsi verbal, PDF", color: "#475569" },
	mjiwa: { label: "Kesehatan jiwa", icon: "brain-circuit", desc: "SRQ-20, PHQ-9, GAD-7, risiko bunuh diri, psikofarmaka dasar", color: "#7c3aed" },
	mgeriatri: { label: "Geriatri", icon: "accessibility", desc: "Barthel, tes mental singkat, risiko jatuh + TUG, obat pada lansia", color: "#a16207" },
	mkulit: { label: "Atlas kulit", icon: "hand", desc: "Efloresensi bergambar & diagnosis banding lesi kulit", color: "#c2410c" },
	malat: { label: "Alat periksa layar", icon: "eye", desc: "Kartu visus E/Snellen, baca dekat, Amsler, nada pendengaran, penggaris pupil", color: "#0e7490" },
	mleaflet: { label: "Leaflet & kartu obat", icon: "newspaper", desc: "Leaflet edukasi bergambar & kartu minum obat bergambar, siap cetak", color: "#ea580c" },
	mlayar: { label: "Monitor pasien", icon: "monitor", desc: "Layar LCD: EKG berjalan, monitor tanda vital pasien, hasil lab & tren, foto toraks, daftar pasien", color: "#16a34a" },
	mqr: { label: "Serah terima QR/SMS", icon: "qr-code", desc: "Kirim CPPT, SBAR, rujukan lewat QR/SMS tanpa internet; impor tanpa duplikat", color: "#0f766e" },
	mkontak: { label: "Kontak & jadwal", icon: "contact", desc: "Kontak rujukan & konsulen (siapa jaga sekarang), kalender jaga, rekap jam", color: "#0369a1" },
};
/** Tab utama (ubin sidebar & navigasi bawah). */
export const MAIN_TABS: Page[] = ["med", "magenda", "mpomodoro", "medcppt"];
export const NAV: [string, Page[]][] = [["", ["med", "magenda", "mpomodoro"]], ...NAV_GROUPS];
/** Kata kunci tambahan untuk pencarian menu (sinonim, singkatan, istilah awam). */
export const PAGE_KEYS: Partial<Record<Page, string>> = {
	msetmenu: "atur menu profil sembunyikan ringkas compact pengaturan tampilan bingung",
	mfavorit: "favorit bookmark simpan tersimpan bintang star penanda koleksi terakhir dibuka riwayat",
	mflash: "studio flashcard kartu hafalan dek deck fsrs anki spaced repetition berjarak pengingat jadwal ulang berurutan acak sinkron cadangan statistik heatmap image occlusion obsidian",
	mremnote: "remnote catatan saya impor flashcard kartu hafalan cloze image occlusion oklusi gambar highyield ukmppd anki spaced repetition",
	mlatihan: "kuis latihan soal ujian ukmppd cbt mcq flashcard kartu ulang spaced repetition berjarak tryout skor xp level streak arena benar salah kasus misteri",
	mtanda: "mekanisme tanda klinis gejala sign semiologi ekg mengapa why",
	mpato: "patofisiologi mindmap mekanisme alur peta pikiran pathophysiology latihan ukmppd",
	mskd: "skdi skd 2026 kki standar kompetensi dokter tuntas rujuk keterampilan prosedur ukmppd",
	magenda: "kalender jadwal agenda acara jaga shift ujian ukmppd osce stase kuliah todo to-do habit kebiasaan pengingat reminder kontrol rekap bulanan heatmap streak",
	mpomodoro: "pomodoro fokus timer belajar konsentrasi deep work 25 menit istirahat musik lofi kuis kilat flashcard",
	mtidur: "sebelum tidur rangkuman harian review malam kuis kilat",
	mkios: "ruang tunggu tv kios slide edukasi penyuluhan layar",
	mkartu: "instagram threads medsos kartu kasus gambar share anonim",
	mlevel: "level xp lencana badge pencapaian gamifikasi karier",
	mskp: "skp p2kb sip str sertifikat acls atls perpanjangan izin praktik",
	mendemis: "peta endemis malaria dbd filariasis kusta rabies schistosomiasis internsip daerah",
	mmikro: "mikrobiologi gram bakteri kokus batang bta ziehl neelsen antibiotik",
	mkesling: "kesling rumah sehat jamban sumur stbm sanitasi air bersih",
	msekolah: "uks sekolah penjaringan bias imunisasi murid hpv mr td",
	mposyandu: "posyandu skdn kms balita penimbangan bgm kbm",
	mspikes: "spikes kabar buruk empati duka meninggal permintaan maaf komunikasi",
	mbedahwho: "who surgical safety checklist time out sign in operasi bedah",
	mkoreksi: "prematur usia koreksi corrected age pma tumbuh kembang bblr",
	mrehab: "rehab rehabilitasi fisioterapi latihan olahraga senam peregangan program pemutar sesi lbp nyeri punggung lutut bahu stroke jantung ppok diabetes hamil lansia jatuh sarkopenia 6mwt tug sppb fitt kalori 1rm exercise workout",
	molahraga: "olahraga atlet fitt latihan karvonen parq cedera sprain gegar otak heat stroke",
	mdermo: "dermoskopi dermatoskop melanoma tahi lalat nevus abcd tds",
	mo2: "oksigen tabung o2 transport rujukan ambulans durasi psi bar",
	mjadwalwa: "whatsapp wa jadwal minum obat pengingat pasien tanda bahaya",
	mpuasa: "ramadan puasa sahur berbuka jadwal obat diabetes",
	mgerus: "gerus puyer ngt lepas lambat sr xr salut enterik crush racik",
	mharga: "harga obat biaya resep murah e-katalog het generik",
	mmerek: "merek dagang paten generik zat aktif brand nama obat",
	mrme: "rme rekam medis elektronik satusehat fhir pcare bpjs bridging eclinic doctortool simklinik simrs csv ekspor",
	mpasien: "rekam medis pasien profil terpadu garis waktu timeline riwayat skor news2 qsofa curb65 egfr crcl child pugh ginjal hati dosis",
	mbed: "bed tempat tidur bangsal ruangan denah okupansi pulang discharge checklist ringkasan pulang resume",
	mdasbor: "dasbor statistik praktik laporan bulanan diagnosis terbanyak kunjungan lama rawat los logbook skd",
	msteroid: "kortikosteroid steroid konversi ekuivalen prednison metilprednisolon deksametason hidrokortison tapering turun dosis",
	minternsip: "internsip intern pidi portofolio borang logbook ukm f1 f6 mini project stase wahana pendamping str laporan kinerja",
	mkonsul: "konsul dpjp spesialis sbar telepon whatsapp advis tbak lapor dokter jaga",
	mrujuk: "rujuk rujukan tuntas skdi 4a tacc bpjs 144 diagnosis kompetensi fktp puskesmas",
	mbahasa: "bahasa daerah jawa sunda bugis makassar minang banjar terjemah frasa edukasi anamnesis komunikasi",
	mronde: "ronde visite pagi bangsal rawat inap fast hug hugs bid kriteria pulang rencana todo tim ward round",
	masesmen: "asesmen risiko jatuh morse humpty dumpty nyeri nrs vas wong baker flacc cpot nips gizi mst strongkids braden dekubitus akreditasi snars starkes",
	mfrasa: "frasa cepat template teks pf normal status lokalis edukasi instruksi informed consent aps smart phrase dot phrase snippet",
	mkarier: "karier ppds cv curriculum vitae lamaran kerja wawancara interview toefl tpa berkas beasiswa lpdp spesialis residen",
	mbencana: "bencana klb wabah outbreak pengungsi logistik sitrep laporan situasi triase massal korban sphere kurva epidemi",
	mpusat: "pusat semua alat menu daftar kategori kelompok ruang kerja",
	malgo: "algoritme algoritma bradikardia takikardia svt anafilaksis adrenalin status epileptikus kejang kad ketoasidosis diabetik syok anak sepsis bergambar",
	mantrean: "antrean antrian nomor panggil poli ruang tunggu layar tv display pasien loket",
	mresus: "megacode simulasi skenario latihan resusitasi neonatus bayi baru lahir idai vtp kompresi adrenalin pals acls henti jantung rjp cpr algoritme gambar metronom asfiksia",
	mgadar: "gawat darurat pusat emergency sos code blue skenario henti jantung sesak syok kejang stroke anafilaksis keracunan trauma luka bakar obstetri dosis darurat",
	migd: "igd ugd gawat darurat triase ats esi papan bed abcde primary survey news2 pews ews timer code blue rjp resusitasi acls bundel sepsis ska stroke kad anafilaksis kejang hpp eklampsia hecting jahit kateter ngt disposisi rujuk sbar serah terima rekap",
	mpoli: "poli poliklinik rawat jalan antrean antrian panggil soap keluhan riwayat kontrol prolanis prb kia anc hpl kb kontrasepsi lansia barthel tug mini-cog imunisasi kpsp skrining ptm iva phq rekap lb1 icd",
	mcairan37: "cairan infus kristaloid koloid ringer laktat asering nacl dekstrosa d5 d10 d40 kaen albumin gelatin hes manitol transfusi prc trombosit ffp kriopresipitat reaksi nebulisasi nebulizer nebu salbutamol ipratropium combivent budesonid pulmicort epinefrin croup pengenceran kompatibilitas iv drip",
	msinkron: "sinkron sync obsidian sync hp pc perangkat cadangan backup cloud standard plus brat",
	mkop: "kop surat logo ttd tanda tangan stempel cap nomor surat klinik",
	mbisa: "ular bisa sabu gigitan anjing kucing 20wbct", mcairan: "pleura lcs liquor asites saag urinalisis sperma", mskor: "grace timi hasbled chads sofa qsofa meld blatchford pesi nihss skor", mantikoag: "warfarin doac rivaroxaban apixaban dabigatran heparin bridging operasi stop",
	mpaliatif: "morfin opioid fentanil konversi paliatif kanker nyeri", mortho: "fraktur patah tulang ottawa gips bidai kompartemen", mneonat: "bayi baru lahir kuning ikterus bilirubin fototerapi bblr nrp", mendo: "insulin dm ramadan puasa steroid tiroid",
	mnefro: "aki ginjal kreatinin fena dialisis", mhiv: "hiv pep prep sifilis ims gonore arv", mgigi: "gigi pulpitis abses ludwig", mradio: "ct scan rontgen bno foto fraktur", mvaksin: "imunisasi vaksin kejar susulan dewasa haji umrah travel", mimun: "imunisasi jadwal idai 2027 vaksin bayi anak bcg polio dtp hib pcv rotavirus mr mmr hpv dengue tifoid varisela kia posyandu",
	mskrining: "iva papsmear sadanis mamografi kanker", mepid: "klb wabah attack rate kurva epidemi w1 w2", mgeo: "peta indonesia geohealth health map provinsi kabupaten kota wilayah sebaran maplibre kemenkes profil kesehatan epidemiologi data resmi", mgeopenyakit: "peta penyakit sebaran tbc dbd malaria pneumonia heatmap koroplet", mgeofaskes: "peta fasilitas kesehatan puskesmas rumah sakit klinik apotek lab jangkauan akses", mgeoepid: "analitik epidemiologi insidensi prevalensi per 100.000 peringkat wilayah", mgeoling: "kesehatan lingkungan banjir kualitas udara air bersih sanitasi iklim peta", mgeobanding: "bandingkan wilayah provinsi kabupaten perbandingan indikator", mkerja: "laik kerja terbang menyelam bising okupasi", mkeluhan: "nyeri dada sesak sakit kepala sinkop pingsan nyeri punggung demam anak algoritma",
	mvertigo: "pusing berputar hints epley dix hallpike", mhemato: "anemia mcv trombositopenia darah", mkardio: "hipertensi gagal jantung gdmt", mparu: "asma ppok inhaler rokok merokok", mluka: "ulkus kaki diabetik dekubitus balutan", mgine: "haid perdarahan uterus keputihan menopause kontrasepsi darurat",
	mgame: "game pixel clinic simulasi klinik rumah sakit puskesmas rpg bermain latihan kasus pasien skdi 4a 3a 3b igd poli rawat inap farmasi lab radiologi belajar sambil bermain", mbagian: "bagian stase psikiatri indera mata tht respirasi paru kardiovaskular jantung gastro ginjal saluran kemih obgyn obstetri ginekologi endokrin metabolik nutrisi hematologi imunologi infeksi bedah integumen kulit garpu tala mata merah otoskopi spirometri pola napas ekg dipstik kdigo abortus tfu dengue pola demam alvarado hernia jahitan tetanus tinea skabies kusta akne ppdgj status mental", muro: "bph prostat kateter retensi batu ginjal", mmtbs: "balita sakit mtbs mtbm", mprosim: "ngt kateter infus jahit luka simulasi", mppi: "apd isolasi cuci tangan infeksi", mkeluarga: "genogram apgar kunjungan rumah keluarga", metik: "informed consent etik hukum rahasia uu visum", mkasus: "kasus harian latihan soal streak",
	mpediatri: "anak bayi gizi stunting kurva tumbuh imunisasi f75 dosis anak", mobstetri: "hamil kehamilan kspr kb kontrasepsi partograf persalinan mgso4 oksitosin pph preeklamsia",
	mlayar: "ekg lcd layar monitor vital lab rontgen", mdarurat: "code blue henti jantung rjp cpr acls resusitasi bls", mlaut: "ubur ikan selam tenggelam laut",
	mtriase: "bencana gempa kapal korban massal start salt", mqr: "rujukan konsul serah terima sms qr", mvisum: "forensik luka polisi visum", mkematian: "meninggal jenazah sertifikat kematian",
	medcppt: "soap pasien rekam medis catatan perkembangan visite ruangan bangsal serah terima sbar ipass", mjiwa: "depresi cemas bunuh diri psikiatri jiwa", malat: "mata visus snellen amsler telinga pendengaran pupil",
	mleaflet: "edukasi penyuluhan cetak pamflet leaflet imunisasi stunting mpasi", mgiziklinis: "gizi imt bmi diet kalori menu makanan obesitas nutrisi pdf turun berat badan naik bb maintain otot bulking defisit menu 14 hari belanja dash 3j mediterania puasa intermiten vegetarian penukar olahraga met air minum",
	mracik: "racik racikan salep krim pasta bedak losio topikal kulit ungt ungentum basis vaselin asam salisilat sulfur urea lcd whitfield 2-4 skabies tinea kalus ftu etiket obat luar",
	mdosis: "ginjal hati egfr crcl child pugh konversi steroid opioid insulin statin tapering turun dosis obat program oat filariasis arv dosis obat puyer racikan pulveres sirup tablet sediaan mg kg bb anak sl saccharum lactis resep kalkulator dosis", manestesi: "anestesi bius spinal ett intubasi lidokain asa mallampati",
	mneurodx: "neurologi topis etiologi stroke lesi", medekg: "jantung irama qtc sadapan lead koroner ekg", melektroda: "elektroda ekg lead v1 v6 defibrilator pad suntik im injeksi wsd dekompresi pungsi lumbal 3d",
	mtropis: "malaria tb kusta dbd rabies tifoid tipes tropis", medtools: "kalkulator hitung rumus infus cairan tetesan tpm rumatan dehidrasi syok dbd luka bakar parkland skor gcs egfr imt elektrolit insulin heparin kalium", medcalc: "kalkulator skor rumus hitung", medobat: "obat dosis farmakologi", medpenyakit: "penyakit skdi materi diagnosis terapi",
	medlab: "laboratorium nilai normal lab darah", medresep: "resep obat tulis", mcekresep: "cek resep alergi interaksi dosis", micd: "icd 10 kode bpjs fornas klaim diagnosis",
	medanat: "anatomi 3d tulang otot organ saraf", medpf: "pemeriksaan fisik skdi langkah", medinter: "interaksi obat", medtox: "keracunan toksikologi antidotum overdosis",
	minfus: "infus cairan tetesan maintenance", mventilator: "ventilator icu", mtransfusi: "transfusi darah prc", mantibiotik: "antibiotik infeksi", mkartusaku: "kartu saku ringkas",
};


export class MedHubView extends ItemView {
	page: Page = "med";
	mainEl!: HTMLElement;
	private navEl!: HTMLElement;
	bodyEl!: HTMLElement;
	private lastRendered = "";
	private drawerOpen = false;
	/** 5.9.1: saat terakhir pengguna mengetik/menyentuh/menggulir di MedPro. */
	private lastUserAt = 0;
	private actHooked = false;
	private softT = 0;
	private softAt = 0;
	private softPending = false;
	/** Tab MedPro sedang tampil (bukan tab latar yang disembunyikan Obsidian)? */
	private visibleNow() { return this.contentEl.isConnected && this.contentEl.getClientRects().length > 0 && this.contentEl.clientWidth > 0; }
	/** 5.9.1: muat ulang dari proses latar (sinkron antarperangkat, sinkron tim, pengingat). Tidak lagi langsung
	 *  menggambar ulang: ditunda selama pengguna mengetik/menyentuh/menggulir atau tab MedPro tidak terlihat,
	 *  digabung bila beruntun, dan paling sering sekali per 2 detik — jadi halaman tidak "berkedip" saat dipakai. */
	softRefresh() {
		if (this.softT) return;
		const tick = () => {
			this.softT = 0;
			if (!this.contentEl.isConnected) return;
			if (!this.visibleNow()) { this.softPending = true; return; }   // dilanjutkan saat tab terlihat lagi
			const a = this.contentEl.ownerDocument.activeElement as HTMLElement | null;
			const typing = !!a && this.contentEl.contains(a) && !!a.closest?.("input, textarea, select, [contenteditable='true'], [contenteditable='']");
			if (typing || Date.now() - this.lastUserAt < 1500 || Date.now() - this.softAt < 2000) { this.softT = window.setTimeout(tick, 1200); return; }
			this.softAt = Date.now();
			this.renderPage();
		};
		this.softT = window.setTimeout(tick, 250);
	}
	private history: Page[] = [];
	constructor(leaf: WorkspaceLeaf, public plugin: MedProPlugin) { super(leaf); }
	getViewType() { return VIEW_TYPE_MEDPRO; }
	getDisplayText() { return "MedPro"; }
	getIcon() { return "medpro-logo"; }
	/** Data navigasi tersimpan: halaman favorit, halaman terakhir dibuka, grup menu yang dibuka. */
	get navData() { const d = this.plugin.data as { favPages?: Page[]; recentPages?: Page[]; navOpen?: string[] }; d.favPages ??= []; d.recentPages ??= []; d.navOpen ??= []; d.favPages = d.favPages.filter((x) => PAGES[x]); d.recentPages = d.recentPages.filter((x) => PAGES[x]); return d as { favPages: Page[]; recentPages: Page[]; navOpen: string[] }; }
	isFav(pg: Page) { return this.navData.favPages.includes(pg); }
	/** 4.1: mode sederhana (default) — navigasi per Pusat; mode lengkap = daftar semua menu. */
	get fullNav() { return !!(this.plugin.data as { fullNav?: boolean }).fullNav; }
	setFullNav(on: boolean) { (this.plugin.data as { fullNav?: boolean }).fullNav = on || undefined; this.plugin.requestSave(); this.renderNav(); this.renderPage(); }
	toggleFav(pg: Page) { const f = this.navData.favPages; const i = f.indexOf(pg); if (i >= 0) f.splice(i, 1); else f.push(pg); this.plugin.requestSave(); this.renderNav(); }

	async onOpen() {
		const root = this.contentEl;
		this.floatOff?.(); this.floatOff = null;
		// 5.9.1: onOpen bisa dipanggil ulang (lisensi berubah) — pengamat & pendengar lama dilepas dulu, supaya tidak
		// menumpuk (dulu tiap tumpukan menggambar ulang halaman sekali lagi saat lebar layar berubah)
		for (const f of this.remounts.splice(0)) { try { f(); } catch { /* */ } }
		root.empty();
		root.addClass("mp", "mp6");
		root.setAttr("data-mp-theme", themeAttr(this.plugin.data.settings.theme).attr);
		this.plugin.applyTheme();
		if (!this.plugin.lic.ok) { renderLogin(this.plugin, root); return; }
		const shell = root.createDiv("mp-shell");
		root.onkeydown = (e) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openQuickSearch(this); return; }
			// 4.1: pintasan — "/" cari, Alt+P pasien aktif, Alt+H beranda, Alt+← kembali ke halaman sebelumnya
			const tg = e.target as HTMLElement; const typing = !!tg?.closest?.("input, textarea, select, [contenteditable='true']");
			if (!typing && e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openQuickSearch(this); return; }
			if (e.altKey && !e.ctrlKey && !e.metaKey) {
				const k = e.key.toLowerCase();
				if (k === "p") { e.preventDefault(); ctxPop(this); }
				else if (k === "h") { e.preventDefault(); this.navigate("med"); }
				else if (e.key === "ArrowLeft") { const prev = this.navData.recentPages.find((x) => x !== this.page); if (prev) { e.preventDefault(); this.navigate(prev); } }
			}
		};
		// 4.3: frasa cepat — ketik ";;" di kolom teks mana pun
		root.oninput = (e) => frasaInput(this, e);
		if (!this.actHooked) {
			this.actHooked = true;
			const mark = () => { this.lastUserAt = Date.now(); };
			for (const ev of ["pointerdown", "keydown", "input", "wheel", "touchstart", "touchmove"]) root.addEventListener(ev, mark, { capture: true, passive: true });
		}
		this.navEl = shell.createDiv("mp-nav");
		this.mainEl = shell.createDiv("mp-main");
		const scrim = shell.createDiv("mp-scrim");
		scrim.onclick = () => this.toggleDrawer(false);
		this.bodyEl = this.mainEl;
		this.page = (this.plugin.data.lastPage as Page) || "med";
		// 5.2: tentukan mode HP sebelum render pertama agar bilah atas langsung versi HP
		root.toggleClass("mp-narrow", root.clientWidth > 0 && root.clientWidth <= 760);
		this.renderNav();
		this.renderPage();
		this.floatOff = mountFloat(this);
		this.mountBottomNav(root);
		this.mountScreenModes(root);
	}
	// ---------------------------------------------------------------- layar penuh & sembunyikan sidebar (per perangkat)
	private ls<T>(k: string, d: T): T { try { const v = this.app.loadLocalStorage(k) as T | null; return v ?? d; } catch { return d; } }
	get fullMode() { return !!this.ls("medpro-full", false); }
	get navHidden() { return !!this.ls<boolean>("medpro-nav-hidden", true); }
	/** Layar penuh: sembunyikan bilah bawah Obsidian HP (kembali/maju/cari/+/tab/menu) & kepala tab MedPro — hanya saat MedPro aktif. */
	setFull(on: boolean) { this.app.saveLocalStorage("medpro-full", on ? true : null); this.applyScreenModes(); this.renderPage(); }
	setNavHidden(on: boolean) { this.app.saveLocalStorage("medpro-nav-hidden", on); this.applyScreenModes(); this.renderNav(); this.renderPage(); }
	/** 5.2: di tema Klinis, sidebar yang "disembunyikan" menjadi rail ikon (tetap bisa dinavigasi + tooltip). */
	get railMode() { return this.autoRail ? !this.railOverride : this.navHidden; }
	/** 5.2: layar sedang (tablet/jendela sempit, 760–1080 px) → sidebar otomatis menjadi rail agar konten lega. */
	get autoRail() { const w = this.contentEl.clientWidth; return w > 760 && w < 1080; }
	railOverride = false;
	/** Tombol ciutkan/bentangkan: di layar sedang hanya menimpa rail otomatis untuk sesi ini. */
	toggleRail() { if (this.autoRail) { this.railOverride = this.railMode; this.applyScreenModes(); this.renderNav(); this.renderPage(); } else this.setNavHidden(!this.navHidden); }
	private isActiveLeaf() { const l = this.app.workspace.getActiveViewOfType(MedHubView); return l === this || (!l && this.containerEl.isShown()); }
	/** 5.4: di HP hanya satu tab yang tampil → MedPro yang sedang terlihat di area utama dianggap aktif (layar penuh tetap berlaku walau fokus berpindah). */
	private fullActive() {
		if (!this.fullMode) return false;
		if (this.isActiveLeaf()) return true;
		try { return Platform.isMobile && this.containerEl.isShown() && this.leaf.getRoot() === this.app.workspace.rootSplit; } catch { return false; }
	}
	applyA11y() {
		const root = this.contentEl; const sz = this.ls<string>("medpro-a11y-size", "n");
		root.toggleClass("mp-a11y-big", sz === "big"); root.toggleClass("mp-a11y-xl", sz === "xl"); root.toggleClass("mp-a11y-hc", !!this.ls("medpro-a11y-hc", false));
		// 5.3: animasi antarmuka (bawaan aktif; tetap mengikuti "kurangi gerak" sistem)
		root.toggleClass("mp-no-motion", this.ls<string>("medpro-motion", "on") === "off");
	}
	applyScreenModes() {
		if (this.softPending && this.visibleNow()) { this.softPending = false; this.softRefresh(); }
		// 5.4.1: pengaman — bila dipanggil beruntun tanpa henti (umpan balik dengan Obsidian), kerja berat dilewati
		const now = Date.now();
		this.smCalls = this.smCalls.filter((t) => now - t < 1000); this.smCalls.push(now);
		this.applyA11y();
		const root = this.contentEl; const full = this.fullMode;
		root.removeClass("mp-nav-hidden");
		root.toggleClass("mp-nav-rail", this.railMode);
		root.toggleClass("mp-full", full);
		this.containerEl.toggleClass("mp-full-leaf", full);
		const act = this.fullActive();
		const changed = act !== this.lastAct; this.lastAct = act;
		// kelas global hanya diubah oleh tampilan pemiliknya (tidak saling menimpa bila ada >1 tampilan MedPro)
		if (act) { MedHubView.fullOwner = this; document.body.toggleClass("mp-full-on", true); }
		else if (MedHubView.fullOwner === this || !MedHubView.fullOwner?.contentEl.isConnected) { MedHubView.fullOwner = null; document.body.toggleClass("mp-full-on", false); }
		// bilah tab/judul di atas MedPro ikut disembunyikan — hanya diubah bila memang berubah
		const tabs = act ? this.containerEl.closest<HTMLElement>(".workspace-tabs") : null;
		if (this.fullTabs && this.fullTabs !== tabs) this.fullTabs.removeClass("mp-full-tabs");
		if (tabs && !tabs.hasClass("mp-full-tabs")) tabs.addClass("mp-full-tabs");
		this.fullTabs = tabs;
		if (!full) root.removeClass("mp-top-hide");
		if (changed || this.smCalls.length <= 12) {
			if (changed && act) this.sbStyle = "";
			this.fullAncestors(act); this.fullPaint(act);
		}
		this.fitObNavbar();
	}
	private smCalls: number[] = [];
	private lastAct: boolean | null = null;
	private fullTabs: HTMLElement | null = null;
	static fullOwner: MedHubView | null = null;
	/** Layar penuh di HP: MedPro menutup seluruh layar (termasuk area putih bekas bilah judul & status bar) dengan warna latarnya sendiri.
	 *  5.4.1: TIDAK lagi mengubah warna status bar Android (setBackgroundColor mengubah mode jendela → layar berkedip terus);
	 *  hanya gaya ikon status bar, dan hanya bila nilainya berubah. */
	private fullPaint(act: boolean) {
		const root = this.contentEl;
		const sb = (window as unknown as { Capacitor?: { Plugins?: { StatusBar?: { setStyle?: (o: { style: string }) => Promise<void> } } } }).Capacitor?.Plugins?.StatusBar;
		const hex = (c: string) => { const m = c.match(/\d+(\.\d+)?/g)?.map(Number); if (!m || m.length < 3) return /^#[0-9a-f]{6}$/i.test(c.trim()) ? c.trim() : ""; return "#" + m.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""); };
		const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
		if (!act) {
			if (root.style.getPropertyValue("--mp-full-bg")) root.style.removeProperty("--mp-full-bg");
			if (this.sbStyle) {
				this.sbStyle = "";
				const dark = document.body.hasClass("theme-dark");
				try { void sb?.setStyle?.({ style: dark ? "DARK" : "LIGHT" })?.catch(() => undefined); } catch { /* bukan Capacitor */ }
			}
			return;
		}
		// warna latar penuh harus OPAK (warna bilah atas semi-transparan membuat area status bar tampak putih)
		const tok = getComputedStyle(root).getPropertyValue("--ds-bg").trim();
		const solid = (el: Element | null) => { if (!el) return ""; const c = getComputedStyle(el).backgroundColor; const a = c.match(/rgba\([^)]*,\s*([\d.]+)\)/); return c && c !== "transparent" && (!a || parseFloat(a[1]) >= 0.99) ? c : ""; };
		const bg = hex(tok) || hex(solid(root.querySelector(".mp-main")) || solid(root)) || hex(getComputedStyle(root).getPropertyValue("--background-primary").trim()) || "#eef3fc";
		if (root.style.getPropertyValue("--mp-full-bg").trim() !== bg) root.style.setProperty("--mp-full-bg", bg);
		const style = lum(bg) < 140 ? "DARK" : "LIGHT";
		if (sb?.setStyle && this.sbStyle !== style) {
			this.sbStyle = style;
			try { void sb.setStyle({ style })?.catch(() => undefined); } catch { /* bukan Capacitor */ }
		}
	}
	private sbStyle = "";
	/** 5.4: elemen induk Obsidian yang memakai transform/filter/contain membuat `position: fixed` MedPro tidak menutup layar
	 *  (tersisa area putih di atas). 5.4.1: hanya diterapkan bila MedPro benar-benar tidak menutup layar, sekali saja,
	 *  dan tidak dilepas-pasang di setiap peristiwa tata letak (itu memicu transisi/kedip). */
	private fullAncestors(act: boolean) {
		if (!act || !Platform.isMobile) {
			if (this.ancFix.length) { for (const a of this.ancFix) a.removeClass("mp-full-anc"); this.ancFix = []; }
			return;
		}
		if (this.ancFix.length && this.ancFix.every((a) => a.isConnected && a.contains(this.contentEl))) return;
		for (const a of this.ancFix) a.removeClass("mp-full-anc");
		this.ancFix = [];
		const r = this.contentEl.getBoundingClientRect();
		if (r.top <= 1 && r.left <= 1 && r.right >= window.innerWidth - 1 && r.bottom >= window.innerHeight - 1) return; // sudah menutup layar — tidak perlu apa-apa
		for (let a = this.contentEl.parentElement; a && a !== document.body; a = a.parentElement) {
			const cs = getComputedStyle(a); const bf = cs.getPropertyValue("backdrop-filter"); const ct = cs.getPropertyValue("container-type");
			const cb = cs.transform !== "none" || cs.filter !== "none" || cs.perspective !== "none" || /paint|layout|strict|content/.test(cs.contain) || /transform|filter|perspective/.test(cs.willChange) || (!!bf && bf !== "none") || (!!ct && ct !== "normal");
			if (cb) this.ancFix.push(a);
		}
		for (const a of this.ancFix) a.addClass("mp-full-anc");
	}
	private ancFix: HTMLElement[] = [];
	/** halaman berikutnya dimulai dari atas (mis. membuka materi lain dari daftar) */
	scrollTopNext = false;
	/** Bila bilah bawah Obsidian HP terlihat & menimpa MedPro, angkat navigasi bawah MedPro di atasnya. */
	fitObNavbar() {
		const root = this.contentEl; let off = 0;
		const nb = document.querySelector<HTMLElement>(".mobile-navbar");
		if (nb && !document.body.hasClass("mp-full-on") && getComputedStyle(nb).display !== "none" && getComputedStyle(nb).visibility !== "hidden") {
			const a = nb.getBoundingClientRect(), b = root.getBoundingClientRect();
			if (a.height > 0 && a.top < b.bottom && a.bottom > b.top) off = Math.max(0, Math.round(b.bottom - a.top));
		}
		if (root.style.getPropertyValue("--mp-obnav") !== off + "px") root.style.setProperty("--mp-obnav", off + "px");
	}
	private mountScreenModes(root: HTMLElement) {
		this.applyScreenModes();
		const ws = this.app.workspace;
		const refs = [ws.on("active-leaf-change", () => this.applyScreenModes()), ws.on("layout-change", () => this.applyScreenModes()), ws.on("resize", () => this.fitObNavbar())];
		for (const r of refs) this.registerEvent(r);
		const ro = new ResizeObserver(() => this.fitObNavbar()); ro.observe(root); this.register(() => ro.disconnect());
		this.remounts.push(() => { for (const r of refs) ws.offref(r); ro.disconnect(); });
		window.setTimeout(() => this.fitObNavbar(), 600);
		this.register(() => { document.body.removeClass("mp-full-on"); this.containerEl.removeClass("mp-full-leaf"); document.querySelectorAll(".mp-full-tabs, .mp-full-anc").forEach((e) => e.removeClass("mp-full-tabs", "mp-full-anc")); this.ancFix = []; });
		// layar penuh: bilah atas MedPro bersembunyi saat menggulir ke bawah, muncul lagi saat menggulir ke atas
		let last = 0;
		const onScroll = () => {
			this.lastUserAt = Date.now();
			const y = this.mainEl.scrollTop;
			let top = root.hasClass("mp-top-hide");
			if (!this.fullMode || y < 60) top = false;
			else if (y > last + 8) top = true;
			else if (y < last - 8) top = false;
			// navigasi bawah HP ikut menyingkir saat menggulir ke bawah, muncul lagi saat menggulir ke atas/di ujung
			const end = y + this.mainEl.clientHeight >= this.mainEl.scrollHeight - 40;
			let bn = root.hasClass("mp-bnav-hide");
			if (y < 60 || end) bn = false;
			else if (y > last + 8) bn = true;
			else if (y < last - 8) bn = false;
			// 5.9.1: kelas hanya disentuh bila memang berubah (tidak memicu hitung ulang gaya tiap piksel gulir)
			if (top !== root.hasClass("mp-top-hide")) root.toggleClass("mp-top-hide", top);
			if (bn !== root.hasClass("mp-bnav-hide")) root.toggleClass("mp-bnav-hide", bn);
			if (Math.abs(y - last) > 8 || y < 60) last = y;
		};
		this.mainEl.addEventListener("scroll", onScroll, { passive: true });
		this.register(() => this.mainEl.removeEventListener("scroll", onScroll));
	}
	private bnav: HTMLElement | null = null;
	/** Pelepas pengamat/pendengar yang dipasang onOpen (dipanggil saat onOpen diulang). */
	private remounts: (() => void)[] = [];
	private mountBottomNav(root: HTMLElement) {
		const bn = (this.bnav = root.createDiv({ cls: "mp-bnav", attr: { role: "navigation", "aria-label": "Navigasi utama" } }));
		let mid = this.autoRail;
		let roT = 0; let flips: number[] = [];
		const relayout = () => {
			roT = 0; if (!root.clientWidth) return;
			const n = root.clientWidth <= 760; const m = this.autoRail;
			if (n === root.hasClass("mp-narrow") && m === mid) return;
			flips.push(Date.now()); mid = m; root.toggleClass("mp-narrow", n); if (!n) this.toggleDrawer(false); this.applyScreenModes(); this.renderNav(); this.renderPage();
		};
		const ro = new ResizeObserver(() => {
			if (!root.clientWidth) return;
			const n = root.clientWidth <= 760; const m = this.autoRail;
			if (n === root.hasClass("mp-narrow") && m === mid) return;
			// 5.9.1: lebar yang bolak-balik di sekitar batas HP/tablet → tunggu stabil (tidak menggambar ulang berulang)
			const now = Date.now(); flips = flips.filter((t) => now - t < 3000);
			if (flips.length >= 2) { window.clearTimeout(roT); roT = window.setTimeout(relayout, 450); } else relayout();
		});
		ro.observe(root); this.register(() => ro.disconnect());
		this.remounts.push(() => { ro.disconnect(); window.clearTimeout(roT); });
		if (root.clientWidth) root.toggleClass("mp-narrow", root.clientWidth <= 760);
		const draw = () => {
			bn.empty();
			const tab = (pg: Page | "menu", icon: string, label: string) => {
				const on = pg !== "menu" && this.page === pg;
				const b = bn.createEl("button", { cls: "mp-bnav-it" + (on ? " is-on" : ""), attr: { "aria-label": label, ...(on ? { "aria-current": "page" } : {}) } });
				setIcon(b.createSpan("mp-bnav-ic"), icon); b.createSpan({ cls: "mp-bnav-l", text: label });
				const bd = pg !== "menu" ? this.badge(pg) : ""; if (bd && pg !== "mpomodoro") b.createSpan({ cls: "mp-bnav-badge", text: bd });
				b.onclick = () => { if (pg === "menu") this.toggleDrawer(true); else this.navigate(pg); };
			};
			tab("med", "home", "Beranda");
			// 5.2: profil belajar (mahasiswa/koas) → Penyakit; profil klinis → Pasien
			if (profileOf(this)?.id === "koas") tab("medpenyakit", "stethoscope", "Penyakit"); else tab("mpasien", "users", "Pasien");
			const s = pomo(this.plugin); const r = s.run;
			if (!r || r.waiting) {
				const c = bn.createEl("button", { cls: "mp-bnav-focus mp-bnav-search", attr: { "aria-label": "Cari & perintah cepat" } });
				setIcon(c.createSpan("mp-bnav-fin"), "search"); c.onclick = () => openQuickSearch(this);
				tab("medobat", "pill", "Obat"); tab("menu", "layout-grid", "Menu");
				return;
			}
			const f = bn.createEl("button", { cls: "mp-bnav-focus" + (this.page === "mpomodoro" ? " is-on" : "") + (r && !r.waiting && r.left === undefined ? " is-run" : ""), attr: { "aria-label": "Fokus" } });
			const frac = r ? Math.max(0, Math.min(1, 1 - (r.waiting ? r.total : remaining(r)) / r.total)) : 0;
			f.style.setProperty("--f", String(frac)); if (r) f.style.setProperty("--pc", PHASE[r.phase].color);
			const fi = f.createSpan("mp-bnav-fin"); if (r && !r.waiting) fi.createSpan({ cls: "mp-bnav-ft", text: mmss(remaining(r)) }); else setIcon(fi, "timer");
			f.onclick = () => this.navigate("mpomodoro");
			tab("medobat", "pill", "Obat"); tab("menu", "layout-grid", "Menu");
		};
		// 5.9.1: navigasi bawah hanya dibangun ulang bila keadaan Pomodoro/halaman berubah — sebelumnya dibangun
		// ulang SETIAP DETIK selama sesi menunggu "Lanjut" (bilah bawah HP tampak berkedip terus)
		const sigOf = () => { const r = pomo(this.plugin).run; return `${this.page}|${!!r}|${r?.waiting}|${r?.left !== undefined}|${r?.phase}`; };
		let bsig = "";
		const redraw = () => { bsig = sigOf(); draw(); };
		redraw();
		const offPomo = onPomo(() => {
			if (sigOf() !== bsig) { redraw(); return; }
			const r = pomo(this.plugin).run; const t = this.bnav?.querySelector(".mp-bnav-ft");
			if (t && r && !r.waiting) { const txt = mmss(remaining(r)); if (t.textContent !== txt) t.textContent = txt; this.bnav!.querySelector<HTMLElement>(".mp-bnav-focus")?.style.setProperty("--f", String(Math.max(0, Math.min(1, 1 - remaining(r) / r.total)))); }
		});
		this.register(offPomo);
		const offNav = this.onNav(redraw);
		this.remounts.push(() => { offPomo(); offNav(); });
	}
	async onClose() { sweepMaps(true); this.floatOff?.(); this.floatOff = null; this.fullPaint(false); this.ancFix = []; this.fullTabs = null; if (MedHubView.fullOwner === this) MedHubView.fullOwner = null; document.body.removeClass("mp-full-on"); document.querySelectorAll(".mp-full-tabs, .mp-full-anc").forEach((e) => e.removeClass("mp-full-tabs", "mp-full-anc")); this.containerEl.removeClass("mp-full-leaf"); this.contentEl.empty(); }
	private floatOff: (() => void) | null = null;
	/** Penyimpan khusus halaman (form berbasis draf): dipakai tombol Simpan di bilah melayang & Ctrl/Cmd+S. */
	pageSave: (() => void) | null = null;
	private navL = new Set<() => void>();
	onNav(f: () => void) { this.navL.add(f); return () => { this.navL.delete(f); }; }
	private renderL = new Set<() => void>();
	onRender(f: () => void) { this.renderL.add(f); return () => { this.renderL.delete(f); }; }

	toggleDrawer(open = !this.drawerOpen) { this.drawerOpen = open; this.contentEl.toggleClass("mp-drawer-open", open); }

	navQ = "";
	refreshNav() { this.renderNav(); }
	private renderNav() {
		const n = this.navEl;
		n.empty();
		const narrowNow = this.contentEl.hasClass("mp-narrow");
		const rail = this.railMode && !narrowNow;
		n.toggleClass("is-rail", rail);
		n.setAttr("aria-label", "Navigasi MedPro");
		const brand = n.createDiv("mp-brand");
		const mark = brand.createEl("button", { cls: "mp-brand-mark", attr: { "aria-label": "Beranda MedPro", title: "Beranda" } });
		logoMark(mark, 40);
		mark.onclick = () => { this.navQ = ""; this.navigate("med"); this.toggleDrawer(false); };
		const bt = brand.createDiv("mp-brand-t");
		bt.createDiv({ cls: "mp-brand-name", text: "MedPro" });
		bt.createDiv({ cls: "mp-brand-sub", text: "All in One · " + this.plugin.manifest.version });
		const close = brand.createEl("button", { cls: "mp-nav-close", attr: { "aria-label": narrowNow ? "Tutup menu" : rail ? "Bentangkan sidebar" : "Ciutkan sidebar", title: narrowNow ? "Tutup menu" : rail ? "Bentangkan sidebar" : "Ciutkan sidebar" } });
		setIcon(close, narrowNow ? "x" : rail ? "panel-left-open" : "panel-left-close");
		close.onclick = () => { if (this.contentEl.hasClass("mp-narrow")) this.toggleDrawer(false); else this.toggleRail(); };
		// cari menu (sidebar lebar) / tombol cari (rail)
		const sb = n.createDiv("mp-nav-search");
		setIcon(sb.createSpan("mp-nav-search-ic"), "search");
		if (rail) { sb.setAttr("data-tooltip-position", "right"); sb.setAttr("role", "button"); sb.setAttr("tabindex", "0"); sb.setAttr("aria-label", "Cari semua materi"); sb.onclick = () => openQuickSearch(this); sb.onkeydown = (e) => { if (e.key === "Enter") openQuickSearch(this); }; }
		const si = sb.createEl("input", { type: "search", cls: "mp-nav-search-in", attr: { placeholder: "Cari menu…", "aria-label": "Cari menu" } });
		si.value = this.navQ;
		const list = n.createDiv("mp-nav-list");
		const item = (host: HTMLElement, pg: Page, sub = false, label?: string) => {
			const meta = PAGES[pg]; if (!meta) return;
			const lab = label ?? meta.label;
			const it = host.createEl("button", { cls: "mp-nav-item" + (this.page === pg ? " is-active" : "") });
			if (this.page === pg) it.setAttr("aria-current", "page");
			it.style.setProperty("--c", meta.color);
			setIcon(it.createSpan({ cls: "mp-nav-ic", attr: { "aria-hidden": "true" } }), meta.icon);
			const tx = it.createSpan({ cls: "mp-nav-label", text: lab });
			if (sub) tx.createSpan({ cls: "mp-nav-sub", text: meta.desc });
			const badge = this.badge(pg);
			if (badge) it.createSpan({ cls: "mp-nav-count", text: badge });
			it.setAttr("data-page", pg);
			// rail: tooltip Obsidian dari aria-label (tidak terpotong sidebar yang bisa digulir)
			if (rail) { it.setAttr("aria-label", lab); it.setAttr("data-tooltip-position", "right"); } else it.setAttr("title", meta.desc);
			if (!rail && pg !== "med" && pg !== "mfavorit") {
				const star = it.createSpan({ cls: "mp-nav-star" + (this.isFav(pg) ? " is-on" : ""), attr: { role: "button", "aria-label": this.isFav(pg) ? "Hapus dari favorit" : "Tambahkan ke favorit", tabindex: "-1" } });
				setIcon(star, "star");
				star.onclick = (e) => { e.stopPropagation(); this.toggleFav(pg); };
			}
			it.onclick = () => { this.navQ = ""; this.navigate(pg); this.toggleDrawer(false); };
		};
		const drawList = () => {
			list.empty();
			const q = this.navQ.trim().toLowerCase();
			if (q && !rail) {
				const ws = q.split(/\s+/);
				const hits = (Object.keys(PAGES) as Page[]).filter((pg) => pg !== "med" && ws.every((w) => `${PAGES[pg]!.label} ${PAGES[pg]!.desc} ${PAGE_KEYS[pg] ?? ""}`.toLowerCase().includes(w)));
				hits.sort((x, y) => Number(!PAGES[x]!.label.toLowerCase().includes(ws[0])) - Number(!PAGES[y]!.label.toLowerCase().includes(ws[0])));
				if (!hits.length) list.createDiv({ cls: "mp-nav-empty", text: "Menu tidak ditemukan. Tekan Enter untuk mencari di semua materi." });
				for (const pg of hits) item(list, pg, true);
				return;
			}
			// 5.10: menu dikelompokkan per tujuan (bisa diciutkan) + ikon berwarna; rail = ikon saja per kelompok
			const close = () => { this.navQ = ""; this.toggleDrawer(false); };
			if (!rail) { try { navRecent(this, list, close); } catch (e) { console.error(e); } }
			for (const S of NAV_SECTIONS) {
				const its = S.items.filter(([pg]) => PAGES[pg] && (!isHidden(this, pg) || pg === "med"));
				if (!its.length) continue;
				const host = rail ? list : navBlock(this, list, S.id, S.t, its.length, its.some(([pg]) => pg === this.page));
				const grp = host.createDiv({ cls: "mp-nav-grp", attr: { role: "list" } });
				for (const [pg, l] of its) item(grp, pg, false, l);
				if (S.id === "klinik") {
					if (rail) { const gg = list.createDiv({ cls: "mp-nav-grp", attr: { role: "list" } }); item(gg, "mgeo", false, "Peta kesehatan Indonesia"); }
					else { try { navGeoCard(this, list, close); } catch (e) { console.error(e); } }
				}
			}
			if (rail) {
				list.createDiv("mp-nav-sep");
				item(list, "mpusat", false, "Semua alat (Pusat kerja)");
				return;
			}
			if (!this.fullNav) {
				navPusatGrid(this, list, close);
				try { gameNav(this, list, close); } catch (e) { console.error(e); }
				const fv = this.navData.favPages.filter((x) => PAGES[x]);
				if (fv.length) { const fb = navBlock(this, list, "fav", "Favorit cepat", fv.length, fv.includes(this.page)); const g = fb.createDiv("mp-nav-grp"); for (const pg of fv) item(g, pg); }
				const tg = list.createEl("button", { cls: "mp-nav-item mp-nav-setmenu" }); setIcon(tg.createSpan("mp-nav-ic"), "list"); tg.createSpan({ cls: "mp-nav-label", text: "Mode menu lengkap" });
				tg.setAttr("title", "Tampilkan semua menu per ruang kerja");
				tg.onclick = () => this.setFullNav(true);
			} else {
				this.drawSpaces(list, item);
				const tg = list.createEl("button", { cls: "mp-nav-item mp-nav-setmenu" }); setIcon(tg.createSpan("mp-nav-ic"), "layout-grid"); tg.createSpan({ cls: "mp-nav-label", text: "Kembali ke mode sederhana (Pusat)" });
				tg.onclick = () => this.setFullNav(false);
			}
			const am = list.createEl("button", { cls: "mp-nav-item mp-nav-setmenu" });
			setIcon(am.createSpan("mp-nav-ic"), "sliders-horizontal"); am.createSpan({ cls: "mp-nav-label", text: "Atur menu & profil" });
			am.onclick = () => { this.navigate("msetmenu"); this.toggleDrawer(false); };
		};
		si.oninput = () => { this.navQ = si.value; drawList(); };
		si.onkeydown = (e) => {
			if (e.key === "Escape") { this.navQ = ""; si.value = ""; drawList(); }
			else if (e.key === "Enter") { e.preventDefault(); const first = list.querySelector<HTMLElement>(".mp-nav-item"); if (first && this.navQ.trim()) first.click(); else if (this.navQ.trim()) { const q = this.navQ; this.navQ = ""; openQuickSearch(this, q); } }
		};
		drawList();
		// 5.2 (gaya Ceria): kartu progres belajar + alat cepat di kaki sidebar
		{
			try {
				const L = learnedCount(this), N = DISEASES.length;
				const pc = n.createEl("button", { cls: "mp-nav-prog", attr: { type: "button", "aria-label": `Progres materi: ${L} dari ${N} penyakit dipelajari` } });
				if (rail) pc.setAttr("data-tooltip-position", "right");
				dsRing(pc, L / N, `${Math.round((L / N) * 100)}%`, "", { size: rail ? 44 : 42, width: 5 });
				const pt = pc.createSpan("mp-nav-prog-t"); pt.createSpan({ cls: "mp-nav-prog-h", text: "Progres belajar" });
				pt.createSpan({ cls: "mp-nav-prog-s", text: `${L}/${N} penyakit dipelajari` });
				// 5.3: kalimat penyemangat harian (berganti tiap hari)
				pt.createSpan({ cls: "mp-nav-prog-q", text: `“${ofDay(SHORT, 0)}”` });
				pc.onclick = () => { this.navigate("medpenyakit"); this.toggleDrawer(false); };
			} catch (e) { console.error(e); }
		}
		const foot = n.createDiv("mp-nav-foot");
		const md = (this.plugin.data.med as { doc?: { name?: string } } | undefined)?.doc;
		const me = foot.createEl("button", { cls: "mp-nav-me", attr: { "aria-label": "Profil & pengaturan" } });
		if (rail) me.setAttr("data-tooltip-position", "right");
		me.createSpan({ cls: "mp-nav-av", text: (md?.name?.replace(/^dr\.?\s*/i, "").trim()[0] ?? "M").toUpperCase() });
		const mt = me.createSpan("mp-nav-met"); mt.createSpan({ cls: "mp-nav-men", text: md?.name ? (md.name.toLowerCase().startsWith("dr") ? md.name : `dr. ${md.name}`) : "Profil saya" });
		mt.createSpan({ cls: "mp-nav-mes", text: "Pengaturan, tema & sinkron" });
		me.onclick = () => this.plugin.openSettings();
		if (!rail) {
			const tl = foot.createDiv("mp-nav-tools");
			const st = tl.createEl("button", { attr: { "aria-label": "Pengaturan MedPro", title: "Pengaturan MedPro", type: "button" } }); setIcon(st, "settings"); st.onclick = () => this.plugin.openSettings();
			const dark = isDarkNow(this.plugin.data.settings.theme);
			const md = tl.createEl("button", { cls: "mp-nav-mode", attr: { "aria-label": dark ? "Ganti ke mode terang" : "Ganti ke mode gelap", title: dark ? "Mode terang" : "Mode gelap", type: "button" } });
			setIcon(md.createSpan({ cls: dark ? "" : "is-on" }), "sun"); setIcon(md.createSpan({ cls: dark ? "is-on" : "" }), "moon");
			md.onclick = () => { this.plugin.applyTheme(dark ? "pro-light" : "pro-dark"); this.renderNav(); this.renderPage(); };
			const bl = tl.createEl("button", { attr: { "aria-label": "Notifikasi", title: "Notifikasi", type: "button" } }); setIcon(bl, "bell");
			try { if (notifications(this).length) bl.createSpan("mp-nav-tn"); } catch { /* */ }
			bl.onclick = () => { this.toggleDrawer(false); const b = this.contentEl.querySelector<HTMLElement>(".mp-top-bell"); if (b) b.click(); };
		}
		if (!rail) {
			const qs = foot.createEl("button", { cls: "mp-nav-item mp-nav-qs" });
			setIcon(qs.createSpan("mp-nav-ic"), "search");
			qs.createSpan({ cls: "mp-nav-label", text: "Cari semua materi" });
			qs.createSpan({ cls: "mp-nav-kbd", text: "Ctrl K" });
			qs.onclick = () => { this.toggleDrawer(false); openQuickSearch(this); };
		}
	}
	/** 3.9: pemilih ruang (grup besar) + panel sub-grup. */
	private drawSpaces(list: HTMLElement, item: (host: HTMLElement, pg: Page, sub?: boolean) => void) {
		const D = this.navData as MedHubView["navData"] & { navSpace?: string; navShut?: string[] };
		D.navShut ??= [];
		const here = spaceOf(this.page)?.sp.id;
		if (!D.navSpace) D.navSpace = here ?? "untuk";
		const cur = D.navSpace;
		const all = [FORYOU, ...SPACES];
		const sw = list.createDiv("mp-nav-spaces");
		for (const sp of all) {
			const b = sw.createEl("button", { cls: "mp-nav-sp" + (cur === sp.id ? " is-on" : "") + (here === sp.id ? " has-here" : ""), attr: { "aria-label": sp.t, title: `${sp.t} — ${sp.d}` } });
			b.style.setProperty("--c", sp.c);
			b.createSpan({ cls: "mp-nav-sp-e", text: sp.e });
			b.createSpan({ cls: "mp-nav-sp-l", text: sp.short });
			b.onclick = () => { D.navSpace = sp.id; this.plugin.requestSave(); this.renderNav(); };
		}
		const S = all.find((x) => x.id === cur) ?? FORYOU;
		const panel = list.createDiv("mp-nav-panel");
		panel.style.setProperty("--c", S.c);
		const ph = panel.createDiv("mp-nav-ph");
		ph.createSpan({ cls: "mp-nav-ph-e", text: S.e });
		const pt = ph.createDiv("mp-nav-ph-t"); pt.createDiv({ cls: "mp-nav-ph-n", text: S.t }); pt.createDiv({ cls: "mp-nav-ph-d", text: S.d });
		const sec = (key: string, emoji: string, title: string, pages: Page[], hint = "") => {
			const ps = [...new Set(pages)].filter((x) => PAGES[x] && !isHidden(this, x)); if (!ps.length) return;
			const shut = D.navShut!.includes(key) && !ps.includes(this.page);
			const box = panel.createDiv("mp-nav-sec" + (shut ? " is-shut" : ""));
			const h = box.createEl("button", { cls: "mp-nav-sech" });
			h.createSpan({ cls: "mp-nav-sech-e", text: emoji });
			h.createSpan({ cls: "mp-nav-sech-t", text: title });
			h.createSpan({ cls: "mp-nav-sech-n", text: String(ps.length) });
			setIcon(h.createSpan("mp-nav-sech-chev"), "chevron-down");
			if (hint) h.setAttr("title", hint);
			h.onclick = () => { const i = D.navShut!.indexOf(key); if (i >= 0) D.navShut!.splice(i, 1); else D.navShut!.push(key); this.plugin.requestSave(); box.toggleClass("is-shut", i < 0); };
			const body = box.createDiv("mp-nav-secb");
			for (const pg of ps) item(body, pg);
		};
		if (S.id === "untuk") {
			const prof = profileOf(this);
			sec("u:core", prof?.emoji ?? "⭐", prof ? `Menu inti — ${prof.label}` : "Menu inti", corePages(this));
			sec("u:fav", "★", "Favorit", D.favPages, "Ketuk ☆ di samping menu untuk menyimpan");
			sec("u:used", "🔥", "Sering dipakai", topUsed(this, 6));
			sec("u:recent", "🕘", "Terakhir dibuka", D.recentPages.slice(0, 6));
			if (!D.favPages.length) panel.createDiv({ cls: "mp-nav-tip", text: "Tip: ketuk ☆ di samping menu mana pun untuk menambah ke Favorit." });
		} else {
			for (const [e, t, ps] of (S as typeof SPACES[number]).subs) sec(`${S.id}:${t}`, e, t, ps);
		}
	}
	badge(pg: Page): string {
		if (pg === "mpomodoro") { const r = pomo(this.plugin).run; return r && !r.waiting ? mmss(remaining(r)).replace(/^0/, "") : ""; }
		const m = this.plugin.data.med;
		if (!m) return "";
		if (pg === "medcppt") { const n = (((m as Record<string, any>).cppt?.patients ?? []) as { done?: boolean }[]).filter((x: { done?: boolean }) => !x.done).length; return n ? String(n) : ""; }
		if (pg === "migd") { const n = (((m as Record<string, any>).x?.klinik?.visits ?? []) as { unit: string; dispo?: unknown }[]).filter((v) => v.unit === "igd" && !v.dispo).length; return n ? String(n) : ""; }
		if (pg === "mpoli") { const n = (((m as Record<string, any>).x?.klinik?.visits ?? []) as { unit: string; status: string; t: number }[]).filter((v) => v.unit === "poli" && v.status === "tunggu" && Date.now() - v.t < 86400000).length; return n ? String(n) : ""; }
		if (pg === "medjaga") { const n = this.plugin.openTasks(); return n ? String(n) : ""; }
		return "";
	}

	navigate(pg: Page) {
		if (!this.plugin.lic.ok) { void this.onOpen(); return; }
		// halaman lama yang sudah digabung
		if (pg === "medcalc") { setDosisTab(this, "satu"); pg = "mdosis"; }
		else if (pg === "mracik") { setDosisTab(this, "racik"); pg = "mdosis"; }
		else if (pg === "medemerg") { setDosisTab(this, "darurat"); pg = "mdosis"; }
		else if (pg === "mgerus") { setDosisTab(this, "gerus"); pg = "mdosis"; }
		else if (pg === "mcekresep") { setHubTab(this, "inter", "cek"); pg = "medinter"; }
		else if (pg === "mpuasa") { setHubTab(this, "jadwal", "puasa"); pg = "mjadwalwa"; }
		else if (pg === "medjaga") { setHubTab(this, "rawat", "serah"); pg = "medcppt"; }
		else if (pg === "mskor") { setKalkTab(this, "skor"); pg = "medtools"; }
		else if (pg === "minfus") { setHubTab(this, "cairan37", "drip"); pg = "mcairan37"; }
		else if (pg === "mtransfusi") { setHubTab(this, "cairan37", "transfusi"); pg = "mcairan37"; }
		if (this.page === "mauskultasi" && pg !== "mauskultasi") stopAusk();
		const am = ANAT_MODE[pg]; if (am) setAnatMode(am); else if (pg === "medanat" && ANAT_MODE[this.page]) setAnatMode("jelajah");
		if (pg !== this.page) { this.history.push(this.page); this.scrollMem.set(this.page, this.mainEl?.scrollTop ?? 0); }
		bumpUsage(this, pg);
		if (pg !== "med") { const r = this.navData.recentPages; const i = r.indexOf(pg); if (i >= 0) r.splice(i, 1); r.unshift(pg); r.length = Math.min(r.length, 8); }
		this.page = pg;
		{ const sp = spaceOf(pg); const ND = this.navData as { navSpace?: string }; if (sp) ND.navSpace = sp.sp.id; }
		for (const f of [...this.navL]) { try { f(); } catch { /* */ } }
		this.plugin.data.lastPage = pg;
		this.plugin.requestSave();
		this.renderNav();
		this.scrollTopNext = true;
		this.renderPage();
	}
	back() { const p = this.history.pop(); if (p) { this.scrollMem.set(this.page, 0); this.page = p; this.scrollToNext = this.scrollMem.get(p) ?? 0; this.renderNav(); this.renderPage(); } }
	/** 4.5: posisi gulir tiap halaman, dipulihkan saat kembali (tombol kembali). */
	private scrollMem = new Map<Page, number>();
	private scrollToNext: number | null = null;

	private rpTimes: number[] = [];
	private rpWarned = false;
	renderPage() {
		if (this.softT) { window.clearTimeout(this.softT); this.softT = 0; }
		this.softPending = false;
		// 5.9.1: diagnosa — bila halaman digambar ulang terus-menerus, catat sekali di konsol (asal panggilannya)
		const now = Date.now(); this.rpTimes = this.rpTimes.filter((t) => now - t < 4000); if (this.lastRendered === this.page) this.rpTimes.push(now);
		if (this.rpTimes.length > 16 && !this.rpWarned) { this.rpWarned = true; console.warn(`[MedPro] halaman "${this.page}" digambar ulang ${this.rpTimes.length}× dalam 4 detik`, new Error("asal panggilan").stack); }
		const m = this.bodyEl;
		const keep = m.scrollTop;
		sweepMaps(); m.empty(); sweepMaps();
		const top = m.createDiv({ cls: "mp-topbar", attr: { role: "banner" } });
		const narrow = this.contentEl.hasClass("mp-narrow");
		const tl = top.createDiv("mp-top-l");
		const railNow = this.railMode;
		const menu = tl.createEl("button", { cls: "mp-menu-btn mp-side-btn", attr: { "aria-label": narrow ? "Menu" : railNow ? "Bentangkan sidebar" : "Ciutkan sidebar", title: narrow ? "Menu" : railNow ? "Bentangkan sidebar" : "Ciutkan sidebar" } });
		setIcon(menu, narrow ? "menu" : railNow ? "panel-left-open" : "panel-left-close");
		menu.onclick = () => { if (this.contentEl.hasClass("mp-narrow")) this.toggleDrawer(true); else this.toggleRail(); };
		// 4.5: tombol kembali ke halaman sebelumnya (riwayat di dalam MedPro)
		if (this.history.length && this.page !== "med") {
			const prev = PAGES[this.history[this.history.length - 1]];
			const bk = tl.createEl("button", { cls: "mp-menu-btn mp-back-btn", attr: { "aria-label": prev ? `Kembali ke ${prev.label}` : "Kembali", title: prev ? `Kembali ke ${prev.label}` : "Kembali" } });
			setIcon(bk, "arrow-left");
			bk.onclick = () => this.back();
		}
		const meta = PAGES[this.page];
		const t = tl.createEl("nav", { cls: "mp-topbar-t", attr: { "aria-label": "Lokasi halaman" } });
		if (meta) {
			const pz = this.page !== "mpusat" && this.page !== "med" ? pusatOf(this.page) : null;
			if (pz) { const gb = t.createEl("button", { cls: "mp-topbar-grp", attr: { title: `Pusat ${pz.t} — lihat semua alat di pusat ini` } }); setIcon(gb.createSpan({ cls: "mp-topbar-gic", attr: { "aria-hidden": "true" } }), pz.icon ?? "layout-grid"); gb.createSpan({ text: pz.short }); gb.onclick = () => openPusat(this, pz.id); setIcon(t.createSpan({ cls: "mp-topbar-sep", attr: { "aria-hidden": "true" } }), "chevron-right"); }
			else if (this.page !== "mpusat" && this.page !== "med") { const where = spaceOf(this.page); if (where) { const gb = t.createEl("button", { cls: "mp-topbar-grp", attr: { title: `${where.sp.t} › ${where.sub}` } }); setIcon(gb.createSpan({ cls: "mp-topbar-gic", attr: { "aria-hidden": "true" } }), where.sp.icon ?? "layout-grid"); gb.createSpan({ text: where.sp.short }); gb.onclick = () => { (this.navData as { navSpace?: string }).navSpace = where.sp.id; this.toggleDrawer(true); this.renderNav(); }; setIcon(t.createSpan({ cls: "mp-topbar-sep", attr: { "aria-hidden": "true" } }), "chevron-right"); } }
			setIcon(t.createSpan({ cls: "mp-topbar-ic", attr: { "aria-hidden": "true" } }), meta.icon); t.createSpan({ cls: "mp-topbar-name", text: navLabel(this.page), attr: { "aria-current": "page" } });
		}
		if (this.page === "med") {
			t.empty();
			logoLockup(t, { size: narrow ? 28 : 32, version: this.plugin.manifest.version });
		}
		const tr = top.createDiv("mp-top-r");
		moduleTools(this, tr);
		topSearch(this, tr, narrow, () => openQuickSearch(this));
		ctxChip(this, tr, narrow);
		if (!narrow && this.page !== "med") {
			const fav = tr.createEl("button", { cls: "mp-menu-btn mp-fav-btn" + (this.isFav(this.page) ? " is-on" : ""), attr: { "aria-label": "Favorit", "aria-pressed": String(this.isFav(this.page)), title: this.isFav(this.page) ? "Hapus dari favorit" : "Tambahkan ke favorit (muncul di beranda & menu)" } });
			setIcon(fav, "star");
			fav.onclick = () => { this.toggleFav(this.page); fav.toggleClass("is-on", this.isFav(this.page)); fav.setAttr("aria-pressed", String(this.isFav(this.page))); fav.setAttr("title", this.isFav(this.page) ? "Hapus dari favorit" : "Tambahkan ke favorit (muncul di beranda & menu)"); };
		}
		if (!narrow || this.page === "med") workspaceHeader(this, tr);
		bellButton(this, tr);
		avatarButton(this, tr, narrow);
		this.pageSave = null;
		const page = m.createDiv("mp-page mp-page-" + this.page);
		if (this.lastRendered !== this.page) { page.addClass("mp-enter"); this.lastRendered = this.page; }
		try {
			this.route(page);
		} catch (e) {
			console.error(e);
			page.createDiv({ cls: "mp-md-empty", text: "Terjadi kesalahan saat menampilkan halaman ini: " + (e as Error).message });
		}
		afterRender(this, page);
		try { enhancePage(this, page); } catch (e) { console.error(e); }
		// 5.9.1: digambar ulang di halaman yang sama (sinkron, memilih tab/opsi, mengubah isian) → tanpa animasi masuk.
		// Dulu seluruh halaman memudar dari transparan setiap kali (.mp-page/.mp-k-card) = tampak berkedip/refresh.
		if (!page.hasClass("mp-enter")) settleAnimations(m);
		const toTop = this.scrollTopNext; this.scrollTopNext = false;
		const to = this.scrollToNext ?? (toTop ? 0 : keep); this.scrollToNext = null;
		// 4.5: langsung (tanpa animasi gulir halus) agar halaman baru tidak "meluncur" dari posisi lama
		m.scrollTo({ top: to, behavior: "instant" as ScrollBehavior });
		window.requestAnimationFrame(() => m.scrollTo({ top: to, behavior: "instant" as ScrollBehavior }));
		this.refreshBadges();
		for (const f of [...this.renderL]) { try { f(); } catch { /* */ } }
	}
	refreshBadges() {
		this.navEl.querySelectorAll<HTMLElement>(".mp-nav-item[data-page]").forEach((it) => {
			const pg = it.getAttribute("data-page") as Page;
			const b = this.badge(pg);
			let c = it.querySelector(".mp-nav-count");
			if (!b) { c?.remove(); return; }
			if (!c) c = it.createSpan("mp-nav-count");
			c.textContent = b;
		});
	}
	private route(page: HTMLElement) {
		switch (this.page) {
			case "med": return renderDashboard(this, page);
			case "mfavorit": return renderFavorit(this, page);
			case "mlatihan": return renderLatihan(this, page);
			case "mremnote": return renderRemNote(this, page);
			case "mflash": return renderStudio(this, page);
			case "medpenyakit": return renderMedDisease(this, page);
			case "medanat": return renderAnatomy(this, page);
			case "medpf": return renderMedPf(this, page);
			case "medobat": return renderMedDrugs(this, page);
			case "medclass": return renderMedClass(this, page);
			case "medcppt": return renderRawat(this, page);
			case "medjaga": return renderJaga(this, page);
			case "medresep": return renderMedRx(this, page);
			case "medlab": return renderLab(this, page);
			case "medekg": return renderEkg(this, page);
			case "medcalc": setDosisTab(this, "satu"); return renderDosisHub(this, page);
			case "medtools": return renderKalkulator(this, page);
			case "medtox": return renderMedTox(this, page);
			case "medinter": return void tabHub(this, page, { key: "inter", title: "Interaksi & cek resep", icon: "zap", color: "#f97316", sub: "Masukkan obat pasien sekali: interaksi antarpasangan, duplikasi golongan, alergi, dosis maksimal, ginjal, kehamilan & usia.", tabs: [
				{ id: "ix", emoji: "⚡", label: "Cek interaksi", icon: "zap", desc: "Pasangan & duplikasi obat", render: renderMedInter },
				{ id: "cek", emoji: "🛡️", label: "Cek resep pintar", icon: "shield-check", desc: "Alergi, dosis, ginjal, hamil", render: renderRxCheck },
				{ id: "herbal", emoji: "🌿", label: "Herbal, jamu & makanan", icon: "leaf", desc: "Jahe, kunyit, grapefruit, alkohol…", render: herbalTab },
			] });
			case "medemerg": return renderMedEmerg(this, page);
			case "medquiz": return renderMedQuiz(this, page);
			case "mdarurat": return renderEmerg(this, page);
			case "mrak": return renderRak(this, page);
			case "mbinder": return renderBinder(this, page);
			case "mlaut": return renderLaut(this, page);
			case "mtriase": return renderTriase(this, page);
			case "mpocus": return renderPocus(this, page, () => openAnatMode(this, "pocus"));
			case "mvpasien": return renderVPasien(this, page);
			case "mvisum": return renderVisum(this, page, () => openAnatMode(this, "visum"));
			case "mkematian": return renderKematian(this, page);
			case "mjiwa": return renderJiwa(this, page);
			case "mgeriatri": return renderGeriatri(this, page);
			case "mkulit": return renderKulit(this, page);
			case "malat": return renderAlat(this, page);
			case "mleaflet": return renderLeaflet(this, page);
			case "mqr": return renderQr(this, page);
			case "mlayar": { page.addClass("mp-k"); pageHead(page, { icon: "monitor", title: "Monitor", sub: "Layar LCD meja jaga: EKG berjalan, tanda vital pasien CPPT, hasil lab & tren, foto toraks, daftar pasien — tombol di bezel untuk berpindah", color: "#16a34a" }); lcdMonitor(this, page, { big: true }); return; }
			case "minfus": setKalkTab(this, "drip"); return renderKalkulator(this, page);
			case "mventilator": return renderVent(this, page);
			case "mtransfusi": return renderTransfusi(this, page);
			case "mcairan37": return renderCairanHub(this, page);
			case "migd": return renderIgd(this, page);
			case "mgadar": return renderGadar(this, page);
			case "mresus": return renderResus(this, page);
			case "malgo": return renderAlgo(this, page);
			case "mpusat": return renderPusat(this, page);
			case "minternsip": return renderIntern(this, page);
			case "mkonsul": setHubTab(this, "intern", "konsul"); return renderIntern(this, page);
			case "mrujuk": setHubTab(this, "intern", "rujuk"); return renderIntern(this, page);
			case "mbahasa": return renderBahasa(this, page);
			case "mbencana": return renderBencana(this, page);
			case "mronde": return renderRonde(this, page);
			case "masesmen": return renderAsesmen(this, page);
			case "mfrasa": return renderFrasa(this, page);
			case "mkarier": return renderKarier(this, page);
			case "mantrean": return renderAntrean(this, page);
			case "mpasien": return renderPasien(this, page);
			case "mbed": return renderBed(this, page);
			case "mdasbor": return renderDasbor(this, page);
			case "msteroid": return renderSteroid(this, page);
			case "mpoli": return renderPoli(this, page);
			case "mcekresep": return renderRxCheck(this, page);
			case "mlabtren": return renderLabTren(this, page);
			case "mkronis": return renderKronis(this, page);
			case "msurat": return renderSurat(this, page);
			case "mddx": return renderDdx(this, page);
			case "mprosedur": return renderProc(this, page);
			case "mauskultasi": return renderAusk(this, page);
			case "mobstetri": return renderObs(this, page);
			case "mpediatri": return renderPed(this, page);
			case "mimun": return renderImun27(this, page);
			case "mtropis": return renderTropis(this, page);
			case "mantibiotik": return renderAbx(this, page);
			case "mlukabakar": case "mdermatom": case "mneuro": case "melektroda": return renderAnatomy(this, page);
			case "micd": return renderIcd(this, page);
			case "mkartusaku": return renderPocket(this, page);
			case "mgiziklinis": return renderGizi(this, page);
			case "mbisa": return renderBisa(this, page);
			case "mcairan": return renderCairan(this, page);
			case "mskor": setKalkTab(this, "skor"); return renderKalkulator(this, page);
			case "mantikoag": return renderAntikoag(this, page);
			case "mpaliatif": return renderPaliatif(this, page);
			case "mortho": return renderOrtho(this, page);
			case "mneonat": return renderNeonat(this, page);
			case "mendo": return renderEndo(this, page);
			case "mnefro": return renderNefro(this, page);
			case "mhiv": return renderHiv(this, page);
			case "mgigi": return renderGigi(this, page);
			case "mradio": return renderRadio(this, page);
			case "mvaksin": return renderVaksin(this, page);
			case "mskrining": return renderSkrining(this, page);
			case "mepid": return renderEpid(this, page);
			case "mgeo": case "mgeopenyakit": case "mgeofaskes": case "mgeoepid": case "mgeoling": case "mgeobanding": return renderGeoHealth(this, page);
			case "mkerja": return renderKerja(this, page);
			case "mkeluhan": return renderKeluhan(this, page);
			case "mvertigo": return renderVertigo(this, page);
			case "mhemato": return renderHemato(this, page);
			case "mkardio": return renderKardio(this, page);
			case "mparu": return renderParu(this, page);
			case "mluka": return renderLuka(this, page);
			case "mgine": return renderGine(this, page);
			case "muro": return renderUro(this, page);
			case "mmtbs": return renderMtbs(this, page);
			case "mprosim": return renderProsim(this, page);
			case "mppi": return renderPpi(this, page);
			case "mkeluarga": return renderKeluarga(this, page);
			case "metik": return renderEtik(this, page);
			case "mkasus": return renderKasus(this, page);
			case "mbagian": return renderBagian(this, page);
			case "mgame": return renderGameLauncher(this, page);
			case "msetmenu": return renderMenuSettings(this, page);
			case "mtanda": return renderTanda(this, page);
			case "mpato": return renderPatoAtlas(this, page);
			case "mskd": return renderSkd26(this, page);
			case "mtidur": return renderTidur(this, page);
			case "magenda": return renderAgenda(this, page);
			case "mpomodoro": return renderPomo(this, page);
			case "mkios": return renderKios(this, page);
			case "mkartu": return renderKartu(this, page);
			case "mlevel": return renderLevel(this, page);
			case "mskp": return renderSkp(this, page);
			case "mendemis": return renderEndemis(this, page);
			case "mmikro": return renderMikro(this, page);
			case "mkesling": return renderKesling(this, page);
			case "msekolah": return renderSekolah(this, page);
			case "mposyandu": return renderPosyandu(this, page);
			case "mspikes": return renderSpikes(this, page);
			case "mbedahwho": return renderBedahWho(this, page);
			case "mkoreksi": return renderKoreksi(this, page);
			case "mrehab": return renderRehab(this, page);
			case "molahraga": return renderOlahraga(this, page);
			case "mdermo": return renderDermo(this, page);
			case "mo2": return renderO2(this, page);
			case "mjadwalwa": return void tabHub(this, page, { key: "jadwal", title: "Jadwal minum obat → WhatsApp", icon: "alarm-clock", color: "#16a34a", sub: "Susun jam minum obat harian atau saat puasa Ramadan, lalu kirim sebagai pesan WhatsApp ke pasien/keluarga.", tabs: [
				{ id: "harian", emoji: "⏰", label: "Jadwal harian", icon: "alarm-clock", desc: "Jam minum & tanda bahaya", render: renderJadwalWa },
				{ id: "puasa", emoji: "🌙", label: "Saat puasa", icon: "moon-star", desc: "Sahur, berbuka & malam", render: renderPuasa },
			] });
			case "mpuasa": return renderPuasa(this, page);
			case "mgerus": return renderGerus(this, page);
			case "mharga": return renderHarga(this, page);
			case "mmerek": return renderMerek(this, page);
			case "mrme": return renderRme(this, page);
			case "mkop": return renderKop(this, page);
			case "msinkron": return renderSync(this, page);
			case "mdosis": return renderDosisHub(this, page);
			case "mracik": return renderRacik(this, page);
			case "manestesi": return renderAnestesi(this, page);
			case "mneurodx": return renderNeuroDx(this, page);
			case "mlogbook": return renderLogbook(this, page);
			case "mkontak": return renderKontak(this, page);
		}
	}
}
export type HubView = MedHubView;
