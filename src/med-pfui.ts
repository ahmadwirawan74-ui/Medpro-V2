/**
 * Data bersama pemeriksaan fisik: kelompok sistem, tingkat keterampilan SKDI 2019, pemetaan keterampilan → materi, dan
 * templat dokumentasi. Halamannya ada di pf/ruang.ts.
 */
import type { HubView } from "./hub-view";
import { PFM, type PfMat } from "./med-pf-skdi";
import { SKDI_SKILLS } from "./med-skdi";
import { med } from "./medis";

export const PF_GROUPS: { id: string; name: string; icon: string; flow?: string }[] = [
	{ id: "umum", name: "Umum & tanda vital", icon: "🩺", flow: "umum" },
	{ id: "saraf", name: "Neurologi", icon: "🧠", flow: "neuro" },
	{ id: "psikiatri", name: "Psikiatri", icon: "🧩" },
	{ id: "mata", name: "Mata", icon: "👁️", flow: "mata" },
	{ id: "tht", name: "THT & leher", icon: "👂", flow: "tht" },
	{ id: "respirasi", name: "Respirasi", icon: "🫁", flow: "respirasi" },
	{ id: "kardio", name: "Kardiovaskular", icon: "🫀", flow: "kardio" },
	{ id: "abdomen", name: "Abdomen & urologi", icon: "🫃", flow: "abdomen" },
	{ id: "reproduksi", name: "Reproduksi & obstetri", icon: "🤰", flow: "obstetri" },
	{ id: "muskulo", name: "Muskuloskeletal", icon: "🦴", flow: "muskulo" },
	{ id: "kulit", name: "Kulit & kelamin", icon: "🧴", flow: "kulit" },
	{ id: "anak", name: "Anak & neonatus", icon: "👶", flow: "anak" },
	{ id: "forensik", name: "Forensik", icon: "⚖️" },
];
export const pfGroup = (id: string) => PF_GROUPS.find((g) => g.id === id) ?? PF_GROUPS[0];

/** Tingkat keterampilan klinis SKDI (berbeda dengan tingkat kemampuan penyakit). */
export const SKILL_LV: Record<string, { label: string; color: string }> = {
	"4": { label: "4 · Mampu mandiri", color: "#16a34a" },
	"3": { label: "3 · Di bawah supervisi", color: "#f59e0b" },
	"2": { label: "2 · Pernah melihat/demonstrasi", color: "#0ea5e9" },
	"1": { label: "1 · Mengetahui teori", color: "#64748b" },
};
const lvNorm = (l: string) => (l.startsWith("4") ? "4" : l.startsWith("3") ? "3" : l === "2" ? "2" : l === "1" ? "1" : "");
export function matLevel(x: PfMat): string {
	const ls = x.sk.map((i) => lvNorm(SKDI_SKILLS[i]?.[2] ?? "")).filter(Boolean);
	return ls.sort().reverse()[0] ?? "4";
}
/** Keterampilan SKDI → materi yang membahasnya. */
let SK2M: Map<number, PfMat> | null = null;
export function matForSkill(i: number) {
	if (!SK2M) { SK2M = new Map(); for (const x of PFM) for (const k of x.sk) if (!SK2M.has(k)) SK2M.set(k, x); }
	return SK2M.get(i);
}

export function docText(hub: HubView, x: PfMat): string {
	const v = med(hub.plugin).notes[`pfdoc:${x.id}`];
	return v?.trim() ? v : x.doc;
}
export { openPf, openPfMat, renderMedPf } from "./pf/ruang";
