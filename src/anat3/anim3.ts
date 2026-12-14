/**
 * MedPro 3.0 — animasi di atlas 3D: siklus jantung + konduksi listrik (sinkron EKG), mekanika napas,
 * jalur aliran (makanan, udara, urin, darah, empedu, LCS) beserta titik obstruksi, organ normal ⇄ sakit,
 * embriologi singkat, serta kehamilan dan pemeriksaan Leopold.
 */
import * as THREE from "three";
import { Atlas3D } from "../anat3d-viewer";
import { AObj, nameOf, objects } from "../anat3d-store";
import { play } from "../sound";
import { Ctx, findAll, findObj, Mode, regMode } from "./ctx";
import { ext, skinAt } from "./clin3";
import { imgThumbs } from "./img3";

type V3 = [number, number, number];
const O = (b: string, s?: "l" | "r") => findObj(objects(), b, s);
const center = (os: AObj[]): THREE.Vector3 => { const v = new THREE.Vector3(); os.forEach((o) => v.add(new THREE.Vector3(...o.c))); return os.length ? v.multiplyScalar(1 / os.length) : v; };

// ================================================================ 1. SIKLUS JANTUNG
const HJ = { hr: 72, play: true, t0: 0, phase: "", ecg: null as HTMLCanvasElement | null };
interface HRig { m: THREE.Mesh; c: THREE.Vector3; base: THREE.Color }
let HR: Record<string, HRig> = {};
const VALVES = { tri: ["Inferior leaflet of right atrioventricular valve", "Septal leaflet of right atrioventricular valve"], mit: ["Posterior leaflet of left atrioventricular valve"], ao: ["Left coronary leaflet", "Non-coronary leaflet", "Right coronary leaflet"], pul: ["Anterior semilunar leaflet of pulmonary valve", "Left semilunar leaflet of pulmonary valve", "Right semilunar leaflet of pulmonary valve"] };
function rigHeart(c: Ctx) {
	c.v.unrigAll(); HR = {};
	const mk = (k: string, bases: string[], col?: number) => { const os = findAll(objects(), bases); if (!os.length) return; const m = c.v.rig(os, col); if (m) HR[k] = { m, c: center(os), base: (m.material as THREE.MeshStandardMaterial).color.clone() }; };
	mk("ra", ["Right atrium"]); mk("la", ["Left atrium"]); mk("rv", ["Right ventricle"]); mk("lv", ["Left ventricle"]);
	mk("tri", VALVES.tri, 0xf5f5f4); mk("mit", VALVES.mit, 0xf5f5f4); mk("ao", VALVES.ao, 0xf5f5f4); mk("pul", VALVES.pul, 0xf5f5f4);
}
/** Bentuk gelombang EKG sederhana (P-QRS-T) pada fase 0..1. */
function ecgAt(p: number): number {
	const g = (x: number, m: number, s: number, a: number) => a * Math.exp(-((x - m) ** 2) / (2 * s * s));
	return g(p, 0.09, 0.022, 0.15) + g(p, 0.205, 0.008, -0.12) + g(p, 0.22, 0.01, 1) + g(p, 0.237, 0.008, -0.25) + g(p, 0.47, 0.045, 0.3);
}
function heartFrame(c: Ctx, t: number) {
	const per = 60000 / HJ.hr; const p = ((t - HJ.t0) % per) / per;
	// atrium berkontraksi 0.05–0.18, ventrikel 0.22–0.55
	const atr = p > 0.05 && p < 0.2 ? Math.sin(((p - 0.05) / 0.15) * Math.PI) : 0;
	const ven = p > 0.22 && p < 0.56 ? Math.sin(((p - 0.22) / 0.34) * Math.PI) : 0;
	const sc = (k: string, s: number, glow: number) => { const r = HR[k]; if (!r) return; Atlas3D.pivotScale(r.m, r.c, 1 - s); const mat = r.m.material as THREE.MeshStandardMaterial; mat.emissive.setRGB(glow * 0.6, glow * 0.12, glow * 0.1); };
	sc("ra", atr * 0.1, atr); sc("la", atr * 0.1, atr); sc("rv", ven * 0.1, ven); sc("lv", ven * 0.12, ven);
	const av = p < 0.22 || p > 0.62; const sl = p > 0.27 && p < 0.53;
	const vc = (k: string, open: boolean) => { const r = HR[k]; if (!r) return; const mat = r.m.material as THREE.MeshStandardMaterial; mat.color.set(open ? 0x22c55e : 0xef4444); };
	vc("tri", av); vc("mit", av); vc("ao", sl); vc("pul", sl);
	const ph = p < 0.05 ? "Diastasis (pengisian lambat)" : p < 0.2 ? "Sistol atrium (gelombang P → kick atrium)" : p < 0.27 ? "Kontraksi isovolumetrik — katup AV menutup (S1)" : p < 0.53 ? "Ejeksi ventrikel — katup aorta & pulmonal terbuka" : p < 0.62 ? "Relaksasi isovolumetrik — katup semilunar menutup (S2)" : "Pengisian cepat ventrikel — katup AV terbuka";
	if (ph !== HJ.phase) { if (HJ.phase && (ph.includes("S1") || ph.includes("S2"))) play("click"); HJ.phase = ph; const e = c.stage.ownerDocument.querySelector(".mp-x3-phase"); if (e) e.textContent = ph; }
	// konduksi: pin bergerak SA → AV → apeks
	const sa = HR.ra ? [HR.ra.c.x - 0.01, HR.ra.c.y + 0.035, HR.ra.c.z] as V3 : [0, 1.33, 0.03] as V3;
	const avn: V3 = [0.005, 1.29, 0.03]; const apex: V3 = HR.lv ? [HR.lv.c.x + 0.03, HR.lv.c.y - 0.05, HR.lv.c.z + 0.02] : [0.07, 1.23, 0.05];
	let q: V3 | null = null;
	if (p < 0.12) { const k = p / 0.12; q = [sa[0] + (avn[0] - sa[0]) * k, sa[1] + (avn[1] - sa[1]) * k, sa[2] + (avn[2] - sa[2]) * k]; }
	else if (p < 0.19) q = avn;
	else if (p < 0.25) { const k = (p - 0.19) / 0.06; q = [avn[0] + (apex[0] - avn[0]) * k, avn[1] + (apex[1] - avn[1]) * k, avn[2] + (apex[2] - avn[2]) * k]; }
	c.v.pins = q ? [{ c: q, text: p < 0.12 ? "SA" : p < 0.19 ? "AV (tunda)" : "His–Purkinje", color: "#facc15" }] : [];
	// EKG
	const cv = HJ.ecg; if (cv && cv.isConnected) {
		const g = cv.getContext("2d")!; const W = cv.width, H = cv.height;
		g.clearRect(0, 0, W, H); g.strokeStyle = "rgba(34,197,94,.25)"; g.lineWidth = 1;
		for (let x = 0; x < W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
		g.strokeStyle = "#22c55e"; g.lineWidth = 2; g.beginPath();
		for (let x = 0; x < W; x++) { const pp = (x / W) * 2 % 1; const y = H * 0.7 - ecgAt(pp) * H * 0.55; x ? g.lineTo(x, y) : g.moveTo(x, y); }
		g.stroke(); const cx = ((p / 2) + (Math.floor(((t - HJ.t0) / per)) % 2) / 2) * W; g.fillStyle = "#facc15"; g.fillRect(cx - 1, 0, 2, H);
	}
}
const JANTUNG: Mode = {
	id: "a:jantung", cat: "animasi", icon: "🫀", label: "Siklus jantung & konduksi", desc: "Atrium dan ventrikel berkontraksi bergantian, katup membuka (hijau) dan menutup (merah), impuls listrik berjalan dari nodus SA ke serabut Purkinje — sinkron dengan EKG.",
	layers: ["5"],
	enter(c) { c.setLayers(["5"]); rigHeart(c); const h = HR.lv?.c ?? new THREE.Vector3(0.02, 1.29, 0.03); c.v.setCam({ t: h.toArray(), p: [h.x + 0.05, h.y + 0.04, h.z + 0.42] }); HJ.t0 = performance.now(); if (HJ.play) c.v.onFrame = (t) => heartFrame(c, t); },
	exit(c) { c.v.onFrame = null; c.v.unrigAll(); c.v.pins = []; HR = {}; },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🫀 Siklus jantung & konduksi" });
		el.createDiv({ cls: "mp-x3-phase", text: HJ.phase || "…" });
		const cv = el.createEl("canvas", { cls: "mp-x3-ecg", attr: { width: "560", height: "110" } }); HJ.ecg = cv;
		const r = el.createDiv("mp-x3-row"); r.createSpan({ text: `Denyut: ${HJ.hr}/menit` });
		const s = r.createEl("input", { type: "range", cls: "mp-x3-range", attr: { min: "40", max: "160", step: "2" } }); s.value = String(HJ.hr);
		s.oninput = () => { HJ.hr = Number(s.value); (r.firstChild as HTMLElement).setText(`Denyut: ${HJ.hr}/menit`); };
		const b = el.createEl("button", { cls: "mp-btn mp-btn-sm", text: HJ.play ? "⏸ Jeda" : "▶ Putar" });
		b.onclick = () => { HJ.play = !HJ.play; c.v.onFrame = HJ.play ? (t) => heartFrame(c, t) : null; b.setText(HJ.play ? "⏸ Jeda" : "▶ Putar"); };
		const f = el.createDiv("mp-x3-fields");
		for (const [k, v] of [["S1 (lub)", "Penutupan katup mitral & trikuspid di awal sistol — terdengar paling jelas di apeks."], ["S2 (dub)", "Penutupan katup aorta & pulmonal di awal diastol — paling jelas di basis (ICS 2)."], ["Gelombang P", "Depolarisasi atrium (nodus SA)."], ["Interval PR", "Tunda di nodus AV (0,12–0,20 detik) agar ventrikel terisi."], ["QRS", "Depolarisasi ventrikel lewat berkas His–Purkinje (<0,12 detik)."], ["Gelombang T", "Repolarisasi ventrikel."]]) { const rr = f.createDiv("mp-x3-field"); rr.createDiv({ cls: "mp-x3-fk", text: k }); rr.createDiv({ cls: "mp-x3-fv", text: v }); }
		imgThumbs(el, ["cxr-med"]);
	},
};

