/**
 * MedPro 5.9 — Pixel Clinic 4: PEMBUAT ANAMNESIS per kasus dari database penyakit MedPro.
 *
 * Teks buku (klinis/epi/etio/def) dipindai dengan ontologi gejala → jawaban pasien dalam bahasa awam
 * (bukan kutipan buku, tanpa "[…]"), konsisten antarpertanyaan. Kunci penilaian:
 *   2 = gejala positif yang relevan (harus digali), 1 = negatif pertinen (membedakan dari diagnosis banding),
 *   0 = tidak menentukan. Tiap jawaban membawa istilah klinis untuk catatan S (SOAP).
 */
import type { Disease } from "../../med-dis";
import { HX_BANK, HX_BY_ID } from "./hx-bank";

export type QA = Record<string, [string, number, string]>;
export interface HxPt { age: number; sex: "L" | "P"; child: boolean; infant: boolean; preg: boolean; elder: boolean; name?: string }
export interface HxOpts { unit: "poli" | "igd"; cc: string; fever: boolean; shock: boolean; hypox: boolean; dead?: boolean; seed: number; ddx?: Disease[] }

/* ------------------------------------------------------------------ utilitas */
const rngOf = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const clean = (s: string) => s.replace(/\s+/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
const dot = (s: string) => { const t = clean(s); return /[.!?…]$/.test(t) ? t : t + "."; };
/** Pecah teks per klausa (titik/titik koma di luar kurung, tanpa memotong singkatan). */
export function clausesOf(s: string): string[] {
	const out: string[] = []; let depth = 0; let cur = "";
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (ch === "(") depth++; else if (ch === ")") depth = Math.max(0, depth - 1);
		cur += ch;
		if (depth === 0 && (ch === "." || ch === ";") && (i + 1 >= s.length || /\s/.test(s[i + 1]))) {
			if (ch === "." && /(?:^|[\s(])(?:[A-Za-z]{1,2}|dd|dr|No|vs|dkk|mis|spp|tab|kaps|inj|dst|dll)\.$/.test(cur)) continue;
			out.push(cur); cur = "";
		}
	}
	if (cur.trim()) out.push(cur);
	return out.map((x) => clean(x.replace(/[;.]$/, ""))).filter((x) => x.length > 2);
}
const NEG_BEFORE = /(?:tanpa|tidak(?: ada)?|bukan|tak|jarang|belum|negatif|menyangkal)\s+(?:[^\s.;,]+(?:\s+|\/)){0,3}$/i;
/** Cari kecocokan `re` di teks yang TIDAK didahului negasi. */
export function posMatch(text: string, re: RegExp): RegExpExecArray | null {
	const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
	let m: RegExpExecArray | null;
	while ((m = g.exec(text))) {
		const before = text.slice(Math.max(0, m.index - 28), m.index);
		const after = text.slice(m.index + m[0].length, m.index + m[0].length + 6);
		if (NEG_BEFORE.test(before) || /^\s*\((?:-|−|negatif)\)/.test(after)) continue;
		return m;
	}
	return null;
}

/* ------------------------------------------------------------------ penerjemah istilah → bahasa awam */
const LAY: [RegExp, string][] = [
	[/aktivitas fisik|aktivitas/gi, "beraktivitas"], [/inspirasi dalam|inspirasi/gi, "menarik napas dalam"], [/mengedan/gi, "mengejan"],
	[/posisi berbaring|berbaring/gi, "berbaring"], [/posisi duduk condong ke depan|duduk membungkuk ke depan/gi, "duduk membungkuk ke depan"],
	[/makan(?:an)? berlemak/gi, "makan makanan berlemak"], [/istirahat/gi, "istirahat"], [/stres(?: emosional)?/gi, "sedang banyak pikiran"],
	[/dingin|udara dingin/gi, "udara dingin"], [/debu|alergen/gi, "kena debu"], [/fleksi/gi, "menekuk"], [/ekstensi/gi, "meluruskan"],
	[/menelan/gi, "menelan"],
];
function lay(s: string): string {
	let t = s;
	for (const [re, to] of LAY) t = t.replace(re, to as string);
	t = t.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
	return t;
}
const JARGON = /\b(?:[a-z]+itis|[a-z]+osis|[a-z]+emia|[a-z]+patia|[a-z]+algia|hipe?r[a-z]+|hipo[a-z]+|sign|test|uji|positif|negatif|refleks|palpasi|auskultasi|perkusi|inspeksi|lesi|eritem[a-z]*|papul[a-z]*|vesikel|sindrom[a-z]*|SKDI|ICD)\b/i;

/* ------------------------------------------------------------------ pengubah (modifier) dari klausa */
interface Mod { dur?: string; loc?: string; chr?: string; rad?: string; when?: string; aggr?: string; rel?: string; sev?: number; sudden?: boolean; chronic?: boolean }
const LOCS: [RegExp, string][] = [
	[/kanan bawah|McBurney|fossa iliaka kanan|regio iliaka kanan/i, "perut kanan bawah"], [/kiri bawah|fossa iliaka kiri/i, "perut kiri bawah"],
	[/periumbilikal|sekitar (?:pusar|umbilikus)/i, "sekitar pusar"], [/epigastri|ulu hati/i, "ulu hati"], [/kanan atas|hipokondri(?:um)? kanan/i, "perut kanan atas"],
	[/kiri atas|hipokondri(?:um)? kiri/i, "perut kiri atas"], [/suprapubik|perut bawah|hipogastri/i, "perut bagian bawah"], [/seluruh (?:lapang )?perut|difus/i, "seluruh perut"],
	[/(?:costo|kosto)vertebra|pinggang|flank/i, "pinggang belakang"], [/retrosternal|substernal|dada kiri|di dada|nyeri dada/i, "dada"], [/oksipital|tengkuk/i, "kepala belakang sampai tengkuk"],
	[/retroorbit|belakang (?:bola )?mata/i, "belakang mata"], [/frontal|dahi/i, "dahi"], [/temporal|pelipis/i, "pelipis"], [/unilateral|sebelah|hemikrania/i, "sebelah kepala"],
	[/seluruh kepala|holokranial|difus kepala/i, "seluruh kepala"], [/tenggorok|menelan|faring/i, "tenggorokan"], [/telinga/i, "telinga"],
	[/punggung bawah|lumbal|pinggang bawah|low back/i, "punggung bawah"], [/lutut/i, "lutut"], [/pergelangan kaki|ankle/i, "pergelangan kaki"],
	[/ibu jari kaki|MTP-?1|metatarsofalangeal/i, "jempol kaki"], [/sendi-sendi kecil|sendi kecil tangan|MCP|PIP/i, "sendi-sendi kecil tangan"], [/bahu/i, "bahu"],
	[/pergelangan tangan/i, "pergelangan tangan"], [/tumit/i, "tumit"], [/betis/i, "betis"], [/anus|dubur|perianal/i, "dubur"], [/skrotum|buah zakar|testis/i, "buah zakar"],
	[/lipat paha|inguinal/i, "lipat paha"], [/gigi|rahang/i, "gigi dan rahang"], [/(?:supra)?orbita/i, "sekitar mata"], [/mata/i, "mata"], [/wajah|pipi/i, "wajah"], [/payudara/i, "payudara"],
	[/siku/i, "siku"], [/leher/i, "leher"], [/bokong|gluteal/i, "bokong"], [/pangkal jari|jari/i, "jari tangan"], [/kuku/i, "kuku"], [/lidah/i, "lidah"], [/puting/i, "puting"], [/tumit|plantar/i, "tumit"],
];
/** Penerjemah keluhan utama buku → kalimat pasien (untuk penyakit yang gejalanya tidak terpetakan ontologi). */
const LAY_CC: [RegExp, string][] = [
	[/\bunilateral\b/gi, "sebelah"], [/\bbilateral\b/gi, "di kedua sisi"], [/supraorbita/gi, "atas mata"], [/\borbita\b/gi, "sekitar mata"], [/\btemporal\b/gi, "pelipis"],
	[/oksipital/gi, "kepala belakang"], [/\blateral\b/gi, "sisi luar"], [/\bmedial\b/gi, "sisi dalam"], [/\bplantar\b/gi, "telapak"], [/\bBAB\b/g, "BAB"], [/\bBB\b/g, "berat badan"],
	[/\bnyeri\b/gi, "sakit"], [/\bdapat\b/gi, "bisa"], [/\bmemburuk\b/gi, "makin parah"], [/\bterutama\b/gi, "apalagi"], [/\s*—.*$/, ""], [/…$/, ""],
];
function layCc(cc: string): string {
	let t = cc.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
	t = t.split(/,(?![^()]*\))/).filter((x, i) => i === 0 || !/tersering|pada (?:anak|dewasa|bayi|lansia)|umumnya|biasanya/i.test(x)).join(",");
	t = t.replace(/\s+pada pasien[^,.;]*/gi, "");
	for (const [re, to] of LAY_CC) t = t.replace(re, to);
	return t.replace(/\s+,/g, ",").replace(/[.;]+$/, "").trim();
}
const CHRS: [RegExp, string][] = [
	[/ditusuk|tajam|menusuk/i, "seperti ditusuk-tusuk"], [/terbakar|panas|heartburn|perih/i, "perih seperti terbakar"], [/kolik|melilit|hilang timbul|mulas/i, "melilit, datang-pergi"],
	[/diremas|ditekan|tertindih|rasa berat|diikat|seperti diikat|tension/i, "seperti ditekan atau diikat"], [/berdenyut|pulsatil/i, "berdenyut-denyut"],
	[/tumpul|pegal/i, "pegal, tumpul"], [/kram/i, "seperti kram"], [/tersetrum|listrik|neuropati/i, "seperti kesetrum"], [/terbelah|hebat|terburuk|thunderclap/i, "hebat sekali, belum pernah sesakit ini"],
];
function durOf(s: string): { lay?: string; sudden?: boolean; chronic?: boolean } {
	const t = s.toLowerCase();
	const sudden = /mendadak|tiba-tiba|hiperakut|dalam hitungan (?:menit|detik)|thunderclap/.test(t) || undefined;
	let m = t.match(/(?:≥|>|lebih dari)\s*(\d+)\s*(hari|minggu|bulan|tahun)/);
	if (m) return { lay: `sudah lebih dari ${m[1]} ${m[2]}`, chronic: m[2] !== "hari", sudden };
	m = t.match(/(\d+)\s*[–-]\s*(\d+)\s*(jam|hari|minggu|bulan)/);
	if (m) return { lay: `sudah ${m[1]}–${m[2]} ${m[3]}`, chronic: m[3] === "minggu" || m[3] === "bulan", sudden };
	m = t.match(/(?:sejak|selama|sudah)?\s*(\d+)\s*(jam|hari|minggu|bulan|tahun)\b/);
	if (m) return { lay: `${m[1]} ${m[2]}`, chronic: (m[2] === "minggu" && +m[1] >= 2) || m[2] === "bulan" || m[2] === "tahun", sudden };
	m = t.match(/(?:sejak|sudah|selama)\s+(\d+)\s*menit|(\d+)\s*menit\s+(?:yang lalu|tidak berhenti|terakhir|setelah)/);
	if (m) return { lay: `${m[1] ?? m[2]} menit`, sudden: true };
	m = t.match(/sejak\s+(tadi malam|semalam|kemarin(?: (?:pagi|siang|sore|malam))?|tadi pagi|tadi siang|tadi sore|pagi ini|subuh)/);
	if (m) return { lay: m[1], sudden };
	if (sudden) return { lay: "mendadak", sudden: true };
	if (/kronik|kronis|menahun|bertahun|berbulan/.test(t)) return { lay: "sudah berbulan-bulan", chronic: true };
	if (/berminggu|beberapa minggu/.test(t)) return { lay: "sudah beberapa minggu", chronic: true };
	if (/akut/.test(t)) return { lay: "beberapa hari ini", sudden: false };
	return {};
}
function modOf(s: string): Mod {
	const m: Mod = {};
	const d = durOf(s); m.dur = d.lay; m.sudden = d.sudden; m.chronic = d.chronic;
	for (const [re, to] of LOCS) if (re.test(s)) { m.loc = to; break; }
	for (const [re, to] of CHRS) if (re.test(s)) { m.chr = to; break; }
	const r = s.match(/menjalar ke ([^,.;)]+)/i); if (r) { const x = lay(r[1]); if (!JARGON.test(x) && x.length < 40) m.rad = x; }
	if (/malam|nokturnal/i.test(s)) m.when = "malam hari"; else if (/pagi/i.test(s)) m.when = "pagi hari"; else if (/setelah makan|postprandial/i.test(s)) m.when = "setelah makan"; else if (/saat makan|lapar|perut kosong/i.test(s)) m.when = "saat perut kosong"; else if (/aktivitas|exertion|kerja fisik/i.test(s)) m.when = "saat beraktivitas";
	const a = s.match(/(?:diperberat|memberat|bertambah|memburuk)\s+(?:oleh|dengan|saat|bila|jika|ketika)?\s*([^,.;)]+)/i); if (a) { const x = lay(a[1]); if (!JARGON.test(x) && x.length < 45) m.aggr = x; }
	const b = s.match(/(?:membaik|berkurang|reda|hilang|mereda)\s+(?:dengan|saat|bila|jika|setelah|ketika)\s*([^,.;)]+)/i); if (b) { const x = lay(b[1]); if (!JARGON.test(x) && x.length < 45) m.rel = x; }
	if (/hebat|berat|sangat|tidak tertahankan|terburuk/i.test(s)) m.sev = 8; else if (/ringan|samar/i.test(s)) m.sev = 3;
	return m;
}

