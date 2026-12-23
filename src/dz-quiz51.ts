/**
 * MedPro 5.1 — Mesin soal penyakit yang berfokus pada PENYAKITNYA (bukan kode ICD / tingkat SKDI):
 * kasus klinis → diagnosis, gambaran klinis khas, anamnesis kunci, patofisiologi, etiologi & faktor risiko,
 * interpretasi penunjang, pembeda diagnosis banding, terapi & langkah tata laksana, komplikasi, tanda bahaya,
 * edukasi & pencegahan. Pengecoh diambil dari penyakit lain dan disaring agar tidak ikut benar.
 * Modul murni (tanpa obsidian): dipakai kuis per penyakit, uji cepat per bab, Arena, dan skrip validasi.
 */
import { DISEASES, Disease } from "./med-dis";
import { PLUS } from "./dz-plus-all";
import { patoMap } from "./dz-pato";
import { deepOf, findDisease, qa, redFlagsOf, splitTop } from "./dz51/index";

const DANGER = /syok|sepsis|kesadaran|gcs|sesak|hipoksia|sianosis|kejang|perdarahan|hipotensi|takikardia berat|koma|gagal|henti|stridor|apnea|letargi|dehidrasi berat|tidak bisa minum|rujuk|segera|darurat|kritis|berat|abses|perforasi|peritonitis|nekrosis|ruptur|eklamsia|bunuh diri/i;

export type QKind = "Kasus" | "Diagnosis" | "Definisi" | "Klinis" | "Anamnesis" | "Pembeda" | "Patofisiologi" | "Etiologi" | "Penunjang" | "Terapi" | "Langkah" | "Komplikasi" | "Tanda bahaya" | "Edukasi" | "Pencegahan";
export interface DzQ { kind: QKind; q: string; sub?: string; opts: string[]; ans: number; why: string; dz: string }
export interface DzTF { kind: QKind; s: string; v: boolean; why: string; dz: string }
export type Rnd = () => number;

export const KIND_IC: Record<QKind, string> = { Kasus: "🩺", Diagnosis: "🎯", Definisi: "📖", Klinis: "🤒", Anamnesis: "🗣️", Pembeda: "⚖️", Patofisiologi: "🧠", Etiologi: "🦠", Penunjang: "🧪", Terapi: "💊", Langkah: "🪜", Komplikasi: "⚠️", "Tanda bahaya": "🚨", Edukasi: "💬", Pencegahan: "🛡️" };

/** Jenis soal → bab "Materi lengkap" untuk tombol "pelajari bab ini". */
export const KIND_CH: Record<QKind, string> = { Kasus: "kasus", Diagnosis: "klinis", Definisi: "inti", Klinis: "klinis", Anamnesis: "klinis", Pembeda: "ddx", Patofisiologi: "pato", Etiologi: "epi", Penunjang: "dx", Terapi: "tx", Langkah: "tx", Komplikasi: "komp", "Tanda bahaya": "rujuk", Edukasi: "edu", Pencegahan: "edu" };

