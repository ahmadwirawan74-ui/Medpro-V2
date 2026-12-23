/**
 * MedPro 1.2 — Simulasi auskultasi: bunyi jantung & paru disintesis langsung (Web Audio API), bukan rekaman.
 * Dilengkapi fonokardiogram bergerak, penjelasan, tautan titik auskultasi 3D, dan kuis tebak bunyi.
 * Bunyi sintetis adalah pendekatan didaktik — dengarkan dengan headphone/earphone (frekuensi rendah).
 */
import { catatJawab } from "./f9/dasar";
import type { HubView } from "./hub-view";
import { openAnatMode } from "./med-anat";
import { bukaAlat } from "./ct/dwi";
import { play } from "./sound";
import { alertBox, btn, card, grid, note, pageHead, tabs, tile, Tone } from "./kit";

export type Ev = { t: number; kind: "thump" | "noise" | "tone" | "click"; dur: number; f: number; amp: number; shape?: "cd" | "flat" | "dec" | "cre" | "insp" | "exp"; q?: number; f2?: number };
export interface Snd { id: string; grp: "jantung" | "paru"; name: string; where: string; desc: string; dz: string[]; tone: Tone; cycle: (hr: number) => { len: number; ev: Ev[] } }

const S1 = (t: number, a = 1): Ev[] => [{ t, kind: "thump", dur: 0.11, f: 42, amp: 0.9 * a }, { t: t + 0.012, kind: "thump", dur: 0.08, f: 58, amp: 0.5 * a }];
const S2 = (t: number, a = 1, split = 0): Ev[] => split ? [{ t, kind: "thump", dur: 0.07, f: 62, amp: 0.75 * a }, { t: t + split, kind: "thump", dur: 0.06, f: 70, amp: 0.55 * a }] : [{ t, kind: "thump", dur: 0.075, f: 64, amp: 0.8 * a }];
const heart = (hr: number) => { const len = 60 / hr; const sys = Math.min(0.34, 0.12 + len * 0.28); return { len, s1: 0.02, s2: 0.02 + sys }; };

