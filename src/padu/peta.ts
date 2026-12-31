/**
 * MedPro 10.1 — peta navigasi. Satu-satunya tempat yang menentukan letak setiap fitur: 7 kelompok utama, lalu bagian di dalamnya.
 * Menu samping, navigasi bawah HP, halaman kelompok, Semua Fitur, remah roti, pencarian, dan dokumen pemetaan membaca daftar ini.
 *
 * Satu butir ditulis: `halaman|nama pendek|bagian di dalam halaman|ikon`. Awalan ~ berarti pintasan ke fitur yang rumahnya di tempat lain,
 * jadi setiap halaman punya tepat satu rumah dan boleh punya beberapa pintasan ke pelaksana yang sama.
 */
import type { Page } from "../hub-view";
export type KId = "beranda" | "klinis" | "referensi" | "alat" | "belajar" | "sehat" | "kerja";
export interface Butir { p: Page; t?: string; ke?: string; ic?: string; pintas: boolean }
export interface Sub { id: string; t: string; ic: string; d: string; isi: Butir[]; lain?: [string, Butir[]][] }
export interface Kel { id: KId; no: string; t: string; d: string; c: string; ic: string; e: string; /** yang tampil di menu samping saat kelompok dibuka */ inti: Butir[]; sub: Sub[] }

const urai = (s: string): Butir[] => s.split(/[\n;]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const pintas = x[0] === "~", [p, t, ke, ic] = (pintas ? x.slice(1) : x).split("|").map((y) => y.trim()); return { p: p as Page, t: t || undefined, ke: ke || undefined, ic: ic || undefined, pintas }; });
const S = (id: string, t: string, ic: string, d: string, isi: string, lain?: Record<string, string>): Sub => ({ id, t, ic, d, isi: urai(isi), lain: lain ? Object.entries(lain).map(([k, v]) => [k, urai(v)]) : undefined });

