/**
 * MedPro 5.8 — INTEGRASI & UX ATLAS: sematkan tampilan ke catatan (tautan obsidian:// & blok kode), label gaya atlas
 * + ekspor pelat, tekan lama di HP, urungkan/ulangi + riwayat struktur, bahasa label & lafal Latin, ekspor STL/GLB,
 * kelola paket model, lanjutkan sesi terakhir, aksesibilitas (palet buta warna, kontras tinggi, warna kulit, latar),
 * kualitas render adaptif, cache kedalaman diseksi, dan MODE MENGAJAR (layar bersih, laser, coretan, slide, QR).
 */
import * as THREE from "three";
import { normalizePath, Notice, Platform } from "obsidian";
import qrcode from "qrcode-generator";
import type { Atlas3D } from "../anat3d-viewer";
import { cleanEn, isFemale, latinFull, nameOf, objects, shortName, sysGeo, type AObj } from "../anat3d-store";
import type { HubView } from "../hub-view";
import { FEMALE_FILE, FEMALE_HD_FILE, HD_FILE, OLD_FEMALE_FILE, packExists, packPath } from "../packs";
import { sayLatin, store } from "./ui58";
import { tanya, tanyaTeks } from "../ui/ds";

// ================================================================ pengaturan UX (per perangkat)
export interface UXSet { lang: "id" | "la" | "en"; big: boolean; cb: boolean; hc: boolean; skin: number; bg: string; q: "auto" | "tinggi" | "hemat"; atlas: boolean; num: boolean }
const DEF: UXSet = { lang: "id", big: false, cb: false, hc: false, skin: 0, bg: "gelap", q: "auto", atlas: false, num: false };
export const ux = (): UXSet => ({ ...DEF, ...store.get<Partial<UXSet>>("ux", {}) });
const setUx = (p: Partial<UXSet>) => store.set("ux", { ...ux(), ...p });
export const SKIN: { n: string; m: [number, number, number] | null }[] = [{ n: "Asli model", m: null }, { n: "Terang", m: [1.06, 1.0, 0.96] }, { n: "Sawo matang", m: [0.86, 0.74, 0.62] }, { n: "Cokelat", m: [0.64, 0.5, 0.4] }, { n: "Gelap", m: [0.44, 0.33, 0.27] }];
export const BGS: [string, string][] = [["gelap", "Gelap"], ["abu", "Abu"], ["terang", "Terang"], ["hitam", "Hitam"], ["gradien", "Gradien"]];
/** Nama struktur sesuai bahasa label pilihan. */
export function uxName(o: AObj): string { const l = ux().lang; if (l === "la") return latinFull(o.base) || shortName(o); if (l === "en") return cleanEn(o.base) + (o.side === "l" ? " (L)" : o.side === "r" ? " (R)" : ""); return shortName(o); }

// ================================================================ keadaan atlas yang bisa disematkan
export interface AState { v: 1; m?: string; s?: "m" | "f"; c?: number[]; l?: string[]; sel?: string; cl?: [string, number, boolean]; t?: string }
export function encState(st: AState): string { const j = JSON.stringify(st); return btoa(unescape(encodeURIComponent(j))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export function decState(s: string): AState | null { try { const b = s.replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4))))) as AState; } catch { return null; } }
export const stateLink = (st: AState) => `obsidian://medpro-anat?s=${encState(st)}`;
let PENDING: AState | null = null;
/** Dipanggil oleh penangan protokol/blok kode: keadaan diterapkan saat atlas dirender berikutnya. */
export function setPendingState(st: AState | null) { PENDING = st; }
export function takePendingState(): AState | null { const p = PENDING; PENDING = null; return p; }

export interface UXHost {
	hub: HubView; v: Atlas3D; root: HTMLElement; stage: HTMLElement; ctl: HTMLElement;
	mode(): string; layers(): string[]; clip(): [string, number, boolean]; toast(t: string): void; redraw(): void;
	selectObj(o: AObj): void; switchMode(id: string): void; setLayers(ids: string[]): void;
}
export function captureState(h: UXHost, title?: string): AState {
	const cm = h.v.getCam(); const r4 = (x: number) => Math.round(x * 10000) / 10000;
	return { v: 1, m: h.mode(), s: isFemale() ? "f" : "m", c: [...cm.p, ...cm.t, ...h.v.camera.up.toArray()].map(r4), l: h.layers(), sel: h.v.selected?.n, cl: h.clip()[0] !== "none" ? h.clip() : undefined, t: title };
}

