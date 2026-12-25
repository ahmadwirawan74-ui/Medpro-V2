/**
 * MedPro 5.13 — penyimpanan flashcard yang tersinkron antar perangkat + riwayat simpan & cadangan.
 *
 * Semua berkas berupa catatan .md kecil (isi JSON di blok kode) agar ikut Obsidian Sync/iCloud/Drive/Syncthing
 * tanpa pengaturan tambahan. Folder: <folder MedPro>/Kartu/
 *   perangkat-<id>.md   status milik SATU perangkat (jadwal FSRS, log ulangan, bintang/tangguh, tautan, target,
 *                       riwayat simpan). Hanya perangkat itu yang menulisnya → HP & laptop tidak saling menimpa.
 *                       Saat dibaca, semua berkas perangkat digabung: per kartu dipakai ulangan TERBARU.
 *   dek-<id>.md, io-<id>.md, pengaturan.md   satu berkas per butir (dibuat/diubah dari perangkat mana pun)
 *   cadangan/<tanggal>-<id>.md               cadangan harian (14 terakhir per perangkat) untuk dipulihkan
 * Data MedPro lainnya (data.json) juga dicadangkan harian di folder plugin perangkat ini (7 terakhir).
 */
import { normalizePath, Notice, Platform, TAbstractFile } from "obsidian";
import { gunzipSync, gzipSync, strFromU8, strToU8 } from "fflate";
import type MedProPlugin from "../main";
import { deviceId } from "../vaultsync";
import { FS_DEFAULT, fromBox, newCard, type FsCard, type FsParams, type Rating } from "./fsrs";

// ------------------------------------------------------------------ format berkas
const HEAD = (what: string) => `<!-- MedPro · ${what}. Tersinkron antar perangkat — jangan diedit/dihapus manual. -->\n`;
export function encMd(what: string, obj: unknown, summary = ""): string { return `${HEAD(what)}${summary ? summary + "\n\n" : ""}\`\`\`json\n${JSON.stringify(obj)}\n\`\`\`\n`; }
export function decMd<T>(s: string): T | null { const m = /```json\n([\s\S]*?)\n```/.exec(s); if (!m) return null; try { return JSON.parse(m[1]) as T; } catch { return null; } }
/** Untuk berkas besar: gzip + base64 di blok kode (cadangan, paket RemNote). */
export function encGz(what: string, obj: unknown, summary = ""): string {
	const b = gzipSync(strToU8(JSON.stringify(obj)), { level: 6 });
	let bin = ""; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
	const b64 = btoa(bin).replace(/(.{1,120})/g, "$1\n").trim();
	return `${HEAD(what)}${summary ? summary + "\n\n" : ""}\`\`\`medpro-gz\n${b64}\n\`\`\`\n`;
}
export function decGz<T>(s: string): T | null {
	const m = /```medpro-gz\n([\s\S]*?)\n```/.exec(s); if (!m) return null;
	try { const bin = atob(m[1].replace(/\s+/g, "")); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return JSON.parse(strFromU8(gunzipSync(u))) as T; } catch { return null; }
}

// ------------------------------------------------------------------ model
/** [s, d, due, last, reps, lapses, st, step] */
export type CardRow = [number, number, number, number, number, number, number, number];
export interface DevFile {
	v: 1; dev: string; name: string; upd: number;
	cards: Record<string, CardRow>;
	/** hari → [lagi, sulit, bisa, mudah, detik belajar] */
	log: Record<string, number[]>;
	/** id kartu → [waktu, bintang 0/1, tangguh 0/1] */
	flags: Record<string, [number, number, number]>;
	/** id rem RemNote → [waktu, +penyakit[], −penyakit[]] */
	links: Record<string, [number, string[], string[]]>;
	/** id target → [waktu, selesai 0/1] */
	tgt: Record<string, [number, number]>;
	/** riwayat simpan: [waktu, jumlah kartu berjadwal, ulangan hari itu, alasan] */
	saves: [number, number, number, string][];
	/** sudah memindahkan data lama (kotak RemNote, kartu penyakit, IO lama) */
	mig?: number;
}
export interface FcSettings {
	upd: number; p: FsParams; newPerDay: number; revPerDay: number; order: "urut" | "acak" | "due"; leech: number;
	/** bacakan kartu otomatis */
	tts: boolean;
	remind: { on: boolean; time: string; sys: boolean };
	/** tag catatan flashcard Obsidian */
	mdTag: string;
	/** ikutkan flashcard Obsidian & image occlusion di "Ulang semua" */
	mixMd: boolean;
	/** geser kartu (HP) untuk menilai */
	swipe: boolean;
}
export const FC_DEF: FcSettings = { upd: 0, p: FS_DEFAULT, newPerDay: 20, revPerDay: 200, order: "due", leech: 4, tts: false, remind: { on: true, time: "19:00", sys: false }, mdTag: "flashcards", mixMd: true, swipe: true };

