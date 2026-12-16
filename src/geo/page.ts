/**
 * MedPro 5.5 — Halaman GeoHealth (Indonesia Health Map penuh): peta besar, panel lapisan & filter di kiri,
 * detail wilayah di kanan, pencarian wilayah di atas, kontrol peta mengambang. Di HP: peta penuh lebar,
 * detail di bottom sheet, filter lewat modal.
 * Sub-halaman (menu samping "GeoHealth"): Indonesia Health Map · Disease Distribution · Healthcare Facilities ·
 * Epidemiology Analytics · Environmental Health · Regional Comparison.
 */
import { setIcon } from "obsidian";
import type { MedHubView as HubView, Page } from "../hub-view";
import { dsBtn, dsDrawer, dsEmpty, dsToast } from "../ui/ds";
import { allCodes, allFacilities, BUILTIN_TOPIC, classify, dsAll, FAC_COLOR, FAC_LABEL, facTypeOf, fmt, geoStore, isCount, kabAt, luasOf, MEASURE_LABEL, popOf, ref, region, regionName, searchRegions, seriesOf, SRC, topics, uid } from "./data";
import { kmkNational, kmkSource, kmkTopic } from "./kemenkes";
import { openDisease } from "../medis3";
import { openBagian } from "../bagian";
import { bagianById } from "../bagian-data";
import { DISEASES } from "../med-dis";
import { createGeoMap, type GeoMapCtl } from "./map";
import { barList, effLevel, indCache, infoRows, kasusDs, lineChart, openDataManager, ranking, regionDetail, resolveSel, selectRow, statChips } from "./ui";
import type { FacType, GeoKind, Lvl } from "./types";

export type GeoMode = "peta" | "penyakit" | "faskes" | "epid" | "lingkungan" | "banding";
export const GEO_PAGES: [Page, GeoMode, string, string][] = [
	["mgeo", "peta", "Indonesia Health Map", "map"],
	["mgeopenyakit", "penyakit", "Disease Distribution", "biohazard"],
	["mgeofaskes", "faskes", "Healthcare Facilities", "hospital"],
	["mgeoepid", "epid", "Epidemiology Analytics", "chart-line"],
	["mgeoling", "lingkungan", "Environmental Health", "leaf"],
	["mgeobanding", "banding", "Regional Comparison", "git-compare"],
];
const MODE_DESC: Record<GeoMode, string> = {
	peta: "Peta kesehatan seluruh Indonesia — 38 provinsi & 514 kab/kota, klik untuk menelusuri.",
	penyakit: "Sebaran penyakit per wilayah: koroplet angka per penduduk, lingkaran jumlah kasus, atau heatmap.",
	faskes: "Jumlah & rasio puskesmas per provinsi (Kemenkes 2021–2025), titik fasilitas dari data impor, area jangkauan, wilayah minim akses.",
	epid: "Analitik indikator: peringkat, sebaran nilai, tren antartahun, dengan normalisasi per 100.000 penduduk.",
	lingkungan: "Air minum layak, sanitasi layak & rumah layak huni per provinsi 2023–2025 (Kemenkes/BPS), ditambah data yang Anda impor.",
	banding: "Bandingkan hingga 4 wilayah berdampingan pada semua indikator yang tersedia.",
};
let FOCUS: string | null = null;
/** Wilayah yang langsung dibuka saat halaman GeoHealth tampil (dari widget beranda / tautan lain). */
export function setGeoFocus(kode: string | null) { FOCUS = kode; }

/** Nama penyakit MedPro (untuk tautan materi). */
function dzName(id: string): string { try { return (DZ_NAMES ??= new Map(DISEASES.map((d) => [d.id, d.name.replace(/\s*\(.*?\)\s*/g, " ").trim()]))).get(id) ?? id; } catch { return id; } }
let DZ_NAMES: Map<string, string> | null = null;

