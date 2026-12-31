/**
 * MedPro 5.8 — BANDINGKAN ♂/♀ BERDAMPINGAN: penampil kedua (model jenis kelamin lain, versi ringan) di separuh
 * kanan layar dengan kamera, lapisan, dan sorotan struktur yang tersinkron dengan penampil utama.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { embeddedBin, isFemale, nameOf, paketLain, type AObj } from "../anat3d-store";
import { colorFor, LIGHTS, type LightPreset, type LookCfg } from "../anat3d-look";
import { FEMALE_FILE, packExists, PAKET_LAMA, readPack } from "../packs";
import { mb, paket, pasangPaket } from "../anatomi/aset";
import { Ctx, Mode, regMode } from "./ctx";
import { btn, note, ph, row } from "./ui58";
import { lepasLUT } from "../gl-lepas";

interface MSys { mesh: THREE.Mesh; col: THREE.BufferAttribute; base: Float32Array; objs: { base: string; v0: number; vn: number }[] }
class Mini {
	r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 0.01, 30); sys = new Map<string, MSys | null>(); cv: HTMLCanvasElement; hl = ""; private p: ReturnType<typeof paketLain> | null = null; private S: (typeof LIGHTS)["studio"]; private env: THREE.Texture | null = null;
	/** Warna jaringan dan cahayanya sama dengan penampil utama, supaya yang berbeda hanya anatominya. */
	constructor(host: HTMLElement, private look: LookCfg, cahaya: LightPreset) {
		this.cv = host.createEl("canvas", { cls: "mp-58-minicv" });
		this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.r.outputColorSpace = THREE.SRGBColorSpace;
		const S = (this.S = LIGHTS[cahaya]); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = S.exposure; if (S.env > 0) { const pm = new THREE.PMREMGenerator(this.r); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); this.scene.environment = this.env; }
		this.scene.add(new THREE.HemisphereLight(S.sky, S.ground, S.hemi)); for (const [c, k, p] of [[S.keyCol, S.key, [-1.4, 1.6, 0.9]], [S.fillCol, S.fill, [1.6, 0.1, 0.8]], [0xffffff, S.rim, [0.9, 1.1, -2.6]], [0xbcd4ff, S.rim * 0.62, [-1.2, 0.3, -2.4]]] as [number, number, [number, number, number]][]) { const l = new THREE.DirectionalLight(c, k); l.position.set(...p); l.target.position.set(0, 0, -1); this.cam.add(l); this.cam.add(l.target); } this.scene.add(this.cam);
	}
	load(buf: Uint8Array) { this.p = paketLain(buf); }
	/** Sistem dibaca saat pertama kali ditampilkan, jadi membandingkan rangka saja tidak memuat seluruh tubuh. */
	private satu(id: string): MSys | null {
		const g = this.p?.baca(id); if (!g) return null; const nv = g.pos.length / 3, lin = new THREE.Color(), base = new Float32Array(nv * 3), P = this.p!.palette; for (const o of g.objs) { const W = new Map<number, number[]>(), q = { base: o.base, side: o.side, sys: id } as unknown as AObj; for (let v = o.v0; v < o.v0 + o.vn; v++) { const e = g.pal[v]; let c = W.get(e); if (!c) { const w = colorFor(this.look, P[e] ?? P[0], q, false); lin.setRGB(w[0], w[1], w[2], THREE.SRGBColorSpace); W.set(e, (c = [lin.r, lin.g, lin.b])); } const k = g.ao ? .66 + .34 * Math.min(1, g.ao[v] / 63) : 1; for (let i = 0; i < 3; i++) base[v * 3 + i] = c[i] * k; } }
		const idx: number[] | Uint32Array = g.objs.some((o) => o.sembunyi) ? Uint32Array.from(g.objs.filter((o) => !o.sembunyi).flatMap((o) => Array.from(g.idx.subarray(o.t0 * 3, (o.t0 + o.tn) * 3)))) : g.idx, geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(g.pos, 3)); const col = new THREE.BufferAttribute(base.slice(), 3); geo.setAttribute("color", col); geo.setIndex(new THREE.BufferAttribute(idx as Uint32Array, 1)); if (g.nor) geo.setAttribute("normal", new THREE.BufferAttribute(g.nor, 4, true)); else geo.computeVertexNormals();
		const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: this.S.env })); mesh.visible = false; this.scene.add(mesh); const s = { mesh, col, base, objs: g.objs.map((o) => ({ base: o.base, v0: o.v0, vn: o.vn })) }; if (this.hl) this.warnai(s); return s;
	}
	setVisible(ids: Set<string>) { for (const id of ids) if (!this.sys.has(id)) this.sys.set(id, this.satu(id)); for (const [id, s] of this.sys) if (s) s.mesh.visible = ids.has(id); }
	private warnai(s: MSys) { const a = s.col.array as Float32Array; a.set(s.base); if (this.hl) for (const o of s.objs) if (o.base === this.hl) for (let v = o.v0; v < o.v0 + o.vn; v++) { a[v * 3] = a[v * 3] * 0.38 + 0.03; a[v * 3 + 1] = a[v * 3 + 1] * 0.38 + 0.5; a[v * 3 + 2] = a[v * 3 + 2] * 0.38 + 0.6; } s.col.needsUpdate = true; }
	highlight(base: string) { if (base === this.hl) return; this.hl = base; for (const s of this.sys.values()) if (s) this.warnai(s); }
	render(src: THREE.PerspectiveCamera, w: number, h: number, geser = 0) {
		if (this.cv.width !== Math.round(w * this.r.getPixelRatio())) this.r.setSize(w, h, false);
		this.cv.style.width = w + "px"; this.cv.style.height = h + "px";
		this.cam.position.copy(src.position); this.cam.quaternion.copy(src.quaternion); this.cam.up.copy(src.up); this.cam.fov = src.fov; this.cam.aspect = w / h; if (geser) this.cam.setViewOffset(w, h, 0, geser, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
		this.r.render(this.scene, this.cam);
	}
	dispose() { lepasLUT(this.r, this.scene); this.env?.dispose(); for (const s of this.sys.values()) if (s) { s.mesh.geometry.dispose(); (s.mesh.material as THREE.Material).dispose(); } this.r.dispose(); this.r.forceContextLoss(); this.cv.remove(); }
}
const CMP = { mini: null as Mini | null, pane: null as HTMLElement | null, hook: null as null | (() => void), err: "", busy: false, kurang: false };
async function start(c: Ctx) {
	stop(c); CMP.err = ""; CMP.kurang = false; CMP.busy = true; c.redraw();
	let buf: Uint8Array | null = null;
	if (isFemale()) buf = embeddedBin();
	else for (const f of [FEMALE_FILE, PAKET_LAMA[FEMALE_FILE]]) if (!buf && f && (await packExists(c.hub.plugin, f))) buf = await readPack(c.hub.plugin, f);
	if (!buf) { CMP.busy = false; CMP.kurang = true; CMP.err = "Model perempuan belum terpasang di perangkat ini."; c.redraw(); return; } if (!c.stage.isConnected) { CMP.busy = false; return; }
	const pane = c.stage.createDiv("mp-58-split-pane"); pane.createDiv({ cls: "mp-58-split-t", text: isFemale() ? "Laki-laki" : "Perempuan" });
	c.stage.addClass("mp-58-split"); c.v.setSplit(true);
	const capL = c.stage.createDiv({ cls: "mp-58-split-l", text: isFemale() ? "Perempuan" : "Laki-laki" }); void capL;
	const mini = new Mini(pane, c.v.look, c.v.lightPreset);
	try { mini.load(buf); } catch (e) { CMP.err = "Gagal membaca model pembanding: " + (e as Error).message; }
	CMP.mini = mini; CMP.pane = pane;
	CMP.hook = () => { if (!CMP.mini || !CMP.pane) return; CMP.mini.setVisible(new Set(c.v.visible)); CMP.mini.highlight(c.v.selected?.base ?? ""); const b = CMP.pane.getBoundingClientRect(); CMP.mini.render(c.v.camera, Math.max(10, b.width), Math.max(10, b.height), c.v.geserY); };
	c.v.afterDraw.add(CMP.hook); c.v.view("depan", false); c.v.requestRender(); CMP.busy = false; c.redraw();
}
function stop(c: Ctx) {
	if (CMP.hook) c.v.afterDraw.delete(CMP.hook); CMP.hook = null;
	CMP.mini?.dispose(); CMP.mini = null; CMP.pane?.remove(); CMP.pane = null;
	c.stage.removeClass("mp-58-split"); c.stage.querySelectorAll(".mp-58-split-l").forEach((e) => e.remove()); c.v.setSplit(false);
}
const BANDING: Mode = {
	id: "b:banding", cat: "belajar", icon: "⚖️", label: "Bandingkan ♂/♀ berdampingan", models: ["m", "f"],
	desc: "Model laki-laki dan perempuan tampil berdampingan dengan kamera, lapisan, dan sorotan yang tersinkron — bandingkan panggul, organ reproduksi, laring, payudara, proporsi tubuh.",
	layers: ["1", "8", "10"],
	enter: (c) => { void start(c); },
	exit: (c) => stop(c),
	pick: (c, o) => { if (o) { c.v.select(o); c.toast(nameOf(o)); c.v.requestRender(); } },
	panel(c, el) {
		ph(el, "⚖️ Bandingkan ♂/♀", "Putar/perbesar di sisi kiri — sisi kanan mengikuti. Ketuk struktur: padanannya ikut menyala di kedua model.");
		if (CMP.busy) note(el, "Memuat model pembanding…");
		if (CMP.err) note(el, CMP.err, "warn"); if (CMP.kurang) btn(row(el), `Pasang model perempuan, ${mb(paket("f").b)}`, () => void pasangPaket(c.hub, "f").then((ok) => { if (ok && c.stage.isConnected) void start(c); }), true);
		const l = el.createDiv("mp-58-cmp");
		for (const [t, d] of [["Panggul", "Perempuan: pintu atas lebih bulat-lebar (ginekoid), sudut subpubis > 90°, sakrum lebih lebar & pendek. Laki-laki: android (jantung), sudut subpubis < 70°."], ["Laring", "Laki-laki: kartilago tiroid menonjol (jakun, sudut ±90°), pita suara lebih panjang (suara lebih rendah). Perempuan: sudut ±120°."], ["Reproduksi", "Uterus, ovarium, tuba, vagina vs prostat, testis, duktus deferens."], ["Rangka & otot", "Laki-laki umumnya lebih besar & berotot; tulang lebih tebal dengan perlekatan otot lebih menonjol."]]) { const r = l.createDiv("mp-58-pinfo"); r.createDiv({ cls: "mp-58-pt", text: t }); r.createDiv({ text: d }); }
		el.createDiv({ cls: "mp-small mp-muted", text: "Sisi pembanding memakai versi ringan untuk menghemat memori." });
	},
};
export function registerCompare58() { regMode(BANDING); }
