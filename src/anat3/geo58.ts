/**
 * MedPro 5.8 — perangkat geometri CPU untuk atlas 3D.
 * Dipakai bersama oleh fitur 5.8: sinar (lintasan jarum, perkusi), irisan bidang (kuis irisan, potongan gaya CT/MRI,
 * USG tiruan, pelvimetri), raster irisan berlabel, siluet organ yang diproyeksikan ke kulit, ukuran objek (PCA),
 * voksel organ, serta kelas jaringan (nilai CT/MRI/USG) dan objek tambahan sederhana (tabung, jarum, penanda).
 * Semua perhitungan memakai geometri asli model (meter, y ke atas, +x = kiri pasien, +z = depan).
 */
import * as THREE from "three";
import { head, objects, palette, systems, sysGeo, type AObj } from "../anat3d-store";

export type V3 = [number, number, number];
export const vsub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vadd = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vmul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const vdot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vcross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vlen = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const vnorm = (a: V3): V3 => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vlerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const vdist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Sistem yang tersedia di model aktif. */
export const sysIds = (): string[] => systems().map((s) => s.id);
const sysById = (id: string) => systems().find((s) => s.id === id);

// ================================================================ jari-jari pembatas per objek (akurat, dari verteks)
const RAD = new Map<string, Float32Array>();
function radii(id: string): Float32Array {
	const s = sysById(id); if (!s) return new Float32Array(0);
	const key = id + ":" + s.nv + ":" + s.objs.length;
	const ex = RAD.get(key); if (ex) return ex;
	const g = sysGeo(id), P = g.pos;
	const R = new Float32Array(s.objs.length);
	s.objs.forEach((o, k) => {
		let m = 0; const cx = o.c[0], cy = o.c[1], cz = o.c[2];
		for (let v = o.v0; v < o.v0 + o.vn; v++) { const dx = P[v * 3] - cx, dy = P[v * 3 + 1] - cy, dz = P[v * 3 + 2] - cz; const d = dx * dx + dy * dy + dz * dz; if (d > m) m = d; }
		R[k] = Math.sqrt(m) + 1e-4;
	});
	RAD.set(key, R);
	return R;
}
/** Jari-jari pembatas sebenarnya (meter). */
export function boundR(o: AObj): number { const s = sysById(o.sys); if (!s) return o.r; const k = s.objs.indexOf(o); return k >= 0 ? radii(o.sys)[k] : o.r; }

// ================================================================ SINAR
export interface RayHit { o: AObj; t: number; p: V3; front: boolean }
/** Semua perpotongan sinar dengan segitiga objek (dua sisi), urut jarak. `front` = sinar masuk dari sisi luar. */
export function rayHits(orig: V3, dir: V3, maxT: number, ids: string[] = sysIds(), filter?: (o: AObj) => boolean): RayHit[] {
	const d = vnorm(dir); const d0 = d[0], d1 = d[1], d2 = d[2]; const o0 = orig[0], o1 = orig[1], o2 = orig[2];
	const out: RayHit[] = [];
	for (const id of ids) {
		const s = sysById(id); if (!s) continue;
		let g: ReturnType<typeof sysGeo>; try { g = sysGeo(id); } catch { continue; }
		const R = radii(id), P = g.pos, I = g.idx;
		for (let k = 0; k < s.objs.length; k++) {
			const o = s.objs[k]; if (filter && !filter(o)) continue;
			const wx = o.c[0] - o0, wy = o.c[1] - o1, wz = o.c[2] - o2; const tca = wx * d0 + wy * d1 + wz * d2; const r = R[k];
			if (tca < -r || tca > maxT + r) continue;
			if (wx * wx + wy * wy + wz * wz - tca * tca > r * r) continue;
			for (let t = o.t0; t < o.t0 + o.tn; t++) {
				const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
				const ax = P[a], ay = P[a + 1], az = P[a + 2];
				const e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[c] - ax, e2y = P[c + 1] - ay, e2z = P[c + 2] - az;
				const px = d1 * e2z - d2 * e2y, py = d2 * e2x - d0 * e2z, pz = d0 * e2y - d1 * e2x;
				const det = e1x * px + e1y * py + e1z * pz; if (det > -1e-14 && det < 1e-14) continue;
				const inv = 1 / det; const tx = o0 - ax, ty = o1 - ay, tz = o2 - az;
				const u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
				const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
				const v = (d0 * qx + d1 * qy + d2 * qz) * inv; if (v < 0 || u + v > 1) continue;
				const tt = (e2x * qx + e2y * qy + e2z * qz) * inv; if (tt <= 0 || tt > maxT) continue;
				out.push({ o, t: tt, p: [o0 + d0 * tt, o1 + d1 * tt, o2 + d2 * tt], front: det > 0 });
			}
		}
	}
	return out.sort((a, b) => a.t - b.t);
}
export interface Span { o: AObj; t0: number; t1: number }
/** Gabungkan perpotongan menjadi rentang di dalam objek (masuk → keluar). Selaput tipis = rentang nol. */
export function spans(hits: RayHit[]): Span[] {
	const by = new Map<number, RayHit[]>();
	for (const h of hits) { let a = by.get(h.o.i); if (!a) { a = []; by.set(h.o.i, a); } a.push(h); }
	const out: Span[] = [];
	for (const hs of by.values()) {
		// buang perpotongan ganda (tepi segitiga bersebelahan)
		const u: RayHit[] = []; for (const h of hs) if (!u.length || h.t - u[u.length - 1].t > 2e-4 || h.front !== u[u.length - 1].front) u.push(h);
		let open: RayHit | null = null;
		for (const h of u) {
			if (h.front) { if (!open) open = h; }
			else if (open) { out.push({ o: h.o, t0: open.t, t1: h.t }); open = null; }
			else out.push({ o: h.o, t0: Math.max(0, h.t - 1e-4), t1: h.t });
		}
		if (open) out.push({ o: open.o, t0: open.t, t1: open.t });
	}
	return out.sort((a, b) => a.t0 - b.t0 || b.t1 - a.t1);
}

