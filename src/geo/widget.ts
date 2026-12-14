/**
 * MedPro 5.5 — Widget beranda "Indonesia Health Map": peta Indonesia interaktif langsung di Dashboard utama.
 * Pustaka peta & data batas baru dimuat saat kartu terlihat di layar (lazy), supaya beranda tetap ringan.
 */
import { setIcon } from "obsidian";
import type { MedHubView as HubView } from "../hub-view";
import { dsBtn } from "../ui/ds";
import { BUILTIN_TOPIC, geoStore, hasDemo, ref, regionName, SRC } from "./data";
import { createGeoMap, type GeoMapCtl } from "./map";
import { setGeoFocus } from "./page";
import { indCache, infoRows, kasusDs, openDataManager, resolveSel, selectRow, statChips } from "./ui";
import type { Lvl } from "./types";

export function geoDashCard(hub: HubView, host: HTMLElement) {
	const g = geoStore(hub.plugin);
	const card = host.createEl("section", { cls: "mp-geo-card", attr: { "aria-labelledby": "mp-geo-card-t" } });
	const head = card.createDiv("mp-geo-card-h");
	const ic = head.createDiv({ cls: "mp-geo-card-ic", attr: { "aria-hidden": "true" } }); setIcon(ic, "map");
	const tw = head.createDiv("mp-geo-card-tw");
	tw.createEl("h2", { cls: "mp-geo-card-t", text: "Indonesia Health Map", attr: { id: "mp-geo-card-t" } });
	tw.createDiv({ cls: "mp-geo-card-s", text: "Explore healthcare data across Indonesia." });
	const acts = head.createDiv("mp-geo-card-a");
	let ctl: GeoMapCtl | null = null;
	dsBtn(acts, "", { icon: "maximize-2", size: "sm", variant: "ghost", title: "Layar penuh", on: () => ctl?.expand(true) });
	dsBtn(acts, "Explore Map", { icon: "compass", size: "sm", variant: "primary", title: "Buka halaman GeoHealth", on: () => { setGeoFocus(ctl?.selected ?? ctl?.drill ?? null); hub.navigate("mgeo"); } });

	const filters = card.createDiv("mp-geo-filters");
	const stats = card.createDiv("mp-geo-statw");
	const mapHost = card.createDiv("mp-geo-maphost");
	const foot = card.createDiv("mp-geo-card-f");

	const sel = g.prefs.dash;
	const ind = indCache(g);
	let r = resolveSel(g, sel);
	const level = (): Lvl => (ctl?.drill ? "kab" : "prov");
	const getInd = (lvl: Lvl) => ind(r.ind, lvl);
	const save = () => { g.prefs.dash = { ...sel }; hub.plugin.requestSave(); };

	const drawFilters = () => {
		filters.empty();
		r = resolveSel(g, sel);
		const tItems = [...r.topics.map((t) => ({ v: t, t, grp: "Penyakit & indikator" })), { v: BUILTIN_TOPIC, t: "Demografi (tanpa penyakit)", grp: "Bawaan" }];
		selectRow(filters, "Penyakit", r.topics.length ? tItems : [{ v: BUILTIN_TOPIC, t: "Belum ada data penyakit", grp: "" }], r.topic, (v) => { sel.topic = v; sel.ind = undefined; save(); drawFilters(); refresh(); }, "Pilih penyakit/topik dari data yang diimpor");
		const P = ref().prov;
		selectRow(filters, "Provinsi", [{ v: "", t: "Seluruh Indonesia" }, ...Object.keys(P).sort((a, b) => P[a].n.localeCompare(P[b].n, "id")).map((k) => ({ v: k, t: regionName(k, true) }))], sel.prov ?? "", (v) => { sel.prov = v || undefined; save(); if (v) ctl?.focus(v); else ctl?.reset(); refresh(); });
		selectRow(filters, "Tahun", r.years.map((y) => ({ v: String(y), t: String(y) })), String(r.year ?? ""), (v) => { sel.year = Number(v); sel.ind = undefined; save(); drawFilters(); refresh(); });
		selectRow(filters, "Indikator", r.opts.map((o) => ({ v: o.key, t: o.label, dis: !o.enabled, grp: o.group })), r.ind, (v) => { sel.ind = v; save(); refresh(); }, "Angka absolut (jumlah) ditampilkan sebagai lingkaran; angka per penduduk sebagai warna wilayah");
	};
	const drawStats = () => { stats.empty(); const kd = kasusDs(g, r); statChips(stats, g, getInd(level()), ctl?.drill ?? sel.prov, () => openDataManager(hub, onData, "fac"), kd ? ind(`ds:${kd.id}`, level()) : null); };
	const drawFoot = () => {
		foot.empty();
		const src = foot.createDiv("mp-geo-card-src");
		src.createSpan({ text: `${SRC.kode.split(":")[0]} · luas BIG 2024 · batas Kemendagri/BIG (indikatif)` });
		if (hasDemo(g)) src.createSpan({ cls: "mp-geo-chip is-demo", text: "Ada data DEMO" });
		const a = foot.createDiv("mp-geo-card-fa");
		const m = a.createEl("button", { cls: "mp-geo-link", text: g.datasets.length ? "Kelola data" : "Impor data / contoh DEMO" }); m.onclick = () => openDataManager(hub, onData, g.datasets.length ? undefined : "ind");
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
		io.observe(mapHost);
	} else window.setTimeout(boot, 1200);
}
