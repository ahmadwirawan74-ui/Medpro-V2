/**
 * MedPro 5.5 — GeoHealth: data wilayah, indikator, penyimpanan, impor CSV, dan contoh DEMO.
 *
 * Sumber bawaan (nyata, terverifikasi — rincian di assets/geo/SUMBER-DATA.md):
 *  • Geometri batas 38 provinsi & 514 kab/kota: repositori Alf-Anas/batas-administrasi-indonesia (pembaruan
 *    13-06-2023) yang diekstrak dari portal GIS Kemendagri (Dukcapil) & BIG; disederhanakan MedPro dengan topologi
 *    bersama (batas tetangga identik, tanpa celah). Batas bersifat indikatif — bukan rujukan hukum.
 *  • Kode & nama wilayah, jumlah penduduk: Kepmendagri No 300.2.2-2138 Tahun 2025 (via cahyadsn/wilayah, MIT).
 *  • Luas wilayah: BIG, Surat Deputi IGD No B-16.10/DIGD-BIG/IGD.04.04/12/2024 (via cahyadsn/wilayah, MIT).
 * 5.10: data epidemiologi resmi Kemenkes (Profil Kesehatan Indonesia 2025, 13 topik × 38 provinsi, 2021–2025) dibundel
 *  sebagai data bawaan (lihat kemenkes.ts). Data lain tetap bisa diimpor sendiri (CSV) dengan metadata sumber wajib,
 *  atau dicoba dengan contoh DEMO yang selalu berlabel DEMO. Titik fasilitas kesehatan tetap tidak dibundel.
 */
import type MedProPlugin from "../main";
import LO from "../../assets/geo/idn-lo.json?gzb64";
import { gunzipSync, strFromU8 } from "fflate";
import { aset } from "../paket-dasar";
import REFZ from "../../assets/geo/idn-ref.json?gzb64";
import { gunzipText } from "./lib";
import { kmkDatasets, kmkOrder } from "./kemenkes";
import type { FacType, GeoDataset, GeoFacSet, GeoFacility, GeoKind, GeoMeasure, GeoRef, GeoSel, GeoStore, Lvl, RegionRef } from "./types";

// ------------------------------------------------------------------ sumber
export const SRC = {
	batas: "Batas wilayah: Alf-Anas/batas-administrasi-indonesia (13-06-2023; diekstrak dari portal GIS Kemendagri & BIG) — disederhanakan MedPro",
	penduduk: "Kepmendagri No 300.2.2-2138 Tahun 2025 (jumlah penduduk per wilayah)",
	luas: "Luas wilayah: BIG, Surat Deputi IGD No B-16.10/DIGD-BIG/IGD.04.04/12/2024",
	kode: "Kode & nama wilayah: Kepmendagri No 300.2.2-2138 Tahun 2025",
	ofm: "Peta dasar online: OpenFreeMap (© OpenMapTiles, data © OpenStreetMap contributors)",
};
/** Batas navigasi peta: Indonesia + sedikit ruang (Sabang–Merauke, Miangas–Rote). */
export const IDN_BOUNDS: [[number, number], [number, number]] = [[94.6, -11.4], [141.4, 6.4]];
export const IDN_MAX: [[number, number], [number, number]] = [[86, -18], [150, 13]];

// ------------------------------------------------------------------ rujukan wilayah
let REF: GeoRef | null = null;
export function ref(): GeoRef { return (REF ??= JSON.parse(gunzipText(REFZ)) as GeoRef); }
export const lvlOf = (kode: string): Lvl => (kode.length > 2 ? "kab" : "prov");
export function region(kode: string): RegionRef | undefined { const R = ref(); return kode.length > 2 ? R.kab[kode] : R.prov[kode]; }
export function regionName(kode: string, short = false): string {
	const r = region(kode); if (!r) return kode;
	if (!short) return r.n;
	return r.n.replace(/^Kabupaten /, "Kab. ").replace(/^Kota Administrasi /, "Kota ").replace(/^Daerah Khusus Ibukota /, "DKI ").replace(/^Daerah Istimewa /, "DI ");
}
export const provOf = (kode: string) => kode.slice(0, 2);
export const kabsOf = (prov: string) => Object.keys(ref().kab).filter((k) => k.startsWith(prov + "."));
export const allCodes = (lvl: Lvl) => Object.keys(ref()[lvl]).sort();

/** Luas provinsi: bila sumber kosong (mis. DKI Jakarta), dijumlahkan dari kab/kota bila semuanya tersedia. */
export function luasOf(kode: string): { v: number | null; derived: boolean } {
	const r = region(kode); if (!r) return { v: null, derived: false };
	if (r.l != null) return { v: r.l, derived: false };
	if (kode.length === 2) {
		const ks = kabsOf(kode).map((k) => ref().kab[k].l);
		if (ks.length && ks.every((x) => x != null)) return { v: ks.reduce((a, b) => a + (b ?? 0), 0), derived: true };
	}
	return { v: null, derived: false };
}
export const popOf = (kode: string): number | null => region(kode)?.p?.[2] ?? null;