// ================================================================ 2. MEKANIKA NAPAS
const NP = { rr: 14, deep: false };
let NRig: { d?: THREE.Mesh; dc?: THREE.Vector3; lungs: { m: THREE.Mesh; c: THREE.Vector3 }[] } = { lungs: [] };
const NAPAS: Mode = {
	id: "a:napas", cat: "animasi", icon: "🫁", label: "Mekanika napas", desc: "Diafragma turun dan paru mengembang saat inspirasi, lalu kembali saat ekspirasi. Tampilkan otot bantu napas pada sesak.",
	layers: ["8", "1", "4"],
	enter(c) {
		c.setLayers(["8", "1"]); c.v.unrigAll(); NRig = { lungs: [] };
		const d = O("Diaphragm"); if (d) { const m = c.v.rig([d], 0xb45309); if (m) { NRig.d = m; NRig.dc = new THREE.Vector3(...(ext(d, 1, true) ?? d.c)); } }
		for (const b of ["Superior lobe of right lung", "Middle lobe of right lung", "Inferior lobe of right lung", "Superior lobe of left lung", "Inferior lobe of left lung"]) { const o = O(b); if (!o) continue; const m = c.v.rig([o]); if (m) NRig.lungs.push({ m, c: new THREE.Vector3(o.c[0] * 0.6, (ext(o, 1, true) ?? o.c)[1], o.c[2]) }); }
		c.v.view("depan");
		const t0 = performance.now();
		c.v.onFrame = (t) => {
			const per = 60000 / NP.rr; const p = ((t - t0) % per) / per; const insp = p < 0.4 ? Math.sin((p / 0.4) * Math.PI / 2) : Math.cos(((p - 0.4) / 0.6) * Math.PI / 2);
			const amp = NP.deep ? 1.8 : 1;
			if (NRig.d && NRig.dc) Atlas3D.pivotScale(NRig.d, NRig.dc, new THREE.Vector3(1, 1 - 0.12 * insp * amp, 1));
			for (const l of NRig.lungs) Atlas3D.pivotScale(l.m, l.c, new THREE.Vector3(1 + 0.03 * insp * amp, 1 + 0.06 * insp * amp, 1 + 0.035 * insp * amp));
			const e = c.stage.ownerDocument.querySelector(".mp-x3-phase"); if (e) e.textContent = p < 0.4 ? "Inspirasi: diafragma & interkostal eksterna berkontraksi" : "Ekspirasi: pasif (recoil elastis paru)";
		};
	},
	exit(c) { c.v.onFrame = null; c.v.unrigAll(); c.v.setGlow([]); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🫁 Mekanika napas" });
		el.createDiv({ cls: "mp-x3-phase", text: "…" });
		const r = el.createDiv("mp-x3-row"); r.createSpan({ text: `Frekuensi: ${NP.rr}/menit` });
		const s = r.createEl("input", { type: "range", cls: "mp-x3-range", attr: { min: "8", max: "40" } }); s.value = String(NP.rr);
		s.oninput = () => { NP.rr = Number(s.value); (r.firstChild as HTMLElement).setText(`Frekuensi: ${NP.rr}/menit`); };
		const r2 = el.createDiv("mp-x3-row");
		const d = r2.createEl("button", { cls: "mp-btn mp-btn-sm" + (NP.deep ? " mp-btn-primary" : ""), text: "Napas dalam" }); d.onclick = () => { NP.deep = !NP.deep; c.redraw(); };
		const a = r2.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Tampilkan otot bantu napas" });
		a.onclick = () => { const os = findAll(objects(), ["Sternocleidomastoid muscle", "Scalenus anterior muscle", "Scalenus medius muscle", "Scalenus posterior muscle", "Pectoralis minor muscle", "External intercostal muscles", "Internal intercostal muscles", "Rectus abdominis muscle", "External abdominal oblique muscle"]); c.setLayers(["8", "1", "4"]); c.v.setOpacity("4", 0.25); c.v.show(os); c.v.setGlow(os, 0xef4444); c.toast("Merah = otot bantu napas (SKM, skalenus, interkostal, otot perut)"); };
		const f = el.createDiv("mp-x3-fields");
		for (const [k, v] of [["Inspirasi", "Aktif: diafragma (n. frenikus C3–C5) turun 1–2 cm (napas biasa) hingga 10 cm (napas dalam); m. interkostal eksterna mengangkat iga."], ["Ekspirasi", "Pasif pada napas tenang; aktif saat batuk/olahraga oleh otot perut dan interkostal interna."], ["Tanda distres", "Napas cuping hidung, retraksi suprasternal/interkostal/subkostal, penggunaan SKM, posisi tripod, paradoksal abdomen (kelelahan diafragma)."], ["Normal", "Dewasa 12–20/menit; bayi 30–60; anak 1–5 tahun 24–40 (WHO: napas cepat bila ≥50 pada 2–12 bulan, ≥40 pada 1–5 tahun)."]]) { const rr = f.createDiv("mp-x3-field"); rr.createDiv({ cls: "mp-x3-fk", text: k }); rr.createDiv({ cls: "mp-x3-fv", text: v }); }
	},
};

