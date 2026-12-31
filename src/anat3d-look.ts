/**
 * MedPro 7.3 — sistem tampilan jaringan untuk atlas 3D.
 *
 * Akar masalah tampilan lama: seluruh organ dalam memakai SATU warna palet ("Organ" 158,77,66 — hati, limpa, ginjal,
 * jantung sama), seluruh otot satu merah datar, arteri/vena merah-biru jenuh, saraf kuning terang, dan satu material
 * kasar yang sama untuk semua jaringan. Akibatnya model tampak seperti kumpulan mesh plastik.
 *
 * Modul ini menetapkan:
 *  - kelas jaringan per verteks (dari nama material palet + nama struktur),
 *  - warna "medis realistis" per jaringan/organ dengan variasi halus per struktur (agar batas otot terlihat),
 *  - parameter material per jaringan (kekasaran, kilap basah) yang dibaca shader,
 *  - mode warna: medis realistis, atlas klasik (palet asli), kontras tinggi, kode warna sistem, monokrom, kustom,
 *  - preset pencahayaan studio.
 * Nilai warna adalah pilihan ilustrasi edukatif, bukan pengukuran warna jaringan — ditandai demikian di UI.
 */
import type { AObj, APal } from "./anat3d-store";

export type RGB = [number, number, number];

/** Kelas jaringan (urutan = kode yang dikirim ke shader). */
export enum T {
	Bone, Suture, Cartilage, Tooth, Ligament, Capsule, Fat, Muscle, Tendon, Fascia, Bursa,
	Artery, Vein, Heart, Valve, Lymph, Gland, Nerve, Brain, White, Nucleus, Csf, Sclera, Cornea, Iris,
	Mucosa, Organ, Lung, Bronchi, Skin, SkinIn, Hair, Nail, Peritoneum, Other,
}
/** Kekasaran (0 mengilap – 1 doff) & kekuatan kilap basah per kelas. Tulang & kulit doff, organ basah sedikit berkilap. */
export const ROUGH: Record<number, [number, number]> = {
	[T.Bone]: [0.78, 0], [T.Suture]: [0.85, 0], [T.Cartilage]: [0.42, 0.35], [T.Tooth]: [0.35, 0.3], [T.Ligament]: [0.6, 0.12], [T.Capsule]: [0.55, 0.15],
	[T.Fat]: [0.5, 0.25], [T.Muscle]: [0.56, 0.22], [T.Tendon]: [0.45, 0.3], [T.Fascia]: [0.5, 0.25], [T.Bursa]: [0.4, 0.35],
	[T.Artery]: [0.42, 0.35], [T.Vein]: [0.45, 0.3], [T.Heart]: [0.48, 0.35], [T.Valve]: [0.5, 0.2], [T.Lymph]: [0.55, 0.2], [T.Gland]: [0.55, 0.25],
	[T.Nerve]: [0.5, 0.2], [T.Brain]: [0.6, 0.25], [T.White]: [0.6, 0.15], [T.Nucleus]: [0.6, 0.15], [T.Csf]: [0.25, 0.4], [T.Sclera]: [0.3, 0.45],
	[T.Cornea]: [0.15, 0.6], [T.Iris]: [0.45, 0.2], [T.Mucosa]: [0.4, 0.4], [T.Organ]: [0.45, 0.35], [T.Lung]: [0.55, 0.3], [T.Bronchi]: [0.5, 0.2],
	[T.Skin]: [0.62, 0.08], [T.SkinIn]: [0.7, 0], [T.Hair]: [0.7, 0.05], [T.Nail]: [0.35, 0.25], [T.Peritoneum]: [0.45, 0.35], [T.Other]: [0.6, 0.1],
};

/** Warna medis realistis (sRGB 0–1). */
const C = {
	bone: [0.815, 0.745, 0.605], suture: [0.60, 0.53, 0.42], cartilage: [0.70, 0.79, 0.83], tooth: [0.93, 0.905, 0.835], root: [0.83, 0.755, 0.59],
	ligament: [0.845, 0.795, 0.655], capsule: [0.80, 0.77, 0.70], fat: [0.88, 0.76, 0.48], muscle: [0.545, 0.175, 0.145], tendon: [0.885, 0.845, 0.745],
	fascia: [0.82, 0.79, 0.71], bursa: [0.66, 0.76, 0.81], artery: [0.66, 0.105, 0.09], vein: [0.20, 0.275, 0.50], pulmArt: [0.25, 0.33, 0.57],
	pulmVein: [0.70, 0.17, 0.15], myocard: [0.55, 0.155, 0.135], atrium: [0.61, 0.20, 0.175], valve: [0.87, 0.81, 0.68], lymphNode: [0.55, 0.65, 0.40],
	lymph: [0.50, 0.62, 0.44], gland: [0.80, 0.56, 0.42], nerve: [0.875, 0.725, 0.33], brain: [0.79, 0.615, 0.575], white: [0.89, 0.85, 0.765],
	nucleus: [0.62, 0.40, 0.36], cerebellum: [0.74, 0.525, 0.48], csf: [0.62, 0.80, 0.88], sclera: [0.93, 0.915, 0.88], cornea: [0.76, 0.86, 0.92],
	iris: [0.30, 0.20, 0.125], mucosa: [0.74, 0.395, 0.38], organ: [0.52, 0.225, 0.18], liver: [0.455, 0.165, 0.12], gall: [0.28, 0.44, 0.19],
	duct: [0.52, 0.62, 0.30], spleen: [0.385, 0.105, 0.145], kidney: [0.505, 0.195, 0.15], pelvisRenal: [0.86, 0.75, 0.58], stomach: [0.815, 0.575, 0.485],
	stomachMuc: [0.77, 0.42, 0.395], oeso: [0.75, 0.485, 0.43], small: [0.86, 0.58, 0.49], colon: [0.82, 0.60, 0.455], taenia: [0.83, 0.75, 0.59],
	pancreas: [0.86, 0.68, 0.50], bladder: [0.81, 0.60, 0.52], lung: [0.80, 0.545, 0.53], bronchi: [0.85, 0.79, 0.68], thyroid: [0.60, 0.235, 0.195],
	parathyroid: [0.78, 0.56, 0.36], adrenal: [0.82, 0.575, 0.25], pituitary: [0.78, 0.52, 0.46], salivary: [0.83, 0.63, 0.49], tongue: [0.71, 0.325, 0.315],
	testis: [0.87, 0.79, 0.71], prostate: [0.78, 0.56, 0.48], penis: [0.80, 0.56, 0.50], uterus: [0.755, 0.46, 0.415], ovary: [0.90, 0.80, 0.72],
	breast: [0.855, 0.71, 0.555], placenta: [0.55, 0.20, 0.22], peritoneum: [0.90, 0.79, 0.54], skin: [0.815, 0.615, 0.49], skinIn: [0.75, 0.44, 0.375],
	hair: [0.11, 0.09, 0.08], nail: [0.93, 0.83, 0.79], thymus: [0.86, 0.72, 0.60], tonsil: [0.80, 0.50, 0.48], other: [0.76, 0.73, 0.68],
} satisfies Record<string, RGB>;

