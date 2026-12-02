/**
 * MedPro 3.1 — Serah terima lewat server Google Sheets milik pengguna (Apps Script), tanpa QR.
 * Pengirim memilih beberapa pasien → SBAR + CPPT ringkas + lab dikirim ke "ruangan" (kode + kunci).
 * Penerima dengan MedPro: ambil & gabungkan ke CPPT. Rekan tanpa MedPro: buka tautan halaman baca-saja.
 */
import { Notice, requestUrl, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { buildPayload, findMatches, mergePayload, normPayload, Payload } from "./f-qr";
import { cppt } from "./med-cppt";
import { jaga } from "./med-jaga";
import { copyText, med } from "./medis";
import { store } from "./kit";
import { GAS_CODE } from "./sync-gas";
import { play } from "./sound";

export interface SyncCfg { url: string; room: string; key: string; ttl: number; lastPush?: number; lastPull?: number }
export const syncCfg = (hub: HubView) => store<SyncCfg>(hub, "sync", () => ({ url: "", room: "", key: "", ttl: 72 }));
export const syncReady = (hub: HubView) => { const s = syncCfg(hub); return !!(s.url && s.room && s.key); };
const rnd = (n: number) => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; let o = ""; const r = crypto.getRandomValues(new Uint8Array(n)); for (const x of r) o += a[x % a.length]; return o; };
const docName = (hub: HubView) => { const d = med(hub.plugin).doc; return d?.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : `dr. ${d.name}`) : "Dokter jaga"; };
const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

interface Res { ok: boolean; msg?: string; code?: string; n?: number; items?: { pid: string; name: string; from: string; t: number; payload: unknown }[]; shift?: { from: string; t: number; text: string }[] }
async function call(hub: HubView, q: Record<string, unknown>): Promise<Res> {
	const s = syncCfg(hub);
	if (!s.url) return { ok: false, msg: "Alamat server belum diatur" };
	const body = JSON.stringify({ ...q, room: s.room, key: s.key, ttl: s.ttl });
	try {
		const r = await requestUrl({ url: s.url, method: "POST", contentType: "text/plain;charset=utf-8", body, throw: false });
		let j: unknown = null; try { j = r.json; } catch { j = null; }
		if ((!j || typeof j !== "object") && body.length < 6000) { const g = await requestUrl({ url: s.url + (s.url.includes("?") ? "&" : "?") + "q=" + b64url(body), method: "GET", throw: false }); try { j = g.json; } catch { j = null; } }
		if (!j || typeof j !== "object") return { ok: false, msg: `Server tidak merespons dengan benar (HTTP ${r.status}). Pastikan deploy sebagai Web app dengan akses "Anyone".` };
		return j as Res;
	} catch (e) { return { ok: false, msg: "Tidak ada koneksi / server tidak terjangkau: " + (e as Error).message }; }
}
export const viewerLink = (hub: HubView) => { const s = syncCfg(hub); return `${s.url}${s.url.includes("?") ? "&" : "?"}room=${encodeURIComponent(s.room)}&key=${encodeURIComponent(s.key)}`; };

/** Kirim pasien terpilih (dan catatan shift) ke server. */
export async function pushPatients(hub: HubView, pids: string[], withShift = true): Promise<boolean> {
	if (!syncReady(hub)) { new Notice("Atur server serah terima dulu (Serah terima QR → tab Server)"); return false; }
	const items = pids.map((pid) => { const p = buildPayload(hub, pid, { notes: "3", sbar: true, labs: true }); return p ? { pid, name: p.p.name, payload: { ...p, from: docName(hub) } } : null; }).filter(Boolean);
	if (!items.length) { new Notice("Pilih minimal satu pasien"); return false; }
	const j = jaga(hub.plugin);
	const n = new Notice(`⏫ Mengirim ${items.length} pasien ke server…`, 0);
	const r = await call(hub, { a: "push", from: docName(hub), items, shift: withShift && j.shift.trim() ? j.shift.trim() : "" });
	n.hide();
	if (!r.ok) { new Notice("❌ Gagal mengirim: " + (r.msg ?? r.code ?? "")); play("wrong"); return false; }
	syncCfg(hub).lastPush = Date.now(); hub.plugin.requestSave(); play("correct");
	new Notice(`✅ ${r.n ?? items.length} pasien terkirim ke ruangan "${syncCfg(hub).room}". Rekan bisa mengambil di MedPro atau membuka tautan baca-saja.`, 8000);
	return true;
}