export const SOUNDS: Snd[] = [
	{ id: "normal", grp: "jantung", name: "Normal (S1–S2)", where: "Semua titik", desc: "S1 (\"lub\") = penutupan katup mitral & trikuspid, paling keras di apeks. S2 (\"dub\") = penutupan katup aorta & pulmonal, paling keras di basis. Sistole lebih pendek dari diastole.", dz: [], tone: "green", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1), ...S2(h.s2)] }; } },
	{ id: "split", grp: "jantung", name: "Split S2 fisiologis", where: "Pulmonal (ICS 2 kiri)", desc: "S2 terpisah (A2 lalu P2) saat inspirasi karena aliran balik vena ke jantung kanan meningkat; menyatu saat ekspirasi. Normal pada anak & dewasa muda.", dz: ["Normal", "Split lebar menetap: ASD", "Split paradoks: LBBB, stenosis aorta berat"], tone: "blue", cycle: (hr) => { const h = heart(hr); return { len: h.len * 2, ev: [...S1(h.s1), ...S2(h.s2), ...S1(h.len + h.s1), ...S2(h.len + h.s2, 1, 0.05)] }; } },
	{ id: "s3", grp: "jantung", name: "S3 (gallop ventrikel)", where: "Apeks, bel, dekubitus kiri", desc: "Bunyi bernada rendah 0,12–0,18 detik setelah S2 (\"Ken-tuck-y\"), akibat pengisian cepat ventrikel yang tidak patuh/overload volume. Normal pada anak/atlet/hamil.", dz: ["Gagal jantung sistolik", "Regurgitasi mitral berat", "Kelebihan cairan"], tone: "amber", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1), ...S2(h.s2), { t: h.s2 + 0.15, kind: "thump", dur: 0.07, f: 30, amp: 0.55 }] }; } },
	{ id: "s4", grp: "jantung", name: "S4 (gallop atrium)", where: "Apeks, bel", desc: "Bunyi bernada rendah tepat sebelum S1 (\"Ten-nes-see\"), akibat kontraksi atrium ke ventrikel yang kaku. Selalu patologis pada dewasa; hilang bila AF.", dz: ["Hipertensi (LVH)", "Stenosis aorta", "Kardiomiopati hipertrofik", "Iskemia akut"], tone: "amber", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [{ t: h.len - 0.09, kind: "thump", dur: 0.06, f: 28, amp: 0.5 }, ...S1(h.s1), ...S2(h.s2)] }; } },
	{ id: "as", grp: "jantung", name: "Stenosis aorta", where: "Aorta (ICS 2 kanan), menjalar ke karotis", desc: "Murmur sistolik ejeksi crescendo–decrescendo (berbentuk berlian), kasar, mulai setelah S1 dan berakhir sebelum S2. Makin berat: puncak murmur makin lambat, S2 melemah.", dz: ["Stenosis aorta degeneratif/kalsifikasi", "Katup bikuspid", "Penyakit jantung rematik"], tone: "red", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1), { t: h.s1 + 0.07, kind: "noise", dur: h.s2 - h.s1 - 0.1, f: 240, q: 1.6, amp: 0.55, shape: "cd" }, ...S2(h.s2, 0.6)] }; } },
	{ id: "mr", grp: "jantung", name: "Regurgitasi mitral (pansistolik)", where: "Apeks, menjalar ke aksila kiri", desc: "Murmur pansistolik (holosistolik) bernada tinggi, mendatar, dari S1 sampai S2 dan menutupi keduanya. Pola serupa: regurgitasi trikuspid (bertambah saat inspirasi) dan VSD (parasternal kiri bawah, kasar).", dz: ["Regurgitasi mitral (rematik, prolaps, iskemik)", "Regurgitasi trikuspid", "Defek septum ventrikel"], tone: "red", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1, 0.7), { t: h.s1 + 0.01, kind: "noise", dur: h.s2 - h.s1 + 0.02, f: 420, q: 1.2, amp: 0.42, shape: "flat" }, ...S2(h.s2, 0.7)] }; } },
	{ id: "ar", grp: "jantung", name: "Regurgitasi aorta", where: "Erb (ICS 3 kiri), pasien duduk condong ke depan, ekspirasi tahan", desc: "Murmur diastolik dini decrescendo, bernada tinggi, \"meniup\", langsung setelah S2. Tanda perifer: tekanan nadi lebar, nadi Corrigan/water-hammer.", dz: ["Regurgitasi aorta (rematik, endokarditis, diseksi, dilatasi akar aorta)"], tone: "red", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1), ...S2(h.s2), { t: h.s2 + 0.02, kind: "noise", dur: (h.len - h.s2) * 0.62, f: 650, q: 1.4, amp: 0.38, shape: "dec" }] }; } },
	{ id: "ms", grp: "jantung", name: "Stenosis mitral", where: "Apeks, bel, dekubitus lateral kiri", desc: "S1 keras, opening snap setelah S2, lalu murmur diastolik bernada rendah \"menggeram\" (rumble) dengan aksentuasi presistolik (bila irama sinus). Sering pada penyakit jantung rematik.", dz: ["Penyakit jantung rematik", "Kalsifikasi annulus mitral"], tone: "red", cycle: (hr) => { const h = heart(hr); const os = h.s2 + 0.08; return { len: h.len, ev: [...S1(h.s1, 1.3), ...S2(h.s2), { t: os, kind: "click", dur: 0.03, f: 140, amp: 0.55 }, { t: os + 0.04, kind: "noise", dur: (h.len - os) * 0.5, f: 90, q: 2.2, amp: 0.55, shape: "dec" }, { t: h.len - 0.16, kind: "noise", dur: 0.15, f: 100, q: 2.2, amp: 0.55, shape: "cre" }] }; } },
	{ id: "mvp", grp: "jantung", name: "Prolaps katup mitral", where: "Apeks", desc: "Klik midsistolik diikuti murmur sistolik akhir. Berdiri/Valsalva → klik lebih awal & murmur lebih panjang; jongkok → lebih lambat.", dz: ["Prolaps katup mitral (sindrom Barlow)"], tone: "amber", cycle: (hr) => { const h = heart(hr); const ck = h.s1 + (h.s2 - h.s1) * 0.5; return { len: h.len, ev: [...S1(h.s1), { t: ck, kind: "click", dur: 0.02, f: 300, amp: 0.6 }, { t: ck + 0.03, kind: "noise", dur: h.s2 - ck - 0.04, f: 450, q: 1.4, amp: 0.35, shape: "cre" }, ...S2(h.s2)] }; } },
	{ id: "pda", grp: "jantung", name: "Duktus arteriosus paten", where: "Infraklavikula kiri", desc: "Murmur kontinu \"seperti mesin\" yang memuncak di sekitar S2 dan menutupinya. Tekanan nadi lebar.", dz: ["PDA (prematur, rubela kongenital)"], tone: "violet", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1, 0.6), { t: h.s1, kind: "noise", dur: h.s2 - h.s1, f: 300, q: 1, amp: 0.45, shape: "cre" }, { t: h.s2, kind: "noise", dur: (h.len - h.s2) * 0.85, f: 300, q: 1, amp: 0.45, shape: "dec" }, ...S2(h.s2, 0.5)] }; } },
	{ id: "rub", grp: "jantung", name: "Gesekan perikard", where: "Parasternal kiri bawah, pasien condong ke depan", desc: "Bunyi kasar menggaruk dengan hingga 3 komponen (sistol ventrikel, diastol awal, sistol atrium). Tidak hilang saat napas ditahan (beda dengan gesekan pleura).", dz: ["Perikarditis (viral, uremia, pasca IMA/Dressler)", "Tamponade awal"], tone: "violet", cycle: (hr) => { const h = heart(hr); return { len: h.len, ev: [...S1(h.s1, 0.6), { t: h.s1 + 0.05, kind: "noise", dur: 0.12, f: 900, q: 0.7, amp: 0.4, shape: "flat" }, ...S2(h.s2, 0.6), { t: h.s2 + 0.09, kind: "noise", dur: 0.1, f: 900, q: 0.7, amp: 0.35, shape: "flat" }, { t: h.len - 0.13, kind: "noise", dur: 0.09, f: 900, q: 0.7, amp: 0.3, shape: "flat" }] }; } },
	// paru: siklus napas ±4 detik (insp 1,5 s, eksp 2,5 s)
	{ id: "vesik", grp: "paru", name: "Vesikuler (normal)", where: "Sebagian besar lapang paru perifer", desc: "Lembut, bernada rendah; inspirasi lebih panjang & keras dari ekspirasi (I:E ≈ 3:1), tanpa jeda.", dz: [], tone: "green", cycle: () => ({ len: 4, ev: [{ t: 0, kind: "noise", dur: 1.6, f: 380, q: 0.6, amp: 0.5, shape: "insp" }, { t: 1.6, kind: "noise", dur: 0.7, f: 300, q: 0.6, amp: 0.22, shape: "dec" }] }) },
	{ id: "bronk", grp: "paru", name: "Bronkial", where: "Normal di atas trakea/manubrium; abnormal di perifer", desc: "Keras, bernada tinggi, bergema; ekspirasi sama/lebih panjang dari inspirasi dengan jeda di antaranya. Di perifer → konsolidasi (pneumonia) atau di atas efusi (kompresi).", dz: ["Pneumonia lobaris (konsolidasi)", "Atelektasis dengan jalan napas terbuka", "Batas atas efusi pleura"], tone: "amber", cycle: () => ({ len: 4, ev: [{ t: 0, kind: "noise", dur: 1.2, f: 1100, q: 0.9, amp: 0.45, shape: "flat" }, { t: 1.5, kind: "noise", dur: 1.7, f: 1000, q: 0.9, amp: 0.55, shape: "flat" }] }) },
	{ id: "wheeze", grp: "paru", name: "Mengi (wheezing)", where: "Difus, terutama ekspirasi", desc: "Bunyi musikal kontinu bernada tinggi akibat penyempitan saluran napas kecil, terutama saat ekspirasi yang memanjang. Mengi yang 'hilang' pada asma berat (silent chest) = tanda bahaya.", dz: ["Asma", "PPOK eksaserbasi", "Bronkiolitis", "Edema paru (asma kardial)"], tone: "red", cycle: () => ({ len: 4.6, ev: [{ t: 0, kind: "noise", dur: 1.3, f: 380, q: 0.6, amp: 0.35, shape: "insp" }, { t: 1.4, kind: "tone", dur: 2.6, f: 420, f2: 560, amp: 0.22, shape: "flat" }, { t: 1.4, kind: "tone", dur: 2.4, f: 610, f2: 700, amp: 0.12, shape: "dec" }, { t: 1.4, kind: "noise", dur: 2.6, f: 300, q: 0.6, amp: 0.15, shape: "dec" }] }) },
	{ id: "fine", grp: "paru", name: "Ronki basah halus (fine crackles)", where: "Basal paru, akhir inspirasi", desc: "Letupan pendek, halus, bernada tinggi seperti rambut digesek di dekat telinga, terdengar di akhir inspirasi, tidak hilang dengan batuk.", dz: ["Edema paru / gagal jantung", "Fibrosis paru interstisial", "Pneumonia awal"], tone: "red", cycle: () => { const ev: Ev[] = [{ t: 0, kind: "noise", dur: 1.6, f: 380, q: 0.6, amp: 0.35, shape: "insp" }, { t: 1.6, kind: "noise", dur: 0.7, f: 300, q: 0.6, amp: 0.15, shape: "dec" }]; for (let i = 0; i < 14; i++) ev.push({ t: 0.85 + Math.random() * 0.7, kind: "click", dur: 0.006, f: 1800, amp: 0.35 + Math.random() * 0.2 }); return { len: 4, ev }; } },
	{ id: "coarse", grp: "paru", name: "Ronki basah kasar (coarse crackles)", where: "Saluran napas besar, awal inspirasi & ekspirasi", desc: "Letupan lebih keras, bernada rendah, lebih panjang ('gelembung'), di awal inspirasi dan dapat terdengar saat ekspirasi; bisa berubah setelah batuk (sekret).", dz: ["Bronkiektasis", "Bronkitis/PPOK dengan sekret", "Pneumonia"], tone: "red", cycle: () => { const ev: Ev[] = [{ t: 0, kind: "noise", dur: 1.6, f: 380, q: 0.6, amp: 0.3, shape: "insp" }, { t: 1.6, kind: "noise", dur: 0.8, f: 300, q: 0.6, amp: 0.15, shape: "dec" }]; for (let i = 0; i < 9; i++) ev.push({ t: 0.05 + Math.random() * 0.6, kind: "click", dur: 0.018, f: 420, amp: 0.45 + Math.random() * 0.2 }); for (let i = 0; i < 4; i++) ev.push({ t: 1.7 + Math.random() * 0.6, kind: "click", dur: 0.018, f: 380, amp: 0.35 }); return { len: 4, ev }; } },
	{ id: "rhonchi", grp: "paru", name: "Ronki kering (rhonchi)", where: "Saluran napas besar", desc: "Bunyi kontinu bernada rendah seperti mendengkur, akibat sekret di bronkus besar; sering berkurang setelah batuk.", dz: ["Bronkitis", "PPOK", "Aspirasi sekret"], tone: "amber", cycle: () => ({ len: 4, ev: [{ t: 0, kind: "noise", dur: 1.5, f: 380, q: 0.6, amp: 0.3, shape: "insp" }, { t: 0.2, kind: "tone", dur: 1.2, f: 140, f2: 120, amp: 0.25, shape: "flat" }, { t: 1.6, kind: "tone", dur: 1.6, f: 130, f2: 110, amp: 0.3, shape: "dec" }] }) },
	{ id: "stridor", grp: "paru", name: "Stridor", where: "Leher / trakea (terdengar tanpa stetoskop)", desc: "Bunyi bernada tinggi, keras, terutama inspirasi, akibat obstruksi saluran napas atas. DARURAT jalan napas.", dz: ["Croup (laringotrakeobronkitis)", "Epiglotitis", "Benda asing", "Angioedema/anafilaksis", "Abses retrofaring"], tone: "red", cycle: () => ({ len: 3.4, ev: [{ t: 0, kind: "tone", dur: 1.1, f: 980, f2: 1150, amp: 0.25, shape: "insp" }, { t: 0, kind: "noise", dur: 1.1, f: 1400, q: 2.5, amp: 0.25, shape: "insp" }, { t: 1.3, kind: "noise", dur: 1, f: 500, q: 0.6, amp: 0.12, shape: "dec" }] }) },
	{ id: "pleural", grp: "paru", name: "Gesekan pleura", where: "Lateral bawah toraks, area nyeri", desc: "Bunyi kasar menggaruk/berderit seperti kulit baru, pada inspirasi & ekspirasi; hilang bila napas ditahan.", dz: ["Pleuritis (pneumonia, emboli paru, TB)", "Awal efusi pleura"], tone: "violet", cycle: () => { const ev: Ev[] = [{ t: 0, kind: "noise", dur: 1.6, f: 380, q: 0.6, amp: 0.3, shape: "insp" }]; for (let i = 0; i < 6; i++) ev.push({ t: 0.9 + i * 0.12, kind: "noise", dur: 0.07, f: 750, q: 0.8, amp: 0.4, shape: "flat" }); for (let i = 0; i < 5; i++) ev.push({ t: 1.7 + i * 0.13, kind: "noise", dur: 0.07, f: 700, q: 0.8, amp: 0.35, shape: "flat" }); return { len: 4, ev }; } },
];

