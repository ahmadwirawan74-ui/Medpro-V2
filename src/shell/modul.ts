/**
 * MedPro 8 — identitas modul & peta navigasi.
 * Satu tempat untuk: warna modul, ikon dua nada, nama pendek, dan pohon menu (dipakai sidebar, lembar menu HP,
 * remah roti, tab, palet perintah, dan Pusat kerja). Warna modul = identitas; warna status klinis ada di token CSS.
 */
import type { Page } from "../hub-view";
import { PAGES } from "../hub-view";

export const MOD = {
	blue: "#2563eb", indigo: "#4f46e5", emerald: "#059669", teal: "#0d9488", violet: "#7c3aed", cyan: "#0891b2", amber: "#d97706", slateblue: "#4a63b8",
	rose: "#e11d48", red: "#dc2626", sky: "#0284c7", pink: "#db2777", purple: "#9333ea", lime: "#558b13", turq: "#0f9aa0", orange: "#ea580c", green: "#15803d", slate: "#526078",
} as const;
export type Hue = keyof typeof MOD;

/** Halaman → [ikon dua nada / Lucide, warna, nama pendek]. Halaman tanpa entri memakai ikon & warna lamanya. */
const ID: Partial<Record<Page, [string, Hue, string?]>> = {
	med: ["rumah", "blue", "Beranda"], magenda: ["kalender", "orange", "Kalender"], mpomodoro: ["fokus", "rose", "Fokus"], mfavorit: ["bintang", "amber"],
	// alat klinis
	mklinis: ["kotakalat", "blue", "Alat klinis"], mencer: ["vial", "emerald", "Pengenceran obat IV"], mbalans: ["balans", "sky", "Monitoring cairan"], melektrolit: ["ion", "amber", "Elektrolit & osmolaritas"], mventsim: ["ventilator", "violet", "Simulator ventilator"], mhemo: ["sirkulasi", "red", "Hemodinamik & syok"], mpedgawat: ["anakgawat", "red", "Gawat darurat anak"], mtimer: ["jamklinis", "orange", "Timer klinis"], mkaliper: ["kaliper", "rose", "Kaliper EKG"], mpfneuro: ["refleks", "purple", "Pemeriksaan neurologis"], mpolalab: ["polalab", "amber", "Pola laboratorium"], mlapor: ["operan", "blue", "Laporan klinis"],
	// referensi klinis
	medpenyakit: ["virus", "indigo", "Penyakit"], mddx: ["kuis", "indigo"], mkeluhan: ["pasien", "indigo", "Keluhan utama"], micd: ["dokumen", "indigo"], mskd: ["toga", "indigo", "SKD 2026"], mtanda: ["stetoskop", "indigo", "Tanda klinis"], mpato: ["dna", "indigo"],
	// obat & resep
	medobat: ["obat", "emerald", "Obat"], medclass: ["buku", "emerald"], mantibiotik: ["bakteri", "emerald"], mantikoag: ["darah", "emerald", "Antikoagulan"], msteroid: ["tiroid", "emerald", "Konversi steroid"], mmerek: ["obat", "emerald"], mharga: ["dokumen", "emerald", "Harga resep"],
	medresep: ["resep", "teal", "Resep"], mdosis: ["kalkulator", "teal", "Dosis & racikan"], mracik: ["lab", "teal"], medinter: ["interaksi", "teal", "Interaksi & cek resep"], mcekresep: ["imun", "teal"], mjadwalwa: ["fokus", "teal", "Jadwal minum obat"], mpuasa: ["fokus", "teal"], mgerus: ["obat", "teal"],
	// kalkulator & penunjang
	medtools: ["kalkulator", "blue", "Kalkulator klinis"], medlab: ["lab", "amber", "Lab & AGD"], mlabtren: ["statistik", "amber", "Tren lab"], mcairan: ["lab", "amber", "Cairan tubuh"], medekg: ["ekg", "rose", "EKG & foto toraks"], melektroda: ["jantung", "rose", "Elektroda 3D"], mradio: ["radiologi", "slateblue", "Radiologi"], mpocus: ["radiologi", "slateblue", "USG POCUS"], mlayar: ["ekg", "rose", "Monitor pasien"], malat: ["mata", "cyan", "Alat periksa"],
	// gawat darurat
	mgadar: ["sirene", "red", "Pusat darurat"], migd: ["ambulans", "red", "IGD"], mresus: ["jantung", "red", "Resusitasi"], malgo: ["ekg", "red", "Algoritme bergambar"], mdarurat: ["sirene", "red", "Code Blue"], mtriase: ["komunitas", "red", "Triase bencana"], mbencana: ["sirene", "red", "Bencana & KLB"], medtox: ["racun", "red", "Antidot"], mbisa: ["racun", "red", "Gigitan & bisa"], mlaut: ["infus", "red", "Darurat laut"], mlukabakar: ["kulit", "red", "Luka bakar 3D"], medemerg: ["bayi", "red"],
	mcairan37: ["infus", "sky", "Cairan & transfusi"], mtransfusi: ["kantong", "red", "Transfusi darah"], minfus: ["infus", "sky"], mventilator: ["paru", "sky", "Ventilator & O₂"], mo2: ["paru", "sky", "Tabung oksigen"],
	// pasien
	mpasien: ["pasien", "blue", "Pasien"], medcppt: ["dokumen", "blue", "Rawat & CPPT"], medjaga: ["kuis", "blue", "Tugas & serah terima"], mronde: ["bed", "blue", "Mode ronde"], mbed: ["bed", "blue", "Papan bed"], masesmen: ["kuis", "blue", "Asesmen standar"], mkonsul: ["komunitas", "blue", "Konsul DPJP"], mrujuk: ["ambulans", "blue", "Rujuk atau tuntas"], mdasbor: ["statistik", "indigo", "Dasbor praktik"], mrme: ["sinkron", "blue", "Ekspor RME"], mqr: ["dokumen", "blue", "Kirim lewat QR"],
	mpoli: ["rs", "green", "Poli klinik"], mantrean: ["komunitas", "green", "Antrean TV"], mkronis: ["jantung", "green", "Prolanis"], mbahasa: ["komunitas", "green", "Bahasa daerah"], mgiziklinis: ["gizi", "lime", "Gizi klinik"],
	// ibu & anak
	mpediatri: ["bayi", "sky", "Pediatri"], mneonat: ["bayi", "sky", "Neonatologi"], mimun: ["suntik", "sky", "Imunisasi IDAI"], mvaksin: ["suntik", "sky", "Vaksin kejar & dewasa"], mmtbs: ["bayi", "sky", "MTBS & MTBM"], mkoreksi: ["bayi", "sky", "Usia koreksi"], mposyandu: ["bayi", "sky", "Posyandu"], msekolah: ["toga", "sky", "Anak sekolah & BIAS"], mobstetri: ["rahim", "pink", "Obstetri"], mgine: ["rahim", "pink", "Ginekologi"],
	// spesialistik
	mbagian: ["rs", "violet", "Bagian klinis"], mkardio: ["jantung", "rose", "Hipertensi & HF"], mparu: ["paru", "sky", "Asma & PPOK"], mendo: ["tiroid", "amber", "Endokrin"], mnefro: ["ginjal", "amber", "Nefrologi"], mhemato: ["darah", "red", "Hematologi"], mhiv: ["imun", "red", "HIV & IMS"], mtropis: ["bakteri", "green", "Penyakit tropis"],
	mneurodx: ["otak", "purple", "Diagnosis neurologi"], mneuro: ["otak", "purple", "Lesi neurologis"], mvertigo: ["telinga", "purple", "Vertigo"], mdermatom: ["tubuh", "purple", "Dermatom"], mjiwa: ["jiwa", "purple", "Kesehatan jiwa"],
	mortho: ["tulang", "turq", "Ortopedi"], mluka: ["kulit", "orange", "Luka & kaki diabetik"], muro: ["ginjal", "amber", "Urologi"], manestesi: ["suntik", "slate", "Anestesi"], mbedahwho: ["bedah", "slate", "Checklist bedah WHO"], mkulit: ["kulit", "orange", "Atlas kulit"], mdermo: ["kulit", "orange", "Dermatoskopi"], mgigi: ["gigi", "cyan", "Gigi & mulut"], mgeriatri: ["komunitas", "purple", "Geriatri"], mpaliatif: ["jantung", "purple", "Opioid & paliatif"], mrehab: ["rehab", "turq", "Rehab & olahraga"], molahraga: ["rehab", "turq", "Kedokteran olahraga"],
	// belajar
	medanat: ["tubuh", "violet", "Anatomi 3D"], medpf: ["stetoskop", "cyan", "Pemeriksaan fisik"], mprosedur: ["bedah", "cyan", "Prosedur klinis"], mprosim: ["suntik", "cyan", "Simulasi prosedur"], mauskultasi: ["stetoskop", "cyan", "Auskultasi"], mspikes: ["jiwa", "cyan", "Komunikasi SPIKES"], mlatihan: ["kuis", "violet", "Kuis & latihan"], mflash: ["kartu", "violet", "Studio Flashcard"], mremnote: ["buku", "violet", "Catatan RemNote"], mkasus: ["pasien", "violet", "Kasus harian"], mvpasien: ["ekg", "violet", "Pasien virtual"], medquiz: ["kuis", "emerald", "Kuis obat"], mrak: ["buku", "violet", "Rak buku & catatan"], mbinder: ["buku", "violet", "Mode baca"], mtidur: ["jiwa", "indigo", "Sebelum tidur"], mmikro: ["mikroskop", "violet", "Mikrobiologi"], mlevel: ["bintang", "amber", "Lencana & jenjang"], mgame: ["gim", "violet", "Pixel Clinic"],
	// kesmas
	mgeo: ["peta", "green", "Peta kesehatan"], mgeopenyakit: ["virus", "green", "Sebaran penyakit"], mgeofaskes: ["rs", "green", "Fasilitas kesehatan"], mgeoepid: ["statistik", "green", "Analitik epidemiologi"], mgeoling: ["rumah", "green", "Kesehatan lingkungan"], mgeobanding: ["peta", "green", "Banding wilayah"], mskrining: ["kanker", "pink", "Skrining kanker"], mepid: ["statistik", "green", "Epidemiologi & KLB"], mendemis: ["peta", "green", "Penyakit endemis"], mkesling: ["rumah", "green", "Inspeksi kesling"], mppi: ["imun", "green", "PPI & APD"], mkeluarga: ["komunitas", "green", "Kedokteran keluarga"], mkerja: ["rs", "green", "Kesehatan kerja"],
	// dokumen & karier
	msurat: ["dokumen", "slate", "Surat medis"], mkop: ["dokumen", "slate", "Kop & tanda tangan"], mleaflet: ["dokumen", "slate", "Leaflet & kartu obat"], mkartusaku: ["kartu", "slate", "Kartu saku"], metik: ["dokumen", "slate", "Etika & medikolegal"], mvisum: ["dokumen", "slate", "Visum"], mkematian: ["dokumen", "slate", "Sertifikat kematian"], mkios: ["rs", "slate", "Layar ruang tunggu"], mkartu: ["kartu", "slate", "Kartu media sosial"], mfrasa: ["dokumen", "slate", "Frasa cepat"],
	minternsip: ["toga", "orange", "Internsip PIDI"], mlogbook: ["buku", "orange", "Logbook"], mskp: ["dokumen", "orange", "SKP, SIP & STR"], mkarier: ["toga", "orange", "Karier & PPDS"], mkontak: ["komunitas", "orange", "Kontak & jadwal jaga"], msinkron: ["sinkron", "slate", "Sinkron"], msetmenu: ["tampilan", "slate", "Atur menu"], mpusat: ["rs", "blue", "Semua alat"], mtampilan: ["tampilan", "slate", "Pusat tampilan"],
};
/** Ikon, warna & nama pendek satu halaman. */
export const modIcon = (pg: Page) => ID[pg]?.[0] ?? PAGES[pg]?.icon ?? "layout-grid";
export const modColor = (pg: Page): string => { const h = ID[pg]?.[1]; return h ? MOD[h] : PAGES[pg]?.color ?? MOD.blue; };
export const modName = (pg: Page): string => ID[pg]?.[2] ?? PAGES[pg]?.label ?? pg;