/* ------------------------------------------------------------------ ontologi gejala (ROS) */
interface Ctx { pt: HxPt; R: () => number; o: HxOpts; mod: Mod; cl: string; full: string }
type Ans = (c: Ctx) => string;
interface Sym { re: RegExp; not?: RegExp; pos: Ans; neg: string[]; negKid?: string[]; dz?: RegExp }
const pick = <T>(R: () => number, xs: T[]): T => xs[Math.floor(R() * xs.length) % xs.length];
const durTxt = (c: Ctx, def = "") => (c.mod.dur ? `, ${c.mod.dur}` : def);
const S: Record<string, Sym> = {
	ros_demam: {
		re: /demam|febris|panas badan|subfebris|hiperpireksia|suhu tinggi/i, not: /tanpa demam|afebris|tidak demam/i,
		pos: (c) => {
			const t = c.cl;
			if (/subfebris|tidak tinggi|ringan/i.test(t)) return pick(c.R, [`Badan hangat-hangat saja, Dok, tidak terlalu tinggi${/malam|sore/i.test(t) ? ", biasanya sore sampai malam" : ""}.`, `Badan sumer-sumer, Dok${durTxt(c)}, paling terasa malam hari.`]);
			const hi = /tinggi|≥ ?39|> ?39|hiperpireksia|mendadak/i.test(t);
			const pat = /pelana|naik turun|intermiten|remiten|sore|malam/i.test(t) ? " Naik-turun, biasanya sore dan malam lebih tinggi." : /terus|kontinu/i.test(t) ? " Panasnya terus-menerus." : "";
			const chill = /menggigil|rigor/i.test(t) ? " Kadang sampai menggigil." : "";
			const sud = /mendadak|tiba-tiba/i.test(t);
			const dur = c.mod.dur && c.mod.dur !== "mendadak" ? (/^\d/.test(c.mod.dur) ? `, sudah ${c.mod.dur}` : /^(?:sudah|beberapa)/.test(c.mod.dur) ? `, ${c.mod.dur}` : `, sejak ${c.mod.dur}`) : "";
			return `Iya, Dok, ${c.pt.child ? "badannya" : "badan saya"} panas${hi ? (sud ? ", langsung tinggi mendadak" : ", tinggi sekali") : sud ? ", mulainya mendadak" : ""}${dur}.${pat}${chill}`;
		},
		neg: ["Tidak demam, Dok.", "Badan tidak panas, Dok.", "Tidak, suhunya biasa saja."], negKid: ["Tidak demam, Dok, sudah saya cek pakai tangan.", "Badannya tidak panas, Dok."],
	},
	ros_menggigil: { re: /menggigil|rigor|kedinginan/i, pos: (c) => pick(c.R, ["Iya, Dok, sampai gemetar kedinginan padahal badan panas.", "Pernah, Dok, menggigil lalu keringatan."]), neg: ["Tidak sampai menggigil, Dok.", "Tidak pernah menggigil."] },
	ros_keringat: { re: /keringat malam|berkeringat (?:di )?malam/i, pos: () => "Iya, Dok, sering keringat malam sampai bajunya basah.", neg: ["Tidak, Dok.", "Tidak ada keringat malam."] },
	ros_lemas: { re: /lemas|lemah badan|malaise|mudah lelah|lelah|letargi|fatig/i, not: /kelemahan (?:sesisi|anggota|otot|tungkai|lengan)/i, pos: (c) => (c.pt.child ? pick(c.R, ["Iya, Dok, anaknya jadi lemas, maunya tiduran terus.", "Lesu, Dok, tidak mau main seperti biasa."]) : pick(c.R, ["Iya, Dok, badan lemas sekali, gampang capek.", "Lemas, Dok, rasanya tidak bertenaga."])), neg: ["Tidak terlalu lemas, Dok.", "Masih kuat beraktivitas, Dok."] },
	ros_bbturun: { re: /(?:berat badan|BB) (?:turun|menurun)|penurunan berat badan|kaheksia|kurus|tidak naik/i, pos: (c) => (c.pt.child ? "Iya, Dok, timbangan di posyandu tidak naik-naik, malah turun." : pick(c.R, ["Iya, Dok, berat badan turun, celana jadi longgar.", "Turun kira-kira 5 kilo dalam beberapa bulan, Dok, padahal tidak diet."])), neg: ["Berat badan tetap, Dok.", "Tidak turun, Dok."] },
	ros_nafsu: { re: /nafsu makan (?:turun|menurun|berkurang)|anoreksia|tidak mau makan|sulit makan|malas makan/i, pos: (c) => (c.pt.child ? "Susah makan, Dok, cuma mau minum sedikit." : "Nafsu makan turun, Dok, makan sedikit saja sudah tidak mau."), neg: ["Nafsu makan masih baik, Dok.", "Makan seperti biasa, Dok."] },
	ros_bengkak: { re: /edema|bengkak (?:di )?(?:wajah|kelopak|seluruh|anasarka|tungkai|kaki)|sembab|anasarka|asites/i, pos: (c) => (/wajah|kelopak|periorbita/i.test(c.cl) ? "Iya, Dok, wajah sembab, apalagi pagi hari saat bangun tidur." : /asites|perut/i.test(c.cl) ? "Perut makin membesar, Dok, seperti berisi air." : "Kaki bengkak, Dok, kalau ditekan meninggalkan cekungan."), neg: ["Tidak ada bengkak, Dok."] },
	ros_nyerikepala: {
		re: /nyeri kepala|sakit kepala|sefalgia|sefalg|migren|pusing(?! berputar)|nyeri retro-?orbita/i,
		pos: (c) => { const loc = c.mod.loc && /kepala|mata|dahi|pelipis|tengkuk/.test(c.mod.loc) ? ` di ${c.mod.loc}` : ""; const chr = c.mod.chr ? `, rasanya ${c.mod.chr}` : ""; return `Iya, Dok, kepala sakit${loc}${chr}${c.mod.when ? `, terutama ${c.mod.when}` : ""}.`; },
		neg: ["Tidak sakit kepala, Dok.", "Kepala tidak sakit."],
	},
	ros_vertigo: { re: /vertigo|pusing berputar|sekitar berputar|ruangan berputar|tidak stabil|goyang/i, pos: (c) => `Iya, Dok, rasanya sekeliling berputar${/posisi|menoleh|berbaring|bangun/i.test(c.cl) ? ", apalagi kalau menoleh atau bangun dari tidur" : ""}, sampai mual.`, neg: ["Tidak berputar, Dok.", "Tidak ada pusing berputar."] },
	ros_pingsan: { re: /sinkop|pingsan|kehilangan kesadaran sesaat/i, pos: () => "Iya, Dok, sempat pingsan sebentar lalu sadar lagi.", neg: ["Tidak pernah pingsan.", "Tidak, Dok."] },
	ros_kejang: { re: /kejang|konvulsi|bangkitan/i, not: /tanpa kejang/i, pos: (c) => (c.pt.child ? `Iya, Dok, tadi ${/demam/i.test(c.cl) ? "waktu panas tinggi " : ""}kejang seluruh badan, matanya mendelik, kira-kira ${/fokal|sebagian/i.test(c.cl) ? "beberapa menit, hanya sebelah badan" : "kurang dari 5 menit"}, habis itu tertidur.` : "Iya, Dok, kejang seluruh badan, kata keluarga mulutnya berbusa, lalu bingung sesudahnya."), neg: ["Tidak pernah kejang.", "Tidak ada kejang, Dok."] },
	ros_lemahsesisi: { re: /hemiparesis|hemiplegia|lemah (?:sesisi|separuh)|kelemahan (?:anggota|sesisi|tungkai|lengan)|lumpuh|paresis|plegia|mulut mencong|wajah mencong|lemah anggota gerak/i, pos: (c) => (/wajah|mencong|perifer|bell/i.test(c.cl) && !/hemi/i.test(c.cl) ? "Iya, Dok, wajah sebelah mencong, mata tidak bisa menutup rapat." : /tungkai|kedua kaki|paraparesis/i.test(c.cl) ? "Kedua kaki terasa lemah, Dok, sulit untuk berjalan." : "Iya, Dok, tangan dan kaki sebelah kanan tiba-tiba lemah, tidak kuat diangkat."), neg: ["Tidak ada yang lemah, Dok.", "Tangan dan kaki kuat seperti biasa."] },
	ros_pelo: { re: /pelo|disartria|afasia|sulit bicara|bicara tidak jelas/i, pos: () => "Iya, Dok, bicaranya jadi pelo, kata keluarga tidak jelas.", neg: ["Bicara biasa saja, Dok."] },
	ros_kesemutan: { re: /kesemutan|baal|parestesi|mati rasa|kebas|hipestesi|tebal-tebal/i, pos: (c) => `Iya, Dok, kesemutan dan terasa tebal${c.mod.loc ? ` di ${c.mod.loc}` : /tangan|jari/i.test(c.cl) ? " di jari-jari tangan" : /kaki|tungkai|telapak/i.test(c.cl) ? " di kedua telapak kaki" : ""}${/malam/i.test(c.cl) ? ", sering terbangun malam karenanya" : ""}.`, neg: ["Tidak ada kesemutan.", "Tidak ada baal, Dok."] },
	ros_kesadaran: { re: /penurunan kesadaran|kesadaran menurun|somnolen|sopor|koma|delirium|bingung|disorientasi|letargi|tidak responsif|tidak sadar/i, pos: () => "Iya, Dok, sejak tadi sulit dibangunkan dan bicaranya ngelantur.", neg: ["Sadar penuh, Dok, nyambung diajak bicara.", "Tidak, Dok, tidak bingung."] },
	ros_kakukuduk: { re: /kaku kuduk|leher kaku|tengkuk kaku|meningismus/i, pos: () => "Iya, Dok, leher kaku, sakit kalau ditekuk ke depan.", neg: ["Leher tidak kaku, Dok."] },
	ros_kabur: { re: /penglihatan (?:kabur|buram|menurun|turun)|visus turun|pandangan (?:kabur|buram)|buta|gelap mendadak|kabur/i, not: /tidak kabur/i, pos: (c) => (/mendadak|tiba-tiba/i.test(c.cl) ? "Iya, Dok, penglihatan tiba-tiba gelap atau kabur." : /perlahan|bertahap|berasap|berkabut/i.test(c.cl) ? "Penglihatan makin lama makin buram, Dok, seperti tertutup kabut." : "Iya, Dok, penglihatan jadi kabur."), neg: ["Penglihatan baik-baik saja, Dok."] },
	ros_matamerah: { re: /mata merah|injeksi (?:konjungtiva|silier)|hiperemi(?:s|a) konjungtiva|konjungtiva merah/i, pos: () => "Iya, Dok, matanya merah.", neg: ["Matanya tidak merah, Dok."] },
	ros_nyerimata: { re: /nyeri mata|mata nyeri|fotofobia|silau|mengganjal|sensasi benda asing|berpasir/i, pos: (c) => (/mengganjal|berpasir|benda asing/i.test(c.cl) ? "Mata terasa mengganjal seperti ada pasir, Dok." : "Iya, Dok, matanya nyeri dan silau kalau melihat cahaya."), neg: ["Tidak nyeri, tidak silau, Dok."] },
	ros_belek: { re: /sekret (?:mata|mukopurulen|purulen)|belek|berair|lakrimasi|epifora/i, pos: (c) => (/purulen|kental|lengket|kuning/i.test(c.cl) ? "Keluar belek kental kekuningan, Dok, pagi-pagi matanya lengket." : "Matanya berair terus, Dok."), neg: ["Tidak berair, tidak ada belek."] },
	ros_ganda: { re: /diplopia|penglihatan ganda|melihat dobel/i, pos: () => "Iya, Dok, kalau melihat jadi dobel.", neg: ["Tidak ganda, Dok."] },
	ros_nyeritelinga: { re: /otalgia|nyeri telinga|sakit telinga|telinga (?:terasa )?penuh|telinga sakit|menarik-narik telinga/i, pos: (c) => (c.pt.child ? "Iya, Dok, anaknya rewel sambil memegangi telinganya." : "Iya, Dok, telinga sakit, rasanya penuh."), neg: ["Telinga tidak sakit, Dok."] },
	ros_cairantelinga: { re: /otore|cairan (?:dari )?telinga|telinga berair|nanah (?:dari )?telinga|congek/i, pos: () => "Iya, Dok, keluar cairan kekuningan dari telinga, agak bau.", neg: ["Tidak ada cairan keluar dari telinga."] },
	ros_dengar: { re: /pendengaran (?:menurun|berkurang)|tuli|tinitus|berdenging|hipakusis/i, pos: (c) => (/berdenging|tinitus/i.test(c.cl) ? "Iya, Dok, telinga berdenging dan pendengaran berkurang." : "Pendengaran berkurang, Dok, harus bicara keras."), neg: ["Pendengaran baik, Dok."] },
	ros_pilek: { re: /pilek|rinore|hidung (?:tersumbat|buntu|mampet)|bersin|ingus|kongesti nasal|sekret hidung|obstruksi hidung/i, pos: (c) => (/kental|kuning|hijau|purulen/i.test(c.cl) ? "Iya, Dok, pilek ingusnya kental kekuningan, hidung tersumbat." : /bersin/i.test(c.cl) ? "Iya, Dok, bersin-bersin terus, ingusnya encer, apalagi pagi atau kena debu." : "Iya, Dok, pilek dan hidung tersumbat."), neg: ["Tidak pilek, Dok.", "Hidung lega, Dok, tidak pilek."] },
	ros_mimisan: { re: /epistaksis|mimisan|perdarahan hidung/i, pos: () => "Iya, Dok, sempat mimisan.", neg: ["Tidak pernah mimisan."] },
	ros_nyerimenelan: { re: /nyeri menelan|odinofagia|nyeri tenggorok|sakit tenggorok|tenggorokan sakit/i, pos: () => "Iya, Dok, tenggorokan sakit sekali, apalagi saat menelan.", neg: ["Tenggorokan tidak sakit, Dok.", "Menelan tidak sakit."] },
	ros_serak: { re: /serak|disfonia|afonia|suara (?:hilang|parau)/i, pos: () => "Iya, Dok, suara jadi serak.", neg: ["Suara biasa, tidak serak."] },
	ros_benjolanleher: { re: /benjolan (?:di )?leher|massa leher|pembesaran KGB (?:leher|servikal)|limfadenopati servikal|KGB leher/i, pos: () => "Ada benjolan di leher, Dok, sebesar kelereng.", neg: ["Tidak ada benjolan di leher."] },
	ros_batuk: {
		re: /batuk/i, not: /batuk efektif/i,
		pos: (c) => { const t = c.cl; const lama = /≥ ?2 minggu|> ?2 minggu|lebih dari 2 minggu|kronik|berminggu|lama/i.test(t) ? " sudah lebih dari dua minggu" : c.mod.dur ? ` ${c.mod.dur}` : ""; const ty = /rejan|paroksismal|whoop/i.test(t) ? ", batuknya beruntun sampai muka merah dan ada bunyi tarikan napas panjang" : /kering|non-?produktif/i.test(t) ? ", batuk kering" : /dahak|produktif|sputum/i.test(t) ? ", berdahak" : ""; return `Iya, Dok, batuk${lama}${ty}${/malam/i.test(t) ? ", paling sering malam hari" : ""}.`; },
		neg: ["Tidak batuk, Dok.", "Tidak ada batuk."],
	},
	ros_dahak: { re: /dahak|sputum|batuk produktif/i, not: /non-?produktif|\bkering\b/i, pos: (c) => (/darah|hemopt/i.test(c.cl) ? "Dahaknya kadang bercampur darah, Dok." : /berbusa|merah muda/i.test(c.cl) ? "Dahaknya berbusa kemerahan, Dok." : /kuning|hijau|purulen|kental/i.test(c.cl) ? "Dahaknya kental kuning kehijauan, Dok." : "Dahaknya putih, Dok."), neg: ["Batuknya kering, tidak berdahak.", "Tidak ada dahak, Dok."] },
	ros_batukdarah: { re: /hemoptisis|batuk darah|batuk berdarah|dahak berdarah/i, pos: () => "Iya, Dok, pernah batuk keluar darah sedikit.", neg: ["Tidak pernah batuk darah, Dok."] },
	ros_sesak: {
		re: /sesak|dispnea|napas (?:cepat|pendek|berat)|takipnea|kesulitan bernapas|sulit bernapas|gawat napas|napas cuping/i,
		pos: (c) => { const t = c.cl; if (c.pt.infant) return "Iya, Dok, napasnya cepat, sampai dada bawah tertarik ke dalam."; if (/mengi|wheez/i.test(t)) return "Iya, Dok, sesak dan napasnya berbunyi, apalagi malam atau kena udara dingin."; if (/mendadak|tiba-tiba/i.test(t)) return "Iya, Dok, tiba-tiba sesak sekali."; if (/aktivitas|exertion|beraktivitas/i.test(t)) return "Iya, Dok, sesak kalau jalan agak jauh atau naik tangga, istirahat membaik."; return "Iya, Dok, terasa sesak napas."; },
		neg: ["Tidak sesak, Dok.", "Napas lega, Dok."],
	},
	ros_mengi: { re: /mengi|wheez|napas berbunyi|ngik/i, pos: () => "Iya, Dok, napasnya bunyi ngik-ngik.", neg: ["Tidak ada bunyi ngik-ngik."] },
	ros_nyeridadanapas: { re: /nyeri dada pleuritik|nyeri saat (?:bernapas|menarik napas|inspirasi)|pleuritik/i, pos: () => "Iya, Dok, dada sakit kalau tarik napas dalam atau batuk.", neg: ["Tidak, Dok, tarik napas tidak sakit."] },
	ros_nyeridada: {
		re: /nyeri dada|sakit dada|angina|rasa berat (?:di )?dada|dada (?:terasa )?(?:berat|tertekan|diremas)|retrosternal/i, not: /pleuritik/i,
		pos: (c) => `Iya, Dok, dada ${/diremas|ditekan|tertindih|berat|angina|retrosternal/i.test(c.cl) ? "terasa berat seperti ditindih" : "terasa sakit"}${/menjalar|lengan|rahang|punggung/i.test(c.cl) ? ", menjalar ke lengan kiri dan rahang" : ""}${/keringat dingin/i.test(c.cl) ? ", sampai keringat dingin" : ""}${/> ?20 menit|lebih dari 20|tidak hilang dengan istirahat/i.test(c.cl) ? ", lebih dari setengah jam tidak hilang walau istirahat" : /aktivitas|exertion/i.test(c.cl) ? ", muncul saat aktivitas dan hilang setelah istirahat" : ""}.`,
		neg: ["Tidak ada nyeri dada, Dok.", "Dada tidak sakit."],
	},
	ros_berdebar: { re: /berdebar|palpitasi|deg-degan|jantung (?:berdetak )?cepat/i, pos: () => "Iya, Dok, jantung berdebar-debar, kadang tidak teratur.", neg: ["Tidak berdebar, Dok."] },
	ros_ortopnea: { re: /ortopnea|PND|paroxysmal nocturnal|sesak (?:saat|bila|jika) berbaring|tidur dengan (?:2|dua|tiga|beberapa) bantal|terbangun malam karena sesak/i, pos: () => "Iya, Dok, sekarang harus tidur pakai tiga bantal, kalau datar sesak; kadang terbangun malam karena sesak.", neg: ["Tidur datar tidak sesak, Dok."] },
	ros_bengkakkaki: { re: /edema (?:tungkai|kaki|pretibial|perifer|ekstremitas)|bengkak (?:di )?(?:kedua )?(?:tungkai|kaki)|kaki bengkak/i, pos: () => "Iya, Dok, kedua kaki bengkak, apalagi sore hari.", neg: ["Kaki tidak bengkak, Dok."] },
	ros_klaudikasio: { re: /klaudikasio|nyeri betis saat berjalan/i, pos: () => "Iya, Dok, betis sakit kalau jalan, harus berhenti dulu baru bisa lanjut.", neg: ["Tidak, Dok, jalan jauh tidak masalah."] },
	ros_mual: { re: /mual|nausea|eneg/i, pos: (c) => pick(c.R, ["Iya, Dok, rasanya mual.", "Iya, Dok, perut eneg, mual."]), neg: ["Tidak mual, Dok."] },
	ros_muntah: {
		re: /muntah|vomit|emesis|hematemesis/i,
		pos: (c) => (/hematemesis|muntah darah|kopi/i.test(c.cl) ? "Iya, Dok, muntah berwarna kehitaman seperti ampas kopi." : /proyektil|menyemprot/i.test(c.cl) ? "Muntahnya menyemprot, Dok." : /persisten|terus|berulang|tiap/i.test(c.cl) ? "Iya, Dok, muntah terus, setiap makan atau minum keluar lagi." : pick(c.R, ["Iya, Dok, muntah 2–3 kali, isinya makanan.", "Muntah beberapa kali, Dok, isinya apa yang dimakan."])),
		neg: ["Tidak muntah, Dok.", "Tidak ada muntah."],
	},
	ros_nyeriperut: {
		re: /nyeri (?:perut|abdomen|epigastri|ulu hati|kolik|suprapubik|periumbilikal|kanan bawah|kanan atas)|sakit perut|kolik|mulas|kram perut/i,
		pos: (c) => { const loc = c.mod.loc && /perut|pusar|ulu hati/.test(c.mod.loc) ? c.mod.loc : "perut"; const move = /berpindah|pindah/i.test(c.cl) ? ", awalnya di sekitar pusar lalu pindah ke kanan bawah" : ""; return `Iya, Dok, sakit di ${loc}${move}${c.mod.chr ? `, ${c.mod.chr}` : ""}.`; },
		neg: ["Perut tidak sakit, Dok.", "Tidak ada sakit perut."],
	},
	ros_ulurhati: { re: /dispepsia|heartburn|rasa terbakar di (?:dada|ulu hati)|regurgitasi|perih (?:di )?ulu hati|nyeri ulu hati|asam naik|refluks/i, pos: (c) => (/heartburn|terbakar|regurgitasi|asam/i.test(c.cl) ? "Iya, Dok, dada panas seperti terbakar, sering ada rasa asam naik ke mulut, apalagi habis makan lalu berbaring." : "Iya, Dok, ulu hati perih, apalagi kalau telat makan."), neg: ["Ulu hati tidak perih, Dok."] },
	ros_kembung: { re: /kembung|begah|distensi|cepat kenyang|perut membesar/i, pos: () => "Iya, Dok, perut terasa kembung dan cepat kenyang.", neg: ["Tidak kembung, Dok."] },
	ros_diare: {
		re: /diare|BAB cair|mencret|disentri|tinja cair|buang air besar cair/i,
		pos: (c) => { const n = /disentri|lendir|darah/i.test(c.cl) ? "bercampur lendir dan darah, sering mulas ingin BAB lagi" : /seperti air cucian beras|cucian beras/i.test(c.cl) ? "cair seperti air cucian beras, banyak sekali" : /berlemak|berminyak|berbau busuk/i.test(c.cl) ? "lembek berminyak dan bau sekali" : "cair, tidak ada lendir atau darah"; return `Iya, Dok, ${c.pt.child ? "BAB-nya" : "BAB"} ${pick(c.R, ["5–6 kali", "6 kali", "lebih dari 5 kali"])} sehari, ${n}.`; },
		neg: ["BAB normal, Dok.", "Tidak mencret, BAB biasa."],
	},
	ros_sembelit: { re: /konstipasi|sembelit|sulit BAB|jarang BAB|obstipasi|tidak bisa BAB|tidak bisa buang angin/i, pos: (c) => (/buang angin|flatus|obstipasi/i.test(c.cl) ? "Sudah dua hari tidak bisa BAB dan tidak bisa kentut, Dok." : "Iya, Dok, BAB keras dan jarang, kadang 3–4 hari sekali."), neg: ["BAB lancar, Dok."] },
	ros_babdarah: { re: /melena|hematokezia|BAB (?:berdarah|hitam|darah)|darah segar (?:saat|setelah|per) (?:BAB|anus)|feses hitam|tinja hitam|perdarahan per ?anal|perdarahan saluran cerna/i, pos: (c) => (/melena|hitam/i.test(c.cl) ? "Iya, Dok, BAB hitam lengket seperti aspal." : "Iya, Dok, ada darah merah segar menetes setelah BAB."), neg: ["Tidak pernah BAB berdarah atau hitam."] },
	ros_kuning: { re: /ikter|(?:kulit|mata|sklera|badan|tubuh|wajah)(?: \w+)? (?:tampak |menjadi |jadi |berwarna )?kuning|kuning (?:pada|di) (?:kulit|mata|sklera|badan)|jaundice|urin (?:seperti )?teh|air kencing seperti teh|BAK seperti teh/i, not: /sklera tidak ikterik|tidak ikterik/i, pos: () => "Iya, Dok, mata dan kulit tampak kuning, kencing seperti teh pekat.", neg: ["Tidak kuning, Dok.", "Mata tidak kuning."] },
	ros_sulittelan: { re: /disfagia|sulit menelan|makanan (?:terasa )?tersangkut/i, pos: () => "Iya, Dok, makanan terasa tersangkut di kerongkongan.", neg: ["Menelan lancar, Dok."] },
	ros_nyeribak: { re: /disuria|nyeri (?:saat )?(?:berkemih|BAK|kencing)|anyang-anyangan|urgensi|panas saat (?:BAK|kencing)|stranguria/i, pos: () => "Iya, Dok, BAK terasa panas dan perih, anyang-anyangan, rasanya tidak tuntas.", neg: ["BAK tidak sakit, Dok."] },
	ros_seringbak: { re: /frekuensi|sering (?:berkemih|BAK|kencing)|poliuria|nokturia|polakisuria/i, pos: (c) => (/poliuria|banyak/i.test(c.cl) ? "Iya, Dok, kencingnya banyak dan sering, malam bisa 3–4 kali bangun." : "Iya, Dok, jadi sering ke kamar mandi, sedikit-sedikit."), neg: ["Frekuensi BAK biasa, Dok."] },
	ros_bakdarah: { re: /hematuria|kencing (?:berdarah|merah)|urin (?:merah|keruh|berdarah)|BAK (?:berdarah|merah)|kencing seperti air cucian daging|cola/i, pos: (c) => (/cucian daging|cola|teh/i.test(c.cl) ? "Iya, Dok, kencingnya merah kecokelatan seperti air cucian daging." : "Iya, Dok, kencingnya kemerahan."), neg: ["Warna kencing biasa, jernih."] },
	ros_baksedikit: { re: /oliguria|anuria|kencing (?:sedikit|berkurang)|produksi urin (?:menurun|berkurang)|diuresis (?:turun|menurun)/i, pos: () => "Iya, Dok, kencingnya sedikit sekali sejak kemarin.", neg: ["Jumlah kencing biasa, Dok."] },
	ros_nyeripinggang: { re: /nyeri (?:pinggang|kostovertebra|flank)|nyeri ketok CVA|kolik renal|nyeri (?:di )?pinggang|sakit pinggang/i, pos: (c) => (/kolik|hilang timbul|menjalar ke lipat paha/i.test(c.cl) ? "Iya, Dok, pinggang sakit sekali, melilit hilang-timbul, menjalar ke lipat paha." : "Iya, Dok, pinggang belakang terasa nyeri."), neg: ["Pinggang tidak sakit, Dok."] },
	ros_pancaran: { re: /pancaran (?:lemah|melemah)|hesitansi|mengedan saat berkemih|tidak tuntas|retensi|LUTS|tetesan/i, pos: () => "Iya, Dok, harus menunggu lama baru keluar, pancarannya lemah dan terasa tidak tuntas.", neg: ["Pancaran kencing lancar, Dok."] },
	ros_keputihan: { re: /keputihan|duh tubuh vagina|sekret vagina|flour albus|leukore/i, pos: (c) => (/berbusa|kehijauan/i.test(c.cl) ? "Iya, Dok, keputihan kehijauan berbusa, gatal, baunya amis." : /keju|gumpalan|cottage/i.test(c.cl) ? "Iya, Dok, keputihan putih menggumpal seperti susu basi, gatal sekali." : /amis|ikan/i.test(c.cl) ? "Iya, Dok, keputihan keabu-abuan, baunya amis seperti ikan." : "Iya, Dok, keputihan, agak gatal."), neg: ["Tidak ada keputihan yang mengganggu, Dok."] },
	ros_perdarahanvag: { re: /perdarahan (?:per ?vaginam|pervaginam|dari jalan lahir|uterus abnormal)|flek|spotting|metroragia|menoragia|perdarahan pascasanggama|perdarahan hebat/i, pos: (c) => (/hamil|kehamilan|gestasi/i.test(c.cl) ? "Iya, Dok, keluar darah dari jalan lahir padahal sedang hamil." : "Iya, Dok, keluar darah dari jalan lahir di luar jadwal haid."), neg: ["Tidak ada perdarahan di luar haid."] },
	ros_benjolanpayudara: { re: /benjolan (?:di )?payudara|massa payudara|nyeri payudara|puting (?:mengeluarkan|keluar)|payudara (?:bengkak|merah)/i, pos: (c) => (/merah|bengkak|menyusui|mastitis|abses/i.test(c.cl) ? "Iya, Dok, payudara kanan bengkak, merah, dan nyeri, sedang menyusui." : "Iya, Dok, ada benjolan di payudara, tidak sakit."), neg: ["Tidak ada benjolan di payudara."] },
	ros_duhuretra: { re: /duh tubuh uretra|sekret uretra|nanah (?:dari )?(?:penis|uretra|kemaluan)|kencing nanah|uretritis/i, pos: () => "Iya, Dok, keluar nanah dari ujung kemaluan, perih saat kencing.", neg: ["Tidak ada cairan keluar, Dok."] },
	ros_lukakemaluan: { re: /ulkus (?:genital|durum|mole)|luka (?:di )?(?:kemaluan|genital)|vesikel (?:genital|berkelompok)|kutil kelamin|kondiloma|lesi genital/i, pos: (c) => (/vesikel|lenting|herpes/i.test(c.cl) ? "Ada lenting-lenting kecil berkelompok di kemaluan, perih sekali, Dok." : /kutil|kondiloma|jengger/i.test(c.cl) ? "Ada benjolan seperti kutil di kemaluan, Dok." : "Ada luka di kemaluan, Dok, tidak terlalu sakit."), neg: ["Tidak ada luka di kemaluan."] },
	ros_skrotum: { re: /skrotum|testis|buah zakar|torsio|orkitis|hidrokel|epididim/i, pos: (c) => (/mendadak|tiba-tiba|torsio/i.test(c.cl) ? "Iya, Dok, buah zakar tiba-tiba sakit sekali dan bengkak." : "Buah zakar bengkak, Dok."), neg: ["Tidak ada keluhan di buah zakar."] },
	ros_ruam: {
		re: /ruam|bercak|makula|papul|eksantem|exanthem|kemerahan (?:kulit|di kulit)|lesi kulit|plak|eritema|bintil|lenting|vesikel|pustul|bula|urtika|biduran|bentol/i,
		pos: (c) => { const t = c.cl; if (/terowongan|kanalikuli|kunikulus|sela(?:-sela)? jari/i.test(t)) return "Iya, Dok, muncul bintil-bintil kecil kemerahan, banyak di sela-sela jari, pergelangan tangan, dan pinggang."; if (/vesikel|lenting/i.test(t) && /makula|papul|badan|wajah|sentripetal|tersebar|generalisata/i.test(t) && !/berkelompok|dermatom|satu sisi|unilateral/i.test(t)) return "Iya, Dok, muncul bintik merah yang cepat berubah jadi lenting berisi air, mulai dari badan lalu menyebar ke wajah."; if (/vesikel|lenting|bula/i.test(t)) return `Iya, Dok, muncul lenting-lenting berisi air${/berkelompok|dermatom|sesisi|pita/i.test(t) ? " berkelompok di satu sisi badan, perih panas" : /seluruh|menyebar|wajah|badan/i.test(t) ? ", mulai dari badan lalu menyebar" : ""}.`; if (/urtika|biduran|bentol/i.test(t)) return "Iya, Dok, bentol-bentol merah gatal, berpindah-pindah, hilang lalu muncul lagi."; if (/sisik|skuama/i.test(t)) return "Ada bercak merah bersisik, Dok."; if (/belakang telinga|wajah lalu|dari wajah/i.test(t)) return "Iya, Dok, ruam merah dimulai dari belakang telinga dan wajah, lalu turun ke badan."; if (/putih|hipopig|baal|mati rasa/i.test(t)) return "Ada bercak keputihan di kulit, Dok, tidak gatal, rasanya agak tebal."; if (/papul|bintil/i.test(t)) return "Iya, Dok, muncul bintil-bintil kecil kemerahan."; if (/pustul|nanah/i.test(t)) return "Iya, Dok, ada bintil-bintil bernanah."; return "Iya, Dok, ada bercak kemerahan di kulit."; },
		neg: ["Tidak ada ruam di kulit, Dok.", "Kulit tidak ada bercak."],
	},
	ros_gatal: { re: /gatal|pruritus|pruritik/i, not: /tidak gatal/i, pos: (c) => `Iya, Dok, gatal sekali${/malam|nokturn/i.test(c.cl) ? ", terutama malam hari sampai sulit tidur" : /berkeringat|panas/i.test(c.cl) ? ", apalagi saat berkeringat" : ""}${/serumah|keluarga|asrama|kelompok/i.test(c.cl) ? "; adik saya di rumah juga gatal-gatal" : ""}.`, neg: ["Tidak gatal, Dok."] },
	ros_bintikdarah: { re: /petekie|petekhie|purpura|ekimosis|bintik (?:merah|perdarahan)|uji tourniquet|lebam/i, pos: () => "Iya, Dok, muncul bintik-bintik merah di lengan dan kaki, tidak hilang waktu ditekan.", neg: ["Tidak ada bintik merah, Dok."] },
	ros_luka: { re: /ulkus|luka|borok|vulnus|ulserasi|gangren/i, not: /luka bakar|luka tusuk|luka tembak|perlukaan|luka (?:dengan|terbuka|robek)|fraktur/i, pos: (c) => (/kaki|tungkai|diabet/i.test(c.cl) ? "Iya, Dok, ada luka di telapak kaki, lama tidak sembuh, sekarang bau." : /trauma|robek|terbuka|lecet/i.test(c.full) ? "Iya, Dok, ada luka lecet dan robek." : "Iya, Dok, ada luka yang tidak kunjung sembuh."), neg: ["Tidak ada luka, Dok."] },
	ros_benjolankulit: { re: /benjolan|nodul|massa (?:subkutan|kulit)|kista|abses|bisul|furunkel|karbunkel/i, not: /benjolan (?:di )?(?:leher|payudara)/i, pos: (c) => (/abses|bisul|furunkel|karbunkel|nanah/i.test(c.cl) ? "Ada bisul merah bengkak, nyeri, ada nanahnya, Dok." : "Ada benjolan di bawah kulit, Dok, bisa digerakkan, tidak sakit."), neg: ["Tidak ada benjolan."] },
	ros_rambutkuku: { re: /rambut rontok|alopesia|kebotakan|kuku (?:rapuh|menebal|berubah|sendok|keruh)|onikomikosis|paronikia/i, pos: (c) => (/kuku/i.test(c.cl) ? "Kuku jadi tebal, rapuh, dan kekuningan, Dok." : "Rambut rontok berpetak-petak, Dok."), neg: ["Rambut dan kuku biasa saja."] },
	ros_nyerisendi: { re: /artralgia|nyeri sendi|sendi (?:nyeri|sakit)|poliartritis|monoartritis|oligoartritis|ngilu sendi/i, pos: (c) => `Iya, Dok, sendi ${c.mod.loc && /lutut|pergelangan|jempol|sendi|bahu|siku|jari|pinggul|tumit/.test(c.mod.loc) ? c.mod.loc.replace(/^sendi-sendi /, "") : /kecil|tangan/i.test(c.cl) ? "jari-jari tangan" : /lutut/i.test(c.cl) ? "lutut" : "di beberapa tempat"} terasa nyeri${/bergerak|beraktivitas|naik tangga/i.test(c.cl) ? ", apalagi untuk bergerak" : ""}.`, neg: ["Sendi tidak sakit, Dok."] },
	ros_bengkaksendi: { re: /artritis|sendi (?:bengkak|merah|hangat)|bengkak (?:dan )?(?:merah )?(?:pada )?sendi|efusi sendi|tofus|podagra/i, pos: (c) => (/podagra|ibu jari kaki|MTP/i.test(c.cl) ? "Iya, Dok, jempol kaki tiba-tiba bengkak, merah, panas, kena selimut saja sakit." : "Iya, Dok, sendinya bengkak dan terasa hangat."), neg: ["Tidak ada sendi yang bengkak."] },
	ros_kakupagi: { re: /kaku pagi|morning stiffness|kekakuan pagi/i, pos: (c) => (/> ?1 jam|lebih dari (?:satu|1) jam|≥ ?1 jam/i.test(c.cl) ? "Iya, Dok, kalau bangun pagi sendi kaku lebih dari satu jam baru bisa digerakkan." : "Iya, Dok, pagi hari kaku sebentar, setengah jam membaik."), neg: ["Tidak kaku waktu bangun pagi."] },
	ros_pegal: { re: /mialgia|nyeri otot|pegal|ngilu|nyeri (?:seluruh )?badan|nyeri betis/i, pos: (c) => (/betis/i.test(c.cl) ? "Iya, Dok, betis sakit sekali, sampai susah jalan." : "Iya, Dok, seluruh badan pegal-pegal, linu."), neg: ["Tidak pegal-pegal, Dok."] },
	ros_nyeripunggung: { re: /nyeri punggung|nyeri pinggang bawah|low back pain|nyeri (?:tulang )?belakang|nyeri lumbal|LBP|skiatika/i, pos: (c) => `Iya, Dok, punggung bawah sakit${/menjalar|skiatika|tungkai|kaki/i.test(c.cl) ? ", menjalar sampai ke betis seperti kesetrum" : ""}${/mengangkat|membungkuk/i.test(c.cl) ? ", mulai setelah mengangkat barang berat" : ""}.`, neg: ["Punggung tidak sakit, Dok."] },
	ros_trauma: { re: /trauma|jatuh|cedera|kecelakaan|terbentur|terkilir|benturan|tertimpa|luka (?:tusuk|bakar|tembak)|perlukaan|gigitan/i, pos: (c) => (/kecelakaan|lalu lintas|motor/i.test(c.cl) ? "Iya, Dok, tadi jatuh dari motor, terbentur aspal." : /gigitan|digigit/i.test(c.cl) ? "Iya, Dok, digigit." : /bakar|panas|air panas|api/i.test(c.cl) ? "Iya, Dok, kena air panas/api tadi." : /terkilir|olahraga/i.test(c.cl) ? "Iya, Dok, terkilir waktu main bola." : "Iya, Dok, sebelumnya jatuh dan terbentur."), neg: ["Tidak ada jatuh atau benturan, Dok.", "Tidak pernah cedera."] },
	ros_haus: { re: /polidipsi|polifagi|poliuria|sering haus|banyak minum|banyak makan|sering lapar/i, pos: () => "Iya, Dok, sering haus, sering lapar, kencing juga sering, padahal berat badan turun.", neg: ["Tidak, Dok, biasa saja."] },
	ros_gemetar: { re: /tremor|gemetar|intoleransi panas|tidak tahan panas|banyak berkeringat|keringat berlebih|hiperhidrosis/i, pos: () => "Iya, Dok, tangan sering gemetar, gampang keringatan, tidak tahan panas.", neg: ["Tidak gemetar, Dok."] },
	ros_dingin: { re: /intoleransi dingin|tidak tahan dingin|mudah kedinginan/i, pos: () => "Iya, Dok, gampang kedinginan, kulit kering, dan sering mengantuk.", neg: ["Tidak, Dok."] },
	ros_benjolantiroid: { re: /struma|goiter|benjolan (?:di )?leher depan|pembesaran tiroid|tiroid membesar/i, pos: () => "Iya, Dok, leher depan membesar, ikut bergerak waktu menelan.", neg: ["Tidak ada benjolan di leher depan."] },
	ros_pucat: { re: /pucat|anemi|konjungtiva anemis|lemah letih lesu|5L/i, pos: () => "Kata keluarga wajah dan bibir tampak pucat, Dok.", neg: ["Tidak pucat, kata keluarga.", "Tidak, Dok."] },
	ros_memar: { re: /mudah memar|perdarahan gusi|gusi berdarah|ekimosis|hematom spontan|perdarahan (?:mukosa|spontan)|hemartrosis/i, pos: () => "Iya, Dok, gampang memar dan gusi berdarah waktu sikat gigi.", neg: ["Tidak gampang memar, Dok."] },
	ros_kgb: { re: /limfadenopati|pembesaran (?:KGB|kelenjar getah bening)|kelenjar (?:membesar|bengkak)|bubo|KGB (?:membesar|teraba)/i, pos: () => "Ada benjolan-benjolan kecil di leher dan ketiak, Dok.", neg: ["Tidak ada benjolan kelenjar."] },
	ros_mood: { re: /mood|depresi|sedih|murung|anhedonia|kehilangan minat|putus asa|tidak berharga|menangis/i, pos: () => "Iya, Dok, sudah lebih dari dua minggu rasanya sedih terus, tidak semangat mengerjakan apa-apa.", neg: ["Suasana hati baik, Dok."] },
	ros_cemas: { re: /cemas|ansietas|khawatir berlebihan|panik|takut|gelisah|tegang/i, pos: (c) => (/panik|serangan/i.test(c.cl) ? "Iya, Dok, tiba-tiba jantung berdebar, sesak, takut mati, padahal tidak ada apa-apa; beberapa menit lalu reda." : "Iya, Dok, saya gampang cemas, khawatir terus memikirkan banyak hal."), neg: ["Tidak terlalu cemas, Dok."] },
	ros_tidur: { re: /insomnia|sulit tidur|gangguan tidur|terbangun dini|tidur berlebihan|hipersomnia|tidak bisa tidur/i, pos: (c) => (/berlebih|hipersomnia/i.test(c.cl) ? "Tidur terus, Dok, tapi bangun tetap lelah." : /nyeri|rewel|gatal|sesak|batuk|sakit/i.test(c.full) ? `Tidurnya terganggu, Dok, sering terbangun karena ${/gatal|pruritus/i.test(c.full) ? "gatal" : /sesak|batuk/i.test(c.full) ? "batuk dan sesak" : "sakitnya"}.` : "Susah tidur, Dok, sering terbangun jam 3 pagi lalu tidak bisa tidur lagi."), neg: ["Tidur nyenyak, Dok.", "Tidur cukup, Dok."] },
	ros_halusinasi: { dz: /jiwa|psik|skizo|delirium|demensia|bipolar|depresi|zat|alkohol|intoksikasi/i, re: /halusinasi|mendengar suara|bisikan|melihat bayangan/i, pos: () => "(Pasien melirik ke samping) …Ada suara yang sering mengomentari saya, Dok, padahal tidak ada orang.", neg: ["Tidak pernah, Dok."] },
	ros_curiga: { dz: /jiwa|psik|skizo|delirium|demensia|bipolar|zat|waham|paranoid/i, re: /waham|curiga|paranoid|merasa diikuti|merasa dikejar/i, pos: () => "Saya yakin tetangga mau mencelakai saya, Dok, makanya saya tidak berani keluar.", neg: ["Tidak, Dok."] },
	ros_bunuhdiri: { dz: /jiwa|psik|depresi|bipolar|skizo|bunuh diri|zat|alkohol|keracunan|intoksikasi/i, re: /bunuh diri|ide bunuh diri|menyakiti diri|melukai diri|mengakhiri hidup/i, pos: () => "(Diam sejenak) …Pernah terpikir, Dok, rasanya lebih baik tidak ada saja. Tapi belum pernah mencoba.", neg: ["Tidak pernah, Dok.", "Tidak sampai begitu, Dok."] },
	ros_zat: { dz: /jiwa|psik|zat|alkohol|intoksikasi|napza|opioid|delirium|keracunan/i, re: /penyalahgunaan|konsumsi alkohol|minum alkohol|alkoholisme|pengguna (?:narkoba|NAPZA|zat|opioid)|NAPZA|intoksikasi (?:alkohol|opioid|zat|amfetamin|ganja)|putus (?:zat|alkohol|opioid)|ketergantungan|zat psikoaktif/i, pos: () => "Iya, Dok, saya minum alkohol hampir setiap malam.", neg: ["Tidak pernah, Dok."] },
};

