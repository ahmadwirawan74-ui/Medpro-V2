/** MedPro 8 — pratinjau singkat penyakit & obat (palet perintah, hover istilah). Isi diambil apa adanya dari database. */
import type { Disease } from "../med-dis";
import { LEVELS } from "../med-dis";
import type { Drug } from "../med-data";
import { regText } from "../med-engine";

const row = (el: HTMLElement, k: string, v: string | undefined, cls = "") => { if (!v) return; const r = el.createDiv("mp-hv-r " + cls); r.createDiv({ cls: "mp-hv-k", text: k }); r.createDiv({ cls: "mp-hv-v", text: v }); };
export function pvDisease(el: HTMLElement, d: Disease) {
	const h = el.createDiv("mp-hv-h"); h.createDiv({ cls: "mp-hv-t", text: d.name }); if (d.en) h.createDiv({ cls: "mp-hv-s", text: d.en });
	const t = el.createDiv("mp-hv-tags"); if (d.icd) t.createSpan({ cls: "mp-ds-badge mp-tag is-code", text: d.icd }); const L = LEVELS[d.lvl]; t.createSpan({ cls: "mp-ds-badge mp-tag", text: L ? `${L.label} · ${L.short}` : `SKDI ${d.lvl}` });
	el.createDiv({ cls: "mp-hv-p", text: d.def });
	row(el, "Klinis", d.klinis.slice(0, 3).join(" · ")); row(el, "Penunjang", d.dx.slice(0, 2).join(" · ")); row(el, "Banding", d.ddx.slice(0, 4).join(" · "));
	if (d.rujuk?.length) row(el, "Rujuk bila", d.rujuk.slice(0, 2).join(" · "), "is-red");
}
export function pvDrug(el: HTMLElement, d: Drug) {
	const h = el.createDiv("mp-hv-h"); h.createDiv({ cls: "mp-hv-t", text: d.name }); h.createDiv({ cls: "mp-hv-s", text: d.cls });
	row(el, "Indikasi", d.ind.slice(0, 3).join(" · "));
	for (const w of ["dewasa", "anak"] as const) { const r = d.regs.filter((x) => x.who === w).slice(0, 2); if (r.length) row(el, w === "dewasa" ? "Dosis dewasa" : "Dosis anak", r.map((x) => `${x.label}: ${regText(x)}`).join("\n"), "is-dose"); }
	row(el, "Sediaan", d.preps.slice(0, 4).map((p) => p.label).join(" · ")); row(el, "Kontraindikasi", d.ci.slice(0, 2).join(" · "), "is-red");
}
