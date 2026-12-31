/**
 * Surgical Skills Lab — benda kecil di adegan: instrumen dari Alat Medis, jarum lengkung, benang, dan simpul.
 * Instrumen memakai model yang sama dengan Instrument Lab supaya bentuk, nama, dan rahangnya satu sumber.
 */
import * as THREE from "three";
import type { V3 } from "../inti/angka";
import type { Jarum, JenisJarum, Sikap } from "../inti/jarum";
import type { Lilitan } from "../inti/dunia";
import { bh, buang, type Model3 } from "../../il/bentuk";
import { buatModel } from "../../il/model";
import { JPUDAR } from "./lunak";

/** Salinan bahan untuk ruang latihan: bagian alat yang sangat dekat dengan kamera memudar supaya gagang tidak menutupi bidang kerja. */
const PUDAR = new Map<string, THREE.Material>(), UP = { value: JPUDAR };
function pudar(a: THREE.Material): THREE.Material { let m = PUDAR.get(a.uuid); if (m) return m; const milik = !!a.userData.sendiri; m = a.clone(); m.userData = { pudar: true, sendiri: milik }; m.transparent = true; m.depthWrite = false; m.onBeforeCompile = (s) => { s.uniforms.uPudar = UP; s.fragmentShader = `uniform vec2 uPudar;\n${s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a *= smoothstep(uPudar.x, uPudar.y, length(vViewPosition)) * .985 + .015;\n#undef OPAQUE\n#include <opaque_fragment>")}`; }; m.customProgramCacheKey = () => "sk-pudar"; if (!milik) PUDAR.set(a.uuid, m); return m; }
/** Kedalaman seluruh alat ditulis sebelum warnanya, jadi bagian yang memudar tidak memperlihatkan isi rahang dan engsel. */
let PRA: THREE.Material | null = null;
export const bahanPra = (): THREE.Material => { if (PRA) return PRA; const m = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: .5, polygonOffsetUnits: 1 }); m.onBeforeCompile = (s) => { s.uniforms.uPudar = UP; s.fragmentShader = `uniform vec2 uPudar;\n${s.fragmentShader.replace("void main() {", "void main() {\n\tif (smoothstep(uPudar.x, uPudar.y, 1. / gl_FragCoord.w) < .3) discard;")}`; }; m.customProgramCacheKey = () => "sk-pra"; return (PRA = m); };
export const lepasPudar = () => { for (const m of PUDAR.values()) m.dispose(); PUDAR.clear(); PRA?.dispose(); PRA = null; };
/** Satu jala yang memudar di dekat kamera, dengan kedalaman yang ditulis lebih dulu. */
export function pasangPudar(m: THREE.Mesh): { tembus(o: number): void; lepas(): void } { const b = pudar(m.material as THREE.Material), p = new THREE.Mesh(m.geometry, bahanPra()); m.material = b; m.frustumCulled = p.frustumCulled = false; m.renderOrder = 4; p.renderOrder = 3; p.userData.pra = true; m.add(p); return { /* yang samar digambar sesudah yang pekat, supaya tidak melubanginya */ tembus: (o) => { b.opacity = o; p.renderOrder = o < 1 ? 5 : 3; m.renderOrder = o < 1 ? 6 : 4; }, lepas: () => { b.dispose(); } }; }
const M4 = new THREE.Matrix4(), A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), C3 = new THREE.Vector3();

