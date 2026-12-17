/**
 * MedPro 5.12–5.13 — Catatan RemNote: impor, simpan, dan gambar offline.
 *
 * 5.13: paket disimpan sebagai catatan .md terkompresi (MedPro/RemNote/catatan-remnote.md) agar ikut tersinkron
 * ke HP/laptop lain lewat Obsidian Sync/iCloud/Drive. Perangkat lain otomatis mengenali paketnya.
 * Jadwal ulangan kartu dipindah ke penyimpanan flashcard bersama (src/fc/store.ts, penjadwal FSRS).
 *   MedPro/RemNote/gambar/   — salinan gambar untuk dipakai tanpa internet (opsional)
 */
import { Notice, normalizePath, requestUrl } from "obsidian";
import { strFromU8, unzipSync } from "fflate";
import type { HubView } from "../hub-view";
import type MedProPlugin from "../main";
import { store } from "../kit";
import { convertRemNote, nodeTitle, RN_GAP, type CardDoc, type RemDoc } from "./convert";
import { linkPack, MATCH_VERSION } from "./match";
import type { RnIndex, RnPack } from "./types";
import { decGz, decMd, encGz, ensureDir, fcInit, getCard, putCard, snapshot } from "../fc/store";
import { replay, type Rating } from "../fc/fsrs";
import { fcSet } from "../fc/store";
import { applyOverrides } from "./links";

export const RN_DIR = "MedPro/RemNote";
const PACK_MD = `${RN_DIR}/catatan-remnote.md`;
const PACK_OLD = `${RN_DIR}/catatan.json`;
const PROG_OLD = `${RN_DIR}/progres.json`;
const IMG_DIR = `${RN_DIR}/gambar`;
export { RN_GAP };

interface RnState { idx: RnIndex | null; ioAll: boolean; ioMode?: "all" | "one" | "seq"; diff?: { t: number; add: number; chg: number; del: number; addT: string[] } }
export const rnState = (hub: HubView) => store<RnState>(hub, "rn", () => ({ idx: null, ioAll: true }));
export const rnIndex = (hub: HubView): RnIndex | null => rnState(hub).idx;
export const rnHasDz = (hub: HubView, id: string) => !!rnIndex(hub)?.dz[id];

// ------------------------------------------------------------------ paket
let PK: RnPack | null = null;
let PK_MADE = 0;
let LOADING: Promise<RnPack | null> | null = null;
export const rnCached = (): RnPack | null => PK;
const packListeners = new Set<(pk: RnPack) => void>();
/** Dipanggil setiap paket dimuat/diubah (mis. untuk membangun indeks tautan obat/pemfis). */
export const onPack = (f: (pk: RnPack) => void) => { packListeners.add(f); if (PK) f(PK); return () => packListeners.delete(f); };