// ================================================================ IRISAN BIDANG
export interface Plane { n: V3; d: number } // titik p di bidang: n·p + d = 0
export const planeAt = (n: V3, p: V3): Plane => { const nn = vnorm(n); return { n: nn, d: -vdot(nn, p) }; };
export interface Loop { pts: Float32Array; closed: boolean }
export interface SliceObj { o: AObj; loops: Loop[] }
/** Peta las verteks per objek: verteks kembar (posisi sama, beda indeks karena jahitan normal/UV) → satu indeks. */
const WELD = new WeakMap<AObj, Int32Array>();
function weldOf(o: AObj, P: Float32Array): Int32Array {
	const ex = WELD.get(o); if (ex) return ex;
	const h = head(); const bx = h.bmin[0], by = h.bmin[1], bz = h.bmin[2], sx = 1 / h.scale[0], sy = 1 / h.scale[1], sz = 1 / h.scale[2];
	const m = new Map<number, number>(); const w = new Int32Array(o.vn);
	for (let v = 0; v < o.vn; v++) {
		const q = (o.v0 + v) * 3;
		const key = (Math.round((P[q] - bx) * sx) * 65536 + Math.round((P[q + 1] - by) * sy)) * 65536 + Math.round((P[q + 2] - bz) * sz);
		const f = m.get(key); if (f === undefined) { m.set(key, v); w[v] = v; } else w[v] = f;
	}
	WELD.set(o, w); return w;
}
let DIST = new Float32Array(65536);
/** Potong objek dengan bidang → kurva tertutup (atau terbuka untuk mesh tidak tertutup) per objek, koordinat dunia. */
export function slicePlane(pl: Plane, ids: string[] = sysIds(), filter?: (o: AObj) => boolean, near?: { c: V3; r: number }): SliceObj[] {
	const [nx, ny, nz] = pl.n, pd = pl.d; const out: SliceObj[] = [];
	for (const id of ids) {
		const s = sysById(id); if (!s) continue;
		let g: ReturnType<typeof sysGeo>; try { g = sysGeo(id); } catch { continue; }
		const R = radii(id), P = g.pos, I = g.idx;
		for (let k = 0; k < s.objs.length; k++) {
			const o = s.objs[k]; if (filter && !filter(o)) continue;
			const dc = nx * o.c[0] + ny * o.c[1] + nz * o.c[2] + pd; if (Math.abs(dc) > R[k]) continue;
			if (near && vdist(o.c, near.c) > near.r + R[k]) continue;
			if (DIST.length < o.vn) DIST = new Float32Array(o.vn * 2);
			const dist = DIST; let pos = 0, neg = 0;
			for (let v = 0; v < o.vn; v++) { const q = (o.v0 + v) * 3; let dd = nx * P[q] + ny * P[q + 1] + nz * P[q + 2] + pd; if (dd === 0) dd = 1e-9; dist[v] = dd; if (dd > 0) pos++; else neg++; }
			if (!pos || !neg) continue;
			const W = weldOf(o, P); const BIG = o.vn + 1;
			const pts = new Map<number, [number, number, number]>();
			const segA: number[] = [], segB: number[] = [];
			const edge = (li: number, lj: number): number => {
				const i = W[li], j = W[lj];
				const key = i < j ? i * BIG + j : j * BIG + i;
				if (!pts.has(key)) { const di = dist[i], dj = dist[j], t = di / (di - dj); const a = (o.v0 + i) * 3, b = (o.v0 + j) * 3; pts.set(key, [P[a] + (P[b] - P[a]) * t, P[a + 1] + (P[b + 1] - P[a + 1]) * t, P[a + 2] + (P[b + 2] - P[a + 2]) * t]); }
				return key;
			};
			for (let t = o.t0; t < o.t0 + o.tn; t++) {
				const a = I[t * 3] - o.v0, b = I[t * 3 + 1] - o.v0, c = I[t * 3 + 2] - o.v0;
				const sa = dist[a] > 0, sb = dist[b] > 0, sc = dist[c] > 0;
				if (sa === sb && sb === sc) continue;
				let k1 = -1, k2 = -1;
				if (sa !== sb) k1 = edge(a, b);
				if (sb !== sc) { if (k1 < 0) k1 = edge(b, c); else k2 = edge(b, c); }
				if (sc !== sa && k2 < 0) k2 = edge(c, a);
				if (k1 >= 0 && k2 >= 0 && k1 !== k2) { segA.push(k1); segB.push(k2); }
			}
			if (!segA.length) continue;
			// rangkai segmen menjadi kurva lewat kunci tepi bersama
			const adj = new Map<number, number[]>();
			for (let q = 0; q < segA.length; q++) { for (const key of [segA[q], segB[q]]) { let l = adj.get(key); if (!l) { l = []; adj.set(key, l); } l.push(q); } }
			const used = new Uint8Array(segA.length); const loops: Loop[] = [];
			for (let q0 = 0; q0 < segA.length; q0++) {
				if (used[q0]) continue; used[q0] = 1;
				const fwd: number[] = [segA[q0], segB[q0]];
				const walk = (arr: number[]) => { for (;;) { const cur = arr[arr.length - 1]; const l = adj.get(cur) ?? []; let nx2 = -1; for (const q of l) if (!used[q]) { nx2 = q; break; } if (nx2 < 0) return; used[nx2] = 1; arr.push(segA[nx2] === cur ? segB[nx2] : segA[nx2]); } };
				walk(fwd);
				let closed = fwd.length > 3 && fwd[fwd.length - 1] === fwd[0];
				let chain = fwd;
				if (!closed) { const back: number[] = [fwd[0]]; walk(back); chain = back.reverse().concat(fwd.slice(1)); closed = chain.length > 3 && chain[chain.length - 1] === chain[0]; }
				if (closed) chain.pop();
				if (chain.length < 2) continue;
				const arr = new Float32Array(chain.length * 3);
				chain.forEach((key, i) => { const p = pts.get(key)!; arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; });
				loops.push({ pts: arr, closed });
			}
			// gabungkan kurva terbuka yang ujungnya berdekatan (lubang kecil pada mesh)
			joinOpen(loops, 0.004);
			if (loops.length) out.push({ o, loops });
		}
	}
	return out;
}
/** Sambung kurva terbuka berujung dekat; tutup kurva yang ujung-pangkalnya dekat. */
function joinOpen(loops: Loop[], tol: number) {
	const d2 = (a: Float32Array, i: number, b: Float32Array, j: number) => (a[i] - b[j]) ** 2 + (a[i + 1] - b[j + 1]) ** 2 + (a[i + 2] - b[j + 2]) ** 2;
	const T2 = tol * tol;
	for (let guard = 0; guard < 400; guard++) {
		const open = loops.map((L, i) => (L.closed ? -1 : i)).filter((i) => i >= 0); if (open.length === 0) return;
		let done = false;
		for (const i of open) {
			const A = loops[i].pts; const ae = A.length - 3;
			if (A.length >= 9 && d2(A, 0, A, ae) < T2) { loops[i].closed = true; done = true; break; }
			let best = -1, bd = T2, mode = 0;
			for (const j of open) {
				if (j === i) continue; const B = loops[j].pts; const be = B.length - 3;
				const c = [d2(A, ae, B, 0), d2(A, ae, B, be), d2(A, 0, B, 0), d2(A, 0, B, be)];
				for (let m = 0; m < 4; m++) if (c[m] < bd) { bd = c[m]; best = j; mode = m; }
			}
			if (best < 0) continue;
			const rev = (x: Float32Array) => { const r = new Float32Array(x.length); for (let p = 0; p < x.length / 3; p++) { const q = x.length / 3 - 1 - p; r[p * 3] = x[q * 3]; r[p * 3 + 1] = x[q * 3 + 1]; r[p * 3 + 2] = x[q * 3 + 2]; } return r; };
			let a = A, b = loops[best].pts;
			if (mode === 1) b = rev(b); else if (mode === 2) a = rev(a); else if (mode === 3) { a = rev(a); b = rev(b); }
			const m = new Float32Array(a.length + b.length); m.set(a); m.set(b, a.length);
			loops[i] = { pts: m, closed: false }; loops.splice(best, 1); done = true; break;
		}
		if (!done) return;
	}
}
/** Basis ortonormal di bidang (u, v) dengan v sedekat mungkin ke arah `up`. */
export function planeBasis(n: V3, up: V3 = [0, 1, 0]): { u: V3; v: V3 } {
	let v = vsub(up, vmul(n, vdot(up, n))); if (vlen(v) < 1e-6) v = vsub([0, 0, 1], vmul(n, n[2]));
	v = vnorm(v); const u = vnorm(vcross(v, n));
	return { u, v };
}

