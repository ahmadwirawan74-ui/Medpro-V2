/**
 * MedPro 5.12 — Catatan RemNote: impor, simpan, jadwal ulangan & gambar offline.
 *
 * Penyimpanan (di vault, ikut tersinkron bersama vault):
 *   MedPro/RemNote/catatan.json  — paket catatan hasil impor (±1–2 MB)
 *   MedPro/RemNote/progres.json  — jadwal ulangan kartu di MedPro
 *   MedPro/RemNote/gambar/       — salinan gambar untuk dipakai tanpa internet (opsional)
 * data.json hanya menyimpan ringkasan kecil (RnIndex) agar halaman penyakit tahu ada catatan tanpa membaca paket.
 */
import { Notice, normalizePath, requestUrl } from "obsidian";
import { strFromU8, unzipSync } from "fflate";
import type { HubView } from "../hub-view";
import type MedProPlugin from "../main";
import { isoDay, store } from "../kit";
import { convertRemNote, nodeTitle, RN_GAP, type CardDoc, type RemDoc } from "./convert";
import { linkPack, MATCH_VERSION } from "./match";
import type { RnCard, RnIndex, RnPack } from "./types";

export const RN_DIR = "MedPro/RemNote";
const PACK = `${RN_DIR}/catatan.json`;
const PROG = `${RN_DIR}/progres.json`;
const IMG_DIR = `${RN_DIR}/gambar`;

interface RnState { idx: RnIndex | null; daily: number; newPer: number; ioAll: boolean }
export const rnState = (hub: HubView) => store<RnState>(hub, "rn", () => ({ idx: null, daily: 20, newPer: 10, ioAll: true }));
export const rnIndex = (hub: HubView): RnIndex | null => rnState(hub).idx;
export const rnHasDz = (hub: HubView, id: string) => !!rnIndex(hub)?.dz[id];

// ------------------------------------------------------------------ paket
let PK: RnPack | null = null;
let PK_FILE = "";
let LOADING: Promise<RnPack | null> | null = null;
export const rnCached = (): RnPack | null => PK;

async function ensureDir(p: MedProPlugin, dir: string) {
	const a = p.app.vault.adapter; let cur = "";
	for (const part of normalizePath(dir).split("/")) { cur = cur ? `${cur}/${part}` : part; if (!(await a.exists(cur))) { try { await a.mkdir(cur); } catch { /* sudah ada */ } } }
}
/** Muat paket (sekali per sesi; dihitung ulang tautannya bila aturan pencocok MedPro berubah). */
export function rnLoad(hub: HubView): Promise<RnPack | null> {
	const idx = rnIndex(hub); if (!idx) return Promise.resolve(null);
	if (PK && PK_FILE === idx.file) return Promise.resolve(PK);
	if (LOADING) return LOADING;
	LOADING = (async () => {
		try {
			const a = hub.plugin.app.vault.adapter; const f = normalizePath(idx.file);
			if (!(await a.exists(f))) { new Notice("Catatan RemNote tidak ditemukan di vault — impor ulang dari halaman Catatan RemNote."); return null; }
			const pk = JSON.parse(await a.read(f)) as RnPack;
			if (pk.mv !== MATCH_VERSION) { linkPack(pk); await a.write(f, JSON.stringify(pk)); rnState(hub).idx = indexOf(pk, idx.file); hub.plugin.requestSave(); }
			PK = pk; PK_FILE = idx.file; await loadImgCache(hub.plugin);
			return pk;
		} catch (e) { console.error("MedPro RemNote: gagal memuat", e); new Notice("Catatan RemNote gagal dibaca."); return null; }
		finally { LOADING = null; }
	})();
	return LOADING;
}

function indexOf(pk: RnPack, file: string): RnIndex {
	const dz: Record<string, number> = {};
	for (const t of pk.topics) for (const id of t.dz) dz[id] = (dz[id] ?? 0) + 1;
	const bag: Record<string, string> = {};
	for (const [n, b] of pk.bag) if (!bag[b]) bag[b] = nodeTitle(pk, n);
	let occ = 0; for (const c of pk.cards) if (c.k === "o") occ++;
	return { file, made: pk.made, exp: pk.exp, nodes: pk.nodes.length, cards: pk.cards.length, occ, img: pk.img.length, dz, bag, tops: pk.roots.map((r) => nodeTitle(pk, r)).slice(0, 8) };
}