/** Satu instrumen. Titik kerjanya (mm dari pusat model) diletakkan tepat di `Sikap.p`. */
export class Alat3 {
	readonly grup = new THREE.Group(); readonly m: Model3; private bayang: THREE.Material[] = []; id: string;
	constructor(id: string, kerja: number, private bukaMaks = 1) { this.id = id; this.m = buatModel(id); this.m.akar.position.set(-kerja, 0, 0); this.grup.add(this.m.akar); const L: THREE.Mesh[] = []; this.grup.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh) L.push(x); }); for (const x of L) { x.castShadow = true; x.receiveShadow = true; pasangPudar(x); } }
	letak(s: Sikap) { this.grup.position.set(...s.p); this.grup.quaternion.set(...s.q); this.m.gerak[0]?.set(Math.min(1, s.buka) * this.bukaMaks); }
	/** Bayangan instruktur: bahan tembus satu warna. */
	hantu(warna: string, o = .32) { const b = new THREE.MeshStandardMaterial({ color: warna, transparent: true, opacity: o, roughness: .4, metalness: .1, depthWrite: false, emissive: warna, emissiveIntensity: .25 }); this.bayang.push(b); this.grup.traverse((x) => { const q = x as THREE.Mesh; if (q.isMesh) { if (q.userData.pra) { q.visible = false; return; } q.material = b; q.castShadow = false; q.receiveShadow = false; q.renderOrder = 6; } }); return this; }
	lepas() { this.grup.removeFromParent(); buang(this.m.akar); for (const b of this.bayang) b.dispose(); }
}
/** Titik kerja tiap instrumen: jarak dari pusat model ke tengah rahang yang menjepit. */
export const KERJA: Record<string, [number, number]> = { needle: [16.4, .8], chir: [70, 1], adson: [59, 1], anat: [70, 1], hecting: [19, 1], benang: [26, 1], mayo: [32, 1], iris: [17, 1], pean: [40, .8], mosquito: [30, .8] };

// ================================================================ jarum
/** Geometri jarum pada bidangnya sendiri: x arah pusat ke ujung, y arah maju. */
export function geoJarum(j: JenisJarum, seg: number): THREE.BufferGeometry {
	const R = j.L / ((j.sudut * Math.PI) / 180), n = Math.round(seg * 1.6), k = 12, P: number[] = [], N: number[] = [], I: number[] = [], tajam = j.ujung === "potong" || j.ujung === "potongbalik", tumpul = j.ujung === "tumpul", arah = j.ujung === "potongbalik" ? 1 : -1; // potong balik: sisi tajam di luar lengkung
	for (let i = 0; i <= n; i++) { const t = i / n, u = t * t * .25 * j.L + t * .75 * j.L, a = -u / R, c = Math.cos(a), s = Math.sin(a), r0 = j.r * (tumpul ? Math.min(1, Math.sqrt(Math.max(.0004, 1 - (1 - Math.min(1, u / (j.r * 1.15))) ** 2)) * (.7 + .3 * Math.min(1, u / 5))) : Math.min(1, .06 + (u / (tajam ? 4.6 : 6.5)) ** .8)), pk = Math.max(0, 1 - u / 6.5), pr = u > j.L - 3.4 ? 1 - (u - j.L + 3.4) / 3.4 * .12 : 1, r = r0 * pr; for (let q = 0; q <= k; q++) { const w = (q / k) * Math.PI * 2, cw = Math.cos(w), sw = Math.sin(w); /* badan pipih, ujung segitiga */ let x = cw * r * .96, z = sw * r * .9; if (tajam && pk > 0) { const g = ((w * arah + (arah > 0 ? 0 : Math.PI)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), m = (g + Math.PI / 3) % ((Math.PI * 2) / 3) - Math.PI / 3, f = .62 / Math.cos(m); x = x * (1 - pk) + cw * r * f * 1.7 * pk; z = z * (1 - pk) + sw * r * f * 1.7 * pk; } P.push(c * (R + x), s * (R + x), z); N.push(c * cw, s * cw, sw); } }
	for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) { const a = i * (k + 1) + q, b = a + k + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const c = P.length / 3, e = -j.L / R; P.push(Math.cos(e) * R, Math.sin(e) * R, 0); N.push(Math.sin(e), -Math.cos(e), 0); for (let q = 0; q < k; q++) I.push(c, n * (k + 1) + q + 1, n * (k + 1) + q); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export class Jarum3 {
	readonly benda: THREE.Mesh; private milik: THREE.Material | null = null;
	constructor(j: JenisJarum, seg = 40, hantu?: string) { const m = hantu ? (this.milik = new THREE.MeshStandardMaterial({ color: hantu, transparent: true, opacity: .5, emissive: hantu, emissiveIntensity: .4, depthWrite: false })) : bh("krom"); this.benda = new THREE.Mesh(geoJarum(j, seg), m); this.benda.castShadow = !hantu; this.benda.matrixAutoUpdate = false; this.benda.frustumCulled = false; if (hantu) this.benda.renderOrder = 7; }
	letak(J: Jarum) { A3.set(...J.e1); B3.set(...J.e2); C3.crossVectors(A3, B3); M4.makeBasis(A3, B3, C3).setPosition(J.C[0], J.C[1], J.C[2]); this.benda.matrix.copy(M4); this.benda.matrixWorldNeedsUpdate = true; }
	lepas() { this.benda.geometry.dispose(); this.milik?.dispose(); this.benda.removeFromParent(); }
}

// ================================================================ benang
/** Haluskan titik-titik menjadi lengkung rapat (Catmull-Rom sentripetal sederhana). */
export function lengkung(P: V3[], k: number): V3[] { const n = P.length; if (n < 3 || k < 2) return P; const O: V3[] = []; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)], lb = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), la = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || lb, ld = Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]) || lb, m = lb < .6 ? 1 : k, ka = Math.min(1, lb / la) * .5, kd = Math.min(1, lb / ld) * .5; for (let q = 0; q < m; q++) { const t = q / m, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2; O.push([0, 1, 2].map((e) => h0 * b[e] + h1 * ka * (c[e] - a[e]) + h2 * c[e] + h3 * kd * (d[e] - b[e])) as V3); } } O.push(P[n - 1]); return O; }

