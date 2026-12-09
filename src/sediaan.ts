/**
 * MedPro 4.4 — Mesin sediaan (dosage forms) untuk penulisan resep.
 * Mengenali bentuk sediaan dari label database obat (tablet, kapsul, sirup, drop, injeksi, krim, salep, gel, losio,
 * bedak, sampo, tetes mata/telinga, semprot hidung, inhaler MDI/DPI, nebul, supositoria, tablet vagina, sachet, patch,
 * obat kumur, pen insulin …) lalu memberi singkatan Latin, satuan signa, satuan awam, wadah, isi per wadah, dan lokasi
 * pakai (OD/OS/ODS, AD/AS/ADS, area kulit) — dipakai untuk menyusun baris R/, signa, jumlah, dan edukasi pasien.
 * Singkatan mengikuti kebiasaan penulisan resep di Indonesia (Ilmu Resep; Farmakope Indonesia): tab, caps, syr, susp,
 * gtt, gtt. opht., ungt., ungt. opht., cr., lot., pulv. adsp., supp., ovula, inj., u.e., p.r.n., d.d., a.c./p.c./d.c., h.s.
 * Perkiraan jumlah topikal memakai satuan ujung jari (FTU ≈ 0,5 g; Long & Finlay 1991).
 */
import type { Prep } from "./med-data";

export type SedK =
	| "tab" | "kap" | "syr" | "susp" | "drop" | "inj" | "inf" | "neb" | "supp"
	| "krim" | "salep" | "gel" | "losio" | "bedak" | "sampo" | "pasta" | "larutan"
	| "mata" | "salepmata" | "telinga" | "hidung" | "mdi" | "dpi" | "vagina" | "sachet" | "patch" | "kumur" | "oralgel" | "spraysl" | "pen" | "lain";
export type SedG = "oral" | "cair" | "topikal" | "mata" | "telinga" | "hidung" | "inhal" | "rektal" | "vagina" | "parenteral" | "lain";
export interface Sed {
	k: SedK; g: SedG;
	/** singkatan Latin di baris R/ */
	lat: string;
	/** satuan di signa (Latin) */
	unit: string;
	/** satuan awam (Indonesia) */
	lay: string;
	ic: string;
	/** wadah (Latin/umum) untuk jumlah */
	cont: string;
	/** jumlah per sekali pakai bawaan */
	per: number;
	/** kapasitas satu wadah dalam satuan pakai (tetes, semprot, hirupan) — untuk hitung jumlah wadah */
	cap?: number;
	/** pilihan lokasi pakai */
	sites?: [string, string][];
	/** kata kerja edukasi */
	verb: string;
}

export const SITES_EYE: [string, string][] = [["ODS", "Kedua mata"], ["OD", "Mata kanan"], ["OS", "Mata kiri"]];
export const SITES_EAR: [string, string][] = [["ADS", "Kedua telinga"], ["AD", "Telinga kanan"], ["AS", "Telinga kiri"]];
export const SITES_NOSE: [string, string][] = [["NDS", "Tiap lubang hidung"], ["ND", "Lubang kanan"], ["NS", "Lubang kiri"]];
/** Area kulit & kebutuhan FTU per sekali oles (dewasa). 1 FTU ≈ 0,5 g. */
export const AREAS_FTU: [string, string, number][] = [
	["lesi", "Lesi kecil", 0.5], ["wajah", "Wajah & leher", 2.5], ["tangan", "1 tangan", 1], ["lengan", "1 lengan", 3],
	["kaki", "1 kaki (telapak)", 2], ["tungkai", "1 tungkai", 6], ["dada", "Dada & perut", 7], ["punggung", "Punggung & bokong", 7],
	["lipat", "Lipatan (ketiak/selangkangan)", 1], ["kulitkepala", "Kulit kepala", 3], ["badan", "Seluruh badan", 40],
];

