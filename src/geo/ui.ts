/**
 * MedPro 5.5 — GeoHealth: komponen UI bersama (pilihan indikator, statistik, grafik, peringkat, detail wilayah,
 * dan laci "Kelola data" untuk impor CSV / contoh DEMO / privasi / peta dasar).
 */
import { setIcon } from "obsidian";
import { DISEASES } from "../med-dis";
import { openDisease } from "../medis3";
import type { MedHubView as HubView } from "../hub-view";
import { dsBtn, dsConfirm, dsDrawer, dsToast } from "../ui/ds";
import { allCodes, BUILTIN_TOPIC, buildInd, classify, clearDemo, defaultInd, dsAll, facCount, FAC_LABEL, FAC_TEMPLATE, fmt, fmtShort, geoStore, hasDemo, importFacilities, importValues, indOptions, isCount, KIND_LABEL, luasOf, makeDemo, MEASURE_LABEL, MEASURE_TIP, popOf, ref, region, regionName, seriesOf, SRC, summarize, templateCsv, topics, uid, yearsOf, type Ind } from "./data";
import { kmkDatasets, kmkOrder, kmkSources, kmkTopic } from "./kemenkes";
import type { FacType, GeoDataset, GeoKind, GeoMeasure, GeoSel, GeoStore, Lvl } from "./types";

// ------------------------------------------------------------------ pilihan (topik/tahun/indikator) yang konsisten
export interface Resolved { topic: string; year: number | undefined; topics: string[]; years: number[]; opts: ReturnType<typeof indOptions>; ind: string }
export function resolveSel(g: GeoStore, sel: GeoSel, kind?: GeoKind): Resolved {
	const tps = topics(g, kind);
	let topic = sel.topic && (sel.topic === BUILTIN_TOPIC || tps.includes(sel.topic)) ? sel.topic : tps[0] ?? BUILTIN_TOPIC;
	if (kind && topic === BUILTIN_TOPIC && tps.length) topic = tps[0];
	const years = topic === BUILTIN_TOPIC ? [2025] : yearsOf(g, topic);
	const year = topic === BUILTIN_TOPIC ? 2025 : sel.year && years.includes(sel.year) ? sel.year : years[0];
	const opts = indOptions(g, topic === BUILTIN_TOPIC ? undefined : topic, topic === BUILTIN_TOPIC ? undefined : year);
	const ok = opts.filter((x) => x.enabled);
	let ind = sel.ind && ok.some((x) => x.key === sel.ind) ? sel.ind : "";
	if (!ind && topic !== BUILTIN_TOPIC) { const d = defaultInd(g, topic, year); if (d && ok.some((x) => x.key === d)) ind = d; }
	if (!ind) ind = (topic === BUILTIN_TOPIC ? ok.find((x) => x.key === "kepadatan") : ok.find((x) => x.key.endsWith(":rate")) ?? ok.find((x) => x.key.startsWith("ds:")))?.key ?? "kepadatan";
	return { topic, year, topics: tps, years, opts, ind };
}
/** Indikator dengan cache per (kunci, level) — dihitung ulang bila data berubah. */
export function indCache(g: GeoStore) {
	const c = new Map<string, Ind | null>(); let ver = "";
	return (key: string, lvl: Lvl): Ind | null => {
		const v = `${dsAll(g).length}:${g.datasets.map((d) => d.id).join(",")}:${g.prefs.suppress}:${g.prefs.kmk !== false}`;
		if (v !== ver) { c.clear(); ver = v; }
		const k = `${key}|${lvl}`; if (!c.has(k)) c.set(k, buildInd(g, key, lvl));
		return c.get(k) ?? null;
	};
}

export function selectRow(parent: HTMLElement, label: string, items: { v: string; t: string; dis?: boolean; grp?: string }[], value: string, on: (v: string) => void, tip?: string): HTMLSelectElement {
	const w = parent.createEl("label", { cls: "mp-geo-sel" });
	w.createSpan({ cls: "mp-geo-sel-l", text: label });
	const s = w.createEl("select", { cls: "dropdown mp-geo-sel-i", attr: { "aria-label": label } });
	let og: HTMLOptGroupElement | null = null; let lastG = "";
	for (const it of items) {
		if (it.grp && it.grp !== lastG) { og = s.createEl("optgroup", { attr: { label: it.grp } }); lastG = it.grp; }
		const o = (og ?? s).createEl("option", { text: it.dis ? `${it.t} — belum ada data` : it.t, attr: { value: it.v } });
		if (it.dis) o.disabled = true;
	}
	s.value = value;
	s.onchange = () => on(s.value);
	if (tip) w.setAttr("title", tip);
	return s;
}

/** 5.10: tingkat wilayah efektif — saat provinsi dibuka tetapi indikator hanya tersedia per provinsi, pakai tingkat provinsi. */
export function effLevel(get: (lvl: Lvl) => Ind | null, drill: string | null | undefined): Lvl {
	if (!drill) return "prov";
	const ik = get("kab");
	if (ik && [...ik.values.keys(), ...ik.suppressed].some((k) => k.startsWith(drill + "."))) return "kab";
	const ip = get("prov");
	return ip && (ip.values.has(drill) || ip.suppressed.has(drill)) ? "prov" : "kab";
}