export function renderGeoHealth(hub: HubView, el: HTMLElement) {
	const mode = GEO_PAGES.find((x) => x[0] === hub.page)?.[1] ?? "peta";
	const g = geoStore(hub.plugin);
	const sel = g.prefs.page;
	if (FOCUS) { sel.region = FOCUS; FOCUS = null; }
	const kind: GeoKind | undefined = mode === "penyakit" ? "penyakit" : mode === "lingkungan" ? "lingkungan" : mode === "faskes" ? "akses" : undefined;
	const ind = indCache(g);
	let r = resolveSel(g, sel, kind && topics(g, kind).length ? kind : undefined);
	const save = () => { g.prefs.page = { ...sel }; hub.plugin.requestSave(); };
	const narrow = () => hub.contentEl.hasClass("mp-narrow");

	const page = el.createDiv({ cls: `mp-geo-page is-${mode}` });
	// ---------------------------------------------------------------- kepala: judul, cari, aksi
	const head = page.createDiv("mp-geo-ph");
	const ht = head.createDiv("mp-geo-ph-t");
	const meta = GEO_PAGES.find((x) => x[1] === mode)!;
	const hic = ht.createDiv({ cls: "mp-geo-ph-ic", attr: { "aria-hidden": "true" } }); setIcon(hic, meta[3]);
	const htw = ht.createDiv();
	htw.createEl("h1", { cls: "mp-geo-ph-h", text: meta[2] });
	htw.createDiv({ cls: "mp-geo-ph-s", text: MODE_DESC[mode] });
	const tools = head.createDiv("mp-geo-ph-a");
	const sw = tools.createDiv("mp-geo-search");
	setIcon(sw.createSpan({ cls: "mp-geo-search-ic", attr: { "aria-hidden": "true" } }), "search");
	const si = sw.createEl("input", { type: "search", cls: "mp-geo-search-i", attr: { placeholder: "Cari provinsi / kab/kota / kode…", "aria-label": "Cari wilayah", autocomplete: "off" } });
	const sres = sw.createDiv({ cls: "mp-geo-search-r", attr: { role: "listbox" } });
	let st = 0;
	si.oninput = () => { window.clearTimeout(st); st = window.setTimeout(() => { sres.empty(); const hits = searchRegions(si.value, 10); sres.toggleClass("is-on", hits.length > 0); for (const h of hits) { const b = sres.createEl("button", { cls: "mp-geo-search-o", attr: { role: "option" } }); b.createSpan({ cls: "mp-geo-search-n", text: h.nama }); b.createSpan({ cls: "mp-geo-search-k", text: h.lvl === "kab" ? `${regionName(h.prov, true)} · ${h.kode}` : `Provinsi · ${h.kode}` }); b.onclick = () => { si.value = ""; sres.empty(); sres.removeClass("is-on"); go(h.kode); }; } }, 180); };
	si.onkeydown = (e) => { if (e.key === "Enter") { (sres.querySelector("button") as HTMLButtonElement | null)?.click(); } else if (e.key === "Escape") { sres.empty(); sres.removeClass("is-on"); } };
	si.onblur = () => window.setTimeout(() => sres.removeClass("is-on"), 180);
	dsBtn(tools, "Lapisan & filter", { icon: "layers", size: "sm", variant: "soft", cls: "mp-geo-onlynarrow", on: () => dsDrawer(hub.contentEl, "Lapisan & filter", (b) => sidePanel(b)) });
	dsBtn(tools, "Kelola data", { icon: "database", size: "sm", variant: "ghost", on: () => openDataManager(hub, onData) });

	// ---------------------------------------------------------------- sub-menu GeoHealth
	const tabs = page.createEl("nav", { cls: "mp-geo-tabs", attr: { "aria-label": "Menu GeoHealth" } });
	for (const [pg, m, t, icon] of GEO_PAGES) {
		const b = tabs.createEl("button", { cls: "mp-geo-tab" + (m === mode ? " is-on" : ""), attr: { type: "button", "aria-current": m === mode ? "page" : "false" } });
		setIcon(b.createSpan({ cls: "mp-geo-tab-ic", attr: { "aria-hidden": "true" } }), icon); b.createSpan({ text: t });
		b.onclick = () => { if (m !== mode) { setGeoFocus(ctl?.selected ?? null); hub.navigate(pg); } };
	}

	// ---------------------------------------------------------------- tubuh: panel kiri · peta · panel kanan
	const body = page.createDiv("mp-geo-body");
	const side = body.createDiv({ cls: "mp-geo-side", attr: { "aria-label": "Lapisan & filter" } });
	const center = body.createDiv("mp-geo-center");
	const statsW = center.createDiv("mp-geo-statw");
	const mapHost = center.createDiv("mp-geo-maphost is-page");
	const below = center.createDiv("mp-geo-below");
	const aside = body.createDiv({ cls: "mp-geo-aside", attr: { "aria-live": "polite" } });

	const level = (): Lvl => (ctl?.drill ? "kab" : "prov");
	const getInd = (lvl: Lvl) => (mode === "faskes" && !g.prefs.layers.choro ? null : ind(r.ind, lvl));
	let ctl: GeoMapCtl | null = null;
	const scope = () => ctl?.drill ?? undefined;

	function go(kode: string) { sel.region = kode; save(); ctl?.focus(kode); }
	function onData() { r = resolveSel(g, sel, kind && topics(g, kind).length ? kind : undefined); ctl?.applyLayers(); drawAll(); }
	function drawAll() { drawSide(); drawStats(); drawAside(); drawBelow(); }
	function drawStats() { statsW.empty(); if (mode === "banding") return; const kd = kasusDs(g, r); const lv = effLevel(getInd, scope()); statChips(statsW, g, getInd(lv), scope(), () => openDataManager(hub, onData, "fac"), kd ? ind(`ds:${kd.id}`, lv) : null); }

	// ---------------------------------------------------------------- panel lapisan & filter
	function sidePanel(box: HTMLElement) {
		box.addClass("mp-geo-sidepanel");
		r = resolveSel(g, sel, kind && topics(g, kind).length ? kind : undefined);
		const f = box.createDiv("mp-geo-sec"); f.createDiv({ cls: "mp-geo-sec-t", text: "Filter" });
		const tps = r.topics.filter((t) => !kind || dsAll(g).some((d) => d.topic === t && d.kind === kind));
		const topicItems = tps.map((t) => ({ v: t, t }));
		if (mode !== "lingkungan" || !tps.length) topicItems.push({ v: BUILTIN_TOPIC, t: "Demografi (bawaan)" });
		selectRow(f, mode === "lingkungan" ? "Indikator lingkungan" : mode === "faskes" ? "Indikator akses" : "Penyakit / topik", topicItems, r.topic, (v) => { sel.topic = v; sel.ind = undefined; save(); onData(); });
		selectRow(f, "Tahun", r.years.map((y) => ({ v: String(y), t: String(y) })), String(r.year ?? ""), (v) => { sel.year = Number(v); sel.ind = undefined; save(); onData(); });
		selectRow(f, "Indikator", r.opts.map((o) => ({ v: o.key, t: o.label, dis: !o.enabled, grp: o.group })), r.ind, (v) => { sel.ind = v; save(); onData(); });
		const cur = getInd(level());
		if (cur) { const tp = f.createDiv("mp-geo-tipbox"); setIcon(tp.createSpan({ cls: "mp-geo-tipbox-ic", attr: { "aria-hidden": "true" } }), "info"); tp.createSpan({ text: cur.tip }); }
		const vz = f.createDiv("mp-geo-seg"); vz.setAttr("role", "radiogroup"); vz.setAttr("aria-label", "Bentuk tampilan");
		for (const [v, t] of [["choropleth", "Koroplet / lingkaran"], ["heatmap", "Heatmap"]] as const) { const b = vz.createEl("button", { cls: "mp-geo-seg-b" + (g.prefs.viz === v ? " is-on" : ""), text: t, attr: { role: "radio", "aria-checked": String(g.prefs.viz === v), type: "button" } }); b.onclick = () => { g.prefs.viz = v; save(); ctl?.refresh(); drawSide(); }; }

		const L = g.prefs.layers;
		const lay = box.createDiv("mp-geo-sec"); lay.createDiv({ cls: "mp-geo-sec-t", text: "Lapisan" });
		const group = (n: number, icon: string, title: string, src: string, build: (b: HTMLElement) => void) => {
			const d = lay.createEl("details", { cls: "mp-geo-lay" }); d.open = n <= 3 || mode === "faskes" || mode === "lingkungan";
			const s = d.createEl("summary"); setIcon(s.createSpan({ cls: "mp-geo-lay-ic", attr: { "aria-hidden": "true" } }), icon); s.createSpan({ cls: "mp-geo-lay-t", text: `${n}. ${title}` });
			const b = d.createDiv("mp-geo-lay-b"); build(b);
			b.createDiv({ cls: "mp-geo-lay-src", text: `Sumber: ${src}` });
		};
		const tog = (b: HTMLElement, key: string, label: string, sub?: string, dis = false) => {
			const l = b.createEl("label", { cls: "mp-geo-tog" + (dis ? " is-dis" : "") });
			const i = l.createEl("input", { type: "checkbox" }); i.checked = !!L[key] && !dis; i.disabled = dis;
			const tw = l.createDiv(); tw.createDiv({ cls: "mp-geo-tog-t", text: label }); if (sub) tw.createDiv({ cls: "mp-geo-tog-s", text: sub });
			i.onchange = () => { L[key] = i.checked; save(); const sp = l.createSpan({ cls: "mp-geo-mini-spin", attr: { "aria-label": "Memuat" } }); window.setTimeout(() => { ctl?.applyLayers(); drawStats(); drawBelow(); sp.remove(); }, 20); };
		};
		group(1, "map", "Batas administrasi", "Kemendagri/BIG via Alf-Anas (2023), disederhanakan", (b) => {
			tog(b, "prov", "Batas provinsi", "38 provinsi");
			tog(b, "kab", "Batas kab/kota", "514 kab/kota — tampil saat provinsi dibuka");
			b.createDiv({ cls: "mp-geo-na", text: "Kecamatan & desa/kelurahan: belum tersedia — data batasnya terlalu besar untuk dibundel; disiapkan di skema basis data." });
		});
		const facs = allFacilities(g, false);
		group(2, "hospital", "Fasilitas kesehatan", g.facsets.map((s) => s.source).join("; ") || "belum ada data", (b) => {
			if (!facs.length) { b.createDiv({ cls: "mp-geo-muted", text: "Belum ada data fasilitas." }); dsBtn(b, "Impor fasilitas", { icon: "upload", size: "sm", variant: "soft", on: () => openDataManager(hub, onData, "fac") }); return; }
			tog(b, "fac", "Tampilkan fasilitas", `${fmt(facs.length)} titik · dikelompokkan saat zoom jauh`);
			const types = b.createDiv("mp-geo-types");
			for (const t of Object.keys(FAC_LABEL) as FacType[]) {
				const n = facs.filter((x) => x.type === t).length; if (!n) continue;
				const l = types.createEl("label", { cls: "mp-geo-type" }); const i = l.createEl("input", { type: "checkbox" }); i.checked = g.prefs.facTypes[t];
				l.createSpan("mp-geo-dot").style.background = FAC_COLOR[t]; l.createSpan({ text: `${FAC_LABEL[t]} (${fmt(n)})` });
				i.onchange = () => { g.prefs.facTypes[t] = i.checked; save(); ctl?.applyLayers(); drawStats(); drawBelow(); };
			}
		});
		group(3, "biohazard", "Sebaran penyakit", cur?.source ?? "data impor", (b) => {
			tog(b, "choro", "Warnai wilayah menurut indikator", "Koroplet (per penduduk) atau lingkaran (jumlah absolut)");
			const ds = topics(g, "penyakit");
			if (!ds.length) { b.createDiv({ cls: "mp-geo-muted", text: "Belum ada data penyakit (TBC, DBD, malaria, pneumonia, DM, hipertensi, …)." }); const a = b.createDiv("mp-geo-dm-a"); dsBtn(a, "Impor CSV", { icon: "upload", size: "sm", variant: "soft", on: () => openDataManager(hub, onData, "ind") }); dsBtn(a, "Contoh DEMO", { icon: "flask-conical", size: "sm", variant: "ghost", on: () => openDataManager(hub, onData, "demo") }); }
			else topicChips(b, ds);
		});
		group(4, "users", "Kesehatan masyarakat", SRC.penduduk, (b) => {
			const opts: [string, string][] = [["kepadatan", "Kepadatan penduduk"], ["penduduk", "Jumlah penduduk"], ["rasio_jk", "Rasio jenis kelamin"]];
			const cl = b.createDiv("mp-geo-chips");
			for (const [k, t] of opts) { const c = cl.createEl("button", { cls: "mp-geo-chipb" + (r.ind === k ? " is-on" : ""), text: t }); c.onclick = () => { sel.topic = BUILTIN_TOPIC; sel.ind = k; save(); onData(); }; }
			topicChips(b, topics(g, "publik"));
			b.createDiv({ cls: "mp-geo-dm-s", text: "Kematian ibu & imunisasi dasar lengkap: data resmi Kemenkes. Data lain bisa diimpor (CSV) dengan kelompok \"Kesehatan masyarakat\"." });
		});
		group(5, "leaf", "Kesehatan lingkungan", topics(g, "lingkungan").length ? "Profil Kesehatan Indonesia 2025 (data BPS) & data impor" : "belum ada data", (b) => {
			const tl = topics(g, "lingkungan");
			if (!tl.length) { b.createDiv({ cls: "mp-geo-muted", text: "Area rawan banjir, kualitas udara, risiko lingkungan, iklim — belum ada data. Impor CSV per wilayah dengan kelompok \"Kesehatan lingkungan\"." }); dsBtn(b, "Impor CSV", { icon: "upload", size: "sm", variant: "soft", on: () => openDataManager(hub, onData, "ind") }); }
			else { topicChips(b, tl); b.createDiv({ cls: "mp-geo-dm-s", text: "Banjir, kualitas udara (ISPU), iklim: belum dibundel — impor CSV dengan kelompok \"Kesehatan lingkungan\"." }); }
		});
		group(6, "route", "Aksesibilitas layanan", "Kemenkes (jumlah puskesmas) & dihitung dari data fasilitas", (b) => {
			const ta = topics(g, "akses"); if (ta.length) topicChips(b, ta);
			const none = !facs.length;
			tog(b, "cov", "Area jangkauan", `Lingkaran radius dari puskesmas & rumah sakit`, none);
			const rr = b.createDiv("mp-geo-radius");
			for (const [k, t] of [["puskesmas", "Puskesmas"], ["rs", "Rumah sakit"]] as const) { const l = rr.createEl("label"); l.createSpan({ text: `${t} (km)` }); const i = l.createEl("input", { type: "number", value: String(g.prefs.radius[k]), attr: { min: "1", max: "100" } }); i.disabled = none; i.onchange = () => { g.prefs.radius[k] = Math.max(1, Math.min(100, Number(i.value) || 5)); save(); ctl?.applyLayers(); }; }
			tog(b, "limited", "Kab/kota tanpa fasilitas", "Garis merah putus-putus — berdasarkan data fasilitas yang diimpor (bukan data resmi kekurangan akses)", none);
			b.createDiv({ cls: "mp-geo-dm-s", text: "Radius garis lurus — bukan waktu tempuh. Jarak tempuh nyata butuh data jalan & transportasi." });
			if (none) b.createDiv({ cls: "mp-geo-muted", text: "Aktif setelah data fasilitas diimpor." });
		});
	}
	function drawSide() { side.empty(); sidePanel(side); }
	/** Chip topik (ikon + nama) — mengganti topik peta. */
	function topicChips(b: HTMLElement, list: string[]) {
		const cl = b.createDiv("mp-geo-chips");
		for (const t of list) {
			const c = cl.createEl("button", { cls: "mp-geo-chipb" + (r.topic === t ? " is-on" : ""), attr: { type: "button" } });
			const ic = kmkTopic(t)?.ic; if (ic) c.createSpan({ cls: "mp-geo-chipe", text: ic });
			c.createSpan({ text: t });
			c.onclick = () => { sel.topic = t; sel.year = undefined; sel.ind = undefined; save(); onData(); };
		}
	}
	/** Tampilkan topik/tahun/indikator tertentu (dari profil wilayah, kartu penyakit, dll.). */
	function show(topic: string, year: number, key: string) { sel.topic = topic; sel.year = year; sel.ind = key; save(); onData(); }

	// ---------------------------------------------------------------- panel kanan: detail / statistik
	function drawAside() {
		aside.empty();
		const k = ctl?.selected ?? sel.region;
		if (mode === "banding") { compareAside(aside); return; }
		if (k && region(k)) {
			regionDetail(aside, hub, k, r, (key, lv) => ind(key, lv), {
				drill: () => ctl?.focus(k),
				compare: () => { const c = g.prefs.compare; if (!c.includes(k)) { c.push(k); if (c.length > 4) c.shift(); save(); dsToast(hub.contentEl, `${regionName(k, true)} ditambahkan ke perbandingan (${c.length}/4).`, { kind: "success", action: { label: "Buka", on: () => hub.navigate("mgeobanding") } }); drawAside(); } },
				pick: (kk) => go(kk),
				show,
			});
			const close = aside.createEl("button", { cls: "mp-geo-link", text: "← Ringkasan nasional" }); close.onclick = () => { sel.region = undefined; save(); ctl?.reset(); drawAll(); };
			return;
		}
		const cur = getInd(effLevel(getInd, scope()));
		const s = aside.createDiv("mp-geo-sec"); s.createDiv({ cls: "mp-geo-sec-t", text: ctl?.drill ? `Ringkasan ${regionName(ctl.drill, true)}` : "Ringkasan nasional" });
		const facts = s.createDiv("mp-geo-kv");
		const add = (a: string, b: string) => { const rr = facts.createDiv("mp-geo-kv-r"); rr.createSpan({ cls: "mp-geo-kv-a", text: a }); rr.createSpan({ cls: "mp-geo-kv-b", text: b }); };
		const scopeK = ctl?.drill;
		const totPop = scopeK ? popOf(scopeK) : Object.keys(ref().prov).reduce((a, k) => a + (popOf(k) ?? 0), 0);
		add("Penduduk (2025)", fmt(totPop));
		add("Wilayah", scopeK ? `${allCodes("kab").filter((x) => x.startsWith(scopeK + ".")).length} kab/kota` : "38 provinsi · 514 kab/kota");
		if (g.facsets.length) add("Fasilitas (impor)", fmt(allFacilities(g, false).filter((f) => !scopeK || (f.kode ?? "").startsWith(scopeK)).length));
		const tm = !scopeK && r.topic !== BUILTIN_TOPIC ? kmkTopic(r.topic) : undefined;
		if (tm && g.prefs.kmk !== false) for (const [a, b] of tm.nat) add(a, b);
		const rk = aside.createDiv("mp-geo-sec"); rk.createDiv({ cls: "mp-geo-sec-t", text: cur ? `Peringkat · ${cur.short}` : "Peringkat" });
		ranking(rk, cur, scopeK ?? undefined, (kk) => go(kk), narrow() ? 5 : 8);
	}

	// ---------------------------------------------------------------- di bawah peta (sesuai sub-halaman)
	function drawBelow() {
		below.empty();
		const cur = getInd(effLevel(getInd, scope()));
		if (mode === "peta" || mode === "penyakit") {
			if (mode === "penyakit" && !topics(g, "penyakit").length) {
				dsEmpty(below, "biohazard", "Belum ada data penyakit", "Impor data resmi (mis. Profil Kesehatan Kemenkes, Dinkes, BPS) dalam CSV per provinsi/kab-kota — atau coba dengan contoh DEMO yang berlabel jelas.", { label: "Impor / contoh DEMO", icon: "upload", on: () => openDataManager(hub, onData, "ind") });
				return;
			}
			topicCard(below, cur);
			const ds = cur?.dsId ? dsAll(g).find((d) => d.id === cur.dsId) : undefined;
			if (ds) {
				const same = dsAll(g).filter((d) => d.topic === ds.topic && seriesOf(d) === seriesOf(ds)).sort((a, b) => a.year - b.year);
				if (same.length > 1) {
					const rate = r.ind.endsWith(":rate");
					const sec = below.createDiv("mp-geo-sec");
					if (isCount(ds.measure)) {
						sec.createDiv({ cls: "mp-geo-sec-t", text: `Tren nasional · ${ds.short ?? ds.topic}` });
						const pts: [number, number][] = [];
						for (const d of same) { let num = 0, den = 0; for (const [k, v] of Object.entries(d.values)) { if (k.length !== (d.level === "kab" ? 5 : 2)) continue; num += v; den += d.pop?.[k] ?? popOf(k) ?? 0; } pts.push([d.year, rate && den ? Math.round((num / den) * 100000 * 100) / 100 : num]); }
						lineChart(sec, [{ name: "Indonesia", color: "#2563eb", pts }], rate ? (ds.rateUnit ?? "per 100.000 penduduk") : ds.unit);
					} else {
						// angka per penduduk / persen: rentang antarprovinsi (tertinggi, median, terendah) per tahun
						sec.createDiv({ cls: "mp-geo-sec-t", text: `Tren antarprovinsi · ${ds.short ?? ds.topic}` });
						const hi: [number, number][] = [], md: [number, number][] = [], lo: [number, number][] = [];
						// hanya tahun dengan cakupan provinsi lengkap (mis. tahun sebelum pemekaran Papua tidak dibandingkan)
						const nMax = Math.max(...same.map((d) => Object.keys(d.values).filter((k) => k.length === 2).length));
						const full = same.filter((d) => Object.keys(d.values).filter((k) => k.length === 2).length >= nMax - 2);
						for (const d of full) { const v = Object.entries(d.values).filter(([k]) => k.length === 2).map(([, x]) => x).sort((a, b) => a - b); if (!v.length) continue; hi.push([d.year, v[v.length - 1]]); md.push([d.year, v[Math.floor((v.length - 1) / 2)]]); lo.push([d.year, v[0]]); }
						lineChart(sec, [{ name: "Tertinggi", color: "#dc2626", pts: hi }, { name: "Median provinsi", color: "#2563eb", pts: md }, { name: "Terendah", color: "#16a34a", pts: lo }], ds.unit);
						const skipped = same.filter((d) => !full.includes(d)).map((d) => d.year);
						if (skipped.length) sec.createDiv({ cls: "mp-geo-dm-s", text: `Tahun ${skipped.join(", ")} tidak dibandingkan — wilayah Papua masih memakai batas provinsi lama.` });
					}
				}
			}
			if (cur && mode === "penyakit") { const sec = below.createDiv("mp-geo-sec"); sec.createDiv({ cls: "mp-geo-sec-t", text: "Cara membaca" }); sec.createDiv({ cls: "mp-geo-dm-s", text: cur.tip }); if (cur.note) sec.createDiv({ cls: "mp-geo-dm-s", text: cur.note }); }
			if (mode === "penyakit" && g.prefs.kmk !== false) nationalOnly(below);
		}
		if ((mode === "lingkungan" || mode === "faskes") && cur?.builtin) topicCard(below, cur);
		if (mode === "faskes") facList(below);
		if (mode === "epid") epidTable(below, cur);
		if (mode === "lingkungan" && !topics(g, "lingkungan").length) dsEmpty(below, "leaf", "Belum ada data kesehatan lingkungan", "Tidak ada data banjir, kualitas udara, atau iklim yang dibundel (belum ada sumber resmi yang dapat diverifikasi secara offline). Impor CSV per wilayah — contoh sumber: BNPB (kejadian bencana), KLHK (ISPU), BMKG (iklim), BPS (air minum & sanitasi layak).", { label: "Impor CSV", icon: "upload", on: () => openDataManager(hub, onData, "ind") });
		if (mode === "banding") compareMain(below);
	}

	// ---------------------------------------------------------------- 5.10: kartu topik (ringkasan nasional + materi penyakit)
	function topicCard(box: HTMLElement, cur: ReturnType<typeof getInd>) {
		if (r.topic === BUILTIN_TOPIC || g.prefs.kmk === false) return;
		const tm = kmkTopic(r.topic); if (!tm) return;
		const card = box.createDiv("mp-geo-tcard");
		const h = card.createDiv("mp-geo-tcard-h");
		h.createSpan({ cls: "mp-geo-tcard-e", text: tm.ic });
		const ht = h.createDiv(); ht.createDiv({ cls: "mp-geo-tcard-t", text: r.topic }); ht.createDiv({ cls: "mp-geo-tcard-s", text: tm.desc });
		if (cur?.builtin) h.createSpan({ cls: "mp-geo-chip is-kmk", text: "Kemenkes" });
		const kp = card.createDiv("mp-geo-kpis");
		for (const [a, b] of tm.nat) { const c = kp.createDiv("mp-geo-kpi"); c.createDiv({ cls: "mp-geo-kpi-v", text: b }); c.createDiv({ cls: "mp-geo-kpi-l", text: a }); }
		const dz = tm.dz.filter((id) => !!id);
		if (dz.length) {
			const row = card.createDiv("mp-geo-tcard-dz"); row.createSpan({ cls: "mp-geo-tcard-l", text: "Materi terkait:" });
			for (const id of dz) { const b = row.createEl("button", { cls: "mp-geo-chipb", attr: { type: "button" } }); setIcon(b.createSpan({ cls: "mp-geo-chipi", attr: { "aria-hidden": "true" } }), "book-open"); b.createSpan({ text: dzName(id) }); b.onclick = () => openDisease(hub, id); }
		}
		// 5.10: lanjutkan belajar dari peta — bagian klinis & latihan terkait
		const bg = (tm.bag ?? []).map((id) => bagianById(id)).filter((x): x is NonNullable<typeof x> => !!x);
		if (bg.length || dz.length) {
			const row = card.createDiv("mp-geo-tcard-dz"); row.createSpan({ cls: "mp-geo-tcard-l", text: "Lanjutkan:" });
			for (const B of bg) { const b = row.createEl("button", { cls: "mp-geo-chipb", attr: { type: "button" } }); setIcon(b.createSpan({ cls: "mp-geo-chipi", attr: { "aria-hidden": "true" } }), "layout-grid"); b.createSpan({ text: `Bagian ${B.name}` }); b.onclick = () => openBagian(hub, B.id); }
			if (dz.length && DISEASES.some((d) => d.id === dz[0] && ["4", "4A", "3A", "3B"].includes(d.lvl))) { const b = row.createEl("button", { cls: "mp-geo-chipb", attr: { type: "button" } }); setIcon(b.createSpan({ cls: "mp-geo-chipi", attr: { "aria-hidden": "true" } }), "gamepad-2"); b.createSpan({ text: "Latih kasusnya (Pixel Clinic)" }); b.onclick = () => void hub.plugin.openGame(dz[0]); }
		}
		const src = card.createDiv({ cls: "mp-geo-dm-s" }); const ks = kmkSource();
		const ski = /Survei Kesehatan Indonesia/.test(tm.src ?? "");
		src.appendText(`Sumber: ${tm.src ?? ks.name}, ${ski ? "grafik per provinsi" : "tabel lampiran per provinsi"}. `);
		if (cur?.builtin && cur.note) src.createDiv({ cls: "mp-geo-dm-s", text: cur.note });
		src.createEl("a", { text: ski ? "Buka laporan" : "Buka PDF", attr: { href: tm.url ?? ks.url, target: "_blank", rel: "noopener" } });
	}
	/** Topik yang baru punya angka nasional (mis. DBD) — tetap ditampilkan agar konteks lengkap. */
	function nationalOnly(box: HTMLElement) {
		for (const [t, m] of kmkNational()) {
			const card = box.createDiv("mp-geo-tcard is-nat");
			const h = card.createDiv("mp-geo-tcard-h"); h.createSpan({ cls: "mp-geo-tcard-e", text: m.ic });
			const ht = h.createDiv(); ht.createDiv({ cls: "mp-geo-tcard-t", text: `${t} — angka nasional` }); ht.createDiv({ cls: "mp-geo-tcard-s", text: m.desc });
			const kp = card.createDiv("mp-geo-kpis");
			for (const [a, b] of m.nat) { const c = kp.createDiv("mp-geo-kpi"); c.createDiv({ cls: "mp-geo-kpi-v", text: b }); c.createDiv({ cls: "mp-geo-kpi-l", text: a }); }
			const row = card.createDiv("mp-geo-tcard-dz");
			for (const id of m.dz) { const b = row.createEl("button", { cls: "mp-geo-chipb", attr: { type: "button" } }); setIcon(b.createSpan({ cls: "mp-geo-chipi", attr: { "aria-hidden": "true" } }), "book-open"); b.createSpan({ text: dzName(id) }); b.onclick = () => openDisease(hub, id); }
			dsBtn(row, "Impor data per provinsi", { icon: "upload", size: "sm", variant: "ghost", on: () => openDataManager(hub, onData, "ind") });
			const src = card.createDiv({ cls: "mp-geo-dm-s" }); src.appendText(`Sumber: ${m.src}. `); src.createEl("a", { text: "Buka", attr: { href: m.url, target: "_blank", rel: "noopener" } });
		}
	}

	// ---------------------------------------------------------------- fasilitas: daftar + tambah
	function facList(box: HTMLElement) {
		const facs = allFacilities(g, false).filter((f) => !scope() || (f.kode ?? "").startsWith(scope()!));
		const sec = box.createDiv("mp-geo-sec"); sec.createDiv({ cls: "mp-geo-sec-t", text: `Daftar fasilitas${scope() ? ` · ${regionName(scope()!, true)}` : ""} (${fmt(facs.length)})` });
		if (!g.facsets.length) { dsEmpty(sec, "hospital", "Belum ada data fasilitas", "MedPro tidak membundel daftar fasilitas (data SATUSEHAT/Kemenkes butuh izin integrasi). Impor CSV dari Dinkes/SIMPUS, atau tambahkan fasilitas Anda sendiri.", { label: "Impor CSV", icon: "upload", on: () => openDataManager(hub, onData, "fac") }); }
		const byT = new Map<FacType, number>(); for (const f of facs) byT.set(f.type, (byT.get(f.type) ?? 0) + 1);
		if (byT.size) barList(sec, [...byT.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ label: FAC_LABEL[t], v: n, color: FAC_COLOR[t] })), "");
		if (facs.length) {
			const q = sec.createEl("input", { type: "search", cls: "mp-geo-search-i is-inline", attr: { placeholder: "Cari nama fasilitas…", "aria-label": "Cari fasilitas" } });
			const list = sec.createDiv("mp-geo-faclist");
			const draw = () => { list.empty(); const t = q.value.toLowerCase().trim(); const hits = facs.filter((f) => !t || f.name.toLowerCase().includes(t)).slice(0, 40); for (const f of hits) { const b = list.createEl("button", { cls: "mp-geo-fac" }); b.createSpan("mp-geo-dot").style.background = FAC_COLOR[f.type]; const tw = b.createDiv(); tw.createDiv({ cls: "mp-geo-fac-n", text: f.name }); tw.createDiv({ cls: "mp-geo-fac-s", text: `${FAC_LABEL[f.type]}${f.kode ? ` · ${regionName(f.kode, true)}` : ""}${f.set.demo ? " · DEMO" : ""}` }); b.onclick = () => { ctl?.map?.flyTo({ center: [f.lon, f.lat], zoom: 12, duration: 600 }); if (f.kode) { sel.region = f.kode; drawAside(); } }; } if (facs.length > 40 && !t) list.createDiv({ cls: "mp-geo-muted", text: `… ${facs.length - 40} lainnya — gunakan pencarian.` }); };
			let qt = 0; q.oninput = () => { window.clearTimeout(qt); qt = window.setTimeout(draw, 160); }; draw();
		}
		// tambah satu fasilitas (mis. praktik/klinik sendiri)
		const add = box.createDiv("mp-geo-sec"); add.createDiv({ cls: "mp-geo-sec-t", text: "Tambah fasilitas" });
		const fm = add.createDiv("mp-geo-form");
		const inp = (label: string, type: string, ph = "") => { const l = fm.createEl("label", { cls: "mp-geo-f" }); l.createSpan({ cls: "mp-geo-f-l", text: label }); return l.createEl("input", { type, attr: { placeholder: ph, step: "any" } }); };
		const nI = inp("Nama *", "text", "mis. Klinik Pratama Sehat"); const tS = (() => { const l = fm.createEl("label", { cls: "mp-geo-f" }); l.createSpan({ cls: "mp-geo-f-l", text: "Jenis" }); const s = l.createEl("select", { cls: "dropdown" }); for (const t of Object.keys(FAC_LABEL) as FacType[]) s.createEl("option", { text: FAC_LABEL[t], attr: { value: t } }); return s; })();
		const laI = inp("Lintang (lat) *", "number", "-6.2"); const loI = inp("Bujur (lon) *", "number", "106.8");
		const a = add.createDiv("mp-geo-dm-a");
		dsBtn(a, "Pakai lokasi saya", { icon: "locate-fixed", size: "sm", variant: "ghost", on: () => new Promise<void>((res, rej) => { if (!("geolocation" in navigator)) { rej(new Error("x")); return; } navigator.geolocation.getCurrentPosition((p) => { laI.value = p.coords.latitude.toFixed(5); loI.value = p.coords.longitude.toFixed(5); res(); }, () => { dsToast(hub.contentEl, "Lokasi tidak dapat ditentukan.", { kind: "error" }); rej(new Error("x")); }, { timeout: 10000 }); }) });
		dsBtn(a, "Simpan fasilitas", { icon: "plus", size: "sm", variant: "primary", on: () => {
			const lat = Number(laI.value), lon = Number(loI.value), name = nI.value.trim();
			if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < -11.5 || lat > 6.5 || lon < 94.5 || lon > 141.5) { dsToast(hub.contentEl, "Nama dan koordinat di wilayah Indonesia wajib diisi.", { kind: "error" }); throw new Error("x"); }
			let set = g.facsets.find((s) => s.id === "manual");
			if (!set) { set = { id: "manual", name: "Fasilitas yang saya tambahkan", source: "Dimasukkan manual oleh pengguna", updated: new Date().toISOString().slice(0, 10), added: Date.now(), items: [] }; g.facsets.push(set); }
			set.items.push({ id: uid(), name, type: (tS.value as FacType) || facTypeOf(name), lat, lon, kode: kabAt(lon, lat) ?? undefined });
			set.updated = new Date().toISOString().slice(0, 10); g.prefs.layers.fac = true; save(); onData();
			dsToast(hub.contentEl, `${name} ditambahkan.`, { kind: "success" });
		} });
	}

	// ---------------------------------------------------------------- analitik epidemiologi: tabel semua wilayah
	function epidTable(box: HTMLElement, cur: ReturnType<typeof getInd>) {
		const sec = box.createDiv("mp-geo-sec");
		if (!cur) { sec.createDiv({ cls: "mp-geo-muted", text: "Pilih indikator di panel Filter." }); return; }
		sec.createDiv({ cls: "mp-geo-sec-t", text: `${cur.label} — ${cur.level === "kab" ? "kab/kota" : "provinsi"}${scope() ? ` di ${regionName(scope()!, true)}` : ""}` });
		const tip = sec.createDiv("mp-geo-tipbox"); setIcon(tip.createSpan({ cls: "mp-geo-tipbox-ic", attr: { "aria-hidden": "true" } }), "info"); tip.createSpan({ text: cur.tip + (cur.note ? " " + cur.note : "") });
		const rows = [...cur.values.entries()].filter(([k]) => !scope() || k.startsWith(scope()! + ".")).sort((a, b) => b[1] - a[1]);
		const vals = rows.map((x) => x[1]).sort((a, b) => a - b);
		if (vals.length) {
			const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))];
			const kv = sec.createDiv("mp-geo-kpis");
			for (const [a, b] of [["Wilayah", fmt(vals.length)], ["Terendah", fmt(vals[0])], ["Median", fmt(q(0.5))], ["Tertinggi", fmt(vals[vals.length - 1])], ["Disamarkan", fmt(cur.suppressed.size)]] as const) { const c = kv.createDiv("mp-geo-kpi"); c.createDiv({ cls: "mp-geo-kpi-v", text: b }); c.createDiv({ cls: "mp-geo-kpi-l", text: a }); }
			// sebaran nilai per kelas
			const c = classify(vals, 5, cur.brk, cur.brkL);
			if (c.labels.length > 1) { const hs = sec.createDiv("mp-geo-sec"); hs.createDiv({ cls: "mp-geo-sec-t", text: cur.brk ? "Sebaran nilai (ambang baku)" : "Sebaran nilai (kelas kuantil)" }); barList(hs, c.labels.map((l, i) => ({ label: l, v: vals.filter((v) => (i === 0 || v >= c.breaks[i - 1]) && (i === c.labels.length - 1 || v < c.breaks[i])).length, color: c.colors[i] })), "wilayah"); }
		}
		const wrap = sec.createDiv("mp-geo-tablew");
		const t = wrap.createEl("table", { cls: "mp-geo-table" });
		const hr = t.createEl("thead").createEl("tr");
		for (const h of ["#", "Wilayah", cur.unit, "Penduduk", "Kepadatan"]) hr.createEl("th", { text: h });
		const tb = t.createEl("tbody");
		rows.slice(0, 600).forEach(([k, v], i) => {
			const tr = tb.createEl("tr"); tr.onclick = () => go(k);
			tr.createEl("td", { text: String(i + 1) }); tr.createEl("td", { text: regionName(k, true) }); tr.createEl("td", { text: fmt(v), cls: "is-num" });
			const p = popOf(k); const l = luasOf(k).v; tr.createEl("td", { text: fmt(p), cls: "is-num" }); tr.createEl("td", { text: p && l ? fmt(p / l) : "—", cls: "is-num" });
		});
		for (const k of cur.suppressed) { if (scope() && !k.startsWith(scope()! + ".")) continue; const tr = tb.createEl("tr", { cls: "is-sup" }); tr.createEl("td", { text: "–" }); tr.createEl("td", { text: regionName(k, true) }); tr.createEl("td", { text: `<${g.prefs.suppress}`, cls: "is-num" }); tr.createEl("td", { text: fmt(popOf(k)), cls: "is-num" }); tr.createEl("td", { text: "" }); }
		sec.createDiv({ cls: "mp-geo-dm-s", text: `Sumber: ${cur.demo ? "DEMO — data simulasi" : cur.source}${cur.url ? ` (${cur.url})` : ""}. Periode ${cur.period ?? cur.year}.` });
	}

	// ---------------------------------------------------------------- perbandingan wilayah
	function compareAside(box: HTMLElement) {
		const c = g.prefs.compare;
		const sec = box.createDiv("mp-geo-sec"); sec.createDiv({ cls: "mp-geo-sec-t", text: `Wilayah dibandingkan (${c.length}/4)` });
		const chips = sec.createDiv("mp-geo-chips");
		for (const k of c) { const b = chips.createEl("button", { cls: "mp-geo-chipb is-on", attr: { "aria-label": `Hapus ${regionName(k)}` } }); b.createSpan({ text: regionName(k, true) }); setIcon(b.createSpan({ cls: "mp-geo-chipx" }), "x"); b.onclick = () => { g.prefs.compare = c.filter((x) => x !== k); save(); drawAll(); ctl?.refresh(); }; }
		if (!c.length) sec.createDiv({ cls: "mp-geo-muted", text: "Klik wilayah di peta atau cari di atas, lalu tekan \"Bandingkan\"." });
		const k = ctl?.selected ?? sel.region;
		if (k && !c.includes(k)) dsBtn(sec, `Tambah ${regionName(k, true)}`, { icon: "plus", size: "sm", variant: "soft", on: () => { c.push(k); if (c.length > 4) c.shift(); save(); drawAll(); } });
		if (c.length) dsBtn(sec, "Kosongkan", { icon: "eraser", size: "sm", variant: "ghost", on: () => { g.prefs.compare = []; save(); drawAll(); } });
	}
	function compareMain(box: HTMLElement) {
		const c = g.prefs.compare.filter((k) => region(k));
		if (c.length < 2) { dsEmpty(box, "git-compare", "Pilih minimal 2 wilayah", "Klik wilayah di peta (provinsi atau kab/kota) lalu tekan \"Bandingkan\" di panel kanan, atau cari wilayah di kotak pencarian."); return; }
		const sec = box.createDiv("mp-geo-sec"); sec.createDiv({ cls: "mp-geo-sec-t", text: "Perbandingan berdampingan" });
		const wrap = sec.createDiv("mp-geo-tablew"); const t = wrap.createEl("table", { cls: "mp-geo-table is-compare" });
		const hr = t.createEl("thead").createEl("tr"); hr.createEl("th", { text: "Indikator" }); for (const k of c) hr.createEl("th", { text: regionName(k, true) });
		const tb = t.createEl("tbody");
		const row = (label: string, f: (k: string) => string, tip?: string) => { const tr = tb.createEl("tr"); const th = tr.createEl("td", { text: label }); if (tip) th.setAttr("title", tip); for (const k of c) tr.createEl("td", { text: f(k), cls: "is-num" }); };
		row("Tingkat", (k) => (k.length > 2 ? "Kab/kota" : "Provinsi"));
		row("Penduduk 2025", (k) => fmt(popOf(k)));
		row("Luas (km²)", (k) => fmt(luasOf(k).v));
		row("Kepadatan (jiwa/km²)", (k) => { const p = popOf(k), l = luasOf(k).v; return p && l ? fmt(p / l) : "—"; });
		row("Rasio jenis kelamin", (k) => { const p = region(k)?.p; return p && p[1] ? fmt((p[0] / p[1]) * 100) : "—"; });
		if (g.facsets.length) row("Fasilitas (impor)", (k) => fmt(allFacilities(g, false).filter((f) => f.kode && (f.kode === k || f.kode.startsWith(k + "."))).length));
		const latest = new Map<string, (typeof g.datasets)[number]>();
		for (const d of dsAll(g)) { if (c.some((k) => k.length > 2) && d.level === "prov" && c.every((k) => k.length > 2)) continue; const key = `${d.topic}|${seriesOf(d)}`; const cur = latest.get(key); if (!cur || d.year > cur.year) latest.set(key, d); }
		for (const d of latest.values()) {
			const rate = isCount(d.measure) && !d.norate;
			row(`${d.topic} — ${rate ? `${d.short ?? MEASURE_LABEL[d.measure]} ${d.rateUnit ?? "per 100.000"}` : d.short ?? MEASURE_LABEL[d.measure]} (${d.year})${d.demo ? " · DEMO" : ""}`, (k) => { const ii = ind(`ds:${d.id}${rate ? ":rate" : ""}`, k.length > 2 ? "kab" : "prov"); if (ii?.suppressed.has(k)) return `<${g.prefs.suppress}`; return fmt(ii?.values.get(k)); }, d.source);
		}
		const cur = getInd("prov"); const curK = getInd("kab");
		if (cur) { const bs = box.createDiv("mp-geo-sec"); bs.createDiv({ cls: "mp-geo-sec-t", text: cur.short }); barList(bs, c.map((k) => ({ label: regionName(k, true), v: (k.length > 2 ? curK : cur)?.values.get(k) ?? 0, sub: (k.length > 2 ? curK : cur)?.values.has(k) ? undefined : "tidak ada data", on: () => go(k) })), cur.unit); }
		box.createDiv({ cls: "mp-geo-warn", text: "Bandingkan angka per penduduk (rate/persen), bukan jumlah absolut, agar wilayah dengan penduduk berbeda dapat dibandingkan secara adil." });
	}

	// ---------------------------------------------------------------- peta
	drawSide(); drawStats(); drawBelow(); drawAside();
	ctl = createGeoMap(mapHost, {
		hub, mode: "page", popup: false, start: sel.region ?? null, getInd,
		info: (k) => infoRows(g, k, r, (key, lv) => ind(key, lv)),
		onSelect: (k) => {
			sel.region = k ?? undefined; save(); drawAside(); drawStats(); if (mode === "faskes" || mode === "epid") drawBelow();
			if (k && narrow()) dsDrawer(hub.contentEl, regionName(k), (b) => regionDetail(b, hub, k, r, (key, lv) => ind(key, lv), { drill: () => ctl?.focus(k), pick: (kk) => go(kk), show: (t, y, key) => { show(t, y, key); }, compare: () => { const c = g.prefs.compare; if (!c.includes(k)) { c.push(k); if (c.length > 4) c.shift(); save(); dsToast(hub.contentEl, `Ditambahkan ke perbandingan (${c.length}/4).`, { kind: "success" }); } } }));
		},
		onDrill: () => { drawStats(); drawBelow(); },
	});
	void ctl.ready.then(() => { drawStats(); drawAside(); });
}
