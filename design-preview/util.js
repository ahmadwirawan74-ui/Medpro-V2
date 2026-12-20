// Pembantu bersama pratinjau.
import { DATA } from "./data.js";
export { DATA };
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const nf = (n) => String(n).replace(".", ",");
/** Teks dosis dari regimen database MedPro (tanpa mengubah angka). */
export function dosis(r) {
	const d = r.dose[0] === r.dose[1] ? nf(r.dose[0]) : `${nf(r.dose[0])}–${nf(r.dose[1])}`;
	const unit = r.kind === "kg" ? "mg/kg/dosis" : "mg";
	const maks = [r.max ? `maks ${nf(r.max).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} mg/dosis` : "", r.maxDayKg ? `maks ${nf(r.maxDayKg)} mg/kg/hari` : "", r.maxDay ? `maks ${String(r.maxDay).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} mg/hari` : ""].filter(Boolean).join(" · ");
	return { utama: `${d} ${unit}`, kapan: r.every, rute: r.route, maks, catatan: r.note ?? "", label: r.label, who: r.who };
}
export const SKDI = (l) => `SKDI ${l}`;
export const sys = (id) => DATA.sistem.find((s) => s.id === id) ?? { t: id, ic: "buku" };
