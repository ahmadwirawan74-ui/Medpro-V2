/**
 * MedPro 8 — keadaan halaman per tab & riwayat.
 * Modul yang punya "isi terbuka" (penyakit, obat, pemeriksaan fisik, …) mendaftarkan cara membaca & memasang keadaannya,
 * sehingga dua tab bisa membuka materi berbeda dan tombol kembali/maju mengembalikan materi yang tepat.
 */
import type { HubView, Page } from "../hub-view";

export interface PageState { get: () => unknown; set: (s: unknown) => void; title?: (hub: HubView) => string | undefined }
const REG = new Map<Page, PageState>();
/** Keadaan untuk halaman yang modulnya belum dimuat (tab yang dipulihkan). Dipasang oleh pasangTunda sesudah modulnya selesai dimuat. */
const TUNGGU = new Map<Page, unknown>();
export function pageState(pages: Page | Page[], s: PageState) { for (const p of Array.isArray(pages) ? pages : [pages]) REG.set(p, s); }
export const readState = (pg: Page): unknown => { try { return TUNGGU.has(pg) ? TUNGGU.get(pg) : REG.get(pg)?.get(); } catch { return undefined; } };
export const writeState = (pg: Page, s: unknown) => { if (s === undefined) return; const r = REG.get(pg); if (!r) { TUNGGU.set(pg, s); return; } TUNGGU.delete(pg); try { r.set(s); } catch (e) { console.error("MedPro: keadaan halaman", pg, e); } };
/** Hasilnya true bila ada keadaan yang baru dipasang, jadi halamannya perlu digambar sekali lagi. */
export function pasangTunda(pg: Page): boolean { if (!TUNGGU.has(pg) || !REG.has(pg)) return false; const s = TUNGGU.get(pg); TUNGGU.delete(pg); if (s === null) return false; writeState(pg, s); return true; }
export const titleOf = (hub: HubView, pg: Page): string | undefined => { try { return REG.get(pg)?.title?.(hub); } catch { return undefined; } };
