/** Bagian bersama antarmuka kalender. */
import type { HubView } from "../../hub-view";
import type MedProPlugin from "../../main";
import { ib, icon } from "../../ui/kit8";
import { dsBtn, dsToast } from "../../ui/ds";
import { kal, katOf, type Kal } from "../data";
import { bisaUrung, ikKej, kini, malam, segar, Ubah, ulangi, urungkan, warnaKej, type Kej } from "../mesin";
import { jamT, tglP, type Tgl } from "../waktu";
import { ik } from "./ikon";

export interface Ctx { hub: HubView; p: MedProPlugin; k: Kal; el: HTMLElement; hp: boolean; /** gambar ulang isi bagian ini saja */ gambar: () => void; /** pindah bagian */ ke: (b: string, sub?: string) => void }
export const akar = (c: Ctx) => c.hub.contentEl;
/** simpan pengaturan tanpa mengubah jadwal */
export const catat = (c: Ctx) => c.p.requestSave();
export const kabar = (c: Ctx, t: string, kind: "success" | "error" | "info" | "warning" = "success", aksi?: { label: string; on: () => void }) => dsToast(akar(c), t, { kind, action: aksi, ms: aksi ? 6000 : 3200 });
/** Jalankan perubahan jadwal: bisa diurungkan, layar diperbarui, dan pengguna diberi tahu. */
export function lakukan(c: Ctx, n: string, f: (u: Ubah) => void, pesan?: string): number { const u = new Ubah(c.p, n); f(u); const j = u.selesai(); if (j) { c.gambar(); if (pesan) kabar(c, pesan, "success", { label: "Urungkan", on: () => urung(c) }); } return j; }
export function urung(c: Ctx) { if (!bisaUrung()) { kabar(c, "Tidak ada yang bisa diurungkan.", "info"); return; } const n = urungkan(c.p); c.gambar(); kabar(c, `Diurungkan: ${n}`, "info", { label: "Ulangi", on: () => ulang(c) }); }
export function ulang(c: Ctx) { const n = ulangi(c.p); if (!n) { kabar(c, "Tidak ada yang bisa diulangi.", "info"); return; } c.gambar(); kabar(c, `Diulangi: ${n}`, "info", { label: "Urungkan", on: () => urung(c) }); }
export const segarkan = (c: Ctx) => { segar(); c.gambar(); };
export const jamK = (k: Kej, d?: Tgl) => (k.hari ? "Sepanjang hari" : k.src === "tk" ? `Tenggat ${jamT(k.m)}` : `${jamT(k.m)}–${jamT(k.mz)}${k.dz > k.d ? (d && d === k.dz ? "" : " (+1 hari)") : ""}`);
export const setC = (e: HTMLElement, w: string) => { e.style.setProperty("--c", w); return e; };
export const namaSt: Record<string, string> = { selesai: "Selesai", jalan: "Berjalan", lewat: "Dilewati", batal: "Dibatalkan", tunda: "Ditunda" };
/** Isi label kejadian: ikon, jam, judul, tanda. Status selalu punya ikon atau teks, bukan warna saja. */
export function isiKej(c: Ctx, h: HTMLElement, k: Kej, o: { jam?: boolean; ikon?: boolean; loc?: boolean; q?: string } = {}) {
	setC(h, warnaKej(c.p, k)); h.setAttr("data-key", k.key); if (k.st) h.addClass("st-" + k.st); if (k.src === "tk") h.addClass("is-tugas"); if (malam(k)) h.addClass("is-malam");
	if (o.ikon !== false) { if (k.src === "tk") { const b = h.createSpan("cek" + (k.st === "selesai" ? " is-on" : "")); icon(b, "check", 10); } else ik(h, ikKej(c.p, k), 14); }
	if (o.jam !== false && !k.hari) h.createSpan({ cls: "j", text: jamT(k.m) }); const t = h.createSpan("t"); if (o.q) sorot(t, k.t, o.q); else t.setText(k.t); if (o.loc && k.loc) h.createSpan({ cls: "l", text: k.loc });
	if (k.st === "batal" || k.st === "lewat") h.createSpan({ cls: "s", text: k.st === "batal" ? "batal" : "dilewati" }); if (k.pin) icon(h, "pin", 11).addClass("pin"); if (k.lock) icon(h, "lock", 11).addClass("pin"); if (k.seri) icon(h, "repeat", 11).addClass("pin");
	return h;
}
export function sorot(h: HTMLElement, t: string, q: string) { const w = q.trim().toLowerCase().split(/\s+/).filter((x) => x.length > 1), l = t.toLowerCase(); let i = 0; while (i < t.length) { let a = -1, n = 0; for (const x of w) { const j = l.indexOf(x, i); if (j >= 0 && (a < 0 || j < a || (j === a && x.length > n))) { a = j; n = x.length; } } if (a < 0) { h.appendText(t.slice(i)); break; } if (a > i) h.appendText(t.slice(i, a)); h.createEl("mark", { text: t.slice(a, a + n) }); i = a + n; } }
export const katNama = (c: Ctx, k: Kej) => katOf(c.p, k.cat).n;
export const ctx = (hub: HubView, el: HTMLElement, gambar: () => void, ke: Ctx["ke"]): Ctx => ({ hub, p: hub.plugin, k: kal(hub.plugin), el, hp: hub.contentEl.hasClass("mp-narrow"), gambar, ke });

