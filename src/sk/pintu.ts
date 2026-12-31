/** Pintu Surgical Skills Lab dari modul lain. Ringan: halaman, mesin, dan model 3D baru dimuat saat dibuka. */
import { gbr, type HubView, type Page } from "../rl/dasar";
import { pasangBalik } from "../rl/buka";
import { nanti } from "../shell/nanti";
import { ALAT_SK, DZ_SK, HAL_SK, PF_SK, PROC_SK, SIM_NAMA, TEK_NAMA, type KaitSk } from "./kait";

export const bukaSk = (h: HubView, t: "jahit" | "teknik" | "simpul" | "benang" | "maju" = "jahit") => void import("./halaman").then((m) => m.bukaTabSk(h, t));
export const bukaTek = (h: HubView, id: string) => void import("./halaman").then((m) => m.bukaTeknik(h, id));
/** Latihan langsung; `kembali` dijalankan sesudah ruang ditutup. */
export const latihTek = (h: HubView, tek: string, o: { mode?: "pandu" | "bebas" | "harian"; maks?: number; kembali?: () => void } = {}) => void import("./mulai").then((m) => (o.mode === "harian" ? m.mulaiHarian(h, o.kembali) : m.mulaiJahit(h, { mode: o.mode ?? "pandu", tek: tek as "putus", maks: o.maks ?? 3, kembali: o.kembali })));
export const lanjutSk = (h: HubView) => void import("./mulai").then((m) => m.lanjutJeda(h));
export const latihSimpul = (h: HubView, id: string, kembali?: () => void) => void import("./simpul/halaman").then((m) => m.bukaSimpul(h, id, undefined, "demo", kembali));
export const latihDasarSk = (h: HubView, id: string, kembali?: () => void) => void import("./mulai").then((m) => m.mulaiDasar(h, id as "titik", { kembali }));
export const bukaBenang = (h: HubView, id: string) => void import("./benang/halaman").then((m) => m.bukaMaterial(h, id));
export const koreksiSk = (h: HubView) => void import("./halaman").then((m) => m.bukaKoreksi(h));
export const osceJahit = (h: HubView) => void import("./halaman").then((m) => m.pilihStasiun(h));
const pulang = (h: HubView, teks: string, ke: () => void) => { const p = h.page as Page; h.pushHist(); ke(); window.setTimeout(() => pasangBalik(h, teks, p, () => h.back()), 60); };

/** Deret teknik dan simpul yang relevan pada halaman penyakit atau tindakan. Gambarnya dimuat belakangan. */
function deretSk(h: HubView, el: HTMLElement, K: KaitSk, balik: string) {
	const w = el.createDiv("mp-rl-rd mp-sk-dz"), hd = w.createDiv("hd"); gbr(hd, "skjahit", 24); hd.createEl("h3", { text: "Latihan menjahit" }); const g = w.createDiv("b"), f = g.createDiv("sk"), G: [string, HTMLElement][] = []; for (const id of K.t) { const b = f.createEl("button", { attr: { type: "button" } }), i = b.createDiv("fo"); G.push([`t-${id}`, i]); b.createEl("b", { text: TEK_NAMA[id] }); b.onclick = () => pulang(h, balik, () => bukaTek(h, id)); } for (const id of K.s ?? []) { const b = f.createEl("button", { attr: { type: "button" } }), i = b.createDiv("fo"); G.push([`s-${id}`, i]); b.createEl("b", { text: SIM_NAMA[id] }); b.onclick = () => latihSimpul(h, id); } g.createDiv("r").createSpan({ cls: "t", text: K.k }); nanti(() => { if (w.isConnected) void import("./gambar").then((m) => { for (const [id, i] of G) m.pasangGambar(i, id); }); }, 200);
}
export function sisipDz(h: HubView, el: HTMLElement, dz: string, balik: string) { const K = DZ_SK[dz]; if (K) deretSk(h, el, K, balik); }
export function sisipProcSk(h: HubView, el: HTMLElement, proc: string) { const K = PROC_SK[proc]; if (K) deretSk(h, el, K, "Kembali ke tindakan"); }
/** Pemeriksaan fisik yang dikerjakan sebelum menjahit luka. */
export function sisipPfSk(h: HubView, el: HTMLElement, pf: string) { const k = PF_SK[pf]; if (!k) return; const r = el.createDiv("mp-jz-tk mp-pd").createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": "Sebelum menjahit luka" } }); r.createSpan({ cls: "l", text: "Sebelum menjahit luka" }); const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button", title: k } }); gbr(b, "skjahit", 20); b.createSpan({ text: k }); b.onclick = () => pulang(h, "Kembali ke pemeriksaan", () => bukaSk(h, "jahit")); }
/** Tombol latihan pada halaman satu instrumen. */
export const latihAlatSk = (id: string): { t: string; on: (h: HubView) => void } | null => { const x = ALAT_SK[id]; if (!x) return null; const [j, k] = x[1].split(":"); return { t: x[0], on: (h) => (j === "dasar" ? latihDasarSk(h, k) : j === "mode" ? koreksiSk(h) : j === "simpul" ? latihSimpul(h, k) : latihTek(h, k)) }; };
/** Kepingan teknik di kaki halaman lain (trauma, luka, simulasi tindakan, keselamatan bedah). */
export function deretHalSk(h: HubView, el: HTMLElement): boolean { const L = HAL_SK[h.page]; if (!L) return false; const r = el.createDiv("mp-jz-tk mp-pd mp-rl-kaki").createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": "Latihan menjahit" } }); r.createSpan({ cls: "l", text: "Latihan menjahit" }); for (const id of L) { const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); gbr(b, "skjahit", 20); b.createSpan({ text: TEK_NAMA[id] }); b.onclick = () => pulang(h, "Kembali ke halaman tadi", () => bukaTek(h, id)); } return true; }
/** Tujuan dari pencarian dan peta kaitan: "t:putus", "s:persegi", "b:nilon". */
export const bukaRefSk = (h: HubView, r: string) => { const [j, id] = r.split(":"); if (j === "t") bukaTek(h, id); else if (j === "s") latihSimpul(h, id); else { bukaSk(h, "benang"); window.setTimeout(() => bukaBenang(h, id), 420); } };
