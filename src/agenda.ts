/**
 * MedPro 3.1 — Mesin agenda: acara pribadi + sumber otomatis (shift jaga dari Kontak & jadwal, kontrol pasien CPPT,
 * tugas/tindak lanjut dari Tugas jaga, konsulen jaga, Posyandu & BIAS, ujian, stase), pengingat, kebiasaan (habit),
 * dan agregasi aktivitas belajar (Pomodoro, kuis, kartu) untuk peta panas & rekap bulanan.
 */
import { Notice } from "obsidian";
import type MedProPlugin from "./main";
import { med } from "./medis";
import { play } from "./sound";

export type Kind = "jaga" | "kuliah" | "stase" | "ujian" | "pribadi" | "belajar" | "kontrol" | "tugas" | "posyandu" | "imunisasi" | "konsulen";
export const KIND: Record<Kind, { label: string; color: string; icon: string }> = {
	jaga: { label: "Jaga", color: "#2563eb", icon: "🏥" },
	kuliah: { label: "Kuliah/stase", color: "#7c3aed", icon: "🎓" },
	stase: { label: "Stase", color: "#9333ea", icon: "🩺" },
	ujian: { label: "Ujian", color: "#dc2626", icon: "📝" },
	pribadi: { label: "Pribadi", color: "#0d9488", icon: "🌿" },
	belajar: { label: "Belajar", color: "#f59e0b", icon: "📚" },
	kontrol: { label: "Kontrol pasien", color: "#db2777", icon: "📅" },
	tugas: { label: "To-do/tindak lanjut", color: "#0ea5e9", icon: "✅" },
	posyandu: { label: "Posyandu/BIAS", color: "#16a34a", icon: "👶" },
	imunisasi: { label: "Imunisasi", color: "#15803d", icon: "💉" },
	konsulen: { label: "Konsulen jaga", color: "#64748b", icon: "👨‍⚕️" },
};
/** Jenis yang bisa dibuat manual. */
export const MANUAL: Kind[] = ["pribadi", "kuliah", "stase", "ujian", "belajar", "jaga", "imunisasi", "posyandu"];

