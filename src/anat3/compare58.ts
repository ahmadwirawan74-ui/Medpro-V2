/**
 * MedPro 5.8 — BANDINGKAN ♂/♀ BERDAMPINGAN: penampil kedua (model jenis kelamin lain, versi ringan) di separuh
 * kanan layar dengan kamera, lapisan, dan sorotan struktur yang tersinkron dengan penampil utama.
 */
import * as THREE from "three";
import { strFromU8, unzlibSync } from "fflate";
import { embeddedBin, isFemale, nameOf } from "../anat3d-store";
import { FEMALE_FILE, packExists, readPack } from "../packs";
import { Ctx, Mode, regMode } from "./ctx";
import { note, ph } from "./ui58";
import { lepasLUT } from "../gl-lepas";

interface MSys { id: string; mesh: THREE.Mesh; col: THREE.BufferAttribute; base: Float32Array; objs: { n: string; v0: number; vn: number }[] }
class Mini {
	r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 0.01, 30); sys = new Map<string, MSys>(); cv: HTMLCanvasElement; hl = "";
	constructor(host: HTMLElement) {
		this.cv = host.createEl("canvas", { cls: "mp-58-minicv" });
		this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.r.outputColorSpace = THREE.SRGBColorSpace;
		this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f78, 1.25)); const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(0.6, 1, 1.4); this.cam.add(key); this.scene.add(this.cam);
	}
	load(buf: Uint8Array) {
		const u32 = (o: number) => (buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16) | (buf[o + 3] << 24)) >>> 0;
		const n = u32(4); const h = JSON.parse(strFromU8(unzlibSync(buf.subarray(8, 8 + n)))) as { bmin: number[]; scale: number[]; palette: { c: number[] }[]; systems: { id: string; nv: number; nt: number; off: [number, number, number]; i32?: boolean; objs: (string | number)[][] }[] };
		const G0 = 8 + n; const lin = new THREE.Color();
		for (const s of h.systems) {
			const raw = unzlibSync(buf.subarray(G0 + s.off[0], G0 + s.off[0] + s.off[1]), { out: new Uint8Array(s.off[2]) });
			const nv = s.nv, nt = s.nt; const pos = new Float32Array(nv * 3); let p = 0;
			const objs = s.objs.map((r) => ({ n: String(r[0]).replace(/\.[lr]$/, ""), v0: r[2] as number, vn: r[3] as number, t0: r[4] as number, tn: r[5] as number, side: /\.([lr])$/.exec(String(r[0]))?.[1] ?? "" }));
			for (let c = 0; c < 3; c++) { const lo = raw.subarray(p, p + nv), hi = raw.subarray(p + nv, p + 2 * nv); p += 2 * nv; const b = h.bmin[c], sc = h.scale[c]; for (const o of objs) { let q = 0; for (let k = o.v0; k < o.v0 + o.vn; k++) { const z = lo[k] | (hi[k] << 8); const d = (z >>> 1) ^ -(z & 1); q = (q + d) & 0xffff; pos[k * 3 + c] = b + q * sc; } } }
			const pal = raw.slice(p, p + nv); p += nv; const ni = nt * 3;
			const lo = raw.subarray(p, p + ni), hi = raw.subarray(p + ni, p + 2 * ni); const b2 = s.i32 ? raw.subarray(p + 2 * ni, p + 3 * ni) : null, b3 = s.i32 ? raw.subarray(p + 3 * ni, p + 4 * ni) : null;
			const idx = new Uint32Array(ni);
			for (const o of objs) { let hw = 0; for (let k = o.t0 * 3; k < (o.t0 + o.tn) * 3; k++) { const code = b2 ? (lo[k] | (hi[k] << 8) | (b2[k] << 16) | (b3![k] << 24)) >>> 0 : lo[k] | (hi[k] << 8); const v = hw - code; if (code === 0) hw++; idx[k] = o.v0 + v; } }
			const base = new Float32Array(nv * 3); for (let v = 0; v < nv; v++) { const c = h.palette[pal[v]]?.c ?? [0.8, 0.7, 0.6]; lin.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); base[v * 3] = lin.r; base[v * 3 + 1] = lin.g; base[v * 3 + 2] = lin.b; }
			const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const col = new THREE.BufferAttribute(base.slice(), 3); geo.setAttribute("color", col); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
			const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide })); mesh.visible = false; this.scene.add(mesh);
			this.sys.set(s.id, { id: s.id, mesh, col, base, objs: objs.map((o) => ({ n: o.n, v0: o.v0, vn: o.vn })) });
		}
	}
	setVisible(ids: Set<string>) { for (const [id, s] of this.sys) s.mesh.visible = ids.has(id); }
	highlight(base: string) {
		if (base === this.hl) return; this.hl = base;
		for (const s of this.sys.values()) { const a = s.col.array as Float32Array; a.set(s.base); if (base) for (const o of s.objs) if (o.n === base) for (let v = o.v0; v < o.v0 + o.vn; v++) { a[v * 3] = a[v * 3] * 0.38 + 0.03; a[v * 3 + 1] = a[v * 3 + 1] * 0.38 + 0.5; a[v * 3 + 2] = a[v * 3 + 2] * 0.38 + 0.6; } s.col.needsUpdate = true; }
	}
	render(src: THREE.PerspectiveCamera, w: number, h: number) {
		if (this.cv.width !== Math.round(w * this.r.getPixelRatio())) this.r.setSize(w, h, false);
		this.cv.style.width = w + "px"; this.cv.style.height = h + "px";
		this.cam.position.copy(src.position); this.cam.quaternion.copy(src.quaternion); this.cam.up.copy(src.up); this.cam.fov = src.fov; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
		this.r.render(this.scene, this.cam);
	}
	dispose() { lepasLUT(this.r, this.scene); for (const s of this.sys.values()) { s.mesh.geometry.dispose(); (s.mesh.material as THREE.Material).dispose(); } this.r.dispose(); this.r.forceContextLoss(); this.cv.remove(); }
}
const CMP = { mini: null as Mini | null, pane: null as HTMLElement | null, hook: null as null | (() => void), err: "", busy: false };
async function start(c: Ctx) {
	stop(c); CMP.err = ""; CMP.busy = true; c.redraw();
	let buf: Uint8Array | null = null;
	if (isFemale()) buf = embeddedBin();
	else if (await packExists(c.hub.plugin, FEMALE_FILE)) buf = await readPack(c.hub.plugin, FEMALE_FILE);
	if (!buf) { CMP.busy = false; CMP.err = "Model perempuan belum diunduh. Buka model Perempuan sekali (tombol ♀ di kepala atlas) untuk mengunduhnya, lalu kembali ke sini."; c.redraw(); return; }
	const pane = c.stage.createDiv("mp-58-split-pane"); pane.createDiv({ cls: "mp-58-split-t", text: isFemale() ? "♂ Laki-laki (ringan)" : "♀ Perempuan (ringan)" });
	c.stage.addClass("mp-58-split"); c.v.setSplit(true);
	const capL = c.stage.createDiv({ cls: "mp-58-split-l", text: isFemale() ? "♀ Perempuan" : "♂ Laki-laki" }); void capL;
	const mini = new Mini(pane);
	try { mini.load(buf); } catch (e) { CMP.err = "Gagal membaca model pembanding: " + (e as Error).message; }
	CMP.mini = mini; CMP.pane = pane;
	CMP.hook = () => { if (!CMP.mini || !CMP.pane) return; CMP.mini.setVisible(new Set(c.v.visible)); CMP.mini.highlight(c.v.selected?.base ?? ""); const b = CMP.pane.getBoundingClientRect(); CMP.mini.render(c.v.camera, Math.max(10, b.width), Math.max(10, b.height)); };
	c.v.afterDraw.add(CMP.hook); c.v.requestRender(); CMP.busy = false; c.redraw();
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
		if (CMP.err) note(el, CMP.err, "warn");
		const l = el.createDiv("mp-58-cmp");
		for (const [t, d] of [["Panggul", "Perempuan: pintu atas lebih bulat-lebar (ginekoid), sudut subpubis > 90°, sakrum lebih lebar & pendek. Laki-laki: android (jantung), sudut subpubis < 70°."], ["Laring", "Laki-laki: kartilago tiroid menonjol (jakun, sudut ±90°), pita suara lebih panjang (suara lebih rendah). Perempuan: sudut ±120°."], ["Reproduksi", "Uterus, ovarium, tuba, vagina vs prostat, testis, duktus deferens."], ["Rangka & otot", "Laki-laki umumnya lebih besar & berotot; tulang lebih tebal dengan perlekatan otot lebih menonjol."]]) { const r = l.createDiv("mp-58-pinfo"); r.createDiv({ cls: "mp-58-pt", text: t }); r.createDiv({ text: d }); }
		el.createDiv({ cls: "mp-small mp-muted", text: "Sisi pembanding memakai versi ringan untuk menghemat memori." });
	},
};
export function registerCompare58() { regMode(BANDING); }