const rowOf = (c: FsCard): CardRow => [c.s, c.d, c.due, c.last, c.reps, c.lapses, c.st, c.step];
const cardOf = (r: CardRow): FsCard => ({ s: r[0], d: r[1], due: r[2], last: r[3], reps: r[4], lapses: r[5], st: r[6] as FsCard["st"], step: r[7] });

// ------------------------------------------------------------------ keadaan modul
let P: MedProPlugin | null = null;
let ME: DevFile | null = null;
const OTHERS = new Map<string, DevFile>();
let MERGED: Map<string, CardRow> | null = null;
let SET: FcSettings = { ...FC_DEF };
let READY: Promise<void> | null = null;
let saveT = 0; let dirty = false;
const listeners = new Set<() => void>();
export const onFc = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
const emit = () => { for (const f of [...listeners]) { try { f(); } catch { /* */ } } };

export const fcDir = (p: MedProPlugin) => normalizePath(`${p.data.settings.noteFolder || "MedPro"}/Kartu`);
const devPath = (p: MedProPlugin, dev: string) => `${fcDir(p)}/perangkat-${dev}.md`;
const setPath = (p: MedProPlugin) => `${fcDir(p)}/pengaturan.md`;
const bakDir = (p: MedProPlugin) => `${fcDir(p)}/cadangan`;
export async function ensureDir(p: MedProPlugin, dir: string) {
	const a = p.app.vault.adapter; let cur = "";
	for (const part of normalizePath(dir).split("/")) { cur = cur ? `${cur}/${part}` : part; if (!(await a.exists(cur))) { try { await a.mkdir(cur); } catch { /* sudah ada */ } } }
}
const devName = () => (Platform.isMobile ? (Platform.isIosApp ? "iPhone/iPad" : Platform.isAndroidApp ? "Android" : "HP") : Platform.isMacOS ? "Mac" : Platform.isWin ? "Windows" : Platform.isLinux ? "Linux" : "Desktop");
const emptyDev = (dev: string): DevFile => ({ v: 1, dev, name: devName(), upd: 0, cards: {}, log: {}, flags: {}, links: {}, tgt: {}, saves: [] });
function norm(f: Partial<DevFile>, dev: string): DevFile { const e = emptyDev(dev); return { ...e, ...f, cards: f.cards ?? {}, log: f.log ?? {}, flags: f.flags ?? {}, links: f.links ?? {}, tgt: f.tgt ?? {}, saves: f.saves ?? [] } as DevFile; }

