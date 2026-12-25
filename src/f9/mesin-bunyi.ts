/**
 * Mesin bunyi stetoskop: sintesis bunyi jantung, napas, dan usus dari data skenario (bukan rekaman pasien).
 * Dipisahkan dari halaman Auskultasi dan Studio Stetoskop supaya Pixel Game memakai mesin yang sama tanpa duplikasi.
 */
import type { Kss, Lt, Jam, Sb, Sisi } from "./data/bunyi";

export type Ev = { t: number; kind: "thump" | "noise" | "tone" | "click"; dur: number; f: number; amp: number; shape?: "cd" | "flat" | "dec" | "cre" | "insp" | "exp"; q?: number; f2?: number };
/** Bentuk minimum satu bunyi yang bisa diputar mesin. */
export interface Bunyi { id: string; grp: "jantung" | "paru"; cycle: (hr: number) => { len: number; ev: Ev[] } }
/** Bilangan acak berulang (mulberry32), supaya letupan ronki sama tiap kali diputar. */
const acak = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class Engine {
	ctx: AudioContext | null = null; master: GainNode | null = null; noiseBuf: AudioBuffer | null = null; timer = 0; next = 0; snd: Bunyi | null = null; hr = 72; on = false; t0 = 0; vol = 0.8;
	/** Konteks audio dan derau putih; dipakai juga oleh Studio stetoskop. */
	protected siap(): AudioContext {
		if (!this.ctx) { const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; this.ctx = new AC(); }
		const c = this.ctx; void c.resume();
		if (!this.noiseBuf) { const n = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, n, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
		return c;
	}
	start(s: Bunyi, hr: number) {
		this.stop(); const c = this.siap();
		this.master = c.createGain(); this.master.gain.value = this.vol;
		const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = s.grp === "jantung" ? 1400 : 2600;
		this.master.connect(lp); lp.connect(c.destination);
		this.snd = s; this.hr = hr; this.on = true; this.next = c.currentTime + 0.08; this.t0 = this.next;
		this.timer = window.setInterval(() => this.sched(), 60);
		this.sched();
	}
	stop() { this.on = false; window.clearInterval(this.timer); this.timer = 0; if (this.master) { try { this.master.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.02); const m = this.master; window.setTimeout(() => m.disconnect(), 200); } catch { /* */ } } this.master = null; }
	setVol(v: number) { this.vol = v; if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
	protected sched() {
		if (!this.on || !this.ctx || !this.snd) return;
		while (this.next < this.ctx.currentTime + 0.5) { const cy = this.snd.cycle(this.hr); for (const e of cy.ev) this.play(e, this.next + e.t); this.next += cy.len; }
	}
	protected env(g: GainNode, t: number, e: Ev) {
		const p = g.gain; const a = e.amp, d = e.dur;
		p.setValueAtTime(0.0001, t);
		switch (e.shape) {
			case "cd": p.linearRampToValueAtTime(a, t + d * 0.45); p.linearRampToValueAtTime(0.0001, t + d); break;
			case "dec": p.linearRampToValueAtTime(a, t + 0.02); p.exponentialRampToValueAtTime(0.0005, t + d); break;
			case "cre": p.exponentialRampToValueAtTime(a, t + d * 0.92); p.linearRampToValueAtTime(0.0001, t + d); break;
			case "insp": p.linearRampToValueAtTime(a, t + d * 0.6); p.linearRampToValueAtTime(0.0001, t + d); break;
			default: p.linearRampToValueAtTime(a, t + Math.min(0.03, d * 0.2)); p.setValueAtTime(a, t + d * 0.85); p.linearRampToValueAtTime(0.0001, t + d);
		}
	}
	protected play(e: Ev, t: number, out: AudioNode = this.master!) {
		const c = this.ctx!;
		if (e.kind === "thump") {
			const o = c.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(e.f * 1.6, t); o.frequency.exponentialRampToValueAtTime(e.f, t + e.dur * 0.6);
			const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(e.amp, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + e.dur);
			o.connect(g); g.connect(out); o.start(t); o.stop(t + e.dur + 0.02);
			const n = c.createBufferSource(); n.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 220; const ng = c.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(e.amp * 0.35, t + 0.005); ng.gain.exponentialRampToValueAtTime(0.0005, t + e.dur * 0.6);
			n.connect(f); f.connect(ng); ng.connect(out); n.start(t, Math.random()); n.stop(t + e.dur);
		} else if (e.kind === "click") {
			const n = c.createBufferSource(); n.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = e.f; f.Q.value = 1.2;
			const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(e.amp, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0005, t + e.dur);
			n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + e.dur + 0.01);
		} else if (e.kind === "noise") {
			const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = e.f; f.Q.value = e.q ?? 1;
			const g = c.createGain(); this.env(g, t, e); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + e.dur + 0.02);
		} else {
			const o = c.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(e.f, t); if (e.f2) o.frequency.linearRampToValueAtTime(e.f2, t + e.dur);
			const vib = c.createOscillator(); vib.frequency.value = 6; const vg = c.createGain(); vg.gain.value = e.f * 0.012; vib.connect(vg); vg.connect(o.frequency);
			const g = c.createGain(); this.env(g, t, e); o.connect(g); g.connect(out); o.start(t); vib.start(t); o.stop(t + e.dur + 0.02); vib.stop(t + e.dur + 0.02);
		}
	}
	/** id bunyi yang sedang berbunyi. */
	now(): string { return this.on && this.snd ? this.snd.id : ""; }
	/** Posisi dalam siklus (0..1) untuk kursor fonokardiogram. */
	phase(): number { if (!this.on || !this.ctx || !this.snd) return -1; const len = this.snd.cycle(this.hr).len; return (((this.ctx.currentTime - this.t0) % len) + len) % len / len; }
}

