/**
 * MedPro 5.8 — KLINIS (2): TERITORI PEMBULUH OTAK & SINDROM STROKE · KORONER & LOKASI STEMI ·
 * GERAK BOLA MATA & PALSI · REFLEKS & MIOTOM.
 * Semua pewarnaan dihitung per verteks dari geometri model (girus, ventrikel jantung, bola mata) — bukan gambar.
 */
import * as THREE from "three";
import { nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { Ctx, Mode, NAV, regMode } from "./ctx";
import { extreme, O, vadd, vcross, vdot, vlen, vmul, vnorm, vsub, type V3 } from "./geo58";
import { armRig, flexToward, legRig, poseFn, abdToward, type PoseSpec } from "./pose58";
import { animate, btn, chips, kv, legend, note, ph, row, sec, tabs, tapSound } from "./ui58";
import { play } from "../sound";

const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const lin = (c: [number, number, number]): [number, number, number] => [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)];

// ================================================================ 3. TERITORI PEMBULUH OTAK & STROKE
const TER: { k: number; id: string; n: string; col: string; art: RegExp }[] = [
	{ k: 1, id: "ACA", n: "A. serebri anterior (ACA)", col: "#3b82f6", art: /^(Anterior cerebral artery|Callosomarginal artery|Frontal branches of callosomarginal artery|Orbitofrontal branches of anterior cerebral artery|Anterior communicating artery|Pericallosal artery)$/ },
	{ k: 2, id: "MCA", n: "A. serebri media (MCA)", col: "#22c55e", art: /^(Middle cerebral artery.*|Insular branches of middle cerebral artery.*|Parietal branches of middle cerebral artery|Temporal branches of middle cerebral artery)$/ },
	{ k: 3, id: "PCA", n: "A. serebri posterior (PCA)", col: "#f59e0b", art: /^(Posterior cerebral artery|Posterior communicating artery)$/ },
	{ k: 4, id: "VB", n: "Vertebrobasilar (batang otak)", col: "#a855f7", art: /^(Basilar artery|Vertebral artery|Lateral pontine branches of basilar artery|Medial pontine branches of basilar artery)$/ },
	{ k: 5, id: "SCA", n: "A. serebelaris superior (SCA)", col: "#ec4899", art: /^Superior cerebellar artery$/ },
	{ k: 6, id: "AICA", n: "AICA", col: "#06b6d4", art: /^Anterior inferior cerebellar artery$/ },
	{ k: 7, id: "PICA", n: "PICA", col: "#ef4444", art: /^Posterior inferior cerebellar artery$/ },
	{ k: 8, id: "LSA", n: "A. lentikulostriata (MCA dalam)", col: "#166534", art: /^Middle cerebral artery \(M1.*\)$/ },
];
const isBrain = (o: AObj) => o.sys === "7" && /gyr|lobule|Cuneus|Precuneus|pole|Insula|Cerebell|Vermis|Flocculus|Tonsil of cerebellum|Uvula|Nodule|Thalamus|Hypothalamus|Caudate|Putamen|Globus|Claustrum|Amygdala|Hippocamp|Lingula of cerebellum|Culmen|Declive|Folium|Tuber|Pyramis|Midbrain|Pons|Medulla oblongata|Pyramid of medulla|Corpus callosum|Wing of central lobule|Central lobule|quadrangular|semilunar|Biventral|Gracile lobule/i.test(o.base) && !/nerve|artery|vein|sinus|nucleus of/i.test(o.base);
interface BrainFrame { top: number; zMin: number; zMax: number; cx: number; cer: V3 }
let BF: { key: number; f: BrainFrame } | null = null;
function brainFrame(): BrainFrame {
	const os = objects(); if (BF && BF.key === os.length) return BF.f;
	let top = -9, zMin = 9, zMax = -9; const cer: V3 = [0, 0, 0]; let nc = 0;
	for (const o of os) { if (!isBrain(o)) continue; const hi = extreme(o, [0, 1, 0]); if (hi && hi[1] > top) top = hi[1]; const zf = extreme(o, [0, 0, 1]), zb = extreme(o, [0, 0, -1]); if (zf && zf[2] > zMax) zMax = zf[2]; if (zb && zb[2] < zMin) zMin = zb[2]; if (/Cerebell|lobule|Vermis|Tonsil of cerebellum|Culmen|Declive|Folium|Tuber|Pyramis|Uvula|Nodule|Flocculus|Lingula of cerebellum|Wing of central/i.test(o.base) && !/Superior parietal|Inferior parietal|Paracentral|Gracile/i.test(o.base)) { cer[0] += o.c[0]; cer[1] += o.c[1]; cer[2] += o.c[2]; nc++; } }
	const f: BrainFrame = { top, zMin, zMax, cx: 0, cer: nc ? [cer[0] / nc, cer[1] / nc, cer[2] / nc] : [0, top - 0.09, zMin + 0.03] };
	BF = { key: os.length, f }; return f;
}
function terOf(o: AObj, x: number, y: number, z: number, F: BrainFrame): number {
	const b = o.base;
	if (/Midbrain|Pons|Medulla oblongata|Pyramid of medulla/i.test(b)) return 4;
	if (/Cerebell|Vermis|Tonsil of cerebellum|Culmen|Declive|Folium|Tuber|Pyramis|Uvula|Nodule|Flocculus|Lingula of cerebellum|Wing of central lobule|Central lobule|quadrangular|semilunar|Biventral|Gracile lobule/i.test(b) && !/Paracentral/.test(b)) return y > F.cer[1] + 0.004 ? 5 : z > F.cer[2] + 0.005 ? 6 : 7;
	if (/Thalamus|Hippocamp|Amygdala/i.test(b)) return 3;
	if (/Caudate|Putamen|Globus|Claustrum|capsule/i.test(b)) return 8;
	const occB = F.zMin + (F.zMax - F.zMin) * 0.24;
	if (/Cuneus|Lingual gyrus|Occipital pole|occipital gyr|Lateral occipital|Calcarine|Lunate|occipital sulcus/i.test(b)) return 3;
	if (/Inferior temporal gyrus|occipitotemporal|Parahippocampal|Uncus|Collateral/i.test(b)) return 3;
	const medial = Math.abs(x - F.cx) < 0.016;
	if (/Cingulate|Paracentral|Precuneus|Straight gyrus|Callos|Subcallosal|Corpus callosum/i.test(b)) return z < occB + 0.01 ? 3 : 1;
	if (medial) return z < occB ? 3 : 1;
	if (y > F.top - 0.024 && z > occB) return 1;
	if (z < occB && y < F.top - 0.04) return 3;
	return 2;
}
interface Sindrom { id: string; label: string; ter: number[]; part?: (o: AObj, y: number, z: number, F: BrainFrame) => boolean; gejala: string[]; dom?: string; nondom?: string; art: string }
const SIN: Sindrom[] = [
	{ id: "aca", label: "ACA", art: "ACA", ter: [1], gejala: ["Hemiparesis & hemihipestesia kontralateral — TUNGKAI lebih berat dari lengan & wajah (homunkulus tungkai di sisi medial)", "Inkontinensia urin", "Abulia, apatis, perubahan perilaku (lobus frontal medial)", "Refleks memegang (grasp reflex)"] },
	{ id: "mcas", label: "MCA divisi superior", art: "MCA", ter: [2], part: (o, y, z, F) => z > F.zMin + (F.zMax - F.zMin) * 0.5 || /frontal|precentral|postcentral|Opercular|Triangular|Insula/i.test(o.base),
		gejala: ["Hemiparesis & hemihipestesia kontralateral — WAJAH & LENGAN > tungkai", "Deviasi konjugat mata ke sisi lesi", "Disartria"], dom: "Afasia Broca (motorik/ekspresif) — bicara tidak lancar, pemahaman relatif baik", nondom: "Neglect hemispasial kiri, anosognosia" },
	{ id: "mcai", label: "MCA divisi inferior", art: "MCA", ter: [2], part: (o) => /temporal|Supramarginal|Angular|Transverse temporal/i.test(o.base),
		gejala: ["Hemianopia homonim kuadran atas kontralateral ('pie in the sky', radiasio Meyer)", "Kelemahan motorik minimal"], dom: "Afasia Wernicke (sensorik/reseptif) — bicara lancar tapi tidak bermakna, pemahaman buruk", nondom: "Neglect, gangguan visuospasial" },
	{ id: "lak", label: "Lakunar (a. lentikulostriata)", art: "LSA", ter: [8], gejala: ["Hemiparesis MOTORIK MURNI kontralateral (wajah, lengan, tungkai setara) — kapsula interna krus posterior", "TANPA tanda kortikal: tidak ada afasia, neglect, atau hemianopia", "Faktor risiko utama: hipertensi kronik (lipohialinosis)"] },
	{ id: "pca", label: "PCA", art: "PCA", ter: [3], gejala: ["Hemianopia homonim kontralateral dengan macular sparing", "Sindrom talamus (Dejerine–Roussy): hipestesia lalu nyeri hemibadan kontralateral", "Gangguan memori (hipokampus)"], dom: "Aleksia tanpa agrafia (bila splenium korpus kalosum ikut)", nondom: "Prosopagnosia (bila bilateral/kanan)" },
	{ id: "bas", label: "A. basilaris", art: "VB", ter: [4, 5], gejala: ["Sindrom locked-in (pons ventral): tetraplegia & anartria, sadar penuh, hanya bisa berkedip & melirik vertikal", "Penurunan kesadaran sampai koma", "Palsi saraf kranial, diplopia, pupil pinpoint"] },
	{ id: "pica", label: "PICA — Wallenberg", art: "PICA", ter: [7, 4], part: (o, y, _z, F) => !/Pons|Midbrain/i.test(o.base) || y < F.cer[1],
		gejala: ["Hilang rasa nyeri & suhu WAJAH ipsilateral + BADAN kontralateral (traktus & nukleus spinal n. V, traktus spinotalamikus)", "Sindrom Horner ipsilateral", "Disfagia, suara serak, refleks muntah menurun (nukleus ambiguus — n. IX, X)", "Vertigo, nistagmus, mual (nukleus vestibular); ataksia ipsilateral", "TIDAK ada kelemahan motorik (traktus piramidal di medial selamat)"] },
	{ id: "aica", label: "AICA — pons lateral", art: "AICA", ter: [6, 4], part: (o) => !/Midbrain|Medulla/i.test(o.base),
		gejala: ["Paralisis wajah perifer ipsilateral (nukleus n. VII)", "Tuli & tinitus ipsilateral (a. labirintin)", "Vertigo, nistagmus, ataksia ipsilateral", "Hilang nyeri-suhu wajah ipsilateral & badan kontralateral"] },
	{ id: "weber", label: "Weber — mesensefalon", art: "PCA", ter: [4], part: (o) => /Midbrain/i.test(o.base), gejala: ["Palsi n. III ipsilateral: mata ke bawah-luar, ptosis, pupil midriasis", "Hemiparesis kontralateral (pedunkulus serebri)"] },
];
const SK = { sin: "mcas", side: "l" as "l" | "r", tab: "ter" as "ter" | "kuis", q: null as null | { s: Sindrom; opts: string[]; pick: string }, score: 0, n: 0 };
function strokeColor(c: Ctx, focus: Sindrom | null) {
	const F = brainFrame(); const set = new Set(focus ? focus.ter : [1, 2, 3, 4, 5, 6, 7, 8]);
	const cols = new Map(TER.map((t) => [t.k, lin(rgb(t.col))]));
	c.v.overlay = (sysId, arr, objs) => {
		if (sysId !== "7") return;
		const P = sysGeo("7").pos;
		for (const o of objs) {
			if (!isBrain(o)) continue;
			const sideOk = !focus || !o.side || o.side === SK.side;
			for (let v = o.v0; v < o.v0 + o.vn; v++) {
				const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
				const k = terOf(o, x, y, z, F);
				const on = set.has(k) && sideOk && (!focus?.part || focus.part(o, y, z, F));
				const col = cols.get(k) ?? [0.6, 0.6, 0.6];
				if (on) { arr[v * 3] = col[0]; arr[v * 3 + 1] = col[1]; arr[v * 3 + 2] = col[2]; }
				else if (focus) { const g = (arr[v * 3] + arr[v * 3 + 1] + arr[v * 3 + 2]) / 3; arr[v * 3] = arr[v * 3 + 1] = arr[v * 3 + 2] = g * 0.55; }
				else { arr[v * 3] = col[0]; arr[v * 3 + 1] = col[1]; arr[v * 3 + 2] = col[2]; }
			}
		}
	};
	c.v.recolor();
	const arts = focus ? OS(TER.find((t) => t.id === focus.art)?.art ?? /^$/, SK.side) : [];
	c.v.setGlow(arts, 0xfacc15);
}
function showStroke(c: Ctx) {
	c.setLayers(["7", "5"]); c.v.showAll();
	c.v.isolate(objects().filter((o) => isBrain(o) || (o.sys === "5" && TER.some((t) => t.art.test(o.base))) || /^Internal carotid artery$/.test(o.base)));
	const s = SK.tab === "ter" ? SIN.find((x) => x.id === SK.sin) ?? null : SK.q ? (SK.q.pick ? SK.q.s : null) : null;
	strokeColor(c, s);
	const F = brainFrame();
	c.v.view(SK.side === "l" ? "kiri" : "kanan", true, { c: [0, F.top - 0.06, (F.zMin + F.zMax) / 2], r: 0.11 });
	c.redraw();
}
function newQ() { const s = SIN[Math.floor(Math.random() * SIN.length)]; const ids = [...new Set(SIN.map((x) => x.label))].filter((x) => x !== s.label).sort(() => Math.random() - 0.5).slice(0, 3); SK.q = { s, opts: [s.label, ...ids].sort(() => Math.random() - 0.5), pick: "" }; }
const STROKE: Mode = {
	id: "c:stroke", cat: "klinis", icon: "🧠", label: "Teritori pembuluh otak & stroke", models: ["m", "f"],
	desc: "Wilayah ACA, MCA, PCA, vertebrobasilar & serebelar diwarnai langsung di girus otak 3D; pilih sindrom stroke → arteri penyebab menyala dan gejalanya dijelaskan (termasuk dominan/non-dominan). Plus kuis gejala → arteri.",
	layers: ["7", "5"],
	enter: (c) => { c.v.labelOn = false; showStroke(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.setGlow([]); c.v.showAll(); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "🧠 Teritori pembuluh otak & sindrom stroke");
		tabs(el, [["ter", "Teritori & sindrom"], ["kuis", "Kuis gejala → arteri"]], SK.tab, (t) => { SK.tab = t; if (t === "kuis" && !SK.q) newQ(); showStroke(c); });
		chips(el, [{ id: "l", label: "Hemisfer kiri (dominan)" }, { id: "r", label: "Hemisfer kanan" }], SK.side, (s) => { SK.side = s as "l" | "r"; showStroke(c); }, "is-mini");
		legend(el, TER.map((t) => [t.col, t.n] as [string, string]));
		if (SK.tab === "ter") {
			chips(el, SIN.map((s) => ({ id: s.id, label: s.label })), SK.sin, (id) => { SK.sin = id; showStroke(c); });
			const s = SIN.find((x) => x.id === SK.sin)!;
			sec(el, `Gejala — lesi ${SK.side === "l" ? "kiri" : "kanan"} (defisit di sisi ${SK.side === "l" ? "KANAN" : "KIRI"} tubuh)`);
			const ul = el.createEl("ul", { cls: "mp-58-ul" }); for (const g of s.gejala) ul.createEl("li", { text: g });
			if (s.dom || s.nondom) note(el, SK.side === "l" ? `Hemisfer dominan (kiri): ${s.dom ?? "—"}` : `Hemisfer non-dominan (kanan): ${s.nondom ?? "—"}`, "info");
			btn(row(el), "Tampilkan semua teritori", () => { strokeColor(c, null); c.v.setGlow([]); });
			note(el, "Teritori digambar pada girus model berdasarkan pola vaskularisasi klasik; batas sebenarnya bervariasi antarindividu (daerah perbatasan/watershed).");
		} else {
			const q = SK.q!; el.createDiv({ cls: "mp-58-score", text: `Skor ${SK.score}/${SK.n}` });
			const box = el.createDiv("mp-58-vig"); box.createDiv({ text: `Pasien dengan lesi hemisfer ${SK.side === "l" ? "kiri" : "kanan"} menunjukkan:` });
			const ul = box.createEl("ul", { cls: "mp-58-ul" }); for (const g of q.s.gejala.slice(0, 3)) ul.createEl("li", { text: g });
			const ob = el.createDiv("mp-x3-opts");
			for (const t of q.opts) {
				const b = ob.createEl("button", { cls: "mp-x3-opt", text: t });
				if (q.pick) { b.disabled = true; if (t === q.s.label) b.addClass("is-ok"); else if (t === q.pick) b.addClass("is-bad"); }
				b.onclick = () => { if (q.pick) return; q.pick = t; SK.n++; if (t === q.s.label) { SK.score++; play("correct"); } else play("wrong"); showStroke(c); };
			}
			if (q.pick) btn(row(el), "Soal berikutnya →", () => { newQ(); showStroke(c); }, true);
		}
	},
};