export interface Ev { id: string; title: string; kind: Kind; date: string; end?: string; start?: string; stop?: string; repeat?: "none" | "daily" | "weekly" | "monthly"; remind?: number[]; note?: string; topics?: string[]; hours?: number; place?: string; gen?: string }
export interface Habit { id: string; name: string; icon: string; days: number[]; log: Record<string, number>; created: number }
export interface AgendaState { events: Ev[]; habits: Habit[]; notified: Record<string, number>; view: "bulan" | "minggu" | "agenda"; cursor: string; hide: Kind[]; tab: string; posDay: number; bias: boolean; sysNotif: boolean; widget: boolean; widgetOpen: boolean }
export function agenda(p: MedProPlugin): AgendaState {
	const m = med(p) as unknown as Record<string, unknown> & { x?: Record<string, unknown> };
	const k = (m.x ??= {}) as Record<string, unknown>;
	const a = (k.agenda ??= {}) as Partial<AgendaState>;
	a.events ??= []; a.habits ??= []; a.notified ??= {}; a.view ??= "bulan"; a.cursor ??= isoD(); a.hide ??= ["konsulen"]; a.tab ??= "kalender"; a.posDay ??= 0; a.bias ??= true; a.sysNotif ??= false; a.widget ??= true; a.widgetOpen ??= true;
	return a as AgendaState;
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const isoD = (t: number | Date = new Date()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const dOf = (s: string) => new Date(s + "T00:00");
export const addD = (s: string, n: number) => { const d = dOf(s); d.setDate(d.getDate() + n); return isoD(d); };
export const DAY = 864e5;
const hm = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/** Kejadian (instance) yang ditampilkan di kalender. */
export interface Occ { key: string; kind: Kind; title: string; sub?: string; date: string; start?: string; stop?: string; t: number; allDay: boolean; ev?: Ev; pid?: string; taskId?: string; done?: boolean; remind?: number[]; multi?: { from: string; to: string } }

interface KontakS { contacts?: { name: string; spes: string; place: string; days: number[]; from: string; to: string; kind: string }[]; shifts?: { id: string; date: string; start: string; end: string; place: string; type: string }[] }
interface PosS { nama?: string; desa?: string }
const K = (p: MedProPlugin) => ((med(p) as unknown as { x?: Record<string, unknown> }).x ?? {}) as Record<string, unknown>;

function expand(e: Ev, from: string, to: string): string[] {
	const out: string[] = [];
	const rep = e.repeat ?? "none";
	if (rep === "none") { const last = e.end && e.end > e.date ? e.end : e.date; if (last >= from && e.date <= to) out.push(e.date); return out; }
	let d = e.date; let guard = 0;
	while (d <= to && guard++ < 800) {
		if (d >= from) out.push(d);
		if (rep === "daily") d = addD(d, 1);
		else if (rep === "weekly") d = addD(d, 7);
		else { const x = dOf(d); x.setMonth(x.getMonth() + 1); d = isoD(x); }
		if (e.end && d > e.end) break;
	}
	return out;
}
const tOf = (date: string, time?: string) => new Date(`${date}T${time || "07:00"}`).getTime();

/** Semua kejadian di rentang tanggal [from, to] (inklusif). */
export function occurrences(p: MedProPlugin, from: string, to: string, withConsult = false): Occ[] {
	const a = agenda(p); const out: Occ[] = [];
	for (const e of a.events) {
		for (const d of expand(e, from, to)) {
			const multi = (e.repeat ?? "none") === "none" && e.end && e.end > e.date ? { from: e.date, to: e.end } : undefined;
			out.push({ key: `ev:${e.id}:${d}`, kind: e.kind, title: e.title, sub: [e.start ? `${e.start}${e.stop ? "–" + e.stop : ""}` : "", e.place].filter(Boolean).join(" · "), date: d, start: e.start, stop: e.stop, t: tOf(d, e.start), allDay: !e.start, ev: e, remind: e.remind, multi });
		}
	}
	const k = K(p);
	const ks = (k.kontak ?? {}) as KontakS;
	for (const s of ks.shifts ?? []) if (s.date >= from && s.date <= to) out.push({ key: `sh:${s.id}`, kind: "jaga", title: `Jaga ${s.type}`, sub: `${s.start}–${s.end}${s.place ? " · " + s.place : ""}`, date: s.date, start: s.start, stop: s.end, t: tOf(s.date, s.start), allDay: false });
	// kontrol pasien CPPT
	const cp = (med(p) as unknown as { cppt?: { patients: { id: string; name: string; ctrl?: string; room?: string }[] } }).cppt;
	for (const pt of cp?.patients ?? []) if (pt.ctrl && pt.ctrl >= from && pt.ctrl <= to) out.push({ key: `ct:${pt.id}:${pt.ctrl}`, kind: "kontrol", title: `Kontrol: ${pt.name}`, sub: pt.room, date: pt.ctrl, t: tOf(pt.ctrl), allDay: true, pid: pt.id, remind: [1440, 0] });
	// tugas jaga & tindak lanjut
	const jg = (med(p) as unknown as { jaga?: { tasks: { id: string; text: string; pid?: string; due?: number; done?: boolean }[] } }).jaga;
	const pname = (pid?: string) => cp?.patients.find((x) => x.id === pid)?.name;
	for (const t of jg?.tasks ?? []) { if (!t.due) continue; const d = isoD(t.due); if (d < from || d > to) continue; out.push({ key: `tk:${t.id}`, kind: "tugas", title: t.text, sub: [hm(t.due), pname(t.pid)].filter(Boolean).join(" · "), date: d, start: hm(t.due), t: t.due, allDay: false, pid: t.pid, taskId: t.id, done: t.done }); }
	// posyandu bulanan & BIAS
	if (a.posDay > 0) {
		const ps = (k.posyandu ?? {}) as PosS;
		let d = dOf(from); d.setDate(1);
		while (isoD(d) <= to) { const day = new Date(d.getFullYear(), d.getMonth(), Math.min(a.posDay, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); const s = isoD(day); if (s >= from && s <= to) out.push({ key: `pos:${s}`, kind: "posyandu", title: `Posyandu${ps.nama ? " " + ps.nama : ""}`, sub: ps.desa, date: s, t: tOf(s, "08:00"), allDay: true, remind: [1440] }); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); }
	}
	if (a.bias) {
		for (let y = dOf(from).getFullYear(); y <= dOf(to).getFullYear(); y++) for (const [m, t] of [[8, "BIAS campak-rubela (MR) kelas 1"], [11, "BIAS DT kelas 1 · Td kelas 2 & 5 · HPV kelas 5–6"]] as [number, string][]) {
			const s = `${y}-${String(m).padStart(2, "0")}-01`; if (s >= from && s <= to) out.push({ key: `bias:${s}`, kind: "posyandu", title: "Bulan Imunisasi Anak Sekolah", sub: t, date: s, t: tOf(s), allDay: true });
		}
	}
	// konsulen jaga (per hari dari Kontak)
	if (withConsult) for (let d = from; d <= to; d = addD(d, 1)) {
		const wd = dOf(d).getDay();
		for (const c of ks.contacts ?? []) if (c.days?.includes(wd) && c.from && c.to && /konsul/i.test(c.kind)) out.push({ key: `ko:${c.name}:${d}`, kind: "konsulen", title: c.name, sub: [c.spes, `${c.from}–${c.to}`].filter(Boolean).join(" · "), date: d, start: c.from, stop: c.to, t: tOf(d, c.from), allDay: false });
	}
	return out.sort((x, y) => x.date.localeCompare(y.date) || Number(!x.allDay) - Number(!y.allDay) || x.t - y.t);
}

// ---------------------------------------------------------------- ujian & progres
export interface ExamInfo { ev: Ev; date: string; days: number; learned: number; total: number; hours: number; target: number; pct: number }
export function exams(p: MedProPlugin, learnedIds: string[], diseases: { id: string; sys: string }[], focusMinBetween: (from: number, to: number) => number): ExamInfo[] {
	const today = isoD();
	const L = new Set(learnedIds);
	return agenda(p).events.filter((e) => e.kind === "ujian" && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).map((e) => {
		const pool = e.topics?.length ? diseases.filter((d) => e.topics!.includes(d.sys)) : diseases;
		const learned = pool.filter((d) => L.has(d.id)).length;
		const created = Number.parseInt(e.id.slice(0, 8), 36) || Date.now() - 30 * DAY;
		const hours = focusMinBetween(Math.min(created, Date.now() - 1), Date.now()) / 60;
		const target = e.hours ?? 0;
		const pm = pool.length ? learned / pool.length : 0; const ph = target ? Math.min(1, hours / target) : pm;
		return { ev: e, date: e.date, days: Math.round((dOf(e.date).getTime() - dOf(today).getTime()) / DAY), learned, total: pool.length, hours, target, pct: Math.round(((pm + ph) / 2) * 100) };
	});
}

// ---------------------------------------------------------------- pengingat
export function remindLabel(m: number) { return m === 0 ? "saat mulai" : m < 60 ? `${m} menit sebelum` : m < 1440 ? `${m / 60} jam sebelum` : `${m / 1440} hari sebelum`; }
export function agendaReminders(p: MedProPlugin) {
	const a = agenda(p); const now = Date.now();
	const occ = occurrences(p, isoD(now - DAY), isoD(now + 8 * DAY));
	let changed = false;
	for (const o of occ) {
		if (o.kind === "tugas" || o.done) continue;   // tugas sudah punya pengingat sendiri
		for (const m of o.remind ?? []) {
			const at = o.t - m * 60000; const key = `${o.key}:${m}`;
			if (at > now || now - at > 6 * 3600e3 || a.notified[key]) continue;
			a.notified[key] = now; changed = true;
			const when = o.allDay ? (o.date === isoD() ? "hari ini" : o.date === isoD(now + DAY) ? "besok" : new Date(o.date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })) : `${o.date === isoD() ? "hari ini" : new Date(o.date).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })} ${o.start ?? ""}`;
			const msg = `${KIND[o.kind].icon} ${o.title} — ${when}${o.sub ? ` (${o.sub})` : ""}`;
			new Notice(`⏰ Pengingat: ${msg}`, 15000); play("chime");
			if (a.sysNotif && typeof Notification !== "undefined" && Notification.permission === "granted") { try { new Notification("MedPro · Pengingat", { body: msg }); } catch { /* */ } }
		}
	}
	// bersihkan catatan lama
	for (const [k, t] of Object.entries(a.notified)) if (now - t > 30 * DAY) { delete a.notified[k]; changed = true; }
	if (changed) p.requestSave();
}

// ---------------------------------------------------------------- kebiasaan
export const habitDue = (h: Habit, d = isoD()) => h.days.includes(dOf(d).getDay());
export function habitStreak(h: Habit): number { let n = 0; let d = isoD(); if (!h.log[d]) d = addD(d, -1); for (let i = 0; i < 400; i++) { if (!habitDue(h, d)) { d = addD(d, -1); continue; } if (!h.log[d]) break; n++; d = addD(d, -1); } return n; }
