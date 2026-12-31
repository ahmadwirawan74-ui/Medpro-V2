/**
 * MedPro All In One — tampilan utama (shell): navigasi samping (laptop) / laci (HP), kepala halaman, dan router.
 * Kerangka & perilaku = 5.13.0; tab internal, riwayat maju/mundur, pintasan yang bisa diubah, privasi & mode hemat dari 7.x berjalan di belakangnya.
 */
import { hideHover } from "./ui/hover";
import { ambilTab } from "./f9/galeri";
import { renderDosisHub, setDosisTab } from "./f-dosis2";
import { renderRacik } from "./racik";
import { renderSync } from "./sync-ui";
import { renderCairanHub } from "./cairan";
import { herbalTab } from "./obat-x";
import { setHubTab, tabHub } from "./tab-hub";
import { renderKalkulator, setKalkTab } from "./f-kalk";
import { ItemView, Platform, WorkspaceLeaf, setIcon } from "obsidian";
import type MedProPlugin from "./main";
import { renderMedDrugs, renderMedEmerg, renderMedInter } from "./medis";
import { renderMedClass, renderMedQuiz, renderMedTox } from "./medis2";
import { renderMedDisease, renderMedRx } from "./medis3";
import { renderFavorit } from "./pages/favorit";
import { renderDashboard } from "./pages/dashboard";
import { renderGeoHealth } from "./geo/page";
import { sweepMaps } from "./geo/lib";
import { bacaSaatBuka, BelumSiap, kartuTunggu } from "./paket-dasar";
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
import { renderVent } from "./f-icu";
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
import { renderAlatPeriksa } from "./instruments";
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
import { renderOrtho, renderNeonat, renderEndo, renderNefro, renderHiv, renderGigi } from "./f-g2";
import { renderAlatMedis } from "./il/halaman";
import { renderRadiologi } from "./rad/halaman";
import { renderVaksin, renderSkrining, renderEpid, renderKerja } from "./f-g3";
import { renderKeluhan, renderVertigo, renderHemato, renderKardio, renderParu } from "./f-g4";
import { renderLuka, renderGine, renderUro, renderMtbs } from "./f-g5";
import { renderProsim, renderPpi } from "./f-g6a";
import { renderKeluarga, renderEtik } from "./f-g6b";
import { renderKasus } from "./f-g6c";
import { renderBagian } from "./bagian";
import { renderGameLauncher } from "./game/launcher";
import { bumpUsage, corePages, isHidden, profileOf, topUsed } from "./nav-profile";
import { renderMenuSettings } from "./nav-profile";
import { renderTanda } from "./f-pato";
import { renderPatoAtlas } from "./f-pato";
import { renderSkd26 } from "./f-skd26";
import { renderTidur } from "./f-pribadi";
import { renderPomo } from "./f-pomo";
import { mountFloat } from "./float";
import { mmss, onPomo, pomo, remaining } from "./pomo";
// alat klinis (7.x)
import { renderAusk8 } from "./ct/auskultasi";
import { renderBalans } from "./ct/balans";
import { alatOn, dwiMasuk, setAlat } from "./ct/dwi";
import { renderLuka8 } from "./ct/luka";
import { renderTransfusi8 } from "./ct/transfusi";
import { renderElektrolit } from "./ct/elektrolit";
import { renderEncer } from "./ct/encer";
import { renderHemo } from "./ct/hemo";
import { renderKaliper } from "./ct/kaliper";
import { renderLapor } from "./ct/lapor";
import { renderNeuro } from "./ct/neuro";
import { renderPedGawat } from "./ct/pedgawat";
import { renderPolaLab } from "./ct/polalab";
import { renderKlinis } from "./ct/pusat";
import { renderTimer } from "./ct/timer";
import { renderVentSim } from "./ct/ventsim";
import { renderRehab } from "./rehab/ui";
// tab internal, riwayat, preferensi & pintasan (7.x)
import { togglePomo } from "./shell/actions";
import { homeMode } from "./shell/mode";
import { applyPrefs, keyFrom, keyOf, ui, type KeyId } from "./shell/prefs";
import { pasangTunda, readState, titleOf, writeState } from "./shell/state";
import { TabSet, type HTab } from "./shell/tabs";
import { renderTampilan } from "./shell/tampilan";
import { pasangGerak } from "./ui/gerak";
import { iconize, watchGlyphs } from "./ui/glyph";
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
import { currentPusat, openPusat, renderPusat } from "./pusat";
import { bukaLainnya } from "./padu/lainnya";
import { KEL, kelDari, lokasiDari } from "./padu/peta";
import { bukaRuang, ruangDari } from "./padu/gabung";
import { renderInternsip, renderKonsul, renderRujuk } from "./internship/layar";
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
import { chubby } from "./ui/art";
import { dsRing, tutupPanel } from "./ui/ds";
import { learnedCount } from "./dz-learn";
import { nanti } from "./shell/nanti";
import { DISEASES } from "./med-dis";
import { pasangSalah } from "./ui/salah";
import { avatarButton, bellButton, navLabel, notifications, openActions, pomoMini, quickMenu, topSearch } from "./ui/shell";
import { navBlock, navKelompok, navRecent } from "./ui/sidenav";
import { sapuLepas } from "./ui/lepas";
import { KEYS9, PAGES9, type Page9 } from "./f9/daftar";
import { renderF9 } from "./f9";
import { renderKalender } from "./kal/ui/halaman";

export const VIEW_TYPE_MEDPRO = "medpro-all-in-one";

export type Page = "med" | "medpenyakit" | "medanat" | "medpf" | "medobat" | "medclass" | "medcppt" | "medjaga" | "medresep" | "medlab" | "medekg" | "medcalc" | "medtools" | "medtox" | "medinter" | "medemerg" | "medquiz"
	| "mdarurat" | "minfus" | "mventilator" | "mtransfusi" | "mcairan37" | "migd" | "mpoli" | "mgadar" | "mresus" | "malgo" | "mantrean" | "mpusat" | "minternsip" | "mkonsul" | "mrujuk" | "mbahasa" | "mbencana" | "mronde" | "masesmen" | "mfrasa" | "mkarier" | "mpasien" | "mbed" | "mdasbor" | "msteroid" | "mcekresep" | "mlabtren" | "mkronis" | "msurat" | "mddx" | "mprosedur" | "mauskultasi"
	| "mobstetri" | "mpediatri" | "mimun" | "mtropis" | "mantibiotik" | "mlukabakar" | "mdermatom" | "mneuro" | "micd" | "mkartusaku" | "mlogbook" | "mkontak"
	| "mrak" | "mbinder" | "mlaut" | "mtriase" | "mpocus" | "mvpasien" | "mvisum" | "mkematian" | "mjiwa" | "mgeriatri" | "mkulit" | "malat" | "malatmedis" | "mleaflet" | "mqr" | "mlayar" | "msetmenu" | "mtanda" | "mpato" | "mskd" | "mtidur" | "mkios" | "mkartu" | "mlevel" | "mskp" | "mendemis" | "mmikro" | "mkesling" | "msekolah" | "mposyandu" | "mspikes" | "mbedahwho" | "mkoreksi" | "molahraga" | "mdermo" | "mo2" | "mjadwalwa" | "mpuasa" | "mgerus" | "mharga" | "mmerek" | "mrme" | "mkop" | "msinkron" | "magenda" | "mpomodoro"
	| "mgiziklinis" | "mdosis" | "mracik" | "manestesi" | "mneurodx" | "melektroda" | "mbisa" | "mcairan" | "mskor" | "mantikoag" | "mpaliatif" | "mortho" | "mneonat" | "mendo" | "mnefro" | "mhiv" | "mgigi" | "mradio" | "mvaksin" | "mskrining" | "mepid" | "mkerja" | "mkeluhan" | "mvertigo" | "mhemato" | "mkardio" | "mparu" | "mluka" | "mgine" | "muro" | "mmtbs" | "mprosim" | "mppi" | "mkeluarga" | "metik" | "mkasus" | "mbagian" | "mgame" | "mfavorit" | "mlatihan"
	| "mgeo" | "mgeopenyakit" | "mgeofaskes" | "mgeoepid" | "mgeoling" | "mgeobanding" | "mremnote" | "mflash" | "mtampilan" | "mrehab"
	| "mklinis" | "mencer" | "mbalans" | "melektrolit" | "mventsim" | "mhemo" | "mpedgawat" | "mtimer" | "mkaliper" | "mpfneuro" | "mpolalab" | "mlapor" | Page9;
/** Halaman yang membuka atlas 3D pada mode klinis tertentu. */
const ANAT_MODE: Partial<Record<Page, "bakar" | "dermatom" | "neuro" | "lead">> = { mlukabakar: "bakar", mdermatom: "dermatom", mneuro: "neuro", melektroda: "lead" };

