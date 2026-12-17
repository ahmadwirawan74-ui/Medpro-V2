/**
 * MedPro 5.13 — penjadwal FSRS-5 (Free Spaced Repetition Scheduler) untuk semua kartu hafalan.
 *
 * FSRS memodelkan memori dengan dua angka per kartu:
 *   S (stability)  — berapa hari sampai peluang ingat turun ke 90%
 *   D (difficulty) — 1 (mudah) … 10 (sulit)
 * Peluang ingat setelah t hari: R(t) = (1 + F·t/S)^−0,5 (F = 19/81). Selang berikutnya dipilih agar R = retensi target.
 * Kartu baru & kartu yang lupa melewati langkah belajar singkat (menit/jam) dulu, lalu hari → bulan → tahun.
 * Bobot bawaan = parameter default FSRS-5 (dioptimasi dari jutaan ulangan pengguna open-spaced-repetition).
 * Modul murni (tanpa obsidian) agar bisa diuji di Node.
 */
export const W5 = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const DECAY = -0.5;
const FACTOR = 19 / 81;
const DAY = 864e5, MIN = 6e4;

/** 1 = Lagi (lupa) · 2 = Sulit · 3 = Bisa · 4 = Mudah */
export type Rating = 1 | 2 | 3 | 4;
/** 0 = baru · 1 = belajar · 2 = ulangan · 3 = belajar ulang (setelah lupa) */
export type FsState = 0 | 1 | 2 | 3;
export interface FsCard { s: number; d: number; due: number; last: number; reps: number; lapses: number; st: FsState; step: number }
export interface FsParams {
	/** retensi target 0,70–0,99 (bawaan 0,90) */
	retention: number;
	/** selang maksimum (hari) */
	maxIvl: number;
	/** langkah belajar kartu baru (menit), mis. [10, 60] */
	learn: number[];
	/** langkah belajar ulang setelah lupa (menit) */
	relearn: number[];
	/** acak ±5% selang ≥ 3 hari agar kartu tidak menumpuk di hari yang sama */
	fuzz: boolean;
	w?: number[];
}
export const FS_DEFAULT: FsParams = { retention: 0.9, maxIvl: 36500, learn: [10, 60], relearn: [10], fuzz: true };

export const newCard = (): FsCard => ({ s: 0, d: 0, due: 0, last: 0, reps: 0, lapses: 0, st: 0, step: 0 });
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const r2 = (x: number) => Math.round(x * 1e4) / 1e4;

export function retrievability(elapsedDays: number, s: number): number { return s > 0 ? Math.pow(1 + (FACTOR * Math.max(0, elapsedDays)) / s, DECAY) : 0; }
/** Selang (hari, pecahan) agar peluang ingat turun tepat ke retensi target. */
export function rawIvl(s: number, retention: number): number { return (s / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1); }

const w = (p: FsParams) => p.w ?? W5;
const initS = (p: FsParams, g: Rating) => Math.max(0.1, w(p)[g - 1]);
const initD = (p: FsParams, g: Rating) => clamp(w(p)[4] - Math.exp(w(p)[5] * (g - 1)) + 1, 1, 10);
function nextD(p: FsParams, d: number, g: Rating): number {
	const W = w(p);
	const delta = -W[6] * (g - 3);
	const dp = d + (delta * (10 - d)) / 9; // peredaman linear
	return clamp(W[7] * initD(p, 4) + (1 - W[7]) * dp, 1, 10); // kembali ke rerata
}
function recallS(p: FsParams, d: number, s: number, r: number, g: Rating): number {
	const W = w(p);
	const hard = g === 2 ? W[15] : 1, easy = g === 4 ? W[16] : 1;
	return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy);
}
function forgetS(p: FsParams, d: number, s: number, r: number): number {
	const W = w(p);
	const sf = W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
	return Math.min(sf, s / Math.exp(W[17] * W[18]));
}
/** Ulangan di hari yang sama (langkah belajar) — FSRS-5 short-term stability. */
const shortS = (p: FsParams, s: number, g: Rating) => s * Math.exp(w(p)[17] * (g - 3 + w(p)[18]));

/** Acak kecil yang tetap per kartu (agar pratinjau tombol = hasil sebenarnya). */
function fuzzOf(id: string, reps: number): number { let h = 2166136261 ^ reps; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return ((h >>> 0) % 10001) / 10000; }
function ivlDays(p: FsParams, s: number, id: string, reps: number, min = 1): number {
	let v = Math.max(min, Math.round(rawIvl(s, p.retention)));
	if (p.fuzz && v >= 3) { const f = Math.max(1, Math.round(v * 0.05)); v = v - f + Math.round(fuzzOf(id, reps) * 2 * f); }
	return clamp(v, min, Math.max(min, p.maxIvl));
}

