/** Surgical Skills Lab — peraga simpul: menggerakkan ujung tali tahap demi tahap. Dipakai demonstrasi, bayangan, dan pendamping pada latihan terpandu. */
import type { V3 } from "../inti/angka";
import { LS, persilangan, Tali, type Simpanan } from "./tali";
import { tahapLilit, type SimpulD, type Tahap, type Titik9 } from "./gerak";

export interface AlatS { p: V3; /** arah ujung */ f: V3; buka: number }
export interface Bingkai { x: Float32Array; tahap: number; alat: AlatS | null; /** titik yang dipegang tangan pada tiap untai, -1 = bebas atau dijepit instrumen */ gi: [number, number] }
const jr = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sat = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Panjang instrumen yang ikut bertabrakan dengan benang (mm) dan jari-jarinya. */
const PJG = 120, RJ = 2.9;
/** Regangan ruas terakhir saat tarikan dianggap cukup kencang. */
const TG = .06;
export interface Titik10 extends Titik9 { alat?: V3 | null; buka?: number; /** ujung untai yang mulai dijepit instrumen */ jepit?: 0 | 1; lepas?: boolean }

const kali = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], jml = (...L: V3[]): V3 => L.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as V3, [0, 0, 0] as V3), silang = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Ikatan instrumen: benang panjang mengitari needle holder, rahang menjemput ekor, lalu lilitan meluncur lepas dari ujung instrumen. */
export function tahapAlat(o: { u: 0 | 1; n: number }, s: 1 | -1, h: number, ke: number, ekor: V3): { T: Tahap[]; f: V3 } {
	const f = sat([-s * .7, .66, .05]), lain = (o.u ? 0 : 1) as 0 | 1, T: Tahap[] = [], C: V3 = [-s * 6, 6, h + 27], W = (p: V3 | null, a: V3 | null, x: Partial<Titik10> = {}): Titik10 => ({ p: (o.u ? [null, p] : [p, null]) as [V3 | null, V3 | null], alat: a, v: 1, ...x }), e2 = sat([-f[2] * f[0], -f[2] * f[1], 1 - f[2] * f[2]]), e0 = silang(e2, f), e1 = kali(e0, e0[0] * s > 0 ? 1 : -1), E = (sd: number, r: number, m: V3, mundur: number): V3 => { const a = (sd * Math.PI) / 180; return jml(m, kali(f, -mundur), kali(e1, Math.cos(a) * r), kali(e2, Math.sin(a) * r)); };
	T.push({ id: "angkat", l: ke, t: "Letakkan needle holder di antara kedua ujung", s: "Rahangnya tepat di atas simpul, benang panjang di tangan lain.", W: [W([s * 62, -14, h + 46], jml(C, kali(f, -64)), { buka: 0 }), W(E(8, 34, C, 15), C, { v: 1.2 })] });
	const L: Titik10[] = [], ak = 180 + o.n * 360; for (let a = 38; a <= ak; a += 30) L.push(W(E(a, 24, C, 15 + (a / 360) * 2.6), C, { v: 1.35 })); const per = Math.ceil(L.length / o.n); for (let i = 0; i < o.n; i++) T.push({ id: "lilit", l: ke, t: o.n > 1 ? `Lilitkan benang panjang pada instrumen, kali ke-${i + 1}` : "Lilitkan benang panjang pada instrumen", s: "Lewat atas instrumen lebih dulu, menjauh dari sisi asalnya.", W: L.slice(i * per, (i + 1) * per) });
	const G: V3 = [ekor[0], ekor[1], ekor[2]], seb = jml(G, kali(f, -13)), tg = (a: V3): V3 => jml(E(ak, 30, a, 20), [0, -6, 8]);
	T.push({ id: "tembus", l: ke, t: "Jemput ujung ekor dengan rahang", s: "Jepit dekat ujungnya, lilitan tetap di batang instrumen.", W: [W(tg(seb), seb, { v: .8, buka: 1 }), W(tg(G), G, { v: .6, buka: 1 }), W(tg(G), G, { v: .6, buka: 0, jepit: lain })] });
	T.push({ id: "tarik", l: ke, t: "Tarik ekor menembus lilitan, lalu mendatar", s: ke ? "Arahnya berlawanan dari lilitan sebelumnya." : "Lilitan lepas dari ujung instrumen dan turun ke jaringan.", W: [W([-s * 34, -16, h + 34], [s * 4, -14, h + 24], { v: .8, buka: 0 }), W([-s * 50, -8, h + 26], [s * 26, -16, h + 22], { v: .8, buka: 0 }), W([-s * 74, 0, h + 18], [s * 42, -6, h + 13], { v: .8, buka: 0 }), W([-s * 80, 0, h + 16], [s * 70, 0, h + 11], { v: .6, buka: 0 })] });
	return { T, f };
}

