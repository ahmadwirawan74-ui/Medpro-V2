/**
 * MedPro 5.8 — BELAJAR (2): VARIASI ANATOMI & KELAINAN BAWAAN · PROPORSI ANAK & BAYI.
 * Variasi dibuat pada model 3D: organ dicerminkan (situs inversus, dekstrokardia), ginjal diputar & disambung
 * (tapal kuda), ureter ganda, iga servikal, posisi apendiks, divertikulum Meckel. Proporsi anak dibuat dengan
 * deformasi seluruh tubuh (kepala tetap, badan & tungkai memendek) + ubun-ubun, lempeng epifisis, dan gigi susu.
 */
import * as THREE from "three";
import { Atlas3D } from "../anat3d-viewer";
import { nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { Ctx, Mode, regMode } from "./ctx";
import { extents, extreme, nearestOn, O, tube, vadd, vcross, vdist, vdot, vlen, vmul, vnorm, vsub, type V3 } from "./geo58";
import { btn, chips, kv, note, ph, row, sec } from "./ui58";

const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));

// ================================================================ 31. VARIASI ANATOMI & KELAINAN BAWAAN
interface Var { id: string; n: string; frek: string; desc: string; klinis: string; layers: string[]; apply(c: Ctx): AObj[] }
function mirror(c: Ctx, os: AObj[]) { for (const o of os) { const m = c.v.rig([o]); if (m) { m.scale.set(-1, 1, 1); m.updateMatrixWorld(); } } }
function rigRot(c: Ctx, os: AObj[], pivot: V3, from: V3, to: V3): THREE.Mesh | null {
	const m = c.v.rig(os); if (!m) return null;
	const a = vnorm(from), b = vnorm(to); const ax = vcross(a, b); const s = vlen(ax); if (s < 1e-6) return m;
	Atlas3D.pivotRotate(m, new THREE.Vector3(...pivot), new THREE.Vector3(...vnorm(ax)), Math.atan2(s, vdot(a, b)));
	return m;
}
const trunkY = () => { const ps = O("Pubic symphysis"), th = O("Thyroid cartilage"); return [ps ? ps.c[1] + 0.03 : 0.95, th ? th.c[1] - 0.05 : 1.45]; };
const APPX: { id: string; n: string; pct: string; dir: V3; klinis: string }[] = [
	{ id: "retro", n: "Retrosekal", pct: "±65%", dir: [0, 0.8, -0.6], klinis: "Nyeri sering di pinggang/flank, defans kurang jelas; tanda psoas (+) karena apendiks menempel m. psoas." },
	{ id: "pelvis", n: "Pelvik", pct: "±30%", dir: [0.65, -0.75, 0.05], klinis: "Nyeri suprapubik, disuria/diare (iritasi kandung kemih & rektum), nyeri tekan pada colok dubur; tanda obturator (+)." },
	{ id: "subsekal", n: "Subsekal", pct: "±2%", dir: [0.05, -1, 0.1], klinis: "Nyeri di bawah titik McBurney." },
	{ id: "preileal", n: "Pre-ileal", pct: "±1%", dir: [0.6, 0.55, 0.55], klinis: "Nyeri lebih medial, dapat menyerupai gastroenteritis." },
	{ id: "postileal", n: "Post-ileal", pct: "±0,5%", dir: [0.6, 0.55, -0.55], klinis: "Gejala tidak khas; nyeri medial, sering terlambat didiagnosis." },
];
const VR = { id: "situs", appx: "retro" };
const VARS: Var[] = [
	{ id: "situs", n: "Situs inversus totalis", frek: "±1 : 10.000", layers: ["1", "5", "8"], desc: "Seluruh organ toraks & abdomen tercermin: apeks jantung di kanan, hati di kiri, lambung & limpa di kanan, paru kanan 2 lobus, paru kiri 3 lobus.",
		klinis: "Sering tanpa gejala. Waspada: EKG tampak 'terbalik' (pasang elektroda dada di kanan), apendisitis nyeri di KIRI bawah, kolesistitis di kiri atas. ±25% dengan diskinesia silia primer (sindrom Kartagener: situs inversus + bronkiektasis + sinusitis + infertilitas).",
		apply(c) { const [y0, y1] = trunkY(); const os = objects().filter((o) => (o.sys === "8" || o.sys === "5" || (o.sys === "6" && /Spleen/.test(o.base))) && o.c[1] > y0 && o.c[1] < y1 && Math.abs(o.c[0]) < 0.15 && !/Kidney|Ureter|Urinary bladder|Suprarenal|Renal|Prostate|Uterus|Ovar|Testic|Rectum|Sigmoid|Iliac|intercostal|Lumbar/i.test(o.base)); mirror(c, os); return os.filter((o) => /ventricle|atrium|Liver|Stomach|Spleen/.test(o.base)); } },
	{ id: "dekstro", n: "Dekstrokardia (jantung di kanan)", frek: "±1 : 12.000", layers: ["1", "5", "8"], desc: "Hanya jantung yang berada & menghadap ke kanan; organ abdomen normal.",
		klinis: "Dekstrokardia terisolasi (situs solitus) sering disertai kelainan jantung bawaan berat (transposisi pembuluh besar, defek septum) — berbeda dengan situs inversus totalis yang jantungnya biasanya normal. Iktus kordis teraba di kanan.",
		apply(c) { const lv = O("Left ventricle"), rv = O("Right ventricle"); if (!lv || !rv) return []; const hc = vmul(vadd(lv.c, rv.c), 0.5); const os = objects().filter((o) => o.sys === "5" && vdist(o.c, hc) < 0.075 && !/intercostal|Internal thoracic|Azygos|Hemiazygos|Thoracic aorta|Esophageal/i.test(o.base)); mirror(c, os); return os.filter((o) => /ventricle|atrium/.test(o.base)); } },
	{ id: "iga", n: "Iga servikal", frek: "±0,5–1%", layers: ["1", "5", "7"], desc: "Iga tambahan dari prosesus transversus C7 (sering bilateral, lebih sering kanan) — tampak kuning pada model.",
		klinis: "Dapat menekan trunkus inferior pleksus brakialis (C8–T1) & a. subklavia → sindrom pintu atas toraks: kesemutan sisi ulnar tangan, kelemahan otot intrinsik, tangan pucat/dingin, denyut melemah saat lengan diangkat (uji Adson/Roos).",
		apply(c) { const c7 = O("Vertebra C7"); if (!c7) return []; const tip = extreme(c7, [-1, 0, 0.15]); if (!tip) return []; const pts: V3[] = [tip, vadd(tip, [-0.016, -0.006, 0.012]), vadd(tip, [-0.024, -0.016, 0.034]), vadd(tip, [-0.016, -0.024, 0.052])]; const t = tube(pts, 0.0042, 0xfacc15, { lit: true }); if (t) c.v.addProp(t); return OS(/^(Inferior trunk of brachial plexus|Right subclavian artery)$/); } },
	{ id: "tapal", n: "Ginjal tapal kuda", frek: "±1 : 500", layers: ["1", "5", "8"], desc: "Kutub bawah kedua ginjal menyatu oleh istmus di depan aorta, setinggi L3–L4 — ginjal lebih rendah & berputar.",
		klinis: "Istmus tertahan di bawah a. mesenterika inferior saat ginjal 'naik' pada perkembangan. Komplikasi: hidronefrosis (obstruksi UPJ), batu, infeksi; rentan cedera pada trauma abdomen. Sering pada sindrom Turner & trisomi 18.",
		apply(c) {
			const out: AObj[] = []; const lp: V3[] = [];
			for (const s of ["r", "l"] as const) { const k = O("Kidney", s); if (!k) continue; const top = extreme(k, [0, 1, 0]) ?? k.c; const bot = extreme(k, [0, -1, 0]) ?? k.c; const d0 = vsub(bot, top); const tgt: V3 = [d0[0] + (s === "r" ? 0.035 : -0.035), d0[1], d0[2] + 0.01]; const m = rigRot(c, [k], top, d0, tgt); if (m) { m.position.y -= 0.025; out.push(k); const v = new THREE.Vector3(...bot).sub(new THREE.Vector3(...top)).applyQuaternion(m.quaternion).add(new THREE.Vector3(...top)); lp.push([v.x, v.y - 0.025, v.z]); } }
			const ao = O("Abdominal aorta"); if (lp.length === 2) { const mid: V3 = [0, (lp[0][1] + lp[1][1]) / 2 - 0.005, (ao ? ao.c[2] : lp[0][2]) + 0.03]; const t = tube([lp[0], mid, lp[1]], 0.011, 0x9a3412, { lit: true }); if (t) c.v.addProp(t); }
			return out;
		} },
	{ id: "ureter", n: "Ureter ganda (duplikasi)", frek: "±1 : 125", layers: ["5", "8"], desc: "Ginjal kanan memiliki dua ureter (kuning = ureter dari kutub atas).",
		klinis: "Hukum Weigert–Meyer: ureter kutub ATAS bermuara lebih rendah & medial (sering ektopik/ureterokel → obstruksi atau inkontinensia menetes terus pada wanita); ureter kutub BAWAH bermuara lebih tinggi-lateral → refluks vesikoureter.",
		apply(c) { const u = O("Ureter", "r"), k = O("Kidney", "r"); if (!u || !k) return []; const P = sysGeo(u.sys).pos; const bins = new Map<number, V3[]>(); for (let v = u.v0; v < u.v0 + u.vn; v++) { const b = Math.round(P[v * 3 + 1] * 60); if (!bins.has(b)) bins.set(b, []); bins.get(b)!.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); } const cl = [...bins.entries()].sort((a, b) => b[0] - a[0]).map(([, ps]) => ps.reduce((a, p) => vadd(a, vmul(p, 1 / ps.length)), [0, 0, 0] as V3)); if (cl.length < 4) return [u]; const top = extreme(k, [0, 1, -0.2]) ?? k.c; const pts: V3[] = [vadd(top, [0.01, 0, 0.01]), ...cl.map((p, i) => vadd(p, [-0.011 * Math.sin((i / cl.length) * Math.PI), 0, 0.007]))]; const last = pts[pts.length - 1]; pts.push(vadd(last, [0.009, -0.012, 0.004])); const t = tube(pts, 0.0026, 0xfacc15, { lit: true }); if (t) c.v.addProp(t); return [u, k]; } },
	{ id: "apendiks", n: "Variasi posisi apendiks", frek: "lihat persentase", layers: ["1", "8"], desc: "Pangkal apendiks tetap di sekum (titik McBurney), tetapi ujungnya dapat menunjuk ke berbagai arah.",
		klinis: "Posisi ujung apendiks menentukan pola nyeri & tanda klinis apendisitis — pilih posisi di bawah.",
		apply(c) {
			const a = O("Vermiform appendix"); if (!a) return []; const e = extents([a]); if (!e) return [a]; const col = O("Ascending colon"); const ref = col ? (extreme(col, [0, -1, 0]) ?? col.c) : a.c;
			let [base, tip] = e.ends; if (vdist(tip, ref) < vdist(base, ref)) [base, tip] = [tip, base];
			const p = APPX.find((x) => x.id === VR.appx)!; rigRot(c, [a], base, vsub(tip, base), p.dir); return [a];
		} },
	{ id: "meckel", n: "Divertikulum Meckel", frek: "±2%", layers: ["1", "8"], desc: "Sisa duktus omfalomesenterikus (vitelinus): kantong buntu pada tepi antimesenterik ileum (kuning).",
		klinis: "Aturan 2: ±2% populasi, ±2 kaki (60 cm) dari katup ileosekal, ±2 inci panjangnya, 2 jenis jaringan ektopik (lambung, pankreas), sering bergejala sebelum usia 2 tahun. Gejala: perdarahan rektal tanpa nyeri pada anak (mukosa lambung ektopik → ulkus), intususepsi, obstruksi, divertikulitis menyerupai apendisitis. Diagnosis: sken Meckel (Tc-99m pertechnetate).",
		apply(c) { const a = O("Vermiform appendix"), j = OS(/^(Ileum|Jejunum)$/); if (!a || !j.length) return []; const want: V3 = vadd(a.c, [0.07, 0.03, 0.03]); const p = nearestOn(j, want); if (!p) return []; const jc = j[0].c; const n = vnorm(vadd(vsub(p, jc), [0, 0, 0.6])); const t = tube([p, vadd(p, vmul(n, 0.025)), vadd(p, vmul(n, 0.045))], 0.008, 0xfacc15, { lit: true }); if (t) c.v.addProp(t); const s = new THREE.Mesh(new THREE.SphereGeometry(0.009, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15 })); s.position.set(...vadd(p, vmul(n, 0.047))); c.v.addProp(s); return j; } },
];
function showVar(c: Ctx) {
	c.v.clearProps(); const v = VARS.find((x) => x.id === VR.id)!;
	c.setLayers(v.layers); c.v.showAll(); c.v.setGlow([]);
	if (v.id === "tapal" || v.id === "ureter") c.v.hide(objects().filter((o) => o.sys === "8" && !/Kidney|Ureter|Urinary bladder|Suprarenal|Renal/i.test(o.base)));
	if (v.id === "apendiks") c.v.hide(objects().filter((o) => o.sys === "8" && /^(Jejunum|Ileum|Transverse colon|Stomach|Greater omentum)$/.test(o.base)));
	const hl = v.apply(c);
	c.v.select(null, hl.map((o) => o.i));
	if (v.id === "iga") c.v.setGlow(hl, 0xef4444);
	const focus = hl.length ? hl : objects().filter((o) => o.sys === "8").slice(0, 4);
	if (focus.length) { const ctr = focus.reduce((a, o) => vadd(a, vmul(o.c, 1 / focus.length)), [0, 0, 0] as V3); c.v.view(v.id === "iga" ? "depan" : "depan", true, { c: ctr, r: v.id === "situs" ? 0.26 : v.id === "meckel" || v.id === "apendiks" ? 0.1 : 0.14 }); }
	c.redraw();
}
const VARIASI: Mode = {
	id: "b:variasi", cat: "belajar", icon: "🔀", label: "Variasi anatomi & kelainan bawaan", models: ["m", "f"],
	desc: "Situs inversus totalis, dekstrokardia, iga servikal, ginjal tapal kuda, ureter ganda, variasi posisi apendiks, divertikulum Meckel — dibuat langsung pada model 3D (organ dicerminkan/diputar/ditambah) beserta frekuensi & dampak klinisnya.",
	layers: ["1", "5", "8"],
	enter: (c) => { showVar(c); },
	exit: (c) => { c.v.clearProps(); c.v.setGlow([]); c.v.select(null); },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "🔀 Variasi anatomi & kelainan bawaan");
		chips(el, VARS.map((v) => ({ id: v.id, label: v.n })), VR.id, (id) => { VR.id = id; showVar(c); });
		const v = VARS.find((x) => x.id === VR.id)!;
		kv(el, [["Frekuensi", v.frek], ["Gambaran", v.desc]]);
		if (v.id === "apendiks") { chips(el, APPX.map((a) => ({ id: a.id, label: `${a.n} ${a.pct}` })), VR.appx, (id) => { VR.appx = id; showVar(c); }, "is-mini"); note(el, APPX.find((a) => a.id === VR.appx)!.klinis, "warn"); }
		note(el, v.klinis, "warn");
		btn(row(el), "↺ Kembalikan anatomi normal", () => { c.v.clearProps(); c.v.select(null); c.v.setGlow([]); c.redraw(); });
	},
};

