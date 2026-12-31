/**
 * MedPro 2.1 — Pustaka 3D bersama (three.js, semua geometri prosedural — tanpa file model eksternal):
 * material gaya Neo-Braun (matte off-white, aluminium anodized, charcoal + aksen oranye/kobalt/kuning/merah),
 * model alat medis untuk "pickup & inspect 360°", manekin pasien, figur anatomi dari model Z-Anatomy yang sudah
 * dibundel (otot + tulang), dan penampil mini dengan rotasi/zoom & pembersihan memori.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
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
