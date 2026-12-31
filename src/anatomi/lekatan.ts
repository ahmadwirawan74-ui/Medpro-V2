/**
 * Anatomy Lab — daerah perlekatan otot pada tulang.
 * Bentuk daerahnya berasal dari data Z-Anatomy (sisi kanan); sisi kiri adalah cerminnya. Merah untuk origo dan biru untuk insersio, sesuai kebiasaan atlas.
 */
import * as THREE from "three";
import { meshLekat, nameOf, objects, perlekatan, type AObj, type Lekat } from "../anat3d-store";
import { hadapkan } from "./adegan";
import type { Panggung } from "./panggung";
import { namaU } from "./tampil";
export const WARNA_O = "#e5484d", WARNA_I = "#2f6fed";
/** Tidak dipakai: tulangnya pada data sumber tidak cocok dengan buku anatomi. */
const SALAH = new Set(["Lateral pterygoid muscle"]);
let UNTUK: Lekat[] | null = null; const P1 = new Map<string, Lekat[]>(), P2 = new Map<string, Lekat[]>();
function siap() { const L = perlekatan(); if (UNTUK === L) return; UNTUK = L; P1.clear(); P2.clear(); TB.clear(); for (const x of L) { if (SALAH.has(x.otot)) continue; (P1.get(x.otot) ?? P1.set(x.otot, []).get(x.otot)!).push(x); for (const t of x.tulang) (P2.get(t) ?? P2.set(t, []).get(t)!).push(x); } }
/** Daerah yang pada data sumber ditulis untuk otot utuhnya, bukan untuk tiap kaput. Origo bersama pada epikondilus humeri dimiliki otot-otot yang memang berpangkal di sana. */
const UTUH: [RegExp, string, ("o" | "e")?][] = [[/ part of masseter$/, "Masseter"], [/pectoralis major muscle\)?$/, "Pectoralis major muscle", "e"], [/^Clavicular head of pectoralis major/, "Pectoralis major muscle", "o"], [/head of flexor carpi ulnaris$/, "Flexor carpi ulnaris"], [/head of adductor pollicis$/, "Adductor pollicis"], [/^Ulnar head of extensor carpi ulnaris$/, "Extensor carpi ulnaris"], [/^Humeral head of extensor carpi ulnaris$/, "Extensor carpi ulnaris", "e"], [/^Radial head of flexor digitorum superficialis$/, "Flexor digitorum superficialis"], [/^Humero-ulnar head of flexor digitorum superficialis$/, "Flexor digitorum superficialis", "e"],
	[/^(?:Medial head of gastrocnemius|Lateral head of gastrocnemius|Soleus muscle|Calcaneal tendon|Plantaris muscle)$/, "Triceps surae muscle", "e"], [/^(?:Iliacus muscle|Psoas major)$/, "Iliopsoas muscle", "e"], [/head of biceps femoris$/, "Biceps femoris muscle", "e"], [/^(?:Rectus femoris muscle|Vastus (?:lateralis|medialis|intermedius) muscle)$/, "Quadriceps femoris muscle", "e"], [/head of pronator teres$/, "Pronator teres", "e"], [/^Superficial head of pronator teres$/, "Pronator teres", "o"], [/part of deltoid muscle$/, "Deltoid muscle", "e"], [/head of biceps brachii$/, "Biceps brachii muscle", "e"], [/head of triceps brachii$/, "Triceps brachii muscle", "e"], [/^(?:Iliococcygeus muscle|Pubococcygeus muscle|Pubo-analis muscle)$/, "Levator ani"],
	[/^(?:Flexor carpi radialis|Palmaris longus muscle|Humeral head of flexor carpi ulnaris|Humero-ulnar head of flexor digitorum superficialis)$/, "Common flexor tendon", "o"], [/^(?:Extensor carpi radialis brevis|Extensor digitorum|Extensor digiti minimi|Humeral head of extensor carpi ulnaris)$/, "Common extensor tendon", "o"]];
