/**
 * MedPro 3.1 — Mesin Pomodoro (tidak bergantung halaman yang terbuka; tetap jalan saat berpindah menu & setelah
 * Obsidian dibuka ulang). Menyimpan log sesi per topik, kartu ulang (Leitner) untuk istirahat, dan target harian.
 */
import { Notice } from "obsidian";
import type MedProPlugin from "./main";
import { med } from "./medis";
import { MusicKind, play, playMusic, stopMusic, configureSound } from "./sound";

export type Phase = "focus" | "short" | "long";
export interface Topic { kind: "penyakit" | "sistem" | "stase" | "anatomi" | "bebas"; id: string; label: string }
export interface Session { dev?: string; t: number; end: number; min: number; full: boolean; topic?: Topic; task?: string; phase: Phase; interrupts?: number }
export interface Run { phase: Phase; endsAt: number; left?: number; total: number; cycle: number; started: number; acc: number; lastTick: number; interrupts: number; topic?: Topic; task?: string; waiting?: boolean }
export interface PomoState {
	preset: string; focus: number; short: number; long: number; every: number; auto: boolean; tick: boolean; bell: boolean;
	music: MusicKind; musicVol: number; sfxVol: number; style: "ring" | "dot"; quiz: boolean; flash: boolean; health: boolean; night: boolean;
	daily: number; weekly: number; run: Run | null; log: Session[]; deck: Record<string, { box: number; due: number }>; reviews: Record<string, number>; topic?: Topic; task?: string; mini: boolean; pendingQuiz?: Topic | null;
}
export const PRESETS: [string, number, number, number, string][] = [["25/5", 25, 5, 15, "Klasik"], ["50/10", 50, 10, 20, "Belajar panjang"], ["90/20", 90, 20, 30, "Deep work"]];
export function pomo(p: MedProPlugin): PomoState {
	const m = med(p) as unknown as Record<string, unknown> & { x?: Record<string, unknown> };
	const x = (m.x ??= {}) as Record<string, unknown>;
	const s = (x.pomo ??= {}) as Partial<PomoState>;
	s.preset ??= "25/5"; s.focus ??= 25; s.short ??= 5; s.long ??= 15; s.every ??= 4; s.auto ??= false; s.tick ??= false; s.bell ??= true;
	s.music ??= "off"; s.musicVol ??= 0.35; s.sfxVol ??= 0.6; s.style ??= "ring"; s.quiz ??= true; s.flash ??= true; s.health ??= true; s.night ??= false;
	s.daily ??= 8; s.weekly ??= 40; s.run ??= null; s.log ??= []; s.deck ??= {}; s.reviews ??= {}; s.mini ??= true; s.pendingQuiz ??= null;
	return s as PomoState;
}
const isoD = (t: number | Date = new Date()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m).padStart(2, "0")) + ":" + String(s % 60).padStart(2, "0"); };
export const PHASE: Record<Phase, { label: string; icon: string; color: string }> = { focus: { label: "Fokus", icon: "🍅", color: "#ef4444" }, short: { label: "Istirahat", icon: "☕", color: "#16a34a" }, long: { label: "Istirahat panjang", icon: "🌴", color: "#0ea5e9" } };

// ---------------------------------------------------------------- pendengar UI
type L = () => void;
const listeners = new Set<L>();
export function onPomo(f: L): () => void { listeners.add(f); return () => listeners.delete(f); }
const emit = () => { for (const f of [...listeners]) { try { f(); } catch (e) { console.error(e); } } };
let onPhaseEnd: ((p: MedProPlugin, ended: Phase, s: PomoState) => void) | null = null;
export function setPhaseEndHandler(f: typeof onPhaseEnd) { onPhaseEnd = f; }

