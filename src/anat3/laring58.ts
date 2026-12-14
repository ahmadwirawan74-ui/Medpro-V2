/**
 * MedPro 5.8 — PITA SUARA & GLOTIS (studio laring): plika vokalis & vestibularis prosedural (model sumber tidak
 * memuat lipatan pita suara) yang ditambatkan ke kartilago tiroid & aritenoid model; animasi napas (abduksi) ↔
 * fonasi (adduksi); tampilan laringoskopi menurut derajat Cormack–Lehane (epiglotis diangkat bilah Macintosh).
 */
import * as THREE from "three";
import { Atlas3D } from "../anat3d-viewer";
import { objects, sysGeo, type AObj } from "../anat3d-store";
import type { Ctx } from "./ctx";
import { vadd, vcross, vlerp, vmul, vnorm, vsub, type V3 } from "./geo58";
import { animate, chips, note, sec, slider } from "./ui58";

interface Anch { A: V3; P: Record<"l" | "r", V3>; V: Record<"l" | "r", V3>; ep: AObj | null; epBase: V3 | null; sub: V3; r: number }
const O = (b: string, s?: string) => objects().find((o) => o.base === b && (!s || o.side === s));
const posOf = (o: AObj) => { const p = sysGeo(o.sys).pos; const out: V3[] = []; for (let v = o.v0; v < o.v0 + o.vn; v++) out.push([p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]); return out; };
/** Titik tambat: komisura anterior (permukaan dalam sudut tiroid), prosesus vokalis & ujung aritenoid, subglotis. */
export function anchors(): Anch | null {
	const th = O("Thyroid cartilage"), cr = O("Cricoid cartilage"); const arL = O("Arytenoid cartilage", "l"), arR = O("Arytenoid cartilage", "r");
	if (!th || !cr || !arL || !arR) return null;
	const T = posOf(th); const mid = T.filter((p) => Math.abs(p[0] - th.c[0]) < 0.004); if (mid.length < 4) return null;
	let y0 = Infinity, y1 = -Infinity; for (const p of mid) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
	const yA = y0 + 0.42 * (y1 - y0); const band = mid.filter((p) => Math.abs(p[1] - yA) < 0.003);
	let zIn = Infinity; for (const p of band.length ? band : mid) zIn = Math.min(zIn, p[2]);
	const A: V3 = [th.c[0], yA, zIn - 0.0012];
	const proc = (ar: AObj): [V3, V3] => {
		const P = posOf(ar); let ylo = Infinity, yhi = -Infinity; for (const p of P) { ylo = Math.min(ylo, p[1]); yhi = Math.max(yhi, p[1]); }
		// prosesus vokalis = titik paling anterior di 40% bawah aritenoid; apeks = titik tertinggi
		let best = P[0], bz = -Infinity, top = P[0];
		for (const p of P) { if (p[1] < ylo + 0.4 * (yhi - ylo) && p[2] > bz) { bz = p[2]; best = p; } if (p[1] > top[1]) top = p; }
		return [best, top];
	};
	const [pl, vl] = proc(arL), [pr, vr] = proc(arR);
	// tinggi prosesus vokalis disamakan dengan komisura anterior (lipatan hampir horizontal)
	const yP = (pl[1] + pr[1]) / 2; const Ay = (A[1] + yP) / 2; A[1] = Ay;
	const C = posOf(cr); let cyTop = -Infinity; for (const p of C) cyTop = Math.max(cyTop, p[1]);
	let sx = 0, sz = 0, n = 0; for (const p of C) if (p[1] > cyTop - 0.006) { sx += p[0]; sz += p[2]; n++; }
	const sub: V3 = [n ? sx / n : cr.c[0], Ay - 0.007, n ? sz / n : cr.c[2]];
	let r = 0; for (const p of C) if (p[1] > cyTop - 0.006) r = Math.max(r, Math.hypot(p[0] - sub[0], p[2] - sub[2]));
	const ep = O("Epiglottis") ?? null; let epBase: V3 | null = null;
	if (ep) { const E = posOf(ep); let lo = E[0]; for (const p of E) if (p[1] < lo[1]) lo = p; epBase = lo; }
	return { A, P: { l: [pl[0], Ay, pl[2]], r: [pr[0], Ay, pr[2]] }, V: { l: vl, r: vr }, ep, epBase, sub, r: Math.max(0.005, Math.min(0.011, r * 0.8)) };
}
/** Lipatan berpenampang segitiga (tepi bebas di medial) dari a ke b. */
function fold(a: V3, b: V3, side: "l" | "r", w: number, h: number, color: number, gloss = 0.4): THREE.Mesh {
	const dir = vnorm(vsub(b, a)); const lat0: V3 = [side === "l" ? 1 : -1, 0, 0]; const up0: V3 = [0, 1, 0];
	const lat = vnorm(vsub(lat0, vmul(dir, lat0[0] * dir[0]))); const up = vnorm(vcross(dir, lat)); const upS = up[1] < 0 ? vmul(up, -1) : up; void up0;
	const N = 18; const pos: number[] = []; const idx: number[] = [];
	for (let i = 0; i <= N; i++) {
		const s = i / N; const c = vlerp(a, b, s); const ww = w * (0.35 + 0.65 * Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.5)); const hh = h * (0.5 + 0.5 * Math.sin(s * Math.PI * 0.85));
		const M = c, U = vadd(c, vadd(vmul(lat, ww), vmul(upS, hh * 0.15))), D = vadd(c, vadd(vmul(lat, ww * 0.9), vmul(upS, -hh)));
		pos.push(...M, ...U, ...D);
	}
	for (let i = 0; i < N; i++) { const q = i * 3, r = q + 3; idx.push(q, r, q + 1, q + 1, r, r + 1, q + 1, r + 1, q + 2, q + 2, r + 1, r + 2, q + 2, r + 2, q, q, r + 2, r); }
	idx.push(0, 1, 2); const L = N * 3; idx.push(L, L + 2, L + 1);
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
	return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: gloss, metalness: 0.02, side: THREE.DoubleSide }));
}
const GL = { open: 0.75, anim: null as null | (() => void), props: [] as THREE.Object3D[], cl: 1, epRig: null as THREE.Mesh | null, active: false, cap: null as THREE.Object3D | null };
function clearGl(c: Ctx) { for (const p of GL.props) c.v.removeProp(p); GL.props = []; }
/** Gambar lipatan pada bukaan k (0 = fonasi/tertutup, 1 = inspirasi dalam). */
function drawFolds(c: Ctx, an: Anch, k: number) {
	clearGl(c);
	const mid = (an.P.l[0] + an.P.r[0]) / 2;
	const P = (s: "l" | "r"): V3 => { const sg = s === "l" ? 1 : -1; const base = an.P[s]; const x = mid + sg * (0.0012 + k * 0.0085); return [x, base[1], base[2] - k * 0.003]; };
	const add = (o: THREE.Object3D) => { c.v.addProp(o); GL.props.push(o); };
	for (const s of ["l", "r"] as const) {
		add(fold(an.A, P(s), s, 0.0052, 0.0045, 0xfbf3f0, 0.3));   // plika vokalis (putih mutiara)
		const a2: V3 = [an.A[0], an.A[1] + 0.0055, an.A[2] - 0.0012]; const p2 = P(s); const v2: V3 = [mid + (s === "l" ? 1 : -1) * (0.0078 + k * 0.006), p2[1] + 0.0058, p2[2] + 0.0005];
		add(fold(vadd(a2, [s === "l" ? 0.0018 : -0.0018, 0, 0]), v2, s, 0.0042, 0.0035, 0xe39aa3, 0.5));         // plika vestibularis (merah muda)
	}
	// celah glotis gelap (rima) tepat di bawah tepi bebas — menyempit saat fonasi, segitiga saat inspirasi
	const yl = -0.0022; const pl = P("l"), pr = P("r"); const back: V3 = [0, 0, -0.0045];
	const poly: V3[] = [vadd(an.A, [0, yl, -0.0006]), vadd(pl, [0, yl, 0]), vadd(vadd(pl, back), [0, yl, 0]), vadd(vadd(pr, back), [0, yl, 0]), vadd(pr, [0, yl, 0])];
	const gpos: number[] = []; for (let i = 1; i < poly.length - 1; i++) gpos.push(...poly[0], ...poly[i], ...poly[i + 1]);
	const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(gpos, 3));
	add(new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: 0x0d0406, side: THREE.DoubleSide })));
	c.v.requestRender();
}
const CL: { id: number; n: string; d: string; lift: number; cam: [number, number] }[] = [
	{ id: 1, n: "Derajat 1", d: "Seluruh glotis (pita suara) tampak — intubasi mudah.", lift: 38, cam: [0.085, 0.016] },
	{ id: 2, n: "Derajat 2", d: "Hanya bagian posterior glotis/kartilago aritenoid yang tampak (2a: sebagian pita suara; 2b: hanya aritenoid). Bantu dengan BURP/bougie.", lift: 12, cam: [0.08, 0.03] },
	{ id: 3, n: "Derajat 3", d: "Hanya epiglotis yang tampak, glotis tertutup — intubasi sulit; siapkan bougie, video-laringoskop.", lift: -22, cam: [0.085, 0.026] },
	{ id: 4, n: "Derajat 4", d: "Epiglotis pun tidak tampak (hanya palatum mole/pangkal lidah) — jalan napas sulit; ikuti algoritma DAS, pertimbangkan intubasi sadar/akses depan leher.", lift: -22, cam: [0.135, 0.034] },
];
/** Putar titik p mengelilingi sumbu-x melalui pivot (derajat; + = ujung ke anterior). */
function rotX(p: V3, pv: V3, deg: number): V3 { const a = (deg * Math.PI) / 180; const y = p[1] - pv[1], z = p[2] - pv[2]; return [p[0], pv[1] + y * Math.cos(a) - z * Math.sin(a), pv[2] + y * Math.sin(a) + z * Math.cos(a)]; }
function liftEpiglottis(c: Ctx, an: Anch, deg: number) {
	if (GL.epRig) { c.v.unrigAll(); GL.epRig = null; }
	if (!an.ep || !an.epBase || deg === 0) return;
	const m = c.v.rig([an.ep]); if (!m) return; GL.epRig = m;
	Atlas3D.pivotRotate(m, new THREE.Vector3(...an.epBase), new THREE.Vector3(1, 0, 0), (deg * Math.PI) / 180);
}
function view(c: Ctx, an: Anch, cl: number) {
	const g = CL.find((x) => x.id === cl) ?? CL[0]; GL.cl = g.id;
	liftEpiglottis(c, an, g.lift);
	const T: V3 = [(an.A[0] + (an.P.l[0] + an.P.r[0]) / 2) / 2, an.A[1] - 0.002, (an.A[2] + (an.P.l[2] + an.P.r[2]) / 2) / 2];
	const hide = /constrictor|Soft palate|Uvula|Palatine tonsil|Nasopharynx|Oropharynx|Laryngopharynx|Mucosa of pharynx|Hyoid|Thyrohyoid|Median thyrohyoid|Auditory tube/;
	const all = objects();
	c.v.hide(all.filter((o) => hide.test(o.base)));
	if (GL.cap) { c.v.removeProp(GL.cap); GL.cap = null; }
	if (g.id === 4) {
		// derajat 4: pangkal lidah/palatum mole menutupi seluruh pandangan (ilustratif — lidah tidak termasuk set laring)
		const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: 0xd98a90, roughness: 0.55 }));
		m.scale.set(0.019, 0.012, 0.017); m.position.set(T[0], T[1] + 0.03, T[2] + 0.011); c.v.addProp(m); GL.cap = m;
	}
	c.v.setCam({ p: [T[0], T[1] + g.cam[0], T[2] + g.cam[1]], t: T, up: [0, 0, 1] });
	const pins: typeof c.v.pins = [];
	const epPin = () => { if (an.ep) pins.push({ c: an.epBase ? rotX([an.ep.c[0], an.ep.c[1] + 0.008, an.ep.c[2] + 0.004], an.epBase, g.lift) : an.ep.c, text: "Epiglotis", color: "#f59e0b", big: true }); };
	if (g.id === 1) pins.push({ c: an.A, text: "Komisura anterior", color: "#94a3b8" });
	if (g.id <= 2) {
		pins.push({ c: vlerp(an.A, an.P.l, g.id === 1 ? 0.55 : 0.8), text: "Plika vokalis (pita suara)", color: "#0ea5e9", big: true });
		pins.push({ c: [an.A[0] + 0.006, an.A[1] + 0.006, an.A[2] - (g.id === 1 ? 0.006 : 0.011)], text: "Plika vestibularis", color: "#f472b6" });
		pins.push({ c: an.V.r, text: "Aritenoid", color: "#22d3ee" });
		pins.push({ c: an.sub, text: "Rima glotis → trakea", color: "#ef4444" });
	}
	if (g.id <= 3) epPin();
	else pins.push({ c: [T[0], T[1] + 0.045, T[2] + 0.011], text: "Pangkal lidah / palatum mole (ilustratif)", color: "#f472b6", big: true });
	c.v.pins = pins; c.v.requestRender();
}
/** Panel pita suara di studio laring. */
export function glottisPanel(c: Ctx, el: HTMLElement) {
	const an = anchors();
	sec(el, "🗣️ Pita suara & glotis");
	if (!an) { note(el, "Kartilago tiroid/krikoid/aritenoid tidak ada pada model aktif.", "warn"); return; }
	const st = el.createDiv("mp-58-sub"); const say = (t: string) => st.setText(t);
	const ensure = () => { if (!GL.active) { GL.active = true; view(c, an, GL.cl); } };
	const setK = (k: number, msg?: string) => { ensure(); GL.open = k; drawFolds(c, an, k); if (msg) say(msg); };
	chips(el, [{ id: "napas", label: "🫁 Napas (abduksi)" }, { id: "fonasi", label: "🗣️ Fonasi (adduksi)" }, { id: "anim", label: "▶ Napas ↔ bicara" }], null, (id) => {
		GL.anim?.(); GL.anim = null;
		if (id === "napas") setK(1, "Inspirasi: m. krikoaritenoid posterior (satu-satunya abduktor) memutar aritenoid → rima glotis melebar berbentuk segitiga.");
		else if (id === "fonasi") setK(0, "Fonasi: m. krikoaritenoid lateral, aritenoid transversus & oblik mendekatkan pita suara; m. krikotiroid menegangkan (nada tinggi). Udara menggetarkan tepi bebas → suara.");
		else { ensure(); say("Siklus napas ↔ fonasi (diulang 3×)."); GL.anim = animate(7200, (k) => { const ph = (k * 3) % 1; GL.open = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2); drawFolds(c, an, GL.open); }, () => { GL.anim = null; }); }
	});
	slider(el, "Bukaan glotis", 0, 100, 5, Math.round(GL.open * 100), (v) => { GL.anim?.(); GL.anim = null; setK(v / 100); }, (v) => `${v}%`);
	sec(el, "🔦 Laringoskopi — derajat Cormack–Lehane");
	const desc = el.createDiv("mp-58-pinfo");
	const showDesc = () => { const g = CL.find((x) => x.id === GL.cl)!; desc.empty(); desc.createDiv({ cls: "mp-58-pt", text: `Cormack–Lehane ${g.n.toLowerCase()}` }); desc.createDiv({ text: g.d }); };
	chips(el, CL.map((g) => ({ id: String(g.id), label: g.n })), GL.active ? String(GL.cl) : null, (id) => { GL.active = true; view(c, an, Number(id)); drawFolds(c, an, GL.open); showDesc(); });
	note(el, "Pita suara asli & palsu digambar secara prosedural (model sumber tidak memuat lipatan pita suara) dan ditambatkan pada kartilago tiroid & aritenoid model ini. Derajat 1–4 disimulasikan dengan sudut angkat epiglotis (bilah Macintosh) & arah pandang.", "info");
	if (GL.active) { drawFolds(c, an, GL.open); showDesc(); } else desc.setText("Ketuk derajat 1–4 atau Napas/Fonasi untuk masuk ke pandangan laringoskopi.");
}
/** Bersihkan saat studio ditutup / organ lain dipilih. */
export function glottisExit(c: Ctx) { GL.anim?.(); GL.anim = null; GL.active = false; clearGl(c); if (GL.cap) { c.v.removeProp(GL.cap); GL.cap = null; } if (GL.epRig) { c.v.unrigAll(); GL.epRig = null; } }
