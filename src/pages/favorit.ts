/**
 * MedPro 5.2 — Favorit: satu tempat untuk semua yang disimpan pengguna.
 * Sumber data yang sudah ada: penyakit favorit (med.disFav), obat favorit (med.fav), halaman/alat favorit (navData.favPages),
 * serta riwayat terakhir dibuka (med.disRecent, med.recent, navData.recentPages). Tidak ada data baru yang dibuat.
 */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { pageHead } from "../kit";
import { DISEASES } from "../med-dis";
import { SKDI_SYS } from "../med-skdi";
import { sysColor } from "../med-ui";
import { allDrugs, catOf, med, openDrug } from "../medis";
import { openDisease } from "../medis3";
import { lokasiDari } from "../padu/peta";
import { dsBadge, dsEmpty, dsIconBtn, dsSection, dsTabs, dsToast } from "../ui/ds";
import { setIcon } from "obsidian";

type Tab = "semua" | "penyakit" | "obat" | "alat" | "darurat" | "riwayat";
let TAB: Tab = "semua";
let Q = "";

const isEmerg = (pg: Page) => lokasiDari(pg)?.s.id === "gawat" || ["mgadar", "mresus", "migd", "mtriase", "medemerg"].includes(pg);

export function renderFavorit(hub: HubView, el: HTMLElement) {
	const m = med(hub.plugin); m.disFav ??= []; m.disRecent ??= [];
	const D = hub.navData;
	const dz = m.disFav.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is (typeof DISEASES)[number] => !!d);
	const drugs = allDrugs(hub.plugin);
	const dr = m.fav.map((id) => drugs.find((d) => d.id === id)).filter((d): d is (typeof drugs)[number] => !!d);
	const tools = D.favPages.filter((p) => PAGES[p] && !isEmerg(p));
	const emerg = D.favPages.filter((p) => PAGES[p] && isEmerg(p));
	const total = dz.length + dr.length + tools.length + emerg.length;

	const act = pageHead(el, { icon: "star", title: "Favorit", sub: "Semua yang Anda simpan — penyakit, obat, kalkulator & alat, kartu darurat — plus riwayat terakhir dibuka.", color: "#d97706", badge: total ? `${total} tersimpan` : undefined });
	void act;
	// cari di favorit
	const sb = el.createDiv("mp-ds-search mp-fav-search");
	setIcon(sb.createSpan({ cls: "mp-ds-search-ic", attr: { "aria-hidden": "true" } }), "search");
	const inp = sb.createEl("input", { type: "search", attr: { placeholder: "Saring favorit…", "aria-label": "Saring favorit" } });
	inp.value = Q;
	dsTabs(el, [
		{ id: "semua", label: "Semua", icon: "layout-grid", n: total },
		{ id: "penyakit", label: "Penyakit", icon: "stethoscope", n: dz.length },
		{ id: "obat", label: "Obat", icon: "pill", n: dr.length },
		{ id: "alat", label: "Alat & kalkulator", icon: "calculator", n: tools.length },
		{ id: "darurat", label: "Kartu darurat", icon: "siren", n: emerg.length },
		{ id: "riwayat", label: "Terakhir dibuka", icon: "history" },
	], TAB, (id) => { TAB = id as Tab; hub.renderPage(); }, "Kategori favorit");
	const body = el.createDiv("mp-fav-body");
	const match = (s: string) => !Q.trim() || Q.toLowerCase().split(/\s+/).every((w) => s.toLowerCase().includes(w));
	const draw = () => {
		body.empty();
		const show = (t: Tab) => TAB === "semua" || TAB === t;
		let shown = 0;
		const row = (host: HTMLElement, o: { icon: string; color: string; title: string; sub: string; on: () => void; unfav?: () => void; badge?: string }) => {
			const r = host.createDiv({ cls: "mp-fav-row", attr: { role: "listitem" } });
			const b = r.createEl("button", { cls: "mp-fav-open", attr: { type: "button" } });
			b.style.setProperty("--c", o.color);
			const ic = b.createSpan({ cls: "mp-fav-ic", attr: { "aria-hidden": "true" } });
			if (/^[a-z0-9-]+$/.test(o.icon)) setIcon(ic, o.icon); else ic.setText(o.icon);
			const t = b.createSpan("mp-fav-t"); t.createSpan({ cls: "mp-fav-tt", text: o.title }); t.createSpan({ cls: "mp-fav-ts", text: o.sub });
			if (o.badge) dsBadge(b, o.badge, "slate");
			b.onclick = o.on;
			if (o.unfav) dsIconBtn(r, "star-off", "Hapus dari favorit", () => { o.unfav!(); dsToast(hub.contentEl, `"${o.title}" dihapus dari favorit`, { kind: "info" }); hub.renderPage(); }, { size: "sm" });
			shown++;
		};
		const list = (title: string, sub: string, items: ((h: HTMLElement) => void)[], emptyMsg: [string, string, string]) => {
			if (TAB === "semua" && !items.length) return;
			dsSection(body, title, { sub });
			const L = body.createDiv({ cls: "mp-fav-list", attr: { role: "list" } });
			if (!items.length) { dsEmpty(L, emptyMsg[0], emptyMsg[1], emptyMsg[2]); return; }
			for (const f of items) f(L);
		};
		const sysName = (id: string) => SKDI_SYS.find((s) => s.id === id)?.name ?? id;
		if (show("penyakit")) list("Penyakit", "Materi lengkap 14 bab", dz.filter((d) => match(`${d.name} ${d.icd ?? ""}`)).map((d) => (h: HTMLElement) => row(h, { icon: "stethoscope", color: sysColor(d.sys), title: d.name, sub: [sysName(d.sys), d.icd].filter(Boolean).join(" · "), badge: `SKDI ${d.lvl}`, on: () => openDisease(hub, d.id), unfav: () => { m.disFav = m.disFav!.filter((x) => x !== d.id); hub.plugin.requestSave(); } })), ["stethoscope", "Belum ada penyakit favorit", "Buka materi penyakit, lalu ketuk Simpan (bintang) di bagian atas materi."]);
		if (show("obat")) list("Obat", "Dosis, kontraindikasi, kehamilan, interaksi", dr.filter((d) => match(`${d.name} ${d.cls}`)).map((d) => (h: HTMLElement) => row(h, { icon: "pill", color: catOf(d.cat).color, title: d.name, sub: d.cls, on: () => openDrug(hub, d.id), unfav: () => { m.fav = m.fav.filter((x) => x !== d.id); hub.plugin.requestSave(); } })), ["pill", "Belum ada obat favorit", "Buka halaman obat, lalu ketuk bintang untuk menyimpannya."]);
		if (show("alat")) list("Alat & kalkulator", "Menu yang Anda beri bintang", tools.filter((p) => match(`${PAGES[p]!.label} ${PAGES[p]!.desc}`)).map((p) => (h: HTMLElement) => row(h, { icon: PAGES[p]!.icon, color: PAGES[p]!.color, title: PAGES[p]!.label, sub: PAGES[p]!.desc, on: () => hub.navigate(p), unfav: () => hub.toggleFav(p) })), ["calculator", "Belum ada alat favorit", "Ketuk bintang di bilah atas halaman mana pun (mis. Kalkulator klinis) untuk menyimpannya di sini."]);
		if (show("darurat")) list("Kartu darurat", "Gawat darurat, resusitasi, antidot", emerg.filter((p) => match(`${PAGES[p]!.label} ${PAGES[p]!.desc}`)).map((p) => (h: HTMLElement) => row(h, { icon: PAGES[p]!.icon, color: PAGES[p]!.color, title: PAGES[p]!.label, sub: PAGES[p]!.desc, on: () => hub.navigate(p), unfav: () => hub.toggleFav(p) })), ["siren", "Belum ada kartu darurat favorit", "Simpan Pusat Gawat Darurat, Resusitasi, atau Antidot agar bisa dibuka dalam satu ketukan."]);
		if (TAB === "riwayat" || (TAB === "semua" && !Q.trim())) {
			const rd = m.disRecent!.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is (typeof DISEASES)[number] => !!d).slice(0, 8);
			const rr = m.recent.map((id) => drugs.find((d) => d.id === id)).filter((d): d is (typeof drugs)[number] => !!d).slice(0, 8);
			const rp = D.recentPages.filter((p) => PAGES[p]).slice(0, 8);
			const items = [
				...rd.filter((d) => match(d.name)).map((d) => (h: HTMLElement) => row(h, { icon: "stethoscope", color: sysColor(d.sys), title: d.name, sub: `Penyakit · ${sysName(d.sys)}`, on: () => openDisease(hub, d.id) })),
				...rr.filter((d) => match(d.name)).map((d) => (h: HTMLElement) => row(h, { icon: "pill", color: catOf(d.cat).color, title: d.name, sub: `Obat · ${d.cls}`, on: () => openDrug(hub, d.id) })),
				...rp.filter((p) => match(PAGES[p]!.label)).map((p) => (h: HTMLElement) => row(h, { icon: PAGES[p]!.icon, color: PAGES[p]!.color, title: PAGES[p]!.label, sub: "Menu", on: () => hub.navigate(p) })),
			];
			list("Terakhir dibuka", "Penyakit, obat, dan menu terbaru", items, ["history", "Belum ada riwayat", "Materi dan alat yang Anda buka akan muncul di sini."]);
		}
		if (!shown && TAB === "semua") dsEmpty(body, Q.trim() ? "search-x" : "star", Q.trim() ? "Tidak ada yang cocok" : "Belum ada favorit", Q.trim() ? "Coba kata lain." : "Simpan penyakit, obat, atau alat dengan ikon bintang agar muncul di sini — juga di beranda dan menu samping.", Q.trim() ? undefined : { label: "Jelajahi penyakit", icon: "stethoscope", on: () => hub.navigate("medpenyakit") });
	};
	inp.oninput = () => { Q = inp.value; draw(); };
	draw();
}
