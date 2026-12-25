/**
 * MedPro 3.2 — Server CPPT tim (Google Sheets milik pengguna lewat Apps Script).
 * SEMUA pasien CPPT beserta catatan SOAP, hasil lab & to-do pasien tersinkron otomatis dengan anggota tim
 * (kode ruangan + kunci yang sama). Rekan tanpa MedPro bisa membuka halaman baca-saja.
 */
import { Notice, requestUrl, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type MedProPlugin from "./main";
import type { CpptNote, CpptPatient } from "./med-cppt";
import { copyText, med } from "./medis";
import { GAS_CODE } from "./sync-gas";
import { applyRemote, localChanges, markSynced, newMeta, RepItem, RepMeta } from "./replica";
import { play } from "./sound";
import { kenali, kunciR, naikkanVersi, tinjauMasuk } from "./alur/perangkat";

export interface TeamCfg { url: string; room: string; key: string; on: boolean; last?: number; err?: string; meta: RepMeta; n?: number; lastIn?: number }
type MX = { x?: Record<string, unknown>; cppt?: { patients: CpptPatient[]; notes: CpptNote[] }; jaga?: { tasks: { id: string; pid?: string }[] } };
export function teamCfg(p: MedProPlugin): TeamCfg {
	const m = med(p) as unknown as MX; const x = (m.x ??= {});
	const old = x.sync as { url?: string; room?: string; key?: string } | undefined;   // dari 3.1 (server serah terima)
	const t = (x.team ??= { url: old?.url ?? "", room: old?.room ?? "", key: old?.key ?? "", on: !!(old?.url && old.room && old.key), meta: newMeta() }) as TeamCfg;
	t.meta ??= newMeta();
	return t;
}
export const teamReady = (p: MedProPlugin) => { const t = teamCfg(p); return !!(t.on && t.url && t.room && t.key); };
const rnd = (n: number) => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; let o = ""; for (const x of crypto.getRandomValues(new Uint8Array(n))) o += a[x % a.length]; return o; };
const docName = (p: MedProPlugin) => { const d = med(p).doc; return d?.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : `dr. ${d.name}`) : "Anggota tim"; };
const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

interface Res { ok: boolean; msg?: string; code?: string; items?: RepItem[]; now?: number }
async function call(p: MedProPlugin, q: Record<string, unknown>): Promise<Res> {
	const t = teamCfg(p);
	const body = JSON.stringify({ ...q, room: t.room, key: t.key, from: docName(p) });
	try {
		const r = await requestUrl({ url: t.url, method: "POST", contentType: "text/plain;charset=utf-8", body, throw: false });
		let j: unknown = null; try { j = r.json; } catch { j = null; }
		if ((!j || typeof j !== "object") && body.length < 6000) { const g = await requestUrl({ url: t.url + (t.url.includes("?") ? "&" : "?") + "q=" + b64url(body), method: "GET", throw: false }); try { j = g.json; } catch { j = null; } }
		if (!j || typeof j !== "object") return { ok: false, msg: `Server tidak merespons dengan benar (HTTP ${r.status}). Pastikan deploy Web app dengan akses "Anyone" dan kode server versi terbaru.` };
		return j as Res;
	} catch (e) { return { ok: false, msg: "Tidak ada koneksi: " + (e as Error).message }; }
}

