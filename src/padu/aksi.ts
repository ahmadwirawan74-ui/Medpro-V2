/** MedPro 10.1 — aksi cepat pasien. Satu daftar yang sama untuk bilah konteks, ruang pasien, palet perintah, dan panel cepat. Semuanya memanggil pelaksana yang sudah ada. */
import type { HubView, Page } from "../hub-view";
import { nsAktif, nsPasien } from "../internship/pintu";
import { cpptNewNote } from "../med-cppt";
import { dsDrawer, dsMenuItem, dsPopover } from "../ui/ds";
import type { TabR } from "./ruang";

export interface AksiP { id: string; t: string; s: string; ic: string; /** disembunyikan bila halamannya sedang terbuka */ hal?: Page[]; go: (a: HTMLElement) => void }
/** Buka ruang satu pasien, langsung ke tab tertentu. */
export const bukaRuang = (h: HubView, pid: string, tab: TabR = "ring", sub = "") => void import("./ruang").then((m) => m.keRuang(h, pid, tab, sub));
/** Menu kecil: popover di laptop, lembar bawah di HP. */
export function menuKecil(h: HubView, a: HTMLElement, judul: string, isi: (b: HTMLElement, tutup: () => void) => void) { if (h.contentEl.hasClass("mp-narrow")) dsDrawer(h.contentEl, judul, isi); else dsPopover(h.contentEl, a, (b, t) => { const k = b.createDiv("mp-ds-pop-h"); k.createSpan({ cls: "mp-ds-pop-ht", text: judul }); isi(b, t); }, "mp-pd-pop"); }
export function aksiPasien(h: HubView, pid: string): AksiP[] {
	return [
		{ id: "cppt", t: "CPPT", s: "Tulis catatan baru untuk pasien ini", ic: "clipboard-plus", go: () => cpptNewNote(h, pid, true) },
		{ id: "resep", t: "Resep", s: "Buka lembar resep pasien ini", ic: "pill", hal: ["medresep"], go: () => h.navigate("medresep") },
		{ id: "lab", t: "Lab", s: "Catat hasil laboratorium", ic: "flask-conical", go: () => bukaRuang(h, pid, "nunjang", "catat") },
		{ id: "alat", t: "Alat", s: "Kalkulator, alat periksa, dan referensi di panel samping", ic: "calculator", go: () => void import("./panel").then((m) => m.bukaPanel(h)) },
		{ id: "sbar", t: "SBAR", s: "Susun laporan SBAR dari data yang tercatat", ic: "messages-square", go: () => void import("./dokumen").then((m) => m.mulaiDokumen(h, pid, "sbar")) },
		{ id: "dok", t: "Dokumen", s: "Resume, rujukan, edukasi, dan lainnya", ic: "file-plus-2", go: (a) => menuKecil(h, a, "Dokumen baru", (b, tutup) => void import("./dokumen").then((m) => { for (const d of m.DAFTAR_DOK) dsMenuItem(b, { icon: d.ic, label: d.t, sub: d.s, on: () => { tutup(); m.mulaiDokumen(h, pid, d.j); } }); })) },
		...(nsAktif(h) ? [{ id: "ns", t: "Logbook", s: "Catat kasus atau tindakan pasien ini ke logbook internsip, tanpa identitas", ic: "notebook-pen", go: () => nsPasien(h, pid) }] : []),
	];
}
