/**
 * MedPro 5.10 — kartu "Data Indonesia" (Kemenkes) yang menghubungkan materi dengan peta GeoHealth:
 * dipakai di halaman penyakit, bagian klinis, dan pencarian. Ketuk topik → peta terbuka langsung di topik itu.
 */
import { setIcon } from "obsidian";
import type { MedHubView as HubView, Page } from "../hub-view";
import { buildInd, defaultInd, dsAll, fmt, geoStore, regionName, searchRegions, yearsOf } from "./data";
import { kmkNational, kmkTopic, srcShort } from "./kemenkes";

/** Halaman GeoHealth yang paling cocok untuk satu topik. */
export function geoPageFor(hub: HubView, topic: string): Page {
	const k = dsAll(geoStore(hub.plugin)).find((d) => d.topic === topic)?.kind;
	return k === "penyakit" ? "mgeopenyakit" : k === "lingkungan" ? "mgeoling" : k === "akses" ? "mgeofaskes" : "mgeo";
}
/** Buka peta GeoHealth langsung pada topik (opsional: wilayah & indikator). */
export function openGeoTopic(hub: HubView, topic: string, o: { region?: string; ind?: string; year?: number } = {}) {
	const g = geoStore(hub.plugin);
	const isNat = kmkNational().some(([t]) => t === topic);
	g.prefs.page = { ...g.prefs.page, topic: isNat ? g.prefs.page.topic : topic, year: o.year, ind: o.ind, region: o.region ?? g.prefs.page.region };
	hub.plugin.requestSave();
	hub.navigate(isNat ? "mgeopenyakit" : geoPageFor(hub, topic));
}

interface EpiOpt { title?: string; sub?: string; max?: number }
/** Kartu ringkas: tiap topik = angka nasional + 3 provinsi tertinggi; ketuk untuk membuka peta. */
export function epiCard(hub: HubView, host: HTMLElement, topics: string[], o: EpiOpt = {}): HTMLElement | null {
	const g = geoStore(hub.plugin);
	if (g.prefs.kmk === false) return null;
	const nat = new Map(kmkNational());
	const ts = [...new Set(topics)].filter((t) => dsAll(g).some((d) => d.topic === t) || nat.has(t)).slice(0, o.max ?? 6);
	if (!ts.length) return null;
	const card = host.createDiv("mp-epi");
	const h = card.createDiv("mp-epi-h");
	setIcon(h.createDiv({ cls: "mp-epi-ic", attr: { "aria-hidden": "true" } }), "map");
	const ht = h.createDiv();
	ht.createDiv({ cls: "mp-epi-t", text: o.title ?? "Data Indonesia" });
	const allNat = ts.every((t) => nat.has(t));
	ht.createDiv({ cls: "mp-epi-s", text: allNat ? "Angka nasional resmi Kemenkes — tabel per provinsi belum tersedia" : o.sub ?? "Epidemiologi resmi Kemenkes per provinsi — ketuk untuk membuka peta" });
	const list = card.createDiv("mp-epi-list");
	for (const t of ts) {
		const tm = kmkTopic(t) ?? nat.get(t);
		const b = list.createEl("button", { cls: "mp-epi-it", attr: { type: "button", "aria-label": `Buka peta ${t}` } });
		const bh = b.createDiv("mp-epi-it-h");
		bh.createSpan({ cls: "mp-epi-it-e", text: tm?.ic ?? "📊" }); bh.createSpan({ text: nat.has(t) ? `${t} (nasional)` : t });
		setIcon(bh.createSpan({ cls: "mp-epi-it-go", attr: { "aria-hidden": "true" } }), "map-pinned");
		const head = tm?.nat?.[0];
		if (head) { const v = b.createDiv("mp-epi-it-v"); v.createSpan({ cls: "mp-epi-it-n", text: head[1] }); v.createSpan({ cls: "mp-epi-it-u", text: head[0] }); }
		if (!nat.has(t)) {
			const y = yearsOf(g, t)[0]; const key = defaultInd(g, t, y);
			const ind = key ? buildInd(g, key, "prov") : null;
			if (ind && ind.values.size) {
				const rows = [...ind.values.entries()].sort((a, c) => c[1] - a[1]).slice(0, 3); const max = rows[0]?.[1] || 1;
				const top = b.createDiv("mp-epi-top");
				top.createDiv({ cls: "mp-epi-it-u", text: `Tertinggi · ${ind.short} ${ind.year}` });
				for (const [k, v] of rows) {
					const r = top.createDiv("mp-epi-bar");
					const l = r.createDiv("mp-epi-bar-l"); l.createSpan({ cls: "mp-epi-bar-n", text: regionName(k, true) });
					l.createDiv("mp-epi-bar-t").createDiv("mp-epi-bar-f").style.width = `${Math.max(4, (v / max) * 100)}%`;
					r.createSpan({ cls: "mp-epi-bar-v", text: fmt(v) });
				}
			}
		} else b.createDiv({ cls: "mp-epi-it-u", text: "Belum ada tabel per provinsi — lihat ringkasan nasional di peta" });
		b.onclick = () => openGeoTopic(hub, t);
	}
	// 5.12: sumber per topik (Profil Kesehatan 2025 / SKI 2023 / angka nasional)
	const srcs: string[] = [];
	for (const t of ts) { const s = nat.has(t) ? nat.get(t)!.src : kmkTopic(t)?.src; if (s && !srcs.includes(s)) srcs.push(s); }
	card.createDiv({ cls: "mp-epi-src", text: `Sumber: ${srcs.map((s) => (/Survei Kesehatan Indonesia/.test(s) ? `${s} (grafik per provinsi)` : /Profil Kesehatan/.test(s) ? `${s} (tabel lampiran per provinsi)` : s)).join("; ")}.` });
	void srcShort;
	return card;
}

