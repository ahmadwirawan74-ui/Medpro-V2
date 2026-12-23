/**
 * MedPro 2.1 — Pustaka 3D bersama (three.js, semua geometri prosedural — tanpa file model eksternal):
 * material gaya Neo-Braun (matte off-white, aluminium anodized, charcoal + aksen oranye/kobalt/kuning/merah),
 * model alat medis untuk "pickup & inspect 360°", manekin pasien, figur anatomi dari model Z-Anatomy yang sudah
 * dibundel (otot + tulang), dan penampil mini dengan rotasi/zoom & pembersihan memori.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { palette, sysGeo, systems } from "./anat3d-store";
import { saatLepas } from "./ui/lepas";
import { lepasLUT } from "./gl-lepas";

export const C = { white: 0xecece8, warm: 0xd8d8d4, alu: 0xc4c7cc, char: 0x1e2022, orange: 0xff5500, cobalt: 0x1d5bff, yellow: 0xffb800, red: 0xe62e2d, wood: 0xb07a4a, woodD: 0x8a5a33, rubber: 0x2a2c2e, steel: 0xa9adb3, skin: 0xe2b896, glass: 0x9fd7ff };
const MATS = new Map<string, THREE.Material>();
export function mat(color: number, o: { rough?: number; metal?: number; emissive?: number; ei?: number; transparent?: boolean; opacity?: number } = {}): THREE.MeshStandardMaterial {
	const k = `${color}|${o.rough ?? 0.7}|${o.metal ?? 0}|${o.emissive ?? 0}|${o.ei ?? 0}|${o.opacity ?? 1}`;
	const m = MATS.get(k); if (m) return m as THREE.MeshStandardMaterial;
	const n = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 0, transparent: !!o.transparent || (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1 });
	MATS.set(k, n); return n;
}
export const box = (w: number, h: number, d: number, m: THREE.Material, r = 0.01) => new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d), m);
export const cyl = (rt: number, rb: number, h: number, m: THREE.Material, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
export const sph = (r: number, m: THREE.Material, seg = 20) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)), m);
export const tor = (r: number, t: number, m: THREE.Material, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 40, arc), m);
export function tube(pts: [number, number, number][], r: number, m: THREE.Material) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); return new THREE.Mesh(new THREE.TubeGeometry(c, 48, r, 10, false), m); }
export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
export function group(...kids: THREE.Object3D[]) { const g = new THREE.Group(); for (const k of kids) g.add(k); return g; }

/** Tekstur kanvas (label teks, layar dot-matrix, jam). */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
	const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!; draw(g);
	const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ------------------------------------------------------------------ alat medis (prosedural)