/** Impor ekspor RemNote: .zip (berisi rem.json & cards.json), rem.json saja, atau paket MedPro (.json). */
export async function rnImport(hub: HubView, file: File, onStatus?: (t: string) => void): Promise<RnPack | null> {
	const buf = new Uint8Array(await file.arrayBuffer());
	let remTxt = "", cardTxt = "";
	onStatus?.("Membaca file…");
	if (buf[0] === 0x50 && buf[1] === 0x4b) {
		const z = unzipSync(buf, { filter: (f) => /(^|\/)(rem|cards)\.json$/i.test(f.name) });
		for (const [name, data] of Object.entries(z)) { if (/(^|\/)rem\.json$/i.test(name)) remTxt = strFromU8(data); else if (/(^|\/)cards\.json$/i.test(name)) cardTxt = strFromU8(data); }
		if (!remTxt) throw new Error("rem.json tidak ada di dalam zip — pastikan ekspor RemNote berformat JSON.");
	} else remTxt = strFromU8(buf);
	onStatus?.("Mengubah catatan…");
	const remJ = JSON.parse(remTxt) as { docs?: RemDoc[]; exportDate?: string } | RnPack;
	let pk: RnPack;
	if ((remJ as RnPack).v === 1 && Array.isArray((remJ as RnPack).nodes)) pk = remJ as RnPack;
	else {
		const docs = (remJ as { docs?: RemDoc[] }).docs; if (!Array.isArray(docs)) throw new Error("Format file tidak dikenali (bukan ekspor JSON RemNote).");
		const cards = cardTxt ? ((JSON.parse(cardTxt) as { docs?: CardDoc[] }).docs ?? []) : [];
		const exp = typeof (remJ as { exportDate?: unknown }).exportDate === "string" ? String((remJ as { exportDate: string }).exportDate).slice(0, 10) : undefined;
		pk = convertRemNote(docs, cards, { name: "RemNote", exported: exp });
	}
	onStatus?.("Menautkan ke penyakit MedPro…");
	linkPack(pk);
	await ensureDir(hub.plugin, RN_DIR);
	await hub.plugin.app.vault.adapter.write(normalizePath(PACK), JSON.stringify(pk));
	const st = rnState(hub); st.idx = indexOf(pk, PACK); hub.plugin.requestSave();
	PK = pk; PK_FILE = PACK; await loadImgCache(hub.plugin);
	return pk;
}
export async function rnRemove(hub: HubView, withProgress: boolean) {
	const a = hub.plugin.app.vault.adapter;
	try { if (await a.exists(normalizePath(PACK))) await a.remove(normalizePath(PACK)); } catch (e) { console.error(e); }
	if (withProgress) { try { if (await a.exists(normalizePath(PROG))) await a.remove(normalizePath(PROG)); } catch (e) { console.error(e); } PROG_DATA = null; }
	rnState(hub).idx = null; hub.plugin.requestSave(); PK = null; PK_FILE = "";
}

