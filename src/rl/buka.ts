/**
 * MedPro 12 — berpindah modul dari Radiologi atau Alat Medis tanpa kehilangan posisi. Selama ada sesi yang berjalan, tombol kecil
 * "Kembali ke …" tampil di halaman tujuan; menekannya mengembalikan irisan, perbesaran, tanda, dan jawaban persis seperti saat ditinggalkan.
 */
import { diseaseById } from "../med-dis";
import { openDisease } from "../dz/keadaan";
import { icon, saatLepas, type HubView, type Page } from "./dasar";

export interface AsalRL { p: Page; t: string; dz?: string; tab?: string }
interface Balik { t: string; hal: Page; ke: () => void }
let PIL: HTMLElement | null = null, T: Balik[] = [];
/** Jalan pulang bertumpuk: kasus → penyakit → alat bisa ditelusuri balik satu per satu sampai kasusnya lagi. */
function tampil(h: HubView) {
	PIL?.remove(); PIL = null; while (T.length && T[T.length - 1].hal === h.page) T.pop(); const x = T[T.length - 1]; if (!x) return;
	const b = (PIL = h.contentEl.createEl("button", { cls: "mp-rl-balik", attr: { type: "button" } })); icon(b, "corner-up-left", 16); b.createSpan({ text: x.t }); b.onclick = () => { T.pop(); PIL?.remove(); PIL = null; x.ke(); window.setTimeout(() => { if (!PIL) tampil(h); }, 420); }; const s = b.createSpan({ cls: "x", attr: { role: "button", "aria-label": "Sembunyikan" } }); icon(s, "x", 14); s.onclick = (e) => { e.stopPropagation(); T = []; PIL?.remove(); PIL = null; };
	const iv = window.setInterval(() => { if (!b.isConnected || PIL !== b) { window.clearInterval(iv); return; } if (h.page === x.hal) { window.clearInterval(iv); tampil(h); } }, 500); saatLepas(b, () => window.clearInterval(iv));
}
/** Pasang tombol kembali. `ke` dijalankan saat ditekan; tombol hilang sendiri ketika halaman asalnya dibuka lagi. */
export function pasangBalik(h: HubView, teks: string, hal: Page, ke: () => void) { const i = T.findIndex((x) => x.hal === hal); if (i >= 0) T = T.slice(0, i); T.push({ t: teks, hal, ke }); if (T.length > 4) T.shift(); window.setTimeout(() => tampil(h), 0); }
/** Buang jalan pulang yang menuju halaman ini karena halamannya sudah terbuka; jalan pulang ke halaman lain tetap ada. */
export function lepasBalik(hal?: Page) { if (!hal) T = []; else { const i = T.findIndex((x) => x.hal === hal); if (i >= 0) T = T.slice(0, i); } if (!T.length) { PIL?.remove(); PIL = null; } }
export const namaDz = (id: string): string => diseaseById(id)?.name ?? "";
export const keDz = (h: HubView, id: string, tab?: string) => openDisease(h, id, tab);
export const kePf = (h: HubView, id: string) => void import("../med-pfui").then((m) => m.openPfMat(h, id));
export const namaPf = async (id: string): Promise<string> => { const { PFM } = await import("../med-pf-skdi"); return (PFM.find((x) => x.id === id)?.name ?? id).replace(/\s*\(.*\)\s*$/, "").split(":")[0]; };
export const keAnat = (h: HubView, nama: string) => void import("../med-anat").then((m) => m.openAnatCari(h, nama));
export const keProc = (h: HubView, id: string) => void import("../f-proc").then((m) => m.openProc(h, id));
/** Kembali ke materi asal. Bila halaman sebelumnya memang materi itu, pakai riwayat supaya posisi gulirnya pulih. */
export function keAsal(h: HubView, a: AsalRL) { const t = h.tabs?.cur?.back, x = t?.[t.length - 1] as { page?: Page; st?: { open?: string } } | undefined; if (x?.page === a.p && (!a.dz || x.st?.open === a.dz)) { h.back(); return; } if (a.dz) keDz(h, a.dz, a.tab); else h.navigate(a.p); }
/** Bagian keadaan halaman yang perlu tetap di tempatnya saat tinggi layar berubah: mengisi sisa tinggi panel di bawah kepala halaman. Pada HP yang direbahkan, bilah atas disembunyikan selama sesi supaya citra dan tombol kunci muat. */
export function isiTinggi(h: HubView, el: HTMLElement, min = 420, /** ruang untuk bilah bawah HP bila tetap tampil */ bawah = 8) { let raf = 0; const f = () => { raf = 0; if (!el.isConnected) return; const pendek = h.contentEl.clientHeight < 500; h.contentEl.toggleClass("mp-pendek12", pendek); const m = h.mainEl, r = el.getBoundingClientRect(), q = m.getBoundingClientRect(), hp = !!el.closest(".mp-narrow"), sisa = q.height - (r.top - q.top + m.scrollTop) - (hp ? bawah : 18); el.style.setProperty("--rl-t", `${Math.max(pendek ? 210 : min, Math.round(sisa))}px`); }; const minta = () => { if (!raf) raf = requestAnimationFrame(f); }; const ro = new ResizeObserver(minta); ro.observe(h.mainEl); saatLepas(el, () => { ro.disconnect(); cancelAnimationFrame(raf); }); minta(); }
