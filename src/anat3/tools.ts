/**
 * MedPro 3.0 — alat atlas: pin & catatan, sesi belajar tersimpan, penggaris 3D, dan ekspor gambar beranotasi.
 */
import { Notice, normalizePath } from "obsidian";
import type { HubView } from "../hub-view";
import { objects } from "../anat3d-store";
import { med } from "../medis";
import { btn } from "../util";
import type { Ctx } from "./ctx";
import { play } from "../sound";

export interface APin { id: string; c: [number, number, number]; text: string; note: string; base?: string; color?: string; ts: number }
export interface ASess { id: string; name: string; ts: number; layers: string[]; cam: { p: number[]; t: number[] }; hidden: string[]; clip: string; clipT: number; pins: APin[]; sel?: string }
interface AnatStore { anatPins?: APin[]; anatSess?: ASess[]; anatRulerH?: number }
const store = (hub: HubView) => med(hub.plugin) as ReturnType<typeof med> & AnatStore;
const uid = () => Math.random().toString(36).slice(2, 9);

export const T = { showPins: true, tool: "pilih" as "pilih" | "pin" | "ukur" | "trauma", ruler: [] as [number, number, number][], editPin: "" };

export function pins(hub: HubView): APin[] { const s = store(hub); return (s.anatPins ??= []); }
export function syncPins(c: Ctx) {
	const own = T.showPins ? pins(c.hub).map((p) => ({ c: p.c, text: p.text, color: p.color ?? "#f59e0b", id: "pin:" + p.id, note: !!p.note })) : [];
	c.v.pins = [...c.v.pins.filter((p) => !p.id?.startsWith("pin:")), ...own];
	c.v.requestRender();
}
export function addPinAt(c: Ctx, p: [number, number, number], text: string, base?: string) {
	const P = pins(c.hub);
	const pin: APin = { id: uid(), c: p, text, note: "", base, ts: Date.now() };
	P.push(pin); c.hub.plugin.requestSave(); T.showPins = true; T.editPin = pin.id;
	syncPins(c); play("click"); c.toast("📍 Pin ditambahkan. Tulis catatannya di panel Pin & catatan."); c.redraw();
	return pin;
}

// ---------------------------------------------------------------- penggaris
export function rulerTap(c: Ctx, ev: { x: number; y: number }) {
	const h = c.v.surfaceAt(ev.x, ev.y, true); if (!h) { c.toast("Ketuk tepat di permukaan model"); return; }
	if (T.ruler.length >= 2) T.ruler = [];
	T.ruler.push(h.p);
	drawRuler(c);
}
export function rulerCm(c: Ctx): number | null {
	if (T.ruler.length < 2) return null;
	const [a, b] = T.ruler; const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
	const H = store(c.hub).anatRulerH ?? 170;
	return d * 100 * (H / 172);
}
export function drawRuler(c: Ctx) {
	c.v.lines = c.v.lines.filter((l) => l.color !== "#facc15");
	c.v.pins = c.v.pins.filter((p) => !p.id?.startsWith("rul:"));
	T.ruler.forEach((p, i) => c.v.pins.push({ c: p, text: i ? "B" : "A", color: "#facc15", id: "rul:" + i }));
	const cm = rulerCm(c);
	if (cm !== null) c.v.lines.push({ a: T.ruler[0], b: T.ruler[1], color: "#facc15", text: `${cm.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm` });
	c.v.requestRender(); c.redraw();
}
export function clearRuler(c: Ctx) { T.ruler = []; drawRuler(c); }
export function rulerPanel(c: Ctx, el: HTMLElement) {
	const s = store(c.hub);
	el.createDiv({ cls: "mp-x3-ph", text: "📏 Penggaris 3D" });
	el.createDiv({ cls: "mp-small mp-muted", text: "Ketuk dua titik di permukaan model (A lalu B). Jarak lurus dihitung dan disesuaikan dengan tinggi badan pasien. Untuk kedalaman jarum: ketuk kulit lalu struktur tujuan setelah kulit dibuat tembus (X-ray)." });
	const row = el.createDiv("mp-x3-row");
	row.createSpan({ text: "Tinggi badan (cm)" });
	const inp = row.createEl("input", { type: "number", cls: "mp-x3-num", attr: { min: "40", max: "220" } }); inp.value = String(s.anatRulerH ?? 170);
	inp.onchange = () => { s.anatRulerH = Math.max(40, Math.min(220, Number(inp.value) || 170)); c.hub.plugin.requestSave(); drawRuler(c); };
	const cm = rulerCm(c);
	el.createDiv({ cls: "mp-x3-big", text: cm === null ? (T.ruler.length ? "Ketuk titik B…" : "Ketuk titik A…") : `${cm.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm` });
	btn(el, { text: "Ulangi", icon: "rotate-ccw", onClick: () => clearRuler(c) });
}