const TB = new Map<string, Lekat[]>();
export function lekatOtot(otot: string): Lekat[] { siap(); let L = TB.get(otot); if (!L) { L = [...(P1.get(otot) ?? [])]; for (const [r, u, k] of UTUH) if (r.test(otot)) for (const x of P1.get(u) ?? []) if (!k || x.k === k) L.push(x); TB.set(otot, L); } return L; }
export const lekatTulang = (tulang: string): Lekat[] => (siap(), P2.get(tulang) ?? []);
/** Titik tengah daerah, ditarik ke titik permukaan terdekat supaya pinnya tidak melayang. */
function tengah(l: Lekat, sisi: "l" | "r"): [number, number, number] | null { const m = meshLekat(); if (!m) return null; const c = [0, 0, 0]; for (let v = l.v0; v < l.v0 + l.vn; v++) for (let k = 0; k < 3; k++) c[k] += m.pos[v * 3 + k] / l.vn; let b = -1, d = Infinity; for (let v = l.v0; v < l.v0 + l.vn; v++) { const q = (m.pos[v * 3] - c[0]) ** 2 + (m.pos[v * 3 + 1] - c[1]) ** 2 + (m.pos[v * 3 + 2] - c[2]) ** 2; if (q < d) { d = q; b = v; } } return b < 0 ? null : [m.pos[b * 3] * (sisi === "l" ? -1 : 1), m.pos[b * 3 + 1], m.pos[b * 3 + 2]]; }
export function buatLekat(L: Lekat[], sisi: "l" | "r", warna: (l: Lekat) => string): THREE.Mesh | null {
	const m = meshLekat(); if (!m || !L.length) return null; let nv = 0, ni = 0; for (const l of L) { nv += l.vn; ni += l.tn * 3; } const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), ix = new Uint32Array(ni); let a = 0, i = 0; const s = sisi === "l" ? -1 : 1, w = new THREE.Color();
	for (const l of L) { w.set(warna(l)); for (let v = 0; v < l.vn; v++) { const q = l.v0 + v, t = a + v; const nx = (m.nor[q * 4] / 127) * s, ny = m.nor[q * 4 + 1] / 127, nz = m.nor[q * 4 + 2] / 127; p[t * 3] = m.pos[q * 3] * s + nx * .0007; p[t * 3 + 1] = m.pos[q * 3 + 1] + ny * .0007; p[t * 3 + 2] = m.pos[q * 3 + 2] + nz * .0007; n[t * 3] = nx; n[t * 3 + 1] = ny; n[t * 3 + 2] = nz; c[t * 3] = w.r; c[t * 3 + 1] = w.g; c[t * 3 + 2] = w.b; } for (let k = 0; k < l.tn; k++) { const x = m.idx[(l.t0 + k) * 3] - l.v0 + a, y = m.idx[(l.t0 + k) * 3 + 1] - l.v0 + a, z = m.idx[(l.t0 + k) * 3 + 2] - l.v0 + a; ix[i++] = x; ix[i++] = s < 0 ? z : y; ix[i++] = s < 0 ? y : z; } a += l.vn; }
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(n, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
	const x = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); x.renderOrder = 2; return x;
}
/** Tampilkan origo dan insersio satu otot: tulangnya jelas, ototnya tembus. Mengembalikan pembersihnya, atau null bila tidak ada datanya. */
export function tampilLekat(P: Panggung, o: AObj): (() => void) | null {
	const L = lekatOtot(o.base); if (!L.length) return null; const s = o.side === "l" ? "l" : "r", v = P.v, tulang = new Set(L.flatMap((l) => l.tulang)), T = objects().filter((x) => tulang.has(x.base) && (!x.side || x.side === s)); P.hanya([o, ...T], false); const m = buatLekat(L, s, (l) => (l.k === "o" ? WARNA_O : WARNA_I)); if (!m) return null; v.addProp(m); v.setOpacity("4", .22); v.select(null);
	const pin = L.map((l) => { const c = tengah(l, s); return c ? { c, text: `${l.k === "o" ? "Origo" : "Insersio"}: ${[...new Set(l.tulang.map((b) => namaU(b)))].slice(0, 2).join(", ")}`, color: l.k === "o" ? WARNA_O : WARNA_I, id: "lk:" + l.v0 } : null; }).filter((x): x is NonNullable<typeof x> => !!x), pakai = pin.filter((x, i) => pin.findIndex((y) => y.text === x.text) === i); v.pins = [...v.pins.filter((x) => !x.id?.startsWith("lk:")), ...pakai]; hadapkan(P, o, Math.max(.07, o.r * 1.35)); v.requestRender();
	return () => { v.removeProp(m); v.pins = v.pins.filter((x) => !x.id?.startsWith("lk:")); v.setOpacity("4", 1); v.requestRender(); };
}
/** Semua otot yang melekat pada satu tulang, tiap otot satu warna. */
export function tampilLekatTulang(P: Panggung, o: AObj): { lepas: () => void; daftar: { otot: string; k: "o" | "e"; w: string }[] } | null {
	const L = lekatTulang(o.base); if (!L.length) return null; const s = o.side === "l" ? "l" : "r", O = [...new Set(L.map((l) => l.otot))].sort(), w = (l: Lekat) => `hsl(${l.k === "o" ? 356 : 216} ${62 + (O.indexOf(l.otot) % 3) * 12}% ${44 + (O.indexOf(l.otot) % 4) * 8}%)`; P.hanya([o]); const m = buatLekat(L, s, w); if (!m) return null; P.v.addProp(m); P.v.select(null);
	P.v.pins = [...P.v.pins.filter((x) => !x.id?.startsWith("lk:")), ...L.map((l) => { const c = tengah(l, s); return c ? { c, text: nameOf(l.otot), color: l.k === "o" ? WARNA_O : WARNA_I, id: "lk:" + l.v0 } : null; }).filter((x): x is NonNullable<typeof x> => !!x)]; P.v.requestRender(); return { lepas: () => { P.v.removeProp(m); P.v.pins = P.v.pins.filter((x) => !x.id?.startsWith("lk:")); P.v.requestRender(); }, daftar: L.map((l) => ({ otot: l.otot, k: l.k, w: w(l) })) };
}
