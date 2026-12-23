/**
 * MedPro 5.10 — sidebar baru: menu dikelompokkan per tujuan (bisa diciutkan), ikon berwarna,
 * "Terakhir dibuka", kartu Peta kesehatan (data Kemenkes) dan Pusat kerja berbentuk kisi ringkas.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { currentPusat, openPusat, pagesOf, PUSAT } from "../pusat";
import { openGeoTopic } from "../geo/epi-card";
import { geoStore } from "../geo/data";
import { kmkOrder, kmkTopic } from "../geo/kemenkes";
import { DAILY, navLabel } from "./shell";

export interface NavSec { id: string; t: string; items: [Page, string][] }
/** Kelompok menu utama (urutan = urutan di sidebar). Isi & urutan asli 5.13 dulu, modul yang datang sesudahnya di akhir kelompok. */
export const NAV_SECTIONS: NavSec[] = [
	{ id: "belajar", t: "Belajar", items: [["med", "Beranda"], ["medpenyakit", "Penyakit"], ["mbagian", "Bagian klinis"], ["medpf", "Pemeriksaan fisik"], ["mlatihan", "Kuis & latihan"], ["mrak", "Catatan saya"], ["mflash", "Studio Flashcard"], ["mremnote", "Catatan RemNote"], ["mfavorit", "Favorit"], ["mrehab", "Rehab & olahraga"], ["mstudio", "Studio & simulator"]] },
	{ id: "klinik", t: "Klinik & obat", items: [["medobat", "Obat & farmakologi"], ["medresep", "Resep"], ["mdosis", "Kalkulator dosis"], ["medtools", "Kalkulator klinis"], ["medinter", "Interaksi obat"], ["mgadar", "Kartu darurat"], ["medtox", "Antidot"], ["mklinis", "Alat klinis"], ["mnalar", "Asisten klinis"]] },
	{ id: "harian", t: "Kerja harian", items: DAILY },
];

const shutList = (hub: HubView) => { const d = hub.plugin.data as { navShutS?: string[] }; return (d.navShutS ??= []); };
/** Blok bertajuk yang bisa diciutkan; selalu terbuka bila berisi halaman aktif. */
export function navBlock(hub: HubView, host: HTMLElement, id: string, title: string, n: number | string, here: boolean, extraCls = ""): HTMLElement {
	const S = shutList(hub);
	const shut = S.includes(id) && !here;
	const box = host.createDiv("mp-nav-blk" + (shut ? " is-shut" : "") + (extraCls ? " " + extraCls : ""));
	const h = box.createEl("button", { cls: "mp-nav-bh", attr: { type: "button", "aria-expanded": String(!shut), title: shut ? `Tampilkan ${title}` : `Ciutkan ${title}` } });
	h.createSpan({ cls: "mp-nav-bh-t", text: title });
	if (n !== "") h.createSpan({ cls: "mp-nav-bh-n", text: String(n) });
	setIcon(h.createSpan({ cls: "mp-nav-bh-chev", attr: { "aria-hidden": "true" } }), "chevron-down");
	h.onclick = () => {
		const i = S.indexOf(id); if (i >= 0) S.splice(i, 1); else S.push(id);
		hub.plugin.requestSave();
		const s = i < 0; box.toggleClass("is-shut", s); h.setAttr("aria-expanded", String(!s)); h.setAttr("title", s ? `Tampilkan ${title}` : `Ciutkan ${title}`);
	};
	return box.createDiv("mp-nav-blkb");
}

/** Ubin "Terakhir dibuka" (maks. 4) — melanjutkan pekerjaan dengan satu ketukan. */
export function navRecent(hub: HubView, host: HTMLElement, close: () => void) {
	const rs = hub.navData.recentPages.filter((pg) => pg !== hub.page && pg !== "med" && PAGES[pg]).slice(0, 4);
	if (!rs.length) return;
	const body = navBlock(hub, host, "recent", "Terakhir dibuka", "", false, "mp-nav-blk-recent");
	const g = body.createDiv("mp-nav-recent");
	for (const pg of rs) {
		const m = PAGES[pg]!;
		const b = g.createEl("button", { cls: "mp-nav-rc", attr: { type: "button", title: `${m.label} — ${m.desc}`, "aria-label": `Lanjutkan: ${m.label}` } });
		b.style.setProperty("--c", m.color);
		setIcon(b.createSpan({ cls: "mp-nav-rc-ic", attr: { "aria-hidden": "true" } }), m.icon);
		b.createSpan({ cls: "mp-nav-rc-l", text: navLabel(pg) });
		b.onclick = () => { hub.navQ = ""; hub.navigate(pg); close(); };
	}
}