// ---------------------------------------------------------------- pin & sesi
export function pinsPanel(c: Ctx, el: HTMLElement, snapshotState: () => Omit<ASess, "id" | "name" | "ts" | "pins">, loadState: (s: ASess) => void) {
	const P = pins(c.hub); const s = store(c.hub);
	el.createDiv({ cls: "mp-x3-ph", text: "📍 Pin & catatan" });
	el.createDiv({ cls: "mp-small mp-muted", text: "Pilih alat Pin lalu ketuk model untuk menandai titik. Tulis catatan untuk tiap pin, lalu simpan sebagai sesi belajar agar bisa dibuka lagi kapan saja." });
	const tg = el.createDiv("mp-x3-row");
	const sh = tg.createEl("label", { cls: "mp-x3-check" }); const cb = sh.createEl("input", { type: "checkbox" }); cb.checked = T.showPins; sh.appendText(" Tampilkan pin di model");
	cb.onchange = () => { T.showPins = cb.checked; syncPins(c); };
	if (!P.length) el.createDiv({ cls: "mp-x3-empty", text: "Belum ada pin." });
	for (const p of [...P].reverse()) {
		const it = el.createDiv("mp-x3-pin" + (T.editPin === p.id ? " is-edit" : ""));
		const top = it.createDiv("mp-x3-row");
		const t = top.createEl("input", { type: "text", cls: "mp-x3-in", attr: { "aria-label": "Judul pin" } }); t.value = p.text;
		t.onchange = () => { p.text = t.value.trim() || "Pin"; c.hub.plugin.requestSave(); syncPins(c); };
		const fb = top.createEl("button", { cls: "mp-x3-ib", text: "🎯", attr: { title: "Fokus" } }); fb.onclick = () => { const o = p.base ? objects().find((x) => x.base === p.base) : null; if (o) c.v.focus([o]); else c.v.setCam({ t: p.c, p: [p.c[0], p.c[1], p.c[2] + 0.6] }); };
		const db = top.createEl("button", { cls: "mp-x3-ib", text: "🗑️", attr: { title: "Hapus" } }); db.onclick = () => { P.splice(P.indexOf(p), 1); c.hub.plugin.requestSave(); syncPins(c); c.redraw(); };
		const n = it.createEl("textarea", { cls: "mp-x3-ta", attr: { rows: "2", placeholder: "Catatan (mis. patokan, hal penting untuk ujian)…" } }); n.value = p.note;
		n.onchange = () => { p.note = n.value; c.hub.plugin.requestSave(); syncPins(c); };
	}
	if (P.length) { let armed = 0; const hb = btn(el, { text: "Hapus semua pin", icon: "trash", cls: "mp-btn-ghost", onClick: () => { if (Date.now() - armed > 3000) { armed = Date.now(); hb.setText("Ketuk lagi untuk menghapus semua"); return; } P.length = 0; c.hub.plugin.requestSave(); syncPins(c); c.redraw(); } }); }

	el.createDiv({ cls: "mp-x3-ph", text: "💾 Sesi belajar" });
	const row = el.createDiv("mp-x3-row");
	const nm = row.createEl("input", { type: "text", cls: "mp-x3-in", attr: { placeholder: "Nama sesi, mis. Pleksus brakialis" } });
	const sv = row.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Simpan" });
	sv.onclick = () => {
		const L = (s.anatSess ??= []);
		L.unshift({ id: uid(), name: nm.value.trim() || `Sesi ${new Date().toLocaleString("id-ID")}`, ts: Date.now(), pins: JSON.parse(JSON.stringify(P)), ...snapshotState() });
		if (L.length > 40) L.pop();
		c.hub.plugin.requestSave(); new Notice("💾 Sesi belajar disimpan"); c.redraw();
	};
	for (const x of s.anatSess ?? []) {
		const it = el.createDiv("mp-x3-sess");
		const tt = it.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: x.name }); tt.createDiv({ cls: "mp-small mp-muted", text: `${new Date(x.ts).toLocaleString("id-ID")} · ${x.pins.length} pin` });
		const lb = it.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Buka" }); lb.onclick = () => { s.anatPins = JSON.parse(JSON.stringify(x.pins)); loadState(x); };
		const db = it.createEl("button", { cls: "mp-x3-ib", text: "🗑️" }); db.onclick = () => { s.anatSess = (s.anatSess ?? []).filter((y) => y.id !== x.id); c.hub.plugin.requestSave(); c.redraw(); };
	}
}

// ---------------------------------------------------------------- ekspor gambar
function dataUrlToBuf(u: string): ArrayBuffer { const b = atob(u.split(",")[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
export async function exportImage(c: Ctx, title: string, toNote: boolean) {
	const url = c.v.snapshot(true);
	if (!url) { new Notice("Gagal membuat gambar"); return; }
	const p = c.hub.plugin; const vault = p.app.vault;
	const folder = normalizePath(`${p.data.settings.noteFolder || "MedPro"}/Anatomi/Gambar`);
	try { if (!(await vault.adapter.exists(folder))) await vault.createFolder(folder); } catch { /* sudah ada */ }
	const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
	const path = normalizePath(`${folder}/anatomi-${stamp}.png`);
	await vault.createBinary(path, dataUrlToBuf(url));
	if (toNote) {
		const P = pins(c.hub).filter((x) => x.note || x.text);
		const body = [`## ${title || "Atlas anatomi 3D"} — ${new Date().toLocaleString("id-ID")}`, "", `![[${path}]]`, "", ...P.map((x) => `- **${x.text}**${x.note ? ": " + x.note : ""}`), ""].join("\n");
		const f = await p.appendToNote(`${p.data.settings.noteFolder || "MedPro"}/Anatomi/Catatan atlas 3D`, body);
		new Notice(f ? `🖼️ Gambar + catatan disimpan ke ${f.path}` : `🖼️ Gambar disimpan: ${path}`);
	} else new Notice(`🖼️ Gambar disimpan: ${path}`);
	play("chime");
	return path;
}
