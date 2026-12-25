/** Alat Pemeriksaan — sinyal suara: selubung, aktivitas suara, frekuensi dasar, dan kandidat suku kata. Semua murni dari sampel mikrofon. */
import { jepit, kv, median, persentil, rerata, selang } from "./stat";
/** Selubung RMS per `ms` milidetik. */
export function selubung(s: Float32Array, sr: number, ms = 10): number[] { const w = Math.max(1, Math.round((sr * ms) / 1000)), O: number[] = []; for (let i = 0; i + w <= s.length; i += w) { let a = 0; for (let j = i; j < i + w; j++) a += s[j] * s[j]; O.push(Math.sqrt(a / w)); } return O; }
export const dbfs = (r: number) => 20 * Math.log10(Math.max(r, 1e-6));
export interface Ruas { a: number; z: number }
/** Bagian bersuara: selubung di atas lantai derau + `naik` dB; celah pendek disambung, letupan pendek dibuang. Waktu dalam ms. */
export function ruasSuara(E: number[], ms: number, derau: number, o: { naik?: number; sambung?: number; min?: number } = {}): Ruas[] { const amb = derau * 10 ** ((o.naik ?? 10) / 20), O: Ruas[] = []; let a = -1; E.forEach((e, i) => { if (e > amb) { if (a < 0) a = i; } else if (a >= 0) { O.push({ a: a * ms, z: i * ms }); a = -1; } }); if (a >= 0) O.push({ a: a * ms, z: E.length * ms }); const G: Ruas[] = []; for (const r of O) { const l = G[G.length - 1]; if (l && r.a - l.z <= (o.sambung ?? 150)) l.z = r.z; else G.push({ ...r }); } return G.filter((r) => r.z - r.a >= (o.min ?? 200)); }
export const terpanjang = (R: Ruas[]) => R.reduce<Ruas | null>((m, r) => (!m || r.z - r.a > m.z - m.a ? r : m), null);
/** Lantai derau: persentil ke-20 selubung saat hening. */
export const lantai = (E: number[]) => persentil(E, .2);
/** Frekuensi dasar dari autokorelasi ternormalisasi; null bila korelasi < 0,6 (sinyal tidak cukup periodik). */
export function f0(s: Float32Array, sr: number, lo = 70, hi = 500): { f: number; k: number } | null {
	const n = s.length, m0 = Math.floor(sr / hi), m1 = Math.min(Math.floor(sr / lo), n >> 1); if (m1 <= m0) return null; let e = 0; for (let i = 0; i < n; i++) e += s[i] * s[i]; if (e / n < 1e-7) return null; const C: number[] = []; let mk = 0;
	for (let m = m0; m <= m1; m++) { let a = 0, p = 0, q = 0; for (let i = 0; i + m < n; i += 2) { a += s[i] * s[i + m]; p += s[i] * s[i]; q += s[i + m] * s[i + m]; } const c = p && q ? a / Math.sqrt(p * q) : 0; C.push(c); if (c > mk) mk = c; } if (mk < .6) return null;
	for (let i = 1; i < C.length - 1; i++) if (C[i] >= .9 * mk && C[i] >= C[i - 1] && C[i] >= C[i + 1]) { const d = (C[i - 1] - C[i + 1]) / (2 * (C[i - 1] - 2 * C[i] + C[i + 1]) || 1); return { f: sr / (m0 + i + jepit(d, -1, 1)), k: C[i] }; } return null;
}
/** Kandidat suku kata: bagian selubung yang naik lebih dari sepertiga jarak lantai–puncak, dipisah lembah yang cukup dalam. */
export function sukuKata(E0: number[], ms: number, derau: number, o: { min?: number; jarak?: number } = {}): Ruas[] {
	const E = E0.map((_, i) => rerata(E0.slice(Math.max(0, i - 1), i + 2))), pk = persentil(E, .95); if (!(pk > derau * 2.5)) return []; const amb = derau + (pk - derau) * .3, O: Ruas[] = []; let a = -1, top = 0;
	for (let i = 0; i <= E.length; i++) { const e = i < E.length ? E[i] : 0; if (a < 0) { if (e > amb) { a = i; top = e; } continue; } if (e > top) top = e; if (e < Math.max(amb * .8, top * .42) || i === E.length) { O.push({ a: a * ms, z: i * ms }); a = -1; while (i + 1 < E.length && E[i + 1] < E[i]) i++; } }
	return O.filter((r) => r.z - r.a >= (o.min ?? 30)).filter((r, i, L) => !i || r.a - L[i - 1].a >= (o.jarak ?? 60));
}
/** Segmentasi dianggap dapat dipakai bila cukup banyak kandidat dan durasinya tidak terlalu bervariasi. */
export function mutuSuku(R: Ruas[], derau: number, puncak: number): { ok: boolean; s: string[] } { const s: string[] = []; if (R.length < 5) s.push("Kurang dari 5 kandidat suku kata"); if (!(puncak > derau * 5.6)) s.push("Suara kurang dari 15 dB di atas derau ruangan"); const k = kv(R.map((r) => r.z - r.a)); if (k > 70) s.push("Lama suku kata sangat bervariasi, kemungkinan ada batas yang salah"); return { ok: !s.length, s }; }
export function skorSuku(R: Ruas[]) { const a = R.map((r) => r.a), I = selang(a), dur = R.length ? R[R.length - 1].z - R[0].a : 0, jd = R.slice(1).map((r, i) => r.a - R[i].z), h = Math.floor(I.length / 2); return { n: R.length, laju: dur > 0 ? R.length / (dur / 1000) : NaN, selang: rerata(I), med: median(I), kv: kv(I), jeda: rerata(jd), jedaMaks: jd.length ? Math.max(...jd) : NaN, ubah: h >= 2 ? (rerata(I.slice(0, h)) / rerata(I.slice(h)) - 1) * 100 : NaN, dur, I }; }
/** Transformasi Fourier cepat (radiks 2) — magnitudo separuh spektrum, untuk spektrogram. */
export function spektrum(s: Float32Array): Float32Array { const n = s.length, re = Float32Array.from(s, (x, i) => x * (.5 - .5 * Math.cos((2 * Math.PI * i) / (n - 1)))), im = new Float32Array(n); for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } } for (let L = 2; L <= n; L <<= 1) { const a = (-2 * Math.PI) / L; for (let i = 0; i < n; i += L) for (let k = 0; k < L >> 1; k++) { const c = Math.cos(a * k), d = Math.sin(a * k), p = i + k, q = p + (L >> 1), x = re[q] * c - im[q] * d, y = re[q] * d + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } const O = new Float32Array(n >> 1); for (let i = 0; i < O.length; i++) O[i] = Math.hypot(re[i], im[i]); return O; }
