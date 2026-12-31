/**
 * Keadaan halaman Penyakit + indeks pencarian: dipakai halaman daftar, materi, tautan dari modul lain, riwayat, dan tab.
 * Terpisah dari perender supaya modul lain bisa membuka penyakit tanpa memuat seluruh halaman.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { DISEASES, diseaseById, diseaseForRow, type Disease } from "../med-dis";
import { SKDI_CATS, SKDI_ROWS, SKDI_SYS } from "../med-skdi";
import { med } from "../medis";
import { homeMode } from "../shell/mode";
import { pageState } from "../shell/state";

export type SkdiRow = { i: number; sys: { id: string; name: string; icon: string }; cat: string; no: number; name: string; lvl: string; d?: Disease };
export const DZ = { q: "", sys: "", lvl: "", sk26: "", mode: "all", fopen: false, open: "" as string, tab: "buku", rx: 0, skdi: null as SkdiRow | null, /** dibuka lewat tautan ke satu bagian: gulirkan ke sana */ ke: false, /** bagian yang terbuka, untuk tombol kembali */ buka: undefined as string[] | undefined };
pageState("medpenyakit", { get: () => ({ open: DZ.open, tab: DZ.tab, sys: DZ.sys, buka: DZ.open ? DZ.buka : undefined }), set: (s) => Object.assign(DZ, { open: "", tab: DZ.tab, skdi: null, ke: false, buka: undefined }, (s as object) ?? {}), title: () => (DZ.open ? diseaseById(DZ.open)?.name : undefined) });

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
export const sysOf = (id: string) => SKDI_SYS.find((s) => s.id === id) ?? { id, name: id, icon: "🩺" };
export const sysName = (id: string) => sysOf(id).name.replace(/^Sistem /, "");

/** Tab terakhir & riwayat pencarian (hanya kata kunci, di perangkat pengguna). */
export const pref = (hub: HubView) => store<{ tab: string }>(hub, "dzRuang", () => ({ tab: "" }));
export const qHist = (hub: HubView) => store<{ list: string[] }>(hub, "dzQHist", () => ({ list: [] }));
/** Cara menampilkan daftar: "list" = daftar 5.13 (bawaan), "kartu" = kisi bergambar, "tabel" = tabel medis; urutan SKDI atau A–Z. */
export const lihat = (hub: HubView) => store<{ v: "list" | "kartu" | "tabel"; az: boolean }>(hub, "dzLihat", () => ({ v: "list", az: false }));

/** Buka materi. Tanpa `tab`: tab yang terakhir dipakai (awal: Materi lengkap; Ruang klinis di mode Klinis). */
export function openDisease(hub: HubView, id: string, tab?: string) {
	if (hub.page === "medpenyakit") hub.pushHist();
	DZ.skdi = null; DZ.open = id; DZ.ke = !!tab; DZ.buka = undefined; DZ.tab = tab ?? (pref(hub).tab || (homeMode(hub) === "clinic" ? "alur" : "buku"));
	const m = med(hub.plugin); m.disRecent = [id, ...(m.disRecent ?? []).filter((x) => x !== id)].slice(0, 30);
	const q = DZ.q.trim(); if (q.length >= 2 && hub.page === "medpenyakit") { const H = qHist(hub); H.list = [q, ...H.list.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8); }
	hub.plugin.requestSave(); hub.scrollTopNext = true;
	if (hub.page === "medpenyakit") hub.renderPage(); else hub.navigate("medpenyakit");
}
export function openDiseaseSys(hub: HubView, sys: string) { if (hub.page === "medpenyakit") hub.pushHist(); Object.assign(DZ, { open: "", skdi: null, sys, q: "", lvl: "", mode: "all" }); hub.scrollTopNext = true; if (hub.page === "medpenyakit") hub.renderPage(); else hub.navigate("medpenyakit"); }

let ROWS: SkdiRow[] | null = null;
export function allRows(): SkdiRow[] {
	if (!ROWS) ROWS = SKDI_ROWS.map((r, i) => ({ i, sys: SKDI_SYS[r[0]], cat: SKDI_CATS[r[1]], no: r[2], name: r[3], lvl: r[4], d: diseaseForRow(i) }));
	return ROWS;
}
let LUAR: SkdiRow[] | null = null;
/** Penyakit bermateri yang tidak punya butir SKDI (mis. neuropati diabetik, sinkop vasovagal): tetap harus bisa ditemukan di daftar. */
export function barisLuar(): SkdiRow[] {
	if (!LUAR) { const ada = new Set(allRows().map((r) => r.d?.id)); LUAR = SKDI_SYS.flatMap((sys) => DISEASES.filter((d) => d.sys === sys.id && !ada.has(d.id)).map((d) => ({ sys, d }))).map(({ sys, d }, n) => ({ i: 9000 + n, sys, cat: "Tambahan di luar daftar SKDI", no: 9e5, name: d.name, lvl: d.lvl, d })); }
	return LUAR;
}
const NM = new Map<number, string>(), TXT = new Map<string, string>();
/** Nama, nama Inggris, ICD-10 (dinormalkan). */
export function rowKey(r: SkdiRow): string { let t = NM.get(r.i); if (t === undefined) { t = norm(`${r.name} ${r.d?.name ?? ""} ${r.d?.en ?? ""} ${r.d?.icd ?? ""}`); NM.set(r.i, t); } return t; }
/** Isi materi untuk pencarian gejala/obat (dinormalkan). */
export function rowText(r: SkdiRow): string { const d = r.d; if (!d) return norm(r.cat); let t = TXT.get(d.id); if (t === undefined) { t = norm([r.cat, d.def, ...d.klinis, ...d.drugs, ...d.etio.slice(0, 3)].join(" ")); TXT.set(d.id, t); } return t; }

/** Urutan penyakit bermateri dalam satu sistem (untuk tombol sebelumnya/berikutnya). */
export function sysSeq(sys: string): Disease[] {
	const seen = new Set<string>(), out: Disease[] = [];
	for (const r of allRows()) if (r.d && r.sys.id === sys && !seen.has(r.d.id)) { seen.add(r.d.id); out.push(r.d); }
	for (const d of DISEASES) if (d.sys === sys && !seen.has(d.id)) { seen.add(d.id); out.push(d); }
	return out;
}
