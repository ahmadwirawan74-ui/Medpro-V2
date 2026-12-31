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

/** Penyimpan penguasaan yang baru (Anatomy Lab). Selama terpasang, jawaban kuis lama masuk ke sana dan catatan lama dibiarkan apa adanya. */
export const PENERIMA: { f: ((base: string, benar: boolean) => void) | null } = { f: null };
/** Catat jawaban untuk struktur (nama dasar Inggris model). */
export function record(base: string, correct: boolean) {
	if (!base) return; if (PENERIMA.f) { PENERIMA.f(base, correct); return; }
	const d = db(); const it = d[base] ?? { n: 0, ok: 0, ease: 2.5, iv: 0, due: 0, last: 0 };
	it.n++; if (correct) it.ok++;
	const q = correct ? 4 : 1;
	it.ease = Math.max(1.3, it.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
	it.iv = !correct ? 0 : it.iv === 0 ? 1 : it.iv === 1 ? 3 : Math.round(it.iv * it.ease);
	it.last = Date.now(); it.due = Date.now() + (it.iv === 0 ? 10 * 60000 : it.iv * DAY);
	d[base] = it; save();
}
export const allMastery = (): DB => db();