/** Gejala turunan: bila induknya positif, jangan dijadikan negatif pertinen (bisa bertentangan dengan buku). */
const FAMILY: Record<string, string> = { ros_dahak: "ros_batuk", ros_batukdarah: "ros_batuk", ros_mengi: "ros_sesak", ros_ortopnea: "ros_sesak", ros_menggigil: "ros_demam", ros_keringat: "ros_demam", ros_babdarah: "ros_diare", ros_gatal: "ros_ruam", ros_bengkaksendi: "ros_nyerisendi", ros_kakupagi: "ros_nyerisendi", ros_muntah: "ros_mual", ros_belek: "ros_matamerah", ros_cairantelinga: "ros_nyeritelinga" };
const NEUTRAL: Record<string, string> = { ros_dahak: "Kadang ada dahak sedikit, Dok, warnanya putih." };
/** Label singkat bahasa awam untuk keluhan utama. */
const LABEL: Record<string, string> = {
	ros_demam: "demam", ros_menggigil: "menggigil", ros_keringat: "keringat malam", ros_lemas: "badan lemas", ros_bbturun: "berat badan turun", ros_nafsu: "tidak nafsu makan", ros_bengkak: "bengkak",
	ros_nyerikepala: "sakit kepala", ros_vertigo: "pusing berputar", ros_pingsan: "pingsan", ros_kejang: "kejang", ros_lemahsesisi: "lemah sebelah badan", ros_pelo: "bicara pelo", ros_kesemutan: "kesemutan",
	ros_kesadaran: "sulit dibangunkan", ros_kakukuduk: "leher kaku", ros_kabur: "penglihatan kabur", ros_matamerah: "mata merah", ros_nyerimata: "mata nyeri", ros_belek: "mata berair/belekan", ros_ganda: "penglihatan ganda",
	ros_nyeritelinga: "sakit telinga", ros_cairantelinga: "telinga berair", ros_dengar: "pendengaran berkurang", ros_pilek: "pilek", ros_mimisan: "mimisan", ros_nyerimenelan: "sakit menelan", ros_serak: "suara serak",
	ros_benjolanleher: "benjolan di leher", ros_batuk: "batuk", ros_dahak: "batuk berdahak", ros_batukdarah: "batuk darah", ros_sesak: "sesak napas", ros_mengi: "napas berbunyi", ros_nyeridadanapas: "dada sakit saat bernapas",
	ros_nyeridada: "nyeri dada", ros_berdebar: "dada berdebar", ros_ortopnea: "sesak saat berbaring", ros_bengkakkaki: "kaki bengkak", ros_klaudikasio: "betis sakit saat berjalan", ros_mual: "mual", ros_muntah: "muntah",
	ros_nyeriperut: "sakit perut", ros_ulurhati: "ulu hati perih", ros_kembung: "perut kembung", ros_diare: "mencret", ros_sembelit: "sulit BAB", ros_babdarah: "BAB berdarah", ros_kuning: "badan kuning", ros_sulittelan: "sulit menelan",
	ros_nyeribak: "nyeri saat kencing", ros_seringbak: "sering kencing", ros_bakdarah: "kencing merah", ros_baksedikit: "kencing sedikit", ros_nyeripinggang: "sakit pinggang", ros_pancaran: "kencing tidak lancar", ros_keputihan: "keputihan",
	ros_perdarahanvag: "perdarahan dari jalan lahir", ros_benjolanpayudara: "benjolan di payudara", ros_duhuretra: "keluar nanah dari kemaluan", ros_lukakemaluan: "luka di kemaluan", ros_skrotum: "buah zakar bengkak",
	ros_ruam: "bercak merah di kulit", ros_gatal: "gatal", ros_bintikdarah: "bintik merah", ros_luka: "luka sulit sembuh", ros_benjolankulit: "benjolan", ros_rambutkuku: "rambut/kuku bermasalah", ros_nyerisendi: "nyeri sendi",
	ros_bengkaksendi: "sendi bengkak", ros_kakupagi: "sendi kaku pagi hari", ros_pegal: "pegal-pegal", ros_nyeripunggung: "sakit punggung", ros_trauma: "cedera", ros_haus: "sering haus", ros_gemetar: "tangan gemetar", ros_dingin: "mudah kedinginan",
	ros_benjolantiroid: "leher depan membesar", ros_pucat: "pucat", ros_memar: "mudah memar", ros_kgb: "benjolan kelenjar", ros_mood: "sedih terus", ros_cemas: "cemas", ros_tidur: "sulit tidur", ros_halusinasi: "mendengar bisikan",
	ros_curiga: "merasa dicelakai orang", ros_bunuhdiri: "ingin mengakhiri hidup", ros_zat: "masalah minum alkohol",
};
/** Lama keluhan bawaan per sistem bila teks tidak menyebut durasi. */
const SYS_ONSET: Record<string, (R: () => number) => string> = {
	kulit: (R) => pick(R, ["Sudah sekitar dua minggu, Dok, makin lama makin luas.", "Kira-kira tiga minggu, Dok, hilang-timbul."]),
	psikiatri: () => "Sudah lebih dari dua minggu, Dok, makin lama makin mengganggu.",
	endokrin: () => "Pelan-pelan, Dok, sudah beberapa bulan.", metabolik: () => "Pelan-pelan, Dok, sudah beberapa bulan.",
	muskulo: (R) => pick(R, ["Sudah sekitar seminggu, Dok.", "Sudah dua minggu, Dok, makin terasa kalau dipakai bergerak."]),
	hemato: () => "Sudah beberapa minggu, Dok, makin lama makin lemas.", onkologi: () => "Sudah beberapa bulan, Dok, pelan-pelan makin terasa.",
};
/** Hal pribadi yang tidak diceritakan spontan — hanya keluar bila ditanya. */
const PRIVATE = /^ros_(?:bunuhdiri|halusinasi|curiga|zat|duhuretra|lukakemaluan)$/;
/** Tidak dijadikan negatif pertinen pada anak. */
const CHILD_NO_PN = /^ros_(?:kesemutan|gemetar|dingin|ortopnea|klaudikasio|pancaran|berdebar|halusinasi|curiga|bunuhdiri|zat)$/;
/** Gejala terlalu umum untuk dijadikan negatif pertinen. */
const NONSPEC = /^ros_(?:lemas|nafsu|pegal|pucat|tidur|cemas|mood|zat|nyerikepala|mual|bbturun|keringat|bengkak|kesadaran|dingin)$/;
const NONLOC = /^ros_(?:demam|menggigil|keringat|lemas|bbturun|nafsu|batuk|dahak|pilek|gatal|kabur|haus|mood|cemas|tidur|mual|muntah|diare|sembelit|kesadaran|kejang|sesak|pucat|memar|seringbak|halusinasi|curiga|zat|bunuhdiri)$/;