export class Peraga {
	/** Jari yang menahan silangan supaya lubangnya tetap terbuka selama ujung dilewatkan. */
	jari: { i: number; p: V3; t: V3 } | null = null;
	T: Tali; P: [V3, V3]; tahap: Tahap[] = []; /** tahap berjalan */ ke = 0; k = 0; lilit = 0; sisi: [1 | -1, 1 | -1] = [-1, 1]; selesai = false; protected diam = 0; alat: AlatS | null = null; jepit: 0 | 1 | null = null; private fA: V3 = [0, 1, 0]; private aS: V3 | null = null; /** titik tali yang dipegang; tangan dapat menggeser pegangannya */ gi: [number, number] = [0, 0]; langkahN = 0;
	constructor(readonly S: SimpulD, T?: Tali) { this.T = T ?? (S.alat ? new Tali(30, 88) : new Tali()); this.P = [this.T.ujung(0), this.T.ujung(1)]; this.gi = [this.T.akhir(0), this.T.akhir(1)]; if (S.alat) this.alat = { p: [58, -56, 66], f: sat([-.7, .66, .05]), buka: 0 }; this.susun(); this.pasang(); this.awalL = this.simpan(); }
	get kini(): Tahap | null { return this.tahap[this.ke] ?? null; }
	/** Untai yang digerakkan pada lilitan ini. */
	get aktif(): 0 | 1 { return this.S.L[Math.min(this.lilit, this.S.L.length - 1)].u; }
	/** Yang dipegang pengguna pada tahap ini: untai 0 atau 1, atau instrumen. */
	get pelaku(): 0 | 1 | "alat" { const t = this.kini?.id; return this.S.alat && this.alat && t !== "lilit" ? "alat" : this.aktif; }
	get posisi(): V3 { const p = this.pelaku; return p === "alat" ? this.alat!.p : this.P[p]; }
	/** Sisa jalur pelaku pada tahap ini, dimulai dari tempatnya sekarang. */
	jalur(): V3[] { const t = this.kini, p = this.pelaku, O: V3[] = [[...this.posisi]]; if (!t) return O; for (let i = this.k; i < t.W.length; i++) { const w = t.W[i] as Titik10, q = p === "alat" ? w.alat : w.p[p]; if (q && jr(q, O[O.length - 1]) > .6) O.push([...q]); } return O; }
	private awalL: SimpanP | null = null; /** berapa kali lilitan harus diulang karena tidak terbentuk */ gagalN = 0;
	protected susun() { const l = this.S.L[this.lilit]; if (!l) return; const h = Math.max(0, this.T.tinggi - 1); if (this.S.alat) { const e = this.T.ujung((1 - l.u) as 0 | 1), q = tahapAlat(l, this.sisi[l.u], h, this.lilit, e); this.fA = q.f; this.tahap.push(...q.T); } else this.tahap.push(...tahapLilit(l, this.sisi[l.u], h, this.lilit, this.S.dua)); }
	/** Tali dipegang di ujungnya; pada ikatan instrumen ekor bebas sampai dijepit. */
	pasang() { const { T, P } = this, b = (1 - this.aktif) as 0 | 1; T.pegang = []; T.ukur = [Math.round(this.gi[0]), Math.round(this.gi[1])]; for (const u of [0, 1] as const) if (!this.S.alat || u !== b || this.jepit === u) T.pegang.push({ i: Math.round(this.gi[u]), p: P[u] }); else P[u] = T.ujung(u); if (this.jari) T.pegang.push({ i: this.jari.i, p: this.jari.p }); T.kapsul = this.alat ? [{ a: this.alat.p, b: [this.alat.p[0] - this.alat.f[0] * PJG, this.alat.p[1] - this.alat.f[1] * PJG, this.alat.p[2] - this.alat.f[2] * PJG], r: RJ, v: this.aS ? [(this.alat.p[0] - this.aS[0]) * 60, (this.alat.p[1] - this.aS[1]) * 60, (this.alat.p[2] - this.aS[2]) * 60] : [0, 0, 0], g: this.jepit === null ? .3 : .02, lewat: this.jepit === null ? undefined : [T.akhir(this.jepit) - 4, T.akhir(this.jepit)] }] : []; this.aS = this.alat ? [...this.alat.p] : null; }
	/** Satu langkah fisika 1/60 detik. `laju` mm/detik. */
	maju(laju = 75) {
		if (this.selesai) { this.T.langkah(); return; } const t = this.kini!, w = t.W[this.k] as Titik10 | undefined, T = this.T; this.langkahN++; let ada = true; const tarik = t.id === "tarik" && this.k === t.W.length - 1, v = (laju * (w?.v ?? 1)) / 60, ke = (a: V3, b: V3): V3 => { const d = jr(a, b); return d <= v ? [...b] : [a[0] + ((b[0] - a[0]) / d) * v, a[1] + ((b[1] - a[1]) / d) * v, a[2] + ((b[2] - a[2]) / d) * v]; };
		if (w) { for (const u of [0, 1] as const) { const q = w.p[u]; if (!q) continue; if (tarik && T.tarik[u] > TG) { if (T.tarik[1 - u] < TG) ada = false; continue; } this.P[u] = ke(this.P[u], q); if (jr(this.P[u], q) > .01) ada = false; else if (tarik && this.S.alat && this.gi[u] > T.o[u] + T.terkunci[u] + 20) { this.gi[u] -= .5; ada = false; } }
		if (this.S.alat && t.id === "angkat") for (const u of [0, 1] as const) this.gi[u] = Math.min(T.akhir(u), this.gi[u] + 1);
			if (this.alat && w.alat) { const lp = this.jepit, penuh = tarik && lp !== null && T.tarik[lp] > TG; if (!penuh) { this.alat.p = ke(this.alat.p, w.alat); if (jr(this.alat.p, w.alat) > .01) ada = false; } else if (T.tarik[1 - lp!] < TG) ada = false; const b = w.buka ?? 0; if (Math.abs(this.alat.buka - b) > .02) { this.alat.buka += Math.sign(b - this.alat.buka) * .05; ada = false; } else if (w.jepit !== undefined && this.jepit === null) this.jepit = w.jepit; this.alat.f = sat([this.alat.f[0] * .9 + this.fA[0] * .1, this.alat.f[1] * .9 + this.fA[1] * .1, this.alat.f[2] * .9 + this.fA[2] * .1]); if (this.jepit !== null) this.P[this.jepit] = [...this.alat.p]; } }
		if (this.jari) { const j = this.jari, u = this.aktif, T = this.T; j.p = [0, 1, 2].map((e) => j.p[e] + (j.t[e] - j.p[e]) * .06) as V3; /* tali boleh meluncur di atas jari */ if (((T.akhir(u) - j.i) * LS < jr(this.P[u], j.p) * 1.3 + 9 || T.tarik[u] > .03) && j.i > T.o[u] + T.terkunci[u] + 6) j.i--; }
		this.pasang(); T.langkah(); if (!ada) { if (tarik) this.diam = 0; return; } if (this.k < t.W.length - 1) { this.k++; return; }
		if (t.id === "tarik") { if (++this.diam < 34) return; this.diam = 0; if (this.kunci()) return; }
		this.k = 0; if (this.ke < this.tahap.length - 1) this.ke++; const b = this.kini!; if (b.id === "lilit" && t.id === "silang") this.tahanSilangan(); else if (b.id === "tembus") this.jari = null;
	}
	private tahanSilangan() { const { T } = this, u = this.aktif, X = persilangan(T.garis(0), T.garis(1)).filter((q) => (u ? q.b : q.a) > T.terkunci[u]); if (!X.length) return; const c = X.reduce((a, q) => ((u ? q.b : q.a) > (u ? a.b : a.a) ? q : a)), i = T.o[u] + Math.round(u ? c.b : c.a), p = T.di(i), h = Math.max(0, T.tinggi - 1), l = T.di(T.o[1 - u] + Math.round(u ? c.a : c.b)); this.jari = { i, p, t: [Math.sign(p[0] || 1) * Math.max(7, Math.min(13, Math.abs(p[0]))), l[1] + Math.sign(p[1] - l[1]) * 3.3, h + 25] }; }
	/** Kunci lilitan yang sudah kencang dan siapkan lilitan berikutnya. */
	kunci(): boolean { if (!this.T.kunci() && this.awalL) { /* lilitan tidak terbentuk: kembali ke awal lilitan ini */ this.gagalN++; const a = this.awalL; this.pulih(a); this.awalL = a; return true; } this.sisi = [-this.sisi[0] as 1 | -1, -this.sisi[1] as 1 | -1]; this.lilit++; if (this.S.alat && this.alat) this.jepit = null; if (this.lilit >= this.S.L.length) { this.selesai = true; if (this.alat) this.alat = null; this.pasang(); return true; } this.susun(); this.k = 0; this.ke++; this.awalL = this.simpan(); return true; }
	bingkai(): Bingkai { return { x: new Float32Array(this.T.x), tahap: this.ke, alat: this.alat ? { p: [...this.alat.p], f: [...this.alat.f], buka: this.alat.buka } : null, gi: [0, 1].map((u) => (this.jepit === u ? -1 : this.T.pegang.find((q) => (q.i >= this.T.o[1]) === (u === 1))?.i ?? -1)) as [number, number] }; }
	simpan(): SimpanP { return { t: this.T.simpan(), P: [[...this.P[0]], [...this.P[1]]], ke: this.ke, k: this.k, l: this.lilit, s: [...this.sisi], a: this.alat ? { p: [...this.alat.p], f: [...this.alat.f], buka: this.alat.buka } : null, j: this.jepit, n: this.tahap.length, selesai: this.selesai, g: [...this.gi], jr: this.jari ? { i: this.jari.i, p: [...this.jari.p], t: [...this.jari.t] } : null }; }
	pulih(o: SimpanP) { this.T.pulih(o.t); this.P = [[...o.P[0]], [...o.P[1]]]; this.ke = o.ke; this.k = o.k; this.lilit = o.l; this.sisi = [...o.s]; this.alat = o.a ? { p: [...o.a.p], f: [...o.a.f], buka: o.a.buka } : null; this.jepit = o.j; this.tahap.length = o.n; this.selesai = o.selesai; this.gi = [...o.g]; this.jari = o.jr ? { i: o.jr.i, p: [...o.jr.p], t: [...o.jr.t] } : null; this.aS = null; this.diam = 0; this.pasang(); }
}
export interface SimpanP { t: Simpanan; P: [V3, V3]; ke: number; k: number; l: number; s: [1 | -1, 1 | -1]; a: AlatS | null; j: 0 | 1 | null; n: number; selesai: boolean; g: [number, number]; jr: { i: number; p: V3; t: V3 } | null }
export const PJ_TALI = (n: number) => (n - 1) * LS;

