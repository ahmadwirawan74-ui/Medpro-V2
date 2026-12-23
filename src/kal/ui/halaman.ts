/** Halaman Kalender: enam bagian dalam satu tempat. */
import type { HubView } from "../../hub-view";
import { agenda } from "../../agenda";
import { icon } from "../../ui/kit8";
import { saatLepas } from "../../ui/lepas";
import { hariIni, segar } from "../mesin";
import { onPomo } from "../../pomo";
import { catat, ctx, type Ctx } from "./dasar";
import { halHari } from "./hari";
import { halKalender } from "./kalender";
import { S } from "./keadaan";
import { tutupSorot } from "./sorotan";
import { halTugas } from "./tugas";
import { halDinas } from "./dinas";
import { halRencana } from "./rencana";
import { halStat } from "./statistik";

export const BAG: [string, string, string][] = [["kalender", "Kalender", "calendar-days"], ["hari", "Hari ini", "sun"], ["dinas", "Dinas", "users"], ["todo", "Tugas", "list-checks"], ["ujian", "Rencana", "graduation-cap"], ["rekap", "Statistik", "bar-chart-3"]];
export function renderKalender(hub: HubView, el: HTMLElement) {
	const a = agenda(hub.plugin); segar(); if (!BAG.some((b) => b[0] === a.tab)) a.tab = "kalender"; el.addClass("mp-kal"); if (!S.d) S.d = hariIni(hub.plugin); if (a.cursor && a.cursor !== S.d && a.cursor === lompat) S.d = a.cursor;
	const c: Ctx = ctx(hub, el, () => gb(), (b, s) => { a.tab = b; if (s) S.sub[b] = s; hub.plugin.requestSave(); gb(true); hub.mainEl.scrollTop = 0; });
	const nv = el.createEl("nav", { cls: "mp-kal-nv", attr: { "aria-label": "Bagian kalender" } }), bd = el.createDiv("mp-kal-bd"), T = new Map<string, HTMLElement>(); for (const [id, l, i] of BAG) { const b = nv.createEl("button", { attr: { type: "button" } }); icon(b, i, 17); b.createSpan({ text: l }); b.onclick = () => { if (a.tab !== id) c.ke(id); }; T.set(id, b); }
	const gb = (baru = false) => { if (!el.isConnected && !baru) return; tutupSorot(); c.hp = hub.contentEl.hasClass("mp-narrow"); for (const [id, b] of T) { b.toggleClass("is-on", id === a.tab); if (id === a.tab) b.setAttr("aria-current", "page"); else b.removeAttribute("aria-current"); } el.toggleClass("is-penuh", S.penuh && a.tab === "kalender"); const m = hub.mainEl, y = m.scrollTop, fk = (el.ownerDocument.activeElement as HTMLElement | null)?.closest?.<HTMLElement>("[data-key], [data-d]"), q = fk && bd.contains(fk) ? (fk.dataset.key ? `[data-key="${CSS.escape(fk.dataset.key)}"]` : `[data-d="${fk.dataset.d}"]`) : ""; bd.empty(); bd.setAttr("data-b", a.tab); const w = bd.createDiv("isi" + (baru ? " is-baru" : "")); try { (a.tab === "hari" ? halHari : a.tab === "dinas" ? halDinas : a.tab === "todo" ? halTugas : a.tab === "ujian" ? halRencana : a.tab === "rekap" ? halStat : halKalender)(c, w); } catch (e) { console.error(e); w.createDiv({ cls: "mp-kal-tm", text: "Bagian ini gagal digambar: " + (e as Error).message }); } m.scrollTop = y; if (q) bd.querySelector<HTMLElement>(q)?.focus({ preventScroll: true }); };
	gb(true); if (hub.contentEl.hasClass("mp-narrow")) window.setTimeout(() => nv.querySelector<HTMLElement>(".is-on")?.scrollIntoView({ inline: "center", block: "nearest" }), 0); const lp = onPomo(() => { /* hitungan digambar oleh bagian yang memakainya */ }); saatLepas(el, () => { lp(); tutupSorot(); el.ownerDocument.querySelectorAll(".mp-kal-menu, .mp-kal-tirai").forEach((x) => x.remove()); }); void catat;
}
let lompat = ""; /** dipakai widget: buka kalender pada tanggal tertentu */
export function bukaTgl(hub: HubView, d: string, view?: string) { const a = agenda(hub.plugin); a.tab = "kalender"; a.cursor = d; lompat = d; S.d = d; if (view) void import("../data").then(({ kal }) => { kal(hub.plugin).set.view = view; hub.navigate("magenda"); }); else hub.navigate("magenda"); }
export function bukaBag(hub: HubView, b: string, s?: string) { agenda(hub.plugin).tab = b; if (s) S.sub[b] = s; hub.navigate("magenda"); }
