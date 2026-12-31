/**
 * MedPro 12 — memindahkan data dari fitur radiologi dan instrumen lama. Aman dijalankan berulang: tiap langkah ditandai di `mig`,
 * sumbernya tidak pernah dihapus, dan yang sudah ada di tempat baru tidak digandakan.
 */
import { gudang, type HubView } from "./dasar";
import { gRL, simpanRL } from "./inti";
import { alat } from "../il/katalog";
export interface LamaRL { /** halaman Radiologi interaktif sebelum 12.0: sembilan kasus skematis */ radio?: { n: number; score: number } }
export const lamaRL = (h: HubView): LamaRL => (gRL(h).milik.lama ?? {}) as LamaRL;
export function migrasiRL(h: HubView): { bintang: number; skor: boolean; baru: boolean } {
	const G = gRL(h), x = (h.plugin.data.med as unknown as { x?: Record<string, unknown> }).x ?? {}, H = { bintang: 0, skor: false, baru: false };
	/* 1. bintang pada Atlas instrumen lama; alat yang belum ada di katalog dibiarkan di tempat asalnya */
	if (!G.mig.bintang12) { const L = gudang<{ fav: string[] }>(h, "pref", "alat", () => ({ fav: [] })).fav ?? []; for (const id of [...L].reverse()) if (alat(id) && !G.fav.includes(`alat:${id}`)) { G.fav.unshift(`alat:${id}`); H.bintang++; } G.mig.bintang12 = Date.now(); H.baru = true; }
	/* 2. skor kasus skematis: disimpan sebagai riwayat, tidak dicampur dengan hasil membaca citra */
	if (!G.mig.radio12) { const r = x.radio as { n?: number; score?: number } | undefined; if (r?.n) { G.milik.lama = { ...(G.milik.lama as object | undefined), radio: { n: r.n, score: r.score ?? 0 } } satisfies LamaRL; H.skor = true; } G.mig.radio12 = Date.now(); H.baru = true; }
	/* 3. mode tebak pada penampil foto diganti latihan di Radiologi */
	if (!G.mig.pacs12) { const p = (x.f9_belajar as { pacs?: { m?: string } } | undefined)?.pacs; if (p?.m === "tebak") p.m = "belajar"; G.mig.pacs12 = Date.now(); H.baru = true; }
	if (H.baru) simpanRL(h); return H;
}
