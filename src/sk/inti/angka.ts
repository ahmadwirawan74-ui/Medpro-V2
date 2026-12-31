/** Surgical Skills Lab — matematika kecil untuk mesin simulasi: vektor, kuaternion, dan bilangan acak yang bisa diulang. Tanpa Three.js supaya bisa diuji di Node. */
export type V2 = [number, number];
export type V3 = [number, number, number];
/** x, y, z, w */
export type Q4 = [number, number, number, number];

export const jepit = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const halusT = (t: number) => { const u = jepit(t, 0, 1); return u * u * (3 - 2 * u); };
export const D2R = Math.PI / 180;

export const tambah = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const kurang = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const skala = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const silang = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const pjg = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const jrk = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const satuan = (a: V3, k: V3 = [0, 0, 1]): V3 => { const l = pjg(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [...k]; };
export const antara = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const satuan2 = (a: V2, k: V2 = [1, 0]): V2 => { const l = Math.hypot(a[0], a[1]); return l > 1e-9 ? [a[0] / l, a[1] / l] : [...k]; };

export const qSumbu = (a: V3, r: number): Q4 => { const s = Math.sin(r / 2), u = satuan(a); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(r / 2)]; };
export const qKali = (a: Q4, b: Q4): Q4 => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qBalik = (a: Q4): Q4 => [-a[0], -a[1], -a[2], a[3]];
export const qPutar = (q: Q4, v: V3): V3 => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const qNorm = (q: Q4): Q4 => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
/** Kuaternion dari tiga sumbu tegak lurus (kolom matriks). */
export function qBasis(X: V3, Y: V3, Z: V3): Q4 {
	const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2], t = m00 + m11 + m22;
	if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
	if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
	if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
	const s = Math.sqrt(1 + m22 - m00 - m11) * 2; return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
}
export function qAntara(a: Q4, b: Q4, t: number): Q4 {
	let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (c < 0) { c = -c; s = -1; }
	if (c > .9995) return qNorm([lerp(a[0], b[0] * s, t), lerp(a[1], b[1] * s, t), lerp(a[2], b[2] * s, t), lerp(a[3], b[3] * s, t)]);
	const o = Math.acos(c), n = Math.sin(o), p = Math.sin((1 - t) * o) / n, q = (Math.sin(t * o) / n) * s; return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q];
}
/** Sudut (radian) antara dua sikap. */
export const qSudut = (a: Q4, b: Q4) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

/** Pembangkit acak dengan benih: benih yang sama selalu menghasilkan urutan yang sama. */
export const acak = (benih: number) => { let a = benih >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Benih dari teks, dipakai untuk kode skenario dan tantangan harian. */
export const benihTeks = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
