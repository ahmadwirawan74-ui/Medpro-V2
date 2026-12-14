/**
 * MedPro 5.8 — POSE ANGGOTA GERAK: kerangka tulang sederhana (lengan, tangan, jari, tungkai, kaki) yang membengkokkan
 * SEMUA lapisan (kulit, otot, pembuluh, saraf, tulang) secara halus di sendi. Dipakai untuk postur lesi saraf tepi
 * (wrist drop, claw hand, tangan berkah, foot drop, waiter's tip, skapula bersayap), animasi refleks, dan gerak otot.
 * Bobot verteks dihitung sekali per sistem (tulang terdekat + campuran di sekitar sendi), lalu pose diterapkan cepat.
 */
import * as THREE from "three";
import { objects, type AObj } from "../anat3d-store";
import { extents, vadd, vcross, vdot, vlen, vnorm, vsub, type V3 } from "./geo58";

export interface PBone { id: string; objs: AObj[]; a: V3; b: V3; parent: string | null; fixed?: boolean; blend: number }
export interface Rig { key: string; side: "l" | "r"; bones: PBone[]; lo: V3; hi: V3; /** tulang diam (jangkar): verteks yang lebih dekat ke sini tidak ikut bergerak */ fix: AObj[]; /** regio kulit milik anggota gerak ini */ skin: RegExp }
/** Pose per tulang (derajat): fleksi (ke arah `toward`), puntir (rotasi interna/pronasi +), abduksi. */
export type PoseSpec = Record<string, { flex?: number; twist?: number; abd?: number }>;