// ------------------------------------------------------------------ geometri (GeoJSON)
interface Topo { g: number; arcs: number[][]; prov: Record<string, number[][][]>; kab?: Record<string, number[][][]> }
export interface Feat { type: "Feature"; properties: { kode: string; nama: string; prov: string; lvl: Lvl }; geometry: { type: "MultiPolygon"; coordinates: number[][][][] } }
export interface FC { type: "FeatureCollection"; features: Feat[] }
function arcsOf(t: Topo): number[][][] {
	return t.arcs.map((f) => {
		const out: number[][] = []; let x = f[0], y = f[1];
		out.push([x * t.g, y * t.g]);
		for (let i = 2; i < f.length; i += 2) { x += f[i]; y += f[i + 1]; out.push([x * t.g, y * t.g]); }
		return out;
	});
}
function ringOf(refs: number[], A: number[][][]): number[][] {
	const out: number[][] = [];
	for (const r of refs) {
		const s = r >= 0 ? A[r] : A[~r].slice().reverse();
		if (!out.length) out.push(...s); else for (let i = 1; i < s.length; i++) out.push(s[i]);
	}
	return out;
}
function toFC(t: Topo, lvl: Lvl, A: number[][][]): FC {
	const R = ref()[lvl]; const src = t[lvl] ?? {};
	return { type: "FeatureCollection", features: Object.keys(src).sort().map((kode) => ({ type: "Feature", properties: { kode, nama: R[kode]?.n ?? kode, prov: kode.slice(0, 2), lvl }, geometry: { type: "MultiPolygon", coordinates: src[kode].map((P) => P.map((refs) => ringOf(refs, A))) } })) };
}
let LOFC: FC | null = null;
let HIFC: { prov: FC; kab: FC } | null = null;
/** Provinsi resolusi rendah (±57 ribu titik) — tampilan seluruh Indonesia. */
export function provLo(): FC { if (!LOFC) { const t = JSON.parse(gunzipText(LO)) as Topo; LOFC = toFC(t, "prov", arcsOf(t)); } return LOFC; }
/** Kab/kota & provinsi resolusi tinggi (±400 ribu titik) — dimuat hanya saat perlu (drill-down / zoom dekat). */
export function hiData(): { prov: FC; kab: FC } { if (!HIFC) { const t = JSON.parse(strFromU8(gunzipSync(aset("kabupaten")))) as Topo; const A = arcsOf(t); HIFC = { prov: toFC(t, "prov", A), kab: toFC(t, "kab", A) }; } return HIFC; }
export const hiLoaded = () => !!HIFC;

function inRing(x: number, y: number, r: number[][]): boolean {
	let c = false;
	for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
		const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
		if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
	}
	return c;
}
/** Kab/kota tempat sebuah titik berada (dipakai saat mengimpor fasilitas tanpa kode wilayah). */
export function kabAt(lon: number, lat: number): string | null {
	const R = ref().kab; const hi = hiData();
	for (const f of hi.kab.features) {
		const b = R[f.properties.kode]?.b; if (b && (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3])) continue;
		for (const P of f.geometry.coordinates) if (inRing(lon, lat, P[0]) && !P.slice(1).some((h) => inRing(lon, lat, h))) return f.properties.kode;
	}
	return null;
}

// ------------------------------------------------------------------ penyimpanan
const DEF_PREFS = (): GeoStore["prefs"] => ({ basemap: "off", suppress: 5, dash: {}, page: {}, layers: { prov: true, kab: true, fac: false, choro: true, cov: false, limited: false }, facTypes: { rs: true, puskesmas: true, klinik: true, apotek: true, lab: true, lain: true }, radius: { puskesmas: 5, rs: 15 }, viz: "choropleth", compare: [], kmk: true });
export function geoStore(p: MedProPlugin): GeoStore {
	const d = p.data as unknown as { geo?: GeoStore };
	if (!d.geo || d.geo.v !== 1) d.geo = { v: 1, datasets: [], facsets: [], prefs: DEF_PREFS() };
	const g = d.geo; const def = DEF_PREFS();
	g.datasets ??= []; g.facsets ??= [];
	g.prefs = { ...def, ...(g.prefs ?? {}) };
	g.prefs.layers = { ...def.layers, ...(g.prefs.layers ?? {}) };
	g.prefs.facTypes = { ...def.facTypes, ...(g.prefs.facTypes ?? {}) };
	g.prefs.radius = { ...def.radius, ...(g.prefs.radius ?? {}) };
	g.prefs.dash ??= {}; g.prefs.page ??= {}; g.prefs.compare ??= [];
	// 5.10: pengguna lama yang belum punya data penyakit (topik "Demografi") langsung diarahkan ke data Kemenkes
	if (!g.kmkSeen) {
		g.kmkSeen = 1;
		for (const k of ["dash", "page"] as const) { const t = g.prefs[k].topic; if (!t || t === BUILTIN_TOPIC) g.prefs[k] = { prov: g.prefs[k].prov, region: g.prefs[k].region }; }
	}
	return g;
}
/** 5.10: semua dataset yang dipakai peta = data bawaan Kemenkes (bila tidak disembunyikan) + data impor/DEMO pengguna.
 *  Data bawaan TIDAK disimpan di data.json. Untuk menulis/menghapus tetap pakai `g.datasets` (hanya data pengguna). */