/* ------------------------------------------------------------------ riwayat (RPD, obat, keluarga, sosial) */
const JOBS_ADULT = ["pegawai kantor", "pedagang di pasar", "guru SD", "ojek online", "petani", "buruh pabrik", "ibu rumah tangga", "karyawan toko", "sopir angkot", "perawat", "nelayan", "tukang bangunan", "penjahit"];
function jobFor(d: Disease, pt: HxPt, R: () => number): [string, boolean] {
	const t = [d.name, ...d.epi, ...d.etio].join(" ").toLowerCase();
	if (pt.child) return [pt.age < 6 ? "di rumah bersama saya" : "sekolah SD", false];
	if (pt.age < 19) return ["pelajar SMA", false];
	if (pt.age >= 62) return ["sudah pensiun, di rumah saja", false];
	if (/petani|sawah|leptospir|kotoran tikus/.test(t)) return ["petani, sering ke sawah", true];
	if (/nelayan|penyelam/.test(t)) return ["nelayan", true];
	if (/debu|pneumokoniosis|silika|tambang|asbes/.test(t)) return ["buruh tambang batu kapur, banyak debu", true];
	if (/bising|tuli akibat bising/.test(t)) return ["operator mesin pabrik yang bising", true];
	if (/mengetik|komputer|repetitif|carpal|ergonomi/.test(t)) return ["admin kantor, seharian mengetik di komputer", true];
	if (/mengangkat (?:beban|barang)|beban berat|pekerja berat/.test(t)) return ["kuli angkut di pasar, sering mengangkat beban berat", true];
	if (/pengemudi|duduk lama/.test(t)) return ["sopir, seharian duduk menyetir", true];
	if (/tenaga kesehatan|jarum suntik|needle/.test(t)) return ["perawat di rumah sakit", true];
	if (pt.sex === "P" && R() < 0.35) return ["ibu rumah tangga", false];
	return [pick(R, JOBS_ADULT.filter((j) => (pt.sex === "L" ? j !== "ibu rumah tangga" : true))), false];
}
interface Risk { k: string; re: RegExp; ans: (pt: HxPt, R: () => number, t: string) => string; key?: number; dz?: RegExp }
const RISKS: Risk[] = [
	{ k: "rpd_ht", re: /hipertensi(?! esensial)|tekanan darah tinggi|riwayat (?:penyakit )?darah tinggi/i, ans: () => "Iya, Dok, darah tinggi sudah 5 tahun, obatnya kadang lupa diminum." },
	{ k: "rpd_dm", re: /diabetes|\bDM\b|kencing manis|hiperglikemi|gula darah tinggi/i, ans: () => "Iya, Dok, kencing manis, minum metformin tapi tidak teratur." },
	{ k: "rpd_asma", re: /atopi|riwayat (?:asma|alergi|eksim)|rinitis alergi|dermatitis atopik/i, ans: (pt) => (pt.child ? "Iya, Dok, dari bayi kulitnya gampang eksim, bapaknya punya asma." : "Iya, Dok, dari kecil ada asma dan gampang bersin kalau kena debu.") },
	{ k: "rpd_jantung", re: /penyakit jantung|PJK|infark|riwayat stroke|katup|fibrilasi atrium|gagal jantung/i, ans: () => "Pernah dirawat karena jantung dua tahun lalu, Dok." },
	{ k: "rpd_tb", re: /riwayat (?:pengobatan )?TB|putus obat|kambuh|TB sebelumnya/i, ans: () => "Dulu pernah minum obat TB, Dok, tapi berhenti di bulan ketiga karena merasa sudah sehat." },
	{ k: "rpd_ginjalhati", re: /penyakit ginjal kronik|riwayat hepatitis|sirosis|riwayat sakit kuning/i, ans: () => "Dulu pernah sakit kuning, Dok, kata dokter hepatitis." },
	{ k: "rpd_serupa", re: /berulang|rekuren|kambuh|serangan sebelumnya|episode sebelumnya|kronik residif/i, ans: () => "Iya, Dok, sering kambuh seperti ini, terakhir beberapa bulan lalu." },
	{ k: "rpk_ht", re: /riwayat keluarga (?:dengan )?(?:hipertensi|DM|diabetes|penyakit jantung|stroke|darah tinggi)/i, ans: () => "Iya, Dok, ibu saya darah tinggi dan bapak kencing manis." },
	{ k: "rpk_serupa", re: /genetik|herediter|familial|riwayat keluarga|diturunkan|keluarga (?:dekat|derajat pertama)|saudara kandung/i, ans: (pt) => (pt.child ? "Iya, Dok, kakaknya dulu juga pernah seperti ini." : "Iya, Dok, ibu saya juga punya penyakit yang sama.") },
	{ k: "rpk_tb", re: /kontak (?:serumah|erat)|kontak TB|kontak dengan (?:pasien|penderita) TB/i, dz: /tb|tuberkul/i, ans: (pt) => (pt.child ? "Iya, Dok, kakeknya yang tinggal serumah batuk lama dan sekarang minum obat TB." : "Iya, Dok, paman yang tinggal serumah batuk lama, sekarang sedang minum obat TB."), key: 2 },
	{ k: "rpk_serupa", re: /kontak|serumah|teman sekelas|asrama|wabah|KLB|tetangga|menular|penularan|nyamuk|vektor/i, ans: (pt, _R, t) => (/nyamuk|vektor|Aedes|KLB|wabah|endemis|tetangga/i.test(t) ? "Tetangga dekat rumah minggu lalu juga dirawat karena sakit seperti ini, Dok." : pt.child ? "Teman sekelasnya ada yang sakit seperti ini juga, Dok." : /serumah|keluarga|asrama/i.test(t) ? "Iya, Dok, adik saya di rumah juga mengeluh hal yang sama." : "Ada teman yang sakit seperti ini juga, Dok.") },
	{ k: "sos_rokok", re: /merokok|perokok|rokok|tembakau/i, ans: (pt) => (pt.sex === "P" ? "Saya tidak merokok, Dok, tapi suami merokok di dalam rumah." : "Iya, Dok, merokok sejak SMP, sehari sebungkus.") },
	{ k: "sos_alkohol", re: /alkohol|minuman keras/i, ans: () => "Iya, Dok, hampir tiap malam minum tuak sama teman-teman." },
	{ k: "sos_makan", re: /makanan (?:berlemak|pedas|asin|tinggi garam|tinggi purin)|garam tinggi|jeroan|asupan (?:serat )?rendah|kurang serat|minum kopi|kafein|telat makan|makan tidak teratur|jajan sembarangan|makanan terkontaminasi|air tidak dimasak/i, ans: (_pt, _R, t) => (/purin|jeroan/i.test(t) ? "Suka jeroan dan seafood, Dok, minum juga jarang." : /garam|asin/i.test(t) ? "Suka makanan asin, Dok, ikan asin hampir tiap hari." : /serat/i.test(t) ? "Jarang makan sayur dan buah, Dok, minum air juga sedikit." : /kopi|kafein|telat makan|tidak teratur|pedas/i.test(t) ? "Makannya tidak teratur, Dok, sering telat, suka pedas dan kopi." : "Sering jajan di pinggir jalan, Dok, airnya tidak dimasak.") },
	{ k: "sos_olahraga", re: /kurang aktivitas|sedenter|obesitas|kurang gerak|imobilisasi/i, ans: () => "Jarang olahraga, Dok, kerja duduk terus." },
	{ k: "sos_rumah", re: /sanitasi|higiene|kebersihan|lingkungan padat|padat penduduk|ventilasi|genangan|sumur|jamban|kumuh|asap dapur|kayu bakar|banjir|nyamuk|Aedes|musim hujan/i, ans: (_pt, _R, t) => (/genangan|nyamuk|aedes|musim hujan/i.test(t) ? "Di sekitar rumah banyak genangan dan barang bekas, Dok, nyamuknya banyak." : /asap|kayu bakar/i.test(t) ? "Masak masih pakai kayu bakar, Dok, dapurnya berasap." : /ventilasi|padat/i.test(t) ? "Rumah kecil, Dok, dihuni tujuh orang, jendelanya jarang dibuka." : "Air dari sumur dekat jamban, Dok, kadang tidak dimasak.") },
	{ k: "sos_jalan", re: /riwayat perjalanan|bepergian|pulang dari|daerah endemis malaria|dari daerah endemis|Papua|NTT|transmigran|tinggal di daerah endemis/i, ans: () => "Iya, Dok, dua minggu lalu baru pulang kerja dari Papua.", key: 2 },
	{ k: "sos_hewan", re: /gigitan (?:anjing|kucing|kera|hewan|ular|serangga)|hewan peliharaan|unggas|ternak|tikus|kontak (?:dengan )?hewan|air banjir|zoonosis|kutu/i, ans: (_pt, _R, t) => (/anjing|rabies/i.test(t) ? "Iya, Dok, digigit anjing tetangga dua minggu lalu, anjingnya belum divaksin." : /ular/i.test(t) ? "Iya, Dok, digigit ular di sawah tadi." : /tikus|banjir|leptospir/i.test(t) ? "Iya, Dok, seminggu lalu membersihkan rumah setelah banjir, banyak tikus." : /unggas|ayam|burung/i.test(t) ? "Iya, Dok, di belakang rumah pelihara ayam." : "Iya, Dok, ada kucing di rumah."), key: 2 },
	{ k: "sos_seksual", re: /seksual|berganti pasangan|pasangan (?:seksual|lebih dari)|IMS|hubungan (?:seks|intim)|pekerja seks|LSL/i, ans: (pt) => (pt.sex === "L" ? "(Pelan) …Pernah berhubungan dengan perempuan lain, Dok, tanpa kondom, sekitar seminggu lalu." : "(Pelan) …Suami sering bekerja di luar kota, Dok."), key: 2 },
];