export function toolModel(id: string): THREE.Group {
	const W = mat(C.white, { rough: 0.55 }), A = mat(C.alu, { rough: 0.35, metal: 0.6 }), K = mat(C.char, { rough: 0.5 }), O = mat(C.orange, { rough: 0.45 }), B = mat(C.cobalt, { rough: 0.45 }), Y = mat(C.yellow, { rough: 0.45 }), R = mat(C.red, { rough: 0.45 }), S = mat(C.steel, { rough: 0.25, metal: 0.85 }), Rb = mat(C.rubber, { rough: 0.8 });
	const scr = (w: number, h: number, txt: string, col = "#7CFF9E") => { const t = canvasTex(256, 128, (g) => { g.fillStyle = "#050505"; g.fillRect(0, 0, 256, 128); g.fillStyle = col; g.font = "bold 54px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 66); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); };
	switch (id) {
		case "stetoskop": return group(at(cyl(0.035, 0.035, 0.012, A, 32), 0, 0, 0, Math.PI / 2), at(cyl(0.03, 0.03, 0.004, K, 32), 0, 0, 0.008, Math.PI / 2), at(cyl(0.02, 0.016, 0.02, A), 0.045, 0, 0, 0, 0, Math.PI / 2), at(sph(0.022, A), 0.06, 0, 0), tube([[0.06, 0, 0], [0.1, 0.06, 0], [0.05, 0.16, 0], [0, 0.22, 0], [-0.02, 0.3, 0]], 0.006, K), tube([[-0.02, 0.3, 0], [-0.07, 0.36, 0], [-0.08, 0.44, 0]], 0.005, S), tube([[-0.02, 0.3, 0], [0.03, 0.36, 0], [0.04, 0.44, 0]], 0.005, S), at(sph(0.01, O), -0.08, 0.45, 0), at(sph(0.01, O), 0.04, 0.45, 0));
		case "tensimeter": { const g = group(at(box(0.22, 0.09, 0.012, B, 0.004), 0, 0, 0), at(cyl(0.045, 0.045, 0.02, W, 32), 0.03, 0.1, 0.02, Math.PI / 2), at(cyl(0.04, 0.04, 0.004, mat(0xfafafa)), 0.03, 0.1, 0.031, Math.PI / 2), at(box(0.004, 0.034, 0.002, R, 0), 0.03, 0.113, 0.034, 0, 0, -0.6), tube([[0.03, 0.06, 0.02], [0.06, 0.02, 0.02], [0.1, -0.02, 0.01]], 0.004, Rb), tube([[0.1, -0.02, 0.01], [0.15, -0.06, 0.02], [0.17, -0.1, 0.02]], 0.004, Rb), at(sph(0.03, Rb), 0.18, -0.14, 0.02), at(cyl(0.008, 0.008, 0.02, A), 0.18, -0.105, 0.02)); g.children[4].scale.y = 0.6; return g; }
		case "termometer": return group(at(box(0.024, 0.13, 0.012, W, 0.005), 0, 0, 0), at(cyl(0.003, 0.003, 0.03, S), 0, -0.08, 0), at(scr(0.018, 0.012, "36.8"), 0, 0.03, 0.0065), at(cyl(0.005, 0.005, 0.004, O), 0, -0.02, 0.006, Math.PI / 2));
		case "oksimeter": return group(at(box(0.06, 0.035, 0.04, W, 0.012), 0, 0.02, 0), at(box(0.06, 0.03, 0.04, mat(C.warm), 0.012), 0, -0.014, 0), at(scr(0.04, 0.018, "98 ♥72", "#ffffff"), 0, 0.038, 0.0, -Math.PI / 2), at(cyl(0.005, 0.005, 0.004, O), 0.024, 0.038, 0.012, 0));
		case "penlight": return group(at(cyl(0.008, 0.008, 0.13, A), 0, 0, 0), at(cyl(0.009, 0.009, 0.02, K), 0, 0.075, 0), at(sph(0.006, mat(0xfff7c2, { emissive: 0xfff2a8, ei: 1.2 })), 0, 0.086, 0), at(box(0.004, 0.04, 0.006, O, 0.002), 0.009, 0.02, 0));
		case "palurefleks": return group(at(cyl(0.006, 0.006, 0.22, S), 0, 0, 0), at(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 3), O), 0, 0.12, 0, 0, 0, Math.PI / 2), at(cyl(0.012, 0.012, 0.03, Rb), 0.025, 0.12, 0, 0, 0, Math.PI / 2));
		case "garputala": return group(at(cyl(0.006, 0.006, 0.08, S), 0, -0.04, 0), at(box(0.012, 0.13, 0.006, S, 0.002), -0.014, 0.07, 0), at(box(0.012, 0.13, 0.006, S, 0.002), 0.014, 0.07, 0), at(tor(0.014, 0.006, S, Math.PI), 0, 0.005, 0, 0, 0, Math.PI), at(sph(0.012, A), 0, -0.085, 0));
		case "otoskop": return group(at(cyl(0.016, 0.016, 0.12, K), 0, -0.04, 0), at(cyl(0.016, 0.016, 0.01, O), 0, -0.1, 0), at(box(0.05, 0.04, 0.04, W, 0.01), 0, 0.04, 0), at(new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 20), mat(0x111111)), 0, 0.04, 0.045, Math.PI / 2), at(cyl(0.014, 0.014, 0.004, mat(C.glass, { opacity: 0.5 })), 0, 0.04, -0.022, Math.PI / 2));
		case "oftalmoskop": return group(at(cyl(0.016, 0.016, 0.12, K), 0, -0.04, 0), at(box(0.05, 0.065, 0.025, W, 0.01), 0, 0.05, 0), at(cyl(0.006, 0.006, 0.004, mat(0x111111)), 0, 0.065, 0.013, Math.PI / 2), at(cyl(0.012, 0.012, 0.004, O), 0.026, 0.045, 0, 0, 0, Math.PI / 2));
		case "bvm": return group(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), mat(0x8bc4ff, { opacity: 0.75, rough: 0.3 })), 0, 0, 0), at(cyl(0.02, 0.02, 0.05, W), 0.085, 0, 0, 0, 0, Math.PI / 2), at(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.05, 24), mat(0xeaf6ff, { opacity: 0.6 })), 0.14, 0, 0, 0, 0, -Math.PI / 2), at(cyl(0.01, 0.01, 0.06, B), -0.08, 0, 0, 0, 0, Math.PI / 2), at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), mat(0x6ee7b7, { opacity: 0.5 })), -0.15, 0, 0));
		case "torniket": return group(at(box(0.3, 0.004, 0.038, K, 0.002), 0, 0, 0), at(box(0.06, 0.02, 0.05, O, 0.006), 0.02, 0.012, 0), at(cyl(0.004, 0.004, 0.08, Rb), 0.02, 0.03, 0, 0, 0, Math.PI / 2));
		case "iv": return group(at(cyl(0.006, 0.006, 0.05, mat(0xffffff, { opacity: 0.7 })), 0, 0, 0), at(box(0.03, 0.01, 0.02, O, 0.003), 0, 0.03, 0), at(cyl(0.008, 0.008, 0.015, O), 0, 0.045, 0), at(cyl(0.0015, 0.0015, 0.05, S), 0, -0.05, 0));
		case "spuit": return group(at(cyl(0.01, 0.01, 0.09, mat(0xffffff, { opacity: 0.55, rough: 0.2 })), 0, 0, 0), at(cyl(0.006, 0.006, 0.07, W), 0, 0.075, 0), at(cyl(0.014, 0.014, 0.004, W), 0, 0.11, 0), at(cyl(0.0015, 0.0015, 0.035, S), 0, -0.065, 0), at(cyl(0.009, 0.009, 0.03, mat(0xff8a8a, { opacity: 0.8 })), 0, -0.02, 0));
		case "gunting": return group(at(box(0.012, 0.11, 0.004, S, 0.002), -0.006, 0.05, 0, 0, 0, 0.12), at(box(0.012, 0.11, 0.004, S, 0.002), 0.006, 0.05, 0.003, 0, 0, -0.12), at(tor(0.018, 0.005, O), -0.022, -0.03, 0), at(tor(0.018, 0.005, O), 0.022, -0.03, 0.003));
		case "stopwatch": return group(at(cyl(0.045, 0.045, 0.02, W, 40), 0, 0, 0, Math.PI / 2), at(cyl(0.006, 0.006, 0.02, O), 0, 0.055, 0), at(tor(0.008, 0.003, A), 0, 0.07, 0), at(scr(0.05, 0.022, "00:30"), 0, 0, 0.011));
		case "spatel": return group(at(box(0.018, 0.15, 0.002, mat(0xe8d3a8), 0.006), 0, 0, 0));
		case "pita": return group(at(cyl(0.035, 0.035, 0.016, Y, 32), 0, 0, 0, Math.PI / 2), at(box(0.12, 0.012, 0.001, mat(0xffffff), 0), 0.08, -0.02, 0));
		case "timbangan": return group(at(box(0.3, 0.03, 0.3, W, 0.03), 0, 0, 0), at(scr(0.08, 0.03, "62.5"), 0, 0.016, 0.1, -Math.PI / 2), at(box(0.28, 0.002, 0.18, mat(0xdcdcd8), 0.001), 0, 0.016, -0.03));
		case "masker": return group(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xeaf6ff, { opacity: 0.65 })), 0, 0, 0, Math.PI / 2), at(cyl(0.012, 0.012, 0.03, B), 0, 0, -0.03, Math.PI / 2));
		default: return group(at(box(0.09, 0.06, 0.03, W, 0.01), 0, 0, 0), at(cyl(0.008, 0.008, 0.004, O), 0.03, 0.015, 0.016, Math.PI / 2), at(scr(0.05, 0.02, "MP"), -0.01, 0.005, 0.0155));
	}
}

