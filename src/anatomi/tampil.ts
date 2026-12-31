/** Anatomy Lab — nama tampil, ikon, dan hal kecil yang dipakai semua bagian. */
import { cleanEn, gambarMini, latinOf, nameOf, objects, type AObj } from "../anat3d-store";
import { icon } from "../ui/kit8";
import { gbr } from "../ui/gbr";
import { infoS, sistemDari, type Sis } from "./sistem";

let UNTUK: AObj[] | null = null, JM = new Map<string, number>();
const jumlahNama = (n: string) => { const O = objects(); if (UNTUK !== O) { UNTUK = O; JM = new Map(); const lihat = new Set<string>(); for (const o of O) if (!lihat.has(o.base)) { lihat.add(o.base); const x = nameOf(o.base); JM.set(x, (JM.get(x) ?? 0) + 1); } } return JM.get(n) ?? 0; };
/** Nama utama untuk ditampilkan. Bila nama Indonesianya dipakai beberapa struktur sekaligus, nama Latin dipakai supaya tidak rancu. */
export function namaU(base: string): string { const n = nameOf(base); if ((jumlahNama(n) > 1 || n.includes("/")) && latinOf(base)) return latinOf(base); return n; }
/** Baris kedua: nama lain yang berbeda dari nama utama. */
export function namaK(base: string): string { const u = namaU(base).toLowerCase(), n = nameOf(base), L = [latinOf(base), n.includes("/") ? "" : n, cleanEn(base)].filter((x) => x && x.toLowerCase() !== u); return [...new Set(L)].slice(0, 2).join(" · "); }
export const sisiT = (o: AObj) => (o.side === "l" ? "kiri" : o.side === "r" ? "kanan" : "");
export const namaS = (o: AObj) => { const n = namaU(o.base), s = sisiT(o); return s && !/\b(kanan|kiri|dexter|dextra|dextrum|sinister|sinistra|sinistrum)\b/i.test(n) ? `${n}, ${s}` : n; };
export const warnaS = (o: AObj) => infoS(sistemDari(o)).c;
/** Gambar kecil yang dirender dari modelnya sendiri; bila paket belum memuatnya dipakai ikon MedPro. */
export function mini(h: HTMLElement, id: string, u: number, ganti: string, cls = ""): HTMLElement { const s = gambarMini(id); if (!s) return gbr(h, ganti, u, cls); const i = h.createEl("img", { cls: "mp-al-mn" + (cls ? " " + cls : ""), attr: { src: s, alt: "", draggable: "false" } }); i.style.width = i.style.height = `${u}px`; return i; }
export const gbrS = (h: HTMLElement, s: Sis, u = 24) => mini(h, "s:" + s, u, infoS(s).g);
/** Tombol ikon 3D-lab: ikon garis dengan label untuk pembaca layar dan petunjuk saat diarahkan. */
export function tik(h: HTMLElement, ic: string, label: string, on: (e: MouseEvent) => void, o: { cls?: string; teks?: string; on?: boolean; u?: number } = {}): HTMLButtonElement {
	const b = h.createEl("button", { cls: "mp-al-t" + (o.cls ? " " + o.cls : "") + (o.on ? " is-on" : ""), attr: { type: "button", "aria-label": label } }); icon(b, ic, o.u ?? 18); if (o.teks) b.createSpan({ cls: "tx", text: o.teks }); if (o.on !== undefined) b.setAttr("aria-pressed", String(o.on)); b.onclick = (e) => { e.stopPropagation(); on(e); }; return b;
}
export const tekan = (b: HTMLElement | undefined | null, v: boolean) => { if (!b) return; b.toggleClass("is-on", v); b.setAttr("aria-pressed", String(v)); };
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const dtk = (ms: number) => (ms < 60000 ? `${(ms / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} dtk` : `${Math.floor(ms / 60000)} mnt ${Math.round((ms % 60000) / 1000)} dtk`);
/** Buang emoji dari tulisan modul lama. */
export const polos = (s: string) => s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}]+\s*/gu, (m) => (/^[\u2190-\u21FF]+\s*$/u.test(m) ? m : "")).trim();