// ================================================================ 3. JALUR ALIRAN
interface FNode { b: string; at?: "top" | "bot"; label?: string; obs?: string; side?: "l" | "r" }
interface Flow { id: string; name: string; layers: string[]; nodes: FNode[]; note: string }
const FLOWS: Flow[] = [
	{ id: "makanan", name: "🍚 Makanan", layers: ["8"], note: "Total waktu transit 24–72 jam: lambung 2–4 jam, usus halus 3–5 jam, kolon 1–3 hari.", nodes: [
		{ b: "Tongue", label: "Mulut — dikunyah, amilase ludah" }, { b: "Oropharynx", label: "Orofaring — refleks menelan" }, { b: "Laryngopharynx", label: "Hipofaring", obs: "Penyempitan 1 (krikofaring): benda asing/tulang ikan sering tersangkut." },
		{ b: "Oesophagus", at: "top", label: "Esofagus atas" }, { b: "Oesophagus", label: "Esofagus tengah", obs: "Penyempitan 2: persilangan arkus aorta dan bronkus kiri." }, { b: "Oesophagus", at: "bot", label: "Esofagus bawah (SEB)", obs: "Penyempitan 3: hiatus diafragma — GERD, akalasia." },
		{ b: "Stomach", label: "Lambung — asam & pepsin", obs: "Pilorus: stenosis pilorus hipertrofik pada bayi (muntah proyektil)." }, { b: "Duodenum", label: "Duodenum — empedu & enzim pankreas masuk di papila Vater" },
		{ b: "Jejunum", label: "Jejunum–ileum — penyerapan nutrien", obs: "Obstruksi usus halus tersering karena adhesi dan hernia." }, { b: "Vermiform appendix", label: "Sekum & apendiks" }, { b: "Ascending colon", label: "Kolon asendens — penyerapan air" },
		{ b: "Transverse colon", label: "Kolon transversum" }, { b: "Descending colon", label: "Kolon desendens" }, { b: "Sigmoid colon", label: "Sigmoid", obs: "Volvulus sigmoid, divertikulitis, kanker kolorektal." }, { b: "External anal sphincter", label: "Rektum–anus — defekasi" },
	] },
	{ id: "udara", name: "🌬️ Udara", layers: ["8", "1"], note: "Ruang rugi anatomis ±150 mL; pertukaran gas terjadi di alveolus (±300 juta).", nodes: [
		{ b: "Mucosa of nasal cavity", label: "Rongga hidung — menghangatkan & menyaring" }, { b: "Nasopharynx", label: "Nasofaring", obs: "Hipertrofi adenoid pada anak." }, { b: "Oropharynx", label: "Orofaring", obs: "Lidah jatuh pada pasien tidak sadar — head tilt chin lift/jaw thrust." },
		{ b: "Epiglottis", label: "Epiglotis & laring", obs: "Bagian tersempit dewasa: glotis; anak: krikoid. Epiglotitis, croup, benda asing." }, { b: "Trachea", at: "top", label: "Trakea" }, { b: "Trachea", at: "bot", label: "Karina (T4–T5)" },
		{ b: "Right main bronchus", label: "Bronkus utama kanan", obs: "Lebih vertikal → aspirasi benda asing dan intubasi terlalu dalam masuk ke kanan." }, { b: "Right inferior lobar bronchus", label: "Bronkus lobus bawah" }, { b: "Inferior lobe of right lung", label: "Bronkiolus → alveolus (pertukaran O₂–CO₂)" },
	] },
	{ id: "urin", name: "💧 Urin", layers: ["8", "5", "1"], note: "Produksi urin normal 0,5–1 mL/kg/jam (dewasa); oliguria <0,5 mL/kg/jam.", nodes: [
		{ b: "Kidney", side: "r", label: "Ginjal — filtrasi glomerulus ±180 L/hari" }, { b: "Renal pelvis", side: "r", label: "Pelvis renalis", obs: "Penyempitan 1: UPJ — batu, stenosis UPJ." },
		{ b: "Ureter", side: "r", at: "top", label: "Ureter atas" }, { b: "Ureter", side: "r", label: "Ureter tengah", obs: "Penyempitan 2: menyilang pembuluh iliaka." }, { b: "Ureter", side: "r", at: "bot", label: "Ureter distal", obs: "Penyempitan 3 (tersempit): UVJ — lokasi batu tersering." },
		{ b: "Urinary bladder", label: "Kandung kemih — kapasitas 400–600 mL" }, { b: "Prostate", label: "Uretra prostatika", obs: "BPH menekan uretra → LUTS dan retensi urin." }, { b: "Urethra", label: "Uretra", obs: "Striktur uretra; ruptur uretra pada fraktur panggul (darah di meatus)." },
	] },
	{ id: "darah", name: "🩸 Sirkulasi darah", layers: ["5"], note: "Curah jantung dewasa ±5 L/menit; satu putaran sirkulasi ±1 menit.", nodes: [
		{ b: "Inferior vena cava (abdominal part)", label: "V. kava inferior — darah vena tubuh bawah" }, { b: "Right atrium", label: "Atrium kanan" }, { b: "Right ventricle", label: "Ventrikel kanan (lewat katup trikuspid)" },
		{ b: "Pulmonary trunk", label: "Trunkus pulmonalis (katup pulmonal)", obs: "Emboli paru dapat menyumbat di sini (saddle embolus)." }, { b: "Right pulmonary artery", label: "A. pulmonalis → kapiler paru (oksigenasi)" }, { b: "Right superior pulmonary vein", label: "V. pulmonalis — darah kaya O₂" },
		{ b: "Left atrium", label: "Atrium kiri", obs: "Trombus aurikula kiri pada fibrilasi atrium → stroke." }, { b: "Left ventricle", label: "Ventrikel kiri (lewat katup mitral)" }, { b: "Ascending aorta", label: "Aorta asendens (katup aorta)", obs: "Stenosis aorta; diseksi tipe A." },
		{ b: "Aortic arch", label: "Arkus aorta → kepala & lengan" }, { b: "Thoracic aorta", label: "Aorta torakal" }, { b: "Abdominal aorta", label: "Aorta abdominal", obs: "AAA di bawah a. renalis." }, { b: "Common iliac artery", side: "r", label: "A. iliaka → tungkai" }, { b: "Femoral artery", side: "r", label: "A. femoralis" },
	] },
	{ id: "empedu", name: "🟢 Empedu", layers: ["8"], note: "Hati menghasilkan 500–1000 mL empedu/hari; dipekatkan 5–10× di kandung empedu.", nodes: [
		{ b: "Liver", label: "Hati — sintesis empedu" }, { b: "Gallbladder", label: "Kandung empedu — penyimpanan & pemekatan", obs: "Batu di leher kandung empedu/duktus sistikus → kolesistitis." }, { b: "Bile duct", label: "Duktus koledokus", obs: "Batu → ikterus obstruktif, kolangitis." }, { b: "Duodenum", label: "Papila Vater → duodenum", obs: "Batu di ampula → pankreatitis biliaris." },
	] },
	{ id: "lcs", name: "🧠 Cairan serebrospinal", layers: ["7"], note: "Volume LCS ±150 mL, diproduksi ±500 mL/hari (diganti 3–4×/hari).", nodes: [
		{ b: "Lateral ventricle", label: "Ventrikel lateral — pleksus koroid memproduksi LCS" }, { b: "Third ventricle", label: "Foramen Monro → ventrikel III", obs: "Kista koloid di foramen Monro → hidrosefalus akut." }, { b: "Aqueduct of midbrain", label: "Akuaduktus Sylvii", obs: "Stenosis akuaduktus → hidrosefalus obstruktif." }, { b: "Fourth ventricle", label: "Ventrikel IV → foramen Magendie & Luschka", obs: "Tumor fossa posterior (anak) menyumbat ventrikel IV." }, { b: "Superior sagittal sinus", label: "Ruang subaraknoid → granulasi araknoid → sinus sagitalis superior", obs: "Gangguan absorpsi (pascameningitis/SAH) → hidrosefalus komunikans." },
	] },
];
const FL = { sel: "makanan", speed: 1, idx: 0 };
/** 5.7: simpul yang strukturnya ada pada model aktif (mis. prostat tidak ada pada model perempuan). */
const liveNodes = (f: Flow) => f.nodes.filter((n) => !!O(n.b, n.side));
function flowPts(f: Flow): { p: V3; o?: AObj; n: FNode }[] {
	return liveNodes(f).map((n) => { const o = O(n.b, n.side); const p = n.at && o ? (ext(o, 1, n.at === "top") ?? o.c) : (o?.c ?? [0, 1, 0]); return { p: p as V3, o, n }; });
}
const ALIRAN: Mode = {
	id: "a:aliran", cat: "animasi", icon: "🔀", label: "Jalur aliran", desc: "Ikuti perjalanan makanan, udara, urin, darah, empedu, dan cairan otak dari awal hingga akhir, lengkap dengan titik-titik obstruksi yang sering terjadi.",
	enter(c) { flowStart(c); },
	exit(c) { c.v.onFrame = null; c.v.pins = []; c.v.lines = []; c.v.setGlow([]); },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🔀 Jalur aliran" });
		const ch = el.createDiv("mp-x3-chips");
		for (const f of FLOWS) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (FL.sel === f.id ? " is-on" : ""), text: f.name }); b.onclick = () => { FL.sel = f.id; flowStart(c); c.redraw(); }; }
		const f = FLOWS.find((x) => x.id === FL.sel)!;
		const r = el.createDiv("mp-x3-row"); r.createSpan({ text: "Kecepatan" });
		const s = r.createEl("input", { type: "range", cls: "mp-x3-range", attr: { min: "0.3", max: "3", step: "0.1" } }); s.value = String(FL.speed); s.oninput = () => (FL.speed = Number(s.value));
		el.createDiv({ cls: "mp-x3-phase", text: liveNodes(f)[FL.idx]?.label ?? "" });
		const ol = el.createEl("ol", { cls: "mp-x3-flow" });
		liveNodes(f).forEach((n, i) => { const li = ol.createEl("li", { cls: i === FL.idx ? "is-on" : "" }); li.createDiv({ text: n.label ?? nameOf(n.b) }); if (n.obs) li.createDiv({ cls: "mp-x3-obs", text: "⚠️ " + n.obs }); li.onclick = () => { const o = O(n.b, n.side); if (o) c.select(o, true); }; });
		el.createDiv({ cls: "mp-small mp-muted", text: f.note });
	},
};
function flowStart(c: Ctx) {
	const f = FLOWS.find((x) => x.id === FL.sel)!; c.setLayers(f.layers); c.v.setOpacity("1", 0.35);
	const pts = flowPts(f); const os = pts.map((x) => x.o).filter(Boolean) as AObj[];
	c.v.show(os); c.v.setGlow(os, 0x38bdf8); c.v.focus(os);
	c.v.lines = pts.slice(1).map((x, i) => ({ a: pts[i].p, b: x.p, color: "#38bdf8", dash: true }));
	const t0 = performance.now(); let lastIdx = -1;
	c.v.onFrame = (t) => {
		const dur = (pts.length * 1600) / FL.speed; const k = ((t - t0) % dur) / dur * (pts.length - 1);
		const i = Math.floor(k), fr = k - i; const a = pts[i].p, b = pts[Math.min(i + 1, pts.length - 1)].p;
		c.v.pins = [{ c: [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr, a[2] + (b[2] - a[2]) * fr], text: "", color: "#facc15", big: true }];
		if (i !== lastIdx) { lastIdx = i; FL.idx = i; const e = c.stage.ownerDocument.querySelector(".mp-x3-phase"); if (e) e.textContent = (pts[i].n.label ?? "") + (pts[i].n.obs ? "  ⚠️ " + pts[i].n.obs : ""); c.stage.ownerDocument.querySelectorAll(".mp-x3-flow li").forEach((li, j) => li.toggleClass("is-on", j === i)); }
	};
}