// ================================================================ KELAS JARINGAN
export enum T { NONE = 0, FAT, SKIN, MUSCLE, BONE, CART, DENSE, LUNG, AIR, HEART, BLOOD, LIVER, SPLEEN, KIDNEY, PANC, GLAND, GIW, GAS, FLUID, GM, WM, NERVE, DISC, LYMPH, LENS, BREAST, FETUS, MEMB, VEIN, MARROW }
export const T_NAME: Record<number, string> = {
	0: "udara", 1: "lemak/jaringan ikat", 2: "kulit", 3: "otot", 4: "tulang", 5: "tulang rawan", 6: "tendon/ligamen/fasia", 7: "paru", 8: "udara (saluran napas)", 9: "miokardium",
	10: "darah (arteri)", 11: "hati", 12: "limpa", 13: "ginjal", 14: "pankreas", 15: "kelenjar", 16: "dinding saluran cerna", 17: "gas usus", 18: "cairan", 19: "substansia grisea",
	20: "substansia alba", 21: "saraf", 22: "diskus", 23: "kelenjar getah bening", 24: "lensa", 25: "payudara", 26: "janin/plasenta", 27: "selaput", 28: "darah (vena)", 29: "sumsum tulang",
};
interface TInfo { t: T; lumen?: T }
const TCACHE = new WeakMap<AObj, TInfo>();
/** Kelas jaringan objek (dengan isi rongga untuk organ berongga). */
export function tissueOf(o: AObj): TInfo {
	const ex = TCACHE.get(o); if (ex) return ex;
	const n = o.base, s = o.sys; let r: TInfo = { t: T.MUSCLE };
	const re = (x: RegExp) => x.test(n);
	if (s === "9") r = { t: T.SKIN };
	else if (re(/\b(fascia|aponeurosis|retinaculum|sheath|Linea alba|Falx|Tentorium|Dura mater|Arachnoid|Pia mater|Pleura|Peritoneum|Pericardium|Mesentery|Mesocolon|Omentum|ligament of liver|Coronary ligament|Falciform)\b/i)) r = { t: T.MEMB };
	else if (re(/bursa/i)) r = { t: T.FLUID };
	else if (s === "1") r = re(/Intervertebral disc|disc\b/i) ? { t: T.DISC } : re(/cartilage|Meniscus|Epiglottis|symphysis/i) ? { t: T.CART } : { t: T.BONE };
	else if (s === "3") r = re(/disc|Meniscus|cartilage|Labrum/i) ? { t: T.CART } : { t: T.DENSE };
	else if (s === "4") r = re(/tendon|Tendo|Central tendon|tendinous|Palmar aponeurosis|Plantar aponeurosis/i) ? { t: T.DENSE } : re(/Tongue|tongue/) ? { t: T.MUSCLE } : { t: T.MUSCLE };
	else if (s === "5") {
		if (re(/atrium|ventricle|Auricle of/i)) r = { t: T.HEART, lumen: T.BLOOD };
		else if (re(/papillary|Myocardium|Interventricular septum|Interatrial septum|Trabeculae/i)) r = { t: T.HEART };
		else if (re(/leaflet|cusp|valve|Chordae/i)) r = { t: T.DENSE };
		else if (re(/\b(vein|veins|Vena|venous|sinus)\b/i)) r = { t: T.VEIN };
		else r = { t: T.BLOOD };
	}
	else if (s === "6") r = re(/Spleen/i) ? { t: T.SPLEEN } : re(/Thymus|Tonsil/i) ? { t: T.GLAND } : re(/duct|Cisterna/i) ? { t: T.FLUID } : { t: T.LYMPH };
	else if (s === "7") {
		if (re(/ventricle|Aqueduct|Cistern|Subarachnoid|Central canal|Cerebrospinal/i)) r = { t: T.FLUID };
		else if (re(/^Lens$/)) r = { t: T.LENS };
		else if (re(/Vitreous|Aqueous|chamber of eyeball/i)) r = { t: T.FLUID };
		else if (re(/Sclera|Eyeball/i)) r = { t: T.DENSE, lumen: T.FLUID };
		else if (re(/Cornea|Iris|Choroid|Retina|Ciliary body/i)) r = { t: T.DENSE };
		else if (re(/Corpus callosum|capsule|White matter|Fornix|commissure|Medulla oblongata|Pons|Midbrain|peduncle|Pyramid|Optic (chiasm|tract)|Corona radiata|Centrum semiovale/i)) r = { t: T.WM };
		else if (re(/gyr|lobule|Cuneus|Precuneus|pole|Insula|Cerebell|Vermis|Flocculus|Tonsil of|Uvula|Nodule|Thalamus|Hypothalamus|nucleus|Putamen|Globus|Claustrum|Amygdala|Hippocamp|Lingula|Culmen|Declive|Folium|Tuber|Pyramis|Cortex|Cerebrum|Hemisphere/i)) r = { t: T.GM };
		else if (re(/Spinal cord|Conus|Cauda|Filum/i)) r = { t: T.NERVE };
		else if (re(/Lacrimal gland/i)) r = { t: T.GLAND };
		else if (re(/Cochlea|Vestibule|canal|Tympanic cavity|Mastoid/i)) r = { t: T.FLUID };
		else r = { t: T.NERVE };
	}
	else if (s === "8" || s === "10" || s === "11") {
		if (re(/lobe of (right|left) lung|^Lungs?$|^(Right|Left) lung$/i)) r = { t: T.LUNG };
		else if (re(/Trachea|bronch|Larynx|pharynx|Nasal cavity|Paranasal|sinus|Nasopharynx|Vestibule of larynx|Glottis/i)) r = { t: T.CART, lumen: T.AIR };
		else if (re(/^Liver$|lobe of liver|segment of liver/i)) r = { t: T.LIVER };
		else if (re(/Gallbladder|Urinary bladder|^Bladder/i)) r = { t: T.GIW, lumen: T.FLUID };
		else if (re(/Spleen/i)) r = { t: T.SPLEEN };
		else if (re(/Kidney|Renal (pelvis|cortex|medulla)/i)) r = { t: T.KIDNEY };
		else if (re(/Pancreas/i)) r = { t: T.PANC };
		else if (re(/Stomach|Colon|Cecum|Caecum|Rectum|Sigmoid|Appendix/i)) r = { t: T.GIW, lumen: T.GAS };
		else if (re(/Duodenum|Jejunum|Ileum|intestine|Esophagus|Oesophagus/i)) r = { t: T.GIW, lumen: T.FLUID };
		else if (re(/Breast|Mammary/i)) r = { t: T.BREAST };
		else if (re(/Fetus|Foetus|Placenta|Umbilical cord|Embryo/i)) r = { t: T.FETUS };
		else if (re(/Amniotic|Gestational sac/i)) r = { t: T.FLUID };
		else if (re(/artery|arteries/i)) r = { t: T.BLOOD };
		else if (re(/\b(vein|veins|plexus)\b/i)) r = { t: T.VEIN };
		else if (re(/Tongue/i)) r = { t: T.MUSCLE };
		else if (re(/Tooth|Teeth|incisor|canine|premolar|molar/i)) r = { t: T.BONE };
		else if (re(/Ureter|Urethra/i)) r = { t: T.GIW };
		else if (re(/Diaphragm/i)) r = { t: T.MUSCLE };
		else r = { t: T.GLAND };
	}
	TCACHE.set(o, r);
	return r;
}

