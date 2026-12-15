/**
 * MedPro 5.10 — data epidemiologi resmi Kemenkes yang dibundel untuk GeoHealth.
 *
 * Sumber: Profil Kesehatan Indonesia 2025 (Kementerian Kesehatan RI, terbit 1 September 2026), tabel lampiran per
 * provinsi. Tabel diekstrak dari PDF resmi lalu diperiksa (jumlah 38 provinsi = baris "Indonesia", rasio dihitung ulang)
 * — rinciannya di assets/geo/SUMBER-DATA-KEMENKES.md; pembangun: scripts/geo/kemenkes_build.py.
 * Data ini tidak disimpan di data.json (dibaca dari main.js saat peta dibuka) dan tidak bisa dihapus — hanya disembunyikan.
 */
import KZ from "../../assets/geo/kemenkes.json?gzb64";
import { gunzipText } from "./lib";
import type { GeoDataset } from "./types";

export interface KmkTopic { ic: string; dz: string[]; bag: string[]; nat: [string, string][]; desc: string }
export interface KmkNat extends KmkTopic { src: string; url: string }
interface KmkFile { v: number; src: { name: string; url: string; published: string; page: string }; order: string[]; topics: Record<string, KmkTopic>; nat: Record<string, KmkNat>; ds: GeoDataset[] }

let K: KmkFile | null = null;
export function kmk(): KmkFile {
	if (K) return K;
	const f = JSON.parse(gunzipText(KZ)) as KmkFile;
	for (const d of f.ds) { d.builtin = true; d.added = 0; }
	return (K = f);
}
export const kmkSource = () => kmk().src;
export const kmkDatasets = (): GeoDataset[] => kmk().ds;
export const kmkOrder = (): string[] => kmk().order;
export const kmkTopic = (t: string): KmkTopic | undefined => kmk().topics[t];
/** Topik yang hanya punya angka nasional (belum ada tabel per provinsi yang bisa diverifikasi). */
export const kmkNational = (): [string, KmkNat][] => Object.entries(kmk().nat);
/** Topik peta yang berkaitan dengan satu penyakit MedPro (id penyakit). */
export function topicsForDisease(id: string): string[] {
	const out: string[] = [];
	for (const [t, m] of Object.entries(kmk().topics)) if (m.dz.includes(id)) out.push(t);
	for (const [t, m] of Object.entries(kmk().nat)) if (m.dz.includes(id)) out.push(t);
	return out;
}
/** Topik peta yang relevan untuk satu bagian klinis (stase). */
export function topicsForBagian(id: string): string[] {
	return Object.entries(kmk().topics).filter(([, m]) => m.bag.includes(id)).map(([t]) => t);
}
