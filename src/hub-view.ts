/**
 * MedPro All In One — tampilan utama (shell): navigasi samping (laptop) / laci (HP), kepala halaman, dan router.
 */
import { ItemView, WorkspaceLeaf, setIcon } from "obsidian";
import type MedProPlugin from "./main";
import { renderMedCalc, renderMedDrugs, renderMedEmerg, renderMedInter, renderMedTools } from "./medis";
import { renderMedClass, renderMedQuiz, renderMedTox } from "./medis2";
import { renderMedDisease, renderMedRx } from "./medis3";
import { renderMedHome } from "./med-home";
import { renderMedCppt } from "./med-cppt";
import { renderMedPf } from "./med-pfui";
import { renderAnatomy } from "./med-anat";
import { renderLab } from "./med-lab";
import { renderEkg } from "./med-ekg";
import { renderJaga } from "./med-jaga";
import { renderEmerg } from "./f-emerg";
import { renderProc } from "./f-proc";
import { renderLogbook } from "./f-logbook";
import { renderInfus, renderTransfusi, renderVent } from "./f-icu";
import { renderPed } from "./f-ped";
import { renderObs } from "./f-obs";
import { renderTropis } from "./f-tropis";
import { renderAbx } from "./f-abx";
import { renderKronis } from "./f-kronis";
import { renderLabTren } from "./f-labtren";
import { renderIcd } from "./f-icd";
import { renderRxCheck } from "./f-rxcheck";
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
import { renderGiziKlinis } from "./f-giziklinis";
import { renderBisa, renderCairan, renderSkor, renderAntikoag, renderPaliatif } from "./f-g1";
import { renderOrtho, renderNeonat, renderEndo, renderNefro, renderHiv, renderGigi, renderRadio } from "./f-g2";
import { renderVaksin, renderSkrining, renderEpid, renderKerja } from "./f-g3";
import { renderKeluhan, renderVertigo, renderHemato, renderKardio, renderParu } from "./f-g4";
import { renderLuka, renderGine, renderUro, renderMtbs } from "./f-g5";
import { renderProsim, renderPpi } from "./f-g6a";
import { renderKeluarga, renderEtik } from "./f-g6b";
import { renderKasus } from "./f-g6c";
import { renderDosis } from "./f-dosis";
import { renderAnestesi } from "./f-anestesi";
import { renderNeuroDx } from "./f-neurodx";
import { openQuickSearch } from "./nav-search";
import { renderLogin } from "./license-ui";
import type { MedProTheme } from "./main";

export const VIEW_TYPE_MEDPRO = "medpro-all-in-one";

export type Page = "med" | "medpenyakit" | "medanat" | "medpf" | "medobat" | "medclass" | "medcppt" | "medjaga" | "medresep" | "medlab" | "medekg" | "medcalc" | "medtools" | "medtox" | "medinter" | "medemerg" | "medquiz"
	| "mdarurat" | "minfus" | "mventilator" | "mtransfusi" | "mcekresep" | "mlabtren" | "mkronis" | "msurat" | "mddx" | "mprosedur" | "mauskultasi"
	| "mobstetri" | "mpediatri" | "mtropis" | "mantibiotik" | "mlukabakar" | "mdermatom" | "mneuro" | "micd" | "mkartusaku" | "mlogbook" | "mkontak"
	| "mrak" | "mbinder" | "mlaut" | "mtriase" | "mpocus" | "mvpasien" | "mvisum" | "mkematian" | "mjiwa" | "mgeriatri" | "mkulit" | "malat" | "mleaflet" | "mqr" | "mlayar"
	| "mgiziklinis" | "mdosis" | "manestesi" | "mneurodx" | "melektroda" | "mbisa" | "mcairan" | "mskor" | "mantikoag" | "mpaliatif" | "mortho" | "mneonat" | "mendo" | "mnefro" | "mhiv" | "mgigi" | "mradio" | "mvaksin" | "mskrining" | "mepid" | "mkerja" | "mkeluhan" | "mvertigo" | "mhemato" | "mkardio" | "mparu" | "mluka" | "mgine" | "muro" | "mmtbs" | "mprosim" | "mppi" | "mkeluarga" | "metik" | "mkasus";
/** Halaman yang membuka atlas 3D pada mode klinis tertentu. */
const ANAT_MODE: Partial<Record<Page, "bakar" | "dermatom" | "neuro" | "lead">> = { mlukabakar: "bakar", mdermatom: "dermatom", mneuro: "neuro", melektroda: "lead" };