export const PAGES: Partial<Record<Page, { label: string; icon: string; desc: string; color: string }>> = {
	med: { label: "Beranda", icon: "home", desc: "Cari apa saja: penyakit, obat, anatomi, pemeriksaan fisik, pasien & alat klinis", color: "#0d9488" },
	medpenyakit: { label: "Penyakit", icon: "stethoscope", desc: "Definisi sampai tata laksana dan resep, dengan label SKD 2026 (tuntas atau awal dan rujuk)", color: "#16a34a" },
	medanat: { label: "Anatomy Lab", icon: "person-standing", desc: "Atlas tubuh 3D: jelajah, belajar, latihan, dan anatomi klinis", color: "#e11d48" },
	medpf: { label: "Pemeriksaan fisik", icon: "scan-eye", desc: "Materi pemeriksaan fisik lengkap sesuai SKDI 2019: langkah, OSCE & temuan abnormal", color: "#db2777" },
	medobat: { label: "Obat", icon: "pill", desc: "Database obat: dosis, cara pakai, kontraindikasi, kehamilan, interaksi", color: "#7c3aed" },
	medclass: { label: "Farmakologi", icon: "book-open", desc: "Golongan obat: mekanisme, prototipe, efek samping, mutiara klinis", color: "#8b5cf6" },
	medcppt: { label: "Rawat & CPPT", icon: "clipboard-list", desc: "Papan visite, CPPT (SOAP), tugas jaga & serah terima SBAR dalam satu alur", color: "#0ea5e9" },
	medjaga: { label: "Serah terima & tugas jaga", icon: "repeat", desc: "Serah terima SBAR + I-PASS per tingkat keparahan, read-back, mode presentasi, tugas jaga", color: "#0284c7" },
	medresep: { label: "Resep", icon: "file-text", desc: "Resep lengkap berdasarkan penyakit, dosis anak otomatis, ekspor PDF", color: "#0891b2" },
	medlab: { label: "Lab & AGD", icon: "flask-conical", desc: "Nilai rujukan lab, analisis gas darah, anion gap, koreksi elektrolit", color: "#f59e0b" },
	medekg: { label: "EKG & radiologi", icon: "activity", desc: "Baca EKG sistematis dengan contoh gelombang, kalkulator QTc/aksis, foto toraks", color: "#ef4444" },
	medtools: { label: "Kalkulator klinis", icon: "gauge", desc: "Satu halaman: cairan & infus anak/dewasa (rumatan, dehidrasi, syok, DBD, luka bakar, tetesan), ginjal, IMT/BSA, elektrolit, syringe pump, skor klinis, insulin/heparin/kalium drip", color: "#6366f1" },
	mklinis: { label: "Alat klinis", icon: "briefcase-medical", desc: "14 alat klinis: obat & cairan, gawat darurat, diagnostik, dokumentasi", color: "#0891b2" },
	mencer: { label: "Pengenceran obat IV", icon: "test-tubes", desc: "Rekonstitusi, volume ambil, konsentrasi akhir, laju pompa, label, dan kompatibilitas obat IV", color: "#0d9488" },
	mbalans: { label: "Monitoring cairan", icon: "droplets", desc: "Intake-output per pasien, balans kumulatif, urine mL/kg/jam, berat badan, dan akumulasi cairan", color: "#0284c7" },
	melektrolit: { label: "Elektrolit & osmolaritas", icon: "atom", desc: "Studio elektrolit: natrium, kalium, kalsium, magnesium, fosfat, osmolalitas, proyeksi koreksi, dan konversi satuan", color: "#f59e0b" },
	mventsim: { label: "Simulator ventilator", icon: "wind", desc: "Simulasi pendidikan ventilator: gelombang real-time, loop, mekanika paru, skenario, dan kuis", color: "#7c3aed" },
	mhemo: { label: "Hemodinamik & syok", icon: "heart-pulse", desc: "MAP, indeks syok, curah jantung, SVR, hantaran & konsumsi oksigen, laktat serial, dan perbandingan syok", color: "#dc2626" },
	mpedgawat: { label: "Gawat darurat anak", icon: "baby", desc: "Satu layar kegawatan anak: tanda vital, obat, cairan, ukuran alat, energi defibrilasi, dan kartu darurat", color: "#e11d48" },
	mtimer: { label: "Timer klinis", icon: "alarm-clock", desc: "Timer banyak pasien dengan jatuh tempo, pengulangan, tunda beralasan, dan riwayat", color: "#ea580c" },
	mkaliper: { label: "Kaliper EKG", icon: "ruler", desc: "Impor gambar EKG, kalibrasi kertas & gain, ukur interval, QTc, sumbu, dan anotasi", color: "#ef4444" },
	mpfneuro: { label: "Pemeriksaan neurologis", icon: "brain", desc: "Motorik MRC, sensorik, refleks, saraf kranial, koordinasi, dan narasi status neurologis", color: "#8b5cf6" },
	mpolalab: { label: "Pola laboratorium", icon: "scan-line", desc: "Pusat analisis pola lab: anemia, ginjal, hati, gas darah, endokrin, koagulasi, kardiologi, dan cairan tubuh", color: "#d97706" },
	mlapor: { label: "Laporan klinis", icon: "clipboard-pen-line", desc: "Penyusun laporan: DPJP, konsulen, SOAP, SBAR, I-PASS, visite, rujukan, resume, dan pascaoperasi", color: "#2563eb" },
	medtox: { label: "Antidot", icon: "skull", desc: "Keracunan & antidot dengan kalkulator dosis tiap antidot", color: "#475569" },
	medinter: { label: "Interaksi & cek resep", icon: "zap", desc: "Cek interaksi & duplikasi beberapa obat sekaligus + cek resep pintar (alergi, dosis maks, ginjal, hamil)", color: "#f97316" },
	medemerg: { label: "Dosis darurat anak", icon: "heart-pulse", desc: "Dosis resusitasi & kejang anak berdasarkan berat badan", color: "#dc2626" },
	medquiz: { label: "Kuis obat", icon: "target", desc: "Kuis farmakologi otomatis dari database obat", color: "#db2777" },
	mdarurat: { label: "Code Blue & algoritma", icon: "siren", desc: "Pencatat Code Blue (timer RJP & epinefrin) + algoritma ACLS, anafilaksis, kejang, KAD", color: "#dc2626" },
	mventilator: { label: "Ventilator & O₂", icon: "wind", desc: "Setelan awal ventilator (ARDS), FiO₂ alat oksigen, HFNC & indeks ROX, penyesuaian dari AGD", color: "#0284c7" },
	mtransfusi: { label: "Transfusi", icon: "droplet", desc: "Kebutuhan komponen, kecocokan ABO & Rh, pelaksanaan dengan checklist & pemantauan, reaksi transfusi", color: "#b91c1c" },
	mcekresep: { label: "Cek resep pintar", icon: "shield-check", desc: "Alergi, duplikasi, dosis maksimal, ginjal, kehamilan, & interaksi dalam satu panel", color: "#0e7490" },
	mlabtren: { label: "Tren lab", icon: "chart-line", desc: "Grafik lab serial per pasien; nilai abnormal ditandai; masuk ke SBAR & PDF", color: "#d97706" },
	mkronis: { label: "Penyakit kronis", icon: "heart-handshake", desc: "Kartu Prolanis DM, hipertensi, PGK: grafik, status target, pengingat kontrol", color: "#be123c" },
	msurat: { label: "Surat medis", icon: "mail", desc: "Keterangan sakit, rujukan BPJS, keterangan sehat, informed consent, resume medis → PDF", color: "#7c3aed" },
	mddx: { label: "Diagnosis banding", icon: "list-tree", desc: "Dari gejala dan temuan ke kemungkinan penyakitnya", color: "#15803d" },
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
	malatmedis: { label: "Alat medis 3D", icon: "briefcase-medical", desc: "Atlas alat dalam 3D, meja kerja, latihan, dan simulator", color: "#0d9488" },
	mradio: { label: "Radiologi interaktif", icon: "scan", desc: "Atlas citra, latihan membaca, jaga IGD, dan tinjauan kesalahan untuk foto, CT, MRI, dan USG", color: "#2563eb" },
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
	mluka: { label: "Luka kronis & kaki diabetik", icon: "bandage", desc: "Wagner & PEDIS, skala Braden, pemilihan balutan modern (konsep TIME), peta tubuh & pemantauan luka", color: "#c2410c" },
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
	mtampilan: { label: "Pusat tampilan", icon: "palette", desc: "Tema, aksen, ukuran huruf, kepadatan, animasi, navigasi bawah, pintasan keyboard, dan preset per peran", color: "#475569" },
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
	molahraga: { label: "Kedokteran olahraga", icon: "dumbbell", desc: "PAR-Q+, evaluasi pra-partisipasi, resep FITT & zona denyut, cedera olahraga", color: "#ea580c" },
	mrehab: { label: "Rehab & olahraga", icon: "dumbbell", desc: "48 program rehabilitasi, 1.286 latihan bergambar dan animasi 3D, atlas cedera, analisis gerak, permainan rehab, resep FITT-VP, dan jurnal", color: "#0d9488" },
	mdermo: { label: "Dermatoskopi", icon: "scan-search", desc: "ABCD (Total Dermoscopy Score) & 7-point checklist — lesi jinak vs ganas", color: "#a16207" },
	mo2: { label: "Durasi tabung oksigen", icon: "cylinder", desc: "Berapa menit tabung O₂ bertahan pada aliran tertentu — transport & rujukan", color: "#0284c7" },
	mjadwalwa: { label: "Jadwal minum obat → WhatsApp", icon: "alarm-clock", desc: "Jam minum obat harian & saat puasa Ramadan, aturan makan & tanda bahaya jadi pesan WA siap kirim", color: "#16a34a" },
	mpuasa: { label: "Jadwal obat saat puasa", icon: "moon-star", desc: "Atur obat rutin ke sahur, berbuka & malam selama Ramadan + pesan WA", color: "#0f766e" },
	mgerus: { label: "Obat yang tidak boleh digerus", icon: "ban", desc: "Lepas lambat, salut enterik, kapsul khusus — alternatif untuk NGT & puyer anak", color: "#dc2626" },
	mharga: { label: "Perkiraan harga resep", icon: "receipt", desc: "Estimasi biaya obat generik per resep; tabel harga bisa disesuaikan apotek/e-katalog", color: "#16a34a" },
	mmerek: { label: "Nama dagang → generik", icon: "tags", desc: "Ketik merek obat Indonesia → zat aktif, sediaan, dosis & halaman obat", color: "#9333ea" },
	mrme: { label: "Ekspor RME, SATUSEHAT & PCare", icon: "database", desc: "FHIR SATUSEHAT, bridging PCare BPJS, CSV untuk eClinic/DoctorTool/SIMKlinik", color: "#0e7490" },
	magenda: { label: "Kalender & agenda", icon: "calendar-days", desc: "Kalender, giliran dan jadwal kelompok, tugas, rencana belajar, internship, kebiasaan, pengingat, dan statistik", color: "#4f46e5" },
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
	mpusat: { label: "Semua fitur", icon: "layout-grid", desc: "Semua halaman, fitur, kalkulator, dan alat dalam satu daftar yang bisa dicari, disaring, dan difavoritkan", color: "#0ea5e9" },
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
	mkematian: { label: "Sertifikat kematian", icon: "file-x", desc: "Rantai penyebab kematian + ICD-10, cek kualitas, autopsi verbal, PDF", color: "#475569" },
	mjiwa: { label: "Kesehatan jiwa", icon: "brain-circuit", desc: "SRQ-20, PHQ-9, GAD-7, risiko bunuh diri, psikofarmaka dasar", color: "#7c3aed" },
	mgeriatri: { label: "Geriatri", icon: "accessibility", desc: "Barthel, tes mental singkat, risiko jatuh + TUG, obat pada lansia", color: "#a16207" },
	mkulit: { label: "Atlas kulit", icon: "hand", desc: "Efloresensi bergambar & diagnosis banding lesi kulit", color: "#c2410c" },
	malat: { label: "Alat pemeriksaan", icon: "scan-search", desc: "Visus, kontras, warna, tremor, goniometer, luka, Cobb, CTR, napas, kontraksi, infus, suara, dan uji kognitif di layar", color: "#0e7490" },
	mleaflet: { label: "Leaflet & kartu obat", icon: "newspaper", desc: "Leaflet edukasi bergambar & kartu minum obat bergambar, siap cetak", color: "#ea580c" },
	mlayar: { label: "Monitor pasien", icon: "monitor", desc: "Layar LCD: EKG berjalan, monitor tanda vital pasien, hasil lab & tren, foto toraks, daftar pasien", color: "#16a34a" },
	mqr: { label: "Serah terima QR/SMS", icon: "qr-code", desc: "Kirim CPPT, SBAR, rujukan lewat QR/SMS tanpa internet; impor tanpa duplikat", color: "#0f766e" },
	mkontak: { label: "Kontak & jadwal", icon: "contact", desc: "Kontak rujukan & konsulen (siapa jaga sekarang), kalender jaga, rekap jam", color: "#0369a1" },
	...PAGES9,
};
/** Tab utama (ubin sidebar & navigasi bawah). */
export const MAIN_TABS: Page[] = ["med", "magenda", "mpomodoro", "medcppt"];
export const NAV: [string, Page[]][] = [["", ["med", "magenda", "mpomodoro"]], ...NAV_GROUPS];
/** Kata kunci tambahan untuk pencarian menu (sinonim, singkatan, istilah awam). */
export const PAGE_KEYS: Partial<Record<Page, string>> = {
	...KEYS9,
	mtampilan: "tampilan tema gelap terang amoled font huruf ukuran kepadatan kompak animasi pintasan keyboard shortcut kontras privasi preset kustomisasi",
	mrehab: "rehab rehabilitasi fisioterapi latihan olahraga senam peregangan program pemutar sesi lbp nyeri punggung lutut bahu stroke jantung ppok diabetes hamil lansia jatuh sarkopenia 6mwt tug sppb fitt kalori 1rm exercise workout",
	mklinis: "clinical tools pusat alat klinis kalkulator",
	mencer: "pengenceran obat iv dilution kompatibilitas y-site vial ampul syringe pump infusion pump label obat high alert",
	mbalans: "balans cairan fluid balance intake output urine output diuresis drain ngt iwl",
	melektrolit: "elektrolit hiponatremia hipernatremia hipokalemia hiperkalemia hipokalsemia hiperkalsemia magnesium fosfat osmolar gap anion gap free water deficit adrogue",
	mventsim: "simulator ventilator simulasi vcv pcv simv psv cpap waveform loop asinkroni auto peep",
	mhemo: "hemodinamik syok shock index map cardiac output svr do2 vo2 laktat clearance perfusi",
	mpedgawat: "gawat darurat anak pediatric emergency ett lma defibrilasi epinefrin kartu darurat pals pews",
	mtimer: "timer klinis pengingat alarm observasi pasien stopwatch countdown",
	mkaliper: "kaliper ekg ecg caliper qtc interval pr qrs rr kalibrasi anotasi",
	mpfneuro: "pemeriksaan neurologis status neurologis mrc refleks babinski nervus kranialis dermatom miotom",
	mpolalab: "pola laboratorium mentzer fena aki child pugh meld fib-4 apri light saag dic troponin heatmap",
	mlapor: "laporan klinis handover operan sbar ipass whatsapp konsulen dpjp resume rujukan presentasi kasus",
	msetmenu: "atur menu profil sembunyikan ringkas compact pengaturan tampilan bingung",
	mfavorit: "favorit bookmark simpan tersimpan bintang star penanda koleksi terakhir dibuka riwayat",
	mflash: "studio flashcard kartu hafalan dek deck fsrs anki spaced repetition berjarak pengingat jadwal ulang berurutan acak sinkron cadangan statistik heatmap image occlusion obsidian",
	mremnote: "remnote catatan saya impor flashcard kartu hafalan cloze image occlusion oklusi gambar highyield ukmppd anki spaced repetition",
	mlatihan: "kuis latihan soal ujian ukmppd cbt mcq flashcard kartu ulang spaced repetition berjarak tryout skor xp level streak arena benar salah kasus misteri",
	mtanda: "mekanisme tanda klinis gejala sign semiologi ekg mengapa why",
	mpato: "patofisiologi mindmap mekanisme alur peta pikiran pathophysiology latihan ukmppd",
	mskd: "skdi skd 2026 kki standar kompetensi dokter tuntas rujuk keterampilan prosedur ukmppd",
	magenda: "kalender jadwal agenda acara jaga shift giliran dinas roster kelompok tukar jaga internship rotasi waktu kosong tugas hitung mundur beban kerja ekspor ics excel ujian ukmppd osce stase kuliah todo to-do habit kebiasaan pengingat reminder kontrol rekap bulanan heatmap streak",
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
	mpusat: "pusat semua alat menu daftar kategori kelompok ruang kerja semua fitur letak baru pindah",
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
	mnefro: "aki ginjal kreatinin fena dialisis", mhiv: "hiv pep prep sifilis ims gonore arv", mgigi: "gigi pulpitis abses ludwig", malatmedis: "instrumen klem gunting pinset skalpel stetoskop laringoskop alat bedah pemegang jarum needle holder baki steril osce monitor defibrilator tensimeter kateter spekulum forseps goniometer 3d", mradio: "ct scan rontgen thorax toraks xray x-ray mri usg citra pacs atlas latihan jaga baca foto bno ct kepala edh sdh sah ich infark pneumotoraks efusi pneumonia aspects", mvaksin: "imunisasi vaksin kejar susulan dewasa haji umrah travel", mimun: "imunisasi jadwal idai 2027 vaksin bayi anak bcg polio dtp hib pcv rotavirus mr mmr hpv dengue tifoid varisela kia posyandu",
	mskrining: "iva papsmear sadanis mamografi kanker", mepid: "klb wabah attack rate kurva epidemi w1 w2", mgeo: "peta indonesia geohealth health map provinsi kabupaten kota wilayah sebaran maplibre kemenkes profil kesehatan epidemiologi data resmi", mgeopenyakit: "peta penyakit sebaran tbc dbd malaria pneumonia heatmap koroplet", mgeofaskes: "peta fasilitas kesehatan puskesmas rumah sakit klinik apotek lab jangkauan akses", mgeoepid: "analitik epidemiologi insidensi prevalensi per 100.000 peringkat wilayah", mgeoling: "kesehatan lingkungan banjir kualitas udara air bersih sanitasi iklim peta", mgeobanding: "bandingkan wilayah provinsi kabupaten perbandingan indikator", mkerja: "laik kerja terbang menyelam bising okupasi", mkeluhan: "nyeri dada sesak sakit kepala sinkop pingsan nyeri punggung demam anak algoritma",
	mvertigo: "pusing berputar hints epley dix hallpike", mhemato: "anemia mcv trombositopenia darah", mkardio: "hipertensi gagal jantung gdmt", mparu: "asma ppok inhaler rokok merokok", mluka: "ulkus kaki diabetik dekubitus balutan", mgine: "haid perdarahan uterus keputihan menopause kontrasepsi darurat",
	mgame: "game pixel clinic simulasi klinik rumah sakit puskesmas rpg bermain latihan kasus pasien skdi 4a 3a 3b igd poli rawat inap farmasi lab radiologi belajar sambil bermain", mbagian: "bagian stase psikiatri indera mata tht respirasi paru kardiovaskular jantung gastro ginjal saluran kemih obgyn obstetri ginekologi endokrin metabolik nutrisi hematologi imunologi infeksi bedah integumen kulit garpu tala mata merah otoskopi spirometri pola napas ekg dipstik kdigo abortus tfu dengue pola demam alvarado hernia jahitan tetanus tinea skabies kusta akne ppdgj status mental", muro: "bph prostat kateter retensi batu ginjal", mmtbs: "balita sakit mtbs mtbm", mprosim: "ngt kateter infus jahit luka simulasi", mppi: "apd isolasi cuci tangan infeksi", mkeluarga: "genogram apgar kunjungan rumah keluarga", metik: "informed consent etik hukum rahasia uu visum", mkasus: "kasus harian latihan soal streak",
	mpediatri: "anak bayi gizi stunting kurva tumbuh imunisasi f75 dosis anak", mobstetri: "hamil kehamilan kspr kb kontrasepsi partograf persalinan mgso4 oksitosin pph preeklamsia",
	mlayar: "ekg lcd layar monitor vital lab rontgen", mdarurat: "code blue henti jantung rjp cpr acls resusitasi bls", mlaut: "ubur ikan selam tenggelam laut",
	mtriase: "bencana gempa kapal korban massal start salt", mqr: "rujukan konsul serah terima sms qr", mvisum: "forensik luka polisi visum", mkematian: "meninggal jenazah sertifikat kematian",
	medcppt: "soap pasien rekam medis catatan perkembangan visite ruangan bangsal serah terima sbar ipass", mjiwa: "depresi cemas bunuh diri psikiatri jiwa", malat: "alat pemeriksaan toolkit instrumen kontras warna tremor spiral ketuk reaksi neglect goniometer rom luka cobb ctr skoliometer kontraksi infus tetes keseimbangan fonasi disartria jam trail making konvergensi mata visus snellen amsler telinga pendengaran pupil",
	mleaflet: "edukasi penyuluhan cetak pamflet leaflet imunisasi stunting mpasi", mgiziklinis: "gizi imt bmi diet kalori menu makanan obesitas nutrisi pdf turun berat badan naik bb maintain otot bulking defisit menu 14 hari belanja dash 3j mediterania puasa intermiten vegetarian penukar olahraga met air minum",
	mracik: "racik racikan salep krim pasta bedak losio topikal kulit ungt ungentum basis vaselin asam salisilat sulfur urea lcd whitfield 2-4 skabies tinea kalus ftu etiket obat luar",
	mdosis: "ginjal hati egfr crcl child pugh konversi steroid opioid insulin statin tapering turun dosis obat program oat filariasis arv dosis obat puyer racikan pulveres sirup tablet sediaan mg kg bb anak sl saccharum lactis resep kalkulator dosis", manestesi: "anestesi bius spinal ett intubasi lidokain asa mallampati",
	mneurodx: "neurologi topis etiologi stroke lesi", medekg: "jantung irama qtc sadapan lead koroner ekg", melektroda: "elektroda ekg lead v1 v6 defibrilator pad suntik im injeksi wsd dekompresi pungsi lumbal 3d",
	mtropis: "malaria tb kusta dbd rabies tifoid tipes tropis", medtools: "kalkulator hitung rumus infus cairan tetesan tpm rumatan dehidrasi syok dbd luka bakar parkland skor gcs egfr imt elektrolit insulin heparin kalium", medcalc: "kalkulator skor rumus hitung", medobat: "obat dosis farmakologi", medpenyakit: "penyakit skdi materi diagnosis terapi",
	medlab: "laboratorium nilai normal lab darah", medresep: "resep obat tulis", mcekresep: "cek resep alergi interaksi dosis", micd: "icd 10 kode bpjs fornas klaim diagnosis",
	medanat: "anatomi 3d anatomy lab atlas tubuh tulang otot organ saraf sendi pembuluh kuis anatomi origo insersio", medpf: "pemeriksaan fisik skdi langkah", medinter: "interaksi obat", medtox: "keracunan toksikologi antidotum overdosis",
	minfus: "infus cairan tetesan maintenance", mventilator: "ventilator icu", mtransfusi: "transfusi darah prc komponen golongan abo rhesus kantong reaksi", mantibiotik: "antibiotik infeksi", mkartusaku: "kartu saku ringkas",
};


