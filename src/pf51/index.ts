/**
 * MedPro 5.1 — indeks materi pemeriksaan fisik lengkap + mesin soal PF.
 * Modul murni (tanpa obsidian) agar dapat dipakai halaman PF, Arena, dan skrip validasi.
 */
import { PFM, PfMat } from "../med-pf-skdi";
import { PF_X } from "../pf-extra";
import type { PfDeep } from "./types";
import { PF_PARTS } from "./parts";
import { PFD_BARU } from "../isi/baru-pf";

export type { PfDeep, PfKasus } from "./types";
export const PF_DEEP: Record<string, PfDeep> = Object.assign({}, ...PF_PARTS, PFD_BARU);
export const pfDeep = (id: string): PfDeep | undefined => PF_DEEP[id];
export function pfCoverage() { const n = PFM.filter((m) => PF_DEEP[m.id]).length; return { n, total: PFM.length, pct: Math.round((n * 100) / PFM.length) }; }

// ------------------------------------------------------------------ soal PF
export type PfKind = "Interpretasi" | "Temuan" | "Langkah" | "Urutan" | "Kesalahan" | "Indikasi" | "Normal" | "Dasar";
export interface PfQ { kind: PfKind; q: string; sub?: string; opts: string[]; ans: number; why: string; pf: string }
export const PF_KIND_IC: Record<PfKind, string> = { Interpretasi: "🔍", Temuan: "👁️", Langkah: "🧭", Urutan: "🔢", Kesalahan: "⚠️", Indikasi: "📋", Normal: "✅", Dasar: "📖" };
type Rnd = () => number;
export function prng(seed: number): Rnd { let x = (seed >>> 0) || 7; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x % 1_000_000) / 1_000_000; }; }
const shuf = <T,>(a: T[], r: Rnd) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const nz = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const clip = (s: string, n = 150) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/[ ,;:(]+\S*$/, "") + "…" : t; };
const trimDot = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.;:,]+$/, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function pickN(ans: string, pool: string[], r: Rnd, n = 3, ban: string[] = []): string[] {
	const out: string[] = []; const seen = new Set([nz(ans), ...ban.map(nz)]);
	for (const p of shuf(pool, r)) { const k = nz(p); if (!k || k.length < 4 || seen.has(k) || k.includes(nz(ans)) || nz(ans).includes(k)) continue; seen.add(k); out.push(clip(p)); if (out.length >= n) break; }
	return out;
}
function mk(kind: PfKind, m: PfMat, q: string, ans: string, dist: string[], why: string, r: Rnd, sub?: string): PfQ | null {
	if (dist.length < 3) return null;
	const a = cap(trimDot(clip(ans)));
	const opts = shuf([a, ...dist.slice(0, 3).map((x) => cap(trimDot(x)))], r);
	return { kind, q, sub, opts, ans: opts.indexOf(a), why: why.replace(/([.!?…])\.+/g, "$1"), pf: m.id };
}
const salahOf = (m: PfMat) => [...(PF_DEEP[m.id]?.salah ?? []), ...(PF_X[m.g]?.salah ?? [])];
const GEN: Record<PfKind, (m: PfMat, r: Rnd) => PfQ | null> = {
	Interpretasi: (m, r) => { if (!m.abn.length) return null; const [f, mean] = m.abn[Math.floor(r() * m.abn.length)]; return mk("Interpretasi", m, `Pada ${m.name}, temuan “${f}” bermakna…`, mean, pickN(mean, PFM.filter((y) => y.id !== m.id).flatMap((y) => y.abn.map(([, b]) => b)), r, 3, m.abn.map(([, b]) => b)), `${f} → ${mean}.`, r); },
	Temuan: (m, r) => { if (!m.abn.length) return null; const [f, mean] = m.abn[Math.floor(r() * m.abn.length)]; return mk("Temuan", m, `Temuan ${m.name} mana yang mengarah ke: ${clip(trimDot(mean), 110)}?`, f, pickN(f, PFM.filter((y) => y.g !== m.g).flatMap((y) => y.abn.map(([a]) => a)), r, 3, m.abn.map(([a]) => a)), `${f} → ${mean}.`, r); },
	Langkah: (m, r) => { const st = m.steps.filter(([t]) => t.length >= 14); if (!st.length) return null; const [t, how] = st[Math.floor(r() * st.length)]; return mk("Langkah", m, "Langkah berikut adalah bagian dari pemeriksaan…", m.name, pickN(m.name, PFM.filter((y) => y.g !== m.g).map((y) => y.name), r), `${m.name}: ${t} — ${clip(how, 180)}`, r, t); },
	Urutan: (m, r) => { if (m.steps.length < 5) return null; const i = Math.floor(r() * (m.steps.length - 1)); const nx = m.steps[i + 1][0]; const others = m.steps.filter((_, j) => j !== i && j !== i + 1).map(([t]) => t); return mk("Urutan", m, `Pada ${m.name}, langkah yang dilakukan SETELAH “${m.steps[i][0]}” adalah…`, nx, pickN(nx, others, r, 3), `Urutan: ${m.steps.map(([t], j) => `${j + 1}) ${t}`).join(" ")}`, r); },
	Kesalahan: (m, r) => { const sl = salahOf(m); const ok = [...m.key, ...m.tips, ...(PF_DEEP[m.id]?.osce ?? [])].filter((x) => x.length > 12); if (!sl.length || ok.length < 3) return null; const a = sl[Math.floor(r() * Math.min(4, sl.length))]; return mk("Kesalahan", m, `Saat melakukan ${m.name}, manakah yang merupakan KESALAHAN?`, a, pickN(a, ok, r, 3, sl), `Kesalahan: ${a}. Pilihan lain adalah praktik yang benar.`, r); },
	Indikasi: (m, r) => { const ind = PF_DEEP[m.id]?.ind ?? []; if (!ind.length) return null; const a = ind[Math.floor(r() * ind.length)]; return mk("Indikasi", m, `Indikasi melakukan ${m.name} adalah…`, a, pickN(a, PFM.filter((y) => y.g !== m.g).flatMap((y) => PF_DEEP[y.id]?.ind ?? []), r, 3, ind), `Indikasi ${m.name}: ${clip(ind.join("; "), 220)}.`, r); },
	Normal: (m, r) => { const n = m.normal.filter((x) => x.length > 10); if (!n.length) return null; const a = n[0]; return mk("Normal", m, `Hasil NORMAL ${m.name} adalah…`, a, pickN(a, PFM.filter((y) => y.g !== m.g).flatMap((y) => y.normal), r), `Normal: ${a}`, r); },
	Dasar: (m, r) => { const dd = PF_DEEP[m.id]?.dasar ?? []; if (!dd.length) return null; return mk("Dasar", m, `Tujuan utama ${m.name} adalah…`, m.goal, pickN(m.goal, PFM.filter((y) => y.g !== m.g).map((y) => y.goal), r), `${m.name}: ${m.goal}`, r); },
};
export function pfQuestion(m: PfMat, kinds: PfKind[], seed: number): PfQ | null {
	const r = prng(seed * 7919 + m.id.length * 31);
	for (const k of shuf(kinds, r)) { const q = GEN[k](m, r); if (q) return q; }
	return null;
}
export function pfQuiz(m: PfMat, seed: number, n = 8): PfQ[] {
	const r = prng(seed * 104729 + m.id.length);
	const order: PfKind[] = ["Dasar", "Indikasi", "Urutan", "Interpretasi", "Temuan", "Kesalahan", "Normal", "Urutan", "Interpretasi", "Langkah"];
	const out: PfQ[] = [];
	for (const k of order) { if (out.length >= n) break; const q = GEN[k](m, r); if (q && !out.some((o) => o.q === q.q)) out.push(q); }
	return out;
}