/** Latihan bebas: ujung tali dan instrumen digerakkan sendiri; lilitan dibaca dari hasilnya. */
export class Bebas extends Peraga {
	tj: [V3 | null, V3 | null] = [null, null]; tjA: V3 | null = null; kencang = false; private tahan = 0; /** dipanggil saat tarikan selesai: lilitan baru atau null */ saatKencang: ((l: ReturnType<Tali["kunci"]>) => void) | null = null; tegang = 0;
	protected susun() { /* tanpa tahap */ }
	/** Sisi untai panjang saat ini. */
	private get s(): 1 | -1 { return this.sisi[1]; }
	langkah() {
		const { T, P } = this, v = 150 / 60, jauh = (u: 0 | 1, q: V3) => { const a = T.di(T.o[u] + T.terkunci[u]); return jr(a, q); }, ke = (a: V3, b: V3, w = v): V3 => { const d = jr(a, b); return d <= w ? [...b] : [a[0] + ((b[0] - a[0]) / d) * w, a[1] + ((b[1] - a[1]) / d) * w, a[2] + ((b[2] - a[2]) / d) * w]; }; this.langkahN++; let tj = this.tj, tA = this.tjA; const ekor = (1 - this.aktif) as 0 | 1, h = Math.max(0, T.tinggi - 1);
		if (this.kencang) { const L = this.alat && this.jepit !== null ? [this.jepit === 0 ? this.alat.p[0] : P[0][0], this.jepit === 1 ? this.alat.p[0] : P[1][0]] : [P[0][0], P[1][0]], s0 = L[0] <= L[1] ? -1 : 1, z = h + 14; tj = [[s0 * 114, 0, z], [-s0 * 114, 0, z]]; if (this.alat && this.jepit !== null) { const u = this.jepit, sd = u === 0 ? s0 : -s0; tA = jr(this.alat.p, [sd * 42, -6, z]) < 30 || this.alat.p[0] * sd > 30 ? [sd * 70, 0, z] : [sd * 26, -16, h + 22]; } }
		let siap = this.kencang; for (const u of [0, 1] as const) { if (this.jepit === u) continue; if (this.alat && u === ekor && this.jepit === null) { P[u] = T.ujung(u); if (this.kencang) siap = false; continue; } const q = tj[u]; if (this.kencang) { if (T.tarik[u] > TG) continue; siap = false; } if (!q) continue; const c = ke(P[u], q, this.kencang ? 1 : v); if (T.tarik[u] > .1 && jauh(u, c) > jauh(u, P[u]) - .01) continue; P[u] = c; if (this.kencang && this.alat && Math.abs(P[u][0]) > 78 && this.gi[u] > T.o[u] + T.terkunci[u] + 20) { this.gi[u] -= .5; P[u] = [Math.sign(P[u][0]) * 78, P[u][1], P[u][2]]; } }
		if (!this.kencang) for (const u of [0, 1] as const) this.gi[u] = Math.min(T.akhir(u), this.gi[u] + 1);
		if (this.alat) { const f = sat([-this.s * .7, .66, .05]); this.alat.f = sat([this.alat.f[0] * .92 + f[0] * .08, this.alat.f[1] * .92 + f[1] * .08, this.alat.f[2] * .92 + f[2] * .08]); const u = this.jepit; if (tA) { const c = ke(this.alat.p, tA, this.kencang ? 1 : v * .8); if (u !== null && T.tarik[u] > .09 && jauh(u, c) > jauh(u, this.alat.p) - .01) { /* ekor sudah tegang */ } else { this.alat.p = c; if (this.kencang) siap = siap && T.tarik[u ?? 0] > .06; } } if (u !== null) P[u] = [...this.alat.p]; const b = u === null ? .5 : 0; this.alat.buka += (b - this.alat.buka) * .2; }
		this.pasang(); T.langkah(); this.tegang = Math.max(T.tarik[0], T.tarik[1]); if (!this.kencang) { this.tahan = 0; return; } if (siap && ++this.tahan > 22) { this.tahan = 0; this.kencang = false; const l = T.kunci(); if (l) { this.sisi = [-this.sisi[0] as 1 | -1, -this.sisi[1] as 1 | -1]; this.lilit++; if (this.alat) this.jepit = null; } this.tj = [null, null]; this.tjA = null; this.saatKencang?.(l); }
	}
	/** Jepit atau lepas ekor dengan rahang. Mengembalikan jarak bila ekor terlalu jauh. */
	jepitEkor(): number { if (!this.alat) return -1; if (this.jepit !== null) { this.jepit = null; return 0; } const u = (1 - this.aktif) as 0 | 1, d = jr(this.alat.p, this.T.ujung(u)); if (d > 11) return d; this.alat.p = this.T.ujung(u); this.jepit = u; return 0; }
}
