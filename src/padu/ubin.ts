/** MedPro 10.1 — ubin dan deret fitur yang dipakai halaman kelompok, Semua Fitur, alat kontekstual, dan panel cepat. Satu bentuk untuk semua daftar fitur. */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { ikonHalaman } from "../ui/art2";
import { ikon } from "../ui/art2";
import { pasangIkon } from "../ui/ikon-aman";
import { bukaButir, ikonButir, namaButir } from "./buka";
import { adalahFav, ubahFav, type Ref } from "./koleksi";
import type { Butir } from "./peta";
export const ik = (h: HTMLElement, n: string, cls = "ig"): HTMLElement => { const s = h.createSpan({ cls, attr: { "aria-hidden": "true" } }); pasangIkon(s, n); return s; };
/** Kalimat pertama keterangan, dipendekkan di batas kata. */
export function pendek(t: string, n = 74): string { const a = t.split(/(?<=[a-z)])[.:;]\s|\s—\s/)[0].trim(); if (a.length <= n) return a; const p = a.slice(0, n); return p.slice(0, Math.max(30, p.lastIndexOf(" "))).replace(/[,;]$/, "") + "…"; }
/** Tombol bintang yang menyimpan ke laci favorit asalnya. */
export function bintang(hub: HubView, h: HTMLElement, r: Ref, nama: string, usai?: () => void): HTMLButtonElement { const on = adalahFav(hub, r), b = h.createEl("button", { cls: "mp-pd-bt" + (on ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(on), "aria-label": on ? `Hapus ${nama} dari favorit` : `Tambahkan ${nama} ke favorit`, title: on ? "Hapus dari favorit" : "Tambahkan ke favorit" } }); ik(b, "star"); b.onclick = (e) => { e.stopPropagation(); const x = ubahFav(hub, r); b.toggleClass("is-on", x); b.setAttr("aria-pressed", String(x)); b.setAttr("title", x ? "Hapus dari favorit" : "Tambahkan ke favorit"); usai?.(); }; return b; }
export interface UbinO { t: string; s?: string; c?: string; /** gambar berwarna halaman, atau nama ikon garis */ hal?: Page; ic?: string; gb?: string; fav?: Ref; n?: string; pintas?: boolean; aktif?: boolean; on: (e: MouseEvent) => void; kls?: string }
export function ubin(hub: HubView, h: HTMLElement, o: UbinO): HTMLElement {
	const w = h.createDiv({ cls: "mp-pd-ub" + (o.kls ? " " + o.kls : "") + (o.aktif ? " is-on" : ""), attr: { role: "listitem" } }); if (o.c) w.style.setProperty("--c", o.c); const b = w.createEl("button", { cls: "u", attr: { type: "button", ...(o.s ? { title: o.s } : {}) } }), i = b.createSpan({ cls: "gb", attr: { "aria-hidden": "true" } });
	const g = o.gb ? ikon(o.gb) : null; if (g) i.appendChild(g); else if (o.hal && !o.ic) i.appendChild(ikonHalaman(o.hal)); else { i.addClass("is-ic"); pasangIkon(i, o.ic ?? "layout-grid"); }
	const t = b.createSpan("t"); t.createSpan({ cls: "n", text: o.t }); if (o.s) t.createSpan({ cls: "s", text: pendek(o.s) }); if (o.n) b.createSpan({ cls: "j", text: o.n }); if (o.pintas) ik(b, "corner-down-right", "pk"); b.onclick = o.on; if (o.fav) bintang(hub, w, o.fav, o.t); return w;
}
export function ubinButir(hub: HubView, h: HTMLElement, b: Butir, o: { n?: string; tutup?: () => void } = {}): HTMLElement | null { const m = PAGES[b.p]; if (!m) return null; return ubin(hub, h, { t: namaButir(b), s: b.ke && b.t ? `Bagian dari ${m.label}` : m.desc, c: m.color, hal: b.ic ? undefined : b.p, ic: b.ic ? ikonButir(b) : undefined, fav: b.ke ? undefined : (`hal:${b.p}` as Ref), n: o.n ?? (hub.badge(b.p) || undefined), pintas: b.pintas && !b.ke, on: (e) => { o.tutup?.(); if ((e.ctrlKey || e.metaKey) && !b.ke) hub.newTab(b.p); else bukaButir(hub, b); } }); }
export const kisi = (h: HTMLElement, cls = "") => h.createDiv({ cls: "mp-pd-ks" + (cls ? " " + cls : ""), attr: { role: "list" } });
