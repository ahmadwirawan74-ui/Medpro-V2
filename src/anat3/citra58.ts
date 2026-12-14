/**
 * MedPro 5.8 — PENCITRAAN dari MODEL 3D: USG TIRUAN · POTONGAN BERGAYA CT/MRI · KUIS IRISAN.
 * Semua gambar 2D dibuat dari irisan geometri model (bukan foto): bidang → kurva tiap objek → peta label →
 * diberi nilai jaringan (HU CT, intensitas T1/T2, ekogenisitas USG + bayangan akustik, penguatan posterior,
 * garis pleura & A-line) lalu derau (speckle/kuantum). Arahkan kursor ke gambar untuk nama struktur.
 */
import * as THREE from "three";
import { modelBounds, nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { aid } from "../aid/index";
import { Ctx, Mode, regMode } from "./ctx";
import { blur3, echoOf, edgeDist, gauss, huOf, mriOf, objColor, planeAt, rasterize, rayHits, rng, skinPoint, slicePlane, sliceRaster, T, tissueOf, vadd, vcross, vdot, vmul, vnorm, vsub, type SliceRaster, type V3 } from "./geo58";
import { record } from "./mastery58";
import { btn, chips, note, ph, row, sec, slider, tabs } from "./ui58";
import { play } from "../sound";

const fmt = (v: number) => v.toFixed(1).replace(".", ",");
const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
const O1 = (n: string, side?: "l" | "r") => objects().find((o) => o.base === n && (!side || !o.side || o.side === side));
const ext = (o: AObj | undefined, d: V3): V3 | null => { if (!o) return null; const P = sysGeo(o.sys).pos; let bi = -1, bv = -Infinity; for (let k = o.v0; k < o.v0 + o.vn; k++) { const v = P[k * 3] * d[0] + P[k * 3 + 1] * d[1] + P[k * 3 + 2] * d[2]; if (v > bv) { bv = v; bi = k; } } return bi < 0 ? null : [P[bi * 3], P[bi * 3 + 1], P[bi * 3 + 2]]; };

// ================================================================ penggambar 2D dari raster irisan
export type Style = "anat" | "ct" | "t1" | "t2";
export interface Win { w: number; l: number; n: string }
export const WINS: Win[] = [{ n: "Jaringan lunak", w: 400, l: 40 }, { n: "Paru", w: 1500, l: -600 }, { n: "Tulang", w: 2000, l: 500 }, { n: "Otak", w: 80, l: 40 }];
const COLCACHE = new Map<number, [number, number, number]>();
/** Gambar raster irisan ke ImageData (gaya anatomi berwarna, CT dengan jendela, atau MRI T1/T2). */
export function paint(r: SliceRaster, style: Style, win: Win = WINS[0], kontras = false, hiId = -1, seed = 7): ImageData {
	const { w, h } = r; const img = new ImageData(w, h); const D = img.data;
	if (style === "anat") {
		for (let p = 0; p < w * h; p++) {
			let c: [number, number, number];
			const id = r.id[p];
			if (id >= 0) { const o = r.objs[id]; let cc = COLCACHE.get(o.i); if (!cc) { cc = objColor(o); COLCACHE.set(o.i, cc); } c = cc; }
			else if (r.cls[p] === T.SKIN) c = [214, 160, 130]; else if (r.body[p]) c = [236, 214, 160]; else c = [11, 18, 32];
			const x = p % w, y = (p / w) | 0; const edge = (x < w - 1 && r.id[p + 1] !== id) || (y < h - 1 && r.id[p + w] !== id) || (x > 0 && r.id[p - 1] !== id) || (y > 0 && r.id[p - w] !== id);
			const k = edge && (id >= 0 || r.body[p]) ? 0.55 : 1;
			let R = c[0] * k, G = c[1] * k, B = c[2] * k;
			if (hiId >= 0) { if (id === hiId) { R = R * 0.4 + 255 * 0.6; G = G * 0.4 + 210 * 0.6; B = B * 0.4 + 40 * 0.6; } else if (r.body[p]) { R *= 0.72; G *= 0.72; B *= 0.72; } }
			D[p * 4] = R; D[p * 4 + 1] = G; D[p * 4 + 2] = B; D[p * 4 + 3] = 255;
		}
		return img;
	}
	const rnd = rng(seed); const val = new Float32Array(w * h);
	const ed = edgeDist(r, (c) => c === T.BONE, 6); const cortex = Math.max(1, Math.round(0.0025 / r.px));
	for (let p = 0; p < w * h; p++) {
		let t = r.cls[p] as T; if (!r.body[p] && t === T.NONE) t = T.NONE;
		if (t === T.BONE && ed[p] > cortex) t = T.MARROW;
		if (style === "ct") { const hu = huOf(t, kontras) + gauss(rnd) * (t === T.LUNG ? 35 : 9); val[p] = Math.min(1, Math.max(0, (hu - (win.l - win.w / 2)) / win.w)); }
		else { const m = mriOf(t, style === "t1" ? "t1" : "t2"); val[p] = Math.max(0, m + gauss(rnd) * 0.035 * (t === T.NONE ? 0.5 : 1)); }
	}
	blur3(val, w, h, 1);
	for (let p = 0; p < w * h; p++) { let g = val[p]; if (style !== "ct") g = Math.abs(g); const v = Math.round(Math.min(1, g) * 255); let R = v, G = v, B = v; if (hiId >= 0 && r.id[p] === hiId) { R = Math.min(255, v * 0.5 + 128); G = Math.min(255, v * 0.5 + 100); B = v * 0.3; } D[p * 4] = R; D[p * 4 + 1] = G; D[p * 4 + 2] = B; D[p * 4 + 3] = 255; }
	return img;
}
/** Kanvas tampilan untuk raster + tooltip nama struktur saat kursor diarahkan. */
function showCanvas(el: HTMLElement, img: ImageData, r: SliceRaster, cls: string, onHover?: (o: AObj | null) => void): HTMLCanvasElement {
	const wrap = el.createDiv("mp-58-imgw " + cls);
	const off = document.createElement("canvas"); off.width = img.width; off.height = img.height; off.getContext("2d")!.putImageData(img, 0, 0);
	const cv = wrap.createEl("canvas", { cls: "mp-58-img" }); const W = 340, H = Math.round((W * img.height) / img.width); cv.width = W * 2; cv.height = H * 2; cv.style.width = W + "px"; cv.style.height = H + "px";
	const g = cv.getContext("2d")!; g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, cv.width, cv.height);
	const tip = wrap.createDiv("mp-58-imgtip");
	cv.onmousemove = (e) => { const b = cv.getBoundingClientRect(); const x = Math.floor(((e.clientX - b.left) / b.width) * r.w), y = Math.floor(((e.clientY - b.top) / b.height) * r.h); const id = x >= 0 && y >= 0 && x < r.w && y < r.h ? r.id[y * r.w + x] : -1; const o = id >= 0 ? r.objs[id] : null; const t = o ? nameOf(o) : x >= 0 && y >= 0 && x < r.w && y < r.h && r.body[y * r.w + x] ? (r.cls[y * r.w + x] === T.SKIN ? "Kulit" : "Lemak/jaringan ikat") : ""; tip.setText(t); tip.style.display = t ? "block" : "none"; tip.style.left = e.clientX - b.left + 10 + "px"; tip.style.top = e.clientY - b.top + 10 + "px"; onHover?.(o); };
	cv.onmouseleave = () => { tip.style.display = "none"; onHover?.(null); };
	return cv;
}