/* ------------------------------------------------------------------ jawaban bawaan (negatif) riwayat */
const DEF: Record<string, (pt: HxPt, R: () => number) => string> = {
	rpd_serupa: () => "Baru kali ini, Dok.", rpd_ht: () => "Tidak ada, Dok, terakhir cek tensi normal.", rpd_dm: () => "Tidak, Dok, gula darah terakhir normal.",
	rpd_asma: () => "Tidak ada asma atau alergi.", rpd_jantung: () => "Tidak pernah.", rpd_tb: () => "Tidak pernah minum obat TB.", rpd_ginjalhati: () => "Tidak ada, Dok.",
	rpd_operasi: (pt) => (pt.child ? "Belum pernah dirawat, Dok." : "Belum pernah operasi atau dirawat."),
	obat_rutin: (pt) => (pt.elder ? "Cuma vitamin, Dok." : "Tidak ada obat rutin."), obat_jamu: (_pt, R) => pick(R, ["Tidak minum jamu, Dok.", "Kadang minum jamu kunyit asam, Dok."]),
	obat_alergi: () => "Tidak ada alergi obat, Dok.", obat_alergimakan: () => "Tidak ada alergi makanan.",
	rpk_serupa: () => "Tidak ada yang sakit serupa, Dok.", rpk_ht: (_pt, R) => pick(R, ["Tidak ada, Dok.", "Ibu saya darah tinggi, Dok, tapi terkontrol."]), rpk_kanker: () => "Tidak ada, Dok.", rpk_tb: () => "Tidak ada yang batuk lama di rumah.",
	sos_rokok: (pt) => (pt.sex === "P" ? "Tidak merokok, Dok." : "Sudah berhenti merokok lima tahun lalu, Dok."), sos_alkohol: () => "Tidak minum alkohol, Dok.",
	sos_makan: (pt) => (pt.child ? "Makan nasi, lauk, sayur; susu dua kali sehari." : "Makan tiga kali sehari, Dok, sayur kadang-kadang."), sos_olahraga: (_pt, R) => pick(R, ["Jalan pagi seminggu dua kali, Dok.", "Jarang olahraga, Dok."]),
	sos_rumah: () => "Rumah permanen, air PAM, jamban sendiri, cukup bersih, Dok.", sos_jalan: () => "Tidak ke mana-mana, Dok.", sos_hewan: () => "Tidak ada hewan peliharaan, tidak digigit apa-apa.",
	sos_seksual: () => "Hanya dengan pasangan sah, Dok.",
	haid_siklus: (pt) => (pt.age >= 50 ? "Sudah tidak haid sejak 3 tahun lalu, Dok." : "Teratur, Dok, sebulan sekali, terakhir dua minggu lalu."), haid_hamil: (pt) => (pt.age >= 50 ? "Tidak mungkin, Dok, sudah menopause." : "Tidak, Dok, haid terakhir dua minggu lalu, normal."),
	haid_obstetri: (pt) => (pt.age < 21 ? "Belum pernah hamil, Dok." : "Dua kali hamil, dua anak lahir normal, tidak pernah keguguran."), haid_kb: (pt) => (pt.age < 21 || pt.age >= 50 ? "Tidak pakai KB." : "Pakai KB suntik tiga bulanan, Dok."),
	anak_lahir: () => "Lahir cukup bulan di bidan, beratnya 3,1 kg, langsung menangis, Dok.", anak_imunisasi: () => "Lengkap, Dok, sesuai buku KIA.", anak_tumbang: () => "Sesuai teman sebayanya, Dok, rutin ke posyandu.",
	anak_asupan: (pt) => (pt.infant ? "Masih ASI, Dok, mau menyusu." : "Makan seperti biasa, Dok."), anak_popok: () => "BAK masih sering, popok basah seperti biasa.",
};