// ------------------------------------------------------------------ util
export function rng(seed: number): Rnd { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x % 1_000_000) / 1_000_000; }; }
const shuf = <T,>(a: T[], r: Rnd) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const nz = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set("yang dan atau dengan pada untuk dari di ke ini itu bila jika tidak ada akan lebih sering dapat bisa oleh karena serta juga sebagai hari mg kali per tanpa saat setelah sebelum harus perlu pasien penyakit dosis atas bawah satu dua tiga minggu bulan tahun jam menit sampai hingga sesuai terutama umumnya biasanya disertai tanda gejala".split(" "));
const words = (s: string) => new Set(nz(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w)));
/** Koefisien tumpang-tindih (irisan / himpunan terkecil). */
function overlap(a: Set<string>, b: Set<string>) { if (!a.size || !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / Math.min(a.size, b.size); }
export const clip = (s: string, n = 150) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/[ ,;:(]+\S*$/, "") + "…" : t; };
const trimDot = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.;:,]+$/, "");
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nameWords = (d: Disease) => [d.name, d.en ?? "", d.name.replace(/\s*\(.*?\)\s*/g, " ")].join(" ").split(/[\s,()/–—&-]+/).filter((w) => w.length >= 5);
/** 5.4: kata umum di nama penyakit yang TIDAK disamarkan (agar petunjuk tetap terbaca, mis. "bayi baru lahir"). */
const MASK_KEEP = new Set(("gangguan penyakit sindrom sindroma infeksi akut kronik kronis primer sekunder kongenital bawaan sejak lahir bayi baru anak dewasa lansia " +
	"neonatus neonatal wanita pria hamil kehamilan ringan sedang berat tanpa dengan disertai akibat karena pada yang dan atau tipe jenis derajat stadium fase lokal " +
	"umum sistemik generalisata multipel tunggal kiri kanan bilateral unilateral atas bawah dalam luar tengah kelainan lesi benda asing luka cedera trauma " +
	"demam nyeri sakit batuk sesak gatal kejang perdarahan pembesaran penurunan peningkatan kekurangan kelebihan defisiensi keracunan gigitan sengatan " +
	"saluran kelenjar jantung paru ginjal hati kulit mata telinga hidung tenggorok darah tulang sendi otot saraf otak perut usus lambung kandung kemih kelamin " +
	"payudara rahim leher kepala wajah mulut gigi lidah kaki tangan jari punggung pinggul dada vagina penis kronik-eksaserbasi pasca post akut-kronik " +
	"disease syndrome acute chronic infection congenital neonatal newborn primary secondary with without type disorder injury loss failure").split(" "));
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MASK = "[…]";
/** Samarkan nama diagnosis di petunjuk kasus: frasa nama lengkap, singkatan, dan kata khasnya saja (bukan kata umum). */
export function maskName(text: string, d: Disease): string {
	const core = d.name.replace(/\s*\(.*?\)\s*/g, " ").trim();
	const phrases = [core, d.en ?? ""].filter((p) => p.length >= 5);
	const toks = new Set<string>();
	for (const m of d.name.matchAll(/\(([^)]{2,40})\)/g)) { const inner = m[1].trim(); if (/^[A-Z0-9][A-Z0-9 .-]{1,12}$/.test(inner)) toks.add(inner); }
	const coreWords = new Set(core.split(/[\s,()/–—&;:]+/));
	for (const w of [core, d.en ?? "", ...[...d.name.matchAll(/\(([^)]*)\)/g)].map((m) => m[1])].join(" ").split(/[\s,()/–—&;:]+/)) {
		const t = w.replace(/^[-'’]+|[-'’]+$/g, "");
		if (t.length < 3 || MASK_KEEP.has(t.toLowerCase())) continue;
		if (/^[A-Z0-9-]{2,}$/.test(t) || t.length >= 5 || (t.length === 4 && coreWords.has(w))) toks.add(t);
	}
	let s = text;
	for (const p of phrases) s = s.replace(new RegExp(escRe(p), "gi"), MASK);
	for (const t of [...toks].sort((a, b) => b.length - a.length)) s = s.replace(new RegExp(`(?<![A-Za-zÀ-ÿ0-9])${escRe(t)}${t.length <= 4 ? "(?![A-Za-zÀ-ÿ0-9])" : "[A-Za-zÀ-ÿ]*"}`, "gi"), MASK);
	// beberapa samaran berurutan → satu
	return s.replace(/\[…\](?:[\s/&-]*\[…\])+/g, MASK);
}

