/**
 * MedPro 5.13 — statistik Studio Flashcard: kalender aktivitas, prakiraan jatuh tempo, penguasaan per spesialisasi.
 */
import { BAGIAN, dzOf } from "../bagian-data";
import { retrievability } from "./fsrs";
import { endOfDay, forecast } from "./queue";
import { allCards, allFlags, dayKey, logAll, type CardRow } from "./store";

const DAY = 864e5;
export interface Summary { learn: number; young: number; mature: number; due: number; dueNow: number; total: number; retention: number; leech: number; star: number; sus: number }
export function summary(leech = 4, now = Date.now()): Summary {
	const k: Summary = { learn: 0, young: 0, mature: 0, due: 0, dueNow: 0, total: 0, retention: 0, leech: 0, star: 0, sus: 0 };
	const fl = allFlags(); let rs = 0, rn = 0; const eod = endOfDay(now);
	for (const [id, r] of allCards()) {
		if (!r[6]) continue; const f = fl.get(id); if (f?.[2]) { k.sus++; continue; }
		k.total++;
		if (r[6] === 1 || r[6] === 3) { k.learn++; if (r[2] <= now + 20 * 60e3) k.dueNow++; }
		else if (r[0] >= 21) k.mature++; else k.young++;
		if (r[6] === 2 && r[2] <= eod) k.due++;
		if (r[5] >= leech) k.leech++;
		if (r[6] === 2 && r[0] > 0) { rs += retrievability((now - r[3]) / DAY, r[0]); rn++; }
	}
	for (const f of fl.values()) if (f[1]) k.star++;
	k.retention = rn ? rs / rn : 0;
	return k;
}
/** Kartu jatuh tempo hari ini (ulangan + belajar), tanpa yang ditangguhkan. */
export function dueToday(now = Date.now()): number { const s = summary(4, now); return s.due + s.dueNow; }

/** Kalender aktivitas (kotak per hari, 26 minggu). */
export function heatmap(el: HTMLElement, weeks = 26) {
	const L = logAll(); const wrap = el.createDiv("mp-fc-heat");
	const today = new Date(); const start = new Date(today.getTime() - (weeks * 7 - 1) * DAY); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
	const vals: number[] = []; for (const v of L.values()) vals.push(v[0] + v[1] + v[2] + v[3]);
	const max = Math.max(10, ...vals);
	const grid = wrap.createDiv("mp-fc-heat-g");
	let total = 0, days = 0;
	for (let t = start.getTime(); t <= today.getTime(); t += DAY) {
		const k = dayKey(t); const v = L.get(k); const n = v ? v[0] + v[1] + v[2] + v[3] : 0; if (n) { total += n; days++; }
		const lvl = !n ? 0 : n < max * 0.25 ? 1 : n < max * 0.5 ? 2 : n < max * 0.75 ? 3 : 4;
		grid.createDiv({ cls: `mp-fc-hc is-${lvl}`, attr: { title: `${new Date(t).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}: ${n} ulangan${v?.[4] ? ` · ${Math.round(v[4] / 60)} mnt` : ""}` } });
	}
	window.requestAnimationFrame(() => { wrap.scrollLeft = wrap.scrollWidth; });
	const leg = el.createDiv("mp-fc-heat-l"); leg.createSpan({ text: `${total.toLocaleString("id-ID")} ulangan dalam ${days} hari belajar` });
	const sc = leg.createDiv("mp-fc-heat-sc"); sc.createSpan({ text: "sedikit" }); for (let i = 0; i <= 4; i++) sc.createDiv({ cls: `mp-fc-hc is-${i}` }); sc.createSpan({ text: "banyak" });
}
/** Prakiraan kartu jatuh tempo 30 hari ke depan. */
export function forecastBars(el: HTMLElement, days = 30) {
	const f = forecast(allCards() as Map<string, CardRow>, days); const max = Math.max(1, ...f);
	const w = el.createDiv("mp-fc-fc");
	const bars = w.createDiv("mp-fc-fc-b");
	f.forEach((n, i) => { const b = bars.createDiv({ cls: "mp-fc-fc-i" + (i === 0 ? " is-today" : ""), attr: { title: `${i === 0 ? "Hari ini (termasuk terlambat)" : i === 1 ? "Besok" : `${i} hari lagi`}: ${n} kartu` } }); b.createDiv().style.height = `${Math.max(n ? 6 : 2, (n / max) * 100)}%`; });
	const ax = w.createDiv("mp-fc-fc-x"); ax.createSpan({ text: "hari ini" }); ax.createSpan({ text: "+7" }); ax.createSpan({ text: "+14" }); ax.createSpan({ text: "+30 hr" });
	const wk = f.slice(1, 8).reduce((a, b) => a + b, 0);
	w.createDiv({ cls: "mp-small mp-muted", text: `${f[0]} jatuh tempo hari ini · ${f[1]} besok · ${wk} dalam 7 hari ke depan` });
}
/** Skor penguasaan 0–100 dari kumpulan id kartu (kartu belum pernah diulang = 0). */
export function mastery(ids: string[], now = Date.now()): { pct: number; n: number; seen: number } {
	if (!ids.length) return { pct: 0, n: 0, seen: 0 };
	const C = allCards(); let s = 0, seen = 0;
	for (const id of ids) { const r = C.get(id); if (!r || !r[6]) continue; seen++; s += r[6] === 2 ? Math.min(1, r[0] / 21) * retrievability((now - r[3]) / DAY, r[0]) : 0.12; }
	return { pct: Math.round((s / ids.length) * 100), n: ids.length, seen };
}
/** Penguasaan per spesialisasi (kartu penyakit MedPro yang pernah diulang). */
export function bagMastery(now = Date.now()): { id: string; name: string; c: string; pct: number; seen: number; dz: number }[] {
	const byDz = new Map<string, CardRow[]>();
	for (const [id, r] of allCards()) { const i = id.indexOf("#"); if (i <= 0 || !r[6]) continue; const d = id.slice(0, i); const a = byDz.get(d); if (a) a.push(r); else byDz.set(d, [r]); }
	return BAGIAN.map((b) => {
		const ds = dzOf(b); let s = 0, n = 0, seen = 0;
		for (const d of ds) { const rs = byDz.get(d.id); if (!rs) continue; seen++; for (const r of rs) { n++; s += r[6] === 2 ? Math.min(1, r[0] / 21) * retrievability((now - r[3]) / DAY, r[0]) : 0.12; } }
		return { id: b.id, name: b.name, c: b.c, pct: n ? Math.round((s / n) * 100) : 0, seen, dz: ds.length };
	}).filter((x) => x.dz);
}
