/**
 * Surgical Skills Lab — benang sebagai rantai partikel dengan panjang nyata. Tiap bagian di antara dua jangkar (ekor, lubang, simpul, tangan, jarum)
 * diselesaikan langsung lewat sistem tridiagonal, jadi benang tidak memanjang walau ditarik cepat. Partikel yang sedang berada di dalam jaringan disembunyikan
 * dan muncul lagi di lubang berikutnya.
 */
import type { V3 } from "./angka";

export interface Jangkar { /** koordinat bahan sepanjang benang (mm dari ekor) */ s: number; /** posisi dunia; null = ujung bebas */ p: V3 | null; /** arah keluar, dipakai saat partikel baru muncul */ n?: V3 }
export interface Kapsul { a: V3; b: V3; r: number }
export interface Medan { tinggi: (x: number, y: number, h: number) => { z: number; t: number }; kapsul: Kapsul[]; gesek: number; /** jari-jari benang */ r: number; /** kaku lentur 0..1 */ lentur: number; g: number }

export class Benang {
	readonly N: number; readonly x: Float32Array; readonly v: Float32Array; private p: Float32Array; /** 1 bebas, 0 di dalam jaringan atau sudah dipotong */ readonly on: Uint8Array; private h: Int32Array; private A: Float64Array; private B: Float64Array; private D: Float64Array; private U: Float64Array; private nx: Float64Array; private idx: Int32Array; private rs: Float64Array;
	/** ekor bebas mulai dari koordinat ini */ awal = 0;
	constructor(readonly L: number, readonly ell = 3.2) { this.N = Math.floor(L / ell) + 1; const n = this.N; this.x = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.p = new Float32Array(n * 3); this.on = new Uint8Array(n).fill(1); this.h = new Int32Array(n).fill(-1); this.A = new Float64Array(n + 3); this.B = new Float64Array(n + 3); this.D = new Float64Array(n + 3); this.U = new Float64Array(n + 3); this.nx = new Float64Array((n + 3) * 3); this.idx = new Int32Array(n + 3); this.rs = new Float64Array(n + 3); }
	taruh(f: (s: number) => V3) { for (let i = 0; i < this.N; i++) { const q = f(i * this.ell); this.x.set(q, i * 3); this.v.fill(0, i * 3, i * 3 + 3); } }
	/** Partikel yang berada di antara dua jangkar. */
	private isi(a: Jangkar, b: Jangkar): [number, number] { const e = this.ell; return [Math.max(0, Math.ceil((a.s + (a.p ? e * .28 : -1e-4)) / e)), Math.min(this.N - 1, Math.floor((b.s - (b.p ? e * .28 : -1e-4)) / e))]; }
	/** Perbarui partikel mana yang terlihat; partikel yang baru keluar dari jaringan diletakkan di lubangnya. */
	bagi(J: [Jangkar, Jangkar][]) { const baru = new Uint8Array(this.N); for (const [a, b] of J) { const [i0, i1] = this.isi(a, b); for (let i = i0; i <= i1; i++) { baru[i] = 1; if (!this.on[i]) { const s = i * this.ell, da = a.p ? s - a.s : 1e9, db = b.p ? b.s - s : 1e9, q = da < db ? a : b, d = Math.min(da, db), kr = i > i0 && (this.on[i - 1] || baru[i - 1]), kn = i < i1 && this.on[i + 1]; this.v[i * 3] = this.v[i * 3 + 1] = this.v[i * 3 + 2] = 0; this.h[i] = -1; if (d > this.ell * 1.6 && (kr || kn)) { /* bekas jepitan: sisipkan di antara tetangganya */ const u = (kr ? i - 1 : i + 1) * 3, w = (kn ? i + 1 : i - 1) * 3; for (let e = 0; e < 3; e++) this.x[i * 3 + e] = (this.x[u + e] + this.x[w + e]) / 2; continue; } const P = q.p!, n = q.n ?? [0, 0, 1], lain = da < db ? b.p : a.p; let dx = n[0], dy = n[1], dz = n[2]; if (lain) { const lx = lain[0] - P[0], ly = lain[1] - P[1], lz = lain[2] - P[2], l = Math.hypot(lx, ly, lz) || 1; dx = lx / l; dy = ly / l; dz = lz / l; } this.x[i * 3] = P[0] + dx * d; this.x[i * 3 + 1] = P[1] + dy * d; this.x[i * 3 + 2] = P[2] + dz * d; } } } this.on.set(baru); }
	/** Satu sublangkah untuk satu bagian benang. */
	langkah(a: Jangkar, b: Jangkar, dt: number, M: Medan) {
		const { x, v, p, A, B, D, U, nx, idx, rs, ell } = this, [i0, i1] = this.isi(a, b), n = i1 - i0 + 1; if (n <= 0) return; const rd = Math.pow(.25, dt * 6), g = M.g * dt * dt;
		for (let i = i0; i <= i1; i++) { const k = i * 3; p[k] = x[k]; p[k + 1] = x[k + 1]; p[k + 2] = x[k + 2]; let vx = v[k] * rd, vy = v[k + 1] * rd, vz = v[k + 2] * rd; const l = Math.hypot(vx, vy, vz), mx = 4.2; if (l > mx) { vx *= mx / l; vy *= mx / l; vz *= mx / l; } x[k] += vx; x[k + 1] += vy; x[k + 2] += vz - g; }
		if (M.lentur > 0) for (let i = i0; i <= i1; i++) { const k = i * 3, pa = i > i0 ? k - 3 : -1, pb = i < i1 ? k + 3 : -1; if ((pa < 0 && !a.p) || (pb < 0 && !b.p)) continue; for (let e = 0; e < 3; e++) { const l = pa >= 0 ? x[pa + e] : a.p![e], r = pb >= 0 ? x[pb + e] : b.p![e]; x[k + e] += ((l + r) / 2 - x[k + e]) * M.lentur; } }
		// simpul 0 dan m adalah jangkar; bila jangkar bebas, partikel pertama menjadi ujung rantai
		let m = 0; if (a.p) idx[m++] = -1; for (let i = i0; i <= i1; i++) idx[m++] = i; if (b.p) idx[m++] = -2; const sK = (q: number) => (idx[q] === -1 ? a.s : idx[q] === -2 ? b.s : idx[q] * ell), nk = m - 1; if (nk <= 0) return; for (let j = 0; j < nk; j++) rs[j] = Math.max(.02, sK(j + 1) - sK(j));
		for (let it = 0; it < 2; it++) {
			for (let j = 0; j < nk; j++) { const ia = idx[j], ib = idx[j + 1], ax = ia < 0 ? a.p![0] : x[ia * 3], ay = ia < 0 ? a.p![1] : x[ia * 3 + 1], az = ia < 0 ? a.p![2] : x[ia * 3 + 2], bx = ib < 0 ? b.p![0] : x[ib * 3], by = ib < 0 ? b.p![1] : x[ib * 3 + 1], bz = ib < 0 ? b.p![2] : x[ib * 3 + 2], dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz), k = j * 3; if (l > 1e-7) { nx[k] = dx / l; nx[k + 1] = dy / l; nx[k + 2] = dz / l; } else { nx[k] = 0; nx[k + 1] = 0; nx[k + 2] = 1; } B[j] = l - rs[j]; }
			for (let j = 0; j < nk; j++) { const wa = idx[j] < 0 ? 0 : 1, wb = idx[j + 1] < 0 ? 0 : 1; D[j] = wa + wb + .004; if (j < nk - 1) U[j] = -wb * (nx[j * 3] * nx[j * 3 + 3] + nx[j * 3 + 1] * nx[j * 3 + 4] + nx[j * 3 + 2] * nx[j * 3 + 5]); }
			// Thomas
			for (let j = 1; j < nk; j++) { const q = U[j - 1] / D[j - 1]; D[j] -= q * U[j - 1]; B[j] -= q * B[j - 1]; } A[nk - 1] = B[nk - 1] / D[nk - 1]; for (let j = nk - 2; j >= 0; j--) A[j] = (B[j] - U[j] * A[j + 1]) / D[j];
			for (let j = 0; j < nk; j++) { let la = A[j]; const mx = 6; if (la > mx) la = mx; else if (la < -mx) la = -mx; const ia = idx[j], ib = idx[j + 1], k = j * 3; if (ia >= 0) { x[ia * 3] += nx[k] * la; x[ia * 3 + 1] += nx[k + 1] * la; x[ia * 3 + 2] += nx[k + 2] * la; } if (ib >= 0) { x[ib * 3] -= nx[k] * la; x[ib * 3 + 1] -= nx[k + 1] * la; x[ib * 3 + 2] -= nx[k + 2] * la; } }
		}
		for (let i = i0; i <= i1; i++) { const k = i * 3; for (const c of M.kapsul) { const ux = c.b[0] - c.a[0], uy = c.b[1] - c.a[1], uz = c.b[2] - c.a[2], L2 = ux * ux + uy * uy + uz * uz, t = Math.max(0, Math.min(1, ((x[k] - c.a[0]) * ux + (x[k + 1] - c.a[1]) * uy + (x[k + 2] - c.a[2]) * uz) / (L2 || 1))), dx = x[k] - c.a[0] - ux * t, dy = x[k + 1] - c.a[1] - uy * t, dz = x[k + 2] - c.a[2] - uz * t, d = Math.hypot(dx, dy, dz), R = c.r + M.r; if (d < R && d > 1e-6) { const q = (R - d) / d; x[k] += dx * q; x[k + 1] += dy * q; x[k + 2] += dz * q; } }
			const H = M.tinggi(x[k], x[k + 1], this.h[i]); this.h[i] = H.t; const lt = H.z + M.r; if (x[k + 2] < lt) { x[k + 2] = lt; x[k] -= (x[k] - p[k]) * M.gesek; x[k + 1] -= (x[k + 1] - p[k + 1]) * M.gesek; } for (let e = 0; e < 3; e++) { const q = x[k + e] - p[k + e]; v[k + e] = q === q ? q : 0; if (x[k + e] !== x[k + e]) x[k + e] = p[k + e]; } }
	}
	/** Titik-titik satu bagian untuk digambar, termasuk kedua jangkarnya. */
	jalur(a: Jangkar, b: Jangkar): V3[] { const O: V3[] = [], [i0, i1] = this.isi(a, b); if (a.p) O.push([...a.p]); for (let i = i0; i <= i1; i++) O.push([this.x[i * 3], this.x[i * 3 + 1], this.x[i * 3 + 2]]); if (b.p) O.push([...b.p]); return O; }
	/** Posisi pada koordinat bahan s bila bagian itu terlihat. */
	pada(s: number): V3 | null { const i = Math.floor(s / this.ell), t = s / this.ell - i; if (i < 0 || i >= this.N || !this.on[i]) return null; const j = Math.min(this.N - 1, i + 1), k = this.on[j] ? j : i, X = this.x; return [X[i * 3] + (X[k * 3] - X[i * 3]) * t, X[i * 3 + 1] + (X[k * 3 + 1] - X[i * 3 + 1]) * t, X[i * 3 + 2] + (X[k * 3 + 2] - X[i * 3 + 2]) * t]; }
	simpan() { return { x: this.x.slice(), v: this.v.slice(), on: this.on.slice(), awal: this.awal }; }
	pulih(s: { x: Float32Array; v: Float32Array; on: Uint8Array; awal: number }) { this.x.set(s.x); this.v.set(s.v); this.on.set(s.on); this.awal = s.awal; this.h.fill(-1); }
}