export const KELOMPOK: Kel[] = [
	{ id: "beranda", no: "01", t: "Beranda", d: "Ringkasan hari ini, widget pilihan Anda, dan pekerjaan yang belum selesai", c: "#0d9488", ic: "home", e: "🏠",
		inti: urai("med;~mfavorit"),
		sub: [S("mulai", "Mulai", "home", "Beranda, favorit, dan rangkuman harian", "med; mfavorit; mtidur; ~magenda|Hari ini|hari|calendar-days")] },

	{ id: "klinis", no: "02", t: "Klinis", d: "Dari pasien datang sampai dokumen selesai, dalam konteks satu pasien", c: "#0ea5e9", ic: "stethoscope", e: "🩺",
		inti: urai("mpasien|Pasien; ~medcppt|Visite & CPPT|rawat:visite; ~migd|IGD; ~mpoli|Poli; ~medresep|Resep; ~mlabtren|Laboratorium; ~medjaga|Jaga & operan; ~msurat|Surat & dokumen"),
		sub: [
			S("pasien", "Pasien", "contact", "Daftar pasien dan satu ruang kerja untuk tiap pasien", "mpasien|Ruang pasien; mkronis|Penyakit kronis; mbed|Papan bed & pulang; mdasbor|Dasbor praktik"),
			S("layan", "Pelayanan", "hospital", "Poli, IGD, rawat inap, visite, dan kunjungan rumah", "mpoli|Poli klinik; migd|IGD; ~medcppt|Rawat inap & visite|rawat:visite|bed-double; mronde|Mode ronde; mantrean|Antrean poli; mkomando|Meja komando IGD; mgadar|Pusat gawat darurat; mtriase|Triase bencana; mbencana|Mode bencana & KLB",
				{ "Layanan primer dan komunitas": "mkeluarga|Kunjungan rumah & keluarga; mpuskesmas|Toolkit Puskesmas; mposyandu|Posyandu; msekolah|Penjaringan sekolah; mkesling|Kesehatan lingkungan; mkerja|Kesehatan kerja" }),
			S("asesmen", "Asesmen", "clipboard-check", "Anamnesis, pemeriksaan, diagnosis banding, dan penilaian", "mnalar|Asisten klinis; ~mnalar|Anamnesis|nalar:anamnesis|messages-square; masesmen|Asesmen standar; mddx|Diagnosis banding; mnyeri|Studio nyeri; mtrauma|Peta tubuh trauma; mpfneuro|Status neurologis; ~malat|Alat pemeriksaan||scan-search"),
			S("penunjang", "Penunjang", "flask-conical", "Laboratorium, tren, radiologi, EKG, dan hasil tertunda", "mlabtren|Lab & tren pasien; mpolalab|Pola laboratorium; mkaliper|Ukur EKG pasien; mpacs|Penampil radiologi; ~medlab|Nilai rujukan & AGD; ~medekg|Baca EKG & rontgen"),
			S("terapi", "Terapi", "pill", "Resep, cairan, tindakan, gizi, dan rehabilitasi pasien", "medresep|Studio resep; medinter|Interaksi & cek resep; mobataman|Keamanan obat; mcairan37|Cairan, transfusi & nebulisasi; mtransfusi|Transfusi; mventilator|Ventilator & O₂; mjadwalwa|Jadwal minum obat; ~mdosis|Hitung dosis; ~mgiziklinis|Gizi klinis pasien|gizi:medis; ~mrehab|Rehabilitasi pasien|rehab:pasien"),
			S("pantau", "Monitoring", "activity", "Balans cairan, tanda vital, timer, dan layar pantau", "mbalans|Balans cairan; mtimer|Timer klinis; mlayar|Monitor pasien; mhemo|Hemodinamik & syok"),
			S("komunikasi", "Komunikasi", "messages-square", "Operan, SBAR, konsultasi, dan rujukan", "medjaga|Tugas jaga & operan; mkonsul|Konsul DPJP; mrujuk|Rujuk atau tuntas?; mqr|Serah terima QR/SMS; mbahasa|Bahasa daerah; mspikes|Kabar buruk; ~mkontak|Kontak"),
			S("dokumen", "Dokumentasi", "file-text", "CPPT, laporan, surat, resume, dan edukasi", "medcppt|CPPT & SOAP; mlapor|Laporan klinis; msurat|Surat medis; mleaflet|Leaflet & kartu obat; mkios|Layar edukasi; mrme|Ekspor RME; msuara|Catatan suara; mvisum|Visum; mkematian|Sertifikat kematian; metik|Etika & medikolegal; mkop|Kop & tanda tangan"),
		] },

	{ id: "referensi", no: "03", t: "Referensi", d: "Penyakit, obat, anatomi, penunjang, dan pedoman", c: "#2563eb", ic: "library", e: "📚",
		inti: urai("medpenyakit; medobat|Obat; medanat; medpf; ~medlab|Laboratorium; ~medekg|EKG & radiologi; ~malgo|Algoritme gawat; ~mgeo|Peta kesehatan"),
		sub: [
			S("penyakit", "Penyakit & diagnosis", "stethoscope", "Materi penyakit, keluhan, kode, dan kompetensi", "medpenyakit; mbagian|Bagian klinis; mkeluhan|Pendekatan keluhan; mtanda|Mekanisme tanda klinis; mpato|Patofisiologi; micd|ICD & Fornas; mskd|Kompetensi dokter; msemesta|Hubungan materi"),
			S("obat", "Obat & farmakologi", "pill", "Dosis, golongan, merek, dan antibiotik", "medobat|Obat; medclass|Farmakologi; mmerek|Nama dagang; mantibiotik|Antibiotik empiris; mantikoag|Antikoagulan; mgerus|Jangan digerus; mpuasa|Obat saat puasa; mharga|Perkiraan harga"),
			S("anatomi", "Anatomi & fisiologi", "person-standing", "Model 3D, dermatom, lesi, dan fisiologi", "medanat; mdermatom|Dermatom & nyeri alih; mneuro|Lesi neurologis; melektroda|Titik elektroda & prosedur; mfisiologi|Fisiologi"),
			S("periksa", "Pemeriksaan & prosedur", "scan-eye", "Pemeriksaan fisik, auskultasi, dan tindakan", "medpf; ~mrehab|Tes khusus sendi|rehab:tes|bone; mauskultasi; mkranial|Saraf kranial; mskopi|Funduskopi & otoskopi; mkulit|Atlas kulit; mdermo|Dermatoskopi; mprosedur|Prosedur klinis"),
			S("penunjang", "Laboratorium & pencitraan", "flask-conical", "Nilai rujukan, EKG, radiologi, dan mikrobiologi", "medlab|Laboratorium & AGD; medekg|EKG & radiologi; mradio|Radiologi interaktif; malatmedis|Alat medis 3D; mpocus|USG POCUS; mcairan|Cairan tubuh; mmikro|Mikrobiologi; mfraktur|Atlas fraktur"),
			S("gawat", "Kegawatdaruratan", "siren", "Algoritme, antidot, dan kegawatan khusus", "malgo|Algoritme bergambar; mdarurat|Code Blue & ACLS; medtox|Antidot; mbisa|Gigitan ular & hewan; mlaut|Darurat laut; mlukabakar|Luka bakar 3D; ~mgadar|Pusat gawat darurat"),
			S("spesialis", "Spesialisasi", "brain", "Panduan ringkas per bidang", "mkardio|Jantung; mparu|Paru; mendo|Endokrin; mnefro|Ginjal; mhemato|Darah; mhiv|HIV & IMS; mtropis|Penyakit tropis; mneurodx|Neurologi; mvertigo; mjiwa|Jiwa; mortho|Ortopedi; mluka|Luka kronis; muro|Urologi; manestesi; mbedahwho|Keselamatan bedah; mgigi|Gigi & mulut; mgeriatri|Geriatri; mpaliatif|Paliatif & opioid; molahraga|Kedokteran olahraga",
				{ "Ibu dan anak": "mobstetri; mgine|Ginekologi; mpediatri|Pediatri; mneonat|Neonatologi; mmtbs|MTBS & MTBM; mimun|Imunisasi anak; mvaksin|Vaksin kejar & dewasa; mkoreksi|Usia koreksi prematur" }),
			S("kesmas", "Epidemiologi & peta", "map", "GeoHealth, KLB, skrining, dan pencegahan", "mgeo|Peta kesehatan Indonesia; mgeopenyakit|Sebaran penyakit; mgeofaskes|Fasilitas kesehatan; mgeoepid|Analisis epidemiologi; mgeoling|Kesehatan lingkungan; mgeobanding|Bandingkan wilayah; mendemis|Penyakit endemis; mepid|Epidemiologi & KLB; mskrining|Skrining kanker; mppi|PPI & APD"),
			S("pustaka", "Pustaka", "book-open", "Sumber, istilah, dan bacaan ringkas", "mrujukan|Pusat referensi; mistilah|Kamus istilah; mkartusaku|Kartu saku; msejarah|Sejarah kedokteran"),
		] },

	{ id: "alat", no: "04", t: "Alat Medis", d: "Kalkulator, skala, dan alat periksa. Bisa tanpa pasien atau memakai data pasien", c: "#0891b2", ic: "briefcase-medical", e: "🧰",
		inti: urai("medtools; mdosis|Kalkulator dosis; malat|Alat pemeriksaan; mklinis|Alat klinis; mencer|Pengenceran IV; mkonversi|Konversi satuan; ~mtimer|Timer klinis"),
		sub: [
			S("kalkulator", "Kalkulator", "calculator", "Skor, ginjal, elektrolit, antropometri, obstetri", "medtools|Kalkulator klinis; ~medtools|Ginjal|kalk:ginjal|filter; ~medtools|Cairan & infus|kalk:cairan|droplets; melektrolit|Elektrolit; ~mpediatri|Tumbuh kembang anak; ~mobstetri|Obstetri; ~mgiziklinis|Nutrisi; mbandskor|Bandingkan skor; mkonversi|Konversi satuan"),
			S("obat", "Dosis & sediaan", "pill", "Dosis, racikan, pengenceran, dan steroid", "mdosis|Kalkulator dosis; mracik|Racik salep & krim; mencer|Pengenceran IV; msteroid|Steroid & tapering; medemerg|Dosis darurat anak; mpedgawat|Gawat darurat anak; mcekresep|Cek resep"),
			S("periksa", "Alat pemeriksaan", "scan-search", "Mata, saraf, sendi, luka, EKG, dan suara", "malat|Alat pemeriksaan; ~malat|Mata|periksa:mata|eye; ~malat|Neurologi|periksa:saraf|brain; ~malat|Ortopedi|periksa:ortopedi|bone; ~malat|Radiologi|periksa:radiologi|scan; ~malat|Luka|periksa:luka|bandage; ~malat|Respirasi|periksa:napas|wind; ~mkaliper|Kaliper EKG; ~mrehab|Tes fungsi & ROM|rehab:tes"),
			S("samping", "Di samping pasien", "briefcase-medical", "Empat belas alat klinis, timer, dan oksigen", "mklinis|Alat klinis; mo2|Durasi tabung oksigen; ~mtimer|Timer klinis; ~mbalans|Balans cairan; ~mhemo|Hemodinamik; ~mventilator|Ventilator"),
		] },

	{ id: "belajar", no: "05", t: "Belajar", d: "Kartu, soal, simulasi, dan analisis kemajuan", c: "#ea580c", ic: "graduation-cap", e: "🎓",
		inti: urai("mflash|Flashcard; mlatihan|Kuis & latihan; mstudio|Simulator; mvpasien|Pasien virtual; mcerdas|Analisis belajar; ~mrak|Catatan saya; mremnote|RemNote"),
		sub: [
			S("kartu", "Kartu & hafalan", "layers", "Pengulangan berjarak, RemNote, dan gambar bertutup", "mflash|Studio flashcard; mremnote|Catatan RemNote; moklusi|Oklusi gambar; mpetapikir|Mind map; mistana|Istana memori"),
			S("soal", "Soal & ujian", "list-checks", "Kuis, kasus harian, dan ujian lisan", "mlatihan|Kuis & latihan; mkasus|Kasus harian; medquiz|Kuis obat; mlisan|Ujian lisan; ~mcerdas|Buku kesalahan|cerdas:salah|notebook-pen"),
			S("simulasi", "Simulasi klinis", "monitor-dot", "Pasien virtual, resusitasi, alat, dan prosedur", "mstudio|Studio & simulator; mvpasien|Pasien virtual; mresus|Resusitasi interaktif; mmonitor|Monitor virtual; msimtriase|Triase IGD; mventsim|Ventilator; mpompa|Pompa infus; mprosim|Prosedur klinis; mbedahlab|Surgical Skills Lab; mmikroskop|Laboratorium virtual; msimbencana|Bencana; mrakit|Rakit kasus sendiri"),
			S("gim", "Gim", "gamepad-2", "Belajar sambil bermain", "mgame|Pixel Clinic; mescape|Escape room medis"),
			S("maju", "Kemajuan", "chart-spline", "Analisis, rencana, dan pencapaian", "mcerdas|Analisis belajar; mlevel|Lencana & jenjang; ~mlogbook|Logbook; ~mskd|Kompetensi; ~magenda|Rencana belajar"),
		] },

	{ id: "sehat", no: "06", t: "Kesehatan", d: "Latihan, pemulihan, dan gizi Anda sendiri. Terpisah dari data pasien", c: "#16a34a", ic: "heart-pulse", e: "💚",
		inti: urai("mrehab|Rehab & olahraga; ~mrehab|Latihan saya|rehab:latih|dumbbell; ~mrehab|Pustaka latihan|rehab:pustaka|library; ~mrehab|Pemulihan & tidur|rehab:pulih|moon; mgiziklinis|Gizi & berat badan"),
		sub: [
			S("latihan", "Latihan & aktivitas", "dumbbell", "Rencana latihan, lari, jalan, dan beban", "mrehab|Rehab & olahraga; ~mrehab|Latihan saya|rehab:latih|dumbbell; ~mrehab|Lari & jalan|rehab:olahraga|footprints; ~mrehab|Pustaka latihan|rehab:pustaka|library; ~mrehab|Beban latihan|rehab:analitik|chart-line"),
			S("pulih", "Pemulihan", "moon", "Kesiapan, tidur, dan program pribadi", "~mrehab|Pemulihan & tidur|rehab:pulih|moon; ~mrehab|Program pemulihan saya|rehab:rehab|heart-handshake"),
			S("gizi", "Gizi & tubuh", "salad", "Target makan, menu, air minum, dan berat badan", "mgiziklinis|Gizi & berat badan; ~mgiziklinis|Pantau berat & air|gizi:pantau|glass-water; ~mgiziklinis|Menu 30 hari|gizi:menu|utensils"),
		] },

	{ id: "kerja", no: "07", t: "Workspace", d: "Kalender, catatan, internsip, karier, dan pengaturan aplikasi", c: "#4f46e5", ic: "layout-dashboard", e: "🗂️",
		inti: urai("magenda|Kalender; mpomodoro|Fokus; mrak|Catatan saya; mfrasa|Frasa cepat; minternsip|Internsip; mkarier|Karier & PPDS; msinkron|Sinkron & cadangan"),
		sub: [
			S("agenda", "Agenda & fokus", "calendar-days", "Kalender, jadwal jaga, tugas, dan pomodoro", "magenda|Kalender & agenda; mpomodoro|Fokus; ~magenda|Tambah tugas|tugas|list-plus; ~medjaga|Tugas jaga"),
			S("catatan", "Catatan & templat", "notebook-pen", "Catatan, frasa, protokol, dan bacaan", "mrak|Rak buku & catatan; mbinder|Mode baca; mfrasa|Frasa cepat; mprotokol|Penyusun protokol; mkartu|Kartu kasus media sosial; ~mkop|Kop & tanda tangan"),
			S("karier", "Internsip & karier", "briefcase", "PIDI, logbook, PPDS, STR, SIP, dan SKP", "minternsip|Internsip (PIDI); mlogbook|Logbook; mskp|SKP, SIP & STR; mkarier|Karier & PPDS; mkontak|Kontak & jadwal; ~mlevel|Pencapaian"),
			S("aplikasi", "Aplikasi & data", "settings", "Tampilan, sinkron, cadangan, dan modul", "mtampilan|Pusat tampilan; msetmenu|Atur menu; msinkron|Sinkron & cadangan; mmodul|Pusat modul & aset; mpusat|Semua fitur"),
		] },
];
export const KEL = new Map<string, Kel>(KELOMPOK.map((k) => [k.id, k]));
/** Semua butir satu bagian, termasuk subjudulnya. */
export const butirSub = (s: Sub): Butir[] => [...s.isi, ...(s.lain ?? []).flatMap((x) => x[1])];