// ------------------------------------------------------------------ pencarian global (Ctrl K): topik peta & wilayah
const ALIAS: Record<string, string> = {
	Tuberkulosis: "tb tbc tuberkulosis tuberculosis paru kp cnr treatment coverage", Malaria: "malaria api plasmodium anopheles eliminasi",
	HIV: "hiv aids odhiv arv", Kusta: "kusta lepra morbus hansen ncdr pb mb", "Pneumonia balita": "pneumonia balita ispa anak",
	Leptospirosis: "leptospirosis lepto weil tikus", Filariasis: "filariasis kaki gajah filaria tas", "Kematian ibu": "kematian ibu aki maternal hamil nifas",
	"Imunisasi dasar lengkap": "imunisasi idl vaksin vaksinasi bayi", Puskesmas: "puskesmas faskes fasilitas kesehatan rawat inap",
	"Air minum layak": "air minum bersih layak", "Sanitasi layak": "sanitasi jamban layak", "Rumah layak huni": "rumah layak huni perumahan",
	"Demam berdarah dengue": "dbd dengue demam berdarah",
	// 5.12: SKI 2023
	"Stunting balita": "stunting pendek gizi balita tb/u ssgi ski gagal tumbuh", Hipertensi: "hipertensi darah tinggi tekanan darah ht ptm ski riskesdas",
	"Diabetes melitus": "diabetes dm kencing manis gula darah ptm ski riskesdas", Depresi: "depresi jiwa mental kesehatan jiwa mini ski",
	"Kesehatan gigi & mulut": "gigi mulut karies gigi berlubang gusi ski", "Antimikroba tanpa resep": "antibiotik antimikroba amr resistensi tanpa resep ski",
	"Jaminan kesehatan": "jkn bpjs jaminan kesehatan asuransi ski",
};
export interface GeoHit { t: string; s: string; ic: string; c: string; go: () => void; svg?: string }
export function geoSearch(hub: HubView, Q: string): GeoHit[] {
	const g = geoStore(hub.plugin);
	if (g.prefs.kmk === false) return [];
	const q = Q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); if (q.length < 2) return [];
	const ws = q.split(/\s+/);
	const out: GeoHit[] = [];
	const nat = new Map(kmkNational());
	for (const t of [...new Set([...dsAll(g).map((d) => d.topic), ...nat.keys()])]) {
		const hay = `${t} ${ALIAS[t] ?? ""} peta`.toLowerCase();
		if (!ws.every((w) => hay.includes(w))) continue;
		const tm = kmkTopic(t) ?? nat.get(t);
		out.push({ t: `Peta ${t}`, s: tm?.nat?.[0] ? `${tm.nat[0][0]}: ${tm.nat[0][1]} · per provinsi` : "Data Kemenkes per provinsi", ic: tm?.ic ?? "🗺️", c: "#0ea5e9", go: () => openGeoTopic(hub, t) });
	}
	if (q.length >= 3) {
		// wilayah (provinsi/kab/kota)
		try {
			for (const h of searchRegions(Q, 3)) out.push({ t: h.nama, s: h.lvl === "prov" ? "Provinsi · profil kesehatan di peta" : `Kab/kota · ${regionName(h.prov, true)}`, ic: "📍", c: "#0ea5e9", go: () => { const gg = geoStore(hub.plugin); gg.prefs.page = { ...gg.prefs.page, region: h.kode }; hub.plugin.requestSave(); hub.navigate("mgeo"); } });
		} catch { /* */ }
	}
	return out.slice(0, 6);
}
