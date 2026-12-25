/** Pasien yang hidup: bernapas, berkedip, melirik, batuk, bersin, dan bereaksi. Gejala hanya yang tertulis di skenario. */
import { MIMIK, type Mimik } from "./seni/wajah";
import type { Suara } from "./suara";
import type { Gejala, NamaMimik, Skenario } from "./tipe";

export const RAUT: Record<NamaMimik, Partial<Mimik>> = {
	biasa: {}, senyum: { mulut: "senyum" }, lemas: { mata: 0.72, cemas: 0.4, dy: 1 }, cemas: { cemas: 1, mulut: "sedih" }, nyeri: { mata: 0.25, cemas: 1, mulut: "meringis", keringat: 0.5 }, batuk: { mata: 0, mulut: "batuk", tangan: "mulut" }, bersin: { mata: 0, tangan: "tisuhidung" }, lega: { mulut: "senyum", mata: 0.9 }, bingung: { alis: 1, asim: 0.5, mulut: "diam" }, malu: { lx: 0.5, ly: 0.6, pipi: 1 }, sesak: { mulut: "a", cemas: 0.8 }, kesal: { alis: -1, mulut: "sedih" },
};
const LAMA: Partial<Record<Gejala, number>> = { batuk: 1.25, bersin: 1.9, ingus: 1.5, lemas: 1.8, pusing: 2, nyeriperut: 1.8, nyeridada: 1.8, menggigil: 1.6, gatal: 1.4 };
export class Hidup {
	t = 0; private raut: NamaMimik = "biasa"; private rautHabis = 0; private bicaraHabis = 0; private kedip = 2.4; private kedipT = 0; private G: { g: Gejala; t: number; bunyi: number } | null = null; private jeda = new Map<Gejala, number>(); lx = 0; ly = 0; private tx = 0; private ty = 0; private lirik = 3; diam = false; /** fase napas 0–1 (0 = awal tarik napas) */ fase = 0; dalam = 0; laju = 1; tetap: Partial<Mimik> = {}; /** gejala terakhir yang dimulai, untuk dunia game */ baru: Gejala | null = null;
	constructor(readonly sk: Skenario, private s: Suara | null, private rnd: () => number = Math.random) { for (const g of sk.gejala) this.jeda.set(g.g, g.tiap * (0.35 + rnd() * 0.6)); }
	private get p() { return this.sk.pasien.sex === "P"; }
	ekspresi(m: NamaMimik, dur = 3) { this.raut = m; this.rautHabis = this.t + dur; } bicara(dur: number) { this.bicaraHabis = this.t + dur; } lihat(x: number, y: number) { this.tx = Math.max(-1, Math.min(1, x)); this.ty = Math.max(-1, Math.min(1, y)); this.lirik = 1.4; }
	picu(g: Gejala) { if (this.G) return; this.G = { g, t: 0, bunyi: 0 }; this.baru = g; } get sibuk() { return !!this.G; } get gejala(): Gejala | null { return this.G?.g ?? null; }
	/** kedalaman napas 0–1 */ get napas() { const f = this.fase; return (f < 0.4 ? Math.sin((f / 0.4) * Math.PI * 0.5) : Math.max(0, Math.cos(((f - 0.4) / 0.45) * Math.PI * 0.5))) * (1 + this.dalam * 0.8); }
	maju(dt0: number): Mimik {
		const dt = dt0 * this.laju; this.t += dt; const rr = this.sk.ttv.rr; this.fase = (this.fase + dt * (rr / 60)) % 1; if (!this.diam && !this.G && this.t > this.bicaraHabis + 0.4) for (const x of this.sk.gejala) { const s = (this.jeda.get(x.g) ?? x.tiap) - dt; if (s <= 0) { this.jeda.set(x.g, x.tiap * (0.7 + this.rnd() * 0.7)); this.picu(x.g); break; } this.jeda.set(x.g, s); }
		this.lirik -= dt; if (this.lirik <= 0) { this.lirik = 1.6 + this.rnd() * 3; if (this.rnd() < 0.55) { this.tx = 0; this.ty = 0; } else { this.tx = (this.rnd() - 0.5) * 1.3; this.ty = (this.rnd() - 0.4) * 0.6; } } const a = Math.min(1, dt * 9); this.lx += (this.tx - this.lx) * a; this.ly += (this.ty - this.ly) * a;
		this.kedip -= dt; if (this.kedip <= 0) { this.kedipT = 0.16; this.kedip = 2.2 + this.rnd() * 3.4; } this.kedipT = Math.max(0, this.kedipT - dt);
		const dasar: Partial<Mimik> = {}; if (this.sk.gejala.some((x) => x.g === "ingus" || x.g === "bersin")) { dasar.merahHidung = 0.8; dasar.berkaca = true; } if (this.sk.gejala.some((x) => x.g === "lemas")) dasar.mata = 0.86; if (this.sk.gejala.some((x) => x.g === "sesak")) dasar.keringat = 0.4;
		const m: Mimik = { ...MIMIK, ...dasar, lx: this.lx, ly: this.ly, napas: this.napas, ...(this.t < this.rautHabis ? RAUT[this.raut] : {}), ...this.tetap }; if (this.t < this.bicaraHabis) m.mulut = (["a", "e", "diam", "o", "e", "diam"] as const)[Math.floor(this.t * 9) % 6]; if (this.kedipT > 0) m.mata = Math.min(m.mata, this.kedipT > 0.05 && this.kedipT < 0.12 ? 0 : 0.4);
		if (this.G) this.gerakGejala(m, dt); return m;
	}
	private gerakGejala(m: Mimik, dt: number) {
		const G = this.G!, t = (G.t += dt), L = LAMA[G.g] ?? 1.5, sekali = (n: number, w: number, f: () => void) => { if (G.bunyi === n && t >= w) { G.bunyi++; f(); } };
		if (G.g === "batuk") { m.tangan = "mulut"; if (t > 0.2) { m.mata = 0; m.mulut = "batuk"; m.cemas = 0.6; const u = (t - 0.2) % 0.36; m.dy = t < 0.95 ? (u < 0.12 ? 4 : 1) : 1; } sekali(0, 0.2, () => this.s?.batuk(this.p)); }
		else if (G.g === "bersin") { if (t < 0.55) { m.mata = 0.35; m.mulut = "o"; m.dy = -2 - t * 2; m.alis = 1; } else if (t < 1) { m.mata = 0; m.tangan = "tisuhidung"; m.dy = 6; m.cemas = 0.8; } else { m.tangan = "tisuhidung"; m.mata = 0.6; m.merahHidung = 1; } sekali(0, 0.05, () => this.s?.bersin(this.p)); }
		else if (G.g === "ingus") { m.tangan = "tisuhidung"; m.mata = 0.55; m.merahHidung = 1; m.dy = 1; sekali(0, 0.3, () => this.s?.ingus()); }
		else if (G.g === "lemas") { m.mata = 0.45; m.dy = 2; m.cemas = 0.5; m.mulut = t < 0.9 ? "o" : "diam"; sekali(0, 0.1, () => this.s?.hela()); }
		else if (G.g === "pusing") { m.mata = 0.2; m.tangan = "pelipis"; m.cemas = 1; } else if (G.g === "nyeriperut" || G.g === "nyeridada") { m.mata = 0.2; m.mulut = "meringis"; m.cemas = 1; m.dy = 2; if (G.g === "nyeridada") m.tangan = "dada"; sekali(0, 0.05, () => this.s?.aduh(this.p)); } else if (G.g === "sesak") { m.mulut = "a"; m.cemas = 1; } else if (G.g === "menggigil") m.dx = Math.floor(t * 18) % 2 ? 1 : -1;
		if (t >= L) this.G = null;
	}
}
