/**
 * MedPro 1.2 — peta kulit 3D: tiap verteks kulit (sistem 9 Z-Anatomy, regio tubuh TA2) diberi
 * (1) segmen tubuh Lund–Browder (depan/belakang, kiri/kanan) dan (2) dermatom (V1–S5).
 * Segmen diambil dari nama regio anatomi; dermatom dihitung skematik dari geometri + landmark tulang
 * (vertebra, iga, klavikula, umbilikus, papila mammae). Peta dermatom ini perkiraan untuk belajar.
 */
import { AObj, objects, systems, sysGeo } from "./anat3d-store";

// ------------------------------------------------------------------ segmen Lund–Browder
export const SEGS = ["", "Kepala depan", "Kepala belakang", "Leher depan", "Leher belakang", "Badan depan", "Badan belakang", "Bokong kiri", "Bokong kanan", "Genitalia/perineum",
	"Lengan atas kiri depan", "Lengan atas kiri belakang", "Lengan atas kanan depan", "Lengan atas kanan belakang",
	"Lengan bawah kiri depan", "Lengan bawah kiri belakang", "Lengan bawah kanan depan", "Lengan bawah kanan belakang",
	"Tangan kiri (telapak)", "Tangan kiri (punggung)", "Tangan kanan (telapak)", "Tangan kanan (punggung)",
	"Paha kiri depan", "Paha kiri belakang", "Paha kanan depan", "Paha kanan belakang",
	"Tungkai bawah kiri depan", "Tungkai bawah kiri belakang", "Tungkai bawah kanan depan", "Tungkai bawah kanan belakang",
	"Kaki kiri (punggung)", "Kaki kiri (telapak)", "Kaki kanan (punggung)", "Kaki kanan (telapak)"];
type Part = "head" | "neck" | "trunk" | "butt" | "gen" | "uarm" | "farm" | "hand" | "thigh" | "leg" | "foot";
const AGE_COL = [0, 1, 5, 10, 15, 99];
/** % luas per SEGMEN (setengah depan/belakang) menurut Lund–Browder untuk kelompok usia. */
export function segPct(seg: number, ageY: number): number {
	const c = AGE_COL.findIndex((a, i) => ageY < (AGE_COL[i + 1] ?? 1e9) && ageY >= a);
	const k = c < 0 ? 5 : c;
	const HEAD = [9.5, 8.5, 6.5, 5.5, 4.5, 3.5][k], THIGH = [2.75, 3.25, 4, 4.25, 4.5, 4.75][k], LEG = [2.5, 2.5, 2.75, 3, 3.25, 3.5][k];
	if (seg <= 0) return 0;
	if (seg <= 2) return HEAD;
	if (seg <= 4) return 1;
	if (seg <= 6) return 13;
	if (seg <= 8) return 2.5;
	if (seg === 9) return 1;
	if (seg <= 13) return 2;
	if (seg <= 17) return 1.5;
	if (seg <= 21) return 1.25;
	if (seg <= 25) return THIGH;
	if (seg <= 29) return LEG;
	return 1.75;
}
/** Rule of nines dewasa per segmen (setengah depan/belakang). */
export function segNines(seg: number): number {
	if (seg <= 0) return 0;
	if (seg <= 2) return 4.5;      // kepala 9% (termasuk leher)
	if (seg <= 4) return 0;
	if (seg <= 6) return 18;       // badan depan 18, belakang 18 (termasuk bokong)
	if (seg <= 8) return 0;
	if (seg === 9) return 1;
	if (seg <= 21) return [10, 11, 12, 13].includes(seg) ? 1.75 : [14, 15, 16, 17].includes(seg) ? 1.5 : 1.25; // lengan 9% total
	if (seg <= 25) return 4.5;     // paha 9 (18% tungkai)
	if (seg <= 29) return 3;
	return 1.5;
}

