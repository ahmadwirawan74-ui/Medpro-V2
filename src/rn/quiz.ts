/**
 * MedPro 5.12 — soal pilihan ganda dari catatan RemNote ("label :: jawaban").
 * Pengecoh diambil dari jawaban catatan lain berlabel sama (mis. "Etiologi" penyakit lain), lalu yang mirip panjangnya.
 * Modul murni (tanpa obsidian).
 */
import { segText } from "./convert";
import { fold, genericTitle } from "./match";
import type { RnPack } from "./types";

export interface RnFact { n: number; q: string; a: string; ctx: string; lab: string }
export interface RnMcq { n: number; q: string; sub: string; opts: string[]; ans: number }

let END_FOR: RnPack | null = null; let END: Int32Array = new Int32Array(0);
/** Indeks akhir (eksklusif) subpohon tiap node — node disimpan pra-urut, jadi subpohon = rentang. */
export function subEnd(pk: RnPack): Int32Array {
	if (END_FOR === pk) return END;
	const N = pk.nodes.length; const size = new Int32Array(N).fill(1);
	for (let i = N - 1; i >= 0; i--) { const p = pk.nodes[i].p; if (p >= 0) size[p] += size[i]; }
	const e = new Int32Array(N); for (let i = 0; i < N; i++) e[i] = i + size[i];
	END_FOR = pk; END = e; return e;
}
export const inRanges = (i: number, rs: [number, number][]) => rs.some(([a, b]) => i >= a && i < b);
export function rangesOf(pk: RnPack, nodes: number[]): [number, number][] { const e = subEnd(pk); return nodes.map((n) => [n, e[n]] as [number, number]); }

/** Judul konteks terdekat yang bukan label umum (mis. "Trakoma" untuk "Etiologi :: …"). */
export function contextOf(pk: RnPack, i: number): string {
	let p = pk.nodes[i]?.p ?? -1; let g = 0;
	while (p >= 0 && g++ < 40) { const t = segText(pk, pk.nodes[p].k); if (t && t.length <= 80 && !genericTitle(t)) return t; p = pk.nodes[p].p; }
	return "";
}
const hasImg = (s: unknown[] | undefined) => !!s?.some((x) => typeof x === "object" && x !== null && "m" in (x as object));

let FACTS_FOR: RnPack | null = null; let FACTS: RnFact[] = [];
export function allFacts(pk: RnPack): RnFact[] {
	if (FACTS_FOR === pk) return FACTS;
	const out: RnFact[] = [];
	pk.nodes.forEach((nd, i) => {
		if (nd.pt || !nd.v || hasImg(nd.k)) return;
		const q = segText(pk, nd.k); const a = segText(pk, nd.v);
		if (q.length < 2 || q.length > 90 || a.length < 1 || a.length > 160) return;
		if (/^(ya|tidak|yes|no|\+|-|\(\+\)|\(-\))$/i.test(a.trim())) return;
		out.push({ n: i, q, a, ctx: contextOf(pk, i), lab: fold(q) });
	});
	FACTS_FOR = pk; FACTS = out; return out;
}

const shuf = <T,>(a: T[], r: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** Buat soal dari fakta dalam rentang (atau seluruh paket). */
export function buildMcq(pk: RnPack, ranges: [number, number][] | null, n = 10, r: () => number = Math.random): RnMcq[] {
	const all = allFacts(pk);
	const pool = ranges ? all.filter((f) => inRanges(f.n, ranges)) : all;
	const byLab = new Map<string, RnFact[]>(); const byPar = new Map<number, RnFact[]>();
	for (const f of all) {
		const a = byLab.get(f.lab); if (a) a.push(f); else byLab.set(f.lab, [f]);
		const p = pk.nodes[f.n].p; const b = byPar.get(p); if (b) b.push(f); else byPar.set(p, [f]);
	}
	const sib = (p: number) => (p >= 0 ? byPar.get(p) ?? [] : []);
	const out: RnMcq[] = []; const usedA = new Set<string>();
	for (const f of shuf(pool, r)) {
		if (out.length >= n) break;
		const af = fold(f.a); if (!af || usedA.has(af)) continue;
		const bad = (x: RnFact) => { const xf = fold(x.a); return !xf || xf === af || xf.includes(af) || af.includes(xf); };
		const seen = new Set<string>([af]); const dist: string[] = [];
		const take = (cands: RnFact[]) => { for (const x of shuf(cands, r)) { if (dist.length >= 3) return; const xf = fold(x.a); if (bad(x) || seen.has(xf)) continue; seen.add(xf); dist.push(x.a); } };
		// pengecoh terbaik: saudara satu induk (mis. NYHA I–IV, warm/cold), lalu label sama di topik lain, lalu sepupu
		const par = pk.nodes[f.n].p; const gp = par >= 0 ? pk.nodes[par].p : -1;
		take(sib(par).filter((x) => x.n !== f.n));
		take((byLab.get(f.lab) ?? []).filter((x) => x.n !== f.n));
		if (dist.length < 3 && gp >= 0) for (const c of pk.nodes[gp].c ?? []) if (c !== par) take(sib(c));
		if (dist.length < 3) continue;
		const opts = shuf([f.a, ...dist], r);
		// label pendek ("Etiologi", "Vektor", "Gold standard") digabung dengan topiknya: "Vektor — Leptospirosis?"
		const short = genericTitle(f.q) || f.q.split(/\s+/).length <= 3;
		const q0 = f.q.replace(/[?:]\s*$/, "");
		out.push({ n: f.n, q: short && f.ctx ? `${q0} — ${f.ctx}?` : `${q0}?`, sub: short ? "" : f.ctx, opts, ans: opts.indexOf(f.a) });
		usedA.add(af);
	}
	return out;
}