// ================================================================ riwayat (urungkan/ulangi) & struktur terakhir
interface Snap { hid: number[]; vis: string[]; sel: number }
const HIST = { undo: [] as Snap[], redo: [] as Snap[], last: 0, busy: false, recent: [] as string[] };
function snap(v: Atlas3D): Snap { const s = v.visState(); return { ...s, sel: v.selected?.i ?? -1 }; }
function restore(h: UXHost, s: Snap) { HIST.busy = true; try { h.v.setVisState(s); const o = s.sel >= 0 ? objects()[s.sel] : null; h.v.select(o); } finally { HIST.busy = false; } h.redraw(); }
export function undo(h: UXHost) { const s = HIST.undo.pop(); if (!s) { h.toast("Tidak ada yang bisa diurungkan"); return; } HIST.redo.push(snap(h.v)); restore(h, s); h.toast("↶ Diurungkan"); }
export function redo(h: UXHost) { const s = HIST.redo.pop(); if (!s) { h.toast("Tidak ada yang bisa diulangi"); return; } HIST.undo.push(snap(h.v)); restore(h, s); h.toast("↷ Diulangi"); }
function wrapHistory(h: UXHost) {
	const v = h.v as Atlas3D & { _mp58h?: boolean }; if (v._mp58h) return; v._mp58h = true;
	const before = () => { if (HIST.busy || h.mode() !== "jelajah") return; const t = performance.now(); if (t - HIST.last < 350) return; HIST.last = t; HIST.undo.push(snap(h.v)); if (HIST.undo.length > 60) HIST.undo.shift(); HIST.redo = []; };
	for (const k of ["hide", "show", "isolate", "showAll", "peelTo"] as const) { const orig = (v as unknown as Record<string, (...a: unknown[]) => unknown>)[k].bind(v); (v as unknown as Record<string, (...a: unknown[]) => unknown>)[k] = (...a: unknown[]) => { before(); return orig(...a); }; }
}

