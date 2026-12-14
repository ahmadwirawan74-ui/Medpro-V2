/**
 * MedPro 5.9 — Pixel Clinic 4: memperkaya kasus (kurasi maupun otomatis) dengan anamnesis terstruktur &
 * pemeriksaan fisik per item. Deterministik per (kasus, pasien) sehingga tidak perlu disimpan.
 */
import { DISEASES, diseaseById, type Disease } from "../../med-dis";
import { buildHx, negAnswerOf, posMatch, symptomsOf, type HxPt, type QA } from "./hx-gen";
import { HX_BANK, HX_BY_ID, HX_CATS, HX_LEGACY } from "./hx-bank";
import { buildPf, PF_BANK, PF_REGS, TECH_NAME, type EX } from "./pf";
import { applyOverlays, gaOf } from "./overlay";

interface CaseLike { id: string; mp: string; name: string; cc: string; unit: "poli" | "igd"; dead?: boolean; dx?: string[]; ttv: [string, number, number, number, number]; pt?: { preg?: boolean; neo?: boolean }; hx?: Record<string, [string, number]>; pf?: Record<string, [string, number]>; gen?: boolean }
interface PtLike { pid?: number; age: number; sex: "L" | "P"; preg?: boolean }
export interface Enriched { qa: QA; ex: EX; body: { bb: number; tb: number }; job: string; prim: string; cc: string; ddx: string[]; ga: number }

