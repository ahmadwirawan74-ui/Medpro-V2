/**
 * MedPro 5.5 — GeoHealth: pengendali peta MapLibre (dipakai widget beranda & halaman GeoHealth).
 *
 * • Peta hanya Indonesia: dibuka berpusat di Indonesia, navigasi dibatasi (maxBounds), zoom minimum = seluruh Indonesia.
 * • Drill-down: Indonesia → provinsi (klik) → kab/kota (klik). Kecamatan/desa belum tersedia (tidak ada data batas).
 * • Lapisan dimuat seperlunya: provinsi resolusi rendah dulu; kab/kota resolusi tinggi baru dimuat saat drill-down.
 * • Angka absolut (jumlah kasus) → lingkaran proporsional; angka ternormalisasi → warna wilayah (koroplet).
 * • Tanpa WebGL → peta SVG sederhana (koroplet provinsi) agar fitur tetap bisa dipakai.
 */
import { setIcon } from "obsidian";
import type { MedHubView as HubView } from "../hub-view";
import { allFacilities, classify, classOf, FAC_COLOR, FAC_LABEL, fmt, geoStore, hiData, IDN_BOUNDS, IDN_MAX, kabAt, kabsOf, provLo, ref, region, regionName, SEQ, SRC, type Classes, type FC, type Ind } from "./data";
import { loadMapLibre, reducedMotion, trackMap, webglOk } from "./lib";
import type { Bounds, Lvl, MLEvent, MLib, MLMap, MLMarker, MLPopup } from "./types";

export interface GeoMapOpts {
	hub: HubView;
	mode: "widget" | "page";
	/** Indikator aktif untuk level tertentu (null = tanpa indikator). */
	getInd: (lvl: Lvl) => Ind | null;
	/** Baris info untuk popup/panel sebuah wilayah. */
	info?: (kode: string) => [string, string][];
	/** Wilayah dipilih (klik). */
	onSelect?: (kode: string | null) => void;
	/** Tombol "Lihat Detail Wilayah". */
	onDetail?: (kode: string) => void;
	/** Provinsi drill-down berubah (dari klik peta). */
	onDrill?: (prov: string | null) => void;
	/** Popup bawaan saat wilayah diklik (widget: ya; halaman: panel samping). */
	popup?: boolean;
	/** Wilayah awal. */
	start?: string | null;
}
export interface GeoMapCtl {
	ready: Promise<boolean>;
	refresh(): void;
	focus(kode: string | null, animate?: boolean): void;
	reset(): void;
	resetView(): void;
	applyLayers(): void;
	expand(on?: boolean): void;
	destroy(): void;
	readonly drill: string | null;
	readonly selected: string | null;
	readonly map: MLMap | null;
}

/** Legenda ringkas/terbuka diingat per jenis peta selama sesi. */
const LEGEND_OPEN: Record<"widget" | "page", boolean> = { widget: false, page: false };
const LOCALE: Record<string, string> = {
	"CooperativeGesturesHandler.WindowsHelpText": "Tekan Ctrl sambil menggulir untuk memperbesar peta",
	"CooperativeGesturesHandler.MacHelpText": "Tekan ⌘ sambil menggulir untuk memperbesar peta",
	"CooperativeGesturesHandler.MobileHelpText": "Gunakan dua jari untuk menggeser peta",
	"NavigationControl.ZoomIn": "Perbesar", "NavigationControl.ZoomOut": "Perkecil", "NavigationControl.ResetBearing": "Arah utara",
	"Popup.Close": "Tutup", "AttributionControl.ToggleAttribution": "Atribusi peta", "AttributionControl.MapFeedback": "Masukan peta",
	"ScaleControl.Kilometers": "km", "ScaleControl.Meters": "m",
};
const OFM = "https://tiles.openfreemap.org/styles/positron";

function palette(host: HTMLElement) {
	const bg = getComputedStyle(host).getPropertyValue("--ds-bg").trim();
	const m = bg.match(/\d+/g)?.map(Number); let dark = document.body.hasClass("theme-dark");
	if (m && m.length >= 3) dark = 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2] < 128;
	else if (/^#([0-9a-f]{6})$/i.test(bg)) { const n = parseInt(bg.slice(1), 16); dark = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 128; }
	return dark
		? { dark, ocean: "#0b1626", land: "#1c2a3f", nodata: "#24344d", line: "#5b6f8c", lineSoft: "#3d4f6a", sel: "#38bdf8", sup: "#475569", text: "#e2e8f0", bubble: "#f87171" }
		: { dark, ocean: "#e6f0fb", land: "#f8fafc", nodata: "#e9eef5", line: "#94a3b8", lineSoft: "#cbd5e1", sel: "#0b3b8f", sup: "#cbd5e1", text: "#0f172a", bubble: "#dc2626" };
}
type Pal = ReturnType<typeof palette>;

/** Lingkaran (poligon) berjari-jari km — untuk area jangkauan fasilitas. */
function circle(lon: number, lat: number, km: number, n = 40): number[][] {
	const out: number[][] = []; const dy = km / 110.574; const dx = km / (111.32 * Math.cos((lat * Math.PI) / 180));
	for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI; out.push([lon + dx * Math.cos(a), lat + dy * Math.sin(a)]); }
	return out;
}
const bboxOf = (kode: string): Bounds | null => { const b = region(kode)?.b; return b ? [[b[0], b[1]], [b[2], b[3]]] : null; };