/** Nilai CT (HU) per kelas. `kontras` = fase arteri. */
export function huOf(t: T, kontras = false): number {
	switch (t) {
		case T.NONE: return -1000; case T.AIR: return -990; case T.GAS: return -900; case T.LUNG: return -830; case T.FAT: return -100; case T.BREAST: return -20;
		case T.SKIN: return 30; case T.MUSCLE: return 50; case T.BONE: return 1100; case T.MARROW: return 320; case T.CART: return 140; case T.DENSE: return 95; case T.MEMB: return 60; case T.DISC: return 85;
		case T.HEART: return kontras ? 110 : 45; case T.BLOOD: return kontras ? 330 : 42; case T.VEIN: return kontras ? 150 : 40; case T.LIVER: return kontras ? 95 : 62; case T.SPLEEN: return kontras ? 120 : 50;
		case T.KIDNEY: return kontras ? 170 : 33; case T.PANC: return kontras ? 100 : 45; case T.GLAND: return kontras ? 110 : 60; case T.GIW: return kontras ? 90 : 40; case T.FLUID: return 6;
		case T.GM: return 38; case T.WM: return 27; case T.NERVE: return 32; case T.LYMPH: return 42; case T.LENS: return 120; case T.FETUS: return 35;
	}
	return 40;
}
/** Intensitas MRI (0–1) untuk pembobotan T1 / T2. */
export function mriOf(t: T, w: "t1" | "t2"): number {
	const T1: Record<number, number> = { 0: 0, 1: 0.95, 2: 0.5, 3: 0.33, 4: 0.03, 5: 0.42, 6: 0.06, 7: 0.03, 8: 0, 9: 0.4, 10: 0.05, 11: 0.56, 12: 0.4, 13: 0.45, 14: 0.62, 15: 0.5, 16: 0.4, 17: 0, 18: 0.1, 19: 0.45, 20: 0.63, 21: 0.45, 22: 0.36, 23: 0.42, 24: 0.5, 25: 0.42, 26: 0.4, 27: 0.15, 28: 0.06, 29: 0.82 };
	const T2: Record<number, number> = { 0: 0, 1: 0.78, 2: 0.4, 3: 0.2, 4: 0.02, 5: 0.5, 6: 0.04, 7: 0.05, 8: 0, 9: 0.35, 10: 0.04, 11: 0.28, 12: 0.62, 13: 0.6, 14: 0.36, 15: 0.52, 16: 0.38, 17: 0, 18: 0.98, 19: 0.56, 20: 0.34, 21: 0.5, 22: 0.85, 23: 0.62, 24: 0.2, 25: 0.55, 26: 0.62, 27: 0.12, 28: 0.06, 29: 0.62 };
	return (w === "t1" ? T1 : T2)[t] ?? 0.3;
}
/** Ekogenisitas USG dasar (0–1) + sifat artefak. */
export function echoOf(t: T): { e: number; shadow?: number; enh?: boolean; spec?: number } {
	switch (t) {
		case T.NONE: case T.AIR: return { e: 0.9, shadow: 0.02, spec: 1 };
		case T.GAS: return { e: 0.85, shadow: 0.08, spec: 1 };
		case T.LUNG: return { e: 0.6, shadow: 0.15, spec: 1 };
		case T.BONE: case T.MARROW: return { e: 0.95, shadow: 0.04, spec: 1 };
		case T.FAT: return { e: 0.2 }; case T.SKIN: return { e: 0.75, spec: 0.4 }; case T.MUSCLE: return { e: 0.3 }; case T.CART: return { e: 0.12 };
		case T.DENSE: case T.MEMB: return { e: 0.8, spec: 0.5 }; case T.DISC: return { e: 0.3 };
		case T.HEART: return { e: 0.42 }; case T.BLOOD: case T.VEIN: return { e: 0.02, enh: true }; case T.FLUID: return { e: 0.015, enh: true };
		case T.LIVER: return { e: 0.48 }; case T.SPLEEN: return { e: 0.52 }; case T.KIDNEY: return { e: 0.38 }; case T.PANC: return { e: 0.6 }; case T.GLAND: return { e: 0.62 };
		case T.GIW: return { e: 0.55 }; case T.GM: case T.WM: return { e: 0.3 }; case T.NERVE: return { e: 0.55 }; case T.LYMPH: return { e: 0.2 }; case T.LENS: return { e: 0.05, enh: true };
		case T.BREAST: return { e: 0.6 }; case T.FETUS: return { e: 0.45 };
	}
	return { e: 0.4 };
}
/** Warna dasar objek (sRGB 0–255) dari palet model. */
export function objColor(o: AObj): [number, number, number] {
	try {
		const g = sysGeo(o.sys); const p = palette()[g.pal[o.v0 + Math.floor(o.vn / 2)]] ?? palette()[0];
		return [Math.round(p.c[0] * 255), Math.round(p.c[1] * 255), Math.round(p.c[2] * 255)];
	} catch { return [200, 120, 110]; }
}

// ================================================================ RASTER IRISAN
export interface SliceRaster {
	w: number; h: number; px: number; org: V3; u: V3; v: V3; u0: number; v0: number;
	/** indeks objek pada `objs` (−1 = tanpa objek) */ id: Int32Array;
	/** kelas jaringan per piksel */ cls: Uint8Array;
	/** 1 = di dalam tubuh */ body: Uint8Array;
	objs: AObj[];
}
/** Proyeksi titik dunia → piksel raster. */
export function toPx(r: SliceRaster, p: V3): [number, number] { const d = vsub(p, r.org); return [(vdot(d, r.u) - r.u0) / r.px, (r.v0 - vdot(d, r.v)) / r.px]; }
/** Piksel → titik dunia. */
export function fromPx(r: SliceRaster, x: number, y: number): V3 { const a = r.u0 + x * r.px, b = r.v0 - y * r.px; return vadd(r.org, vadd(vmul(r.u, a), vmul(r.v, b))); }

/** Kurva terbuka yang celah ujungnya kecil dibanding panjangnya → boleh ditutup lurus (mis. lubang katup jantung). */
function closable(L: Loop): boolean {
	const p = L.pts, n = p.length / 3; if (n < 6) return false;
	let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]);
	const gap = Math.hypot(p[0] - p[n * 3 - 3], p[1] - p[n * 3 - 2], p[2] - p[n * 3 - 1]);
	return gap < 0.02 || gap < len * 0.3;
}
function loopArea2(xy: Float32Array): number { let a = 0; const n = xy.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) a += (xy[j * 2] + xy[i * 2]) * (xy[j * 2 + 1] - xy[i * 2 + 1]); return Math.abs(a / 2); }
/** Isi poligon (aturan genap-ganjil atau non-nol) ke peta label. */
function fillPolys(polys: Float32Array[], w: number, h: number, evenOdd: boolean, put: (idx: number) => void) {
	let y0 = Infinity, y1 = -Infinity;
	for (const p of polys) for (let i = 1; i < p.length; i += 2) { if (p[i] < y0) y0 = p[i]; if (p[i] > y1) y1 = p[i]; }
	const r0 = Math.max(0, Math.ceil(y0 - 0.5)), r1 = Math.min(h - 1, Math.floor(y1 - 0.5)); if (r1 < r0) return;
	const rows: number[][] = Array.from({ length: r1 - r0 + 1 }, () => []);
	const wind: number[][] | null = evenOdd ? null : Array.from({ length: r1 - r0 + 1 }, () => []);
	for (const p of polys) {
		const n = p.length / 2;
		for (let i = 0, j = n - 1; i < n; j = i++) {
			const xa = p[j * 2], ya = p[j * 2 + 1], xb = p[i * 2], yb = p[i * 2 + 1]; if (ya === yb) continue;
			const lo = Math.min(ya, yb), hi = Math.max(ya, yb);
			const ra = Math.max(r0, Math.ceil(lo - 0.5)), rb = Math.min(r1, Math.ceil(hi - 0.5) - 1);
			for (let r = ra; r <= rb; r++) { const yc = r + 0.5; const x = xa + (yc - ya) * (xb - xa) / (yb - ya); rows[r - r0].push(x); wind?.[r - r0].push(yb > ya ? 1 : -1); }
		}
	}
	for (let r = r0; r <= r1; r++) {
		const xs = rows[r - r0]; if (xs.length < 2) continue;
		if (evenOdd) {
			xs.sort((a, b) => a - b);
			for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(w - 1, Math.floor(xs[k + 1] - 0.5)); for (let x = a; x <= b; x++) put(r * w + x); }
		} else {
			const ws = wind![r - r0]; const ord = xs.map((x, k) => k).sort((a, b) => xs[a] - xs[b]); let acc = 0;
			for (let k = 0; k + 1 < ord.length; k++) { acc += ws[ord[k]]; if (acc !== 0) { const a = Math.max(0, Math.ceil(xs[ord[k]] - 0.5)), b = Math.min(w - 1, Math.floor(xs[ord[k + 1]] - 0.5)); for (let x = a; x <= b; x++) put(r * w + x); } }
		}
	}
}
/**
 * Rasterkan irisan menjadi peta label (objek & kelas jaringan) + topeng tubuh.
 * `u0,v0` = koordinat bidang pojok kiri-atas; `px` = meter per piksel.
 */