// ------------------------------------------------------------------ manekin (pasien / cadangan figur anatomi)
export function mannequin(color = C.skin): THREE.Group {
	const M = mat(color, { rough: 0.75 });
	const g = new THREE.Group();
	const cap = (r: number, l: number) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), M);
	const part = (name: string, o: THREE.Object3D) => { o.name = name; o.userData.region = name; g.add(o); return o; };
	part("kepala", at(sph(0.105, M, 24), 0, 1.62, 0)).scale.set(0.9, 1.05, 1);
	part("leher", at(cyl(0.05, 0.055, 0.1, M), 0, 1.5, 0));
	part("dada", at(box(0.36, 0.3, 0.2, M, 0.08), 0, 1.3, 0));
	part("perut", at(box(0.32, 0.26, 0.18, M, 0.08), 0, 1.03, 0));
	part("panggul", at(box(0.34, 0.14, 0.19, M, 0.06), 0, 0.85, 0));
	for (const sx of [-1, 1]) {
		part(sx < 0 ? "lengan kanan" : "lengan kiri", at(cap(0.045, 0.26), sx * 0.23, 1.25, 0, 0, 0, sx * 0.08));
		part(sx < 0 ? "lengan kanan" : "lengan kiri", at(cap(0.038, 0.24), sx * 0.26, 0.95, 0.02, 0, 0, sx * 0.05));
		part(sx < 0 ? "tungkai kanan" : "tungkai kiri", at(cap(0.065, 0.36), sx * 0.09, 0.58, 0));
		part(sx < 0 ? "tungkai kanan" : "tungkai kiri", at(cap(0.05, 0.36), sx * 0.09, 0.2, 0));
		part(sx < 0 ? "tungkai kanan" : "tungkai kiri", at(box(0.09, 0.05, 0.22, M, 0.02), sx * 0.09, 0.02, 0.05));
	}
	return g;
}