export function createGeoMap(host: HTMLElement, o: GeoMapOpts): GeoMapCtl {
	const g = geoStore(o.hub.plugin);
	const wrap = host.createDiv({ cls: `mp-geo-map is-${o.mode}` });
	const canvas = wrap.createDiv({ cls: "mp-geo-canvas", attr: { role: "region", "aria-label": "Peta Indonesia interaktif" } });
	const legend = wrap.createDiv({ cls: "mp-geo-legend", attr: { "aria-live": "polite" } });
	const tip = wrap.createDiv({ cls: "mp-geo-tip", attr: { "aria-hidden": "true" } });
	const ctrl = wrap.createDiv({ cls: "mp-geo-ctrl", attr: { role: "toolbar", "aria-label": "Kontrol peta" } });
	const crumbs = wrap.createDiv({ cls: "mp-geo-crumbs" });
	const demoBadge = wrap.createDiv({ cls: "mp-geo-demo", text: "DEMO · data simulasi" });
	const load = wrap.createDiv({ cls: "mp-geo-load", attr: { role: "status" } });
	load.createDiv("mp-geo-spin"); load.createDiv({ cls: "mp-geo-load-t", text: "Memuat peta Indonesia…" });
	const attrib = wrap.createDiv({ cls: "mp-geo-attr" });

	let ml: MLib | null = null; let map: MLMap | null = null; let untrack: (() => void) | null = null;
	let drill: string | null = null; let selected: string | null = o.start ?? null;
	let popup: MLPopup | null = null; let labels: MLMarker[] = []; let clusterMarks = new Map<string, MLMarker>(); let locMark: MLMarker | null = null;
	let kabOn = false; let destroyed = false; let pal: Pal = palette(host); let cls: Partial<Record<Lvl, Classes>> = {};
	let svgMode = false;
	let overlay: HTMLElement | null = null; let home: { parent: HTMLElement; next: Node | null } | null = null;
	const escKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); ctl.expand(false); } };
	const motion = () => (reducedMotion(host) ? 0 : 650);

	// ---------------------------------------------------------------- kontrol
	const btn = (icon: string, label: string, on: () => void, cl = "") => { const b = ctrl.createEl("button", { cls: `mp-geo-cbtn ${cl}`, attr: { type: "button", "aria-label": label, title: label } }); setIcon(b, icon); b.onclick = (e) => { e.stopPropagation(); on(); }; return b; };
	btn("plus", "Perbesar", () => map?.zoomIn({ duration: motion() / 2 }));
	btn("minus", "Perkecil", () => map?.zoomOut({ duration: motion() / 2 }));
	btn("scan", "Atur ulang tampilan (reset view)", () => ctl.resetView());
	const homeB = btn("house", "Kembali ke Indonesia", () => ctl.reset(), "is-home");
	const maxB = btn("maximize-2", "Layar penuh", () => ctl.expand());
	if (o.mode === "page" || "geolocation" in navigator) btn("locate-fixed", "Lokasi saya (perlu izin)", () => locate());

	// ---------------------------------------------------------------- keadaan memuat/galat
	const fail = (msg: string) => {
		load.addClass("is-err"); load.empty();
		setIcon(load.createDiv("mp-geo-err-ic"), "map-pinned");
		load.createDiv({ cls: "mp-geo-load-t", text: "Peta belum bisa ditampilkan" });
		load.createDiv({ cls: "mp-geo-load-s", text: msg });
		const a = load.createDiv("mp-geo-load-a");
		const r = a.createEl("button", { cls: "mp-ds-btn is-sm is-soft", text: "Coba lagi" }); r.onclick = () => { load.removeClass("is-err"); load.empty(); load.createDiv("mp-geo-spin"); load.createDiv({ cls: "mp-geo-load-t", text: "Memuat peta Indonesia…" }); void start(); };
		const s = a.createEl("button", { cls: "mp-ds-btn is-sm is-ghost", text: "Peta sederhana" }); s.onclick = () => svgFallback("Mode peta sederhana (tanpa WebGL).");
	};

	// ---------------------------------------------------------------- gaya peta
	function baseStyle(): Record<string, unknown> | string {
		if (g.prefs.basemap === "ofm") return OFM;
		return { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": pal.ocean } }] };
	}
	const fillColor = (abs: boolean): unknown => abs ? pal.land : ["match", ["coalesce", ["feature-state", "c"], -1], 0, SEQ[0], 1, SEQ[1], 2, SEQ[2], 3, SEQ[3], 4, SEQ[4], -2, pal.sup, pal.nodata];
	const online = () => g.prefs.basemap === "ofm";

	function addLayers() {
		if (!map) return;
		const op = online() ? 0.72 : 1;
		map.addSource("prov", { type: "geojson", data: provLo(), promoteId: "kode", tolerance: 0.45 });
		map.addLayer({ id: "prov-fill", type: "fill", source: "prov", paint: { "fill-color": fillColor(false), "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], Math.min(1, op + 0.12), op] } });
		map.addLayer({ id: "prov-line", type: "line", source: "prov", paint: { "line-color": ["case", ["boolean", ["feature-state", "hover"], false], pal.sel, pal.line], "line-width": ["interpolate", ["linear"], ["zoom"], 3, ["case", ["boolean", ["feature-state", "hover"], false], 1.8, 0.55], 8, ["case", ["boolean", ["feature-state", "hover"], false], 2.6, 1.3]] } });
		map.addSource("pts", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
		map.addLayer({ id: "heat", type: "heatmap", source: "pts", layout: { visibility: "none" }, paint: { "heatmap-weight": ["get", "w"], "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 3, 18, 8, 46], "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 3, 0.9, 8, 1.6], "heatmap-opacity": 0.8, "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(219,234,254,0)", 0.2, "#93c5fd", 0.45, "#3b82f6", 0.7, "#1d4ed8", 1, "#1e3a8a"] } });
		map.addLayer({ id: "bubbles", type: "circle", source: "pts", layout: { visibility: "none" }, paint: { "circle-color": pal.bubble, "circle-opacity": 0.5, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1, "circle-radius": ["get", "r"] } });
		map.addLayer({ id: "prov-sel", type: "line", source: "prov", filter: ["==", ["get", "kode"], ""], paint: { "line-color": pal.sel, "line-width": 2.6 } });
		// fasilitas (dimuat saat lapisan dinyalakan)
		map.addSource("cov", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
		map.addLayer({ id: "cov-fill", type: "fill", source: "cov", layout: { visibility: "none" }, paint: { "fill-color": ["match", ["get", "t"], "rs", "#0ea5e9", "#14b8a6"], "fill-opacity": 0.16 } });
		map.addSource("fac", { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterRadius: 42, clusterMaxZoom: 9 });
		map.addLayer({ id: "fac-cluster", type: "circle", source: "fac", filter: ["has", "point_count"], layout: { visibility: "none" }, paint: { "circle-color": "#2563eb", "circle-opacity": 0.85, "circle-stroke-color": "#ffffff", "circle-stroke-width": 2, "circle-radius": ["step", ["get", "point_count"], 13, 20, 17, 100, 22, 500, 28] } });
		map.addLayer({ id: "fac-point", type: "circle", source: "fac", filter: ["!", ["has", "point_count"]], layout: { visibility: "none" }, paint: { "circle-color": ["match", ["get", "t"], "apotek", FAC_COLOR.apotek, "rs", FAC_COLOR.rs, "klinik", FAC_COLOR.klinik, "lab", FAC_COLOR.lab, "lain", FAC_COLOR.lain, FAC_COLOR.puskesmas], "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 3.5, 10, 7], "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.4 } });
	}

	function ensureKab() {
		if (kabOn || !map) return;
		const hi = hiData();
		const op = online() ? 0.78 : 1;
		map.addSource("kab", { type: "geojson", data: hi.kab, promoteId: "kode", tolerance: 0.4 });
		map.addSource("provhi", { type: "geojson", data: hi.prov, promoteId: "kode", tolerance: 0.4 });
		map.addLayer({ id: "kab-fill", type: "fill", source: "kab", filter: ["==", ["get", "prov"], ""], paint: { "fill-color": fillColor(false), "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], Math.min(1, op + 0.12), op] } }, "heat");
		map.addLayer({ id: "kab-line", type: "line", source: "kab", filter: ["==", ["get", "prov"], ""], paint: { "line-color": ["case", ["boolean", ["feature-state", "hover"], false], pal.sel, pal.line], "line-width": ["case", ["boolean", ["feature-state", "hover"], false], 2.2, 0.8] } }, "heat");
		map.addLayer({ id: "lim-line", type: "line", source: "kab", filter: ["in", ["get", "kode"], ["literal", []]], layout: { visibility: "none" }, paint: { "line-color": "#dc2626", "line-width": 1.6, "line-dasharray": [2, 1.5] } }, "heat");
		map.addLayer({ id: "provhi-line", type: "line", source: "provhi", filter: ["==", ["get", "kode"], ""], paint: { "line-color": pal.sel, "line-width": 2.4 } });
		map.addLayer({ id: "kab-sel", type: "line", source: "kab", filter: ["==", ["get", "kode"], ""], paint: { "line-color": pal.sel, "line-width": 3 } });
		kabOn = true;
		bindHover("kab-fill", "kab");
		map.on("click", "kab-fill", (e) => { const k = e.features?.[0]?.properties.kode as string | undefined; if (k) clickRegion(k, e); });
	}

	// ---------------------------------------------------------------- nilai indikator
	function applyValues() {
		if (!map) { if (svgMode) svgPaint(); return; }
		const levels: Lvl[] = kabOn ? ["prov", "kab"] : ["prov"];
		const viz = o.mode === "page" ? g.prefs.viz : "choropleth";
		let indActive: Ind | null = null;
		for (const lv of levels) {
			const src = lv;
			map.removeFeatureState({ source: src });
			const ind = o.getInd(lv); cls[lv] = undefined;
			const fillId = lv === "prov" ? "prov-fill" : "kab-fill";
			const abs = !!ind?.abs || viz === "heatmap";
			map.setPaintProperty(fillId, "fill-color", fillColor(abs));
			if (!ind) continue;
			if ((lv === "kab") === !!drill) indActive = ind;
			if (!ind.abs) {
				const c = classify([...ind.values.values()], 5, ind.brk, ind.brkL); cls[lv] = c;
				for (const [k, v] of ind.values) map.setFeatureState({ source: src, id: k }, { c: classOf(c, v), v });
			}
			for (const k of ind.suppressed) map.setFeatureState({ source: src, id: k }, { c: -2 });
		}
		// titik (lingkaran proporsional / heatmap)
		const lv: Lvl = drill && kabOn ? "kab" : "prov";
		const ind = o.getInd(lv);
		const feats: unknown[] = [];
		if (ind) {
			const R = ref()[lv]; let max = 0;
			for (const [k, v] of ind.values) if ((!drill || lv === "prov" || k.startsWith(drill + ".")) && v > max) max = v;
			const maxR = o.mode === "widget" ? (lv === "kab" ? 18 : 22) : lv === "kab" ? 24 : 30;
			for (const [k, v] of ind.values) {
				if (lv === "kab" && drill && !k.startsWith(drill + ".")) continue;
				const c = R[k]?.c; if (!c || !(v > 0) || !max) continue;
				feats.push({ type: "Feature", properties: { kode: k, v, w: v / max, r: Math.max(3, Math.sqrt(v / max) * maxR) }, geometry: { type: "Point", coordinates: c } });
			}
		}
		map.getSource("pts")?.setData({ type: "FeatureCollection", features: feats });
		map.setLayoutProperty("bubbles", "visibility", ind?.abs && viz !== "heatmap" ? "visible" : "none");
		map.setLayoutProperty("heat", "visibility", ind && viz === "heatmap" ? "visible" : "none");
		drillFill();
		renderLegend(indActive ?? o.getInd(drill ? "kab" : "prov") ?? o.getInd("prov"));
		demoBadge.toggleClass("is-on", !!(indActive?.demo || o.getInd("prov")?.demo) || (g.prefs.layers.fac && g.facsets.some((s) => s.demo)));
		updateLimited();
	}

	// ---------------------------------------------------------------- legenda
	function renderLegend(ind: Ind | null) {
		legend.empty();
		const open = LEGEND_OPEN[o.mode];
		legend.toggleClass("is-open", open);
		const head = legend.createEl("button", { cls: "mp-geo-lg-h", attr: { type: "button", "aria-expanded": String(open), title: open ? "Ringkas legenda" : "Rincian legenda" } });
		const ht = head.createSpan({ cls: "mp-geo-lg-ht", text: ind ? ind.short : "Batas administrasi" });
		if (ind?.demo) head.createSpan({ cls: "mp-geo-chip is-demo", text: "DEMO" });
		setIcon(head.createSpan({ cls: "mp-geo-lg-chev", attr: { "aria-hidden": "true" } }), open ? "chevron-down" : "chevron-up");
		head.onclick = () => { LEGEND_OPEN[o.mode] = !LEGEND_OPEN[o.mode]; renderLegend(ind); window.setTimeout(() => { if (!userMoved) fitCurrent(motion() / 2); }, 0); };
		void ht;
		const more = (): HTMLElement => legend.querySelector<HTMLElement>(":scope > .mp-geo-lg-more") ?? legend.createDiv("mp-geo-lg-more");
		if (!ind) { legend.createDiv({ cls: "mp-geo-lg-s", text: "Pilih indikator untuk mewarnai wilayah." }); }
		else {
			legend.createDiv({ cls: "mp-geo-lg-s", text: `${ind.unit} · ${ind.period ?? ind.year}${drill && ind.level === "prov" ? " · tingkat provinsi" : ""}` });
			const viz = o.mode === "page" ? g.prefs.viz : "choropleth";
			if (viz === "heatmap") {
				const bar = legend.createDiv("mp-geo-lg-heat"); bar.createSpan({ text: "rendah" }); bar.createDiv("mp-geo-lg-grad"); bar.createSpan({ text: "tinggi" });
				if (open) more().createDiv({ cls: "mp-geo-lg-note", text: "Heatmap dari titik pusat wilayah, dibobot nilai indikator — gambaran sebaran, bukan lokasi kejadian." });
			} else if (ind.abs) {
				const vals = [...ind.values.entries()].filter(([k]) => !drill || ind.level === "prov" || k.startsWith(drill + ".")).map(([, v]) => v);
				const max = Math.max(0, ...vals);
				const row = legend.createDiv("mp-geo-lg-bub");
				for (const f of [1, 0.25, 0.04]) { const it = row.createDiv("mp-geo-lg-bi"); const d = Math.max(6, Math.sqrt(f) * 30); const c = it.createDiv("mp-geo-lg-bc"); c.style.width = c.style.height = `${d}px`; it.createSpan({ text: fmt(max * f) }); }
				legend.createDiv({ cls: "mp-geo-lg-note", text: "Jumlah absolut per wilayah — bukan ukuran risiko." });
				if (open) more().createDiv({ cls: "mp-geo-lg-note", text: "Lingkaran merah = kasus agregat per wilayah (bukan lokasi pasien). Untuk membandingkan risiko antarwilayah gunakan angka per 100.000 penduduk." });
			} else {
				const c = cls[drill && kabOn && ind.level === "kab" ? "kab" : "prov"] ?? classify([...ind.values.values()], 5, ind.brk, ind.brkL);
				const bar = legend.createDiv("mp-geo-lg-bar");
				c.colors.forEach((col, i) => { const sw = bar.createSpan({ cls: "mp-geo-lg-seg", attr: { title: c.labels[i] } }); sw.style.background = col; });
				const vals = [...ind.values.values()];
				const ends = legend.createDiv("mp-geo-lg-ends"); ends.createSpan({ text: fmt(Math.min(...vals)) }); ends.createSpan({ text: fmt(Math.max(...vals)) });
				if (open) { const list = more().createDiv("mp-geo-lg-cls"); c.labels.forEach((lab, i) => { const r = list.createDiv("mp-geo-lg-r"); r.createSpan("mp-geo-sw").style.background = c.colors[i]; r.createSpan({ text: lab }); }); more().createDiv({ cls: "mp-geo-lg-note", text: ind.brk ? "Kelas memakai ambang epidemiologis baku (bukan kuantil)." : "Kelas kuantil: tiap warna berisi jumlah wilayah yang kira-kira sama. Warna menyatakan besar nilai, bukan tingkat risiko." }); }
			}
			const lvNow: Lvl = drill && kabOn && ind.level === "kab" ? "kab" : "prov";
			const scopeN = lvNow === "kab" && drill ? kabsOf(drill).length : Object.keys(ref().prov).length;
			const haveN = [...ind.values.keys(), ...ind.suppressed].filter((k) => lvNow === "prov" ? k.length === 2 : drill ? k.startsWith(drill + ".") : true).length;
			const extra = legend.createDiv("mp-geo-lg-x");
			if ((!ind.abs || viz === "heatmap") && haveN < scopeN) { const r = extra.createDiv("mp-geo-lg-r"); r.createSpan("mp-geo-sw").style.background = pal.nodata; r.createSpan({ text: "Tidak ada data" }); }
			if (ind.suppressed.size) { const r = extra.createDiv("mp-geo-lg-r"); r.createSpan("mp-geo-sw").style.background = pal.sup; r.createSpan({ text: `Disamarkan (<${g.prefs.suppress})` }); }
			if (!extra.childElementCount) extra.remove();
			if (open) more().createDiv({ cls: "mp-geo-lg-src", text: `Sumber: ${ind.source}` });
		}
		if (g.prefs.layers.fac && allFacilities(g).length) {
			const f = legend.createDiv("mp-geo-lg-fac is-inline");
			const SHORT: Record<string, string> = { rs: "RS", puskesmas: "Puskesmas", klinik: "Klinik", apotek: "Apotek", lab: "Lab" };
			for (const t of ["rs", "puskesmas", "klinik", "apotek", "lab"] as const) { if (!g.prefs.facTypes[t]) continue; const r = f.createDiv("mp-geo-lg-r"); const d = r.createSpan("mp-geo-dot"); d.style.background = FAC_COLOR[t]; r.createSpan({ text: open ? FAC_LABEL[t] : SHORT[t] }); }
		}
		if (g.prefs.layers.limited && kabOn && drill) { const r = legend.createDiv("mp-geo-lg-r"); r.createSpan("mp-geo-sw is-dash"); r.createSpan({ text: "Kab/kota tanpa fasilitas (data impor)" }); }
	}

	/** Batas navigasi menyesuaikan bentuk layar: di layar tegak (HP) rentang lintang harus cukup lebar agar
	 *  seluruh Indonesia (Sabang–Merauke) muat; di layar lebar tetap rapat di sekitar Indonesia. */
	function navBounds(): Bounds {
		const w = canvas.clientWidth || 400, h = canvas.clientHeight || 300;
		const lonSpan = IDN_BOUNDS[1][0] - IDN_BOUNDS[0][0] + 6;
		const needLat = (h / w) * lonSpan * 1.25;
		const half = Math.max((IDN_MAX[1][1] - IDN_MAX[0][1]) / 2, needLat / 2);
		const c = (IDN_BOUNDS[0][1] + IDN_BOUNDS[1][1]) / 2;
		return [[IDN_MAX[0][0], Math.max(-70, c - half)], [IDN_MAX[1][0], Math.min(70, c + half)]];
	}
	// ---------------------------------------------------------------- kamera: ruang untuk legenda & kontrol, pas ulang saat ukuran berubah
	let userMoved = false;
	function camPad() {
		const h = canvas.clientHeight || 300, w = canvas.clientWidth || 400;
		const lh = legend.offsetHeight || 0; const lw = legend.offsetWidth || 0;
		// legenda di kiri bawah: beri ruang bawah bila peta cukup tinggi, selain itu ruang kiri
		const bottom = lw > w * 0.45 ? Math.min(lh + 10, h * 0.4) : Math.min(lh * 0.55 + 10, h * 0.3);
		return { top: drill ? 42 : o.mode === "page" ? 36 : 10, bottom, left: 10, right: 52 };
	}
	function fitCurrent(duration = 0) {
		if (!map) return;
		const target = selected && selected.length > 2 ? selected : drill;
		const b = target ? bboxOf(target) : null;
		try { map.fitBounds(b ?? IDN_BOUNDS, { padding: camPad(), duration, maxZoom: target && target.length > 2 ? 9.5 : 8 }); } catch { /* ukuran 0 */ }
		userMoved = false;
	}

	// ---------------------------------------------------------------- hover & klik
	function valueText(kode: string): string {
		const ind = o.getInd(kode.length > 2 ? "kab" : "prov"); if (!ind) return "";
		if (ind.suppressed.has(kode)) return `<${g.prefs.suppress} (disamarkan)`;
		const v = ind.values.get(kode); return v == null ? "tidak ada data" : `${fmt(v)} ${ind.unit}`;
	}
	const hov: Record<string, string | null> = { prov: null, kab: null };
	function setHov(src: string, k: string | null) {
		if (!map || hov[src] === k) return;
		const old = hov[src]; if (old) { try { map.setFeatureState({ source: src, id: old }, { hover: false }); } catch { /* */ } }
		hov[src] = k; if (k) map.setFeatureState({ source: src, id: k }, { hover: true });
	}
	function showTip(e: MLEvent) {
		const k = hov.kab ?? hov.prov;
		if (!k || !map) { tip.removeClass("is-on"); if (map) map.getCanvas().style.cursor = ""; return; }
		map.getCanvas().style.cursor = "pointer";
		tip.empty(); tip.createDiv({ cls: "mp-geo-tip-t", text: regionName(k) }); const vt = valueText(k); if (vt) tip.createDiv({ cls: "mp-geo-tip-v", text: vt });
		tip.addClass("is-on");
		const w = wrap.clientWidth; const x = Math.min(w - 12, e.point.x + 14); tip.style.transform = `translate(${x > w - 200 ? x - 190 : x}px, ${Math.max(4, e.point.y - 44)}px)`;
	}
	function bindHover(layer: string, src: string) {
		if (!map) return;
		map.on("mousemove", layer, (e) => {
			const k = e.features?.[0]?.properties.kode as string | undefined;
			setHov(src, k && !(src === "prov" && k === drill) ? k : null);
			showTip(e);
		});
		map.on("mouseleave", layer, (e) => { setHov(src, null); showTip(e); });
	}

	/** Klik pada titik/kluster fasilitas tidak boleh sekaligus memilih wilayah di bawahnya. */
	function hitFac(e?: MLEvent): boolean {
		if (!map || !e || !g.prefs.layers.fac) return false;
		try { return map.queryRenderedFeatures([e.point.x, e.point.y], { layers: ["fac-cluster", "fac-point"] }).length > 0; } catch { return false; }
	}
	function clickRegion(kode: string, e?: MLEvent) {
		if (hitFac(e)) return;
		if (kode.length === 2) { ctl.focus(kode); o.onDrill?.(kode); if (o.popup) { const c = region(kode)?.c; if (c) openPopup(kode, { lng: c[0], lat: c[1] }); } }
		else { selected = kode; syncSel(); showDrill(); o.onSelect?.(kode); if (o.popup && e) openPopup(kode, e.lngLat); }
	}
	/** Garis sorot wilayah terpilih (provinsi yang sedang dibuka disorot oleh garis resolusi tinggi). */
	function syncSel() {
		if (!map) return;
		map.setFilter("prov-sel", ["==", ["get", "kode"], selected && selected.length === 2 && selected !== drill ? selected : ""]);
		if (kabOn) map.setFilter("kab-sel", ["==", ["get", "kode"], selected && selected.length > 2 ? selected : ""]);
	}
	function openPopup(kode: string, at: { lng: number; lat: number }) {
		if (!ml || !map) return;
		popup?.remove();
		const el = document.createElement("div"); el.className = "mp-geo-pop";
		const isKab = kode.length > 2;
		el.createDiv({ cls: "mp-geo-pop-k", text: isKab ? `Kab/kota · Provinsi ${regionName(kode.slice(0, 2), true)}` : "Provinsi" });
		el.createDiv({ cls: "mp-geo-pop-t", text: regionName(kode) });
		const rows = el.createDiv("mp-geo-pop-rows");
		const add = (a: string, b: string) => { const r = rows.createDiv("mp-geo-pop-r"); r.createSpan({ cls: "mp-geo-pop-a", text: a }); r.createSpan({ cls: "mp-geo-pop-b", text: b }); };
		for (const [a, b] of o.info?.(kode) ?? []) add(a, b);
		if (o.onDetail) { const b = el.createEl("button", { cls: "mp-ds-btn is-sm is-primary is-block mp-geo-pop-btn", text: "Lihat Detail Wilayah" }); b.onclick = () => { popup?.remove(); o.onDetail!(kode); }; }
		popup = new ml.Popup({ closeButton: true, maxWidth: o.mode === "widget" ? "270px" : "300px", offset: 8, className: "mp-geo-popup" + (o.mode === "widget" ? " is-compact" : ""), focusAfterOpen: false }).setLngLat(at).setDOMContent(el).addTo(map);
		// pastikan popup muat di dalam peta (widget pendek): geser peta bila perlu
		window.setTimeout(() => {
			const pe = el.closest(".maplibregl-popup") as HTMLElement | null; if (!pe || !map) return;
			const pr = pe.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
			const dy = pr.top < cr.top + 6 ? pr.top - cr.top - 6 : pr.bottom > cr.bottom - 6 ? pr.bottom - cr.bottom + 6 : 0;
			const dx = pr.left < cr.left + 6 ? pr.left - cr.left - 6 : pr.right > cr.right - 60 ? pr.right - cr.right + 60 : 0;
			if (dx || dy) (map as unknown as { panBy(o: [number, number], x?: Record<string, unknown>): void }).panBy([dx, dy], { duration: motion() / 2 });
		}, 30);
	}

	// ---------------------------------------------------------------- label (penanda HTML; tidak butuh font dari internet)
	function updateLabels() {
		if (!ml || !map) return;
		for (const m of labels) m.remove(); labels = [];
		const z = map.getZoom();
		let codes: string[] = [];
		if (drill && kabOn && z >= 6.2) codes = kabsOf(drill);
		else if (!drill && o.mode === "page" && z >= 4.6) codes = Object.keys(ref().prov);
		if (!codes.length) return;
		const placed: [number, number, number, number][] = []; const W = canvas.clientWidth, H = canvas.clientHeight;
		const pop = (k: string) => region(k)?.p?.[2] ?? 0;
		for (const k of codes.sort((a, b) => pop(b) - pop(a))) {
			const r = region(k); if (!r) continue;
			const p = map.project(r.c); const txt = regionName(k, true).replace(/^Kab\. /, "");
			const w = Math.min(150, txt.length * 6.2 + 10), h = 16;
			const box: [number, number, number, number] = [p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2];
			if (box[0] < 0 || box[1] < 0 || box[2] > W || box[3] > H) continue;
			if (placed.some((q) => !(box[2] < q[0] || box[0] > q[2] || box[3] < q[1] || box[1] > q[3]))) continue;
			placed.push(box);
			const el = document.createElement("div"); el.className = "mp-geo-label" + (k.length > 2 ? " is-kab" : ""); el.textContent = txt;
			labels.push(new ml.Marker({ element: el, anchor: "center" }).setLngLat(r.c).addTo(map));
			if (labels.length > 60) break;
		}
	}
	// jumlah titik pada kluster fasilitas
	function updateClusters() {
		if (!ml || !map) return;
		const on = g.prefs.layers.fac && allFacilities(g).length > 0;
		const seen = new Set<string>();
		if (on) for (const f of map.querySourceFeatures("fac", { filter: ["has", "point_count"] })) {
			const id = String(f.properties.cluster_id); if (seen.has(id)) continue; seen.add(id);
			let m = clusterMarks.get(id);
			if (!m) { const el = document.createElement("div"); el.className = "mp-geo-cl"; el.textContent = fmt(Number(f.properties.point_count)); m = new ml.Marker({ element: el }).setLngLat(f.geometry.coordinates as [number, number]); clusterMarks.set(id, m); }
			m.addTo(map);
		}
		for (const [id, m] of clusterMarks) if (!seen.has(id)) { m.remove(); clusterMarks.delete(id); }
	}

	// ---------------------------------------------------------------- lapisan fasilitas & akses
	function applyLayers() {
		if (!map) { if (svgMode) svgPaint(); return; }
		const L = g.prefs.layers;
		const facs = allFacilities(g);
		const facOn = !!L.fac && facs.length > 0;
		map.setLayoutProperty("prov-line", "visibility", L.prov === false ? "none" : "visible");
		if (kabOn) map.setLayoutProperty("kab-line", "visibility", L.kab === false ? "none" : "visible");
		map.getSource("fac")?.setData({ type: "FeatureCollection", features: facOn ? facs.map((f) => ({ type: "Feature", properties: { id: f.id, n: f.name, t: f.type, k: f.kode ?? "", demo: f.set.demo ? 1 : 0 }, geometry: { type: "Point", coordinates: [f.lon, f.lat] } })) : [] });
		map.setLayoutProperty("fac-cluster", "visibility", facOn ? "visible" : "none");
		map.setLayoutProperty("fac-point", "visibility", facOn ? "visible" : "none");
		const covOn = !!L.cov && facs.length > 0;
		const cov = covOn ? facs.filter((f) => f.type === "puskesmas" || f.type === "rs").map((f) => ({ type: "Feature", properties: { t: f.type }, geometry: { type: "Polygon", coordinates: [circle(f.lon, f.lat, f.type === "rs" ? g.prefs.radius.rs : g.prefs.radius.puskesmas)] } })) : [];
		map.getSource("cov")?.setData({ type: "FeatureCollection", features: cov });
		map.setLayoutProperty("cov-fill", "visibility", covOn ? "visible" : "none");
		updateLimited();
		updateClusters();
		applyValues();
	}
	function updateLimited() {
		if (!map || !kabOn) return;
		const on = !!g.prefs.layers.limited && !!drill && g.facsets.length > 0;
		let codes: string[] = [];
		if (on && drill) { const have = new Set(allFacilities(g, false).map((f) => f.kode).filter(Boolean)); codes = kabsOf(drill).filter((k) => !have.has(k)); }
		map.setFilter("lim-line", ["in", ["get", "kode"], ["literal", codes]]);
		map.setLayoutProperty("lim-line", "visibility", on ? "visible" : "none");
	}

	// ---------------------------------------------------------------- lokasi saya (izin pengguna; tidak disimpan)
	function locate() {
		const toast = (t: string) => { const d = wrap.createDiv({ cls: "mp-geo-toast", text: t }); window.setTimeout(() => d.remove(), 3600); };
		if (!("geolocation" in navigator)) { toast("Lokasi tidak tersedia di perangkat ini."); return; }
		toast("Meminta izin lokasi…");
		navigator.geolocation.getCurrentPosition((pos) => {
			const lon = pos.coords.longitude, lat = pos.coords.latitude;
			if (lon < IDN_MAX[0][0] || lon > IDN_MAX[1][0] || lat < IDN_MAX[0][1] || lat > IDN_MAX[1][1]) { toast("Lokasi Anda di luar wilayah Indonesia."); return; }
			if (!ml || !map) return;
			locMark?.remove();
			const el = document.createElement("div"); el.className = "mp-geo-me";
			locMark = new ml.Marker({ element: el }).setLngLat([lon, lat]).addTo(map);
			map.flyTo({ center: [lon, lat], zoom: 9, duration: motion() * 1.4 }); userMoved = true;
			const k = kabAt(lon, lat);
			if (k) { drill = k.slice(0, 2); selected = k; showDrill(); syncSel(); o.onSelect?.(k); toast(`Anda berada di ${regionName(k)}.`); }
		}, (err) => toast(err.code === 1 ? "Izin lokasi ditolak." : "Lokasi tidak dapat ditentukan."), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
	}

	// ---------------------------------------------------------------- drill-down
	/** 5.10: provinsi dibuka tetapi indikator hanya ada di tingkat provinsi (mis. data Kemenkes) → warna provinsi tetap
	 *  tampil di bawah garis kab/kota, alih-alih kab/kota abu-abu "tidak ada data". */
	function drillFill() {
		if (!map || !drill || !kabOn) return;
		const ik = o.getInd("kab"); const ip = o.getInd("prov");
		const kabData = !!ik && [...ik.values.keys(), ...ik.suppressed].some((k) => k.startsWith(drill + "."));
		const provOnly = !kabData && !!ip && !ip.abs && ip.values.has(drill);
		const op = online() ? 0.78 : 1;
		map.setPaintProperty("prov-fill", "fill-opacity", ["case", ["==", ["get", "kode"], drill], provOnly ? (online() ? 0.62 : 0.95) : 0, online() ? 0.35 : 0.55]);
		map.setPaintProperty("kab-fill", "fill-opacity", provOnly ? ["case", ["boolean", ["feature-state", "hover"], false], 0.22, 0] : ["case", ["boolean", ["feature-state", "hover"], false], Math.min(1, op + 0.12), op]);
	}
	function showDrill() {
		if (!map) return;
		if (drill) ensureKab();
		const p = drill ?? "";
		if (kabOn) {
			map.setFilter("kab-fill", ["==", ["get", "prov"], p]);
			map.setFilter("kab-line", ["==", ["get", "prov"], p]);
			map.setFilter("provhi-line", ["==", ["get", "kode"], p]);
		}
		map.setPaintProperty("prov-fill", "fill-opacity", drill ? ["case", ["==", ["get", "kode"], p], 0, online() ? 0.35 : 0.55] : ["case", ["boolean", ["feature-state", "hover"], false], online() ? 0.84 : 1, online() ? 0.72 : 1]);
		drillFill();
		homeB.toggleClass("is-on", !!drill);
		crumbs.empty();
		if (drill) {
			const a = crumbs.createEl("button", { cls: "mp-geo-crumb", text: "Indonesia" }); a.onclick = () => ctl.reset();
			crumbs.createSpan({ cls: "mp-geo-crumb-sep", text: "›" });
			crumbs.createSpan({ cls: "mp-geo-crumb is-cur", text: regionName(drill, true) });
			if (selected && selected.length > 2) { crumbs.createSpan({ cls: "mp-geo-crumb-sep", text: "›" }); crumbs.createSpan({ cls: "mp-geo-crumb is-cur", text: regionName(selected, true) }); }
		}
		crumbs.toggleClass("is-on", !!drill);
		applyValues();
	}

	// ---------------------------------------------------------------- peta SVG (cadangan tanpa WebGL)
	let svgEl: SVGSVGElement | null = null;
	function svgFallback(note: string) {
		svgMode = true; load.remove(); canvas.empty(); ctrl.empty(); crumbs.empty();
		wrap.addClass("is-svg");
		const W = 1000, H = 400, [[x0, y0], [x1, y1]] = IDN_BOUNDS;
		const my = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
		const sx = (x: number) => ((x - x0) / (x1 - x0)) * W; const sy = (y: number) => ((my(y1) - my(y)) / (my(y1) - my(y0))) * H;
		const ns = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("class", "mp-geo-svg"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Peta provinsi Indonesia");
		const fc: FC = provLo();
		for (const f of fc.features) {
			const d = f.geometry.coordinates.map((P) => P.map((r) => "M" + r.map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join("L") + "Z").join("")).join("");
			const path = document.createElementNS(ns, "path"); path.setAttribute("d", d); path.setAttribute("data-kode", f.properties.kode);
			const t = document.createElementNS(ns, "title"); t.textContent = f.properties.nama; path.appendChild(t);
			path.addEventListener("click", () => { selected = f.properties.kode; o.onSelect?.(selected); if (o.popup) svgInfo(selected); svgPaint(); });
			svg.appendChild(path);
		}
		canvas.appendChild(svg); svgEl = svg;
		wrap.createDiv({ cls: "mp-geo-svgnote", text: note });
		svgPaint();
	}
	function svgInfo(kode: string) {
		wrap.querySelector(".mp-geo-svginfo")?.remove();
		const el = wrap.createDiv("mp-geo-svginfo mp-geo-pop");
		el.createDiv({ cls: "mp-geo-pop-t", text: regionName(kode) });
		for (const [a, b] of o.info?.(kode) ?? []) { const r = el.createDiv("mp-geo-pop-r"); r.createSpan({ cls: "mp-geo-pop-a", text: a }); r.createSpan({ cls: "mp-geo-pop-b", text: b }); }
		if (o.onDetail) { const b = el.createEl("button", { cls: "mp-ds-btn is-sm is-primary is-block mp-geo-pop-btn", text: "Lihat Detail Wilayah" }); b.onclick = () => o.onDetail!(kode); }
	}
	function svgPaint() {
		if (!svgEl) return;
		const ind = o.getInd("prov"); const c = ind && !ind.abs ? classify([...ind.values.values()], 5, ind.brk, ind.brkL) : null;
		svgEl.querySelectorAll("path").forEach((p) => {
			const k = p.getAttribute("data-kode")!; const v = ind?.values.get(k);
			p.style.fill = ind?.suppressed.has(k) ? pal.sup : c && v != null ? c.colors[classOf(c, v)] : ind?.abs ? pal.land : pal.nodata;
			p.style.stroke = k === selected ? pal.sel : pal.line; p.style.strokeWidth = k === selected ? "2.2" : "0.6";
		});
		renderLegend(ind);
	}

	// ---------------------------------------------------------------- mulai
	async function start(): Promise<boolean> {
		if (!webglOk()) { svgFallback("Perangkat tidak mendukung WebGL — memakai peta sederhana (provinsi)."); return false; }
		try { ml = await loadMapLibre(); } catch (e) { fail(`Pustaka peta gagal dimuat: ${(e as Error).message}`); return false; }
		if (destroyed) return false;
		pal = palette(host);
		try {
			map = new ml.Map({
				container: canvas, style: baseStyle(), bounds: IDN_BOUNDS, fitBoundsOptions: { padding: o.mode === "widget" ? 6 : 16 },
				maxBounds: navBounds(), minZoom: 1.5, maxZoom: online() ? 13 : 11, renderWorldCopies: false, attributionControl: false,
				dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: o.mode === "widget", locale: LOCALE,
				fadeDuration: 0, maxTileCacheSize: 60, refreshExpiredTiles: false,
			});
		} catch (e) { fail(`WebGL tidak dapat dipakai: ${(e as Error).message}`); return false; }
		const m = map;
		(m as unknown as { touchZoomRotate?: { disableRotation(): void } }).touchZoomRotate?.disableRotation();
		untrack = trackMap(m, wrap, () => { document.removeEventListener("keydown", escKey, true); overlay?.remove(); popup?.remove(); for (const x of labels) x.remove(); for (const x of clusterMarks.values()) x.remove(); locMark?.remove(); });
		attrib.setText(online() ? `© OpenFreeMap · © OpenMapTiles · © OpenStreetMap · ${SRC.kode.split(":")[0]}` : `Batas: Kemendagri/BIG (via Alf-Anas) · Data: Kepmendagri 2025${g.prefs.kmk !== false ? " · Kemenkes (Profil Kesehatan 2025, SKI 2023)" : ""}`);
		return await new Promise<boolean>((res) => {
			let done = false;
			const to = window.setTimeout(() => { if (!done) { done = true; fail(online() ? "Peta dasar online tidak merespons. Periksa internet, atau matikan peta dasar online." : "Peta tidak merespons."); res(false); } }, 20000);
			m.on("error", (e: MLEvent) => { const err = (e as unknown as { error?: Error }).error; if (!done && online() && err) { /* ubin peta dasar gagal: lapisan MedPro tetap tampil */ } });
			m.once("load", () => {
				if (done || destroyed) return; done = true; window.clearTimeout(to);
				try {
					// zoom minimum = seluruh Indonesia terlihat
					m.setMaxBounds(navBounds());
					const z = m.cameraForBounds(IDN_BOUNDS, { padding: 6 })?.zoom; if (z != null) m.setMinZoom(Math.max(1, z - 0.35));
					addLayers();
					bindHover("prov-fill", "prov");
					m.on("click", "prov-fill", (e) => { const k = e.features?.[0]?.properties.kode as string | undefined; if (k && !(drill && k === drill)) clickRegion(k, e); });
					m.on("click", "fac-point", (e) => { const f = e.features?.[0]; if (!f || !ml) return; const el = document.createElement("div"); el.className = "mp-geo-pop"; el.createDiv({ cls: "mp-geo-pop-k", text: FAC_LABEL[f.properties.t as keyof typeof FAC_LABEL] ?? "Fasilitas" }); el.createDiv({ cls: "mp-geo-pop-t", text: String(f.properties.n) }); if (f.properties.k) el.createDiv({ cls: "mp-geo-pop-s", text: regionName(String(f.properties.k)) }); if (Number(f.properties.demo)) el.createDiv({ cls: "mp-geo-chip is-demo", text: "DEMO" }); popup?.remove(); popup = new ml.Popup({ maxWidth: "260px", offset: 8, className: "mp-geo-popup" }).setLngLat(e.lngLat).setDOMContent(el).addTo(m); });
					m.on("click", "fac-cluster", (e) => { const f = e.features?.[0]; if (!f) return; void m.getSource("fac")?.getClusterExpansionZoom?.(Number(f.properties.cluster_id)).then((zz) => m.easeTo({ center: f.geometry.coordinates, zoom: zz, duration: motion() })); });
					let lt = 0; const relabel = () => { window.clearTimeout(lt); lt = window.setTimeout(() => { updateLabels(); updateClusters(); }, 90); };
					m.on("moveend", relabel); m.on("zoomend", relabel); m.on("sourcedata", (e: MLEvent) => { if ((e as unknown as { sourceId?: string }).sourceId === "fac") relabel(); });
					m.on("resize", () => { m.setMaxBounds(navBounds()); const zz = m.cameraForBounds(IDN_BOUNDS, { padding: 6 })?.zoom; if (zz != null) m.setMinZoom(Math.max(1, zz - 0.35)); if (!userMoved) fitCurrent(0); });
					const moved = (e: MLEvent) => { if (e.originalEvent) userMoved = true; };
					m.on("dragstart", moved); m.on("zoomstart", moved); m.on("rotatestart", moved);
					applyLayers();
					if (selected) ctl.focus(selected, false); else fitCurrent(0);
					load.addClass("is-done"); window.setTimeout(() => load.remove(), 260);
					res(true);
				} catch (e) { fail(`Gagal menyiapkan lapisan: ${(e as Error).message}`); res(false); }
			});
		});
	}

	// ---------------------------------------------------------------- API
	const ctl: GeoMapCtl = {
		ready: Promise.resolve(false),
		get drill() { return drill; },
		get selected() { return selected; },
		get map() { return map; },
		refresh() { applyValues(); if (svgMode) svgPaint(); },
		applyLayers() { applyLayers(); },
		focus(kode: string | null, animate = true) {
			if (!kode) { ctl.reset(); return; }
			selected = kode;
			if (!map) { if (svgMode) svgPaint(); o.onSelect?.(kode); return; }
			popup?.remove();
			drill = kode.slice(0, 2);
			showDrill(); syncSel();
			fitCurrent(animate ? motion() : 0);
			o.onSelect?.(kode);
		},
		resetView() { fitCurrent(motion()); },
		reset() {
			popup?.remove(); drill = null; selected = null;
			if (map) { syncSel(); showDrill(); fitCurrent(motion()); }
			o.onSelect?.(null); o.onDrill?.(null);
			if (svgMode) svgPaint();
		},
		expand(on?: boolean) {
			const v = on ?? !wrap.hasClass("is-max");
			if (v && !overlay) {
				// pindahkan peta ke lapisan setingkat <body>: elemen induk MedPro yang memakai transform/animasi
				// membuat position:fixed tidak menutup layar. Kanvas WebGL tetap hidup saat dipindah.
				const root = host.closest(".mp") as HTMLElement | null;
				overlay = document.body.createDiv({ cls: "mp mp-geo-overlay", attr: { role: "dialog", "aria-modal": "true", "aria-label": "Peta layar penuh" } });
				const th = root?.getAttribute("data-mp-theme"); if (th) overlay.setAttribute("data-mp-theme", th);
				for (const c of ["mp-narrow", "mp-no-motion"]) if (root?.hasClass(c)) overlay.addClass(c);
				(overlay as unknown as { __home?: HTMLElement }).__home = host;
				home = { parent: wrap.parentElement as HTMLElement, next: wrap.nextSibling };
				overlay.appendChild(wrap);
				document.addEventListener("keydown", escKey, true);
			} else if (!v && overlay) {
				if (home?.parent.isConnected) home.parent.insertBefore(wrap, home.next && home.next.parentNode === home.parent ? home.next : null);
				overlay.remove(); overlay = null; home = null;
				document.removeEventListener("keydown", escKey, true);
			}
			wrap.toggleClass("is-max", v);
			setIcon(maxB, v ? "minimize-2" : "maximize-2"); maxB.setAttr("aria-label", v ? "Keluar layar penuh" : "Layar penuh"); maxB.setAttr("title", v ? "Keluar layar penuh (Esc)" : "Layar penuh");
			window.setTimeout(() => { map?.resize(); if (!userMoved) fitCurrent(0); }, 30);
		},
		destroy() { destroyed = true; if (overlay) ctl.expand(false); untrack?.(); untrack = null; map = null; wrap.remove(); },
	};
	ctl.ready = start();
	// kait uji/diagnostik (tidak dipakai UI)
	(wrap as unknown as { __geo?: GeoMapCtl }).__geo = ctl;
	return ctl;
}
