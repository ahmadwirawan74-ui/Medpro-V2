/**
 * MedPro 3.2 — Sinkron kalender antar perangkat lewat Obsidian Sync (atau iCloud/Syncthing/Drive).
 * Setiap butir (acara, kebiasaan, to-do pribadi, shift jaga, log Pomodoro per hari per perangkat) disimpan sebagai
 * satu catatan kecil di folder vault "MedPro/Sinkron". Satu file per butir → tidak ada konflik penimpaan;
 * butir terbaru menang. Data pasien TIDAK ikut (CPPT punya server tim sendiri).
 */
import { normalizePath, TAbstractFile, TFile } from "obsidian";
import type MedProPlugin from "./main";
import { med } from "./medis";
import { applyRemote, hashOf, localChanges, markSynced, newMeta, RepItem, RepMeta } from "./replica";

type X = Record<string, unknown>;
interface VS { on?: boolean; last?: number; err?: string; n?: number }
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
	for (const t of m.jaga?.tasks ?? []) if (!t.pid) out.set("td:" + t.id, t);
	for (const s of ((x.kontak as { shifts?: { id: string }[] } | undefined)?.shifts ?? [])) out.set("sh:" + s.id, s);
	const dev = deviceId(p); const byDay = new Map<string, Sess[]>();
	for (const s of ((x.pomo as { log?: Sess[] } | undefined)?.log ?? [])) { if (s.dev && s.dev !== dev) continue; const d = new Date(s.t); const k = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; const a = byDay.get(k) ?? []; a.push(s); byDay.set(k, a); }
	for (const [d, a] of byDay) out.set(`pd:${d}-${dev}`, a.map((s) => ({ ...s, dev })));
	return out;
}
function apply(p: MedProPlugin, k: string, d: unknown | null) {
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

// ---------------------------------------------------------------- berkas
const fname = (k: string) => k.replace(/[^a-zA-Z0-9_-]/g, "_") + ".md";
const HEAD = "<!-- MedPro · data kalender tersinkron antar perangkat. Jangan diedit/dihapus manual. -->\n```json\n";
const enc = (it: RepItem) => HEAD + JSON.stringify(it) + "\n```\n";
const dec = (s: string): RepItem | null => { const m = /```json\n([\s\S]*?)\n```/.exec(s); if (!m) return null; try { const it = JSON.parse(m[1]) as RepItem; return it && typeof it.k === "string" ? it : null; } catch { return null; } };
const written = new Map<string, string>();   // path → hash isi yang terakhir kita tulis

let running: Promise<number> | null = null;
export function vaultSync(p: MedProPlugin): Promise<number> {
	if (running) return running;
	running = (async () => {
		const v = vsCfg(p); if (!v.on) return 0;
		const vault = p.app.vault; const folder = folderOf(p);
		try {
			if (!vault.getAbstractFileByPath(folder)) { await vault.createFolder(folder).catch(() => undefined); }
			const files = vault.getFiles().filter((f) => f.path.startsWith(folder + "/") && f.extension === "md");
			const remote: RepItem[] = [];
			for (const f of files) { const it = dec(await vault.cachedRead(f)); if (it) remote.push(it); }
			const meta = loadMeta(p);
			const mine = localChanges(meta, collect(p), deviceId(p));
			for (const it of mine) {
				const path = `${folder}/${fname(it.k)}`; const body = enc(it);
				const ex = vault.getAbstractFileByPath(path);
				if (ex instanceof TFile) await vault.modify(ex, body); else await vault.create(path, body).catch(async () => { const f2 = vault.getAbstractFileByPath(path); if (f2 instanceof TFile) await vault.modify(f2, body); });
				written.set(path, hashOf(body));
			}
			markSynced(meta, mine);
			const mk = new Set(mine.map((x) => x.k));
			const n = applyRemote(meta, remote.filter((x) => !mk.has(x.k)), collect(p), (k, d) => apply(p, k, d));
			// bersihkan nisan (butir terhapus) yang sudah > 30 hari
			for (const it of remote) if (it.d === null && Date.now() - it.u > 30 * 864e5) { const f = vault.getAbstractFileByPath(`${folder}/${fname(it.k)}`); if (f) await vault.delete(f).catch(() => undefined); }
			saveMeta(p, meta);
			v.last = Date.now(); v.err = undefined; v.n = files.length;
			if (n) { p.requestSave(); p.refreshViews(); }
			return n;
		} catch (e) { v.err = (e as Error).message; return -1; }
	})();
	void running.finally(() => { running = null; });
	return running;
}
/** Pantau perubahan dari perangkat lain (Obsidian Sync menulis berkas → kita gabungkan). */
export function watchVault(p: MedProPlugin) {
	let t = 0;
	const kick = (f: TAbstractFile) => {
		if (!vsCfg(p).on || !f.path.startsWith(folderOf(p) + "/")) return;
		window.clearTimeout(t); t = window.setTimeout(() => void vaultSync(p), 1500);
	};
	p.registerEvent(p.app.vault.on("modify", kick));
	p.registerEvent(p.app.vault.on("create", kick));
	p.registerEvent(p.app.vault.on("delete", kick));
	// perubahan lokal → tulis ke vault (dijeda agar tidak tiap ketikan)
	let w = 0;
	p.onSaveRequest(() => { if (!vsCfg(p).on) return; window.clearTimeout(w); w = window.setTimeout(() => void vaultSync(p), 4000); });
}