const byName = (n: string, s: "l" | "r") => objects().filter((o) => o.base === n && o.side === s);
function segOf(os: AObj[], near: V3 | null): { a: V3; b: V3 } | null {
	const e = extents(os); if (!e) return null;
	let [a, b] = e.ends;
	if (near && vlen(vsub(b, near)) < vlen(vsub(a, near))) [a, b] = [b, a];
	return { a, b };
}
const RIGS = new Map<string, Rig>();
function mkBone(id: string, os: AObj[], parent: string | null, near: V3 | null, blend: number, fixed = false): PBone | null {
	if (!os.length) return null; const s = segOf(os, near); if (!s) return null;
	return { id, objs: os, a: s.a, b: s.b, parent, fixed, blend };
}
function bounds(bs: PBone[], pad: number): { lo: V3; hi: V3 } {
	const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
	for (const b of bs) if (!b.fixed) for (const p of [b.a, b.b]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - pad); hi[k] = Math.max(hi[k], p[k] + pad); }
	return { lo, hi };
}
const FING = ["first", "second", "third", "fourth", "fifth"];
const ROOT = (): PBone => ({ id: "root", objs: [], a: [0, 0, 0], b: [0, 1, 0], parent: null, fixed: true, blend: 0 });
const RIBS = /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib$/;
/** Kerangka lengan & tangan satu sisi. */
export function armRig(side: "l" | "r"): Rig | null {
	const key = "arm" + side + objects().length; const ex = RIGS.get(key); if (ex) return ex;
	const bones: PBone[] = [];
	const add = (b: PBone | null) => { if (b) bones.push(b); return b; };
	const scap = byName("Scapula", side), clav = byName("Clavicle", side);
	const fix = [...scap, ...clav, ...objects().filter((o) => (o.side === side || !o.side) && (RIBS.test(o.base) || /^(Vertebra [CT]\d+|Manubrium of sternum|Body of sternum|Hip bone|Femur|Sacrum)$/.test(o.base)))];
	const trunk = add(ROOT());
	const shoulder = scap[0] ? scap[0].c : null;
	const hum = add(mkBone("hum", byName("Humerus", side), "root", shoulder, 0.045)); if (!hum || !trunk) return null;
	const fa = add(mkBone("fa", [...byName("Radius", side), ...byName("Ulna", side)], "hum", hum.b, 0.03)); if (!fa) return null;
	const carp = ["Scaphoid bone", "Lunate bone", "Triquetrum bone", "Pisiform bone", "Trapezium bone", "Trapezoid bone", "Capitate bone", "Hamate bone"].flatMap((n) => byName(n, side));
	const mc = (k: number) => byName(`${FING[k][0].toUpperCase() + FING[k].slice(1)} metacarpal bone`, side);
	const hand = add(mkBone("hand", [...carp, ...mc(1), ...mc(2), ...mc(3), ...mc(4)], "fa", fa.b, 0.014)); if (!hand) return null;
	const m1 = add(mkBone("m1", mc(0), "hand", hand.a, 0.008));
	for (let k = 0; k < 5; k++) {
		const f = FING[k];
		const prox = byName(`Proximal phalanx of ${f} finger of hand`, side), mid = byName(`Middle phalanx of ${f} finger of hand`, side), dist = byName(`Distal phalanx of ${f} finger of hand`, side);
		const par = k === 0 ? (m1 ? "m1" : "hand") : "hand";
		const meta = k === 0 ? m1 : (() => { const s = segOf(mc(k), hand.a); return s ? { b: s.b } : null; })();
		const p = add(mkBone("p" + (k + 1), prox, par, meta ? meta.b : hand.b, 0.005)); if (!p) continue;
		let last = p;
		if (mid.length) { const i = add(mkBone("i" + (k + 1), mid, p.id, p.b, 0.004)); if (i) last = i; }
		add(mkBone("d" + (k + 1), dist, last.id, last.b, 0.003));
	}
	const { lo, hi } = bounds(bones, 0.07);
	const rig: Rig = { key, side, bones, lo, hi, fix, skin: /^(Deltoid region|Anterior region of arm|Posterior region of arm|Medial bicipital groove|Lateral bicipital groove|Anterior region of elbow|Posterior region of elbow|Cubital fossa|Anterior region of forearm|Posterior region of forearm|Lateral border of forearm|Medial border of forearm|Radial foveola|Anterior region of wrist|Posterior region of wrist|Palm|Palmar surfaces of digits of hand|Dorsum of hand|Dorsal surfaces of digits of hand|Nail plate|Perionyx)$/ }; RIGS.set(key, rig); return rig;
}
/** Kerangka tungkai & kaki satu sisi. */
export function legRig(side: "l" | "r"): Rig | null {
	const key = "leg" + side + objects().length; const ex = RIGS.get(key); if (ex) return ex;
	const bones: PBone[] = [];
	const add = (b: PBone | null) => { if (b) bones.push(b); return b; };
	const fix = objects().filter((o) => /^(Hip bone|Sacrum|Coccyx|Vertebra L[345])$/.test(o.base) && (!o.side || o.side === side));
	add(ROOT());
	const hipC = byName("Hip bone", side)[0]?.c ?? null;
	const thigh = add(mkBone("thigh", [...byName("Femur", side)], "root", hipC, 0.05)); if (!thigh) return null;
	const pat = byName("Patella", side); if (pat.length) thigh.objs.push(...pat);
	const shank = add(mkBone("shank", [...byName("Tibia", side), ...byName("Fibula", side)], "thigh", thigh.b, 0.035)); if (!shank) return null;
	const tars = ["Talus", "Calcaneus", "Navicular bone", "Cuboid bone", "Medial cuneiform bone", "Intermediate cuneiform bone", "Lateral cuneiform bone"].flatMap((n) => byName(n, side));
	const mts = FING.flatMap((f) => byName(`${f[0].toUpperCase() + f.slice(1)} metatarsal bone`, side));
	const foot = add(mkBone("foot", [...tars, ...mts], "shank", shank.b, 0.018)); if (!foot) return null;
	// arah kaki: tumit → jari (a = dekat pergelangan)
	for (let k = 0; k < 5; k++) {
		const f = FING[k];
		const os = ["Proximal", "Middle", "Distal"].flatMap((p) => byName(`${p} phalanx of ${f} finger of foot`, side));
		const mt = byName(`${f[0].toUpperCase() + f.slice(1)} metatarsal bone`, side);
		const near = mt.length ? extents(mt)?.ends.reduce((a, b) => (b[2] > a[2] ? b : a)) ?? null : null;
		add(mkBone("t" + (k + 1), os, "foot", near, 0.006));
	}
	const { lo, hi } = bounds(bones, 0.06);
	const rig: Rig = { key, side, bones, lo, hi, fix, skin: /^(Anterior region of thigh|Posterior region of thigh|Anterior region of knee|Posterior region of knee|Popliteal fossa|Anterior region of leg|Posterior region of leg|Anterior region of ankle|Lateral malleolus|Medial malleolus|Lateral retromalleolar region|Medial retromalleolar region|Dorsum of foot|Dorsal surfaces of digits of foot|Nail plate \(foot\)|Perionyx \(foot\)|Lateral border of foot|Medial border of foot|Sole|Heel region|Metatarsal region|Hallucial eminence|Lateral part of longitudinal arch of foot|Medial part of longitudinal arch of foot|Distal transverse arch of foot|Proximal transverse arch of foot|Plantar surfaces of digits of foot)$/ }; RIGS.set(key, rig); return rig;
}
/** Kerangka skapula (skapula bersayap). */
export function scapRig(side: "l" | "r"): Rig | null {
	const key = "scap" + side + objects().length; const ex = RIGS.get(key); if (ex) return ex;
	const scap = byName("Scapula", side); if (!scap.length) return null;
	const fix = objects().filter((o) => (o.side === side || !o.side) && (/^(Vertebra [CT]\d+|Clavicle|Manubrium of sternum|Body of sternum)$/.test(o.base) || RIBS.test(o.base)));
	const s = segOf(scap, null); if (!s) return null;
	// poros vertikal melalui sudut lateral (glenoid): ujung terjauh dari garis tengah
	const lat: V3 = Math.abs(s.a[0]) > Math.abs(s.b[0]) ? s.a : s.b;
	const b: PBone = { id: "scap", objs: scap, a: lat, b: [lat[0] * 0.2, lat[1], lat[2]], parent: "root", blend: 0.02 };
	const bones = [ROOT(), b, ...[mkBone("hum", byName("Humerus", side), "scap", lat, 0.03)].filter((x): x is PBone => !!x)];
	const { lo, hi } = bounds(bones, 0.06);
	const rig: Rig = { key, side, bones, lo, hi, fix, skin: /^(Scapular region|Infrascapular region|Interscapular region|Triangle of auscultation|Deltoid region|Lateral region of thorax|Vertebral region)$/ }; RIGS.set(key, rig); return rig;
}