/** Halaman lama yang berpindah ke dalam halaman lain; tetap punya nama, perintah, dan favorit sendiri. */
export const ALIAS: Partial<Record<Page, { ke: Page; tab: string }>> = {
	medcalc: { ke: "mdosis", tab: "Satu obat" }, minfus: { ke: "mcairan37", tab: "Obat drip" }, mskor: { ke: "medtools", tab: "Skor klinis" }, mcekresep: { ke: "medinter", tab: "Cek resep pintar" }, mpuasa: { ke: "mjadwalwa", tab: "Saat puasa" }, medjaga: { ke: "medcppt", tab: "Serah terima" },
	mracik: { ke: "mdosis", tab: "Racik salep & krim" }, medemerg: { ke: "mdosis", tab: "Darurat anak" }, mgerus: { ke: "mdosis", tab: "Jangan digerus" },
};
export interface Lokasi { k: Kel; s: Sub; b: Butir }
let LOK: Map<string, Lokasi> | null = null;
const lokasi = () => { if (!LOK) { LOK = new Map(); for (const k of KELOMPOK) for (const s of k.sub) for (const b of butirSub(s)) if (!b.pintas) LOK.set(b.p, { k, s, b }); for (const [p, a] of Object.entries(ALIAS)) if (!LOK.has(p) && LOK.has(a!.ke)) LOK.set(p, LOK.get(a!.ke)!); } return LOK; };
/** Rumah satu halaman: kelompok dan bagiannya. */
export const lokasiDari = (p: string): Lokasi | undefined => lokasi().get(p);
export const semuaLokasi = () => [...lokasi().entries()];
export const kelDari = (p: string): Kel | undefined => lokasiDari(p)?.k;
/** "Klinis › Terapi › Studio resep" */
export const jejakTeks = (p: string, nama: string): string => { const l = lokasiDari(p); return l ? `${l.k.t} › ${l.s.t} › ${nama}` : nama; };