/** Haluskan patahan kecil pada titik benang tanpa menggeser kedua ujungnya. */
export function licin(P: V3[], n = 1): V3[] { let Q = P; for (let k = 0; k < n && Q.length > 2; k++) Q = Q.map((p, i) => (i && i < Q.length - 1 ? ([0, 1, 2].map((e) => (Q[i - 1][e] + p[e] * 2 + Q[i + 1][e]) / 4) as V3) : p)); return Q; }

/** Kumpulan pipa benang yang diperbarui tiap bingkai dalam satu geometri. */
export class Benang3 {
	readonly benda: THREE.Mesh; private P: Float32Array; private N: Float32Array; private C: Float32Array; private I: Uint32Array; private g = new THREE.BufferGeometry(); private nv = 0; private ni = 0; readonly m: THREE.MeshStandardMaterial; private cs: number[] = []; private sn: number[] = [];
	constructor(private maks: number, private seg: number, warna: string, o: { hantu?: boolean; kasar?: number } = {}) { const v = maks * (seg + 1); this.P = new Float32Array(v * 3); this.N = new Float32Array(v * 3); this.C = new Float32Array(v * 3); this.I = new Uint32Array(maks * seg * 6); for (let i = 0; i <= seg; i++) { this.cs.push(Math.cos((i / seg) * Math.PI * 2)); this.sn.push(Math.sin((i / seg) * Math.PI * 2)); } const g = this.g; g.setAttribute("position", new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("normal", new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("color", new THREE.BufferAttribute(this.C, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(this.I, 1).setUsage(THREE.DynamicDrawUsage)); this.m = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: o.kasar ?? .34, metalness: 0, envMapIntensity: .8, transparent: !!o.hantu, opacity: o.hantu ? .5 : 1, depthWrite: !o.hantu }); this.benda = new THREE.Mesh(g, this.m); this.benda.castShadow = !o.hantu; this.benda.receiveShadow = !o.hantu; this.benda.frustumCulled = false; this.warna.set(warna); }
	readonly warna = new THREE.Color(); mulai() { this.nv = 0; this.ni = 0; }
	/** Tambahkan satu pipa. `c` memberi warna per titik bila perlu. */
	tambah(Q: V3[], r: number, c?: THREE.Color | ((i: number, n: number) => THREE.Color), runcing = 0) {
		const n = Q.length, sg = this.seg, { P, N, C, I, cs, sn } = this; if (n < 2 || (this.nv / (sg + 1) + n) > this.maks) return; let nx = 0, ny = 0, nz = 1; const v0 = this.nv; for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], p = Q[i]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; if (!i) { if (Math.abs(tz) > .9) { nx = 1; nz = 0; } } let d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; d = Math.hypot(nx, ny, nz); if (d < 1e-5) { nx = -ty; ny = tx; nz = 0; d = Math.hypot(nx, ny) || 1; if (d === 1 && !nx && !ny) nx = 1; } nx /= d; ny /= d; nz /= d; const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, q = typeof c === "function" ? c(i, n) : (c ?? this.warna), rr = runcing && (i === n - 1 || i === 0) ? r * (1 - runcing * .5) : r; for (let k = 0; k <= sg; k++) { const x = cs[k], y = sn[k], o = this.nv * 3, ax = nx * x + bx * y, ay = ny * x + by * y, az = nz * x + bz * y; N[o] = ax; N[o + 1] = ay; N[o + 2] = az; P[o] = p[0] + ax * rr; P[o + 1] = p[1] + ay * rr; P[o + 2] = p[2] + az * rr; C[o] = q.r; C[o + 1] = q.g; C[o + 2] = q.b; this.nv++; } }
		for (let i = 0; i < n - 1; i++) for (let k = 0; k < sg; k++) { const a = v0 + i * (sg + 1) + k, b = a + sg + 1, o = this.ni; I[o] = a; I[o + 1] = a + 1; I[o + 2] = b; I[o + 3] = a + 1; I[o + 4] = b + 1; I[o + 5] = b; this.ni += 6; }
	}
	selesai() { const g = this.g; for (const k of ["position", "normal", "color"]) { const a = g.getAttribute(k) as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, this.nv * 3); a.needsUpdate = true; } const i = g.getIndex()!; i.clearUpdateRanges(); i.addUpdateRange(0, this.ni); i.needsUpdate = true; g.setDrawRange(0, this.ni); g.userData.nv = this.nv; }
	lepas() { this.g.dispose(); this.m.dispose(); this.benda.removeFromParent(); }
}

