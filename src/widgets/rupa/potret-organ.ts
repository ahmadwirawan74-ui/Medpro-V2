/**
 * Potret organ: gambar diam yang dibuat dari model 3D di atlas (tools/potret-organ), lengkap dengan letak labelnya.
 * Kartu Living Anatomy menampilkannya lebih dulu; model 3D baru disusun setelah diminta.
 */
import { strFromU8 } from "fflate"; import type MedProPlugin from "../../main"; import { aset } from "../../paket-dasar";
/** Nama di atlas, nama pendek, nama lengkap, lalu letak dari tengah gambar dalam satuan sisi acuan (sisi kartu yang lebih pendek). */
export type LabelP = [string, string, string, number, number]; export interface PotretO { url: string; l: LabelP[] }
/** Lebar dan tinggi gambar dalam satuan yang sama. */
export const LEBAR_P = 2, TINGGI_P = 1.25;
let D: Record<string, [number, number, LabelP[]]> | null = null, awal = 0; const URL0 = new Map<string, string>();
export function potretOrgan(p: MedProPlugin, id: string): PotretO | null {
	const b = aset("organ"); if (!D) { const n = (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0; D = JSON.parse(strFromU8(b.subarray(4, 4 + n))) as typeof D; awal = 4 + n; } const q = D![id]; if (!q) return null;
	let u = URL0.get(id); if (!u) { if (!URL0.size) p.register(() => { for (const x of URL0.values()) URL.revokeObjectURL(x); URL0.clear(); }); u = URL.createObjectURL(new Blob([b.slice(awal + q[0], awal + q[0] + q[1])], { type: "image/webp" })); URL0.set(id, u); } return { url: u, l: q[2] };
}