// ---------------------------------------------------------------- unsur kecil
export function tombol(h: HTMLElement, t: string, o: { ic?: string; ik?: string; on: (e: MouseEvent) => void; v?: "utama" | "lembut" | "polos" | "bahaya"; kecil?: boolean; title?: string; cls?: string }): HTMLButtonElement { const b = dsBtn(h, t, { icon: o.ic, variant: ({ utama: "primary", lembut: "soft", polos: "ghost", bahaya: "danger" } as const)[o.v ?? "lembut"], size: o.kecil ? "sm" : undefined, title: o.title, cls: o.cls }); b.type = "button"; if (o.ik) b.prepend(ik(b, o.ik, 17)); b.onclick = (e) => { e.stopPropagation(); o.on(e); }; return b; }
export const tik = (h: HTMLElement, ic: string, l: string, on: (e: MouseEvent) => void, o: { on?: boolean; cls?: string } = {}) => ib(h, ic, l, on, o);
/** deret pilihan; satu garis, bisa digulir di HP */
export function pilihan<T extends string>(h: HTMLElement, L: readonly (readonly [T, string, string?])[], cur: T, on: (v: T) => void, label: string, cls = ""): HTMLElement { const s = h.createDiv({ cls: "mp-kal-pil " + cls, attr: { role: "radiogroup", "aria-label": label } }); for (const [v, t, i] of L) { const b = s.createEl("button", { cls: v === cur ? "is-on" : "", attr: { type: "button", role: "radio", "aria-checked": String(v === cur), "data-v": v } }); if (i) (i.startsWith("k:") ? ik(b, i.slice(2), 16) : icon(b, i, 15)); b.createSpan({ text: t }); b.onclick = () => { s.querySelectorAll("button").forEach((x) => { x.removeClass("is-on"); x.setAttr("aria-checked", "false"); }); b.addClass("is-on"); b.setAttr("aria-checked", "true"); on(v); }; } return s; }
/** kepingan pilihan kecil dengan warna */
export function keping(h: HTMLElement, t: string, o: { on?: boolean; c?: string; ik?: string; ic?: string; klik?: () => void; title?: string } = {}): HTMLButtonElement { const b = h.createEl("button", { cls: "mp-kal-kep" + (o.on ? " is-on" : ""), attr: { type: "button", ...(o.on !== undefined ? { "aria-pressed": String(o.on) } : {}), ...(o.title ? { title: o.title } : {}) } }); if (o.c) setC(b, o.c); if (o.ik) ik(b, o.ik, 15); if (o.ic) icon(b, o.ic, 14); b.createSpan({ text: t }); if (o.klik) b.onclick = (e) => { e.stopPropagation(); o.klik!(); }; return b; }
export function isian(h: HTMLElement, label: string, type: string, v: string, on: (v: string) => void, o: { ph?: string; cls?: string; min?: string; max?: string; step?: string } = {}): HTMLInputElement { const w = h.createEl("label", { cls: "mp-kal-f " + (o.cls ?? "") }); w.createSpan({ text: label }); const i = w.createEl("input", { type, attr: { "aria-label": label, ...(o.ph ? { placeholder: o.ph } : {}), ...(o.min !== undefined ? { min: o.min } : {}), ...(o.max !== undefined ? { max: o.max } : {}), ...(o.step ? { step: o.step } : {}) } }); i.value = v; i.addEventListener(type === "text" || type === "search" ? "input" : "change", () => on(i.value)); return i; }
export function daftarP(h: HTMLElement, label: string, L: readonly (readonly [string, string])[], cur: string, on: (v: string) => void, cls = ""): HTMLSelectElement { const w = h.createEl("label", { cls: "mp-kal-f " + cls }); w.createSpan({ text: label }); const s = w.createEl("select", { cls: "dropdown", attr: { "aria-label": label } }); for (const [v, t] of L) s.createEl("option", { value: v, text: t }); s.value = cur; s.onchange = () => on(s.value); return s; }
export function saklar(h: HTMLElement, t: string, v: boolean, on: (v: boolean) => void, sub = ""): HTMLElement { const b = h.createEl("button", { cls: "mp-kal-sak" + (v ? " is-on" : ""), attr: { type: "button", role: "switch", "aria-checked": String(v) } }); const x = b.createDiv("x"); x.createDiv({ cls: "a", text: t }); if (sub) x.createDiv({ cls: "b", text: sub }); b.createSpan("w"); b.onclick = () => { v = !v; b.toggleClass("is-on", v); b.setAttr("aria-checked", String(v)); on(v); }; return b; }
export function kosong(h: HTMLElement, i: string, t: string, s: string, a?: { t: string; on: () => void; ic?: string }) { const e = h.createDiv("mp-kal-ksg"); ik(e, i, 34); e.createDiv({ cls: "t", text: t }); if (s) e.createDiv({ cls: "s", text: s }); if (a) tombol(e, a.t, { ic: a.ic ?? "plus", on: a.on, v: "lembut", kecil: true }); return e; }
export const judul = (h: HTMLElement, t: string, kanan?: (r: HTMLElement) => void, sub = "") => { const x = h.createDiv("mp-kal-jd"); const a = x.createDiv("a"); a.createEl("h3", { text: t }); if (sub) a.createDiv({ cls: "s", text: sub }); if (kanan) kanan(x.createDiv("r")); return x; };
export const diam = (c: Ctx) => akar(c).hasClass("mp-no-motion") || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const geli = () => { try { navigator.vibrate?.(10); } catch { /* */ } };
/** garis waktu sekarang di zona tampilan */
export const sekarang = (c: Ctx) => kini(c.p);
/** menu kecil di titik ketukan; di HP menjadi lembar bawah */
export function menuDi(c: Ctx, x: number, y: number, isi: (h: HTMLElement, tutup: () => void) => void, cls = ""): () => void {
	const r = akar(c), d = r.ownerDocument; r.querySelectorAll(":scope > .mp-kal-menu, :scope > .mp-kal-tirai").forEach((e) => e.remove()); const tirai = c.hp ? r.createDiv("mp-kal-tirai") : null, m = r.createDiv({ cls: "mp-kal-menu " + cls + (c.hp ? " is-hp" : ""), attr: { role: "dialog" } }), asal = d.activeElement as HTMLElement | null;
	const tutup = () => { m.remove(); tirai?.remove(); d.removeEventListener("pointerdown", luar, true); d.removeEventListener("keydown", esc, true); if (asal?.isConnected) asal.focus({ preventScroll: true }); }, luar = (e: Event) => { if (!m.contains(e.target as Node)) { e.stopPropagation(); tutup(); } }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); tutup(); } };
	isi(m, tutup); if (!c.hp) { const R = r.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x - R.left, R.width - m.offsetWidth - 8)) + "px"; m.style.top = Math.max(8, y - R.top + m.offsetHeight > R.height - 8 ? Math.min(y - R.top - m.offsetHeight - 8, R.height - m.offsetHeight - 8) : y - R.top) + "px"; }
	window.setTimeout(() => { d.addEventListener("pointerdown", luar, true); d.addEventListener("keydown", esc, true); }, 0); return tutup;
}
export const menuB = (h: HTMLElement, ic: string, t: string, on: () => void, o: { bahaya?: boolean; ket?: string } = {}) => { const b = h.createEl("button", { cls: "mi" + (o.bahaya ? " is-bahaya" : ""), attr: { type: "button" } }); icon(b, ic, 16); b.createSpan({ cls: "t", text: t }); if (o.ket) b.createSpan({ cls: "k", text: o.ket }); b.onclick = (e) => { e.stopPropagation(); on(); }; return b; };
export const tglJudul = (d: Tgl) => tglP(d, { th: true });