// ================================================================ 4. KORONER & LOKASI STEMI
type Art = "LAD" | "LCx" | "RCA";
const ARTCOL: Record<Art, string> = { LAD: "#ef4444", LCx: "#3b82f6", RCA: "#22c55e" };
const ARTOBJ: Record<Art, RegExp> = { LAD: /^(Anterior interventricular artery|Septal branches of anterior interventricular artery|Left coronary artery)$/, LCx: /^(Circumflex artery of heart|Marginal artery|Left coronary artery)$/, RCA: /^(Right coronary artery|Right inferolateral branch of right coronary artery)$/ };
interface Wall { id: string; label: string; wall: string; art: string; ter: Art[]; part?: "inf" | "post" | "rv" | "sept" | "ant" | "lat" | "all"; up: string[]; down?: string[]; note?: string }
const WALLS: Wall[] = [
	{ id: "inf", label: "II, III, aVF", wall: "Dinding inferior", art: "RCA (±80%) atau LCx (dominan kiri)", ter: ["RCA"], part: "inf", up: ["II", "III", "aVF"], down: ["I", "aVL"], note: "Periksa sadapan kanan (V4R): elevasi ST = infark ventrikel kanan → hindari nitrat, beri cairan. Waspada bradikardia/blok AV (nodus AV dari RCA)." },
	{ id: "sep", label: "V1–V2", wall: "Septal", art: "LAD (cabang septal)", ter: ["LAD"], part: "sept", up: ["V1", "V2"] },
	{ id: "ant", label: "V1–V4", wall: "Anteroseptal / anterior", art: "LAD", ter: ["LAD"], part: "ant", up: ["V1", "V2", "V3", "V4"], down: ["II", "III", "aVF"], note: "Elevasi ST V1–V4 + I/aVL → LAD proksimal (sebelum cabang diagonal pertama): wilayah lebih luas, prognosis lebih berat." },
	{ id: "lat", label: "I, aVL, V5–V6", wall: "Lateral", art: "LCx atau cabang diagonal LAD", ter: ["LCx"], part: "lat", up: ["I", "aVL", "V5", "V6"], down: ["II", "III", "aVF"] },
	{ id: "antlat", label: "V1–V6 + I, aVL", wall: "Anterior luas (anterolateral)", art: "LAD proksimal / left main", ter: ["LAD", "LCx"], part: "all", up: ["V1", "V2", "V3", "V4", "V5", "V6", "I", "aVL"], down: ["II", "III", "aVF"] },
	{ id: "post", label: "Depresi ST V1–V3 + R tinggi", wall: "Posterior", art: "RCA atau LCx (a. desendens posterior)", ter: ["RCA", "LCx"], part: "post", up: [], down: ["V1", "V2", "V3"], note: "Gambaran cermin infark posterior: rekam V7–V9 — elevasi ST ≥ 0,5 mm memastikan STEMI posterior (ekuivalen STEMI)." },
	{ id: "rv", label: "V4R (+ inferior)", wall: "Ventrikel kanan", art: "RCA proksimal", ter: ["RCA"], part: "rv", up: ["II", "III", "aVF", "V1"], note: "Trias klinis: hipotensi, JVP meningkat, paru bersih. Preload-dependen: hindari nitrat & diuretik." },
	{ id: "lm", label: "aVR ↑ + depresi ST difus", wall: "Iskemia subendokard luas", art: "Left main / penyakit 3 pembuluh", ter: ["LAD", "LCx"], part: "all", up: ["aVR", "V1"], down: ["I", "II", "aVL", "V4", "V5", "V6"], note: "Elevasi ST aVR dengan depresi ST di ≥ 6 sadapan → curigai stenosis left main/3 pembuluh: pertimbangkan revaskularisasi segera." },
];
interface HeartF { base: V3; apex: V3; L: V3; A: V3; X: V3; len: number }
function heartFrame(): HeartF | null {
	const lv = O("Left ventricle"), ra = O("Right atrium"), la = O("Left atrium"); if (!lv || !ra || !la) return null;
	const base: V3 = vmul(vadd(ra.c, la.c), 0.5);
	const d0 = vnorm(vsub(lv.c, base)); const apex = extreme(lv, d0) ?? lv.c;
	const L = vnorm(vsub(apex, base)); let A = vsub([0, 0, 1], vmul(L, L[2])); A = vnorm(A); const X = vnorm(vcross(L, A));
	return { base, apex, L, A, X, len: vlen(vsub(apex, base)) };
}
function corOf(o: AObj, p: V3, H: HeartF): Art | null {
	const b = o.base;
	if (/Right atrium|Right auricle|Sinoatrial/i.test(b)) return "RCA";
	if (/Left atrium|Left auricle/i.test(b)) return "LCx";
	if (/Right ventricle|papillary muscle of right ventricle|Septal papillary/i.test(b)) return "RCA";
	if (!/Left ventricle|papillary muscle of left ventricle/i.test(b)) return null;
	const q = vsub(p, H.base); const s = vdot(q, H.L) / H.len; const r = vsub(q, vmul(H.L, s * H.len));
	let th = (Math.atan2(vdot(r, H.X), vdot(r, H.A)) * 180) / Math.PI; // 0 = depan, +90 = sisi X
	if (H.X[0] < 0) th = -th; // +th = ke kiri pasien
	if (s > 0.82) return "LAD";
	if (th > -70 && th <= 45) return "LAD";
	if (th > 45 && th <= 150) return "LCx";
	return "RCA";
}
const KR = { wall: "inf" };
function corColor(c: Ctx, w: Wall | null) {
	const H = heartFrame(); if (!H) return;
	const on = new Set(w ? w.ter : (["LAD", "LCx", "RCA"] as Art[]));
	const cols = { LAD: lin(rgb(ARTCOL.LAD)), LCx: lin(rgb(ARTCOL.LCx)), RCA: lin(rgb(ARTCOL.RCA)) };
	c.v.overlay = (sysId, arr, objs) => {
		if (sysId !== "5") return; const P = sysGeo("5").pos;
		for (const o of objs) {
			if (!/ventricle|atrium|auricle|papillary/i.test(o.base) || /vein/i.test(o.base)) continue;
			for (let v = o.v0; v < o.v0 + o.vn; v++) {
				const p: V3 = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; const a = corOf(o, p, H); if (!a) continue;
				let ok = on.has(a);
				if (ok && w && w.part === "inf") ok = p[1] < H.base[1] - H.len * 0.25 && (a === "RCA" || a === "LCx");
				if (ok && w && w.part === "rv") ok = /Right ventricle|right ventricle/i.test(o.base);
				if (ok && w && w.part === "sept") { const q = vsub(p, H.base); const r = vsub(q, vmul(H.L, vdot(q, H.L))); ok = vdot(r, H.X) * (H.X[0] < 0 ? -1 : 1) < 0.004 && a === "LAD"; }
				if (ok && w && w.part === "post") ok = p[2] < H.base[2] - 0.01;
				const col = cols[a];
				if (ok) { arr[v * 3] = col[0]; arr[v * 3 + 1] = col[1]; arr[v * 3 + 2] = col[2]; }
				else { const g = (arr[v * 3] + arr[v * 3 + 1] + arr[v * 3 + 2]) / 3; arr[v * 3] = arr[v * 3 + 1] = arr[v * 3 + 2] = g * 0.6; }
			}
		}
	};
	c.v.recolor();
	c.v.setGlow(w ? objects().filter((o) => w.ter.some((t) => ARTOBJ[t].test(o.base))) : [], 0xfacc15);
}
function showCor(c: Ctx) {
	c.setLayers(["5"]); c.v.showAll();
	const heart = objects().filter((o) => o.sys === "5" && (/ventricle|atrium|auricle|papillary|coronary|interventricular|Circumflex artery of heart|Marginal artery|Coronary sinus|Great cardiac vein|leaflet|Aorta|Ascending aorta|Pulmonary trunk/i.test(o.base)));
	c.v.isolate(heart);
	corColor(c, WALLS.find((w) => w.id === KR.wall) ?? null);
	const H = heartFrame(); if (H) c.v.view(KR.wall === "inf" || KR.wall === "post" || KR.wall === "rv" ? "bawah" : "depan", true, { c: vadd(H.base, vmul(H.L, H.len * 0.45)), r: 0.085 });
	c.redraw();
}
/** Gambar 12 sadapan sederhana: ST naik di `up`, turun di `down`. */
function ecg12(el: HTMLElement, w: Wall) {
	const NS = "http://www.w3.org/2000/svg"; const L = [["I", "aVR", "V1", "V4"], ["II", "aVL", "V2", "V5"], ["III", "aVF", "V3", "V6"]];
	const W = 300, Hh = 132, cw = W / 4, ch = Hh / 3;
	const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${Hh}`); svg.setAttribute("class", "mp-58-ecg");
	const g0 = document.createElementNS(NS, "rect"); g0.setAttribute("width", String(W)); g0.setAttribute("height", String(Hh)); g0.setAttribute("fill", "#fff7f7"); svg.appendChild(g0);
	for (let x = 0; x <= W; x += 6) { const l = document.createElementNS(NS, "line"); l.setAttribute("x1", String(x)); l.setAttribute("x2", String(x)); l.setAttribute("y1", "0"); l.setAttribute("y2", String(Hh)); l.setAttribute("stroke", x % 30 ? "#fde2e2" : "#f9b4b4"); l.setAttribute("stroke-width", "0.5"); svg.appendChild(l); }
	for (let y = 0; y <= Hh; y += 6) { const l = document.createElementNS(NS, "line"); l.setAttribute("y1", String(y)); l.setAttribute("y2", String(y)); l.setAttribute("x1", "0"); l.setAttribute("x2", String(W)); l.setAttribute("stroke", y % 30 ? "#fde2e2" : "#f9b4b4"); l.setAttribute("stroke-width", "0.5"); svg.appendChild(l); }
	L.forEach((r, j) => r.forEach((ld, i) => {
		const x0 = i * cw + 6, y0 = j * ch + ch * 0.62; const inv = ld === "aVR" ? -1 : 1;
		const st = w.up.includes(ld) ? -7 : w.down?.includes(ld) ? 5 : 0; const big = w.id === "post" && ["V1", "V2", "V3"].includes(ld) ? 1.6 : 1;
		const rr = 15 * inv * big, tt = (st < 0 ? -9 : st > 0 ? 4 : -5) * (st === 0 ? inv : 1);
		const d = `M${x0},${y0} l6,0 q3,${-3 * inv} 6,0 l4,0 l2,${3 * inv} l3,${-rr} l3,${rr + 6 * inv} l2,${-6 * inv + st} l8,0 q5,${tt} 10,${-st} l12,0`;
		const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", st < 0 ? "#dc2626" : st > 0 ? "#2563eb" : "#111827"); p.setAttribute("stroke-width", st ? "1.6" : "1.1"); svg.appendChild(p);
		const t = document.createElementNS(NS, "text"); t.setAttribute("x", String(i * cw + 4)); t.setAttribute("y", String(j * ch + 11)); t.setAttribute("font-size", "8"); t.setAttribute("fill", "#334155"); t.textContent = ld; svg.appendChild(t);
	}));
	el.appendChild(svg);
}
const KORONER: Mode = {
	id: "c:koroner", cat: "klinis", icon: "🫀", label: "Koroner & lokasi STEMI", models: ["m", "f"],
	desc: "Wilayah perdarahan LAD, LCx, dan RCA diwarnai langsung di ventrikel 3D. Pilih kelompok sadapan EKG yang elevasi ST → dinding yang infark & arteri pelakunya menyala, lengkap dengan gambar 12 sadapan & catatan tata laksana.",
	layers: ["5"],
	enter: (c) => { c.v.labelOn = false; showCor(c); },
	exit: (c) => { c.v.overlay = null; c.v.recolor(); c.v.setGlow([]); c.v.showAll(); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "🫀 Koroner & lokasi STEMI", "Pilih sadapan dengan elevasi ST → dinding infark & arteri pelaku.");
		legend(el, (Object.keys(ARTCOL) as Art[]).map((a) => [ARTCOL[a], a === "LAD" ? "LAD (a. desendens anterior kiri)" : a === "LCx" ? "LCx (a. sirkumfleksa)" : "RCA (a. koroner kanan)"] as [string, string]));
		chips(el, WALLS.map((w) => ({ id: w.id, label: w.label })), KR.wall, (id) => { KR.wall = id; showCor(c); });
		const w = WALLS.find((x) => x.id === KR.wall)!;
		ecg12(el, w);
		legend(el, [["#dc2626", "elevasi ST"], ["#2563eb", "depresi ST (resiprokal)"]]);
		kv(el, [["Dinding", w.wall], ["Arteri pelaku", w.art], ["Sadapan elevasi ST", w.up.join(", ") || "—"], ["Perubahan resiprokal", w.down?.join(", ")]]);
		if (w.note) note(el, w.note, "warn");
		const r = row(el); btn(r, "Semua wilayah", () => { corColor(c, null); }); btn(r, "⚡ Posisi elektroda EKG di tubuh", () => { if (NAV.mode) NAV.mode("lead"); else c.toast("Buka mode Klinis → Elektroda & prosedur"); });
		note(el, "Dominansi: ±70–80% orang dominan kanan (a. desendens posterior dari RCA). Nodus SA diperdarahi RCA ±60%, nodus AV ±80–90%.");
	},
};

// ================================================================ 5. GERAK BOLA MATA & PALSI
const EYE_RE = /^(Sclera|Cornea|Iris|Lens|Retina|Choroid|Ciliary body|Vitreous body|Anterior chamber of eyeball|Posterior chamber of eyeball|Anterior segment of eyeball|Posterior segment of eyeball|Pupil|Eyeball)$/;
type Palsy = "normal" | "n3" | "n4" | "n6" | "ino";
const PALSY: { id: Palsy; label: string; desc: string }[] = [
	{ id: "normal", label: "Normal", desc: "Kedua mata bergerak searah (konjugat) di 9 posisi tatap." },
	{ id: "n3", label: "Palsi n. III kanan", desc: "Mata kanan 'down and out' (abduksi & depresi) karena hanya m. rektus lateral (VI) & oblikus superior (IV) yang bekerja; ptosis & pupil midriasis. Pupil ikut melebar → curigai kompresi (aneurisma a. komunikans posterior) — gawat darurat." },
	{ id: "n4", label: "Palsi n. IV kanan", desc: "Mata kanan sedikit naik (hipertropia), paling jelas saat melirik ke bawah-dalam (kiri bawah); pasien memiringkan kepala ke sisi sehat (kiri). Diplopia vertikal saat turun tangga/membaca." },
	{ id: "n6", label: "Palsi n. VI kanan", desc: "Mata kanan tidak bisa abduksi (melirik ke kanan); posisi primer esotropia. Diplopia horizontal yang memberat saat melihat jauh & ke kanan. Sering akibat TIK meningkat (tanda lokalisasi palsu)." },
	{ id: "ino", label: "INO kanan (lesi FLM)", desc: "Saat melirik ke KIRI, mata kanan gagal aduksi sedangkan mata kiri abduksi dengan nistagmus. Konvergensi tetap baik. Penyebab: multipel sklerosis (muda, sering bilateral), stroke batang otak (tua)." },
];
const MUS: Record<string, string> = { LR: "Lateral rectus muscle", MR: "Medial rectus muscle", SR: "Superior rectus muscle", IR: "Inferior rectus muscle", SO: "Superior oblique muscle", IO: "Inferior oblique muscle" };
const MUSN: Record<string, [string, string]> = { LR: ["m. rektus lateral", "VI"], MR: ["m. rektus medial", "III"], SR: ["m. rektus superior", "III"], IR: ["m. rektus inferior", "III"], SO: ["m. oblikus superior", "IV"], IO: ["m. oblikus inferior", "III"] };
const EY = { h: 0, v: 0, palsy: "normal" as Palsy, top: false, t0: 0 };
/** Otot penggerak tiap mata untuk arah tatap (h: −1 kanan pasien, +1 kiri; v: +1 atas). */
function actors(eye: "r" | "l", h: number, v: number): string[] {
	if (!h && !v) return [];
	const temporal = eye === "r" ? h < 0 : h > 0, nasal = h !== 0 && !temporal;
	if (!v) return temporal ? ["LR"] : ["MR"];
	if (!h) return v > 0 ? ["SR", "IO"] : ["IR", "SO"];
	if (temporal) return v > 0 ? ["SR"] : ["IR"];
	if (nasal) return v > 0 ? ["IO"] : ["SO"];
	return [];
}
/** Sudut (derajat) tiap mata: yaw + = ke kiri pasien, pitch + = ke atas. */
function eyeAngles(h: number, v: number, p: Palsy, t: number): { r: [number, number]; l: [number, number] } {
	let ry = h * 28, rp = v * 22; let ly = h * 28, lp = v * 22;
	if (p === "n6") { ry = Math.max(ry, 6); }
	if (p === "n3") { ry = Math.min(ry, -18); rp = Math.min(rp, -10); if (h < 0) ry = h * 28; if (v < 0 && h < 0) rp = -14; }
	if (p === "n4") { rp += 6; if (v < 0 && h > 0) rp = v * 22 * 0.3 + 6; }
	if (p === "ino") { if (h > 0) { ry = 2; ly = h * 28 + Math.sin(t * 0.018) * 4.5; } }
	return { r: [ry, rp], l: [ly, lp] };
}
function eyePose(c: Ctx) {
	const groups = (["r", "l"] as const).map((s) => { const os = objects().filter((o) => o.sys === "7" && EYE_RE.test(o.base) && o.side === s); const sc = os.find((o) => o.base === "Sclera") ?? os[0]; return { s, ids: new Set(os.map((o) => o.i)), c: sc ? sc.c : ([0, 0, 0] as V3) }; });
	const t = performance.now() - EY.t0; const ang = eyeAngles(EY.h, EY.v, EY.palsy, t);
	const qs = groups.map((g) => { const [yw, pt] = g.s === "r" ? ang.r : ang.l; const y = (yw * Math.PI) / 180, p = (pt * Math.PI) / 180; const d = new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); });
	const m = groups.map((g, i) => { const c0 = new THREE.Vector3(...g.c); return new THREE.Matrix4().makeTranslation(c0.x, c0.y, c0.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(qs[i])).multiply(new THREE.Matrix4().makeTranslation(-c0.x, -c0.y, -c0.z)).elements; });
	return (_id: string, out: Float32Array, nout: Float32Array, rest: Float32Array, nrest: Float32Array, _ov: Uint16Array, objs: AObj[]) => {
		for (const o of objs) {
			const gi = groups[0].ids.has(o.i) ? 0 : groups[1].ids.has(o.i) ? 1 : -1; if (gi < 0) continue; const e = m[gi];
			for (let v = o.v0; v < o.v0 + o.vn; v++) {
				const q = v * 3, x = rest[q], y = rest[q + 1], z = rest[q + 2], nx = nrest[q], ny = nrest[q + 1], nz = nrest[q + 2];
				out[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; out[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; out[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
				nout[q] = e[0] * nx + e[4] * ny + e[8] * nz; nout[q + 1] = e[1] * nx + e[5] * ny + e[9] * nz; nout[q + 2] = e[2] * nx + e[6] * ny + e[10] * nz;
			}
		}
	};
}
function showEyes(c: Ctx, recam = true) {
	if (recam) {
		c.setLayers(EY.top ? ["1", "4", "7"] : ["4", "7", "9"]); c.v.showAll();
		if (!EY.top) c.v.setOpacity("9", 0.55);
		else c.v.isolate(objects().filter((o) => (o.sys === "7" && (EYE_RE.test(o.base) || /^(Optic nerve \(II\)|Optic chiasm|Oculomotor nerve \(III\)|Trochlear nerve \(IV\)|Abducens nerve \(VI\))$/.test(o.base))) || (o.sys === "4" && (/rectus muscle$|oblique muscle$|Levator palpebrae|Trochlea of superior oblique/.test(o.base) && !/abdominis|femoris|capitis/.test(o.base))) || (o.sys === "1" && /^(Sphenoid bone|Ethmoid bone|Maxilla|Zygomatic bone|Lacrimal bone|Palatine bone)$/.test(o.base))));
	}
	c.v.setPose(eyePose(c));
	const act = [...actors("r", EY.h, EY.v).map((k) => [k, "r"]), ...actors("l", EY.h, EY.v).map((k) => [k, "l"])] as [string, "r" | "l"][];
	c.v.setGlow(act.flatMap(([k, s]) => OS(new RegExp("^" + MUS[k] + "$"), s)), 0x22c55e);
	const sc = OS(/^Sclera$/); const ctr: V3 = sc.length ? vmul(sc.reduce((a, o) => vadd(a, o.c), [0, 0, 0] as V3), 1 / sc.length) : [0, 1.6, 0.08];
	if (recam) c.v.view(EY.top ? "atas" : "depan", true, { c: ctr, r: 0.06 });
	c.v.onFrame = EY.palsy === "ino" && EY.h > 0 ? () => c.v.refreshPose(eyePose(c)) : null;
	c.redraw();
}
function eyesSvg(el: HTMLElement) {
	const NS = "http://www.w3.org/2000/svg"; const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 240 70"); svg.setAttribute("class", "mp-58-eyes");
	const ang = eyeAngles(EY.h, EY.v, EY.palsy, 0);
	// mata kanan pasien tampak di KIRI gambar (kita berhadapan dengan pasien)
	for (const [s, cx] of [["r", 65], ["l", 175]] as ["r" | "l", number][]) {
		const [yw, pt] = s === "r" ? ang.r : ang.l; const ix = cx + (yw / 28) * 16, iy = 35 - (pt / 22) * 9;
		const e = document.createElementNS(NS, "ellipse"); e.setAttribute("cx", String(cx)); e.setAttribute("cy", "35"); e.setAttribute("rx", "38"); e.setAttribute("ry", "17"); e.setAttribute("fill", "#f8fafc"); e.setAttribute("stroke", "#334155"); e.setAttribute("stroke-width", "1.5"); svg.appendChild(e);
		const cl = document.createElementNS(NS, "clipPath"); cl.setAttribute("id", "ec" + s); const e2 = e.cloneNode() as SVGElement; cl.appendChild(e2); svg.appendChild(cl);
		const ir = document.createElementNS(NS, "circle"); ir.setAttribute("cx", String(ix)); ir.setAttribute("cy", String(iy)); ir.setAttribute("r", "12"); ir.setAttribute("fill", "#7c5a3a"); ir.setAttribute("clip-path", `url(#ec${s})`); svg.appendChild(ir);
		const pu = document.createElementNS(NS, "circle"); pu.setAttribute("cx", String(ix)); pu.setAttribute("cy", String(iy)); pu.setAttribute("r", EY.palsy === "n3" && s === "r" ? "7.5" : "4"); pu.setAttribute("fill", "#0f172a"); pu.setAttribute("clip-path", `url(#ec${s})`); svg.appendChild(pu);
		if (EY.palsy === "n3" && s === "r") { const lid = document.createElementNS(NS, "path"); lid.setAttribute("d", `M${cx - 39},35 Q${cx},4 ${cx + 39},35 L${cx + 39},33 Q${cx},26 ${cx - 39},33 Z`); lid.setAttribute("fill", "#e0b48f"); lid.setAttribute("stroke", "#a3714b"); svg.appendChild(lid); }
		const t = document.createElementNS(NS, "text"); t.setAttribute("x", String(cx)); t.setAttribute("y", "66"); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", "9"); t.setAttribute("fill", "currentColor"); t.textContent = s === "r" ? "Mata kanan" : "Mata kiri"; svg.appendChild(t);
	}
	el.appendChild(svg);
}
const MATA: Mode = {
	id: "c:gerakmata", cat: "klinis", icon: "👀", label: "Gerak bola mata & palsi", models: ["m", "f"],
	desc: "9 posisi tatap (pola H): bola mata 3D benar-benar berputar dan otot penggeraknya menyala. Simulasikan palsi n. III, IV, VI, dan INO — termasuk nistagmus mata yang abduksi.",
	layers: ["4", "7", "9"],
	enter: (c) => { c.v.labelOn = false; EY.t0 = performance.now(); showEyes(c); },
	exit: (c) => { c.v.onFrame = null; c.v.setPose(null); c.v.setGlow([]); c.v.setOpacity("9", 1); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "👀 Gerak bola mata & palsi", "Ketuk posisi tatap (pola H). Mata kanan pasien tampil di kiri layar.");
		chips(el, PALSY.map((p) => ({ id: p.id, label: p.label })), EY.palsy, (id) => { EY.palsy = id as Palsy; showEyes(c, false); });
		const grid = el.createDiv("mp-58-gaze");
		for (const v of [1, 0, -1]) for (const h of [1, 0, -1]) {
			const lbl = (v > 0 ? "↑" : v < 0 ? "↓" : "") + (h > 0 ? "←" : h < 0 ? "→" : "") || "●";
			const b = grid.createEl("button", { cls: "mp-58-gz" + (EY.h === -h && EY.v === v ? " is-on" : ""), text: lbl, attr: { title: `tatap ${v > 0 ? "atas " : v < 0 ? "bawah " : ""}${h > 0 ? "kanan pemeriksa (kiri pasien)" : h < 0 ? "kiri pemeriksa (kanan pasien)" : v ? "" : "lurus"}` } });
			b.onclick = () => { EY.h = -h; EY.v = v; showEyes(c, false); };
		}
		eyesSvg(el);
		const act = [...actors("r", EY.h, EY.v).map((k) => `Mata kanan: ${MUSN[k][0]} (n. ${MUSN[k][1]})`), ...actors("l", EY.h, EY.v).map((k) => `Mata kiri: ${MUSN[k][0]} (n. ${MUSN[k][1]})`)];
		if (act.length) { sec(el, "Otot yang bekerja (hijau)"); const ul = el.createEl("ul", { cls: "mp-58-ul" }); for (const a of act) ul.createEl("li", { text: a }); }
		const P = PALSY.find((p) => p.id === EY.palsy)!; note(el, P.desc, EY.palsy === "normal" ? "info" : "warn");
		btn(row(el), EY.top ? "👁 Tampak depan (wajah)" : "🔝 Tampak atas (otot ekstraokular)", () => { EY.top = !EY.top; showEyes(c); });
		note(el, "Jembatan keledai: LR6 SO4 — rektus lateral oleh n. VI, oblikus superior oleh n. IV, sisanya n. III. Uji pola H memeriksa tiap otot di posisi kerja utamanya.");
	},
};