/** Halaman tempat elemen ini berada (dari kelas mp-page-*). */
export const pageIdOf = (el: HTMLElement): Page | undefined => /mp-page-(m\w+)/.exec(el.closest<HTMLElement>("[class*='mp-page-m']")?.className ?? "")?.[1] as Page | undefined;

export interface NavCat { id: string; t: string; icon: string; hue: Hue; subs: [string, Page[]][] }
/** Pohon menu: kategori → subkategori → halaman. Uji otomatis memastikan semua halaman tercantum. */
export const NAV_TREE: NavCat[] = [
	{ id: "penyakit", t: "Penyakit & diagnosis", icon: "virus", hue: "indigo", subs: [["", ["medpenyakit", "mddx", "mkeluhan", "micd", "mskd", "mtanda", "mpato"]]] },
	{ id: "obat", t: "Obat & resep", icon: "obat", hue: "emerald", subs: [["", ["medobat", "medresep", "mdosis", "medinter"]], ["Terapi", ["mencer", "mantibiotik", "mantikoag", "msteroid", "mjadwalwa"]], ["Info obat", ["medclass", "mmerek", "mharga"]]] },
	{ id: "penunjang", t: "Kalkulator & penunjang", icon: "kalkulator", hue: "blue", subs: [["", ["medtools", "melektrolit", "mtransfusi", "medlab", "mpolalab", "mlabtren", "mcairan"]], ["Gambar & sinyal", ["medekg", "mkaliper", "mradio", "mpocus", "mlayar", "melektroda", "malat"]]] },
	{ id: "pasien", t: "Pasien & bangsal", icon: "pasien", hue: "blue", subs: [["", ["mpasien", "medcppt", "mronde", "mbed", "medjaga", "mlapor"]], ["Pemantauan", ["mbalans", "mtimer"]], ["Keputusan", ["masesmen", "mkonsul", "mrujuk", "mdasbor"]], ["Poli", ["mpoli", "mantrean", "mkronis", "mgiziklinis", "mbahasa"]], ["Berbagi data", ["mrme", "mqr"]]] },
	{ id: "darurat", t: "Gawat darurat", icon: "sirene", hue: "red", subs: [["", ["mgadar", "migd", "mdarurat", "mresus", "mpedgawat", "malgo"]], ["Racun & lingkungan", ["medtox", "mbisa", "mlaut", "mlukabakar"]], ["Hemodinamik & napas", ["mhemo", "mcairan37", "mventilator", "mventsim", "mo2"]], ["Massal", ["mtriase", "mbencana"]]] },
	{ id: "belajar", t: "Belajar & latihan", icon: "toga", hue: "violet", subs: [["", ["medpf", "medanat", "mlatihan", "mflash", "mkasus"]], ["Keterampilan", ["mprosedur", "mprosim", "mauskultasi", "mspikes"]], ["Bacaan & catatan", ["mbagian", "mrak", "mbinder", "mremnote", "mmikro", "mtidur"]], ["Simulasi", ["mvpasien", "medquiz", "mgame", "mlevel"]]] },
	{ id: "ibuanak", t: "Ibu & anak", icon: "bayi", hue: "sky", subs: [["Anak", ["mpediatri", "mneonat", "mimun", "mvaksin", "mmtbs", "mkoreksi", "mposyandu", "msekolah"]], ["Ibu", ["mobstetri", "mgine"]]] },
	{ id: "spesial", t: "Spesialistik", icon: "otak", hue: "purple", subs: [["Penyakit dalam", ["mkardio", "mparu", "mendo", "mnefro", "mhemato", "mhiv", "mtropis"]], ["Saraf & jiwa", ["mpfneuro", "mneurodx", "mneuro", "mvertigo", "mdermatom", "mjiwa"]], ["Bedah & kulit", ["mortho", "mluka", "muro", "manestesi", "mbedahwho", "mkulit", "mdermo", "mgigi"]], ["Lansia & rehab", ["mgeriatri", "mpaliatif", "mrehab", "molahraga"]]] },
	{ id: "kesmas", t: "Kesehatan masyarakat", icon: "peta", hue: "green", subs: [["GeoHealth", ["mgeo", "mgeopenyakit", "mgeofaskes", "mgeoepid", "mgeoling", "mgeobanding"]], ["Program", ["mskrining", "mepid", "mendemis", "mkesling", "mppi", "mkeluarga", "mkerja"]]] },
	{ id: "dokumen", t: "Dokumen & cetak", icon: "dokumen", hue: "slate", subs: [["", ["msurat", "mkop", "mleaflet", "mkartusaku", "mfrasa"]], ["Medikolegal", ["metik", "mvisum", "mkematian"]], ["Layar & media", ["mkios", "mkartu"]]] },
	{ id: "karier", t: "Internsip & karier", icon: "toga", hue: "orange", subs: [["", ["minternsip", "mlogbook", "mskp", "mkarier", "mkontak"]]] },
	{ id: "atur", t: "Data & pengaturan", icon: "tampilan", hue: "slate", subs: [["", ["mtampilan", "msetmenu", "msinkron", "mpusat"]]] },
];
/** Menu tetap di puncak sidebar. */
export const NAV_TOP: Page[] = ["med", "mklinis", "magenda", "mpomodoro", "mfavorit"];
/** Halaman lama yang digabung ke halaman lain (mode/tab), tetap bisa dibuka lewat pencarian & perintah. */
export const NAV_ALIAS: Partial<Record<Page, Page>> = { medcalc: "mdosis", mracik: "mdosis", medemerg: "mdosis", mgerus: "mdosis", mcekresep: "medinter", mpuasa: "mjadwalwa", minfus: "mcairan37", mskor: "medtools" };
const catMap = new Map<Page, NavCat>();
for (const c of NAV_TREE) for (const [, ps] of c.subs) for (const p of ps) if (!catMap.has(p)) catMap.set(p, c);
export const catOfPage = (pg: Page): NavCat | null => catMap.get(pg) ?? (NAV_ALIAS[pg] ? catMap.get(NAV_ALIAS[pg]!) ?? null : null);
/** Urutan kategori mengikuti mode kerja: Klinis mendahulukan pasien & kegawatan, Belajar mendahulukan materi. */
export function catsFor(mode: "learn" | "clinic"): NavCat[] {
	const order = mode === "clinic" ? ["pasien", "darurat", "obat", "penunjang", "penyakit", "ibuanak", "spesial", "dokumen", "kesmas", "belajar", "karier", "atur"] : ["penyakit", "obat", "belajar", "penunjang", "spesial", "ibuanak", "darurat", "pasien", "kesmas", "karier", "dokumen", "atur"];
	return order.map((id) => NAV_TREE.find((c) => c.id === id)!);
}