export const PAGES: Partial<Record<Page, { label: string; icon: string; desc: string; color: string }>> = {
	med: { label: "Beranda", icon: "home", desc: "Cari apa saja: penyakit, obat, anatomi, pemeriksaan fisik, pasien & alat klinis", color: "#0d9488" },
	medpenyakit: { label: "Penyakit", icon: "stethoscope", desc: "942 penyakit SKDI 2019: definisi hingga tata laksana & resep", color: "#16a34a" },
	medanat: { label: "Anatomi 3D", icon: "person-standing", desc: "Atlas anatomi 3D Z-Anatomy: ±1.800 struktur, terhubung ke penyakit & pemeriksaan", color: "#e11d48" },
	medpf: { label: "Pemeriksaan fisik", icon: "scan-eye", desc: "Materi pemeriksaan fisik lengkap sesuai SKDI 2019: langkah, OSCE & temuan abnormal", color: "#db2777" },
	medobat: { label: "Obat", icon: "pill", desc: "Database obat: dosis, cara pakai, kontraindikasi, kehamilan, interaksi", color: "#7c3aed" },
	medclass: { label: "Farmakologi", icon: "book-open", desc: "Golongan obat: mekanisme, prototipe, efek samping, mutiara klinis", color: "#8b5cf6" },
	medcppt: { label: "CPPT", icon: "clipboard-list", desc: "Catatan perkembangan pasien (SOAP) dengan tanda vital, tren & ekspor PDF", color: "#0ea5e9" },
	medjaga: { label: "Jaga & SBAR", icon: "list-checks", desc: "Tugas jaga per pasien, pengingat, dan serah terima SBAR (salin/PDF)", color: "#0284c7" },
	medresep: { label: "Resep", icon: "file-text", desc: "Resep lengkap berdasarkan penyakit, dosis anak otomatis, ekspor PDF", color: "#0891b2" },
	medlab: { label: "Lab & AGD", icon: "flask-conical", desc: "Nilai rujukan lab, analisis gas darah, anion gap, koreksi elektrolit", color: "#f59e0b" },
	medekg: { label: "EKG & radiologi", icon: "activity", desc: "Baca EKG sistematis dengan contoh gelombang, kalkulator QTc/aksis, foto toraks", color: "#ef4444" },
	medcalc: { label: "Dosis obat per BB", icon: "calculator", desc: "Dosis dewasa & anak berdasarkan BB, usia, ginjal; mL & tablet", color: "#0d9488" },
	medtools: { label: "Kalkulator klinis", icon: "gauge", desc: "CrCl, eGFR, BSA, IMT, cairan, tetesan infus, syringe pump, QTc, GCS, HPL, skor klinis", color: "#6366f1" },
	medtox: { label: "Antidot", icon: "skull", desc: "Keracunan & antidot dengan kalkulator dosis tiap antidot", color: "#475569" },
	medinter: { label: "Interaksi", icon: "zap", desc: "Cek interaksi & duplikasi beberapa obat sekaligus", color: "#f97316" },
	medemerg: { label: "Dosis darurat anak", icon: "heart-pulse", desc: "Dosis resusitasi & kejang anak berdasarkan berat badan", color: "#dc2626" },
	medquiz: { label: "Kuis obat", icon: "target", desc: "Kuis farmakologi otomatis dari database obat", color: "#db2777" },
	mdarurat: { label: "Code Blue & algoritma", icon: "siren", desc: "Pencatat Code Blue (timer RJP & epinefrin) + algoritma ACLS, anafilaksis, kejang, KAD", color: "#dc2626" },
	minfus: { label: "Protokol infus", icon: "syringe", desc: "Insulin drip, nomogram heparin, koreksi K & Mg, titrasi vasopresor", color: "#0891b2" },
	mventilator: { label: "Ventilator & O₂", icon: "wind", desc: "Setelan awal ventilator (ARDS), FiO₂ alat oksigen, HFNC & indeks ROX, penyesuaian dari AGD", color: "#0284c7" },
	mtransfusi: { label: "Transfusi", icon: "droplet", desc: "Kebutuhan PRC/TC/FFP/kriopresipitat, golongan darah, reaksi transfusi, pembalikan antikoagulan", color: "#b91c1c" },
	mcekresep: { label: "Cek resep pintar", icon: "shield-check", desc: "Alergi, duplikasi, dosis maksimal, ginjal, kehamilan, & interaksi dalam satu panel", color: "#0e7490" },
	mlabtren: { label: "Tren lab", icon: "chart-line", desc: "Grafik lab serial per pasien; nilai abnormal ditandai; masuk ke SBAR & PDF", color: "#d97706" },
	mkronis: { label: "Penyakit kronis", icon: "heart-handshake", desc: "Kartu Prolanis DM, hipertensi, PGK: grafik, status target, pengingat kontrol", color: "#be123c" },
	msurat: { label: "Surat medis", icon: "mail", desc: "Keterangan sakit, rujukan BPJS, keterangan sehat, informed consent, resume medis → PDF", color: "#7c3aed" },
	mddx: { label: "Diagnosis banding", icon: "list-tree", desc: "Masukkan gejala & temuan → kemungkinan penyakit dari 942 penyakit SKDI", color: "#15803d" },
	mprosedur: { label: "Prosedur klinis", icon: "hand", desc: "Infus, NGT, kateter, jahit luka, anestesi lokal, intubasi, pungsi lumbal, WSD — langkah & checklist", color: "#0d9488" },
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
	mgiziklinis: { label: "Gizi klinis & diet", icon: "salad", desc: "IMT, kebutuhan energi, 12 diet medis, menu harian bergambar dengan nilai gizi", color: "#16a34a" },
	mdosis: { label: "Racik dosis & puyer", icon: "calculator", desc: "Dosis & sediaan RS/PKM yang bisa diubah, puyer + SL, edukasi cara pakai obat untuk pasien", color: "#0d9488" },
	manestesi: { label: "Anestesi", icon: "syringe", desc: "ASA, jalan napas sulit, ETT/LMA, obat induksi, regional & lokal, cairan, kartu krisis", color: "#475569" },
	mneurodx: { label: "Diagnosis neurologi", icon: "brain-circuit", desc: "Tiga pilar: klinis → topis → etiologis, dengan alur pemeriksaan", color: "#7c3aed" },
	mbisa: { label: "Gigitan ular & hewan", icon: "bug", desc: "Identifikasi bisa hemotoksik/neurotoksik, uji 20WBCT, dosis SABU, imobilisasi, tanda bahaya", color: "#b91c1c" },
	mcairan: { label: "Interpretasi cairan tubuh", icon: "test-tube", desc: "Pleura (kriteria Light), LCS, asites (SAAG & PMN), urinalisis, analisis sperma WHO", color: "#0891b2" },
	mskor: { label: "Kalkulator skor klinis", icon: "list-ordered", desc: "GRACE, TIMI, HAS-BLED, CHA₂DS₂-VASc, SOFA/qSOFA, MELD-Na, Glasgow-Blatchford, PESI, NIHSS", color: "#4f46e5" },
	mantikoag: { label: "Antikoagulan perioperatif", icon: "droplet", desc: "Kapan stop & mulai lagi warfarin, DOAC, LMWH, antiplatelet; bridging & agen pembalik", color: "#be123c" },
	mpaliatif: { label: "Opioid & paliatif", icon: "heart-handshake", desc: "Kalkulator morfin ekuivalen & rotasi opioid, tangga analgesik WHO, gejala akhir hayat", color: "#7c3aed" },
	mortho: { label: "Ortopedi & fraktur", icon: "bone", desc: "Ottawa ankle/knee, Salter-Harris, Gustilo, bidai & gips, sindrom kompartemen", color: "#a16207" },
	mneonat: { label: "Neonatologi", icon: "baby", desc: "Ambang fototerapi AAP 2022, cairan & GIR neonatus, BBLR & kanguru, timer resusitasi neonatus", color: "#db2777" },
	mendo: { label: "Endokrin praktis", icon: "droplet", desc: "Titrasi insulin basal-bolus, DM saat puasa Ramadan, stress-dose steroid, krisis tiroid (Burch-Wartofsky)", color: "#f59e0b" },
	mnefro: { label: "Nefrologi", icon: "filter", desc: "AKI prerenal/renal/postrenal, FENa & FEUrea, eGFR Schwartz & CKD-EPI, indikasi dialisis", color: "#0d9488" },
	mhiv: { label: "HIV & IMS", icon: "shield-plus", desc: "PEP & PrEP, tata laksana IMS sindromik, sifilis VDRL/TPHA, ARV ibu hamil", color: "#dc2626" },
	mgigi: { label: "Gigi & mulut", icon: "smile", desc: "Pulpitis, abses & angina Ludwig, rujukan ekstraksi, dosis analgesik & antibiotik odontogenik", color: "#0ea5e9" },
	mradio: { label: "Radiologi interaktif", icon: "scan", desc: "Sistematika CT kepala (ASPECTS), BNO 3 posisi, foto fraktur + kasus latihan beranotasi", color: "#475569" },
	mvaksin: { label: "Imunisasi kejar & vaksin dewasa", icon: "syringe", desc: "Jadwal kejar otomatis dari tanggal lahir & riwayat, vaksin dewasa, umrah/haji, profilaksis malaria", color: "#16a34a" },
	mskrining: { label: "Skrining kanker", icon: "scan-search", desc: "IVA & Pap smear, SADANIS & mamografi, kolorektal FIT/kolonoskopi, alur rujukan", color: "#e11d48" },
	mepid: { label: "Epidemiologi & KLB", icon: "trending-up", desc: "Langkah penyelidikan KLB, attack rate & CFR, kurva epidemi otomatis, laporan W1 & W2", color: "#ea580c" },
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
	mkasus: { label: "Kasus klinis harian", icon: "calendar-check", desc: "1 kasus setiap hari lintas spesialisasi, pembahasan, streak & XP", color: "#ea580c" },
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
export const NAV: [string, Page[]][] = [
	["", ["med"]],
	["🚨 Gawat darurat", ["mdarurat", "mtriase", "medemerg", "medtox", "mbisa", "minfus", "mventilator", "mtransfusi", "mlukabakar", "mpocus", "mlaut"]],
	["📋 Pasien & dokumen", ["medcppt", "medjaga", "medresep", "mcekresep", "mqr", "mlabtren", "mkronis", "msurat", "mvisum", "mkematian", "metik"]],
	["📚 Belajar & materi", ["medpenyakit", "mkasus", "mkeluhan", "mddx", "medobat", "medpf", "medanat", "mprosedur", "mprosim", "mauskultasi", "mvpasien", "mradio", "medclass", "mrak"]],
	["🫀 Penyakit dalam & saraf", ["mkardio", "mparu", "mendo", "mnefro", "mhemato", "mhiv", "mtropis", "mantibiotik", "mpaliatif", "mneurodx", "mneuro", "mvertigo", "mjiwa"]],
	["🦴 Bedah, kulit & lainnya", ["mortho", "mluka", "muro", "mgigi", "manestesi", "mdermatom", "mkulit", "mgeriatri", "mgiziklinis"]],
	["👶 Ibu & anak", ["mobstetri", "mgine", "mpediatri", "mneonat", "mmtbs", "mvaksin"]],
	["🛡️ Pencegahan & kesmas", ["mskrining", "mepid", "mkerja", "mppi", "mkeluarga"]],
	["🧮 Kalkulator & alat", ["medcalc", "mskor", "mdosis", "mantikoag", "medlab", "mcairan", "medekg", "melektroda", "mlayar", "medtools", "medinter", "micd", "malat", "mkartusaku", "mleaflet"]],
	["👤 Pribadi & latihan", ["mlogbook", "mkontak", "medquiz"]],
];
/** Kata kunci tambahan untuk pencarian menu (sinonim, singkatan, istilah awam). */
export const PAGE_KEYS: Partial<Record<Page, string>> = {
	mbisa: "ular bisa sabu gigitan anjing kucing 20wbct", mcairan: "pleura lcs liquor asites saag urinalisis sperma", mskor: "grace timi hasbled chads sofa qsofa meld blatchford pesi nihss skor", mantikoag: "warfarin doac rivaroxaban apixaban dabigatran heparin bridging operasi stop",
	mpaliatif: "morfin opioid fentanil konversi paliatif kanker nyeri", mortho: "fraktur patah tulang ottawa gips bidai kompartemen", mneonat: "bayi baru lahir kuning ikterus bilirubin fototerapi bblr nrp", mendo: "insulin dm ramadan puasa steroid tiroid",
	mnefro: "aki ginjal kreatinin fena dialisis", mhiv: "hiv pep prep sifilis ims gonore arv", mgigi: "gigi pulpitis abses ludwig", mradio: "ct scan rontgen bno foto fraktur", mvaksin: "imunisasi vaksin kejar susulan dewasa haji umrah travel",
	mskrining: "iva papsmear sadanis mamografi kanker", mepid: "klb wabah attack rate kurva epidemi w1 w2", mkerja: "laik kerja terbang menyelam bising okupasi", mkeluhan: "nyeri dada sesak sakit kepala sinkop pingsan nyeri punggung demam anak algoritma",
	mvertigo: "pusing berputar hints epley dix hallpike", mhemato: "anemia mcv trombositopenia darah", mkardio: "hipertensi gagal jantung gdmt", mparu: "asma ppok inhaler rokok merokok", mluka: "ulkus kaki diabetik dekubitus balutan", mgine: "haid perdarahan uterus keputihan menopause kontrasepsi darurat",
	muro: "bph prostat kateter retensi batu ginjal", mmtbs: "balita sakit mtbs mtbm", mprosim: "ngt kateter infus jahit luka simulasi", mppi: "apd isolasi cuci tangan infeksi", mkeluarga: "genogram apgar kunjungan rumah keluarga", metik: "informed consent etik hukum rahasia uu visum", mkasus: "kasus harian latihan soal streak",
	mpediatri: "anak bayi gizi stunting kurva tumbuh imunisasi f75 dosis anak", mobstetri: "hamil kehamilan kspr kb kontrasepsi partograf persalinan mgso4 oksitosin pph preeklamsia",
	mlayar: "ekg lcd layar monitor vital lab rontgen", mdarurat: "code blue henti jantung rjp cpr acls resusitasi bls", mlaut: "ubur ikan selam tenggelam laut",
	mtriase: "bencana gempa kapal korban massal start salt", mqr: "rujukan konsul serah terima sms qr", mvisum: "forensik luka polisi visum", mkematian: "meninggal jenazah sertifikat kematian",
	medcppt: "soap pasien rekam medis catatan perkembangan", mjiwa: "depresi cemas bunuh diri psikiatri jiwa", malat: "mata visus snellen amsler telinga pendengaran pupil",
	mleaflet: "edukasi penyuluhan cetak pamflet leaflet imunisasi stunting mpasi", mgiziklinis: "gizi imt bmi diet kalori menu makanan obesitas nutrisi pdf",
	mdosis: "puyer racikan dosis sirup tablet sediaan edukasi inhaler", manestesi: "anestesi bius spinal ett intubasi lidokain asa mallampati",
	mneurodx: "neurologi topis etiologi stroke lesi", medekg: "jantung irama qtc sadapan lead koroner ekg", melektroda: "elektroda ekg lead v1 v6 defibrilator pad suntik im injeksi wsd dekompresi pungsi lumbal 3d",
	mtropis: "malaria tb kusta dbd rabies tifoid tipes tropis", medcalc: "kalkulator skor rumus hitung", medobat: "obat dosis farmakologi", medpenyakit: "penyakit skdi materi diagnosis terapi",
	medlab: "laboratorium nilai normal lab darah", medresep: "resep obat tulis", mcekresep: "cek resep alergi interaksi dosis", micd: "icd 10 kode bpjs fornas klaim diagnosis",
	medanat: "anatomi 3d tulang otot organ saraf", medpf: "pemeriksaan fisik skdi langkah", medinter: "interaksi obat", medtox: "keracunan toksikologi antidotum overdosis",
	minfus: "infus cairan tetesan maintenance", mventilator: "ventilator icu", mtransfusi: "transfusi darah prc", mantibiotik: "antibiotik infeksi", mkartusaku: "kartu saku ringkas",
};


export class MedHubView extends ItemView {
	page: Page = "med";
	mainEl!: HTMLElement;
	private navEl!: HTMLElement;
	private bodyEl!: HTMLElement;
	private drawerOpen = false;
	private history: Page[] = [];
	constructor(leaf: WorkspaceLeaf, public plugin: MedProPlugin) { super(leaf); }
	getViewType() { return VIEW_TYPE_MEDPRO; }
	getDisplayText() { return "MedPro"; }
	getIcon() { return "stethoscope"; }
	/** Data navigasi tersimpan: halaman favorit, halaman terakhir dibuka, grup menu yang dibuka. */
	get navData() { const d = this.plugin.data as { favPages?: Page[]; recentPages?: Page[]; navOpen?: string[] }; d.favPages ??= []; d.recentPages ??= []; d.navOpen ??= []; d.favPages = d.favPages.filter((x) => PAGES[x]); d.recentPages = d.recentPages.filter((x) => PAGES[x]); return d as { favPages: Page[]; recentPages: Page[]; navOpen: string[] }; }
	/** Pemilih tema kecil di bilah atas. */
	themePop() {
		const root = this.contentEl; const old = root.querySelector(".mp-theme-pop"); if (old) { old.remove(); return; }
		const pop = root.createDiv("mp-theme-pop");
		const cur = this.plugin.data.settings.theme ?? "classic";
		for (const [id, label] of [["classic", "Klasik"], ["modern-dark", "Modern — gelap"], ["modern-light", "Modern — terang"]] as [MedProTheme, string][]) {
			const b = pop.createEl("button", { cls: "mp-theme-opt" + (cur === id ? " is-on" : "") });
			b.createSpan("mp-theme-sw is-" + id); b.createSpan({ text: label });
			if (cur === id) setIcon(b.createSpan("mp-theme-check"), "check");
			b.onclick = () => { this.plugin.applyTheme(id); pop.remove(); };
		}
		const off = (e: MouseEvent) => { if (!pop.contains(e.target as Node)) { pop.remove(); document.removeEventListener("click", off, true); } };
		window.setTimeout(() => document.addEventListener("click", off, true), 0);
	}
	isFav(pg: Page) { return this.navData.favPages.includes(pg); }
	toggleFav(pg: Page) { const f = this.navData.favPages; const i = f.indexOf(pg); if (i >= 0) f.splice(i, 1); else f.push(pg); this.plugin.requestSave(); this.renderNav(); }

	async onOpen() {
		const root = this.contentEl;
		root.empty();
		root.addClass("mp");
		root.setAttr("data-mp-theme", this.plugin.data.settings.theme ?? "classic");
		this.plugin.applyTheme();
		if (!this.plugin.lic.ok) { renderLogin(this.plugin, root); return; }
		const shell = root.createDiv("mp-shell");
		root.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openQuickSearch(this); } };
		this.navEl = shell.createDiv("mp-nav");
		this.mainEl = shell.createDiv("mp-main");
		const scrim = shell.createDiv("mp-scrim");
		scrim.onclick = () => this.toggleDrawer(false);
		this.bodyEl = this.mainEl;
		this.page = (this.plugin.data.lastPage as Page) || "med";
		this.renderNav();
		this.renderPage();
	}
	async onClose() { this.contentEl.empty(); }

	toggleDrawer(open = !this.drawerOpen) { this.drawerOpen = open; this.contentEl.toggleClass("mp-drawer-open", open); }

	private navQ = "";
	private renderNav() {
		const n = this.navEl;
		n.empty();
		const brand = n.createDiv("mp-brand");
		const mark = brand.createDiv("mp-brand-mark");
		setIcon(mark, "stethoscope");
		const bt = brand.createDiv("mp-brand-t");
		bt.createDiv({ cls: "mp-brand-name", text: "MedPro" });
		bt.createDiv({ cls: "mp-brand-sub", text: "All In One" });
		const close = brand.createEl("button", { cls: "mp-nav-close", attr: { "aria-label": "Tutup menu" } });
		setIcon(close, "x");
		close.onclick = () => this.toggleDrawer(false);
		// cari menu
		const sb = n.createDiv("mp-nav-search");
		setIcon(sb.createSpan("mp-nav-search-ic"), "search");
		const si = sb.createEl("input", { type: "search", cls: "mp-nav-search-in", attr: { placeholder: "Cari menu…", "aria-label": "Cari menu" } });
		si.value = this.navQ;
		const list = n.createDiv("mp-nav-list");
		const item = (host: HTMLElement, pg: Page, sub = false) => {
			const meta = PAGES[pg]; if (!meta) return;
			const it = host.createEl("button", { cls: "mp-nav-item" + (this.page === pg ? " is-active" : "") });
			it.style.setProperty("--c", meta.color);
			setIcon(it.createSpan("mp-nav-ic"), meta.icon);
			const tx = it.createSpan({ cls: "mp-nav-label", text: meta.label });
			if (sub) tx.createSpan({ cls: "mp-nav-sub", text: meta.desc });
			const badge = this.badge(pg);
			if (badge) it.createSpan({ cls: "mp-nav-count", text: badge });
			it.setAttr("data-page", pg);
			it.setAttr("title", meta.desc);
			it.onclick = () => { this.navQ = ""; this.navigate(pg); this.toggleDrawer(false); };
		};
		const drawList = () => {
			list.empty();
			const q = this.navQ.trim().toLowerCase();
			if (q) {
				const ws = q.split(/\s+/);
				const hits = (Object.keys(PAGES) as Page[]).filter((pg) => pg !== "med" && ws.every((w) => `${PAGES[pg]!.label} ${PAGES[pg]!.desc} ${PAGE_KEYS[pg] ?? ""}`.toLowerCase().includes(w)));
				hits.sort((x, y) => Number(!PAGES[x]!.label.toLowerCase().includes(ws[0])) - Number(!PAGES[y]!.label.toLowerCase().includes(ws[0])));
				if (!hits.length) list.createDiv({ cls: "mp-nav-empty", text: "Menu tidak ditemukan. Tekan Enter untuk mencari di semua materi." });
				for (const pg of hits) item(list, pg, true);
				return;
			}
			item(list, "med");
			const D = this.navData;
			if (D.favPages.length) {
				list.createDiv({ cls: "mp-nav-group", text: "★ Favorit" });
				for (const pg of D.favPages) item(list, pg);
			}
			for (const [g, pages] of NAV) {
				if (!g) continue;
				const here = pages.includes(this.page);
				const isOpen = here || D.navOpen.includes(g);
				const gh = list.createEl("button", { cls: "mp-nav-group mp-nav-ghead" + (isOpen ? " is-open" : "") + (here ? " has-active" : "") });
				gh.createSpan({ cls: "mp-nav-gname", text: g });
				gh.createSpan({ cls: "mp-nav-gnum", text: String(pages.length) });
				setIcon(gh.createSpan("mp-nav-gchev"), "chevron-down");
				gh.onclick = () => { const i = D.navOpen.indexOf(g); if (i >= 0) D.navOpen.splice(i, 1); else D.navOpen.push(g); this.plugin.requestSave(); drawList(); };
				if (!isOpen) continue;
				const box = list.createDiv("mp-nav-gbox");
				for (const pg of pages) item(box, pg);
			}
		};
		si.oninput = () => { this.navQ = si.value; drawList(); };
		si.onkeydown = (e) => {
			if (e.key === "Escape") { this.navQ = ""; si.value = ""; drawList(); }
			else if (e.key === "Enter") { e.preventDefault(); const first = list.querySelector<HTMLElement>(".mp-nav-item"); if (first && this.navQ.trim()) first.click(); else if (this.navQ.trim()) { const q = this.navQ; this.navQ = ""; openQuickSearch(this, q); } }
		};
		drawList();
		const foot = n.createDiv("mp-nav-foot");
		const qs = foot.createEl("button", { cls: "mp-nav-item" });
		setIcon(qs.createSpan("mp-nav-ic"), "search");
		qs.createSpan({ cls: "mp-nav-label", text: "Cari semua materi" });
		qs.createSpan({ cls: "mp-nav-kbd", text: "Ctrl K" });
		qs.onclick = () => { this.toggleDrawer(false); openQuickSearch(this); };
		const st = foot.createEl("button", { cls: "mp-nav-item" });
		setIcon(st.createSpan("mp-nav-ic"), "settings");
		st.createSpan({ cls: "mp-nav-label", text: "Pengaturan" });
		st.onclick = () => this.plugin.openSettings();
	}
	private badge(pg: Page): string {
		const m = this.plugin.data.med;
		if (!m) return "";
		if (pg === "medcppt") { const n = (((m as Record<string, any>).cppt?.patients ?? []) as { done?: boolean }[]).filter((x: { done?: boolean }) => !x.done).length; return n ? String(n) : ""; }
		if (pg === "medjaga") { const n = this.plugin.openTasks(); return n ? String(n) : ""; }
		return "";
	}

	navigate(pg: Page) {
		if (!this.plugin.lic.ok) { void this.onOpen(); return; }
		if (this.page === "mauskultasi" && pg !== "mauskultasi") stopAusk();
		const am = ANAT_MODE[pg]; if (am) setAnatMode(am); else if (pg === "medanat" && ANAT_MODE[this.page]) setAnatMode("jelajah");
		if (pg !== this.page) this.history.push(this.page);
		if (pg !== "med") { const r = this.navData.recentPages; const i = r.indexOf(pg); if (i >= 0) r.splice(i, 1); r.unshift(pg); r.length = Math.min(r.length, 8); }
		this.page = pg;
		this.plugin.data.lastPage = pg;
		this.plugin.requestSave();
		this.renderNav();
		this.renderPage();
		this.mainEl.scrollTop = 0;
	}
	back() { const p = this.history.pop(); if (p) { this.page = p; this.renderNav(); this.renderPage(); } }

	renderPage() {
		const m = this.bodyEl;
		const keep = m.scrollTop;
		m.empty();
		const top = m.createDiv("mp-topbar");
		const menu = top.createEl("button", { cls: "mp-menu-btn", attr: { "aria-label": "Menu" } });
		setIcon(menu, "menu");
		menu.onclick = () => this.toggleDrawer(true);
		const meta = PAGES[this.page];
		const t = top.createDiv("mp-topbar-t");
		if (meta) {
			const grp = NAV.find(([g, ps]) => g && ps.includes(this.page))?.[0];
			if (grp) { const gb = t.createEl("button", { cls: "mp-topbar-grp", text: grp }); gb.onclick = () => { const D = this.navData; if (!D.navOpen.includes(grp)) D.navOpen.push(grp); this.toggleDrawer(true); this.renderNav(); }; t.createSpan({ cls: "mp-topbar-sep", text: "›" }); }
			setIcon(t.createSpan("mp-topbar-ic"), meta.icon); t.createSpan({ cls: "mp-topbar-name", text: meta.label });
		}
		const th = top.createEl("button", { cls: "mp-menu-btn", attr: { "aria-label": "Tema", title: "Ganti tema" } });
		setIcon(th, "palette");
		th.onclick = (e) => { e.stopPropagation(); this.themePop(); };
		const srch = top.createEl("button", { cls: "mp-menu-btn", attr: { "aria-label": "Cari (Ctrl K)", title: "Cari semua materi (Ctrl K)" } });
		setIcon(srch, "search");
		srch.onclick = () => openQuickSearch(this);
		if (this.page !== "med") {
			const fav = top.createEl("button", { cls: "mp-menu-btn mp-fav-btn" + (this.isFav(this.page) ? " is-on" : ""), attr: { "aria-label": "Favorit", title: this.isFav(this.page) ? "Hapus dari favorit" : "Tambahkan ke favorit (muncul di beranda & menu)" } });
			setIcon(fav, "star");
			fav.onclick = () => { this.toggleFav(this.page); fav.toggleClass("is-on", this.isFav(this.page)); fav.setAttr("title", this.isFav(this.page) ? "Hapus dari favorit" : "Tambahkan ke favorit (muncul di beranda & menu)"); };
		}
		const home = top.createEl("button", { cls: "mp-menu-btn", attr: { "aria-label": "Beranda" } });
		setIcon(home, "home");
		home.onclick = () => this.navigate("med");
		const page = m.createDiv("mp-page mp-page-" + this.page);
		try {
			this.route(page);
		} catch (e) {
			console.error(e);
			page.createDiv({ cls: "mp-md-empty", text: "Terjadi kesalahan saat menampilkan halaman ini: " + (e as Error).message });
		}
		window.requestAnimationFrame(() => (m.scrollTop = keep));
		this.refreshBadges();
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
			case "med": return renderMedHome(this, page);
			case "medpenyakit": return renderMedDisease(this, page);
			case "medanat": return renderAnatomy(this, page);
			case "medpf": return renderMedPf(this, page);
			case "medobat": return renderMedDrugs(this, page);
			case "medclass": return renderMedClass(this, page);
			case "medcppt": return renderMedCppt(this, page);
			case "medjaga": return renderJaga(this, page);
			case "medresep": return renderMedRx(this, page);
			case "medlab": return renderLab(this, page);
			case "medekg": return renderEkg(this, page);
			case "medcalc": return renderMedCalc(this, page);
			case "medtools": return renderMedTools(this, page);
			case "medtox": return renderMedTox(this, page);
			case "medinter": return renderMedInter(this, page);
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
			case "minfus": return renderInfus(this, page);
			case "mventilator": return renderVent(this, page);
			case "mtransfusi": return renderTransfusi(this, page);
			case "mcekresep": return renderRxCheck(this, page);
			case "mlabtren": return renderLabTren(this, page);
			case "mkronis": return renderKronis(this, page);
			case "msurat": return renderSurat(this, page);
			case "mddx": return renderDdx(this, page);
			case "mprosedur": return renderProc(this, page);
			case "mauskultasi": return renderAusk(this, page);
			case "mobstetri": return renderObs(this, page);
			case "mpediatri": return renderPed(this, page);
			case "mtropis": return renderTropis(this, page);
			case "mantibiotik": return renderAbx(this, page);
			case "mlukabakar": case "mdermatom": case "mneuro": case "melektroda": return renderAnatomy(this, page);
			case "micd": return renderIcd(this, page);
			case "mkartusaku": return renderPocket(this, page);
			case "mgiziklinis": return renderGiziKlinis(this, page);
			case "mbisa": return renderBisa(this, page);
			case "mcairan": return renderCairan(this, page);
			case "mskor": return renderSkor(this, page);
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
			case "mdosis": return renderDosis(this, page);
			case "manestesi": return renderAnestesi(this, page);
			case "mneurodx": return renderNeuroDx(this, page);
			case "mlogbook": return renderLogbook(this, page);
			case "mkontak": return renderKontak(this, page);
		}
	}
}
export type HubView = MedHubView;