/** Muat semua berkas perangkat + pengaturan (sekali). */
export function fcInit(p: MedProPlugin): Promise<void> {
	if (READY && P === p) return READY;
	P = p;
	READY = (async () => {
		const a = p.app.vault.adapter; const me = deviceId(p);
		try {
			await ensureDir(p, fcDir(p));
			const files = (await a.list(fcDir(p))).files.filter((f) => /perangkat-[a-z0-9]+\.md$/i.test(f));
			for (const f of files) {
				const d = decMd<DevFile>(await a.read(f)); if (!d) continue;
				const dev = d.dev || /perangkat-([a-z0-9]+)\.md$/i.exec(f)?.[1] || "?";
				if (dev === me) ME = norm(d, me); else OTHERS.set(dev, norm(d, dev));
			}
			if (await a.exists(setPath(p))) { const s = decMd<FcSettings>(await a.read(setPath(p))); if (s) SET = { ...FC_DEF, ...s, p: { ...FS_DEFAULT, ...(s.p ?? {}) }, remind: { ...FC_DEF.remind, ...(s.remind ?? {}) } }; }
		} catch (e) { console.error("MedPro Kartu: gagal memuat", e); }
		ME ??= emptyDev(me); MERGED = null;
		watch(p);
	})();
	return READY;
}
export const fcReady = () => READY ?? Promise.resolve();
export const fcLoaded = () => !!ME;
export const fcSet = () => SET;
export async function fcSaveSettings(s: Partial<FcSettings>) {
	SET = { ...SET, ...s, upd: Date.now() }; const p = P; if (!p) return;
	await ensureDir(p, fcDir(p)); await p.app.vault.adapter.write(setPath(p), encMd("pengaturan flashcard", SET)); emit();
}

/** Muat ulang berkas perangkat lain saat sinkron menerima perubahan. */
function watch(p: MedProPlugin) {
	let t = 0;
	const kick = (f: TAbstractFile) => {
		if (!f.path.startsWith(fcDir(p) + "/")) return;
		const m = /perangkat-([a-z0-9]+)\.md$/i.exec(f.path);
		if (f.path === setPath(p) || (m && m[1] !== deviceId(p))) { window.clearTimeout(t); t = window.setTimeout(() => void reloadOthers(p), 1200); }
	};
	p.registerEvent(p.app.vault.on("modify", kick));
	p.registerEvent(p.app.vault.on("create", kick));
}
async function reloadOthers(p: MedProPlugin) {
	const a = p.app.vault.adapter; const me = deviceId(p);
	try {
		for (const f of (await a.list(fcDir(p))).files) {
			const m = /perangkat-([a-z0-9]+)\.md$/i.exec(f); if (!m || m[1] === me) continue;
			const d = decMd<DevFile>(await a.read(f)); if (d) OTHERS.set(m[1], norm(d, m[1]));
		}
		if (await a.exists(setPath(p))) { const s = decMd<FcSettings>(await a.read(setPath(p))); if (s && s.upd > SET.upd) SET = { ...FC_DEF, ...s, p: { ...FS_DEFAULT, ...(s.p ?? {}) }, remind: { ...FC_DEF.remind, ...(s.remind ?? {}) } }; }
		MERGED = null; emit();
	} catch (e) { console.error(e); }
}

// ------------------------------------------------------------------ gabungan
function merged(): Map<string, CardRow> {
	if (MERGED) return MERGED;
	const m = new Map<string, CardRow>();
	for (const f of [...OTHERS.values(), ...(ME ? [ME] : [])]) for (const [id, r] of Object.entries(f.cards)) { const cur = m.get(id); if (!cur || r[3] >= cur[3]) m.set(id, r); }
	MERGED = m; return m;
}
export function getCard(id: string): FsCard | undefined { const r = merged().get(id); return r ? cardOf(r) : undefined; }
export const cardOrNew = (id: string): FsCard => getCard(id) ?? newCard();
export function allCards(): Map<string, CardRow> { return merged(); }
const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export { today as dayKey };