const SHORT: Record<string, string> = { Tuberkulosis: "TBC", "Pneumonia balita": "Pneumonia", "Imunisasi dasar lengkap": "Imunisasi", "Air minum layak": "Air minum", "Sanitasi layak": "Sanitasi", "Rumah layak huni": "Rumah" };
/** Kartu Peta kesehatan Indonesia: buka GeoHealth atau langsung satu topik epidemiologi Kemenkes. */
export function navGeoCard(hub: HubView, host: HTMLElement, close: () => void) {
	const g = geoStore(hub.plugin);
	const on = g.prefs.kmk !== false;
	const card = host.createDiv("mp-nav-geo" + (hub.page.startsWith("mgeo") ? " is-active" : ""));
	const b = card.createEl("button", { cls: "mp-nav-geo-b", attr: { type: "button", "aria-label": "Buka Peta kesehatan Indonesia" } });
	const ic = b.createSpan({ cls: "mp-nav-geo-ic", attr: { "aria-hidden": "true" } }); setIcon(ic, "map");
	const t = b.createSpan("mp-nav-geo-t");
	t.createSpan({ cls: "mp-nav-geo-n", text: "Peta kesehatan" });
	t.createSpan({ cls: "mp-nav-geo-s" + (on ? " is-kmk" : ""), text: on ? "Data resmi Kemenkes" : "Peta interaktif 38 provinsi" });
	b.setAttr("title", on ? `Peta kesehatan Indonesia — ${kmkOrder().length} topik epidemiologi Kemenkes, 38 provinsi, 2021–2025` : "Peta kesehatan Indonesia");
	b.onclick = () => { hub.navQ = ""; hub.navigate("mgeo"); close(); };
	if (!on) return;
	const chips = card.createDiv("mp-nav-geo-chips");
	for (const tp of kmkOrder().slice(0, 4)) {
		const tm = kmkTopic(tp);
		const c = chips.createEl("button", { cls: "mp-nav-geo-chip" + (hub.page.startsWith("mgeo") && g.prefs.page.topic === tp ? " is-on" : ""), attr: { type: "button", title: `Peta ${tp} per provinsi` } });
		c.createSpan({ text: tm?.ic ?? "📊" }); c.createSpan({ text: SHORT[tp] ?? tp });
		c.onclick = () => { hub.navQ = ""; close(); openGeoTopic(hub, tp); };
	}
}

/** Pusat kerja sebagai kisi 2 kolom (ikon + nama pendek) — jauh lebih ringkas dari daftar 2 baris. */
export function navPusatGrid(hub: HubView, host: HTMLElement, close: () => void) {
	const cur = currentPusat(hub);
	const body = navBlock(hub, host, "pusat", "Pusat kerja", PUSAT.length, false, "mp-nav-blk-pz");
	const g = body.createDiv("mp-nav-pzg");
	for (const P of PUSAT) {
		const b = g.createEl("button", { cls: "mp-nav-pz" + (cur === P.id ? " is-active" : ""), attr: { type: "button", title: `${P.t} — ${P.d}` } });
		b.style.setProperty("--c", P.c);
		setIcon(b.createSpan({ cls: "mp-nav-pz-ic", attr: { "aria-hidden": "true" } }), P.icon);
		b.createSpan({ cls: "mp-nav-pz-l", text: P.short });
		const n = pagesOf(P).reduce((a, pg) => a + (parseInt(hub.badge(pg) || "0", 10) || 0), 0);
		if (n) b.createSpan({ cls: "mp-nav-pz-n", text: String(n) });
		b.onclick = () => { openPusat(hub, P.id); close(); };
	}
	const all = body.createEl("button", { cls: "mp-nav-pz-all", attr: { type: "button" } });
	all.createSpan({ text: "Semua alat" }); setIcon(all.createSpan({ attr: { "aria-hidden": "true" } }), "arrow-right");
	all.onclick = () => { openPusat(hub, ""); close(); };
}