let ALL: { u: GeoDataset[]; n: number; on: boolean; out: GeoDataset[] } | null = null;
export function dsAll(g: GeoStore): GeoDataset[] {
	const on = g.prefs.kmk !== false;
	if (ALL && ALL.u === g.datasets && ALL.n === g.datasets.length && ALL.on === on) return ALL.out;
	const out = on ? [...kmkDatasets(), ...g.datasets] : g.datasets.slice();
	ALL = { u: g.datasets, n: g.datasets.length, on, out };
	return out;
}
export const seriesOf = (d: GeoDataset) => d.series ?? d.measure;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ------------------------------------------------------------------ indikator
export const MEASURE_LABEL: Record<GeoMeasure, string> = { kasus: "Jumlah kasus", kematian: "Jumlah kematian", insidensi: "Insidensi", prevalensi: "Prevalensi", cfr: "Case fatality rate", cakupan: "Cakupan program", persen: "Persentase", nilai: "Nilai" };
export const KIND_LABEL: Record<GeoKind, string> = { penyakit: "Sebaran penyakit", publik: "Kesehatan masyarakat", lingkungan: "Kesehatan lingkungan", akses: "Aksesibilitas layanan" };
/** Penjelasan singkat tiap indikator (tooltip). */
export const MEASURE_TIP: Record<string, string> = {
	kasus: "Jumlah kasus absolut di wilayah itu. Tidak menggambarkan risiko: wilayah berpenduduk banyak wajar punya kasus lebih banyak — bandingkan memakai angka per 100.000 penduduk.",
	kematian: "Jumlah kematian absolut. Untuk membandingkan antarwilayah pakai angka kematian per 100.000 penduduk.",
	rate: "Dihitung MedPro: nilai ÷ jumlah penduduk × 100.000. Penyebut memakai penduduk dari sumber data bila ada; bila tidak, penduduk Kepmendagri 2025 (perhatikan bila tahun data berbeda).",
	insidensi: "Kasus BARU dalam periode tertentu per jumlah penduduk berisiko (biasanya per 100.000 per tahun).",
	prevalensi: "Seluruh kasus (lama + baru) pada satu waktu per jumlah penduduk, biasanya dalam persen atau per 1.000/100.000.",
	cfr: "Proporsi kasus yang meninggal (%) — bergantung pada kelengkapan pencatatan kasus.",
	cakupan: "Persentase sasaran yang mendapat layanan/program (mis. imunisasi dasar lengkap).",
	persen: "Persentase sesuai definisi sumber data.",
	nilai: "Nilai sesuai definisi sumber data.",
	penduduk: "Jumlah penduduk menurut Kepmendagri No 300.2.2-2138 Tahun 2025.",
	kepadatan: "Penduduk (Kepmendagri 2025) ÷ luas wilayah (BIG 2024), dalam jiwa per km².",
	rasio_jk: "Jumlah laki-laki per 100 perempuan (Kepmendagri 2025).",
};
const COUNT: GeoMeasure[] = ["kasus", "kematian"];
export const isCount = (m: GeoMeasure) => COUNT.includes(m);

export interface Ind {
	key: string; label: string; short: string; unit: string; level: Lvl; year: number; period?: string;
	source: string; url?: string; updated: string; demo: boolean;
	/** Angka absolut (hitungan) → ditampilkan sebagai simbol proporsional, bukan warna wilayah. */
	abs: boolean;
	values: Map<string, number>; suppressed: Set<string>; tip: string; kind: GeoKind; topic?: string; dsId?: string; note?: string;
	/** 5.10: data resmi bawaan (Kemenkes). */
	builtin?: boolean;
	/** 5.10: kelas warna tetap (ambang epidemiologis) bila ada. */
	brk?: number[]; brkL?: string[];
}
export const BUILTIN_TOPIC = "Demografi (penduduk)";
export interface IndOpt { key: string; label: string; enabled: boolean; group: string }