/* ------------------------------------------------------------------ ICE per sistem */
function iceOf(d: Disease, pt: HxPt, R: () => number): { ide: string; cemas: string; harap: string; dampak: string } {
	const n = (d.name + " " + d.id).toLowerCase();
	const child = pt.child;
	let ide = pick(R, ["Saya kira cuma masuk angin, Dok.", "Mungkin karena kecapekan, Dok.", "Tidak tahu, Dok, makanya periksa."]);
	let cemas = pick(R, ["Takut sakitnya parah, Dok.", "Khawatir tidak bisa kerja lama.", "Takut harus dirawat, Dok."]);
	let harap = pick(R, ["Ingin cepat sembuh, Dok.", "Minta obat yang manjur supaya bisa kerja lagi.", "Ingin tahu sebenarnya sakit apa."]);
	if (/tb|tuberkul/.test(n)) { ide = "Mungkin karena rokok, Dok."; cemas = "Takut menular ke anak-anak di rumah, Dok."; }
	else if (/dengue|dbd|tifoid|malaria/.test(n)) { ide = /dengue/.test(n) ? "Takutnya demam berdarah, Dok, di kampung lagi banyak." : "Mungkin tifus, Dok, seperti tetangga."; cemas = "Takut trombositnya turun dan harus diopname."; }
	else if (/hipertensi|stroke|jantung|koroner|infark/.test(n)) { ide = "Mungkin karena banyak pikiran dan makan asin, Dok."; cemas = "Takut stroke seperti bapak saya, Dok."; }
	else if (/diabetes|dm\b/.test(n)) { cemas = "Takut seperti ibu saya yang kakinya diamputasi, Dok."; }
	else if (/skabies|tinea|kusta|dermatitis|kulit|panu/.test(n)) { ide = "Mungkin karena keringat dan kurang mandi, Dok."; cemas = "Malu sama teman-teman, Dok, takut menular."; }
	else if (/depresi|ansietas|cemas|panik|psikotik|skizofrenia|bipolar/.test(n)) { ide = "Mungkin karena masalah di rumah, Dok."; cemas = "Takut dianggap gila, Dok."; harap = "Ingin bisa tidur dan tenang lagi."; }
	else if (/hamil|kehamilan|abortus|preeklamsia|persalinan|plasenta/.test(n)) { cemas = "Takut terjadi apa-apa dengan bayinya, Dok."; harap = "Ingin bayinya selamat, Dok."; }
	if (child) { ide = pick(R, ["Mungkin karena jajan sembarangan di sekolah, Dok.", "Saya kira cuma kecapekan main, Dok."]); cemas = "Takut anaknya kenapa-kenapa, Dok, dia masih kecil."; harap = "Ingin anaknya cepat sembuh dan mau makan lagi."; }
	const dampak = child ? "Sudah dua hari tidak masuk sekolah, Dok, rewel terus." : pick(R, ["Sudah dua hari tidak bisa kerja, Dok.", "Masih bisa beraktivitas, tapi terganggu sekali, Dok.", "Tidur jadi terganggu, Dok, besoknya lemas."]);
	return { ide, cemas, harap, dampak };
}