// ================================================================ 4. ORGAN NORMAL ⇄ SAKIT
interface Sick { id: string; name: string; bases: string[]; layers: string[]; scale: V3; pivot?: "top" | "center"; color?: number; prop?: (c: Ctx) => THREE.Object3D | null; info: string; img?: string[] }
const stone = (p: V3, r = 0.006) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9, depthTest: false })); m.position.set(...p); m.renderOrder = 998; return m; };
const SICK: Sick[] = [
	{ id: "kardio", name: "Kardiomegali", bases: ["Right atrium", "Left atrium", "Right ventricle", "Left ventricle"], layers: ["5", "8", "1"], scale: [1.32, 1.22, 1.25], info: "Rasio kardiotoraks >0,5 pada foto toraks PA. Penyebab: gagal jantung, kardiomiopati, hipertensi lama, penyakit katup, efusi perikard (bentuk water bottle).", img: ["cardiomegali", "cxr"] },
	{ id: "hepato", name: "Hepatomegali", bases: ["Liver"], layers: ["8", "1"], scale: [1.18, 1.3, 1.15], pivot: "top", info: "Tepi hati teraba >1–2 cm di bawah arkus kosta dengan rentang perkusi >12 cm (MCL). Penyebab: hepatitis, perlemakan, gagal jantung kanan (pulsatil pada regurgitasi trikuspid), keganasan, abses.", img: ["hepatomegali"] },
	{ id: "spleno", name: "Splenomegali", bases: ["Spleen"], layers: ["6", "8", "1"], scale: [1.9, 2.4, 1.6], pivot: "top", info: "Limpa membesar ke arah kanan bawah (sumbu kosta X). Malaria, talasemia, hipertensi porta, leukemia, limfoma. Waspada ruptur — hindari olahraga kontak.", img: ["splenomegali"] },
	{ id: "apendisitis", name: "Apendisitis akut", bases: ["Vermiform appendix"], layers: ["8"], scale: [1.7, 1.25, 1.7], color: 0xdc2626, info: "Apendiks membengkak (>6 mm pada USG/CT), dinding menebal, lemak sekitarnya meradang; dapat perforasi menjadi abses/peritonitis.", img: ["apendisitis-ct", "apendisitis-ct2"] },
	{ id: "batu", name: "Batu ginjal & hidronefrosis", bases: ["Renal pelvis"], layers: ["8", "5", "1"], scale: [1.8, 1.6, 1.8], color: 0x38bdf8, prop: () => { const o = O("Ureter", "r"); const p = o ? (ext(o, 1, true) ?? o.c) : [-0.05, 1.07, -0.01] as V3; return stone([p[0], p[1] - 0.01, p[2]]); }, info: "Batu di UPJ/ureter menyumbat aliran → pelvis dan kaliks melebar (hidronefrosis). Kolik ureter: nyeri pinggang hebat menjalar ke lipat paha, hematuria. Batu ≤5 mm sering keluar spontan.", img: ["batu-ginjal"] },
	{ id: "empedu", name: "Batu kandung empedu", bases: ["Gallbladder"], layers: ["8"], scale: [1.15, 1.15, 1.15], prop: () => { const o = O("Gallbladder"); if (!o) return null; const g = new THREE.Group(); for (let k = 0; k < 4; k++) g.add(stone([o.c[0] + (k - 1.5) * 0.007, o.c[1] - 0.008 + (k % 2) * 0.006, o.c[2]], 0.005)); return g; }, info: "Kolelitiasis (5F: female, forty, fertile, fat, fair). Kolik bilier setelah makan berlemak; komplikasi kolesistitis, koledokolitiasis, pankreatitis.", img: [] },
	{ id: "struma", name: "Struma (gondok)", bases: ["Thyroid gland"], layers: ["8", "1"], scale: [1.9, 1.6, 1.9], info: "Pembesaran tiroid yang ikut bergerak saat menelan. Di Indonesia masih ditemukan struma endemik akibat defisiensi iodium; juga Graves, tiroiditis, nodul. Struma besar dapat menekan trakea (stridor) atau masuk ke retrosternal.", img: [] },
	{ id: "bph", name: "Hiperplasia prostat (BPH)", bases: ["Prostate"], layers: ["8", "1"], scale: [1.8, 1.7, 1.8], info: "Pembesaran zona transisi prostat menekan uretra prostatika → pancaran lemah, mengedan, nokturia, retensi urin. Prostat membesar kenyal pada colok dubur (keras berbenjol curigai kanker).", img: [] },
	{ id: "hernia", name: "Hernia inguinalis indirek", bases: ["Inguinal ligament"], layers: ["4", "1", "9"], scale: [1, 1, 1], prop: () => { const t = O("Inguinal region", "r"); const p = t ? skinAt(t.c, [0, -0.2, 1], -0.004) : [-0.05, 0.86, 0.08] as V3; const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5, transparent: true, opacity: 0.85 })); m.scale.set(0.8, 1.4, 0.9); m.position.set(p[0] + 0.015, p[1] - 0.04, p[2] + 0.012); return m; }, info: "Kantong peritoneum masuk anulus inguinalis profundus (lateral a. epigastrika inferior) menyusuri kanalis inguinalis hingga ke skrotum. Benjolan hilang saat berbaring; nyeri, tidak bisa masuk, muntah → inkarserata/strangulasi (operasi segera).", img: ["hernia"] },
];
const SK = { sel: "kardio", sick: false, k: 0 };
/** 5.7: hanya penyakit yang organnya ada pada model aktif (BPH tidak tampil pada model perempuan). */
const sickList = () => SICK.filter((x) => findAll(objects(), x.bases).length > 0);
let SRig: { m: THREE.Mesh; c: THREE.Vector3; col: THREE.Color }[] = []; let SProp: THREE.Object3D | null = null;
function sickSetup(c: Ctx) {
	c.v.onFrame = null; c.v.clearProps(); SRig = []; SProp = null;
	const s = sickList().find((x) => x.id === SK.sel) ?? sickList()[0]; SK.sel = s.id; c.setLayers(s.layers); if (s.layers.includes("9")) c.v.setOpacity("9", 0.35);
	const os = findAll(objects(), s.bases);
	if (s.scale.some((x) => x !== 1) || s.color) for (const o of os) { const m = c.v.rig([o]); if (m) { const top = s.pivot === "top" ? ext(o, 1, true) : null; SRig.push({ m, c: new THREE.Vector3(o.c[0], top ? top[1] : o.c[1], o.c[2]), col: (m.material as THREE.MeshStandardMaterial).color.clone() }); } }
	if (os.length) c.v.focus(os);
	const target = SK.sick ? 1 : 0; const from = SK.k; const t0 = performance.now();
	c.v.onFrame = (t) => {
		const e = Math.min(1, (t - t0) / 900); SK.k = from + (target - from) * (1 - Math.pow(1 - e, 3));
		for (const r of SRig) { Atlas3D.pivotScale(r.m, r.c, new THREE.Vector3(1 + (s.scale[0] - 1) * SK.k, 1 + (s.scale[1] - 1) * SK.k, 1 + (s.scale[2] - 1) * SK.k)); if (s.color) (r.m.material as THREE.MeshStandardMaterial).color.copy(r.col).lerp(new THREE.Color(s.color), SK.k * 0.75); }
		if (SProp) SProp.visible = SK.k > 0.5;
		if (e >= 1) c.v.onFrame = null;
	};
	if (s.prop) { SProp = s.prop(c); if (SProp) { SProp.visible = SK.sick; c.v.addProp(SProp); } }
}
const ORGAN: Mode = {
	id: "a:organ", cat: "animasi", icon: "🩺", label: "Organ normal ⇄ sakit", desc: "Bandingkan organ normal dengan kondisi sakit yang sering ditemui (kardiomegali, hepatomegali, splenomegali, apendisitis, batu, struma, BPH, hernia) lengkap dengan gambar rontgen/CT asli.",
	enter(c) { SK.k = SK.sick ? 1 : 0; sickSetup(c); },
	exit(c) { c.v.onFrame = null; c.v.clearProps(); SRig = []; },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🩺 Organ normal ⇄ sakit" });
		const ch = el.createDiv("mp-x3-chips");
		for (const s of sickList()) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (SK.sel === s.id ? " is-on" : ""), text: s.name }); b.onclick = () => { SK.sel = s.id; SK.sick = false; SK.k = 0; sickSetup(c); c.redraw(); }; }
		const s = sickList().find((x) => x.id === SK.sel) ?? sickList()[0];
		const seg = el.createDiv("mp-x3-tabs");
		for (const [v, l] of [[false, "✅ Normal"], [true, "⚠️ Sakit"]] as [boolean, string][]) { const b = seg.createEl("button", { cls: "mp-x3-tab" + (SK.sick === v ? " is-on" : ""), text: l }); b.onclick = () => { SK.sick = v; sickSetup(c); c.redraw(); }; }
		const card = el.createDiv("mp-x3-card"); card.createEl("h3", { cls: "mp-x3-name", text: s.name }); card.createDiv({ cls: "mp-x3-desc", text: s.info });
		if (s.img?.length) imgThumbs(card, s.img);
		card.createDiv({ cls: "mp-small mp-muted", text: "Model 3D diperbesar secara skematik untuk perbandingan; ukuran sebenarnya bervariasi." });
	},
};