/** Figur anatomi berdiri dari model Z-Anatomy yang dibundel (sistem otot "4" + tulang "1"), diskalakan ke tinggi `h`. */
export function anatFigure(h = 1.7, sysIds = ["4", "1"]): THREE.Group | null {
	try {
		const g = new THREE.Group();
		const pal = palette();
		for (const id of sysIds) {
			const s = systems().find((x) => x.id === id); if (!s) continue;
			const geo0 = sysGeo(id);
			const keep = s.objs.map((o) => !o.defHidden);
			const idx: number[] = [];
			s.objs.forEach((o, k) => { if (!keep[k]) return; for (let t = o.t0 * 3; t < (o.t0 + o.tn) * 3; t++) idx.push(geo0.idx[t]); });
			const col = new Float32Array(s.nv * 3); const lin = new THREE.Color();
			for (let v = 0; v < s.nv; v++) { const p = pal[geo0.pal[v]] ?? pal[0]; lin.setRGB(p.c[0], p.c[1], p.c[2], THREE.SRGBColorSpace); col[v * 3] = lin.r; col[v * 3 + 1] = lin.g; col[v * 3 + 2] = lin.b; }
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.BufferAttribute(geo0.pos, 3));
			geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
			geo.setIndex(idx); geo.computeVertexNormals();
			g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 })));
		}
		if (!g.children.length) return null;
		// orientasi: sumbu terpanjang dijadikan vertikal
		const bb = new THREE.Box3().setFromObject(g); const sz = bb.getSize(new THREE.Vector3());
		if (sz.z > sz.y && sz.z > sz.x) g.rotation.x = -Math.PI / 2;
		const wrap = new THREE.Group(); wrap.add(g);
		const bb2 = new THREE.Box3().setFromObject(wrap); const s2 = bb2.getSize(new THREE.Vector3());
		const k = h / s2.y; wrap.scale.setScalar(k);
		const bb3 = new THREE.Box3().setFromObject(wrap); const c3 = bb3.getCenter(new THREE.Vector3());
		wrap.position.set(-c3.x, -bb3.min.y, -c3.z);
		const out = new THREE.Group(); out.add(wrap); return out;
	} catch { return null; }
}

export function disposeTree(o: THREE.Object3D) {
	o.traverse((x) => { const m = x as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; if (mm && !Array.isArray(mm) && !MATS_HAS(mm)) { const t = (mm as THREE.MeshBasicMaterial).map; t?.dispose(); mm.dispose(); } });
}
const MATS_HAS = (m: THREE.Material) => { for (const v of MATS.values()) if (v === m) return true; return false; };