// ---------------------------------------------------------------- koleksi lokal
function collect(p: MedProPlugin): Map<string, unknown> {
	const m = med(p) as unknown as MX; const out = new Map<string, unknown>();
	const c = m.cppt; if (!c) return out;
	const ids = new Set(c.patients.map((x) => x.id));
	for (const x of c.patients) out.set("pt:" + x.id, x);
	for (const n of c.notes) if (ids.has(n.pid)) out.set("nt:" + n.id, n);
	const labs = ((m.x?.labs as { labs?: Record<string, unknown[]> } | undefined)?.labs) ?? {};
	for (const [pid, arr] of Object.entries(labs)) if (ids.has(pid) && arr?.length) out.set("lab:" + pid, arr);
	for (const t of m.jaga?.tasks ?? []) if (t.pid && ids.has(t.pid)) out.set("tk:" + t.id, t);
	return out;
}
function apply(p: MedProPlugin, k: string, d: unknown | null) {
	const m = med(p) as unknown as MX & { x: Record<string, unknown> };
	m.cppt ??= { patients: [], notes: [], header: { faskes: "", unit: "", addr: "" } } as never;
	const c = m.cppt!; const [kind, id] = [k.slice(0, k.indexOf(":")), k.slice(k.indexOf(":") + 1)];
	const up = <T extends { id: string }>(arr: T[], v: T | null) => { const i = arr.findIndex((x) => x.id === id); if (v === null) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = v; else arr.push(v); };
	if (kind === "pt") up(c.patients, d as CpptPatient | null);
	else if (kind === "nt") up(c.notes, d as CpptNote | null);
	else if (kind === "lab") { const L = ((m.x.labs ??= { labs: {}, pid: "", sel: ["hb", "cr", "k"] }) as { labs: Record<string, unknown> }); if (d === null) delete L.labs[id]; else L.labs[id] = d; }
	else if (kind === "tk") { m.jaga ??= { tasks: [], sbar: {}, shift: "" } as never; up(m.jaga!.tasks as { id: string }[], d as { id: string } | null); }
}

let running: Promise<number> | null = null;
/** Sinkron dua arah. Mengembalikan jumlah perubahan dari tim yang diterapkan (−1 bila gagal). */
export function teamSync(p: MedProPlugin, manual = false): Promise<number> {
	if (running) return running;
	running = (async () => {
		const t = teamCfg(p); if (!teamReady(p)) return -1;
		naikkanVersi(p); let cur = collect(p);
		let mine = localChanges(t.meta, cur, docName(p));
		// 10.0: server hanya menyimpan versi terbaru, jadi versi rekan diambil dan dibandingkan sebelum versi kita dikirim
		if (mine.length) { const r0 = await call(p, { a: "sync", since: t.meta.since, items: [] }); if (r0.ok) { const tj = tinjauMasuk(p, t.meta, r0.items ?? [], cur, docName(p), (k, d) => apply(p, k, d)); if (tj.bentrok) p.kabariBentrok(tj.bentrok); cur = collect(p); mine = localChanges(t.meta, cur, docName(p)); } }
		const r = await call(p, { a: "sync", since: t.meta.since, items: mine });
		const hadErr = t.err;
		if (!r.ok) { t.err = r.msg ?? r.code ?? "gagal"; if (t.err !== hadErr) p.requestSave(); if (manual) new Notice("❌ Sinkron CPPT tim gagal: " + t.err, 8000); return -1; }
		markSynced(t.meta, mine);
		const theirs = (r.items ?? []).filter((x) => !mine.some((y) => y.k === x.k && y.u === x.u));
		const n = applyRemote(t.meta, theirs, collect(p), (k, d) => apply(p, k, d)); kenali(p, theirs.map((x) => kunciR(x.k)).filter((x): x is string => !!x));
		t.meta.since = Math.max(t.meta.since, r.now ?? 0); t.last = Date.now(); t.err = undefined; t.n = (t.n ?? 0) + mine.length;
		if (n) t.lastIn = Date.now();
		// 5.9.1: simpan hanya bila ada yang berubah (dulu tersimpan tiap menit → memicu sinkron vault berantai)
		if (mine.length || n || manual || hadErr) p.requestSave();
		if (n) { p.refreshViews(!manual); if (!manual) new Notice(`👥 CPPT tim: ${n} pembaruan dari rekan`, 5000); }
		if (manual) new Notice(`✅ CPPT tim tersinkron — terkirim ${mine.length}, diterima ${n}`);
		return n;
	})();
	void running.finally(() => { running = null; });
	return running;
}
export const viewerLink = (p: MedProPlugin) => { const t = teamCfg(p); return `${t.url}${t.url.includes("?") ? "&" : "?"}room=${encodeURIComponent(t.room)}&key=${encodeURIComponent(t.key)}`; };

