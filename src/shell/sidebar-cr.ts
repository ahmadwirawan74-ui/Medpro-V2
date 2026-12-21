/**
 * MedPro 8.0 Classic Reborn — sidebar datar ala 5.13: Beranda, "Terakhir dibuka" berupa chip, lalu kelompok
 * Belajar / Klinik & obat / Pasien & jaga / Jelajah tanpa pohon bertingkat. Fitur lain lewat "Semua fitur".
 * Dipakai bila tampilan memakai kelas mp-cr (varian A/B/C). Pengelompokan tidak menyembunyikan halaman apa pun:
 * semua 165 halaman tetap bisa dibuka dari Semua fitur, palet perintah, dan pencarian menu.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { isHidden } from "../nav-profile";
import { modColor, modName } from "./modul";
import { homeMode } from "./mode";

export interface CrGroup { id: string; t: string; pages: Page[] }
/** Kelompok menu 5.13 yang diperbarui dengan modul baru (urutan = urutan di sidebar). */
export const CR_NAV: CrGroup[] = [
	{ id: "belajar", t: "Belajar", pages: ["medpenyakit", "mbagian", "medpf", "medanat", "mlatihan", "mflash", "mrak", "mpomodoro", "magenda"] as Page[] },
	{ id: "klinik", t: "Klinik & obat", pages: ["medobat", "medresep", "mdosis", "medtools", "medinter", "medlab", "medekg", "medtox"] as Page[] },
	{ id: "pasien", t: "Pasien & jaga", pages: ["mpasien", "medcppt", "mkonsul", "mklinis", "mgadar", "migd"] as Page[] },
	{ id: "jelajah", t: "Jelajah", pages: ["mgeo", "mrehab", "mfavorit"] as Page[] },
];
const shut = (h: HubView) => ((h.plugin.data as { navShutCr?: string[] }).navShutCr ??= []);

/** Urutan kelompok mengikuti mode kerja: mode Klinis menaruh Pasien & jaga dan Klinik & obat di atas. */
export function crGroups(h: HubView): CrGroup[] {
	const ok = (p: Page) => !!PAGES[p] && !isHidden(h, p);
	const G = CR_NAV.map((g) => ({ ...g, pages: g.pages.filter(ok) })).filter((g) => g.pages.length);
	return homeMode(h) === "clinic" ? [...G.filter((g) => g.id === "pasien" || g.id === "klinik"), ...G.filter((g) => g.id !== "pasien" && g.id !== "klinik")] : G;
}

/**
 * Isi daftar sidebar gaya Classic Reborn. `item` menggambar satu baris menu (navItem milik sidebar utama) agar
 * favorit, lencana, Ctrl-klik tab baru, dan penanda halaman aktif tetap sama persis.
 */
export function crTree(h: HubView, L: HTMLElement, rail: boolean, item: (host: HTMLElement, p: Page) => HTMLElement, recent: Page[], allFeatures: () => void): { fav: HTMLElement; rec: HTMLElement } {
	const top = L.createDiv("mpu-nav-g is-cr-top");
	item(top, "med" as Page);
	// Terakhir dibuka: chip ringkas seperti 5.13 (bukan daftar panjang)
	const rec = L.createDiv("mpu-nav-g is-rec is-cr-rec");
	if (!rail) crRecent(h, rec, recent);
	const fav = L.createDiv("mpu-nav-g is-fav");
	const S = shut(h);
	for (const g of crGroups(h)) {
		const here = g.pages.includes(h.page), closed = S.includes(g.id) && !here;
		const box = L.createDiv({ cls: "mpu-cr-g" + (closed ? " is-shut" : ""), attr: { "data-cat": "cr-" + g.id } });
		if (!rail) {
			const hd = box.createEl("button", { cls: "mpu-cr-gh", attr: { type: "button", "aria-expanded": String(!closed) } });
			hd.createSpan({ cls: "mpu-cr-gt", text: g.t });
			setIcon(hd.createSpan({ cls: "mpu-cr-gv", attr: { "aria-hidden": "true" } }), "chevron-down");
			hd.onclick = () => { const i = S.indexOf(g.id); if (i >= 0) S.splice(i, 1); else S.push(g.id); h.plugin.requestSave(); const sh = i < 0; box.toggleClass("is-shut", sh); hd.setAttr("aria-expanded", String(!sh)); };
		} else box.createDiv("mpu-cr-sep");
		const body = box.createDiv("mpu-cr-gb");
		for (const p of g.pages) item(body, p);
	}
	const all = L.createEl("button", { cls: "mpu-nav-i mpu-cr-all", attr: { type: "button", title: "Semua 165 fitur MedPro dikelompokkan per tujuan" } });
	setIcon(all.createSpan("mpu-cr-allic"), "layout-grid");
	all.createSpan({ cls: "mpu-nav-l", text: "Semua fitur" });
	all.onclick = allFeatures;
	return { fav, rec };
}

/** Chip "Terakhir dibuka" (maks. 4). Digambar ulang setiap pindah halaman oleh Sidebar.drawRecent. */
export function crRecent(h: HubView, rec: HTMLElement, recent: Page[]) {
	rec.empty();
	const R = recent.filter((p) => p !== "med" && PAGES[p]).slice(0, 4); if (!R.length) return;
	rec.createDiv({ cls: "mpu-cr-h", text: "Terakhir dibuka" });
	const row = rec.createDiv("mpu-cr-chips");
	for (const p of R) {
		const c = row.createEl("button", { cls: "mpu-cr-chip", text: modName(p), attr: { type: "button", title: PAGES[p]?.label ?? "" } });
		c.style.setProperty("--mp-mod", modColor(p));
		c.onclick = (e) => { if (e.ctrlKey || e.metaKey) h.newTab(p); else h.navigate(p); };
	}
}