/** Ambil pengecoh: berbeda dari jawaban, tidak tumpang tindih dengan butir benar penyakit, panjang mirip. */
function distract(ans: string, truths: string[], pool: string[], r: Rnd, n = 3, ban: string[] = []): string[] {
	const aw = words(ans); const tw = truths.map(words); const bw = ban.map((b) => nz(b)).filter((b) => b.length > 3);
	const L = ans.length;
	const cands: { s: string; sc: number }[] = [];
	const seen = new Set<string>([nz(ans)]);
	for (const raw of shuf(pool, r).slice(0, 400)) {
		const s = clip(raw);
		const k = nz(s);
		if (!k || k.length < 8 || seen.has(k)) continue;
		const w = words(s);
		if (overlap(w, aw) >= 0.5 || tw.some((t) => overlap(w, t) >= 0.5)) continue;
		if (bw.some((b) => k.includes(b))) continue;
		seen.add(k);
		cands.push({ s, sc: Math.abs(Math.log((s.length + 10) / (L + 10))) + r() * 0.35 });
		if (cands.length >= 40) break;
	}
	const out: string[] = [];
	for (const c of cands.sort((a, b) => a.sc - b.sc)) { if (out.some((o) => overlap(words(o), words(c.s)) >= 0.6)) continue; out.push(c.s); if (out.length >= n) break; }
	return out;
}
function mk(kind: QKind, d: Disease, q: string, ans: string, dist: string[], why: string, r: Rnd, sub?: string): DzQ | null {
	if (dist.length < 3) return null;
	const a = trimDot(clip(ans));
	const opts = shuf([a, ...dist.slice(0, 3).map(trimDot)], r);
	return { kind, q, sub, opts: opts.map(cap1), ans: opts.indexOf(a), why: why.replace(/([.!?…])\.+/g, "$1").replace(/\s+\./g, "."), dz: d.id };
}

// ------------------------------------------------------------------ data per penyakit
const sysPeers = (d: Disease, pool: Disease[]) => pool.filter((x) => x.id !== d.id && x.sys === d.sys);
const others = (d: Disease, pool: Disease[]) => pool.filter((x) => x.id !== d.id && x.sys !== d.sys);
const mixed = (d: Disease, pool: Disease[], r: Rnd) => { const a = sysPeers(d, pool); const b = others(d, pool); return [...shuf(a, r).slice(0, 60), ...shuf(b, r).slice(0, 80)]; };
const allKomp = (d: Disease) => [...(d.komp ?? []), ...deepOf(d).x.komp];
const allKlinis = (d: Disease) => [...d.klinis, ...deepOf(d).x.klinis];
const patoSteps = (d: Disease) => { const v = deepOf(d); return v.man.pato ? v.x.pato : patoMap(d).m; };
const anamAns = (d: Disease) => deepOf(d).x.anam.map((s) => qa(s)).filter(([, a]) => a.length > 10).map(([q0, a]) => `${trimDot(q0)}: ${a}`);
const isT = (d: Disease) => d.lvl === "4" || d.lvl === "4A";
/** Pilihan nama penyakit: diagnosis banding yang ada di database lebih dulu, lalu penyakit sesistem. */
function nameOpts(d: Disease, pool: Disease[], r: Rnd): string[] {
	const bd = deepOf(d).x.bd.map(([n]) => findDisease(n, d.id)).filter((x): x is Disease => !!x && x.id !== d.id);
	const dd = d.ddx.map((n) => findDisease(n, d.id)).filter((x): x is Disease => !!x && x.id !== d.id);
	const names = [...new Set([...shuf([...bd, ...dd], r), ...shuf(sysPeers(d, pool), r), ...shuf(pool.filter((x) => x.id !== d.id), r).slice(0, 30)].map((x) => x.name))];
	const nd = nz(d.name);
	return names.filter((n) => { const k = nz(n); return k !== nd && !k.includes(nd) && !nd.includes(k); }).slice(0, 3);
}

