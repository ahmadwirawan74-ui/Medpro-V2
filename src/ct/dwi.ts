/**
 * Halaman 5.13 yang kini punya alat lanjutan: Auskultasi, Luka kronis, dan Transfusi.
 * Halaman aslinya selalu dibuka lebih dulu; alat lanjutannya satu ketukan dari sana (dan langsung dari menu Alat klinis).
 */
import type { HubView, Page } from "../hub-view";
import { dsBtn } from "../ui/ds";

const DUA = new Set<Page>(["mauskultasi", "mluka", "mtransfusi"]), ALAT = new Set<Page>();
let lanjut: Page | null = null;
/** Alat lanjutan sedang dibuka untuk halaman ini? */
export const alatOn = (p: Page) => ALAT.has(p);
/** Dipakai riwayat halaman (kembali/maju) untuk memulihkan pilihan. */
export const setAlat = (p: Page, on: boolean) => { if (on) ALAT.add(p); else ALAT.delete(p); };
/** Dipanggil hub tiap navigasi: tanpa permintaan khusus, halaman asli yang tampil. */
export function dwiMasuk(p: Page) { if (DUA.has(p)) setAlat(p, lanjut === p); lanjut = null; }
export function bukaAlat(hub: HubView, p: Page) {
	if (!DUA.has(p)) { hub.navigate(p); return; }
	if (hub.page === p && !alatOn(p)) { hub.pushHist(); setAlat(p, true); hub.scrollTopNext = true; hub.renderPage(); return; }
	lanjut = p; hub.navigate(p);
}
/** Tombol di halaman asli menuju alat lanjutannya. */
export const tombolAlat = (hub: HubView, h: HTMLElement, p: Page, label: string, icon: string) => dsBtn(h, label, { icon, variant: "soft", on: () => bukaAlat(hub, p) });
/** Tombol kembali dari alat lanjutan ke halaman aslinya. */
export const tombolAsli = (hub: HubView, h: HTMLElement, p: Page, label: string) => dsBtn(h, label, { icon: "arrow-left", variant: "ghost", on: () => { if (p === "mtransfusi") { hub.navigate(p); return; } hub.pushHist(); setAlat(p, false); hub.scrollTopNext = true; hub.renderPage(); } });