// ================================================================ pasang di atlas
let SAVE_T = 0; let HOOK: (() => void) | null = null;
/** Host UX aktif (untuk kartu info). */
export const UXREF: { h: UXHost | null } = { h: null };
export function installUX(h: UXHost) {
	UXREF.h = h;
	const v = h.v; const U = ux();
	wrapHistory(h);
	// aksesibilitas & tampilan
	v.setQuality(U.q); v.atlasLabels = U.atlas; v.atlasNumbered = U.num;
	if (U.cb) v.setHighlight(0x0072b2, 0xe69f00);
	if (U.skin) v.setSkinTone(SKIN[U.skin]?.m ?? null);
	h.root.toggleClass("mp-58-hc", U.hc); h.root.toggleClass("mp-58-bigl", U.big);
	for (const [k] of BGS) h.stage.removeClass("mp-58-bg-" + k); h.stage.addClass("mp-58-bg-" + U.bg);
	v.labelText = (o) => uxName(o);
	// tombol kepala atlas
	const bar = h.ctl.createDiv("mp-58-hbar");
	const hb = (ic: string, tip: string, on: () => void) => { const b = bar.createEl("button", { cls: "mp-58-hb", text: ic, attr: { title: tip, "aria-label": tip } }); b.onclick = on; return b; };
	hb("↶", "Urungkan (Ctrl+Z)", () => undo(h)); hb("↷", "Ulangi (Ctrl+Y)", () => redo(h));
	hb("🕘", "Struktur terakhir dilihat", () => recentMenu(h, bar));
	hb("📌", "Sematkan tampilan ini ke catatan / salin tautan", () => embedMenu(h, bar));
	hb("🎓", "Mode mengajar (layar bersih, laser, coretan, slide, QR)", () => teach(h, true));
	// pintasan keyboard
	h.root.addEventListener("keydown", (e) => {
		const tg = e.target as HTMLElement; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA")) return;
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(h); else undo(h); }
		else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(h); }
	});
	// tekan lama di HP → nama struktur
	const tip = h.stage.createDiv("mp-58-lptip");
	v.onLongPress = (o, ev) => { if (!o) return; const r = h.stage.getBoundingClientRect(); tip.empty(); tip.createDiv({ cls: "mp-58-lpn", text: uxName(o) }); const la = latinFull(o.base); if (la) tip.createDiv({ cls: "mp-58-lpl", text: la }); tip.style.left = Math.max(8, Math.min(r.width - 220, ev.x - r.left - 90)) + "px"; tip.style.top = Math.max(8, ev.y - r.top - 86) + "px"; tip.addClass("is-on"); try { navigator.vibrate?.(15); } catch { /* */ } };
	v.onLongPressEnd = () => window.setTimeout(() => tip.removeClass("is-on"), 900);
	// riwayat struktur terakhir & simpan sesi
	let lastSel = "";
	const hook = () => {
		const s = v.selected?.n ?? ""; if (s && s !== lastSel) { lastSel = s; HIST.recent = [s, ...HIST.recent.filter((x) => x !== s)].slice(0, 12); }
		window.clearTimeout(SAVE_T); SAVE_T = window.setTimeout(() => { try { store.set("session", { ...captureState(h), at: Date.now() }); } catch { /* */ } }, 1500);
	};
	if (HOOK) v.afterDraw.delete(HOOK); HOOK = hook; v.afterDraw.add(hook);
	// kedalaman diseksi disiapkan di waktu luang (diseksi tanpa jeda)
	window.setTimeout(() => v.warmDepths(), 2500);
	// keadaan tertunda (dari tautan/blok kode)
	const st = takePendingState();
	if (st) { const t0 = Date.now(); const tick = () => { if (!h.stage.isConnected) return; if (h.stage.querySelector(".mp-x3-loading") && Date.now() - t0 < 30000) { window.setTimeout(tick, 150); return; } window.setTimeout(() => applyState(h, st), 80); }; tick(); }
}
/** Terapkan keadaan tersemat: lapisan, kamera, potongan, struktur terpilih. */
export function applyState(h: UXHost, st: AState) {
	const v = h.v;
	if (st.m && st.m !== h.mode()) { h.switchMode(st.m); window.setTimeout(() => applyState(h, { ...st, m: undefined }), 450); return; }
	if (st.l && st.l.length && h.mode() === "jelajah") h.setLayers(st.l);
	if (st.c && st.c.length >= 6) v.setCam({ p: st.c.slice(0, 3) as [number, number, number], t: st.c.slice(3, 6) as [number, number, number], up: st.c.length >= 9 ? (st.c.slice(6, 9) as [number, number, number]) : undefined });
	if (st.cl) v.setClip(st.cl[0] as "x" | "y" | "z", st.cl[1], st.cl[2]);
	if (st.sel) { const o = objects().find((x) => x.n === st.sel); if (o) { v.show([o]); h.selectObj(o); } }
	v.requestRender();
}
export function resumeButton(el: HTMLElement, h: UXHost) {
	const s = store.get<(AState & { at?: number }) | null>("session", null); if (!s || !s.at || Date.now() - s.at > 30 * 864e5) return;
	const sel = s.sel ? objects().find((o) => o.n === s.sel) : null;
	const b = el.createEl("button", { cls: "mp-58-resume" });
	b.createSpan({ text: "↩ Lanjutkan sesi terakhir" }); b.createSpan({ cls: "mp-58-resd", text: `${sel ? nameOf(sel) + " · " : ""}${new Date(s.at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}` });
	b.onclick = () => applyState(h, s);
}
function recentMenu(h: UXHost, anchor: HTMLElement) {
	const m = menu(anchor, "🕘 Struktur terakhir dilihat");
	if (!HIST.recent.length) m.createDiv({ cls: "mp-small mp-muted", text: "Belum ada — ketuk struktur di model." });
	for (const n of HIST.recent) { const o = objects().find((x) => x.n === n); if (!o) continue; const b = m.createEl("button", { cls: "mp-58-mi", text: nameOf(o) }); b.onclick = () => { closeMenus(); h.v.show([o]); h.selectObj(o); h.v.focus([o]); }; }
}
function menu(anchor: HTMLElement, title: string): HTMLElement {
	closeMenus(); const m = anchor.createDiv("mp-58-menu"); m.createDiv({ cls: "mp-58-mt", text: title });
	window.setTimeout(() => { const off = (e: PointerEvent) => { if (!m.contains(e.target as Node)) { closeMenus(); document.removeEventListener("pointerdown", off, true); } }; document.addEventListener("pointerdown", off, true); }, 0);
	return m;
}
const closeMenus = () => document.querySelectorAll(".mp-58-menu").forEach((e) => e.remove());