/** Kelas + warna dasar untuk satu entri palet pada satu struktur. */
export function classify(p: APal, o: AObj | undefined): { t: T; c: RGB } {
	const m = p.m, n = o?.base ?? "";
	const has = (re: RegExp) => re.test(n);
	// --- kulit & rambut
	if (m === "Skin-in") return { t: T.SkinIn, c: C.skinIn };
	if (/^Skin/.test(m)) return { t: T.Skin, c: C.skin };
	if (m === "Black" || /hair|eyelash/i.test(n)) return { t: T.Hair, c: C.hair };
	if (m === "Nail") return { t: T.Nail, c: C.nail };
	// --- kerangka & sendi
	if (/^Suture/.test(m)) return { t: T.Suture, c: C.suture };
	if (m === "Teeth") return { t: T.Tooth, c: C.tooth };
	if (m === "Teeth-roots" || m === "Dentine") return { t: T.Tooth, c: C.root };
	if (/^Bone/.test(m)) return { t: T.Bone, c: C.bone };
	if (m === "Cartilage") return { t: T.Cartilage, c: C.cartilage };
	if (m === "Ligament") return { t: T.Ligament, c: C.ligament };
	if (m === "Articular capsule") return { t: T.Capsule, c: C.capsule };
	if (m === "Fat") return { t: T.Fat, c: C.fat };
	if (m === "Tendon") return { t: T.Tendon, c: C.tendon };
	if (m === "Fascia") return { t: T.Fascia, c: C.fascia };
	if (m === "Bursa") return { t: T.Bursa, c: C.bursa };
	// --- pembuluh & jantung (jantung ada di sistem 5)
	if (p.s === "5" || m === "Artery" || m === "Vein") {
		if (/valve|leaflet|cusp|chordae/i.test(n)) return { t: T.Valve, c: C.valve };
		if (/atrium|auricle of (left|right) atrium/i.test(n)) return { t: T.Heart, c: C.atrium };
		if (/ventricle|papillary|septum|myocard|heart|trabecul/i.test(n) && !/vein|artery|branch/i.test(n)) return { t: T.Heart, c: C.myocard };
		if (m === "Pulmonary artery") return { t: T.Artery, c: C.pulmArt };
		if (m === "Pulmonary vein") return { t: T.Artery, c: C.pulmVein };
		if (m === "Vein" || /vein|sinus|venous/i.test(n)) return { t: T.Vein, c: C.vein };
		if (m === "Artery" || /artery|aorta|arch|trunk/i.test(n)) return { t: T.Artery, c: C.artery };
	}
	// --- limfoid
	if (/^Lymph/.test(m)) return { t: T.Lymph, c: /node/i.test(n) ? C.lymphNode : C.lymph };
	if (has(/spleen|splenic/i) && !/artery|vein/i.test(n)) return { t: T.Organ, c: C.spleen };
	if (has(/thymus/i)) return { t: T.Gland, c: C.thymus };
	if (has(/tonsil/i)) return { t: T.Lymph, c: C.tonsil };
	// --- otot
	if (p.s === "4" && !/Cartilage|Fascia|Ligament|Bursa|Tendon|Articular/.test(m)) return { t: T.Muscle, c: C.muscle };
	// --- saraf, otak, indra
	if (/^Nerve/.test(m)) return { t: T.Nerve, c: C.nerve };
	if (m === "White matter") return { t: T.White, c: C.white };
	if (/^Nucleus/.test(m)) return { t: T.Nucleus, c: C.nucleus };
	if (m === "Cerebellum") return { t: T.Brain, c: C.cerebellum };
	if (m === "LCR") return { t: T.Csf, c: C.csf };
	if (/lobe$|^Brain|^Insula|sulci$|^Limbic/.test(m)) return { t: T.Brain, c: m === "Brain-Inner" ? C.nucleus : C.brain };
	if (m === "Cornea") return { t: T.Cornea, c: C.cornea };
	if (m === "Iris") return { t: T.Iris, c: C.iris };
	if (m === "Eye") return { t: T.Sclera, c: C.sclera };
	// --- organ dalam per nama
	if (m === "Peritoneum" || has(/omentum|mesocolon|meso-?appendix|mesentery|peritoneum/i)) return { t: T.Peritoneum, c: C.peritoneum };
	if (m === "Gallbladder" || has(/gallbladder/i)) return { t: T.Organ, c: C.gall };
	if (m === "Ductus" || has(/bile duct|hepatic duct|cystic duct|pancreatic duct/i)) return { t: T.Organ, c: C.duct };
	if (has(/liver/i)) return { t: T.Organ, c: C.liver };
	if (has(/renal pelvis|calyx|calices/i)) return { t: T.Organ, c: C.pelvisRenal };
	if (has(/kidney|renal/i)) return { t: T.Organ, c: C.kidney };
	if (m === "Mucosa of stomach") return { t: T.Mucosa, c: C.stomachMuc };
	if (has(/stomach|pylor|cardia/i)) return { t: T.Organ, c: C.stomach };
	if (has(/oesophagus|esophagus/i)) return { t: T.Organ, c: C.oeso };
	if (has(/taenia/i)) return { t: T.Organ, c: C.taenia };
	if (has(/duodenum|jejunum|ileum|small intestine/i)) return { t: T.Organ, c: C.small };
	if (has(/colon|caecum|cecum|appendix|rectum|anal canal/i) || m === "Intestine") return { t: T.Organ, c: C.colon };
	if (has(/pancrea/i)) return { t: T.Organ, c: C.pancreas };
	if (has(/urinary bladder/i)) return { t: T.Organ, c: C.bladder };
	if (has(/ureter|urethra/i)) return { t: T.Organ, c: C.bladder };
	if (/^Lung/.test(m) || has(/lobe of (right|left) lung|lung/i)) return { t: T.Lung, c: C.lung };
	if (/^Bronchi/.test(m) || has(/bronch|trachea/i)) return { t: T.Bronchi, c: C.bronchi };
	if (has(/thyroid gland/i)) return { t: T.Gland, c: C.thyroid };
	if (has(/parathyroid/i)) return { t: T.Gland, c: C.parathyroid };
	if (has(/suprarenal|adrenal/i)) return { t: T.Gland, c: C.adrenal };
	if (has(/hypophysis|pituitary|pineal/i)) return { t: T.Gland, c: C.pituitary };
	if (has(/parotid|sublingual|submandibular gland/i)) return { t: T.Gland, c: C.salivary };
	if (has(/tongue/i)) return { t: T.Mucosa, c: C.tongue };
	if (has(/testis|epididymis/i)) return { t: T.Organ, c: C.testis };
	if (has(/prostate|seminal gland/i)) return { t: T.Organ, c: C.prostate };
	if (has(/penis|glans/i)) return { t: T.Organ, c: C.penis };
	if (has(/uterus|cervix|vagina|uterine tube|fallopian/i)) return { t: T.Organ, c: C.uterus };
	if (has(/ovary/i)) return { t: T.Organ, c: C.ovary };
	if (has(/breast|mammary/i)) return { t: T.Fat, c: C.breast };
	if (has(/placenta|chorionic|basal plate|amnion|umbilical cord/i)) return { t: T.Organ, c: C.placenta };
	if (m === "Mucosa" || has(/mucosa|pharynx|palate|uvula|gingiva/i)) return { t: T.Mucosa, c: C.mucosa };
	if (m === "Gland") return { t: T.Gland, c: C.gland };
	if (m === "Orbicularis/Constrictor" || m === "Trapezius") return { t: T.Muscle, c: C.muscle };
	if (/^Organ/.test(m)) return { t: T.Organ, c: C.organ };
	return { t: T.Other, c: (p.c as RGB) ?? C.other };
}