/** Pilihan indikator untuk topik & tahun tertentu (indikator tanpa data tetap tampil tetapi nonaktif). */
export function indOptions(g: GeoStore, topic: string | undefined, year: number | undefined): IndOpt[] {
	const out: IndOpt[] = [];
	const all = topic && topic !== BUILTIN_TOPIC ? dsAll(g).filter((d) => d.topic === topic) : [];
	const ds = all.filter((d) => !year || d.year === year);
	const grp = topic && topic !== BUILTIN_TOPIC ? topic : "Penyakit";
	if (ds.some((d) => d.label)) {
		// 5.10: indikator berlabel (data resmi Kemenkes) — tampil apa adanya sesuai urutan sumber
		for (const d of [...ds].sort((a, b) => (a.ord ?? 9) - (b.ord ?? 9))) {
			out.push({ key: `ds:${d.id}`, label: d.label ?? `${MEASURE_LABEL[d.measure]} (${d.unit})`, enabled: true, group: grp });
			if (isCount(d.measure) && !d.norate) out.push({ key: `ds:${d.id}:rate`, label: `${d.short ?? MEASURE_LABEL[d.measure]} ${d.rateUnit ?? "per 100.000 penduduk"} (dihitung)`, enabled: true, group: grp });
		}
		// indikator topik ini yang hanya ada di tahun lain → tampil nonaktif dengan keterangan tahunnya
		const have = new Set(ds.map(seriesOf)); const seen = new Set<string>();
		for (const d of all) {
			const k = seriesOf(d); if (have.has(k) || seen.has(k)) continue; seen.add(k);
			const ys = [...new Set(all.filter((x) => seriesOf(x) === k).map((x) => x.year))].sort().join(", ");
			out.push({ key: `na:${k}`, label: `${d.label ?? MEASURE_LABEL[d.measure]} (ada untuk ${ys})`, enabled: false, group: grp });
		}
	} else {
		const has = (m: GeoMeasure) => ds.find((d) => d.measure === m);
		const k = has("kasus"); out.push({ key: k ? `ds:${k.id}` : "na:kasus", label: "Jumlah kasus", enabled: !!k, group: grp });
		out.push({ key: k ? `ds:${k.id}:rate` : "na:rate", label: "Kasus per 100.000 penduduk", enabled: !!k, group: grp });
		const inc = has("insidensi"); out.push({ key: inc ? `ds:${inc.id}` : "na:insidensi", label: "Insidensi", enabled: !!inc, group: grp });
		const pre = has("prevalensi"); out.push({ key: pre ? `ds:${pre.id}` : "na:prevalensi", label: "Prevalensi", enabled: !!pre, group: grp });
		const km = has("kematian"); const cfr = has("cfr");
		out.push({ key: km ? `ds:${km.id}:rate` : cfr ? `ds:${cfr.id}` : "na:kematian", label: km ? "Kematian per 100.000 penduduk" : cfr ? "Case fatality rate (%)" : "Angka kematian", enabled: !!(km || cfr), group: grp });
		const ck = has("cakupan"); out.push({ key: ck ? `ds:${ck.id}` : "na:cakupan", label: "Cakupan program kesehatan", enabled: !!ck, group: grp });
		for (const d of ds) if (!["kasus", "insidensi", "prevalensi", "kematian", "cfr", "cakupan"].includes(d.measure)) out.push({ key: `ds:${d.id}`, label: `${MEASURE_LABEL[d.measure]} (${d.unit})`, enabled: true, group: grp });
	}
	out.push({ key: "kepadatan", label: "Kepadatan penduduk", enabled: true, group: "Demografi" });
	out.push({ key: "penduduk", label: "Jumlah penduduk", enabled: true, group: "Demografi" });
	out.push({ key: "rasio_jk", label: "Rasio jenis kelamin", enabled: true, group: "Demografi" });
	return out;
}
/** Indikator bawaan untuk topik & tahun (data berlabel `def`, lalu angka per penduduk, lalu data pertama). */
export function defaultInd(g: GeoStore, topic: string, year: number | undefined): string | undefined {
	const ds = dsAll(g).filter((d) => d.topic === topic && (!year || d.year === year)).sort((a, b) => (a.ord ?? 9) - (b.ord ?? 9));
	const d = ds.find((x) => x.def) ?? ds[0];
	if (!d) return undefined;
	return isCount(d.measure) && !d.norate && !d.def ? `ds:${d.id}:rate` : `ds:${d.id}`;
}
/** Semua topik yang punya data (urut), untuk dropdown "penyakit". */
export function topics(g: GeoStore, kind?: GeoKind): string[] {
	const ord = g.prefs.kmk === false ? [] : kmkOrder();
	const pos = (t: string) => { const i = ord.indexOf(t); return i < 0 ? 999 : i; };
	return [...new Set(dsAll(g).filter((d) => !kind || d.kind === kind).map((d) => d.topic))].sort((a, b) => pos(a) - pos(b) || a.localeCompare(b, "id"));
}
export function yearsOf(g: GeoStore, topic?: string): number[] { return [...new Set(dsAll(g).filter((d) => !topic || d.topic === topic).map((d) => d.year))].sort((a, b) => b - a); }
/** Dataset menurut id (bawaan atau impor). */
export const dsById = (g: GeoStore, id: string | undefined) => (id ? dsAll(g).find((d) => d.id === id) : undefined);