/** Simpan hasil satu ulangan. log hari: [lagi, sulit, bisa, mudah, detik, kartu baru] */
export function putCard(id: string, c: FsCard, g: Rating | 0, secs = 0, wasNew = false) {
	if (!ME) return;
	const r = rowOf(c); ME.cards[id] = r; merged().set(id, r);
	if (g) { const k = today(); const L = (ME.log[k] ??= [0, 0, 0, 0, 0, 0]); L[g - 1]++; L[4] += Math.round(secs); if (wasNew) L[5] = (L[5] ?? 0) + 1; }
	saveSoon("ulangan");
}
/** Jumlah ulangan & kartu baru hari ini (semua perangkat). */
export function todayCounts(): { rev: number; fresh: number; secs: number; again: number } { const L = logAll().get(today()); return L ? { rev: L[0] + L[1] + L[2] + L[3], fresh: L[5] ?? 0, secs: L[4] ?? 0, again: L[0] } : { rev: 0, fresh: 0, secs: 0, again: 0 }; }
/** Batalkan (undo): kembalikan status sebelumnya. */
export function restoreCard(id: string, prev: FsCard | undefined, g: Rating | 0, wasNew = false) {
	if (!ME) return;
	if (prev) { ME.cards[id] = rowOf(prev); merged().set(id, ME.cards[id]); }
	else { delete ME.cards[id]; MERGED = null; }
	if (g) { const L = ME.log[today()]; if (L && L[g - 1] > 0) L[g - 1]--; if (L && wasNew && (L[5] ?? 0) > 0) L[5]--; }
	saveSoon("batal");
}
/** Hapus jadwal kartu (mulai dari nol). */
export function resetCards(ids: string[]) {
	if (!ME) return; const t = Date.now();
	for (const id of ids) { const c = newCard(); c.last = t; ME.cards[id] = rowOf(c); }
	MERGED = null; saveSoon("reset kartu");
}

// ------------------------------------------------------------------ bintang, tangguhkan, tautan, target
function mergedFlag(id: string): [number, number, number] | undefined { let best: [number, number, number] | undefined; for (const f of [...OTHERS.values(), ...(ME ? [ME] : [])]) { const x = f.flags[id]; if (x && (!best || x[0] >= best[0])) best = x; } return best; }
export const isStar = (id: string) => (mergedFlag(id)?.[1] ?? 0) === 1;
export const isSus = (id: string) => (mergedFlag(id)?.[2] ?? 0) === 1;
export function setFlag(id: string, star?: boolean, sus?: boolean) {
	if (!ME) return; const cur = mergedFlag(id) ?? [0, 0, 0];
	ME.flags[id] = [Date.now(), star === undefined ? cur[1] : star ? 1 : 0, sus === undefined ? cur[2] : sus ? 1 : 0]; saveSoon("tanda");
}
export function allFlags(): Map<string, [number, number, number]> { const m = new Map<string, [number, number, number]>(); for (const f of [...OTHERS.values(), ...(ME ? [ME] : [])]) for (const [id, x] of Object.entries(f.flags)) { const c = m.get(id); if (!c || x[0] >= c[0]) m.set(id, x); } return m; }
/** Tautan manual RemNote → penyakit (gabungan semua perangkat, yang terbaru menang per rem). */
export function linkOverrides(): Map<string, { add: string[]; del: string[] }> {
	const best = new Map<string, [number, string[], string[]]>();
	for (const f of [...OTHERS.values(), ...(ME ? [ME] : [])]) for (const [rid, x] of Object.entries(f.links)) { const c = best.get(rid); if (!c || x[0] >= c[0]) best.set(rid, x); }
	const out = new Map<string, { add: string[]; del: string[] }>(); for (const [k, x] of best) out.set(k, { add: x[1], del: x[2] }); return out;
}
export function setLink(remId: string, add: string[], del: string[]) { if (!ME) return; ME.links[remId] = [Date.now(), add, del]; saveSoon("tautan"); }
export function targetDone(id: string): boolean { let best: [number, number] | undefined; for (const f of [...OTHERS.values(), ...(ME ? [ME] : [])]) { const x = f.tgt[id]; if (x && (!best || x[0] >= best[0])) best = x; } return (best?.[1] ?? 0) === 1; }
export function setTarget(id: string, done: boolean) { if (!ME) return; ME.tgt[id] = [Date.now(), done ? 1 : 0]; saveSoon("target"); }

