/**
 * 7.5 · Beberapa draf resep. Draf yang sedang dikerjakan tetap `rxs(hub).draft`; draf lain diparkir di `parked`.
 * Tiap draf membawa pasiennya sendiri (pid/pt), jadi isi resep tidak pernah dipindah ke pasien lain.
 * Daftar draf hanya menampilkan inisial pasien.
 */
import type { HubView } from "../hub-view";
import { newDraft, rxs, type Draft } from "../rx-pro";
import { sudahDisimpan } from "./sidik";

export interface Parked { id: string; at: number; d: Draft }
type RSx = ReturnType<typeof rxs> & { parked?: Parked[]; draftAt?: number };
export const parked = (hub: HubView): Parked[] => ((rxs(hub) as RSx).parked ??= []);
const clone = (d: Draft): Draft => JSON.parse(JSON.stringify(d)) as Draft;
export const isEmptyDraft = (d: Draft) => !d.lines.length && !d.dx.trim() && !d.pt.name.trim() && !(d.more?.length);
export function initials(name: string): string { const w = name.replace(/^(tn|ny|nn|an|by|sdr|sdri)\.?\s+/i, "").trim().split(/\s+/).filter(Boolean); return w.length ? w.slice(0, 3).map((x) => x[0].toUpperCase() + ".").join("") : ""; }
/** Status kelengkapan sederhana yang bisa diperiksa dari draf itu sendiri. */
export function completeness(d: Draft): { miss: string[]; ok: boolean } {
	const miss: string[] = []; if (!d.pt.name.trim()) miss.push("nama pasien"); if (!d.pt.age.trim()) miss.push("umur"); if (!d.dx.trim() && !d.more?.length) miss.push("diagnosis");
	if (!d.lines.length) miss.push("obat"); else if (d.lines.some((l) => !l.name.trim() || !(l.freq > 0 || l.pg || l.prn || l.r) || !(l.days > 0 || l.qty))) miss.push("aturan pakai/lama");
	return { miss, ok: !miss.length };
}
export const touch = (hub: HubView) => { (rxs(hub) as RSx).draftAt = Date.now(); };
/** Parkir draf aktif (bila berisi) lalu mulai draf baru. Mengembalikan true bila ada yang diparkir. */
export function parkAndNew(hub: HubView): boolean {
	const s = rxs(hub) as RSx, had = !isEmptyDraft(s.draft) && !sudahDisimpan(s.draft); /* yang sudah masuk riwayat tidak diparkir lagi sebagai draf */
	if (had) { parked(hub).unshift({ id: Math.random().toString(36).slice(2, 9), at: s.draftAt ?? Date.now(), d: clone(s.draft) }); rapikan(hub); }
	s.draft = newDraft(); s.draftAt = Date.now(); return had;
}
/** Lanjutkan draf terparkir: draf aktif yang berisi ikut diparkir (tidak dihapus). */
export function resume(hub: HubView, id: string): boolean {
	const s = rxs(hub) as RSx, P = parked(hub), i = P.findIndex((x) => x.id === id); if (i < 0) return false;
	const [x] = P.splice(i, 1); if (!isEmptyDraft(s.draft) && !sudahDisimpan(s.draft)) P.unshift({ id: Math.random().toString(36).slice(2, 9), at: s.draftAt ?? Date.now(), d: clone(s.draft) });
	s.draft = x.d; s.draftAt = x.at; return true;
}
export function duplicate(hub: HubView, id: string): boolean { const P = parked(hub), x = P.find((y) => y.id === id); if (!x) return false; P.unshift({ id: Math.random().toString(36).slice(2, 9), at: Date.now(), d: clone(x.d) }); return true; }
/** 10.1: draf yang diparkir tidak dibuang karena jumlahnya; hanya yang tidak disentuh lebih dari 60 hari, dan hanya bila sudah lebih dari 60 draf. */
function rapikan(hub: HubView) { const P = parked(hub); for (let i = P.length - 1; i >= 60; i--) if (Date.now() - P[i].at > 60 * 864e5) P.splice(i, 1); }
export function remove(hub: HubView, id: string): boolean { const P = parked(hub), i = P.findIndex((y) => y.id === id); if (i < 0) return false; P.splice(i, 1); return true; }
export function ago(t: number): string { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return "baru saja"; if (m < 60) return `${m} menit lalu`; const h = Math.round(m / 60); if (h < 24) return `${h} jam lalu`; const d = Math.round(h / 24); return `${d} hari lalu`; }