/** Pil status kecil untuk kepala halaman CPPT. */
export function teamPill(hub: HubView, el: HTMLElement) {
	const p = hub.plugin; const t = teamCfg(p);
	const b = el.createEl("button", { cls: "mp-team-pill" + (teamReady(p) ? (t.err ? " is-err" : " is-on") : "") });
	setIcon(b.createSpan(), teamReady(p) ? "users" : "user-plus");
	b.createSpan({ text: teamReady(p) ? `Tim ${t.room}${t.last ? " · " + new Date(t.last).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : ""}${t.err ? " · gagal" : ""}` : "Hubungkan tim" });
	b.onclick = async () => { if (!teamReady(p)) { openTeam(hub); return; } b.addClass("is-busy"); await teamSync(p, true); b.removeClass("is-busy"); hub.renderPage(); };
	b.oncontextmenu = (e) => { e.preventDefault(); openTeam(hub); };
	if (teamReady(p)) { const g = el.createEl("button", { cls: "mp-team-cog", attr: { "aria-label": "Pengaturan tim", title: "Pengaturan server CPPT tim" } }); setIcon(g, "settings-2"); g.onclick = () => openTeam(hub); }
}
let openTeamFn: ((hub: HubView) => void) | null = null;
export function setOpenTeam(f: (hub: HubView) => void) { openTeamFn = f; }
const openTeam = (hub: HubView) => openTeamFn?.(hub);