// ------------------------------------------------------------------ statistik
/** Log gabungan (jumlah semua perangkat) per hari. */
export function logAll(): Map<string, number[]> { const m = new Map<string, number[]>(); for (const f of [...OTHERS.values(), ...(ME ? [ME] : [])]) for (const [k, L] of Object.entries(f.log)) { const c = m.get(k) ?? [0, 0, 0, 0, 0, 0]; L.forEach((v, i) => (c[i] = (c[i] ?? 0) + (v ?? 0))); m.set(k, c); } return m; }
export function streak(): number { const L = logAll(); let n = 0; for (let k = 0; k < 800; k++) { const d = today(Date.now() - k * 864e5); const v = L.get(d); const any = !!v && v[0] + v[1] + v[2] + v[3] > 0; if (any) n++; else if (k > 0) break; } return n; }
export function devices(): { dev: string; name: string; upd: number; me: boolean; cards: number }[] {
	return [...(ME ? [ME] : []), ...OTHERS.values()].map((f) => ({ dev: f.dev, name: f.name, upd: f.upd, me: f === ME, cards: Object.keys(f.cards).length }));
}
export function saveLog(): { t: number; dev: string; name: string; cards: number; rev: number; why: string }[] {
	const out: { t: number; dev: string; name: string; cards: number; rev: number; why: string }[] = [];
	for (const f of [...(ME ? [ME] : []), ...OTHERS.values()]) for (const s of f.saves) out.push({ t: s[0], dev: f.dev, name: f.name, cards: s[1], rev: s[2], why: s[3] });
	return out.sort((a, b) => b.t - a.t);
}

// ------------------------------------------------------------------ simpan + riwayat
export function saveSoon(why = "simpan") { dirty = true; lastWhy = why; window.clearTimeout(saveT); saveT = window.setTimeout(() => void fcFlush(), 1500); }
let lastWhy = "simpan";
export async function fcFlush(why?: string) {
	window.clearTimeout(saveT); const p = P; if (!p || !ME || (!dirty && !why)) return;
	dirty = false;
	const t = Date.now(); const k = today(t); const L = ME.log[k];
	ME.upd = t; ME.name = devName();
	const n = merged().size; const rev = L ? L[0] + L[1] + L[2] + L[3] : 0;
	const last = ME.saves[ME.saves.length - 1];
	// satu baris per menit cukup (agar log tidak membengkak)
	if (last && t - last[0] < 60000 && last[3] === (why ?? lastWhy)) { last[0] = t; last[1] = n; last[2] = rev; } else ME.saves.push([t, n, rev, why ?? lastWhy]);
	if (ME.saves.length > 120) ME.saves.splice(0, ME.saves.length - 120);
	try {
		await ensureDir(p, fcDir(p));
		await p.app.vault.adapter.write(devPath(p, ME.dev), encMd(`progres flashcard perangkat ${ME.name} (${ME.dev})`, ME));
		rememberCount(p, n);
		await dailyBackup(p);
	} catch (e) { console.error("MedPro Kartu: gagal menyimpan", e); new Notice("⚠️ Progres flashcard gagal disimpan — cek ruang penyimpanan/izin vault."); dirty = true; }
	emit();
}