const STOP = new Set(["akut", "kronik", "kronis", "dan", "atau", "dengan", "tanpa", "pada", "non", "tipe", "bakterial", "viral", "berat", "ringan", "primer", "sekunder", "lain", "lainnya", "termasuk", "the", "and", "with", "of", "acute", "chronic", "yang", "dll", "awal", "lanjut"]);
const GENERIC = new Set(["infeksi", "virus", "bakteri", "penyakit", "sindrom", "gangguan", "kelainan", "radang", "nyeri", "demam", "tumor", "kanker", "karsinoma", "disease", "syndrome", "infection", "obat", "perdarahan", "kepala", "sekunder", "lesi", "massa", "akibat", "trauma", "cedera"]);
const CONTEXT = /\b(?:kehamilan|hamil|neonatus|neonatal|bayi|anak|pediatrik|lansia|pascapersalinan|nifas)\b/;
const toksOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9à-ÿ ]+/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
interface Ent { d: Disease; t: string[]; first: string; ctx: boolean }
const ENTS: Ent[] = [];
const ALIAS: Record<string, string> = { isk: "isk", pid: "pid", ket: "kehamilan-ektopik", dbd: "dengue", dhf: "dengue", tb: "tbparu", tbc: "tbparu", ppok: "ppok", copd: "ppok", gerd: "gerd", ska: "ska", acs: "ska", pjk: "ska", chf: "gagal-jantung", bph: "bph", oma: "oma", omsk: "omsk", sle: "sle", ra: "artritis-reumatoid", oa: "osteoartritis", itp: "itp", dm: "dm2", ht: "hipertensi", hipertensi: "hipertensi", tth: "tth", ispa: "faringitis", common: "common-cold", hiv: "hiv", aids: "hiv", kad: "kad", sns: "sindrom-nefrotik", gna: "gnaps", gnaps: "gnaps", ckd: "pgk", pgk: "pgk", aki: "aki", ima: "ska", stemi: "ska", nstemi: "ska", uap: "ska", tia: "tia", sah: "sah", ich: "stroke-hemoragik", lbp: "lbp", hnp: "hnp", cts: "cts", bppv: "bppv", vbi: "vertigo" };
function index() {
	if (ENTS.length) return;
	for (const d of DISEASES) {
		const ctx = CONTEXT.test(d.name.toLowerCase());
		const names = [d.name.replace(/\([^)]*\)/g, " "), d.en ?? "", d.id.replace(/-/g, " ")];
		for (const m of d.name.matchAll(/\(([^)]*)\)/g)) names.push(m[1]);
		if (/pendekatan|nyeri nosiseptik|nyeri neuropatik|\(umum\)|tatalaksana umum/i.test(d.name)) continue;
		for (const n of names) { const t = toksOf(n); if (t.length) ENTS.push({ d, t, first: t[0], ctx }); }
	}
}
function byName(n: string): Disease | undefined {
	index();
	const raw = n.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").trim();
	if (ALIAS[raw]) { const a = diseaseById(ALIAS[raw]); if (a) return a; }
	const q = toksOf(n.replace(/\([^)]*\)/g, " "));
	if (!q.length) return undefined;
	if (q.length === 1 && ALIAS[q[0]]) { const a = diseaseById(ALIAS[q[0]]); if (a) return a; }
	const w = (x: string) => (GENERIC.has(x) ? 0.3 : 1);
	const qw = q.reduce((a, x) => a + w(x), 0);
	const qctx = CONTEXT.test(n.toLowerCase());
	let best: Disease | undefined; let bs = 0;
	for (const e of ENTS) {
		let sh = 0, strong = false;
		for (const x of q) if (e.t.includes(x) || (x.length >= 6 && e.t.some((y) => y.length >= 6 && (y.startsWith(x) || x.startsWith(y))))) { sh += w(x); if (!GENERIC.has(x) && x.length >= 4) strong = true; }
		if (!strong) continue;
		let sc = sh / qw;
		if (sc < 0.6) continue;
		if (e.ctx && !qctx) sc -= 0.5;
		if (e.first === q[0]) sc += 0.15;
		sc -= e.t.length * 0.02;
		if (sc > bs) { bs = sc; best = e.d; }
	}
	return bs >= 0.45 ? best : undefined;
}
const FEMALE = /hamil|kehamilan|obstetri|ovarium|uterus|uteri|serviks|vagina|vulva|endometri|mioma|payudara|mamma|adneksa|pid\b|radang panggul|haid|menstruasi|plasenta|persalinan|nifas|abortus|mola|preeklamsia|eklamsia|ketuban/;
const MALE = /prostat|testis|skrotum|penis|epididim|hidrokel|varikokel|fimosis/;
function sexOk(dd: Disease, sex: "L" | "P"): boolean {
	const t = (dd.id + " " + dd.name).toLowerCase();
	if (sex === "L" && (FEMALE.test(t) || dd.sys === "reproduksi" && !MALE.test(t))) return false;
	if (sex === "P" && MALE.test(t)) return false;
	return true;
}
/** Pisah daftar DD di tingkat atas (bukan di dalam kurung); isi kurung berupa daftar ikut jadi kandidat. */
function splitTop(s: string): string[] {
	const out: string[] = []; let depth = 0, cur = "";
	for (const ch of s) {
		if (ch === "(") depth++; else if (ch === ")") depth = Math.max(0, depth - 1);
		if (depth === 0 && /[;,/—–]/.test(ch)) { out.push(cur); cur = ""; } else cur += ch;
	}
	out.push(cur);
	const res: string[] = [];
	for (const piece of out.flatMap((x) => x.split(/ atau /))) {
		const m = piece.match(/^([^(]*)\(([^)]*)\)/);
		res.push(piece.replace(/\([^)]*\)/g, " ").trim());
		if (m && /[,/]/.test(m[2])) res.push(...m[2].split(/[,/]/));
	}
	return res;
}
function ddxOf(d: Disease, c: CaseLike, sex: "L" | "P"): Disease[] {
	const names = [...d.ddx, ...(c.dx ?? []).slice(1)].flatMap(splitTop).map((x) => x.trim()).filter((x) => x.length > 1);
	const out: Disease[] = [];
	for (const n of names) { const dd = byName(n); if (dd && dd.id !== d.id && !out.includes(dd) && sexOk(dd, sex)) out.push(dd); if (out.length >= 4) break; }
	return out;
}
/** Kata kunci tiap pertanyaan untuk memetakan jawaban kasus kurasi (satu kalimat bisa menjawab beberapa). */
const MENTION: Record<string, RegExp> = {
	ros_batuk: /batuk/i, ros_sesak: /sesak/i, ros_pilek: /pilek|ingus|bersin/i, ros_mual: /mual|eneg/i, ros_muntah: /muntah/i, ros_diare: /diare|mencret|BAB cair|BAB[^.]{0,20}kali/i,
	ros_nyeriperut: /(?:nyeri|sakit) perut|perut (?:sakit|nyeri|melilit)|mulas/i, ros_nyeribak: /(?:nyeri|perih|sakit|panas)[^.]{0,12}(?:BAK|kencing)|anyang/i, ros_seringbak: /sering (?:BAK|kencing)|anyang/i,
	ros_bakdarah: /kencing (?:merah|darah|seperti teh)|hematuria/i, ros_vertigo: /berputar|vertigo/i, ros_kejang: /kejang/i, ros_lemahsesisi: /lemah (?:sebelah|separuh)|lumpuh|mencong/i,
	ros_kesemutan: /kesemutan|baal|kebas/i, ros_nyerikepala: /(?:sakit|nyeri) kepala|pusing/i, ros_kabur: /kabur|buram|penglihatan/i, ros_matamerah: /mata merah|merah[^.]{0,10}mata/i,
	ros_nyeritelinga: /telinga/i, ros_nyerimenelan: /menelan|tenggorok/i, ros_ruam: /ruam|bercak|bintil|bentol|lenting|bintik/i, ros_gatal: /gatal/i, ros_luka: /luka/i,
	ros_mood: /sedih|murung|tidak bersemangat/i, ros_tidur: /tidur/i, ros_halusinasi: /bisikan|halusinasi|melihat bayangan/i, ros_demam: /demam|panas|meriang/i,
	rpd_ht: /darah tinggi|hipertensi|tensi (?:tinggi|naik)/i, rpd_dm: /\bDM\b|diabetes|kencing manis|gula darah/i, rpd_asma: /asma|mengi/i, rpd_jantung: /jantung/i,
	rpd_tb: /\bTB\b|tuberkulosis|flek paru|paru-paru/i, rpd_operasi: /operasi|dioperasi|rawat inap|dirawat/i, rpd_serupa: /(?:pernah|sering)[^.]{0,25}(?:seperti ini|serupa|sama|kambuh)|kambuh/i,
	obat_rutin: /rutin minum|minum obat (?:rutin|darah tinggi|gula)|metformin|amlodipin|kaptopril|insulin/i, rps_upaya: /obat|minum|diberi|dikompres|dibawa ke/i,
	rpk_serupa: /keluarga|serumah|tetangga|teman|kakak|adik|ayah|ibu|paman|bibi|nenek|kakek/i, rpk_tb: /\bTB\b|tuberkulosis|obat (?:TB|paru)|batuk lama/i, rpk_ht: /darah tinggi|hipertensi|kencing manis|diabetes|stroke|jantung/i, rpk_kanker: /kanker|tumor/i,
	sos_rokok: /rokok|merokok/i, sos_alkohol: /alkohol|tuak|miras/i, sos_makan: /makan|jajan|minum air/i,
};
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const CACHE = new Map<string, Enriched>();

