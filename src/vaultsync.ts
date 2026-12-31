/**
 * MedPro 3.2 — Sinkron kalender antar perangkat lewat Obsidian Sync (atau iCloud/Syncthing/Drive).
 * Setiap butir (acara, kebiasaan, to-do pribadi, shift jaga, log Pomodoro per hari per perangkat) disimpan sebagai
 * satu catatan kecil di folder vault "MedPro/Sinkron". Satu file per butir → tidak ada konflik penimpaan;
 * butir terbaru menang. Data pasien TIDAK ikut (CPPT punya server tim sendiri).
 *
 * 3.7 — "Sinkron semua data": bila diaktifkan, SELURUH data MedPro (pasien, CPPT, resep, puyer, racikan, catatan,
 * favorit, progres belajar, pengaturan per fitur…) ikut direplikasi. Data dipecah otomatis: setiap butir dalam
 * daftar yang ber-id dan setiap entri peta besar menjadi satu berkas kecil; sisanya per wadah. Jadi PC & HP bisa
 * mengubah hal berbeda bersamaan tanpa saling menimpa, dan setiap berkas jauh di bawah batas 5 MB Sync Standard.
 */
import { normalizePath, TAbstractFile, TFile } from "obsidian";
import type MedProPlugin from "./main";
import { med } from "./medis";
import { applyRemote, hashOf, localChanges, markSynced, newMeta, RepItem, RepMeta } from "./replica";
import { kenali, kunciR, naikkanVersi, satukanVersi, tinjauMasuk, versiR } from "./alur/perangkat";

type X = Record<string, unknown>;
interface VS { on?: boolean; all?: boolean; last?: number; err?: string; n?: number; first?: number }
const LS_META = "medpro-vsync-meta", LS_DEV = "medpro-device";
export function vsCfg(p: MedProPlugin): VS {
	const m = med(p) as unknown as { x?: X }; const x = (m.x ??= {});
	const v = (x.vsync ??= {}) as VS;
	if (v.on === undefined) v.on = syncPluginOn(p);
	return v;
}
const syncPluginOn = (p: MedProPlugin) => { try { return !!(p.app as unknown as { internalPlugins?: { plugins?: Record<string, { enabled?: boolean }> } }).internalPlugins?.plugins?.sync?.enabled; } catch { return false; } };
export const folderOf = (p: MedProPlugin) => normalizePath(`${p.data.settings.noteFolder || "MedPro"}/Sinkron`);
export function deviceId(p: MedProPlugin): string {
	let d = p.app.loadLocalStorage(LS_DEV) as string | null;
	if (!d) { d = Math.random().toString(36).slice(2, 8); p.app.saveLocalStorage(LS_DEV, d); }
	return d;
}
const loadMeta = (p: MedProPlugin): RepMeta => { const m = p.app.loadLocalStorage(LS_META) as RepMeta | null; return m && m.h ? m : newMeta(); };
const saveMeta = (p: MedProPlugin, m: RepMeta) => p.app.saveLocalStorage(LS_META, m);