export function rasterize(sl: SliceObj[], org: V3, u: V3, v: V3, u0: number, v0: number, w: number, h: number, px: number): SliceRaster {
	const id = new Int32Array(w * h).fill(-1), cls = new Uint8Array(w * h), body = new Uint8Array(w * h);
	const objs: AObj[] = [];
	const to2 = (pts: Float32Array): Float32Array => { const n = pts.length / 3, o2 = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const dx = pts[i * 3] - org[0], dy = pts[i * 3 + 1] - org[1], dz = pts[i * 3 + 2] - org[2]; o2[i * 2] = (dx * u[0] + dy * u[1] + dz * u[2] - u0) / px; o2[i * 2 + 1] = (v0 - (dx * v[0] + dy * v[1] + dz * v[2])) / px; } return o2; };
	// --- tubuh dari kulit: gambar garis kulit (pada kisi bantu yang memuat seluruh penampang tubuh),
	//     tutup celah, banjiri dari tepi kisi; sisanya = dalam tubuh. Lalu potong ke jendela raster.
	const skin = sl.filter((s) => s.o.sys === "9");
	if (skin.length) {
		const sk2 = skin.map((s) => s.loops.map((L) => ({ p: to2(L.pts), closed: L.closed })));
		let bx0 = 0, by0 = 0, bx1 = w, by1 = h;
		for (const ls of sk2) for (const L of ls) for (let i = 0; i < L.p.length; i += 2) { bx0 = Math.min(bx0, L.p[i]); bx1 = Math.max(bx1, L.p[i]); by0 = Math.min(by0, L.p[i + 1]); by1 = Math.max(by1, L.p[i + 1]); }
		const ox = Math.floor(bx0) - 12, oy = Math.floor(by0) - 12; const AW = Math.ceil(bx1) + 12 - ox, AH = Math.ceil(by1) + 12 - oy;
		if (AW * AH < 16e6) {
			const line = new Uint8Array(AW * AH);
			const ends: [number, number][] = [];
			const plot = (x: number, y: number) => { const xi = Math.round(x) - ox, yi = Math.round(y) - oy; for (let a = -1; a <= 0; a++) for (let b = -1; b <= 0; b++) { const X = xi + a, Y = yi + b; if (X >= 0 && Y >= 0 && X < AW && Y < AH) line[Y * AW + X] = 1; } };
			const seg = (xa: number, ya: number, xb: number, yb: number) => { const n = Math.max(1, Math.ceil(Math.hypot(xb - xa, yb - ya) * 1.5)); for (let k = 0; k <= n; k++) plot(xa + (xb - xa) * k / n, ya + (yb - ya) * k / n); };
			for (const ls of sk2) for (const L of ls) {
				const p = L.p; const n = p.length / 2;
				for (let i = 1; i < n; i++) seg(p[i * 2 - 2], p[i * 2 - 1], p[i * 2], p[i * 2 + 1]);
				if (L.closed) seg(p[n * 2 - 2], p[n * 2 - 1], p[0], p[1]); else ends.push([p[0], p[1]], [p[n * 2 - 2], p[n * 2 - 1]]);
			}
			const gap = 0.015 / px; const usedE = new Uint8Array(ends.length);
			for (let i = 0; i < ends.length; i++) {
				if (usedE[i]) continue; let best = -1, bd = gap;
				for (let j = 0; j < ends.length; j++) { if (j === i || usedE[j] || (j ^ 1) === i) continue; const d = Math.hypot(ends[i][0] - ends[j][0], ends[i][1] - ends[j][1]); if (d < bd) { bd = d; best = j; } }
				if (best >= 0) { usedE[i] = usedE[best] = 1; seg(ends[i][0], ends[i][1], ends[best][0], ends[best][1]); }
			}
			const k0 = Math.max(1, Math.round(0.005 / px));
			const dil = (src: Uint8Array, r: number): Uint8Array => {
				const t = new Uint8Array(AW * AH), o = new Uint8Array(AW * AH);
				for (let y = 0; y < AH; y++) { let run = -1e9; for (let x = 0; x < AW; x++) { if (src[y * AW + x]) run = x; if (x - run <= r) t[y * AW + x] = 1; } run = 1e9; for (let x = AW - 1; x >= 0; x--) { if (src[y * AW + x]) run = x; if (run - x <= r) t[y * AW + x] = 1; } }
				for (let x = 0; x < AW; x++) { let run = -1e9; for (let y = 0; y < AH; y++) { if (t[y * AW + x]) run = y; if (y - run <= r) o[y * AW + x] = 1; } run = 1e9; for (let y = AH - 1; y >= 0; y--) { if (t[y * AW + x]) run = y; if (run - y <= r) o[y * AW + x] = 1; } }
				return o;
			};
			const thick = dil(line, k0);
			const out = new Uint8Array(AW * AH); const st: number[] = [];
			for (let x = 0; x < AW; x++) { st.push(x, (AH - 1) * AW + x); } for (let y = 0; y < AH; y++) { st.push(y * AW, y * AW + AW - 1); }
			while (st.length) { const q = st.pop()!; if (out[q] || thick[q]) continue; out[q] = 1; const x = q % AW, y = (q / AW) | 0; if (x > 0) st.push(q - 1); if (x < AW - 1) st.push(q + 1); if (y > 0) st.push(q - AW); if (y < AH - 1) st.push(q + AW); }
			const outer = dil(out, k0);
			// cincin kulit ±2,5 mm dari luar (jarak BFS di kisi bantu)
			const kS = Math.max(1, Math.round(0.0025 / px)); const dist = new Uint8Array(AW * AH).fill(255); const qu: number[] = [];
			for (let q = 0; q < AW * AH; q++) if (!outer[q]) { const x = q % AW, y = (q / AW) | 0; if ((x > 0 && outer[q - 1]) || (x < AW - 1 && outer[q + 1]) || (y > 0 && outer[q - AW]) || (y < AH - 1 && outer[q + AW])) { dist[q] = 1; qu.push(q); } }
			for (let hd = 0; hd < qu.length; hd++) { const q = qu[hd]; const d = dist[q]; if (d >= kS) continue; const x = q % AW, y = (q / AW) | 0; for (const nb of [x > 0 ? q - 1 : -1, x < AW - 1 ? q + 1 : -1, y > 0 ? q - AW : -1, y < AH - 1 ? q + AW : -1]) if (nb >= 0 && !outer[nb] && dist[nb] > d + 1) { dist[nb] = d + 1; qu.push(nb); } }
			let inside = 0;
			for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y - oy) * AW + (x - ox); if (!outer[q]) { const p = y * w + x; body[p] = 1; cls[p] = dist[q] <= kS ? T.SKIN : T.FAT; inside++; } }
			void inside;
		}
	}
	// --- objek non-kulit: luas terbesar dulu, objek bersarang tergambar di atasnya
	const items = sl.filter((s) => s.o.sys !== "9").map((s) => {
		const polys = s.loops.filter((L) => L.closed || closable(L)).map((L) => to2(L.pts));
		const area = polys.reduce((a, p) => a + loopArea2(p), 0);
		return { s, polys, area, ti: tissueOf(s.o) };
	}).filter((x) => x.polys.length && x.area > 0.2).sort((a, b) => b.area - a.area);
	for (const it of items) {
		const k = objs.length; objs.push(it.s.o);
		const t = it.ti.t;
		if (t === T.MEMB) continue; // selaput: hanya garis tepi (digambar oleh penggambar)
		if (it.ti.lumen !== undefined) { const lu = it.ti.lumen; fillPolys(it.polys, w, h, false, (q) => { id[q] = k; cls[q] = lu; body[q] = 1; }); }
		fillPolys(it.polys, w, h, true, (q) => { id[q] = k; cls[q] = t; body[q] = 1; });
	}
	// selaput tetap dicatat sebagai objek agar namanya bisa ditunjuk
	return { w, h, px, org, u, v, u0, v0, id, cls, body, objs };
}
/** Raster lengkap untuk bidang + persegi (pusat c, lebar W, tinggi H meter). */
export function sliceRaster(pl: Plane, c: V3, up: V3, W: number, H: number, px: number, ids?: string[], filter?: (o: AObj) => boolean): SliceRaster {
	const { u, v } = planeBasis(pl.n, up);
	const org: V3 = vsub(c, vmul(pl.n, vdot(pl.n, c) + pl.d));
	const w = Math.max(8, Math.round(W / px)), h = Math.max(8, Math.round(H / px));
	const sl = slicePlane(pl, ids, filter, { c: org, r: Math.hypot(W, H) * 0.75 });
	return rasterize(sl, org, u, v, -W / 2, H / 2, w, h, px);
}
/** Jarak (piksel, maks 255) dari tepi objek tulang — untuk korteks terang & sumsum. */
export function edgeDist(r: SliceRaster, ofCls: (c: number) => boolean, maxD = 12): Uint8Array {
	const { w, h } = r; const d = new Uint8Array(w * h).fill(255); const q: number[] = [];
	for (let p = 0; p < w * h; p++) {
		if (!ofCls(r.cls[p])) { d[p] = 0; continue; }
		const x = p % w, y = (p / w) | 0;
		if ((x > 0 && r.id[p - 1] !== r.id[p]) || (x < w - 1 && r.id[p + 1] !== r.id[p]) || (y > 0 && r.id[p - w] !== r.id[p]) || (y < h - 1 && r.id[p + w] !== r.id[p])) { d[p] = 1; q.push(p); }
	}
	for (let i = 0; i < q.length; i++) { const p = q[i]; const dd = d[p]; if (dd >= maxD) continue; const x = p % w, y = (p / w) | 0; for (const nb of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) if (nb >= 0 && d[nb] > dd + 1) { d[nb] = dd + 1; q.push(nb); } }
	return d;
}