// ================================================================ 32. PROPORSI ANAK & BAYI
const AGES: { id: string; n: string; f: number; leg: number; w: number; fon: boolean; plates: boolean; info: string[] }[] = [
	{ id: "bayi", n: "Bayi baru lahir", f: 0.25, leg: 0.78, w: 1.18, fon: true, plates: true, info: ["Kepala ±1/4 panjang badan; lingkar kepala ±35 cm", "Ubun-ubun besar (belah ketupat) menutup 12–18 bulan; ubun-ubun kecil (segitiga) menutup 6–8 minggu", "Leher pendek; laring tinggi (C3–C4) → bayi bernapas lewat hidung", "Jantung lebih horizontal; timus besar", "Hati relatif besar (tepi teraba 1–2 cm di bawah arkus kosta normal)", "Kandung kemih organ abdomen; tulang belakang melengkung C (belum ada lordosis)"] },
	{ id: "1th", n: "Usia 1 tahun", f: 0.22, leg: 0.85, w: 1.12, fon: true, plates: true, info: ["Berat ±3× berat lahir, panjang ±75 cm", "Ubun-ubun besar mengecil; gigi susu insisivus mulai tumbuh (6–10 bulan)", "Lordosis lumbal mulai terbentuk saat belajar berdiri/berjalan"] },
	{ id: "6th", n: "Usia 6 tahun", f: 0.17, leg: 0.94, w: 1.04, fon: false, plates: true, info: ["Kepala ±1/6 tinggi badan", "Molar permanen pertama tumbuh (±6 th) tanpa menggantikan gigi susu", "Bagian tersempit jalan napas di kartilago krikoid (hingga ±8 th) → ETT tanpa balon pada anak kecil (praktik lama)", "Lempeng epifisis terbuka — fraktur Salter–Harris"] },
	{ id: "12th", n: "Usia 12 tahun", f: 0.145, leg: 1.0, w: 1.0, fon: false, plates: true, info: ["Kepala ±1/7 tinggi badan; pacu tumbuh pubertas", "Gigi susu berganti permanen (6–12 th); molar kedua ±12 th", "Lempeng epifisis mulai menutup (perempuan lebih dulu)"] },
	{ id: "dewasa", n: "Dewasa", f: 0, leg: 1, w: 1, fon: false, plates: false, info: ["Kepala ±1/8 tinggi badan", "Semua lempeng epifisis menutup (±14–21 th); klavikula medial paling akhir (±25 th)"] },
];
const PRIMT: [string, string][] = [["Insisivus sentral", "6–10 bulan"], ["Insisivus lateral", "8–12 bulan"], ["Molar pertama", "12–16 bulan"], ["Kaninus", "16–20 bulan"], ["Molar kedua", "20–30 bulan"]];
const AN = { id: "bayi" };
interface Morph { yN: number; yC: number; yS: number; xs: number; zc: number; sT: number; sL: number; sA: number; w: number }
function morphParams(a: typeof AGES[number]): Morph | null {
	if (!a.f) return null;
	const sk = OS(/^(Parietal bone|Frontal bone|Occipital bone)$/); const top = sk.length ? Math.max(...sk.map((o) => extreme(o, [0, 1, 0])?.[1] ?? 1.7)) : 1.72;
	const mand = O("Mandible"); const yN = mand ? (extreme(mand, [0, -1, 0])?.[1] ?? 1.5) - 0.02 : 1.5;
	const ps = O("Pubic symphysis"); const yC = ps ? (extreme(ps, [0, -1, 0])?.[1] ?? 0.85) - 0.02 : 0.85;
	const hum = O("Humerus", "r"); const yS = hum ? (extreme(hum, [0, 1, 0])?.[1] ?? 1.4) - 0.02 : 1.4; const xs = hum ? Math.abs(extreme(hum, [0, 1, 0])?.[0] ?? 0.17) : 0.17;
	const t6 = O("Vertebra T6"); const zc = t6 ? t6.c[2] + 0.07 : 0;
	const Hh = top - yN, B = yN; const s = (Hh * (1 - a.f)) / (a.f * B);
	const L = yC, Tt = yN - yC; const sL = s * a.leg; const sT = (s * B - sL * L) / Tt;
	return { yN, yC, yS, xs, zc, sT, sL, sA: sT * 0.96, w: sT * a.w };
}
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function morphPt(M: Morph, x: number, y: number, z: number): V3 {
	const base = M.sL * M.yC; // tinggi selangkangan baru
	const neckN = base + (M.yN - M.yC) * M.sT;
	const trunk = (): V3 => [x * M.w, base + (y - M.yC) * M.sT, M.zc + (z - M.zc) * M.w];
	const leg = (): V3 => [x * M.w, y * M.sL, M.zc + (z - M.zc) * M.w];
	const head = (): V3 => [x, neckN + (y - M.yN), z];
	const arm = (): V3 => { const sh: V3 = [Math.sign(x) * M.xs, M.yS, M.zc]; const shN: V3 = [Math.sign(x) * M.xs * M.w, base + (M.yS - M.yC) * M.sT, M.zc]; return [shN[0] + (x - sh[0]) * M.sA * 1.02, shN[1] + (y - sh[1]) * M.sA, shN[2] + (z - sh[2]) * M.sA * M.w / M.sT]; };
	// bobot wilayah (dengan peralihan halus)
	const wHead = sst(M.yN - 0.02, M.yN + 0.025, y);
	const wLeg = 1 - sst(M.yC - 0.03, M.yC + 0.02, y);
	const wArm = y < M.yS + 0.03 && y > 0.45 ? sst(M.xs - 0.03, M.xs + 0.01, Math.abs(x)) * (1 - wHead) : 0;
	const T = trunk(), Lg = leg(), Hd = head(), A = arm();
	let p: V3 = [T[0] * (1 - wLeg) + Lg[0] * wLeg, T[1] * (1 - wLeg) + Lg[1] * wLeg, T[2] * (1 - wLeg) + Lg[2] * wLeg];
	p = [p[0] * (1 - wArm) + A[0] * wArm, p[1] * (1 - wArm) + A[1] * wArm, p[2] * (1 - wArm) + A[2] * wArm];
	return [p[0] * (1 - wHead) + Hd[0] * wHead, p[1] * (1 - wHead) + Hd[1] * wHead, p[2] * (1 - wHead) + Hd[2] * wHead];
}
function showAnak(c: Ctx) {
	const a = AGES.find((x) => x.id === AN.id)!; c.v.clearProps(); c.v.pins = [];
	c.v.setPose(null); // titik penanda dihitung dari posisi diam
	c.setLayers(["1", "9"]); c.v.showAll(); c.v.setOpacity("9", a.f ? 0.4 : 1);
	const M = morphParams(a);
	const fr0 = O("Frontal bone"), oc0 = O("Occipital bone"); const BR = fr0 ? extreme(fr0, [0, 0.55, -0.83]) : null, LA = oc0 ? extreme(oc0, [0, 0.75, -0.66]) : null;
	const plates: { p: V3; ax: V3; r: number }[] = [];
	if (a.plates) for (const n of ["Femur", "Tibia", "Humerus", "Radius"]) for (const s2 of ["l", "r"] as const) { const o = O(n, s2); if (!o) continue; const e = extents([o]); if (!e) continue; const ax = e.axes[0]; const L = e.len[0]; for (const [end, sg] of [[e.ends[0], 1], [e.ends[1], -1]] as [V3, number][]) plates.push({ p: vadd(end, vmul(ax, sg * L * 0.085)), ax, r: Math.max(0.006, e.len[1] * 0.42 * (n === "Femur" || n === "Tibia" ? 0.9 : 0.8)) }); }
	if (M) c.v.setPose((_id, out, nout, rest, nrest) => { for (let v = 0; v < rest.length / 3; v++) { const q = v * 3; const p = morphPt(M, rest[q], rest[q + 1], rest[q + 2]); out[q] = p[0]; out[q + 1] = p[1]; out[q + 2] = p[2]; nout[q] = nrest[q]; nout[q + 1] = nrest[q + 1]; nout[q + 2] = nrest[q + 2]; } });
	else c.v.setPose(null);
	const T = (p: V3): V3 => (M ? morphPt(M, p[0], p[1], p[2]) : p);
	// ubun-ubun
	if (a.fon) {
		const br = BR, la = LA;
		const dia = (c0: V3, ap: number, lr: number): V3[] => [[c0[0], c0[1] + 0.004, c0[2] + ap], [c0[0] + lr, c0[1] + 0.006, c0[2]], [c0[0], c0[1] + 0.004, c0[2] - ap], [c0[0] - lr, c0[1] + 0.006, c0[2]]];
		if (br) { const t = tube(dia(br, 0.024, 0.014).map(T), 0.0018, 0x2563eb, { closed: true, onTop: true }); if (t) c.v.addProp(t); c.v.pins.push({ c: T(br), text: "UUB (fontanel anterior)", color: "#2563eb" }); }
		if (la && a.id === "bayi") { const tri: V3[] = [[la[0], la[1] + 0.004, la[2] + 0.01], [la[0] + 0.01, la[1], la[2] - 0.006], [la[0] - 0.01, la[1], la[2] - 0.006]]; const t = tube(tri.map(T), 0.0016, 0xdc2626, { closed: true, onTop: true }); if (t) c.v.addProp(t); c.v.pins.push({ c: T(la), text: "UUK (fontanel posterior)", color: "#dc2626" }); }
	}
	// lempeng epifisis
	for (const pl of plates) {
		const disc = new THREE.Mesh(new THREE.CylinderGeometry(pl.r, pl.r, 0.0025, 24), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 }));
		disc.position.set(...T(pl.p)); disc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...pl.ax)); disc.renderOrder = 5; c.v.addProp(disc);
	}
	c.v.view("depan", true);
	c.redraw();
}
const ANAK: Mode = {
	id: "b:anak", cat: "belajar", icon: "👶", label: "Proporsi anak & bayi", models: ["m", "f"],
	desc: "Lihat perubahan proporsi tubuh dari bayi baru lahir sampai dewasa (kepala 1/4 → 1/8 tinggi badan) langsung pada model 3D, lengkap dengan ubun-ubun, lempeng epifisis, jadwal tumbuh gigi susu, dan ciri anatomi khas anak.",
	layers: ["1", "9"],
	enter: (c) => { c.v.labelOn = false; showAnak(c); },
	exit: (c) => { c.v.setPose(null); c.v.clearProps(); c.v.pins = []; c.v.setOpacity("9", 1); c.v.labelOn = true; },
	panel(c, el) {
		ph(el, "👶 Proporsi anak & bayi", "Deformasi proporsi dari model dewasa — ilustrasi pendidikan, bukan model anak sesungguhnya.");
		chips(el, AGES.map((a) => ({ id: a.id, label: a.n })), AN.id, (id) => { AN.id = id; showAnak(c); });
		const a = AGES.find((x) => x.id === AN.id)!;
		el.createDiv({ cls: "mp-58-big", text: a.f ? `Kepala ≈ 1/${Math.round(1 / a.f)} panjang badan` : "Kepala ≈ 1/8 tinggi badan" });
		const ul = el.createEl("ul", { cls: "mp-58-ul" }); for (const t of a.info) ul.createEl("li", { text: t });
		if (a.plates) note(el, "Biru muda: lempeng epifisis (cakram pertumbuhan) di ujung tulang panjang — tempat tulang memanjang; cedera di sini (Salter–Harris) dapat mengganggu pertumbuhan.");
		sec(el, "Erupsi gigi susu (20 gigi)");
		const t = el.createDiv("mp-58-ptab"); for (const [n, w] of PRIMT) { const r = t.createDiv("mp-58-prow"); r.createSpan({ cls: "mp-58-pk", text: n }); r.createSpan({ cls: "mp-58-pv", text: w }); }
		note(el, "Rumus kasar: jumlah gigi susu ≈ usia (bulan) − 6, sampai 20 gigi pada usia ±2,5 tahun. Gigi permanen: molar pertama ±6 th, insisivus 6–8 th, kaninus & premolar 9–12 th, molar kedua ±12 th, molar ketiga 17–21 th.");
	},
};

export function registerBelajar58b() { for (const m of [VARIASI, ANAK]) regMode(m); }
