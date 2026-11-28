/** MedPro 2.4 — logika Standar Kompetensi Dokter 2026 (KKI) di atas data `skd2026.ts`. */
import { SKD26_DZ, SKD26_SYS } from "./skd2026";
export type Sk26 = "T" | "R";
export const SK26_LABEL: Record<Sk26, string> = { T: "Tuntas", R: "Awal & rujuk" };
export const SK26_LONG: Record<Sk26, string> = { T: "Tatalaksana tuntas", R: "Tatalaksana awal dan rujuk" };
export const SK26_COLOR: Record<Sk26, string> = { T: "#16a34a", R: "#d97706" };
let IDX: Map<string, { cat: Sk26; name: string; sys: string }[]> | null = null;
function idx() { if (!IDX) { IDX = new Map(); for (const [s, c, n, id] of SKD26_DZ) if (id) { const a = IDX.get(id) ?? []; a.push({ cat: c, name: n, sys: SKD26_SYS[s] }); IDX.set(id, a); } } return IDX; }
/** Butir SKD 2026 yang tertaut ke penyakit MedPro. */
export const sk26Items = (id: string) => idx().get(id) ?? [];
/** Kategori ringkas: T bila ada butir tuntas, R bila hanya rujuk, "" bila tidak tercantum. */
export function sk26Of(id: string): Sk26 | "" { const a = sk26Items(id); return a.some((x) => x.cat === "T") ? "T" : a.length ? "R" : ""; }
export function sk26Badge(parent: HTMLElement, id: string, long = false) {
	const c = sk26Of(id); if (!c) return;
	const b = parent.createSpan({ cls: "mp-dz-lvl mp-sk26", text: long ? `SKD 2026 · ${SK26_LONG[c]}` : `2026 · ${SK26_LABEL[c]}` });
	b.style.setProperty("--lvl", SK26_COLOR[c]);
}