// ---------------------------------------------------------------- panel pengaturan & penerimaan
const UI = { busy: false, items: null as Res["items"] | null, shift: [] as NonNullable<Res["shift"]>, err: "", guide: false };
export function syncPanel(hub: HubView, el: HTMLElement) {
	const s = syncCfg(hub);
	const box = el.createDiv("mp-sy");
	const head = box.createDiv("mp-sy-head");
	const ic = head.createDiv("mp-sy-ic"); setIcon(ic, "cloud");
	const ht = head.createDiv("mp-grow"); ht.createDiv({ cls: "mp-strong", text: "Server serah terima (Google Sheets)" });
	ht.createDiv({ cls: "mp-small mp-muted", text: syncReady(hub) ? `Ruangan "${s.room}" · data otomatis terhapus setelah ${s.ttl} jam` : "Belum diatur — sekali saja, ±5 menit" });
	const st = head.createSpan({ cls: "mp-sy-dot" + (syncReady(hub) ? " is-on" : ""), text: syncReady(hub) ? "Siap" : "Belum aktif" });
	void st;

	// langkah pemasangan
	const g = box.createEl("details", { cls: "mp-sy-guide" }); g.open = !syncReady(hub) || UI.guide; g.ontoggle = () => (UI.guide = g.open);
	g.createEl("summary", { text: syncReady(hub) ? "⚙️ Pengaturan server" : "🚀 Cara memasang (sekali saja)" });
	const ol = g.createEl("ol", { cls: "mp-sy-steps" });
	const li1 = ol.createEl("li"); li1.createSpan({ text: "Buat Google Sheet baru di akun Anda (sheets.new), lalu menu " }); li1.createEl("b", { text: "Ekstensi → Apps Script" }); li1.createSpan({ text: "." });
	const li2 = ol.createEl("li"); li2.createSpan({ text: "Hapus isi editor, tempel kode server: " });
	const cb = li2.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Salin kode server" }); cb.onclick = () => copyText(GAS_CODE, "Kode Apps Script disalin — tempel di editor Apps Script");
	const li3 = ol.createEl("li"); li3.createSpan({ text: "Klik " }); li3.createEl("b", { text: "Deploy → New deployment → Web app" }); li3.createSpan({ text: ". Execute as: Me · Who has access: Anyone. Izinkan akses, lalu salin URL yang berakhiran /exec." });
	const li4 = ol.createEl("li"); li4.createSpan({ text: "Tempel URL di bawah, beri nama ruangan, lalu Simpan & uji." });
	const li5 = ol.createEl("li"); li5.createSpan({ text: "Bagikan kode ruangan + kunci ke tim jaga (sekali) — atau kirim tautan baca-saja ke rekan tanpa MedPro." });

	const f = g.createDiv("mp-sy-form");
	const fld = (label: string, val: string, ph: string, type = "text") => { const w = f.createDiv("mp-sy-f"); w.createEl("label", { text: label }); const i = w.createEl("input", { type, cls: "mp-md-in", attr: { placeholder: ph, spellcheck: "false", "data-nosave": "1" } }); i.value = val; return i; };
	const url = fld("URL Web app (/exec)", s.url, "https://script.google.com/macros/s/…/exec");
	const room = fld("Kode ruangan", s.room, "mis. igd-rsud-a");
	const key = fld("Kunci ruangan (rahasia, min. 8 karakter)", s.key, "dibuat otomatis");
	const ttl = fld("Hapus otomatis setelah (jam)", String(s.ttl), "72", "number");
	const kr = f.createDiv("mp-sy-row");
	const gen = kr.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Buat kunci acak" }); gen.onclick = () => { key.value = rnd(14); if (!room.value) room.value = "jaga-" + rnd(4); };
	const sv = kr.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Simpan & uji koneksi" });
	sv.onclick = async () => {
		const u = url.value.trim();
		if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u) && !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u)) { new Notice("URL harus alamat Web app Apps Script (https://script.google.com/…/exec)"); return; }
		if (!room.value.trim()) { new Notice("Isi kode ruangan"); return; }
		if (key.value.trim().length < 8) key.value = rnd(14);
		Object.assign(s, { url: u, room: room.value.trim().toLowerCase().replace(/\s+/g, "-"), key: key.value.trim(), ttl: Math.max(1, Math.min(720, Number(ttl.value) || 72)) });
		hub.plugin.requestSave();
		sv.disabled = true; sv.setText("Menguji…");
		const r = await call(hub, { a: "ping" });
		sv.disabled = false; sv.setText("Simpan & uji koneksi");
		if (r.ok) { new Notice("✅ Server terhubung — siap dipakai"); play("correct"); UI.guide = false; hub.renderPage(); }
		else new Notice("❌ " + (r.msg ?? "Gagal terhubung"), 8000);
	};
	const sh = f.createDiv("mp-sy-row");
	const share = sh.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Salin info ruangan untuk tim" });
	share.onclick = () => copyText(`Server serah terima MedPro\nURL: ${s.url}\nRuangan: ${s.room}\nKunci: ${s.key}\n(Isi di MedPro → Serah terima QR → Server. RAHASIA, khusus tim jaga.)`, "Info ruangan disalin — kirim lewat jalur pribadi");
	g.createDiv({ cls: "mp-sy-warn", text: "🔒 Data pasien tersimpan di Google Sheet milik Anda dan hanya bisa dibaca dengan kunci ruangan. Bagikan kunci/tautan hanya ke tim jaga, dan patuhi aturan kerahasiaan rekam medis di fasilitas Anda." });

	if (!syncReady(hub)) return;
	// aksi
	const act = box.createDiv("mp-sy-acts");
	const pull = act.createEl("button", { cls: "mp-btn mp-btn-primary" }); setIcon(pull.createSpan(), "download-cloud"); pull.createSpan({ text: UI.busy ? "Mengambil…" : "Ambil serah terima" });
	pull.onclick = async () => { UI.busy = true; UI.err = ""; hub.renderPage(); const r = await call(hub, { a: "pull" }); UI.busy = false; if (r.ok) { UI.items = r.items ?? []; UI.shift = r.shift ?? []; s.lastPull = Date.now(); hub.plugin.requestSave(); } else UI.err = r.msg ?? "Gagal"; hub.renderPage(); };
	const lk = act.createEl("button", { cls: "mp-btn" }); setIcon(lk.createSpan(), "link"); lk.createSpan({ text: "Salin tautan baca-saja" });
	lk.onclick = () => copyText(viewerLink(hub), "Tautan halaman serah terima disalin (berisi kunci — bagikan hanya ke tim)");
	const clr = act.createEl("button", { cls: "mp-btn mp-btn-ghost" }); setIcon(clr.createSpan(), "trash"); clr.createSpan({ text: "Kosongkan ruangan" });
	let armed = 0;
	clr.onclick = async () => { if (Date.now() - armed > 3500) { armed = Date.now(); new Notice("Ketuk sekali lagi untuk menghapus semua data di ruangan server"); return; } const r = await call(hub, { a: "clear" }); new Notice(r.ok ? "🧹 Ruangan dikosongkan" : "Gagal: " + r.msg); UI.items = []; hub.renderPage(); };
	if (s.lastPush) box.createDiv({ cls: "mp-small mp-muted", text: `Terakhir mengirim: ${new Date(s.lastPush).toLocaleString("id-ID")}` });
	if (UI.err) box.createDiv({ cls: "mp-sy-err", text: "❌ " + UI.err });
	if (!UI.items) return;
	for (const x of UI.shift.slice(-3)) { const c = box.createDiv("mp-sy-shift"); c.createDiv({ cls: "mp-strong", text: `🗒️ Catatan shift · ${x.from}` }); c.createDiv({ cls: "mp-small mp-muted", text: new Date(x.t).toLocaleString("id-ID") }); c.createDiv({ cls: "mp-sy-pre", text: x.text }); }
	if (!UI.items.length) { box.createDiv({ cls: "mp-md-empty", text: "Belum ada pasien di ruangan ini." }); return; }
	const pts = cppt(hub).patients;
	const sel = new Set(UI.items.map((x) => x.pid));
	const list = box.createDiv("mp-sy-list");
	const parsed = UI.items.map((x) => { try { return { x, p: normPayload(x.payload) as Payload }; } catch { return null; } }).filter(Boolean) as { x: NonNullable<Res["items"]>[number]; p: Payload }[];
	for (const { x, p } of parsed) {
		const c = list.createDiv("mp-sy-item");
		const h = c.createDiv("mp-sy-ih");
		const ck = h.createEl("input", { type: "checkbox" }); ck.checked = true; ck.onchange = () => { if (ck.checked) sel.add(x.pid); else sel.delete(x.pid); };
		const t = h.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: p.p.name });
		const m = findMatches(pts, p.p)[0];
		t.createDiv({ cls: "mp-small mp-muted", text: [p.p.room, p.p.bed ? `Bed ${p.p.bed}` : "", `dari ${x.from}`, new Date(x.t).toLocaleString("id-ID"), m && m.score >= 70 ? `cocok: ${m.pt.name} (${m.rule}) → digabung` : "akan ditambahkan sebagai pasien baru"].filter(Boolean).join(" · ") });
		if (p.sbar) { const d = c.createEl("details"); d.createEl("summary", { text: "Lihat SBAR" }); d.createDiv({ cls: "mp-sy-pre", text: p.sbar }); }
	}
	const imp = box.createEl("button", { cls: "mp-btn mp-btn-primary mp-sy-imp", text: `Gabungkan ${parsed.length} pasien ke CPPT saya` });
	imp.onclick = () => {
		let nb = 0, ng = 0, nn = 0;
		for (const { x, p } of parsed) { if (!sel.has(x.pid)) continue; const m = findMatches(cppt(hub).patients, p.p)[0]; const r = mergePayload(hub, p, m && m.score >= 70 ? m.pt : null); if (r.patient === "baru") nb++; else ng++; nn += r.notesAdded; }
		play("achievement"); new Notice(`✅ Diterima: ${nb} pasien baru, ${ng} digabung, ${nn} catatan ditambahkan`, 8000); UI.items = null; hub.renderPage();
	};
}
