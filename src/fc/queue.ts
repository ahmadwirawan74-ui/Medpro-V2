/**
 * MedPro 5.13 — antrean sesi: kartu jatuh tempo (FSRS), kartu baru (dibatasi per hari), urutan berurutan/acak/terlambat dulu.
 */
import { retrievability, type FsCard } from "./fsrs";
import { fcSet, getCard, isSus, todayCounts } from "./store";
import type { FcItem, QOpt } from "./types";

export const LEARN_AHEAD = 20 * 60e3;
export const endOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(23, 59, 59, 999); return d.getTime(); };
export type CState = "new" | "learn" | "review" | "later";
export function stateOf(c: FsCard | undefined, now = Date.now()): CState {
	if (!c || c.st === 0) return "new";
	if (c.st === 1 || c.st === 3) return c.due <= now + LEARN_AHEAD ? "learn" : "later";
	return c.due <= endOfDay(now) ? "review" : "later";
}
export interface Counts { fresh: number; learn: number; review: number; later: number; total: number; sus: number }
export function countOf(items: FcItem[], now = Date.now()): Counts {
	const k: Counts = { fresh: 0, learn: 0, review: 0, later: 0, total: items.length, sus: 0 };
	for (const it of items) { if (isSus(it.id)) { k.sus++; continue; } const s = stateOf(getCard(it.id), now); if (s === "new") k.fresh++; else if (s === "learn") k.learn++; else if (s === "review") k.review++; else k.later++; }
	return k;
}
const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Susun antrean sesi. */
export function buildQueue(items: FcItem[], o: QOpt, now = Date.now()): FcItem[] {
	const live = items.filter((x) => !isSus(x.id));
	const byOrd = (a: FcItem, b: FcItem) => a.ord - b.ord;
	const st = new Map(live.map((x) => [x.id, getCard(x.id)]));
	const S = (x: FcItem) => stateOf(st.get(x.id), now);
	const fsBefore = todayCounts();
	const newLeft = Math.max(0, Math.min(o.newMax, (fcSet().newPerDay || 20) - fsBefore.fresh)) || (o.scope === "baru" ? o.newMax : 0);
	let q: FcItem[];
	if (o.scope === "semua") q = [...live];
	else if (o.scope === "baru") q = live.filter((x) => S(x) === "new").sort(byOrd).slice(0, Math.max(o.newMax, 1));
	else if (o.scope === "lupa") { const L = fcSet().leech || 4; q = live.filter((x) => (st.get(x.id)?.lapses ?? 0) >= L || (st.get(x.id)?.lapses ?? 0) >= 2); }
	else {
		const learn = live.filter((x) => S(x) === "learn").sort((a, b) => (st.get(a.id)?.due ?? 0) - (st.get(b.id)?.due ?? 0));
		const rev = live.filter((x) => S(x) === "review");
		const fresh = live.filter((x) => S(x) === "new").sort(byOrd).slice(0, newLeft);
		if (o.order === "due") rev.sort((a, b) => R(st.get(a.id), now) - R(st.get(b.id), now));
		const revs = rev.slice(0, o.revMax || 9999);
		if (o.order === "urut") return [...learn, ...[...revs, ...fresh].sort(byOrd)];
		if (o.order === "acak") return [...learn, ...shuffle([...revs, ...fresh])];
		// "due": belajar → ulangan (paling lupa dulu) → baru diselipkan tiap 4 kartu
		const out: FcItem[] = [...learn]; let fi = 0;
		revs.forEach((x, i) => { out.push(x); if ((i + 1) % 4 === 0 && fi < fresh.length) out.push(fresh[fi++]); });
		while (fi < fresh.length) out.push(fresh[fi++]);
		return out;
	}
	if (o.order === "urut") q.sort(byOrd); else if (o.order === "acak") shuffle(q); else q.sort((a, b) => R(st.get(a.id), now) - R(st.get(b.id), now));
	return q;
}
const R = (c: FsCard | undefined, now: number) => (c && c.st === 2 && c.s > 0 ? retrievability((now - c.last) / 864e5, c.s) : c && c.st !== 0 ? 0.5 : 1.1);
/** Perkiraan kartu jatuh tempo per hari (n hari ke depan) dari kumpulan baris jadwal. */
export function forecast(rows: Iterable<[string, number[]]>, days = 30, now = Date.now()): number[] {
	const out = new Array(days).fill(0); const t0 = endOfDay(now);
	for (const [, r] of rows) { if (!r[6]) continue; const due = r[2]; const k = due <= t0 ? 0 : Math.ceil((due - t0) / 864e5); if (k < days) out[k]++; }
	return out;
}
