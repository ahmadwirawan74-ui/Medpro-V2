/**
 * MedPro 3.0 — konteks bersama atlas 3D dan registri mode (jelajah, kuis, klinis, pencitraan, animasi, belajar).
 */
import type { HubView } from "../hub-view";
import type { Atlas3D } from "../anat3d-viewer";
import { isFullFemale, type AObj } from "../anat3d-store";

export type ModeCat = "jelajah" | "regio" | "kuis" | "klinis" | "citra" | "animasi" | "belajar";
export const CATS: [ModeCat, string, string][] = [
	["jelajah", "🔍", "Jelajah"], ["regio", "🧭", "Regio"], ["kuis", "🎯", "Kuis"], ["klinis", "🩺", "Klinis"], ["citra", "🩻", "Citra"], ["animasi", "🎬", "Animasi"], ["belajar", "🎓", "Belajar"],
];

export interface Ctx {
	hub: HubView;
	v: Atlas3D;
	layers(): string[];
	setLayers(ls: string[]): void;
	xray(on: boolean): void;
	/** Gambar ulang panel mode. */
	redraw(): void;
	/** Pilih objek (sorot + kartu info bila di mode jelajah). */
	select(o: AObj | null, focus?: boolean): void;
	refreshHidden(): void;
	toast(t: string): void;
	stage: HTMLElement;
	/** Kotak teks melayang di atas kanvas (petunjuk mode). */
	hint(t: string | null): void;
}

export interface Mode {
	id: string; cat: ModeCat; icon: string; label: string; desc: string;
	/** 5.6: model yang didukung — "m" (laki-laki Z-Anatomy), "f" (perempuan HRA). Bawaan: hanya "m".
	 *  5.7: model perempuan lengkap memiliki semua struktur model laki-laki, jadi mode "m" juga berjalan di sana kecuali `maleOnly`. */
	models?: ("m" | "f")[];
	/** 5.7: mode yang memang hanya bermakna pada tubuh laki-laki. */
	maleOnly?: boolean;
	/** Lapisan bawaan saat masuk mode. */
	layers?: string[];
	enter?(c: Ctx): void;
	exit?(c: Ctx): void;
	panel(c: Ctx, el: HTMLElement): void;
	pick?(c: Ctx, o: AObj | null, ev: { x: number; y: number }): void;
	pin?(c: Ctx, id: string): void;
}
/** 5.8: navigasi antarmode dari modul mana pun (diisi oleh med-anat). */
export const NAV: { mode?: (id: string) => void; region?: (id: string) => void } = {};
export const MODES: Mode[] = [];
export function regMode(m: Mode) { const i = MODES.findIndex((x) => x.id === m.id); if (i >= 0) MODES[i] = m; else MODES.push(m); }
export const modeById = (id: string) => MODES.find((m) => m.id === id);
/** Apakah mode dapat dipakai pada model ini. */
export const modeFits = (m: Mode | undefined, model: "m" | "f") => {
	if (!m) return true;
	const ms = m.models ?? ["m"];
	if (ms.includes(model)) return true;
	return model === "f" && isFullFemale() && !m.maleOnly && ms.includes("m");
};

/** Utilitas kecil: cari objek berdasarkan nama dasar (opsional sisi). */
export function findObj(objs: AObj[], base: string, side?: "l" | "r"): AObj | undefined {
	return objs.find((o) => o.base === base && (!side || !o.side || o.side === side)) ?? objs.find((o) => o.base.toLowerCase() === base.toLowerCase() && (!side || !o.side || o.side === side));
}
export function findAll(objs: AObj[], bases: string[], side?: "l" | "r"): AObj[] {
	const set = new Set(bases.map((b) => b.toLowerCase()));
	return objs.filter((o) => set.has(o.base.toLowerCase()) && (!side || !o.side || o.side === side));
}
export const openUrl = (u: string) => window.open(u, "_blank");
export const radiopaedia = (q: string) => `https://radiopaedia.org/search?lang=us&q=${encodeURIComponent(q)}&scope=all`;
export const wikiId = (q: string) => `https://id.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;
