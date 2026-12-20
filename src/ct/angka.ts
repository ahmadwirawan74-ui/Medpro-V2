/**
 * MedPro 8 — mesin klinis bersama: pembacaan angka, satuan, dan pembulatan.
 * Fungsi murni tanpa DOM/Obsidian supaya bisa diuji langsung (scripts/test-klinis.mjs).
 */
export interface Baca { v: number; err?: string; warn?: string }
/**
 * Baca angka berformat Indonesia atau Inggris. Koma & titik sama-sama diterima sebagai desimal, kecuali bentuk yang
 * bermakna ganda ("1.000" bisa 1 atau 1000): itu ditolak dengan penjelasan, bukan ditebak.
 */
export function bacaAngka(raw: string | number | null | undefined): Baca {
	if (typeof raw === "number") return isFinite(raw) ? { v: raw } : { v: NaN, err: "Bukan angka" };
	let s = String(raw ?? "").trim().replace(/[\s\u00a0]/g, "").replace(/−/g, "-"); if (!s) return { v: NaN };
	if (!/^[-+]?[\d.,]+$/.test(s) || !/\d/.test(s)) return { v: NaN, err: "Isi dengan angka saja" };
	const dot = (s.match(/\./g) ?? []).length, com = (s.match(/,/g) ?? []).length;
	if (dot && com) { const d = Math.max(s.lastIndexOf("."), s.lastIndexOf(",")), dec = s[d], th = dec === "." ? "," : "."; if ((dec === "." ? dot : com) > 1 || !new RegExp(`^[-+]?\\d{1,3}(\\${th}\\d{3})+\\${dec}\\d+$`).test(s)) return { v: NaN, err: "Format angka tidak jelas" }; s = s.split(th).join("").replace(dec, "."); }
	else if (dot > 1 || com > 1) { const c = dot > 1 ? "." : ","; if (!new RegExp(`^[-+]?\\d{1,3}(\\${c}\\d{3})+$`).test(s)) return { v: NaN, err: "Format angka tidak jelas" }; s = s.split(c).join(""); }
	else if (dot + com === 1) { const [a, b] = s.split(/[.,]/); if (!b) s = a; else if (b.length === 3 && /^[-+]?[1-9]\d{0,2}$/.test(a)) return { v: NaN, err: `"${s}" bisa berarti ${a}${b} atau ${a},${b}. Tulis ${a}${b} atau ${a},${b.replace(/0+$/, "") || "0"}` }; else s = `${a || "0"}.${b}`; }
	const v = Number(s); return isFinite(v) ? { v } : { v: NaN, err: "Bukan angka" };
}

// ---------------------------------------------------------------- satuan
type Dim = "massa" | "iu" | "unit" | "mEq" | "mmol" | "vol" | "waktu" | "berat" | "panjang";
const U: Record<string, [Dim, number]> = { g: ["massa", 1000], mg: ["massa", 1], mcg: ["massa", 1e-3], "µg": ["massa", 1e-3], ng: ["massa", 1e-6], IU: ["iu", 1], unit: ["unit", 1], mEq: ["mEq", 1], mmol: ["mmol", 1], mL: ["vol", 1], L: ["vol", 1000], menit: ["waktu", 1], jam: ["waktu", 60], hari: ["waktu", 1440], kg: ["berat", 1], gram: ["berat", .001], cm: ["panjang", 1], m: ["panjang", 100] };
export const dimensi = (u: string): Dim | null => U[u]?.[0] ?? null;
/** Konversi hanya di dalam jenis satuan yang sama. mg ↔ IU, mEq ↔ mmol, dsb. butuh faktor khusus zat → null. */
export function konversi(v: number, dari: string, ke: string): number | null { const a = U[dari], b = U[ke]; return a && b && a[0] === b[0] ? (v * a[1]) / b[1] : null; }

/** Konversi laboratorium dengan faktor khusus analit. k = pengali dari satuan konvensional ke SI. */
export interface Analit { id: string; t: string; u: [string, string]; k: number; alt?: [string, number][]; lo?: number; hi?: number; note?: string }
export const ANALIT: Analit[] = [
	{ id: "na", t: "Natrium", u: ["mEq/L", "mmol/L"], k: 1, lo: 135, hi: 145 }, { id: "k", t: "Kalium", u: ["mEq/L", "mmol/L"], k: 1, lo: 3.5, hi: 5 }, { id: "cl", t: "Klorida", u: ["mEq/L", "mmol/L"], k: 1, lo: 98, hi: 107 }, { id: "hco3", t: "Bikarbonat", u: ["mEq/L", "mmol/L"], k: 1, lo: 22, hi: 26 },
	{ id: "ca", t: "Kalsium total", u: ["mg/dL", "mmol/L"], k: .2495, alt: [["mEq/L", .499]], lo: 8.5, hi: 10.5 }, { id: "ica", t: "Kalsium ion", u: ["mg/dL", "mmol/L"], k: .2495, lo: 4.5, hi: 5.3 }, { id: "mg", t: "Magnesium", u: ["mg/dL", "mmol/L"], k: .4114, alt: [["mEq/L", .8229]], lo: 1.7, hi: 2.2 }, { id: "p", t: "Fosfat (sebagai P)", u: ["mg/dL", "mmol/L"], k: .3229, lo: 2.5, hi: 4.5 },
	{ id: "glu", t: "Glukosa", u: ["mg/dL", "mmol/L"], k: 1 / 18.016, lo: 70, hi: 140 }, { id: "ureum", t: "Ureum", u: ["mg/dL", "mmol/L"], k: 1 / 6.006, alt: [["BUN mg/dL", 1 / 2.1428]], lo: 10, hi: 50, note: "BUN = ureum ÷ 2,14" }, { id: "cr", t: "Kreatinin", u: ["mg/dL", "µmol/L"], k: 88.4, lo: .6, hi: 1.2 }, { id: "bil", t: "Bilirubin", u: ["mg/dL", "µmol/L"], k: 17.1, lo: .2, hi: 1.2 }, { id: "alb", t: "Albumin", u: ["g/dL", "g/L"], k: 10, lo: 3.5, hi: 5 }, { id: "hb", t: "Hemoglobin", u: ["g/dL", "g/L"], k: 10, lo: 12, hi: 17 }, { id: "lak", t: "Laktat", u: ["mg/dL", "mmol/L"], k: 1 / 9.008, lo: 4.5, hi: 18 }, { id: "fib", t: "Fibrinogen", u: ["mg/dL", "g/L"], k: .01, lo: 200, hi: 400 },
];
export const BUN_UREUM = 2.1428;

