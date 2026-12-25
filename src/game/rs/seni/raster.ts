/**
 * MedPro Pixel Hospital — mesin gambar piksel prosedural.
 *
 * Setiap bentuk ditulis sebagai jalur vektor, lalu dirasterkan ke kisi piksel logis TANPA anti-alias. Cahaya dihitung dari
 * jarak ke tepi bentuk (seolah permukaannya cembung), kemudian dibulatkan ke tangga warna (ramp) yang pendek. Hasilnya palet
 * terkontrol, arah cahaya selalu sama, dan ukuran piksel konsisten di semua gambar. Tidak ada gambar luar yang dimuat.
 */

/** Tangga warna dari paling gelap ke paling terang. */
export type Ramp = readonly string[];
/** Jalur berupa fungsi sebaiknya membawa `batas` (jalur pembatas) dan `lebih` (kelonggaran), supaya kanvas kerja tidak dibaca seluruhnya. */
export interface JalurFungsi { (c: CanvasRenderingContext2D): void; batas?: string; lebih?: number }
export type Jalur = string | JalurFungsi;
export const berbatas = (f: (c: CanvasRenderingContext2D) => void, batas: string, lebih = 0): JalurFungsi => Object.assign(f, { batas, lebih });

export interface OpsiBentuk {
	/** jari-jari kelengkungan tepi, dalam piksel logis */ b?: number;
	/** geser tingkat terang keseluruhan (−1..1) */ t?: number;
	/** kuat cahaya tepi (1 = normal, 0 = datar) */ k?: number;
	/** garis dalam: warna, "ramp" (warna tergelap bahan), atau false */ garis?: string | false;
	/** hanya gambar pada piksel yang sudah berisi */ dalam?: boolean;
	/** gradasi vertikal tambahan: [atas, bawah] */ g?: [number, number];
	/** hanya di dalam jalur ini */ potong?: Jalur;
}

const C32 = new Map<string, number>();
/** Warna heks ke bilangan ABGR (urutan memori ImageData). */
export function w32(h: string): number {
	let v = C32.get(h); if (v !== undefined) return v;
	const s = h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1);
	v = ((255 << 24) | (parseInt(s.slice(4, 6), 16) << 16) | (parseInt(s.slice(2, 4), 16) << 8) | parseInt(s.slice(0, 2), 16)) >>> 0;
	C32.set(h, v); return v;
}
const rgb = (h: string): [number, number, number] => { const v = w32(h); return [v & 255, (v >> 8) & 255, (v >> 16) & 255]; };
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
export const campur = (a: string, b: string, t: number): string => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };

const RC = new Map<string, Ramp>();
/** Ramp dari satu warna dasar: bayangan bergeser ke ungu-biru, sorotan ke kuning hangat (hue shifting). */
export function ramp(dasar: string, n = 5): Ramp {
	const k = dasar + n; let r = RC.get(k); if (r) return r;
	const m = (n - 1) * 0.6, o: string[] = [];
	for (let i = 0; i < n; i++) { const d = (i - m) / (n - 1); o.push(d < 0 ? campur(dasar, "#241436", Math.min(0.86, -d * 1.12)) : campur(dasar, "#fff3d6", Math.min(0.8, d * 1.15))); }
	RC.set(k, (r = o)); return r;
}

export function kanvas(w: number, h: number): HTMLCanvasElement {
	const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
	const g = c.getContext("2d"); if (g) g.imageSmoothingEnabled = false; return c;
}

let SC: CanvasRenderingContext2D | null = null;
function coret(w: number, h: number): CanvasRenderingContext2D {
	if (!SC || SC.canvas.width < w || SC.canvas.height < h) { const c = document.createElement("canvas"); c.width = Math.max(w, SC?.canvas.width ?? 0); c.height = Math.max(h, SC?.canvas.height ?? 0); SC = c.getContext("2d", { willReadFrequently: true })!; }
	SC.setTransform(1, 0, 0, 1, 0, 0); SC.globalCompositeOperation = "source-over"; SC.clearRect(0, 0, w, h); return SC;
}
/** Buang kanvas kerja bersama (dipanggil saat permainan ditutup). */
export const lepasCoret = () => { SC = null; };