// ------------------------------------------------------------------ jadwal ulangan
interface Prog { v: 1; s: Record<string, [number, string]>; days: Record<string, number> }
let PROG_DATA: Prog | null = null; let progTimer = 0; let progPlugin: MedProPlugin | null = null;
export async function rnProg(hub: HubView): Promise<Prog> {
	if (PROG_DATA) return PROG_DATA;
	try { const a = hub.plugin.app.vault.adapter; const f = normalizePath(PROG); if (await a.exists(f)) { const p = JSON.parse(await a.read(f)) as Prog; p.s ??= {}; p.days ??= {}; PROG_DATA = p; return p; } } catch (e) { console.error(e); }
	PROG_DATA = { v: 1, s: {}, days: {} }; return PROG_DATA;
}
export const rnProgSync = () => PROG_DATA;
function saveProgSoon(p: MedProPlugin) {
	progPlugin = p; window.clearTimeout(progTimer);
	progTimer = window.setTimeout(() => void flushProg(), 1500);
}
export async function flushProg() {
	window.clearTimeout(progTimer); const p = progPlugin; if (!p || !PROG_DATA) return;
	try { await ensureDir(p, RN_DIR); await p.app.vault.adapter.write(normalizePath(PROG), JSON.stringify(PROG_DATA)); } catch (e) { console.error("MedPro RemNote: progres gagal disimpan", e); }
}
const addDays = (d: string, k: number) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + k); return isoDay(x); };
/** Status kartu: [kotak, jatuh tempo] — progres MedPro menang atas jadwal bawaan RemNote. */
export function cardState(c: RnCard, p: Prog | null): { b: number; due?: string; fresh: boolean } {
	const s = p?.s[c.id]; if (s) return { b: s[0], due: s[1], fresh: false };
	if (c.due) return { b: c.b ?? 0, due: c.due, fresh: false };
	return { b: 0, fresh: true };
}
export type Grade = 0 | 1 | 2;
/** Selang berikutnya (hari) untuk tiap nilai — untuk label tombol. */
export function nextGaps(c: RnCard, p: Prog | null): [number, number, number] {
	const s = cardState(c, p); const b = s.fresh ? 0 : s.b;
	return [1, Math.max(1, Math.round(RN_GAP[b] / 2)), RN_GAP[Math.min(RN_GAP.length - 1, b + 1)]];
}
export function rnGrade(hub: HubView, p: Prog, c: RnCard, g: Grade) {
	const s = cardState(c, p); const today = isoDay();
	// kartu baru yang langsung diingat naik ke kotak 2 (3 hari); yang ragu tetap di kotaknya
	const b = g === 0 ? 0 : g === 1 ? s.b : Math.min(RN_GAP.length - 1, s.b + 1);
	const gap = g === 0 ? 1 : g === 1 ? Math.max(1, Math.round(RN_GAP[s.b] / 2)) : RN_GAP[b];
	p.s[c.id] = [b, addDays(today, gap)];
	p.days[today] = (p.days[today] ?? 0) + 1;
	saveProgSoon(hub.plugin);
}
export function isDue(c: RnCard, p: Prog | null, today = isoDay()) { const s = cardState(c, p); return !s.fresh && !!s.due && s.due <= today; }

// ------------------------------------------------------------------ gambar (online atau salinan offline di vault)
const CACHED = new Set<string>();
const fname = (url: string) => {
	let h = 5381; for (let i = 0; i < url.length; i++) h = ((h << 5) + h + url.charCodeAt(i)) >>> 0;
	const ext = (url.split("?")[0].match(/\.(png|jpe?g|gif|webp|svg)$/i)?.[1] ?? "png").toLowerCase();
	return `img-${h.toString(36)}${url.length.toString(36)}.${ext}`;
};
async function loadImgCache(p: MedProPlugin) {
	CACHED.clear();
	try { const a = p.app.vault.adapter; if (await a.exists(normalizePath(IMG_DIR))) for (const f of (await a.list(normalizePath(IMG_DIR))).files) CACHED.add(f.split("/").pop()!); } catch { /* */ }
}
export function rnImgSrc(p: MedProPlugin, url: string): string {
	const f = fname(url);
	if (CACHED.has(f)) return p.app.vault.adapter.getResourcePath(normalizePath(`${IMG_DIR}/${f}`));
	return url;
}
export const rnImgCachedCount = (pk: RnPack) => pk.img.filter((u) => CACHED.has(fname(u))).length;
/** Unduh semua gambar ke vault agar bisa dibuka tanpa internet. */
export async function rnCacheImages(hub: HubView, pk: RnPack, onProg: (done: number, total: number, fail: number) => void): Promise<{ ok: number; fail: number }> {
	await ensureDir(hub.plugin, IMG_DIR);
	let ok = 0, fail = 0, done = 0; const todo = pk.img.filter((u) => !CACHED.has(fname(u)));
	const run = async (url: string) => {
		try {
			const r = await requestUrl({ url, method: "GET", throw: false });
			if (r.status >= 200 && r.status < 300 && r.arrayBuffer.byteLength > 64) { const f = fname(url); await hub.plugin.app.vault.adapter.writeBinary(normalizePath(`${IMG_DIR}/${f}`), r.arrayBuffer); CACHED.add(f); ok++; }
			else fail++;
		} catch { fail++; }
		done++; onProg(done, todo.length, fail);
	};
	for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(run));
	return { ok, fail };
}