// ---------------------------------------------------------------- pembulatan & tampilan
/** Pembulatan setengah ke atas pada d desimal, tanpa galat biner (1,005 → 1,01). */
export const bulat = (v: number, d = 0): number => { if (!isFinite(v)) return NaN; const s = v < 0 ? -1 : 1, e = Math.abs(v); const r = Number(Math.round(Number(`${e}e${d}`)) + `e-${d}`); return s * (isFinite(r) ? r : e); };
/** Tampilan angka klinis: besar = sedikit desimal, kecil = cukup angka penting; tidak pernah "0" untuk nilai bukan nol. */
export function angka(v: number, maks?: number): string { if (!isFinite(v)) return "–"; const a = Math.abs(v); let d = maks ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= .1 ? 3 : 4); while (a > 0 && bulat(a, d) === 0 && d < 9) d++; return bulat(v, d).toLocaleString("id-ID", { maximumFractionDigits: 9, useGrouping: a >= 10000 }).replace("-", "−"); }
export const jamText = (mnt: number): string => { if (!isFinite(mnt)) return "–"; const m = Math.round(mnt), h = Math.floor(m / 60), r = m % 60; return h ? `${h} jam${r ? ` ${r} menit` : ""}` : `${r} menit`; };

// ---------------------------------------------------------------- mesin validasi
export type Sev = "galat" | "peringatan" | "info"; export interface Temuan { sev: Sev; k?: string; t: string }
export interface Isian { k: string; l: string; u?: string; /** wajib */ w?: boolean; /** batas keras: di luar ini pasti salah */ min?: number; max?: number; /** rentang lazim: di luar ini diminta periksa ulang */ lo?: number; hi?: number; nol?: boolean; bulat?: boolean }
export interface Hasil { ok: boolean; v: Record<string, number>; kurang: string[]; t: Temuan[] }
/** Periksa seluruh isian: wajib, jenis data, negatif/nol, batas keras, rentang lazim. Hasil hanya boleh dihitung bila ok. */
export function periksa(L: Isian[], x: Record<string, string | number | undefined>): Hasil {
	const r: Hasil = { ok: true, v: {}, kurang: [], t: [] }; for (const i of L) { const raw = x[i.k]; if (raw === undefined || String(raw).trim() === "") { if (i.w !== false) { r.kurang.push(i.l); r.ok = false; } continue; } const b = bacaAngka(raw), g = (t: string) => { r.t.push({ sev: "galat", k: i.k, t: `${i.l}: ${t}` }); r.ok = false; };
		if (b.err || !isFinite(b.v)) { g(b.err ?? "isi dengan angka"); continue; } if (b.v < 0 && (i.min === undefined || i.min >= 0)) { g("tidak boleh negatif"); continue; } if (b.v === 0 && !i.nol && (i.min === undefined || i.min >= 0)) { g("harus lebih dari 0"); continue; } if (i.bulat && b.v % 1) { g("harus bilangan bulat"); continue; } if (i.min !== undefined && b.v < i.min) { g(`paling kecil ${angka(i.min)}${i.u ? " " + i.u : ""}`); continue; } if (i.max !== undefined && b.v > i.max) { g(`paling besar ${angka(i.max)}${i.u ? " " + i.u : ""}`); continue; }
		if ((i.lo !== undefined && b.v < i.lo) || (i.hi !== undefined && b.v > i.hi)) r.t.push({ sev: "peringatan", k: i.k, t: `${i.l} ${angka(b.v)}${i.u ? " " + i.u : ""} di luar rentang lazim (${angka(i.lo ?? 0)}–${angka(i.hi ?? b.v)}); periksa angka dan satuannya` }); r.v[i.k] = b.v; } return r;
}
/** Umur data dalam jam → label kesegaran. Batas berbeda per jenis data. */
export function segar(t: number, kini: number, batasJam: number): { jam: number; lama: boolean; t: string } { const j = (kini - t) / 36e5; return { jam: j, lama: j > batasJam, t: j < 1 ? `${Math.max(0, Math.round(j * 60))} menit lalu` : j < 48 ? `${Math.round(j)} jam lalu` : `${Math.round(j / 24)} hari lalu` }; }
