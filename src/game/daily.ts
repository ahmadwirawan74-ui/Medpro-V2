/**
 * MedPro 5.0 — Pasien harian Pixel Clinic (berbeda dari "Kasus klinis harian" MedPro).
 * Satu kasus SKDI (4A/3A/3B) per hari, sama di beranda MedPro, halaman bagian & Buku Kasus game.
 * Dipilih tetap dari tanggal (bukan acak tiap buka) sehingga stabil sepanjang hari dan di semua perangkat.
 * Menyelesaikannya memberi bonus XP belajar Arena sekali sehari + hitungan hari beruntun.
 */
import type { HubView } from "../hub-view";
import { DISEASES, type Disease } from "../med-dis";
import { isoDay, store } from "../kit";
import { levelOf } from "./casegen";

export const DAILY_BONUS = 20;
interface DailyState { day: string; done: boolean; score: number; streak: number; last: string }
const st = (hub: HubView) => store<DailyState>(hub, "pclDaily", () => ({ day: "", done: false, score: 0, streak: 0, last: "" }));

let POOL: Disease[] | null = null;
const pool = () => (POOL ??= DISEASES.filter((d) => levelOf(d)));
/** FNV-1a 32-bit — indeks stabil dari tanggal. */
function hash(s: string): number { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
const prevDay = (d: string) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() - 1); return isoDay(x); };

export interface Daily { day: string; mp: string; name: string; sys: string; lv: string; done: boolean; score: number; streak: number; bonus: number }
export function dailyCase(hub: HubView): Daily {
	const day = isoDay();
	const xs = pool();
	const d = xs[hash("pcl:" + day) % xs.length];
	const s = st(hub);
	if (s.day !== day) { s.day = day; s.done = false; s.score = 0; }
	// hari beruntun putus bila kemarin tidak selesai
	const streak = s.last === day || s.last === prevDay(day) ? s.streak : 0;
	return { day, mp: d.id, name: d.name, sys: d.sys, lv: levelOf(d) ?? "", done: s.done, score: s.score, streak, bonus: DAILY_BONUS };
}
/** Catat pasien harian selesai. Mengembalikan true bila ini penyelesaian pertama hari ini. */
export function markDailyDone(hub: HubView, score: number): boolean {
	const D = dailyCase(hub);
	const s = st(hub);
	if (s.done) { if (score > s.score) { s.score = score; hub.plugin.requestSave(); } return false; }
	s.done = true; s.score = score;
	s.streak = s.last === prevDay(D.day) ? s.streak + 1 : 1;
	s.last = D.day;
	hub.plugin.requestSave();
	return true;
}
