/**
 * MedPro 5.10 — data epidemiologi resmi Kemenkes yang dibundel untuk GeoHealth.
 *
 * Sumber: Profil Kesehatan Indonesia 2025 (Kementerian Kesehatan RI, terbit 1 September 2026), tabel lampiran per
 * provinsi. Tabel diekstrak dari PDF resmi lalu diperiksa (jumlah 38 provinsi = baris "Indonesia", rasio dihitung ulang)
 * — rinciannya di assets/geo/SUMBER-DATA-KEMENKES.md; pembangun: scripts/geo/kemenkes_build.py.
 * Data ini tidak disimpan di data.json (dibaca dari main.js saat peta dibuka) dan tidak bisa dihapus — hanya disembunyikan.
 *
 * 5.12: ditambah Laporan Tematik Survei Kesehatan Indonesia (SKI) 2023 — stunting, hipertensi, diabetes, depresi,
 * kesehatan gigi & mulut, antimikroba tanpa resep, jaminan kesehatan (assets/geo/ski2023.json; pembangun
 * scripts/geo/ski2023_build.py; rincian di assets/geo/SUMBER-DATA-SKI2023.md). Tiap topik membawa sumbernya sendiri.
 */
import KZ from "../../assets/geo/kemenkes.json?gzb64";
import SZ from "../../assets/geo/ski2023.json?gzb64";
import { gunzipText } from "./lib";
import type { GeoDataset } from "./types";

export interface KmkTopic { ic: string; dz: string[]; bag: string[]; nat: [string, string][]; desc: string; src?: string; url?: string }
export interface KmkSrc { name: string; url: string; published: string; page: string }
export interface KmkNat extends KmkTopic { src: string; url: string }
interface KmkFile { v: number; src: KmkSrc; order: string[]; topics: Record<string, KmkTopic>; nat: Record<string, KmkNat>; ds: GeoDataset[]; srcs: KmkSrc[] }

let K: KmkFile | null = null;
export function kmk(): KmkFile {
	if (K) return K;
	const f = JSON.parse(gunzipText(KZ)) as KmkFile;
	f.srcs = [f.src];
	try {
		// SKI 2023: digabung sebagai sumber kedua (topik, urutan & dataset) — sumber per topik disimpan di topik
		const s = JSON.parse(gunzipText(SZ)) as KmkFile;
		for (const t of s.order) if (!f.order.includes(t)) f.order.push(t);
		for (const [t, m] of Object.entries(s.topics)) if (!f.topics[t]) f.topics[t] = m;
		const ids = new Set(f.ds.map((d) => d.id));
		for (const d of s.ds) if (!ids.has(d.id)) f.ds.push(d);
		f.srcs.push(s.src);
	} catch (e) { console.warn("MedPro GeoHealth: data SKI 2023 gagal dimuat", e); }
	for (const [, m] of Object.entries(f.topics)) { m.src ??= f.src.name; m.url ??= f.src.url; }
	for (const d of f.ds) { d.builtin = true; d.added = 0; }
	return (K = f);
}
/** Sumber utama (Profil Kesehatan) — untuk label singkat. Semua sumber: {@link kmkSources}. */
export const kmkSource = () => kmk().src;
export const kmkSources = (): KmkSrc[] => kmk().srcs;
/** Nama singkat sumber, mis. "Profil Kesehatan Indonesia 2025" / "SKI 2023". */
export const srcShort = (name: string) => (/Survei Kesehatan Indonesia/.test(name) ? "SKI 2023" : name.split(",")[0]);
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