export interface Next { card: FsCard; /** selang (ms) untuk label tombol */ ivl: number }
/** Hitung jadwal berikutnya untuk satu nilai. `id` hanya untuk acak kecil. */
export function schedule(p: FsParams, c0: FsCard, g: Rating, now: number, id = ""): Next {
	const c: FsCard = { ...c0 };
	const elapsed = c.last ? (now - c.last) / DAY : 0;
	const steps = c.st === 3 ? p.relearn : p.learn;
	const stepMs = (i: number) => Math.max(1, steps[Math.min(i, steps.length - 1)] ?? 10) * MIN;
	const graduate = (minDays = 1): Next => {
		c.st = 2; c.step = 0;
		const days = ivlDays(p, c.s, id, c.reps, minDays);
		c.due = now + days * DAY; return { card: fin(c, now), ivl: days * DAY };
	};
	if (c.st === 0) {
		c.s = initS(p, g); c.d = initD(p, g); c.reps = 1;
		if (g === 4 || !p.learn.length) return graduate(g === 4 ? 2 : 1);
		c.st = 1;
		if (g === 1) { c.step = 0; c.due = now + stepMs(0); }
		else if (g === 2) { c.step = 0; const a = stepMs(0), b = p.learn.length > 1 ? stepMs(1) : a * 1.5; c.due = now + Math.round((a + b) / 2); }
		else { if (p.learn.length > 1) { c.step = 1; c.due = now + stepMs(1); } else return graduate(1); }
		return { card: fin(c, now), ivl: c.due - now };
	}
	c.reps++;
	if (c.st === 1 || c.st === 3) {
		c.s = shortS(p, Math.max(0.1, c.s), g); c.d = nextD(p, c.d, g);
		if (g === 1) { c.step = 0; c.due = now + stepMs(0); return { card: fin(c, now), ivl: c.due - now }; }
		if (g === 2) { c.due = now + Math.round(stepMs(c.step) * (c.step === 0 && steps.length > 1 ? 1.5 : 1)); return { card: fin(c, now), ivl: c.due - now }; }
		if (g === 3 && c.step + 1 < steps.length) { c.step++; c.due = now + stepMs(c.step); return { card: fin(c, now), ivl: c.due - now }; }
		return graduate(g === 4 ? 2 : 1);
	}
	// kartu ulangan
	const r = retrievability(elapsed, c.s);
	const d0 = c.d, s0 = c.s;
	if (g === 1) {
		c.lapses++; c.d = nextD(p, d0, 1);
		c.s = elapsed < 1 ? shortS(p, s0, 1) : forgetS(p, d0, s0, r);
		if (!p.relearn.length) return graduate(1);
		c.st = 3; c.step = 0; c.due = now + Math.max(1, p.relearn[0]) * MIN;
		return { card: fin(c, now), ivl: c.due - now };
	}
	c.d = nextD(p, d0, g);
	c.s = elapsed < 1 ? shortS(p, s0, g) : recallS(p, d0, s0, r, g);
	// urutan selang: sulit ≤ bisa < mudah
	const sHard = elapsed < 1 ? shortS(p, s0, 2) : recallS(p, d0, s0, r, 2);
	const sGood = elapsed < 1 ? shortS(p, s0, 3) : recallS(p, d0, s0, r, 3);
	const iHard = ivlDays(p, sHard, id, c.reps), iGood = Math.max(iHard + 1, ivlDays(p, sGood, id, c.reps));
	let days = ivlDays(p, c.s, id, c.reps);
	if (g === 2) days = iHard; else if (g === 3) days = iGood; else days = Math.max(iGood + 1, days);
	days = Math.min(days, Math.max(1, p.maxIvl));
	c.st = 2; c.step = 0; c.due = now + days * DAY;
	return { card: fin(c, now), ivl: days * DAY };
}
function fin(c: FsCard, now: number): FsCard { c.last = now; c.s = r2(c.s); c.d = r2(c.d); return c; }
/** Pratinjau keempat tombol (untuk label "10 mnt · 1 j · 3 hr · 2 bln"). */
export function preview(p: FsParams, c: FsCard, now: number, id = ""): Record<Rating, Next> {
	return { 1: schedule(p, c, 1, now, id), 2: schedule(p, c, 2, now, id), 3: schedule(p, c, 3, now, id), 4: schedule(p, c, 4, now, id) };
}

/** Teks singkat selang: "1 mnt", "10 mnt", "1 j", "3 hr", "2 bln", "1,4 th". */
export function ivlLabel(ms: number): string {
	const m = ms / MIN;
	if (m < 60) return `${Math.max(1, Math.round(m))} mnt`;
	const h = m / 60; if (h < 24) return `${Math.round(h)} j`;
	const d = ms / DAY; if (d < 31) return `${Math.round(d)} hr`;
	if (d < 365) return `${Math.round(d / 30.4)} bln`;
	return `${(d / 365).toFixed(d < 3650 ? 1 : 0).replace(".", ",")} th`;
}

/** Ubah riwayat ulangan lama (mis. dari RemNote) menjadi status FSRS. grade 1–4, t dalam ms (urut naik). */
export function replay(p: FsParams, hist: { t: number; g: Rating }[], id = ""): FsCard | null {
	let c = newCard(); let any = false;
	const q: FsParams = { ...p, fuzz: false };
	for (const h of hist) { if (!h.t || !(h.g >= 1 && h.g <= 4)) continue; any = true; c = schedule(q, c, h.g, h.t, id).card; }
	if (!any) return null;
	// riwayat impor tidak punya langkah belajar menit — tetapkan sebagai kartu ulangan
	if (c.st === 1 || c.st === 3) { c.st = 2; c.step = 0; c.due = c.last + Math.max(1, Math.round(rawIvl(c.s, p.retention))) * DAY; }
	return c;
}
/** Kartu lama dengan sistem kotak (1·3·7·14·30·60·120 hari) → FSRS. */
export function fromBox(box: number, dueMs: number, gaps: number[]): FsCard {
	const s = Math.max(1, gaps[Math.min(Math.max(0, box), gaps.length - 1)] ?? 1);
	return { s, d: 5, due: dueMs, last: dueMs - s * DAY, reps: box + 1, lapses: 0, st: 2, step: 0 };
}