// ================================================================ ACAK & DERAU
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function gauss(r: () => number) { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
/** Kabur kotak 3×3 (n kali) pada citra float. */
export function blur3(a: Float32Array, w: number, h: number, n = 1) {
	const t = new Float32Array(a.length);
	for (let it = 0; it < n; it++) {
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let dx = -1; dx <= 1; dx++) { const X = x + dx; if (X < 0 || X >= w) continue; s += a[y * w + X]; c++; } t[y * w + x] = s / c; }
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let dy = -1; dy <= 1; dy++) { const Y = y + dy; if (Y < 0 || Y >= h) continue; s += t[Y * w + x]; c++; } a[y * w + x] = s / c; }
	}
}

// ================================================================ SILUET & PETA KEDALAMAN KULIT
export interface ViewBasis { u: V3; v: V3; w: V3 }
export const VIEWS: Record<"depan" | "belakang" | "kiri" | "kanan", ViewBasis> = {
	depan: { u: [-1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] },
	belakang: { u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, -1] },
	kiri: { u: [0, 0, 1], v: [0, 1, 0], w: [1, 0, 0] },
	kanan: { u: [0, 0, -1], v: [0, 1, 0], w: [-1, 0, 0] },
};
interface Grid { u0: number; v0: number; cell: number; nu: number; nv: number }
const SKIN_DEPTH = new Map<string, { g: Grid; d: Float32Array }>();
/** Peta kedalaman kulit (w terbesar = permukaan menghadap penonton) untuk satu arah pandang. */
export function skinDepth(view: keyof typeof VIEWS, cell = 0.004): { g: Grid; d: Float32Array } | null {
	const s9 = sysById("9"); if (!s9) return null;
	const key = view + cell + ":" + s9.nv;
	const ex = SKIN_DEPTH.get(key); if (ex) return ex;
	const B = VIEWS[view], g9 = sysGeo("9"), P = g9.pos, pal = palette();
	let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
	for (let i = 0; i < s9.nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const a = x * B.u[0] + y * B.u[1] + z * B.u[2], b = x * B.v[0] + y * B.v[1] + z * B.v[2]; if (a < u0) u0 = a; if (a > u1) u1 = a; if (b < v0) v0 = b; if (b > v1) v1 = b; }
	const g: Grid = { u0, v0, cell, nu: Math.ceil((u1 - u0) / cell) + 1, nv: Math.ceil((v1 - v0) / cell) + 1 };
	const d = new Float32Array(g.nu * g.nv).fill(-Infinity);
	// rasterisasi SEGITIGA (bukan verteks) agar segitiga besar di depan tidak "bolong" dan tertimpa verteks belakang
	const I = g9.idx; const nt = I.length / 3;
	const A = new Float32Array(s9.nv), Bv = new Float32Array(s9.nv), C = new Float32Array(s9.nv); const inner = new Uint8Array(s9.nv);
	for (let i = 0; i < s9.nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; A[i] = (x * B.u[0] + y * B.u[1] + z * B.u[2] - u0) / cell; Bv[i] = (x * B.v[0] + y * B.v[1] + z * B.v[2] - v0) / cell; C[i] = x * B.w[0] + y * B.w[1] + z * B.w[2]; if ((pal[g9.pal[i]]?.m ?? "") === "Skin-in") inner[i] = 1; }
	for (let t = 0; t < nt; t++) {
		const i0 = I[t * 3], i1 = I[t * 3 + 1], i2 = I[t * 3 + 2]; if (inner[i0]) continue;
		const ax = A[i0], ay = Bv[i0], bx = A[i1], by = Bv[i1], cx = A[i2], cy = Bv[i2];
		const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(g.nu - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(g.nv - 1, Math.ceil(Math.max(ay, by, cy)));
		const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-12) { const k = Math.floor(ay) * g.nu + Math.floor(ax); if (k >= 0 && k < d.length && C[i0] > d[k]) d[k] = C[i0]; continue; }
		for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
			const px = i + 0.5, py = j + 0.5;
			const w0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den, w2 = 1 - w0 - w1;
			if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;
			const z = w0 * C[i0] + w1 * C[i1] + w2 * C[i2]; const k = j * g.nu + i; if (z > d[k]) d[k] = z;
		}
	}
	// isi sel kosong dari tetangga (2 putaran)
	for (let it = 0; it < 3; it++) { const c2 = d.slice(); for (let j = 1; j < g.nv - 1; j++) for (let i = 1; i < g.nu - 1; i++) { const k = j * g.nu + i; if (d[k] > -Infinity) continue; let m = -Infinity; for (const nb of [k - 1, k + 1, k - g.nu, k + g.nu]) if (d[nb] > m) m = d[nb]; c2[k] = m; } d.set(c2); }
	const r = { g, d }; SKIN_DEPTH.set(key, r); return r;
}
/** Titik di permukaan kulit pada arah pandang `view` untuk koordinat bidang (a, b). */
export function skinPoint(view: keyof typeof VIEWS, a: number, b: number, lift = 0.0015): V3 | null {
	const sd = skinDepth(view); if (!sd) return null; const { g, d } = sd; const B = VIEWS[view];
	const i = Math.floor((a - g.u0) / g.cell), j = Math.floor((b - g.v0) / g.cell);
	let best = -Infinity;
	for (let r = 0; r <= 3 && best === -Infinity; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= g.nu || J >= g.nv) continue; if (d[J * g.nu + I] > best) best = d[J * g.nu + I]; }
	if (best === -Infinity) return null;
	const c = best + lift;
	return [B.u[0] * a + B.v[0] * b + B.w[0] * c, B.u[1] * a + B.v[1] * b + B.w[1] * c, B.u[2] * a + B.v[2] * b + B.w[2] * c];
}
/** Siluet objek pada arah pandang → kurva-kurva tepi di bidang (a, b), dihaluskan. */
export function silhouette(objs: AObj[], view: keyof typeof VIEWS, cell = 0.004, keep?: (x: number, y: number, z: number) => boolean): [number, number][][] {
	if (!objs.length) return [];
	const B = VIEWS[view];
	let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
	const pts: number[] = [];
	for (const o of objs) {
		let g: ReturnType<typeof sysGeo>; try { g = sysGeo(o.sys); } catch { continue; }
		const P = g.pos; const step = Math.max(1, Math.floor(o.vn / 20000));
		for (let v = o.v0; v < o.v0 + o.vn; v += step) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (keep && !keep(x, y, z)) continue; const a = x * B.u[0] + y * B.u[1] + z * B.u[2], b = x * B.v[0] + y * B.v[1] + z * B.v[2]; pts.push(a, b); if (a < u0) u0 = a; if (a > u1) u1 = a; if (b < v0) v0 = b; if (b > v1) v1 = b; }
	}
	if (!pts.length) return [];
	u0 -= cell * 4; v0 -= cell * 4; const nu = Math.ceil((u1 - u0) / cell) + 5, nv = Math.ceil((v1 - v0) / cell) + 5;
	let m = new Uint8Array(nu * nv);
	for (let i = 0; i < pts.length; i += 2) m[Math.floor((pts[i + 1] - v0) / cell) * nu + Math.floor((pts[i] - u0) / cell)] = 1;
	const dil = (src: Uint8Array) => { const o = src.slice(); for (let j = 1; j < nv - 1; j++) for (let i = 1; i < nu - 1; i++) { const k = j * nu + i; if (src[k]) continue; if (src[k - 1] || src[k + 1] || src[k - nu] || src[k + nu]) o[k] = 1; } return o; };
	const ero = (src: Uint8Array) => { const o = src.slice(); for (let j = 1; j < nv - 1; j++) for (let i = 1; i < nu - 1; i++) { const k = j * nu + i; if (!src[k]) continue; if (!src[k - 1] || !src[k + 1] || !src[k - nu] || !src[k + nu]) o[k] = 0; } return o; };
	m = dil(dil(m));
	// isi lubang: banjiri dari tepi
	const out = new Uint8Array(nu * nv); const st: number[] = [0];
	while (st.length) { const q = st.pop()!; if (out[q] || m[q]) continue; out[q] = 1; const x = q % nu, y = (q / nu) | 0; if (x > 0) st.push(q - 1); if (x < nu - 1) st.push(q + 1); if (y > 0) st.push(q - nu); if (y < nv - 1) st.push(q + nu); }
	for (let k = 0; k < m.length; k++) if (!out[k]) m[k] = 1;
	m = ero(ero(m));
	// kontur dengan marching squares (kuat untuk bentuk apa pun), lalu rangkai segmen menjadi kurva tertutup
	const at = (i: number, j: number) => (i >= 0 && j >= 0 && i < nu && j < nv ? m[j * nu + i] : 0);
	const segs: [number, number][] = []; const K = (x: number, y: number) => x * 100000 + y;
	for (let j = -1; j < nv; j++) for (let i = -1; i < nu; i++) {
		const bl = at(i, j), br = at(i + 1, j), tr = at(i + 1, j + 1), tl = at(i, j + 1);
		const idx = tl * 8 + tr * 4 + br * 2 + bl; if (idx === 0 || idx === 15) continue;
		const T = K(2 * i + 1, 2 * j + 2), R = K(2 * i + 2, 2 * j + 1), B = K(2 * i + 1, 2 * j), L = K(2 * i, 2 * j + 1);
		switch (idx) {
			case 1: case 14: segs.push([L, B]); break; case 2: case 13: segs.push([B, R]); break; case 3: case 12: segs.push([L, R]); break;
			case 4: case 11: segs.push([T, R]); break; case 6: case 9: segs.push([B, T]); break; case 7: case 8: segs.push([L, T]); break;
			case 5: segs.push([L, T], [B, R]); break; case 10: segs.push([L, B], [T, R]); break;
		}
	}
	const adj = new Map<number, number[]>(); segs.forEach(([p0, p1], q) => { for (const k of [p0, p1]) { let l = adj.get(k); if (!l) { l = []; adj.set(k, l); } l.push(q); } });
	const used = new Uint8Array(segs.length); const res: [number, number][][] = [];
	for (let q0 = 0; q0 < segs.length; q0++) {
		if (used[q0]) continue; used[q0] = 1; const chain = [segs[q0][0], segs[q0][1]];
		for (let guard = 0; guard < 200000; guard++) { const cur = chain[chain.length - 1]; const l = adj.get(cur) ?? []; let nx = -1; for (const q of l) if (!used[q]) { nx = q; break; } if (nx < 0) break; used[nx] = 1; chain.push(segs[nx][0] === cur ? segs[nx][1] : segs[nx][0]); }
		if (chain.length < 16) continue;
		let c2 = chain.map((k) => { const X = Math.floor(k / 100000), Y = k - X * 100000; return [u0 + (X / 2 + 0.5) * cell, v0 + (Y / 2 + 0.5) * cell] as [number, number]; });
		for (let it = 0; it < 2; it++) { const n2: [number, number][] = []; for (let q = 0; q < c2.length; q++) { const a2 = c2[q], b2 = c2[(q + 1) % c2.length]; n2.push([a2[0] * 0.75 + b2[0] * 0.25, a2[1] * 0.75 + b2[1] * 0.25], [a2[0] * 0.25 + b2[0] * 0.75, a2[1] * 0.25 + b2[1] * 0.75]); } c2 = n2; }
		const thin: [number, number][] = []; for (const p of c2) if (!thin.length || Math.hypot(p[0] - thin[thin.length - 1][0], p[1] - thin[thin.length - 1][1]) > cell * 1.2) thin.push(p);
		res.push(thin);
	}
	return res.sort((a, b) => b.length - a.length);
}
/** Siluet objek dipetakan ke permukaan kulit (kurva 3D) pada arah pandang. */
export function outlineOnSkin(objs: AObj[], view: keyof typeof VIEWS, maxLoops = 1, keep?: (x: number, y: number, z: number) => boolean): V3[][] {
	return silhouette(objs, view, 0.004, keep).slice(0, maxLoops).map((c) => c.map(([a, b]) => skinPoint(view, a, b)).filter((p): p is V3 => !!p)).filter((c) => c.length > 6);
}