// ------------------------------------------------------------------ baris info wilayah (popup)
export function infoRows(g: GeoStore, kode: string, r: Resolved, getInd: (key: string, lvl: Lvl) => Ind | null, compact = false): [string, string][] {
	const out: [string, string][] = [];
	const lvl: Lvl = kode.length > 2 ? "kab" : "prov";
	const kasus = kasusDs(g, r);
	if (kasus) { const ind = getInd(`ds:${kasus.id}`, lvl); const v = ind?.values.get(kode); out.push([`Kasus ${kasus.topic.replace(/ \(DEMO\)$/, "")}${kasus.demo ? " (DEMO)" : ""}`, ind?.suppressed.has(kode) ? `<${g.prefs.suppress}` : v != null ? fmt(v) : "tidak tersedia"]); }
	const nf = facCount(g, kode); out.push(["Fasilitas kesehatan", g.facsets.length ? fmt(nf) : "belum ada data"]);
	const ind = getInd(r.ind, lvl);
	if (ind) {
		const v = ind.values.get(kode);
		out.push([ind.short, ind.suppressed.has(kode) ? `<${g.prefs.suppress} (disamarkan)` : v != null ? `${fmt(v)} ${ind.unit}` : lvl === "kab" && ind.level === "kab" ? "tidak ada data" : "tidak ada data di tingkat ini"]);
		out.push(["Periode data", ind.period ?? String(ind.year)]);
		const src = ind.demo ? "DEMO (simulasi)" : compact ? ind.source.split(/\s*[(;]/)[0] : ind.source;
		out.push(["Sumber", src.length > 80 ? src.slice(0, 78) + "…" : src]);
	}
	if (!compact) { const p = popOf(kode); if (p) out.push(["Penduduk (2025)", fmt(p)]); }
	return out;
}
/** Dataset "jumlah kasus" untuk topik & tahun terpilih (bila ada). */
export function kasusDs(g: GeoStore, r: Resolved) { return r.topic !== BUILTIN_TOPIC ? dsAll(g).find((d) => d.topic === r.topic && d.year === r.year && d.measure === "kasus") : undefined; }

// ------------------------------------------------------------------ kartu statistik ringkas
export function statChips(parent: HTMLElement, g: GeoStore, ind: Ind | null, scope: string | undefined, onImport?: () => void, kasus?: Ind | null) {
	const s = summarize(g, ind, scope);
	// jumlah kasus: dari dataset kasus topik aktif (sel yang disamarkan TIDAK ikut dijumlahkan agar tidak bisa dihitung balik)
	let kTot: number | null = null; let kSup = 0;
	if (kasus) { kTot = 0; for (const [k, v] of kasus.values) if (!scope || k === scope || k.startsWith(scope + ".")) kTot += v; for (const k of kasus.suppressed) if (!scope || k.startsWith(scope + ".")) kSup++; }
	const box = parent.createDiv({ cls: "mp-geo-stats", attr: { role: "list" } });
	const chip = (icon: string, label: string, value: string, sub?: string, demo = false, on?: () => void) => {
		const c = box.createDiv({ cls: "mp-geo-stat" + (on ? " is-link" : ""), attr: { role: "listitem" } });
		setIcon(c.createSpan({ cls: "mp-geo-stat-ic", attr: { "aria-hidden": "true" } }), icon);
		const t = c.createDiv("mp-geo-stat-tw");
		t.createDiv({ cls: "mp-geo-stat-v", text: value });
		const l = t.createDiv({ cls: "mp-geo-stat-l", text: label });
		if (demo) l.createSpan({ cls: "mp-geo-chip is-demo", text: "DEMO" });
		if (sub) t.createDiv({ cls: "mp-geo-stat-s", text: sub });
		if (on) { c.setAttr("tabindex", "0"); c.setAttr("role", "button"); c.onclick = on; c.onkeydown = (e) => { if (e.key === "Enter") on(); }; }
	};
	const facDemo = g.facsets.some((x) => x.demo);
	// 5.10: tanpa data fasilitas impor → tampilkan jumlah puskesmas resmi (Kemenkes) agar kartu tidak kosong
	const pkm = !g.facsets.length && g.prefs.kmk !== false ? dsAll(g).filter((d) => d.builtin && d.topic === "Puskesmas" && d.measure === "nilai" && d.def).sort((a, b) => b.year - a.year)[0] : undefined;
	if (pkm) {
		const pv = scope ? pkm.values[scope.slice(0, 2)] : Object.values(pkm.values).reduce((a, b) => a + b, 0);
		chip("hospital", `Puskesmas ${pkm.year}`, pv != null ? fmt(pv) : "—", scope ? `${regionName(scope.slice(0, 2), true)} · Kemenkes` : "seluruh Indonesia · Kemenkes");
	} else chip("hospital", "Fasilitas kesehatan terdaftar", g.facsets.length ? fmt(s.facilities) : "—", g.facsets.length ? (scope ? regionName(scope, true) : "dari data yang diimpor") : "belum ada data · impor", facDemo, g.facsets.length ? undefined : onImport);
	chip("map", "Wilayah dengan data", ind ? fmt(s.regions) : "—", ind ? (ind.level === "kab" ? "kab/kota" : "provinsi") : undefined);
	if (kasus) chip("activity", `Jumlah kasus · ${(kasus.topic ?? "").replace(/ \(DEMO\)$/, "")} ${kasus.year}`, fmtShort(kTot ?? 0), kSup ? `tanpa ${kSup} wilayah disamarkan` : scope ? regionName(scope, true) : "seluruh Indonesia", kasus.demo);
	else if (!["akses", "lingkungan"].includes(dsAll(g).find((d) => d.topic === ind?.topic)?.kind ?? "")) chip("activity", "Jumlah kasus (dataset aktif)", "—", dsAll(g).some((d) => d.measure === "kasus") ? "topik ini tanpa data jumlah kasus" : "belum ada data kasus", false);
	chip("trophy", "Angka tertinggi", s.top ? regionName(s.top.kode, true) : "—", s.top ? `${fmt(s.top.v)} ${ind!.unit}` : undefined, !!ind?.demo);
	// 5.12: data bawaan bisa dari Profil Kesehatan 2025 atau Laporan Tematik SKI 2023
	const ski = !!ind?.builtin && /Survei Kesehatan Indonesia/.test(ind.source);
	const bv = (ind: Ind) => (ski ? `SKI ${ind.year === 2023 ? "2023" : `2023 · data ${ind.year}`}` : `Profil ${ind.year === 2025 ? "2025" : `2025 · data ${ind.year}`}`);
	chip("calendar-clock", ind?.builtin ? "Data resmi Kemenkes" : "Data diperbarui", ind ? (ind.builtin ? bv(ind) : ind.updated.length > 10 ? ind.updated.slice(0, 10) : ind.updated) : "—", ind ? (ind.demo ? "simulasi" : ind.builtin ? (ski ? "terbit 2024 · grafik per provinsi" : "terbit 1 Sep 2026 · tabel lampiran") : ind.source.split(/[;(]/)[0].slice(0, 40)) : undefined, !!ind?.demo);
	return box;
}

// ------------------------------------------------------------------ grafik SVG ringan
const NS = "http://www.w3.org/2000/svg";
function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element): SVGElementTagNameMap[K] { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); parent?.appendChild(e); return e; }
export function lineChart(parent: HTMLElement, series: { name: string; color: string; pts: [number, number][] }[], unit: string) {
	const box = parent.createDiv("mp-geo-chart");
	const all = series.flatMap((s) => s.pts); if (!all.length) { box.createDiv({ cls: "mp-geo-muted", text: "Belum ada data tren." }); return; }
	const xs = [...new Set(all.map((p) => p[0]))].sort((a, b) => a - b); const ymax = Math.max(...all.map((p) => p[1])) * 1.12 || 1;
	const W = 320, H = 150, L = 40, B = 22, T = 10, R = 10;
	const sx = (x: number) => (xs.length === 1 ? (L + W - R) / 2 : L + ((x - xs[0]) / (xs[xs.length - 1] - xs[0])) * (W - L - R));
	const sy = (y: number) => H - B - (y / ymax) * (H - B - T);
	const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Grafik tren (${unit})` });
	for (let i = 0; i <= 3; i++) { const y = (ymax / 3) * i; svgEl("line", { x1: L, x2: W - R, y1: sy(y), y2: sy(y), class: "mp-geo-grid" }, svg); const t = svgEl("text", { x: L - 4, y: sy(y) + 3, class: "mp-geo-ax", "text-anchor": "end" }, svg); t.textContent = fmtShort(y); }
	for (const x of xs) { const t = svgEl("text", { x: sx(x), y: H - 6, class: "mp-geo-ax", "text-anchor": "middle" }, svg); t.textContent = String(x); }
	for (const s of series) {
		const pts = s.pts.slice().sort((a, b) => a[0] - b[0]);
		svgEl("polyline", { points: pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" "), fill: "none", stroke: s.color, "stroke-width": 2.2 }, svg);
		for (const p of pts) { const c = svgEl("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 3.2, fill: s.color }, svg); const t = svgEl("title", {}, c); t.textContent = `${s.name} ${p[0]}: ${fmt(p[1])} ${unit}`; }
	}
	box.appendChild(svg);
	const lg = box.createDiv("mp-geo-chart-lg");
	for (const s of series) { const r = lg.createSpan("mp-geo-chart-li"); r.createSpan("mp-geo-dot").style.background = s.color; r.createSpan({ text: s.name }); }
	box.createDiv({ cls: "mp-geo-chart-u", text: unit });
}
export function barList(parent: HTMLElement, items: { label: string; v: number; color?: string; sub?: string; on?: () => void }[], unit: string) {
	const box = parent.createDiv({ cls: "mp-geo-bars", attr: { role: "list" } });
	const max = Math.max(0, ...items.map((i) => i.v)) || 1;
	for (const it of items) {
		const r = box.createDiv({ cls: "mp-geo-bar" + (it.on ? " is-link" : ""), attr: { role: "listitem" } });
		const top = r.createDiv("mp-geo-bar-h"); top.createSpan({ cls: "mp-geo-bar-l", text: it.label }); top.createSpan({ cls: "mp-geo-bar-v", text: `${fmt(it.v)}${unit ? " " + unit : ""}` });
		const tr = r.createDiv("mp-geo-bar-t"); const f = tr.createDiv("mp-geo-bar-f"); f.style.width = `${Math.max(1.5, (it.v / max) * 100)}%`; if (it.color) f.style.background = it.color;
		if (it.sub) r.createDiv({ cls: "mp-geo-bar-s", text: it.sub });
		if (it.on) { r.setAttr("tabindex", "0"); r.onclick = it.on; r.onkeydown = (e) => { if (e.key === "Enter") it.on!(); }; }
	}
	return box;
}

// ------------------------------------------------------------------ peringkat
export function ranking(parent: HTMLElement, ind: Ind | null, scope: string | undefined, onPick: (kode: string) => void, n = 10) {
	const box = parent.createDiv("mp-geo-rank");
	if (!ind) { box.createDiv({ cls: "mp-geo-muted", text: "Pilih indikator untuk melihat peringkat wilayah." }); return box; }
	const rows = [...ind.values.entries()].filter(([k]) => !scope || k.startsWith(scope + ".") || k === scope).sort((a, b) => b[1] - a[1]);
	if (!rows.length) { box.createDiv({ cls: "mp-geo-muted", text: "Tidak ada data untuk wilayah ini pada indikator terpilih." }); return box; }
	if (ind.abs) box.createDiv({ cls: "mp-geo-warn", text: "Peringkat jumlah absolut — wilayah berpenduduk banyak wajar lebih tinggi. Untuk membandingkan risiko pakai angka per 100.000 penduduk." });
	const c = classify(rows.map((r) => r[1]), 5, ind.brk, ind.brkL);
	const top = rows.slice(0, n);
	barList(box, top.map(([k, v], i) => ({ label: `${i + 1}. ${regionName(k, true)}`, v, color: ind.abs ? "#dc2626" : c.colors[Math.min(c.colors.length - 1, c.breaks.filter((b) => v >= b).length)], on: () => onPick(k) })), ind.unit);
	if (rows.length > n * 2) {
		box.createDiv({ cls: "mp-geo-rank-sep", text: `… ${rows.length - n * 2} wilayah lain …` });
		barList(box, rows.slice(-n).map(([k, v], i) => ({ label: `${rows.length - n + i + 1}. ${regionName(k, true)}`, v, color: "#94a3b8", on: () => onPick(k) })), ind.unit);
	}
	return box;
}

// ------------------------------------------------------------------ detail wilayah
export function regionDetail(parent: HTMLElement, hub: HubView, kode: string, r: Resolved, getInd: (key: string, lvl: Lvl) => Ind | null, acts: { compare?: () => void; drill?: () => void; pick?: (k: string) => void; show?: (topic: string, year: number, ind: string) => void }) {
	const g = geoStore(hub.plugin);
	const rg = region(kode); if (!rg) return;
	const lvl: Lvl = kode.length > 2 ? "kab" : "prov";
	const box = parent.createDiv("mp-geo-detail");
	const h = box.createDiv("mp-geo-det-h");
	h.createDiv({ cls: "mp-geo-det-k", text: lvl === "kab" ? `Kab/kota · ${regionName(kode.slice(0, 2))}` : "Provinsi" });
	h.createDiv({ cls: "mp-geo-det-t", text: rg.n });
	h.createDiv({ cls: "mp-geo-det-code", text: `Kode Kemendagri ${kode}` });
	const kv = box.createDiv("mp-geo-kv");
	const add = (a: string, b: string, tip?: string) => { const r2 = kv.createDiv("mp-geo-kv-r"); const l = r2.createSpan({ cls: "mp-geo-kv-a", text: a }); if (tip) l.setAttr("title", tip); r2.createSpan({ cls: "mp-geo-kv-b", text: b }); };
	const p = rg.p; const l = luasOf(kode);
	add("Penduduk", p ? `${fmt(p[2])} jiwa` : "—", SRC.penduduk);
	if (p) add("Laki-laki / perempuan", `${fmt(p[0])} / ${fmt(p[1])}`);
	add("Luas wilayah", l.v != null ? `${fmt(l.v)} km²${l.derived ? " (jumlah kab/kota)" : ""}` : "— (tidak ada di sumber)", SRC.luas);
	add("Kepadatan", p && l.v ? `${fmt(p[2] / l.v)} jiwa/km²` : "—");
	if (lvl === "prov") add("Jumlah kab/kota", fmt(Object.keys(ref().kab).filter((k) => k.startsWith(kode + ".")).length));
	if (g.facsets.length) {
		const byT = new Map<FacType, number>();
		for (const s of g.facsets) for (const f of s.items) if (f.kode && (f.kode === kode || f.kode.startsWith(kode + "."))) byT.set(f.type, (byT.get(f.type) ?? 0) + 1);
		add("Fasilitas (data impor)", byT.size ? [...byT.entries()].map(([t, n]) => `${FAC_LABEL[t]} ${n}`).join(" · ") : "0");
	}
	// indikator aktif + posisi
	const ind = getInd(r.ind, lvl);
	if (ind) {
		const sec = box.createDiv("mp-geo-det-sec"); sec.createDiv({ cls: "mp-geo-det-st", text: ind.short });
		const v = ind.values.get(kode);
		const big = sec.createDiv("mp-geo-det-big");
		big.createSpan({ cls: "mp-geo-det-num", text: ind.suppressed.has(kode) ? `<${g.prefs.suppress}` : fmt(v) });
		big.createSpan({ cls: "mp-geo-det-unit", text: ind.unit });
		if (ind.demo) big.createSpan({ cls: "mp-geo-chip is-demo", text: "DEMO" });
		if (v != null) {
			const peers = [...ind.values.entries()].filter(([k]) => k.length === kode.length && (lvl === "prov" || k.startsWith(kode.slice(0, 2) + ".")));
			const rank = peers.filter(([, x]) => x > v).length + 1;
			sec.createDiv({ cls: "mp-geo-det-s", text: `Peringkat ${rank} dari ${peers.length} ${lvl === "prov" ? "provinsi" : "kab/kota di provinsi ini"} (urut dari tertinggi)` });
		}
		sec.createDiv({ cls: "mp-geo-det-s", text: `Periode ${ind.period ?? ind.year} · ${ind.demo ? "DEMO — data simulasi" : ind.source}` });
		if (ind.note) sec.createDiv({ cls: "mp-geo-det-s", text: ind.note });
		// tren lintas tahun (topik yang sama)
		const ds = ind.dsId ? dsAll(g).find((d) => d.id === ind.dsId) : undefined;
		if (ds) {
			const same = dsAll(g).filter((d) => d.topic === ds.topic && seriesOf(d) === seriesOf(ds) && d.kind === ds.kind).sort((a, b) => a.year - b.year);
			if (same.length > 1) {
				const rate = r.ind.endsWith(":rate");
				const pts: [number, number][] = []; const nat: [number, number][] = [];
				for (const d of same) {
					const ii = getInd(`ds:${d.id}${rate ? ":rate" : ""}`, lvl); const x = ii?.values.get(kode); if (x != null) pts.push([d.year, x]);
					if (rate) { let num = 0, den = 0; for (const [k, val] of Object.entries(d.values)) { if (k.length !== (d.level === "kab" ? 5 : 2)) continue; num += val; den += d.pop?.[k] ?? popOf(k) ?? 0; } if (den) nat.push([d.year, Math.round((num / den) * 100000 * 100) / 100]); }
					else if (d.builtin && !isCount(d.measure) && d.measure !== "nilai" && d.unit.startsWith("%")) { /* persen: tanpa garis nasional (rata-rata provinsi tidak sama dengan angka nasional) */ }
				}
				const ts = box.createDiv("mp-geo-det-sec"); ts.createDiv({ cls: "mp-geo-det-st", text: `Tren ${ds.short ?? ds.topic}` });
				lineChart(ts, [{ name: regionName(kode, true), color: "#2563eb", pts }, ...(nat.length ? [{ name: "Nasional", color: "#94a3b8", pts: nat }] : [])], rate ? "per 100.000 penduduk" : ind.unit);
			}
		}
	}
	// 5.10: profil kesehatan wilayah — semua indikator lain (tahun terbaru per topik & deret), dikelompokkan per topik;
	//       ketuk baris untuk memetakan indikator itu.
	const latest = new Map<string, GeoDataset>();
	for (const d of dsAll(g)) { if (lvl === "kab" && d.level === "prov") continue; const key = `${d.topic}|${seriesOf(d)}`; const cur = latest.get(key); if (!cur || d.year > cur.year) latest.set(key, d); }
	const others = [...latest.values()].filter((d) => !ind || d.id !== ind.dsId);
	if (others.length) {
		const os = box.createDiv("mp-geo-det-sec mp-geo-prof"); os.createDiv({ cls: "mp-geo-det-st", text: lvl === "prov" ? "Profil kesehatan provinsi" : "Data lain untuk wilayah ini" });
		const byTopic = new Map<string, GeoDataset[]>();
		for (const d of others) { const l = byTopic.get(d.topic) ?? []; l.push(d); byTopic.set(d.topic, l); }
		const ord = kmkOrder(); const pos = (t: string) => { const i = ord.indexOf(t); return i < 0 ? 999 : i; };
		for (const [t, list] of [...byTopic.entries()].sort((a, b) => pos(a[0]) - pos(b[0]) || a[0].localeCompare(b[0], "id"))) {
			const tm = kmkTopic(t);
			const grp = os.createDiv("mp-geo-prof-g");
			const gh = grp.createDiv("mp-geo-prof-h"); gh.createSpan({ cls: "mp-geo-prof-e", text: tm?.ic ?? "📊" }); gh.createSpan({ cls: "mp-geo-prof-t", text: t });
			// 5.10: dari angka wilayah langsung ke materinya
			const dz0 = tm?.dz.find((id) => DISEASES.some((x) => x.id === id));
			if (dz0) { const lb = gh.createEl("button", { cls: "mp-geo-prof-learn", attr: { type: "button", title: `Buka materi: ${DISEASES.find((x) => x.id === dz0)!.name}`, "aria-label": `Buka materi ${t}` } }); setIcon(lb.createSpan({ attr: { "aria-hidden": "true" } }), "book-open"); lb.createSpan({ text: "Materi" }); lb.onclick = () => openDisease(hub, dz0); }
			for (const d of list.sort((a, b) => (a.ord ?? 9) - (b.ord ?? 9))) {
				const ii = getInd(`ds:${d.id}`, lvl); const v = ii?.values.get(kode);
				const rr = grp.createEl("button", { cls: "mp-geo-kv-r mp-geo-prof-r", attr: { type: "button", title: `Petakan: ${d.label ?? MEASURE_LABEL[d.measure]}` } });
				rr.createSpan({ cls: "mp-geo-kv-a", text: `${d.short ?? MEASURE_LABEL[d.measure]} · ${d.year}` });
				rr.createSpan({ cls: "mp-geo-kv-b", text: ii?.suppressed.has(kode) ? `<${g.prefs.suppress}` : v != null ? `${fmt(v)} ${d.unit}` : "—" });
				if (d.demo) rr.createSpan({ cls: "mp-geo-chip is-demo", text: "DEMO" });
				if (acts.show) rr.onclick = () => acts.show!(d.topic, d.year, `ds:${d.id}`); else rr.disabled = true;
			}
		}
	}
	const a = box.createDiv("mp-geo-det-a");
	if (acts.drill && lvl === "prov") dsBtn(a, "Lihat kab/kota", { icon: "zoom-in", size: "sm", variant: "soft", on: acts.drill });
	if (acts.compare) dsBtn(a, g.prefs.compare.includes(kode) ? "Sudah dibandingkan" : "Bandingkan", { icon: "git-compare", size: "sm", variant: "ghost", on: acts.compare });
	if (lvl === "prov" && acts.pick) {
		const ks = box.createDiv("mp-geo-det-sec"); ks.createDiv({ cls: "mp-geo-det-st", text: "Kab/kota" });
		const list = ks.createDiv("mp-geo-kablist");
		for (const k of Object.keys(ref().kab).filter((x) => x.startsWith(kode + "."))) { const b = list.createEl("button", { cls: "mp-geo-kab", text: regionName(k, true) }); b.onclick = () => acts.pick!(k); }
	}
}

// ------------------------------------------------------------------ laci "Kelola data GeoHealth"
const TOPIC_HINTS = ["Tuberkulosis", "Demam berdarah dengue", "Malaria", "Pneumonia", "Diabetes melitus", "Hipertensi", "Stunting", "Imunisasi dasar lengkap", "Akses air minum layak", "Sanitasi layak", "Kualitas udara (PM2.5)", "Kejadian banjir"];
const UNIT_OF: Record<GeoMeasure, string> = { kasus: "kasus", kematian: "kematian", insidensi: "per 100.000 penduduk", prevalensi: "%", cfr: "%", cakupan: "%", persen: "%", nilai: "" };
function download(name: string, text: string) {
	try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); window.setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return true; } catch { return false; }
}
function readFile(input: HTMLInputElement): Promise<string> {
	return new Promise((res, rej) => { const f = input.files?.[0]; if (!f) { res(""); return; } const r = new FileReader(); r.onload = () => res(String(r.result ?? "")); r.onerror = () => rej(r.error); r.readAsText(f); });
}

export function openDataManager(hub: HubView, onChange: () => void, focus?: "ind" | "fac" | "demo") {
	const root = hub.contentEl;
	dsDrawer(root, "Kelola data GeoHealth", (body, close) => {
		const g = geoStore(hub.plugin);
		const save = () => { hub.plugin.requestSave(); onChange(); };
		body.addClass("mp-geo-dm");
		const intro = body.createDiv("mp-geo-dm-intro");
		intro.createDiv({ text: "MedPro hanya memetakan data AGREGAT per wilayah — tidak ada identitas, alamat, atau titik lokasi pasien. Data tersimpan lokal di perangkat ini." });

		// --- daftar data
		const list = body.createDiv("mp-geo-dm-sec");
		list.createEl("h3", { text: "Data yang dipakai peta" });
		const builtin = list.createDiv("mp-geo-dm-item is-builtin");
		builtin.createDiv({ cls: "mp-geo-dm-t", text: "Bawaan: batas wilayah, penduduk & luas" });
		builtin.createDiv({ cls: "mp-geo-dm-s", text: `38 provinsi · 514 kab/kota. ${SRC.kode}; ${SRC.luas}.` });
		// 5.10: data resmi Kemenkes bawaan
		{
			const on = g.prefs.kmk !== false;
			const kd = list.createDiv("mp-geo-dm-item is-builtin is-kmk");
			const kt = kd.createDiv("mp-geo-dm-t"); kt.createSpan({ text: "Bawaan: data epidemiologi resmi Kemenkes" }); kt.createSpan({ cls: "mp-geo-chip is-kmk", text: "RESMI" });
			const all = kmkDatasets(); const tps = [...new Set(all.map((d) => d.topic))];
			const yrs = all.map((d) => d.year);
			kd.createDiv({ cls: "mp-geo-dm-s", text: `${tps.length} topik · ${all.length} tabel indikator · 38 provinsi · ${Math.min(...yrs)}–${Math.max(...yrs)}.` });
			// 5.12: dua sumber — Profil Kesehatan Indonesia 2025 & Laporan Tematik SKI 2023
			for (const ks of kmkSources()) {
				const mine = all.filter((d) => d.source.startsWith(ks.name.split(",")[0].split(":")[0]));
				const tt = [...new Set(mine.map((d) => d.topic))];
				const row = kd.createDiv({ cls: "mp-geo-dm-s" });
				row.createEl("b", { text: ks.name });
				row.appendText(` (terbit ${ks.published.split("-").reverse().join("-")}) — ${/Survei Kesehatan Indonesia/.test(ks.name) ? "grafik per provinsi" : "tabel lampiran per provinsi"}: ${tt.join(" · ")}. `);
				row.createEl("a", { cls: "mp-geo-link", text: "Buka sumber", attr: { href: ks.url, target: "_blank", rel: "noopener" } });
			}
			const ka = kd.createDiv("mp-geo-dm-a");
			dsBtn(ka, on ? "Sembunyikan data Kemenkes" : "Tampilkan data Kemenkes", { icon: on ? "eye-off" : "eye", size: "sm", variant: on ? "ghost" : "soft", on: () => { g.prefs.kmk = !on; save(); close(); openDataManager(hub, onChange); } });
		}
		if (!g.datasets.length && !g.facsets.length) list.createDiv({ cls: "mp-geo-muted", text: "Belum ada data impor atau fasilitas. Impor CSV di bawah (mis. data dinkes kab/kota), atau muat contoh DEMO untuk mencoba." });
		const kinds: GeoKind[] = ["penyakit", "publik", "lingkungan", "akses"];
		for (const k of kinds) {
			const ds = g.datasets.filter((d) => d.kind === k).sort((a, b) => a.topic.localeCompare(b.topic) || b.year - a.year);
			if (!ds.length) continue;
			list.createDiv({ cls: "mp-geo-dm-k", text: KIND_LABEL[k] });
			for (const d of ds) {
				const it = list.createDiv("mp-geo-dm-item");
				const t = it.createDiv("mp-geo-dm-t"); t.createSpan({ text: `${d.topic} · ${MEASURE_LABEL[d.measure]} · ${d.year}` }); if (d.demo) t.createSpan({ cls: "mp-geo-chip is-demo", text: "DEMO" });
				it.createDiv({ cls: "mp-geo-dm-s", text: `${Object.keys(d.values).length} ${d.level === "kab" ? "kab/kota" : "provinsi"} · ${d.unit} · ${d.source}${d.updated ? ` · diperbarui ${d.updated}` : ""}` });
				const x = it.createEl("button", { cls: "mp-geo-dm-x", attr: { "aria-label": `Hapus ${d.topic} ${d.year}`, title: "Hapus" } }); setIcon(x, "trash-2");
				x.onclick = async () => { if (!(await dsConfirm(root, { title: "Hapus data?", message: `${d.topic} ${d.year} (${MEASURE_LABEL[d.measure]}) akan dihapus dari peta.`, confirm: "Hapus", danger: true }))) return; g.datasets = g.datasets.filter((y) => y.id !== d.id); save(); close(); openDataManager(hub, onChange); };
			}
		}
		if (g.facsets.length) {
			list.createDiv({ cls: "mp-geo-dm-k", text: "Fasilitas kesehatan" });
			for (const s of g.facsets) {
				const it = list.createDiv("mp-geo-dm-item");
				const t = it.createDiv("mp-geo-dm-t"); t.createSpan({ text: `${s.name} · ${fmt(s.items.length)} titik` }); if (s.demo) t.createSpan({ cls: "mp-geo-chip is-demo", text: "DEMO" });
				it.createDiv({ cls: "mp-geo-dm-s", text: `${s.source}${s.updated ? ` · diperbarui ${s.updated}` : ""}` });
				const x = it.createEl("button", { cls: "mp-geo-dm-x", attr: { "aria-label": `Hapus ${s.name}`, title: "Hapus" } }); setIcon(x, "trash-2");
				x.onclick = async () => { if (!(await dsConfirm(root, { title: "Hapus data fasilitas?", message: `${s.name} (${s.items.length} titik) akan dihapus.`, confirm: "Hapus", danger: true }))) return; g.facsets = g.facsets.filter((y) => y.id !== s.id); save(); close(); openDataManager(hub, onChange); };
			}
		}

		// --- impor indikator
		const imp = body.createDiv("mp-geo-dm-sec"); if (focus === "ind") imp.addClass("is-focus");
		imp.createEl("h3", { text: "Impor data indikator (CSV)" });
		imp.createDiv({ cls: "mp-geo-dm-s", text: "Kolom: kode (kode Kemendagri/BPS, mis. 32 atau 32.73/3273) atau nama wilayah, nilai; opsional: tahun (boleh banyak tahun), penduduk (penyebut dari sumber yang sama). Pemisah koma/titik koma; angka 1.234,5 atau 1234.5." });
		const form = imp.createDiv("mp-geo-form");
		const fld = (label: string, el: (w: HTMLElement) => HTMLElement, req = false) => { const w = form.createEl("label", { cls: "mp-geo-f" }); w.createSpan({ cls: "mp-geo-f-l", text: label + (req ? " *" : "") }); return el(w); };
		const kindS = fld("Kelompok lapisan", (w) => { const s = w.createEl("select", { cls: "dropdown" }); for (const k of kinds) s.createEl("option", { text: KIND_LABEL[k], attr: { value: k } }); return s; }) as HTMLSelectElement;
		const topicI = fld("Topik / penyakit / indikator", (w) => { const i = w.createEl("input", { type: "text", attr: { list: "mp-geo-topics", placeholder: "mis. Tuberkulosis" } }); const dl = w.createEl("datalist", { attr: { id: "mp-geo-topics" } }); for (const t of [...new Set([...TOPIC_HINTS, ...topics(g)])]) dl.createEl("option", { attr: { value: t } }); return i; }, true) as HTMLInputElement;
		const measS = fld("Jenis ukuran", (w) => { const s = w.createEl("select", { cls: "dropdown" }); for (const m of Object.keys(MEASURE_LABEL) as GeoMeasure[]) s.createEl("option", { text: `${MEASURE_LABEL[m]}${isCount(m) ? " (angka absolut)" : ""}`, attr: { value: m } }); return s; }) as HTMLSelectElement;
		const unitI = fld("Satuan", (w) => w.createEl("input", { type: "text", value: "kasus" })) as HTMLInputElement;
		measS.onchange = () => { unitI.value = UNIT_OF[measS.value as GeoMeasure]; measTip.setText(MEASURE_TIP[measS.value] ?? ""); };
		const lvlS = fld("Tingkat wilayah", (w) => { const s = w.createEl("select", { cls: "dropdown" }); s.createEl("option", { text: "Provinsi (38)", attr: { value: "prov" } }); s.createEl("option", { text: "Kabupaten/kota (514)", attr: { value: "kab" } }); return s; }) as HTMLSelectElement;
		const yearI = fld("Tahun (bila tidak ada kolom tahun)", (w) => w.createEl("input", { type: "number", value: String(new Date().getFullYear() - 1), attr: { min: "1990", max: "2100" } })) as HTMLInputElement;
		const perI = fld("Periode (opsional)", (w) => w.createEl("input", { type: "text", attr: { placeholder: "mis. Januari–Desember 2024" } })) as HTMLInputElement;
		const srcI = fld("Sumber data", (w) => w.createEl("input", { type: "text", attr: { placeholder: "mis. Profil Kesehatan Indonesia 2024, Kemenkes RI — Tabel 7.2" } }), true) as HTMLInputElement;
		const urlI = fld("Tautan sumber (opsional)", (w) => w.createEl("input", { type: "url", attr: { placeholder: "https://…" } })) as HTMLInputElement;
		const updI = fld("Tanggal pembaruan sumber", (w) => w.createEl("input", { type: "date" })) as HTMLInputElement;
		const measTip = imp.createDiv({ cls: "mp-geo-dm-tip", text: MEASURE_TIP.kasus });
		const fileI = imp.createEl("input", { type: "file", attr: { accept: ".csv,.txt,.tsv,text/csv", "aria-label": "Pilih berkas CSV" } });
		const area = imp.createEl("textarea", { cls: "mp-geo-ta", attr: { rows: "4", placeholder: "…atau tempel isi CSV di sini (kode,nama,nilai)" } });
		const tpl = imp.createDiv("mp-geo-dm-a");
		dsBtn(tpl, "Templat provinsi", { icon: "download", size: "sm", variant: "ghost", on: () => { if (!download("templat-provinsi.csv", templateCsv("prov"))) void navigator.clipboard.writeText(templateCsv("prov")).then(() => dsToast(root, "Templat disalin ke papan klip.", { kind: "success" })); } });
		dsBtn(tpl, "Templat kab/kota", { icon: "download", size: "sm", variant: "ghost", on: () => { if (!download("templat-kabkota.csv", templateCsv("kab"))) void navigator.clipboard.writeText(templateCsv("kab")).then(() => dsToast(root, "Templat disalin ke papan klip.", { kind: "success" })); } });
		const rep = imp.createDiv("mp-geo-dm-rep");
		dsBtn(imp.createDiv("mp-geo-dm-a"), "Periksa & simpan", { icon: "check", variant: "primary", on: async () => {
			rep.empty();
			const text = (await readFile(fileI)) || area.value;
			const topic = topicI.value.trim(); const source = srcI.value.trim();
			if (!topic || !source || !text.trim()) { rep.createDiv({ cls: "mp-geo-warn", text: "Topik, sumber data, dan isi CSV wajib diisi — data tanpa sumber tidak dapat diverifikasi." }); throw new Error("form"); }
			const lvl = lvlS.value as Lvl;
			const res = importValues(text, lvl);
			const yearsN = res.years.size; const ok = Object.keys(res.values).length + [...res.years.values()].reduce((a, m) => a + Object.keys(m).length, 0);
			if (!ok) { rep.createDiv({ cls: "mp-geo-warn", text: `Tidak ada baris yang bisa dipakai. ${res.skipped.slice(0, 3).join(" · ")}` }); throw new Error("empty"); }
			const base = { kind: kindS.value as GeoKind, topic, measure: measS.value as GeoMeasure, unit: unitI.value.trim(), level: lvl, period: perI.value.trim() || undefined, source, url: urlI.value.trim() || undefined, updated: updI.value || new Date().toISOString().slice(0, 10), added: Date.now(), pop: Object.keys(res.pop).length ? res.pop : undefined };
			const add = (year: number, values: Record<string, number>) => { g.datasets = g.datasets.filter((d) => !(d.topic === topic && d.measure === base.measure && d.year === year && d.level === lvl && !d.demo)); g.datasets.push({ id: uid(), ...base, year, values }); };
			if (Object.keys(res.values).length) add(Number(yearI.value) || new Date().getFullYear(), res.values);
			for (const [y, m] of res.years) add(y, m);
			save();
			rep.createDiv({ cls: "mp-geo-ok", text: `Tersimpan: ${ok} nilai${yearsN ? ` dalam ${yearsN} tahun` : ""} dari ${res.rows} baris.${res.skipped.length ? ` ${res.skipped.length} baris dilewati.` : ""}` });
			if (res.skipped.length) { const ul = rep.createEl("ul", "mp-geo-skip"); for (const s of res.skipped.slice(0, 8)) ul.createEl("li", { text: s }); }
			const total = allCodes(lvl).length; const cov = Object.keys(res.values).length || Math.max(...[...res.years.values()].map((m) => Object.keys(m).length));
			if (cov < total) rep.createDiv({ cls: "mp-geo-dm-s", text: `${cov} dari ${total} ${lvl === "kab" ? "kab/kota" : "provinsi"} berisi data; sisanya tampil "tidak ada data".` });
		} });

		// --- impor fasilitas
		const fac = body.createDiv("mp-geo-dm-sec"); if (focus === "fac") fac.addClass("is-focus");
		fac.createEl("h3", { text: "Impor fasilitas kesehatan (CSV)" });
		fac.createDiv({ cls: "mp-geo-dm-s", text: "Kolom: nama, lat (lintang), lon (bujur); opsional: jenis (rs/puskesmas/klinik/apotek/lab), kode kab/kota, alamat. Titik di luar Indonesia ditolak; kab/kota ditentukan otomatis dari koordinat bila kode kosong." });
		const ff = fac.createDiv("mp-geo-form");
		const fN = ff.createEl("label", { cls: "mp-geo-f" }); fN.createSpan({ cls: "mp-geo-f-l", text: "Nama kumpulan data *" }); const fName = fN.createEl("input", { type: "text", attr: { placeholder: "mis. Faskes Dinkes Kab. X 2025" } });
		const fS = ff.createEl("label", { cls: "mp-geo-f" }); fS.createSpan({ cls: "mp-geo-f-l", text: "Sumber *" }); const fSrc = fS.createEl("input", { type: "text", attr: { placeholder: "mis. Data SIMPUS/SATUSEHAT Dinkes, ekspor 2025-06" } });
		const fU = ff.createEl("label", { cls: "mp-geo-f" }); fU.createSpan({ cls: "mp-geo-f-l", text: "Tanggal pembaruan" }); const fUpd = fU.createEl("input", { type: "date" });
		const fFile = fac.createEl("input", { type: "file", attr: { accept: ".csv,.txt,.tsv,text/csv", "aria-label": "Pilih berkas CSV fasilitas" } });
		const fArea = fac.createEl("textarea", { cls: "mp-geo-ta", attr: { rows: "3", placeholder: FAC_TEMPLATE } });
		const fRep = fac.createDiv("mp-geo-dm-rep");
		const fa = fac.createDiv("mp-geo-dm-a");
		dsBtn(fa, "Templat", { icon: "download", size: "sm", variant: "ghost", on: () => { if (!download("templat-fasilitas.csv", FAC_TEMPLATE)) void navigator.clipboard.writeText(FAC_TEMPLATE); } });
		dsBtn(fa, "Periksa & simpan", { icon: "check", variant: "primary", on: async () => {
			fRep.empty();
			const text = (await readFile(fFile)) || fArea.value;
			if (!fName.value.trim() || !fSrc.value.trim() || !text.trim()) { fRep.createDiv({ cls: "mp-geo-warn", text: "Nama, sumber, dan isi CSV wajib diisi." }); throw new Error("form"); }
			const r = importFacilities(text);
			if (!r.items.length) { fRep.createDiv({ cls: "mp-geo-warn", text: `Tidak ada titik valid. ${r.skipped.slice(0, 3).join(" · ")}` }); throw new Error("empty"); }
			g.facsets.push({ id: uid(), name: fName.value.trim(), source: fSrc.value.trim(), updated: fUpd.value || new Date().toISOString().slice(0, 10), added: Date.now(), items: r.items });
			g.prefs.layers.fac = true; save();
			fRep.createDiv({ cls: "mp-geo-ok", text: `Tersimpan ${r.items.length} fasilitas dari ${r.rows} baris.${r.skipped.length ? ` ${r.skipped.length} dilewati.` : ""}` });
			if (r.skipped.length) { const ul = fRep.createEl("ul", "mp-geo-skip"); for (const s of r.skipped.slice(0, 6)) ul.createEl("li", { text: s }); }
		} });

		// --- DEMO
		const dm = body.createDiv("mp-geo-dm-sec"); if (focus === "demo") dm.addClass("is-focus");
		dm.createEl("h3", { text: "Contoh DEMO" });
		dm.createDiv({ cls: "mp-geo-dm-s", text: "Angka & titik SIMULASI untuk mencoba fitur (3 penyakit × 3 tahun per kab/kota, 1 cakupan per provinsi, ±1.000 titik fasilitas acak). Semua bertanda DEMO di peta, legenda, dan statistik — jangan dipakai untuk keputusan." });
		const da = dm.createDiv("mp-geo-dm-a");
		if (!hasDemo(g)) dsBtn(da, "Muat contoh DEMO", { icon: "flask-conical", variant: "soft", on: () => { const r = makeDemo(g); g.prefs.layers.fac = true; save(); dsToast(root, `DEMO dimuat: ${r.ds} data indikator, ${r.fac} titik fasilitas simulasi.`, { kind: "info" }); close(); } });
		else dsBtn(da, "Hapus semua DEMO", { icon: "trash-2", variant: "danger", on: () => { clearDemo(g); save(); dsToast(root, "Data DEMO dihapus.", { kind: "success" }); close(); } });

		// --- privasi & peta dasar
		const pv = body.createDiv("mp-geo-dm-sec");
		pv.createEl("h3", { text: "Privasi & peta dasar" });
		const sup = pv.createEl("label", { cls: "mp-geo-f is-inline" }); sup.createSpan({ cls: "mp-geo-f-l", text: "Samarkan jumlah kasus/kematian di bawah" });
		const supI = sup.createEl("input", { type: "number", value: String(g.prefs.suppress), attr: { min: "0", max: "20", "aria-label": "Ambang penyamaran" } });
		supI.onchange = () => { g.prefs.suppress = Math.max(0, Math.min(20, Math.round(Number(supI.value) || 0))); save(); };
		pv.createDiv({ cls: "mp-geo-dm-s", text: "Nilai 1 sampai ambang−1 ditampilkan \"<ambang\" dan tidak diwarnai, agar kelompok kecil tidak dapat dikenali ulang. 0 = nonaktif." });
		const bm = pv.createDiv("mp-geo-radio");
		const opt = (v: "off" | "ofm", t: string, s: string) => { const l = bm.createEl("label", { cls: "mp-geo-radio-o" }); const i = l.createEl("input", { type: "radio", attr: { name: "mp-geo-bm", value: v } }); i.checked = g.prefs.basemap === v; i.onchange = () => { g.prefs.basemap = v; save(); }; const tw = l.createDiv(); tw.createDiv({ cls: "mp-geo-dm-t", text: t }); tw.createDiv({ cls: "mp-geo-dm-s", text: s }); };
		opt("off", "Tanpa internet (bawaan)", "Hanya batas wilayah & data MedPro. Tidak ada permintaan ke server luar.");
		opt("ofm", "Peta dasar OpenFreeMap (online)", "Menampilkan jalan, kota & nama tempat dari tiles.openfreemap.org (data © OpenStreetMap). Butuh internet; server tersebut menerima permintaan ubin peta.");
	});
}