type Gen = (d: Disease, pool: Disease[], r: Rnd) => DzQ | null;
const GEN: Record<QKind, Gen> = {
	Kasus: (d, pool, r) => {
		const k = deepOf(d).x.kasus; if (!k?.s) return null;
		return mk("Kasus", d, "Diagnosis yang paling mungkin adalah…", d.name, nameOpts(d, pool, r), `${clip(k.a, 320)}`, r, maskName(k.s, d));
	},
	Diagnosis: (d, pool, r) => {
		const kl = shuf(allKlinis(d), r).slice(0, 3).map((x) => clip(x, 100)); if (kl.length < 2) return null;
		return mk("Diagnosis", d, "Kumpulan gambaran klinis berikut paling sesuai dengan…", d.name, nameOpts(d, pool, r), `Gambaran tersebut khas untuk ${d.name}. ${clip(d.def, 200)}`, r, maskName(kl.join(" · "), d));
	},
	Definisi: (d, pool, r) => {
		const sub = maskName(clip(d.def, 230), d); if (sub.length < 40) return null;
		return mk("Definisi", d, "Pengertian berikut menggambarkan…", d.name, nameOpts(d, pool, r), `${d.name}: ${clip(d.def, 240)}`, r, sub);
	},
	Klinis: (d, pool, r) => {
		const kl = allKlinis(d); if (!kl.length) return null; const a = kl[Math.floor(r() * Math.min(4, kl.length))];
		return mk("Klinis", d, `Gambaran klinis yang khas pada ${d.name} adalah…`, a, distract(a, kl, mixed(d, pool, r).flatMap((x) => x.klinis.slice(0, 3)), r, 3, nameWords(d)), `Klinis khas ${d.name}: ${clip(kl.slice(0, 3).join("; "), 260)}.`, r);
	},
	Anamnesis: (d, pool, r) => {
		const v = deepOf(d); if (!v.man.anam) return null; const xs = anamAns(d); if (!xs.length) return null; const a = xs[Math.floor(r() * xs.length)];
		const pv = mixed(d, pool, r).flatMap((x) => (deepOf(x).man.anam ? anamAns(x) : x.klinis.slice(0, 2)));
		return mk("Anamnesis", d, `Pada anamnesis pasien yang diduga ${d.name}, temuan yang paling mendukung adalah…`, a, distract(a, [...xs, ...d.klinis], pv, r, 3, nameWords(d)), `Anamnesis terarah ${d.name}: ${clip(a, 220)}.`, r);
	},
	Pembeda: (d, pool, r) => {
		const rows = deepOf(d).x.bd.filter(([n, w]) => n.length > 3 && w.length >= 12); if (!rows.length) return null;
		const [n, w] = rows[Math.floor(r() * rows.length)];
		const pv = pool.filter((x) => x.id !== d.id).flatMap((x) => deepOf(x).x.bd.filter(([n2]) => nz(n2) !== nz(n)).map(([, w2]) => w2)).filter((x) => x.length >= 12);
		return mk("Pembeda", d, `Ciri yang lebih mengarah ke ${n} (bukan ${d.name}) adalah…`, w, distract(w, [w], pv, r, 3, [...nameWords(d), n]), `${n} vs ${d.name}: ${clip(w, 220)}.`, r);
	},
	Patofisiologi: (d, pool, r) => {
		const st = patoSteps(d).filter((x) => x.length > 20); if (!st.length) return null; const a = st[Math.floor(r() * Math.min(3, st.length))];
		return mk("Patofisiologi", d, `Mekanisme yang berperan pada ${d.name} adalah…`, a, distract(a, st, others(d, pool).flatMap((x) => patoSteps(x).slice(0, 3)), r, 3, nameWords(d)), `Alur patofisiologi ${d.name}: ${clip(st.slice(0, 3).join(" → "), 260)}.`, r);
	},
	Etiologi: (d, pool, r) => {
		const et = d.etio.filter((x) => x.length > 8); if (!et.length) return null; const a = et[Math.floor(r() * Math.min(3, et.length))];
		return mk("Etiologi", d, `Penyebab atau faktor risiko yang tepat untuk ${d.name} adalah…`, a, distract(a, et, others(d, pool).flatMap((x) => x.etio.slice(0, 2)), r, 3, nameWords(d)), `Etiologi/faktor risiko ${d.name}: ${clip(et.slice(0, 4).join("; "), 240)}.`, r);
	},
	Penunjang: (d, pool, r) => {
		const pj = deepOf(d).x.pj;
		if (pj.length) {
			const [t, res] = pj[Math.floor(r() * pj.length)];
			const pv = pool.filter((x) => x.id !== d.id).flatMap((x) => deepOf(x).x.pj.map(([, b]) => b));
			const q = mk("Penunjang", d, `Pada ${d.name}, hasil ${trimDot(t)} yang khas adalah…`, res, distract(res, pj.map(([, b]) => b), pv.length > 20 ? pv : mixed(d, pool, r).flatMap((x) => x.lab ?? x.dx), r, 3, nameWords(d)), `${t}: ${clip(res, 220)}.`, r);
			if (q) return q;
		}
		const src = d.lab?.length ? d.lab : d.dx; if (!src.length) return null; const a = src[0];
		return mk("Penunjang", d, `Pemeriksaan atau kriteria diagnosis yang sesuai untuk ${d.name} adalah…`, a, distract(a, [...src, ...d.dx], mixed(d, pool, r).flatMap((x) => (x.lab?.length ? x.lab : x.dx).slice(0, 2)), r, 3, nameWords(d)), `Diagnosis ${d.name}: ${clip(d.dx.slice(0, 2).join("; "), 240)}.`, r);
	},
	Terapi: (d, pool, r) => {
		const pre = PLUS[d.id]?.pre ?? [];
		const a = isT(d) ? d.farm[0] : pre[0] ?? d.farm[0]; if (!a) return null;
		const truths = [...d.farm, ...pre, ...d.non];
		const pv = mixed(d, pool, r).flatMap((x) => [...x.farm.slice(0, 2), ...(PLUS[x.id]?.pre ?? []).slice(0, 1)]);
		const q = isT(d) ? `Tata laksana farmakologis yang tepat untuk ${d.name} adalah…` : `Terapi pendahuluan yang tepat sebelum merujuk pasien ${d.name} adalah…`;
		return mk("Terapi", d, q, a, distract(a, truths, pv, r, 3, nameWords(d)), `${d.name}: ${clip(a, 260)}.`, r);
	},
	Langkah: (d, pool, r) => {
		const v = deepOf(d); if (!v.man.tl || v.x.tl.length < 3) return null; const a = v.x.tl[0];
		const pv = others(d, pool).flatMap((x) => (deepOf(x).man.tl ? deepOf(x).x.tl.slice(0, 2) : x.farm.slice(0, 1)));
		return mk("Langkah", d, `Langkah PERTAMA yang paling tepat dalam tata laksana ${d.name} adalah…`, a, distract(a, v.x.tl, pv, r, 3, nameWords(d)), `Urutan tata laksana ${d.name}: ${clip(v.x.tl.slice(0, 4).map((x, i) => `${i + 1}) ${trimDot(x)}`).join(" "), 320)}`, r);
	},
	Komplikasi: (d, pool, r) => {
		const k = allKomp(d).filter((x) => x.length > 6); if (!k.length) return null; const a = k[Math.floor(r() * Math.min(4, k.length))];
		return mk("Komplikasi", d, `Komplikasi yang perlu diwaspadai pada ${d.name} adalah…`, a, distract(a, k, others(d, pool).flatMap((x) => (x.komp ?? []).slice(0, 2)), r, 3, nameWords(d)), `Komplikasi ${d.name}: ${clip(k.slice(0, 4).join("; "), 260)}.`, r);
	},
	"Tanda bahaya": (d, pool, r) => {
		const rf = redFlagsOf(d).filter((x) => x.length > 8 && !/^Komplikasi:/.test(x)); if (!rf.length) return null; const a = rf[Math.floor(r() * rf.length)];
		// pengecoh = gejala/temuan "biasa" penyakit itu sendiri (melatih membedakan keluhan rutin vs tanda bahaya)
		const mild = [...d.klinis, ...d.pf, ...deepOf(d).x.klinis].flatMap((x) => splitTop(x)).filter((x) => x.length > 12 && !DANGER.test(x));
		let dist = distract(a, rf, mild, r, 3, []);
		if (dist.length < 3) dist = [...dist, ...distract(a, [...rf, ...dist], others(d, pool).flatMap((x) => x.klinis.slice(0, 2)).filter((x) => !DANGER.test(x)), r, 3 - dist.length, nameWords(d))];
		return mk("Tanda bahaya", d, `Pada pasien ${d.name}, temuan mana yang merupakan TANDA BAHAYA (perlu ditangani/dirujuk segera)?`, a, dist, `Tanda bahaya ${d.name}: ${clip(rf.slice(0, 4).join("; "), 260)}. Pilihan lain adalah gejala yang umum ditemukan dan biasanya belum menandakan kegawatan.`, r);
	},
	Edukasi: (d, pool, r) => {
		const e = d.edu.filter((x) => x.length > 10); if (!e.length) return null; const a = e[Math.floor(r() * Math.min(3, e.length))];
		return mk("Edukasi", d, `Edukasi yang tepat untuk pasien ${d.name} adalah…`, a, distract(a, e, others(d, pool).flatMap((x) => x.edu.slice(0, 2)), r, 3, nameWords(d)), `Edukasi ${d.name}: ${clip(e.slice(0, 3).join("; "), 240)}.`, r);
	},
	Pencegahan: (d, pool, r) => {
		const bisa = (x: string) => x.length > 10 && !/^(Tidak (dapat|ada|perlu|selalu)|Umumnya|Hanya)/.test(x); const c = (PLUS[d.id]?.cegah ?? []).filter(bisa); if (!c.length) return null; const a = c[0];
		return mk("Pencegahan", d, `Upaya pencegahan yang tepat untuk ${d.name} adalah…`, a, distract(a, c, others(d, pool).flatMap((x) => (PLUS[x.id]?.cegah ?? []).filter(bisa).slice(0, 1)), r, 3, nameWords(d)), `Pencegahan ${d.name}: ${clip(c.join("; "), 240)}.`, r);
	},
};

