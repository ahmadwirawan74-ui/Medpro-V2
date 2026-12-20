/** MedPro 8 — inti monitoring cairan (fungsi murni): kategori, penjumlahan per rentang, pencegahan ganda, dan tahap urine KDIGO. */
import { akumulasi, urineKgJam } from "./rumus";

export type Arah = "m" | "k";
export interface KatB { id: string; t: string; a: Arah; ic: string; pd?: string }
export const KATB: KatB[] = [
	{ id: "iv", t: "Cairan intravena", pd: "Infus", a: "m", ic: "infus" }, { id: "obat", t: "Obat intravena", pd: "Obat IV", a: "m", ic: "suntik" }, { id: "oral", t: "Asupan oral", pd: "Oral", a: "m", ic: "cup-soda" }, { id: "ent", t: "Nutrisi enteral", pd: "Enteral", a: "m", ic: "gizi" }, { id: "par", t: "Nutrisi parenteral", pd: "Parenteral", a: "m", ic: "milk" }, { id: "tf", t: "Transfusi", pd: "Transfusi", a: "m", ic: "kantong" }, { id: "flush", t: "Flush", pd: "Flush", a: "m", ic: "syringe" }, { id: "mx", t: "Cairan masuk lain", pd: "Masuk lain", a: "m", ic: "plus" },
	{ id: "urin", t: "Urine", pd: "Urine", a: "k", ic: "ginjal" }, { id: "muntah", t: "Muntah", pd: "Muntah", a: "k", ic: "lambung" }, { id: "diare", t: "Diare terukur", pd: "Diare", a: "k", ic: "droplets" }, { id: "drain", t: "Drain", pd: "Drain", a: "k", ic: "flask-conical" }, { id: "ngt", t: "NGT (residu)", pd: "NGT", a: "k", ic: "pipette" }, { id: "darah", t: "Perdarahan", pd: "Darah", a: "k", ic: "darah" }, { id: "uf", t: "Ultrafiltrasi", pd: "UF", a: "k", ic: "filter" }, { id: "kx", t: "Kehilangan lain", pd: "Keluar lain", a: "k", ic: "minus" },
];
export const katB = (id: string) => KATB.find((k) => k.id === id)!;
/** t = waktu (atau awal pemberian bila d > 0); d = lama pemberian menit; src = id unik dari modul lain. */
export interface Ent { id: string; t: number; k: string; ml: number; d?: number; c?: string; src?: string; by?: string }
const H = 36e5;
export const akhirEnt = (e: Ent) => e.t + (e.d ?? 0) * 6e4;
/** Bagian volume yang jatuh di [a, b). Pemberian berdurasi dibagi rata menurut waktu. */
export function bagianEnt(e: Ent, a: number, b: number): number { if (!e.d) return e.t >= a && e.t < b ? e.ml : 0; const z = akhirEnt(e), o = Math.min(b, z) - Math.max(a, e.t); return o <= 0 ? 0 : (e.ml * o) / (z - e.t); }
export interface Jml { m: number; k: number; bal: number; kat: Record<string, number>; n: number }
export function jumlah(E: Ent[], a: number, b: number): Jml { const r: Jml = { m: 0, k: 0, bal: 0, kat: {}, n: 0 }; for (const e of E) { const v = bagianEnt(e, a, b); if (!v) continue; const K = katB(e.k); if (!K) continue; r.n++; r.kat[e.k] = (r.kat[e.k] ?? 0) + v; if (K.a === "m") r.m += v; else r.k += v; } r.bal = r.m - r.k; return r; }
/** Rentang periode; tidak pernah mulai sebelum monitoring dimulai. `penuh` = periode yang diminta sudah tertutup data. */
export function rentang(mulai: number, kini: number, jam: number | "semua"): { a: number; b: number; jam: number; penuh: boolean } { const a0 = jam === "semua" ? mulai : kini - jam * H, a = Math.max(mulai, a0); return { a, b: kini, jam: Math.max(0, (kini - a) / H), penuh: jam === "semua" || a0 >= mulai - 6e4 }; }
export interface Kolom { a: number; b: number; m: number; k: number; kum: number; urin: number; jalan: boolean; kat: Record<string, number> }
/** Kolom per jam dinding (07.00, 08.00, …). Kolom pertama/terakhir dipotong pada awal monitoring & saat ini. */
export function perJam(E: Ent[], mulai: number, a: number, b: number, langkah = 1): Kolom[] { const s = new Date(a); s.setMinutes(0, 0, 0); if (langkah > 1) s.setHours(Math.floor(s.getHours() / langkah) * langkah); const r: Kolom[] = []; let kum = jumlah(E, mulai, Math.max(a, mulai)).bal; for (let t = s.getTime(); t < b; t += langkah * H) { const x = Math.max(t, a), y = Math.min(t + langkah * H, b); if (y <= x) continue; const j = jumlah(E, x, y); kum += j.bal; r.push({ a: t, b: t + langkah * H, m: j.m, k: j.k, kum, urin: j.kat.urin ?? 0, jalan: t + langkah * H > b, kat: j.kat }); } return r; }
/** Urine mL/kg/jam; tidak dihitung bila rentang < 1 jam atau BB belum ada. */
export function urinRata(E: Ent[], a: number, b: number, bb?: number): number | undefined { const j = (b - a) / H; if (!bb || bb <= 0 || j < 1 - 1e-6) return undefined; return urineKgJam(jumlah(E, a, b).kat.urin ?? 0, bb, j); }
/** Dugaan pencatatan ganda: id sumber sama, atau kategori & volume sama dalam 20 menit. */
export function ganda(E: Ent[], c: Pick<Ent, "t" | "k" | "ml" | "src" | "d">, kecuali = ""): Ent | null { return E.find((e) => e.id !== kecuali && ((c.src && e.src === c.src) || (e.k === c.k && Math.abs(e.ml - c.ml) < .5 && Math.abs(akhirEnt(e) - akhirEnt({ ...c, id: "" })) <= 20 * 6e4))) ?? null; }
export interface TahapU { st: 0 | 1 | 2 | 3; t: string; cukup: boolean }
/**
 * Kriteria urine KDIGO 2012 (rata-rata blok): < 0,5 mL/kg/jam ≥ 6 jam = 1; ≥ 12 jam = 2; < 0,3 ≥ 24 jam atau anuria ≥ 12 jam = 3.
 * Hanya dinilai bila monitoring sudah mencakup blok waktunya dan ada catatan urine sama sekali.
 */
