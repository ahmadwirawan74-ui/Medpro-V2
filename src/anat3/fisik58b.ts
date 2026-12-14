/**
 * MedPro 5.8 — PEMERIKSAAN FISIK (2): INSISI BEDAH & LAPISAN DINDING PERUT · PELVIMETRI & MEKANISME PERSALINAN.
 * Garis insisi dibangun dari penanda tulang & kulit model (SIAS, umbilikus, xifoid, simfisis, arkus kosta, sela iga),
 * lalu dapat "dibedah" lapis demi lapis. Ukuran panggul (konjugata, distansia) diukur langsung dari tulang model,
 * dan kepala janin 3D menjalani 7 gerakan kardinal persalinan melalui sumbu panggul (kurva Carus).
 */
import * as THREE from "three";
import { isFemale, nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { Ctx, Mode, regMode } from "./ctx";
import { extents, extreme, meanWhere, O, planeAt, rayHits, skinPoint, slicePlane, tube, vadd, vcross, vdist, vdot, vlerp, vmul, vnorm, vsub, type V3 } from "./geo58";
import { animate, btn, chips, kv, note, ph, row, sec, slider } from "./ui58";

const OS = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
const fmt = (v: number) => v.toFixed(1).replace(".", ",");
const mkey = () => objects().length;

// ================================================================ 25. INSISI BEDAH
interface Ins { id: string; n: string; tipe: string; lapis: string[]; risiko: RegExp; risikoT: string; indikasi: string; plus: string; minus: string; path(): V3[] | null; view: "depan" | "kanan" | "kiri" | "belakang" }
interface L { asis: V3; umb: V3; xi: V3; pub: V3; jug: V3 }
let LM: { k: number; l: L | null } | null = null;
function lm(): L | null {
	if (LM && LM.k === mkey()) return LM.l;
	const hip = O("Hip bone", "r"); const umbO = OS(/^Umbilicus$/)[0]; const xiO = O("Xiphoid process"); const ps = O("Pubic symphysis"); const ma = O("Manubrium of sternum");
	let l: L | null = null;
	if (hip && umbO && xiO && ps && ma) {
		const asis = extreme(hip, vnorm([-0.35, 0.45, 0.8]))!; const xi = extreme(xiO, [0, -1, 0])!; const pub = extreme(ps, [0, 1, 0.3])!; const jug = extreme(ma, [0, 1, 0.2])!;
		l = { asis, umb: umbO.c, xi, pub, jug };
	}
	LM = { k: mkey(), l }; return l;
}
/** Titik kulit depan (x, y). */
const F = (x: number, y: number): V3 | null => skinPoint("depan", -x, y, 0.004);
/** Titik kulit pada sudut θ (0 = depan, 90 = lateral, 180 = belakang) di sisi tertentu, setinggi y. */
function atAngle(y: number, th: number, side: "l" | "r", zc: number): V3 | null {
	const s = side === "l" ? 1 : -1; const d: V3 = [Math.sin((th * Math.PI) / 180) * s, 0, Math.cos((th * Math.PI) / 180)];
	const out: V3 = [d[0] * 0.5, y, zc + d[2] * 0.5];
	const h = rayHits(out, vmul(d, -1), 0.5, ["9"], (o) => /^(Lateral region of thorax|Axillary region|Scapular region|Infrascapular region|Interscapular region|Mammary region|Inframammary region|Pectoral region|Vertebral region|Triangle of auscultation|Hypochondriac region|Lateral region of abdomen)$/.test(o.base))[0]; return h ? vadd(h.p, vmul(d, 0.004)) : null;
}
const line = (pts: (V3 | null)[]) => pts.filter((p): p is V3 => !!p);
function costalMargin(side: "l" | "r"): V3[] {
	const pts: V3[] = []; const xi = lm()?.xi; if (xi) pts.push(xi);
	for (const n of ["seventh", "eighth", "ninth", "tenth"]) { const o = OS(new RegExp(`^Costal cartilage of ${n} rib$`), side)[0]; const p = o ? extreme(o, [0, -1, 0.2]) : null; if (p) pts.push(p); }
	return pts;
}
const INS: Ins[] = [
	{ id: "mcb", n: "McBurney (gridiron)", tipe: "Oblik, tegak lurus garis spino-umbilikal di titik McBurney (1/3 lateral SIAS–umbilikus), 1/3 di atas & 2/3 di bawah garis.", view: "depan",
		lapis: ["Kulit", "Lemak subkutan (fasia Camper)", "Fasia Scarpa", "Aponeurosis m. obliquus eksternus — dibelah SEARAH serat", "M. obliquus internus — dibelah searah serat (muscle-splitting)", "M. transversus abdominis", "Fasia transversalis", "Lemak praperitoneal", "Peritoneum → sekum & apendiks"],
		risiko: /^(Iliohypogastric nerve|Ilio-inguinal nerve)$/, risikoT: "N. iliohipogastrikus & ilioinguinalis (di antara m. obliquus internus & transversus)", indikasi: "Apendektomi terbuka.", plus: "Otot hanya dibelah (tidak dipotong) → nyeri minimal, hernia jarang.", minus: "Akses terbatas bila diagnosis salah/apendiks letak tak biasa.",
		path() { const l = lm(); if (!l) return null; const M = vlerp(l.asis, l.umb, 1 / 3); const s = vnorm([l.umb[0] - l.asis[0], l.umb[1] - l.asis[1], 0]); let p: V3 = [-s[1], s[0], 0]; if (p[1] < 0) p = vmul(p, -1) as V3; const pts: (V3 | null)[] = []; for (let t = -0.047; t <= 0.0231; t += 0.004) pts.push(F(M[0] + p[0] * t, M[1] + p[1] * t)); return line(pts); } },
	{ id: "lanz", n: "Lanz", tipe: "Transversal di lipatan kulit setinggi titik McBurney (lebih kosmetik).", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Fasia Scarpa", "Aponeurosis m. obliquus eksternus", "M. obliquus internus (dibelah)", "M. transversus abdominis", "Fasia transversalis", "Peritoneum"],
		risiko: /^(Iliohypogastric nerve|Ilio-inguinal nerve)$/, risikoT: "N. iliohipogastrikus & ilioinguinalis", indikasi: "Apendektomi terbuka (kosmetik).", plus: "Bekas luka tersembunyi di garis Langer.", minus: "Sama dengan McBurney; dapat sedikit lebih sempit ke kranial.",
		path() { const l = lm(); if (!l) return null; const M = vlerp(l.asis, l.umb, 1 / 3); const pts: (V3 | null)[] = []; for (let x = M[0] - 0.035; x <= M[0] + 0.025; x += 0.004) pts.push(F(x, M[1] - 0.01 + (x - M[0]) * 0.12)); return line(pts); } },
	{ id: "pfan", n: "Pfannenstiel", tipe: "Transversal melengkung ±2 jari (3 cm) di atas simfisis pubis, panjang 10–12 cm.", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Fasia Scarpa", "Selubung rektus anterior — insisi TRANSVERSAL", "M. rektus abdominis — disisihkan di garis tengah (tidak dipotong)", "Fasia transversalis", "Peritoneum — dibuka VERTIKAL", "Kandung kemih (sisihkan) → uterus"],
		risiko: /^(Inferior epigastric artery|Iliohypogastric nerve|Ilio-inguinal nerve|Urinary bladder)$/, risikoT: "A./v. epigastrika inferior di tepi lateral rektus; n. iliohipogastrikus/ilioinguinalis di ujung lateral; kandung kemih", indikasi: "Seksio sesarea, histerektomi abdominal, operasi pelvis.", plus: "Kosmetik (di garis rambut pubis), kuat (hernia insisional jarang).", minus: "Akses ke abdomen atas terbatas.",
		path() { const l = lm(); if (!l) return null; const pts: (V3 | null)[] = []; for (let x = -0.06; x <= 0.0601; x += 0.004) pts.push(F(x, l.pub[1] + 0.03 + 0.014 * (x / 0.06) ** 2)); return line(pts); } },
	{ id: "mid", n: "Laparotomi garis tengah", tipe: "Vertikal di garis tengah dari xifoid sampai simfisis, melingkari umbilikus (umumnya ke kiri).", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Linea alba (pertemuan aponeurosis ketiga otot lebar perut)", "Fasia transversalis", "Lemak praperitoneal", "Peritoneum"],
		risiko: /^(Linea alba|Umbilical region)$/, risikoT: "Relatif avaskular — hindari ligamen falsiformis/umbilikal di atas umbilikus", indikasi: "Laparotomi eksplorasi (trauma, peritonitis), operasi besar abdomen.", plus: "Cepat, akses seluruh abdomen, minim perdarahan & saraf.", minus: "Risiko hernia insisional/burst abdomen lebih tinggi; nyeri pascaoperasi.",
		path() { const l = lm(); if (!l) return null; const pts: (V3 | null)[] = []; for (let y = l.xi[1] - 0.01; y >= l.pub[1] + 0.01; y -= 0.005) { const dy = (y - l.umb[1]) / 0.02; const x = Math.abs(dy) < 1 ? 0.012 * Math.cos((dy * Math.PI) / 2) : 0; pts.push(F(x, y)); } return line(pts); } },
	{ id: "kocher", n: "Kocher (subkosta kanan)", tipe: "Sejajar & 2–3 cm di bawah arkus kosta kanan, dari dekat garis tengah ke lateral (12–15 cm).", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Selubung rektus anterior", "M. rektus abdominis (dipotong)", "Selubung rektus posterior", "M. obliquus eksternus, internus, transversus (bagian lateral)", "Fasia transversalis", "Peritoneum → hati & kandung empedu"],
		risiko: /^(Intercostal nerves|Superior epigastric artery)$/, risikoT: "N. interkostal 8–9 (denervasi rektus) & a. epigastrika superior", indikasi: "Kolesistektomi terbuka, operasi hati & saluran empedu.", plus: "Akses baik ke kuadran kanan atas.", minus: "Memotong otot → nyeri, bisa denervasi segmen rektus.",
		path() { const cm = costalMargin("r"); if (cm.length < 3) return null; const pts: V3[] = []; for (let i = 0; i < cm.length - 1; i++) for (let t = 0; t < 1; t += 0.2) { const p = vlerp(cm[i], cm[i + 1], t); const q = F(p[0] - 0.004, p[1] - 0.027); if (q && p[0] < -0.008) pts.push(q); } return pts; } },
	{ id: "chevron", n: "Chevron (subkosta bilateral)", tipe: "Gabungan subkosta kanan & kiri membentuk 'atap' di bawah arkus kosta.", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Selubung rektus & m. rektus abdominis kedua sisi", "Otot lebar perut lateral", "Fasia transversalis", "Peritoneum"],
		risiko: /^(Intercostal nerves|Superior epigastric artery)$/, risikoT: "N. interkostal bawah, a. epigastrika superior kedua sisi", indikasi: "Transplantasi hati, pankreatektomi, operasi besar abdomen atas.", plus: "Paparan abdomen atas sangat luas.", minus: "Luka panjang, nyeri, risiko hernia.",
		path() { const L = costalMargin("l"), Rr = costalMargin("r"); if (L.length < 3 || Rr.length < 3) return null; const side = (cm: V3[]) => { const out: V3[] = []; for (let i = 0; i < cm.length - 1; i++) for (let t = 0; t < 1; t += 0.2) { const p = vlerp(cm[i], cm[i + 1], t); const q = F(p[0], p[1] - 0.027); if (q) out.push(q); } return out; }; return [...side(Rr).reverse(), ...side(L)]; } },
	{ id: "para", n: "Paramedian kanan", tipe: "Vertikal 2–3 cm lateral garis tengah, dari arkus kosta ke bawah umbilikus.", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Selubung rektus anterior (dibuka vertikal)", "M. rektus abdominis — DISISIHKAN ke lateral", "Selubung rektus posterior (di atas linea arkuata)", "Fasia transversalis", "Peritoneum"],
		risiko: /^(Inferior epigastric artery|Superior epigastric artery|Intercostal nerves)$/, risikoT: "Pembuluh epigastrika di belakang rektus; saraf interkostal masuk dari lateral", indikasi: "Dulu populer untuk akses abdomen; kini jarang.", plus: "Otot rektus melindungi luka (hernia lebih jarang dari garis tengah).", minus: "Lebih lama; menyisihkan otot terlalu jauh merusak persarafan.",
		path() { const l = lm(); if (!l) return null; const pts: (V3 | null)[] = []; for (let y = l.xi[1] - 0.02; y >= l.umb[1] - 0.06; y -= 0.005) pts.push(F(-0.03, y)); return line(pts); } },
	{ id: "ingu", n: "Inguinal (herniotomi)", tipe: "1,5–2 cm di atas & sejajar 2/3 medial ligamen inguinal.", view: "depan",
		lapis: ["Kulit", "Fasia Camper", "Fasia Scarpa (v. epigastrika superfisialis)", "Aponeurosis m. obliquus eksternus → kanalis inguinalis dibuka", "Funikulus spermatikus / lig. rotundum & kantong hernia", "Dinding posterior: fasia transversalis (repair)"],
		risiko: /^(Ilio-inguinal nerve|Genitofemoral nerve|Ductus deferens|Testicular artery|Inferior epigastric artery)$/, risikoT: "N. ilioinguinalis (di atas funikulus), cabang genital n. genitofemoralis, duktus deferens, a. testikularis, a. epigastrika inferior (batas hernia direk/indirek)", indikasi: "Hernioplasti/herniorafi inguinal terbuka (Lichtenstein).", plus: "Akses langsung ke kanalis inguinalis.", minus: "Nyeri kronik inguinal bila saraf terjepit.",
		path() { const il = O("Inguinal ligament", "r"); const e = il ? extents([il]) : null; if (!e) return null; let [a, b] = e.ends; if (a[1] < b[1]) [a, b] = [b, a]; const pts: (V3 | null)[] = []; for (let t = 0.35; t <= 0.93; t += 0.05) { const p = vlerp(a, b, t); pts.push(F(p[0], p[1] + 0.017)); } return line(pts); } },
	{ id: "sterno", n: "Sternotomi mediana", tipe: "Vertikal di garis tengah dari insisura jugularis sampai di bawah xifoid.", view: "depan",
		lapis: ["Kulit", "Lemak subkutan", "Periosteum sternum", "Sternum (dibelah dengan gergaji)", "Timus/lemak mediastinum anterior", "Perikardium → jantung"],
		risiko: /^(Internal thoracic artery|Left brachiocephalic vein)$/, risikoT: "A. torasika interna (1–2 cm lateral sternum), v. brakiosefalika kiri (di atas)", indikasi: "Bedah jantung terbuka (CABG, katup), tumor mediastinum anterior.", plus: "Paparan jantung & pembuluh besar sangat baik.", minus: "Infeksi sternum/mediastinitis, nonunion sternum.",
		path() { const l = lm(); if (!l) return null; const pts: (V3 | null)[] = []; for (let y = l.jug[1] - 0.005; y >= l.xi[1] - 0.02; y -= 0.005) pts.push(F(0, y)); return line(pts); } },
	{ id: "torako", n: "Torakotomi posterolateral (kiri)", tipe: "Dari garis aksila anterior setinggi puting, melengkung 2 jari di bawah ujung skapula, naik di antara skapula & tulang belakang; masuk rongga toraks di sela iga 5.", view: "kiri",
		lapis: ["Kulit", "Lemak subkutan", "M. latissimus dorsi (dipotong)", "M. serratus anterior (dipisah/dipotong)", "Mm. interkostales sela iga 5 (masuk di TEPI ATAS iga 6)", "Fasia endotorakal", "Pleura parietal → paru"],
		risiko: /^(Long thoracic nerve|Thoracodorsal nerve|Intercostal nerves|Posterior intercostal arteries)$/, risikoT: "N. torakalis longus (serratus), n. torakodorsalis (latissimus), berkas neurovaskular interkostal", indikasi: "Lobektomi/pneumonektomi, esofagus, aorta desendens.", plus: "Paparan hemitoraks terbaik.", minus: "Nyeri pascatorakotomi kronik; memotong otot besar.",
		path() {
			const sc = O("Scapula", "l"); const mam = OS(/^Mammary region$/, "l")[0]; if (!sc || !mam) return null;
			const tip = extreme(sc, [0, -1, 0])!; const t6 = O("Vertebra T6"); const zc = t6 ? (t6.c[2] + (O("Body of sternum")?.c[2] ?? 0.08)) / 2 : 0;
			const pts: V3[] = [];
			for (let th = 55; th <= 150; th += 5) { const k = (th - 55) / 95; const y = mam.c[1] * (1 - k) + (tip[1] - 0.03) * k; const p = atAngle(y, th, "l", zc); if (p) pts.push(p); }
			const xs = tip[0] * 0.55; for (let y = tip[1] - 0.025; y <= tip[1] + 0.1; y += 0.008) { const p = skinPoint("belakang", xs, y, 0.004); if (p) pts.push(p); }
			return pts;
		} },
];
const IN = { id: "mcb", depth: 0 };
let INPROP: THREE.Object3D[] = [];
function showIns(c: Ctx) {
	const s = INS.find((x) => x.id === IN.id)!; for (const p of INPROP) c.v.removeProp(p); INPROP = [];
	c.setLayers(["1", "4", "5", "7", "8", "9"]); c.v.showAll(); c.v.resetPeel(); IN.depth = 0;
	const pts = s.path();
	if (!pts || pts.length < 2) { c.toast("Penanda insisi tidak ditemukan pada model ini"); c.redraw(); return; }
	if (s.id === "torako") c.v.hide(objects().filter((o) => o.side === "l" && o.c[0] > 0.165 && o.c[1] < 1.47 && o.c[1] > 0.55));
	const t = tube(pts, 0.0024, 0xdc2626, { onTop: false }); if (t) { c.v.addProp(t); INPROP.push(t); }
	c.v.pins = [{ c: pts[0], text: s.n, color: "#dc2626", big: true }];
	const risk = objects().filter((o) => s.risiko.test(o.base) && pts.some((p) => vdist(p, o.c) < 0.12 + o.r));
	c.v.setGlow(risk, 0xfacc15);
	const ctr = pts[Math.floor(pts.length / 2)];
	c.v.view(s.view, true, { c: ctr, r: s.id === "mid" || s.id === "sterno" || s.id === "chevron" || s.id === "torako" ? 0.22 : 0.13 });
	c.redraw();
}
function peelIns(c: Ctx, d: number) {
	const s = INS.find((x) => x.id === IN.id)!; const pts = s.path(); if (!pts) return;
	const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
	for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
	const pad: V3 = s.id === "torako" ? [0.08, 0.05, 0.08] : [0.04, 0.04, 0.12];
	c.v.peelTo(d / 100, { min: [lo[0] - pad[0], lo[1] - pad[1], lo[2] - pad[2]], max: [hi[0] + pad[0], hi[1] + pad[1], hi[2] + pad[2]] });
}
const INSISI: Mode = {
	id: "c:insisi", cat: "klinis", icon: "🔪", label: "Insisi bedah & lapisan dinding", models: ["m", "f"],
	desc: "McBurney, Lanz, Pfannenstiel, laparotomi garis tengah, Kocher, Chevron, paramedian, inguinal, sternotomi, torakotomi: garis insisi digambar di kulit model dari penanda anatomi, lapisan yang dilalui berurutan, struktur yang berisiko menyala, dan diseksi lapis demi lapis.",
	layers: ["1", "4", "5", "7", "8", "9"],
	enter: (c) => { c.v.labelOn = false; showIns(c); },
	exit: (c) => { for (const p of INPROP) c.v.removeProp(p); INPROP = []; c.v.resetPeel(); c.v.setGlow([]); c.v.pins = []; c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "🔪 Insisi bedah & lapisan dinding");
		chips(el, INS.map((s) => ({ id: s.id, label: s.n })), IN.id, (id) => { IN.id = id; showIns(c); });
		const s = INS.find((x) => x.id === IN.id)!;
		kv(el, [["Garis insisi", s.tipe], ["Indikasi", s.indikasi], ["Kelebihan", s.plus], ["Kekurangan", s.minus]]);
		slider(el, "Diseksi lapis demi lapis", 0, 6, 0.25, IN.depth, (v) => { IN.depth = v; peelIns(c, v); }, (v) => (v ? fmt(v) + " cm" : "kulit utuh"));
		sec(el, "Lapisan yang dilalui (luar → dalam)");
		const ol = el.createEl("ol", { cls: "mp-58-steps" }); for (const l of s.lapis) ol.createEl("li", { text: l });
		note(el, "⚠ Struktur berisiko (kuning): " + s.risikoT, "warn");
		void sysGeo; void meanWhere;
	},
};