// ================================================================ 14. SEMATKAN KE CATATAN
export function blockFor(st: AState): string { return "```medpro-anat\n" + JSON.stringify(st) + "\n```"; }
async function saveSnapshot(h: UXHost, name: string): Promise<string | null> {
	try {
		const url = h.v.snapshot(true); const bin = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
		const vlt = h.hub.plugin.app.vault; const dir = normalizePath(`${h.hub.plugin.data.settings.noteFolder || "MedPro"}/Atlas 3D`);
		try { if (!vlt.getAbstractFileByPath(dir)) await vlt.createFolder(dir); } catch { /* */ }
		const path = normalizePath(`${dir}/${name.replace(/[\\/:*?"<>|#^[\]]/g, "").slice(0, 60)} ${Date.now()}.png`);
		await vlt.createBinary(path, bin.buffer); return path;
	} catch { return null; }
}
function embedMenu(h: UXHost, anchor: HTMLElement) {
	const m = menu(anchor, "📌 Sematkan tampilan");
	const sel = h.v.selected; const title = sel ? nameOf(sel) : "Atlas 3D";
	const st = captureState(h, title);
	const it = (t: string, d: string, on: () => void) => { const b = m.createEl("button", { cls: "mp-58-mi" }); b.createDiv({ text: t }); b.createDiv({ cls: "mp-58-mid", text: d }); b.onclick = () => { closeMenus(); on(); }; };
	it("🔗 Salin tautan", "obsidian://… — tempel di catatan mana pun", () => { void navigator.clipboard.writeText(`[${title} (atlas 3D)](${stateLink(st)})`); new Notice("Tautan atlas disalin"); });
	it("🧩 Salin blok kode", "```medpro-anat``` — kartu interaktif di catatan", () => { void navigator.clipboard.writeText(blockFor(st)); new Notice("Blok kode disalin"); });
	it("📝 Simpan sebagai catatan baru", "Dengan gambar tangkapan & tombol buka", async () => {
		const img = await saveSnapshot(h, title); const vlt = h.hub.plugin.app.vault;
		const dir = normalizePath(`${h.hub.plugin.data.settings.noteFolder || "MedPro"}/Atlas 3D`); try { if (!vlt.getAbstractFileByPath(dir)) await vlt.createFolder(dir); } catch { /* */ }
		const path = normalizePath(`${dir}/${title.replace(/[\\/:*?"<>|#^[\]]/g, "").slice(0, 60)} ${new Date().toISOString().slice(0, 10)} ${Date.now() % 10000}.md`);
		const md = [`# ${title}`, "", img ? `![[${img.split("/").pop()}]]` : "", "", blockFor(st), "", `[Buka di atlas 3D](${stateLink(st)})`, ""].join("\n");
		await vlt.create(path, md); new Notice("📝 Catatan dibuat: " + path); try { await h.hub.app.workspace.openLinkText(path, "", true); } catch { /* */ }
	});
	it("📱 Kode QR", "Pindai di HP (Obsidian + MedPro) untuk membuka tampilan yang sama", () => qrModal(h, stateLink(st), title));
}
export function qrSvgByte(text: string, px = 260): string {
	const q = qrcode(0, "M"); q.addData(text, "Byte"); q.make(); const n = q.getModuleCount(); const m = 3; const s = px / (n + 2 * m); let d = "";
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${((c + m) * s).toFixed(2)} ${((r + m) * s).toFixed(2)}h${s.toFixed(2)}v${s.toFixed(2)}h-${s.toFixed(2)}z`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}"><rect width="${px}" height="${px}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
function qrModal(h: UXHost, link: string, title: string) {
	const ov = h.root.createDiv("mp-58-modal"); const box = ov.createDiv("mp-58-mbox");
	box.createDiv({ cls: "mp-58-mt", text: "📱 " + title }); const q = box.createDiv("mp-58-qr"); try { q.innerHTML = qrSvgByte(link); } catch { q.setText("Tautan terlalu panjang untuk kode QR."); }
	box.createDiv({ cls: "mp-small mp-muted", text: "Pindai dengan kamera HP yang memiliki Obsidian + MedPro — atlas terbuka di tampilan yang sama." });
	const b = box.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Tutup" }); b.onclick = () => ov.remove(); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
}
/** Penyaji blok kode ```medpro-anat``` di catatan. */
export function renderAnatBlock(src: string, el: HTMLElement, open: (st: AState) => void) {
	let st: AState | null = null; try { st = JSON.parse(src) as AState; } catch { st = decState(src.trim()); }
	const card = el.createDiv("mp-58-block");
	if (!st) { card.setText("Blok medpro-anat tidak valid."); return; }
	card.createDiv({ cls: "mp-58-blt", text: `🫀 ${st.t ?? "Tampilan atlas 3D"}` });
	const sel = st.sel ? st.sel.replace(/\.[lr]$/, "") : "";
	card.createDiv({ cls: "mp-58-bld", text: [st.s === "f" ? "Model perempuan" : "Model laki-laki", st.m && st.m !== "jelajah" ? `mode ${st.m}` : "", sel ? `struktur: ${sel}` : "", st.cl ? `potongan ${st.cl[0]}` : ""].filter(Boolean).join(" · ") });
	const b = card.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "🧭 Buka di atlas 3D" }); b.onclick = () => open(st!);
}

// ================================================================ 15. PELAT ATLAS & 38. EKSPOR 3D
export async function savePlate(h: UXHost, light: boolean) {
	const sel = h.v.selected; const title = sel ? nameOf(sel) : "Atlas anatomi 3D";
	const url = h.v.plate({ title, light, numbered: h.v.atlasNumbered }); const bin = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
	const vlt = h.hub.plugin.app.vault; const dir = normalizePath(`${h.hub.plugin.data.settings.noteFolder || "MedPro"}/Atlas 3D`);
	try { if (!vlt.getAbstractFileByPath(dir)) await vlt.createFolder(dir); } catch { /* */ }
	const path = normalizePath(`${dir}/Pelat ${title.replace(/[\\/:*?"<>|#^[\]]/g, "").slice(0, 50)} ${Date.now()}.png`);
	await vlt.createBinary(path, bin.buffer); new Notice("🖼️ Pelat atlas disimpan: " + path);
	try { const a = document.createElement("a"); a.href = url; a.download = path.split("/").pop()!; if (!Platform.isMobile) a.click(); } catch { /* */ }
}
/** 5.13: pelat atlas → image occlusion (setiap label tertutup otomatis; jawaban = nama struktur). */
export function plateToIo(h: UXHost) {
	const sel = h.v.selected; const title = sel ? nameOf(sel) : "Atlas anatomi 3D";
	const boxes: { x: number; y: number; w: number; h: number; t: string }[] = [];
	const url = h.v.plate({ title, light: true, numbered: false, boxes });
	if (!url) { new Notice("Gagal membuat gambar dari atlas."); return; }
	if (!boxes.length) { new Notice("Belum ada label di layar — tampilkan label/pin struktur dulu, lalu coba lagi."); return; }
	const img = new Image(); img.onload = () => {
		const rects = boxes.map((b, i) => ({ x: +Math.max(0, b.x).toFixed(4), y: +Math.max(0, b.y).toFixed(4), w: +Math.min(1, b.w).toFixed(4), h: +Math.min(1, b.h).toFixed(4), id: `a${i}${Date.now().toString(36).slice(-3)}`, l: b.t }));
		void import("../rn/io").then(({ openIoEditor }) => openIoEditor(h.hub, undefined, undefined, { img: url, t: `Anatomi 3D · ${title}`, rects, w: img.naturalWidth, h: img.naturalHeight }));
	};
	img.src = url;
}
const LICENSE_TXT = "Model anatomi 3D: Z-Anatomy (BodyParts3D © The Database Center for Life Science, CC BY-SA 2.1 JP; Z-Anatomy CC BY-SA 4.0). Model perempuan: komposit MedPro dari Z-Anatomy + Human Reference Atlas (HRA, CC BY 4.0), dirilis CC BY-SA 4.0. Bila dibagikan/diubah, sertakan atribusi ini dan gunakan lisensi yang sama (share-alike).";
export async function export3D(h: UXHost, objs: AObj[], fmt: "glb" | "stl", name: string) {
	if (!objs.length) { new Notice("Tidak ada struktur untuk diekspor"); return; }
	const scene = new THREE.Scene(); let tris = 0;
	for (const o of objs) {
		const g = sysGeo(o.sys); const pos = new Float32Array(o.vn * 3); pos.set(g.pos.subarray(o.v0 * 3, (o.v0 + o.vn) * 3)); const idx = new Uint32Array(o.tn * 3); for (let k = 0; k < o.tn * 3; k++) idx[k] = g.idx[o.t0 * 3 + k] - o.v0; tris += o.tn;
		const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
		const sm = (h.v.sys as Map<string, { base: Float32Array }>).get(o.sys); const c = sm ? new THREE.Color(sm.base[o.v0 * 3], sm.base[o.v0 * 3 + 1], sm.base[o.v0 * 3 + 2]) : new THREE.Color(0.8, 0.7, 0.6);
		const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); mesh.name = `${nameOf(o)} (${o.n})`; scene.add(mesh);
	}
	let data: ArrayBuffer;
	if (fmt === "glb") { const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js"); data = await new Promise<ArrayBuffer>((res, rej) => new GLTFExporter().parse(scene, (r) => res(r as ArrayBuffer), (e) => rej(e), { binary: true })); }
	else { const { STLExporter } = await import("three/examples/jsm/exporters/STLExporter.js"); const dv = new STLExporter().parse(scene, { binary: true }) as unknown as DataView; data = dv.buffer.slice(dv.byteOffset, dv.byteOffset + dv.byteLength) as ArrayBuffer; }
	const vlt = h.hub.plugin.app.vault; const dir = normalizePath(`${h.hub.plugin.data.settings.noteFolder || "MedPro"}/Ekspor 3D`);
	try { if (!vlt.getAbstractFileByPath(dir)) await vlt.createFolder(dir); } catch { /* */ }
	const base = normalizePath(`${dir}/${name.replace(/[\\/:*?"<>|#^[\]]/g, "").slice(0, 60)}`);
	await vlt.createBinary(`${base}.${fmt}`, data); await vlt.adapter.write(`${base} - LISENSI.txt`, LICENSE_TXT + `\n\nBerkas: ${name}.${fmt} · ${objs.length} struktur · ${tris.toLocaleString("id-ID")} segitiga · diekspor ${new Date().toLocaleString("id-ID")}\n`);
	new Notice(`📦 Diekspor: ${base}.${fmt} (+ berkas lisensi)`);
}

// ================================================================ 39. KELOLA PAKET MODEL
export async function packManager(el: HTMLElement, plugin: HubView["plugin"], after?: () => void) {
	const box = el.createDiv("mp-58-packs"); box.createDiv({ cls: "mp-58-sec", text: "📦 Paket model 3D di perangkat ini" });
	const list: [string, string][] = [[HD_FILE, "Laki-laki HD"], [FEMALE_FILE, "Perempuan (ringan)"], [FEMALE_HD_FILE, "Perempuan HD"], [OLD_FEMALE_FILE, "Perempuan versi lama (5.6, tidak dipakai lagi)"]];
	let total = 0;
	for (const [f, lbl] of list) {
		const ex = await packExists(plugin, f); if (!ex && f === OLD_FEMALE_FILE) continue;
		let size = 0; try { size = (await plugin.app.vault.adapter.stat(packPath(plugin, f)))?.size ?? 0; } catch { /* */ } total += size;
		const r = box.createDiv("mp-58-pack"); r.createSpan({ cls: "mp-58-pkn", text: lbl }); r.createSpan({ cls: "mp-58-pks", text: ex ? `${(size / 1048576).toFixed(1)} MB` : "belum diunduh" });
		if (ex) { const b = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Hapus" }); b.onclick = async () => { if (!await tanya(`Hapus ${lbl} (${(size / 1048576).toFixed(1)} MB)? Bisa diunduh ulang kapan saja.`)) return; try { await plugin.app.vault.adapter.remove(packPath(plugin, f)); new Notice(`${lbl} dihapus`); } catch (e) { new Notice("Gagal menghapus: " + (e as Error).message); } box.remove(); void packManager(el, plugin, after); after?.(); }; }
	}
	box.createDiv({ cls: "mp-small mp-muted", text: `Total ${(total / 1048576).toFixed(1)} MB. Model bawaan (laki-laki ringan) selalu tersedia. Paket diunduh otomatis saat Anda memilih model/kualitasnya di kepala atlas.` });
}

// ================================================================ panel opsi tampilan 5.8
export function uxOptions(el: HTMLElement, h: UXHost, opt: (lbl: string, desc: string, val: boolean, on: (b: boolean) => void) => void) {
	const U = ux();
	opt("Label gaya atlas", "Nama struktur di kolom kiri/kanan dengan garis penunjuk, seperti buku atlas.", U.atlas, (b) => { setUx({ atlas: b }); h.v.atlasLabels = b; h.v.requestRender(); });
	opt("Label bernomor + legenda", "Untuk latihan: label diganti nomor (cocok dengan ekspor pelat).", U.num, (b) => { setUx({ num: b }); h.v.atlasNumbered = b; h.v.requestRender(); });
	opt("Label besar", "Teks label & pin lebih besar (mudah dibaca di HP/proyektor).", U.big, (b) => { setUx({ big: b }); h.root.toggleClass("mp-58-bigl", b); });
	opt("Palet ramah buta warna", "Sorotan biru–oranye (Okabe–Ito) menggantikan sian–kuning.", U.cb, (b) => { setUx({ cb: b }); if (b) h.v.setHighlight(0x0072b2, 0xe69f00); else h.v.setHighlight(0x14c7f2, 0xffd12e); });
	opt("Kontras tinggi", "Panel lebih pekat, garis tepi lebih tegas, teks lebih besar.", U.hc, (b) => { setUx({ hc: b }); h.root.toggleClass("mp-58-hc", b); });
	const sel = (lbl: string, items: [string, string][], cur: string, on: (v: string) => void) => { const r = el.createDiv("mp-58-optsel"); r.createSpan({ cls: "mp-x7-optn", text: lbl }); const s = r.createEl("select", { cls: "dropdown" }); for (const [v2, t] of items) s.createEl("option", { value: v2, text: t }); s.value = cur; s.onchange = () => on(s.value); };
	sel("Bahasa label", [["id", "Indonesia"], ["la", "Latin"], ["en", "Inggris"]], U.lang, (v2) => { setUx({ lang: v2 as UXSet["lang"] }); h.v.requestRender(); h.redraw(); });
	sel("Warna kulit", SKIN.map((s, i) => [String(i), s.n] as [string, string]), String(U.skin), (v2) => { setUx({ skin: Number(v2) }); h.v.setSkinTone(SKIN[Number(v2)]?.m ?? null); });
	sel("Latar", BGS, U.bg, (v2) => { setUx({ bg: v2 }); for (const [k] of BGS) h.stage.removeClass("mp-58-bg-" + k); h.stage.addClass("mp-58-bg-" + v2); });
	sel("Kualitas render", [["auto", "Otomatis (turun saat tersendat)"], ["tinggi", "Selalu tajam"], ["hemat", "Hemat baterai"]], U.q, (v2) => { setUx({ q: v2 as UXSet["q"] }); h.v.setQuality(v2 as UXSet["q"]); });
	const r = el.createDiv("mp-x3-row mp-58-row");
	const b1 = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "🖼️ Ekspor pelat (latar terang)" }); b1.onclick = () => void savePlate(h, true);
	const b2 = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Pelat latar gelap" }); b2.onclick = () => void savePlate(h, false);
	const b3 = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "🧩 Jadikan image occlusion" }); b3.onclick = () => plateToIo(h);
	const r2 = el.createDiv("mp-x3-row mp-58-row");
	const vis = () => objects().filter((o) => h.v.visible.has(o.sys) && !h.v.isHidden(o));
	const e1 = r2.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "📦 Ekspor yang terlihat (GLB)" }); e1.onclick = async () => { const os = vis(); if (os.length > 1500 && !await tanya(`${os.length} struktur akan diekspor (berkas besar). Lanjutkan?`)) return; void export3D(h, os, "glb", "Atlas MedPro " + new Date().toISOString().slice(0, 10)); };
	void packManager(el, h.hub.plugin);
}

