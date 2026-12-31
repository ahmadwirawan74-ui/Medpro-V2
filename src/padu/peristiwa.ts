/**
 * MedPro 10.1 — peristiwa bersama antarmodul. Bertipe, tanpa pustaka, dan setiap pendengar selalu punya pelepas.
 * Peristiwa klinis wajib membawa pasiennya, supaya bagian yang sedang memperlihatkan pasien lain tidak ikut berubah.
 */
import { saatLepas } from "../ui/lepas";
export interface Peristiwa {
	"patient:changed": { pid: string; vid: string; dari: string };
	"encounter:changed": { pid: string; vid: string };
	"observation:recorded": { pid: string; vid: string; k: string; id: string };
	"observation:corrected": { pid: string; vid: string; k: string; id: string; lama: string };
	"prescription:updated": { pid: string; vid: string; id: string };
	"document:saved": { pid: string; vid: string; id: string; st: "draf" | "final" };
	"laboratory:updated": { pid: string; vid: string; id: string };
	"task:completed": { pid: string; id: string };
	"shift:started": { id: string };
	"workout:completed": { id: string };
	"learning:updated": { modul: string };
	"preferences:changed": { k: string };
}
export type NamaP = keyof Peristiwa; type Dengar = (v: never) => void;
const L = new Map<NamaP, Set<Dengar>>();
/** Pendengar yang gagal tidak menghentikan yang lain dan tidak menggagalkan penyimpanan yang memicunya. */
export function siar<K extends NamaP>(k: K, v: Peristiwa[K]): void { for (const f of [...(L.get(k) ?? [])]) { try { (f as (x: Peristiwa[K]) => void)(v); } catch (e) { console.error(`MedPro: pendengar ${k}`, e); } } }
export function dengar<K extends NamaP>(k: K, f: (v: Peristiwa[K]) => void): () => void { let S = L.get(k); if (!S) L.set(k, (S = new Set())); S.add(f as Dengar); return () => { S!.delete(f as Dengar); }; }
/** Mendengar selama elemen masih terpasang; dilepas sendiri saat halamannya diganti. */
export function dengarDi<K extends NamaP>(el: HTMLElement, K_: K | K[], f: (v: Peristiwa[K], k: K) => void): void { const off = (Array.isArray(K_) ? K_ : [K_]).map((k) => dengar(k, (v) => { if (el.isConnected) f(v, k); })); saatLepas(el, () => { for (const x of off) x(); }); }
/** Jumlah pendengar yang masih terpasang, untuk pemeriksaan kebocoran. */
export const jumlahDengar = () => [...L.values()].reduce((a, s) => a + s.size, 0);
/** Dipanggil saat plugin dimatikan. */
export const diamkanSemua = () => L.clear();