export function enrichCase(c: CaseLike, p: PtLike): Enriched | null {
	const key = `${c.id}|${p.pid ?? 0}|${p.age}|${p.sex}`;
	const hit = CACHE.get(key); if (hit) return hit;
	const d = diseaseById(c.mp); if (!d) return null;
	const child = p.age < 12, infant = p.age < 2;
	const pt: HxPt = { age: p.age, sex: p.sex, child, infant, preg: !!(p.preg || c.pt?.preg), elder: p.age >= 60 };
	const ga = p.sex === "P" && p.age >= 14 ? gaOf(d, pt.preg) : 0;
	if (ga > 0) pt.preg = true;
	const [tdS, hr, rr, temp, spo] = c.ttv;
	const sys = /tidak terukur/.test(tdS) ? 0 : parseInt(tdS, 10) || 120;
	const fever = temp >= 37.8, shock = (sys > 0 && sys < 90) || /tidak terukur/.test(tdS) || (hr > 130 && sys < 100), hypox = (spo > 0 && spo < 94) || rr >= 30;
	const ddx = ddxOf(d, c, p.sex);
	const seed = hash(key);
	const H = buildHx(d, pt, { unit: c.unit, cc: c.cc, fever, shock, hypox, dead: c.dead, seed, ddx });
	// kasus kurasi: jawaban tulisan tangan diutamakan
	const lock = new Set<string>();
	if (c.hx && !c.gen) {
		for (const [k, [t0, kk]] of Object.entries(c.hx)) {
			const t = t0.replace(/^(?:kata|menurut) (?:ibunya|ayahnya|keluarganya|keluarga|istrinya|suaminya|pengantar|anaknya|orang tuanya)\s*:\s*/i, "");
			const ids = HX_LEGACY[k] ?? (HX_BY_ID[k] ? [k] : []);
			const neg = /^(?:tidak|belum|tanpa|bukan)\b/i.test(t.trim());
			// "Tidak ada asma, DM, atau penyakit jantung." → semua yang disebut disangkal
			const listNeg = neg && !/\b(?:tetapi|tapi|namun|kecuali|hanya|selain)\b/i.test(t);
			let used = false;
			for (const id of ids) {
				const tag = HX_BY_ID[id]?.tag ?? id;
				// polaritas per gejala: disebut positif, disebut tetapi disangkal, atau tidak disebut
				const re = MENTION[id];
				const pol = re ? (listNeg ? (re.test(t) ? -1 : 0) : posMatch(t, re) ? 1 : re.test(t) ? -1 : 0) : ids.length === 1 || ids[0] === id ? (neg ? -1 : 1) : 0;
				if (!pol) continue;
				H.qa[id] = [t.charAt(0).toUpperCase() + t.slice(1), kk ? (pol < 0 ? 1 : 2) : 0, `${tag.replace(/ \([^)]*\)$/, "")} (${pol < 0 ? "−" : "+"})`];
				lock.add(id);
				used = true;
			}
			if (!used && ids[0]) { H.qa[ids[0]] = [t.charAt(0).toUpperCase() + t.slice(1), kk ? (neg ? 1 : 2) : 0, `${HX_BY_ID[ids[0]]?.tag ?? ids[0]} (${neg ? "−" : "+"})`]; lock.add(ids[0]); }
		}
	}
	// kasus kurasi: gejala positif dari teks penyakit umum yang tidak didukung cerita kasus (sering berasal dari DD,
	// komplikasi, atau faktor risiko umum) dianggap tidak ada — cerita kasus kurasi adalah acuan
	if (c.hx && !c.gen && !c.dead) {
		const curTxt = [c.cc, ...Object.values(c.hx).map((v) => v[0])].join(" ");
		const prio = new Map<string, number>();
		for (const f of symptomsOf(d, pt, c.unit, c.cc)) if (!prio.has(f.id)) prio.set(f.id, f.prio);
		for (const [id, v] of Object.entries(H.qa)) {
			if (lock.has(id) || /^(?:ku_|rps_)/.test(id) || id === H.prim || !/\(\+\)$/.test(v[2])) continue;
			const re = MENTION[id];
			if (re && posMatch(curTxt, re)) continue;
			const pr = prio.get(id);
			if (pr != null && pr < 1.5) continue;
			H.qa[id] = [negAnswerOf(id, pt), 0, v[2].replace(/\(\+\)$/, "(−)")];
		}
	}
	// kasus kurasi: cerita pembuka memakai keluhan utama tulisan tangan (sudah bahasa pasien)
	if (!c.gen && c.cc && !c.dead && !lock.has("ku_cerita")) {
		const cc0 = c.cc.replace(/\.$/, "");
		H.qa.ku_cerita = [`Begini, Dok, ${child ? "anak saya… " : ""}${/^[A-Z]{2}/.test(cc0) ? cc0 : cc0.charAt(0).toLowerCase() + cc0.slice(1)}.`, 2, "riwayat keluhan"];
	}
	const P = buildPf(d, { age: p.age, sex: p.sex, child, infant, preg: pt.preg, elder: pt.elder, ga }, { unit: c.unit, fever, shock, hypox, dead: c.dead, ttv: c.ttv, seed: seed ^ 0x9e3779b9, ddx, legacy: !c.gen ? c.pf : undefined });
	let st = (seed ^ 0x51ed) | 0;
	const r2 = () => { st = (st + 0x6d2b79f5) | 0; let t = Math.imul(st ^ (st >>> 15), 1 | st); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const ov = applyOverlays(d, { age: p.age, sex: p.sex, child }, ga, H.qa, P.ex, r2, { lock, cc: c.cc, curated: !c.gen, pfLock: P.lock });
	const out: Enriched = { qa: H.qa, ex: P.ex, body: P.body, job: H.ident.job, prim: H.prim, cc: ov.site ? `${ov.site.charAt(0).toUpperCase() + ov.site.slice(1)} sakit dan bengkak setelah ${H.qa.ros_trauma?.[0].replace(/^Iya, Dok, tadi /, "").replace(/\.$/, "") ?? "cedera"}` : H.cc, ddx: ddx.map((x) => x.id), ga };
	if (CACHE.size > 60) CACHE.clear();
	CACHE.set(key, out);
	return out;
}
export const _dbgByName = (n: string) => byName(n)?.id;
/** Data bank untuk mesin game (dipasang lewat bridge). */
export const KLINIS_BANK = { hx: HX_BANK, hxCats: HX_CATS, pf: PF_BANK.map((x) => ({ ...x, re: undefined })), pfRegs: PF_REGS, tech: TECH_NAME };