// ================================================================ 35. MODE MENGAJAR
interface Slide { st: AState; title: string; ink?: string }
const TCH = { on: false, tool: "laser" as "laser" | "coret" | "none", color: "#ef4444", slides: [] as Slide[], idx: -1 };
export function teach(h: UXHost, on: boolean) {
	TCH.on = on; h.root.toggleClass("mp-58-teach", on); h.root.closest(".mp-x3-page")?.toggleClass("mp-58-teachp", on); h.stage.querySelectorAll(".mp-58-tbar, .mp-58-ink").forEach((e) => e.remove());
	window.setTimeout(() => window.dispatchEvent(new Event("resize")), 30);
	if (!on) return;
	TCH.slides = store.get<Slide[]>("slides", []);
	const ink = h.stage.createEl("canvas", { cls: "mp-58-ink" }); const g = ink.getContext("2d")!;
	const fit = () => { const r = h.stage.getBoundingClientRect(); ink.width = r.width * devicePixelRatio; ink.height = r.height * devicePixelRatio; ink.style.width = r.width + "px"; ink.style.height = r.height + "px"; g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
	fit(); const ro = new ResizeObserver(() => { const keep = ink.toDataURL(); fit(); const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, ink.width / devicePixelRatio, ink.height / devicePixelRatio); im.src = keep; }); ro.observe(h.stage);
	const strokes: HTMLCanvasElement = document.createElement("canvas"); void strokes;
	let drawing = false, last: [number, number] | null = null; const trail: [number, number, number][] = []; let raf = 0;
	const pos = (e: PointerEvent): [number, number] => { const r = ink.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
	const laserLoop = () => { if (!TCH.on || TCH.tool !== "laser") { raf = 0; return; } const now = performance.now(); while (trail.length && now - trail[0][2] > 450) trail.shift(); g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, ink.width, ink.height); g.restore(); for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i]; const k = 1 - (now - b[2]) / 450; g.strokeStyle = `rgba(239,68,68,${(k * 0.8).toFixed(2)})`; g.lineWidth = 6 * k + 1; g.lineCap = "round"; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } const t = trail[trail.length - 1]; if (t) { g.fillStyle = "#ef4444"; g.shadowColor = "#ef4444"; g.shadowBlur = 14; g.beginPath(); g.arc(t[0], t[1], 6, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; } raf = requestAnimationFrame(laserLoop); };
	ink.onpointerdown = (e) => { if (TCH.tool === "coret") { drawing = true; last = pos(e); ink.setPointerCapture(e.pointerId); } };
	ink.onpointermove = (e) => { const p = pos(e); if (TCH.tool === "laser") { trail.push([p[0], p[1], performance.now()]); if (!raf) raf = requestAnimationFrame(laserLoop); } else if (drawing && last) { g.strokeStyle = TCH.color; g.lineWidth = 3.5; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; } };
	ink.onpointerup = () => { drawing = false; last = null; };
	const setTool = (t: typeof TCH.tool) => { TCH.tool = t; ink.toggleClass("is-pass", t === "none"); g.clearRect(0, 0, ink.width, ink.height); tb.querySelectorAll("[data-tool]").forEach((b) => b.toggleClass("is-on", (b as HTMLElement).dataset.tool === t)); };
	const tb = h.stage.createDiv("mp-58-tbar");
	const B = (t: string, tip: string, on: () => void, tool?: string) => { const b = tb.createEl("button", { cls: "mp-58-tb", text: t, attr: { title: tip } }); if (tool) b.dataset.tool = tool; b.onclick = on; return b; };
	B("🖐️", "Putar model (tanpa coretan)", () => setTool("none"), "none"); B("🔴", "Penunjuk laser", () => setTool("laser"), "laser"); B("✏️", "Coret", () => setTool("coret"), "coret");
	for (const col of ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#ffffff"]) { const b = tb.createEl("button", { cls: "mp-58-tcol" }); b.style.background = col; b.onclick = () => { TCH.color = col; setTool("coret"); }; }
	B("🧽", "Hapus coretan", () => g.clearRect(0, 0, ink.width, ink.height));
	tb.createSpan({ cls: "mp-58-tsep" });
	const cnt = tb.createSpan({ cls: "mp-58-tcnt" }); const upd = () => cnt.setText(TCH.slides.length ? `${TCH.idx + 1}/${TCH.slides.length}` : "0 slide");
	const go = (i: number) => { if (!TCH.slides.length) return; TCH.idx = Math.max(0, Math.min(TCH.slides.length - 1, i)); g.clearRect(0, 0, ink.width, ink.height); const s = TCH.slides[TCH.idx]; applyState(h, s.st); if (s.ink) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, ink.width / devicePixelRatio, ink.height / devicePixelRatio); im.src = s.ink; } h.toast(`Slide ${TCH.idx + 1}: ${s.title}`); upd(); };
	B("➕", "Simpan tampilan + coretan sebagai slide", async () => { const sel = h.v.selected; const t = await tanyaTeks("Judul slide", sel ? nameOf(sel) : `Slide ${TCH.slides.length + 1}`); if (t === null) return; TCH.slides.push({ st: captureState(h, t), title: t, ink: ink.toDataURL("image/png") }); TCH.idx = TCH.slides.length - 1; store.set("slides", TCH.slides); upd(); h.toast("Slide disimpan"); });
	B("◀", "Slide sebelumnya (←)", () => go(TCH.idx - 1)); B("▶", "Slide berikutnya (→)", () => go(TCH.idx + 1));
	B("📝", "Simpan semua slide sebagai catatan", () => void slidesToNote(h));
	B("📱", "Bagikan slide ini lewat kode QR", () => { const s = TCH.slides[TCH.idx]; qrModal(h, stateLink(s ? s.st : captureState(h)), s ? s.title : "Tampilan atlas"); });
	B("🗑️", "Hapus semua slide", async () => { if (!await tanya("Hapus semua slide?")) return; TCH.slides = []; TCH.idx = -1; store.set("slides", []); upd(); });
	B("✕", "Keluar mode mengajar", () => { ro.disconnect(); teach(h, false); });
	upd(); setTool("laser");
	const key = (e: KeyboardEvent) => { if (!TCH.on) { document.removeEventListener("keydown", key); return; } if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(TCH.idx + 1); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(TCH.idx - 1); } else if (e.key === "Escape") { ro.disconnect(); teach(h, false); } };
	document.addEventListener("keydown", key);
}
async function slidesToNote(h: UXHost) {
	if (!TCH.slides.length) { new Notice("Belum ada slide"); return; }
	const vlt = h.hub.plugin.app.vault; const dir = normalizePath(`${h.hub.plugin.data.settings.noteFolder || "MedPro"}/Atlas 3D`); try { if (!vlt.getAbstractFileByPath(dir)) await vlt.createFolder(dir); } catch { /* */ }
	const path = normalizePath(`${dir}/Presentasi anatomi ${new Date().toISOString().slice(0, 10)} ${Date.now() % 10000}.md`);
	const md = ["# Presentasi anatomi 3D", "", ...TCH.slides.flatMap((s, i) => [`## ${i + 1}. ${s.title}`, "", blockFor(s.st), ""])].join("\n");
	await vlt.create(path, md); new Notice("📝 Slide disimpan sebagai catatan: " + path);
}
export const pronounce = (o: AObj) => { const la = latinFull(o.base); if (!la || !sayLatin(la)) new Notice("Lafal suara tidak tersedia di perangkat ini"); };
export { FEMALE_FILE };
