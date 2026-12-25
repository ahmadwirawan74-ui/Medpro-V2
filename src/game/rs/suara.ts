/**
 * Bunyi Pixel Hospital. Semuanya sintesis (simulasi pendidikan), bukan rekaman pasien.
 * Lima jalur volume terpisah: musik dan lingkungan diatur mesin game, sedangkan efek, pasien, dan medis diatur di sini.
 * Auskultasi memakai mesin bunyi MedPro (src/f9/mesin-bunyi.ts) pada konteks audio yang sama.
 */
import { ME } from "../../f9/mesin-bunyi";

export type Jalur = "musik" | "efek" | "lingkungan" | "pasien" | "medis";
export const NAMA_JALUR: Record<Jalur, string> = { musik: "Musik", efek: "Efek", lingkungan: "Suasana", pasien: "Suara pasien", medis: "Suara medis" };
export type Ketuk = "sonor" | "redup" | "pekak" | "timpani" | "hipersonor";
export const NAMA_KETUK: Record<Ketuk, string> = { sonor: "Sonor", redup: "Redup", pekak: "Pekak", timpani: "Timpani", hipersonor: "Hipersonor" };
export const KET_KETUK: Record<Ketuk, string> = { sonor: "bergaung, nada rendah", redup: "pendek, kurang bergaung", pekak: "sangat pendek, seperti mengetuk paha", timpani: "bergaung seperti drum", hipersonor: "sangat bergaung dan panjang" };