// ================================================================ simpul kecil di atas luka
/**
 * Garis tengah kedua untai sebuah simpul: tiap lilitan adalah sepasang untai yang saling berpilin, ditumpuk dari bawah ke atas.
 * u = arah dari sisi jarum ke sisi ekor. Lilitan yang tidak rata diputar, jadi simpul nenek tampak menyilang.
 */
export function untaiSimpul(L: Lilitan[], K: V3, u: [number, number], r: number, rapat = 1): { P: V3[]; Q: V3[]; atas: number } {
	const P: V3[] = [], Q: V3[] = []; let z = r * .9, sis = -1, put = 0; const au = Math.atan2(u[1], u[0]); L.forEach((l, k) => { const n = 2 * l.n + 1, w = (n * 1.02 + .8) * r * (2 - rapat), m = n * 5; if (k && !l.rata) put += .62 * (k % 2 ? 1 : -1); const c = Math.cos(au + put), s = Math.sin(au + put); for (let i = 0; i <= m; i++) { const t = i / m, x = (-1 + 2 * t) * w * sis, f = t * Math.PI * n + (k % 2 ? Math.PI : 0), y = Math.cos(f) * r * 1.02 * l.a, h = Math.sin(f) * r * 1.02 * (i && i < m ? 1 : .4), g = (p: number, q: number, e: number): V3 => [K[0] + p * c - q * s, K[1] + p * s + q * c, K[2] + z + e]; P.push(g(x, y, h)); Q.push(g(-x, -y, -h)); } sis = -sis; z += r * (2.7 - rapat * .5); }); return { P, Q, atas: z };
}