const KJ = new Map<string, [number, number, number, number]>();
/** Kotak pembatas jalur SVG dari titik kendalinya (selalu mencakup lengkungnya). Busur dihitung dengan jari-jarinya. */
function kotakJalur(p: string): [number, number, number, number] {
	let B = KJ.get(p); if (B) return B; let x = 0, y = 0, mx = 0, my = 0; B = [1e9, 1e9, -1e9, -1e9]; const q = (a: number, b: number) => { B![0] = Math.min(B![0], a); B![1] = Math.min(B![1], b); B![2] = Math.max(B![2], a); B![3] = Math.max(B![3], b); };
	for (const s of p.match(/[a-zA-Z][^a-zA-Z]*/g) ?? []) {
		const c = s[0], C = c.toUpperCase(), rel = c !== C, n = (s.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? []).map(Number), st = C === "C" ? 6 : C === "Q" || C === "S" ? 4 : C === "A" ? 7 : C === "H" || C === "V" ? 1 : 2;
		if (C === "Z") { x = mx; y = my; continue; }
		for (let i = 0; i + st <= n.length; i += st) {
			if (C === "H") { x = rel ? x + n[i] : n[i]; q(x, y); } else if (C === "V") { y = rel ? y + n[i] : n[i]; q(x, y); }
			else if (C === "A") { const X = rel ? x + n[i + 5] : n[i + 5], Y = rel ? y + n[i + 6] : n[i + 6], r = Math.max(n[i], n[i + 1]); const cx = (x + X) / 2, cy = (y + Y) / 2, e = r + Math.hypot(X - x, Y - y) / 2; q(cx - e, cy - e); q(cx + e, cy + e); x = X; y = Y; }
			else { for (let k = 0; k < st; k += 2) q(rel ? x + n[i + k] : n[i + k], rel ? y + n[i + k + 1] : n[i + k + 1]); const X = n[i + st - 2], Y = n[i + st - 1]; x = rel ? x + X : X; y = rel ? y + Y : Y; if (C === "M" && i === 0) { mx = x; my = y; } }
		}
	}
	if (KJ.size > 1500) KJ.clear(); KJ.set(p, B); return B;
}

// arah cahaya: kiri-atas-depan, sama dengan dunia isometrik
const LX = -0.46, LY = -0.6, LZ = 0.655;

export class Lukis {
	readonly w: number; readonly h: number;
	/** warna akhir tiap piksel (0 = kosong) */ readonly px: Uint32Array;
	private rid: Uint8Array; private lv: Int8Array; private R: Uint32Array[] = [new Uint32Array(1)]; private rk = new Map<Ramp, number>();
	private sx = 1; private sy = 1; private ox = 0; private oy = 0; private rot = 0; private T: [number, number, number, number, number][] = [];
	constructor(w: number, h: number) { this.w = Math.ceil(w); this.h = Math.ceil(h); const n = this.w * this.h; this.px = new Uint32Array(n); this.rid = new Uint8Array(n); this.lv = new Int8Array(n); }

	/** Salinan lepas, supaya lapisan dasar yang mahal cukup digambar sekali. */
	salin(): Lukis { const L = new Lukis(this.w, this.h); L.px.set(this.px); L.rid.set(this.rid); L.lv.set(this.lv); L.R = this.R.slice(); L.rk = new Map(this.rk); return L; }

	/** Atur titik asal, skala, dan putaran untuk jalur berikutnya. */
	pindah(ox: number, oy: number, sx = 1, sy = sx, rot = 0): this { this.ox = ox; this.oy = oy; this.sx = sx; this.sy = sy; this.rot = rot; return this; }
	simpan(): this { this.T.push([this.ox, this.oy, this.sx, this.sy, this.rot]); return this; }
	pulih(): this { const t = this.T.pop(); if (t) [this.ox, this.oy, this.sx, this.sy, this.rot] = t; return this; }
	private rampId(r: Ramp): number { let i = this.rk.get(r); if (i === undefined) { i = this.R.length; this.R.push(Uint32Array.from(r, w32)); this.rk.set(r, i); } return i; }

