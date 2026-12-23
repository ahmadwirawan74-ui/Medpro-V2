/**
 * MedPro 9 — dasar bersama 70 fitur: penyimpanan terpisah per jenis data, kepala halaman, gerak pan/zoom, kanvas, urung/ulang,
 * layar penuh, ekspor (PNG, SVG, CSV, Markdown, Canvas Obsidian), kartu hafalan, dan catatan belajar.
 * Semua tampilan memakai komponen & token 5.13 (ui/kit8, ui/ds, kit).
 */
import { Notice, TFile, normalizePath, setIcon } from "obsidian";
import { arenaAddXp } from "../arena";
import { ctHead } from "../ct/ui";
import type { Hp } from "../ct/simpan";
import type { HubView, Page } from "../hub-view";
import { isoDay, store, svgToPng } from "../kit";
import { safeName } from "../med-pdf";
import { dsConfirm, dsMenuItem, dsPopover, dsToast } from "../ui/ds";
import "./rujuk";
import { btn, ib, icon, svg } from "../ui/kit8";
import { saatLepas } from "../ui/lepas";
import { fiturOf } from "./katalog";

// ---------------------------------------------------------------- penyimpanan
/** Tujuh laci data yang tidak pernah bercampur. Data klinis tidak pernah masuk laci belajar, simulasi, atau permainan. */
export type Jenis = "belajar" | "simulasi" | "gim" | "klinis" | "konten" | "aset" | "pref";
export function gudang<T extends object>(hub: Hp, jenis: Jenis, key: string, def: () => T): T {
	const x = store<Record<string, unknown>>(hub as HubView, `f9_${jenis}`, () => ({ v: 1 })); if (!x[key] || typeof x[key] !== "object") x[key] = def(); const v = x[key] as Record<string, unknown>, d = def() as Record<string, unknown>;
	if (!Array.isArray(v)) for (const k in d) if (v[k] === undefined) v[k] = d[k]; return v as T;
}
export const simpan = (hub: Hp) => hub.plugin.requestSave();
export const kosongkan = (hub: Hp, jenis: Jenis, key: string) => { delete store<Record<string, unknown>>(hub as HubView, `f9_${jenis}`, () => ({ v: 1 }))[key]; simpan(hub); };

// ---------------------------------------------------------------- kepala & label
export interface KepalaO { t?: string; sub?: string; sim?: boolean; tab?: string; extra?: (a: HTMLElement) => void }
/** Kepala halaman 5.13 + tombol "Cara pakai" yang isinya diambil dari katalog fitur. */
export function kepala(hub: HubView, el: HTMLElement, id: Page, o: KepalaO = {}): HTMLElement {
	return ctHead(hub, el, id, { t: o.t, sub: o.sub, edu: o.sim, extra: (a) => { o.extra?.(a); bantuan(hub, a, id, o.tab); } });
}
export function bantuan(hub: HubView, a: HTMLElement, id: Page, tab?: string) {
	const F = fiturOf(id, tab); if (!F.length) return;
	ib(a, "circle-help", "Cara pakai", (e) => dsPopover(hub.contentEl, e.currentTarget as HTMLElement, (b) => { b.addClass("mp-9-bantu"); for (const f of F) { const s = b.createDiv("s"); s.createEl("h4", { text: f.t }); s.createEl("p", { text: f.cara }); if (f.batas) { const n = s.createDiv("b"); icon(n, "info", 14); n.createSpan({ text: f.batas }); } } }));
}
/** Label tetap untuk semua simulator. */
/** Tandai isi tab baru di dalam halaman lama: memakai jarak MedPro 9 dan warna utama tema. */
export const isi9 = (el: HTMLElement) => { el.addClass("mp-9"); el.style.setProperty("--c", "var(--ds-primary)"); };
export const labelSim = (h: HTMLElement, teks = "SIMULASI PENDIDIKAN") => { const s = h.createDiv({ cls: "mp-9-sim", attr: { role: "note" } }); icon(s, "graduation-cap", 14); s.createSpan({ text: teks }); return s; };

// ---------------------------------------------------------------- putaran animasi hemat
export interface Putar { mulai: () => void; henti: () => void; jalan: () => boolean }
/** requestAnimationFrame yang berhenti sendiri saat halaman ditutup, tab disembunyikan, atau elemennya di luar layar. */
export function putar(el: HTMLElement, f: (dt: number, t: number) => void, fps = 60): Putar {
	let id = 0, on = false, lihat = true, t0 = 0; const jeda = 1000 / fps - 2;
	const step = (t: number) => { id = 0; if (!on) return; if (!el.isConnected) { on = false; return; } if (lihat && !document.hidden) { if (t - t0 >= jeda) { const dt = t0 ? Math.min(.1, (t - t0) / 1000) : 0; t0 = t; f(dt, t / 1000); } id = requestAnimationFrame(step); } };
	const kick = () => { if (on && !id && lihat && !document.hidden) { t0 = 0; id = requestAnimationFrame(step); } };
	const io = new IntersectionObserver((E) => { lihat = E[E.length - 1].isIntersecting; if (lihat) kick(); }); io.observe(el); document.addEventListener("visibilitychange", kick); saatLepas(el, () => { on = false; if (id) cancelAnimationFrame(id); io.disconnect(); document.removeEventListener("visibilitychange", kick); });
	return { mulai: () => { on = true; kick(); }, henti: () => { on = false; if (id) { cancelAnimationFrame(id); id = 0; } }, jalan: () => on };
}
export const kurangGerak = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!document.querySelector(".mp.mp-hemat, .mp.mp-anim-off");

// ---------------------------------------------------------------- kanvas tajam & responsif
export interface Kanvas { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; w: () => number; h: () => number; gambar: () => void }
/** Kanvas yang mengikuti lebar wadah dan rasio piksel layar. `draw` menerima koordinat piksel CSS. */
export function kanvas(host: HTMLElement, rasio: number | ((w: number) => number), draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, o: { label?: string; cls?: string; dpr?: number } = {}): Kanvas {
	const cv = host.createEl("canvas", { cls: o.cls ?? "mp-9-cv", attr: { role: "img", "aria-label": o.label ?? "" } }), g = cv.getContext("2d")!; let W = 0, H = 0, raf = 0; const dpr = () => Math.min(o.dpr ?? 2, window.devicePixelRatio || 1);
	const ukur = () => { const w = Math.max(40, Math.round(host.clientWidth || cv.clientWidth)), h = Math.round(typeof rasio === "number" ? w * rasio : rasio(w)); const d = dpr(); if (w === W && h === H && cv.width === Math.round(w * d)) return false; W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = "100%"; cv.style.height = h + "px"; return true; };
	const gambar = () => { if (!W) ukur(); const d = dpr(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); draw(g, W, H); };
	const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (host.isConnected && ukur()) gambar(); }); }); ro.observe(host); saatLepas(host, () => ro.disconnect()); requestAnimationFrame(() => { ukur(); gambar(); }); return { cv, g, w: () => W, h: () => H, gambar };
}
/** Titik pointer relatif elemen (piksel CSS). */
export const titik = (el: Element, e: { clientX: number; clientY: number }) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };

// ---------------------------------------------------------------- lensa: geser, cubit, roda
export interface Lensa { x: number; y: number; k: number }
export interface LensaO { min?: number; max?: number; /** true: roda langsung memperbesar; bawaan: Ctrl+roda */ roda?: boolean; /** kembalikan true bila pointer ditangani pihak lain (mis. menyeret simpul) */ tahan?: (e: PointerEvent) => boolean; ubah: (l: Lensa) => void; ketuk?: (e: PointerEvent) => void; awal?: Lensa }
export function lensa(el: HTMLElement | SVGElement, o: LensaO) {
	const L: Lensa = { x: 0, y: 0, k: 1, ...o.awal }, P = new Map<number, { x: number; y: number }>(), mn = o.min ?? .4, mx = o.max ?? 8; let geser = 0, d0 = 0, k0 = 1, m0 = { x: 0, y: 0 }, l0 = { x: 0, y: 0 }; (el as HTMLElement).style.touchAction = "none";
	const kirim = () => o.ubah(L), ke = (x: number, y: number, k: number) => { const n = Math.max(mn, Math.min(mx, k)); L.x = x - ((x - L.x) * n) / L.k; L.y = y - ((y - L.y) * n) / L.k; L.k = n; kirim(); };
	const jarak = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; };
	const on = <K extends keyof HTMLElementEventMap>(n: K, f: (e: HTMLElementEventMap[K]) => void, p?: AddEventListenerOptions) => (el as HTMLElement).addEventListener(n, f, p);
	on("pointerdown", (e) => { if (e.button > 1 || (o.tahan && P.size === 0 && o.tahan(e))) return; P.set(e.pointerId, titik(el, e)); geser = 0; if (P.size === 2) { const j = jarak(); d0 = j.d; k0 = L.k; m0 = j.m; l0 = { x: L.x, y: L.y }; } try { el.setPointerCapture(e.pointerId); } catch { /* elemen sudah lepas */ } });
	on("pointermove", (e) => { const a = P.get(e.pointerId); if (!a) return; const b = titik(el, e); P.set(e.pointerId, b); if (P.size === 1) { const dx = b.x - a.x, dy = b.y - a.y; geser += Math.abs(dx) + Math.abs(dy); if (geser > 4) { L.x += dx; L.y += dy; kirim(); el.classList.add("is-geser"); } } else if (P.size === 2) { const j = jarak(), n = Math.max(mn, Math.min(mx, (k0 * j.d) / (d0 || 1))); geser = 99; L.x = j.m.x - ((m0.x - l0.x) * n) / k0; L.y = j.m.y - ((m0.y - l0.y) * n) / k0; L.k = n; kirim(); } });
	const up = (e: PointerEvent) => { if (!P.delete(e.pointerId)) return; el.classList.remove("is-geser"); if (e.type === "pointerup" && geser <= 6 && P.size === 0) o.ketuk?.(e); };
	on("pointerup", up); on("pointercancel", up);
	on("wheel", (e) => { if (!o.roda && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); const p = titik(el, e); ke(p.x, p.y, L.k * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))); }, { passive: false });
	return { l: L, set: (n: Partial<Lensa>) => { Object.assign(L, n); kirim(); }, zum: (f: number) => { const r = el.getBoundingClientRect(); ke(r.width / 2, r.height / 2, L.k * f); }, reset: () => { Object.assign(L, { x: 0, y: 0, k: 1, ...o.awal }); kirim(); } };
}
/** Tiga tombol baku penampil: perbesar, perkecil, paskan. */
export function tombolLensa(h: HTMLElement, z: { zum: (f: number) => void; reset: () => void }) { const g = h.createDiv("mp-9-zum"); ib(g, "zoom-in", "Perbesar", () => z.zum(1.35)); ib(g, "zoom-out", "Perkecil", () => z.zum(1 / 1.35)); ib(g, "maximize-2", "Paskan", () => z.reset()); return g; }

// ---------------------------------------------------------------- layar penuh
/** Layar penuh di dalam panel MedPro (berjalan di Android tanpa Fullscreen API). Esc atau tombol yang sama untuk keluar. */
export function layarPenuh(hub: HubView, el: HTMLElement, tombol?: HTMLElement, ubah?: (on: boolean) => void) {
	const set = (on: boolean) => { el.toggleClass("mp-9-penuh", on); hub.contentEl.toggleClass("mp-9-adapenuh", on); if (tombol) { tombol.setAttr("aria-pressed", String(on)); tombol.setAttr("aria-label", on ? "Keluar dari layar penuh" : "Layar penuh"); } window.setTimeout(() => ubah?.(on), 30); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape" && el.hasClass("mp-9-penuh")) { e.stopPropagation(); set(false); } }; document.addEventListener("keydown", key, true); saatLepas(el, () => { document.removeEventListener("keydown", key, true); hub.contentEl.removeClass("mp-9-adapenuh"); }); return { toggle: () => set(!el.hasClass("mp-9-penuh")), set };
}
export function tombolPenuh(hub: HubView, h: HTMLElement, el: HTMLElement, ubah?: (on: boolean) => void) { let f: ReturnType<typeof layarPenuh>; const b = ib(h, "maximize", "Layar penuh", () => f.toggle()); f = layarPenuh(hub, el, b, ubah); return f; }

// ---------------------------------------------------------------- urung & ulang
export class Jejak<T> {
	private L: string[] = []; private i = -1;
	constructor(private ambil: () => T, private pasang: (x: T) => void, private maks = 80) { this.catat(); }
	catat() { const s = JSON.stringify(this.ambil()); if (this.L[this.i] === s) return; this.L = this.L.slice(0, this.i + 1); this.L.push(s); if (this.L.length > this.maks) this.L.shift(); this.i = this.L.length - 1; }
	urung() { if (this.i <= 0) return false; this.pasang(JSON.parse(this.L[--this.i]) as T); return true; }
	ulang() { if (this.i >= this.L.length - 1) return false; this.pasang(JSON.parse(this.L[++this.i]) as T); return true; }
	bisaUrung() { return this.i > 0; } bisaUlang() { return this.i < this.L.length - 1; }
}

// ---------------------------------------------------------------- ekspor
const induk = (hub: Hp) => hub.plugin.data.settings.noteFolder || "MedPro";
async function jalurBaru(hub: Hp, folder: string, nama: string, ext: string) {
	const A = hub.plugin.app.vault, f = normalizePath(`${induk(hub)}/${folder}`), S = f.split("/"); for (let i = 1; i <= S.length; i++) { const p = S.slice(0, i).join("/"); if (!A.getAbstractFileByPath(p)) await A.createFolder(p).catch(() => undefined); }
	const b = safeName(nama); let p = `${f}/${b}.${ext}`; for (let i = 2; A.getAbstractFileByPath(p); i++) p = `${f}/${b} ${i}.${ext}`; return p;
}
/** Simpan teks (md, csv, json, svg, canvas) ke vault; tidak menimpa berkas lama. */
export async function simpanTeks(hub: Hp, folder: string, nama: string, ext: string, isi: string, buka = true): Promise<string> { const p = await jalurBaru(hub, folder, nama, ext), f = await hub.plugin.app.vault.create(p, isi); new Notice(`Disimpan: ${p}`); if (buka && f instanceof TFile && ["md", "canvas"].includes(ext)) void hub.plugin.app.workspace.getLeaf("tab").openFile(f); return p; }
export async function simpanBiner(hub: Hp, folder: string, nama: string, ext: string, d: ArrayBuffer): Promise<string> { const p = await jalurBaru(hub, folder, nama, ext); await hub.plugin.app.vault.createBinary(p, d); new Notice(`Disimpan: ${p}`); return p; }
export const dariDataUrl = (u: string): ArrayBuffer => { const s = atob(u.split(",")[1]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const GAYA_SVG = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity", "stroke-opacity", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline"];
/** SVG mandiri: gaya CSS dibakar ke atribut supaya sama persis di luar MedPro. */
export function svgMandiri(s: SVGElement, w: number, h: number, vb?: string): string {
	const c = s.cloneNode(true) as SVGElement, A = [s, ...Array.from(s.querySelectorAll("*"))], C = [c, ...Array.from(c.querySelectorAll("*"))]; A.forEach((e, i) => { const g = getComputedStyle(e), t = C[i]; for (const k of GAYA_SVG) { const v = g.getPropertyValue(k); if (v && v !== "none" || k === "fill") t.setAttribute(k, v); } t.removeAttribute("class"); });
	c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", String(w)); c.setAttribute("height", String(h)); if (vb) c.setAttribute("viewBox", vb); return new XMLSerializer().serializeToString(c);
}
export async function pngDariSvg(hub: Hp, folder: string, nama: string, s: SVGElement, w: number, h: number, o: { vb?: string; latar?: string; skala?: number } = {}) { const u = await svgToPng(svgMandiri(s, w, h, o.vb), w, h, o.skala ?? 2, o.latar ?? "#ffffff"); return simpanBiner(hub, folder, nama, "png", dariDataUrl(u)); }
export const csv = (L: (string | number | undefined)[][]) => L.map((r) => r.map((x) => { const s = x === undefined ? "" : typeof x === "number" ? String(x) : x; return /[";\n,]/.test(s) || /^[=+\-@]/.test(s) && typeof x === "string" ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s; }).join(",")).join("\n");
export interface CvNode { id: string; x: number; y: number; w: number; h: number; t: string; c?: string } export interface CvEdge { a: string; b: string; t?: string }
/** Kanvas Obsidian (.canvas, JSON Canvas 1.0). */
export const kanvasObsidian = (N: CvNode[], E: CvEdge[]) => JSON.stringify({ nodes: N.map((n) => ({ id: n.id, type: "text", text: n.t, x: Math.round(n.x), y: Math.round(n.y), width: Math.round(n.w), height: Math.round(n.h), ...(n.c ? { color: n.c } : {}) })), edges: E.map((e, i) => ({ id: `e${i}`, fromNode: e.a, toNode: e.b, fromSide: "right", toSide: "left", ...(e.t ? { label: e.t } : {}) })) }, null, "\t");

// ---------------------------------------------------------------- kartu hafalan & catatan belajar
/** Tambahkan kartu ke catatan bertag #flashcards; Studio Flashcard membacanya dan menjadwalkannya dengan FSRS. */
export async function keFlashcard(hub: HubView, L: { q: string; a: string }[], dek: string) {
	const A = hub.app.vault, bersih = (s: string) => s.replace(/\s*\n+\s*/g, "; ").replace(/::/g, ":").trim(), f = normalizePath(`${induk(hub)}/Flashcard`), p = `${f}/${safeName(dek)}.md`; for (const d of [f.split("/")[0], f]) if (!A.getAbstractFileByPath(d)) await A.createFolder(d).catch(() => undefined);
	const baris = L.map((x) => `${bersih(x.q)} :: ${bersih(x.a)}`), ada = A.getAbstractFileByPath(p); let n = baris.length; if (ada instanceof TFile) { const isi = await A.read(ada), baru = baris.filter((b) => !isi.includes(b)); n = baru.length; if (n) await A.modify(ada, `${isi.replace(/\s+$/, "")}\n\n${baru.join("\n\n")}\n`); } else await A.create(p, `---\ntags: [flashcards/medpro]\n---\n\n# ${dek}\n\n${baris.join("\n\n")}\n`);
	dsToast(hub.contentEl, n ? `${n} kartu masuk ke dek "${dek}"` : "Kartu ini sudah ada di dek", { kind: n ? "success" : "info", action: { label: "Buka studio", on: () => hub.navigate("mflash") } });
}
export interface Salah { id: string; t: number; modul: string; topik: string; sys?: string; dz?: string; soal: string; jawab: string; kunci: string; bahas?: string; yakin?: 1 | 2 | 3; jenis?: string; catatan?: string; paham?: boolean; ulang: { t: number; ok: boolean }[] }
export interface Latih { t: number; m: string; k: string; s?: string; b: 0 | 1; d?: number }
export interface Belajar { log: Latih[]; salah: Salah[] }
export const belajar = (hub: Hp) => gudang<Belajar>(hub, "belajar", "catatan", () => ({ log: [], salah: [] }));
const cepat = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
/** Catat satu jawaban latihan. Jawaban salah masuk Buku kesalahan (soal yang sama tidak digandakan). Hanya data latihan, bukan pasien. */
export function catatJawab(hub: Hp, o: { modul: string; topik: string; sys?: string; dz?: string; benar: boolean; soal: string; jawab?: string; kunci?: string; bahas?: string; yakin?: 1 | 2 | 3; detik?: number; xp?: number }) {
	const B = belajar(hub), now = Date.now(); B.log.push({ t: now, m: o.modul, k: o.topik, s: o.sys, b: o.benar ? 1 : 0, d: o.detik }); if (B.log.length > 5000) B.log.splice(0, B.log.length - 5000); const id = cepat(o.modul + "|" + o.soal), x = B.salah.find((y) => y.id === id);
	if (x) { x.ulang.push({ t: now, ok: o.benar }); if (x.ulang.length > 12) x.ulang.shift(); if (!o.benar) { x.jawab = o.jawab ?? x.jawab; x.paham = false; x.t = now; } } else if (!o.benar) { B.salah.unshift({ id, t: now, modul: o.modul, topik: o.topik, sys: o.sys, dz: o.dz, soal: o.soal, jawab: o.jawab ?? "", kunci: o.kunci ?? "", bahas: o.bahas, yakin: o.yakin, ulang: [] }); if (B.salah.length > 800) B.salah.length = 800; }
	if (o.benar && "contentEl" in hub) arenaAddXp(hub as HubView, o.xp ?? 5); else simpan(hub);
}
export const hariIni = () => isoDay();

// ---------------------------------------------------------------- potongan UI kecil
/** Tombol besar berikon dengan keterangan (untuk memilih mode/skenario). */
export function ubin(h: HTMLElement, o: { ikon: string; t: string; s?: string; c?: string; on: () => void; aktif?: boolean; kanan?: string }) { const b = h.createEl("button", { cls: "mp-9-ubin" + (o.aktif ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(!!o.aktif) } }); if (o.c) b.style.setProperty("--c", o.c); icon(b.createSpan("i"), o.ikon, 20); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: o.t }); if (o.s) t.createSpan({ cls: "s", text: o.s }); if (o.kanan) b.createSpan({ cls: "r", text: o.kanan }); b.onclick = o.on; return b; }
/** Geser (slider) berlabel dengan nilai di kanan. */
export function geseran(h: HTMLElement, label: string, v: number, min: number, max: number, step: number, on: (v: number) => void, o: { u?: string; f?: (v: number) => string } = {}) { const w = h.createEl("label", { cls: "mp-9-gs" }), a = w.createDiv("a"); a.createSpan({ text: label }); const n = a.createSpan({ cls: "v" }), i = w.createEl("input", { type: "range", attr: { min: String(min), max: String(max), step: String(step), "aria-label": label } }); const tulis = (x: number) => { n.setText((o.f ? o.f(x) : x.toLocaleString("id-ID", { maximumFractionDigits: 2 })) + (o.u ? ` ${o.u}` : "")); i.style.setProperty("--p", `${((x - min) / (max - min)) * 100}%`); }; i.value = String(v); tulis(v); i.oninput = () => { const x = Number(i.value); tulis(x); on(x); }; return { el: w, set: (x: number) => { i.value = String(x); tulis(x); } }; }
export const chip = (h: HTMLElement, t: string, on: boolean, f: () => void, o: { ikon?: string; c?: string; title?: string } = {}) => { const b = h.createEl("button", { cls: "mp-9-chip" + (on ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(on), ...(o.title ? { title: o.title } : {}) } }); if (o.c) b.style.setProperty("--c", o.c); if (o.ikon) icon(b, o.ikon, 14); b.createSpan({ text: t }); b.onclick = f; return b; };
/** Butir menu pop-over dan dialog konfirmasi dalam bentuk ringkas. */
export const butirMenu = (p: HTMLElement, ic: string, label: string, on: () => void, o: { sub?: string; danger?: boolean; aktif?: boolean } = {}) => dsMenuItem(p, { icon: ic, label, sub: o.sub, danger: o.danger, active: o.aktif, on });
export const tanyaYa = (hub: HubView, title: string, message: string, ok: string, danger = false) => dsConfirm(hub.contentEl, { title, message, confirm: ok, danger });
export const judul = (h: HTMLElement, t: string, s?: string, kanan?: (r: HTMLElement) => void) => { const d = h.createDiv("mp-9-jd"), a = d.createDiv(); a.createEl("h3", { text: t }); if (s) a.createSpan({ text: s }); if (kanan) kanan(d.createDiv("r")); return d; };
export { btn, ib, icon, svg, setIcon };
export { angka } from "../ct/angka";
export { store, tabs, tgl, uid, clamp, esc, copy, table, kv, bullets, note, pdfBuild, pdfSave, type PdfBlock } from "../kit";
export { empty, line, pane, radar, ring, search, seg, status, tag, bars, heat, spark, type Tone } from "../ui/kit8";
export { ctBar, hasil, isian, keluar, pilih, teks, blokRujukan, blokRumus, type KMeta } from "../ct/ui";
export { dsConfirm, dsDrawer, dsMenuItem, dsPopover, dsPrompt, dsToast } from "../ui/ds";
export { saatLepas } from "../ui/lepas";
export type { HubView, Page };