/* ------------------------------------------------------------------ deteksi gejala per penyakit */
interface Found { id: string; cl: string; mod: Mod; prio: number; full?: string }
function ctxOk(cl: string, pt: HxPt, unit: string): boolean {
	if (/^pada (?:anak|bayi|balita|neonatus)/i.test(cl) && !pt.child) return false;
	if (/^pada (?:dewasa|orang dewasa|lansia|usia lanjut|wanita|pria|laki)/i.test(cl) && pt.child) return false;
	if (/^pada (?:wanita|perempuan)/i.test(cl) && pt.sex === "L") return false;
	if (/^pada (?:pria|laki)/i.test(cl) && pt.sex === "P") return false;
	if (/^(?:tanda bahaya|komplikasi|syok|fase kritis|berat\b|derajat berat|bentuk berat|stadium lanjut)/i.test(cl) && unit !== "igd") return false;
	if (/^(?:fase (?:pemulihan|konvalesen)|setelah sembuh|gejala sisa)/i.test(cl)) return false;
	return true;
}
/** Gejala positif suatu penyakit (urut prioritas: keluhan utama → klausa awal klinis → lain). */
export function symptomsOf(d: Disease, pt: HxPt, unit: "poli" | "igd", cc = ""): Found[] {
	const out = new Map<string, Found>();
	const texts: [string, number][] = [];
	if (cc) texts.push([cc, 0]);
	const approach = /pendekatan|\(umum\)/i.test(d.name);
	(approach ? d.klinis.slice(0, 1) : d.klinis).forEach((k, i) => clausesOf(k).forEach((cl, j) => { if (!approach || j === 0) texts.push([cl, 1 + i * 2 + j * 0.5]); }));
	if (!approach) (d.sub ?? []).forEach((k) => clausesOf(k).forEach((cl) => texts.push([cl, 9])));
	for (const [cl0, prio] of texts) {
		const cl = cl0.replace(/(?:gejala kerusakan organ|komplikasi|tanda bahaya|bila berat|pada kasus berat|stadium lanjut)\s*\([^)]*\)/gi, "").replace(/\(([^)]*)\)/g, (m, x: string) => (x.length > 30 || /dapat|bila|jika|pada kasus|komplikasi/i.test(x) ? "" : m));
		if (!ctxOk(cl, pt, unit)) continue;
		for (const [id, s] of Object.entries(S)) {
			const q = HX_BY_ID[id]; if (!q) continue;
			if (q.only === "P" && pt.sex !== "P") continue; if (q.only === "L" && pt.sex !== "L") continue; if (q.only === "adult" && pt.age < 15) continue;
			if (s.not && s.not.test(cl)) continue;
			if (s.dz && !s.dz.test(`${d.sys} ${d.id} ${d.name}`)) continue;
			// sub-klausa (dipisah koma) yang memuat istilah → pengubah lebih tepat
			const m = posMatch(cl, s.re); if (!m) continue;
			const parts = cl.split(/,(?![^()]*\))/); const subs = parts.filter((p) => s.re.test(p)); const sub = subs[0] ?? cl;
			const prev = out.get(id);
			const p = prio + m.index / 1000 + (/^dapat|^bisa|kadang|jarang|sebagian/i.test(cl) ? 4 : 0);
			if (!prev || p < prev.prio) {
				const mc = modOf(cl); const mod: Mod = {};
				for (const x of subs.length ? subs : [cl]) for (const [k, v] of Object.entries(modOf(x))) if (v !== undefined && (mod as Record<string, unknown>)[k] === undefined) (mod as Record<string, unknown>)[k] = v;
				mod.dur ??= mc.dur; mod.sudden ??= mc.sudden; mod.chronic ??= mc.chronic;
				out.set(id, { id, cl: subs.length > 1 ? subs.join(",") : sub.length > 12 ? sub : cl, mod, prio: p, full: cl });
			}
		}
	}
	return [...out.values()].sort((a, b) => a.prio - b.prio);
}

/** Jenazah/kasus forensik: anamnesis dari pengantar (alloanamnesis), pasien tidak dapat ditanya. */
function deadHx(cc: string): HxOut {
	const qa: QA = {};
	qa.ku_cerita = [`(Petugas yang mengantar) ${cap(cc.replace(/\.$/, ""))}.`, 2, "alloanamnesis dari pengantar"];
	qa.ku_lain = ["(Petugas) Kami tidak tahu riwayat sakitnya, Dok. Keluarga sedang dihubungi.", 0, "riwayat tidak diketahui"];
	qa.rps_onset = ["(Petugas) Ditemukan sekitar satu jam lalu, Dok.", 2, "waktu ditemukan"];
	for (const q of HX_BANK) if (!qa[q.id]) qa[q.id] = ["(Tidak dapat ditanyakan — pasien tidak bernyawa; tidak ada keluarga yang tahu.)", 0, `${q.tag}: tidak diketahui`];
	return { qa, prim: "", cc: cap(cc), ice: { ide: "", cemas: "", harap: "", dampak: "" }, ident: { job: "tidak diketahui" } };
}