// ================================================================ 6. REFLEKS & MIOTOM
interface Ref { id: string; label: string; seg: string; nerve: string; nerveRe: RegExp; mus: RegExp; tap: () => V3 | null; cara: string; rig: "arm" | "leg"; pre: PoseSpec; jerk: (k: number) => PoseSpec; view: "depan" | "kanan" | "belakang" | "kiri"; abn?: string }
const SR: "r" = "r";
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const bump = (k: number) => Math.sin(Math.min(1, k) * Math.PI);
const REFS: Ref[] = [
	{ id: "bi", label: "Biseps", seg: "C5–C6", nerve: "n. muskulokutaneus", nerveRe: /^Musculocutaneous nerve$/, mus: /biceps brachii/, rig: "arm", view: "kanan",
		tap: () => { const r = OS(/^Cubital fossa$/, SR)[0]; return r ? r.c : null; }, cara: "Siku fleksi ±90°, ibu jari pemeriksa di atas tendon biseps (fossa kubiti), ketuk ibu jari → fleksi siku.",
		pre: { fa: { flex: 70 } }, jerk: (k) => ({ fa: { flex: 70 + 16 * bump(k) } }) },
	{ id: "br", label: "Brakioradialis", seg: "C5–C6", nerve: "n. radialis", nerveRe: /^Radial nerve$/, mus: /^Brachioradialis muscle$/, rig: "arm", view: "kanan",
		tap: () => { const r = O("Radius", SR); return r ? extreme(r, [-0.6, -1, 0]) : null; }, cara: "Lengan bawah semipronasi di pangkuan, ketuk radius distal ±5 cm di atas pergelangan → fleksi siku & supinasi.",
		pre: { fa: { flex: 65, twist: 35 } }, jerk: (k) => ({ fa: { flex: 65 + 12 * bump(k), twist: 35 - 10 * bump(k) } }) },
	{ id: "tri", label: "Triseps", seg: "C7 (C6–C8)", nerve: "n. radialis", nerveRe: /^Radial nerve$/, mus: /triceps brachii/, rig: "arm", view: "kanan",
		tap: () => { const u = O("Ulna", SR); const e = u ? extreme(u, [0, 1, -0.6]) : null; return e ? [e[0], e[1] + 0.025, e[2] - 0.01] : null; }, cara: "Lengan disangga, siku fleksi 90°; ketuk tendon triseps tepat di atas olekranon → ekstensi siku.",
		pre: { fa: { flex: 85 } }, jerk: (k) => ({ fa: { flex: 85 - 18 * bump(k) } }) },
	{ id: "kpr", label: "Patela (KPR)", seg: "L3–L4 (L2–L4)", nerve: "n. femoralis", nerveRe: /^Femoral nerve$/, mus: /^(Rectus femoris muscle|Vastus lateralis muscle|Vastus medialis muscle|Vastus intermedius muscle)$/, rig: "leg", view: "kanan",
		tap: () => { const p = O("Patella", SR); const e = p ? extreme(p, [0, -1, 0.3]) : null; return e ? [e[0], e[1] - 0.02, e[2]] : null; }, cara: "Pasien duduk, tungkai menggantung; ketuk tendon patela di bawah patela → ekstensi lutut. Penguatan Jendrassik bila lemah.",
		pre: { thigh: { flex: 75 }, shank: { flex: 78 } }, jerk: (k) => ({ thigh: { flex: 75 }, shank: { flex: 78 - 30 * bump(k) } }) },
	{ id: "apr", label: "Achilles (APR)", seg: "S1 (S1–S2)", nerve: "n. tibialis", nerveRe: /^Tibial nerve$/, mus: /^(Medial head of gastrocnemius|Lateral head of gastrocnemius|Soleus muscle)$/, rig: "leg", view: "kanan",
		tap: () => { const t = O("Calcaneal tendon", SR); return t ? t.c : null; }, cara: "Kaki didorsofleksikan ringan oleh pemeriksa; ketuk tendon Achilles → plantarfleksi.",
		pre: { foot: { flex: -10 } }, jerk: (k) => ({ foot: { flex: -10 + 26 * bump(k) } }) },
	{ id: "bab", label: "Plantar (Babinski)", seg: "L5–S1 (S1–S2)", nerve: "n. tibialis (aferen)", nerveRe: /^(Tibial nerve|Medial plantar nerve|Lateral plantar nerve)$/, mus: /^(Extensor hallucis longus|Flexor hallucis longus|Flexor digitorum brevis)$/, rig: "leg", view: "kanan",
		tap: () => { const s = OS(/^Sole$/, SR)[0]; return s ? s.c : null; }, cara: "Gores telapak kaki sisi lateral dari tumit ke arah jari lalu melengkung ke pangkal ibu jari.",
		pre: {}, jerk: (k): PoseSpec => { const e = Math.min(1, k * 1.6); return REF.umn ? { t1: { flex: -38 * e }, t2: { abd: 6 * e }, t4: { abd: 8 * e }, t5: { abd: 12 * e } } : { t1: { flex: 22 * e }, t2: { flex: 20 * e }, t3: { flex: 20 * e }, t4: { flex: 20 * e }, t5: { flex: 18 * e } }; },
		abn: "Babinski positif (lesi UMN): ibu jari dorsofleksi + jari lain menyebar (fanning). Normal pada bayi < 1–2 tahun." },
];
const MYO: [string, string, RegExp][] = [
	["C5", "Abduksi bahu", /deltoid muscle/], ["C6", "Fleksi siku, ekstensi pergelangan", /biceps brachii|Extensor carpi radialis/], ["C7", "Ekstensi siku", /triceps brachii/], ["C8", "Fleksi jari", /^Flexor digitorum profundus$/],
	["T1", "Abduksi jari", /Dorsal interossei muscles of hand/], ["L2", "Fleksi panggul", /^(Psoas major|Iliacus muscle)$/], ["L3", "Ekstensi lutut", /^(Rectus femoris muscle|Vastus.*)$/], ["L4", "Dorsofleksi ankle", /^Tibialis anterior muscle$/],
	["L5", "Ekstensi ibu jari kaki", /^Extensor hallucis longus$/], ["S1", "Plantarfleksi ankle", /gastrocnemius|^Soleus muscle$/],
];
const REF = { id: "kpr", umn: false, stop: null as null | (() => void), myo: "" };
function refRig(r: Ref) { return r.rig === "arm" ? armRig(SR) : legRig(SR); }
function showRef(c: Ctx) {
	REF.stop?.(); c.v.setGlow([]); c.v.pins = [];
	const r = REFS.find((x) => x.id === REF.id)!; const rig = refRig(r);
	c.setLayers(["1", "4", "7", "9"]); c.v.showAll(); c.v.setOpacity("9", 0.4);
	if (rig) c.v.setPose(poseFn(rig, r.pre, flexToward(rig), abdToward(rig))); else c.v.setPose(null);
	const t = r.tap(); if (t) c.v.pins = [{ c: t, text: "🔨 ketuk", color: "#f59e0b", big: true }];
	c.v.setGlow(OS(r.nerveRe, SR), 0xfacc15);
	const mus = OS(r.mus, SR); c.v.select(null, mus.map((o) => o.i));
	const ctr = t ?? (mus[0]?.c ?? [0, 1, 0]);
	c.v.view(r.view, true, { c: ctr as V3, r: r.rig === "arm" ? 0.22 : 0.3 });
	c.redraw();
}
function hit(c: Ctx) {
	const r = REFS.find((x) => x.id === REF.id)!; const rig = refRig(r); if (!rig) return;
	tapSound(); REF.stop?.();
	const mus = OS(r.mus, SR);
	window.setTimeout(() => c.v.setGlow([...OS(r.nerveRe, SR), ...mus], 0x22c55e), 60);
	REF.stop = animate(r.id === "bab" ? 1300 : 650, (k) => { const spec = { ...r.pre, ...r.jerk(k) }; c.v.refreshPose(poseFn(rig, spec, flexToward(rig), abdToward(rig))); }, () => { window.setTimeout(() => c.v.setGlow(OS(r.nerveRe, SR), 0xfacc15), 500); });
}
const REFLEKS: Mode = {
	id: "c:refleks", cat: "klinis", icon: "🔨", label: "Refleks & miotom", models: ["m", "f"],
	desc: "Refleks biseps, brakioradialis, triseps, patela, Achilles & plantar (Babinski): titik ketuk, saraf & segmen, otot yang berkontraksi — tekan 'Ketuk' dan anggota gerak 3D menyentak. Plus tabel miotom C5–S1 dan penilaian 0–4+.",
	layers: ["1", "4", "7", "9"],
	enter: (c) => { c.v.labelOn = false; showRef(c); },
	exit: (c) => { REF.stop?.(); c.v.setPose(null); c.v.setGlow([]); c.v.pins = []; c.v.select(null); c.v.setOpacity("9", 1); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	pin: (c) => hit(c),
	panel(c, el) {
		ph(el, "🔨 Refleks & miotom");
		chips(el, REFS.map((r) => ({ id: r.id, label: r.label })), REF.id, (id) => { REF.id = id; showRef(c); });
		const r = REFS.find((x) => x.id === REF.id)!;
		const rr = row(el); btn(rr, "🔨 Ketuk!", () => hit(c), true);
		if (r.id === "bab") chips(rr, [{ id: "n", label: "Normal (fleksor)" }, { id: "u", label: "UMN (Babinski +)" }], REF.umn ? "u" : "n", (id) => { REF.umn = id === "u"; }, "is-mini");
		kv(el, [["Segmen", r.seg], ["Saraf", r.nerve], ["Cara", r.cara]]);
		if (r.abn) note(el, r.abn, "warn");
		sec(el, "Lengkung refleks");
		const arc = el.createDiv("mp-58-arc");
		for (const [i, t] of [["1", "Ketukan meregangkan gelendong otot"], ["2", "Serabut aferen Ia → ganglion radiks dorsal"], ["3", `Sinaps di medula spinalis segmen ${r.seg}`], ["4", "Neuron motorik α → saraf eferen"], ["5", "Otot berkontraksi (sentakan)"]]) { const s = arc.createDiv("mp-58-arcs"); s.createSpan({ cls: "mp-58-arcn", text: i }); s.createSpan({ text: t }); }
		sec(el, "Penilaian refleks");
		kv(el, [["0", "Tidak ada"], ["1+", "Menurun (hiporefleks) — lesi LMN, neuropati"], ["2+", "Normal"], ["3+", "Meningkat (hiperrefleks) — lesi UMN"], ["4+", "Meningkat dengan klonus"]]);
		sec(el, "Miotom — ketuk untuk menyorot otot");
		const g = el.createDiv("mp-58-myo");
		for (const [seg, gerak, re] of MYO) { const b = g.createEl("button", { cls: "mp-58-myob" + (REF.myo === seg ? " is-on" : "") }); b.createSpan({ cls: "mp-58-myos", text: seg }); b.createSpan({ text: gerak }); b.onclick = () => { REF.myo = seg; const os = OS(re, SR); c.v.select(null, os.map((o) => o.i)); c.v.setGlow(os, 0x22c55e); if (os[0]) c.v.focus(os); c.redraw(); }; }
	},
};

export function registerKlinis58b() { for (const m of [STROKE, KORONER, MATA, REFLEKS]) regMode(m); void lerpN; void legend; }