// ---------------------------------------------------------------- kendali
export function remaining(r: Run) { return r.left !== undefined ? r.left : r.endsAt - Date.now(); }
export const isRunning = (s: PomoState) => !!s.run && s.run.left === undefined && !s.run.waiting;
function music(p: MedProPlugin, s: PomoState, on: boolean) {
	configureSound({ enabled: p.data.settings.sound, sfxVol: s.sfxVol, musicVol: s.musicVol });
	if (on && s.music !== "off") playMusic(s.music); else stopMusic();
}
export function startPhase(p: MedProPlugin, phase: Phase, cycle?: number) {
	const s = pomo(p);
	const min = phase === "focus" ? s.focus : phase === "short" ? s.short : s.long;
	const prev = s.run;
	s.run = { phase, endsAt: Date.now() + min * 60e3, total: min * 60e3, cycle: cycle ?? prev?.cycle ?? 0, started: Date.now(), acc: 0, lastTick: Date.now(), interrupts: 0, topic: s.topic, task: s.task };
	if (s.bell) play(phase === "focus" ? "flip" : "chime");
	music(p, s, phase === "focus");
	p.requestSave(); emit();
}
export function pause(p: MedProPlugin, interrupt = false) {
	const s = pomo(p); const r = s.run; if (!r || r.left !== undefined) return;
	account(r); r.left = Math.max(0, r.endsAt - Date.now()); if (interrupt) r.interrupts++;
	stopMusic(); p.requestSave(); emit();
}
export function resume(p: MedProPlugin) {
	const s = pomo(p); const r = s.run; if (!r) return;
	if (r.waiting) { next(p); return; }
	if (r.left === undefined) return;
	r.endsAt = Date.now() + r.left; r.left = undefined; r.lastTick = Date.now();
	music(p, s, r.phase === "focus"); p.requestSave(); emit();
}
export function addMin(p: MedProPlugin, n = 5) { const r = pomo(p).run; if (!r) return; if (r.left !== undefined) r.left += n * 60e3; else r.endsAt += n * 60e3; r.total += n * 60e3; p.requestSave(); emit(); }
export function skip(p: MedProPlugin) { const s = pomo(p); if (!s.run) return; finish(p, false); }
export function stop(p: MedProPlugin) {
	const s = pomo(p); const r = s.run; if (!r) return;
	account(r); if (r.phase === "focus" && r.acc > 60e3) log(s, r, false);
	s.run = null; stopMusic(); p.requestSave(); emit();
}
function account(r: Run) { if (r.left === undefined && !r.waiting && r.phase === "focus") { const now = Date.now(); const gap = Math.max(0, Math.min(now, r.endsAt) - r.lastTick); if (gap < 120e3) r.acc += gap; r.lastTick = now; } }   // jeda > 2 menit = Obsidian tertutup/tidur: tidak dihitung fokus
function log(s: PomoState, r: Run, full: boolean) {
	s.log.push({ t: r.started, end: Date.now(), min: Math.round(r.acc / 6000) / 10, full, topic: r.topic, task: r.task, phase: r.phase, interrupts: r.interrupts || undefined });
	if (s.log.length > 5000) s.log.splice(0, s.log.length - 5000);
	if (r.topic?.kind === "penyakit") { const d = (s.deck[r.topic.id] ??= { box: 0, due: Date.now() }); if (d.box === 0) d.due = Date.now(); }
}
function finish(p: MedProPlugin, natural: boolean) {
	const s = pomo(p); const r = s.run!; account(r);
	const ended = r.phase;
	if (ended === "focus") { log(s, r, natural); r.cycle++; }
	if (natural && s.bell) play(ended === "focus" ? "victory" : "chime");
	const nextPhase: Phase = ended === "focus" ? (r.cycle % Math.max(1, s.every) === 0 ? "long" : "short") : "focus";
	if (natural) new Notice(ended === "focus" ? `🍅 Sesi fokus selesai${r.topic ? ` — ${r.topic.label}` : ""}. Waktunya ${nextPhase === "long" ? "istirahat panjang" : "istirahat"}!` : "☕ Istirahat selesai — siap fokus lagi?", 8000);
	onPhaseEnd?.(p, ended, s);
	if (s.auto || !natural) startPhase(p, nextPhase, r.cycle);
	else { s.run = { ...r, phase: nextPhase, waiting: true, left: undefined, endsAt: Date.now(), total: (nextPhase === "focus" ? s.focus : nextPhase === "short" ? s.short : s.long) * 60e3, acc: 0, interrupts: 0 }; stopMusic(); p.requestSave(); emit(); }
}
function next(p: MedProPlugin) { const s = pomo(p); const r = s.run; if (!r) return; startPhase(p, r.phase, r.cycle); }