// ================================================================ bidang standar (konvensi radiologi)
type Ax = "aksial" | "sagital" | "koronal";
interface PlaneSpec { n: V3; up: V3; c: V3; W: number; H: number; clip: "x" | "y" | "z"; flip: boolean; coord: number }
function planeSpec(ax: Ax, t: number): PlaneSpec {
	const B = modelBounds(); const cx = 0, cz = (B.min[2] + B.max[2]) / 2;
	if (ax === "aksial") { const y = B.min[1] + (B.max[1] - B.min[1]) * t; return { n: [0, -1, 0], up: [0, 0, 1], c: [cx, y, cz], W: 0.62, H: 0.4, clip: "y", flip: true, coord: y }; }
	if (ax === "sagital") { const x = -0.3 + 0.6 * t; return { n: [1, 0, 0], up: [0, 1, 0], c: [x, 1.25, cz], W: 0.42, H: 0.95, clip: "x", flip: false, coord: x }; }
	const z = B.min[2] + (B.max[2] - B.min[2]) * t; return { n: [0, 0, 1], up: [0, 1, 0], c: [0, 1.25, z], W: 0.7, H: 0.95, clip: "z", flip: false, coord: z };
}

// ================================================================ 30. POTONGAN 3D BERGAYA CT/MRI
const CT = { ax: "aksial" as Ax, t: 0.72, style: "ct" as Style, win: 0, kontras: false, busy: false, r: null as SliceRaster | null, img: null as ImageData | null, timer: 0 };
function grayFn(): ((o: AObj) => number) | null {
	if (CT.style === "anat") return null;
	const win = WINS[CT.win];
	const st = CT.style; return (o) => { const t = tissueOf(o).t; if (st === "ct") return Math.min(1, Math.max(0, (huOf(t, CT.kontras) - (win.l - win.w / 2)) / win.w)); return mriOf(t, st === "t1" ? "t1" : "t2"); };
}
function ctCam(c: Ctx) { const ps = planeSpec(CT.ax, CT.t); c.v.view(ps.clip === "y" ? "bawah" : ps.clip === "x" ? "kiri" : "depan", true, ps.clip === "y" ? { c: ps.c, r: 0.3 } : { c: ps.c, r: 0.55 }); }
function computeCT(c: Ctx) {
	const ps = planeSpec(CT.ax, CT.t);
	c.v.setClip(ps.clip, c.v.clipTFor(ps.clip, ps.coord), ps.flip);
	c.v.setGray(grayFn());
	CT.busy = true; c.redraw();
	window.clearTimeout(CT.timer);
	CT.timer = window.setTimeout(() => {
		const px = CT.ax === "aksial" ? 0.0019 : 0.0026;
		const pl = planeAt(ps.n, ps.c);
		CT.r = sliceRaster(pl, ps.c, ps.up, ps.W, ps.H, px);
		CT.img = paint(CT.r, CT.style, WINS[CT.win], CT.kontras);
		CT.busy = false; c.redraw();
	}, 60);
}
const CTGAYA: Mode = {
	id: "i:ctgaya", cat: "citra", icon: "🩻", label: "Potongan bergaya CT/MRI", models: ["m", "f"],
	desc: "Potong model di bidang aksial, sagital, atau koronal: penampang 3D berubah menjadi abu-abu bergaya CT (jendela jaringan lunak/paru/tulang/otak, kontras IV) atau MRI T1/T2, plus gambar irisan 2D dengan konvensi radiologi — arahkan kursor untuk nama struktur.",
	layers: ["1", "3", "4", "5", "6", "7", "8", "9"],
	enter: (c) => { c.setLayers(["1", "3", "4", "5", "6", "7", "8", "9"]); c.v.showAll(); ctCam(c); computeCT(c); },
	exit: (c) => { window.clearTimeout(CT.timer); c.v.setGray(null); c.v.setClip("none"); },
	panel(c, el) {
		ph(el, "🩻 Potongan bergaya CT/MRI", "Penampang dihitung dari model 3D — bukan citra pasien.");
		tabs(el, [["aksial", "Aksial"], ["sagital", "Sagital"], ["koronal", "Koronal"]], CT.ax, (a) => { CT.ax = a; CT.t = a === "aksial" ? 0.72 : 0.5; ctCam(c); computeCT(c); });
		slider(el, "Posisi irisan", 0.02, 0.98, 0.005, CT.t, (v) => { CT.t = v; computeCT(c); }, (v) => { const ps = planeSpec(CT.ax, v); return (CT.ax === "aksial" ? "tinggi " : CT.ax === "sagital" ? "x " : "z ") + fmt(ps.coord * 100) + " cm"; });
		chips(el, [{ id: "ct", label: "CT" }, { id: "t1", label: "MRI T1" }, { id: "t2", label: "MRI T2" }, { id: "anat", label: "Anatomi (warna)" }], CT.style, (s) => { CT.style = s as Style; computeCT(c); });
		if (CT.style === "ct") {
			chips(el, WINS.map((w, i) => ({ id: String(i), label: `${w.n} (W${w.w}/L${w.l})` })), String(CT.win), (i) => { CT.win = Number(i); computeCT(c); }, "is-mini");
			btn(row(el), CT.kontras ? "✓ Kontras IV (fase arteri)" : "Kontras IV (fase arteri)", () => { CT.kontras = !CT.kontras; computeCT(c); }, CT.kontras);
		}
		if (CT.busy || !CT.img || !CT.r) { note(el, "Mengiris model…"); return; }
		showCanvas(el, CT.img, CT.r, "is-" + CT.ax);
		el.createDiv({ cls: "mp-small mp-muted", text: CT.ax === "aksial" ? "Konvensi CT: dilihat dari KAKI pasien — sisi kanan pasien di KIRI gambar, anterior di atas." : CT.ax === "sagital" ? "Sagital dilihat dari kiri pasien: anterior di kiri gambar." : "Koronal dilihat dari depan: sisi kanan pasien di kiri gambar." });
		note(el, CT.style === "ct" ? "Nilai HU khas: udara −1000, paru ±−800, lemak −100, air 0, otot 40–60, darah 40 (kontras 150–300), tulang 700–1000+. Jendela menentukan rentang HU yang ditampilkan sebagai abu-abu." : CT.style === "t1" ? "T1: lemak terang, cairan (LCS, urin) gelap, substansia alba lebih terang dari grisea — baik untuk anatomi." : CT.style === "t2" ? "T2: cairan sangat terang (LCS, edema, kista), lemak cukup terang — baik untuk patologi." : "Warna anatomi dari palet model.");
	},
};

