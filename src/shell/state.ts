/**
 * MedPro 8 — keadaan halaman per tab & riwayat.
 * Modul yang punya "isi terbuka" (penyakit, obat, pemeriksaan fisik, …) mendaftarkan cara membaca & memasang keadaannya,
 * sehingga dua tab bisa membuka materi berbeda dan tombol kembali/maju mengembalikan materi yang tepat.
 */
import type { HubView, Page } from "../hub-view";

export interface PageState { get: () => unknown; set: (s: unknown) => void; title?: (hub: HubView) => string | undefined }
const REG = new Map<Page, PageState>();
export function pageState(pages: Page | Page[], s: PageState) { for (const p of Array.isArray(pages) ? pages : [pages]) REG.set(p, s); }
export const readState = (pg: Page): unknown => { try { return REG.get(pg)?.get(); } catch { return undefined; } };
export const writeState = (pg: Page, s: unknown) => { if (s === undefined) return; try { REG.get(pg)?.set(s); } catch (e) { console.error("MedPro: keadaan halaman", pg, e); } };
export const titleOf = (hub: HubView, pg: Page): string | undefined => { try { return REG.get(pg)?.title?.(hub); } catch { return undefined; } };