/** Letak gulir terakhir tiap wadah halaman, dari peristiwa gulirnya, supaya tidak perlu dibaca (membacanya memaksa tata letak). */
const GULIR = new WeakMap<HTMLElement, number>();
export class MedHubView extends ItemView {
	navEl!: HTMLElement;
	/** Tab internal (7.x): tiap tab punya wadah gulir .mp-main sendiri; satu tab = tampilan 5.13 apa adanya. */
	tabs!: TabSet;
	get page(): Page { return this.tabs?.cur.page ?? "med"; }
	set page(p: Page) { if (this.tabs) this.tabs.cur.page = p; }
	get mainEl(): HTMLElement { return this.tabs?.cur.pane; }
	get bodyEl(): HTMLElement { return this.mainEl; }
	/** Bilah atas halaman yang sedang tampil (berada di dalam wadah gulir, seperti 5.13). */
	get topEl(): HTMLElement | null { return this.mainEl?.querySelector<HTMLElement>(":scope > .mp-topbar") ?? null; }
	/** 10.0.1: dipasang Beranda. Memperbarui isi kartunya di tempat; false berarti halamannya perlu digambar ulang. */
	segarDiam: (() => boolean) | null = null;
	private lastRendered = "";
	private drawerOpen = false;
	/** isi laci menu belum dirakit; dirakit saat laci dibuka */
	private navBasi = false;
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
			if (typing || this.contentEl.querySelector(".mp-ip-jalan") || Date.now() - this.lastUserAt < 1500 || Date.now() - this.softAt < 2000) { this.softT = window.setTimeout(tick, 1200); return; }
			this.softAt = Date.now();
			this.tabs?.markDirty();
			if (this.page === "med" && this.segarDiam?.()) { this.refreshBadges(); return; }
			this.renderPage();
		};
		this.softT = window.setTimeout(tick, 250);
	}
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
		root.addClass("mp");
		// 5.2: tentukan mode HP sebelum render pertama agar bilah atas langsung versi HP
		this.lebarC = root.clientWidth; root.toggleClass("mp-narrow", root.clientWidth > 0 && root.clientWidth < 760);
		root.setAttr("data-mp-theme", themeAttr(this.plugin.data.settings.theme).attr);
		this.plugin.applyTheme();
		if (!this.plugin.lic.ok) { this.tabs = undefined as unknown as TabSet; renderLogin(this.plugin, root); return; }
		void bacaSaatBuka(this.plugin);
		this.fitObNavbar(); // sebelum ada isinya: memasang variabel pada akar sesudah halaman tergambar memaksa gaya semuanya dihitung dua kali
		const shell = root.createDiv("mp-shell");
		root.onkeydown = (e) => this.onKey(e);
		// 4.3: frasa cepat — ketik ";;" di kolom teks mana pun
		root.oninput = (e) => frasaInput(this, e);
		if (!this.actHooked) {
			this.actHooked = true; pasangGerak(this, root);
			const mark = () => { this.lastUserAt = Date.now(); };
			for (const ev of ["pointerdown", "keydown", "input", "wheel", "touchstart", "touchmove"]) root.addEventListener(ev, mark, { capture: true, passive: true });
		}
		this.navEl = shell.createDiv("mp-nav");
		const col = shell.createDiv("mp-col");
		const scrim = shell.createDiv("mp-scrim");
		scrim.onclick = () => this.toggleDrawer(false);
		const last = this.plugin.data.lastPage as Page;
		this.tabs = new TabSet(this, col, (pane) => this.hookPane(pane));
		this.tabs.init(last && PAGES[last] ? last : "med");
		this.renderNav();
		this.renderPage();
		this.floatOff = mountFloat(this);
		this.mountBottomNav(root);
		this.mountScreenModes(root);
		this.remounts.push(this.plugin.onSaveRequest(() => this.tabs?.markDirty()), watchGlyphs(root), pasangSalah(root));
		nanti(() => { if (this.contentEl.isConnected) void import("./padu/pasien").then((m) => this.remounts.push(m.jagaKonteks(this))); }, 1800);
	}
	// ---------------------------------------------------------------- pintasan keyboard (bisa diubah di Pusat tampilan)
	private onKey(e: KeyboardEvent) {
		if (!this.tabs || e.defaultPrevented) return; // sudah ditangani halaman (mis. Alt+P/F/B di Resep): jangan jalankan dua aksi sekaligus
		const k = keyFrom(e), P = this.plugin, is = (id: KeyId) => keyOf(P, id) === k;
		const tg = e.target as HTMLElement, typing = !!tg?.closest?.("input, textarea, select, [contenteditable='true']");
		const run = (f: () => void) => { e.preventDefault(); e.stopPropagation(); f(); };
		if (is("palet")) return run(() => this.palette());
		// tombol tunggal (mis. "/") tidak berlaku saat mengetik; kombinasi Alt/Ctrl tetap berlaku
		if (typing && !e.altKey && !e.ctrlKey && !e.metaKey) return;
		if (this.contentEl.querySelector(":scope > .mp-qs")) return;
		if (e.key === "Escape" && this.drawerOpen) return run(() => this.toggleDrawer(false));
		if (is("cari")) return run(() => this.palette());
		if (is("kembali")) return run(() => this.back());
		if (is("maju")) return run(() => this.forward());
		if (is("tabBaru")) return run(() => this.newTab());
		if (is("tabTutup")) return run(() => this.tabs.close(this.tabs.cur));
		if (is("tabPulih")) return run(() => void this.tabs.restore());
		if (is("tabKanan")) return run(() => this.tabs.step(1));
		if (is("tabKiri")) return run(() => this.tabs.step(-1));
		if (is("beranda")) return run(() => this.navigate("med"));
		if (is("pasien")) return run(() => ctxPop(this));
		if (is("fokus")) return run(() => togglePomo(this));
		if (is("sidebar")) return run(() => { if (this.contentEl.hasClass("mp-narrow")) this.toggleDrawer(); else this.toggleRail(); });
		if (is("privasi")) return run(() => this.togglePrivacy());
		if (is("panel")) return run(() => this.panel());
		if (/^Alt\+[1-9]$/.test(k) && this.tabs.list.length > 1) return run(() => this.tabs.nth(+k.slice(4)));
	}
	palette(q = "") { openQuickSearch(this, q); }
	/** Panel cepat: halaman kedua di samping (laptop) atau dari bawah (HP). */
	panel(ke?: Page | "catatan" | "riwayat") { void import("./padu/panel").then((m) => (ke ? m.bukaPanel(this, ke) : m.alihPanel(this))); }
	togglePrivacy() { const u = ui(this.plugin); u.privacy = !u.privacy; this.plugin.requestSave(); this.plugin.applyTheme(); }
	// ---------------------------------------------------------------- layar penuh & sembunyikan sidebar (per perangkat)
	private ls<T>(k: string, d: T): T { try { const v = this.app.loadLocalStorage(k) as T | null; return v ?? d; } catch { return d; } }
	get fullMode() { return !!this.ls("medpro-full", false); }
	get navHidden() { return !!this.ls("medpro-nav-hidden", false); }
	/** Layar penuh: sembunyikan bilah bawah Obsidian HP (kembali/maju/cari/+/tab/menu) & kepala tab MedPro — hanya saat MedPro aktif. */
	setFull(on: boolean) { this.app.saveLocalStorage("medpro-full", on ? true : null); this.applyScreenModes(); this.syncTop(); }
	setNavHidden(on: boolean) { this.app.saveLocalStorage("medpro-nav-hidden", on ? true : null); this.applyScreenModes(); this.renderNav(); this.syncTop(); }
	/** 7.4: sidebar disembunyikan penuh (mode ketiga selain lebar & ikon), per perangkat. */
	get sideOff() { return !!this.ls<boolean>("medpro-side-off", false); }
	setSideOff(on: boolean) { this.app.saveLocalStorage("medpro-side-off", on ? true : null); this.applyScreenModes(); this.renderNav(); this.syncTop(); }
	/** 5.2: di tema Klinis, sidebar yang "disembunyikan" menjadi rail ikon (tetap bisa dinavigasi + tooltip). */
	get railMode() { return this.navHidden || (this.autoRail && !this.railOverride); }
	/** 5.2: layar sedang (tablet/jendela sempit, 760–1080 px) → sidebar otomatis menjadi rail agar konten lega. */
	get autoRail() { const w = this.lebar; return w >= 760 && w < 1080; }
	/** Lebar panel, disimpan dari ResizeObserver: membacanya saat pindah halaman tidak lagi memaksa tata letak dihitung ulang. */
	private lebarC = 0;
	/** Lebar yang sedang dipakai panel cepat saat berdampingan; layar utama menata diri memakai sisanya. */
	panelW = 0;
	get lebar() { return this.lebarC || (this.lebarC = this.contentEl.clientWidth - this.panelW); }
	railOverride = false;
	/** Tombol ciutkan/bentangkan: di layar sedang hanya menimpa rail otomatis untuk sesi ini. */
	toggleRail() { if (this.sideOff) { this.setSideOff(false); return; } if (this.autoRail && !this.navHidden) { this.railOverride = !this.railOverride; this.applyScreenModes(); this.renderNav(); this.syncTop(); } else this.setNavHidden(!this.navHidden); }
	private isActiveLeaf() { const l = this.app.workspace.getActiveViewOfType(MedHubView); return l === this || (!l && this.containerEl.isShown()); }
	/** 5.4: di HP hanya satu tab yang tampil → MedPro yang sedang terlihat di area utama dianggap aktif (layar penuh tetap berlaku walau fokus berpindah). */
	private fullActive() {
		if (!this.fullMode) return false;
		if (this.isActiveLeaf()) return true;
		try { return Platform.isMobile && this.containerEl.isShown() && this.leaf.getRoot() === this.app.workspace.rootSplit; } catch { return false; }
	}
	/** Dipanggil saat preferensi tampilan berubah (ukuran huruf, kontras, gerak, kepadatan, privasi, hemat). */
	applyA11y() { applyPrefs(this.plugin, this.plugin.roots()); }
	applyScreenModes() {
		if (this.softPending && this.visibleNow()) { this.softPending = false; this.softRefresh(); }
		// 5.4.1: pengaman — bila dipanggil beruntun tanpa henti (umpan balik dengan Obsidian), kerja berat dilewati
		const now = Date.now();
		this.smCalls = this.smCalls.filter((t) => now - t < 1000); this.smCalls.push(now);
		const root = this.contentEl; const full = this.fullMode;
		root.toggleClass("mp-nav-hidden", this.sideOff && !root.hasClass("mp-narrow"));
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
	}
	/** Tiap wadah tab: bilah atas (layar penuh) & navigasi bawah HP menyingkir saat menggulir ke bawah, muncul lagi saat menggulir ke atas/di ujung. */
	private hookPane(pane: HTMLElement) {
		let last = 0; const root = this.contentEl;
		pane.addEventListener("scroll", () => {
			if (pane !== this.mainEl) { GULIR.set(pane, pane.scrollTop); return; }
			this.lastUserAt = Date.now();
			const y = pane.scrollTop, end = y + pane.clientHeight >= pane.scrollHeight - 40; GULIR.set(pane, y);
			let top = root.hasClass("mp-top-hide"), bn = root.hasClass("mp-bnav-hide");
			if (!this.fullMode || y < 60) top = false; else if (y > last + 8) top = true; else if (y < last - 8) top = false;
			if (y < 60 || end) bn = false; else if (y > last + 8) bn = true; else if (y < last - 8) bn = false;
			// 5.9.1: kelas hanya disentuh bila memang berubah (tidak memicu hitung ulang gaya tiap piksel gulir)
			if (top !== root.hasClass("mp-top-hide")) root.toggleClass("mp-top-hide", top);
			if (bn !== root.hasClass("mp-bnav-hide")) root.toggleClass("mp-bnav-hide", bn);
			if (Math.abs(y - last) > 8 || y < 60) last = y;
		}, { passive: true });
	}
	/** Pelepas pengamat/pendengar yang dipasang onOpen (dipanggil saat onOpen diulang). */
	private remounts: (() => void)[] = [];
	private mountBottomNav(root: HTMLElement) {
		const bn = root.createDiv({ cls: "mp-bnav", attr: { role: "navigation", "aria-label": "Navigasi utama" } });
		let mid = this.autoRail;
		let roT = 0; let flips: number[] = [];
		const relayout = () => {
			roT = 0; this.lebarC = root.clientWidth - this.panelW; if (!root.clientWidth) return;
			const n = this.lebarC < 760; const m = this.autoRail;
			if (n === root.hasClass("mp-narrow") && m === mid) return;
			const was = root.hasClass("mp-narrow"); flips.push(Date.now()); mid = m; root.toggleClass("mp-narrow", n); if (!n) this.toggleDrawer(false); this.plugin.applyTheme(); this.applyScreenModes(); this.renderNav(); if (was !== n) { this.tabs?.markDirty(); /* memutar ponsel atau mengubah lebar jendela tidak boleh membuang pemeriksaan yang sedang berjalan */ if (this.contentEl.querySelector(".mp-ip-jalan")) this.syncTop(); else this.renderPage(); } else this.syncTop();
		};
		const ro = new ResizeObserver(() => {
			this.lebarC = root.clientWidth - this.panelW; if (!root.clientWidth) return;
			const n = this.lebarC < 760; const m = this.autoRail;
			if (n === root.hasClass("mp-narrow") && m === mid) return;
			// 5.9.1: lebar yang bolak-balik di sekitar batas HP/tablet → tunggu stabil (tidak menggambar ulang berulang)
			const now = Date.now(); flips = flips.filter((t) => now - t < 3000);
			if (flips.length >= 2) { window.clearTimeout(roT); roT = window.setTimeout(relayout, 450); } else relayout();
		});
		ro.observe(root); this.register(() => ro.disconnect());
		this.remounts.push(() => { ro.disconnect(); window.clearTimeout(roT); });
		const draw = () => { // kelas mp-narrow sudah dipasang di onOpen; mengukur lagi di sini memaksa tata letak seluruh Beranda
			if (!this.tabs) return;
			bn.empty();
			const G = this.page === "med" ? "beranda" : currentPusat(this), butir = (o: { icon: string; label: string; on: boolean; bd?: string; go: () => void; pop?: boolean }) => {
				const b = bn.createEl("button", { cls: "mp-bnav-it" + (o.on ? " is-on" : ""), attr: { type: "button", "aria-label": o.label, ...(o.pop ? { "aria-haspopup": "dialog" } : {}), ...(o.on ? { "aria-current": "page" } : {}) } });
				setIcon(b.createSpan("mp-bnav-ic"), o.icon); b.createSpan({ cls: "mp-bnav-l", text: o.label }); if (o.bd) b.createSpan({ cls: "mp-bnav-badge", text: o.bd }); b.onclick = o.go;
			};
			const cari = () => { const c = bn.createEl("button", { cls: "mp-bnav-focus mp-bnav-search", attr: { type: "button", "aria-label": "Cari dan perintah cepat" } }); setIcon(c.createSpan("mp-bnav-fin"), "search"); c.createSpan({ cls: "mp-bnav-l", text: "Cari" }); c.onclick = () => openQuickSearch(this); };
			// 10.1: susunan bawaan Beranda, Klinis, Cari, Referensi, Lainnya. Susunan pilihan pengguna tetap dipakai
			const own = ui(this.plugin).bottom, L: string[] = own.length ? own.slice(0, 5) : ["med", "@klinis", "@cari", "@referensi", "@menu"], ada = new Set(L);
			for (const id of L) {
				const k = id[0] === "@" ? KEL.get(id.slice(1)) : undefined;
				if (id === "@cari") cari();
				else if (id === "@aksi") { const c = bn.createEl("button", { cls: "mp-bnav-focus mp-bnav-search", attr: { type: "button", "aria-label": "Aksi cepat" } }); setIcon(c.createSpan("mp-bnav-fin"), "plus"); c.onclick = () => openActions(this); }
				else if (id === "@menu") butir({ icon: "layout-grid", label: "Lainnya", on: !!G && G !== "beranda" && !ada.has("@" + G) && !ada.has(this.page), pop: true, go: () => bukaLainnya(this) });
				else if (k) { const n = [...new Set(k.inti.map((x) => x.p))].filter((p) => p !== "medcppt").reduce((a, p) => a + (parseInt(this.badge(p) || "0", 10) || 0), 0); butir({ icon: k.ic, label: k.t.split(" ")[0], on: G === k.id && !ada.has(this.page), bd: n ? (n > 99 ? "99+" : String(n)) : undefined, go: () => openPusat(this, k.id) }); }
				else if (PAGES[id as Page]) { const pg = id as Page, bd = this.badge(pg); butir({ icon: PAGES[pg]!.icon, label: navLabel(pg).split(" ")[0], on: this.page === pg, bd: pg !== "mpomodoro" && bd ? bd : undefined, go: () => this.navigate(pg) }); }
			}
		};
		// 5.9.1: navigasi bawah hanya dibangun ulang bila keadaan Pomodoro/halaman berubah — sebelumnya dibangun
		// ulang SETIAP DETIK selama sesi menunggu "Lanjut" (bilah bawah HP tampak berkedip terus)
		const sigOf = () => `${this.page}|${currentPusat(this)}|${ui(this.plugin).bottom.join()}|${ui(this.plugin).raih}`;
		let bsig = "";
		const redraw = () => { bsig = sigOf(); draw(); if (ui(this.plugin).raih || root.hasClass("mp-ada-raih")) void import("./shell/raih").then((m) => m.pasangRaih(this, root)); };
		redraw();
		const offPomo = onPomo(() => { if (sigOf() !== bsig) redraw(); if (root.hasClass("mp-narrow") && !!pomo(this.plugin).run !== !!this.topEl?.querySelector(".mp-top-pm")) this.syncTop(); });
		this.register(offPomo);
		const offNav = this.onNav(redraw);
		this.bnavRedraw = redraw;
		this.remounts.push(() => { offPomo(); offNav(); this.bnavRedraw = null; });
	}
	private bnavRedraw: (() => void) | null = null;
	async onClose() { this.tabs?.stash(); this.tabs?.save(); sweepMaps(true); this.floatOff?.(); this.floatOff = null; this.fullPaint(false); this.ancFix = []; this.fullTabs = null; if (MedHubView.fullOwner === this) MedHubView.fullOwner = null; document.body.removeClass("mp-full-on"); document.querySelectorAll(".mp-full-tabs, .mp-full-anc").forEach((e) => e.removeClass("mp-full-tabs", "mp-full-anc")); this.containerEl.removeClass("mp-full-leaf"); sapuLepas(); this.contentEl.empty(); sapuLepas(); }
	private floatOff: (() => void) | null = null;
	/** Penyimpan khusus halaman (form berbasis draf): dipakai tombol Simpan di bilah melayang & Ctrl/Cmd+S. */
	pageSave: (() => void) | null = null;
	private navL = new Set<() => void>();
	onNav(f: () => void) { this.navL.add(f); return () => { this.navL.delete(f); }; }
	private renderL = new Set<() => void>();
	onRender(f: () => void) { this.renderL.add(f); return () => { this.renderL.delete(f); }; }

	toggleDrawer(open = !this.drawerOpen) { this.drawerOpen = open; if (open && this.navBasi) this.renderNav(); this.contentEl.toggleClass("mp-drawer-open", open); if (open) this.navEl.querySelector<HTMLElement>(".mp-nav-item.is-active")?.scrollIntoView({ block: "nearest" }); }

	navQ = "";
	refreshNav() { this.renderNav(); this.bnavRedraw?.(); }
	/** 10.1: pasien aktif berganti dari mana pun; tampilkan pasien mana yang sekarang dikerjakan, dengan jalan kembali ke pasien sebelumnya. */
	kabarPasien(pid: string, dari: string) { void import("./padu/bilah").then((m) => m.kabarGanti(this, pid, dari)); }
	/** Mode Belajar/Klinis berubah → beranda & menu ikut menyesuaikan. */
	modeChanged() { this.refreshNav(); if (this.page === "med") this.renderPage(); }
	get mode() { return homeMode(this); }
	/**
	 * 10.0.1: angka progres di kaki menu. Menghitungnya memerlukan seluruh basis data penyakit, jadi hasil terakhir disimpan di perangkat
	 * dan hanya dihitung ulang, sesudah halaman tampil, bila jumlah penyakit yang dipelajari berubah atau MedPro diperbarui.
	 */
	private progres(isi: (L: number, N: number) => void) {
		const K = "medpro-progres", ver = this.plugin.manifest.version, n = ((this.plugin.data.med as { dzLearned?: string[] } | undefined)?.dzLearned ?? []).length, k = this.app.loadLocalStorage(K) as [string, number, number, number] | null;
		if (k && k[3]) isi(Math.min(k[2], k[3]), k[3]); if (k && k[0] === ver && k[1] === n && k[3]) return;
		nanti(() => { if (!this.contentEl.isConnected) return; const L = learnedCount(this), N = DISEASES.length; this.app.saveLocalStorage(K, [ver, n, L, N]); isi(L, N); }, k?.[3] ? 5000 : 2500);
	}
	/** Bagian menu samping yang tetap saat berpindah halaman, beserta cara menyegarkan isinya. */
	private navRangka: { tanda: string; segar: () => void } | null = null;
	/** Letak gulir daftar menu, dicatat dari peristiwa gulirnya: membacanya saat menggambar memaksa tata letak seluruh halaman. */
	private navY = 0;
	private renderNav() {
		const n = this.navEl; if (!this.tabs) return;
		const narrowNow = this.contentEl.hasClass("mp-narrow");
		// 10.0.1: di HP laci menu yang tertutup tidak dirakit. Isinya ratusan unsur, dan dulu dibuat ulang pada setiap pindah halaman
		this.navBasi = narrowNow && !this.drawerOpen; if (this.navBasi) { this.navRangka = null; if (n.childElementCount) n.empty(); return; }
		const rail = this.railMode && !narrowNow;
		// 11.0: berpindah halaman hanya mengubah daftarnya, jadi kepala, kotak cari, progres, dan kaki menu tidak dibuat ulang
		let lonceng = false; try { lonceng = notifications(this).length > 0; } catch { /* */ }
		const tanda = [narrowNow, rail, isDarkNow(this.plugin.data.settings.theme), lonceng, (this.plugin.data.med as { doc?: { name?: string } } | undefined)?.doc?.name ?? ""].join("|"); if (this.navRangka?.tanda === tanda && n.childElementCount) { this.navRangka.segar(); return; }
		n.empty();
		n.toggleClass("is-rail", rail);
		n.setAttr("aria-label", "Navigasi MedPro");
		const brand = n.createDiv("mp-brand");
		const mark = brand.createEl("button", { cls: "mp-brand-mark", attr: { "aria-label": "Beranda MedPro", title: "Beranda" } });
		const cbm = chubby("stethoscope");
		if (cbm) mark.appendChild(cbm); else setIcon(mark, "stethoscope");
		mark.onclick = () => { this.navQ = ""; this.navigate("med"); this.toggleDrawer(false); };
		const bt = brand.createDiv("mp-brand-t");
		bt.createDiv({ cls: "mp-brand-name", text: "MedPro" });
		bt.createDiv({ cls: "mp-brand-sub", text: "Study smarter, be a better doctor" });
		const close = brand.createEl("button", { cls: "mp-nav-close", attr: { "aria-label": narrowNow ? "Tutup menu" : rail ? "Bentangkan sidebar" : "Ciutkan sidebar", title: narrowNow ? "Tutup menu" : rail ? "Bentangkan sidebar" : "Ciutkan sidebar" } });
		setIcon(close, narrowNow ? "x" : rail ? "panel-left-open" : "panel-left-close");
		close.onclick = () => { if (this.contentEl.hasClass("mp-narrow")) this.toggleDrawer(false); else this.toggleRail(); };
		// cari menu (sidebar lebar) / tombol cari (rail)
		const sb = n.createDiv("mp-nav-search");
		setIcon(sb.createSpan("mp-nav-search-ic"), "search");
		if (rail) { sb.setAttr("data-tooltip-position", "right"); sb.setAttr("role", "button"); sb.setAttr("tabindex", "0"); sb.setAttr("aria-label", "Cari semua materi"); sb.onclick = () => openQuickSearch(this); sb.onkeydown = (e) => { if (e.key === "Enter") openQuickSearch(this); }; }
		const si = sb.createEl("input", { type: "search", cls: "mp-nav-search-in", attr: { placeholder: "Cari menu…", "aria-label": "Cari menu" } });
		si.value = this.navQ;
		const list = n.createDiv("mp-nav-list"); list.addEventListener("scroll", () => { this.navY = list.scrollTop; }, { passive: true });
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
			it.onclick = (e) => { this.navQ = ""; if (e.ctrlKey || e.metaKey) this.newTab(pg); else this.navigate(pg); this.toggleDrawer(false); };
			it.onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); this.newTab(pg); } };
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
			// 10.1: tujuh kelompok dari peta navigasi; rail = ikon kelompok dan favorit
			const close = () => { this.navQ = ""; this.toggleDrawer(false); };
			if (!rail) { try { navRecent(this, list, close); } catch (e) { console.error(e); } }
			const fv = this.navData.favPages.filter((x) => PAGES[x]);
			if (rail) { navKelompok(this, list, true, close); if (fv.length) { list.createDiv("mp-nav-sep"); const g = list.createDiv({ cls: "mp-nav-grp", attr: { role: "list" } }); for (const pg of fv.slice(0, 6)) item(g, pg); } return; }
			if (this.fullNav) this.drawSpaces(list, item); else navKelompok(this, list, false, close);
			if (fv.length && !this.fullNav) { const fb = navBlock(this, list, "fav", "Favorit", fv.length, fv.includes(this.page)), g = fb.createDiv("mp-nav-grp"); for (const pg of fv) item(g, pg); this.sortFav(g); }
			const sf = list.createEl("button", { cls: "mp-nav-item mp-nav-setmenu mp-nav-sf", attr: { title: "Daftar semua fitur MedPro: cari, saring, dan lihat letak barunya" } }); setIcon(sf.createSpan("mp-nav-ic"), "layout-grid"); sf.createSpan({ cls: "mp-nav-label", text: "Semua fitur" }); sf.onclick = () => { openPusat(this, ""); this.toggleDrawer(false); };
			if (this.fullNav) { const tg = list.createEl("button", { cls: "mp-nav-item mp-nav-setmenu" }); setIcon(tg.createSpan("mp-nav-ic"), "list"); tg.createSpan({ cls: "mp-nav-label", text: "Kembali ke menu ringkas" }); tg.onclick = () => this.setFullNav(false); }
			const am = list.createEl("button", { cls: "mp-nav-item mp-nav-setmenu" });
			setIcon(am.createSpan("mp-nav-ic"), "sliders-horizontal"); am.createSpan({ cls: "mp-nav-label", text: "Atur menu" });
			am.onclick = () => { this.navigate("msetmenu"); this.toggleDrawer(false); };
		};
		si.oninput = () => { this.navQ = si.value; drawList(); };
		si.onkeydown = (e) => {
			if (e.key === "Escape") { this.navQ = ""; si.value = ""; drawList(); }
			else if (e.key === "Enter") { e.preventDefault(); const first = list.querySelector<HTMLElement>(".mp-nav-item"); if (first && this.navQ.trim()) first.click(); else if (this.navQ.trim()) { const q = this.navQ; this.navQ = ""; openQuickSearch(this, q); } }
		};
		drawList(); if (this.navY) list.scrollTop = this.navY; let hitungan: (() => void) | null = null; this.navRangka = { tanda, segar: () => { if (si.value !== this.navQ) si.value = this.navQ; drawList(); hitungan?.(); } };
		// 5.2 (gaya Ceria): kartu progres belajar + alat cepat di kaki sidebar
		{
			try {
				const banyak = () => ((this.plugin.data.med as { dzLearned?: string[] } | undefined)?.dzLearned ?? []).length, pc = n.createEl("button", { cls: "mp-nav-prog", attr: { type: "button" } }); if (rail) pc.setAttr("data-tooltip-position", "right"); pc.createSpan("mp-nav-prog-t").createSpan({ cls: "mp-nav-prog-h", text: "Progres belajar" });
				let dulu = -1; const isi = (L: number, N: number) => {
					pc.empty(); pc.setAttr("aria-label", `Progres materi: ${L} dari ${N} penyakit dipelajari`); dsRing(pc, L / N, `${Math.round((L / N) * 100)}%`, "", { size: rail ? 44 : 42, width: 5 });
					const pt = pc.createSpan("mp-nav-prog-t"); pt.createSpan({ cls: "mp-nav-prog-h", text: "Progres belajar" });
					pt.createSpan({ cls: "mp-nav-prog-s", text: `${L}/${N} penyakit dipelajari` });
					// 5.3: kalimat penyemangat harian (berganti tiap hari)
					pt.createSpan({ cls: "mp-nav-prog-q", text: `“${ofDay(SHORT, 0)}”` });
				}; hitungan = () => { const c = banyak(); if (c === dulu) return; dulu = c; this.progres(isi); }; hitungan();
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
	/** Urutkan favorit cepat: seret, atau Alt+↑/↓ (7.x). */
	private sortFav(g: HTMLElement) {
		const F = this.navData.favPages;
		const move = (a: Page, b: Page, after: boolean) => { const k = F.indexOf(a); if (k < 0 || a === b) return; F.splice(k, 1); F.splice(F.indexOf(b) + (after ? 1 : 0), 0, a); this.plugin.requestSave(); this.renderNav(); };
		g.querySelectorAll<HTMLElement>(".mp-nav-item").forEach((i) => {
			const p = i.dataset.page as Page; i.draggable = true;
			i.ondragstart = (e) => { e.dataTransfer?.setData("text/medpro-fav", p); i.addClass("is-drag"); }; i.ondragend = () => i.removeClass("is-drag");
			i.ondragover = (e) => { if (!e.dataTransfer?.types.includes("text/medpro-fav")) return; e.preventDefault(); const lo = e.offsetY > i.offsetHeight / 2; i.toggleClass("is-dn", lo); i.toggleClass("is-up", !lo); };
			i.ondragleave = () => i.removeClass("is-dn", "is-up");
			i.ondrop = (e) => { e.preventDefault(); const a = e.dataTransfer?.getData("text/medpro-fav") as Page; if (a) move(a, p, i.hasClass("is-dn")); };
			i.addEventListener("keydown", (e) => { if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return; e.preventDefault(); e.stopPropagation(); const k = F.indexOf(p), n = k + (e.key === "ArrowUp" ? -1 : 1); if (n < 0 || n >= F.length) return; move(p, F[n], n > k); });
		});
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

	/** Dipasang pencarian saat Ctrl+Enter: tujuan berikutnya dibuka di tab baru. */
	nextInNewTab = false;
	/** Simpan posisi sekarang ke riwayat tab (dipanggil juga oleh modul sebelum membuka materi lain di halaman yang sama). */
	pushHist() { const t = this.tabs?.cur; if (!t) return; t.back.push({ page: t.page, st: readState(t.page), y: t.pane.scrollTop }); if (t.back.length > 40) t.back.shift(); t.fwd = []; }
	newTab(pg: Page = "med") { this.tabs.open("med"); if (pg !== "med") this.navigate(pg); }
	/** Buka halaman di panel samping Obsidian (layar terbagi), tanpa mengubah halaman yang sedang dibaca. */
	async bukaSamping(pg: Page) {
		const ws = this.app.workspace, ada = ws.getLeavesOfType(VIEW_TYPE_MEDPRO).find((l) => l.view !== this && !!(l.view as MedHubView).contentEl?.offsetParent), leaf = ada ?? ws.getLeaf("split", "vertical"); if (!ada) await leaf.setViewState({ type: VIEW_TYPE_MEDPRO, active: true }); ws.setActiveLeaf(leaf, { focus: true });
		/* tampilan baru membuka dirinya bertahap; halamannya dibuka setelah siap */ const v = leaf.view as MedHubView; for (let i = 0; i < 50 && !v.tabs; i++) await new Promise((r) => window.setTimeout(r, 80)); if (v.tabs) v.navigate(pg);
	}
	/** Halaman lama yang sudah digabung ke halaman lain: pasang bagiannya, lalu kembalikan halaman tujuannya. Dipakai navigasi dan panel cepat. */
	alihHal(pg: Page): Page {
		if (pg === "medcalc") { setDosisTab(this, "satu"); pg = "mdosis"; }
		else if (pg === "mracik") { setDosisTab(this, "racik"); pg = "mdosis"; }
		else if (pg === "medemerg") { setDosisTab(this, "darurat"); pg = "mdosis"; }
		else if (pg === "mgerus") { setDosisTab(this, "gerus"); pg = "mdosis"; }
		else if (pg === "mcekresep") { setHubTab(this, "inter", "cek"); pg = "medinter"; }
		else if (pg === "mpuasa") { setHubTab(this, "jadwal", "puasa"); pg = "mjadwalwa"; }
		else if (pg === "mtransfusi" && !alatOn(pg)) { setHubTab(this, "cairan37", "transfusi"); pg = "mcairan37"; }
		else if (pg === "medjaga") { setHubTab(this, "rawat", "serah"); pg = "medcppt"; }
		else if (pg === "mskor") { setKalkTab(this, "skor"); pg = "medtools"; }
		else if (pg === "minfus") { setHubTab(this, "cairan37", "drip"); pg = "mcairan37"; }
		return pg;
	}
	navigate(pg: Page) {
		if (!this.plugin.lic.ok || !this.tabs) { void this.onOpen(); return; }
		if (this.nextInNewTab) { this.nextInNewTab = false; this.tabs.open("med"); this.tabs.cur.back = []; }
		dwiMasuk(pg);
		pg = this.alihHal(pg);
		if (this.page === "mauskultasi" && pg !== "mauskultasi") stopAusk();
		const am = ANAT_MODE[pg]; if (am) setAnatMode(am); else if (pg === "medanat" && ANAT_MODE[this.page]) setAnatMode("jelajah");
		if (pg !== this.page) this.pushHist();
		bumpUsage(this, pg);
		if (pg !== "med") { const r = this.navData.recentPages; const i = r.indexOf(pg); if (i >= 0) r.splice(i, 1); r.unshift(pg); r.length = Math.min(r.length, 10); }
		this.go(pg, 0);
	}
	private go(pg: Page, y: number) {
		tutupPanel();
		this.page = pg; this.tabs.cur.touched = false;
		{ const ND = this.navData as { navSpace?: string; navKel?: string }, k = pg === "mpusat" ? currentPusat(this) : kelDari(pg)?.id; if (k) { ND.navSpace = k; ND.navKel = k; } }
		for (const f of [...this.navL]) { try { f(); } catch { /* */ } }
		this.plugin.data.lastPage = pg; this.plugin.requestSave();
		this.renderNav();
		if (y) this.scrollToNext = y; else this.scrollTopNext = true;
		this.renderPage(); this.tabs.save();
	}
	/** Kembali/maju memulihkan halaman, materi yang terbuka, dan posisi gulirnya. */
	back() { const t = this.tabs.cur, h = t.back.pop(); if (!h) return; t.fwd.push({ page: t.page, st: readState(t.page), y: t.pane.scrollTop }); writeState(h.page, h.st); this.go(h.page, h.y); }
	forward() { const t = this.tabs.cur, h = t.fwd.pop(); if (!h) return; t.back.push({ page: t.page, st: readState(t.page), y: t.pane.scrollTop }); writeState(h.page, h.st); this.go(h.page, h.y); }
	/** Kembali ke daftar modul dari materi yang sedang terbuka (ketuk nama modul di remah roti). */
	pageRoot() { this.pushHist(); writeState(this.page, null); this.scrollTopNext = true; this.renderPage(); }
	/** Tab lama ditinggalkan / tab baru tampil (dipanggil TabSet). */
	leaving(t: HTab) { if (t.page === "mauskultasi") stopAusk(); }
	entered(fresh: boolean, y: number) {
		const am = ANAT_MODE[this.page]; if (am) setAnatMode(am);
		for (const f of [...this.navL]) { try { f(); } catch { /* */ } }
		if (fresh) { this.scrollToNext = y; this.lastRendered = ""; this.renderPage(); } else { this.mainEl.scrollTop = y; this.lastRendered = this.page; this.syncTop(); for (const f of [...this.renderL]) { try { f(); } catch { /* */ } } }
		this.plugin.data.lastPage = this.page; this.renderNav();
	}
	private scrollToNext: number | null = null;

	/** Bilah atas (5.13): menu · kembali/maju · remah roti · cari · pasien aktif · favorit · notifikasi · profil. Bisa disegarkan tanpa menggambar ulang isi halaman. */
	syncTop() {
		if (!this.tabs) return;
		const m = this.mainEl, narrow = this.contentEl.hasClass("mp-narrow"), T = this.tabs.cur;
		const old = this.topEl, prog = old?.querySelector(".mp-v3-prog");
		const top = createDiv({ cls: "mp-topbar", attr: { role: "banner" } });
		const tl = top.createDiv("mp-top-l");
		const railNow = this.railMode, off = this.sideOff && !narrow;
		const ml = narrow ? "Menu" : off ? "Tampilkan sidebar" : railNow ? "Bentangkan sidebar" : "Ciutkan sidebar";
		const menu = tl.createEl("button", { cls: "mp-menu-btn mp-side-btn", attr: { "aria-label": ml, title: ml } });
		setIcon(menu, narrow ? "menu" : off || railNow ? "panel-left-open" : "panel-left-close");
		menu.onclick = () => { if (this.contentEl.hasClass("mp-narrow")) this.toggleDrawer(true); else this.toggleRail(); };
		// 4.5: tombol kembali ke halaman/materi sebelumnya; tombol maju tampil bila ada yang bisa dimajukan
		const sub = titleOf(this, this.page);
		if (T.back.length && (this.page !== "med" || !narrow)) {
			const h = T.back[T.back.length - 1], pl = PAGES[h.page]?.label, t = pl && h.page !== this.page ? `Kembali ke ${pl}` : "Kembali";
			const bk = tl.createEl("button", { cls: "mp-menu-btn mp-back-btn", attr: { "aria-label": t, title: t } });
			setIcon(bk, "arrow-left"); bk.onclick = () => this.back();
		}
		if (T.fwd.length && !narrow) { const f = tl.createEl("button", { cls: "mp-menu-btn mp-back-btn", attr: { "aria-label": "Maju", title: "Maju" } }); setIcon(f, "arrow-right"); f.onclick = () => this.forward(); }
		const meta = PAGES[this.page];
		const t = tl.createEl("nav", { cls: "mp-topbar-t", attr: { "aria-label": "Lokasi halaman" } });
		if (meta) {
			// 10.1: kelompok › bagian › halaman, dari peta navigasi. 11.0: jejaknya satu wadah, jadi di laptop ia menjadi baris kecil di atas nama halaman
			const l = this.page !== "mpusat" && this.page !== "med" ? lokasiDari(this.page) : undefined, cr = t.createSpan("mp-topbar-cr"), panah = (cls = "") => setIcon(cr.createSpan({ cls: "mp-topbar-sep" + cls, attr: { "aria-hidden": "true" } }), "chevron-right"), J: (() => void)[] = [];
			if (l && l.k.id !== "beranda") {
				J.push(() => { const gb = cr.createEl("button", { cls: "mp-topbar-grp", attr: { title: `Buka ${l.k.t}`, type: "button" } }); setIcon(gb.createSpan({ cls: "mp-topbar-gic", attr: { "aria-hidden": "true" } }), l.k.ic); gb.createSpan({ text: l.k.t }); gb.onclick = () => openPusat(this, l.k.id); });
				J.push(() => { const sb = cr.createEl("button", { cls: "mp-topbar-grp mp-topbar-sub", attr: { title: `Buka ${l.k.t}, bagian ${l.s.t}`, type: "button" }, text: l.s.t }); sb.onclick = () => openPusat(this, l.k.id, l.s.id); });
			}
			if (sub) J.push(() => { const r = cr.createEl("button", { cls: "mp-topbar-grp mp-topbar-root", attr: { type: "button", title: `Kembali ke daftar ${navLabel(this.page)}` } }); r.createSpan({ text: navLabel(this.page) }); r.onclick = () => this.pageRoot(); });
			J.forEach((f, i) => { f(); panah(i === J.length - 1 ? " is-akhir" : ""); });
			setIcon(t.createSpan({ cls: "mp-topbar-ic", attr: { "aria-hidden": "true" } }), meta.icon);
			const rg = sub ? undefined : ruangDari(this.page); if (sub || this.page === "med") t.createSpan({ cls: "mp-topbar-name", text: sub ?? navLabel(this.page), attr: { "aria-current": "page", ...(sub ? { title: sub } : {}) } }); else { /* 11.0: nama halaman membuka isi ruang yang sama dan penjelasan halamannya */ const nb = t.createEl("button", { cls: "mp-topbar-name is-ruang", attr: { type: "button", "aria-current": "page", "aria-haspopup": "dialog", title: rg ? `Isi ruang ${rg.n} dan tentang halaman ini` : "Tentang halaman ini" } }); nb.createSpan({ cls: "t", text: navLabel(this.page) }); setIcon(nb.createSpan({ cls: "v", attr: { "aria-hidden": "true" } }), "chevron-down"); nb.onclick = () => bukaRuang(this, nb, rg); }
		}
		const tr = top.createDiv("mp-top-r");
		topSearch(this, tr, narrow, () => openQuickSearch(this));
		ctxChip(this, tr, narrow);
		if (!narrow && this.page !== "med") {
			const fav = tr.createEl("button", { cls: "mp-menu-btn mp-fav-btn" + (this.isFav(this.page) ? " is-on" : ""), attr: { "aria-label": "Favorit", "aria-pressed": String(this.isFav(this.page)), title: this.isFav(this.page) ? "Hapus dari favorit" : "Tambahkan ke favorit (muncul di beranda & menu)" } });
			setIcon(fav, "star");
			fav.onclick = () => { this.toggleFav(this.page); fav.toggleClass("is-on", this.isFav(this.page)); fav.setAttr("aria-pressed", String(this.isFav(this.page))); fav.setAttr("title", this.isFav(this.page) ? "Hapus dari favorit" : "Tambahkan ke favorit (muncul di beranda & menu)"); };
		}
		bellButton(this, tr);
		avatarButton(this, tr, narrow);
		// 7.x: aksi cepat & timer fokus ringkas (hanya laptop / saat sesi berjalan)
		pomoMini(this, tr, narrow);
		if (!narrow) { const q = tr.createEl("button", { cls: "mp-menu-btn mp-top-add", attr: { "aria-label": "Aksi cepat", title: "Aksi cepat", "aria-haspopup": "dialog" } }); setIcon(q, "plus"); q.onclick = (e) => { e.stopPropagation(); quickMenu(this, q); }; }
		tr.append(...Array.from(tr.querySelectorAll(":scope > .mp-top-bell, :scope > .mp-top-me")));
		if (prog) top.appendChild(prog);
		if (old) old.replaceWith(top); else m.prepend(top);
		this.tabs.draw();
		try { iconize(top); } catch { /* */ }
	}

	private rpTimes: number[] = [];
	private rpWarned = false;
	renderPage() {
		if (!this.tabs) return;
		if (this.softT) { window.clearTimeout(this.softT); this.softT = 0; }
		this.softPending = false;
		// 5.9.1: diagnosa — bila halaman digambar ulang terus-menerus, catat sekali di konsol (asal panggilannya)
		const now = Date.now(); this.rpTimes = this.rpTimes.filter((t) => now - t < 4000); if (this.lastRendered === this.page) this.rpTimes.push(now);
		if (this.rpTimes.length > 16 && !this.rpWarned) { this.rpWarned = true; console.warn(`[MedPro] halaman "${this.page}" digambar ulang ${this.rpTimes.length}× dalam 4 detik`, new Error("asal panggilan").stack); }
		const m = this.mainEl, T = this.tabs.cur;
		const baru = !m.childElementCount, keep = baru || this.scrollToNext !== null || this.scrollTopNext ? 0 : m.scrollTop; // dibaca hanya bila perlu (membacanya memaksa tata letak halaman lama)
		hideHover(); sweepMaps(); sapuLepas(); m.empty(); sweepMaps(); sapuLepas();
		T.alive = true; T.dirty = false; T.touched = false;
		this.contentEl.setAttr("data-page", this.page); // warna modul tidak lagi dipasang di sini: tidak ada gaya yang memakainya, dan mengubahnya memaksa gaya seluruh menu dihitung ulang
		this.syncTop();
		this.pageSave = null;
		const page = m.createDiv("mp-page mp-page-" + this.page);
		if (this.lastRendered !== this.page) { page.addClass("mp-enter"); this.lastRendered = this.page; }
		try {
			this.route(page); if (pasangTunda(this.page)) { page.empty(); this.route(page); }
		} catch (e) {
			if (e instanceof BelumSiap) { page.empty(); kartuTunggu(page, this.plugin, e.aset, () => this.renderPage()); }
			else { console.error(e); pageError(page, e as Error, () => this.renderPage()); }
		}
		afterRender(this, page);
		try { iconize(page); } catch (e) { console.error(e); } // sebelum enhancePage: elemen yang ditambahkan sesudahnya diikonkan oleh watchGlyphs
		try { enhancePage(this, page); } catch (e) { console.error(e); }
		// 5.9.1: digambar ulang di halaman yang sama (sinkron, memilih tab/opsi, mengubah isian) → tanpa animasi masuk.
		// Dulu seluruh halaman memudar dari transparan setiap kali (.mp-page/.mp-k-card) = tampak berkedip/refresh.
		if (!page.hasClass("mp-enter")) settleAnimations(m);
		const toTop = this.scrollTopNext; this.scrollTopNext = false;
		const to = this.scrollToNext ?? (toTop ? 0 : keep); this.scrollToNext = null;
		// 4.5: langsung (tanpa animasi gulir halus) agar halaman baru tidak "meluncur" dari posisi lama
		if (to || (!baru && (GULIR.get(m) ?? 0) > 0)) m.scrollTo({ top: to, behavior: "instant" as ScrollBehavior }); // wadah yang baru atau yang belum digulir memang sudah di atas; menggulirnya hanya memaksa tata letak sekali lagi
		window.requestAnimationFrame(() => { if (m === this.mainEl) m.scrollTo({ top: to, behavior: "instant" as ScrollBehavior }); });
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
	/** Gambar isi `this.page` ke dalam `page`. Dipakai halaman utama dan panel cepat. */
	route(page: HTMLElement) {
		if (this.page in PAGES9) return renderF9(this, this.page as Page9, page);
		switch (this.page) {
			case "med": return renderDashboard(this, page);
			case "mfavorit": return renderFavorit(this, page);
			case "mlatihan": return renderLatihan(this, page);
			case "mremnote": return renderRemNote(this, page);
			case "mflash": return renderStudio(this, page);
			case "medpenyakit": return renderMedDisease(this, page);
			case "mklinis": return renderKlinis(this, page);
			case "mencer": return renderEncer(this, page);
			case "mbalans": return renderBalans(this, page);
			case "melektrolit": return renderElektrolit(this, page);
			case "mventsim": return renderVentSim(this, page);
			case "mhemo": return renderHemo(this, page);
			case "mpedgawat": return renderPedGawat(this, page);
			case "mtimer": return renderTimer(this, page);
			case "mkaliper": return renderKaliper(this, page);
			case "mpfneuro": return renderNeuro(this, page);
			case "mpolalab": return renderPolaLab(this, page);
			case "mlapor": return renderLapor(this, page);
			case "mtampilan": return renderTampilan(this, page);
			case "mrehab": return renderRehab(this, page);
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
			case "malat": return renderAlatPeriksa(this, page);
			case "mleaflet": return renderLeaflet(this, page);
			case "mqr": return renderQr(this, page);
			case "mlayar": { page.addClass("mp-k"); pageHead(page, { icon: "monitor", title: "Monitor", sub: "Layar LCD meja jaga: EKG berjalan, tanda vital pasien CPPT, hasil lab & tren, foto toraks, daftar pasien — tombol di bezel untuk berpindah", color: "#16a34a" }); lcdMonitor(this, page, { big: true }); return; }
			case "minfus": setKalkTab(this, "drip"); return renderKalkulator(this, page);
			case "mventilator": return renderVent(this, page);
			case "mtransfusi": return renderTransfusi8(this, page);
			case "mcairan37": return renderCairanHub(this, page);
			case "migd": return renderIgd(this, page);
			case "mgadar": return renderGadar(this, page);
			case "mresus": return renderResus(this, page);
			case "malgo": return renderAlgo(this, page);
			case "mpusat": return renderPusat(this, page);
			case "minternsip": return renderInternsip(this, page);
			case "mkonsul": return renderKonsul(this, page);
			case "mrujuk": return renderRujuk(this, page);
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
			case "mauskultasi": if (ambilTab(this, "mauskultasi")) setAlat("mauskultasi", true); return alatOn("mauskultasi") ? renderAusk8(this, page) : renderAusk(this, page);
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
			case "mradio": return renderRadiologi(this, page);
			case "malatmedis": return renderAlatMedis(this, page);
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
			case "mluka": return alatOn("mluka") ? renderLuka8(this, page) : renderLuka(this, page);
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
			case "magenda": return renderKalender(this, page);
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

function pageError(el: HTMLElement, e: Error, retry: () => void) {
	const b = el.createDiv("mp-err"); b.createDiv({ cls: "mp-err-t", text: "Halaman ini gagal ditampilkan" });
	b.createDiv({ cls: "mp-err-s", text: "Data Anda tidak berubah. Coba muat ulang halaman; bila berulang, kirim pesan di bawah ke admin." }); b.createEl("code", { text: e.message });
	const r = b.createEl("button", { cls: "mp-ds-btn is-primary", text: "Muat ulang halaman", attr: { type: "button" } }); r.onclick = retry;
}