// ================================================================ bobot verteks
interface W { vi: Uint32Array; ba: Uint8Array; bb: Uint8Array; w: Float32Array }
const WCACHE = new Map<string, W>();
function sstep(a: number, b: number, x: number) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
/** Kisi titik tulang jangkar (diam) untuk jarak terdekat cepat. */
const FGRID = new Map<string, { g: Map<number, number[]> }>();
function fixGrid(rig: Rig, rest0: (o: AObj) => Float32Array | null) {
	const ex = FGRID.get(rig.key); if (ex) return ex;
	const g = new Map<number, number[]>(); const H = 0.02;
	for (const o of rig.fix) { const P = rest0(o); if (!P) continue; const step = Math.max(1, Math.floor(o.vn / 400)); for (let v = o.v0; v < o.v0 + o.vn; v += step) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; const k = ((Math.floor(x / H) + 512) * 1024 + (Math.floor(y / H) + 512)) * 1024 + (Math.floor(z / H) + 512); let a = g.get(k); if (!a) { a = []; g.set(k, a); } a.push(x, y, z); } }
	const r = { g }; FGRID.set(rig.key, r); return r;
}
function fixDist(G: Map<number, number[]>, x: number, y: number, z: number): number {
	const H = 0.02; const cx = Math.floor(x / H), cy = Math.floor(y / H), cz = Math.floor(z / H); let best = Infinity;
	for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const a = G.get(((cx + i + 512) * 1024 + (cy + j + 512)) * 1024 + (cz + k + 512)); if (!a) continue; for (let q = 0; q < a.length; q += 3) { const d = (a[q] - x) ** 2 + (a[q + 1] - y) ** 2 + (a[q + 2] - z) ** 2; if (d < best) best = d; } }
	return best;
}
let REST_OF: (o: AObj) => Float32Array | null = () => null;
/** Sumber posisi diam untuk tulang jangkar (diisi oleh pemanggil: sysGeo). */
export function setRestSource(f: (o: AObj) => Float32Array | null) { REST_OF = f; }
function weights(rig: Rig, sysId: string, rest: Float32Array, ov: Uint16Array, objs: AObj[]): W {
	const key = rig.key + ":" + sysId + ":" + rest.length; const ex = WCACHE.get(key); if (ex) return ex;
	const FG = fixGrid(rig, REST_OF).g;
	const B = rig.bones; const nb = B.length; const idx = new Map(B.map((b, i) => [b.id, i]));
	const own = new Map<number, number>(); B.forEach((b, i) => b.objs.forEach((o) => own.set(o.i, i)));
	const kids: number[][] = B.map(() => []); B.forEach((b, i) => { if (b.parent && idx.has(b.parent)) kids[idx.get(b.parent)!].push(i); });
	const dirs = B.map((b) => vnorm(vsub(b.b, b.a)));
	const vi: number[] = [], ba: number[] = [], bb: number[] = [], ww: number[] = [];
	const [lx, ly, lz] = rig.lo, [hx, hy, hz] = rig.hi; const sgn = rig.side === "l" ? 1 : -1;
	const n = rest.length / 3;
	// objek yang ikut bergerak: tulang milik kerangka, regio kulit anggota gerak, dan objek lain yang pusatnya lebih dekat ke tulang bergerak daripada ke jangkar
	const segD = (x: number, y: number, z: number) => { let bd = Infinity; for (let k = 0; k < nb; k++) { if (B[k].fixed) continue; const b = B[k]; const ax = b.b[0] - b.a[0], ay = b.b[1] - b.a[1], az = b.b[2] - b.a[2]; const L2 = ax * ax + ay * ay + az * az || 1e-9; let t = ((x - b.a[0]) * ax + (y - b.a[1]) * ay + (z - b.a[2]) * az) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = (x - b.a[0] - ax * t) ** 2 + (y - b.a[1] - ay * t) ** 2 + (z - b.a[2] - az * t) ** 2; if (d < bd) bd = d; } return bd; };
	const part = objs.map((o) => {
		if (own.has(o.i)) return true;
		if (o.side && o.side !== rig.side) return false;
		if (o.sys === "9") return rig.skin.test(o.base);
		const c = o.c; if (c[0] < lx || c[0] > hx || c[1] < ly || c[1] > hy || c[2] < lz || c[2] > hz) return false;
		return segD(c[0], c[1], c[2]) < (FG.size ? fixDist(FG, c[0], c[1], c[2]) : Infinity);
	});
	for (let v = 0; v < n; v++) {
		const x = rest[v * 3], y = rest[v * 3 + 1], z = rest[v * 3 + 2];
		if (x < lx || x > hx || y < ly || y > hy || z < lz || z > hz) continue;
		if (x * sgn < 0.01) continue; // sisi tubuh yang benar saja
		if (!part[ov[v]]) continue;
		const o = objs[ov[v]]; let bi = o ? own.get(o.i) ?? -1 : -1;
		if (bi < 0) {
			let bd = Infinity;
			for (let k = 0; k < nb; k++) {
				if (B[k].fixed) continue;
				const b = B[k]; const ax = b.b[0] - b.a[0], ay = b.b[1] - b.a[1], az = b.b[2] - b.a[2]; const L2 = ax * ax + ay * ay + az * az || 1e-9;
				let t = ((x - b.a[0]) * ax + (y - b.a[1]) * ay + (z - b.a[2]) * az) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
				const dx = x - (b.a[0] + ax * t), dy = y - (b.a[1] + ay * t), dz = z - (b.a[2] + az * t); const d = dx * dx + dy * dy + dz * dz;
				if (d < bd) { bd = d; bi = k; }
			}
			if (bd > 0.09 * 0.09) continue;
			if (FG.size && fixDist(FG, x, y, z) < bd) continue; // lebih dekat ke tulang jangkar → diam
		}
		if (bi < 0) continue;
		const b = B[bi]; let a = bi, c = bi, w = 1;
		// campuran dengan induk di sendi tulang ini
		if (b.parent && idx.has(b.parent) && b.blend > 0) {
			const s = (x - b.a[0]) * dirs[bi][0] + (y - b.a[1]) * dirs[bi][1] + (z - b.a[2]) * dirs[bi][2];
			if (s < b.blend) { a = idx.get(b.parent)!; c = bi; w = sstep(-b.blend, b.blend, s); }
		}
		// campuran dengan anak bila dekat sendi anak (sisi induk)
		if (a === c) {
			for (const k of kids[bi]) {
				const kb = B[k]; const s = (x - kb.a[0]) * dirs[k][0] + (y - kb.a[1]) * dirs[k][1] + (z - kb.a[2]) * dirs[k][2];
				const lat = Math.hypot(x - kb.a[0] - dirs[k][0] * s, y - kb.a[1] - dirs[k][1] * s, z - kb.a[2] - dirs[k][2] * s);
				if (s > -kb.blend && lat < kb.blend * 3 + 0.01) { a = bi; c = k; w = sstep(-kb.blend, kb.blend, s); break; }
			}
		}
		if (B[a].fixed && B[c].fixed) continue;
		vi.push(v); ba.push(a); bb.push(c); ww.push(w);
	}
	const r: W = { vi: Uint32Array.from(vi), ba: Uint8Array.from(ba), bb: Uint8Array.from(bb), w: Float32Array.from(ww) };
	WCACHE.set(key, r); return r;
}

