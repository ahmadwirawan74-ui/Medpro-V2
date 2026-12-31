/** Alat Medis — gelombang sintetis untuk simulator: EKG, denyut oksimeter, dan napas. Semua dihitung dari waktu simulasi, jadi jeda membekukan semuanya. */
export type Irama = "sinus" | "af" | "vt" | "vf" | "asistol" | "svt";
const g = (x: number, m: number, s: number, a: number) => a * Math.exp(-((x - m) ** 2) / (2 * s * s));
/** Satu denyut EKG sadapan II, t = detik sejak gelombang P. */
export const denyutEkg = (t: number, r: Irama): number => (r === "vt" ? g(t, .14, .07, 1.25) + g(t, .3, .06, -.75) : (r === "af" || r === "svt" ? 0 : g(t, .05, .02, .13)) + g(t, .148, .009, -.1) + g(t, .17, .011, 1.15) + g(t, .194, .011, -.24) + g(t, .37, .045, .26));
export const vfGel = (t: number): number => .34 * Math.sin(t * 31.4 + Math.sin(t * 5.3) * 2.2) + .24 * Math.sin(t * 23.1 + 1.2 + Math.sin(t * 3.1) * 3) + .16 * Math.sin(t * 43.7 + Math.cos(t * 2.3) * 2);
/** Denyut pletismograf dengan lekukan dikrotik. */
export const denyutPlet = (t: number, d: number): number => { const u = t / Math.min(.9, d); if (u < 0 || u > 1.3) return 0; return Math.max(0, u < .22 ? Math.sin((u / .22) * Math.PI * .5) : Math.exp(-(u - .22) * 2.9) + g(u, .5, .06, .16)); };
/** Penjadwal denyut: menyimpan waktu denyut terakhir dan berikutnya. */
export class Denyut { L: number[] = []; private nx = .3; constructor(private acak: () => number = Math.random) {}
	/** Majukan sampai t; mengembalikan jumlah denyut baru. */
	maju(t: number, hr: number, r: Irama): number { let n = 0; if (r === "vf" || r === "asistol") { this.nx = t + .4; return 0; } while (this.nx <= t) { this.L.push(this.nx); n++; const d = 60 / Math.max(20, hr); this.nx += r === "af" ? d * (.62 + this.acak() * .82) : d * (1 + (this.acak() - .5) * .03); } if (this.L.length > 40) this.L.splice(0, this.L.length - 40); return n; }
	ekg(t: number, r: Irama): number { if (r === "vf") return vfGel(t); if (r === "asistol") return .02 * Math.sin(t * 2.1); let v = r === "af" ? .035 * Math.sin(t * 38) + .025 * Math.sin(t * 51 + 1) : 0; for (let i = this.L.length - 1; i >= 0 && t - this.L[i] < .9; i--) if (t >= this.L[i]) v += denyutEkg(t - this.L[i], r); return v; }
	plet(t: number, hr: number): number { let v = 0; for (let i = this.L.length - 1; i >= 0 && t - this.L[i] < 1.6; i--) v = Math.max(v, denyutPlet(t - this.L[i] - .22, 60 / Math.max(30, hr))); return v; }
	kosong(t: number) { this.L = []; this.nx = t + .3; } }
/** Penyapu layar: menyimpan contoh sesuai kolom piksel dan menghapus di depan titik gambar. */
export class Sapuan { private D: Float32Array[] = []; private W = 0; private x = 0; constructor(private n: number, private dtk = 6) {}
	tulis(W: number, t: number, dt: number, f: ((t: number) => number)[]) { if (W !== this.W) { this.W = W; this.D = Array.from({ length: this.n }, () => new Float32Array(W).fill(NaN)); this.x = 0; } const px = W / this.dtk, dari = t - dt, k = Math.max(1, Math.floor(dt * px) + 1); for (let i = 1; i <= k; i++) { const u = dari + (dt * i) / k, X = Math.floor((u * px) % W); for (let j = 0; j < this.n; j++) this.D[j][X] = f[j](u); this.x = X; for (let q = 1; q < 14; q++) for (let j = 0; j < this.n; j++) this.D[j][(X + q) % W] = NaN; } }
	lukis(c: CanvasRenderingContext2D, j: number, y: number, a: number, w = 2) { const D = this.D[j]; if (!D) return; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); let on = false; for (let x = 0; x < this.W; x++) { const v = D[x]; if (Number.isNaN(v)) { on = false; continue; } const Y = y - v * a; if (on) c.lineTo(x, Y); else { c.moveTo(x, Y); on = true; } } c.stroke(); } get posisi() { return this.x; } bersih() { for (const d of this.D) d.fill(NaN); } }