function indexOf(pk: RnPack, file: string): RnIndex {
	const dz: Record<string, number> = {};
	for (const t of pk.topics) for (const id of t.dz) dz[id] = (dz[id] ?? 0) + 1;
	const bag: Record<string, string> = {};
	for (const [n, b] of pk.bag) if (!bag[b]) bag[b] = nodeTitle(pk, n);
	let occ = 0; for (const c of pk.cards) if (c.k === "o") occ++;
	return { file, made: pk.made, exp: pk.exp, nodes: pk.nodes.length, cards: pk.cards.length, occ, img: pk.img.length, dz, bag, tops: pk.roots.map((r) => nodeTitle(pk, r)).slice(0, 8) };
}
async function writePack(p: MedProPlugin, pk: RnPack) {
	await ensureDir(p, RN_DIR);
	const idx = indexOf(pk, PACK_MD);
	const sum = `**Catatan RemNote untuk MedPro** · ${idx.nodes} catatan · ${idx.cards} kartu · ${idx.occ} image occlusion · tertaut ke ${Object.keys(idx.dz).length} penyakit. Buka dari MedPro → Catatan RemNote.\n\n\`\`\`json\n${JSON.stringify({ made: idx.made, exp: idx.exp, nodes: idx.nodes, cards: idx.cards })}\n\`\`\``;
	await p.app.vault.adapter.write(normalizePath(PACK_MD), encGz("catatan RemNote (terkompresi)", pk, sum));
}
/** Perangkat lain: paket sudah tersinkron tetapi belum dikenali → kenali otomatis. */
export async function rnDetect(hub: HubView): Promise<boolean> {
	const a = hub.plugin.app.vault.adapter; const st = rnState(hub);
	try {
		if (await a.exists(normalizePath(PACK_MD))) {
			const head = decMd<{ made: number }>((await a.read(normalizePath(PACK_MD))).slice(0, 2000));
			if (!st.idx || st.idx.file !== PACK_MD || (head && head.made !== st.idx.made)) { PK = null; const pk = await loadFile(hub.plugin); if (pk) { st.idx = indexOf(pk, PACK_MD); hub.plugin.requestSave(); return true; } }
			return !!st.idx;
		}
		if (await a.exists(normalizePath(PACK_OLD))) { const pk = JSON.parse(await a.read(normalizePath(PACK_OLD))) as RnPack; await writePack(hub.plugin, pk); st.idx = indexOf(pk, PACK_MD); hub.plugin.requestSave(); PK = null; return true; }
		if (st.idx) { st.idx = null; hub.plugin.requestSave(); }
	} catch (e) { console.error("MedPro RemNote: deteksi paket gagal", e); }
	return !!st.idx;
}
async function loadFile(p: MedProPlugin): Promise<RnPack | null> {
	const a = p.app.vault.adapter;
	if (await a.exists(normalizePath(PACK_MD))) return decGz<RnPack>(await a.read(normalizePath(PACK_MD)));
	if (await a.exists(normalizePath(PACK_OLD))) return JSON.parse(await a.read(normalizePath(PACK_OLD))) as RnPack;
	return null;
}
/** Muat paket (sekali per sesi; tautan dihitung ulang bila aturan pencocok MedPro berubah). */
export function rnLoad(hub: HubView): Promise<RnPack | null> {
	const idx = rnIndex(hub);
	if (PK && idx && PK_MADE === idx.made) return Promise.resolve(PK);
	if (LOADING) return LOADING;
	LOADING = (async () => {
		try {
			if (!idx && !(await rnDetect(hub))) return null;
			const pk = PK ?? (await loadFile(hub.plugin));
			if (!pk) { new Notice("Catatan RemNote tidak ditemukan di vault — impor ulang dari halaman Catatan RemNote."); return null; }
			await fcInit(hub.plugin);
			if (pk.mv !== MATCH_VERSION) { linkPack(pk); applyOverrides(pk); await writePack(hub.plugin, pk); }
			else applyOverrides(pk);
			rnState(hub).idx = indexOf(pk, PACK_MD); hub.plugin.requestSave();
			PK = pk; PK_MADE = pk.made; await loadImgCache(hub.plugin);
			for (const f of [...packListeners]) { try { f(pk); } catch (e) { console.error(e); } }
			return pk;
		} catch (e) { console.error("MedPro RemNote: gagal memuat", e); new Notice("Catatan RemNote gagal dibaca."); return null; }
		finally { LOADING = null; }
	})();
	return LOADING;
}
/** Simpan ulang indeks setelah tautan manual berubah. */
export function rnReindex(hub: HubView) { if (PK) { rnState(hub).idx = indexOf(PK, PACK_MD); hub.plugin.requestSave(); for (const f of [...packListeners]) { try { f(PK); } catch { /* */ } } } }