// ================================================================ UKURAN (PCA)
export interface Extent { c: V3; axes: [V3, V3, V3]; len: [number, number, number]; ends: [V3, V3] }
function jacobi3(A: number[][]): { val: number[]; vec: number[][] } {
	const a = A.map((r) => r.slice()); const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
	for (let sweep = 0; sweep < 24; sweep++) {
		let off = 0; for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) off += a[p][q] * a[p][q]; if (off < 1e-18) break;
		for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) {
			if (Math.abs(a[p][q]) < 1e-20) continue;
			const th = (a[q][q] - a[p][p]) / (2 * a[p][q]); const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)); const c = 1 / Math.sqrt(t * t + 1), s = t * c;
			for (let k = 0; k < 3; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
			for (let k = 0; k < 3; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
			for (let k = 0; k < 3; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq; }
		}
	}
	return { val: [a[0][0], a[1][1], a[2][2]], vec: [[v[0][0], v[1][0], v[2][0]], [v[0][1], v[1][1], v[2][1]], [v[0][2], v[1][2], v[2][2]]] };
}
/** Sumbu utama & panjang objek (atau kumpulan objek) — untuk ukuran organ. */
export function extents(os: AObj[]): Extent | null {
	const P: number[] = [];
	for (const o of os) { let g: ReturnType<typeof sysGeo>; try { g = sysGeo(o.sys); } catch { continue; } const step = Math.max(1, Math.floor(o.vn / 8000)); for (let v = o.v0; v < o.v0 + o.vn; v += step) P.push(g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]); }
	const n = P.length / 3; if (n < 4) return null;
	const c: V3 = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k] / n;
	const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
	for (let i = 0; i < n; i++) { const d = [P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a][b] += d[a] * d[b] / n; }
	const { val, vec } = jacobi3(C);
	const ord = [0, 1, 2].sort((a, b) => val[b] - val[a]); const axes = ord.map((k) => vnorm(vec[k] as V3)) as [V3, V3, V3];
	const len: number[] = []; let e0: V3 = c, e1: V3 = c;
	axes.forEach((ax, j) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const t = (P[i * 3] - c[0]) * ax[0] + (P[i * 3 + 1] - c[1]) * ax[1] + (P[i * 3 + 2] - c[2]) * ax[2]; if (t < lo) lo = t; if (t > hi) hi = t; } len.push(hi - lo); if (j === 0) { e0 = vadd(c, vmul(ax, lo)); e1 = vadd(c, vmul(ax, hi)); } });
	return { c, axes, len: len as [number, number, number], ends: [e0, e1] };
}

