/**
 * MedPro 3.9 — Struktur menu baru: 7 "ruang" (grup besar) masing-masing berisi sub-grup, plus ruang "Untukku"
 * (menu inti, favorit, sering & terakhir dibuka). Dipakai oleh menu samping, beranda, pencarian & pengaturan menu.
 */
import type { Page } from "./hub-view";

export interface Space { id: string; e: string; t: string; short: string; d: string; c: string; icon: string; subs: [string, string, Page[]][] }
export const SPACES: Space[] = [
	{ id: "layan", e: "🏥", t: "Pelayanan pasien", short: "Layanan", d: "IGD, poli, rekam medis, resep & dokumen", c: "#dc2626", icon: "hospital", subs: [
		["🚨", "IGD & gawat darurat", ["mgadar", "mresus", "malgo", "migd", "mdarurat", "mtriase", "medtox", "mbisa", "mcairan37", "mventilator", "mlukabakar", "mpocus", "mo2", "mlaut"]],
		["🏥", "Poli & rawat jalan", ["mpoli", "mantrean", "mkronis", "mgiziklinis", "mjadwalwa"]],
		["📋", "Rekam medis & dokumen", ["mpasien", "medcppt", "mbed", "mdasbor", "medjaga", "mlabtren", "mrme", "mqr", "msurat", "mkop", "metik", "mvisum", "mkematian"]],
		["💊", "Resep & dosis", ["medresep", "mdosis", "medinter"]],
		["🧭", "Asisten & meja kerja", ["mnalar", "mkomando", "mnyeri", "mtrauma", "msuara", "mprotokol"]],
	] },
	{ id: "ref", e: "📚", t: "Referensi klinis", short: "Referensi", d: "Penyakit, obat, diagnosis banding, lab & penunjang", c: "#2563eb", icon: "library", subs: [
		["🦠", "Penyakit & diagnosis", ["medpenyakit", "mkeluhan", "mddx", "micd", "mskd"]],
		["💊", "Obat", ["medobat", "mantibiotik", "mantikoag", "mmerek", "mharga"]],
		["🧪", "Lab & penunjang", ["medlab", "mcairan", "medekg", "mradio", "mlayar"]],
		["🛡️", "Keamanan obat & skor", ["mobataman", "mbandskor", "mrujukan", "mistilah", "msemesta"]],
	] },
	{ id: "bidang", e: "🩺", t: "Panduan per bidang", short: "Bidang", d: "Penyakit dalam, saraf, bedah, kulit, ibu & anak, lansia", c: "#7c3aed", icon: "stethoscope", subs: [
		["🏥", "Bagian klinis (11 stase)", ["mbagian"]],
		["❤️", "Penyakit dalam", ["mkardio", "mparu", "mendo", "mnefro", "mhemato", "mhiv", "mtropis"]],
		["🧠", "Saraf & jiwa", ["mneurodx", "mneuro", "mvertigo", "mdermatom", "mjiwa"]],
		["🔪", "Bedah, kulit & gigi", ["mortho", "mluka", "muro", "manestesi", "mbedahwho", "mkulit", "mdermo", "mgigi", "mrehab"]],
		["🤰", "Ibu & anak", ["mobstetri", "mgine", "mpediatri", "mneonat", "mmtbs", "mimun", "mvaksin", "mkoreksi"]],
		["🧓", "Lansia & paliatif", ["mgeriatri", "mpaliatif"]],
	] },
	{ id: "alat", e: "🧮", t: "Kalkulator & alat", short: "Alat", d: "Kalkulator & skor, alat periksa, cetak & layar edukasi", c: "#0d9488", icon: "calculator", subs: [
		["🧮", "Kalkulator & skor", ["medtools"]],
		["🔦", "Alat periksa & prosedur", ["malat", "melektroda"]],
		["🖨️", "Cetak & layar edukasi", ["mleaflet", "mkartusaku", "mkios"]],
		["🔬", "Pencitraan & satuan", ["mpacs", "mkonversi", "mpompa"]],
	] },
	{ id: "belajar", e: "🎓", t: "Belajar & latihan", short: "Belajar", d: "Materi, keterampilan klinis, latihan kasus & kuis", c: "#ea580c", icon: "graduation-cap", subs: [
		["📖", "Materi", ["mbagian", "mpato", "mtanda", "medanat", "mmikro"]],
		["🫀", "Keterampilan klinis", ["medpf", "mprosedur", "mprosim", "mauskultasi", "mspikes"]],
		["🏆", "Latihan & ujian", ["mlatihan", "mflash", "mremnote", "mkasus", "mvpasien", "medquiz", "medclass", "mrak", "mtidur"]],
		["🧪", "Laboratorium & simulator", ["mstudio", "mmikroskop", "mmonitor", "msimtriase", "mfisiologi", "mkranial", "mskopi", "mbedahlab", "mfraktur"]],
		["🎯", "Belajar aktif & gim", ["mcerdas", "mlisan", "mpetapikir", "moklusi", "mistana", "msejarah", "mescape", "msimbencana", "mrakit"]],
	] },
	{ id: "kesmas", e: "🌏", t: "Kesmas & komunitas", short: "Kesmas", d: "GeoHealth (peta Indonesia), skrining, posyandu, sekolah, epidemiologi, lingkungan, keluarga", c: "#16a34a", icon: "globe-2", subs: [
		["🗺️", "GeoHealth", ["mgeo", "mgeopenyakit", "mgeofaskes", "mgeoepid", "mgeoling", "mgeobanding"]],
		["🔎", "Skrining & program", ["mskrining", "mposyandu", "msekolah", "mendemis"]],
		["📈", "Epidemiologi & lingkungan", ["mepid", "mkesling", "mppi"]],
		["👨‍👩‍👧", "Keluarga, kerja & olahraga", ["mkeluarga", "mkerja", "molahraga", "mrehab"]],
		["🏥", "Layanan primer", ["mpuskesmas"]],
	] },
	// 5.0: Pixel Clinic — bagian tersendiri (game simulasi klinik)
	{ id: "game", e: "🎮", t: "Pixel Clinic (game)", short: "Game", d: "Game simulasi klinik — semua penyakit SKDI 4A/3A/3B jadi pasien; belajar sambil bermain", c: "#7c3aed", icon: "gamepad-2", subs: [
		["🎮", "Pixel Clinic", ["mgame"]],
	] },
	{ id: "saya", e: "⚙️", t: "Karier & pengaturan", short: "Saya", d: "Logbook, SKP, kontak, sinkron & atur menu", c: "#475569", icon: "user-cog", subs: [
		["🗂️", "Karier", ["mlogbook", "mskp", "mlevel", "mkartu", "mkontak"]],
		["🔧", "Data & pengaturan", ["msinkron", "msetmenu", "mmodul"]],
	] },
];
export const FORYOU = { id: "untuk", e: "⭐", t: "Untukku", short: "Untukku", d: "Menu inti, favorit, sering & terakhir dibuka", c: "#f59e0b", icon: "star" };
/** Ruang & sub-grup tempat halaman berada. */
export function spaceOf(pg: Page): { sp: Space; sub: string } | null {
	for (const sp of SPACES) for (const [, t, ps] of sp.subs) if (ps.includes(pg)) return { sp, sub: t };
	return null;
}
/** Kompatibel dengan daftar grup lama: [nama grup, halaman]. */
export const NAV_GROUPS: [string, Page[]][] = SPACES.flatMap((sp) => sp.subs.map(([e, t, ps]) => [`${e} ${t}`, ps] as [string, Page[]]));
