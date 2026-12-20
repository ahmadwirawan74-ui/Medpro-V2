/** 7.7 · Pemetaan penyakit → kalkulator MedPro yang sudah ada (tanpa membuat kalkulator atau rumus baru). */
import type { Disease } from "../med-dis";

// ------------------------------------------------------------------ kalkulator terkait (memakai kalkulator yang sudah ada)
export const RULES: [RegExp, RegExp][] = [
	[/cedera kepala|trauma kepala|hematoma (epi|sub)dural|perdarahan (intra|sub)|stroke|ensefal|meningit|koma|kesadaran/i, /Glasgow Coma|GCS/i],
	[/pneumonia/i, /CURB|PSI/i], [/sepsis|syok septik/i, /qSOFA|SOFA/i], [/fibrilasi atrium|atrial fibrillation/i, /CHA|HAS-BLED/i],
	[/trombosis vena|emboli paru|DVT/i, /Wells/i], [/faringitis|tonsilitis/i, /Centor|McIsaac/i],
	[/sirosis|gagal hati|ensefalopati hepatik|hepatitis (B|C) kronik|hepatitis kronik/i, /MELD/i], [/ginjal|nefropati|nefritis|nefrotik|CKD|uremia/i, /Fungsi ginjal/i],
	[/hamil|kehamilan|preeklamp|eklamp|abortus|persalinan|ketuban/i, /Usia kehamilan|HPL/i], [/obesitas|gizi buruk|malnutrisi|stunting/i, /IMT|BSA/i],
	[/dengue|DBD/i, /Cairan DBD|Tetesan infus/i], [/dehidrasi|diare|syok hipovolemik/i, /Cairan rumatan|Tetesan infus/i], [/hipertensi/i, /MAP\b|arteri rerata/i], [/ketoasidosis|asidosis/i, /Anion gap/i],
	[/hipokalsemia|hiperkalsemia/i, /Kalsium/i], [/hiponatremia|hipernatremia/i, /Natrium/i], [/depresi/i, /PHQ/i], [/anxietas|ansietas|anxiety|panik|panic/i, /GAD/i], [/aritmia|QT/i, /QTc/i],
	[/luka bakar/i, /luka bakar|TBSA/i],
];
export type KItem = { id: string; t: string; s?: string };
/** Murni (tanpa DOM): pilih maksimal 6 kalkulator dari daftar yang diberikan. */
export function relatedCalcsFrom(d: Disease, KALK: readonly KItem[]): KItem[] {
	const hay = `${d.name} ${d.en ?? ""} ${d.icd ?? ""}`, out = new Map<string, { id: string; t: string; s?: string }>();
	for (const [re, kt] of RULES) if (re.test(hay)) for (const k of KALK) if (kt.test(k.t) && !out.has(k.id)) out.set(k.id, { id: k.id, t: k.t, s: k.s });
	if (/luka bakar/i.test(hay) && !out.size) out.set("@mlukabakar", { id: "@mlukabakar", t: "Luka bakar 3D (TBSA)" });
	return [...out.values()].slice(0, 6);
}
