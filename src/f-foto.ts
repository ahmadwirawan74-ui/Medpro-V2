/**
 * MedPro 1.3 — Foto klinis di CPPT: lampirkan foto lesi, luka, rontgen, atau strip EKG ke pasien. Foto diperkecil
 * (maks 1600 px, JPEG) dan disimpan di vault sendiri (MedPro/Foto klinis/…). Galeri per pasien & pembanding
 * sebelum–sesudah dengan penggeser.
 */
import { Notice, normalizePath } from "obsidian";
import type { HubView } from "./hub-view";
import type { CpptPatient } from "./med-cppt";
import { askText, btn, card, empty, iconBtn, seg, store, tgl, uid } from "./kit";
import { safeName } from "./med-pdf";
import { tanya } from "./ui/ds";

export interface Foto { id: string; pid: string; path: string; t: number; kind: string; label: string; w: number; h: number }
const fs = (hub: HubView) => store<{ items: Foto[] }>(hub, "foto", () => ({ items: [] }));
export const photosOf = (hub: HubView, pid: string) => fs(hub).items.filter((f) => f.pid === pid).sort((a, b) => b.t - a.t);
const KINDS: [string, string][] = [["lesi", "Lesi kulit"], ["luka", "Luka"], ["rontgen", "Rontgen"], ["ekg", "EKG"], ["lab", "Hasil lab"], ["lain", "Lainnya"]];
const ui = { kind: "lesi", a: "", b: "", cmp: false, split: 50 };

async function shrink(file: File, max = 1600): Promise<{ data: ArrayBuffer; w: number; h: number }> {
	const url = URL.createObjectURL(file);
	try {
		const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
		const k = Math.min(1, max / Math.max(img.width, img.height)); const w = Math.round(img.width * k), h = Math.round(img.height * k);
		const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d")!.drawImage(img, 0, 0, w, h);
		const blob = await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), "image/jpeg", 0.85));
		return { data: await blob.arrayBuffer(), w, h };
	} finally { URL.revokeObjectURL(url); }
}
async function ensureFolder(hub: HubView, path: string) {
	const a = hub.plugin.app.vault.adapter; const parts = path.split("/"); let cur = "";
	for (const p of parts) { cur = cur ? `${cur}/${p}` : p; if (!(await a.exists(cur))) await a.mkdir(cur); }
}
export async function addPhoto(hub: HubView, pt: CpptPatient, file: File, kind: string, label: string) {
	const { data, w, h } = await shrink(file);
	const base = hub.plugin.data.settings.noteFolder || "MedPro";
	const dir = normalizePath(`${base}/Foto klinis/${safeName(pt.name)}-${pt.id.slice(-4)}`);
	await ensureFolder(hub, dir);
	const d = new Date(); const z = (n: number) => String(n).padStart(2, "0");
	const path = normalizePath(`${dir}/${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())} ${safeName(label || kind)}.jpg`);
	await hub.plugin.app.vault.adapter.writeBinary(path, data);
	fs(hub).items.push({ id: uid(), pid: pt.id, path, t: Date.now(), kind, label, w, h });
	hub.plugin.requestSave();
	new Notice(`📷 Foto disimpan di ${path}`);
}
const src = (hub: HubView, f: Foto) => hub.plugin.app.vault.adapter.getResourcePath(f.path);

export function photoSection(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const ps = photosOf(hub, pt.id);
	const c = card(el, { title: `Foto klinis (${ps.length})`, icon: "camera", sub: "Disimpan di vault Anda — jangan unggah ke tempat publik" });
	const r = c.createDiv("mp-k-row");
	seg(r, KINDS, ui.kind, (v) => (ui.kind = v), "Jenis");
	const fi = r.createEl("input", { type: "file", attr: { accept: "image/*", capture: "environment" }, cls: "mp-hidden" });
	btn(r, "Ambil / pilih foto", "camera", () => fi.click(), "primary");
	fi.onchange = async () => { const f = fi.files?.[0]; fi.value = ""; if (!f) return; const label = (await askText("Keterangan foto (opsional)", KINDS.find((k) => k[0] === ui.kind)?.[1] ?? "")) ?? ""; try { await addPhoto(hub, pt, f, ui.kind, label); hub.renderPage(); } catch (e) { new Notice("Gagal menyimpan foto: " + (e as Error).message); } };
	if (!ps.length) { empty(c, "image", "Belum ada foto", "Foto lesi/luka berkala membantu menilai perbaikan."); return; }
	if (ps.length >= 2) btn(r, ui.cmp ? "Tutup pembanding" : "Bandingkan sebelum–sesudah", "columns-2", () => { ui.cmp = !ui.cmp; ui.a ||= ps[ps.length - 1].id; ui.b ||= ps[0].id; hub.renderPage(); }, "soft");
	if (ui.cmp && ps.length >= 2) compare(hub, c, ps);
	const g = c.createDiv("mp-foto-grid");
	for (const f of ps) {
		const it = g.createDiv("mp-foto-it" + (ui.cmp && (ui.a === f.id || ui.b === f.id) ? " is-sel" : ""));
		const im = it.createEl("img", { attr: { src: src(hub, f), alt: f.label, loading: "lazy" } });
		im.onclick = () => { if (ui.cmp) { if (ui.a !== f.id && ui.b !== f.id) ui.b = f.id; hub.renderPage(); } else window.open(src(hub, f)); };
		const m = it.createDiv("mp-foto-meta"); m.createSpan({ text: `${KINDS.find((k) => k[0] === f.kind)?.[1] ?? f.kind}${f.label ? " · " + f.label : ""}` }); m.createSpan({ cls: "mp-k-muted", text: tgl(f.t, true) });
		iconBtn(it, "trash-2", "Hapus foto", async () => { if (!await tanya("Hapus foto ini dari vault?")) return; try { await hub.plugin.app.vault.adapter.remove(f.path); } catch { /* sudah tidak ada */ } const s = fs(hub); s.items = s.items.filter((x) => x.id !== f.id); hub.plugin.requestSave(); hub.renderPage(); }, "mp-foto-del");
	}
}
function compare(hub: HubView, el: HTMLElement, ps: Foto[]) {
	const A = ps.find((x) => x.id === ui.a) ?? ps[ps.length - 1], B = ps.find((x) => x.id === ui.b) ?? ps[0];
	const w = el.createDiv("mp-foto-cmp");
	const lab = w.createDiv("mp-foto-cmp-lab"); lab.createSpan({ text: `Sebelum: ${tgl(A.t, true)}` }); lab.createSpan({ text: `Sesudah: ${tgl(B.t, true)}` });
	const st = w.createDiv("mp-foto-stage");
	st.createEl("img", { attr: { src: src(hub, A) } });
	const top = st.createDiv("mp-foto-top"); top.createEl("img", { attr: { src: src(hub, B) } });
	const bar = st.createDiv("mp-foto-bar");
	const set = (p: number) => { ui.split = p; top.style.clipPath = `inset(0 0 0 ${p}%)`; bar.style.left = `${p}%`; };
	set(ui.split);
	const rg = w.createEl("input", { type: "range", cls: "mp-al-range", attr: { min: "0", max: "100" } }); rg.value = String(ui.split); rg.oninput = () => set(+rg.value);
	w.createDiv({ cls: "mp-k-muted", text: "Ketuk foto di galeri untuk mengganti foto 'sesudah'. Usahakan jarak, sudut, dan cahaya sama tiap kali memotret." });
}