/** Hash 0–1 deterministik dari nama (variasi warna per struktur tetap sama antarsesi). */
function hash01(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10007) / 10007; }
/** Variasi halus per struktur (pasangan kiri-kanan sama): otot & tulang paling butuh agar batas antarstruktur terbaca. */
function vary(c: RGB, t: T, o: AObj | undefined): RGB {
	if (!o) return c;
	const amp = t === T.Muscle ? 0.14 : t === T.Bone ? 0.035 : t === T.Brain ? 0.05 : t === T.Organ || t === T.Lymph || t === T.Nerve ? 0.03 : 0;
	if (!amp) return c;
	const k = hash01(o.base), k2 = hash01(o.base + "~");
	const v = 1 + (k - 0.5) * 2 * amp;           // terang-gelap
	const w = (k2 - 0.5) * amp * 0.9;             // geser ke merah muda/cokelat
	return [Math.min(1, c[0] * v + w * 0.4), Math.min(1, c[1] * v + w * 0.25), Math.min(1, c[2] * v + w * 0.2)];
}

export type ColorMode = "medis" | "atlas" | "kontras" | "sistem" | "mono" | "kustom";
export const COLOR_MODES: { id: ColorMode; t: string; d: string }[] = [
	{ id: "medis", t: "Medis realistis", d: "Warna jaringan bergaya ilustrasi medis: tulang gading, otot merah tua, organ dengan warna masing-masing." },
	{ id: "atlas", t: "Atlas klasik", d: "Palet asli Z-Anatomy (konvensi atlas): warna lebih cerah dan seragam per sistem." },
	{ id: "kontras", t: "Kontras tinggi", d: "Warna jenuh dan berbeda tegas untuk layar kecil atau penglihatan terbatas." },
	{ id: "sistem", t: "Kode warna sistem", d: "Satu warna per sistem organ agar batas antarsistem mudah dibedakan." },
	{ id: "mono", t: "Monokrom", d: "Abu-abu netral — bentuk dan relief tanpa gangguan warna." },
	{ id: "kustom", t: "Kustom", d: "Warna per sistem pilihan Anda." },
];
const SYS_COL: Record<string, RGB> = { "1": [0.90, 0.86, 0.74], "3": [0.55, 0.75, 0.85], "4": [0.78, 0.24, 0.22], "5": [0.85, 0.25, 0.30], "6": [0.40, 0.72, 0.42], "7": [0.95, 0.78, 0.25], "8": [0.85, 0.55, 0.35], "9": [0.88, 0.70, 0.58], "10": [0.80, 0.45, 0.65], "11": [0.65, 0.40, 0.55] };
const KONTRAS: Partial<Record<T, RGB>> = {
	[T.Bone]: [0.97, 0.94, 0.82], [T.Muscle]: [0.85, 0.12, 0.12], [T.Tendon]: [1, 1, 0.92], [T.Artery]: [0.95, 0.05, 0.05], [T.Vein]: [0.10, 0.25, 0.95],
	[T.Nerve]: [1, 0.85, 0.05], [T.Lymph]: [0.20, 0.85, 0.25], [T.Cartilage]: [0.55, 0.85, 1], [T.Ligament]: [1, 0.95, 0.55], [T.Heart]: [0.85, 0.10, 0.15],
};
export interface LookCfg { mode: ColorMode; custom?: Record<string, string> }
const hexRgb = (h: string): RGB => { const v = parseInt(h.replace("#", ""), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };

/** Warna sRGB akhir untuk satu verteks (palet + struktur) menurut mode. */
export function colorFor(cfg: LookCfg, p: APal, o: AObj | undefined, alt: boolean): RGB {
	if (alt) return p.alt as RGB;
	const { t, c } = classify(p, o);
	switch (cfg.mode) {
		case "atlas": return p.c as RGB;
		case "kontras": return KONTRAS[t] ?? vary(c, t, o);
		case "sistem": return t === T.Hair ? C.hair : t === T.SkinIn ? C.skinIn : SYS_COL[o?.sys ?? p.s] ?? c;
		case "mono": { const l = t === T.Hair ? 0.15 : 0.80 + (hash01(o?.base ?? "") - 0.5) * 0.06; return [l, l, l * 0.98]; }
		case "kustom": { const h = cfg.custom?.[o?.sys ?? p.s]; return h ? hexRgb(h) : vary(c, t, o); }
		default: return vary(c, t, o);
	}
}

// ---------------------------------------------------------------- pencahayaan
export type LightPreset = "studio" | "klinis" | "gelap" | "netral" | "ilustrasi" | "kontras" | "hemat";
export interface LightCfg {
	key: number; fill: number; rim: number; hemi: number; env: number; exposure: number; ao: number;
	keyCol: number; fillCol: number; sky: number; ground: number; bg: string; tone: "neutral" | "none";
}
export const LIGHTS: Record<LightPreset, LightCfg & { t: string; d: string }> = {
	studio: { t: "Studio medis", d: "Cahaya kunci lembut dari kiri atas, pengisi sejuk, cahaya tepi — bentuk terbaca jelas.", key: 2.35, fill: 0.5, rim: 1.6, hemi: 0.12, env: 0.4, exposure: 0.8, ao: 1, keyCol: 0xfff4e8, fillCol: 0xdce8ff, sky: 0xffffff, ground: 0x6b625c, bg: "", tone: "neutral" },
	klinis: { t: "Klinis terang", d: "Terang dan merata seperti ruang praktik; bayangan tipis.", key: 1.9, fill: 0.8, rim: 0.8, hemi: 0.35, env: 0.5, exposure: 0.82, ao: 0.75, keyCol: 0xffffff, fillCol: 0xffffff, sky: 0xffffff, ground: 0x9a948e, bg: "#f4f6f8", tone: "neutral" },
	gelap: { t: "Atlas gelap", d: "Latar biru tua dengan cahaya tepi kuat; struktur menonjol.", key: 2.5, fill: 0.3, rim: 2.4, hemi: 0.08, env: 0.3, exposure: 0.82, ao: 1, keyCol: 0xfff1e0, fillCol: 0xc7d7ff, sky: 0xdfe8ff, ground: 0x3a3430, bg: "#0f1724", tone: "neutral" },
	netral: { t: "Netral lembut", d: "Kontras rendah, cahaya menyebar — nyaman untuk belajar lama.", key: 1.6, fill: 0.7, rim: 0.8, hemi: 0.35, env: 0.5, exposure: 0.8, ao: 0.85, keyCol: 0xfffaf2, fillCol: 0xf2f5ff, sky: 0xffffff, ground: 0x8a837d, bg: "#e9ebee", tone: "neutral" },
	ilustrasi: { t: "Ilustrasi", d: "Warna rata bergaya buku atlas dengan oklusi kuat di celah.", key: 1.3, fill: 0.8, rim: 0.5, hemi: 0.8, env: 0.3, exposure: 0.85, ao: 1, keyCol: 0xffffff, fillCol: 0xffffff, sky: 0xffffff, ground: 0xb4aca4, bg: "#fbfaf7", tone: "neutral" },
	kontras: { t: "Kontras tinggi", d: "Cahaya keras dan bayangan pekat untuk layar luar ruang.", key: 3.0, fill: 0.2, rim: 1.6, hemi: 0.05, env: 0.2, exposure: 0.85, ao: 1, keyCol: 0xffffff, fillCol: 0xffffff, sky: 0xffffff, ground: 0x2e2a28, bg: "#000000", tone: "neutral" },
	hemat: { t: "Hemat daya", d: "Tanpa oklusi dan pantulan lingkungan — paling ringan untuk HP lama.", key: 2.2, fill: 0.6, rim: 0.6, hemi: 0.7, env: 0, exposure: 0.85, ao: 1, keyCol: 0xffffff, fillCol: 0xffffff, sky: 0xffffff, ground: 0x8a7f78, bg: "", tone: "neutral" },
};

/** Struktur yang disembunyikan bawaan karena tampak seperti karakter permainan (rambut pahatan kasar). */
export const HAIR_RE = /^(Hairs of head|Pubic hairs|Hairs of eyebrow|Eyelashes)$/;
/** Benda bola mata yang dipinjam dari sistem saraf & indra untuk mengisi celah kelopak saat hanya kulit tampil. */
export const EYE_RE = /^(Sclera|Iris|Retina)$/;
