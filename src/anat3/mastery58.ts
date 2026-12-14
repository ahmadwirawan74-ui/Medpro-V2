/**
 * MedPro 5.8 — PENGUASAAN & PENGULANGAN BERJARAK (spaced repetition) struktur anatomi.
 * Setiap jawaban kuis atlas (tunjuk, nama, OIIA, irisan, kranial, stroke…) dicatat per nama struktur:
 * jumlah benar/salah, interval SM-2 sederhana, dan tanggal jatuh tempo. Disimpan di localStorage (per perangkat).
 */
import { store } from "./ui58";

export interface MItem { n: number; ok: number; ease: number; iv: number; due: number; last: number }
type DB = Record<string, MItem>;
const KEY = "mastery";
let DBC: DB | null = null;
const db = (): DB => (DBC ??= store.get<DB>(KEY, {}));
const save = () => store.set(KEY, db());
const DAY = 86400000;

/** Catat jawaban untuk struktur (nama dasar Inggris model). */
export function record(base: string, correct: boolean) {
	if (!base) return;
	const d = db(); const it = d[base] ?? { n: 0, ok: 0, ease: 2.5, iv: 0, due: 0, last: 0 };
	it.n++; if (correct) it.ok++;
	const q = correct ? 4 : 1;
	it.ease = Math.max(1.3, it.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
	it.iv = !correct ? 0 : it.iv === 0 ? 1 : it.iv === 1 ? 3 : Math.round(it.iv * it.ease);
	it.last = Date.now(); it.due = Date.now() + (it.iv === 0 ? 10 * 60000 : it.iv * DAY);
	d[base] = it; save();
}
/** Tingkat penguasaan 0..1 (−1 = belum pernah diuji). */
export function level(base: string): number {
	const it = db()[base]; if (!it || !it.n) return -1;
	const acc = it.ok / it.n; const rec = Math.min(1, it.iv / 21);
	return Math.max(0, Math.min(1, acc * 0.7 + rec * 0.3));
}
export function item(base: string): MItem | undefined { return db()[base]; }
/** Struktur yang jatuh tempo (urut paling lama lewat). */
export function dueList(limit = 30): string[] {
	const now = Date.now(); return Object.entries(db()).filter(([, v]) => v.due <= now).sort((a, b) => a[1].due - b[1].due).slice(0, limit).map(([k]) => k);
}
export function stats(): { tested: number; mastered: number; due: number; total: number; acc: number } {
	const v = Object.values(db()); const now = Date.now(); const tot = v.reduce((a, x) => a + x.n, 0), ok = v.reduce((a, x) => a + x.ok, 0);
	return { tested: v.length, mastered: Object.keys(db()).filter((k) => level(k) >= 0.8).length, due: v.filter((x) => x.due <= now).length, total: tot, acc: tot ? ok / tot : 0 };
}
export function resetMastery() { DBC = {}; save(); }
export const allMastery = (): DB => db();