// ================================================================ 26. PELVIMETRI & MEKANISME PERSALINAN
interface Pel { P: V3; symT: V3; symB: V3; symPost: V3; cv: number; cd: number; tr: number; isp: number; itub: number; outAP: number; spL: V3; spR: V3; tbL: V3; tbR: V3; trL: V3; trR: V3; coc: V3; inletN: V3; ci: V3; cm: V3; co: V3 }
let PEL: { k: number; p: Pel | null } | null = null;
function pelvis(): Pel | null {
	if (PEL && PEL.k === mkey()) return PEL.p;
	let res: Pel | null = null;
	try {
		const sac = O("Sacrum"), sym = O("Pubic symphysis"), hl = O("Hip bone", "l"), hr = O("Hip bone", "r"), coc = O("Coccyx");
		if (sac && sym && hl && hr) {
			const g = sysGeo("1").pos;
			const ymaxS = extreme(sac, [0, 1, 0])![1];
			let P: V3 = sac.c; let bz = -Infinity; for (let v = sac.v0; v < sac.v0 + sac.vn; v++) { const y = g[v * 3 + 1], z = g[v * 3 + 2]; if (y > ymaxS - 0.025 && Math.abs(g[v * 3]) < 0.02 && z > bz) { bz = z; P = [g[v * 3], y, z]; } }
			const symT = extreme(sym, [0, 1, 0])!, symB = extreme(sym, [0, -1, 0])!;
			// titik simfisis terdekat ke promontorium (konjugata obstetrik)
			let symPost = symT, bd = Infinity; const pts: V3[] = []; for (const o of [sym, hl, hr]) for (let v = o.v0; v < o.v0 + o.vn; v++) { const q: V3 = [g[v * 3], g[v * 3 + 1], g[v * 3 + 2]]; if (Math.abs(q[0]) < 0.012 && q[1] < symT[1] + 0.003 && q[1] > symB[1]) pts.push(q); }
			for (const q of pts) { const d = vdist(q, P); if (d < bd) { bd = d; symPost = q; } }
			const cv = bd, cd = vdist(P, symB);
			// bidang pintu atas: lewat promontorium & tepi atas simfisis, sumbu x
			const ab = vnorm(vsub(symT, P)); const nI = vnorm(vcross([1, 0, 0], ab)); const inletN: V3 = nI[1] < 0 ? vmul(nI, -1) as V3 : nI;

			let tr = 0, trL: V3 = P, trR: V3 = P;
			// diameter melintang: lebar dalam terbesar setinggi pusat pintu atas (bidang horizontal), di rentang AP pintu atas
			const yc = (P[1] + symT[1]) / 2; const zA = Math.min(P[2], symT[2]) + 0.005, zB = Math.max(P[2], symT[2]) - 0.01;
			{
				let li: V3 | null = null, ri: V3 | null = null;
				for (const o of [hl, hr]) for (let v = o.v0; v < o.v0 + o.vn; v++) { const q: V3 = [g[v * 3], g[v * 3 + 1], g[v * 3 + 2]]; if (Math.abs(q[1] - yc) > 0.004 || q[2] < zA || q[2] > zB) continue; if (q[0] > 0.01 && (!li || q[0] < li[0])) li = q; if (q[0] < -0.01 && (!ri || q[0] > ri[0])) ri = q; }
				if (li && ri) { tr = li[0] - ri[0]; trL = li; trR = ri; }
			}
			// spina iskiadika: titik paling medial di belakang-bawah asetabulum
			// spina iskiadika: titik paling medial di jendela posterior rongga panggul (simetris kiri–kanan)
			const med = (h: AObj, y0: number, y1: number, z0: number, z1: number): V3 | null => { let best: V3 | null = null, bx = Infinity; for (let v = h.v0; v < h.v0 + h.vn; v++) { const q: V3 = [g[v * 3], g[v * 3 + 1], g[v * 3 + 2]]; if (q[1] < y0 || q[1] > y1 || q[2] < z0 || q[2] > z1) continue; const ax = Math.abs(q[0]); if (ax < bx) { bx = ax; best = q; } } return best; };
			const yW0 = symB[1] - 0.01, yW1 = (P[1] + symT[1]) / 2, zW0 = P[2] - 0.03, zW1 = symT[2] - 0.035;
			const a1 = med(hl, yW0, yW1, zW0, zW1), b1 = med(hr, yW0, yW1, zW0, zW1);
			const yS = a1 && b1 ? (a1[1] + b1[1]) / 2 : (yW0 + yW1) / 2, zS = a1 && b1 ? (a1[2] + b1[2]) / 2 : (zW0 + zW1) / 2;
			const spL = med(hl, yS - 0.012, yS + 0.012, zS - 0.012, zS + 0.012) ?? a1 ?? hl.c, spR = med(hr, yS - 0.012, yS + 0.012, zS - 0.012, zS + 0.012) ?? b1 ?? hr.c;
			const tub = (h: AObj): V3 => { let lo = Infinity; for (let v = h.v0; v < h.v0 + h.vn; v++) if (g[v * 3 + 2] < symB[2] - 0.045 && g[v * 3 + 1] < lo) lo = g[v * 3 + 1]; let best: V3 = h.c, bx = Infinity; for (let v = h.v0; v < h.v0 + h.vn; v++) { const q: V3 = [g[v * 3], g[v * 3 + 1], g[v * 3 + 2]]; if (q[2] > symB[2] - 0.045 || q[1] > lo + 0.008) continue; const ax = Math.abs(q[0]); if (ax < bx) { bx = ax; best = q; } } return best; };
			const tbL = tub(hl), tbR = tub(hr);
			const cT = coc ? extreme(coc, [0, -1, -0.4])! : P;
			const ci: V3 = vlerp(P, symT, 0.5); const cm: V3 = [0, (spL[1] + spR[1]) / 2, (spL[2] + spR[2]) / 2 + 0.01]; const co: V3 = [0, (tbL[1] + symB[1]) / 2, (cT[2] + symB[2]) / 2];
			res = { P, symT, symB, symPost, cv, cd, tr, isp: vdist(spL, spR), itub: vdist(tbL, tbR), outAP: vdist(symB, cT), spL, spR, tbL, tbR, trL, trR, coc: cT, inletN, ci, cm, co };
		}
	} catch (e) { console.warn("pelvimetri", e); }
	PEL = { k: mkey(), p: res }; return res;
}
const TIPE: { id: string; n: string; d: string; f: (r: number) => boolean }[] = [
	{ id: "gin", n: "Ginekoid", d: "Pintu atas bulat (melintang sedikit lebih lebar dari AP), dinding samping sejajar, spina tidak menonjol — paling baik untuk persalinan (±50% wanita).", f: (r) => r >= 0.8 && r <= 0.96 },
	{ id: "and", n: "Android", d: "Pintu atas berbentuk jantung/segitiga, bagian posterior sempit, spina menonjol, arkus pubis sempit — khas panggul laki-laki; risiko distosia & oksiput posterior persisten.", f: () => false },
	{ id: "ant", n: "Antropoid", d: "Diameter anteroposterior lebih panjang dari melintang (oval memanjang) — sering oksiput posterior.", f: (r) => r > 0.96 },
	{ id: "pla", n: "Platipeloid", d: "Pipih: diameter AP pendek, melintang lebar — kepala sulit masuk pintu atas (engagement melintang).", f: (r) => r < 0.8 },
];
const STEP = ["Engagement", "Penurunan (descent)", "Fleksi", "Putaran paksi dalam", "Ekstensi", "Restitusi & putaran paksi luar", "Ekspulsi"];
const PV = { tab: "ukur" as "ukur" | "lahir", stage: 0, stop: null as null | (() => void), head: null as THREE.Group | null };
function fetalHead(): THREE.Group {
	const g = new THREE.Group();
	const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: 0xe8b996, roughness: 0.55, transparent: true, opacity: 0.92 }));
	m.scale.set(0.0475, 0.045, 0.0575); g.add(m); // BPD 9,5 · tinggi 9 · OF 11,5 cm
	const sut: THREE.Vector3[] = []; for (let a = -0.95; a <= 0.95; a += 0.05) sut.push(new THREE.Vector3(0, Math.cos(a) * 0.0455, Math.sin(a) * 0.058));
	g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sut), 40, 0.0012, 6), new THREE.MeshBasicMaterial({ color: 0x7c2d12 })));
	const ub = new THREE.Mesh(new THREE.OctahedronGeometry(0.009), new THREE.MeshBasicMaterial({ color: 0x2563eb })); ub.scale.set(1, 0.25, 1.4); ub.position.set(0, 0.044, 0.026); g.add(ub);
	const uk = new THREE.Mesh(new THREE.ConeGeometry(0.0065, 0.004, 3), new THREE.MeshBasicMaterial({ color: 0xdc2626 })); uk.position.set(0, 0.04, -0.038); g.add(uk);
	return g; // +z lokal = sinsiput (depan kepala), −z = oksiput
}
/** Pose kepala janin di tahap s (0–6, kontinu). */
function headPose(p: Pel, s: number): { pos: V3; q: THREE.Quaternion } {
	const above = vadd(p.ci, vmul(p.inletN, 0.07));
	const exit: V3 = vadd(p.co, [0, -0.06, 0.07]);
	const pts = [above, p.ci, p.cm, p.co, exit].map((v) => new THREE.Vector3(...v));
	const curve = new THREE.CatmullRomCurve3(pts);
	const u = [0, 0.26, 0.42, 0.6, 0.8, 0.86, 1][Math.floor(s)] ?? 1, un = [0.26, 0.42, 0.6, 0.8, 0.86, 1, 1][Math.floor(s)] ?? 1;
	const k = s - Math.floor(s); const t = u + (un - u) * k;
	const pos = curve.getPoint(Math.min(1, t)); const tan = curve.getTangent(Math.min(1, t));
	// yaw: sutura sagitalis melintang (oksiput ke kiri) → anterior (OA) → restitusi
	const yaw = s < 3 ? 90 : s < 4 ? 90 - 90 * Math.min(1, s - 3) : s < 5 ? 0 : s < 6 ? 45 * Math.min(1, s - 5) : 45;
	const flex = s < 2 ? 8 : s < 3 ? 8 + 27 * (s - 2) : s < 4 ? 35 : s < 5 ? 35 - 85 * (s - 4) : -50;
	const down = new THREE.Vector3(...tan.toArray()).normalize();
	const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), down);
	const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (yaw * Math.PI) / 180);
	const qf = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (-flex * Math.PI) / 180);
	const q = q0.multiply(qy).multiply(qf);
	return { pos: [pos.x, pos.y, pos.z], q };
}
function placeHead(c: Ctx, p: Pel) { if (!PV.head) { PV.head = fetalHead(); c.v.addProp(PV.head); } const hp = headPose(p, PV.stage); PV.head.position.set(...hp.pos); PV.head.quaternion.copy(hp.q); c.v.requestRender(); }
function showPel(c: Ctx) {
	PV.stop?.(); c.v.removeProp(PV.head); PV.head = null; c.v.lines = []; c.v.pins = []; c.v.setOpacity("1", 1);
	const p = pelvis();
	c.setLayers(["1"]); c.v.showAll();
	c.v.isolate(objects().filter((o) => /^(Hip bone|Sacrum|Coccyx|Pubic symphysis|Vertebra L[45]|Femur|Intervertebral disc L5.*)$/.test(o.base)));
	if (!p) { c.toast("Tulang panggul tidak lengkap pada model ini"); c.redraw(); return; }
	if (PV.tab === "ukur") {
		c.v.lines = [
			{ a: p.P, b: p.symPost, color: "#22c55e", text: `CV ${fmt(p.cv * 100)} cm` },
			{ a: p.P, b: p.symB, color: "#f59e0b", text: `CD ${fmt(p.cd * 100)} cm`, dash: true },
			{ a: p.trL, b: p.trR, color: "#38bdf8", text: `Melintang ${fmt(p.tr * 100)} cm` },
			{ a: p.spL, b: p.spR, color: "#e879f9", text: `Interspinarum ${fmt(p.isp * 100)} cm` },
			{ a: p.tbL, b: p.tbR, color: "#f87171", text: `Intertuberosum ${fmt(p.itub * 100)} cm` },
		];
		c.v.pins = [{ c: p.P, text: "Promontorium", color: "#22c55e" }, { c: p.spL, text: "Spina iskiadika", color: "#e879f9" }, { c: p.coc, text: "Koksigis", color: "#94a3b8" }];
		c.v.view("atas", true, { c: p.ci, r: 0.12 });
	} else {
		c.v.setOpacity("1", 0.5); placeHead(c, p);
		c.v.view("kiri", true, { c: p.cm, r: 0.17 });
	}
	c.redraw();
}
function inletSvg(el: HTMLElement, p: Pel) {
	const sl = slicePlane(planeAt(p.inletN, p.P), ["1"], (o) => /^(Hip bone|Sacrum|Pubic symphysis)$/.test(o.base));
	const u: V3 = [1, 0, 0], w = vnorm(vcross(p.inletN, u));
	const NS = "http://www.w3.org/2000/svg"; const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "-90 -75 180 150"); svg.setAttribute("class", "mp-58-inlet");
	const k = 600; const toS = (q: V3) => { const d = vsub(q, p.ci); return [vdot(d, u) * k, -vdot(d, w) * k]; };
	for (const s of sl) for (const L of s.loops) { const pts: string[] = []; for (let i = 0; i < L.pts.length; i += 3) { const [x, y] = toS([L.pts[i], L.pts[i + 1], L.pts[i + 2]]); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); } const pl = document.createElementNS(NS, L.closed ? "polygon" : "polyline"); pl.setAttribute("points", pts.join(" ")); pl.setAttribute("fill", L.closed ? "#e7dcc6" : "none"); pl.setAttribute("stroke", "#a8946e"); pl.setAttribute("stroke-width", "1"); svg.appendChild(pl); }
	const ln = (a: V3, b: V3, col: string) => { const [x1, y1] = toS(a), [x2, y2] = toS(b); const l = document.createElementNS(NS, "line"); l.setAttribute("x1", String(x1)); l.setAttribute("y1", String(y1)); l.setAttribute("x2", String(x2)); l.setAttribute("y2", String(y2)); l.setAttribute("stroke", col); l.setAttribute("stroke-width", "1.6"); svg.appendChild(l); };
	ln(p.P, p.symT, "#22c55e"); ln(p.trL, p.trR, "#38bdf8");
	const t = document.createElementNS(NS, "text"); t.setAttribute("x", "-86"); t.setAttribute("y", "-62"); t.setAttribute("font-size", "9"); t.setAttribute("fill", "currentColor"); t.textContent = "Pintu atas panggul model (dilihat dari atas, depan = bawah)"; svg.appendChild(t);
	el.appendChild(svg);
}
const PELVI: Mode = {
	id: "c:pelvimetri", cat: "klinis", icon: "🤰", label: "Pelvimetri & mekanisme persalinan", models: ["f", "m"],
	desc: "Konjugata vera & diagonalis, diameter melintang pintu atas, distansia interspinarum & intertuberosum DIUKUR dari tulang panggul model; jenis panggul (Caldwell–Moloy) dengan gambar pintu atas; dan animasi 7 gerakan kardinal persalinan dengan kepala janin 3D melewati sumbu panggul.",
	layers: ["1"],
	enter: (c) => { c.v.labelOn = false; showPel(c); },
	exit: (c) => { PV.stop?.(); c.v.removeProp(PV.head); PV.head = null; c.v.lines = []; c.v.pins = []; c.v.setOpacity("1", 1); c.v.showAll(); c.v.labelOn = true; },
	panel(c, el) {
		ph(el, "🤰 Pelvimetri & mekanisme persalinan");
		chips(el, [{ id: "ukur", label: "📐 Ukuran panggul" }, { id: "lahir", label: "👶 Gerakan kardinal" }], PV.tab, (t) => { PV.tab = t as typeof PV.tab; showPel(c); });
		const p = pelvis(); if (!p) { note(el, "Tulang panggul tidak lengkap.", "warn"); return; }
		if (!isFemale()) note(el, "Model aktif laki-laki — panggul pria umumnya ANDROID (sempit, berbentuk jantung). Pilih model Perempuan untuk pelvimetri obstetri.", "warn");
		if (PV.tab === "ukur") {
			const tb = el.createDiv("mp-58-ptab");
			const rowP = (n: string, v: number, norm: string, ok: boolean) => { const r = tb.createDiv("mp-58-prow" + (ok ? "" : " is-warn")); r.createSpan({ cls: "mp-58-pk", text: n }); r.createSpan({ cls: "mp-58-pv", text: fmt(v * 100) + " cm" }); r.createSpan({ cls: "mp-58-pnrm", text: norm }); };
			rowP("Konjugata vera (obstetrik)", p.cv, "≥ 11 cm", p.cv >= 0.105); rowP("Konjugata diagonalis", p.cd, "≥ 12,5 cm (CV ≈ CD − 1,5)", p.cd >= 0.12);
			rowP("Diameter melintang pintu atas", p.tr, "± 13 cm", p.tr >= 0.12); rowP("Distansia interspinarum", p.isp, "≥ 10 cm", p.isp >= 0.095);
			rowP("Distansia intertuberosum", p.itub, "≥ 8,5–10 cm", p.itub >= 0.085); rowP("AP pintu bawah (simfisis–koksigis)", p.outAP, "9,5–11,5 cm", p.outAP >= 0.09);
			const ratio = p.cv / Math.max(0.01, p.tr); const tp = TIPE.find((t) => t.f(ratio)) ?? TIPE[0];
			note(el, `Rasio AP/melintang pintu atas model = ${ratio.toFixed(2).replace(".", ",")} → bentuk paling mirip: ${isFemale() ? tp.n : "Android (panggul pria)"}.`, "ok");
			inletSvg(el, p);
			sec(el, "Jenis panggul (Caldwell–Moloy)"); for (const t of TIPE) { const d = el.createDiv("mp-58-pinfo"); d.createDiv({ cls: "mp-58-pt", text: t.n }); d.createDiv({ text: t.d }); }
			note(el, "Ukuran diukur otomatis dari titik penanda tulang model (promontorium, simfisis, spina, tuberositas) — bisa berbeda dari ukuran klinis seseorang.");
			note(el, "Konjugata diagonalis diukur klinis dengan pemeriksaan dalam (ujung jari tengah ke promontorium); konjugata vera tidak bisa diraba → dihitung CD − 1,5 cm. Pada model, keduanya diukur langsung dari tulang.");
		} else {
			el.createDiv({ cls: "mp-58-big", text: `${Math.floor(PV.stage) + 1}. ${STEP[Math.min(6, Math.floor(PV.stage))]}` });
			slider(el, "Tahap persalinan", 0, 6, 0.05, PV.stage, (v) => { PV.stop?.(); PV.stage = v; placeHead(c, p); const b = el.querySelector(".mp-58-big"); if (b) b.setText(`${Math.floor(v) + 1}. ${STEP[Math.min(6, Math.floor(v))]}`); });
			const r = row(el); btn(r, "▶ Putar semua tahap", () => { PV.stop?.(); PV.stop = animate(14000, (k) => { PV.stage = k * 6; placeHead(c, p); }, () => { PV.stop = null; c.redraw(); }); }, true); btn(r, "⟲ Awal", () => { PV.stop?.(); PV.stage = 0; placeHead(c, p); c.redraw(); });
			const ol = el.createEl("ol", { cls: "mp-58-steps" });
			for (const t of ["Engagement: diameter biparietal melewati pintu atas, sutura sagitalis MELINTANG.", "Penurunan: sepanjang sumbu panggul (kurva Carus) didorong kontraksi & mengejan.", "Fleksi: dagu ke dada → diameter suboksipitobregmatika (9,5 cm) menggantikan oksipitofrontal (11,5 cm).", "Putaran paksi dalam: oksiput berputar ke depan (UUK di bawah simfisis) di bidang tengah panggul (spina).", "Ekstensi: subocciput di bawah simfisis menjadi hipomoklion → dahi, muka, dagu lahir menyusur perineum.", "Restitusi & putaran paksi luar: kepala berputar kembali 45° menyesuaikan bahu yang berputar di dalam.", "Ekspulsi: bahu depan di bawah simfisis, lalu bahu belakang, dan seluruh tubuh lahir."]) ol.createEl("li", { text: t });
			note(el, "Penanda pada kepala janin: garis cokelat = sutura sagitalis, biru = ubun-ubun besar (UUB, belah ketupat), merah = ubun-ubun kecil (UUK, segitiga). Posisi oksiput anterior (UUK di depan) paling menguntungkan.");
		}
	},
};

/** (uji) data panggul. */
export const _pel = () => pelvis();
export function registerFisik58b() { for (const m of [INSISI, PELVI]) regMode(m); }