export function webglOk(): boolean { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } }

/** Penampil mini: satu objek, putar otomatis, seret untuk memutar 360°, roda/pinch untuk zoom. Membersihkan diri saat elemen dilepas. */
export function miniViewer(host: HTMLElement, obj: THREE.Object3D, o: { h?: number; auto?: boolean; bg?: number; onPick?: (name: string) => void } = {}) {
	const wrap = host.createDiv("mp-mini3d");
	wrap.style.height = `${o.h ?? 240}px`;
	if (!webglOk()) { wrap.setText("Perangkat tidak mendukung WebGL — tampilan 3D dinonaktifkan."); wrap.addClass("is-off"); return { stop: () => {} }; }
	const r = new THREE.WebGLRenderer({ antialias: true, alpha: o.bg === undefined });
	r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputColorSpace = THREE.SRGBColorSpace;
	wrap.appendChild(r.domElement);
	const sc = new THREE.Scene(); if (o.bg !== undefined) sc.background = new THREE.Color(o.bg);
	sc.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.6));
	const dl = new THREE.DirectionalLight(0xffffff, 1.8); dl.position.set(1, 2, 2); sc.add(dl);
	const pivot = new THREE.Group(); pivot.add(obj); sc.add(pivot);
	const bb = new THREE.Box3().setFromObject(obj); const ctr = bb.getCenter(new THREE.Vector3()); const rad = bb.getSize(new THREE.Vector3()).length() / 2 || 0.1;
	obj.position.sub(ctr);
	const cam = new THREE.PerspectiveCamera(35, 1, rad / 50, rad * 50);
	let dist = rad / Math.tan((35 * Math.PI) / 360) * 1.25, yaw = 0.6, pitch = 0.25, drag = false, lx = 0, ly = 0, auto = o.auto !== false, raf = 0, idle = 0;
	const size = () => { const w = wrap.clientWidth || 300, h = wrap.clientHeight || 240; r.setSize(w, h, false); r.domElement.style.width = "100%"; r.domElement.style.height = "100%"; cam.aspect = w / h; cam.updateProjectionMatrix(); };
	size(); const ro = new ResizeObserver(size); ro.observe(wrap); saatLepas(wrap, () => ro.disconnect());
	const el = r.domElement; el.style.touchAction = "none";
	const pts = new Map<number, [number, number]>(); let pinch0 = 0;
	el.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = true; lx = e.clientX; ly = e.clientY; auto = false; el.setPointerCapture(e.pointerId); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
	el.addEventListener("pointermove", (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) dist = Math.max(rad * 0.8, Math.min(rad * 12, dist * (pinch0 / d))); pinch0 = d; return; } if (!drag) return; yaw += (e.clientX - lx) * 0.01; pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - ly) * 0.01)); lx = e.clientX; ly = e.clientY; });
	const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (!pts.size) { drag = false; idle = performance.now(); } pinch0 = 0; };
	el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
	el.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.max(rad * 0.8, Math.min(rad * 12, dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
	if (o.onPick) { const rc = new THREE.Raycaster(); el.addEventListener("click", (e) => { const b = el.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); const h = rc.intersectObject(obj, true)[0]; let n: THREE.Object3D | null | undefined = h?.object; while (n && !n.userData.region) n = n.parent; if (n?.userData.region) o.onPick!(String(n.userData.region)); }); }
	const loop = () => {
		if (!wrap.isConnected) { stop(); return; }
		if (!auto && !drag && idle && performance.now() - idle > 4000) auto = o.auto !== false;
		if (auto) yaw += 0.006;
		cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(0, 0, 0);
		r.render(sc, cam); raf = requestAnimationFrame(loop);
	};
	const stop = () => { cancelAnimationFrame(raf); ro.disconnect(); lepasLUT(r, sc); disposeTree(sc); for (const m of MATS.values()) m.dispose(); /* material bersama: lepas kaitan ke renderer ini, tetap bisa dipakai lagi */ r.dispose(); r.forceContextLoss(); };
	raf = requestAnimationFrame(loop);
	return { stop };
}
