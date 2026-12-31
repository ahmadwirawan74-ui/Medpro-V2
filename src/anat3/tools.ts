/**
 * MedPro 3.0 — alat atlas: pin & catatan, sesi belajar tersimpan, penggaris 3D, dan ekspor gambar beranotasi.
 */
import { Notice, normalizePath } from "obsidian";
import type { HubView } from "../hub-view";
import { med } from "../medis";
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

// ---------------------------------------------------------------- pin & sesi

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