/** Nomor pusat kerja 4.1–10.0 yang masih dipanggil tautan, widget, dan kebiasaan lama. */
export const PUSAT_LAMA: Record<string, [KId, string]> = { igd: ["klinis", "layan"], pasien: ["klinis", "pasien"], poli: ["klinis", "layan"], obat: ["klinis", "terapi"], kalk: ["alat", "kalkulator"], dx: ["referensi", "penyakit"], ibu: ["referensi", "spesialis"], spes: ["referensi", "spesialis"], dok: ["klinis", "dokumen"], belajar: ["belajar", ""], kesmas: ["referensi", "kesmas"], saya: ["kerja", "karier"] };

/** Kelompok yang halamannya memakai konteks pasien: bilah pasien dan asal data tampil di sini. */
export const HAL_PASIEN = new Set<string>("mpasien mkronis mbed mpoli migd mronde mkomando mnalar masesmen mddx mnyeri mtrauma mpfneuro mlabtren mpolalab mkaliper medresep medinter mcekresep mobataman mcairan37 mtransfusi mventilator mjadwalwa mbalans mtimer mhemo mdosis mracik medemerg mpedgawat mencer msteroid melektrolit medtools malat mklinis mlapor msurat medcppt medjaga mkonsul mrujuk mqr mleaflet mgiziklinis mrehab mpediatri mobstetri mneonat mlukabakar mluka mo2 mantibiotik mantikoag medlab medtox mvisum mkematian mrme".split(" "));