const R: [RegExp, Part, "a" | "p" | "g"][] = [
	[/^(Frontal region|Buccal region|Infra-orbital region|Mental region|Mentolabial sulcus|Nasal region|Nasolabial sulcus|Oral region|Orbital region|Philtrum|Tubercle of upper lip|Zygomatic region|Angle of mouth|Labial commissure|Eyebrow|Eyelashes|Hairs of eyebrow|Parotideomasseteric region)$/, "head", "a"],
	[/^(Occipital region|Mastoid region|Posterior auricular groove)$/, "head", "p"],
	[/^(Parietal region|Temporal region|Hairs of head|Auricular region|Antihelix|Antitragus|Apex of auricle|Auricular tubercle|Cavity of concha|Concha of auricle|Crura of antihelix|Cymba conchae|Eminentia.*|Fossa antihelica|Helix|Intertragic incisure|Lobule of auricle|Scapha|Tragus|Triangular fossa|Anterior notch of auricle)$/, "head", "g"],
	[/^(Carotid triangle|Muscular triangle|Submandibular triangle|Submental triangle|Sternocleidomastoid region|Greater supraclavicular fossa|Lesser supraclavicular fossa)$/, "neck", "a"],
	[/^Posterior region of neck$/, "neck", "p"], [/^Lateral region of neck$/, "neck", "g"],
	[/^(Deltopectoral triangle|Infraclavicular fossa|Pectoral region|Presternal region|Mammary region|Inframammary region|Epigastric region|Hypochondriac region|Umbilical region|Umbilicus|Lateral region of abdomen|Inguinal region|Hypogastric region|Pubic hairs)$/, "trunk", "a"],
	[/^(Vertebral region|Scapular region|Infrascapular region|Interscapular region|Lumbar region|Sacral region|Triangle of auscultation)$/, "trunk", "p"],
	[/^(Lateral region of thorax|Axillary region)$/, "trunk", "g"],
	[/^(Gluteal region|Gluteal fold|Hip region)$/, "butt", "p"], [/^(Urogenital region|Anal region)$/, "gen", "a"],
	[/^(Anterior region of arm|Medial bicipital groove|Lateral bicipital groove)$/, "uarm", "a"], [/^Posterior region of arm$/, "uarm", "p"], [/^Deltoid region$/, "uarm", "g"],
	[/^(Anterior region of elbow|Cubital fossa|Anterior region of forearm|Anterior region of wrist)$/, "farm", "a"], [/^(Posterior region of elbow|Posterior region of forearm|Posterior region of wrist|Radial foveola)$/, "farm", "p"], [/^(Lateral border of forearm|Medial border of forearm)$/, "farm", "g"],
	[/^(Palm|Palmar surfaces of digits of hand)$/, "hand", "a"], [/^(Dorsum of hand|Dorsal surfaces of digits of hand|Nail plate|Perionyx)$/, "hand", "p"],
	[/^(Anterior region of thigh|Femoral triangle|Anterior region of knee)$/, "thigh", "a"], [/^(Posterior region of thigh|Posterior region of knee|Popliteal fossa)$/, "thigh", "p"],
	[/^(Anterior region of leg|Anterior region of ankle)$/, "leg", "a"], [/^(Posterior region of leg|Lateral retromalleolar region|Medial retromalleolar region)$/, "leg", "p"], [/^(Lateral malleolus|Medial malleolus)$/, "leg", "g"],
	[/^(Dorsum of foot|Dorsal surfaces of digits of foot|Nail plate \(foot\)|Perionyx \(foot\)|Lateral border of foot|Medial border of foot)$/, "foot", "a"],
	[/^(Sole|Heel region|Metatarsal region|Hallucial eminence|Lateral part of longitudinal arch of foot|Medial part of longitudinal arch of foot|Distal transverse arch of foot|Proximal transverse arch of foot|Plantar surfaces of digits of foot)$/, "foot", "p"],
];
function segOf(part: Part, side: "l" | "r" | "", front: boolean): number {
	const L = side !== "r"; // tanpa sisi → anggap kiri (jarang untuk ekstremitas)
	switch (part) {
		case "head": return front ? 1 : 2;
		case "neck": return front ? 3 : 4;
		case "trunk": return front ? 5 : 6;
		case "butt": return L ? 7 : 8;
		case "gen": return 9;
		case "uarm": return (L ? 10 : 12) + (front ? 0 : 1);
		case "farm": return (L ? 14 : 16) + (front ? 0 : 1);
		case "hand": return (L ? 18 : 20) + (front ? 0 : 1);
		case "thigh": return (L ? 22 : 24) + (front ? 0 : 1);
		case "leg": return (L ? 26 : 28) + (front ? 0 : 1);
		case "foot": return (L ? 30 : 32) + (front ? 0 : 1);
	}
}