// ------------------------------------------------------------------ cadangan
export interface Backup { path: string; day: string; dev: string; t: number; cards: number; reviews: number; why: string }
interface Snap { v: 1; t: number; dev: string; name: string; why: string; files: DevFile[]; settings: FcSettings; extra?: Record<string, unknown> }
let lastBakDay = "";
async function dailyBackup(p: MedProPlugin) { const k = today(); if (lastBakDay === k) return; lastBakDay = k; const path = `${bakDir(p)}/${k}-${deviceId(p)}.md`; if (await p.app.vault.adapter.exists(path)) return; await snapshot("harian"); await localDataBackup(p); }
/** Buat cadangan sekarang (juga dipanggil sebelum impor/pemulihan). */
export async function snapshot(why: string, extra?: Record<string, unknown>): Promise<string | null> {
	const p = P; if (!p || !ME) return null;
	const t = Date.now(); const dev = deviceId(p);
	const snap: Snap = { v: 1, t, dev, name: devName(), why, files: [ME, ...OTHERS.values()], settings: SET, extra };
	const n = merged().size; const rv = [...logAll().values()].reduce((a, L) => a + L[0] + L[1] + L[2] + L[3], 0);
	const sum = `**Cadangan flashcard MedPro** · ${new Date(t).toLocaleString("id-ID")} · perangkat ${devName()} (${dev}) · ${n} kartu berjadwal · ${rv} ulangan tercatat · alasan: ${why}`;
	const path = why === "harian" ? `${bakDir(p)}/${today(t)}-${dev}.md` : `${bakDir(p)}/${today(t)}-${dev}-${String(new Date(t).getHours()).padStart(2, "0")}${String(new Date(t).getMinutes()).padStart(2, "0")}-${why.replace(/[^a-z0-9]+/gi, "-").slice(0, 20)}.md`;
	try { await ensureDir(p, bakDir(p)); await p.app.vault.adapter.write(path, encGz("cadangan flashcard", snap, sum)); await prune(p); return path; } catch (e) { console.error(e); return null; }
}
async function prune(p: MedProPlugin) {
	const a = p.app.vault.adapter; const dev = deviceId(p);
	const mine = (await a.list(bakDir(p))).files.filter((f) => f.includes(`-${dev}`)).sort();
	const daily = mine.filter((f) => new RegExp(`/\\d{4}-\\d{2}-\\d{2}-${dev}\\.md$`).test(f));
	const other = mine.filter((f) => !daily.includes(f));
	for (const f of daily.slice(0, Math.max(0, daily.length - 14))) { try { await a.remove(f); } catch { /* */ } }
	for (const f of other.slice(0, Math.max(0, other.length - 10))) { try { await a.remove(f); } catch { /* */ } }
}
export async function listBackups(): Promise<Backup[]> {
	const p = P; if (!p) return [];
	const a = p.app.vault.adapter; if (!(await a.exists(bakDir(p)))) return [];
	const out: Backup[] = [];
	for (const f of (await a.list(bakDir(p))).files.filter((x) => x.endsWith(".md"))) {
		const head = (await a.read(f)).slice(0, 600);
		const m = /· ([^·]+) · perangkat ([^·]+) · (\d+) kartu berjadwal · (\d+) ulangan tercatat · alasan: ([^\n]+)/.exec(head);
		const day = /(\d{4}-\d{2}-\d{2})-([a-z0-9]+)/i.exec(f);
		out.push({ path: f, day: day?.[1] ?? "", dev: day?.[2] ?? "", t: 0, cards: m ? +m[3] : 0, reviews: m ? +m[4] : 0, why: m?.[5]?.trim() ?? "" });
	}
	return out.sort((x, y) => (y.path > x.path ? 1 : -1));
}
/** Pulihkan: gabungkan isi cadangan ke progres sekarang (kartu yang hilang/lebih lama diisi dari cadangan). */
export async function restoreBackup(path: string): Promise<{ cards: number } | null> {
	const p = P; if (!p || !ME) return null;
	const snap = decGz<Snap>(await p.app.vault.adapter.read(path)); if (!snap) return null;
	await snapshot("sebelum-pulih");
	const cur = merged(); let n = 0;
	for (const f of snap.files) {
		// kartu hilang, lebih lama, atau sempat diatur ulang ke nol (padahal di cadangan sudah ada progres) → ambil dari cadangan
		for (const [id, r] of Object.entries(f.cards)) { const c = cur.get(id); if (!c || r[3] > c[3] || (!c[6] && r[6] && !c[4])) { ME.cards[id] = r; n++; } }
		for (const [k, L] of Object.entries(f.log)) if (f.dev === ME.dev && !ME.log[k]) ME.log[k] = L;
		for (const [id, x] of Object.entries(f.flags)) if (!ME.flags[id]) ME.flags[id] = x;
		for (const [id, x] of Object.entries(f.links)) if (!ME.links[id]) ME.links[id] = x;
		for (const [id, x] of Object.entries(f.tgt)) if (!ME.tgt[id]) ME.tgt[id] = x;
	}
	if (snap.settings && !SET.upd) SET = { ...FC_DEF, ...snap.settings };
	MERGED = null; await fcFlush("pulihkan cadangan");
	return { cards: n };
}
/** Data MedPro (data.json) dicadangkan harian di folder plugin perangkat ini (tidak ikut sinkron — berisi data pasien). */
const localDir = (p: MedProPlugin) => normalizePath(`${p.manifest.dir ?? `.obsidian/plugins/${p.manifest.id}`}/cadangan`);
async function localDataBackup(p: MedProPlugin) {
	try {
		const a = p.app.vault.adapter; const dir = localDir(p); if (!(await a.exists(dir))) await a.mkdir(dir);
		const f = `${dir}/data-${today()}.json`; if (await a.exists(f)) return;
		await a.write(f, JSON.stringify(p.data));
		const old = (await a.list(dir)).files.filter((x) => /data-\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort();
		for (const x of old.slice(0, Math.max(0, old.length - 7))) { try { await a.remove(x); } catch { /* */ } }
	} catch (e) { console.warn("MedPro: cadangan lokal data.json gagal", e); }
}
export async function listLocalData(p: MedProPlugin): Promise<{ path: string; day: string; size: number }[]> {
	const a = p.app.vault.adapter; const dir = localDir(p); if (!(await a.exists(dir))) return [];
	const out: { path: string; day: string; size: number }[] = [];
	for (const f of (await a.list(dir)).files.filter((x) => /data-\d{4}-\d{2}-\d{2}\.json$/.test(x))) { const st = await a.stat(f); out.push({ path: f, day: /data-(\d{4}-\d{2}-\d{2})/.exec(f)?.[1] ?? "", size: st?.size ?? 0 }); }
	return out.sort((x, y) => (y.day > x.day ? 1 : -1));
}
/** Pulihkan data.json dari cadangan lokal (data sekarang dicadangkan dulu). */
export async function restoreLocalData(p: MedProPlugin, path: string): Promise<boolean> {
	try {
		const a = p.app.vault.adapter; const txt = await a.read(path); const data = JSON.parse(txt) as Record<string, unknown>;
		if (!data || typeof data !== "object" || !("settings" in data)) return false;
		await a.write(`${localDir(p)}/data-sebelum-pulih-${Date.now()}.json`, JSON.stringify(p.data));
		(p as unknown as { data: unknown }).data = data; await p.saveData(data); return true;
	} catch (e) { console.error(e); return false; }
}

// ------------------------------------------------------------------ deteksi "tereset"
const LS_N = "medpro-fc-count";
function rememberCount(p: MedProPlugin, n: number) { try { p.app.saveLocalStorage(LS_N, String(n)); } catch { /* */ } }
/** Bila jumlah kartu berjadwal anjlok jauh dibanding terakhir kali, kemungkinan data tereset. */
export function looksReset(p: MedProPlugin): { was: number; now: number } | null {
	try { const was = Number(p.app.loadLocalStorage(LS_N) ?? 0); const now = merged().size; if (was >= 20 && now < was * 0.5) return { was, now }; } catch { /* */ }
	return null;
}

// ------------------------------------------------------------------ migrasi data lama
/** Pindahkan sekali: jadwal kotak RemNote 5.12, kartu penyakit lama (data.json). */
/** Jadwal lama belum dipindah di perangkat ini. */
export const perluPindah = () => !!ME && !ME.mig;
export async function migrateLegacy(p: MedProPlugin, legacy: { rnProg?: Record<string, [number, string]>; dzSrs?: Record<string, { b: number; due: number }>; gapsRn: number[]; gapsDz: number[] }) {
	if (!ME || ME.mig) return 0;
	let n = 0;
	for (const [id, [b, due]] of Object.entries(legacy.rnProg ?? {})) { if (merged().has(id)) continue; const c = fromBox(b, new Date(`${due}T08:00:00`).getTime(), legacy.gapsRn); ME.cards[id] = rowOf(c); n++; }
	for (const [id, s] of Object.entries(legacy.dzSrs ?? {})) { if (merged().has(id) || !s) continue; const c = fromBox(s.b ?? 0, s.due ?? Date.now(), legacy.gapsDz); ME.cards[id] = rowOf(c); n++; }
	ME.mig = Date.now(); MERGED = null;
	if (n) await snapshot("sebelum-migrasi");
	await fcFlush("pindah data lama");
	return n;
}
export const meDev = () => ME?.dev ?? "";