/** Bangun indikator siap-tampil untuk level wilayah tertentu. */
export function buildInd(g: GeoStore, key: string, level: Lvl): Ind | null {
	const k = g.prefs.suppress;
	if (key === "penduduk" || key === "kepadatan" || key === "rasio_jk") {
		const values = new Map<string, number>();
		for (const kode of allCodes(level)) {
			const r = region(kode)!; const p = r.p;
			if (!p) continue;
			if (key === "penduduk") values.set(kode, p[2]);
			else if (key === "rasio_jk") { if (p[1] > 0) values.set(kode, Math.round((p[0] / p[1]) * 1000) / 10); }
			else { const l = luasOf(kode).v; if (l) values.set(kode, Math.round((p[2] / l) * 10) / 10); }
		}
		const label = key === "penduduk" ? "Jumlah penduduk" : key === "kepadatan" ? "Kepadatan penduduk" : "Rasio jenis kelamin";
		return { key, label, short: label, unit: key === "penduduk" ? "jiwa" : key === "kepadatan" ? "jiwa/km²" : "L per 100 P", level, year: 2025, source: key === "kepadatan" ? `${SRC.penduduk}; ${SRC.luas}` : SRC.penduduk, updated: "2025", demo: false, abs: key === "penduduk", values, suppressed: new Set(), tip: MEASURE_TIP[key], kind: "publik", topic: BUILTIN_TOPIC, note: key === "kepadatan" ? "Luas DKI Jakarta dijumlahkan dari kab/kota; 4 kabupaten tanpa data luas resmi." : undefined };
	}
	const m = key.match(/^ds:([^:]+)(:rate)?$/); if (!m) return null;
	const d = dsAll(g).find((x) => x.id === m[1]); if (!d) return null;
	const rate = !!m[2] && isCount(d.measure);
	// data per kab bisa diringkas ke provinsi (jumlah untuk hitungan); tingkat/persen tidak dijumlahkan
	let vals: Record<string, number> = d.values; let pops: Record<string, number> | undefined = d.pop;
	let aggSkip = 0;
	if (d.level === "kab" && level === "prov") {
		if (!isCount(d.measure)) { vals = {}; pops = undefined; }
		else {
			// sel kecil kab/kota (<k) TIDAK ikut dijumlahkan ke provinsi — agar tidak bisa dihitung balik dari selisih
			const v: Record<string, number> = {}; const pp: Record<string, number> = {};
			for (const [kode, x] of Object.entries(d.values)) {
				const pc = kode.slice(0, 2);
				if (k > 0 && x > 0 && x < k) { aggSkip++; continue; }
				v[pc] = (v[pc] ?? 0) + x; if (d.pop?.[kode]) pp[pc] = (pp[pc] ?? 0) + d.pop[kode];
			}
			vals = v; pops = Object.keys(pp).length ? pp : undefined;
		}
	} else if (d.level === "prov" && level === "kab") { vals = {}; }
	const values = new Map<string, number>(); const suppressed = new Set<string>();
	for (const [kode, x] of Object.entries(vals)) {
		if (!Number.isFinite(x)) continue;
		if (isCount(d.measure) && k > 0 && x > 0 && x < k) { suppressed.add(kode); continue; }
		if (rate) { const p = pops?.[kode] ?? popOf(kode); if (!p) continue; values.set(kode, Math.round((x / p) * 100000 * 100) / 100); }
		else values.set(kode, x);
	}
	const rUnit = d.rateUnit ?? "per 100.000 penduduk";
	const base = rate ? (d.short ? `${d.short} ${rUnit}` : d.measure === "kematian" ? "Kematian per 100.000 penduduk" : "Kasus per 100.000 penduduk") : d.short ?? MEASURE_LABEL[d.measure];
	const full = rate ? `${base} · ${d.topic}` : d.label ?? `${base} · ${d.topic}`;
	return {
		key, label: full, short: base, unit: rate ? rUnit : d.unit, level, year: d.year, period: d.period,
		source: d.source, url: d.url, updated: d.updated, demo: !!d.demo, builtin: !!d.builtin, abs: isCount(d.measure) && !rate, values, suppressed, brk: rate ? undefined : d.brk, brkL: rate ? undefined : d.brkL,
		tip: (rate ? undefined : d.tip) ?? (rate ? MEASURE_TIP.rate : MEASURE_TIP[d.measure] ?? MEASURE_TIP.nilai), kind: d.kind, topic: d.topic, dsId: d.id,
		note: [d.note ?? "", rate && !d.pop ? `Penyebut: penduduk Kepmendagri 2025${d.year !== 2025 ? ` (data tahun ${d.year})` : ""}.` : "", rate && d.pop && d.builtin ? `Dihitung MedPro; penyebut ${d.rateUnit ? "jumlah balita" : "proyeksi penduduk 2025"} dari Profil Kesehatan Indonesia 2025.` : "", aggSkip ? `Total provinsi tidak termasuk ${aggSkip} kab/kota dengan jumlah <${k} (disamarkan).` : ""].filter(Boolean).join(" ") || undefined,
	};
}