export const RY = 452 / 400;
const jarak = (l: Lt, x: number, y: number) => { let px = l[1], py = l[2]; if (l[5] !== undefined) { const dx = l[5] - l[1], dy = (l[6]! - l[2]) * RY, t = Math.max(0, Math.min(1, ((x - l[1]) * dx + (y - l[2]) * RY * dy) / (dx * dx + dy * dy || 1))); px = l[1] + (l[5] - l[1]) * t; py = l[2] + (l[6]! - l[2]) * t; } return Math.hypot(x - px, (y - py) * RY); };
export interface Pos { s: Sisi; x: number; y: number; tempel: boolean; bel: boolean; tahan: boolean }
/** Kuat satu sumber bunyi di letak stetoskop. */
export function bobot(k: Kss, b: Sb, p: Pos): number {
	if (!p.tempel || (b.j === "napas" && p.tahan)) return 0; let g = 0; for (const l of b.l) if (l[0] === p.s) { const d = jarak(l, p.x, p.y) / l[3]; g = Math.max(g, l[4] * Math.exp(-1.15 * d * d)); }
	if (b.id === "ves") for (const r of k.redup ?? []) if (r[0] === p.s) { const d = Math.hypot(p.x - r[1], (p.y - r[2]) * RY) / r[3]; g *= 1 - (1 - r[4]) * Math.max(0, Math.min(1, 1.6 - d * 1.35)); }
	return g * (p.bel ? (b.rendah ? 1.3 : b.id === "S1" || b.id === "A2" || b.id === "P2" ? .8 : .5) : b.rendah ? .28 : 1);
}
export const jam = (hr: number, insp: boolean): Jam => { const len = 60 / hr; return { len, s1: .02, s2: .02 + Math.min(.34, .12 + len * .28), insp }; };
/** Mesin campuran: tiap sumber punya penguat sendiri sehingga geseran stetoskop terdengar mulus. */
export class Mesin extends Engine {
	k: Kss | null = null; p: Pos = { s: "d", x: .5, y: .5, tempel: true, bel: false, tahan: false }; lj = 1; G = new Map<string, GainNode>(); an: AnalyserNode | null = null; bq: BiquadFilterNode | null = null; nj = 0; nn = 0; nu = 0; dj = 0; dn = 0; private B = new Float32Array(512); private R = acak(77);
	main(k: Kss) {
		this.stop(); const c = this.siap(); this.master = c.createGain(); this.master.gain.value = this.vol * 1.25; this.bq = c.createBiquadFilter(); this.an = c.createAnalyser(); this.an.fftSize = 1024; this.master.connect(this.bq); this.bq.connect(this.an); this.an.connect(c.destination); this.G.clear(); this.k = k; this.nada9();
		k.s.forEach((b, i) => { const g = c.createGain(); g.gain.value = bobot(k, b, this.p); g.connect(this.master!); this.G.set(b.id + i, g); }); this.on = true; const t = c.currentTime + .08; this.nj = this.nn = this.nu = t; this.dj = this.dn = t; this.timer = window.setInterval(() => this.sched(), 60); this.sched();
	}
	private nada9() { if (this.bq) { this.bq.type = "lowpass"; this.bq.frequency.value = this.p.bel ? 420 : 3200; } }
	atur() { const c = this.ctx; if (!c || !this.k) return; this.nada9(); this.k.s.forEach((b, i) => this.G.get(b.id + i)?.gain.setTargetAtTime(bobot(this.k!, b, this.p), c.currentTime, .045)); }
	volume(v: number) { this.vol = v; if (this.master && this.ctx) this.master.gain.setTargetAtTime(v * 1.25, this.ctx.currentTime, .05); }
	protected override sched() {
		if (!this.on || !this.ctx || !this.k) return; const c = this.ctx, k = this.k, L = 1 / this.lj, akhir = c.currentTime + .5, rr = 60 / (k.rr ?? 15);
		const kirim = (j: Sb["j"], t0: number, skala: number, h: Jam) => k.s.forEach((b, i) => { if (b.j !== j) return; const g = this.G.get(b.id + i); if (!g) return; for (const e of b.ev(h, () => this.R())) { const dur = e.kind === "click" ? e.dur : e.dur * skala * L, t = t0 + e.t * skala * L; if (t > c.currentTime - .02) this.play({ ...e, dur }, Math.max(t, c.currentTime + .004), g); } });
		while (this.nn < akhir) { this.dn = this.nn; kirim("napas", this.nn, rr, jam(60, true)); this.nn += rr * L; }
		while (this.nj < akhir) { const f = (((this.nj - this.dn) / (rr * L)) % 1 + 1) % 1, h = jam(k.hr ?? 74, f < .4 && !this.p.tahan); this.dj = this.nj; kirim("jantung", this.nj, 1, h); this.nj += h.len * L; }
		while (this.nu < akhir) { kirim("usus", this.nu, 1, jam(60, true)); this.nu += 8 * L; }
	}
	/** Waktu berjalan sejak denyut atau napas terakhir, dalam detik model. */
	sejak(j: "jantung" | "napas"): number { if (!this.on || !this.ctx) return -1; const len = j === "jantung" ? 60 / (this.k?.hr ?? 74) : 60 / (this.k?.rr ?? 15), t = (this.ctx.currentTime - (j === "jantung" ? this.dj : this.dn)) * this.lj; return ((t % len) + len) % len; }
	gelombang(): Float32Array { if (this.on && this.an) this.an.getFloatTimeDomainData(this.B as Float32Array<ArrayBuffer>); else this.B.fill(0); return this.B; }
	henti() { this.stop(); this.k = null; }
}
export const ME = new Mesin();
