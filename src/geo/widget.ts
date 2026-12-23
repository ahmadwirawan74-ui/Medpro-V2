/**
 * MedPro 5.5 — Widget beranda "Indonesia Health Map": peta Indonesia interaktif langsung di Dashboard utama.
 * Pustaka peta & data batas baru dimuat saat kartu terlihat di layar (lazy), supaya beranda tetap ringan.
 */
import { setIcon } from "obsidian";
import type { MedHubView as HubView } from "../hub-view";
import { dsBtn } from "../ui/ds";
import { BUILTIN_TOPIC, dsAll, geoStore, hasDemo, KIND_LABEL, ref, regionName, SRC } from "./data";
import { kmkDatasets, kmkSources, kmkTopic, srcShort } from "./kemenkes";
import { createGeoMap, type GeoMapCtl } from "./map";
import { setGeoFocus } from "./page";
import { effLevel, indCache, infoRows, kasusDs, openDataManager, resolveSel, selectRow, statChips } from "./ui";
import type { Lvl } from "./types";
import { saatLepas } from "../ui/lepas";

export function geoDashCard(hub: HubView, host: HTMLElement) {
	const g = geoStore(hub.plugin);
	const card = host.createEl("section", { cls: "mp-geo-card", attr: { "aria-labelledby": "mp-geo-card-t" } });
	const head = card.createDiv("mp-geo-card-h");
	const ic = head.createDiv({ cls: "mp-geo-card-ic", attr: { "aria-hidden": "true" } }); setIcon(ic, "map");
	const tw = head.createDiv("mp-geo-card-tw");
	tw.createEl("h2", { cls: "mp-geo-card-t", text: "Indonesia Health Map", attr: { id: "mp-geo-card-t" } });
	const kOn = () => g.prefs.kmk !== false;
	const sub = tw.createDiv({ cls: "mp-geo-card-s", text: kOn() ? `Data resmi Kemenkes — ${new Set(kmkDatasets().map((d) => d.topic)).size} topik kesehatan, 38 provinsi, ${Math.min(...kmkDatasets().map((d) => d.year))}–${Math.max(...kmkDatasets().map((d) => d.year))}.` : "Explore healthcare data across Indonesia." });
	if (kOn()) sub.createSpan({ cls: "mp-geo-chip is-kmk", text: "RESMI" });
	const acts = head.createDiv("mp-geo-card-a");
	let ctl: GeoMapCtl | null = null;
	dsBtn(acts, "", { icon: "maximize-2", size: "sm", variant: "ghost", title: "Layar penuh", on: () => ctl?.expand(true) });
	dsBtn(acts, "Explore Map", { icon: "compass", size: "sm", variant: "primary", title: "Buka halaman GeoHealth", on: () => { setGeoFocus(ctl?.selected ?? ctl?.drill ?? null); hub.navigate("mgeo"); } });

	const chips = card.createDiv({ cls: "mp-geo-tchips", attr: { role: "tablist", "aria-label": "Topik peta" } });
	const filters = card.createDiv("mp-geo-filters");
	const stats = card.createDiv("mp-geo-statw");
	const mapHost = card.createDiv("mp-geo-maphost");
	const foot = card.createDiv("mp-geo-card-f");

	const sel = g.prefs.dash;
	const ind = indCache(g);
	let r = resolveSel(g, sel);
	const getInd = (lvl: Lvl) => ind(r.ind, lvl);
	const save = () => { g.prefs.dash = { ...sel }; hub.plugin.requestSave(); };

	const drawFilters = () => {
		filters.empty();
		r = resolveSel(g, sel);
		const kindOf = (t: string) => dsAll(g).find((d) => d.topic === t)?.kind ?? "penyakit";
		const tItems = [...r.topics.map((t) => ({ v: t, t: `${kmkTopic(t)?.ic ?? "📊"} ${t}`, grp: KIND_LABEL[kindOf(t)] })), { v: BUILTIN_TOPIC, t: "Demografi (penduduk)", grp: "Bawaan" }];
		selectRow(filters, "Penyakit / topik", r.topics.length ? tItems.sort((a, b) => (a.grp === b.grp ? 0 : a.grp === "Sebaran penyakit" ? -1 : b.grp === "Sebaran penyakit" ? 1 : 0)) : [{ v: BUILTIN_TOPIC, t: "Belum ada data penyakit", grp: "" }], r.topic, (v) => pickTopic(v), "Pilih penyakit atau indikator kesehatan");
		drawChips();
		const P = ref().prov;
		selectRow(filters, "Provinsi", [{ v: "", t: "Seluruh Indonesia" }, ...Object.keys(P).sort((a, b) => P[a].n.localeCompare(P[b].n, "id")).map((k) => ({ v: k, t: regionName(k, true) }))], sel.prov ?? "", (v) => { sel.prov = v || undefined; save(); if (v) ctl?.focus(v); else ctl?.reset(); refresh(); });
		selectRow(filters, "Tahun", r.years.map((y) => ({ v: String(y), t: String(y) })), String(r.year ?? ""), (v) => { sel.year = Number(v); sel.ind = undefined; save(); drawFilters(); refresh(); });
		selectRow(filters, "Indikator", r.opts.map((o) => ({ v: o.key, t: o.label, dis: !o.enabled, grp: o.group })), r.ind, (v) => { sel.ind = v; save(); refresh(); }, "Angka absolut (jumlah) ditampilkan sebagai lingkaran; angka per penduduk sebagai warna wilayah");
	};
	const pickTopic = (v: string) => { sel.topic = v; sel.year = undefined; sel.ind = undefined; save(); drawFilters(); refresh(); };
	/** 5.10: chip topik cepat (gulir mendatar) — ganti penyakit sekali ketuk. */
	const drawChips = () => {
		chips.empty();
		if (!r.topics.length) { chips.remove(); return; }
		for (const t of r.topics.slice(0, 24)) {
			const on = r.topic === t;
			const b = chips.createEl("button", { cls: "mp-geo-tchip" + (on ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(on) } });
			b.createSpan({ cls: "mp-geo-tchip-e", text: kmkTopic(t)?.ic ?? "📊" }); b.createSpan({ text: t });
			b.onclick = () => pickTopic(t);
		}
	};
	const drawStats = () => { stats.empty(); const kd = kasusDs(g, r); const lv = effLevel(getInd, ctl?.drill); statChips(stats, g, getInd(lv), ctl?.drill ?? sel.prov, () => openDataManager(hub, onData, "fac"), kd ? ind(`ds:${kd.id}`, lv) : null); };
	const drawFoot = () => {
		foot.empty();
		const src = foot.createDiv("mp-geo-card-src");
		if (kOn()) { const tm = kmkTopic(r.topic); src.createSpan({ text: tm?.src ? `${srcShort(tm.src)} (Kemenkes) · ` : `${kmkSources().map((s) => srcShort(s.name)).join(" & ")} (Kemenkes) · ` }); }
		src.createSpan({ text: `${SRC.kode.split(":")[0]} · batas Kemendagri/BIG (indikatif)` });
		if (hasDemo(g)) src.createSpan({ cls: "mp-geo-chip is-demo", text: "Ada data DEMO" });
		const a = foot.createDiv("mp-geo-card-fa");
		const m = a.createEl("button", { cls: "mp-geo-link", text: "Kelola data" }); m.onclick = () => openDataManager(hub, onData);
	};
	const refresh = () => { r = resolveSel(g, sel); ctl?.refresh(); drawStats(); };
	const onData = () => { drawFilters(); drawFoot(); if (ctl) { ctl.applyLayers(); } refresh(); };

	drawFilters(); drawStats(); drawFoot();

	// peta dimuat saat kartu terlihat (atau setelah 1,2 dtk bila IntersectionObserver tidak tersedia)
	const boot = () => {
		if (ctl || !mapHost.isConnected) return;
		ctl = createGeoMap(mapHost, {
			hub, mode: "widget", popup: true, start: sel.prov ?? null, getInd,
			info: (k) => infoRows(g, k, r, (key, lv) => ind(key, lv), true),
			onDetail: (k) => { setGeoFocus(k); hub.navigate("mgeo"); },
			onDrill: (p) => { sel.prov = p ?? undefined; save(); const s = filters.querySelectorAll("select")[1] as HTMLSelectElement | undefined; if (s) s.value = p ?? ""; drawStats(); ctl?.refresh(); },
			onSelect: () => drawStats(),
		});
		void ctl.ready.then(() => drawStats());
	};
	if (typeof IntersectionObserver !== "undefined") {
		const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); boot(); } }, { rootMargin: "120px" });
		io.observe(mapHost); saatLepas(mapHost, () => io.disconnect());
	} else window.setTimeout(boot, 1200);
}
