/**
 * MedPro 5.8 — PEMERIKSAAN FISIK (1): PROYEKSI ORGAN DI PERMUKAAN TUBUH · PERKUSI VIRTUAL ·
 * PETA SARAF KUTANEUS vs DERMATOM · SISTEM SARAF OTONOM PER ORGAN.
 * Garis batas organ dihitung dari siluet organ model lalu "ditempel" ke kulit; nomor iga diukur di garis
 * midklavikula model; perkusi menembus voksel organ model dan berbunyi (WebAudio).
 */
import { nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { CUTS, DERMS, dermColor, skinMap } from "../f-skinmap";
import { Ctx, Mode, regMode } from "./ctx";
import { boundR, extreme, meanWhere, O, outlineOnSkin, skinPoint, tube, vnorm, voxAt, voxelize, type V3, type Vox } from "./geo58";
import { btn, chips, kv, legend, note, percSound, ph, row, sec, tabs } from "./ui58";

const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
const ORD = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const mkey = () => objects().length;
const fmt = (v: number) => v.toFixed(1).replace(".", ",");
type View = "depan" | "belakang" | "kanan" | "kiri";

// ================================================================ landmark bersama
interface Marks { xm: number; yClav: number; yXi: number; yUmb: number; yPub: number; yC7: number; yL5: number; xs: number; zMid: number; zf: number; zb: number }
let MK: { k: number; m: Marks } | null = null;
function marks(): Marks {
	if (MK && MK.k === mkey()) return MK.m;
	const cl = O("Clavicle", "r"); const med = cl ? extreme(cl, [1, 0, 0]) : null, lat = cl ? extreme(cl, [-1, 0, 0]) : null;
	const xm = med && lat ? Math.abs((med[0] + lat[0]) / 2) : 0.085;
	const yClav = cl ? cl.c[1] : 1.42;
	const xi = O("Xiphoid process"); const yXi = xi ? (extreme(xi, [0, -1, 0])?.[1] ?? xi.c[1]) : 1.2;
	const umb = OS(/^Umbilicus$/)[0]; const yUmb = umb ? umb.c[1] : 1.03;
	const ps = O("Pubic symphysis"); const yPub = ps ? (extreme(ps, [0, 1, 0])?.[1] ?? ps.c[1]) : 0.88;
	const c7 = O("Vertebra C7"), l5 = O("Vertebra L5"); const sc = O("Scapula", "r"); const ang = sc ? extreme(sc, [0, -1, 0]) : null;
	const t6 = O("Vertebra T6"); const st = O("Body of sternum") ?? O("Manubrium of sternum");
	const zb = t6 ? t6.c[2] - 0.04 : -0.1, zf = st ? st.c[2] + 0.02 : 0.1;
	const m: Marks = { xm, yClav, yXi, yUmb, yPub, yC7: c7 ? c7.c[1] : 1.48, yL5: l5 ? l5.c[1] : 1.0, xs: ang ? Math.abs(ang[0]) : 0.1, zMid: (zf + zb) / 2, zf, zb };
	MK = { k: mkey(), m }; return m;
}
/** Tinggi iga ke-k pada garis vertikal x (bagian depan/belakang). */
function ribY(k: number, side: "l" | "r", x: number, front: boolean): number | null {
	const os = [...OS(new RegExp(`^${cap(ORD[k - 1])} rib$`), side), ...OS(new RegExp(`^Costal cartilage of ${ORD[k - 1]} rib$`), side)]; if (!os.length) return null;
	const zc = os[0].c[2];
	const p = meanWhere(os, (q) => Math.abs(q[0] - x) < 0.011 && (front ? q[2] > zc - 0.005 : q[2] < zc + 0.005));
	return p ? p[1] : null;
}
/** Titik kulit untuk garis acuan pada tampilan tertentu: (a = koordinat horizontal tampilan, y). */
const onSkin = (v: View, a: number, y: number) => skinPoint(v, a, y, 0.0035);

// ================================================================ 21. PROYEKSI ORGAN
interface POrg { id: string; n: string; col: string; parts: { re: RegExp; keep?: (x: number, y: number, z: number) => boolean; side?: "l" | "r"; lbl?: string }[]; info: string; views: View[] }
const PORG: POrg[] = [
	{ id: "jantung", n: "Jantung", col: "#ef4444", views: ["depan", "kiri"], parts: [{ re: /^(Left ventricle|Right ventricle|Left atrium|Right atrium|Left auricle|Right auricle)$/ }],
		info: "Batas jantung (perkusi/proyeksi): kanan atas SIC 2 parasternal kanan, kanan bawah SIC 3–6 parasternal kanan, kiri atas SIC 2 parasternal kiri, apeks (iktus kordis) SIC 5 garis midklavikula kiri." },
	{ id: "paru", n: "Paru", col: "#60a5fa", views: ["depan", "belakang", "kanan", "kiri"], parts: [{ re: /lobe of right lung$/, lbl: "Paru kanan" }, { re: /lobe of left lung$/, lbl: "Paru kiri" }],
		info: "Aturan 6–8–10: batas bawah paru setinggi iga 6 di garis midklavikula, iga 8 di garis aksila tengah, iga 10 di garis skapula/paravertebral (ekspirasi tenang)." },
	{ id: "pleura", n: "Pleura", col: "#a78bfa", views: ["depan", "belakang", "kanan", "kiri"], parts: [{ re: /^Pleura$/, keep: (x) => x < 0, lbl: "Pleura kanan" }, { re: /^Pleura$/, keep: (x) => x > 0, lbl: "Pleura kiri" }],
		info: "Batas bawah pleura ±2 iga lebih rendah dari paru (aturan 8–10–12): iga 8 midklavikula, iga 10 aksila tengah, iga 12 paravertebral — ruang ini (resesus kostodiafragmatika) tempat cairan efusi pertama berkumpul." },
	{ id: "hati", n: "Hati", col: "#b45309", views: ["depan", "kanan"], parts: [{ re: /^Liver$/ }],
		info: "Batas atas hati (pekak) di SIC 5 garis midklavikula kanan; tepi bawah di arkus kosta. Rentang hati normal di garis midklavikula 6–12 cm." },
	{ id: "lambung", n: "Lambung", col: "#f472b6", views: ["depan"], parts: [{ re: /^Stomach$/ }], info: "Ruang Traube (timpani lambung) di kiri bawah dada; menjadi redup pada splenomegali atau efusi pleura kiri." },
	{ id: "empedu", n: "Kandung empedu", col: "#22c55e", views: ["depan"], parts: [{ re: /^Gallbladder$/ }], info: "Fundus kandung empedu di perpotongan garis midklavikula kanan dengan arkus kosta (ujung kartilago iga 9) — titik Murphy." },
	{ id: "limpa", n: "Limpa", col: "#7c3aed", views: ["belakang", "kiri"], parts: [{ re: /^Spleen$/ }], info: "Limpa terletak di bawah iga 9–11 kiri, sumbu panjang sejajar iga 10, garis aksila tengah; normal tidak teraba (harus membesar ±2–3× untuk teraba)." },
	{ id: "ginjal", n: "Ginjal", col: "#f59e0b", views: ["belakang"], parts: [{ re: /^Kidney$/, side: "r", lbl: "Ginjal kanan" }, { re: /^Kidney$/, side: "l", lbl: "Ginjal kiri" }],
		info: "Ginjal setinggi T12–L3; ginjal kanan ±2 cm lebih rendah (terdesak hati). Sudut kostovertebra (iga 12 – tulang belakang) = tempat ketok CVA." },
	{ id: "pankreas", n: "Pankreas", col: "#eab308", views: ["depan"], parts: [{ re: /^Pancreas$/ }], info: "Pankreas menyilang setinggi L1–L2 (bidang transpilorik), kepala di lengkung duodenum kanan." },
	{ id: "kemih", n: "Kandung kemih", col: "#06b6d4", views: ["depan"], parts: [{ re: /^Urinary bladder$/ }], info: "Kandung kemih kosong berada di belakang simfisis; bila penuh (retensi) teraba/redup di suprapubik bahkan sampai umbilikus." },
	{ id: "kolon", n: "Usus besar", col: "#a16207", views: ["depan"], parts: [{ re: /^(Ascending colon|Transverse colon|Descending colon|Sigmoid colon)$/ }], info: "Kolon membingkai rongga perut: asendens di kanan, transversum melintang, desendens di kiri, sigmoid di fossa iliaka kiri." },
	{ id: "apendiks", n: "Apendiks", col: "#dc2626", views: ["depan"], parts: [{ re: /^Vermiform appendix$/ }], info: "Pangkal apendiks diproyeksikan di titik McBurney: 1/3 lateral garis antara SIAS kanan dan umbilikus." },
];
const PJ = { view: "depan" as View, on: new Set(["jantung", "paru", "hati"]), lines: true, ribs: true, tembus: false, busy: false, facts: [] as string[] };
const OUT = new Map<string, V3[][]>();
function outlines(o: POrg, part: POrg["parts"][number], v: View): V3[][] {
	const key = mkey() + o.id + (part.lbl ?? "") + v; const ex = OUT.get(key); if (ex) return ex;
	const os = OS(part.re, part.side); const r = os.length ? outlineOnSkin(os, v, 1, part.keep) : [];
	OUT.set(key, r); return r;
}
function drawProj(c: Ctx) {
	const M = marks(); const v = PJ.view; c.v.clearProps(); c.v.pins = []; PJ.facts = [];
	const front = v === "depan", back = v === "belakang";
	// garis acuan
	if (PJ.lines) {
		const L: [string, number, string][] = front ? [["Garis midsternal", 0, "#e2e8f0"], ["Garis midklavikula kanan", -M.xm, "#cbd5e1"], ["Garis midklavikula kiri", M.xm, "#cbd5e1"]]
			: back ? [["Garis vertebral", 0, "#e2e8f0"], ["Garis skapula kanan", -M.xs, "#cbd5e1"], ["Garis skapula kiri", M.xs, "#cbd5e1"]]
			: [["Garis aksila anterior", M.zMid + (M.zf - M.zMid) * 0.55, "#cbd5e1"], ["Garis aksila tengah", M.zMid, "#e2e8f0"], ["Garis aksila posterior", M.zMid - (M.zMid - M.zb) * 0.55, "#cbd5e1"]];
		const y0 = back ? M.yC7 : M.yClav + 0.005, y1 = back ? M.yL5 - 0.04 : front ? M.yPub : M.yUmb - 0.08;
		for (const [nm, coord, col] of L) {
			const pts: V3[] = [];
			for (let y = y0; y >= y1; y -= 0.008) { const a = front ? -coord : back ? coord : v === "kanan" ? -coord : coord; const p = onSkin(v, a, y); if (p) pts.push(p); }
			const t = tube(pts, 0.0019, col, { opacity: 0.9 }); if (t) c.v.addProp(t);
			if (pts[0]) c.v.pins.push({ c: pts[Math.min(pts.length - 1, 3)], text: nm.replace("Garis ", ""), color: "#94a3b8", note: true });
		}
	}
	// nomor iga
	if (PJ.ribs) {
		const lineX = front ? -M.xm : back ? -M.xs : 0; const side: "l" | "r" = v === "kiri" ? "l" : "r";
		for (let k = 1; k <= 12; k++) {
			if (front && k > 10) continue; if (back && k < 3) continue;
			let y: number | null = null; let p: V3 | null = null;
			if (front || back) { y = ribY(k, side, lineX, front); if (y !== null) p = onSkin(v, front ? -lineX : lineX, y); }
			else { const os = [...OS(new RegExp(`^${cap(ORD[k - 1])} rib$`), side)]; const q = os.length ? extreme(os[0], [side === "r" ? -1 : 1, 0, 0]) : null; if (q) { y = q[1]; p = onSkin(v, v === "kanan" ? -q[2] : q[2], q[1]); } }
			if (p) c.v.pins.push({ c: p, text: "iga " + k, color: "#475569" });
		}
	}
	// organ
	for (const o of PORG) {
		if (!PJ.on.has(o.id)) continue;
		for (const part of o.parts) {
			for (const loop of outlines(o, part, v)) {
				const t = tube(loop, 0.0028, o.col, { closed: true }); if (t) c.v.addProp(t);
				const top = loop.reduce((a, b) => (b[1] > a[1] ? b : a));
				c.v.pins.push({ c: top, text: part.lbl ?? o.n, color: o.col, big: false });
			}
		}
	}
	// fakta dari model: batas bawah paru kanan & apeks jantung (tampak depan)
	if (front) {
		const rl = PORG.find((o) => o.id === "paru")!; const loops = outlines(rl, rl.parts[0], "depan");
		const ribsY = Array.from({ length: 10 }, (_, i) => ribY(i + 1, "r", -M.xm, true));
		const near = loops.flat().filter((p) => Math.abs(p[0] + M.xm) < 0.012);
		if (near.length) { const yl = Math.min(...near.map((p) => p[1])); let best = 0, bd = 9; ribsY.forEach((y, i) => { if (y !== null && Math.abs(y - yl) < bd) { bd = Math.abs(y - yl); best = i + 1; } }); if (best) PJ.facts.push(`Batas bawah paru kanan di garis midklavikula model ≈ setinggi iga ${best} (normal: iga 6).`); }
		const hj = PORG.find((o) => o.id === "jantung")!; const hl = outlines(hj, hj.parts[0], "depan").flat();
		if (hl.length) { const apex = hl.reduce((a, b) => (b[0] - b[1] * 0.6 > a[0] - a[1] * 0.6 ? b : a)); const ribsL = Array.from({ length: 8 }, (_, i) => ribY(i + 1, "l", Math.min(M.xm, apex[0]), true)); let ics = 0; for (let i = 0; i < 7; i++) { const a = ribsL[i], b = ribsL[i + 1]; if (a !== null && b !== null && apex[1] <= a && apex[1] >= b) ics = i + 1; } PJ.facts.push(`Apeks jantung model: ${fmt(apex[0] * 100)} cm kiri garis tengah${ics ? `, setinggi SIC ${ics}` : ""} (normal SIC 5, ±7–9 cm dari garis tengah).`); }
		const lv = PORG.find((o) => o.id === "hati")!; const ll = outlines(lv, lv.parts[0], "depan").flat().filter((p) => Math.abs(p[0] + M.xm) < 0.012);
		if (ll.length > 1) { const span = Math.max(...ll.map((p) => p[1])) - Math.min(...ll.map((p) => p[1])); PJ.facts.push(`Rentang hati di garis midklavikula kanan model: ${fmt(span * 100)} cm (normal 6–12 cm).`); }
	}
	c.redraw();
}
function showProj(c: Ctx) {
	c.setLayers(PJ.tembus ? ["1", "5", "8", "9"] : ["9"]); c.v.showAll(); c.v.setOpacity("9", PJ.tembus ? 0.35 : 1);
	const M = marks(); c.v.view(PJ.view, true, { c: [0, (M.yClav + M.yPub) / 2 + 0.03, 0], r: 0.36 });
	PJ.busy = true; c.redraw();
	window.setTimeout(() => { PJ.busy = false; drawProj(c); }, 30);
}
const PROYEKSI: Mode = {
	id: "c:proyeksi", cat: "klinis", icon: "🗺️", label: "Proyeksi organ di permukaan tubuh", models: ["m", "f"],
	desc: "Garis batas jantung, paru, pleura, hati, limpa, ginjal, dll. dari siluet organ model ditempel di kulit, lengkap dengan garis midklavikula/aksila/skapula dan nomor iga — untuk inspeksi, palpasi & perkusi.",
	layers: ["9"],
	enter: (c) => { c.v.labelOn = false; showProj(c); },
	exit: (c) => { c.v.clearProps(); c.v.pins = []; c.v.setOpacity("9", 1); c.v.labelOn = true; },
	panel(c, el) {
		ph(el, "🗺️ Proyeksi organ di permukaan tubuh");
		tabs(el, [["depan", "Depan"], ["belakang", "Belakang"], ["kanan", "Samping kanan"], ["kiri", "Samping kiri"]], PJ.view, (v) => { PJ.view = v; PJ.on = new Set(PORG.filter((o) => o.views.includes(v)).slice(0, 4).map((o) => o.id)); showProj(c); });
		if (PJ.busy) { note(el, "Menghitung siluet organ…"); return; }
		chips(el, PORG.filter((o) => o.views.includes(PJ.view)).map((o) => ({ id: o.id, label: o.n, color: o.col })), [...PJ.on], (id) => { if (PJ.on.has(id)) PJ.on.delete(id); else PJ.on.add(id); drawProj(c); });
		const r = row(el);
		btn(r, PJ.lines ? "✓ Garis acuan" : "Garis acuan", () => { PJ.lines = !PJ.lines; drawProj(c); }, PJ.lines);
		btn(r, PJ.ribs ? "✓ Nomor iga" : "Nomor iga", () => { PJ.ribs = !PJ.ribs; drawProj(c); }, PJ.ribs);
		btn(r, PJ.tembus ? "✓ Kulit tembus" : "Kulit tembus", () => { PJ.tembus = !PJ.tembus; showProj(c); }, PJ.tembus);
		for (const f of PJ.facts) note(el, "📏 " + f, "ok");
		for (const o of PORG) if (PJ.on.has(o.id) && o.views.includes(PJ.view)) { const d = el.createDiv("mp-58-pinfo"); d.style.setProperty("--cc", o.col); d.createDiv({ cls: "mp-58-pt", text: o.n }); d.createDiv({ text: o.info }); }
	},
};

// ================================================================ 22. PERKUSI VIRTUAL
type Note = "sonor" | "hipersonor" | "timpani" | "redup" | "pekak";
const NCOL: Record<Note, string> = { sonor: "#3b82f6", hipersonor: "#8b5cf6", timpani: "#22c55e", redup: "#f59e0b", pekak: "#b91c1c" };
const NDESC: Record<Note, string> = { sonor: "resonan, nada rendah & panjang (paru normal)", hipersonor: "lebih keras, lebih panjang (udara berlebih)", timpani: "seperti gendang, nada tinggi (organ berisi gas)", redup: "nada pendek, teredam (organ padat/cairan sebagian)", pekak: "sangat teredam, 'seperti mengetuk paha' (organ padat besar/cairan)" };
const CODES: { k: number; n: string; re: RegExp; note: Note }[] = [
	{ k: 1, n: "paru — lobus atas kanan", re: /^Superior lobe of right lung$/, note: "sonor" }, { k: 2, n: "paru — lobus tengah kanan", re: /^Middle lobe of right lung$/, note: "sonor" },
	{ k: 3, n: "paru — lobus bawah kanan", re: /^Inferior lobe of right lung$/, note: "sonor" }, { k: 4, n: "paru — lobus atas kiri", re: /^Superior lobe of left lung$/, note: "sonor" },
	{ k: 5, n: "paru — lobus bawah kiri", re: /^Inferior lobe of left lung$/, note: "sonor" }, { k: 6, n: "jantung", re: /^(Left ventricle|Right ventricle|Left atrium|Right atrium)$/, note: "redup" },
	{ k: 7, n: "hati", re: /^Liver$/, note: "pekak" }, { k: 8, n: "limpa", re: /^Spleen$/, note: "redup" }, { k: 9, n: "lambung (gas)", re: /^Stomach$/, note: "timpani" },
	{ k: 10, n: "usus besar (gas)", re: /^(Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Rectum)$/, note: "timpani" }, { k: 11, n: "usus halus", re: /^(Jejunum|Ileum|Duodenum)$/, note: "timpani" },
	{ k: 12, n: "ginjal", re: /^Kidney$/, note: "redup" }, { k: 13, n: "kandung kemih", re: /^Urinary bladder$/, note: "redup" },
];
const SCEN = [
	{ id: "normal", n: "Normal" }, { id: "efusi", n: "Efusi pleura kanan" }, { id: "pneumo", n: "Pneumotoraks kiri" }, { id: "pneumonia", n: "Konsolidasi lobus bawah kanan" },
	{ id: "ppok", n: "PPOK/emfisema" }, { id: "hepato", n: "Hepatomegali" }, { id: "spleno", n: "Splenomegali" }, { id: "asites", n: "Asites" }, { id: "retensi", n: "Retensi urin" },
];
const PK = { scen: "normal", map: true, miring: false, taps: [] as { p: V3; note: Note; organ: string; depth: number }[], busy: false };
let VX: { key: number; v: Vox; liverTop: number; liverBot: Map<number, number>; lungBot: number; lungTop: number } | null = null;
function vox() {
	if (VX && VX.key === mkey()) return VX;
	const groups: [number, AObj[]][] = CODES.map((c) => [c.k, OS(c.re)] as [number, AObj[]]).filter(([, os]) => os.length);
	const all = groups.flatMap(([, os]) => os);
	const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
	for (const o of all) { const r = boundR(o); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], o.c[k] - r); hi[k] = Math.max(hi[k], o.c[k] + r); } }
	for (let k = 0; k < 3; k++) { lo[k] -= 0.03; hi[k] += 0.03; }
	const v = voxelize(groups, lo, hi, 0.01);
	const liver = OS(/^Liver$/)[0]; const lungs = OS(/lobe of (right|left) lung$/);
	const liverBot = new Map<number, number>();
	if (liver) { const P = sysGeo(liver.sys).pos; for (let q = liver.v0; q < liver.v0 + liver.vn; q++) { const b = Math.round(P[q * 3] * 50); const y = P[q * 3 + 1]; if (!liverBot.has(b) || y < liverBot.get(b)!) liverBot.set(b, y); } }
	VX = { key: mkey(), v, liverTop: liver ? (extreme(liver, [0, 1, 0])?.[1] ?? 1.2) : 1.2, liverBot, lungBot: Math.min(...lungs.map((o) => extreme(o, [0, -1, 0])?.[1] ?? 1.1)), lungTop: Math.max(...lungs.map((o) => extreme(o, [0, 1, 0])?.[1] ?? 1.5)) };
	return VX;
}
/** Arah ke dalam: kebalikan normal kulit terdekat (bila tersedia), bila tidak menuju sumbu badan. */
let NRM: Float32Array | null = null;
export function setSkinNormals(n: Float32Array | null) { NRM = n; }
function inward(p: V3, vi = -1): V3 {
	const M = marks(); const ax = vnorm([-p[0], 0, M.zMid - p[2]]);
	if (NRM && vi >= 0) { const n: V3 = [-NRM[vi * 3], -NRM[vi * 3 + 1], -NRM[vi * 3 + 2]]; const d = vnorm([n[0] * 0.7 + ax[0] * 0.3, n[1] * 0.5, n[2] * 0.7 + ax[2] * 0.3]); if (d[0] * ax[0] + d[2] * ax[2] > 0.2) return d; }
	return ax;
}
function percuss(p: V3, vi = -1): { note: Note; organ: string; depth: number } {
	const X = vox(); const M = marks();
	const d = inward(p, vi); let code = 0, t = 0.004;
	for (; t <= 0.09; t += 0.004) { code = voxAt(X.v, [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]); if (code) break; }
	const cd = CODES.find((c) => c.k === code);
	let note: Note = cd ? cd.note : "pekak"; let organ = cd ? cd.n : "otot/tulang tebal (tanpa organ berongga di bawahnya)";
	const front = p[2] > M.zMid; const abd = p[1] < M.yXi && p[1] > M.yPub;
	const lungR = code >= 1 && code <= 3, lungL = code === 4 || code === 5;
	switch (PK.scen) {
		case "efusi": { if (lungR || (code === 0 && p[0] < -0.03 && p[1] < X.lungBot + 0.12 && p[1] > M.yXi - 0.06)) { const lvl = X.lungBot + (X.lungTop - X.lungBot) * 0.33 + Math.abs(p[0]) * 0.18; if (p[1] < lvl) { note = "pekak"; organ = "cairan pleura (efusi) — garis Ellis–Damoiseau lebih tinggi di lateral"; } } break; }
		case "pneumo": if (lungL) { note = "hipersonor"; organ = "udara di rongga pleura kiri (pneumotoraks)"; } if (code === 6 && p[0] > 0.02) { note = "hipersonor"; organ = "udara pleura menutupi redup jantung"; } break;
		case "pneumonia": if (code === 3) { note = "redup"; organ = "konsolidasi lobus bawah kanan (pneumonia)"; } break;
		case "ppok": if (lungR || lungL) { note = "hipersonor"; organ += " — hiperinflasi"; } if (code === 7 && p[1] > X.liverTop - 0.035) { note = "hipersonor"; organ = "paru hiperinflasi menurunkan batas pekak hati"; } if (code === 6) { note = "hipersonor"; organ = "redup jantung menyempit/hilang (hiperinflasi)"; } break;
		case "hepato": { const lb = X.liverBot.get(Math.round(p[0] * 50)); if (lb !== undefined && p[1] < lb && p[1] > lb - 0.045 && front && code !== 7) { note = "pekak"; organ = "hati membesar (tepi bawah turun ±4 cm)"; } break; }
		case "spleno": if (p[0] > 0.03 && p[1] < M.yXi + 0.04 && p[1] > M.yUmb && (code === 9 || code === 10 || code === 8)) { note = "redup"; organ = "limpa membesar — ruang Traube redup"; } break;
		case "asites": if (abd && p[1] < M.yUmb + 0.05) { const flank = PK.miring ? p[0] < 0.02 : Math.abs(p[0]) > 0.085 || !front; if (flank) { note = "pekak"; organ = "cairan asites (bagian terendah)"; } else if (code === 10 || code === 11 || code === 9 || code === 0) { note = "timpani"; organ = "usus mengapung di atas cairan"; } } break;
		case "retensi": if (front && abd && p[1] < M.yUmb - 0.02 && Math.abs(p[0]) < 0.075) { note = "redup"; organ = "kandung kemih penuh (retensi urin)"; } break;
	}
	return { note, organ, depth: t };
}
function percMap(c: Ctx) {
	if (!PK.map) { c.v.overlay = null; c.v.recolor(); return; }
	const sm = skinMap(); if (!sm) return; const P = sysGeo("9").pos; const M = marks();
	const notes = new Uint8Array(sm.nv); const NL: Note[] = ["sonor", "hipersonor", "timpani", "redup", "pekak"];
	for (let v = 0; v < sm.nv; v++) { if (sm.seg[v] !== 5 && sm.seg[v] !== 6) continue; const y = P[v * 3 + 1]; if (y > M.yClav - 0.005 || y < M.yPub + 0.01) continue; const r = percuss([P[v * 3], y, P[v * 3 + 2]], v); notes[v] = NL.indexOf(r.note) + 1; }
	const cols = NL.map((n) => { const h = parseInt(NCOL[n].slice(1), 16); return [Math.pow(((h >> 16) & 255) / 255, 2.2), Math.pow(((h >> 8) & 255) / 255, 2.2), Math.pow((h & 255) / 255, 2.2)]; });
	c.v.overlay = (id, arr) => { if (id !== "9" || arr.length / 3 !== sm.nv) return; for (let v = 0; v < sm.nv; v++) { const n = notes[v]; if (!n) continue; const cc = cols[n - 1]; arr[v * 3] = arr[v * 3] * 0.35 + cc[0] * 0.65; arr[v * 3 + 1] = arr[v * 3 + 1] * 0.35 + cc[1] * 0.65; arr[v * 3 + 2] = arr[v * 3 + 2] * 0.35 + cc[2] * 0.65; } };
	c.v.recolor();
}
function showPerk(c: Ctx) {
	c.setLayers(["9"]); c.v.showAll(); c.v.setOpacity("9", 1);
	const sm9 = (c.v.sys as Map<string, { geo: { getAttribute(n: string): { array: ArrayLike<number> } } }>).get("9"); setSkinNormals(sm9 ? (sm9.geo.getAttribute("normal").array as Float32Array) : null);
	PK.busy = true; c.redraw();
	window.setTimeout(() => { vox(); percMap(c); PK.busy = false; c.v.pins = PK.taps.map((t) => ({ c: t.p, text: t.note, color: NCOL[t.note] })); c.redraw(); }, 30);
}
const PERKUSI: Mode = {
	id: "c:perkusi", cat: "klinis", icon: "🥁", label: "Perkusi virtual", models: ["m", "f"],
	desc: "Ketuk dada & perut di model 3D: suara sonor, hipersonor, timpani, redup, atau pekak dihitung dari organ di bawah jari (voksel model) dan terdengar. Peta perkusi berwarna + skenario efusi, pneumotoraks, konsolidasi, PPOK, hepato/splenomegali, asites (shifting dullness), retensi urin.",
	layers: ["9"],
	enter: (c) => { c.v.labelOn = false; c.v.view("depan", true); showPerk(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.pins = []; c.v.labelOn = true; },
	pick: (c, o, ev) => {
		const h = c.v.surfaceAt(ev.x, ev.y); if (!h || h.o.sys !== "9") { if (o) c.toast(nameOf(o)); return; }
		const P9 = sysGeo("9").pos; let vi = -1, bd = Infinity; for (let v = h.o.v0; v < h.o.v0 + h.o.vn; v++) { const dd = (P9[v * 3] - h.p[0]) ** 2 + (P9[v * 3 + 1] - h.p[1]) ** 2 + (P9[v * 3 + 2] - h.p[2]) ** 2; if (dd < bd) { bd = dd; vi = v; } }
		const r = percuss(h.p, vi); percSound(r.note);
		PK.taps.unshift({ p: h.p, note: r.note, organ: r.organ, depth: r.depth }); PK.taps = PK.taps.slice(0, 10);
		c.v.pins = PK.taps.map((t) => ({ c: t.p, text: t.note, color: NCOL[t.note] })); c.redraw();
	},
	panel(c, el) {
		ph(el, "🥁 Perkusi virtual", "Ketuk (klik) dada/perut/punggung model — dengarkan bunyinya. Nyalakan suara perangkat.");
		chips(el, SCEN.map((s) => ({ id: s.id, label: s.n })), PK.scen, (id) => { PK.scen = id; PK.taps = []; showPerk(c); });
		if (PK.scen === "asites") chips(el, [{ id: "t", label: "Telentang" }, { id: "m", label: "Miring kanan (shifting dullness)" }], PK.miring ? "m" : "t", (id) => { PK.miring = id === "m"; showPerk(c); }, "is-mini");
		const r = row(el); btn(r, PK.map ? "✓ Peta perkusi" : "Peta perkusi", () => { PK.map = !PK.map; percMap(c); c.redraw(); }, PK.map);
		btn(r, "Depan", () => c.v.view("depan", true)); btn(r, "Belakang", () => c.v.view("belakang", true)); btn(r, "Samping", () => c.v.view("kanan", true));
		if (PK.busy) { note(el, "Menyiapkan voksel organ…"); return; }
		legend(el, (Object.keys(NCOL) as Note[]).map((n) => [NCOL[n], n] as [string, string]));
		const t = PK.taps[0];
		if (t) { const d = el.createDiv("mp-58-perc"); d.style.setProperty("--cc", NCOL[t.note]); d.createDiv({ cls: "mp-58-pn", text: t.note.toUpperCase() }); d.createDiv({ text: `${t.organ}` }); d.createDiv({ cls: "mp-small mp-muted", text: `${NDESC[t.note]} · organ di kedalaman ±${fmt(t.depth * 100)} cm` }); btn(d, "🔊 Ulangi", () => percSound(t.note)); }
		else note(el, "Klik titik di kulit dada atau perut untuk mengetuk.");
		sec(el, "Contoh bunyi");
		const ex = row(el); for (const n of Object.keys(NCOL) as Note[]) btn(ex, n, () => percSound(n));
		note(el, PK.scen === "asites" ? "Shifting dullness: pada posisi telentang flank pekak & periumbilikal timpani; saat miring, batas pekak berpindah ke sisi bawah (cairan bebas mengikuti gravitasi)." : "Perkusi dari atas ke bawah dan bandingkan kiri–kanan; jari tengah tangan kiri menempel di sela iga, ketuk dengan ujung jari tengah kanan dari pergelangan.");
	},
};

// ================================================================ 23. SARAF KUTANEUS vs DERMATOM
const KT = { mode: "saraf" as "saraf" | "dermatom" | "banding" | "polineuro", sel: -1, info: "" };
function cutColor(c: Ctx) {
	const sm = skinMap(); if (!sm) return; const O9 = objects().filter((o) => o.sys === "9");
	const lin = (r: number) => Math.pow(r, 2.2);
	const P = sysGeo("9").pos;
	const [hy0] = (() => { const h = O9.filter((o) => /^(Palm|Dorsum of hand)$/.test(o.base)); return [h.length ? Math.max(...h.map((o) => o.c[1])) + 0.02 : 0.9]; })();
	const fy = (() => { const f = O9.filter((o) => /^(Dorsum of foot)$/.test(o.base)); return f.length ? Math.max(...f.map((o) => o.c[1])) + 0.1 : 0.15; })();
	c.v.overlay = (id, arr, objs) => {
		if (id !== "9" || arr.length / 3 !== sm.nv) return;
		for (const o of objs) {
			for (let v = o.v0; v < o.v0 + o.vn; v++) {
				let col: [number, number, number] | null = null;
				const useDerm = KT.mode === "dermatom" || (KT.mode === "banding" && P[v * 3] > 0);
				if (KT.mode === "polineuro") {
					const seg = sm.seg[v]; const y = P[v * 3 + 1];
					const distal = ((seg >= 18 && seg <= 21) || (seg >= 14 && seg <= 17 && y < hy0 + 0.06)) || ((seg >= 30) || (seg >= 26 && seg <= 29 && y < fy));
					if (distal) col = [0.12, 0.45, 0.85];
				} else if (useDerm) { const d = sm.derm[v]; if (d) col = dermColor(d); }
				else { const k = sm.cut[v]; if (k) col = CUTS[k].col; if (KT.sel >= 0 && k !== KT.sel) col = null; }
				if (!col) { if (KT.sel >= 0 && !useDerm && KT.mode !== "polineuro") { const g = (arr[v * 3] + arr[v * 3 + 1] + arr[v * 3 + 2]) / 3; arr[v * 3] = arr[v * 3 + 1] = arr[v * 3 + 2] = g * 0.7; } continue; }
				arr[v * 3] = lin(col[0]); arr[v * 3 + 1] = lin(col[1]); arr[v * 3 + 2] = lin(col[2]);
			}
		}
	};
	c.v.recolor();
	const ner = KT.sel > 0 ? CUTS[KT.sel].nerve : null;
	c.v.setGlow(ner ? objects().filter((o) => o.sys === "7" && ner.test(o.base)) : [], 0xfacc15);
}
const KUTANEUS: Mode = {
	id: "c:kutaneus", cat: "klinis", icon: "🧤", label: "Saraf kutaneus vs dermatom", models: ["m", "f"],
	desc: "Peta persarafan kulit oleh SARAF TEPI (n. medianus, ulnaris, radialis, peroneus, safenus, dll.) dibandingkan DERMATOM (radiks). Mode banding: sisi kanan saraf tepi, sisi kiri dermatom. Plus pola 'sarung tangan & kaus kaki' polineuropati.",
	layers: ["9", "7"],
	enter: (c) => { c.v.labelOn = false; c.setLayers(["9", "7"]); c.v.showAll(); c.v.setOpacity("9", 1); cutColor(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.setGlow([]); c.v.labelOn = true; },
	pick: (c, o, ev) => {
		const h = c.v.surfaceAt(ev.x, ev.y); const sm = skinMap(); if (!h || h.o.sys !== "9" || !sm) { if (o) c.toast(nameOf(o)); return; }
		const P = sysGeo("9").pos; let best = -1, bd = Infinity; for (let v = h.o.v0; v < h.o.v0 + h.o.vn; v++) { const d = (P[v * 3] - h.p[0]) ** 2 + (P[v * 3 + 1] - h.p[1]) ** 2 + (P[v * 3 + 2] - h.p[2]) ** 2; if (d < bd) { bd = d; best = v; } }
		if (best < 0) return; const k = sm.cut[best], d = sm.derm[best];
		KT.info = `${nameOf(h.o)}: saraf ${k ? CUTS[k].n + " (" + CUTS[k].root + ")" : "—"} · dermatom ${d ? DERMS[d] : "—"}`;
		if (KT.mode === "saraf") { KT.sel = k || -1; cutColor(c); }
		c.redraw();
	},
	panel(c, el) {
		ph(el, "🧤 Saraf kutaneus vs dermatom", "Ketuk kulit untuk melihat saraf tepi & dermatomnya.");
		tabs(el, [["saraf", "Saraf tepi"], ["dermatom", "Dermatom"], ["banding", "Banding (ka/ki)"], ["polineuro", "Polineuropati"]], KT.mode, (m) => { KT.mode = m; KT.sel = -1; cutColor(c); c.redraw(); });
		if (KT.info) note(el, KT.info, "ok");
		if (KT.mode === "banding") note(el, "Sisi KANAN pasien: saraf tepi · sisi KIRI pasien: dermatom. Perhatikan: wilayah saraf tepi berbatas tegas & sering melintasi beberapa dermatom.");
		if (KT.mode === "polineuro") note(el, "Pola 'sarung tangan & kaus kaki' (stocking-glove): polineuropati panjang-tergantung (DM, alkohol, defisiensi B12, kemoterapi) — serabut terpanjang (kaki) terkena lebih dulu, lalu tangan.", "warn");
		if (KT.mode === "saraf" || KT.mode === "banding") {
			const g = el.createDiv("mp-58-cutl");
			CUTS.forEach((ct, i) => { if (!i) return; const b = g.createEl("button", { cls: "mp-58-cut" + (KT.sel === i ? " is-on" : "") }); b.createSpan({ cls: "mp-58-ld" }).style.background = `rgb(${ct.col.map((x) => Math.round(x * 255)).join(",")})`; b.createSpan({ text: ct.n }); b.createSpan({ cls: "mp-58-cutr", text: ct.root }); b.onclick = () => { KT.sel = KT.sel === i ? -1 : i; KT.mode = KT.mode === "banding" ? "saraf" : KT.mode; cutColor(c); c.redraw(); }; });
		}
		note(el, "Lesi saraf tepi → baal sesuai wilayah saraf (mis. CTS: jari 1–3½ telapak). Lesi radiks (HNP) → baal sesuai dermatom (mis. L5: punggung kaki & ibu jari). Batas antardermatom saling tumpang tindih, sehingga lesi satu radiks sering hanya menyebabkan hipestesia ringan.");
	},
};

// ================================================================ 24. SISTEM SARAF OTONOM
interface Oto { id: string; n: string; organ: RegExp; sim: string; simSeg: string; simGang: string; para: string; paraN: RegExp | null; paraNuk: string; efS: string; efP: string; klinis: string }
const OTO: Oto[] = [
	{ id: "mata", n: "Mata (pupil)", organ: /^(Iris|Lens|Ciliary body)$/, simSeg: "T1 (pusat siliospinal Budge)", simGang: "ganglion servikal superior → pleksus karotis interna", sim: "Midriasis (m. dilator pupil), m. tarsal superior (kelopak)", para: "N. III (nukleus Edinger–Westphal) → ganglion siliaris", paraN: /^Oculomotor nerve \(III\)$/, paraNuk: "Edinger–Westphal", efS: "Pupil melebar, kelopak terangkat", efP: "Pupil mengecil (miosis), akomodasi (m. siliaris)",
		klinis: "Sindrom Horner = gangguan jalur simpatis 3 neuron (hipotalamus → T1 → ganglion servikal superior → a. karotis interna → mata): ptosis ringan, miosis, anhidrosis wajah ipsilateral. Penyebab: tumor Pancoast di apeks paru, diseksi a. karotis, stroke medula lateral, trauma leher." },
	{ id: "ludah", n: "Kelenjar ludah & air mata", organ: /^(Parotid gland|Submandibular gland|Sublingual gland|Lacrimal gland)$/, simSeg: "T1–T2", simGang: "ganglion servikal superior", sim: "Ludah sedikit & kental", para: "N. VII (lakrimal, submandibular, sublingual) & N. IX (parotis)", paraN: /^(Facial nerve \(VII\)|Glossopharyngeal nerve \(IX\))$/, paraNuk: "salivatorius superior & inferior", efS: "Sekresi kental, sedikit", efP: "Sekresi encer & banyak; air mata",
		klinis: "Sindrom Frey (berkeringat di pipi saat makan) setelah parotidektomi: regenerasi serabut parasimpatis n. IX salah arah ke kelenjar keringat. Obat antikolinergik → mulut kering." },
	{ id: "jantung", n: "Jantung", organ: /^(Left ventricle|Right ventricle|Left atrium|Right atrium)$/, simSeg: "T1–T4 (T5)", simGang: "ganglion servikal & torakal atas → n. kardiakus", sim: "Frekuensi & kontraktilitas naik (β1)", para: "N. X (vagus) — nukleus ambiguus & dorsal", paraN: /^Vagus nerve \(X\)$/, paraNuk: "ambiguus & dorsal vagus", efS: "Takikardia, kontraksi lebih kuat", efP: "Bradikardia (nodus SA & AV)",
		klinis: "Nyeri iskemia jantung ikut serabut aferen simpatis T1–T4 → nyeri alih ke dada & lengan kiri (dermatom T1–T4). Manuver vagal (Valsava, pijat sinus karotis) menghentikan SVT." },
	{ id: "paru", n: "Paru & bronkus", organ: /lobe of (right|left) lung$|^(Trachea|Right main bronchus|Left main bronchus)$/, simSeg: "T2–T4", simGang: "ganglion torakal atas", sim: "Bronkodilatasi (β2)", para: "N. X (vagus)", paraN: /^Vagus nerve \(X\)$/, paraNuk: "dorsal vagus", efS: "Bronkodilatasi", efP: "Bronkokonstriksi, sekresi lendir",
		klinis: "Agonis β2 (salbutamol) & antikolinergik (ipratropium/tiotropium) adalah dasar terapi asma & PPOK; penyekat β nonselektif dapat memicu bronkospasme." },
	{ id: "gi", n: "Lambung & usus", organ: /^(Stomach|Duodenum|Jejunum|Ascending colon|Transverse colon)$/, simSeg: "T5–T12 (n. splanknikus mayor, minor, imus)", simGang: "ganglion seliaka & mesenterika superior", sim: "Motilitas & sekresi turun, sfingter kontraksi", para: "N. X sampai 2/3 kolon transversum; S2–S4 (n. splanknikus pelvis) untuk kolon distal", paraN: /^Vagus nerve \(X\)$/, paraNuk: "dorsal vagus", efS: "Peristaltik turun, sfingter menutup", efP: "Peristaltik & sekresi naik, sfingter membuka",
		klinis: "Nyeri visera alih sesuai segmen simpatis: lambung/duodenum → epigastrium (T6–T9), usus halus → periumbilikal (T10), kolon → hipogastrium (T11–L1). Ileus paralitik pascaoperasi: dominasi simpatis." },
	{ id: "adrenal", n: "Ginjal & adrenal", organ: /^(Kidney|Suprarenal gland|Adrenal gland)$/, simSeg: "T10–L1", simGang: "medula adrenal = 'ganglion' (serabut praganglion langsung)", sim: "Renin naik (β1), medula adrenal melepas epinefrin", para: "N. X (sedikit peran)", paraN: /^Vagus nerve \(X\)$/, paraNuk: "dorsal vagus", efS: "Pelepasan epinefrin, renin", efP: "—",
		klinis: "Feokromositoma: tumor medula adrenal → hipertensi paroksismal, sakit kepala, berdebar, berkeringat." },
	{ id: "vesika", n: "Kandung kemih", organ: /^(Urinary bladder)$/, simSeg: "T11–L2 (n. hipogastrikus)", simGang: "ganglion mesenterika inferior/pleksus hipogastrik", sim: "Detrusor relaksasi (β3), sfingter interna kontraksi (α1) → MENAHAN", para: "S2–S4 (n. splanknikus pelvis)", paraN: null, paraNuk: "nukleus parasimpatis sakral", efS: "Penyimpanan urin", efP: "Detrusor kontraksi → BERKEMIH",
		klinis: "Kandung kemih neurogenik: lesi DI ATAS S2–S4 (UMN, mis. cedera medula torakal) → refleks/spastik, inkontinensia urgensi, disinergia detrusor-sfingter; lesi DI S2–S4/kauda ekuina (LMN) → flaksid, retensi & overflow. Lesi di atas T6 → risiko disrefleksia otonom." },
	{ id: "genital", n: "Genitalia", organ: /^(Penis|Corpus cavernosum.*|Clitoris|Uterus|Prostate|Testis|Vagina)$/, simSeg: "T11–L2", simGang: "pleksus hipogastrik", sim: "Ejakulasi (emisi)", para: "S2–S4 (n. erigentes)", paraN: null, paraNuk: "sakral", efS: "Emisi & ejakulasi ('Shoot' — simpatis)", efP: "Ereksi ('Point' — parasimpatis)",
		klinis: "Jembatan keledai 'Point and Shoot': ereksi = Parasimpatis (Point), ejakulasi = Simpatis (Shoot). Prostatektomi radikal dapat mencederai n. kavernosus → disfungsi ereksi." },
];
const OT = { id: "mata", horner: false };
function showOto(c: Ctx) {
	const o = OTO.find((x) => x.id === OT.id)!;
	c.setLayers(["1", "5", "7", "8"]); c.v.showAll(); c.v.setOpacity("1", 0.35);
	const sym = objects().filter((x) => /^(Sympathetic trunk|Ganglia of sympathetic trunk|Sympathetic nerves)$/.test(x.base));
	const par = o.paraN ? objects().filter((x) => o.paraN!.test(x.base)) : [];
	const org = objects().filter((x) => o.organ.test(x.base));
	c.v.setGlow(sym, 0xfacc15);
	c.v.select(null, [...org, ...par].map((x) => x.i));
	c.v.overlay = (id, arr, objs) => { if (id !== "7") return; for (const x of objs) { if (!par.includes(x)) continue; for (let v = x.v0; v < x.v0 + x.vn; v++) { arr[v * 3] = 0.05; arr[v * 3 + 1] = 0.6; arr[v * 3 + 2] = 0.2; } } };
	c.v.recolor();
	const pins: typeof c.v.pins = [];
	const segV = (seg: string): V3 | null => { const k = seg.split(/[ (]/)[0]; const map: Record<string, string> = { T1: "Vertebra C7", "T1–T2": "Vertebra C7", "T1–T4": "Vertebra T2", "T2–T4": "Vertebra T2", "T5–T12": "Vertebra T6", "T10–L1": "Vertebra T9", "T11–L2": "Vertebra T10" }; const vt = O(map[k] ?? "Vertebra T4"); return vt ? [vt.c[0], vt.c[1], vt.c[2] - 0.035] : null; };
	const sp = segV(o.simSeg); if (sp) pins.push({ c: sp, text: "Simpatis " + o.simSeg.split(" ")[0], color: "#facc15", big: true });
	const g = sym.find((x) => /Ganglia/.test(x.base)); if (g && o.id === "mata") { const top = extreme(g, [0, 1, 0]); if (top) pins.push({ c: top, text: "Ganglion servikal superior", color: "#facc15" }); }
	if (org[0]) pins.push({ c: org[0].c, text: o.n, color: "#22d3ee", big: true });
	if (par[0]) pins.push({ c: par[0].c, text: "Parasimpatis", color: "#22c55e", big: true });
	if (OT.horner && o.id === "mata") { const ap = O("Superior lobe of right lung"); if (ap) { const t = extreme(ap, [0, 1, 0]); if (t) pins.push({ c: t, text: "Tumor Pancoast (apeks paru)", color: "#ef4444", big: true }); } const ica = O("Internal carotid artery", "r"); if (ica) pins.push({ c: ica.c, text: "Neuron 3: pleksus a. karotis interna", color: "#fb923c" }); }
	c.v.pins = pins;
	if (org.length) { const ctr = org.reduce((a, x) => [a[0] + x.c[0] / org.length, a[1] + x.c[1] / org.length, a[2] + x.c[2] / org.length] as V3, [0, 0, 0] as V3); c.v.view(o.id === "mata" || o.id === "ludah" ? "kiri" : "depan", true, { c: [o.id === "mata" || o.id === "ludah" ? 0 : ctr[0] * 0.5, ctr[1] - (o.id === "mata" ? 0.08 : 0), ctr[2] * 0.3], r: o.id === "mata" || o.id === "ludah" ? 0.2 : 0.26 }); } else c.v.view("depan", true);
	c.redraw();
}
const OTONOM: Mode = {
	id: "c:otonom", cat: "klinis", icon: "⚙️", label: "Sistem saraf otonom per organ", models: ["m", "f"],
	desc: "Untuk tiap organ: asal simpatis (segmen & ganglion — rantai simpatis menyala kuning) vs parasimpatis (saraf kranial III, VII, IX, X atau S2–S4 — hijau), efek masing-masing, dan klinis: sindrom Horner, kandung kemih neurogenik, nyeri visera alih.",
	layers: ["1", "5", "7", "8"],
	enter: (c) => { c.v.labelOn = false; showOto(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.setGlow([]); c.v.select(null); c.v.pins = []; c.v.setOpacity("1", 1); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "⚙️ Sistem saraf otonom per organ");
		chips(el, OTO.map((o) => ({ id: o.id, label: o.n })), OT.id, (id) => { OT.id = id; OT.horner = false; showOto(c); });
		const o = OTO.find((x) => x.id === OT.id)!;
		legend(el, [["#facc15", "rantai & ganglion simpatis"], ["#22c55e", "saraf parasimpatis"], ["#22d3ee", "organ target"]]);
		const t = el.createDiv("mp-58-oto");
		const h = t.createDiv("mp-58-otoh"); h.createDiv({ text: "" }); h.createDiv({ cls: "is-s", text: "Simpatis" }); h.createDiv({ cls: "is-p", text: "Parasimpatis" });
		for (const [k, a, b] of [["Asal", o.simSeg, o.para], ["Ganglion/nukleus", o.simGang, o.paraNuk], ["Efek", o.efS, o.efP]]) { const r = t.createDiv("mp-58-otor"); r.createDiv({ cls: "mp-58-otok", text: k }); r.createDiv({ text: a }); r.createDiv({ text: b }); }
		note(el, o.klinis, "warn");
		if (o.id === "mata") btn(row(el), OT.horner ? "✓ Jalur sindrom Horner" : "Tampilkan jalur sindrom Horner (3 neuron)", () => { OT.horner = !OT.horner; showOto(c); }, OT.horner);
		void kv;
	},
};

export function registerFisik58() { for (const m of [PROYEKSI, PERKUSI, KUTANEUS, OTONOM]) regMode(m); }
