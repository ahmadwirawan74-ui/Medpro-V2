/** Keadaan halaman Obat (daftar, monografi, sub-halaman) — dipulihkan per tab & riwayat; dipakai tautan dari modul lain. */
import { fornasOf, fst, regStatus } from "../obat-x";
import { QT_KNOWN, QT_POSS } from "../obat-x-data";
import { lactCat, pregCat } from "../f-preg";
import type { HubView } from "../hub-view";
import { store } from "../kit";
import type { Drug } from "../med-data";
import { drugById, med, NEW_IDS } from "../medis";
import { HIGH_ALERT, RENAL } from "../rx-data";
import { pageState } from "../shell/state";

export type ObTab = "ring" | "farm" | "klinis" | "edu" | "dosis" | "aman" | "ix" | "note";
export type ObMode = "" | "banding" | "formularium" | "panduan" | "fk";
export const OB = { q: "", cat: "all", fav: false, flt: "", fopen: false, open: "", tab: "ring" as string, big: false, mode: "" as ObMode, buka: undefined as string[] | undefined, ke: false };
const TITLE: Record<string, string> = { fk: "Simulasi kadar obat", banding: "Bandingkan obat", formularium: "Formularium & stok", panduan: "Cara pakai obat" };
pageState("medobat", { get: () => ({ open: OB.open, tab: OB.tab, cat: OB.cat, mode: OB.mode, buka: OB.open ? OB.buka : undefined }), set: (s) => Object.assign(OB, { open: "", mode: "", buka: undefined, ke: false }, (s as object) ?? {}), title: (h) => (OB.open ? drugById(h.plugin, OB.open)?.name : TITLE[OB.mode]) });

/** Saringan daftar obat 5.13 (urutan & label asli). */
export const FTAB: [string, string, (d: Drug, h: HubView) => boolean][] = [
	["anak", "🧒 Ada dosis anak", (d) => d.regs.some((r) => r.who === "anak" && r.kind !== "text")],
	["inj", "💉 Injeksi/infus", (d) => d.regs.some((r) => /IV|IM|IO|SC/.test(r.route))],
	["ginjal", "🫘 Sesuaikan ginjal", (d) => !!d.renal || !!RENAL[d.id]],
	["laktasi", "🤱 Aman menyusui", (d) => ["pilih", "aman"].includes(lactCat(d))],
	["fktp", "🏥 Fornas FKTP", (d, h) => fornasOf(h, d.id) === "fktp"],
	["stok", "📦 Tersedia di klinik", (d, h) => !!fst(h).stok[d.id]],
	["qt", "💓 Pemanjang QT", (d) => QT_KNOWN.has(d.id) || QT_POSS.has(d.id)],
	["ha", "⚠️ High-alert", (d) => !!HIGH_ALERT[d.id]],
	["kontrol", "🔒 Narkotika/psikotropika/OOT", (d) => !!regStatus(d.id)],
	["hamil", "🤰 Hindari saat hamil", (d) => ["kontra", "hindari"].includes(pregCat(d))],
	["edu", "🗣️ Ada edukasi pasien", (d) => !!d.edu?.length],
	["baru", "🆕 Baru v19", (d) => NEW_IDS.has(d.id)],
	["pribadi", "✍️ Obat pribadi", (d) => !!d.custom],
];

/** Obat yang pernah dibuka (progres jelajah database). */
export const drugSeen = (hub: HubView) => new Set(store<{ ids: string[] }>(hub, "drugSeen", () => ({ ids: [] })).ids);
/** Buka monografi obat (dipakai juga oleh pencarian & modul lain). */
/** Tanpa `tab`: monografi dibuka dari atas dengan bagian Dosis terbuka. */
export function openDrug(hub: HubView, id: string, tab?: ObTab) {
	if (hub.page === "medobat") hub.pushHist(); Object.assign(OB, { open: id, tab: tab ?? "dosis", mode: "", buka: undefined, ke: !!tab });
	const m = med(hub.plugin); m.recent = [id, ...m.recent.filter((x) => x !== id)].slice(0, 12); const s = store<{ ids: string[] }>(hub, "drugSeen", () => ({ ids: [] })); if (!s.ids.includes(id)) s.ids.push(id);
	hub.plugin.requestSave(); hub.scrollTopNext = true; if (hub.page === "medobat") hub.renderPage(); else hub.navigate("medobat");
}
export function setObatMode(hub: HubView, m: ObMode) { if (hub.page === "medobat") hub.pushHist(); Object.assign(OB, { open: "", mode: m }); hub.scrollTopNext = true; if (hub.page === "medobat") hub.renderPage(); else hub.navigate("medobat"); }