// ================================================================ 5. EMBRIOLOGI
interface EStage { t: string; d: string; svg: string }
interface ETopic { id: string; name: string; stages: EStage[]; anom: string; show?: string[] }
const svg = (body: string) => `<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const EMB: ETopic[] = [
	{ id: "jantung", name: "Jantung", show: ["Right atrium", "Left atrium", "Right ventricle", "Left ventricle"], anom: "VSD (paling sering), ASD sekundum, PDA (terutama prematur & rubela kongenital), tetralogi Fallot (VSD + overriding aorta + stenosis pulmonal + hipertrofi RV), transposisi arteri besar.", stages: [
		{ t: "Minggu 3: tabung jantung", d: "Dua tabung endokardial menyatu menjadi tabung jantung primitif yang mulai berdenyut ±hari 22.", svg: svg(`<rect x="105" y="20" width="30" height="120" rx="15" fill="#ef4444"/><text x="150" y="85" font-size="11" fill="currentColor">tabung jantung</text>`) },
		{ t: "Minggu 4: looping", d: "Tabung memanjang dan melipat ke kanan (dextro-looping) sehingga ventrikel primitif berada di depan-kanan dan atrium di belakang-atas.", svg: svg(`<path d="M120 20 C60 50 180 90 120 140" stroke="#ef4444" stroke-width="26" fill="none" stroke-linecap="round"/><text x="160" y="40" font-size="11" fill="currentColor">looping ke kanan</text>`) },
		{ t: "Minggu 4–7: septasi", d: "Septum primum dan sekundum membagi atrium (menyisakan foramen ovale), septum interventrikular tumbuh dari bawah, septum aortikopulmonal spiral membagi trunkus arteriosus.", svg: svg(`<rect x="60" y="20" width="120" height="120" rx="30" fill="#fca5a5"/><line x1="120" y1="20" x2="120" y2="140" stroke="#7f1d1d" stroke-width="5" stroke-dasharray="8 6"/><line x1="60" y1="80" x2="180" y2="80" stroke="#7f1d1d" stroke-width="3"/><text x="66" y="54" font-size="10">RA</text><text x="150" y="54" font-size="10">LA</text><text x="66" y="116" font-size="10">RV</text><text x="150" y="116" font-size="10">LV</text>`) },
		{ t: "Saat lahir", d: "Napas pertama menurunkan resistensi paru → foramen ovale menutup (fossa ovalis), duktus arteriosus menutup dalam 1–3 hari (lig. arteriosum).", svg: svg(`<circle cx="120" cy="80" r="55" fill="#ef4444"/><circle cx="105" cy="70" r="7" fill="#fde68a"/><text x="60" y="150" font-size="10" fill="currentColor">foramen ovale & duktus menutup</text>`) },
	] },
	{ id: "lipatan", name: "Lipatan tubuh & dinding perut", anom: "Omfalokel (usus terbungkus selaput di pangkal tali pusat, sering dengan kelainan lain), gastroskisis (usus tanpa selaput di kanan tali pusat), hernia umbilikalis, divertikulum Meckel (sisa duktus vitelinus — aturan 2).", stages: [
		{ t: "Minggu 3: cakram trilaminer", d: "Embrio berupa cakram datar tiga lapis: ektoderm, mesoderm, endoderm.", svg: svg(`<rect x="40" y="60" width="160" height="12" fill="#60a5fa"/><rect x="40" y="72" width="160" height="12" fill="#f87171"/><rect x="40" y="84" width="160" height="12" fill="#facc15"/>`) },
		{ t: "Minggu 4: pelipatan", d: "Cakram melipat ke arah kranio-kaudal dan lateral sehingga endoderm membentuk tabung usus dan dinding perut menutup di umbilikus.", svg: svg(`<path d="M50 110 Q120 20 190 110" stroke="#60a5fa" stroke-width="12" fill="none"/><path d="M70 110 Q120 50 170 110" stroke="#facc15" stroke-width="10" fill="none"/>`) },
		{ t: "Minggu 6–10: herniasi fisiologis", d: "Usus tengah tumbuh cepat dan sementara keluar ke tali pusat, berotasi 270° berlawanan arah jarum jam, lalu kembali ke rongga perut pada minggu 10.", svg: svg(`<ellipse cx="120" cy="90" rx="60" ry="45" fill="#fde68a"/><circle cx="120" cy="35" r="18" fill="#fbbf24"/><text x="145" y="30" font-size="10">usus di tali pusat</text>`) },
	] },
	{ id: "wajah", name: "Wajah & langit-langit", anom: "Labioskizis (kegagalan fusi prosesus maksila dengan prosesus nasal medial), palatoskizis (kegagalan fusi lempeng palatina), sering bersamaan; faktor risiko merokok, asam folat kurang, obat antiepilepsi.", stages: [
		{ t: "Minggu 4–5: lima tonjolan", d: "Prosesus frontonasal, sepasang prosesus maksila, dan sepasang prosesus mandibula mengelilingi stomodeum.", svg: svg(`<circle cx="120" cy="45" r="28" fill="#fca5a5"/><circle cx="70" cy="90" r="20" fill="#fdba74"/><circle cx="170" cy="90" r="20" fill="#fdba74"/><ellipse cx="120" cy="130" rx="55" ry="14" fill="#fcd34d"/>`) },
		{ t: "Minggu 6–7: bibir atas", d: "Prosesus nasal medial menyatu dengan prosesus maksila membentuk bibir atas dan palatum primer.", svg: svg(`<path d="M60 90 Q120 120 180 90" stroke="#f87171" stroke-width="16" fill="none"/>`) },
		{ t: "Minggu 7–12: palatum sekunder", d: "Lempeng palatina tumbuh ke medial dan menyatu di garis tengah (dari depan ke belakang) serta dengan septum nasi.", svg: svg(`<path d="M50 60 L115 100" stroke="#fb923c" stroke-width="16"/><path d="M190 60 L125 100" stroke="#fb923c" stroke-width="16"/>`) },
	] },
	{ id: "saraf", name: "Tabung saraf", show: ["Medulla oblongata"], anom: "Spina bifida (okulta, meningokel, mielomeningokel), anensefali; pencegahan asam folat 400 µg/hari minimal 1 bulan sebelum hamil (4 mg bila riwayat). Skrining AFP serum ibu dan USG.", stages: [
		{ t: "Minggu 3: lempeng saraf", d: "Notokorda menginduksi ektoderm di atasnya menebal menjadi lempeng saraf.", svg: svg(`<rect x="60" y="70" width="120" height="16" rx="8" fill="#a78bfa"/>`) },
		{ t: "Minggu 3–4: lipatan saraf", d: "Tepi lempeng terangkat membentuk lipatan dengan alur di tengah; sel krista neuralis muncul di puncaknya.", svg: svg(`<path d="M60 70 Q120 120 180 70" stroke="#a78bfa" stroke-width="16" fill="none"/>`) },
		{ t: "Hari 25–28: tabung tertutup", d: "Lipatan menyatu menjadi tabung saraf; neuroporus kranial menutup ±hari 25 dan kaudal ±hari 28 — sebelum banyak ibu tahu dirinya hamil.", svg: svg(`<circle cx="120" cy="80" r="30" fill="none" stroke="#7c3aed" stroke-width="14"/>`) },
	] },
	{ id: "genital", name: "Genitalia eksterna", show: ["Glans penis", "Urethra"], anom: "Hipospadia (meatus di ventral karena lipatan uretra tidak menyatu sempurna), epispadia, kriptorkismus, genitalia ambigu (CAH pada bayi perempuan).", stages: [
		{ t: "Minggu 4–7: tahap indiferen", d: "Tuberkulum genital, lipatan uretra, dan tonjolan labioskrotal terbentuk sama pada kedua jenis kelamin.", svg: svg(`<circle cx="120" cy="50" r="16" fill="#f9a8d4"/><rect x="108" y="66" width="24" height="50" rx="12" fill="#f472b6"/>`) },
		{ t: "Minggu 9–12: diferensiasi", d: "Dihidrotestosteron: tuberkulum → penis, lipatan uretra menyatu → uretra spongiosa, tonjolan → skrotum. Tanpa DHT: klitoris, labia minora, labia mayora.", svg: svg(`<rect x="105" y="30" width="30" height="80" rx="15" fill="#f472b6"/><ellipse cx="120" cy="125" rx="40" ry="18" fill="#fbcfe8"/>`) },
	] },
];
const EM = { sel: "jantung", st: 0, auto: 0 };
const EMBRIO: Mode = {
	id: "a:embrio", cat: "animasi", icon: "🧬", label: "Embriologi singkat", desc: "Animasi bertahap perkembangan jantung, lipatan tubuh, wajah, tabung saraf, dan genitalia, beserta kelainan bawaan yang sering ditemui.",
	exit() { window.clearInterval(EM.auto); EM.auto = 0; },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🧬 Embriologi singkat" });
		const ch = el.createDiv("mp-x3-chips");
		for (const t of EMB) { const b = ch.createEl("button", { cls: "mp-x3-chip" + (EM.sel === t.id ? " is-on" : ""), text: t.name }); b.onclick = () => { EM.sel = t.id; EM.st = 0; c.redraw(); }; }
		const tp = EMB.find((x) => x.id === EM.sel)!; const s = tp.stages[EM.st];
		const card = el.createDiv("mp-x3-card mp-x3-emb");
		const art = card.createDiv("mp-x3-embart"); art.appendChild(document.importNode(new DOMParser().parseFromString(s.svg, "image/svg+xml").documentElement, true));
		card.createEl("h3", { cls: "mp-x3-name", text: s.t }); card.createDiv({ cls: "mp-x3-desc", text: s.d });
		const dots = card.createDiv("mp-x3-dots"); tp.stages.forEach((_, i) => { const d = dots.createSpan({ cls: "mp-x3-dot" + (i === EM.st ? " is-on" : "") }); d.onclick = () => { EM.st = i; c.redraw(); }; });
		const r = card.createDiv("mp-x3-row");
		const pv = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "◀" }); pv.onclick = () => { EM.st = (EM.st - 1 + tp.stages.length) % tp.stages.length; c.redraw(); };
		const pl = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: EM.auto ? "⏸" : "▶ Putar" }); pl.onclick = () => { if (EM.auto) { window.clearInterval(EM.auto); EM.auto = 0; } else EM.auto = window.setInterval(() => { EM.st = (EM.st + 1) % tp.stages.length; c.redraw(); }, 3500); c.redraw(); };
		const nx = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "▶" }); nx.onclick = () => { EM.st = (EM.st + 1) % tp.stages.length; c.redraw(); };
		const k = el.createDiv("mp-x3-klinis"); k.createDiv({ cls: "mp-x3-kh", text: "🩺 Kelainan bawaan terkait" }); k.createDiv({ text: tp.anom });
		if (tp.show) { const b = el.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Lihat struktur dewasanya di model 3D" }); b.onclick = () => { const os = findAll(objects(), tp.show!); if (os.length) { c.setLayers([...new Set([...c.layers(), ...os.map((o) => o.sys)])]); c.v.setGlow(os); c.v.focus(os); } }; }
		el.createDiv({ cls: "mp-small mp-muted", text: "Ilustrasi tahap disederhanakan (skematik) untuk memahami urutan perkembangan." });
	},
};

// ================================================================ 6. KEHAMILAN & LEOPOLD
const HM = { ga: 32, pres: "kepala" as "kepala" | "sungsang" | "lintang", back: "kiri" as "kiri" | "kanan", step: 1, masuk: false };
let HG: THREE.Group | null = null;
function tfuY(ga: number): number {
	const sym = 0.865, umb = 1.017, xi = 1.232;
	if (ga <= 12) return sym; if (ga <= 22) return sym + (umb - sym) * ((ga - 12) / 10); if (ga <= 36) return umb + (xi - 0.02 - umb) * ((ga - 22) / 14); return xi - 0.02 - (ga - 36) * 0.006;
}
function buildPreg(c: Ctx) {
	if (HG) { c.v.clearProps(); HG = null; }
	const g = new THREE.Group(); const top = tfuY(HM.ga); const bot = 0.83; const h = Math.max(0.05, top - bot); const w = Math.min(0.17, 0.04 + h * 0.7); const d = Math.min(0.14, 0.035 + h * 0.55);
	const ut = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0.38, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false }));
	ut.scale.set(w / 2, h / 2, d / 2); ut.position.set(0, bot + h / 2, 0.035 + d * 0.2); g.add(ut);
	if (HM.ga >= 14) {
		const f = new THREE.Group(); const L = h * 0.82; const skin = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.6 });
		const head = new THREE.Mesh(new THREE.SphereGeometry(L * 0.17, 24, 18), skin); const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skin); body.scale.set(L * 0.17, L * 0.3, L * 0.15);
		head.position.set(0, -L * 0.36, 0); body.position.set(0, L * 0.05, 0); f.add(head, body);
		for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(L * 0.045, L * 0.22, 4, 8), skin); leg.position.set(sx * L * 0.08, L * 0.3, L * 0.06); leg.rotation.x = -0.9; f.add(leg); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(L * 0.035, L * 0.16, 4, 8), skin); arm.position.set(sx * L * 0.1, -L * 0.12, L * 0.07); arm.rotation.x = 0.8; f.add(arm); }
		const spine = new THREE.Mesh(new THREE.CapsuleGeometry(L * 0.02, L * 0.45, 4, 8), new THREE.MeshStandardMaterial({ color: 0xa855f7 })); spine.position.set(0, -L * 0.02, -L * 0.13); f.add(spine);
		f.position.copy(ut.position); f.rotation.y = HM.back === "kiri" ? -Math.PI / 2 : Math.PI / 2;
		if (HM.pres === "sungsang") f.rotation.z = Math.PI; if (HM.pres === "lintang") { f.rotation.z = Math.PI / 2; f.scale.setScalar(Math.min(1, w / (L * 0.9))); }
		if (HM.masuk && HM.pres === "kepala") f.position.y -= h * 0.08;
		g.add(f);
	}
	HG = g; c.v.addProp(g);
}
const LEO = [
	{ t: "Leopold I — fundus", d: "Kedua tangan meraba fundus: tentukan TFU dan bagian janin di fundus (bokong: lunak, besar, tidak melenting; kepala: keras, bulat, melenting)." },
	{ t: "Leopold II — sisi", d: "Kedua tangan di sisi kiri-kanan perut: punggung teraba rata dan memanjang seperti papan; sisi lain teraba bagian kecil (ekstremitas). Menentukan letak punggung (puka/puki)." },
	{ t: "Leopold III — bagian bawah", d: "Satu tangan menggenggam bagian terbawah janin di atas simfisis: kepala (keras, bulat) atau bokong; nilai apakah masih bisa digoyangkan." },
	{ t: "Leopold IV — penurunan", d: "Pemeriksa menghadap kaki ibu, kedua tangan menekan ke arah pintu atas panggul: konvergen = belum masuk PAP, divergen = sudah masuk. Perlimaan penurunan kepala (5/5–0/5)." },
];
const HAMIL: Mode = {
	id: "a:hamil", cat: "animasi", icon: "🤰", label: "Kehamilan & Leopold", desc: "Rahim dan janin menurut usia kehamilan, tinggi fundus uteri, letak/presentasi janin, langkah Leopold I–IV, dan taksiran berat janin (Johnson-Toshach).",
	layers: ["9", "1"],
	enter(c) { c.setLayers(["9", "1"]); c.v.setOpacity("9", 0.22); buildPreg(c); c.v.setCam({ t: [0, 1.0, 0.05], p: [0.45, 1.08, 0.75] }); },
	exit(c) { c.v.clearProps(); HG = null; c.v.setOpacity("9", 1); c.v.pins = []; },
	panel(c, el) {
		el.createDiv({ cls: "mp-x3-ph", text: "🤰 Kehamilan & Leopold" });
		const r = el.createDiv("mp-x3-row"); const lb = r.createSpan({ text: `Usia kehamilan: ${HM.ga} minggu` });
		const s = r.createEl("input", { type: "range", cls: "mp-x3-range", attr: { min: "12", max: "40" } }); s.value = String(HM.ga);
		s.oninput = () => { HM.ga = Number(s.value); lb.setText(`Usia kehamilan: ${HM.ga} minggu`); buildPreg(c); draw(); };
		const t1 = el.createDiv("mp-x3-tabs"); for (const p of ["kepala", "sungsang", "lintang"] as const) { const b = t1.createEl("button", { cls: "mp-x3-tab" + (HM.pres === p ? " is-on" : ""), text: p === "kepala" ? "Presentasi kepala" : p === "sungsang" ? "Sungsang" : "Letak lintang" }); b.onclick = () => { HM.pres = p; buildPreg(c); c.redraw(); }; }
		const t2 = el.createDiv("mp-x3-tabs"); for (const p of ["kiri", "kanan"] as const) { const b = t2.createEl("button", { cls: "mp-x3-tab" + (HM.back === p ? " is-on" : ""), text: `Punggung ${p}` }); b.onclick = () => { HM.back = p; buildPreg(c); c.redraw(); }; }
		const ms = el.createEl("label", { cls: "mp-x3-check" }); const cb = ms.createEl("input", { type: "checkbox" }); cb.checked = HM.masuk; ms.appendText(" Kepala sudah masuk PAP"); cb.onchange = () => { HM.masuk = cb.checked; buildPreg(c); draw(); };
		const out = el.createDiv("mp-x3-card");
		const draw = () => {
			out.empty();
			const tfu = HM.ga >= 20 ? HM.ga : null; // McDonald (cm ≈ minggu) 20–36 mgg
			const pos = HM.ga <= 12 ? "setinggi simfisis" : HM.ga <= 16 ? "pertengahan simfisis–pusat" : HM.ga <= 22 ? "setinggi pusat (20–22 mgg)" : HM.ga <= 28 ? "3 jari di atas pusat" : HM.ga <= 32 ? "pertengahan pusat–prosesus xifoideus" : HM.ga <= 36 ? "3 jari di bawah prosesus xifoideus" : "setinggi/sedikit di bawah prosesus xifoideus (turun saat kepala masuk PAP)";
			out.createEl("h3", { cls: "mp-x3-name", text: `TFU ${pos}` });
			if (tfu) { const tbj = (tfu - (HM.masuk ? 11 : 12)) * 155; out.createDiv({ cls: "mp-x3-big", text: `TFU ≈ ${tfu} cm · TBJ ≈ ${tbj.toLocaleString("id-ID")} g` }); out.createDiv({ cls: "mp-small mp-muted", text: "McDonald: TFU (cm) ≈ usia kehamilan (minggu) pada 20–36 minggu (±2 cm). Johnson-Toshach: TBJ = (TFU − 12 bila belum masuk PAP / − 11 bila sudah) × 155 g." }); }
			else out.createDiv({ cls: "mp-small", text: "Sebelum 20 minggu gunakan patokan jari terhadap simfisis dan pusat; konfirmasi usia dengan HPHT/USG." });
		};
		draw();
		el.createDiv({ cls: "mp-x3-ph", text: "🖐️ Pemeriksaan Leopold" });
		const tabs = el.createDiv("mp-x3-tabs"); LEO.forEach((l, i) => { const b = tabs.createEl("button", { cls: "mp-x3-tab" + (HM.step === i + 1 ? " is-on" : ""), text: `L${i + 1}` }); b.onclick = () => { HM.step = i + 1; leoPins(c); c.redraw(); }; });
		const l = LEO[HM.step - 1]; const lc = el.createDiv("mp-x3-card"); lc.createEl("h3", { cls: "mp-x3-name", text: l.t }); lc.createDiv({ cls: "mp-x3-desc", text: l.d });
		imgThumbs(el, ["leopold", "usg-janin"]);
	},
};
function leoPins(c: Ctx) {
	const top = tfuY(HM.ga); const mid = (top + 0.86) / 2; const z = 0.13;
	const P = (p: V3, t: string) => ({ c: skinAt(p, [0, 0, 1]), text: t, color: "#db2777", big: true });
	c.v.pins = HM.step === 1 ? [P([-0.04, top, z], "✋"), P([0.04, top, z], "✋")] : HM.step === 2 ? [P([-0.11, mid, 0.05], "✋"), P([0.11, mid, 0.05], "✋")] : HM.step === 3 ? [P([0, 0.885, z], "🤏")] : [P([-0.05, 0.875, 0.1], "✋"), P([0.05, 0.875, 0.1], "✋")];
	c.v.requestRender();
}

export function registerAnim3() { for (const m of [JANTUNG, NAPAS, ALIRAN, ORGAN, EMBRIO, HAMIL]) regMode(m); }
