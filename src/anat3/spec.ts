/**
 * MedPro 5.6 — penunjuk struktur lintas-model. Satu "spec" menyebut organ/struktur dengan pola nama grup dan/atau
 * nama dasar Inggris sehingga sama-sama bekerja pada model laki-laki (Z-Anatomy) dan perempuan (HRA).
 */
import { AObj, groups, isFemale, objects, objsUnder, sysGeo } from "../anat3d-store";
import type { Atlas3D } from "../anat3d-viewer";

export interface Spec { g?: RegExp; b?: RegExp; sys?: string[]; side?: "l" | "r" }

const strip = (n: string) => n.replace(/ \((kiri|kanan)\)$/, "");
/** Objek yang cocok dengan spec pada model aktif (tanpa duplikat, urut indeks). */
export function resolve(spec: Spec | Spec[]): AObj[] {
	const O = objects(); const out = new Set<number>();
	for (const sp of Array.isArray(spec) ? spec : [spec]) {
		const ok = (o: AObj) => !sp.side || !o.side || o.side === sp.side;
		if (sp.g) groups().forEach((g, gi) => { if (sp.g!.test(strip(g.name))) for (const i of objsUnder(gi)) if (ok(O[i])) out.add(i); });
		if (sp.b) for (const o of O) if (sp.b.test(o.base) && (!sp.sys || sp.sys.includes(o.sys)) && ok(o)) out.add(o.i);
	}
	return [...out].sort((a, b) => a - b).map((i) => O[i]);
}
export const model = (): "m" | "f" => (isFemale() ? "f" : "m");
export const sysOf = (os: AObj[]) => [...new Set(os.map((o) => o.sys))];

/** Titik permukaan objek yang menghadap keluar dari pusat `C` (untuk hotspot). */
export function outerPoint(o: AObj, C: [number, number, number], cam: [number, number, number]): [number, number, number] {
	const g = sysGeo(o.sys); const p = g.pos;
	let dx = o.c[0] - C[0], dy = o.c[1] - C[1], dz = o.c[2] - C[2];
	let L = Math.hypot(dx, dy, dz);
	if (L < 0.004) { dx = cam[0] - o.c[0]; dy = cam[1] - o.c[1]; dz = cam[2] - o.c[2]; L = Math.hypot(dx, dy, dz) || 1; }
	dx /= L; dy /= L; dz /= L;
	let best = -Infinity, bi = o.v0;
	const step = Math.max(1, Math.floor(o.vn / 400));
	for (let v = o.v0; v < o.v0 + o.vn; v += step) {
		const d = (p[v * 3] - o.c[0]) * dx + (p[v * 3 + 1] - o.c[1]) * dy + (p[v * 3 + 2] - o.c[2]) * dz;
		if (d > best) { best = d; bi = v; }
	}
	return [p[bi * 3], p[bi * 3 + 1], p[bi * 3 + 2]];
}
/** Pusat kotak batas kumpulan objek (memperhitungkan urai). */
export function centerOf(v: Atlas3D, os: AObj[]): [number, number, number] {
	const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
	for (const o of os) { const c = v.cOf(o); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], c[a] - o.r * 0.5); mx[a] = Math.max(mx[a], c[a] + o.r * 0.5); } }
	return [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
}
/** Kotak batas (untuk bidang potong yang mengikuti organ). */
export function boundsOf(os: AObj[], pad = 0.01): { min: [number, number, number]; max: [number, number, number] } {
	const mn: [number, number, number] = [Infinity, Infinity, Infinity], mx: [number, number, number] = [-Infinity, -Infinity, -Infinity];
	for (const o of os) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], o.c[a] - o.r); mx[a] = Math.max(mx[a], o.c[a] + o.r); }
	return { min: mn.map((x) => x - pad) as [number, number, number], max: mx.map((x) => x + pad) as [number, number, number] };
}
/** Sorot sekumpulan objek: tampilkan, beri tanda, cahaya tembus, dan fokus kamera. */
export function highlight(v: Atlas3D, os: AObj[], label: string, color = 0x22d3ee, focus = true) {
	if (!os.length) { v.select(null); v.setGlow([]); return; }
	v.show(os.filter((o) => !o.defHidden));
	v.select(os.length === 1 ? os[0] : null, os.length > 1 ? os.map((o) => o.i) : [], label);
	v.setGlow(os, color);
	if (focus) v.focus(os);
}
/** Batas bawaan bidang potong model laki-laki (sama dengan viewer). */
export const MALE_BOUNDS: { min: [number, number, number]; max: [number, number, number] } = { min: [-0.35, 0, -0.15], max: [0.35, 1.72, 0.15] };
