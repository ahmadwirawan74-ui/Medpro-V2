/**
 * Penampil atlas 3D (three.js). Satu mesh gabungan per sistem agar ringan (sedikit draw call):
 * sorot = ubah warna verteks, sembunyikan/isolasi = susun ulang indeks, pilih = GPU picking (ID per verteks).
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { AObj, objects, palette, sysGeo, systems } from "./anat3d-store";

const SEL = new THREE.Color(0.08, 0.78, 0.95);
const MARK = new THREE.Color(1.0, 0.82, 0.18);

interface SysMesh {
	id: string; mesh: THREE.Mesh; pick: THREE.Mesh; geo: THREE.BufferGeometry; col: THREE.BufferAttribute;
	base: Float32Array; idxAll: Uint32Array; objs: AObj[]; hidden: Set<number>; opacity: number; mat: THREE.MeshStandardMaterial; ov: Uint16Array; pos: Float32Array;
}

export interface ViewerOpts { onPick?: (o: AObj | null, ev: { x: number; y: number }) => void; onHover?: (o: AObj | null) => void; mobile?: boolean }

const PICK_VS = `
attribute float pid;
varying vec3 vPid;
#include <clipping_planes_pars_vertex>
void main() {
	float id = pid;
	vPid = vec3(mod(id, 256.0), mod(floor(id / 256.0), 256.0), floor(id / 65536.0)) / 255.0;
	#include <begin_vertex>
	#include <project_vertex>
	#include <clipping_planes_vertex>
}`;
const PICK_FS = `
varying vec3 vPid;
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	gl_FragColor = vec4(vPid, 1.0);
}`;

export class Atlas3D {
	readonly canvas: HTMLCanvasElement;
	renderer: THREE.WebGLRenderer | null = null;
	scene = new THREE.Scene();
	pickScene = new THREE.Scene();
	camera: THREE.PerspectiveCamera;
	controls!: OrbitControls;
	sys = new Map<string, SysMesh>();
	visible = new Set<string>();
	selected: AObj | null = null;
	marked = new Set<number>();
	labels: HTMLElement | null = null;
	labelOn = true;
	/** Saat kuis: label disembunyikan agar tidak membocorkan jawaban. */
	quiz = false;
	/** Satu label untuk sekumpulan objek (topik/grup) agar label tidak bertumpuk. */
	groupLabel: { text: string; c: [number, number, number] } | null = null;
	altColors = false;
	/** Lapisan warna tambahan (mode klinis: luka bakar, dermatom, lesi). Dipanggil setelah warna dasar & sorot. */
	overlay: ((sysId: string, arr: Float32Array, objs: AObj[]) => void) | null = null;
	/** Penanda titik (mis. titik auskultasi) yang digambar di lapisan label. */
	pins: { c: [number, number, number]; text: string; color?: string; big?: boolean; id?: string; note?: boolean }[] = [];
	/** 3.0: garis ukur/lintasan di lapisan label. */
	lines: { a: [number, number, number]; b: [number, number, number]; color?: string; text?: string; dash?: boolean }[] = [];
	/** 3.0: ketuk pin. */
	onPin: ((id: string) => void) | null = null;
	/** 3.0: sorot tembus (selalu terlihat walau tertutup struktur lain). */
	private glow: THREE.Mesh | null = null;
	private props = new THREE.Group();
	private rigs: { obj: THREE.Mesh; hid: AObj[] }[] = [];
	style: "normal" | "xray" = "normal";
	/** 3.0: kait animasi per bingkai (fisiologi, ROM, aliran). */
	onFrame: ((t: number) => void) | null = null;
	private xmats = new Map<string, THREE.Material>();
	private ray = new THREE.Raycaster();
	clip = { axis: "none" as "none" | "x" | "y" | "z", t: 0.5, flip: false };
	private plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
	private pickTarget = new THREE.WebGLRenderTarget(1, 1);
	private pickMat: THREE.ShaderMaterial;
	private dirty = true;
	private raf = 0;
	private ro: ResizeObserver | null = null;
	private anim: { from: THREE.Vector3; to: THREE.Vector3; cf: THREE.Vector3; ct: THREE.Vector3; t0: number; dur: number } | null = null;
	private bbox = new THREE.Box3(new THREE.Vector3(-0.35, 0, -0.15), new THREE.Vector3(0.35, 1.72, 0.15));
	opts: ViewerOpts;
	ok = true;

	constructor(opts: ViewerOpts = {}) {
		this.opts = opts;
		this.canvas = document.createElement("canvas");
		this.canvas.className = "mp-a3-canvas";
		this.camera = new THREE.PerspectiveCamera(32, 1, 0.01, 30);
		try {
			this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !opts.mobile, alpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
		} catch (e) {
			console.warn("MedPro: WebGL tidak tersedia", e); this.ok = false;
		}
		this.pickMat = new THREE.ShaderMaterial({ vertexShader: PICK_VS, fragmentShader: PICK_FS, clipping: true, side: THREE.DoubleSide });
		if (!this.renderer) return;
		const r = this.renderer;
		r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.mobile ? 1.5 : 2));
		r.localClippingEnabled = true;
		r.outputColorSpace = THREE.SRGBColorSpace;
		this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f78, 1.25));
		const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(0.6, 1, 1.4); this.camera.add(key);
		const rim = new THREE.DirectionalLight(0xffffff, 0.45); rim.position.set(-1, 0.3, -1); this.camera.add(rim);
		this.scene.add(this.camera);
		this.scene.add(this.props);
		this.controls = new OrbitControls(this.camera, this.canvas);
		this.controls.enableDamping = true; this.controls.dampingFactor = 0.12;
		this.controls.minDistance = 0.08; this.controls.maxDistance = 8;
		this.controls.zoomToCursor = true;
		this.controls.addEventListener("change", () => (this.dirty = true));
		this.view("depan", false);
		this.bindPointer();
	}

	/** Pasang kanvas ke wadah (dipakai ulang antarhalaman agar konteks WebGL tidak dibuat ulang). */
	attach(host: HTMLElement, labels: HTMLElement) {
		host.prepend(this.canvas);
		this.labels = labels;
		this.ro?.disconnect();
		this.ro = new ResizeObserver(() => this.resize(host));
		this.ro.observe(host);
		this.resize(host);
		this.dirty = true;
		if (!this.raf) this.loop();
	}
	private resize(host: HTMLElement) {
		if (!this.renderer) return;
		const w = Math.max(10, host.clientWidth), h = Math.max(10, host.clientHeight);
		this.renderer.setSize(w, h, false);
		this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px";
		this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
		this.dirty = true;
	}
	private loop = () => {
		if (!this.canvas.isConnected) { this.raf = 0; return; }
		this.raf = window.requestAnimationFrame(this.loop);
		if (this.anim) {
			const k = Math.min(1, (performance.now() - this.anim.t0) / this.anim.dur), e = 1 - Math.pow(1 - k, 3);
			this.controls.target.lerpVectors(this.anim.from, this.anim.to, e);
			this.camera.position.lerpVectors(this.anim.cf, this.anim.ct, e);
			if (k >= 1) this.anim = null;
			this.dirty = true;
		}
		if (this.controls.update()) this.dirty = true;
		if (this.onFrame) { try { this.onFrame(performance.now()); } catch (e) { console.warn(e); this.onFrame = null; } this.dirty = true; }
		if (this.dirty) { this.dirty = false; this.draw(); }
	};
	requestRender() { this.dirty = true; }
	private draw() {
		if (!this.renderer) return;
		this.renderer.render(this.scene, this.camera);
		this.drawLabels();
	}

	// ---------- sistem ----------
	ensureSys(id: string): SysMesh | null {
		if (!this.renderer) return null;
		const ex = this.sys.get(id); if (ex) return ex;
		const s = systems().find((x) => x.id === id); if (!s) return null;
		const g = sysGeo(id);
		const geo = new THREE.BufferGeometry();
		geo.setAttribute("position", new THREE.BufferAttribute(g.pos, 3));
		const base = new Float32Array(s.nv * 3);
		const pal = palette();
		const pid = new Float32Array(s.nv);
		for (let v = 0; v < s.nv; v++) {
			const p = pal[g.pal[v]] ?? pal[0];
			const c = this.altColors ? p.alt : p.c;
			base[v * 3] = c[0]; base[v * 3 + 1] = c[1]; base[v * 3 + 2] = c[2];
			pid[v] = s.objs[g.objOfVert[v]].i + 1;
		}
		const lin = new THREE.Color();
		for (let v = 0; v < s.nv; v++) { lin.setRGB(base[v * 3], base[v * 3 + 1], base[v * 3 + 2], THREE.SRGBColorSpace); base[v * 3] = lin.r; base[v * 3 + 1] = lin.g; base[v * 3 + 2] = lin.b; }
		const col = new THREE.BufferAttribute(base.slice(), 3);
		geo.setAttribute("color", col);
		geo.setAttribute("pid", new THREE.BufferAttribute(pid, 1));
		geo.setIndex(new THREE.BufferAttribute(g.idx.slice(), 1));
		geo.computeVertexNormals();
		geo.computeBoundingSphere();
		const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, clippingPlanes: [] });
		// 3.0: sisi dalam yang terlihat lewat bidang potong diwarnai rata → tampak seperti penampang padat (cap)
		mat.onBeforeCompile = (sh) => {
			sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n\tif (!gl_FrontFacing) { gl_FragColor.rgb = vColor.rgb * 0.78 + vec3(0.10, 0.02, 0.03); }");
		};
		const mesh = new THREE.Mesh(geo, mat);
		const pick = new THREE.Mesh(geo, this.pickMat);
		mesh.renderOrder = id === "9" ? 10 : 0;
		const sm: SysMesh = { id, mesh, pick, geo, col, base, idxAll: g.idx, ov: g.objOfVert, pos: g.pos, objs: s.objs, hidden: new Set(s.objs.map((o, k) => (o.defHidden ? k : -1)).filter((k) => k >= 0)), opacity: 1, mat };
		this.sys.set(id, sm);
		if (sm.hidden.size) this.rebuildIndex(sm);
		this.applyClipTo(sm);
		if (this.style === "xray") window.setTimeout(() => this.setStyle("xray"), 0);
		return sm;
	}
	setVisible(id: string, on: boolean) {
		const sm = on ? this.ensureSys(id) : this.sys.get(id);
		if (!sm) return;
		if (on) { this.visible.add(id); this.scene.add(sm.mesh); this.pickScene.add(sm.pick); }
		else { this.visible.delete(id); this.scene.remove(sm.mesh); this.pickScene.remove(sm.pick); }
		this.dirty = true;
	}
	setOpacity(id: string, a: number) {
		const sm = this.sys.get(id); if (!sm) return;
		sm.opacity = a;
		sm.mat.transparent = a < 0.999; sm.mat.opacity = a; sm.mat.depthWrite = a > 0.6;
		sm.mat.needsUpdate = true;
		this.dirty = true;
	}
	setAltColors(on: boolean) {
		this.altColors = on;
		for (const id of [...this.sys.keys()]) {
			const sm = this.sys.get(id)!; const vis = this.visible.has(id); const op = sm.opacity; const hid = sm.hidden;
			this.scene.remove(sm.mesh); this.pickScene.remove(sm.pick); sm.geo.dispose(); sm.mat.dispose(); this.sys.delete(id);
			const nm = this.ensureSys(id)!; nm.hidden = hid; this.rebuildIndex(nm); this.setOpacity(id, op);
			if (vis) this.setVisible(id, true);
		}
		this.recolor();
	}

	// ---------- sembunyi / isolasi ----------
	private rebuildIndex(sm: SysMesh) {
		if (!sm.hidden.size) { sm.geo.setIndex(new THREE.BufferAttribute(sm.idxAll.slice(), 1)); this.dirty = true; return; }
		let n = 0;
		sm.objs.forEach((o, k) => { if (!sm.hidden.has(k)) n += o.tn * 3; });
		const out = new Uint32Array(n); let p = 0;
		sm.objs.forEach((o, k) => { if (!sm.hidden.has(k)) { out.set(sm.idxAll.subarray(o.t0 * 3, (o.t0 + o.tn) * 3), p); p += o.tn * 3; } });
		sm.geo.setIndex(new THREE.BufferAttribute(out, 1));
		this.dirty = true;
	}
	hide(objs: AObj[]) {
		const touched = new Set<SysMesh>();
		for (const o of objs) { const sm = this.sys.get(o.sys); if (!sm) continue; sm.hidden.add(sm.objs.indexOf(o)); touched.add(sm); }
		touched.forEach((sm) => this.rebuildIndex(sm));
	}
	/** Tampilkan semua (kembali ke bawaan: fasia/bursa/pleura tetap tersembunyi kecuali `all`). */
	showAll(all = false) {
		for (const sm of this.sys.values()) {
			const want = all ? new Set<number>() : new Set(sm.objs.map((o, k) => (o.defHidden ? k : -1)).filter((k) => k >= 0));
			if (want.size === sm.hidden.size && [...want].every((k) => sm.hidden.has(k))) continue;
			sm.hidden = want; this.rebuildIndex(sm);
		}
	}
	show(objs: AObj[]) {
		const touched = new Set<SysMesh>();
		for (const o of objs) { const sm = this.sys.get(o.sys); if (!sm) continue; sm.hidden.delete(sm.objs.indexOf(o)); touched.add(sm); }
		touched.forEach((sm) => this.rebuildIndex(sm));
	}
	isolate(objs: AObj[]) {
		const keep = new Set(objs.map((o) => o.i));
		const sysIds = new Set(objs.map((o) => o.sys));
		for (const id of sysIds) this.setVisible(id, true);
		for (const [id, sm] of this.sys) {
			if (!this.visible.has(id)) continue;
			sm.hidden = new Set(sm.objs.map((o, k) => (keep.has(o.i) ? -1 : k)).filter((k) => k >= 0));
			this.rebuildIndex(sm);
		}
	}
	hiddenCount() { let n = 0; for (const sm of this.sys.values()) n += sm.hidden.size; return n; }
	isHidden(o: AObj) { const sm = this.sys.get(o.sys); return !!sm && sm.hidden.has(sm.objs.indexOf(o)); }

	// ---------- sorot ----------
	select(o: AObj | null, mark: number[] = [], label?: string) {
		this.selected = o; this.marked = new Set(mark);
		this.groupLabel = null;
		if (label && mark.length) {
			const os = mark.map((i) => objects()[i]).filter(Boolean);
			const side = os.filter((x) => x.side === "r");
			const use = side.length ? side : os;
			const c: [number, number, number] = [0, 0, 0];
			for (const x of use) for (let k = 0; k < 3; k++) c[k] += x.c[k] / use.length;
			this.groupLabel = { text: label, c };
		}
		this.recolor();
	}
	recolor() {
		for (const sm of this.sys.values()) {
			const arr = sm.col.array as Float32Array;
			arr.set(sm.base);
			sm.objs.forEach((o) => {
				const isSel = this.selected?.i === o.i, isMark = this.marked.has(o.i);
				if (!isSel && !isMark) return;
				const c = isSel ? SEL : MARK, k = isSel ? 0.62 : 0.5;
				for (let v = o.v0; v < o.v0 + o.vn; v++) {
					arr[v * 3] = arr[v * 3] * (1 - k) + c.r * k; arr[v * 3 + 1] = arr[v * 3 + 1] * (1 - k) + c.g * k; arr[v * 3 + 2] = arr[v * 3 + 2] * (1 - k) + c.b * k;
				}
			});
			if (this.overlay) this.overlay(sm.id, arr, sm.objs);
			sm.col.needsUpdate = true;
		}
		this.dirty = true;
	}
	/** Raycast ke satu sistem (koordinat layar). Mengembalikan titik dunia & indeks verteks terdekat dari segitiga yang kena. */
	raycast(x: number, y: number, sysId: string): { p: [number, number, number]; v: number } | null {
		const sm = this.sys.get(sysId); if (!sm || !this.visible.has(sysId)) return null;
		const rect = this.canvas.getBoundingClientRect();
		this.ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
		const hit = this.ray.intersectObject(sm.mesh, false)[0];
		if (!hit || !hit.face) return null;
		const pos = sm.geo.getAttribute("position") as THREE.BufferAttribute;
		let best = hit.face.a, bd = Infinity;
		for (const vi of [hit.face.a, hit.face.b, hit.face.c]) { const d = hit.point.distanceToSquared(new THREE.Vector3(pos.getX(vi), pos.getY(vi), pos.getZ(vi))); if (d < bd) { bd = d; best = vi; } }
		return { p: [hit.point.x, hit.point.y, hit.point.z], v: best };
	}

	// ---------- kamera ----------
	view(v: "depan" | "belakang" | "kiri" | "kanan" | "atas" | "bawah", animate = true) {
		const t = new THREE.Vector3(0, 0.92, 0), d = 3.9;
		const dir = { depan: [0, 0.02, 1], belakang: [0, 0.02, -1], kiri: [1, 0.02, 0], kanan: [-1, 0.02, 0], atas: [0, 1, 0.001], bawah: [0, -1, 0.001] }[v];
		const to = t.clone().add(new THREE.Vector3(dir[0], dir[1], dir[2]).normalize().multiplyScalar(d));
		this.flyTo(t, to, animate);
	}
	focus(objs: AObj[], animate = true) {
		if (!objs.length) return;
		const box = new THREE.Box3();
		const tmp = new THREE.Box3();
		for (const o of objs) box.union(new THREE.Sphere(new THREE.Vector3(...o.c), o.r).getBoundingBox(tmp));
		const c = box.getCenter(new THREE.Vector3()); const r = Math.max(0.03, box.getSize(new THREE.Vector3()).length() / 2);
		const dist = (r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2))) * 1.15;
		const dir = this.camera.position.clone().sub(this.controls.target).normalize();
		this.flyTo(c, c.clone().add(dir.multiplyScalar(Math.min(6, Math.max(0.12, dist)))), animate);
	}
	private flyTo(target: THREE.Vector3, pos: THREE.Vector3, animate: boolean) {
		if (!this.controls) { this.camera.position.copy(pos); this.camera.lookAt(target); return; }
		if (!animate) { this.controls.target.copy(target); this.camera.position.copy(pos); this.controls.update(); this.dirty = true; return; }
		this.anim = { from: this.controls.target.clone(), to: target, cf: this.camera.position.clone(), ct: pos, t0: performance.now(), dur: 520 };
	}
	zoom(f: number) {
		const d = this.camera.position.clone().sub(this.controls.target);
		this.camera.position.copy(this.controls.target.clone().add(d.multiplyScalar(f))); this.dirty = true;
	}

	// ---------- potongan ----------
	setClip(axis: "none" | "x" | "y" | "z", t = this.clip.t, flip = this.clip.flip) {
		this.clip = { axis, t, flip };
		const b = this.bbox;
		if (axis !== "none") {
			const k = { x: 0, y: 1, z: 2 }[axis];
			const n = new THREE.Vector3(); n.setComponent(k, flip ? 1 : -1);
			const v = b.min.getComponent(k) + (b.max.getComponent(k) - b.min.getComponent(k)) * t;
			this.plane.set(n, flip ? -v : v);
		}
		for (const sm of this.sys.values()) this.applyClipTo(sm);
		this.pickMat.clippingPlanes = axis === "none" ? [] : [this.plane];
		this.pickMat.needsUpdate = true;
		for (const m of this.xmats.values()) { m.clippingPlanes = axis === "none" ? [] : [this.plane]; m.needsUpdate = true; }
		this.dirty = true;
	}
	private applyClipTo(sm: SysMesh) {
		sm.mat.clippingPlanes = this.clip.axis === "none" ? [] : [this.plane];
		sm.mat.needsUpdate = true;
	}

	// ---------- pilih ----------
	pickAt(x: number, y: number): AObj | null {
		const r = this.renderer; if (!r) return null;
		const rect = this.canvas.getBoundingClientRect();
		const pr = r.getPixelRatio();
		const W = rect.width * pr, H = rect.height * pr;
		const px = (x - rect.left) * pr, py = (y - rect.top) * pr;
		// lewati sistem transparan (mis. kulit tembus pandang) agar struktur di baliknya bisa diketuk
		const skipped: THREE.Object3D[] = [];
		for (const sm of this.sys.values()) if (this.visible.has(sm.id) && sm.opacity < 0.55) { this.pickScene.remove(sm.pick); skipped.push(sm.pick); }
		this.camera.setViewOffset(W, H, px, py, 1, 1);
		const prevAlpha = r.getClearAlpha(); const prevCol = r.getClearColor(new THREE.Color());
		r.setRenderTarget(this.pickTarget); r.setClearColor(0x000000, 1); r.clear();
		r.render(this.pickScene, this.camera);
		const buf = new Uint8Array(4); r.readRenderTargetPixels(this.pickTarget, 0, 0, 1, 1, buf);
		r.setRenderTarget(null); r.setClearColor(prevCol, prevAlpha);
		this.camera.clearViewOffset();
		skipped.forEach((p) => this.pickScene.add(p));
		const id = buf[0] + buf[1] * 256 + buf[2] * 65536;
		this.dirty = true;
		return id > 0 ? objects()[id - 1] ?? null : null;
	}
	private bindPointer() {
		let down: { x: number; y: number; t: number } | null = null;
		this.canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
		this.canvas.addEventListener("pointerup", (e) => {
			if (!down) return;
			const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
			down = null;
			if (moved < 7 && dt < 600) this.opts.onPick?.(this.pickAt(e.clientX, e.clientY), { x: e.clientX, y: e.clientY });
		});
		this.canvas.addEventListener("dblclick", (e) => { const o = this.pickAt(e.clientX, e.clientY); if (o) this.focus([o]); });
	}

	// ---------- label ----------
	labelText: (o: AObj) => string = (o) => o.base;
	private drawLabels() {
		const L = this.labels; if (!L) return;
		L.empty();
		const rect0 = this.canvas.getBoundingClientRect();
		const pv = new THREE.Vector3();
		for (const pin of this.pins) {
			pv.set(...pin.c).project(this.camera);
			if (pv.z > 1 || pv.z < -1) continue;
			const d = L.createDiv({ cls: "mp-a3-pin" + (pin.big ? " is-big" : "") });
			d.style.left = (pv.x * 0.5 + 0.5) * rect0.width + "px"; d.style.top = (-pv.y * 0.5 + 0.5) * rect0.height + "px";
			if (pin.color) d.style.setProperty("--pc", pin.color);
			if (pin.note) d.addClass("is-note");
			d.createSpan({ cls: "mp-a3-pin-dot" }); if (pin.text) d.createSpan({ cls: "mp-a3-pin-t", text: pin.text });
			if (pin.id && this.onPin) { const id = pin.id; d.addClass("is-click"); d.onclick = (e) => { e.stopPropagation(); this.onPin?.(id); }; }
		}
		if (this.lines.length) {
			const NS = "http://www.w3.org/2000/svg";
			const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "mp-a3-lines"); svg.setAttribute("width", String(rect0.width)); svg.setAttribute("height", String(rect0.height));
			for (const l of this.lines) {
				const a = new THREE.Vector3(...l.a).project(this.camera), b = new THREE.Vector3(...l.b).project(this.camera);
				const ln = document.createElementNS(NS, "line");
				ln.setAttribute("x1", String((a.x * 0.5 + 0.5) * rect0.width)); ln.setAttribute("y1", String((-a.y * 0.5 + 0.5) * rect0.height));
				ln.setAttribute("x2", String((b.x * 0.5 + 0.5) * rect0.width)); ln.setAttribute("y2", String((-b.y * 0.5 + 0.5) * rect0.height));
				ln.setAttribute("stroke", l.color ?? "#fbbf24"); ln.setAttribute("stroke-width", "2.5"); if (l.dash) ln.setAttribute("stroke-dasharray", "6 5");
				svg.appendChild(ln);
				if (l.text) { const t = document.createElementNS(NS, "text"); t.setAttribute("x", String(((a.x + b.x) / 2 * 0.5 + 0.5) * rect0.width + 8)); t.setAttribute("y", String((-(a.y + b.y) / 2 * 0.5 + 0.5) * rect0.height)); t.setAttribute("class", "mp-a3-lt"); t.textContent = l.text; svg.appendChild(t); }
			}
			L.appendChild(svg);
		}
		if (!this.labelOn || this.quiz) return;
		const items: { o: AObj; sel: boolean }[] = [];
		const rect = this.canvas.getBoundingClientRect();
		const v = new THREE.Vector3();
		if (this.groupLabel) {
			v.set(...this.groupLabel.c).project(this.camera);
			if (v.z <= 1 && v.z >= -1) {
				const d = L.createDiv({ cls: "mp-a3-label is-group" });
				d.style.left = (v.x * 0.5 + 0.5) * rect.width + "px"; d.style.top = (-v.y * 0.5 + 0.5) * rect.height + "px";
				d.createSpan({ cls: "mp-a3-dot" }); d.createSpan({ cls: "mp-a3-ltext", text: this.groupLabel.text });
			}
		}
		if (this.selected) items.push({ o: this.selected, sel: true });
		if (!this.groupLabel && this.marked.size <= 6) {
			const seen = new Set<string>();
			[...this.marked].forEach((i) => { const o = objects()[i]; if (!o || o.i === this.selected?.i || seen.has(o.base)) return; seen.add(o.base); items.push({ o, sel: false }); });
		}
		for (const { o, sel } of items) {
			if (this.isHidden(o) || !this.visible.has(o.sys)) continue;
			v.set(...o.c).project(this.camera);
			if (v.z > 1 || v.z < -1) continue;
			const x = (v.x * 0.5 + 0.5) * rect.width, y = (-v.y * 0.5 + 0.5) * rect.height;
			if (x < -20 || y < -20 || x > rect.width + 20 || y > rect.height + 20) continue;
			const d = L.createDiv({ cls: "mp-a3-label" + (sel ? " is-sel" : "") });
			d.style.left = x + "px"; d.style.top = y + "px";
			d.createSpan({ cls: "mp-a3-dot" });
			d.createSpan({ cls: "mp-a3-ltext", text: this.labelText(o) });
		}
	}

	// ================================================================ 3.0
	/** Bangun mesh dari segitiga sekumpulan objek (posisi asli). */
	private meshOf(objs: AObj[], mat: THREE.Material): THREE.Mesh | null {
		const parts: { sm: SysMesh; o: AObj }[] = [];
		for (const o of objs) { const sm = this.ensureSys(o.sys); if (sm) parts.push({ sm, o }); }
		if (!parts.length) return null;
		let nv = 0, ni = 0; for (const { o } of parts) { nv += o.vn; ni += o.tn * 3; }
		const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni);
		let vp = 0, ip = 0;
		for (const { sm, o } of parts) {
			pos.set(sm.pos.subarray(o.v0 * 3, (o.v0 + o.vn) * 3), vp * 3);
			const src = sm.idxAll.subarray(o.t0 * 3, (o.t0 + o.tn) * 3);
			for (let k = 0; k < src.length; k++) idx[ip + k] = src[k] - o.v0 + vp;
			vp += o.vn; ip += src.length;
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
		return new THREE.Mesh(g, mat);
	}
	/** Sorot tembus: objek tetap terlihat (bercahaya) walau tertutup struktur lain. */
	setGlow(objs: AObj[], color = 0x22d3ee) {
		if (this.glow) { this.scene.remove(this.glow); this.glow.geometry.dispose(); (this.glow.material as THREE.Material).dispose(); this.glow = null; }
		if (objs.length) {
			const m = this.meshOf(objs, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
			if (m) { m.renderOrder = 999; this.glow = m; this.scene.add(m); }
		}
		this.dirty = true;
	}
	/** Pisahkan objek menjadi mesh tersendiri yang bisa digerakkan (ROM, napas, denyut, pembesaran organ). */
	rig(objs: AObj[], color?: number): THREE.Mesh | null {
		const mat = new THREE.MeshStandardMaterial({ color: color ?? 0xd9c7b8, roughness: 0.6, side: THREE.DoubleSide });
		const m = this.meshOf(objs, mat); if (!m) return null;
		// warna asli rata-rata dari palet
		if (color === undefined) { const sm = this.sys.get(objs[0].sys); if (sm) { const v = objs[0].v0; mat.color.setRGB(sm.base[v * 3], sm.base[v * 3 + 1], sm.base[v * 3 + 2]); } }
		this.hide(objs); this.props.add(m); this.rigs.push({ obj: m, hid: objs }); this.dirty = true;
		return m;
	}
	unrigAll() { for (const r of this.rigs) { this.props.remove(r.obj); r.obj.geometry.dispose(); (r.obj.material as THREE.Material).dispose(); this.show(r.hid); } this.rigs = []; this.dirty = true; }
	/** Objek tambahan (prosedural: janin, batu, kantong hernia, panah). */
	addProp(o: THREE.Object3D) { this.props.add(o); this.dirty = true; return o; }
	clearProps() { this.unrigAll(); for (const c of [...this.props.children]) { this.props.remove(c); (c as THREE.Mesh).geometry?.dispose?.(); } this.dirty = true; }
	/** Putar mesh terhadap titik poros (dunia) pada sumbu tertentu. */
	static pivotRotate(m: THREE.Object3D, pivot: THREE.Vector3, axis: THREE.Vector3, angle: number) {
		m.position.set(0, 0, 0); m.quaternion.identity(); m.updateMatrix();
		const q = new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), angle);
		const p = pivot.clone(); const off = p.clone().sub(p.clone().applyQuaternion(q));
		m.quaternion.copy(q); m.position.copy(off);
	}
	/** Skala mesh terhadap titik pusat (dunia). */
	static pivotScale(m: THREE.Object3D, c: THREE.Vector3, s: number | THREE.Vector3) {
		const v = typeof s === "number" ? new THREE.Vector3(s, s, s) : s;
		m.quaternion.identity(); m.scale.copy(v); m.position.copy(c.clone().sub(c.clone().multiply(v)));
	}
	/** Semua titik tembus sepanjang sinar dari layar (urut dari depan), lintas sistem yang tampak. */
	raycastAll(x: number, y: number): { o: AObj; p: [number, number, number]; d: number }[] {
		const rect = this.canvas.getBoundingClientRect();
		this.ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
		const out: { o: AObj; p: [number, number, number]; d: number }[] = [];
		for (const [id, sm] of this.sys) {
			if (!this.visible.has(id)) continue;
			for (const h of this.ray.intersectObject(sm.mesh, false)) {
				if (!h.face) continue;
				const o = sm.objs[sm.ov[h.face.a]]; if (!o) continue;
				if (this.clip.axis !== "none" && this.plane.distanceToPoint(h.point) < 0) continue;
				out.push({ o, p: [h.point.x, h.point.y, h.point.z], d: h.distance });
			}
		}
		return out.sort((a, b) => a.d - b.d);
	}
	/** Titik permukaan pertama di bawah kursor (melewati lapisan transparan). */
	surfaceAt(x: number, y: number, skipTransparent = true): { o: AObj; p: [number, number, number] } | null {
		for (const h of this.raycastAll(x, y)) { const sm = this.sys.get(h.o.sys); if (skipTransparent && sm && sm.opacity < 0.55) continue; return h; }
		return null;
	}
	/** Arah pandang kamera (untuk lintasan trauma). */
	viewDir(): THREE.Vector3 { return this.controls.target.clone().sub(this.camera.position).normalize(); }
	getCam() { return { p: this.camera.position.toArray() as number[], t: this.controls.target.toArray() as number[] }; }
	setCam(c: { p: number[]; t: number[] }, animate = true) { this.flyTo(new THREE.Vector3().fromArray(c.t), new THREE.Vector3().fromArray(c.p), animate); }
	/** Gaya rontgen (pseudo-radiograf dari model 3D): tulang terang, jaringan lunak samar. */
	setStyle(st: "normal" | "xray") {
		this.style = st;
		const I: Record<string, number> = { "1": 0.42, "3": 0.10, "4": 0.035, "5": 0.07, "6": 0.04, "7": 0.05, "8": 0.06, "9": 0.06 };
		for (const [id, sm] of this.sys) {
			if (st === "xray") {
				let m = this.xmats.get(id) as THREE.ShaderMaterial | undefined;
				if (!m) {
					m = new THREE.ShaderMaterial({
						uniforms: { uI: { value: I[id] ?? 0.05 }, uB: { value: id === "1" ? 0.16 : 0.05 } },
						vertexShader: "#include <clipping_planes_pars_vertex>\nvarying vec3 vN; varying vec3 vV;\nvoid main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}",
						fragmentShader: "#include <clipping_planes_pars_fragment>\nuniform float uI; uniform float uB; varying vec3 vN; varying vec3 vV;\nvoid main(){\n#include <clipping_planes_fragment>\nfloat r = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = uI * (uB + (1.0 - uB) * pow(r, 2.2)); gl_FragColor = vec4(vec3(a * 0.92, a * 0.97, a), 1.0); }",
						blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, clipping: true,
					});
					this.xmats.set(id, m);
				}
				m.clippingPlanes = this.clip.axis === "none" ? [] : [this.plane];
				sm.mesh.material = m;
			} else sm.mesh.material = sm.mat;
		}
		this.dirty = true;
	}
	/** Gambar PNG dari tampilan sekarang (dengan label/pin/garis bila diminta). */
	snapshot(withLabels = true, bg = "#0b1220"): string {
		if (!this.renderer) return "";
		this.renderer.render(this.scene, this.camera);
		const src = this.canvas; const W = src.width, H = src.height;
		const c = document.createElement("canvas"); c.width = W; c.height = H;
		const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.drawImage(src, 0, 0);
		if (withLabels && this.labels) {
			const r0 = this.canvas.getBoundingClientRect(); const k = W / Math.max(1, r0.width);
			g.font = `${Math.round(13 * k)}px sans-serif`; g.textBaseline = "middle";
			const pt = (v: [number, number, number]) => { const q = new THREE.Vector3(...v).project(this.camera); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H, q.z] as const; };
			for (const l of this.lines) { const a = pt(l.a), b = pt(l.b); g.strokeStyle = l.color ?? "#fbbf24"; g.lineWidth = 2.5 * k; g.setLineDash(l.dash ? [6 * k, 5 * k] : []); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); if (l.text) { g.fillStyle = "#fff"; g.fillText(l.text, (a[0] + b[0]) / 2 + 6 * k, (a[1] + b[1]) / 2); } }
			g.setLineDash([]);
			this.labels.querySelectorAll<HTMLElement>(".mp-a3-label, .mp-a3-pin").forEach((el) => {
				const x = parseFloat(el.style.left) * k, y = parseFloat(el.style.top) * k; const t = el.textContent ?? "";
				if (!isFinite(x) || !t) return;
				const tw = g.measureText(t).width; const lx = x + 34 * k, ly = y - 22 * k;
				g.strokeStyle = "#fbbf24"; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke();
				g.fillStyle = "#fbbf24"; g.beginPath(); g.arc(x, y, 3.5 * k, 0, Math.PI * 2); g.fill();
				g.fillStyle = "rgba(15,23,42,.88)"; g.fillRect(lx - 4 * k, ly - 11 * k, tw + 10 * k, 22 * k);
				g.fillStyle = "#f8fafc"; g.fillText(t, lx + 1 * k, ly);
			});
		}
		return c.toDataURL("image/png");
	}

	dispose() {
		window.cancelAnimationFrame(this.raf); this.raf = 0;
		this.ro?.disconnect();
		for (const sm of this.sys.values()) { sm.geo.dispose(); sm.mat.dispose(); }
		this.sys.clear();
		this.pickMat.dispose(); this.pickTarget.dispose();
		this.controls?.dispose();
		this.renderer?.dispose();
		this.renderer?.forceContextLoss?.();
		this.canvas.remove();
	}
}
