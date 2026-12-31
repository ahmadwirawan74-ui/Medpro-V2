/**
 * MedPro 5.10 — menu samping: ikon berwarna, "Terakhir dibuka", dan kartu Peta kesehatan (data Kemenkes).
 * Sejak 10.1 isinya tujuh kelompok dari peta navigasi (src/padu/peta.ts); 11 menu Belajar, 9 menu Klinik, dan 12 pusat kerja melebur ke sana.
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { PAGES } from "../hub-view";
import { bukaButir, namaButir } from "../padu/buka";
import { ALIAS, KELOMPOK } from "../padu/peta";
import { isHidden } from "../nav-profile";
import { currentPusat, openPusat } from "../pusat";
import { openGeoTopic } from "../geo/epi-card";
import { geoStore } from "../geo/data";
import { kmkOrder, kmkTopic } from "../geo/kemenkes";
import { navLabel } from "./shell";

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

/**
 * 10.1: tujuh kelompok utama. Nama kelompok membuka halamannya, panah membuka isinya di tempat.
 * Hanya satu kelompok yang terbuka supaya menu tetap pendek; kelompok halaman yang sedang dibuka selalu yang terbuka lebih dulu.
 */
export function navKelompok(hub: HubView, host: HTMLElement, rail: boolean, close: () => void) {
	const D = hub.navData as HubView["navData"] & { navKel?: string }, kini = hub.page === "med" ? "beranda" : currentPusat(hub), buka = D.navKel ?? kini;
	const g = host.createDiv({ cls: "mp-nav-grp mp-nav-kls", attr: { role: "list" } });
	for (const k of KELOMPOK) {
		const satu = k.id === "beranda", on = !rail && !satu && buka === k.id, w = g.createDiv({ cls: "mp-nav-kl" + (on ? " is-buka" : "") + (kini === k.id ? " is-kini" : ""), attr: { role: "listitem" } }); w.style.setProperty("--c", k.c);
		const aktif = satu ? hub.page === "med" : hub.page === "mpusat" && kini === k.id, b = w.createEl("button", { cls: "mp-nav-item mp-nav-kb" + (aktif ? " is-active" : ""), attr: { type: "button", "data-kel": k.id, ...(aktif ? { "aria-current": "page" } : {}), ...(rail ? { "aria-label": k.t, "data-tooltip-position": "right" } : { title: k.d }) } });
		setIcon(b.createSpan({ cls: "mp-nav-ic", attr: { "aria-hidden": "true" } }), k.ic); b.createSpan({ cls: "mp-nav-label", text: k.t });
		const n = satu || on ? 0 : [...new Set(k.inti.map((x) => x.p))].filter((p) => p !== "medcppt").reduce((a, p) => a + (parseInt(hub.badge(p) || "0", 10) || 0), 0); if (n) b.createSpan({ cls: "mp-nav-count", text: String(n) });
		b.onclick = () => { hub.navQ = ""; if (satu) hub.navigate("med"); else { D.navKel = k.id; openPusat(hub, k.id); } close(); };
		if (rail || satu) continue;
		const c = w.createEl("button", { cls: "mp-nav-kc", attr: { type: "button", "aria-expanded": String(on), "aria-label": on ? `Tutup isi ${k.t}` : `Lihat isi ${k.t}`, title: on ? "Tutup isinya" : "Lihat isinya" } }); setIcon(c, "chevron-down"); c.onclick = (e) => { e.stopPropagation(); D.navKel = on ? "" : k.id; hub.plugin.requestSave(); hub.refreshNav(); };
		if (!on) continue; const isi = w.createDiv({ cls: "mp-nav-ki", attr: { role: "list" } }); let ada: boolean = false;
		for (const x of k.inti) { if (!PAGES[x.p] || (isHidden(hub, x.p) && hub.page !== x.p)) continue; const m = PAGES[x.p]!, ya: boolean = !ada && (hub.page === x.p || (ALIAS[x.p]?.ke === hub.page && !k.inti.some((y) => y.p === hub.page))); ada ||= ya; const i = isi.createEl("button", { cls: "mp-nav-item" + (ya ? " is-active" : ""), attr: { type: "button", role: "listitem", title: m.desc, ...(x.ke ? {} : { "data-page": x.p }), ...(ya ? { "aria-current": "page" } : {}) } }); i.style.setProperty("--c", m.color); setIcon(i.createSpan({ cls: "mp-nav-ic", attr: { "aria-hidden": "true" } }), x.ic ?? m.icon); i.createSpan({ cls: "mp-nav-label", text: namaButir(x) }); const bd = hub.badge(x.p); if (bd) i.createSpan({ cls: "mp-nav-count", text: bd }); i.onclick = (e) => { hub.navQ = ""; if ((e.ctrlKey || e.metaKey) && !x.ke) hub.newTab(x.p); else bukaButir(hub, x); close(); }; i.onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); hub.newTab(x.p); } }; }
		const all = isi.createEl("button", { cls: "mp-nav-ks", attr: { type: "button" } }); all.createSpan({ text: `Semua di ${k.t}` }); setIcon(all.createSpan({ attr: { "aria-hidden": "true" } }), "arrow-right"); all.onclick = () => { openPusat(hub, k.id); close(); };
		if (k.id === "referensi") { try { navGeoCard(hub, isi, close); } catch (e) { console.error(e); } }
	}
}