// ------------------------------------------------------------------ klasifikasi (kuantil) & warna
/** Palet sekuensial netral (biru muda → navy): menyatakan BESAR NILAI, bukan tingkat risiko. */
export const SEQ = ["#dbeafe", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e3a8a"];
export interface Classes { breaks: number[]; colors: string[]; labels: string[] }
export function classify(values: number[], n = 5, fixed?: number[], fixedL?: string[]): Classes {
	const v = values.filter(Number.isFinite).sort((a, b) => a - b);
	if (!v.length) return { breaks: [], colors: [], labels: [] };
	if (fixed?.length) {
		// 5.10: ambang tetap (mis. API malaria) — label dari sumber/epidemiologi, bukan kuantil
		const b2 = fixed.slice().sort((a, b) => a - b);
		const colors = pickColors(b2.length + 1);
		const labels = fixedL?.length === b2.length + 1 ? fixedL : [`<${fmt(b2[0])}`, ...b2.slice(0, -1).map((x, i) => `${fmt(x)} – <${fmt(b2[i + 1])}`), `≥${fmt(b2[b2.length - 1])}`];
		return { breaks: b2, colors, labels };
	}
	const uniq = [...new Set(v)];
	const k = Math.min(n, uniq.length);
	const breaks: number[] = [];
	for (let i = 1; i < k; i++) breaks.push(v[Math.min(v.length - 1, Math.floor((i * v.length) / k))]);
	const b2 = [...new Set(breaks)].filter((x) => x > v[0]);
	const colors = k <= 1 ? [SEQ[2]] : pickColors(b2.length + 1);
	const lo = [v[0], ...b2]; const hi = [...b2, v[v.length - 1]];
	const labels = lo.map((a, i) => (i === lo.length - 1 ? `${fmt(a)} – ${fmt(hi[i])}` : `${fmt(a)} – <${fmt(hi[i])}`));
	return { breaks: b2, colors, labels };
}
function pickColors(n: number): string[] { if (n >= 5) return SEQ.slice(0, 5); const idx = n === 1 ? [2] : n === 2 ? [1, 3] : n === 3 ? [0, 2, 4] : [0, 1, 3, 4]; return idx.map((i) => SEQ[i]); }
export function classOf(c: Classes, x: number): number { let i = 0; while (i < c.breaks.length && x >= c.breaks[i]) i++; return i; }

// ------------------------------------------------------------------ format
export function fmt(x: number | null | undefined, unit = ""): string {
	if (x == null || !Number.isFinite(x)) return "—";
	const a = Math.abs(x);
	const s = a >= 100 ? Math.round(x).toLocaleString("id-ID") : a >= 10 ? x.toLocaleString("id-ID", { maximumFractionDigits: 1 }) : x.toLocaleString("id-ID", { maximumFractionDigits: 2 });
	return unit ? `${s} ${unit}` : s;
}
export const fmtShort = (x: number) => (Math.abs(x) >= 1e6 ? `${(x / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : Math.abs(x) >= 1e4 ? `${(x / 1e3).toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb` : fmt(x));

// ------------------------------------------------------------------ pencarian wilayah
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(kabupaten|kab\.?|kota administrasi|kota adm\.?|provinsi|prov\.?)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
let IDX: { kode: string; n: string; full: string }[] | null = null;
export function searchRegions(q: string, max = 12): { kode: string; nama: string; lvl: Lvl; prov: string }[] {
	const R = ref();
	IDX ??= [...Object.entries(R.prov), ...Object.entries(R.kab)].map(([kode, r]) => ({ kode, n: norm(r.n), full: r.n }));
	const t = norm(q); if (!t) return [];
	const hits = IDX.filter((x) => x.n.includes(t) || x.kode.replace(".", "") === t.replace(/\s/g, "") || x.kode === q.trim());
	hits.sort((a, b) => (a.n.startsWith(t) ? 0 : 1) - (b.n.startsWith(t) ? 0 : 1) || a.kode.length - b.kode.length || a.n.localeCompare(b.n));
	return hits.slice(0, max).map((x) => ({ kode: x.kode, nama: x.full, lvl: lvlOf(x.kode), prov: x.kode.slice(0, 2) }));
}

// ------------------------------------------------------------------ fasilitas
export const FAC_LABEL: Record<FacType, string> = { rs: "Rumah sakit", puskesmas: "Puskesmas", klinik: "Klinik", apotek: "Apotek", lab: "Laboratorium", lain: "Fasilitas lain" };
/** Warna penanda: biru = fasilitas kesehatan, hijau = apotek (sesuai legenda). */
export const FAC_COLOR: Record<FacType, string> = { rs: "#1d4ed8", puskesmas: "#2563eb", klinik: "#0891b2", apotek: "#16a34a", lab: "#4f46e5", lain: "#64748b" };
export function allFacilities(g: GeoStore, onlyOn = true): (GeoFacility & { set: GeoFacSet })[] {
	const out: (GeoFacility & { set: GeoFacSet })[] = [];
	for (const s of g.facsets) for (const f of s.items) if (!onlyOn || g.prefs.facTypes[f.type] !== false) out.push({ ...f, set: s });
	return out;
}
export function facCount(g: GeoStore, kode: string): number {
	let n = 0;
	for (const s of g.facsets) for (const f of s.items) if (f.kode && (kode.length === 2 ? f.kode.startsWith(kode + ".") || f.kode === kode : f.kode === kode)) n++;
	return n;
}
export function facTypeOf(s: string): FacType {
	const t = s.toLowerCase();
	if (/apotek|apotik|farmasi|pharm/.test(t)) return "apotek";
	if (/puskesmas|pkm/.test(t)) return "puskesmas";
	if (/rumah sakit|\brs\b|rsu|rsud|hospital/.test(t)) return "rs";
	if (/lab/.test(t)) return "lab";
	if (/klinik|clinic|praktik|dokter/.test(t)) return "klinik";
	return "lain";
}

// ------------------------------------------------------------------ impor CSV
export function parseCsv(text: string): string[][] {
	const t = text.replace(/^﻿/, "");
	const first = t.split(/\r?\n/, 1)[0] ?? "";
	const delim = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : (first.match(/\t/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? "\t" : ",";
	const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
	for (let i = 0; i < t.length; i++) {
		const ch = t[i];
		if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
		if (ch === '"') q = true;
		else if (ch === delim) { row.push(cell.trim()); cell = ""; }
		else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cell.trim()); if (row.some((c) => c !== "")) rows.push(row); row = []; cell = ""; }
		else cell += ch;
	}
	row.push(cell.trim()); if (row.some((c) => c !== "")) rows.push(row);
	return rows;
}
/** Angka gaya Indonesia ("1.234,5") maupun Inggris ("1,234.5"). */
export function num(s: string): number | null {
	let t = s.replace(/\s/g, "").replace(/%$/, ""); if (!t || /^[-–—]$/.test(t)) return null;
	if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
	else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
	else t = t.replace(",", ".");
	const x = Number(t); return Number.isFinite(x) ? x : null;
}
/** Kode wilayah dari teks: "31", "31.71", "3171", "31.71.01" (dipotong ke kab/kota). */
export function codeOf(s: string, lvl: Lvl): string | null {
	const d = s.replace(/[^\d.]/g, "");
	let k: string | null = null;
	if (/^\d{2}$/.test(d)) k = d;
	else if (/^\d{2}\.\d{2}/.test(d)) k = d.slice(0, 5);
	else if (/^\d{4,}$/.test(d)) k = `${d.slice(0, 2)}.${d.slice(2, 4)}`;
	if (!k) return null;
	if (lvl === "prov") k = k.slice(0, 2);
	return region(k) ? k : null;
}
export function codeByName(name: string, lvl: Lvl, prov?: string): string | null {
	const t = norm(name); if (!t) return null;
	const R = ref()[lvl]; const kota = /\bkota\b/i.test(name);
	const c = Object.entries(R).filter(([k, r]) => norm(r.n) === t && (!prov || k.startsWith(prov)));
	if (c.length === 1) return c[0][0];
	if (c.length > 1) { const c2 = c.filter(([k]) => (Number(k.split(".")[1]) >= 71) === kota); if (c2.length === 1) return c2[0][0]; }
	return null;
}
export interface ImportResult { values: Record<string, number>; pop: Record<string, number>; years: Map<number, Record<string, number>>; skipped: string[]; rows: number }
const COL = { kode: /^(kode|kode[_ ]?wil(ayah)?|kode[_ ]?(prov|kab|kabkota|bps|kemendagri)|kd|id)$/i, nama: /^(nama|wilayah|nama[_ ]?wilayah|provinsi|kabupaten|kab[_ /]?kota|kabupaten[_ /]?kota|region)$/i, nilai: /^(nilai|value|jumlah|kasus|angka|n|total)$/i, tahun: /^(tahun|year|thn)$/i, pend: /^(penduduk|populasi|population|jumlah[_ ]?penduduk)$/i };
export function importValues(text: string, lvl: Lvl): ImportResult {
	const rows = parseCsv(text); const res: ImportResult = { values: {}, pop: {}, years: new Map(), skipped: [], rows: 0 };
	if (rows.length < 2) { res.skipped.push("Data kosong atau hanya berisi judul kolom."); return res; }
	const head = rows[0].map((h) => h.trim());
	const ix = (re: RegExp) => head.findIndex((h) => re.test(h));
	const iK = ix(COL.kode), iN = ix(COL.nama), iT = ix(COL.tahun), iP = ix(COL.pend);
	let iV = ix(COL.nilai);
	if (iV < 0) iV = head.findIndex((_, i) => i !== iK && i !== iN && i !== iT && i !== iP && rows.slice(1, 6).some((r) => num(r[i] ?? "") != null));
	if (iV < 0 || (iK < 0 && iN < 0)) { res.skipped.push("Kolom tidak dikenali. Wajib ada kolom kode atau nama wilayah, dan kolom nilai."); return res; }
	for (const r of rows.slice(1)) {
		res.rows++;
		const raw = (iK >= 0 ? r[iK] : "") || (iN >= 0 ? r[iN] : "");
		const kode = (iK >= 0 && codeOf(r[iK] ?? "", lvl)) || (iN >= 0 && codeByName(r[iN] ?? "", lvl)) || null;
		const v = num(r[iV] ?? "");
		if (!kode) { res.skipped.push(`Wilayah tidak dikenal: "${raw}"`); continue; }
		if (v == null) { res.skipped.push(`Nilai kosong/tidak valid untuk ${regionName(kode, true)}`); continue; }
		const y = iT >= 0 ? Math.round(num(r[iT] ?? "") ?? 0) : 0;
		if (y) { const m = res.years.get(y) ?? {}; m[kode] = (m[kode] ?? 0) + v; res.years.set(y, m); }
		else res.values[kode] = (res.values[kode] ?? 0) + v;
		if (iP >= 0) { const p = num(r[iP] ?? ""); if (p) res.pop[kode] = p; }
	}
	return res;
}
export interface FacImport { items: GeoFacility[]; skipped: string[]; rows: number }
export function importFacilities(text: string): FacImport {
	const rows = parseCsv(text); const res: FacImport = { items: [], skipped: [], rows: 0 };
	if (rows.length < 2) { res.skipped.push("Data kosong."); return res; }
	const head = rows[0].map((h) => h.trim().toLowerCase());
	const f = (re: RegExp) => head.findIndex((h) => re.test(h));
	const iN = f(/^(nama|name|nama[_ ]?(faskes|fasilitas))$/), iT = f(/^(jenis|tipe|type|kategori)$/), iLa = f(/^(lat|latitude|lintang)$/), iLo = f(/^(lon|lng|long|longitude|bujur)$/), iK = f(/^(kode|kode[_ ]?(wilayah|kab|kabkota))$/), iA = f(/^(alamat|address)$/);
	if (iN < 0 || iLa < 0 || iLo < 0) { res.skipped.push("Kolom wajib: nama, lat (lintang), lon (bujur). Opsional: jenis, kode, alamat."); return res; }
	for (const r of rows.slice(1)) {
		res.rows++;
		const lat = num(r[iLa] ?? ""), lon = num(r[iLo] ?? "");
		const name = (r[iN] ?? "").trim();
		if (!name) { res.skipped.push("Baris tanpa nama dilewati"); continue; }
		if (lat == null || lon == null || lat < -11.5 || lat > 6.5 || lon < 94.5 || lon > 141.5) { res.skipped.push(`Koordinat di luar Indonesia / tidak valid: ${name}`); continue; }
		const kode = (iK >= 0 && codeOf(r[iK] ?? "", "kab")) || kabAt(lon, lat) || undefined;
		res.items.push({ id: uid(), name, type: facTypeOf(iT >= 0 ? r[iT] ?? "" : name), lat, lon, kode, addr: iA >= 0 ? r[iA] : undefined });
	}
	return res;
}
/** Templat CSV berisi semua kode & nama wilayah (kolom nilai dikosongkan). */
export function templateCsv(lvl: Lvl, withYear = true): string {
	const lines = [withYear ? "kode,nama,tahun,nilai,penduduk" : "kode,nama,nilai,penduduk"];
	for (const k of allCodes(lvl)) lines.push(`${k},"${region(k)!.n}"${withYear ? "," : ""},,`);
	return lines.join("\n");
}
export const FAC_TEMPLATE = "nama,jenis,lat,lon,kode,alamat\n\"Puskesmas Contoh\",puskesmas,-6.2000,106.8166,31.71,\"Jl. Contoh No. 1\"";

// ------------------------------------------------------------------ contoh DEMO (selalu berlabel)
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
/** Data simulasi untuk mencoba fitur — BUKAN data nyata; semua nama diawali "DEMO". */
export function makeDemo(g: GeoStore): { ds: number; fac: number } {
	const r = rng(20251213); const now = Date.now(); let n = 0;
	const base: [string, number][] = [["Tuberkulosis (DEMO)", 300], ["Demam berdarah dengue (DEMO)", 40], ["Malaria (DEMO)", 25]];
	for (const [topic, rate] of base) {
		for (const year of [2022, 2023, 2024]) {
			const values: Record<string, number> = {};
			for (const k of allCodes("kab")) { const p = popOf(k) ?? 0; const f = 0.25 + r() * 1.9; values[k] = Math.round((p / 100000) * rate * f * (0.9 + (year - 2022) * 0.06)); }
			g.datasets.push({ id: uid(), kind: "penyakit", topic, measure: "kasus", unit: "kasus", level: "kab", year, period: `Jan–Des ${year}`, source: "DEMO — data simulasi MedPro (bukan data nyata)", updated: `${year + 1}-01-15`, added: now, demo: true, values });
			n++;
		}
	}
	const cov: Record<string, number> = {};
	for (const k of allCodes("prov")) cov[k] = Math.round((62 + r() * 35) * 10) / 10;
	g.datasets.push({ id: uid(), kind: "publik", topic: "Imunisasi dasar lengkap (DEMO)", measure: "cakupan", unit: "%", level: "prov", year: 2024, source: "DEMO — data simulasi MedPro (bukan data nyata)", updated: "2025-02-01", added: now, demo: true, values: cov }); n++;
	const items: GeoFacility[] = []; const types: FacType[] = ["puskesmas", "puskesmas", "klinik", "apotek", "rs", "lab"];
	for (const k of allCodes("kab")) {
		const c = ref().kab[k].c; const m = 1 + Math.floor(r() * 3);
		for (let i = 0; i < m; i++) { const t = types[Math.floor(r() * types.length)]; items.push({ id: uid(), name: `DEMO ${FAC_LABEL[t]} ${items.length + 1}`, type: t, lat: c[1] + (r() - 0.5) * 0.08, lon: c[0] + (r() - 0.5) * 0.08, kode: k }); }
	}
	g.facsets.push({ id: uid(), name: "DEMO — fasilitas simulasi", source: "DEMO — titik simulasi di sekitar pusat kab/kota (bukan lokasi nyata)", updated: "2025-01-01", added: now, demo: true, items });
	return { ds: n, fac: items.length };
}
export function clearDemo(g: GeoStore) { g.datasets = g.datasets.filter((d) => !d.demo); g.facsets = g.facsets.filter((s) => !s.demo); }
export const hasDemo = (g: GeoStore) => g.datasets.some((d) => d.demo) || g.facsets.some((s) => s.demo);

// ------------------------------------------------------------------ ringkasan
export interface Summary { regions: number; total: number | null; top: { kode: string; v: number } | null; updated: string; facilities: number; demo: boolean }
export function summarize(g: GeoStore, ind: Ind | null, scope?: string): Summary {
	const keys = ind ? [...ind.values.keys()].filter((k) => !scope || k.startsWith(scope)) : [];
	let top: Summary["top"] = null; let total = 0;
	for (const k of keys) { const v = ind!.values.get(k)!; total += v; if (!top || v > top.v) top = { kode: k, v }; }
	const facs = g.facsets.reduce((a, s) => a + s.items.filter((f) => !scope || (f.kode ?? "").startsWith(scope)).length, 0);
	return { regions: keys.length + (ind ? [...ind.suppressed].filter((k) => !scope || k.startsWith(scope)).length : 0), total: ind?.abs ? total : null, top, updated: ind?.updated ?? "—", facilities: facs, demo: !!ind?.demo || g.facsets.some((s) => s.demo) };
}
export type { GeoSel };