export function tahapUrin(E: Ent[], mulai: number, kini: number, bb?: number): TahapU { const r = (j: number) => (kini - mulai >= j * H - 6e4 ? urinRata(E, kini - j * H, kini, bb) : undefined), r6 = r(6), r12 = r(12), r24 = r(24); if (!bb || r6 === undefined) return { st: 0, cukup: false, t: bb ? "Perlu ≥ 6 jam monitoring" : "Perlu berat badan" }; if (!E.some((e) => e.k === "urin")) return { st: 0, cukup: false, t: "Belum ada catatan urine" };
	if ((r24 !== undefined && r24 < .3) || r12 === 0) return { st: 3, cukup: true, t: r12 === 0 ? "Tidak ada urine ≥ 12 jam" : "< 0,3 mL/kg/jam selama ≥ 24 jam" }; if (r12 !== undefined && r12 < .5) return { st: 2, cukup: true, t: "< 0,5 mL/kg/jam selama ≥ 12 jam" }; if (r6 < .5) return { st: 1, cukup: true, t: "< 0,5 mL/kg/jam selama ≥ 6 jam" }; return { st: 0, cukup: true, t: "≥ 0,5 mL/kg/jam dalam 6 jam terakhir" }; }
export const akumulasiPct = (bal: number, bb0?: number) => (bb0 && bb0 > 0 ? akumulasi(bal, bb0) : undefined);