const S = (k: SedK, g: SedG, lat: string, unit: string, lay: string, ic: string, cont: string, verb: string, per = 1, cap?: number, sites?: [string, string][]): Sed => ({ k, g, lat, unit, lay, ic, cont, verb, per, cap, sites });
export const SED: Record<SedK, Sed> = {
	tab: S("tab", "oral", "tab", "tab", "tablet", "💊", "", "minum"),
	kap: S("kap", "oral", "caps", "caps", "kapsul", "💊", "", "minum"),
	syr: S("syr", "cair", "syr", "cth", "sendok takar", "🧴", "fl.", "minum"),
	susp: S("susp", "cair", "susp", "cth", "sendok takar", "🧴", "fl.", "minum (kocok dahulu)"),
	drop: S("drop", "cair", "gtt", "mL", "mL (pipet)", "💧", "fl.", "minum"),
	inj: S("inj", "parenteral", "inj", "amp", "ampul/vial", "💉", "amp.", "disuntikkan petugas"),
	inf: S("inf", "parenteral", "inf", "fl", "botol infus", "🩸", "fl.", "diinfuskan petugas"),
	neb: S("neb", "inhal", "nebul", "resp", "respul", "🌫️", "resp.", "diuapkan dengan nebulizer"),
	supp: S("supp", "rektal", "supp", "supp", "supositoria", "🔻", "", "masukkan ke dubur"),
	krim: S("krim", "topikal", "cr.", "u.e.", "oles", "🧴", "tube", "oleskan tipis"),
	salep: S("salep", "topikal", "ungt.", "u.e.", "oles", "🧴", "tube", "oleskan tipis"),
	gel: S("gel", "topikal", "gel", "u.e.", "oles", "🧴", "tube", "oleskan tipis"),
	losio: S("losio", "topikal", "lot.", "u.e.", "oles", "🧴", "fl.", "kocok dahulu lalu oleskan"),
	bedak: S("bedak", "topikal", "pulv. adsp.", "u.e.", "tabur", "🫙", "btl", "taburkan tipis"),
	sampo: S("sampo", "topikal", "shampoo", "u.e.", "keramas", "🧴", "fl.", "pakai keramas, diamkan 5 menit, bilas"),
	pasta: S("pasta", "topikal", "pasta", "u.e.", "oles", "🫙", "pot", "oleskan"),
	larutan: S("larutan", "topikal", "sol.", "u.e.", "oles/kompres", "🧪", "fl.", "oleskan/kompres"),
	mata: S("mata", "mata", "gtt. opht.", "gtt", "tetes", "👁️", "fl.", "teteskan", 1, 100, SITES_EYE),
	salepmata: S("salepmata", "mata", "ungt. opht.", "u.e.", "± 1 cm salep", "👁️", "tube", "oleskan ke kelopak bawah", 1, 30, SITES_EYE),
	telinga: S("telinga", "telinga", "gtt. auric.", "gtt", "tetes", "👂", "fl.", "teteskan", 3, 200, SITES_EAR),
	hidung: S("hidung", "hidung", "spray nas.", "spray", "semprot", "👃", "fl.", "semprotkan", 2, 120, SITES_NOSE),
	mdi: S("mdi", "inhal", "MDI", "puff", "hirupan (semprot)", "🌬️", "", "hirup", 2, 200),
	dpi: S("dpi", "inhal", "inhal.", "inhal", "hirupan", "🌬️", "", "hirup", 1, 120),
	vagina: S("vagina", "vagina", "tab. vag.", "tab. vag.", "tablet vagina", "🔻", "", "masukkan ke vagina (malam hari)"),
	sachet: S("sachet", "oral", "sach.", "sach.", "sachet", "🧂", "", "larutkan dalam air lalu minum"),
	patch: S("patch", "topikal", "patch", "patch", "plester", "🩹", "", "tempelkan di kulit bersih"),
	kumur: S("kumur", "topikal", "collut.", "u.e.", "kumur", "🫧", "fl.", "kumur 10–15 mL selama 30 detik, buang (jangan ditelan)"),
	oralgel: S("oralgel", "topikal", "gel oral", "u.e.", "oles di mulut", "🫧", "tube", "oleskan di bagian mulut yang sakit"),
	spraysl: S("spraysl", "oral", "spray s.l.", "spray", "semprot di bawah lidah", "💨", "fl.", "semprotkan di bawah lidah"),
	pen: S("pen", "parenteral", "pen", "unit", "unit", "🖊️", "", "suntikkan di bawah kulit"),
	lain: S("lain", "lain", "", "u.c.", "sesuai petunjuk", "📦", "", "pakai sesuai petunjuk"),
};