let lastTickSec = -1;
/** Dipanggil plugin tiap detik. */
export function pomoTick(p: MedProPlugin) {
	const s = pomo(p); const r = s.run; if (!r) return;
	if (r.left === undefined && !r.waiting) {
		account(r);
		if (Date.now() >= r.endsAt) { finish(p, true); return; }
		if (s.tick && r.phase === "focus") { const sec = Math.floor(Date.now() / 1000); if (sec !== lastTickSec) { lastTickSec = sec; play("click"); } }
		emit();
	}
	// 5.9.1: saat dijeda / menunggu "Lanjut" tidak ada yang berubah → tidak ada sinyal tiap detik
	// (dulu memicu kartu Pomodoro Beranda & navigasi bawah dibangun ulang setiap detik = berkedip)
}

// ---------------------------------------------------------------- statistik
export const focusSessions = (s: PomoState) => s.log.filter((x) => x.phase === "focus");
export function minutesByDay(s: PomoState): Map<string, number> { const m = new Map<string, number>(); for (const x of focusSessions(s)) { const d = isoD(x.t); m.set(d, (m.get(d) ?? 0) + x.min); } return m; }
export function focusMinBetween(s: PomoState, from: number, to: number) { return focusSessions(s).filter((x) => x.t >= from && x.t <= to).reduce((a, x) => a + x.min, 0); }
export function todayCount(s: PomoState) { const d = isoD(); return focusSessions(s).filter((x) => x.full && isoD(x.t) === d).length; }
export function weekCount(s: PomoState) { const now = new Date(); const mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); return focusSessions(s).filter((x) => x.full && x.t >= mon.getTime()).length; }
export function byTopic(s: PomoState, from = 0): [string, number][] { const m = new Map<string, number>(); for (const x of focusSessions(s)) if (x.t >= from) { const k = x.topic?.label ?? "Tanpa topik"; m.set(k, (m.get(k) ?? 0) + x.min); } return [...m.entries()].sort((a, b) => b[1] - a[1]); }
export function streak(s: PomoState, extra?: Map<string, number>): number { const m = minutesByDay(s); if (extra) for (const [k, v] of extra) m.set(k, (m.get(k) ?? 0) + v); let n = 0; const d = new Date(); if (!m.get(isoD(d))) d.setDate(d.getDate() - 1); for (let i = 0; i < 1000; i++) { if (!(m.get(isoD(d)) ?? 0)) break; n++; d.setDate(d.getDate() - 1); } return n; }

// ---------------------------------------------------------------- kartu ulang (Leitner)
const GAP = [0, 1, 3, 7, 14, 30];
export const dueCards = (s: PomoState) => Object.entries(s.deck).filter(([, c]) => c.due <= Date.now()).map(([id]) => id);
export function grade(p: MedProPlugin, id: string, ok: boolean) {
	const s = pomo(p); const c = (s.deck[id] ??= { box: 0, due: Date.now() });
	c.box = ok ? Math.min(5, c.box + 1) : 1; c.due = Date.now() + GAP[c.box] * 864e5 - 3600e3;
	const d = isoD(); s.reviews[d] = (s.reviews[d] ?? 0) + 1; p.requestSave();
}