// ================================================================ VOKSEL (organ padat/berongga untuk perkusi)
export interface Vox { o: V3; cell: number; nx: number; ny: number; nz: number; lab: Uint8Array }
/** Voksel label: `groups` = [kode label, objek]; permukaan ditandai lalu bagian dalam diisi (banjir dari luar). */
export function voxelize(groups: [number, AObj[]][], min: V3, max: V3, cell = 0.01): Vox {
	const nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1;
	const lab = new Uint8Array(nx * ny * nz); const N = nx * ny * nz;
	const idx = (x: number, y: number, z: number) => { const i = Math.floor((x - min[0]) / cell), j = Math.floor((y - min[1]) / cell), k = Math.floor((z - min[2]) / cell); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (k * ny + j) * nx + i; };
	for (const [code, os] of groups) {
		const surf = new Uint8Array(N); let any = false;
		for (const o of os) {
			let g: ReturnType<typeof sysGeo>; try { g = sysGeo(o.sys); } catch { continue; }
			const P = g.pos, I = g.idx;
			for (let t = o.t0; t < o.t0 + o.tn; t++) {
				const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
				for (const [wa, wb, wc] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.34, 0.33, 0.33], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
					const q = idx(P[a] * wa + P[b] * wb + P[c] * wc, P[a + 1] * wa + P[b + 1] * wb + P[c + 1] * wc, P[a + 2] * wa + P[b + 2] * wb + P[c + 2] * wc);
					if (q >= 0) { surf[q] = 1; any = true; }
				}
			}
		}
		if (!any) continue;
		const out = new Uint8Array(N); const st: number[] = [];
		const push = (i: number, j: number, k: number) => { if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return; const q = (k * ny + j) * nx + i; if (!out[q] && !surf[q]) { out[q] = 1; st.push(q); } };
		for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { push(i, j, 0); push(i, j, nz - 1); }
		for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { push(i, 0, k); push(i, ny - 1, k); }
		for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { push(0, j, k); push(nx - 1, j, k); }
		while (st.length) { const q = st.pop()!; const i = q % nx, j = ((q / nx) | 0) % ny, k = (q / (nx * ny)) | 0; push(i - 1, j, k); push(i + 1, j, k); push(i, j - 1, k); push(i, j + 1, k); push(i, j, k - 1); push(i, j, k + 1); }
		let inner = 0; for (let q = 0; q < N; q++) if (!out[q] && !surf[q]) inner++;
		const leak = inner === 0; // permukaan tidak tertutup → hanya permukaan
		for (let q = 0; q < N; q++) if (surf[q] || (!leak && !out[q])) { if (!lab[q]) lab[q] = code; }
	}
	return { o: min, cell, nx, ny, nz, lab };
}
export function voxAt(v: Vox, p: V3): number { const i = Math.floor((p[0] - v.o[0]) / v.cell), j = Math.floor((p[1] - v.o[1]) / v.cell), k = Math.floor((p[2] - v.o[2]) / v.cell); if (i < 0 || j < 0 || k < 0 || i >= v.nx || j >= v.ny || k >= v.nz) return 0; return v.lab[(k * v.ny + j) * v.nx + i]; }

// ================================================================ OBJEK TAMBAHAN (props)
/** Tabung halus mengikuti titik-titik (garis di kulit, insisi, saraf, jalur). */
export function tube(points: V3[], radius: number, color: number | string, opts: { closed?: boolean; opacity?: number; onTop?: boolean; lit?: boolean; seg?: number } = {}): THREE.Mesh | null {
	const pts = points.filter((p, i) => i === 0 || vdist(p, points[i - 1]) > 1e-5).map((p) => new THREE.Vector3(...p));
	if (pts.length < 2) return null;
	const curve = new THREE.CatmullRomCurve3(pts, !!opts.closed, "centripetal");
	const geo = new THREE.TubeGeometry(curve, opts.seg ?? Math.min(600, Math.max(8, pts.length * 3)), radius, 6, !!opts.closed);
	const mat = opts.lit ? new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 })
		: new THREE.MeshBasicMaterial({ color, transparent: (opts.opacity ?? 1) < 1 || !!opts.onTop, opacity: opts.opacity ?? 1, depthTest: !opts.onTop, depthWrite: !opts.onTop });
	const m = new THREE.Mesh(geo, mat); if (opts.onTop) m.renderOrder = 998;
	return m;
}
/** Jarum + spuit: dari `a` (pangkal, di luar kulit) ke `b` (ujung). */
export function needle(a: V3, b: V3, gaugeR = 0.0007, color = 0xd1d5db): THREE.Group {
	const g = new THREE.Group();
	const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const len = A.distanceTo(B); const dir = B.clone().sub(A).normalize();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(gaugeR, gaugeR, len, 10), new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.25 }));
	shaft.position.copy(A.clone().add(B).multiplyScalar(0.5)); shaft.quaternion.copy(q); g.add(shaft);
	const tip = new THREE.Mesh(new THREE.ConeGeometry(gaugeR * 1.2, gaugeR * 6, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.9, roughness: 0.2 }));
	tip.position.copy(B.clone().sub(dir.clone().multiplyScalar(gaugeR * 3))); tip.quaternion.copy(q); g.add(tip);
	const hubL = 0.012, barL = 0.05;
	const hub = new THREE.Mesh(new THREE.CylinderGeometry(gaugeR * 4, gaugeR * 3, hubL, 14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, transparent: true, opacity: 0.9 }));
	hub.position.copy(A.clone().sub(dir.clone().multiplyScalar(hubL / 2))); hub.quaternion.copy(q); g.add(hub);
	const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, barL, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
	bar.position.copy(A.clone().sub(dir.clone().multiplyScalar(hubL + barL / 2))); bar.quaternion.copy(q); g.add(bar);
	return g;
}
/** Bola penanda kecil. */
export function dot(p: V3, r = 0.004, color: number | string = 0xfbbf24, onTop = true): THREE.Mesh {
	const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color, depthTest: !onTop, transparent: onTop }));
	m.position.set(...p); if (onTop) m.renderOrder = 999; return m;
}
/** Panah 3D dari `a` ke `b`. */
export function arrow(a: V3, b: V3, color: number | string = 0x22d3ee, r = 0.0025): THREE.Group {
	const g = new THREE.Group(); const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const len = A.distanceTo(B); if (len < 1e-4) return g;
	const dir = B.clone().sub(A).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
	const mat = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }); const hl = Math.min(len * 0.35, r * 7);
	const sh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len - hl, 10), mat); sh.position.copy(A.clone().add(dir.clone().multiplyScalar((len - hl) / 2))); sh.quaternion.copy(q); sh.renderOrder = 999; g.add(sh);
	const hd = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, hl, 14), mat); hd.position.copy(B.clone().sub(dir.clone().multiplyScalar(hl / 2))); hd.quaternion.copy(q); hd.renderOrder = 999; g.add(hd);
	return g;
}

// ================================================================ utilitas objek
/** Objek pertama dengan nama dasar (opsional sisi). */
export const O = (base: string, side?: "l" | "r") => objects().find((o) => o.base === base && (!side || !o.side || o.side === side));
/** Semua objek dengan nama dasar cocok regex. */
export const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
/** Titik ekstrem objek pada arah tertentu. */
export function extreme(o: AObj | undefined, dir: V3): V3 | null {
	if (!o) return null;
	try { const g = sysGeo(o.sys).pos; let bi = -1, bv = -Infinity; for (let k = o.v0; k < o.v0 + o.vn; k++) { const v = g[k * 3] * dir[0] + g[k * 3 + 1] * dir[1] + g[k * 3 + 2] * dir[2]; if (v > bv) { bv = v; bi = k; } } return bi < 0 ? null : [g[bi * 3], g[bi * 3 + 1], g[bi * 3 + 2]]; } catch { return null; }
}
/** Rata-rata verteks objek yang memenuhi syarat. */
export function meanWhere(os: AObj[], keep: (p: V3) => boolean): V3 | null {
	let n = 0; const c: V3 = [0, 0, 0];
	for (const o of os) { let g: ReturnType<typeof sysGeo>; try { g = sysGeo(o.sys); } catch { continue; } const P = g.pos; for (let v = o.v0; v < o.v0 + o.vn; v++) { const p: V3 = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; if (keep(p)) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; n++; } } }
	return n ? [c[0] / n, c[1] / n, c[2] / n] : null;
}
/** Titik verteks objek terdekat ke titik. */
export function nearestOn(os: AObj[], p: V3): V3 | null {
	let best: V3 | null = null, bd = Infinity;
	for (const o of os) { let g: ReturnType<typeof sysGeo>; try { g = sysGeo(o.sys); } catch { continue; } const P = g.pos; for (let v = o.v0; v < o.v0 + o.vn; v++) { const d = (P[v * 3] - p[0]) ** 2 + (P[v * 3 + 1] - p[1]) ** 2 + (P[v * 3 + 2] - p[2]) ** 2; if (d < bd) { bd = d; best = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; } } }
	return best;
}
/** Titik kulit pertama dari luar ke arah `dir` yang melalui `through` (sinar dari luar tubuh). */
export function skinEntry(through: V3, dir: V3, back = 0.25): V3 | null {
	const d = vnorm(dir); const o = vsub(through, vmul(d, back));
	const h = rayHits(o, d, back + 0.05, ["9"]).find((x) => x.t < back + 0.03);
	return h ? h.p : null;
}