/** Urutan pedagogis kuis per penyakit. */
const ORDER: QKind[] = ["Kasus", "Klinis", "Anamnesis", "Patofisiologi", "Etiologi", "Penunjang", "Pembeda", "Terapi", "Langkah", "Komplikasi", "Tanda bahaya", "Edukasi", "Pencegahan", "Definisi", "Diagnosis"];

/** Kuis lengkap satu penyakit (default 10 soal) — semua tentang penyakitnya. */
export function buildDzQuiz(d: Disease, seed: number, n = 10, pool: Disease[] = DISEASES): DzQ[] {
	const r = rng(seed * 7919 + d.id.length);
	const out: DzQ[] = [];
	for (const k of ORDER) { if (out.length >= n) break; const q = GEN[k](d, pool, r); if (q) out.push(q); }
	return out;
}
/** Satu soal uji cepat untuk sebuah bab (jenis pertama yang berhasil). */
export function chapterQ(d: Disease, kinds: QKind[], seed: number, pool: Disease[] = DISEASES): DzQ | null {
	const r = rng(seed * 104729 + d.id.length * 31);
	for (const k of shuf(kinds, r)) { const q = GEN[k](d, pool, r); if (q) return q; }
	return null;
}
/** Satu soal acak untuk Arena (kuis kilat) dari kumpulan penyakit. */
const ARENA_W: [QKind, number][] = [["Kasus", 3], ["Diagnosis", 2], ["Klinis", 3], ["Terapi", 2], ["Komplikasi", 1.5], ["Pembeda", 1.5], ["Etiologi", 1.5], ["Patofisiologi", 1], ["Penunjang", 1.5], ["Anamnesis", 1], ["Tanda bahaya", 1.5], ["Definisi", 1], ["Langkah", 1], ["Edukasi", 0.5]];
export function arenaDzQ(pool: Disease[], r: Rnd, fix?: Disease): DzQ | null {
	const tot = ARENA_W.reduce((a, [, w]) => a + w, 0);
	for (let i = 0; i < 30; i++) {
		const d = fix ?? pool[Math.floor(r() * pool.length)]; if (!d) return null;
		let x = r() * tot; let k: QKind = "Klinis"; for (const [kk, w] of ARENA_W) { x -= w; if (x <= 0) { k = kk; break; } }
		const q = GEN[k](d, pool.length >= 20 ? pool : DISEASES, r); if (q) return q;
	}
	return null;
}
/** Pernyataan benar/salah tentang penyakit (klinis, terapi, komplikasi, etiologi, patofisiologi). */
export function arenaDzTF(pool: Disease[], r: Rnd, fix?: Disease): DzTF | null {
	const FIELDS: [QKind, (x: Disease) => string[], (n: string, t: string) => string][] = [
		["Klinis", (x) => x.klinis.slice(0, 4), (n, t) => `Gambaran klinis ${n}: ${t}`],
		["Terapi", (x) => (isT(x) ? x.farm.slice(0, 2) : (PLUS[x.id]?.pre ?? x.farm).slice(0, 2)), (n, t) => `Tata laksana ${n}: ${t}`],
		["Komplikasi", (x) => (x.komp ?? []).slice(0, 3), (n, t) => `Komplikasi ${n}: ${t}`],
		["Etiologi", (x) => x.etio.slice(0, 3), (n, t) => `Penyebab/faktor risiko ${n}: ${t}`],
		["Patofisiologi", (x) => patoSteps(x).slice(0, 3), (n, t) => `Mekanisme ${n}: ${t}`],
	];
	for (let i = 0; i < 30; i++) {
		const d = fix ?? pool[Math.floor(r() * pool.length)]; if (!d) return null;
		const [kind, get, fmt] = FIELDS[Math.floor(r() * FIELDS.length)];
		const truth = get(d).filter((x) => x.length > 10); if (!truth.length) continue;
		if (r() < 0.5) { const t = truth[Math.floor(r() * truth.length)]; return { kind, s: fmt(d.name, clip(t, 140)), v: true, why: `Benar — ${clip(t, 200)}.`, dz: d.id }; }
		const peers = shuf(pool.filter((x) => x.id !== d.id), r).slice(0, 60);
		const f = distract(truth[0], truth, peers.flatMap(get), r, 1, nameWords(d))[0];
		if (!f) continue;
		return { kind, s: fmt(d.name, f), v: false, why: `Salah — pada ${d.name}: ${clip(truth.slice(0, 2).join("; "), 200)}.`, dz: d.id };
	}
	return null;
}
/** Petunjuk "kasus misteri" bertahap. */
export function mysteryClues(d: Disease): [string, string][] {
	const v = deepOf(d);
	const two = (a?: string[]) => (a ?? []).slice(0, 2).map((x) => clip(x, 120)).join(" · ");
	const an = v.man.anam ? anamAns(d) : [];
	const clues: [string, string][] = [
		["🗣️ Keluhan utama", maskName(two(d.klinis), d)],
		["❓ Anamnesis", maskName(two(an.length ? an : d.klinis.slice(2)), d)],
		["🩺 Pemeriksaan fisik", maskName(two(d.pf.length ? d.pf : d.klinis.slice(2)), d)],
		["🧪 Penunjang", maskName(v.x.pj.length ? v.x.pj.slice(0, 2).map(([a, b]) => `${a}: ${b}`).map((x) => clip(x, 120)).join(" · ") : two(d.lab?.length ? d.lab : d.dx), d)],
		["📊 Faktor risiko", maskName(two(d.etio.length ? d.etio : d.epi), d)],
	];
	return clues.filter(([, t]) => t.replace(/\[…\]/g, "").trim().length > 10);
}
export function mysteryOpts(d: Disease, pool: Disease[], r: Rnd): string[] { return nameOpts(d, pool.length >= 20 ? pool : DISEASES, r); }
