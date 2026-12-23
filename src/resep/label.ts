/** Kartu "Dari label resmi" dan sitasinya. Datanya di ../label-fda. */
import type { HubView } from "../hub-view";
import { btn, icon } from "../ui/kit8";
import { copy } from "../kit";
import { LABEL_BACA, labelDari, type LabelObat } from "../label-fda";
export { LABEL, labelDari } from "../label-fda";

export const BATAS_LABEL = "Label FDA Amerika Serikat, bukan label BPOM. Diringkas dari sumbernya dan belum ditinjau apoteker atau dokter. Tidak dipakai menghitung dosis.";
const tgl = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
export const tautLabel = (x: LabelObat) => (x.set ? `https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${x.set}` : x.url);
export const sitasiLabel = (x: LabelObat) => `${x.en} [label obat]. ${x.set ? "DailyMed, U.S. National Library of Medicine" : "openFDA, U.S. Food and Drug Administration"}.${x.rev ? ` Berlaku ${tgl(x.rev)}.` : " Tanggal label tidak terbaca."} Dibaca ${tgl(LABEL_BACA)}. ${tautLabel(x)}`;
export function kartuLabel(_: HubView, h: HTMLElement, id: string, ringkas = false) {
	const x = labelDari(id); if (!x) return; const c = h.createDiv("mp-rs-lbl" + (ringkas ? " is-ringkas" : "")), a = c.createDiv("h"); icon(a, "file-badge", 16); a.createSpan({ text: "Dari label resmi" }); a.createSpan({ cls: "b", text: "FDA" });
	const g = c.createDiv("g"); for (const [k, v] of [["Waktu paruh", x.t12], ["Kadar puncak", x.tmax], ["Makanan", x.makan], ["Penyimpanan", x.simpan], ...(x.ginjal ? [["Gangguan ginjal", x.ginjal] as const] : []), ...(x.hati ? [["Gangguan hati", x.hati] as const] : [])] as const) { const r = g.createDiv(v ? "" : "is-kosong"); r.createSpan({ text: k }); r.createEl("b", { text: v || "Tidak terbaca di label" }); }
	c.createDiv({ cls: "k", text: "Pemantauan" }); const u = c.createEl("ul"); for (const p of x.pantau) u.createEl("li", { text: p }); if (x.lain) c.createEl("p", { text: x.lain });
	const f = c.createDiv("f"); f.createSpan({ text: BATAS_LABEL }); const t = f.createDiv(); btn(t, "Buka label", "external-link", () => window.open(tautLabel(x)), "ghost", { sm: true }); btn(t, "Salin sitasi", "copy", () => void copy(sitasiLabel(x), "Sitasi disalin"), "ghost", { sm: true });
}