// ------------------------------------------------------------------ dermatom
export const DERMS = ["", "V1", "V2", "V3", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12", "L1", "L2", "L3", "L4", "L5", "S1", "S2", "S3", "S4", "S5"];
const DI = (s: string) => DERMS.indexOf(s);
/** Warna dermatom (RGB 0..1) — berselang terang/gelap agar batas terlihat. */
const DPAL: [number, number, number][] = [[0.90, 0.10, 0.29], [0.24, 0.71, 0.29], [1.0, 0.88, 0.10], [0.26, 0.39, 0.85], [0.96, 0.51, 0.19], [0.57, 0.12, 0.71], [0.27, 0.94, 0.94], [0.94, 0.20, 0.90], [0.74, 0.96, 0.05], [0.0, 0.50, 0.50], [0.60, 0.39, 0.14], [0.98, 0.75, 0.75]];
/** Warna dermatom (RGB 0..1): palet kategorik berselang agar dermatom bersebelahan selalu kontras. */
export function dermColor(d: number): [number, number, number] { return d > 0 ? DPAL[(d - 1) % DPAL.length] : [0.8, 0.8, 0.8]; }

export interface SkinMap { seg: Uint8Array; derm: Uint8Array; nv: number; key: string; objSeg: Map<number, number>; /** 5.8: wilayah saraf kutaneus perifer (indeks CUTS) */ cut: Uint8Array }

// ------------------------------------------------------------------ 5.8: saraf kutaneus perifer
/** Wilayah persarafan kulit oleh saraf tepi (bukan segmen akar/dermatom). `nerve` = objek saraf di model. */
export const CUTS: { id: string; n: string; nerve: RegExp | null; root: string; col: [number, number, number] }[] = [
	{ id: "", n: "", nerve: null, root: "", col: [0.8, 0.8, 0.8] },
	{ id: "V1", n: "N. oftalmikus (V1)", nerve: /^Ophthalmic nerve$/, root: "N. trigeminus", col: [0.93, 0.27, 0.27] },
	{ id: "V2", n: "N. maksilaris (V2)", nerve: /^Maxillary nerve$/, root: "N. trigeminus", col: [0.13, 0.77, 0.37] },
	{ id: "V3", n: "N. mandibularis (V3)", nerve: /division of mandibular nerve|^Mental nerve$|^Buccal nerve$|^Inferior alveolar nerve$/, root: "N. trigeminus", col: [0.23, 0.51, 0.96] },
	{ id: "GON", n: "N. oksipitalis mayor", nerve: null, root: "C2 (ramus dorsalis)", col: [0.66, 0.33, 0.97] },
	{ id: "LON", n: "N. oksipitalis minor", nerve: null, root: "C2 (pleksus servikalis)", col: [0.85, 0.65, 0.95] },
	{ id: "GAN", n: "N. aurikularis magnus", nerve: null, root: "C2–C3", col: [0.96, 0.62, 0.04] },
	{ id: "TCN", n: "N. transversus koli", nerve: null, root: "C2–C3", col: [0.08, 0.72, 0.65] },
	{ id: "SCL", n: "Nn. supraklavikularis", nerve: null, root: "C3–C4", col: [0.22, 0.74, 0.97] },
	{ id: "ICN", n: "Nn. interkostales (cabang kutaneus)", nerve: /^Intercostal nerves$/, root: "T2–T11", col: [0.98, 0.8, 0.08] },
	{ id: "IHG", n: "N. iliohipogastrikus", nerve: /^Iliohypogastric nerve$/, root: "L1", col: [0.92, 0.35, 0.05] },
	{ id: "IIG", n: "N. ilioinguinalis & genitofemoralis", nerve: /^(Ilio-inguinal nerve|Genitofemoral nerve)$/, root: "L1–L2", col: [0.86, 0.15, 0.47] },
	{ id: "DOR", n: "Rami dorsalis nn. spinales", nerve: null, root: "segmental", col: [0.55, 0.6, 0.66] },
	{ id: "CLU", n: "Nn. klunium", nerve: null, root: "L1–L3, S1–S3", col: [0.6, 0.45, 0.3] },
	{ id: "PUD", n: "N. pudendus", nerve: /^Pudendal nerve$/, root: "S2–S4", col: [0.75, 0.15, 0.75] },
	{ id: "AXI", n: "N. aksilaris (kutaneus brakii lateralis superior)", nerve: /^(Axillary nerve|Superior lateral brachial cutaneous nerve)$/, root: "C5–C6", col: [0.98, 0.45, 0.09] },
	{ id: "RBR", n: "N. radialis (kutaneus brakii posterior & lateralis inferior)", nerve: /^(Radial nerve|Inferior lateral brachial cutaneous nerve)$/, root: "C5–C8", col: [0.55, 0.36, 0.96] },
	{ id: "MBC", n: "N. kutaneus brakii medialis & interkostobrakialis", nerve: /^Medial brachial cutaneous nerve$/, root: "C8–T2", col: [0.08, 0.72, 0.65] },
	{ id: "LAC", n: "N. kutaneus antebrakii lateralis (muskulokutaneus)", nerve: /^(Lateral antebrachial cutaneous nerve|Musculocutaneous nerve)$/, root: "C5–C6", col: [0.98, 0.8, 0.08] },
	{ id: "MAC", n: "N. kutaneus antebrakii medialis", nerve: /^(Medial antebrachial cutaneous nerve|(Anterior|Posterior) branch of medial antebrachial cutaneous nerve)$/, root: "C8–T1", col: [0.13, 0.83, 0.93] },
	{ id: "PAC", n: "N. kutaneus antebrakii posterior (radialis)", nerve: /^Posterior antebrachial cutaneous nerve$/, root: "C5–C8", col: [0.75, 0.52, 0.99] },
	{ id: "MED", n: "N. medianus", nerve: /^Median nerve$/, root: "C6–T1", col: [0.94, 0.27, 0.27] },
	{ id: "ULN", n: "N. ulnaris", nerve: /^Ulnar nerve$/, root: "C8–T1", col: [0.23, 0.51, 0.96] },
	{ id: "SRN", n: "N. radialis (cabang superfisial)", nerve: /^Radial nerve$/, root: "C6–C8", col: [0.93, 0.29, 0.6] },
	{ id: "LFC", n: "N. kutaneus femoris lateralis", nerve: /^Lateral femoral cutaneous nerve$/, root: "L2–L3", col: [0.52, 0.8, 0.09] },
	{ id: "FEM", n: "N. femoralis (cabang kutaneus anterior)", nerve: /^(Anterior cutaneous branches of femoral nerve|Femoral nerve)$/, root: "L2–L4", col: [0.13, 0.77, 0.37] },
	{ id: "OBT", n: "N. obturatorius", nerve: /^Obturator nerve$/, root: "L2–L4", col: [0.63, 0.58, 0.18] },
	{ id: "PFC", n: "N. kutaneus femoris posterior", nerve: /^Posterior femoral cutaneous nerve$/, root: "S1–S3", col: [0.6, 0.45, 0.3] },
	{ id: "SAP", n: "N. safenus (cabang n. femoralis)", nerve: /^(Saphenous nerve|Medial crural cutaneous branches of saphenous nerve|Infrapatellar branch of saphenous nerve)$/, root: "L3–L4", col: [0.22, 0.74, 0.97] },
	{ id: "LSC", n: "N. kutaneus surae lateralis (peroneus komunis)", nerve: /^Common fibular nerve$/, root: "L4–S2", col: [0.96, 0.62, 0.04] },
	{ id: "SPN", n: "N. peroneus superfisialis", nerve: /^(Superficial fibular nerve|Medial dorsal cutaneous nerve of foot|Intermediate dorsal cutaneous nerve of foot|Dorsal digital branches of superficial fibular nerve)$/, root: "L4–S1", col: [0.86, 0.15, 0.47] },
	{ id: "DPN", n: "N. peroneus profundus", nerve: /^(Deep fibular nerve|Dorsal digital branches of deep fibular nerve)$/, root: "L4–L5", col: [0.93, 0.27, 0.27] },
	{ id: "SUR", n: "N. suralis", nerve: /^(Sural nerve|Medial sural cutaneous nerve)$/, root: "S1–S2", col: [0.23, 0.31, 0.72] },
	{ id: "MPN", n: "N. plantaris medialis (tibialis)", nerve: /^Medial plantar nerve$/, root: "L4–L5", col: [0.98, 0.45, 0.09] },
	{ id: "LPN", n: "N. plantaris lateralis (tibialis)", nerve: /^Lateral plantar nerve$/, root: "S1–S2", col: [0.08, 0.72, 0.65] },
	{ id: "CAL", n: "Rr. kalkaneus (n. tibialis)", nerve: /^Tibial nerve$/, root: "S1–S2", col: [0.55, 0.6, 0.66] },
];
export const CUT_I = (id: string) => CUTS.findIndex((c) => c.id === id);
let CACHE: SkinMap | null = null;

export function skinMap(): SkinMap | null {
	const s9 = systems().find((s) => s.id === "9"); if (!s9) return null;
	const key = s9.nv + ":" + s9.nt;
	if (CACHE && CACHE.key === key) return CACHE;
	const g = sysGeo("9");
	const P = g.pos, nv = s9.nv;
	const seg = new Uint8Array(nv), derm = new Uint8Array(nv), cut = new Uint8Array(nv);
	const O = objects();
	const byBase = (re: RegExp) => O.filter((o) => re.test(o.base));
	const ctr = (os: AObj[]) => { if (!os.length) return null; const c = [0, 0, 0]; for (const o of os) for (let k = 0; k < 3; k++) c[k] += o.c[k] / os.length; return c as [number, number, number]; };
	// landmark
	const vert: Record<string, number> = {};
	for (const o of O) { const m = /^Vertebra ([CTL]\d+)$/.exec(o.base) || (/^Atlas \(C1\)$/.test(o.base) ? [0, "C1"] : /^Axis \(C2\)$/.test(o.base) ? [0, "C2"] : null); if (m) vert[m[1] as string] = o.c[1]; }
	const vz = ctr(byBase(/^Vertebra T6$/))?.[2] ?? -0.05;
	const regC = (name: string) => ctr(s9.objs.filter((o) => o.base === name));
	const yNip = regC("Mammary region")?.[1] ?? 1.28, yUmb = regC("Umbilicus")?.[1] ?? 1.03;
	const dT = (yNip - yUmb) / 6;
	const ear = regC("Auricular region") ?? [0, 1.6, -0.01], eye = regC("Orbital region") ?? [0, 1.64, 0.08], mouth = regC("Oral region") ?? [0, 1.55, 0.09];
	const yClav = ctr(byBase(/^Clavicle$/))?.[1] ?? 1.42;
	// segmen per objek
	const objPart = new Map<number, [Part, "a" | "p" | "g"]>();
	for (const o of s9.objs) { const r = R.find(([re]) => re.test(o.base)); if (r) objPart.set(o.i, [r[1], r[2]]); }
	// pusat per bagian (untuk depan/belakang geometris & sumbu ekstremitas)
	const key2 = (p: Part, side: string) => p + side;
	const acc = new Map<string, { n: number; x: number; z: number; bins: Map<number, [number, number, number]>; minX: number; maxX: number; minZ: number; maxZ: number }>();
	const objOfVert = g.objOfVert;
	for (let v = 0; v < nv; v++) {
		const o = s9.objs[objOfVert[v]]; const pp = objPart.get(o.i); if (!pp) continue;
		const k = key2(pp[0], o.side); let a = acc.get(k); if (!a) { a = { n: 0, x: 0, z: 0, bins: new Map(), minX: 9, maxX: -9, minZ: 9, maxZ: -9 }; acc.set(k, a); }
		const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
		a.n++; a.x += x; a.z += z; a.minX = Math.min(a.minX, Math.abs(x)); a.maxX = Math.max(a.maxX, Math.abs(x)); a.minZ = Math.min(a.minZ, z); a.maxZ = Math.max(a.maxZ, z);
		const b = Math.round(y * 50); const bb = a.bins.get(b) ?? [0, 0, 0]; bb[0] += Math.abs(x); bb[1] += z; bb[2]++; a.bins.set(b, bb);
	}
	const axis = (k: string, y: number): [number, number] => { const a = acc.get(k); if (!a) return [0, 0]; const b = a.bins.get(Math.round(y * 50)) ?? a.bins.get(Math.round(y * 50) + 1) ?? a.bins.get(Math.round(y * 50) - 1); return b ? [b[0] / b[2], b[1] / b[2]] : [a.x / a.n, a.z / a.n]; };
	// rentang tinggi ekstremitas
	const yr = (p: Part, side: string) => { const a = acc.get(key2(p, side)); if (!a) return [0, 1]; const ks = [...a.bins.keys()]; return [Math.min(...ks) / 50, Math.max(...ks) / 50]; };
	const objSeg = new Map<number, number>();
	const tLevel = (y: number) => { // tinggi → indeks T anterior
		const n = Math.round(4 + (yNip - y) / dT); return n;
	};
	const postLevel = (y: number): string => { // tinggi → level vertebra terdekat (posterior)
		let best = "T1", bd = 9; for (const k in vert) { const d = Math.abs(vert[k] - y); if (d < bd) { bd = d; best = k; } } return best;
	};
	for (let v = 0; v < nv; v++) {
		const o = s9.objs[objOfVert[v]]; const pp = objPart.get(o.i); if (!pp) continue;
		const [part, fb] = pp; const side = o.side;
		const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
		const [cx, cz] = axis(key2(part, side), y);
		const front = fb === "a" ? true : fb === "p" ? false : part === "head" ? z > ear[2] : z > cz;
		const sg = segOf(part, side as "l" | "r" | "", front);
		seg[v] = sg; objSeg.set(o.i, sg);
		// ---- dermatom
		const ax = Math.abs(x);
		let d = "";
		const lat = ax - cx, ant = z - cz; const th = Math.atan2(ant, lat) * 180 / Math.PI; // 0 = lateral, 90 = depan, ±180 = medial, -90 = belakang
		switch (part) {
			case "head": {
				const b = o.base;
				if (/Occipital|Mastoid|Posterior auricular/.test(b) || (/Lobule of auricle/.test(b))) d = "C2";
				else if (/Parietal|Hairs of head/.test(b)) d = z > ear[2] + 0.005 ? "V1" : "C2";
				else if (/Frontal|Eyebrow|Hairs of eyebrow/.test(b)) d = "V1";
				else if (/Orbital|Eyelashes/.test(b)) d = y > eye[1] ? "V1" : "V2";
				else if (/Nasal region/.test(b)) d = y > eye[1] - 0.02 && ax < 0.012 ? "V1" : "V2";
				else if (/Infra-orbital|Zygomatic|Philtrum|Tubercle of upper lip|Nasolabial/.test(b)) d = "V2";
				else if (/Mental|Mentolabial|Angle of mouth|Labial commissure/.test(b)) d = "V3";
				else if (/Oral|Buccal/.test(b)) d = y > mouth[1] ? "V2" : "V3";
				else if (/Parotideomasseteric/.test(b)) d = y < mouth[1] - 0.035 && z < mouth[2] - 0.05 ? "C2" : "V3";
				else if (/Temporal/.test(b)) d = "V3";
				else d = z > ear[2] ? "V3" : "C2"; // daun telinga: depan V3 (aurikulotemporal), belakang C2–C3
				break;
			}
			case "neck": d = /supraclavicular/.test(o.base) ? "C4" : o.base === "Posterior region of neck" ? (y > (vert.C4 ?? 1.5) ? "C3" : "C4") : "C3"; break;
			case "trunk": {
				if (front || fb === "g") {
					if (y > yClav - 0.01) d = "C4";
					else { const n = tLevel(y); d = n <= 2 ? (y > yNip + 2.5 * dT ? "C4" : "T2") : n <= 12 ? "T" + n : "L1"; }
					if (fb === "g" && !front) d = "T" + Math.min(12, Math.max(2, +postLevel(y + 0.03).replace(/\D/g, "") || 6));
					if (/Inguinal|Pubic hairs/.test(o.base)) d = "L1";
				} else {
					const L = postLevel(y);
					d = L.startsWith("C") ? (+L.slice(1) >= 7 ? "C8" : "C4") : L.startsWith("T") ? (L === "T1" ? "T1" : L) : L.startsWith("L") ? ("L" + Math.min(3, +L.slice(1))) : "S3";
					if (o.base === "Sacral region") d = y > (vert.L5 ?? 1.0) - 0.06 ? "S2" : "S3";
					if (L === "T1" || L.startsWith("C")) d = ax > 0.12 ? "C4" : d === "C8" ? "T1" : d;
				}
				break;
			}
			case "butt": { const top = acc.get(key2("butt", side)); const [y0, y1] = yr("butt", side); const t = (y - y0) / Math.max(0.01, y1 - y0); d = o.base === "Hip region" ? "L2" : t > 0.6 ? (ax > (top ? top.maxX * 0.6 : 0.1) ? "L2" : "L3") : ax < 0.06 ? "S3" : "S2"; break; }
			case "gen": d = o.base === "Anal region" ? "S5" : z > vz + 0.12 ? "L1" : "S3"; break;
			case "uarm": { const [y0, y1] = yr("uarm", side); const t = (y1 - y) / Math.max(0.01, y1 - y0); d = Math.abs(th) < 95 ? "C5" : t < 0.5 ? "T2" : "T1"; if (o.base === "Deltoid region") d = "C5"; break; }
			case "farm": { const [y0, y1] = yr("farm", side); const t = (y1 - y) / Math.max(0.01, y1 - y0); d = Math.abs(th) < 80 ? "C6" : Math.abs(th) > 110 ? (t < 0.3 ? "T1" : "C8") : th < 0 ? "C7" : "C6"; if (/elbow|Cubital/.test(o.base)) d = Math.abs(th) < 90 ? "C5" : "T1"; if (o.base === "Radial foveola") d = "C6"; break; }
			case "hand": { const a = acc.get(key2("hand", side)); const t = a ? (ax - a.minX) / Math.max(0.005, a.maxX - a.minX) : 0.5; d = t > 0.62 ? "C6" : t > 0.38 ? "C7" : "C8"; break; }
			case "thigh": { const [y0, y1] = yr("thigh", side); const t = (y1 - y) / Math.max(0.01, y1 - y0); if (front) d = o.base === "Femoral triangle" ? "L1" : /knee/.test(o.base) ? (th > 90 ? "L3" : "L4") : t < 0.25 ? "L1" : t < 0.6 ? "L2" : "L3"; else d = Math.abs(th) < 60 ? "S1" : "S2"; if (!front && Math.abs(th) < 60 && t < 0.3) d = "L2"; break; }
			case "leg": { if (front) d = th > 95 || o.base === "Medial malleolus" ? "L4" : "L5"; else d = o.base === "Medial retromalleolar region" ? "L4" : o.base === "Lateral retromalleolar region" || o.base === "Lateral malleolus" ? "S1" : Math.abs(th) < 90 ? "S1" : (y > (yr("leg", side)[1] - 0.12) ? "S2" : "L4"); if (o.base === "Lateral malleolus") d = "S1"; break; }
			case "foot": { const a = acc.get(key2("foot", side)); const t = a ? (ax - a.minX) / Math.max(0.005, a.maxX - a.minX) : 0.5; if (/Heel|Lateral border|Lateral part/.test(o.base)) d = "S1"; else if (/Medial border|Medial part|Hallucial/.test(o.base)) d = front ? "L4" : "L5"; else if (front) d = t > 0.75 ? "S1" : t < 0.15 ? "L4" : "L5"; else d = t > 0.5 ? "S1" : "L5"; break; }
		}
		derm[v] = Math.max(0, DI(d));
		// ---- 5.8: saraf kutaneus perifer
		{
			const b = o.base; let cn = "";
			const tl = (p: Part) => { const [y0, y1] = yr(p, side); return (y1 - y) / Math.max(0.01, y1 - y0); };
			switch (part) {
				case "head": cn = d === "V1" || d === "V2" || d === "V3" ? d : /Mastoid|Posterior auricular/.test(b) ? "LON" : /Lobule of auricle|Parotideomasseteric/.test(b) ? "GAN" : (z < ear[2] && y < ear[1]) ? "GAN" : z < ear[2] - 0.03 ? "GON" : "LON"; break;
				case "neck": cn = /supraclavicular/.test(b) ? "SCL" : b === "Posterior region of neck" ? "DOR" : b === "Lateral region of neck" ? (y > (vert.C3 ?? 1.5) ? "GAN" : "SCL") : /Sternocleidomastoid/.test(b) && y > (vert.C3 ?? 1.5) ? "GAN" : "TCN"; break;
				case "trunk": {
					if (front || fb === "g") {
						if (b === "Axillary region") cn = "MBC";
						else if (y > yClav - 0.05 && fb !== "g") cn = "SCL";
						else if (/Inguinal|Pubic hairs/.test(b)) cn = "IIG";
						else if (b === "Hypogastric region" && y < yUmb - 0.06) cn = "IHG";
						else cn = "ICN";
					} else cn = ax < 0.075 ? "DOR" : y > (vert.T2 ?? 1.38) ? "DOR" : "ICN";
					if (o.base === "Sacral region" || o.base === "Lumbar region") cn = ax < 0.075 ? "DOR" : "CLU";
					break;
				}
				case "butt": cn = "CLU"; break;
				case "gen": cn = o.base === "Anal region" || z < vz + 0.12 ? "PUD" : "IIG"; break;
				case "uarm": { const t = tl("uarm"); cn = b === "Deltoid region" ? "AXI" : th > -50 && th < 90 ? (t < 0.55 ? "AXI" : "RBR") : th <= -50 && th > -140 ? "RBR" : "MBC"; break; }
				case "farm": cn = th > -30 && th < 95 ? "LAC" : th <= -30 && th > -150 ? "PAC" : "MAC"; break;
				case "hand": {
					const a = acc.get(key2("hand", side)); const t = a ? (ax - a.minX) / Math.max(0.005, a.maxX - a.minX) : 0.5;
					const [y0, y1] = yr("hand", side); const tip = (y - y0) / Math.max(0.01, y1 - y0) < 0.24 && t < 0.85;
					if (/^(Palm|Palmar surfaces of digits of hand)$/.test(b)) cn = t > 0.42 ? "MED" : "ULN";
					else if (/^(Nail plate|Perionyx)$/.test(b)) cn = t > 0.42 ? "MED" : "ULN";
					else cn = t <= 0.42 ? "ULN" : tip ? "MED" : "SRN";
					break;
				}
				case "thigh": {
					const t = tl("thigh");
					if (!front) cn = "PFC";
					else if (b === "Femoral triangle" && t < 0.15) cn = "IIG";
					else if (b === "Anterior region of knee") cn = th > 100 ? "SAP" : "FEM";
					else cn = th < 30 && th > -80 ? "LFC" : th >= 30 && th <= 120 ? "FEM" : t < 0.6 ? "OBT" : "FEM";
					break;
				}
				case "leg": {
					const t = tl("leg");
					if (/Medial malleolus|Medial retromalleolar/.test(b) || Math.abs(th) > 105) cn = "SAP";
					else if (/Lateral malleolus|Lateral retromalleolar/.test(b)) cn = "SUR";
					else if (front || th > -30) cn = t < 0.35 && th < 60 ? "LSC" : "SPN";
					else cn = t < 0.3 ? "PFC" : "SUR";
					break;
				}
				case "foot": {
					const a = acc.get(key2("foot", side)); const t = a ? (ax - a.minX) / Math.max(0.005, a.maxX - a.minX) : 0.5;
					const zf = a ? (z - a.minZ) / Math.max(0.01, a.maxZ - a.minZ) : 0.5;
					if (/Heel/.test(b)) cn = "CAL";
					else if (/^(Sole|Metatarsal region|Hallucial eminence|Distal transverse arch of foot|Proximal transverse arch of foot|Plantar surfaces of digits of foot)$/.test(b)) cn = (/Plantar surfaces/.test(b) ? t < 0.62 : t < 0.55) ? "MPN" : "LPN";
					else if (/Lateral border|Lateral part/.test(b)) cn = "SUR";
					else if (/Medial border|Medial part/.test(b)) cn = zf < 0.6 ? "SAP" : "SPN";
					else cn = t > 0.08 && t < 0.34 && zf > 0.68 ? "DPN" : t > 0.82 ? "SUR" : "SPN";
					break;
				}
			}
			cut[v] = Math.max(0, CUT_I(cn));
		}
	}
	CACHE = { seg, derm, nv, key, objSeg, cut };
	return CACHE;
}

// ------------------------------------------------------------------ nyeri alih
export interface Referred { id: string; organ: string; derm: string[]; side: "l" | "r" | "b"; view?: "a" | "p"; organObj?: RegExp; note: string; dz?: string }
export const REFERRED: Referred[] = [
	{ id: "jantung", organ: "Jantung (angina / infark)", derm: ["T1", "T2", "T3", "T4", "C8"], side: "l", view: "a", organObj: /^(Heart|Left ventricle|Right ventricle|Wall of heart|Myocardium)/, note: "Nyeri dada substernal menjalar ke lengan kiri sisi medial (T1–T2, C8), leher, dan rahang. Bisa juga ke lengan kanan/epigastrium (terutama wanita, lansia, DM).", dz: "sindrom koroner akut" },
	{ id: "empedu", organ: "Kandung empedu (kolesistitis)", derm: ["T7", "T8", "T9", "C4"], side: "r", organObj: /^Gallbladder/, note: "Nyeri kuadran kanan atas/epigastrium, menjalar ke ujung skapula kanan (T7–T9 posterior) dan bahu kanan (C3–C5, iritasi diafragma)." },
	{ id: "diafragma", organ: "Diafragma (iritasi subfrenik)", derm: ["C3", "C4", "C5"], side: "b", note: "Iritasi diafragma (darah, pus, udara) dirasakan di ujung bahu sisi yang sama — saraf frenikus C3–C5." },
	{ id: "limpa", organ: "Limpa (ruptur) — tanda Kehr", derm: ["C4"], side: "l", organObj: /^Spleen/, note: "Nyeri bahu kiri akibat darah di bawah diafragma kiri (tanda Kehr), sering pada trauma limpa." },
	{ id: "lambung", organ: "Lambung & duodenum", derm: ["T6", "T7", "T8", "T9"], side: "b", view: "a", organObj: /^(Stomach|Duodenum)/, note: "Nyeri epigastrium (T6–T9). Ulkus duodenum posterior/penetrasi menjalar ke punggung." },
	{ id: "pankreas", organ: "Pankreas (pankreatitis)", derm: ["T6", "T7", "T8", "T9", "T10", "T11", "T12", "L1"], side: "b", organObj: /^Pancreas/, note: "Nyeri epigastrium menembus ke punggung (T10–L1), berkurang saat membungkuk." },
	{ id: "usus", organ: "Usus halus", derm: ["T9", "T10", "T11"], side: "b", view: "a", note: "Nyeri viseral periumbilikal (T9–T11)." },
	{ id: "apendiks", organ: "Apendiks (fase awal)", derm: ["T10"], side: "b", view: "a", organObj: /^(Vermiform appendix|Appendix)/, note: "Awal: nyeri periumbilikal (T10). Setelah peritoneum parietal teriritasi: pindah ke titik McBurney kanan bawah." },
	{ id: "kolon", organ: "Kolon & rektum", derm: ["T11", "T12", "L1"], side: "b", view: "a", note: "Nyeri hipogastrium (T11–L1); rektum ke sakral/perineum (S2–S4)." },
	{ id: "ginjal", organ: "Ginjal & ureter (kolik)", derm: ["T10", "T11", "T12", "L1"], side: "b", organObj: /^(Kidney|Ureter)/, note: "Nyeri pinggang/sudut kostovertebra (T10–T12) menjalar ke lipat paha, skrotum/labia (L1) mengikuti ureter." },
	{ id: "vesika", organ: "Kandung kemih", derm: ["T11", "T12", "L1", "S2", "S3", "S4"], side: "b", view: "a", organObj: /^Urinary bladder/, note: "Nyeri suprapubik (T11–L2) dan perineum/penis (S2–S4)." },
	{ id: "uterus", organ: "Uterus & serviks", derm: ["T10", "T11", "T12", "L1", "S2", "S3", "S4"], side: "b", note: "Nyeri suprapubik & punggung bawah (T10–L1); serviks ke sakral/perineum (S2–S4)." },
	{ id: "esofagus", organ: "Esofagus", derm: ["T4", "T5", "T6"], side: "b", view: "a", organObj: /^Esophagus|^Oesophagus/, note: "Nyeri retrosternal (T4–T6), bisa menyerupai angina." },
	{ id: "aorta", organ: "Aorta (diseksi)", derm: ["T3", "T4", "T5", "T6"], side: "b", view: "p", organObj: /^(Aorta|Thoracic aorta|Descending aorta)/, note: "Nyeri tajam/merobek interskapular (T3–T6), menjalar ke bawah mengikuti diseksi." },
	{ id: "hepar", organ: "Hati (regangan kapsul)", derm: ["T7", "T8", "T9", "C4"], side: "r", organObj: /^Liver/, note: "Nyeri tumpul kuadran kanan atas, kadang ke bahu kanan (C4)." },
	{ id: "testis", organ: "Testis / ovarium", derm: ["T10", "T11", "L1"], side: "b", note: "Torsio testis/kista ovarium bisa terasa periumbilikal (T10) dan lipat paha (L1)." },
	{ id: "panggul", organ: "Sendi panggul (koksae)", derm: ["L3"], side: "b", view: "a", note: "Nyeri sendi panggul dapat dirasakan di lutut sisi medial-anterior (L3, saraf obturatorius) — terutama pada anak (SCFE, Perthes)." },
];