/** Kenali sediaan dari label & bentuk di database. */
export function sedOf(p?: Prep, nameHint = ""): Sed {
	if (!p) return SED.lain;
	// label sediaan lebih menentukan daripada nama obat (mis. "Kloramfenikol tetes mata / salep mata")
	const a = classify(p, p.label.toLowerCase());
	if (a !== SED.lain || !nameHint) return a;
	return classify(p, `${p.label} ${nameHint}`.toLowerCase());
}
function classify(p: Prep, L: string): Sed {
	const f = p.form;
	if (f === "tab") return /vagina|ovula/.test(L) ? SED.vagina : SED.tab;
	if (f === "kap") return SED.kap;
	if (f === "syr") return /susp|kering|dry/.test(L) ? SED.susp : SED.syr;
	if (f === "drop") return /mata|opht/.test(L) ? SED.mata : /telinga|auric/.test(L) ? SED.telinga : SED.drop;
	if (f === "inj") return /pen\b|flexpen|cartridge/.test(L) ? SED.pen : SED.inj;
	if (f === "inf") return SED.inf;
	if (f === "neb") return SED.neb;
	if (f === "supp") return SED.supp;
	// "lain": kenali dari label
	if (/salep mata|ungt\.? opht|eye oint/.test(L)) return SED.salepmata;
	if (/tetes mata|gtt\.? opht|eye drop|minidose/.test(L)) return SED.mata;
	if (/tetes telinga|auric|ear drop/.test(L)) return SED.telinga;
	if (/semprot hidung|nasal|intranasal/.test(L)) return SED.hidung;
	if (/turbuhaler|diskus|ellipta|breezhaler|handihaler|dpi\b/.test(L)) return SED.dpi;
	if (/\bmdi\b|inhaler|aerosol|evohaler|\/semprot|per semprot|semprot \d/.test(L) && !/sublingual|spray 0,4|nitro/.test(L)) return SED.mdi;
	if (/spray|semprot/.test(L) && /sublingual|0,4 mg|nitro|gtn/.test(L)) return SED.spraysl;
	if (/patch|plester|transdermal/.test(L)) return SED.patch;
	if (/tablet vagina|ovula|vaginal/.test(L)) return SED.vagina;
	if (/sachet|serbuk|bubuk|oralit|powder for oral/.test(L)) return SED.sachet;
	if (/obat kumur|kumur|mouthwash|collut/.test(L)) return SED.kumur;
	if (/gel oral|oral gel|gel gigi/.test(L)) return SED.oralgel;
	if (/sampo|shampoo/.test(L)) return SED.sampo;
	if (/bedak|powder/.test(L)) return SED.bedak;
	if (/losio|lotion|lotio/.test(L)) return SED.losio;
	if (/pasta/.test(L)) return SED.pasta;
	if (/krim|cream/.test(L)) return SED.krim;
	if (/salep|ointment|ungt/.test(L)) return SED.salep;
	if (/\bgel\b/.test(L)) return SED.gel;
	if (/larutan|tinktur|solusio|kolodion|solution|kompres/.test(L)) return SED.larutan;
	if (/pen\b|insulin/.test(L)) return SED.pen;
	return SED.lain;
}

/** Isi wadah dari label (mis. "tube 10 g", "5 mL", "pot 30 g") — angka pertama yang diikuti g/mL. */
export function contSize(label: string): { v: number; u: "g" | "mL" } | null {
	const m = /(\d+(?:[.,]\d+)?)\s*(g|gram|ml|mL)\b/i.exec(label.replace(/(\d)\s*\/\s*(\d)/g, "$1 / $2"));
	if (!m) return null;
	const v = parseFloat(m[1].replace(",", "."));
	if (!(v > 0)) return null;
	return { v, u: /g/i.test(m[2]) && !/ml/i.test(m[2]) ? "g" : "mL" };
}

/** Teks lokasi untuk signa & awam. */
export function siteTxt(sd: Sed, site?: string): { lat: string; lay: string } {
	if (!site) return { lat: "", lay: "" };
	const s = sd.sites?.find((x) => x[0] === site);
	if (s) return { lat: s[0], lay: s[1].toLowerCase() };
	const a = AREAS_FTU.find((x) => x[0] === site);
	if (a) return { lat: "", lay: a[1].toLowerCase() };
	return { lat: "", lay: site };
}
/** Berapa titik pakai (mis. kedua mata = 2). */
export function siteMul(site?: string): number { return site === "ODS" || site === "ADS" || site === "NDS" ? 2 : 1; }

/** Perkiraan jumlah wadah untuk sediaan non-mg. */
export function qtyFor(sd: Sed, o: { label: string; per: number; freq: number; days: number; site?: string; area?: string; ageFactor?: number }): number {
	const uses = o.freq > 0 ? Math.max(1, o.freq * o.days) : Math.max(1, Math.ceil(o.days * 2));
	switch (sd.k) {
		case "mata": case "telinga": case "hidung": case "mdi": case "dpi": {
			const cs = contSize(o.label);
			const cap = sd.k === "mata" || sd.k === "telinga" ? (cs?.u === "mL" ? cs.v * 20 : sd.cap!) : sd.cap!;
			return Math.max(1, Math.ceil((o.per * siteMul(o.site) * uses) / cap - 1e-9));
		}
		case "krim": case "salep": case "gel": case "losio": case "pasta": {
			const a = AREAS_FTU.find((x) => x[0] === (o.area || o.site)); if (!a) return 1;
			const g = a[2] * 0.5 * (o.ageFactor ?? 1) * uses;
			const cs = contSize(o.label); const size = cs?.v ?? (sd.k === "losio" ? 60 : 10);
			return Math.max(1, Math.ceil(g / size - 1e-9));
		}
		case "vagina": case "sachet": case "supp": case "neb": return Math.max(1, Math.ceil(o.per * uses - 1e-9));
		case "patch": return Math.max(1, Math.ceil(o.days / 3 - 1e-9));
		default: return 1;
	}
}