/* ------------------------------------------------------------------ pembuat utama */
/** Jawaban "tidak ada" bawaan untuk satu pertanyaan (dipakai untuk merapikan kasus kurasi). */
export function negAnswerOf(id: string, pt: HxPt): string {
	const s = S[id];
	if (s && s.neg && s.neg.length) return s.neg[0];
	const f = DEF[id];
	if (f) return f(pt, () => 0.5);
	return "Tidak, Dok.";
}
export interface HxOut { qa: QA; prim: string; cc: string; ice: ReturnType<typeof iceOf>; ident: { job: string } }
export function buildHx(d: Disease, pt: HxPt, o: HxOpts): HxOut {
	if (o.dead) return deadHx(o.cc);
	const R = rngOf(o.seed);
	const qa: QA = {};
	let ccLay = "";
	const found = symptomsOf(d, pt, o.unit, o.cc);
	const allTxt = [d.name, d.def, ...d.klinis, ...(d.sub ?? [])].join(" ");
	const mk = (f: Found): Ctx => ({ pt, R, o, mod: f.mod, cl: f.cl, full: f.full ?? f.cl });
	// prioritas kunci: gejala yang muncul di keluhan utama & klausa awal
	const keyIds = new Set(found.filter((f) => f.prio <= 3.5).slice(0, 7).map((f) => f.id));
	for (const f of found) {
		const s = S[f.id];
		let ans = s.pos(mk(f));
		if (pt.child && !/anak|Dok, (?:anak|dia)/.test(ans)) ans = ans.replace(/badan saya/g, "badannya").replace(/kepala saya/g, "kepalanya");
		qa[f.id] = [dot(ans), keyIds.has(f.id) ? 2 : 0, `${HX_BY_ID[f.id].tag} (+)`];
	}
	// lesi kulit yang tertulis di PF penyakit → pasien juga melihat "bercak/bintil"
	if (!qa.ros_ruam) {
		const lesi = d.pf.flatMap(clausesOf).find((c) => /papul|vesikel|makula|plak|pustul|bula|urtika|eritema|skuama|erosi|ekskoriasi|kanalikuli|terowongan|lesi/i.test(c) && !/^(?:tidak|tanpa)/i.test(c));
		if (lesi) qa.ros_ruam = [dot(S.ros_ruam.pos({ ...mk({ id: "ros_ruam", cl: lesi, mod: {}, prio: 5 }) })), d.sys === "kulit" ? 2 : 0, "lesi kulit (+)"];
	}
	// konsistensi dengan tanda vital & status kasus
	if (o.fever && !qa.ros_demam) qa.ros_demam = [pt.child ? "Iya, Dok, badannya panas sejak kemarin." : "Iya, Dok, badan terasa panas sejak kemarin.", 2, "demam (+)"];
	if (!o.fever && qa.ros_demam && qa.ros_demam[1] === 0 && !/subfebris|sumer/i.test(qa.ros_demam[0])) delete qa.ros_demam;
	if (o.hypox && !qa.ros_sesak) qa.ros_sesak = ["Iya, Dok, terasa sesak.", 2, "sesak napas (+)"];

	// negatif pertinen: gejala khas diagnosis banding yang tidak dimiliki kasus ini
	// giliran per diagnosis banding (urut relevansi) supaya tiap DD terwakili
	const ownPf = d.pf.join(" ");
	const lists = (o.ddx ?? []).map((dd) => symptomsOf(dd, pt, o.unit).filter((f) => f.prio <= 6 && !qa[f.id] && !NONSPEC.test(f.id) && !(pt.child && CHILD_NO_PN.test(f.id)) && !posMatch(ownPf, S[f.id].re)).map((f) => f.id));
	const pnIds: string[] = [];
	for (let r = 0; r < 4 && pnIds.length < 5; r++) for (const L of lists) { const id = L.find((x) => !pnIds.includes(x)); if (id && pnIds.length < 5) { pnIds.push(id); L.splice(L.indexOf(id), 1); } }
	for (const id of pnIds) {
		const s = S[id]; const neg = pt.child && s.negKid ? s.negKid : s.neg;
		const par = FAMILY[id];
		if (par && qa[par]) { qa[id] = NEUTRAL[id] ? [NEUTRAL[id], 0, `${HX_BY_ID[id].tag}`] : [pick(R, neg), 0, `${HX_BY_ID[id].tag} (−)`]; continue; }
		qa[id] = [pick(R, neg), 1, `${HX_BY_ID[id].tag} (−)`];
	}

	// keluhan utama & OLDCARTS
	let primF = found[0];
	// keluhan utama tidak terpetakan ontologi (mis. nyeri bahu, nyeri tumit, hasil lab) → pakai kalimat KU yang dibahasakan ulang
	const ccOnly = !found.some((f) => f.prio < 1) && !!o.cc && !/terdiagnosis|merupakan|\badalah\b|jenazah|ditemukan warga/i.test(o.cc);
	if (ccOnly) primF = { id: "", cl: o.cc, mod: modOf(o.cc), prio: 0, full: o.cc };
	const prim = primF ? primF.id : "";
	const ccMod = modOf(o.cc);
	const pm: Mod = primF ? { ...ccMod, ...Object.fromEntries(Object.entries(primF.mod).filter(([, v]) => v !== undefined)) } : ccMod;
	if (primF && (primF.prio >= 2 || /setelah (?:rawat|masuk|operasi)|pasca|rawat inap|HAP|VAP/i.test(primF.full ?? primF.cl))) { pm.dur = ccMod.dur; pm.chronic = ccMod.chronic; }
	// durasi yang disebut di keluhan utama selalu diutamakan (konsisten dengan kartu pasien)
	if (ccMod.dur) { pm.dur = ccMod.dur; pm.sudden = ccMod.sudden; pm.chronic = ccMod.chronic; }
	const allMod = modOf(allTxt);
	const acute = o.unit === "igd" || /akut|mendadak|tiba-tiba/.test(allTxt.toLowerCase());
	const chronic = /kronik|kronis|menahun|bulan|tahun|≥ ?2 minggu|> ?2 minggu|berminggu/.test((d.name + " " + d.klinis.slice(0, 2).join(" ")).toLowerCase()) && o.unit !== "igd";
	const onset = pm.dur;
	const durHD = pm.dur && /jam|hari|menit|tadi|semalam|kemarin|pagi ini|subuh/.test(pm.dur) ? pm.dur.replace(/^sudah /, "") : "";
	const durWB = ccMod.dur && /minggu|bulan|tahun/.test(ccMod.dur) ? ccMod.dur.replace(/^sudah /, "") : "";
	const onsetTxt = durWB ? `${/^\d/.test(durWB) ? "Sudah " + durWB : cap(durWB)}, Dok, ${ccMod.chronic ? "pelan-pelan makin terasa" : "makin lama makin mengganggu"}.`
		: durHD && (!chronic || ccMod.dur) ? (/^\d|^lebih/.test(durHD) ? `${pm.sudden ? "Mendadak, sejak" : "Sejak"} ${durHD} yang lalu, Dok.` : /^(?:tadi|semalam|kemarin|pagi ini|subuh)/.test(durHD) ? `${pm.sudden ? "Mendadak, sejak" : "Sejak"} ${durHD}, Dok.` : `${cap(durHD)}, Dok.`)
		: pm.sudden || (acute && o.unit === "igd") ? (o.unit === "igd" ? "Mendadak, Dok, sekitar 2–3 jam sebelum ke sini." : "Mendadak, Dok, sejak kemarin.")
		: chronic ? (onset && /bulan|tahun|minggu/.test(onset) ? `Pelan-pelan, Dok, ${onset}.` : "Pelan-pelan, Dok, sudah berbulan-bulan, makin lama makin terasa.")
			: onset && /hari|jam/.test(onset) ? (/^\d|^sudah \d|^lebih/.test(onset) ? `Sejak ${onset.replace(/^sudah /, "")} yang lalu, Dok.` : `${cap(onset)}, Dok.`) : SYS_ONSET[d.sys] && !(o.fever || found.some((f) => f.id === "ros_demam") || o.unit === "igd") ? SYS_ONSET[d.sys](R) : pick(R, ["Sejak tiga hari yang lalu, Dok.", "Sejak dua hari ini, Dok.", "Kira-kira empat hari, Dok."]);
	const set = (k: string, a: string, key: number, tag?: string) => { qa[k] = [dot(a), key, tag ?? HX_BY_ID[k].tag]; };
	set("rps_onset", onsetTxt, 2, `onset ${pm.sudden || (o.unit === "igd" && !/minggu|bulan|tahun/.test(onsetTxt)) ? "akut mendadak" : /bulan|tahun/.test(onsetTxt) ? "kronik" : /minggu/.test(onsetTxt) ? "subakut (minggu)" : "akut"}`);
	const nonloc = !primF || (!!primF.id && NONLOC.test(primF.id)) || (ccOnly && !primF.mod.loc);
	const loc = nonloc ? found.map((f) => f.mod.loc).find((x) => x) : pm.loc ?? allMod.loc;
	set("rps_lokasi", nonloc ? (loc ? `Rasanya di seluruh badan, Dok; yang paling sakit di ${loc}.` : "Tidak di satu tempat, Dok, rasanya di seluruh badan.") : loc ? `Di sini, Dok — ${loc}.` : "Di situ saja, Dok, tidak berpindah.", loc ? 2 : 0, loc ? `lokasi: ${loc}` : "lokasi tidak spesifik");
	const chr = pm.chr;
	const primAns = ccOnly ? cap(layCc(o.cc)) + "." : primF && qa[primF.id] ? qa[primF.id][0].replace(/^Iya, Dok, |^Iya, /, "") : "";
	const kid = primF ? Object.keys(FAMILY).find((k) => FAMILY[k] === primF.id && qa[k] && /\(\+\)$/.test(qa[k][2])) : undefined;
	set("rps_karakter", chr ? `Rasanya ${chr}, Dok.` : primAns ? cap(primAns) + (kid ? " " + qa[kid][0].replace(/^Iya, Dok, |^Iya, /, "").replace(/^./, (x) => x.toUpperCase()) : "") : "Susah dijelaskan, Dok, pokoknya tidak enak.", chr || kid ? 2 : 0, chr ? `karakter: ${chr}` : kid ? `karakter: ${qa[kid][2].replace(/ \(\+\)$/, "")}` : "karakter");
	set("rps_pola", /kolik|hilang timbul|intermiten|serangan|episodik|paroksismal/i.test(allTxt) ? "Hilang-timbul, Dok, sekali datang bisa beberapa menit sampai jam." : chronic ? "Hampir setiap hari terasa, Dok." : "Terus-menerus, Dok, tidak hilang.", 0, /kolik|hilang timbul|intermiten|episodik|paroksismal/i.test(allTxt) ? "hilang-timbul" : "menetap");
	const rad = pm.rad;
	set("rps_penjalaran", rad ? `Iya, Dok, menjalar ke ${rad}.` : "Tidak menjalar, Dok.", rad ? 2 : 0, rad ? `penjalaran ke ${rad}` : "tidak menjalar");
	const when = pm.when ?? (found[0] && found[0].prio < 3 ? found.slice(0, 3).map((f) => f.mod.when).find((x) => x) : undefined);
	set("rps_waktu", when ? `Paling terasa ${when}, Dok.` : "Tidak tentu, Dok, kapan saja bisa.", when ? 1 : 0, when ? `memberat ${when}` : "waktu tidak tentu");
	const aggr = pm.aggr;
	set("rps_pemberat", aggr ? `Makin berat kalau ${aggr}, Dok.` : /makan/.test(when ?? "") ? "Kalau telat makan atau makan pedas, Dok." : "Tidak ada yang khusus, Dok.", aggr ? 2 : 0, aggr ? `diperberat ${aggr}` : "faktor pemberat (−)");
	const rel = pm.rel;
	set("rps_peringan", rel ? `Berkurang kalau ${rel}, Dok.` : pick(R, ["Kalau istirahat sedikit berkurang, Dok.", "Belum ada yang bisa meringankan, Dok."]), rel ? 1 : 0, rel ? `membaik dengan ${rel}` : "faktor peringan");
	const sev = primF && /hebat|berat|sangat|tidak tertahankan|terburuk|tinggi/i.test(primF.cl) ? 8 : o.unit === "igd" ? 8 : chronic ? 4 : 6;
	set("rps_skala", `Kira-kira ${sev} dari 10, Dok${sev >= 7 ? ", sampai tidak bisa beraktivitas" : sev >= 5 ? ", cukup mengganggu" : ", masih bisa ditahan"}.`, 0, `skala ${sev}/10`);
	set("rps_perjalanan", o.unit === "igd" ? "Makin lama makin berat, Dok, makanya langsung dibawa ke sini." : chronic ? "Makin lama makin mengganggu, Dok." : pick(R, ["Makin hari makin berat, Dok.", "Tidak membaik, Dok, malah bertambah."]), 0, o.unit === "igd" ? "progresif cepat" : "progresif");
	set("rps_upaya", o.unit === "igd" ? "Belum sempat minum obat apa-apa, Dok." : pick(R, ["Sudah minum obat warung, Dok, sedikit membaik lalu kambuh lagi.", "Belum minum obat apa-apa, Dok.", "Cuma minum jamu dan dikerok, Dok."]), 0, "upaya pengobatan sebelumnya");

	// cerita bebas & keluhan tambahan
	const pos = found.filter((f) => qa[f.id] && qa[f.id][1] !== 1 && !PRIVATE.test(f.id) && f.prio < 2.5);
	if (qa.ros_ruam && qa.ros_ruam[1] === 2 && !pos.some((f) => f.id === "ros_ruam")) pos.splice(1, 0, { id: "ros_ruam", cl: "", mod: {}, prio: 1 });
	const bare = (f: Found) => qa[f.id][0].replace(/^(?:Iya|Ya|Pernah|Ada),? (?:Dok,? )?/i, "").replace(/\.$/, "").replace(/, Dok\b/g, "").trim();
	const st = pos.slice(0, 3).map(bare);
	const lc = (x: string) => (/^[A-Z]{2}/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1));
	if (ccOnly) st.unshift(layCc(o.cc));
	const story = st.length ? `Begini, Dok, ${pt.child ? "anak saya " : ""}${lc(st[0])}.${st[1] ? ` ${cap(st[1])}` : ""}${st[2] ? `, terus ${lc(st[2])}` : ""}${st[1] ? "." : ""}` : "Tidak enak badan, Dok, sudah beberapa hari.";
	set("ku_cerita", story.replace(/\.\./g, "."), 2, "riwayat keluhan");
	const more = pos.slice(3, 5).map((f) => lc(bare(f)));
	set("ku_lain", more.length ? `Oh iya, Dok, ${more.join(", lalu ")}.` : "Itu saja, Dok.", 0, more.length ? "keluhan tambahan" : "keluhan lain (−)");
	// keluhan utama versi pasien (bahasa awam)
	const lab = found.filter((f) => f.prio < 1 && !PRIVATE.test(f.id)).slice(0, 3).map((f) => (f.id === "ros_nyeriperut" && f.mod.loc && /ulu hati|perut|pusar/.test(f.mod.loc) ? (/ulu hati/.test(f.mod.loc) ? "nyeri ulu hati" : "sakit " + f.mod.loc) : LABEL[f.id])).filter(Boolean);
	if (!lab.length && found[0] && !ccOnly) lab.push(LABEL[found[0].id]);
	if (ccOnly) { const lc0 = layCc(o.cc).split(/,(?![^()]*\))/)[0]; lab.unshift(lc0.length > 60 ? lc0.slice(0, 57).replace(/\s\S*$/, "") + "…" : lc0); }
	if (lab.length && primF && primF.id === "ros_nyeriperut" && primF.mod.loc && /perut|ulu hati|pusar/.test(primF.mod.loc)) lab[0] = "sakit " + primF.mod.loc.replace(/^sekitar pusar$/, "perut sekitar pusar");
	const durL = pm.dur && !/mendadak/.test(pm.dur) ? ` ${/^sudah/.test(pm.dur) ? pm.dur : "sejak " + pm.dur}` : pm.sudden ? " mendadak" : o.unit === "igd" ? " sejak beberapa jam" : "";
	if (lab.length && primF && /^ros_(?:gatal|batuk|sesak)$/.test(primF.id) && /malam/.test(qa[primF.id]?.[0] ?? "")) lab[0] += " terutama malam hari";
	ccLay = lab.length ? cap(lab[0] + durL + (lab.length > 1 ? `, disertai ${lab.slice(1).join(" dan ")}` : "")) : "Tidak enak badan";

	// riwayat dari epidemiologi/etiologi
	const riskTxt = [...d.epi, ...d.etio, d.def, ...d.klinis].join(" ");
	const riskCl = clausesOf(riskTxt);
	const cand: [Risk, string, number][] = [];
	for (const r of RISKS) {
		if (qa[r.k]) continue;
		const q = HX_BY_ID[r.k]; if (q.only === "adult" && pt.age < 15) continue;
		if (r.dz && !r.dz.test(d.id + " " + d.name)) continue;
		let pos = -1;
		const cl = riskCl.find((c, i) => { if (!r.re.test(c) || (!pt.child && /^pada (?:anak|bayi|balita)/i.test(c)) || (pt.child && /^pada (?:dewasa|lansia)/i.test(c))) return false; const m = posMatch(c, r.re); if (!m) return false; pos = i * 1000 + m.index; return true; });
		if (!cl) continue;
		cand.push([r, cl, pos]);
	}
	// paling banyak 3 faktor risiko positif (urut kemunculan di teks); paparan khas (key 2) diutamakan
	cand.sort((a, b) => (b[0].key ?? 0) - (a[0].key ?? 0) || a[2] - b[2]);
	let nRisk = 0;
	for (const [r, cl] of cand) {
		const q = HX_BY_ID[r.k];
		if (nRisk >= 3) break;
		// faktor risiko yang terlalu umum hanya dipakai bila sesuai konteks
		if (r.k === "rpd_ht" && /hipertensi/.test(d.id)) continue;
		if (r.k === "rpd_dm" && /^dm|diabetes/.test(d.id) && !/komplikasi|kaki|nefropati|retinopati|neuropati|kad|hhs/.test(d.id)) continue;
		if (r.k === "sos_rokok" && pt.child) continue;
		if (/preeklamsia|eklamsia|hipertensi-kehamilan|dmg/.test(d.id) && /^rpd_(?:ht|dm)$/.test(r.k)) continue;
		if (r.k === "rpk_serupa" && qa.rpk_tb) continue;
		qa[r.k] = [dot(r.ans(pt, R, cl)), r.key ?? 2, `${q.tag} (+)`];
		nRisk++;
	}
	if (qa.rpk_tb && !qa.rpk_serupa) qa.rpk_serupa = ["Iya, Dok, yang serumah juga batuk lama.", 2, "kontak serumah dengan keluhan serupa (+)"];
	// pekerjaan
	const [job, jobKey] = jobFor(d, pt, R);
	set("sos_kerja", pt.child ? (pt.age < 6 ? "Belum sekolah, Dok, di rumah saja bersama saya." : "Masih sekolah SD, Dok.") : `Saya ${job}, Dok.`, jobKey ? 2 : 0, `pekerjaan: ${job}`);
	// jawaban bawaan riwayat lainnya
	for (const q of HX_BANK) {
		if (qa[q.id] || !DEF[q.id]) continue;
		if (q.only === "P" && !(pt.sex === "P" && pt.age >= 12)) continue;
		if (q.only === "child" && !pt.child) continue;
		if (q.only === "adult" && pt.age < 15) continue;
		qa[q.id] = [DEF[q.id](pt, R), 0, `${q.tag} (−)`];
	}
	if (pt.sex === "P" && pt.age >= 12 && pt.age < 52) {
		if (pt.preg || /hamil|kehamilan|gestasi|abortus|ektopik|mola|plasenta|persalinan|ketuban|preeklamsia|eklamsia|hiperemesis/.test(d.id + " " + d.name.toLowerCase())) {
			qa.haid_hamil = ["Iya, Dok, terlambat haid dua bulan, tes kehamilan di rumah positif.", 2, "hamil (+), terlambat haid"];
			qa.haid_siklus = ["Haid terakhir sekitar dua bulan lalu, Dok.", 2, "HPHT ±8 minggu lalu"];
		}
		if (/haid|menstruasi|dismenore|amenore|endometriosis|mioma|kista ovarium|PCOS|polikistik/.test(d.id + " " + d.name.toLowerCase())) qa.haid_siklus = [/dismenore|endometriosis/.test(d.id) ? "Haid teratur, Dok, tapi setiap haid perut bawah nyeri sekali sampai tidak bisa sekolah/kerja." : /amenore|pcos|polikistik/i.test(d.id + d.name) ? "Tidak teratur, Dok, kadang 2–3 bulan baru haid." : "Haidnya banyak dan lama, Dok, sampai ganti pembalut sering.", 2, "riwayat haid abnormal"];
	}
	if (pt.child) {
		if (/campak|morbili|difteri|pertusis|tetanus|polio|hepatitis b/.test(d.id + " " + d.name.toLowerCase())) qa.anak_imunisasi = ["Belum lengkap, Dok, waktu itu takut demam setelah disuntik.", 2, "imunisasi tidak lengkap"];
		if (/gizi|stunting|marasmus|kwashiorkor|wasting/.test(d.id + " " + d.name.toLowerCase())) qa.anak_tumbang = ["Badannya paling kecil di antara teman-temannya, Dok, timbangan di posyandu tidak naik.", 2, "gagal tumbuh"];
		if (/diare|dehidrasi|muntah/.test(d.id)) qa.anak_popok = ["Kencingnya berkurang, Dok, sejak pagi popok baru basah sekali.", 2, "produksi urin menurun"];
		if (/diare|gizi|pneumonia|bronkiolitis/.test(d.id)) qa.anak_asupan = [pt.infant ? "Menyusunya jadi malas, Dok, sebentar-sebentar lepas." : "Susah makan, Dok, minum juga sedikit.", 2, "asupan menurun"];
	}
	// ICE
	const ice = iceOf(d, pt, R);
	set("ice_ide", ice.ide, 0, "persepsi pasien tentang penyakit");
	set("ice_cemas", ice.cemas, 0, "kekhawatiran pasien");
	set("ice_harap", ice.harap, 0, "harapan pasien");
	set("ice_dampak", ice.dampak, 0, "dampak pada aktivitas");
	// semua ROS lain: jawaban negatif yang wajar
	for (const q of HX_BANK) {
		if (qa[q.id]) continue;
		const s = S[q.id]; if (!s) continue;
		if (q.only === "P" && !(pt.sex === "P" && pt.age >= 12)) continue; if (q.only === "L" && pt.sex !== "L") continue; if (q.only === "adult" && pt.age < 15) continue;
		qa[q.id] = [pick(R, pt.child && s.negKid ? s.negKid : s.neg), 0, `${q.tag} (−)`];
	}
	return { qa, prim, cc: ccLay, ice, ident: { job } };
}