export class Suara {
	c: AudioContext | null = null; vol: Record<Jalur, number> = { musik: 0.5, efek: 0.7, lingkungan: 0.5, pasien: 0.8, medis: 0.9 }; bisu = false; private J = new Map<Jalur, GainNode>(); private B: AudioBuffer | null = null;
	/** dipanggil saat bunyi terdengar: untuk subtitle dan isyarat visual */ teks: (t: string) => void = () => {}; /** musik dan suasana game ditekan saat auskultasi */ redam: (ya: boolean) => void = () => {};
	siap(): AudioContext | null {
		if (!this.c) { const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!AC) return null; try { this.c = ME.ctx ?? new AC(); ME.ctx ??= this.c; } catch { return null; } const n = this.c.sampleRate * 2; this.B = this.c.createBuffer(1, n, this.c.sampleRate); const d = this.B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (const j of ["efek", "pasien", "medis"] as Jalur[]) { const g = this.c.createGain(); g.connect(this.c.destination); this.J.set(j, g); } this.atur(); }
		if (this.c.state === "suspended") void this.c.resume().catch(() => {}); return this.c;
	}
	atur(v?: Partial<Record<Jalur, number>>) { Object.assign(this.vol, v ?? {}); for (const [j, g] of this.J) g.gain.value = this.bisu ? 0 : this.vol[j]; ME.volume(this.bisu ? 0 : this.vol.medis); }
	private derau(j: Jalur, t0: number, dur: number, f0: number, f1: number, q: number, amp: number, naik = 0.01, tipe: BiquadFilterType = "bandpass") { const c = this.c!, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0; n.buffer = this.B; n.loop = true; f.type = tipe; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + naik); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); n.connect(f); f.connect(g); g.connect(this.J.get(j)!); n.start(t, Math.random()); n.stop(t + dur + 0.03); }
	private nada(j: Jalur, t0: number, dur: number, f0: number, f1: number, amp: number, tipe: OscillatorType = "sine", naik = 0.005) { const c = this.c!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; o.type = tipe; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp, t + naik); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); o.connect(g); g.connect(this.J.get(j)!); o.start(t); o.stop(t + dur + 0.03); }
	private boleh() { return !this.bisu && !!this.siap(); }
	// ------------------------------------------------------------ pasien
	batuk(p = false) { this.teks("[batuk]"); if (!this.boleh()) return; const f = p ? 1.25 : 1; for (const [t, a] of [[0, 1], [0.34, 0.75]]) { this.derau("pasien", t, 0.09, 1900 * f, 900 * f, 0.6, 0.55 * a, 0.004); this.derau("pasien", t + 0.04, 0.24, 900 * f, 420 * f, 0.8, 0.3 * a, 0.02); this.nada("pasien", t + 0.05, 0.16, 250 * f, 170 * f, 0.12 * a, "sawtooth", 0.02); } }
	bersin(p = false) { this.teks("[bersin]"); if (!this.boleh()) return; const f = p ? 1.2 : 1; this.derau("pasien", 0, 0.42, 500 * f, 1100 * f, 1, 0.14, 0.32); this.nada("pasien", 0.08, 0.34, 260 * f, 390 * f, 0.05, "sawtooth", 0.2); this.derau("pasien", 0.5, 0.3, 4200, 1500, 0.5, 0.6, 0.004); this.nada("pasien", 0.5, 0.14, 420 * f, 200 * f, 0.14, "sawtooth", 0.006); }
	ingus() { this.teks("[menarik ingus]"); if (!this.boleh()) return; this.derau("pasien", 0, 0.32, 700, 1900, 2.2, 0.22, 0.2); this.derau("pasien", 0.36, 0.2, 900, 2100, 2.4, 0.16, 0.12); }
	hela() { this.teks("[menghela napas]"); if (!this.boleh()) return; this.derau("pasien", 0, 0.9, 900, 350, 0.7, 0.12, 0.25); }
	aduh(p = false) { this.teks("[mengaduh]"); if (!this.boleh()) return; const f = p ? 1.5 : 1; this.nada("pasien", 0, 0.3, 190 * f, 150 * f, 0.16, "sawtooth", 0.03); this.derau("pasien", 0, 0.24, 800, 500, 1, 0.05, 0.04); }
	aaa(p = false, dur = 1.6) { this.teks("[aaa]"); if (!this.boleh()) return; const c = this.c!, f = p ? 212 : 128, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.94, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.08); g.gain.setValueAtTime(0.2, t + dur - 0.15); g.gain.linearRampToValueAtTime(0.0001, t + dur); for (const [fr, q, a] of [[850, 9, 1], [1250, 10, 0.55], [2700, 9, 0.16]]) { const b = c.createBiquadFilter(), ga = c.createGain(); b.type = "bandpass"; b.frequency.value = fr * (p ? 1.12 : 1); b.Q.value = q; ga.gain.value = a; o.connect(b); b.connect(ga); ga.connect(g); } g.connect(this.J.get("pasien")!); o.start(t); o.stop(t + dur + 0.05); }
	/** Bunyi suku kata pendek saat dialog muncul, dengan tinggi suara sesuai pasien. */
	bicara(f: number) { if (!this.boleh()) return; this.nada("pasien", 0, 0.05, f * (0.92 + Math.random() * 0.2), f, 0.05, "triangle", 0.006); }
	// ------------------------------------------------------------ alat
	klik() { if (this.boleh()) this.nada("efek", 0, 0.04, 900, 600, 0.09, "square", 0.002); } ambil() { if (this.boleh()) { this.derau("efek", 0, 0.07, 2600, 1200, 1.4, 0.14); this.nada("efek", 0.03, 0.06, 520, 760, 0.07, "triangle"); } } taruh() { if (this.boleh()) this.derau("efek", 0, 0.09, 900, 380, 1, 0.2); }
	ok() { if (this.boleh()) { this.nada("efek", 0, 0.09, 660, 660, 0.1, "triangle"); this.nada("efek", 0.09, 0.16, 990, 990, 0.1, "triangle"); } } catat() { if (this.boleh()) for (const t of [0, 0.07, 0.13]) this.derau("efek", t, 0.05, 3800, 2600, 1.5, 0.08); } salah() { if (this.boleh()) this.nada("efek", 0, 0.18, 240, 170, 0.12, "triangle"); }
	bip(f = 1900) { this.teks("[bip]"); if (this.boleh()) for (const t of [0, 0.22, 0.44]) this.nada("efek", t, 0.12, f, f, 0.08, "square"); } bipNadi(sat: number) { if (this.boleh()) this.nada("efek", 0, 0.07, 500 + Math.max(0, sat - 70) * 14, 500 + Math.max(0, sat - 70) * 14, 0.06, "sine"); } detik() { if (this.boleh()) this.derau("efek", 0, 0.025, 3200, 2600, 4, 0.07); }
	air() { this.teks("[air mengalir]"); if (this.boleh()) this.derau("efek", 0, 1.6, 1400, 1700, 0.5, 0.16, 0.2); } semprot() { if (this.boleh()) this.derau("efek", 0, 0.22, 5200, 3000, 0.8, 0.16, 0.02); } tirai() { if (this.boleh()) this.derau("efek", 0, 0.5, 2400, 1500, 0.7, 0.14, 0.1); }
	pompa(p: number) { if (this.boleh()) { this.derau("efek", 0, 0.16, 700 + p * 2, 300, 0.9, 0.22, 0.03); this.derau("efek", 0.16, 0.1, 1800, 900, 1, 0.05); } } desis(k: number) { if (this.boleh() && k > 0) this.derau("efek", 0, 0.14, 3600, 3300, 0.7, Math.min(0.1, k * 0.02), 0.03); }
	denyut(k = 1) { if (this.boleh()) this.nada("medis", 0, 0.11, 72, 48, 0.28 * k); }
	/** Bunyi Korotkoff: fase 1–4; di luar itu senyap. */
	korotkoff(f: 1 | 2 | 3 | 4) { if (!this.boleh()) return; const [fr, a, d, r] = ({ 1: [92, 0.75, 0.075, 0.12], 2: [78, 0.6, 0.12, 0.3], 3: [98, 0.95, 0.08, 0.12], 4: [56, 0.34, 0.12, 0.05] } as const)[f]; this.nada("medis", 0, d, fr * 1.5, fr, a); this.derau("medis", 0, d * 1.5, 260, 160, 0.8, r, 0.006, "lowpass"); }
	/** Ketukan perkusi; nada dan gaung membedakan lima kategori. */
	/** Palu refleks mengenai tendon: bunyi benda, bukan nada perkusi. */
	palu() { this.teks("[ketukan palu]"); this.taruh(); }
	ketuk(k: Ketuk) { this.teks(`[ketukan ${NAMA_KETUK[k].toLowerCase()}: ${KET_KETUK[k]}]`); if (!this.boleh()) return; const [f, d, a, g] = ({ sonor: [152, 0.2, 0.6, 0.24], redup: [235, 0.085, 0.42, 0.2], pekak: [320, 0.045, 0.3, 0.2], timpani: [245, 0.32, 0.6, 0.12], hipersonor: [112, 0.36, 0.75, 0.24] } as const)[k]; this.nada("medis", 0, d, f * 1.12, f, a, k === "timpani" ? "triangle" : "sine", 0.003); this.derau("medis", 0, 0.03, 1200, 700, 0.8, g, 0.002); if (k === "sonor" || k === "hipersonor") this.nada("medis", 0.004, d * 0.8, f * 2.1, f * 2, a * 0.2, "sine"); }
	garpu(dur = 2.4, a = 0.12) { this.teks("[dengung garpu tala 512 Hz]"); if (this.boleh()) { this.nada("medis", 0, dur, 512, 511, a, "sine", 0.02); this.nada("medis", 0, dur * 0.5, 1024, 1022, a * 0.2, "sine", 0.02); } }
	henti() { ME.henti(); this.redam(false); } tutup() { this.henti(); for (const g of this.J.values()) { try { g.disconnect(); } catch { /* sudah lepas */ } } this.J.clear(); this.c = null; this.B = null; }
}
