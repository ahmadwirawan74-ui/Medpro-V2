/** Monografi kilat: satu panel untuk membaca obat tanpa meninggalkan resep, racikan, atau halaman penyakit. */
import type { HubView } from "../hub-view";
import type { Drug } from "../med-data";
import { ixOf, regText, type Patient } from "../med-engine";
import { allDrugs, calcDrug, med } from "../medis";
import { OB, openDrug, type ObTab } from "../obat/keadaan";
import { addCompare } from "../obat-x";
import { MEREK } from "../obat-merek";
import { NOCRUSH } from "../f-dosis2";
import { addDrugToRx } from "../rx-pro";
import { dsDrawer, dsToast } from "../ui/ds";
import { btn, icon, status, tag } from "../ui/kit8";
import { kartuLabel } from "./label";
import { bentukDari, gambarBentuk } from "./bentuk";

/** Sumber tingkat modul. Database obat MedPro belum menyimpan sitasi per dosis, jadi keterbatasan ini selalu ditulis. */
export const SUMBER_OBAT = "Database obat MedPro, disusun dari WHO Model Formulary, WHO Pocket Book, BNF/BNF for Children, PNPK dan IDAI.";
export const BATAS_OBAT = "Sitasi per dosis belum tersimpan di database. Cocokkan dengan formularium atau label produk sebelum dipakai.";

/** Halaman obat lengkap di panel cepat, jadi resep yang sedang ditulis tidak ditinggalkan. */
export function lihatObat(hub: HubView, id: string, tab: ObTab = "ring") { if (hub.page === "medobat") { openDrug(hub, id, tab); return; } Object.assign(OB, { open: id, tab, mode: "" }); hub.panel("medobat"); }
export function kilat(hub: HubView, d: Drug, o: { pt?: Patient; tambah?: (prep?: number) => void; batalTambah?: boolean } = {}) {
	dsDrawer(hub.contentEl, d.name, (b, close) => {
		b.addClass("mp-rs-kilat"); const m = med(hub.plugin), h = b.createDiv("hd"); gambarBentuk(h, bentukDari(d.preps[0], d.name), 58); const t = h.createDiv(); t.createDiv({ cls: "k", text: d.cls }); if (d.alias?.length) t.createDiv({ cls: "s", text: d.alias.slice(0, 5).join(", ") }); if (MEREK[d.id]?.length) t.createDiv({ cls: "s", text: `Merek: ${MEREK[d.id].slice(0, 5).join(", ")}` });
		const a = b.createDiv("ak"); if (!o.batalTambah) btn(a, "Tambah ke resep", "plus", () => { close(); if (o.tambah) o.tambah(); else addDrugToRx(hub, d.id, undefined, true); }, "primary", { sm: true }); btn(a, "Monografi lengkap", "book-open", () => { close(); lihatObat(hub, d.id); }, "soft", { sm: true, title: "Dibuka di panel samping, resep tetap di tempatnya" }); btn(a, "Hitung dosis", "calculator", () => { close(); calcDrug(hub, d.id); }, "ghost", { sm: true }); btn(a, "Bandingkan", "scale", () => { addCompare(hub, d.id); dsToast(hub.contentEl, `${d.name} masuk ke perbandingan`, { kind: "success" }); }, "ghost", { sm: true });
		const ada = m.fav.includes(d.id), fb = btn(a, ada ? "Favorit" : "Favoritkan", "star", () => { m.fav = m.fav.includes(d.id) ? m.fav.filter((x) => x !== d.id) : [...m.fav, d.id]; hub.plugin.requestSave(); fb.toggleClass("is-fav", m.fav.includes(d.id)); }, "ghost", { sm: true }); fb.toggleClass("is-fav", ada);
		const sec = (ic: string, s: string, L: string[], cls = "") => { const Z = L.filter((x) => x && x.trim()); if (!Z.length) return; const x = b.createDiv("sc " + cls), hd = x.createDiv("h"); icon(hd, ic, 15); hd.createSpan({ text: s }); if (Z.length === 1) x.createEl("p", { text: Z[0] }); else { const u = x.createEl("ul"); for (const y of Z) u.createEl("li", { text: y }); } };
		const sd = b.createDiv("sd"); for (const p of d.preps) { const x = sd.createDiv(); gambarBentuk(x, bentukDari(p, d.name), 26); x.createSpan({ text: p.label }); }
		sec("target", "Indikasi", d.ind); const R = b.createDiv("sc"), rh = R.createDiv("h"); icon(rh, "ruler", 15); rh.createSpan({ text: "Dosis rujukan" }); const tb = R.createDiv("ds"); for (const r of d.regs) { const x = tb.createDiv("r"), w = x.createDiv(); tag(w, r.who === "anak" ? "Anak" : "Dewasa", { tone: r.who === "anak" ? "violet" : "blue" }); w.createSpan({ cls: "l", text: r.label }); w.createSpan({ cls: "u", text: r.route }); x.createDiv({ cls: "v", text: regText(r) }); if (r.note) x.createDiv({ cls: "n", text: r.note }); }
		sec("octagon-x", "Kontraindikasi", d.ci, "is-merah"); sec("triangle-alert", "Peringatan", d.warn, "is-kuning"); if (NOCRUSH[d.id]) sec("ban", "Jangan digerus", [NOCRUSH[d.id]], "is-merah"); sec("activity", "Pemantauan", [d.monitor ?? ""]); sec("droplets", "Ginjal", [d.renal ?? ""]); sec("heart-pulse", "Hati", [d.hepar ?? ""]); sec("baby", "Kehamilan dan menyusui", [d.preg, d.lact]); sec("thermometer", "Efek samping", d.se);
		const X = ixOf(d, allDrugs(hub.plugin)).filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor").slice(0, 8); if (X.length) { const x = b.createDiv("sc"), hd = x.createDiv("h"); icon(hd, "zap", 15); hd.createSpan({ text: "Interaksi berat" }); for (const y of X) { const r = x.createDiv("ix"); status(r, "red", y.other.name); r.createSpan({ text: y.rule.eff }); } }
		kartuLabel(hub, b, d.id, true); b.createDiv({ cls: "src", text: `${SUMBER_OBAT} ${BATAS_OBAT}` });
	});
}