// ---------------------------------------------------------------- panel pengaturan
const UI = { guide: false };
export function syncPanel(hub: HubView, el: HTMLElement) {
	const p = hub.plugin; const t = teamCfg(p); const ready = teamReady(p);
	const box = el.createDiv("mp-sy");
	const head = box.createDiv("mp-sy-head");
	const ic = head.createDiv("mp-sy-ic"); setIcon(ic, "users");
	const ht = head.createDiv("mp-grow"); ht.createDiv({ cls: "mp-strong", text: "Server CPPT tim (Google Sheets)" });
	ht.createDiv({ cls: "mp-small mp-muted", text: ready ? `Ruangan "${t.room}" · semua pasien CPPT tersinkron otomatis tiap ±1 menit${t.last ? ` · terakhir ${new Date(t.last).toLocaleTimeString("id-ID")}` : ""}` : "Hubungkan CPPT Anda dengan teman satu tim — sekali pasang ±5 menit" });
	head.createSpan({ cls: "mp-sy-dot" + (ready ? (t.err ? " is-err" : " is-on") : ""), text: ready ? (t.err ? "Gagal" : "Aktif") : "Belum aktif" });
	if (t.err) box.createDiv({ cls: "mp-sy-err", text: "❌ " + t.err });
	if (ready) {
		const act = box.createDiv("mp-sy-acts");
		const s = act.createEl("button", { cls: "mp-btn mp-btn-primary" }); setIcon(s.createSpan(), "refresh-cw"); s.createSpan({ text: "Sinkron sekarang" });
		s.onclick = async () => { s.disabled = true; await teamSync(p, true); hub.renderPage(); };
		const lk = act.createEl("button", { cls: "mp-btn" }); setIcon(lk.createSpan(), "link"); lk.createSpan({ text: "Tautan baca-saja" });
		lk.onclick = () => copyText(viewerLink(p), "Tautan halaman CPPT tim disalin (berisi kunci — bagikan hanya ke tim)");
		const sh = act.createEl("button", { cls: "mp-btn" }); setIcon(sh.createSpan(), "share-2"); sh.createSpan({ text: "Undang teman" });
		sh.onclick = () => copyText(`Gabung CPPT tim MedPro\nURL server: ${t.url}\nRuangan: ${t.room}\nKunci: ${t.key}\n\nBuka MedPro → CPPT → Hubungkan tim, tempel ketiganya. RAHASIA — khusus tim jaga.`, "Undangan tim disalin — kirim lewat chat pribadi");
		const off = act.createEl("button", { cls: "mp-btn mp-btn-ghost" }); setIcon(off.createSpan(), "unplug"); off.createSpan({ text: "Putuskan" });
		let armed = 0; off.onclick = () => { if (Date.now() - armed > 3500) { armed = Date.now(); new Notice("Ketuk sekali lagi untuk memutus sinkron tim (data lokal tetap ada)"); return; } t.on = false; p.requestSave(); hub.renderPage(); };
		box.createDiv({ cls: "mp-small mp-muted", text: "Catatan SOAP, lab, dan to-do pasien yang Anda tulis langsung muncul di perangkat rekan (dan sebaliknya). Catatan menyimpan nama penulisnya." });
	}
	const g = box.createEl("details", { cls: "mp-sy-guide" }); g.open = !ready || UI.guide; g.ontoggle = () => (UI.guide = g.open);
	g.createEl("summary", { text: ready ? "⚙️ Pengaturan server" : "🚀 Cara memasang (sekali saja)" });
	const ol = g.createEl("ol", { cls: "mp-sy-steps" });
	ol.createEl("li", { text: "Satu orang di tim: buat Google Sheet baru (sheets.new) → menu Ekstensi → Apps Script." });
	const li2 = ol.createEl("li"); li2.createSpan({ text: "Hapus isi editor, tempel kode server: " }); const cb = li2.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Salin kode server" }); cb.onclick = () => copyText(GAS_CODE, "Kode Apps Script disalin");
	ol.createEl("li", { text: "Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone → salin URL /exec." });
	ol.createEl("li", { text: "Isi URL, nama ruangan, buat kunci, lalu Simpan & hubungkan. Kirim “Undang teman” ke rekan — mereka cukup menempel 3 isian yang sama." });
	const f = g.createDiv("mp-sy-form");
	const fld = (label: string, val: string, ph: string, type = "text") => { const w = f.createDiv("mp-sy-f"); w.createEl("label", { text: label }); const i = w.createEl("input", { type, cls: "mp-md-in", attr: { placeholder: ph, spellcheck: "false", "data-nosave": "1" } }); i.value = val; return i; };
	const url = fld("URL Web app (/exec)", t.url, "https://script.google.com/macros/s/…/exec");
	const room = fld("Kode ruangan tim", t.room, "mis. igd-rsud-a");
	const key = fld("Kunci ruangan (rahasia, min. 8 karakter)", t.key, "dibuat otomatis");
	const r = f.createDiv("mp-sy-row");
	const gen = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Buat kunci acak" }); gen.onclick = () => { key.value = rnd(14); if (!room.value) room.value = "tim-" + rnd(4); };
	const sv = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Simpan & hubungkan" });
	sv.onclick = async () => {
		const u = url.value.trim();
		if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u) && !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u)) { new Notice("URL harus alamat Web app Apps Script (https://script.google.com/…/exec)"); return; }
		if (!room.value.trim()) { new Notice("Isi kode ruangan"); return; }
		if (key.value.trim().length < 8) key.value = rnd(14);
		const changed = t.url !== u || t.room !== room.value.trim().toLowerCase().replace(/\s+/g, "-") || t.key !== key.value.trim();
		Object.assign(t, { url: u, room: room.value.trim().toLowerCase().replace(/\s+/g, "-"), key: key.value.trim(), on: true });
		if (changed) t.meta = newMeta();
		p.requestSave(); sv.disabled = true; sv.setText("Menghubungkan…");
		const res = await call(p, { a: "ping" });
		sv.disabled = false; sv.setText("Simpan & hubungkan");
		if (!res.ok) { t.on = false; new Notice("❌ " + (res.msg ?? "Gagal terhubung"), 8000); p.requestSave(); return; }
		play("correct"); UI.guide = false; await teamSync(p, true); hub.renderPage();
	};
	g.createDiv({ cls: "mp-sy-warn", text: "🔒 Data pasien tersimpan di Google Sheet milik tim Anda dan hanya bisa dibaca dengan kunci ruangan. Bagikan kunci hanya ke tim jaga & patuhi aturan kerahasiaan rekam medis fasilitas Anda. Pasien yang dihapus di satu perangkat ikut terhapus di perangkat tim." });
}
