/** Hitungan rangka: pengambilan cuplikan, kinematika maju, dan matriks kulit. Meter, +X kiri pasien, +Y atas, +Z depan; quaternion [x,y,z,w]. */
import type { Klip, PaketGerak, Saluran, V3 } from "./paket";

export type Q4 = [number, number, number, number];
export const tambah = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const kurang = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const kali = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const titik = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const silang = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const pjg = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const satuan = (a: V3): V3 => { const n = pjg(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const qKali = (a: Q4, b: Q4): Q4 => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qBalik = (q: Q4): Q4 => [-q[0], -q[1], -q[2], q[3]];
export const qSatuan = (q: Q4): Q4 => { const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / n, q[1] / n, q[2] / n, q[3] / n]; };
export const qPutar = (q: Q4, v: V3): V3 => { const u: V3 = [q[0], q[1], q[2]], t = kali(silang(u, v), 2); return tambah(v, tambah(kali(t, q[3]), silang(u, t))); };
/** Putaran derajat pada sumbu tetap X, lalu Y, lalu Z. */
export const qSudut = (d: ArrayLike<number>): Q4 => { const r = Math.PI / 360, x = d[0] * r, y = d[1] * r, z = d[2] * r; return qKali([0, 0, Math.sin(z), Math.cos(z)], qKali([0, Math.sin(y), 0, Math.cos(y)], [Math.sin(x), 0, 0, Math.cos(x)])); };
export const qSumbu = (s: V3, der: number): Q4 => { const a = der * Math.PI / 360, u = satuan(s), k = Math.sin(a); return [u[0] * k, u[1] * k, u[2] * k, Math.cos(a)]; };
export const campur = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function qLurus(a: Q4, b: Q4, t: number): Q4 {
	let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s;
	let ka = 1 - t, kb = t; if (d < .9995) { const th = Math.acos(Math.min(1, d)), i = 1 / Math.sin(th); ka = Math.sin(ka * th) * i; kb = Math.sin(kb * th) * i; }
	kb *= s; return qSatuan([a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb, a[3] * ka + b[3] * kb]);
}
function ruas(s: Saluran, u: number): [number, number, number] {
	if (s.n < 2) return [0, 0, 0]; const x = u / s.st; let a = 0, b = s.n - 1; if (x >= s.t[b]) return [b, b, 0];
	while (b - a > 1) { const m = (a + b) >> 1; if (s.t[m] <= x) a = m; else b = m; }
	const l = s.t[b] - s.t[a]; return [a, b, l > 0 ? Math.min(1, Math.max(0, (x - s.t[a]) / l)) : 0];
}
export function contohQ(s: Saluran, u: number): Q4 { const [a, b, f] = ruas(s, u), k = s.sv, i = a * 4, j = b * 4, A: Q4 = [s.v[i] * k, s.v[i + 1] * k, s.v[i + 2] * k, s.v[i + 3] * k]; return f ? qLurus(A, [s.v[j] * k, s.v[j + 1] * k, s.v[j + 2] * k, s.v[j + 3] * k], f) : qSatuan(A); }
export function contohP(s: Saluran, u: number): V3 { const [a, b, f] = ruas(s, u), k = s.sv, i = a * 3, j = b * 3, A: V3 = [s.v[i] * k, s.v[i + 1] * k, s.v[i + 2] * k]; return f ? campur(A, [s.v[j] * k, s.v[j + 1] * k, s.v[j + 2] * k], f) : A; }

export interface Rangka { lokal: Q4[]; q: Q4[]; p: V3[]; alat: { p: V3; q: Q4 }[]; u: number }
const DIAM: Q4 = [0, 0, 0, 1];
/** Hitung arah dan letak semua sendi dari rotasi lokal + geseran akar. */
export function majukan(P: PaketGerak, lokal: Q4[], akar: V3): { q: Q4[]; p: V3[] } {
	const q: Q4[] = [], p: V3[] = [];
	for (let i = 0; i < P.sendi.length; i++) { const s = P.sendi[i], b = s.induk; if (b < 0) { q[i] = lokal[i]; p[i] = tambah(s.p, akar); } else { q[i] = qKali(q[b], lokal[i]); p[i] = tambah(p[b], qPutar(q[b], kurang(s.p, P.sendi[b].p))); } }
	return { q, p };
}
/** Cuplikan rangka pada waktu `t` detik (dibatasi ke satu putaran). */
export function rangka(P: PaketGerak, k: Klip, t: number): Rangka {
	const w = k.d > 0 ? Math.min(1, Math.max(0, t / k.d)) : 0, u = k.beku ?? w, lokal: Q4[] = P.sendi.map(() => DIAM);
	for (const [i, s] of k.sendi) lokal[i] = contohQ(s, u);
	const { q, p } = majukan(P, lokal, contohP(k.akar, u));
	const alat = k.alat.map((a) => { const ap = contohP(a.p, u), aq = contohQ(a.q, u); return a.j < 0 ? { p: ap, q: aq } : { p: tambah(p[a.j], qPutar(q[a.j], ap)), q: qKali(q[a.j], aq) }; });
	return { lokal, q, p, alat, u: w };
}
/** Fase yang sedang berlangsung pada detik `t`. */
export function faseKe(k: Klip, t: number): number { let i = 0; while (i + 1 < k.fase.length && k.fase[i + 1].t <= t + 1e-6) i++; return i; }
/** Sudut antara dua ruas tubuh di sendi `b` (derajat, 180 = lurus). */
export function sudutTiga(a: V3, b: V3, c: V3): number { const u = satuan(kurang(a, b)), v = satuan(kurang(c, b)); return Math.acos(Math.min(1, Math.max(-1, titik(u, v)))) * 180 / Math.PI; }
