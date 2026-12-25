/**
 * MedPro 9 — aset 2D anatomi: peta tubuh, lapisan organ & rangka, tulang + sinar-X sintetis, dan volume berlabel.
 * Dibuat dari model 3D MedPro sendiri (Z-Anatomy/BodyParts3D, CC BY-SA 4.0) dengan skrip tools/atlas2d. Baru didekode saat dipakai.
 */
import { strFromU8, unzlibSync } from "fflate";
import { adaAset, aset } from "../paket-dasar";

export interface Butir { w: number; h: number; /** lebar bidang gambar (mm) untuk tulang */ mm?: number; /** siluet */ s?: string; /** zona → jalur SVG dalam koordinat lebar 400 */ z?: Record<string, string>; n?: [number, number, number]; d?: number; o?: [number, number, number]; u: [number, number]; x?: [number, number] }
let B: Uint8Array | null = null, K: Record<string, Butir> = {}, awal = 0; const URI = new Map<string, string>();
function buka() {
	if (B) return; const b = aset("atlas2d");
	if (strFromU8(b.subarray(0, 4)) !== "A2D1") throw new Error("Aset atlas 2D rusak"); const n = b[4] | (b[5] << 8) | (b[6] << 16) | (b[7] << 24); K = JSON.parse(strFromU8(unzlibSync(b.subarray(8, 8 + n)))) as Record<string, Butir>; awal = 8 + n; B = b;
}
/** Dipanggil di awal halaman yang memuat gambarnya belakangan, supaya kartu tunggu tampil bila paketnya belum ada. */
export const pastikanAset = () => buka();
export const butir = (id: string): Butir => { buka(); const x = K[id]; if (!x) throw new Error(`Aset ${id} tidak ada`); return x; };
export const adaButir = (id: string) => { buka(); return !!K[id]; };
/** Data URI gambar (webp). `sinar` = versi sinar-X sintetis. Data URI dipakai supaya gambar ikut terbawa saat SVG diekspor. */
export function gambar(id: string, sinar = false): string {
	const k = id + (sinar ? "#x" : ""), c = URI.get(k); if (c) return c; const b = butir(id), [o, n] = sinar && b.x ? b.x : b.u, u = B!.subarray(awal + o, awal + o + n); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
	const r = "data:image/webp;base64," + btoa(s); URI.set(k, r); return r;
}
export interface Volume { v: Uint8Array; nx: number; ny: number; nz: number; /** mm per voksel */ d: number; /** titik asal dunia (mm): x kiri pasien +, y atas +, z depan + */ o: [number, number, number] }
const VOL = new Map<string, Volume>();
/** Volume label (uint8), urutan x tercepat lalu y (bawah→atas) lalu z (belakang→depan). */
export function volume(id: "vol-badan" | "vol-kepala"): Volume { const c = VOL.get(id); if (c) return c; const b = butir(id), [o, n] = b.u, [nx, ny, nz] = b.n!; const r = { v: unzlibSync(B!.subarray(awal + o, awal + o + n), { out: new Uint8Array(nx * ny * nz) }), nx, ny, nz, d: b.d!, o: b.o! }; VOL.set(id, r); return r; }
/** Lepas volume dari memori (dipanggil saat halaman penampil ditutup). */
export const lepasVolume = () => VOL.clear();
export const ukuranAset = () => (adaAset("atlas2d") ? aset("atlas2d").length : 0);
