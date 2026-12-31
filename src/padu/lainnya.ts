/** MedPro 10.1 — lembar "Lainnya" di HP: empat kelompok yang tidak ada di navigasi bawah, lalu yang terakhir dibuka, favorit, dan pengaturan. */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { openPusat } from "../pusat";
import { dsDrawer } from "../ui/ds";
import { ikonHalaman } from "../ui/art2";
import { namaMenu } from "./modul";
import { KEL } from "./peta";
import { ik } from "./ubin";
export function bukaLainnya(hub: HubView) {
	dsDrawer(hub.contentEl, "Lainnya", (b, tutup) => {
		b.addClass("mp-pd-ln"); const g = b.createDiv("kl"); for (const id of ["alat", "belajar", "sehat", "kerja"]) { const k = KEL.get(id)!, x = g.createEl("button", { attr: { type: "button" } }); x.style.setProperty("--k", k.c); ik(x, k.ic, "ic"); const t = x.createSpan("t"); t.createEl("b", { text: k.t }); t.createSpan({ text: k.d }); x.onclick = () => { tutup(); openPusat(hub, k.id); }; }
		const deret = (judul: string, L: Page[]) => { if (!L.length) return; b.createEl("h3", { text: judul }); const w = b.createDiv("dr"); for (const p of L) { const x = w.createEl("button", { attr: { type: "button" } }); x.createSpan({ cls: "gb", attr: { "aria-hidden": "true" } }).appendChild(ikonHalaman(p)); x.createSpan({ text: namaMenu(p) }); x.onclick = () => { tutup(); hub.navigate(p); }; } };
		const D = hub.navData, akhir = D.recentPages.filter((p) => p !== hub.page && PAGES[p]).slice(0, 6); deret("Terakhir dibuka", akhir); deret("Favorit", D.favPages.filter((p) => !akhir.includes(p)).slice(0, 6));
		const f = b.createDiv("fb"), s = (t: string, ic: string, on: () => void) => { const x = f.createEl("button", { attr: { type: "button" } }); ik(x, ic); x.createSpan({ text: t }); x.onclick = () => { tutup(); on(); }; }; s("Semua fitur", "layout-grid", () => openPusat(hub, "")); s("Menu samping", "panel-left-open", () => hub.toggleDrawer(true)); s("Pusat tampilan", "palette", () => hub.navigate("mtampilan")); s("Pengaturan", "settings", () => hub.plugin.openSettings());
	});
}