/** Impor ekspor RemNote: .zip (berisi rem.json & cards.json), rem.json saja, atau paket MedPro. */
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
	await fcInit(hub.plugin);
	await snapshot("sebelum-impor-remnote");
	onStatus?.("Menautkan ke penyakit MedPro…");
	linkPack(pk);
	(pk as RnPack & { auto?: unknown }).auto = undefined;
	applyOverrides(pk);
	// 5.13: bandingkan dengan impor sebelumnya (catatan baru / berubah / dihapus)
	const old = PK ?? (await loadFile(hub.plugin).catch(() => null));
	if (old?.rid && pk.rid) {
		const om = new Map<string, number>(); old.rid.forEach((r, i) => om.set(r, old.hx?.[i] ?? 0));
		const nm = new Set(pk.rid); let add = 0, chg = 0; const addT: string[] = [];
		pk.rid.forEach((r, i) => { const h = om.get(r); if (h === undefined) { add++; if (addT.length < 12 && pk.nodes[i].c?.length) addT.push(nodeTitle(pk, i)); } else if (h !== (pk.hx?.[i] ?? 0)) chg++; });
		const del = old.rid.filter((r) => !nm.has(r)).length;
		rnState(hub).diff = { t: Date.now(), add, chg, del, addT };
	} else rnState(hub).diff = undefined;
	// 5.13: jadwal RemNote → FSRS (diputar ulang dari riwayatmu) untuk kartu yang belum punya jadwal di MedPro
	onStatus?.("Menghitung jadwal FSRS dari riwayat RemNote…");
	seedFsrs(pk);
	await writePack(hub.plugin, pk);
	const st = rnState(hub); st.idx = indexOf(pk, PACK_MD); hub.plugin.requestSave();
	PK = pk; PK_MADE = pk.made; await loadImgCache(hub.plugin);
	for (const f of [...packListeners]) { try { f(pk); } catch (e) { console.error(e); } }
	return pk;
}
/** Kartu yang punya riwayat di RemNote tetapi belum pernah diulang di MedPro: hitung status FSRS dari riwayatnya. */
export function seedFsrs(pk: RnPack): number {
	const p = fcSet().p; let n = 0;
	for (const c of pk.cards) {
		if (getCard(c.id)) continue;
		let fs = c.h?.length ? replay(p, c.h.map(([t, g]) => ({ t, g: g as Rating })), c.id) : null;
		if (!fs && c.due) { const due = new Date(`${c.due}T08:00:00`).getTime(); const s = RN_GAP[c.b ?? 0] ?? 1; fs = { s, d: 5, due, last: due - s * 864e5, reps: 1, lapses: 0, st: 2, step: 0 }; }
		if (fs) { putCard(c.id, fs, 0); n++; }
	}
	return n;
}
export async function rnRemove(hub: HubView) {
	const a = hub.plugin.app.vault.adapter;
	await snapshot("sebelum-hapus-remnote");
	for (const f of [PACK_MD, PACK_OLD]) { try { if (await a.exists(normalizePath(f))) await a.remove(normalizePath(f)); } catch (e) { console.error(e); } }
	rnState(hub).idx = null; hub.plugin.requestSave(); PK = null; PK_MADE = 0;
}
/** Jadwal kotak lama (5.12) untuk dipindahkan ke FSRS. */
export async function legacyRnProgress(p: MedProPlugin): Promise<Record<string, [number, string]> | undefined> {
	try { const a = p.app.vault.adapter; if (await a.exists(normalizePath(PROG_OLD))) return (JSON.parse(await a.read(normalizePath(PROG_OLD))) as { s?: Record<string, [number, string]> }).s; } catch { /* */ }
	return undefined;
}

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
	if (url.startsWith("vault:")) return p.app.vault.adapter.getResourcePath(normalizePath(url.slice(6)));
	const f = fname(url);
	if (CACHED.has(f)) return p.app.vault.adapter.getResourcePath(normalizePath(`${IMG_DIR}/${f}`));
	return url;
}
export const rnImgCachedCount = (pk: RnPack) => pk.img.filter((u) => CACHED.has(fname(u))).length;
/** Unduh semua gambar ke vault agar bisa dibuka tanpa internet (dan ikut tersinkron ke perangkat lain). */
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