// ================================================================ pose → matriks per tulang
function boneMats(rig: Rig, spec: PoseSpec, toward: (b: PBone) => V3, abdTo?: (b: PBone) => V3): THREE.Matrix4[] {
	const B = rig.bones; const idx = new Map(B.map((b, i) => [b.id, i]));
	const M: THREE.Matrix4[] = B.map(() => new THREE.Matrix4());
	const done = new Uint8Array(B.length);
	const sgn = rig.side === "l" ? 1 : -1;
	const local = (b: PBone): THREE.Matrix4 => {
		const s = spec[b.id]; const m = new THREE.Matrix4(); if (!s || b.fixed) return m;
		const c = new THREE.Vector3(...b.a); const dir = vnorm(vsub(b.b, b.a));
		const R = new THREE.Matrix4();
		const rot = (axis: V3, deg: number) => { if (!deg || vlen(axis) < 1e-6) return; R.premultiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...vnorm(axis)), (deg * Math.PI) / 180)); };
		if (s.twist) rot(dir, s.twist * sgn);
		if (s.abd && abdTo) rot(vcross(dir, abdTo(b)), s.abd);
		if (s.flex) rot(vcross(dir, toward(b)), s.flex);
		m.makeTranslation(c.x, c.y, c.z).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
		return m;
	};
	const world = (i: number): THREE.Matrix4 => {
		if (done[i]) return M[i];
		const b = B[i]; const L = local(b);
		if (b.parent && idx.has(b.parent)) M[i].copy(world(idx.get(b.parent)!)).multiply(L); else M[i].copy(L);
		done[i] = 1; return M[i];
	};
	B.forEach((_b, i) => world(i));
	return M;
}
/** Fungsi pose untuk `Atlas3D.setPose` — `toward` = arah fleksi per tulang. */
export function poseFn(rig: Rig, spec: PoseSpec, toward: (b: PBone) => V3, abdTo?: (b: PBone) => V3) {
	const M = boneMats(rig, spec, toward, abdTo);
	const E = M.map((m) => m.elements);
	return (sysId: string, out: Float32Array, nout: Float32Array, rest: Float32Array, nrest: Float32Array, ov: Uint16Array, objs: AObj[]) => {
		const W = weights(rig, sysId, rest, ov, objs);
		for (let q = 0; q < W.vi.length; q++) {
			const v = W.vi[q] * 3; const x = rest[v], y = rest[v + 1], z = rest[v + 2]; const nx = nrest[v], ny = nrest[v + 1], nz = nrest[v + 2];
			const a = E[W.ba[q]], b = E[W.bb[q]], w = W.w[q], u = 1 - w;
			const ax = a[0] * x + a[4] * y + a[8] * z + a[12], ay = a[1] * x + a[5] * y + a[9] * z + a[13], az = a[2] * x + a[6] * y + a[10] * z + a[14];
			const bx = b[0] * x + b[4] * y + b[8] * z + b[12], by = b[1] * x + b[5] * y + b[9] * z + b[13], bz = b[2] * x + b[6] * y + b[10] * z + b[14];
			out[v] = ax * u + bx * w; out[v + 1] = ay * u + by * w; out[v + 2] = az * u + bz * w;
			let mx = (a[0] * nx + a[4] * ny + a[8] * nz) * u + (b[0] * nx + b[4] * ny + b[8] * nz) * w;
			let my = (a[1] * nx + a[5] * ny + a[9] * nz) * u + (b[1] * nx + b[5] * ny + b[9] * nz) * w;
			let mz = (a[2] * nx + a[6] * ny + a[10] * nz) * u + (b[2] * nx + b[6] * ny + b[10] * nz) * w;
			const l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
			nout[v] = mx; nout[v + 1] = my; nout[v + 2] = mz;
		}
	};
}
/** Arah fleksi bawaan posisi anatomis: lengan/tangan/jari → depan (+z); ibu jari → medial-depan; tungkai: lutut → belakang, kaki & jari kaki → bawah. */
export function flexToward(rig: Rig) {
	const med: V3 = [rig.side === "l" ? -1 : 1, 0, 0];
	return (b: PBone): V3 => {
		if (b.id === "m1" || b.id === "p1" || b.id === "d1") return rig.key.startsWith("arm") ? vnorm(vadd(med, [0, 0, 0.9])) : [0, -1, 0];
		if (b.id === "shank") return [0, 0, -1];
		if (b.id === "foot" || /^t\d$/.test(b.id)) return [0, -1, 0];
		if (b.id === "scap") return [0, 0, -1];
		return [0, 0, 1];
	};
}
/** Arah abduksi: menjauhi garis tengah tubuh (lengan) / menjauhi jari kedua (jari kaki). */
export function abdToward(rig: Rig) {
	const lat: V3 = [rig.side === "l" ? 1 : -1, 0, 0];
	return (b: PBone): V3 => (/^t[12]$/.test(b.id) || b.id === "p1" ? [-lat[0], 0, 0] : lat);
}
/** Sudut antar tulang (derajat) — untuk catatan. */
export const angleDeg = (a: V3, b: V3) => (Math.acos(Math.max(-1, Math.min(1, vdot(vnorm(a), vnorm(b))))) * 180) / Math.PI;
