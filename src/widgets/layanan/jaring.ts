/** Satu pintu untuk data daring Beranda: digabung bila diminta bersamaan, dibatasi selangnya, disimpan di perangkat, dan selalu membawa umur serta sumbernya. */
import { requestUrl } from "obsidian";
import type { HubView } from "../../hub-view";
export interface Simpan<T> { t: number; d: T; /** kunci permintaan (mis. lokasi) supaya data tempat lain tidak tertukar */ k: string }
export interface Hasil<T> { d: T | null; t: number; /** luring atau gagal, memakai simpanan */ luring: boolean; galat: string; lama: boolean }
interface Lokal { loadLocalStorage(k: string): unknown; saveLocalStorage(k: string, v: unknown): void }
const JALAN = new Map<string, Promise<unknown>>(), MEMO = new Map<string, Simpan<unknown>>(), TUNDA = new Map<string, { t: number; n: number; g: string }>(); export const HITUNG = { minta: 0, gabung: 0, simpanan: 0 };
const lok = (h: HubView) => h.app as unknown as Lokal;
export const bacaS = <T>(h: HubView, id: string): Simpan<T> | null => { const m = MEMO.get(id); if (m) return m as Simpan<T>; try { const v = lok(h).loadLocalStorage("mp10-" + id) as Simpan<T> | null; if (v && typeof v === "object" && v.t && v.d) { MEMO.set(id, v); return v; } } catch { /* simpanan rusak diabaikan */ } return null; };
export function tulisS<T>(h: HubView, id: string, v: Simpan<T>) { MEMO.set(id, v); try { lok(h).saveLocalStorage("mp10-" + id, v); } catch { /* penyimpanan penuh: cukup di memori */ } }
export function buangS(h: HubView, id: string) { MEMO.delete(id); try { lok(h).saveLocalStorage("mp10-" + id, null); } catch { /* */ } }
export const terhubung = () => typeof navigator === "undefined" || navigator.onLine !== false;
export class Galat10 extends Error { constructor(m: string, public jenis: "luring" | "layanan" | "bentuk" | "batas") { super(m); } }
async function minta(url: string, batas = 15e3): Promise<{ text: string; json: () => unknown }> {
	HITUNG.minta++; let w = 0; try { const r = await Promise.race([requestUrl({ url, throw: false } as never), new Promise<never>((_, x) => { w = window.setTimeout(() => x(new Galat10("Layanan terlalu lama menjawab", "batas")), batas); })]) as { status: number; text: string }; if (r.status === 429) throw new Galat10("Layanan meminta jeda karena terlalu sering diminta", "layanan"); if (r.status >= 400) throw new Galat10(`Layanan sedang bermasalah (kode ${r.status})`, "layanan"); return { text: r.text, json: () => { try { return JSON.parse(r.text); } catch { throw new Galat10("Jawaban layanan tidak dapat dibaca", "bentuk"); } } }; }
	catch (e) { if (e instanceof Galat10) throw e; throw new Galat10(terhubung() ? "Tidak dapat menghubungi layanan" : "Perangkat sedang luring", "luring"); } finally { window.clearTimeout(w); }
}
/** Ambil data dengan simpanan. `umur` = menit sebelum boleh diminta lagi; `usang` = menit sebelum dianggap lama. */
export async function ambil<T>(h: HubView, id: string, kunci: string, url: string, urai: (r: { text: string; json: () => unknown }) => T, o: { umur: number; usang?: number; paksa?: boolean; batas?: number }): Promise<Hasil<T>> {
	const S = bacaS<T>(h, id), s = S && S.k === kunci ? S : null, umur = s ? (Date.now() - s.t) / 6e4 : Infinity, us = o.usang ?? o.umur * 6, dari = (galat: string, luring: boolean): Hasil<T> => ({ d: s?.d ?? null, t: s?.t ?? 0, luring, galat, lama: umur > us });
	if (s && umur < (o.paksa ? 1 : o.umur)) { HITUNG.simpanan++; return dari("", false); } const td = TUNDA.get(id + kunci); if (td && !o.paksa && Date.now() < td.t) return dari(td.g, true); if (!terhubung()) return dari("Perangkat sedang luring", true);
	const jk = id + "|" + kunci, ada = JALAN.get(jk) as Promise<Hasil<T>> | undefined; if (ada) { HITUNG.gabung++; return ada; }
	const j = (async (): Promise<Hasil<T>> => { try { const d = urai(await minta(url, o.batas)); const t = Date.now(); tulisS(h, id, { t, d, k: kunci }); TUNDA.delete(id + kunci); return { d, t, luring: false, galat: "", lama: false }; } catch (e) { const n = (TUNDA.get(id + kunci)?.n ?? 0) + 1, g = e instanceof Galat10 ? e : new Galat10(e instanceof TypeError ? "Bentuk data layanan berubah" : String((e as Error)?.message ?? e).slice(0, 90), "bentuk"); TUNDA.set(id + kunci, { n, t: Date.now() + Math.min(30, 2 ** n) * 6e4, g: g.message }); return dari(g.message, true); } })().finally(() => JALAN.delete(jk)); JALAN.set(jk, j); return j;
}
/** Umur data dalam kata. */
export const umurT = (t: number, k = Date.now()) => { const m = Math.max(0, Math.round((k - t) / 6e4)); return m < 1 ? "baru saja" : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };
