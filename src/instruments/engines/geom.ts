/** Alat Pemeriksaan — geometri: sudut, Cobb, CTR, poligon, dan koreksi perspektif. Murni, satuan mengikuti koordinat masukan. */
import type { P2 } from "./stat";
export const jarak = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const D = 180 / Math.PI;
/** Sudut a–v–b dalam derajat, 0–180. NaN bila salah satu lengan panjangnya nol. */
export function sudut3(a: P2, v: P2, b: P2): number { const u: P2 = [a[0] - v[0], a[1] - v[1]], w: P2 = [b[0] - v[0], b[1] - v[1]], n = Math.hypot(...u) * Math.hypot(...w); return n ? Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / n))) * D : NaN; }
/** Sudut berputar dari lengan a ke lengan b, 0–360, searah jarum jam di layar (sumbu y ke bawah). */
export function sudut360(a: P2, v: P2, b: P2): number { const t = (Math.atan2(b[1] - v[1], b[0] - v[0]) - Math.atan2(a[1] - v[1], a[0] - v[0])) * D; return ((t % 360) + 360) % 360; }
/** Kemiringan garis terhadap mendatar, −90 < x ≤ 90. Positif: ujung kanan lebih rendah di layar. */
export function miring(g: [P2, P2]): number { let [p, q] = g; if (q[0] < p[0]) [p, q] = [q, p]; if (p[0] === q[0] && p[1] === q[1]) return NaN; const t = Math.atan2(q[1] - p[1], q[0] - p[0]) * D; return t <= -90 ? t + 180 : t; }
/** Sudut Cobb: sudut lancip antara dua garis endplate (sama dengan sudut antara garis tegak lurusnya). */
export function cobb(a: [P2, P2], b: [P2, P2]): number { const x = miring(a), y = miring(b); let d = Math.abs(x - y); if (d > 90) d = 180 - d; return d; }
/** Garis tegak lurus sepanjang `L` dari titik tengah garis. */
export function tegak(g: [P2, P2], L: number): [P2, P2] { const m: P2 = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2], n = jarak(g[0], g[1]); if (!n) return [m, m]; const u: P2 = [-(g[1][1] - g[0][1]) / n, (g[1][0] - g[0][0]) / n]; return [[m[0] - u[0] * L, m[1] - u[1] * L], [m[0] + u[0] * L, m[1] + u[1] * L]]; }
/** CTR = (A + B) ÷ C × 100. A dan B: jarak terjauh batas jantung kanan dan kiri dari garis tengah; C: diameter dalam toraks. */
export function ctr(a: number, b: number, c: number): number { return c > 0 && a >= 0 && b >= 0 ? ((a + b) / c) * 100 : NaN; }

// ---------------------------------------------------------------- poligon
export const luasPoli = (p: P2[]) => { if (p.length < 3) return NaN; let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
export const kelilingPoli = (p: P2[]) => (p.length < 2 ? NaN : p.reduce((s, a, i) => s + jarak(a, p[(i + 1) % p.length]), 0));
/** Panjang = jarak terjauh dua titik batas; lebar = rentang terbesar yang tegak lurus terhadap panjang. */
export function panjangLebar(p: P2[]): { p: number; l: number; gp: [P2, P2]; gl: [P2, P2] } | null {
	if (p.length < 3) return null; let m = 0, A: P2 = p[0], B: P2 = p[1]; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) { const d = jarak(p[i], p[j]); if (d > m) { m = d; A = p[i]; B = p[j]; } } if (!m) return null;
	const u: P2 = [(B[0] - A[0]) / m, (B[1] - A[1]) / m], n: P2 = [-u[1], u[0]]; let lo = Infinity, hi = -Infinity, L: P2 = p[0], H: P2 = p[0]; for (const q of p) { const t = q[0] * n[0] + q[1] * n[1]; if (t < lo) { lo = t; L = q; } if (t > hi) { hi = t; H = q; } }
	const tm = ((L[0] + H[0]) / 2) * u[0] + ((L[1] + H[1]) / 2) * u[1], pt = (s: number): P2 => [u[0] * tm + n[0] * s, u[1] * tm + n[1] * s]; return { p: m, l: hi - lo, gp: [A, B], gl: [pt(lo), pt(hi)] };
}
const silang = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Garis batas yang memotong dirinya sendiri membuat luas tidak sahih. */
export function potongSendiri(p: P2[]): boolean { const n = p.length; if (n < 4) return false; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n]; if (silang(a, b, c) * silang(a, b, d) < 0 && silang(c, d, a) * silang(c, d, b) < 0) return true; } return false; }
/** Penyederhanaan Ramer–Douglas–Peucker untuk garis bebas. */
export function sederhana(p: P2[], e: number): P2[] { if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], L = jarak(a, b); let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = L ? Math.abs(silang(a, b, p[i])) / L : jarak(a, p[i]); if (d > m) { m = d; k = i; } } return m > e ? [...sederhana(p.slice(0, k + 1), e).slice(0, -1), ...sederhana(p.slice(k), e)] : [a, b]; }
export const jarakRuas = (q: P2, a: P2, b: P2) => { const L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L)) : 0; return jarak(q, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); };

// ---------------------------------------------------------------- perspektif
/** Matriks homografi 3×3 yang memetakan empat titik `s` ke `d`; null bila titiknya segaris. */
export function homografi(s: P2[], d: P2[]): number[] | null {
	const M: number[][] = []; for (let i = 0; i < 4; i++) { const [x, y] = s[i], [u, v] = d[i]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
	for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-9) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 8; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k]; } }
	return [...M.map((r, i) => r[8] / r[i]), 1];
}
export const petakan = (h: number[], p: P2): P2 => { const w = h[6] * p[0] + h[7] * p[1] + h[8]; return [(h[0] * p[0] + h[1] * p[1] + h[2]) / w, (h[3] * p[0] + h[4] * p[1] + h[5]) / w]; };
/** Empat titik harus membentuk segi empat cembung (urutan melingkar). */
export const cembung4 = (p: P2[]) => { if (p.length !== 4) return false; const s = [0, 1, 2, 3].map((i) => Math.sign(silang(p[i], p[(i + 1) % 4], p[(i + 2) % 4]))); return s.every((x) => x !== 0 && x === s[0]); };
/** Susun empat pojok (urutan sembarang) menjadi kiri-atas, kanan-atas, kanan-bawah, kiri-bawah persegi berukuran w × h; sisi yang lebih panjang di gambar dipasangkan ke ukuran yang lebih panjang. */
export function urutPojok(q0: P2[], w: number, h: number): P2[] { const c: P2 = [q0.reduce((a, p) => a + p[0], 0) / 4, q0.reduce((a, p) => a + p[1], 0) / 4], q = [...q0].sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0])), s = q.map((p, i) => jarak(p, q[(i + 1) % 4])); let i = s[0] + s[2] >= s[1] + s[3] === w >= h ? 0 : 1; const a = q[i], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(dx) >= Math.abs(dy) ? dx < 0 : dy < 0) i += 2; return [0, 1, 2, 3].map((k) => q[(i + k) % 4]); }
