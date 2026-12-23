/** Pintasan kalender untuk palet, aksi cepat, dan perintah Obsidian. */
import type { HubView } from "../../hub-view";
import { dsDrawer, dsToast } from "../../ui/ds";
import { dinas, hariIni, kejadian } from "../mesin";
import { tambah, tglP } from "../waktu";
import { kotakCepat } from "./acara";
import { ctx } from "./dasar";
import { bukaBag, bukaTgl } from "./halaman";
export const AKSI: [string, string][] = [["jadwal", "Tambah jadwal"], ["hari", "Jadwal hari ini"], ["jaga", "Jaga berikutnya"], ["kosong", "Cari waktu kosong"], ["tugas", "Tambah tugas"]];
export function aksi(hub: HubView, a: string) {
	const c = ctx(hub, hub.mainEl, () => { if (hub.page === "magenda") hub.renderPage(); }, (b, s) => bukaBag(hub, b, s));
	if (a === "jadwal") dsDrawer(hub.contentEl, "Tambah jadwal", (h, tutup) => kotakCepat(c, h, { fokus: true, contoh: true, usai: () => tutup() })); else if (a === "hari") bukaBag(hub, "hari"); else if (a === "kosong") void import("./waktukosong").then((q) => q.cariKosong(c)); else if (a === "tugas") void import("./tugas").then((q) => q.suntingTugas(c));
	else if (a === "jaga") { const t = hariIni(hub.plugin), k = kejadian(hub.plugin, t, tambah(t, 120)).find((x) => dinas(x) && x.e > Date.now() && x.st !== "batal"); if (!k) { dsToast(hub.contentEl, "Belum ada jaga dalam 120 hari ke depan.", { kind: "info", action: { label: "Isi giliran", on: () => bukaBag(hub, "dinas", "saya") } }); return; } bukaTgl(hub, k.d, "hari"); dsToast(hub.contentEl, `${k.t}, ${tglP(k.d)}`, { kind: "info" }); }
}