// ------------------------------------------------------------------ mesin audio
export class Engine {
	ctx: AudioContext | null = null; master: GainNode | null = null; noiseBuf: AudioBuffer | null = null; timer = 0; next = 0; snd: Snd | null = null; hr = 72; on = false; t0 = 0; vol = 0.8;
	/** Konteks audio dan derau putih; dipakai juga oleh Studio stetoskop. */
	protected siap(): AudioContext {
		if (!this.ctx) { const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; this.ctx = new AC(); }
		const c = this.ctx; void c.resume();
		if (!this.noiseBuf) { const n = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, n, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
		return c;
	}
	start(s: Snd, hr: number) {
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
	/** posisi dalam siklus (0..1) untuk kursor fonokardiogram */
	/** id bunyi yang sedang berbunyi. */
	now(): string { return this.on && this.snd ? this.snd.id : ""; }
	phase(): number { if (!this.on || !this.ctx || !this.snd) return -1; const len = this.snd.cycle(this.hr).len; return (((this.ctx.currentTime - this.t0) % len) + len) % len / len; }
}
const E = new Engine();
/** Penghenti tambahan (Studio stetoskop) ikut dipanggil saat halaman ditinggalkan. */
export const HENTI_AUSK = new Set<() => void>();
export const stopAusk = () => { E.stop(); for (const f of HENTI_AUSK) f(); };
/** Fase siklus (0..1) untuk kursor fonokardiogram; −1 bila tidak berbunyi. */
export const auskFase = () => E.phase();
export const auskAktif = (id: string) => E.now() === id;

// ------------------------------------------------------------------ UI
const ui = { tab: "jantung" as "jantung" | "paru" | "kuis", cur: "normal", hr: 72, quiz: { cur: "", opts: [] as string[], ans: "", score: 0, n: 0 } };
export function renderAusk(hub: HubView, el: HTMLElement) {
	const act = pageHead(el, { icon: "audio-lines", title: "Simulasi auskultasi", sub: "Bunyi jantung & paru disintesis langsung oleh aplikasi (tanpa rekaman) — fonokardiogram, penjelasan, titik auskultasi 3D, dan kuis tebak bunyi", color: "#e11d48" });
	btn(act, "Titik auskultasi 3D", "person-standing", () => { E.stop(); openAnatMode(hub, "ausk"); }, "soft");
	btn(act, "Stetoskop virtual", "stethoscope", () => { E.stop(); bukaAlat(hub, "mauskultasi"); }, "soft");
	tabs(el, [{ id: "jantung", label: "Bunyi jantung", icon: "heart" }, { id: "paru", label: "Bunyi paru", icon: "wind" }, { id: "kuis", label: "Kuis tebak bunyi", icon: "target" }], ui.tab, (id) => { E.stop(); ui.tab = id as typeof ui.tab; if (id !== "kuis") ui.cur = SOUNDS.find((s) => s.grp === id)!.id; hub.renderPage(); });
	note(el, "Gunakan earphone/headphone. Bunyi sintetis menyerupai pola, durasi, dan nada bunyi asli untuk belajar mengenali; bunyi pasien sesungguhnya lebih bervariasi.", "blue", "headphones");
	if (ui.tab === "kuis") return quiz(hub, el);
	const list = SOUNDS.filter((s) => s.grp === ui.tab);
	const lay = el.createDiv("mp-k-split is-wide");
	const left = lay.createDiv(), right = lay.createDiv();
	const g = grid(left, 170);
	for (const s of list) tile(g, { icon: s.grp === "jantung" ? "heart-pulse" : "wind", title: s.name, color: s.tone === "green" ? "#16a34a" : s.tone === "red" ? "#dc2626" : s.tone === "amber" ? "#d97706" : s.tone === "violet" ? "#7c3aed" : "#2563eb", cls: ui.cur === s.id ? "is-on" : "", on: () => { ui.cur = s.id; if (E.on) E.start(s, ui.hr); hub.renderPage(); } });
	const s = SOUNDS.find((x) => x.id === ui.cur) ?? list[0];
	player(right, s);
}
function player(el: HTMLElement, s: Snd, hideName = false) {
	const b = card(el, { title: hideName ? "Bunyi misteri" : s.name, icon: s.grp === "jantung" ? "heart-pulse" : "wind", sub: hideName ? "" : "Lokasi: " + s.where });
	const cv = b.createEl("canvas", { cls: "mp-ausk-pcg" });
	const ctr = b.createDiv("mp-k-row");
	const pb = btn(ctr, E.on && E.snd?.id === s.id ? "Berhenti" : "Putar", E.on && E.snd?.id === s.id ? "square" : "play", () => { if (E.on && E.snd?.id === s.id) { E.stop(); pb.querySelector("span:last-child")!.setText("Putar"); } else { E.start(s, ui.hr); pb.querySelector("span:last-child")!.setText("Berhenti"); } }, "primary");
	if (s.grp === "jantung") {
		const f = ctr.createDiv("mp-k-field"); f.createEl("label", { cls: "mp-k-label", text: `Frekuensi ${ui.hr}x/menit` });
		const r = f.createEl("input", { type: "range", attr: { min: "45", max: "140", step: "1" } }); r.value = String(ui.hr);
		r.oninput = () => { ui.hr = +r.value; (f.querySelector(".mp-k-label") as HTMLElement).setText(`Frekuensi ${ui.hr}x/menit`); if (E.on) E.hr = ui.hr; draw(); };
	}
	const vf = ctr.createDiv("mp-k-field"); vf.createEl("label", { cls: "mp-k-label", text: "Volume" });
	const vr = vf.createEl("input", { type: "range", attr: { min: "0", max: "1.5", step: "0.05" } }); vr.value = String(E.vol); vr.oninput = () => E.setVol(+vr.value);
	// gambar fonokardiogram dari daftar event
	const draw = () => {
		const W = cv.clientWidth || 600, H = 120; cv.width = W * 2; cv.height = H * 2;
		const g = cv.getContext("2d")!; g.scale(2, 2); g.clearRect(0, 0, W, H);
		const cy = s.cycle(ui.hr); const len = cy.len;
		g.strokeStyle = getComputedStyle(cv).getPropertyValue("--mp-line") || "#ddd"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
		const col = getComputedStyle(cv).color || "#e11d48";
		g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath();
		const N = Math.floor(W * 1.5);
		for (let i = 0; i < N; i++) {
			const t = (i / N) * len; let y = 0;
			for (const e of cy.ev) {
				if (t < e.t || t > e.t + e.dur) continue;
				const u = (t - e.t) / e.dur; let env = 1;
				if (e.kind === "thump") env = Math.exp(-u * 4) * Math.sin(u * Math.PI * 6) * e.amp * 1.4;
				else if (e.kind === "click") env = (Math.random() - 0.5) * e.amp * 2.2;
				else { env = e.shape === "cd" ? (u < 0.45 ? u / 0.45 : (1 - u) / 0.55) : e.shape === "dec" ? Math.exp(-u * 3) : e.shape === "cre" ? u : e.shape === "insp" ? (u < 0.6 ? u / 0.6 : (1 - u) / 0.4) : 1; env *= e.amp * (e.kind === "tone" ? Math.sin(t * e.f * 0.6) : (Math.random() - 0.5) * 1.6); }
				y += env;
			}
			const px = (i / N) * W, py = H / 2 - y * H * 0.38;
			if (i) g.lineTo(px, py); else g.moveTo(px, py);
		}
		g.stroke();
	};
	window.setTimeout(draw, 20);
	const cur = b.createDiv("mp-ausk-cur");
	const tick = () => { if (!cur.isConnected) return; const ph = E.on && E.snd?.id === s.id ? E.phase() : -1; cur.style.display = ph < 0 ? "none" : "block"; if (ph >= 0) cur.style.left = `calc(${ph * 100}% )`; window.requestAnimationFrame(tick); };
	tick();
	if (hideName) return;
	b.createDiv({ cls: "mp-ausk-desc", text: s.desc });
	if (s.dz.length) alertBox(b, s.tone === "green" ? "green" : s.tone, "Ditemukan pada", s.dz);
}
function quiz(hub: HubView, el: HTMLElement) {
	const q = ui.quiz;
	const newQ = () => { const s = SOUNDS[Math.floor(Math.random() * SOUNDS.length)]; q.cur = s.id; q.ans = ""; q.opts = [s.id, ...SOUNDS.filter((x) => x.id !== s.id && x.grp === s.grp).sort(() => Math.random() - 0.5).slice(0, 3).map((x) => x.id)].sort(() => Math.random() - 0.5); };
	if (!q.cur) newQ();
	const s = SOUNDS.find((x) => x.id === q.cur)!;
	const g = grid(el, 150);
	const r1 = g.createDiv("mp-k-res"); r1.createDiv({ cls: "mp-k-res-l", text: "Skor" }); r1.createDiv({ cls: "mp-k-res-v", text: `${q.score}/${q.n}` });
	player(el, s, !q.ans);
	const opts = el.createDiv("mp-ausk-opts");
	for (const id of q.opts) {
		const o = SOUNDS.find((x) => x.id === id)!;
		const b = opts.createEl("button", { cls: "mp-ausk-opt" + (q.ans ? (id === q.cur ? " is-right" : id === q.ans ? " is-wrong" : "") : ""), text: o.name });
		b.onclick = () => { if (q.ans) return; q.ans = id; q.n++; catatJawab(hub, { modul: "Kuis auskultasi", topik: s.name, benar: id === q.cur, soal: `Mengenali bunyi ${s.name}`, jawab: o.name, kunci: s.name, xp: 0 }); if (id === q.cur) { q.score++; play("correct"); } else play("wrong"); hub.renderPage(); };
	}
	if (q.ans) btn(el, "Soal berikutnya", "arrow-right", () => { E.stop(); newQ(); hub.renderPage(); }, "primary");
}
export function auskPlay(id: string, hr = 72) { const s = SOUNDS.find((x) => x.id === id); if (s) E.start(s, hr); }