	/** Kotak piksel yang disentuh jalur, supaya hanya bagian itu yang dibaca dari kanvas kerja. */
	private wilayah(p: Jalur): [number, number, number, number] {
		const s = typeof p === "string" ? p : p.batas, e = typeof p === "string" ? 0 : (p.lebih ?? 0); if (!s) return [0, 0, this.w, this.h]; const K = kotakJalur(s), B = [K[0] - e, K[1] - e, K[2] + e, K[3] + e];
		const cs = Math.cos(this.rot), sn = Math.sin(this.rot); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
		for (const [x, y] of [[B[0], B[1]], [B[2], B[1]], [B[0], B[3]], [B[2], B[3]]]) { const X = this.ox + x * this.sx * cs - y * this.sy * sn, Y = this.oy + x * this.sx * sn + y * this.sy * cs; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
		return [Math.max(0, Math.floor(x0) - 1), Math.max(0, Math.floor(y0) - 1), Math.min(this.w, Math.ceil(x1) + 1), Math.min(this.h, Math.ceil(y1) + 1)];
	}
	private topeng(p: Jalur, potong?: Jalur): { m: Uint8Array; x0: number; y0: number; w: number; h: number } | null {
		const [rx, ry, rX, rY] = this.wilayah(p), rw = rX - rx, rh = rY - ry; if (rw <= 0 || rh <= 0) return null; const c = coret(rw, rh);
		const jalan = (j: Jalur) => { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(this.ox - rx, this.oy - ry); if (this.rot) c.rotate(this.rot); c.scale(this.sx, this.sy); c.fillStyle = "#fff"; if (typeof j === "string") c.fill(new Path2D(j)); else { c.beginPath(); j(c); c.fill(); } };
		jalan(p); if (potong) { c.globalCompositeOperation = "destination-in"; jalan(potong); c.globalCompositeOperation = "source-over"; }
		const d = c.getImageData(0, 0, rw, rh).data; let x0 = rw, y0 = rh, x1 = -1, y1 = -1;
		for (let y = 0, i = 3; y < rh; y++) for (let x = 0; x < rw; x++, i += 4) if (d[i] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
		if (x1 < 0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, m = new Uint8Array(w * h);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = d[((y + y0) * rw + x + x0) * 4 + 3] > 127 ? 1 : 0;
		return { m, x0: x0 + rx, y0: y0 + ry, w, h };
	}

	/** Bentuk cembung berbayang dengan tangga warna. */
	bentuk(p: Jalur, r: Ramp, o: OpsiBentuk = {}): this {
		const M = this.topeng(p, o.potong); if (!M) return this; const { m, x0, y0, w, h } = M, n = r.length, id = this.rampId(r), b = Math.max(1, o.b ?? 6), kk = o.k ?? 1;
		// Larik berbingkai satu piksel. Tepi kanvas bukan tepi benda, jadi bentuk yang terpotong bingkai tidak diberi bayangan palsu.
		const W = w + 2, HH = h + 2, N = W * HH, tk = x0 === 0, ta = y0 === 0, tn = x0 + w === this.w, tb = y0 + h === this.h, BIG = 1e4;
		let D = new Float32Array(N), E = new Float32Array(N); const T = new Uint8Array(N);
		for (let y = 0; y < h; y++) { const s = y * w, d = (y + 1) * W + 1; for (let x = 0; x < w; x++) if (m[s + x]) { T[d + x] = 1; D[d + x] = BIG; } }
		if (tk) for (let y = 1; y <= h; y++) if (T[y * W + 1]) { T[y * W] = 1; D[y * W] = BIG; } if (tn) for (let y = 1; y <= h; y++) if (T[y * W + w]) { T[y * W + w + 1] = 1; D[y * W + w + 1] = BIG; }
		if (ta) for (let x = 0; x < W; x++) if (T[W + x]) { T[x] = 1; D[x] = BIG; } if (tb) for (let x = 0; x < W; x++) if (T[h * W + x]) { T[(h + 1) * W + x] = 1; D[(h + 1) * W + x] = BIG; }
		// medan jarak ke tepi (chamfer), lalu dijadikan tinggi permukaan cembung
		for (let y = 1; y <= h; y++) for (let i = y * W + 1, e = i + w; i < e; i++) if (T[i]) { let v = D[i], q = D[i - 1] + 1; if (q < v) v = q; q = D[i - W] + 1; if (q < v) v = q; q = D[i - W - 1] + 1.38; if (q < v) v = q; q = D[i - W + 1] + 1.38; if (q < v) v = q; D[i] = v; }
		for (let y = h; y >= 1; y--) for (let i = y * W + w, e = y * W + 1; i >= e; i--) if (T[i]) { let v = D[i], q = D[i + 1] + 1; if (q < v) v = q; q = D[i + W] + 1; if (q < v) v = q; q = D[i + W + 1] + 1.38; if (q < v) v = q; q = D[i + W - 1] + 1.38; if (q < v) v = q; D[i] = v; }
		for (let i = 0; i < N; i++) if (T[i]) { const u = D[i] >= b ? 1 : D[i] / b; D[i] = Math.sqrt(1 - (1 - u) * (1 - u)) * b; }
		const bingkai = (A: Float32Array) => { if (tk) for (let y = 1; y <= h; y++) A[y * W] = A[y * W + 1]; if (tn) for (let y = 1; y <= h; y++) A[y * W + w + 1] = A[y * W + w]; if (ta) for (let x = 0; x < W; x++) A[x] = A[W + x]; if (tb) for (let x = 0; x < W; x++) A[(h + 1) * W + x] = A[h * W + x]; };
		// haluskan supaya pita bayangan rapi, tidak bergerigi
		for (let q = b > 30 ? 14 : b > 16 ? 8 : b > 9 ? 4 : b > 3 ? 2 : 1; q > 0; q--) { bingkai(D); for (let y = 1; y <= h; y++) for (let i = y * W + 1, e = i + w; i < e; i++) E[i] = T[i] ? (D[i] * 4 + (D[i - 1] + D[i + 1] + D[i - W] + D[i + W]) * 2 + D[i - W - 1] + D[i - W + 1] + D[i + W - 1] + D[i + W + 1]) / 16 : 0; const t = D; D = E; E = t; }
		bingkai(D);
		const R = this.R[id], px = this.px, rid = this.rid, lv = this.lv, dalam = !!o.dalam, t0 = o.t ?? 0, g0 = o.g ? o.g[0] : 0, g1 = o.g ? (o.g[1] - o.g[0]) / Math.max(1, h - 1) : 0;
		const garis = o.garis === undefined ? "ramp" : o.garis, gc = garis ? w32(garis === "ramp" ? campur(r[0], "#1a0f1e", 0.25) : garis) : 0;
		for (let y = 0; y < h; y++) { const tt = t0 + g0 + g1 * y; for (let x = 0, i = (y + 1) * W + 1, j = (y + y0) * this.w + x0; x < w; x++, i++, j++) {
			if (!T[i] || (dalam && !px[j])) continue;
			if (gc && !(T[i - 1] && T[i + 1] && T[i - W] && T[i + W])) { px[j] = gc; rid[j] = 0; continue; }
			const gx = (D[i + 1] - D[i - 1]) / 2, gy = (D[i + W] - D[i - W]) / 2, v = LZ + ((-gx * LX - gy * LY + LZ) / Math.sqrt(gx * gx + gy * gy + 1) - LZ) * kk + tt;
			// 0,16 → bayangan inti; 0,655 (datar) → tingkat tengah; 0,95 → sorotan
			let q = Math.floor(((v - 0.16) / 0.82) * n); q = q < 0 ? 0 : q >= n ? n - 1 : q; rid[j] = id; lv[j] = q; px[j] = R[q];
		} }
		return this;
	}

	/** Warna rata. */
	isi(p: Jalur, warna: string, o: { dalam?: boolean; potong?: Jalur } = {}): this {
		const M = this.topeng(p, o.potong); if (!M) return this; const c = w32(warna);
		for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (M.m[y * M.w + x]) { const j = (y + M.y0) * this.w + x + M.x0; if (o.dalam && !this.px[j]) continue; this.px[j] = c; this.rid[j] = 0; }
		return this;
	}

	/** Geser tingkat terang piksel yang sudah ada: d < 0 bayangan jatuh, d > 0 sorotan. Garis tepi tidak ikut berubah. */
	geser(p: Jalur, d: number, o: { potong?: Jalur; ramp?: Ramp } = {}): this {
		const M = this.topeng(p, o.potong); if (!M) return this; const hanya = o.ramp ? this.rampId(o.ramp) : 0;
		for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (M.m[y * M.w + x]) { const j = (y + M.y0) * this.w + x + M.x0, id = this.rid[j]; if (!id || (hanya && id !== hanya)) continue; const R = this.R[id]; let q = this.lv[j] + d; q = q < 0 ? 0 : q >= R.length ? R.length - 1 : q; this.lv[j] = q; this.px[j] = R[q]; }
		return this;
	}

	/** Ganti bahan piksel yang ada dengan ramp lain sambil mempertahankan terang-gelapnya (mis. ruam, kemerahan). */
	warnai(p: Jalur, r: Ramp, o: { asal?: Ramp; d?: number } = {}): this {
		const M = this.topeng(p); if (!M) return this; const id = this.rampId(r), as = o.asal ? this.rampId(o.asal) : 0, R = this.R[id];
		for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (M.m[y * M.w + x]) { const j = (y + M.y0) * this.w + x + M.x0, i0 = this.rid[j]; if (!i0 || (as && i0 !== as)) continue; const n0 = this.R[i0].length; let q = Math.round((this.lv[j] / Math.max(1, n0 - 1)) * (R.length - 1)) + (o.d ?? 0); q = q < 0 ? 0 : q >= R.length ? R.length - 1 : q; this.rid[j] = id; this.lv[j] = q; this.px[j] = R[q]; }
		return this;
	}

	titik(x: number, y: number, warna: string, dalam = false): this { const cs = Math.cos(this.rot), sn = Math.sin(this.rot), X = Math.round(this.ox + (x * cs * this.sx - y * sn * this.sy)), Y = Math.round(this.oy + (x * sn * this.sx + y * cs * this.sy)); return this.raw(X, Y, w32(warna), dalam); }
	private raw(X: number, Y: number, c: number, dalam = false): this { if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return this; const j = Y * this.w + X; if (dalam && !this.px[j]) return this; this.px[j] = c; this.rid[j] = 0; return this; }

	/** Garis lengkung setebal piksel (Bezier kubik/kuadrat/lurus). Titik dalam koordinat jalur. */
	garis(t: number[], warna: string, tebal = 1, o: { dalam?: boolean; lancip?: boolean } = {}): this {
		const P: [number, number][] = []; for (let i = 0; i < t.length; i += 2) P.push([t[i], t[i + 1]]);
		const B = (u: number): [number, number] => { let q = P; while (q.length > 1) q = q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * u, q[i][1] + (b[1] - q[i][1]) * u]); return q[0]; };
		const cs = Math.cos(this.rot), sn = Math.sin(this.rot), tr = ([x, y]: [number, number]): [number, number] => [this.ox + (x * cs * this.sx - y * sn * this.sy), this.oy + (x * sn * this.sx + y * cs * this.sy)];
		let pj = 0; for (let i = 1; i < P.length; i++) { const a = tr(P[i - 1]), b = tr(P[i]); pj += Math.hypot(b[0] - a[0], b[1] - a[1]); }
		const n = Math.max(2, Math.ceil(pj * 2.2)), c = w32(warna);
		if (tebal <= 1) { // garis satu piksel bersih: buang sudut ganda supaya tangga piksel rapi
			const Q: [number, number][] = []; for (let i = 0; i <= n; i++) { const [fx, fy] = tr(B(i / n)), X = Math.round(fx), Y = Math.round(fy), z = Q[Q.length - 1]; if (!z || z[0] !== X || z[1] !== Y) Q.push([X, Y]); }
			for (let i = 1; i < Q.length - 1; ) { const a = Q[i - 1], d = Q[i + 1]; if (Math.abs(a[0] - d[0]) === 1 && Math.abs(a[1] - d[1]) === 1) Q.splice(i, 1); else i++; }
			for (const [X, Y] of Q) this.raw(X, Y, c, o.dalam); return this;
		}
		for (let i = 0; i <= n; i++) { const [fx, fy] = tr(B(i / n)), tb = o.lancip ? Math.max(1, tebal * (1 - Math.abs((i / n) * 2 - 1) * 0.7)) : tebal, r = (tb - 1) / 2; for (let yy = Math.floor(-r); yy <= Math.ceil(r); yy++) for (let xx = Math.floor(-r); xx <= Math.ceil(r); xx++) if (xx * xx + yy * yy <= (r + 0.35) * (r + 0.35)) this.raw(Math.round(fx + xx), Math.round(fy + yy), c, o.dalam); }
		return this;
	}

	/** Cap peta piksel: tiap huruf satu piksel, "." = kosong. Koordinat piksel kanvas (tanpa skala). */
	cap(x: number, y: number, baris: string[], pal: Record<string, string>, cermin = false): this {
		for (let r = 0; r < baris.length; r++) { const s = baris[r]; for (let i = 0; i < s.length; i++) { const c = pal[s[cermin ? s.length - 1 - i : i]]; if (c) this.raw(Math.round(x) + i, Math.round(y) + r, w32(c)); } }
		return this;
	}

	/** Garis tepi luar satu piksel. Warna mengikuti bahan di sebelahnya bila `ikut`. */
	tepi(warna: string, ikut = 0.35): this {
		const { w, h, px } = this, src = px.slice(), base = rgb(warna);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (src[i]) continue; const t = (y < h - 1 && src[i + w]) || (x < w - 1 && src[i + 1]) || (x > 0 && src[i - 1]) || (y > 0 && src[i - w]); if (!t) continue; const r = t & 255, g = (t >> 8) & 255, b = (t >> 16) & 255; px[i] = ((255 << 24) | (Math.round(base[2] + (b * 0.35 - base[2]) * ikut) << 16) | (Math.round(base[1] + (g * 0.3 - base[1]) * ikut) << 8) | Math.round(base[0] + (r * 0.32 - base[0]) * ikut)) >>> 0; this.rid[i] = 0; }
		return this;
	}

