/**
 * MedPro 10.1 — favorit dan koleksi universal. Favorit tetap disimpan di laci asalnya (halaman, penyakit, obat, kalkulator, alat periksa),
 * jadi bintang yang sudah ada tidak berpindah dan versi lama masih membacanya. Yang belum punya laci memakai `koleksi.fav`.
 * Acuan ditulis `jenis:id`, misalnya `dz:pneumonia` atau `kalk:ginjal`.
 */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { store, uid } from "../kit";
import { med } from "../medis";
import { gudang } from "../f9/dasar";
import { gRL, ubahFavRL } from "../rl/inti";
/** "alat" = alat periksa HP (kamera, sensor); "medis" = alat pada Instrument Lab; "citra" = temuan radiologi. */
export type JenisRef = "hal" | "dz" | "obat" | "kalk" | "alat" | "medis" | "citra" | "fitur" | "pf" | "kartu"; export type Ref = `${JenisRef}:${string}`;
export interface Koleksi { id: string; t: string; c: string; isi: Ref[]; ub: number }
interface Laci { fav: Ref[]; K: Koleksi[] }
/** Bintang alat medis dan temuan radiologi disimpan di laci belajarnya sendiri, supaya bintang di Meja Kerja dan di Favorit selalu sama. */
const AWAL_RL: Partial<Record<JenisRef, string>> = { medis: "alat:", citra: "rad:" };
const laci = (hub: HubView): Laci => store<Laci>(hub, "koleksi", () => ({ fav: [], K: [] }));
const kalk = (hub: HubView) => store<{ fav: string[]; rec: string[]; unit: Record<string, string> }>(hub, "kalk8", () => ({ fav: ["ginjal", "imt", "tetes", "gcs"], rec: [], unit: {} }));
const alat = (hub: HubView) => gudang<{ fav?: string[] }>(hub, "klinis", "alatperiksa", () => ({ H: [], fav: [], akhir: [], prof: {}, opsi: {}, tampil: "kisi", paket: [], sesi: null, draf: null, his: {} }) as { fav: string[] });
export const pecah = (r: Ref): [JenisRef, string] => { const i = r.indexOf(":"); return [r.slice(0, i) as JenisRef, r.slice(i + 1)]; };
const sumber = (hub: HubView, j: JenisRef): string[] => { switch (j) { case "hal": return hub.navData.favPages; case "dz": return (med(hub.plugin).disFav ??= []); case "obat": return med(hub.plugin).fav; case "kalk": return kalk(hub).fav; case "alat": return (alat(hub).fav ??= []); case "medis": case "citra": { const a = AWAL_RL[j]!; return gRL(hub).fav.filter((r) => r.startsWith(a)).map((r) => r.slice(a.length)); } default: return laci(hub).fav.filter((r) => pecah(r)[0] === j).map((r) => pecah(r)[1]); } };
export const adalahFav = (hub: HubView, r: Ref): boolean => { const [j, id] = pecah(r); return sumber(hub, j).includes(id); };
/** Pasang atau lepas bintang di laci asalnya. Hasilnya keadaan yang baru. */
export function ubahFav(hub: HubView, r: Ref): boolean {
	const [j, id] = pecah(r), on = !adalahFav(hub, r), m = med(hub.plugin), ganti = (L: string[]) => (on ? [...L, id] : L.filter((x) => x !== id));
	if (j === "hal") { hub.toggleFav(id as Page); return on; }
	if (j === "dz") m.disFav = ganti(m.disFav ?? []); else if (j === "obat") m.fav = ganti(m.fav); else if (j === "kalk") kalk(hub).fav = ganti(kalk(hub).fav); else if (j === "alat") alat(hub).fav = ganti(alat(hub).fav ?? []); else if (AWAL_RL[j]) ubahFavRL(hub, AWAL_RL[j]! + id); else laci(hub).fav = on ? [...laci(hub).fav, r] : laci(hub).fav.filter((x) => x !== r);
	hub.plugin.requestSave(); return on;
}
export const semuaFav = (hub: HubView): Ref[] => (["hal", "dz", "obat", "kalk", "alat", "medis", "citra", "fitur", "pf", "kartu"] as JenisRef[]).flatMap((j) => sumber(hub, j).filter((id) => j !== "hal" || PAGES[id as Page]).map((id): Ref => `${j}:${id}`));
/* ---------- koleksi bernama ---------- */
export const semuaKoleksi = (hub: HubView): Koleksi[] => laci(hub).K;
export function koleksiBaru(hub: HubView, t: string, c = "#2563eb"): Koleksi { const k: Koleksi = { id: uid(), t: t.trim() || "Koleksi baru", c, isi: [], ub: Date.now() }; laci(hub).K.push(k); hub.plugin.requestSave(); return k; }
export function isiKoleksi(hub: HubView, id: string, r: Ref, on: boolean) { const k = laci(hub).K.find((x) => x.id === id); if (!k) return; k.isi = on ? [...new Set([...k.isi, r])] : k.isi.filter((x) => x !== r); k.ub = Date.now(); hub.plugin.requestSave(); }
export function namaiKoleksi(hub: HubView, id: string, t: string) { const k = laci(hub).K.find((x) => x.id === id); if (k && t.trim()) { k.t = t.trim(); k.ub = Date.now(); hub.plugin.requestSave(); } }
/** Mengembalikan fungsi urung, karena menghapus koleksi tidak menghapus isinya tetapi susunannya hilang. */
export function hapusKoleksi(hub: HubView, id: string): () => void { const L = laci(hub), i = L.K.findIndex((x) => x.id === id); if (i < 0) return () => undefined; const [k] = L.K.splice(i, 1); hub.plugin.requestSave(); return () => { L.K.splice(Math.min(i, L.K.length), 0, k); hub.plugin.requestSave(); }; }
