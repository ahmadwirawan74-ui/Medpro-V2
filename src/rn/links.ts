/**
 * MedPro 5.13 — menyambungkan catatan RemNote dengan MedPro:
 * • nama obat & pemeriksaan fisik di dalam catatan → tautan ke halaman Obat / Pemeriksaan fisik (dan sebaliknya)
 * • sub-judul catatan (Etiologi, Manifestasi klinis, Tatalaksana…) → bab yang sama di "Materi lengkap"
 * • tautan manual penyakit (tambah/lepas) yang tetap ada walau impor ulang, + saran untuk topik yang belum tertaut
 * • catatan OSCE & daftar "Hal yang perlu dipelajari" → target belajar
 * Modul ini tidak memakai obsidian (kecuali lewat pemanggil) agar mudah diuji.
 */
import { DISEASES } from "../med-dis";
import { DRUGS } from "../med-data";
import { PFM } from "../med-pf-skdi";
import { segText } from "./convert";
import { fold, genericTitle, matchTitle } from "./match";
import type { RnPack, RnTopic, Seg } from "./types";
import { linkOverrides } from "../fc/store";

// ------------------------------------------------------------------ tautan manual
/** Terapkan tautan manual (per id rem) di atas tautan otomatis. */
export function applyOverrides(pk: RnPack) {
	const auto = (pk as RnPack & { auto?: RnTopic[] }).auto ?? pk.topics.map((t) => ({ n: t.n, dz: [...t.dz] }));
	(pk as RnPack & { auto?: RnTopic[] }).auto = auto;
	const ov = linkOverrides();
	if (!ov.size || !pk.rid) { pk.topics = auto.map((t) => ({ n: t.n, dz: [...t.dz] })); return; }
	const byRid = new Map<string, number>(); pk.rid.forEach((r, i) => byRid.set(r, i));
	const m = new Map<number, Set<string>>(); for (const t of auto) m.set(t.n, new Set(t.dz));
	for (const [rid, o] of ov) {
		const n = byRid.get(rid); if (n === undefined) continue;
		const s = m.get(n) ?? new Set<string>();
		for (const d of o.del) s.delete(d);
		for (const d of o.add) s.add(d);
		m.set(n, s);
	}
	pk.topics = [...m].filter(([, s]) => s.size).map(([n, s]) => ({ n, dz: [...s] })).sort((a, b) => a.n - b.n);
}
/** Penyakit tertaut pada satu node (otomatis + manual). */
export const linksOf = (pk: RnPack, n: number) => pk.topics.find((t) => t.n === n)?.dz ?? [];
/** Saran penyakit untuk judul yang belum tertaut: pencocok + kemiripan kata. */
export function suggestDz(title: string, n = 4): string[] {
	const direct = matchTitle(title, { loose: true });
	const ws = new Set(fold(title).split(" ").filter((w) => w.length >= 4));
	if (!ws.size) return direct.slice(0, n);
	const sc: [number, string][] = [];
	for (const d of DISEASES) {
		const dw = new Set(fold(`${d.name} ${d.en ?? ""}`).split(" ").filter((w) => w.length >= 4));
		let k = 0; for (const w of ws) if (dw.has(w) || [...dw].some((x) => x.length >= 6 && (x.startsWith(w) || w.startsWith(x)))) k++;
		if (k) sc.push([k / Math.sqrt(dw.size + 1), d.id]);
	}
	sc.sort((a, b) => b[0] - a[0]);
	return [...new Set([...direct, ...sc.map((x) => x[1])])].slice(0, n);
}
/** Topik besar yang belum tertaut ke penyakit mana pun (untuk ditautkan manual). */
export function unlinkedHeadings(pk: RnPack, max = 60): { n: number; size: number }[] {
	const N = pk.nodes.length; const size = new Int32Array(N).fill(1);
	for (let i = N - 1; i >= 0; i--) { const p = pk.nodes[i].p; if (p >= 0) size[p] += size[i]; }
	const linked = new Set(pk.topics.map((t) => t.n));
	const under = new Uint8Array(N);
	for (let i = 0; i < N; i++) { const p = pk.nodes[i].p; if (linked.has(i) || (p >= 0 && under[p])) under[i] = 1; }
	const depth = new Int32Array(N); for (let i = 0; i < N; i++) { const p = pk.nodes[i].p; depth[i] = p >= 0 ? depth[p] + 1 : 0; }
	const out: { n: number; size: number }[] = [];
	for (let i = 0; i < N; i++) {
		if (under[i] || depth[i] < 2 || size[i] < 6 || pk.nodes[i].v) continue;
		const t = segText(pk, pk.nodes[i].k); if (!t || t.length > 80 || genericTitle(t)) continue;
		// hanya judul tingkat tertinggi yang belum tertaut
		let p = pk.nodes[i].p; let up = false; while (p >= 0) { if (out.length && out.some((o) => o.n === p)) { up = true; break; } p = pk.nodes[p].p; }
		if (!up) out.push({ n: i, size: size[i] });
	}
	return out.sort((a, b) => b.size - a.size).slice(0, max);
}

// ------------------------------------------------------------------ istilah obat & pemeriksaan fisik
export interface Term { kind: "obat" | "pf"; id: string; name: string }
let TERMS: Map<string, Term> | null = null;
const LIGHT = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const DRUG_SKIP = new Set(["natrium", "kalium", "asam", "garam", "larutan", "tablet", "sirup", "salep", "krim", "injeksi", "air", "oksigen", "vitamin", "zat", "besi"].map(fold));
/** Istilah pemeriksaan fisik bernama (eponim & teknik khas) — dicari ke materi Pemeriksaan fisik yang memuatnya. */
const PF_TERMS = ["Achilles", "Amsler", "Apgar", "Auspitz", "Babinski", "Blumberg", "Brudzinski", "Buerger", "Carvallo", "Chvostek", "Denver", "Dermografisme", "Diaskopi", "Disdiadokinesis", "Finkelstein", "Froment", "Fukuda", "Funduskopi", "Glabela", "Glasgow Coma Scale", "GCS", "Gowers", "Hirschberg", "Hoffmann", "Homan", "Ishihara", "Jendrassik", "Kernig", "Kaku kuduk", "Klonus", "Köbner", "Lachman", "Lasègue", "Leopold", "Luthy", "Moro", "Murphy", "Myerson", "Nikolsky", "Obturator", "Palmomental", "Patrick", "Kontra Patrick", "Pemberton", "Perthes", "Phalen", "Pinhole", "Psoas", "Quincke", "Rebound", "Rinne", "Romberg", "Rovsing", "Rumple Leede", "Tourniquet", "Schiøtz", "Schober", "Schwabach", "Shifting dullness", "Simmonds", "Snout", "Spurling", "Thomas", "Thompson", "Tinel", "Traube", "Trendelenburg", "Tromner", "Trousseau", "Weber", "McBurney", "McMurray", "Alvarado", "Fremitus", "Transiluminasi", "Undulasi", "Ballottement", "Otoskopi", "Rinoskopi", "Laringoskopi", "Tonometri", "Konfrontasi", "Cover test", "Pitting", "Turgor", "Capillary refill", "CRT", "JVP", "Tekanan vena jugularis", "Iktus kordis", "Pulsus paradoksus", "Ronki", "Wheezing", "Mengi", "Stridor", "Gallop", "Murmur", "Bruit", "Thrill", "Asteriksis", "Ikterik", "Sianosis", "Clubbing", "Jari tabuh", "Kussmaul", "Cheyne Stokes", "Battle sign", "Raccoon eyes", "Doll's eye", "Refleks cahaya", "Refleks kornea", "Refleks fisiologis", "Refleks patologis", "Gerakan bola mata", "Visus", "Lapang pandang", "Garpu tala", "Ortolani", "Barlow", "Galeazzi", "Allen test", "Tes Allen"];
function terms(): Map<string, Term> {
	if (TERMS) return TERMS;
	const m = new Map<string, Term>();
	const put = (raw: string, t: Term) => { const k = fold(raw); if (k.length < 4 || DRUG_SKIP.has(k) || genericTitle(raw)) return; if (!m.has(k)) m.set(k, t); };
	for (const d of DRUGS) {
		const t: Term = { kind: "obat", id: d.id, name: d.name };
		put(d.name, t); for (const a of d.alias ?? []) put(a, t);
		const words = d.name.split(/\s+/); if (words.length > 1) { const last = words[words.length - 1]; if (last.length >= 6) put(last, t); }
	}
	const pfText = PFM.map((x) => ({ x, n: LIGHT(x.name), s: LIGHT(x.steps.map((s) => s.join(" ")).join(" ")) }));
	for (const raw of PF_TERMS) {
		const q = LIGHT(raw); if (!q) continue;
		const hit = pfText.find((y) => y.n.includes(q)) ?? pfText.find((y) => new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(y.s));
		if (hit) put(raw, { kind: "pf", id: hit.x.id, name: hit.x.name });
	}
	TERMS = m; return m;
}
export interface Hit { a: number; b: number; t: Term }
const WORD = /[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9'’.-]*/g;
/** Cari istilah obat/pemfis dalam teks (posisi karakter). */
export function scanTerms(text: string): Hit[] {
	const T = terms(); const toks: { a: number; b: number; w: string }[] = [];
	for (const m of text.matchAll(WORD)) toks.push({ a: m.index ?? 0, b: (m.index ?? 0) + m[0].length, w: m[0].replace(/[.'’-]+$/, "") });
	const out: Hit[] = [];
	for (let i = 0; i < toks.length; i++) {
		for (let n = 3; n >= 1; n--) {
			if (i + n > toks.length) continue;
			// jendela banyak kata tidak boleh diawali/diakhiri kata sambung ("dan parasetamol", "Rinne dan")
			if (n > 1 && (!fold(toks[i].w) || !fold(toks[i + n - 1].w))) continue;
			const k = fold(toks.slice(i, i + n).map((x) => x.w).join(" ")); const t = k ? T.get(k) : undefined;
			if (t) { out.push({ a: toks[i].a, b: toks[i].a + toks.slice(i, i + n).map((x) => x.w).join(" ").length, t }); i += n - 1; break; }
		}
	}
	return out;
}
/** Indeks balik: obat/pemfis → node catatan yang menyebutnya (sekali per paket). */
const REFS = new WeakMap<RnPack, { obat: Map<string, number[]>; pf: Map<string, number[]> }>();
export function noteRefs(pk: RnPack) {
	let r = REFS.get(pk); if (r) return r;
	r = { obat: new Map(), pf: new Map() };
	pk.nodes.forEach((n, i) => {
		const t = `${segText(pk, n.k)} ${segText(pk, n.v)}`; if (t.length < 4) return;
		for (const h of scanTerms(t)) { const mp = h.t.kind === "obat" ? r!.obat : r!.pf; const a = mp.get(h.t.id) ?? []; if (a[a.length - 1] !== i) a.push(i); mp.set(h.t.id, a); }
	});
	REFS.set(pk, r); return r;
}

// ------------------------------------------------------------------ sub-judul → bab Materi lengkap
const CH: [RegExp, string][] = [
	[/^(diagnosis banding|diagnosa banding|dd|ddx|diferensial)\b/, "ddx"],
	[/^(definisi|pengertian|deskripsi|gambaran umum)\b/, "inti"],
	[/^(epidemiologi|etiologi|penyebab|faktor (risiko|resiko|predisposisi)|insiden|prevalensi|transmisi|penularan|vektor|agen|kuman|patogen|cara penularan|reservoir)/, "epi"],
	[/^(patofisiologi|patogenesis|mekanisme|patologi|histopatologi)/, "pato"],
	[/^(manifestasi|gejala|keluhan|anamnesis|gambaran klinis|tanda (dan|&)? ?gejala|klinis|presentasi|subjektif)/, "klinis"],
	[/^(pemeriksaan fisik|pf|temuan objektif|temuan fisik|objektif|status lokalis|status generalis|inspeksi|palpasi|perkusi|auskultasi|tanda khas)\b/, "pf"],
	[/^(diagnosis|diagnosa|pemeriksaan penunjang|penunjang|laboratorium|lab|radiologi|gold standard|baku emas|kriteria diagnosis|pemeriksaan lab|pemeriksaan tambahan|temuan (lab|radiologi)|imaging|ekg)\b/, "dx"],
	[/^(klasifikasi|derajat|stadium|grade|grading|tipe|kategori|staging|kriteria)\b/, "klas"],
	[/^(tata ?laksana|terapi|pengobatan|treatment|manajemen|penanganan|farmakologi|non ?farmakologi|medikamentosa|obat|tindakan|operasi|operatif|dosis)/, "tx"],
	[/^(edukasi|pencegahan|prevensi|konseling|kie|promosi|vaksin|imunisasi|follow ?up|pemantauan|monitoring|kontrol|modifikasi gaya hidup)/, "edu"],
	[/^(komplikasi|prognosis|sekuele|sekuel)/, "komp"],
	[/^(rujuk|kriteria rujukan|indikasi rujuk|tanda bahaya|red flag|kegawatan|indikasi rawat)/, "rujuk"],
	[/^(kasus|contoh kasus|soal|vignette)\b/, "kasus"],
	[/^(high ?yield|mnemonik|tips|catatan penting|key ?point|poin penting|pearls?)\b/, "pearl"],
];
export const chapterOf = (title: string): string | undefined => { const s = LIGHT(title); for (const [re, id] of CH) if (re.test(s)) return id; return undefined; };
/** Untuk penyakit: bab → node sub-judul catatan; sisanya di "lain". */
export function chapterNotes(pk: RnPack, dzId: string): Map<string, number[]> {
	const out = new Map<string, number[]>();
	const add = (k: string, n: number) => { const a = out.get(k) ?? []; a.push(n); out.set(k, a); };
	for (const t of pk.topics.filter((x) => x.dz.includes(dzId))) {
		const walk = (n: number, depth: number) => {
			for (const c of pk.nodes[n].c ?? []) {
				const title = segText(pk, pk.nodes[c].k);
				const ch = chapterOf(title);
				if (ch) add(ch, c);
				else if (depth === 0 && pk.nodes[c].c?.length && LIGHT(title) === LIGHT(segText(pk, pk.nodes[n].k))) walk(c, 1); // judul ganda ("Gagal Jantung" › "Gagal Jantung")
				else if (depth === 0) add("lain", c);
			}
		};
		walk(t.n, 0);
	}
	return out;
}

// ------------------------------------------------------------------ OSCE & target belajar
const OSCE_RE = /\b(osce|stase|station)\b/i;
const TARGET_RE = /(hal yang perlu dipelajari|perlu dipelajari|belum dikuasai|to ?do|target belajar|yang harus dipelajari)/i;
/** Node catatan OSCE (judul berisi "OSCE") dan seluruh isinya. */
export function osceNodes(pk: RnPack): number[] {
	const out: number[] = [];
	pk.nodes.forEach((n, i) => { if (OSCE_RE.test(segText(pk, n.k)) && (n.c?.length ?? 0) > 0) out.push(i); });
	return out;
}
export interface Target { rid: string; n: number; title: string; dz: string[] }
/** Node daftar "Hal yang perlu dipelajari" pertama (−1 bila tidak ada). */
export const targetNode = (pk: RnPack) => pk.nodes.findIndex((n) => TARGET_RE.test(segText(pk, n.k)));
/** Daftar "Hal yang perlu dipelajari" (atau sejenisnya) di RemNote → target belajar. */
export function targetsOf(pk: RnPack): Target[] {
	const out: Target[] = [];
	pk.nodes.forEach((n, i) => {
		if (!TARGET_RE.test(segText(pk, n.k))) return;
		for (const c of n.c ?? []) { const title = segText(pk, pk.nodes[c].k); if (!title) continue; out.push({ rid: pk.rid?.[c] ?? `n${c}`, n: c, title, dz: matchTitle(title, { loose: true }) }); }
	});
	return out;
}
/** Bagian teks yang mengandung istilah → potongan [teks, istilah?] untuk dirender sebagai tautan. */
export function splitTerms(s: string): (string | Hit)[] {
	const hs = scanTerms(s); if (!hs.length) return [s];
	const out: (string | Hit)[] = []; let at = 0;
	for (const h of hs) { if (h.a > at) out.push(s.slice(at, h.a)); out.push(h); at = h.b; }
	if (at < s.length) out.push(s.slice(at));
	return out;
}
export const isSeg = (x: unknown): x is Seg => typeof x === "string" || (!!x && typeof x === "object");