	ada(x: number, y: number): boolean { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h && this.px[y * this.w + x] !== 0; }
	/** Tempel lukisan lain. */
	tempel(L: Lukis, dx: number, dy: number): this { for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const c = L.px[y * L.w + x]; if (c) this.raw(x + dx, y + dy, c); } return this; }
	/** Timpa seluruh kanvas dengan lapisan berukuran sama; piksel kosong dilewati. */
	timpa(P: Uint32Array): this { const { px, rid } = this; for (let i = 0; i < P.length; i++) { const c = P[i]; if (c) { px[i] = c; rid[i] = 0; } } return this; }
	jadi(): HTMLCanvasElement { const c = kanvas(this.w, this.h), g = c.getContext("2d")!, d = g.createImageData(this.w, this.h); new Uint32Array(d.data.buffer).set(this.px); g.putImageData(d, 0, 0); return c; }
}

/** Elips sebagai jalur (empat Bezier). */
export const el = (cx: number, cy: number, rx: number, ry = rx): string => { const a = rx * 0.5523, b = ry * 0.5523; return `M${cx - rx},${cy}C${cx - rx},${cy - b} ${cx - a},${cy - ry} ${cx},${cy - ry}C${cx + a},${cy - ry} ${cx + rx},${cy - b} ${cx + rx},${cy}C${cx + rx},${cy + b} ${cx + a},${cy + ry} ${cx},${cy + ry}C${cx - a},${cy + ry} ${cx - rx},${cy + b} ${cx - rx},${cy}Z`; };
/** Kapsul (anggota gerak) dari titik a ke b dengan dua jari-jari. */
export function kapsul(x1: number, y1: number, r1: number, x2: number, y2: number, r2 = r1): string {
	const a = Math.atan2(y2 - y1, x2 - x1), d = Math.hypot(x2 - x1, y2 - y1) || 1, s = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
	const p = (x: number, y: number, r: number, t: number) => `${(x + Math.cos(t) * r).toFixed(2)},${(y + Math.sin(t) * r).toFixed(2)}`;
	return `M${p(x1, y1, r1, a + s)}A${r1},${r1} 0 ${s < Math.PI / 2 ? 1 : 0},1 ${p(x1, y1, r1, a - s)}L${p(x2, y2, r2, a - s)}A${r2},${r2} 0 ${s < Math.PI / 2 ? 0 : 1},1 ${p(x2, y2, r2, a + s)}Z`;
}
/** Persegi bersudut tumpul. */
export const kotak = (x: number, y: number, w: number, h: number, r = 0): string => (r <= 0 ? `M${x},${y}h${w}v${h}h${-w}Z` : `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0,1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0,1 ${-r},${r}h${-(w - 2 * r)}a${r},${r} 0 0,1 ${-r},${-r}v${-(h - 2 * r)}a${r},${r} 0 0,1 ${r},${-r}Z`);