// ================================================================ 8. KUIS IRISAN
interface KQ { r: SliceRaster; img: ImageData; ans: AObj; opts: string[]; pick: string; ax: Ax; t: number }
const KI = { q: null as KQ | null, score: 0, n: 0, busy: false, style: "anat" as Style };
function genQ(): KQ | null {
	for (let tries = 0; tries < 8; tries++) {
		const ax: Ax = (["aksial", "aksial", "sagital", "koronal"] as Ax[])[Math.floor(Math.random() * 4)];
		const t = ax === "aksial" ? 0.5 + Math.random() * 0.45 : ax === "sagital" ? 0.3 + Math.random() * 0.4 : 0.35 + Math.random() * 0.4;
		const ps = planeSpec(ax, t);
		const r = sliceRaster(planeAt(ps.n, ps.c), ps.c, ps.up, ps.W, ps.H, ax === "aksial" ? 0.0022 : 0.003);
		const cnt = new Map<number, number>(); for (let p = 0; p < r.id.length; p++) { const id = r.id[p]; if (id >= 0) cnt.set(id, (cnt.get(id) ?? 0) + 1); }
		const cands = [...cnt.entries()].filter(([id, n]) => { const o = r.objs[id]; const tt = tissueOf(o).t; return n > 90 && tt !== T.MEMB && o.sys !== "9" && !!aid(o.base); }).map(([id]) => id);
		if (cands.length < 4) continue;
		const id = cands[Math.floor(Math.random() * cands.length)]; const ans = r.objs[id];
		const names = [...new Set(cands.map((k) => nameOf(r.objs[k].base)))].filter((n) => n !== nameOf(ans.base));
		const opts = [nameOf(ans.base), ...names.sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
		return { r, img: paint(r, KI.style, WINS[0], false, id), ans, opts, pick: "", ax, t };
	}
	return null;
}
function nextQ(c: Ctx) { KI.busy = true; c.redraw(); window.setTimeout(() => { KI.q = genQ(); KI.busy = false; c.v.setClip("none"); c.v.setGray(null); c.v.select(null); c.redraw(); }, 40); }
const KUISIRISAN: Mode = {
	id: "q:irisan", cat: "kuis", icon: "🔪", label: "Kuis irisan (penampang)", models: ["m", "f"],
	desc: "Irisan aksial/sagital/koronal acak dari model dengan satu struktur ditandai — tebak namanya. Setelah menjawab, model 3D terpotong di bidang yang sama dan strukturnya menyala. Pilih tampilan anatomi berwarna, CT, atau MRI.",
	layers: ["1", "3", "4", "5", "6", "7", "8", "9"],
	enter: (c) => { c.v.quiz = true; c.setLayers(["1", "3", "4", "5", "6", "7", "8", "9"]); c.v.showAll(); if (!KI.q) nextQ(c); },
	exit: (c) => { c.v.quiz = false; c.v.setClip("none"); c.v.setGray(null); c.v.select(null); },
	panel(c, el) {
		ph(el, "🔪 Kuis irisan", `Skor ${KI.score}/${KI.n}`);
		chips(el, [{ id: "anat", label: "Anatomi" }, { id: "ct", label: "CT" }, { id: "t2", label: "MRI T2" }], KI.style, (s) => { KI.style = s as Style; if (KI.q) KI.q.img = paint(KI.q.r, KI.style, WINS[0], false, KI.q.r.objs.indexOf(KI.q.ans)); c.redraw(); }, "is-mini");
		if (KI.busy || !KI.q) { note(el, "Mengiris model secara acak…"); return; }
		const q = KI.q;
		el.createDiv({ cls: "mp-x3-qlabel", text: `Irisan ${q.ax} — struktur yang ditandai kuning adalah…` });
		showCanvas(el, q.img, q.r, "is-" + q.ax);
		const ob = el.createDiv("mp-x3-opts");
		for (const t of q.opts) {
			const b = ob.createEl("button", { cls: "mp-x3-opt", text: t });
			if (q.pick) { b.disabled = true; if (t === nameOf(q.ans.base)) b.addClass("is-ok"); else if (t === q.pick) b.addClass("is-bad"); }
			b.onclick = () => {
				if (q.pick) return; q.pick = t; KI.n++; const ok = t === nameOf(q.ans.base); if (ok) { KI.score++; play("correct"); } else play("wrong");
				record(q.ans.base, ok);
				const ps = planeSpec(q.ax, q.t); c.v.quiz = false; c.v.setClip(ps.clip, c.v.clipTFor(ps.clip, ps.coord), ps.flip); c.v.select(q.ans); c.v.view(ps.clip === "y" ? "bawah" : ps.clip === "x" ? "kiri" : "depan", true, { c: q.ans.c, r: 0.25 });
				c.redraw();
			};
		}
		if (q.pick) { const a = aid(q.ans.base); if (a?.d) note(el, `${nameOf(q.ans.base)}: ${a.d}`, "ok"); btn(row(el), "Irisan berikutnya →", () => { c.v.quiz = true; nextQ(c); }, true); }
	},
};

// ================================================================ 29. USG TIRUAN
type Probe = "konveks" | "linear" | "sektor";
interface UPre { id: string; n: string; probe: Probe; depth: number; info: string; at(): { P: V3; D: V3; L: V3 } | null; fluid?: "ruq" | "luq" | "pelvis" }
const skinFront = (x: number, y: number) => skinPoint("depan", -x, y, 0);
/** Titik kulit lateral (sisi kiri/kanan) setinggi y; `back` = condong ke posterior (0 = garis aksila tengah). */
const lat = (y: number, side: "l" | "r", back = 0.0): V3 | null => { const s = side === "l" ? 1 : -1; const t8 = O1("Vertebra T8"); const zc = t8 ? t8.c[2] + 0.07 : 0; return rayHitsSkin([s * 0.5, y, zc - back * 0.5], vnorm([-s, 0, back])); };
function rayHitsSkin(o: V3, d: V3): V3 | null { const h = rayHits(o, d, 0.6, ["9"], (x) => !/arm|elbow|forearm|wrist|hand|Palm|digits of hand|Deltoid region|bicipital/i.test(x.base))[0]; return h ? h.p : null; }
const UPRE: UPre[] = [
	{ id: "ruq", n: "Kuadran kanan atas (Morison)", probe: "konveks", depth: 0.16, fluid: "ruq", info: "Probe di garis aksila tengah kanan sela iga 9–10, penanda ke kepala: hati, ginjal kanan, diafragma, dan kantong Morison (hepatorenal) — tempat cairan bebas pertama terlihat pada FAST.",
		at: () => { const xi = O1("Xiphoid process"); const y = xi ? (ext(xi, [0, -1, 0])?.[1] ?? 1.15) - 0.075 : 1.1; const P = lat(y, "r", 0.15); return P ? { P, D: vnorm([1, 0, 0.12]), L: [0, 1, 0] } : null; } },
	{ id: "luq", n: "Kuadran kiri atas (splenorenal)", probe: "konveks", depth: 0.16, fluid: "luq", info: "Probe di garis aksila posterior kiri sela iga 8–9 (lebih tinggi & posterior dari kanan): limpa, ginjal kiri, ruang splenorenal.",
		at: () => { const xi = O1("Xiphoid process"); const y = xi ? (ext(xi, [0, -1, 0])?.[1] ?? 1.15) - 0.01 : 1.15; const P = lat(y, "l", 0.45); return P ? { P, D: vnorm([-1, 0, 0.38]), L: [0, 1, 0] } : null; } },
	{ id: "aorta", n: "Aorta abdominal (transversal)", probe: "konveks", depth: 0.17, info: "Epigastrium garis tengah, penanda ke kanan pasien: korpus vertebra (bayangan), aorta (bulat, kiri vertebra di layar kanan), v. kava inferior, hati. Aorta > 3 cm = aneurisma.",
		at: () => { const xi = O1("Xiphoid process"); const y = xi ? (ext(xi, [0, -1, 0])?.[1] ?? 1.15) - 0.07 : 1.08; const P = skinFront(0, y); return P ? { P, D: [0, 0, -1], L: [-1, 0, 0] } : null; } },
	{ id: "gb", n: "Kandung empedu (subkosta)", probe: "konveks", depth: 0.15, info: "Subkosta kanan garis midklavikula, probe miring ke kranial: kandung empedu (anekoik dengan penguatan posterior) di bawah hati.",
		at: () => { const gb = O1("Gallbladder"); const y = gb ? gb.c[1] - 0.035 : 1.08; const x = gb ? gb.c[0] : -0.07; const P = skinFront(x, y); return P ? { P, D: vnorm([0, 0.45, -1]), L: vnorm([-1, 0, -0.3]) } : null; } },
	{ id: "vesika", n: "Kandung kemih (transversal)", probe: "konveks", depth: 0.14, fluid: "pelvis", info: "Suprapubik garis tengah, sedikit miring ke kaudal: kandung kemih anekoik; di belakangnya prostat/uterus. FAST: cairan di kantong Douglas/rektovesika.",
		at: () => { const ps = O1("Pubic symphysis"); const y = ps ? (ext(ps, [0, 1, 0])?.[1] ?? 0.9) + 0.03 : 0.92; const P = skinFront(0, y); return P ? { P, D: vnorm([0, -0.3, -1]), L: [-1, 0, 0] } : null; } },
	{ id: "jantung", n: "Jantung subxifoid", probe: "sektor", depth: 0.18, info: "Probe di bawah xifoid diarahkan ke bahu kiri, hampir datar: hati sebagai jendela akustik, ventrikel kanan di dekat probe, lalu ventrikel kiri; efusi perikardium tampak sebagai pita anekoik.",
		at: () => { const xi = O1("Xiphoid process"); const tip = xi ? ext(xi, [0, -1, 0]) : null; const P = tip ? skinFront(tip[0] + 0.01, tip[1] - 0.02) : null; return P ? { P, D: vnorm([0.35, 0.75, -0.55]), L: vnorm([1, -0.1, 0.3]) } : null; } },
	{ id: "tiroid", n: "Tiroid (linear, transversal)", probe: "linear", depth: 0.05, info: "Leher depan setinggi kelenjar tiroid, penanda ke kanan pasien: lobus kanan-kiri & istmus (homogen), trakea (bayangan udara di tengah), a. karotis komunis & v. jugularis interna di lateral.",
		at: () => { const th = OS(/^Thyroid gland$|^Right lobe of thyroid gland$/)[0]; const cart = O1("Thyroid cartilage"); const y = th ? th.c[1] : cart ? cart.c[1] - 0.035 : 1.48; const P = skinFront(0, y); return P ? { P, D: [0, 0, -1], L: [-1, 0, 0] } : null; } },
	{ id: "paru", n: "Paru (linear, sela iga)", probe: "linear", depth: 0.06, info: "Dada depan garis midklavikula sela iga 2–3, penanda ke kepala: iga (bayangan) & garis pleura terang di antaranya; di bawahnya artefak garis A (pantulan berulang) = paru normal berisi udara.",
		at: () => { const r3 = OS(/^Third rib$/, "r")[0]; const y = r3 ? (ext(r3, [0, 0, 1])?.[1] ?? 1.3) - 0.01 : 1.3; const P = skinFront(-0.085, y); return P ? { P, D: [0, 0, -1], L: [0, 1, 0] } : null; } },
];
const US = { pre: "ruq", tilt: 0, slide: 0, fluid: false, busy: false, img: null as null | { cv: HTMLCanvasElement; r: SliceRaster; map: Int32Array; W: number; H: number }, prop: null as THREE.Object3D | null, custom: null as null | { P: V3; D: V3; L: V3 } };
function usGeom(): { P: V3; D: V3; L: V3; pre: UPre } | null {
	const pre = UPRE.find((u) => u.id === US.pre)!; const g = US.custom ?? pre.at(); if (!g) return null;
	let { P, D, L } = g; L = vnorm(vsub(L, vmul(D, vdot(L, D))));
	const N = vnorm(vcross(L, D));
	if (US.tilt) { const a = (US.tilt * Math.PI) / 180; D = vnorm(vadd(vmul(D, Math.cos(a)), vmul(N, Math.sin(a)))); }
	if (US.slide) P = vadd(P, vmul(N, US.slide / 100));
	return { P, D, L, pre };
}
/** Buat citra USG (kipas) dari raster irisan pada bidang probe. */
const USDBG: string[] = [];
function renderUS(): typeof US.img {
	const G = usGeom(); if (!G) return null; USDBG.length = 0;
	const { P, D, L, pre } = G; const depth = pre.depth; const probe = pre.probe;
	const halfW = probe === "linear" ? 0.022 : probe === "sektor" ? depth * 0.75 : depth * 0.62;
	const R0 = probe === "konveks" ? 0.045 : probe === "sektor" ? 0.004 : 0;
	const px = probe === "linear" ? 0.00025 : 0.0008;
	const Nn = vnorm(vcross(L, D));
	const sl = slicePlane(planeAt(Nn, P), undefined, undefined, { c: vadd(P, vmul(D, depth / 2)), r: depth * 1.2 });
	const w = Math.round((2 * halfW) / px), h = Math.round((depth + 0.004) / px);
	const r = rasterize(sl, P, L, vmul(D, -1) as V3, -halfW, 0.002, w, h, px);
	// cairan bebas (FAST +): lemak di antara organ padat → cairan
	if (US.fluid && pre.fluid) {
		const near = (p: number, cls: number[], rad: number) => { const x = p % w, y = (p / w) | 0; for (let dy = -rad; dy <= rad; dy += 2) for (let dx = -rad; dx <= rad; dx += 2) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; if (cls.includes(r.cls[Y * w + X])) return true; } return false; };
		const A = pre.fluid === "ruq" ? [T.LIVER] : pre.fluid === "luq" ? [T.SPLEEN] : [T.GIW, T.FLUID], B = pre.fluid === "pelvis" ? [T.GIW, T.GLAND, T.MUSCLE] : [T.KIDNEY];
		const rad = Math.round(0.012 / px);
		for (let p = 0; p < w * h; p++) if (r.body[p] && r.cls[p] === T.FAT && near(p, A, rad) && near(p, B, rad)) r.cls[p] = T.FLUID;
	}
	// sinar: konveks/sektor = polar dari apeks virtual; linear = berkas sejajar
	const isRib = r.objs.map((o) => /rib$|^Costal cartilage/.test(o.base));
	const NB = 256, NR = 320; const pol = new Float32Array(NB * NR); const rnd = rng(11 + US.tilt * 7 + US.slide * 13); const FOV = probe === "konveks" ? 1.05 : probe === "sektor" ? 1.3 : 0;
	const apexU = 0, apexV = -R0; const dr = depth / NR;
	for (let b = 0; b < NB; b++) {
		const th = probe === "linear" ? 0 : -FOV / 2 + (FOV * b) / (NB - 1); const sx = Math.sin(th), sy = Math.cos(th); const ux0 = probe === "linear" ? -halfW + (2 * halfW * b) / (NB - 1) : apexU;
		let att = 1, prev = -1, pleura = -1, inBody = false;
		for (let k = 0; k < NR; k++) {
			const rr = R0 + k * dr; const u = probe === "linear" ? ux0 : apexU + sx * rr, v = probe === "linear" ? k * dr : apexV + sy * rr;
			const X = Math.floor((u + halfW) / px), Y = Math.floor((v + 0.002) / px);
			let cls = T.NONE as number, rib = false; if (X >= 0 && Y >= 0 && X < w && Y < h) { const q = Y * w + X; const c0 = r.cls[q]; cls = c0 !== T.NONE ? c0 : r.body[q] || inBody ? T.FAT : T.NONE; rib = r.id[q] >= 0 && isRib[r.id[q]]; }
			if (!inBody) { if (cls === T.NONE) { pol[b * NR + k] = 0; continue; } inBody = true; }
			const e = echoOf(cls as T); const sp = Math.sqrt(-2 * Math.log(Math.max(1e-6, rnd())));
			let I = e.e * 0.55 * sp;
			if (prev >= 0 && cls !== prev) { const s0 = Math.max(e.spec ?? 0.25, echoOf(prev as T).spec ?? 0.25); I += 0.9 * s0; }
			if (cls === T.LUNG && pleura < 0) pleura = k;
			if (pleura >= 0 && cls === T.LUNG) { const kk = k / Math.max(1, pleura); const near2 = Math.abs(kk - Math.round(kk)) < 0.035 && Math.round(kk) >= 2 ? 0.6 / Math.round(kk) : 0; I = (k === pleura ? 1.2 : 0.06 * sp) + near2 * 1.2; }
			pol[b * NR + k] = I * att * (0.9 + 0.25 * (k / NR));
			// atenuasi & bayangan
			const alpha = cls === T.FLUID || cls === T.BLOOD || cls === T.VEIN ? 0.0005 : cls === T.NONE ? 0.02 : 0.004;
			att *= Math.exp(-alpha * 6) * (e.shadow !== undefined && cls !== prev ? (rib ? 0.5 : e.shadow) : 1);
			att = Math.min(att * Math.exp(0.004 * 6 * 0.92), 1.8);
			if (cls === T.GAS && prev !== T.GAS) att = Math.max(att, 0.25);
			if (b === (NB >> 1) && k % 8 === 0) { let nm = ""; if (X >= 0 && Y >= 0 && X < w && Y < h) { const q2 = Y * w + X; nm = r.id[q2] >= 0 ? r.objs[r.id[q2]].base.slice(0, 18) : r.body[q2] ? "(body)" : "(out)"; } USDBG.push(`${cls}${rib ? "r" : ""}:${att.toFixed(2)}:${nm}`); }
			prev = cls;
		}
	}
	// haluskan lateral (speckle memanjang)
	const tmp = pol.slice(); for (let b = 1; b < NB - 1; b++) for (let k = 0; k < NR; k++) pol[b * NR + k] = (tmp[(b - 1) * NR + k] + 2 * tmp[b * NR + k] + tmp[(b + 1) * NR + k]) / 4;
	// tampilkan kipas
	const W = 360, H = 300; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g2 = cv.getContext("2d")!; const im = g2.createImageData(W, H); const map = new Int32Array(W * H).fill(-1);
	const scale = H / (R0 + depth + 0.002) * 0.98; const ox = W / 2, oy = (probe === "linear" ? 0 : -R0 * scale) + 2;
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
		let b = -1, k = -1, u = 0, v = 0;
		if (probe === "linear") { const sc = Math.min(W / (2 * halfW), H / depth); u = (x - ox) / sc; v = y / sc; if (Math.abs(u) <= halfW && v <= depth) { b = Math.round(((u + halfW) / (2 * halfW)) * (NB - 1)); k = Math.round((v / depth) * (NR - 1)); } }
		else { const dx = (x - ox) / scale, dy = (y - oy) / scale; const rr = Math.hypot(dx, dy), th = Math.atan2(dx, dy); if (rr >= R0 && rr <= R0 + depth && Math.abs(th) <= FOV / 2) { b = Math.round(((th + FOV / 2) / FOV) * (NB - 1)); k = Math.round(((rr - R0) / depth) * (NR - 1)); u = dx; v = dy + (-R0); } }
		const q = (y * W + x) * 4;
		if (b < 0) { im.data[q] = 8; im.data[q + 1] = 10; im.data[q + 2] = 14; im.data[q + 3] = 255; continue; }
		let I = pol[b * NR + k]; I = Math.log1p(I * 6) / Math.log1p(6 * 1.4); const gv = Math.max(0, Math.min(255, I * 235));
		im.data[q] = gv; im.data[q + 1] = gv; im.data[q + 2] = gv * 0.96; im.data[q + 3] = 255;
		const X = Math.floor((u + halfW) / px), Y = Math.floor((v + 0.002) / px); if (X >= 0 && Y >= 0 && X < w && Y < h) map[y * W + x] = Y * w + X;
	}
	g2.putImageData(im, 0, 0);
	// skala kedalaman (cm)
	g2.fillStyle = "#94a3b8"; g2.font = "10px sans-serif"; for (let cm = 1; cm <= depth * 100; cm += probe === "linear" ? 1 : 2) { const yy = probe === "linear" ? (cm / 100) * Math.min(W / (2 * halfW), H / depth) : oy + (R0 + cm / 100) * scale; if (yy > H - 4) break; g2.fillRect(W - 14, yy, 6, 1); g2.fillText(String(cm), W - 28, yy + 3); }
	g2.fillStyle = "#38bdf8"; g2.beginPath(); g2.arc(probe === "linear" ? 10 : ox - 60, 10, 4, 0, Math.PI * 2); g2.fill();
	return { cv, r, map, W, H };
}
function probeProp(c: Ctx) {
	c.v.removeProp(US.prop); US.prop = null;
	const G = usGeom(); if (!G) return;
	const grp = new THREE.Group();
	const D = new THREE.Vector3(...G.D), L = new THREE.Vector3(...G.L), N = new THREE.Vector3().crossVectors(L, D);
	const m = new THREE.Matrix4().makeBasis(L, D.clone().negate(), N); const q = new THREE.Quaternion().setFromRotationMatrix(m);
	const body = new THREE.Mesh(new THREE.BoxGeometry(G.pre.probe === "linear" ? 0.045 : 0.05, 0.075, 0.022), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));
	body.position.copy(new THREE.Vector3(...G.P).add(D.clone().multiplyScalar(-0.045))); body.quaternion.copy(q); grp.add(body);
	const len = G.pre.depth; const fov = G.pre.probe === "konveks" ? 1.05 : G.pre.probe === "sektor" ? 1.3 : 0;
	const fanGeo = G.pre.probe === "linear" ? new THREE.PlaneGeometry(0.044, len) : new THREE.CircleGeometry(len, 32, -Math.PI / 2 - fov / 2, fov);
	const fan = new THREE.Mesh(fanGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
	fan.renderOrder = 997; fan.quaternion.copy(q);
	if (G.pre.probe === "linear") fan.position.copy(new THREE.Vector3(...G.P).add(D.clone().multiplyScalar(len / 2))); else fan.position.copy(new THREE.Vector3(...G.P));
	grp.add(fan);
	US.prop = c.v.addProp(grp);
}
function computeUS(c: Ctx) { US.busy = true; c.redraw(); window.setTimeout(() => { probeProp(c); US.img = renderUS(); US.busy = false; c.redraw(); }, 40); }
const USG: Mode = {
	id: "i:usg", cat: "citra", icon: "📡", label: "USG tiruan dari model", models: ["m", "f"],
	desc: "Taruh probe USG (konveks, linear, sektor) di kulit model: citra USG dibuat langsung dari irisan model — organ padat, cairan anekoik dengan penguatan posterior, bayangan akustik tulang/gas, garis pleura & A-line. Preset FAST (Morison, splenorenal, pelvis), aorta, kandung empedu, jantung subxifoid, tiroid, paru; bisa simulasi cairan bebas.",
	layers: ["1", "4", "5", "8", "9"],
	enter: (c) => { c.setLayers(["1", "4", "5", "8", "9"]); c.v.showAll(); c.v.setOpacity("9", 0.55); computeUS(c); const G = usGeom(); if (G) c.v.view(US.pre === "ruq" ? "kanan" : US.pre === "luq" ? "kiri" : "depan", true, { c: vadd(G.P, vmul(G.D, G.pre.depth / 2)), r: 0.2 }); },
	exit: (c) => { c.v.removeProp(US.prop); US.prop = null; c.v.setOpacity("9", 1); },
	pick: (c, _o, ev) => { const h = c.v.surfaceAt(ev.x, ev.y); if (!h || h.o.sys !== "9") return; const t8 = O1("Vertebra T8"); const zc = t8 ? t8.c[2] + 0.07 : 0; const D = vnorm([-h.p[0], 0, zc - h.p[2]]); US.custom = { P: h.p, D, L: Math.abs(D[2]) > 0.7 ? [-1, 0, 0] : [0, 1, 0] }; US.tilt = 0; US.slide = 0; computeUS(c); },
	panel(c, el) {
		ph(el, "📡 USG tiruan dari model", "Pilih preset atau klik kulit untuk menaruh probe.");
		chips(el, UPRE.map((u) => ({ id: u.id, label: u.n })), US.custom ? "" : US.pre, (id) => { US.pre = id; US.custom = null; US.tilt = 0; US.slide = 0; computeUS(c); const G = usGeom(); if (G) c.v.view(id === "ruq" ? "kanan" : id === "luq" ? "kiri" : "depan", true, { c: vadd(G.P, vmul(G.D, G.pre.depth / 2)), r: 0.2 }); });
		slider(el, "Miringkan probe (tilt)", -30, 30, 1, US.tilt, (v) => { US.tilt = v; computeUS(c); }, (v) => v + "°");
		slider(el, "Geser probe", -4, 4, 0.2, US.slide, (v) => { US.slide = v; computeUS(c); }, (v) => fmt(v) + " cm");
		const pre = UPRE.find((u) => u.id === US.pre)!;
		if (pre.fluid) btn(row(el), US.fluid ? "✓ Cairan bebas (FAST positif)" : "Simulasi cairan bebas (FAST +)", () => { US.fluid = !US.fluid; computeUS(c); }, US.fluid);
		if (US.busy || !US.img) { note(el, "Membuat citra USG dari irisan model…"); return; }
		const I = US.img; const wrap = el.createDiv("mp-58-usw"); wrap.appendChild(I.cv); I.cv.addClass("mp-58-us"); const tip = wrap.createDiv("mp-58-imgtip");
		I.cv.onmousemove = (e) => { const b = I.cv.getBoundingClientRect(); const x = Math.floor(((e.clientX - b.left) / b.width) * I.W), y = Math.floor(((e.clientY - b.top) / b.height) * I.H); const q = x >= 0 && y >= 0 && x < I.W && y < I.H ? I.map[y * I.W + x] : -1; const id = q >= 0 ? I.r.id[q] : -1; const t = id >= 0 ? nameOf(I.r.objs[id]) : q >= 0 && I.r.body[q] ? (I.r.cls[q] === T.FLUID ? "Cairan" : I.r.cls[q] === T.SKIN ? "Kulit" : "Lemak/jaringan ikat") : ""; tip.setText(t); tip.style.display = t ? "block" : "none"; tip.style.left = e.clientX - b.left + 10 + "px"; tip.style.top = e.clientY - b.top + 10 + "px"; };
		I.cv.onmouseleave = () => (tip.style.display = "none");
		el.createDiv({ cls: "mp-small mp-muted", text: `Probe ${pre.probe} · kedalaman ${Math.round(pre.depth * 100)} cm · titik biru = sisi penanda probe` });
		note(el, US.custom ? "Probe ditaruh di titik yang Anda klik (tegak lurus kulit)." : pre.info);
		sec(el, "Membaca USG"); const ul = el.createEl("ul", { cls: "mp-58-ul" });
		for (const t of ["Anekoik (hitam): cairan — kandung kemih, empedu, pembuluh darah, efusi", "Hipoekoik: otot, kelenjar getah bening; hiperekoik (putih): tulang, diafragma, fasia, gas", "Penguatan posterior di belakang cairan; bayangan akustik di belakang tulang/batu/gas", "Garis pleura & garis A (pantulan berulang) = paru normal"]) ul.createEl("li", { text: t });
	},
};

export function registerCitra58() { for (const m of [CTGAYA, KUISIRISAN, USG]) regMode(m); }
/** (uji) statistik raster USG preset aktif. */
export function _usDebug(id: string, beam = false) { US.pre = id; US.custom = null; const G = usGeom(); const I = renderUS(); if (!G || !I) return "null"; if (beam) return USDBG.join(" "); const cnt: Record<number, number> = {}; let body = 0; for (let p = 0; p < I.r.cls.length; p++) { cnt[I.r.cls[p]] = (cnt[I.r.cls[p]] ?? 0) + 1; if (I.r.body[p]) body++; } return `P=${G.P.map((v) => v.toFixed(3))} D=${G.D.map((v) => v.toFixed(2))} raster=${I.r.w}x${I.r.h} body=${body} objs=${I.r.objs.length} cls=${JSON.stringify(cnt)}`; }
