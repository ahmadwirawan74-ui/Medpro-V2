/**
 * MedPro 7.4 — pengurai input resep cepat satu baris (murni, tanpa UI; diuji di scripts/test-resep.mjs).
 * Hanya mengisi bagian yang benar-benar ditulis; nama obat ambigu tidak dipilih otomatis.
 */
import type { Drug, Prep } from "../med-data";
import { searchDrugs } from "../med-engine";

export interface Parsed {
	raw: string; name: string; cands: Drug[]; drug?: Drug; ambiguous: boolean;
	strength?: { v: number; unit: string; per?: string }; form?: string; prep?: number; prepNote?: string;
	freq?: number; per?: number; interval?: number; prn: boolean; days?: number; qty?: number; meal?: "sebelum" | "sesudah" | "bersama"; hs: boolean;
	notes: string[]; unparsed: string[];
}
const FORMS: [RegExp, string][] = [[/^(tab|tabl|tablet|tb)$/, "tab"], [/^(kap|kaps|kapsul|caps?|capsul)$/, "kap"], [/^(sir|syr|sirup|syrup|susp|suspensi)$/, "syr"], [/^(drop|drops|gtt|tts)$/, "drop"], [/^(inj|injeksi|amp|ampul|vial)$/, "inj"], [/^(supp|sup|supos|supositoria)$/, "supp"], [/^(neb|nebul|nebulizer)$/, "neb"], [/^(inf|infus)$/, "inf"]];
const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
export function roman(s: string): number | undefined { const t = s.toLowerCase(); if (!/^[ivxlcdm]+$/.test(t)) return undefined; let n = 0; for (let i = 0; i < t.length; i++) { const a = ROMAN[t[i]], b = ROMAN[t[i + 1]] ?? 0; n += a < b ? -a : a; } return n > 0 ? n : undefined; }
const num = (s: string) => parseFloat(s.replace(",", "."));
const frac = (s: string) => { if (s.includes("/")) { const [a, b] = s.split("/").map(num); return b ? a / b : NaN; } if (s === "½") return 0.5; if (s === "¼") return 0.25; return num(s); };

/** Uraikan satu baris resep, mis. "amoksisilin 500 mg kap 3x1 5 hari no XV". Hanya mengisi yang benar-benar ditulis. */
export function parseQuick(raw: string, drugs: Drug[]): Parsed {
	let t = ` ${raw.toLowerCase().replace(/\s+/g, " ").trim()} `; const notes: string[] = [];
	const P: Parsed = { raw, name: "", cands: [], ambiguous: false, prn: false, hs: false, notes, unparsed: [] };
	const take = (re: RegExp, f: (m: RegExpMatchArray) => void) => { const m = t.match(re); if (m) { f(m); t = t.replace(m[0], " "); } return !!m; };
	take(/\s(?:no\.?|#|jml|jumlah|qty)\s*([ivxlcdm]+|\d+)\b/i, (m) => { P.qty = roman(m[1]) ?? parseInt(m[1], 10); });
	take(/\s(\d+)\s*(?:hari|hr|h)\b/, (m) => { P.days = parseInt(m[1], 10); });
	take(/\s(?:bila perlu|k\/p|prn|jika perlu)\b/, () => { P.prn = true; });
	take(/\s(?:tiap|setiap|q)\s*(\d+)\s*(?:jam|j|h)\b/, (m) => { P.interval = parseInt(m[1], 10); });
	take(/\s(\d)\s*(?:x|×|dd)\s*(\d\/\d|\d+(?:[.,]\d+)?|½|¼)?(?:\s*(tab|kap|cth|ml|tts|puff|bks))?(?:\s*(?:sehari|\/hari|per hari))?/, (m) => { P.freq = parseInt(m[1], 10); if (m[2]) P.per = frac(m[2]); });
	take(/\s(a\.?c\.?|sebelum makan)(?=\s)/, () => { P.meal = "sebelum"; }); take(/\s(p\.?c\.?|sesudah makan|setelah makan)(?=\s)/, () => { P.meal = "sesudah"; }); take(/\s(d\.?c\.?|bersama makan|saat makan)(?=\s)/, () => { P.meal = "bersama"; });
	take(/\s(h\.?s\.?|sebelum tidur|malam hari)(?=\s)/, () => { P.hs = true; });
	take(/\s(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|g|ml|iu|ui|%)(?:\s*\/\s*(\d+(?:[.,]\d+)?)?\s*(ml))?(?=\s)/, (m) => { P.strength = { v: num(m[1]), unit: m[2] === "µg" ? "mcg" : m[2], per: m[4] ? `${m[3] ?? ""}${m[4]}` : undefined }; });
	const words = t.trim().split(" ").filter(Boolean), rest: string[] = [];
	for (const w of words) { const f = FORMS.find(([r]) => r.test(w)); if (f && !P.form) P.form = f[1]; else rest.push(w); }
	P.name = rest.join(" ").trim();
	if (P.freq !== undefined && P.interval !== undefined) notes.push("Frekuensi dan interval jam sama-sama ditulis — pastikan mana yang dimaksud.");
	if (P.interval !== undefined && P.freq === undefined) notes.push(`Interval tiap ${P.interval} jam dicatat apa adanya; tidak diubah menjadi "×sehari".`);
	if (!P.name) { notes.push("Nama obat belum dikenali."); return P; }
	P.cands = searchDrugs(P.name, drugs).slice(0, 5);
	const exact = P.cands.filter((d) => d.name.toLowerCase() === P.name || (d.alias ?? []).some((a) => a.toLowerCase() === P.name));
	const starts = P.cands.filter((d) => d.name.toLowerCase().startsWith(P.name) || (d.alias ?? []).some((a) => a.toLowerCase().startsWith(P.name)));
	if (exact.length === 1) P.drug = exact[0]; else if (starts.length === 1) P.drug = starts[0]; else if (P.cands.length) P.ambiguous = true; else notes.push(`"${P.name}" tidak ditemukan di database obat.`);
	if (P.drug) {
		const S = P.strength, perMl = S?.per ? parseFloat(S.per) || 1 : 0;
		const ok = (p: Prep) => {
			if (P.form && p.form !== P.form) return false; if (!S) return true;
			if (S.per && p.mgMl !== undefined) return Math.abs(p.mgMl - S.v / perMl) < 1e-6; // mis. 125 mg/5 ml = 25 mg/mL
			if (S.unit === "mg" && p.mg !== undefined) return Math.abs(p.mg - S.v) < 1e-6;
			return new RegExp(`(^|\\D)${String(S.v).replace(".", "[.,]")}\\s*${S.unit}`, "i").test(p.label);
		};
		const hits = P.drug.preps.map((p, i) => [p, i] as const).filter(([p]) => ok(p));
		if (hits.length === 1) P.prep = hits[0][1]; else if (hits.length > 1) { P.prepNote = `${hits.length} sediaan cocok — pilih salah satu.`; } else if (P.form || P.strength) P.prepNote = "Sediaan yang ditulis tidak ada di database obat ini — pilih sediaan yang tersedia.";
	}
	return P;
}