// ---------------------------------------------------------------- koleksi lokal
interface Sess { t: number; dev?: string }
function collect(p: MedProPlugin): Map<string, unknown> {
	const m = med(p) as unknown as { x?: X; jaga?: { tasks: { id: string; pid?: string }[] } };
	const x = m.x ?? {}; const out = new Map<string, unknown>();
	const ag = x.agenda as { events?: { id: string }[]; habits?: { id: string }[] } | undefined;
	for (const e of ag?.events ?? []) out.set("ev:" + e.id, e);
	for (const h of ag?.habits ?? []) out.set("hb:" + h.id, h);
	const all = !!vsCfg(p).all;
	for (const t of m.jaga?.tasks ?? []) if (!t.pid || all) out.set("td:" + t.id, t);
	for (const s of ((x.kontak as { shifts?: { id: string }[] } | undefined)?.shifts ?? [])) out.set("sh:" + s.id, s);
	// Pomodoro: satu butir per hari per perangkat. 5.9.1: sesi dari perangkat lain ikut dikumpulkan sebagai cermin
	// (agar isi yang sudah diterima dikenali sama), tetapi butir itu hanya boleh ditulis/dihapus oleh pemiliknya.
	const dev = deviceId(p); const byDay = new Map<string, Sess[]>();
	for (const s of ((x.pomo as { log?: Sess[] } | undefined)?.log ?? [])) { const d = new Date(s.t); const k = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${s.dev || dev}`; const a = byDay.get(k) ?? []; a.push(s); byDay.set(k, a); }
	for (const [k, a] of byDay) out.set(`pd:${k}`, a.map((s) => ({ ...s, dev: s.dev || dev })));
	if (all) collectAll(p, out);
	return out;
}

// ---------------------------------------------------------------- 3.7: semua data (generik)
/** Jalur yang sudah ditangani butir lama, atau khusus perangkat ini (jangan direplikasi). */
const SKIP = new Set(["med.x.vsync", "med.x.agenda.events", "med.x.agenda.habits", "med.jaga.tasks", "med.x.kontak.shifts", "med.x.pomo.log", "med.x.pomo.run", "med.x.team", "med.x.tabhub", "med.x.dosishub", "med.x.vv10", "med.x.dev", "med.pt"]);
/**
 * 12.0: penunjuk layar milik satu perangkat, dengan nilai bawaannya. Pasien aktif dan pasien yang sedang dibuka di satu perangkat tidak boleh berganti
 * karena perangkat lain membuka pasien lain. Yang dikirim hanya nilai bawaannya, supaya versi lama tetap menerima bentuk data yang sama.
 */
export const LOKAL: Record<string, Record<string, unknown>> = { "med.x.konteks101": { vid: "", tunda: "", akhir: [] }, "med.x.klinik": { sel: "", selPoli: "", sub: "abcde", psub: "soap" }, "med.x.bed": { sel: "", view: "denah" }, "med.x.ronde": { idx: 0, view: "kartu" }, "med.x.pasien": { pid: "", q: "", tab: "ring" } };
/** Butir dari perangkat lain dengan penunjuk layarnya dikembalikan ke bawaan, supaya sidiknya sama dengan milik perangkat ini. */
export function tanpaPenunjuk(it: RepItem): RepItem { const [g, j, path] = it.k.split("|"), L = g === "g" && j === "b" ? LOKAL[path] : undefined, d = it.d as { v?: X; it?: string[] } | null; return L && d?.v ? { ...it, d: { ...d, v: { ...d.v, ...L } } } : it; }
const isObj = (v: unknown): v is X => !!v && typeof v === "object" && !Array.isArray(v);
const isIdList = (v: unknown): v is { id: string }[] => Array.isArray(v) && v.length > 0 && v.every((o) => isObj(o) && typeof (o as { id?: unknown }).id === "string" && (o as { id: string }).id !== "");
function walk(path: string, v: unknown, depth: number, out: Map<string, unknown>, skip: Set<string> = SKIP): boolean {
	if (skip.has(path)) return true;
	if (isIdList(v)) { const ids = new Set<string>(); for (const it of v) { if (ids.has(it.id)) continue; ids.add(it.id); out.set(`g|i|${path}|${it.id}`, it); } out.set(`g|o|${path}`, [...ids]); return true; }
	if (!isObj(v)) return false;
	const keys = Object.keys(v);
	// peta besar (mis. progres per penyakit / catatan per obat) → satu berkas per entri
	if (depth >= 2 && path !== "med.x" && keys.length > 24) { for (const k of keys) out.set(`g|r|${path}|${k}`, v[k]); out.set(`g|m|${path}`, 1); return true; }
	if (depth > 5) return false;
	const blob: X = {}; const it: string[] = [];
	for (const k of keys) { if (walk(`${path}.${k}`, v[k], depth + 1, out, skip)) it.push(k); else blob[k] = v[k]; }
	if (LOKAL[path]) Object.assign(blob, LOKAL[path]);
	out.set(`g|b|${path}`, { v: blob, it });
	return true;
}
/** 10.0: seluruh data sebagai butir kecil, untuk menggabungkan data.json yang datang dari luar. */
export const pecah = (m: unknown): Map<string, unknown> => { const out = new Map<string, unknown>(); walk("med", m, 1, out, new Set()); return out; };
function collectAll(p: MedProPlugin, out: Map<string, unknown>) {
	walk("med", med(p), 1, out);
	out.set("g|v|xp", p.data.xp ?? 0);
}
/** Ambil / buat wadah di jalur "med.x.a" (objek). */
function at(p: MedProPlugin, path: string, mk: () => unknown = () => ({})): { parent: X; key: string } {
	const parts = path.split("."); let cur: X = p.data as unknown as X;
	for (let i = 0; i < parts.length - 1; i++) { const k = parts[i]; if (!isObj(cur[k])) cur[k] = {}; cur = cur[k] as X; }
	const key = parts[parts.length - 1];
	if (cur[key] === undefined) cur[key] = mk();
	return { parent: cur, key };
}
export function applyAll(p: MedProPlugin, k: string, d: unknown | null) {
	const [, kind, path, id] = k.split("|");
	if (kind === "v") { if (path === "xp" && typeof d === "number") p.data.xp = d; return; }
	if (kind === "b") {
		const { parent, key } = at(p, path); const old = isObj(parent[key]) ? (parent[key] as X) : {};
		if (d === null) return;   // wadah tidak pernah dihapus utuh
		const b = d as { v: X; it: string[] }; const nw: X = { ...b.v };
		for (const c of b.it ?? []) if (old[c] !== undefined) nw[c] = old[c];
		for (const c of Object.keys(LOKAL[path] ?? {})) nw[c] = old[c] ?? structuredClone(LOKAL[path][c]);
		parent[key] = nw; return;
	}
	if (kind === "i") {
		const { parent, key } = at(p, path, () => []); if (!Array.isArray(parent[key])) parent[key] = [];
		const arr = parent[key] as { id: string }[]; const i = arr.findIndex((y) => y.id === id);
		if (d === null) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = d as { id: string }; else arr.push(d as { id: string });
		return;
	}
	if (kind === "o") {   // urutan daftar
		const { parent, key } = at(p, path, () => []); const arr = Array.isArray(parent[key]) ? (parent[key] as { id: string }[]) : [];
		if (!Array.isArray(d)) return; const pos = new Map((d as string[]).map((x, i) => [x, i]));
		parent[key] = [...arr].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9)); return;
	}
	if (kind === "r") { const { parent, key } = at(p, path); if (!isObj(parent[key])) parent[key] = {}; const r = parent[key] as X; if (d === null) delete r[id]; else r[id] = d; return; }
}
function apply(p: MedProPlugin, k: string, d: unknown | null) {
	if (k.startsWith("g|")) { applyAll(p, k, d); return; }
	const m = med(p) as unknown as { x: X; jaga?: { tasks: { id: string }[]; sbar: X; shift: string } };
	m.x ??= {};
	const kind = k.slice(0, 2), id = k.slice(3);
	const up = <T extends { id: string }>(arr: T[], v: T | null) => { const i = arr.findIndex((y) => y.id === id); if (v === null) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = v; else arr.push(v); };
	if (kind === "ev" || kind === "hb") { const ag = (m.x.agenda ??= {}) as { events?: { id: string }[]; habits?: { id: string }[] }; up((kind === "ev" ? (ag.events ??= []) : (ag.habits ??= [])), d as { id: string } | null); }
	else if (kind === "td") { m.jaga ??= { tasks: [], sbar: {}, shift: "" }; up(m.jaga.tasks, d as { id: string } | null); }
	else if (kind === "sh") { const ks = (m.x.kontak ??= { contacts: [], shifts: [], remind: 60, month: "" }) as { shifts: { id: string }[] }; ks.shifts ??= []; up(ks.shifts, d as { id: string } | null); }
	else if (kind === "pd") {
		const dev = id.split("-").pop()!; const day = id.split("-")[0];
		const pm = (m.x.pomo ??= {}) as { log?: Sess[] }; pm.log ??= [];
		const key = (t: number) => { const dd = new Date(t); return `${dd.getFullYear()}${String(dd.getMonth() + 1).padStart(2, "0")}${String(dd.getDate()).padStart(2, "0")}`; };
		pm.log = pm.log.filter((s) => !(s.dev === dev && key(s.t) === day));
		if (d) pm.log.push(...(d as Sess[]));
		pm.log.sort((a, b) => a.t - b.t);
	}
}

// ---------------------------------------------------------------- 5.9.1: cakupan & kepemilikan butir
/* Sebelum 5.9.1 dua hal membuat MedPro "terrefresh" berulang di semua perangkat (dan bisa menghapus data):
 *  1. Butir Pomodoro perangkat lain tidak ikut dikumpulkan, jadi perangkat penerima menganggapnya "terhapus" dan
 *     mengirim nisan; pemiliknya menerbitkan ulang → bolak-balik tanpa henti, tiap putaran memuat ulang halaman.
 *  2. Perangkat dengan "Sinkron semua data" MATI tetap menerapkan data penuh dari perangkat lain lalu menisankannya
 *     → data daftar (pasien, catatan, dll.) di perangkat yang AKTIF ikut terhapus.
 * Aturannya sekarang: butir Pomodoro hanya ditulis pemiliknya; butir di luar cakupan perangkat ini diabaikan;
 * nisan hanya dikirim bila butirnya benar-benar sudah tidak ada di perangkat ini. */
const isPd = (k: string) => k.startsWith("pd:");
const pdOwner = (k: string) => k.slice(k.lastIndexOf("-") + 1);
/** Baca nilai di jalur "med.x.a" tanpa membuat apa pun. */
function peek(p: MedProPlugin, path: string): unknown {
	let cur: unknown = p.data;
	for (const k of path.split(".")) { if (!cur || typeof cur !== "object") return undefined; cur = (cur as X)[k]; }
	return cur;
}
const taskOf = (p: MedProPlugin, id: string) => ((med(p) as unknown as { jaga?: { tasks?: { id: string; pid?: string }[] } }).jaga?.tasks ?? []).find((t) => t.id === id);
/** Butir masih ada di perangkat ini (hanya keluar dari cakupan, bukan dihapus pengguna)? */
function stillHere(p: MedProPlugin, k: string): boolean {
	if (k.startsWith("td:")) return !!taskOf(p, k.slice(3));
	if (k.startsWith("g|")) {
		const [, kind, path, id] = k.split("|");
		if (kind === "i") { const a = peek(p, path); return Array.isArray(a) && a.some((o) => isObj(o) && (o as { id?: unknown }).id === id); }
		if (kind === "r") { const o = peek(p, path); return isObj(o) && Object.prototype.hasOwnProperty.call(o, id); }
		return true;   // wadah, urutan & penanda tidak pernah dinisankan
	}
	return false;
}
/** Perubahan lokal yang boleh dikirim perangkat ini. */
function publishable(p: MedProPlugin, it: RepItem, dev: string, all: boolean): boolean {
	if (isPd(it.k)) return pdOwner(it.k) === dev;
	if (it.k.startsWith("g|") && !all) return false;
	if (it.d === null) return !stillHere(p, it.k);
	return true;
}
/** Butir dari perangkat lain yang boleh diterapkan di sini. */
function acceptable(p: MedProPlugin, it: RepItem, dev: string, all: boolean): boolean {
	if (isPd(it.k)) return pdOwner(it.k) !== dev;   // sesi Pomodoro kita sendiri: perangkat inilah sumbernya
	if (it.k.startsWith("g|")) return all && !SKIP.has(it.k.split("|")[2]);
	if (it.k.startsWith("td:") && !all) { const d = it.d as { pid?: string } | null; if (d ? !!d.pid : !!taskOf(p, it.k.slice(3))?.pid) return false; }
	return true;
}

// ---------------------------------------------------------------- berkas
const fname = (k: string) => k.startsWith("g|") ? `data/${k.slice(2).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 70)}-${hashOf(k).split(":")[0]}.md` : k.replace(/[^a-zA-Z0-9_-]/g, "_") + ".md";
const HEAD = "<!-- MedPro · data tersinkron antar perangkat. Jangan diedit/dihapus manual. -->\n```json\n";
const enc = (it: RepItem) => HEAD + JSON.stringify(it.d === null ? it : { ...it, c: hashOf(it.d) }) + "\n```\n";
const dec = (s: string): RepItem | null => { const m = /```json\n([\s\S]*?)\n```/.exec(s); if (!m) return null; try { const it = JSON.parse(m[1]) as RepItem; return it && typeof it.k === "string" && (!it.c || it.d === null || hashOf(it.d) === it.c) ? it : null; } catch { return null; } };
const written = new Map<string, string>();
const rcache = new Map<string, { m: number; s: number; it: RepItem | null }>();   // berkas yang sudah dibaca (hemat baterai HP)   // path → hash isi yang terakhir kita tulis

let running: Promise<number> | null = null;
export function vaultSync(p: MedProPlugin): Promise<number> {
	if (running) return running;
	running = (async () => {
		const v = vsCfg(p); if (!v.on) return 0;
		const vault = p.app.vault; const folder = folderOf(p);
		try {
			if (!vault.getAbstractFileByPath(folder)) { await vault.createFolder(folder).catch(() => undefined); }
			const files = vault.getFiles().filter((f) => f.path.startsWith(folder + "/") && f.extension === "md");
			const remote: RepItem[] = [], rusak = new Set<string>(); naikkanVersi(p);
			for (const f of files) {
				const c = rcache.get(f.path);
				let it: RepItem | null;
				if (c && c.m === f.stat.mtime && c.s === f.stat.size) it = c.it; else { it = dec(await vault.cachedRead(f)); if (it) it = tanpaPenunjuk(it); rcache.set(f.path, { m: f.stat.mtime, s: f.stat.size, it }); }
				if (it) remote.push(it); else rusak.add(f.path);
			}
			const meta = loadMeta(p); const dev = deviceId(p); const all = !!v.all;
			// butir Pomodoro milik kita yang diubah/dinisankan perangkat lain (versi lama): terbitkan ulang versi kita
			for (const it of remote) if (isPd(it.k) && pdOwner(it.k) === dev && it.u > (meta.u[it.k] ?? 0)) { meta.u[it.k] = it.u; meta.h[it.k] = "↻"; }
			// 10.0: berkas yang rusak atau tercampur oleh penggabungan teks ditulis ulang dari data perangkat ini
			if (rusak.size) for (const k of collect(p).keys()) if (rusak.has(`${folder}/${fname(k)}`)) meta.h[k] = "↻";
			// 10.0: catatan klinis yang diubah di dua perangkat disimpan keduanya sampai ditinjau (alur/perangkat.ts)
			const tj = tinjauMasuk(p, meta, remote.filter((x) => acceptable(p, x, dev, all)), collect(p), dev, (k, d) => applyAll(p, k, d));
			let mine = localChanges(meta, collect(p), dev).filter((it) => publishable(p, it, dev, all));
			// sinkron pertama di perangkat ini: data yang sudah ada di vault (dari perangkat lain) didahulukan,
			// supaya HP yang masih kosong tidak menimpa data PC dengan nilai bawaan.
			const firstAll = !!v.all && !v.first;
			if (firstAll || Object.keys(meta.h).length === 0) { const rk = new Set(remote.map((x) => x.k)); mine = mine.filter((x) => !rk.has(x.k) || tj.paksa.has(x.k)); for (const x of remote) if (rk.has(x.k) && !tj.paksa.has(x.k)) delete meta.h[x.k]; }
			if (mine.some((x) => x.k.startsWith("g|")) && !vault.getAbstractFileByPath(`${folder}/data`)) await vault.createFolder(`${folder}/data`).catch(() => undefined);
			for (const it of mine) { const q = kunciR(it.k); if (q) it.v = versiR(p, q); }
			for (const it of mine) {
				const path = `${folder}/${fname(it.k)}`; const body = enc(it);
				const ex = vault.getAbstractFileByPath(path);
				if (ex instanceof TFile) await vault.modify(ex, body); else await vault.create(path, body).catch(async () => { const f2 = vault.getAbstractFileByPath(path); if (f2 instanceof TFile) await vault.modify(f2, body); });
				written.set(path, hashOf(body));
			}
			markSynced(meta, mine);
			const mk = new Set(mine.map((x) => x.k));
			const n = applyRemote(meta, remote.filter((x) => !mk.has(x.k) && acceptable(p, x, dev, all)), collect(p), (k, d) => apply(p, k, d));
			const baru = remote.filter((x) => !mk.has(x.k) && kunciR(x.k)); for (const x of baru) satukanVersi(p, kunciR(x.k)!, x.v, x.d === null); kenali(p, baru.map((x) => kunciR(x.k)!));
			// bersihkan nisan (butir terhapus) yang sudah > 30 hari
			for (const it of remote) if (it.d === null && Date.now() - it.u > 30 * 864e5) { const f = vault.getAbstractFileByPath(`${folder}/${fname(it.k)}`); if (f) await vault.delete(f).catch(() => undefined); }
			meta.since = Date.now(); if (v.all && !v.first) v.first = Date.now();
			saveMeta(p, meta);
			v.last = Date.now(); v.err = undefined; v.n = files.length;
			// 5.9.1: muat ulang "lembut" — ditunda saat pengguna sedang mengetik/menggulir, digabung bila beruntun
			if (tj.bentrok) p.kabariBentrok(tj.bentrok);
			if (n || tj.paksa.size) { p.requestSave(); try { p.refreshViews(true); } catch { /* tampilan belum siap */ } }
			return n;
		} catch (e) { v.err = (e as Error).message; return -1; }
	})();
	void running.finally(() => { running = null; });
	return running;
}
/** Pantau perubahan dari perangkat lain (Obsidian Sync menulis berkas → kita gabungkan). */
export function watchVault(p: MedProPlugin) {
	let t = 0;
	const later = () => { window.clearTimeout(t); t = window.setTimeout(() => void vaultSync(p), 1500); };
	const kick = (f: TAbstractFile) => {
		if (!vsCfg(p).on || !f.path.startsWith(folderOf(p) + "/")) return;
		// 5.9.1: berkas yang baru saja kita tulis sendiri tidak perlu memicu sinkron ulang
		const h = written.get(f.path);
		if (h && f instanceof TFile) { void p.app.vault.cachedRead(f).then((s) => { if (hashOf(s) !== h) later(); }, later); return; }
		later();
	};
	p.registerEvent(p.app.vault.on("modify", kick));
	p.registerEvent(p.app.vault.on("create", kick));
	p.registerEvent(p.app.vault.on("delete", kick));
	// perubahan lokal → tulis ke vault (dijeda agar tidak tiap ketikan)
	let w = 0;
	p.onSaveRequest(() => { if (!vsCfg(p).on) return; window.clearTimeout(w); w = window.setTimeout(() => void vaultSync(p), 4000); });
}
