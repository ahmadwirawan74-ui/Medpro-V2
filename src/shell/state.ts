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

/** Saat pemeriksaan mandiri (src/padu/periksa.ts) berjalan, halaman yang dibuka otomatis tidak boleh mengganti pasien aktif. */
export const sedangPeriksa = { v: false };

// ---------------------------------------------------------------- penunjuk pasien (10.1)
type Ikut = (hub: HubView, pid: string) => void;
const IKUT = new Map<string, Ikut>();
/** Modul yang menyimpan pasien atau isian di memori mendaftarkan cara berpindah pasien. Isian pasien lama tidak boleh ikut ke pasien baru. */
export function penunjukPasien(id: string, f: Ikut) { IKUT.set(id, f); }
interface Isian { get: () => unknown; set: (v: unknown) => void }
const ISIAN = new Map<string, Isian>();
/** Formulir di memori yang isinya milik satu pasien (mis. surat yang sedang ditulis). Saat pasien berganti isinya disimpan bersama pasien itu; `set(undefined)` berarti kosongkan. */
export function isianPasien(id: string, s: Isian) { ISIAN.set(id, s); }
/** Keadaan di memori berupa satu objek. Hanya bidang yang disebut yang ikut pasiennya; tab, saringan, dan pilihan tampilan tetap. "*" berarti semua bidang. */
export function isianObjek(id: string, o: object, bidang = "*") {
	const O = o as Record<string, unknown>, B = bidang === "*" ? Object.keys(O) : bidang.split(" "), salin = <T>(v: T): T => (v === undefined || v === null || typeof v !== "object" ? v : structuredClone(v)), awal = new Map(B.map((k) => [k, salin(O[k])])), sama = (a: unknown, b: unknown) => a === b || (typeof a === "number" && typeof b === "number" && Number.isNaN(a) && Number.isNaN(b)) || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));
	isianPasien(id, { get: () => (B.every((k) => sama(O[k], awal.get(k))) ? undefined : Object.fromEntries(B.map((k) => [k, salin(O[k])]))), set: (v) => { const x = (v ?? {}) as Record<string, unknown>; for (const k of B) { const w = awal.get(k); /* NaN menjadi null saat disimpan ke berkas data */ O[k] = k in x ? (x[k] === null && Number.isNaN(w) ? NaN : salin(x[k])) : salin(w); } } });
}
/** Isian ini masih persis nilai awalnya. */
export const masihAwal = (id: string): boolean => { try { return ISIAN.get(id)?.get() === undefined; } catch { return false; } };
export const semuaIsian = (): ReadonlyMap<string, Isian> => ISIAN;
/**
 * Isian di memori yang tidak masuk berkas data: gambar luka bakar, rekaman suara, langkah algoritma. Tiap pasien punya miliknya sendiri sampai Obsidian ditutup.
 * `get` mengembalikan undefined bila masih kosong; `sidik` dipakai bila isinya terlalu besar untuk dibandingkan utuh.
 */
export interface Ingatan { get: () => unknown; set: (v: unknown) => void; sidik?: () => string }
const INGAT = new Map<string, Ingatan>();
export function ingatPasien(id: string, s: Ingatan) { INGAT.set(id, s); }
export const semuaIngatan = (): ReadonlyMap<string, Ingatan> => INGAT;
/** Dipanggil hanya oleh konteks pasien (src/padu/pasien.ts) saat pasien aktif berganti. */
export function selaraskanPid(hub: HubView, pid: string) {
	const ada = (s: unknown): s is { pid: string } => !!s && typeof s === "object" && "pid" in s;
	for (const r of REG.values()) { try { const s = r.get(); if (ada(s) && s.pid !== pid) r.set({ ...s, pid }); } catch (e) { console.error("MedPro: penunjuk pasien", e); } }
	for (const s of TUNGGU.values()) if (ada(s)) s.pid = pid;
	hub.tabs?.gantiPasien(pid);
	for (const [id, f] of IKUT) { try { f(hub, pid); } catch (e) { console.error("MedPro: penunjuk pasien", id, e); } }
}
