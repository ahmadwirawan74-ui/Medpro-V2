/**
 * MedPro 5.1 — indeks materi penyakit lengkap.
 * `deepOf(d)` menggabungkan materi pendalaman tertulis (DEEP) dengan pelengkap otomatis dari materi dasar, PLUS,
 * peta patofisiologi, dan kerangka sistem — sehingga SETIAP penyakit punya bab yang utuh. Modul murni (tanpa obsidian)
 * agar bisa dipakai generator kuis, halaman materi, dan skrip validasi.
 */
import { DISEASES, Disease, diseaseById } from "../med-dis";
import { PLUS } from "../dz-plus-all";
import { patoMap } from "../dz-pato";
import type { DzDeep, DzKasus } from "./types";
import { SYS_FRAME } from "./sys";
import { DEEP_PARTS } from "./parts";
import { DALAM_BARU } from "../isi/baru";

export type { DzDeep, DzKasus } from "./types";

/** Semua materi pendalaman tertulis, per id penyakit. */
export const DEEP: Record<string, DzDeep> = Object.assign({}, ...DEEP_PARTS, DALAM_BARU);

export const hasDeep = (id: string) => !!DEEP[id];
/** Persentase penyakit yang sudah punya materi pendalaman tertulis. */
export function deepCoverage() { const n = DISEASES.filter((d) => DEEP[d.id]).length; return { n, total: DISEASES.length, pct: Math.round((n * 100) / DISEASES.length) }; }

// ------------------------------------------------------------------ util teks
const trimDot = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.;:,]+$/, "");
const lc1 = (s: string) => (/^[A-Z][a-z]/.test(s) && !/^[A-Z]{2,}/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const sentence = (s: string) => { const t = s.replace(/\s+/g, " ").trim(); if (!t) return ""; const u = t.charAt(0).toUpperCase() + t.slice(1); return /[.!?…]$/.test(u) ? u : u + "."; };
/** Gabung butir menjadi frasa "a, b, dan c". */
export function joinId(items: string[], max = 4): string {
	const xs = items.map(trimDot).filter(Boolean).slice(0, max).map(lc1);
	if (xs.length <= 1) return xs[0] ?? "";
	return `${xs.slice(0, -1).join("; ")}; serta ${xs[xs.length - 1]}`;
}
const firstSent = (s: string) => { const m = s.match(/^.{25,}?[.;](\s|$)/); return (m ? m[0] : s).trim(); };

/** Tanda bahaya penyakit (PLUS → rujukan + komplikasi). */
export function redFlagsOf(d: Disease): string[] {
	const p = PLUS[d.id];
	if (p?.rf?.length) return p.rf;
	const out: string[] = [];
	for (const x of d.rujuk ?? []) out.push(x);
	for (const x of d.klinis) if (/tanda bahaya|red flag|gawat|syok|penurunan kesadaran|sesak berat|kejang/i.test(x)) out.push(x);
	if (out.length < 2) for (const x of (d.komp ?? []).slice(0, 2)) out.push(`Komplikasi: ${x}`);
	return [...new Set(out)].slice(0, 6);
}

// ------------------------------------------------------------------ pelengkap otomatis
function autoNar(d: Disease): string[] {
	const out: string[] = [];
	const epi = d.epi.slice(0, 3).map(sentence).join(" ");
	if (epi) out.push(epi);
	if (d.etio.length) out.push(sentence(`Penyebab dan faktor risiko yang penting meliputi ${joinId(d.etio, 5)}`));
	const pm = patoMap(d).m;
	if (pm.length) out.push(sentence(`Secara patofisiologi, ${lc1(trimDot(pm[0]))}`) + (pm.length > 1 ? " " + pm.slice(1, 4).map((x) => sentence(x)).join(" ") : ""));
	if (d.klinis.length) out.push(sentence(`Pasien umumnya datang dengan ${joinId(d.klinis, 4)}`) + (d.pf.length ? " " + sentence(`Pada pemeriksaan fisik dapat ditemukan ${joinId(d.pf, 3)}`) : ""));
	const dx = d.dx.length ? sentence(`Diagnosis ditegakkan dengan ${joinId(d.dx, 3)}`) : "";
	const tx = d.lvl === "4" || d.lvl === "4A"
		? sentence(`Penyakit ini harus dapat ditangani tuntas di layanan primer: ${joinId([...d.farm.slice(0, 2), ...d.non.slice(0, 1)], 3)}`)
		: sentence(`Peran dokter di layanan primer adalah mengenali, memberi tata laksana awal${d.lvl === "3B" ? " kegawatdaruratan" : ""}, lalu merujuk${d.rujuk?.length ? ` — terutama bila ${joinId(d.rujuk, 2)}` : ""}`);
	out.push([dx, tx].filter(Boolean).join(" "));
	return out.filter((x) => x.length > 20);
}
function autoAnam(d: Disease): string[] {
	const xs: string[] = [];
	for (const k of d.klinis.slice(0, 5)) xs.push(`Gali: ${trimDot(k)}`);
	for (const e of d.etio.slice(0, 2)) xs.push(`Faktor risiko/pencetus: ${trimDot(e)}`);
	return xs;
}
/** Pecah teks pada koma/titik koma yang tidak berada di dalam tanda kurung. */
export function splitTop(s: string): string[] {
	const out: string[] = []; let dep = 0, cur = "";
	for (const ch of s) {
		if (ch === "(" || ch === "[") dep++;
		else if ((ch === ")" || ch === "]") && dep > 0) dep--;
		if ((ch === "," || ch === ";") && dep === 0) { if (cur.trim()) out.push(cur.trim()); cur = ""; continue; }
		cur += ch;
	}
	if (cur.trim()) out.push(cur.trim());
	return out;
}
/** Diagnosis banding + pembeda dari teks materi (tanda kurung/tanda pisah) atau dari gambaran klinis penyakit pembanding. */
export function autoBd(d: Disease): [string, string][] {
	const out: [string, string][] = [];
	const seen = new Set<string>();
	for (const raw of d.ddx.flatMap(splitTop)) {
		let name = raw.replace(/[.]+$/, "").trim(), why = "";
		const m1 = name.match(/^(.+?)\s*\((.+)\)\s*$/);
		const m2 = name.match(/^(.+?)\s+[—–]\s+(.+)$/) ?? name.match(/^([^:]{3,60}):\s+(.+)$/);
		if (m1) { name = m1[1].trim(); why = m1[2].trim(); } else if (m2) { name = m2[1].trim(); why = m2[2].trim(); }
		if (name.length < 3 || /^lihat /i.test(name)) continue;
		const k = name.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
		if (!why) { const hit = findDisease(name, d.id); if (hit?.klinis[0]) why = trimDot(hit.klinis[0]); }
		out.push([name, why]);
	}
	return out.slice(0, 8);
}
function autoTl(d: Disease): string[] {
	const p = PLUS[d.id];
	const t: string[] = [];
	if (d.lvl !== "4" && d.lvl !== "4A") {
		if (d.lvl === "3B") t.push("Kenali kegawatan dan lakukan stabilisasi ABCDE (jalan napas, napas, sirkulasi, kesadaran) bila perlu");
		for (const x of p?.pre ?? []) t.push(x);
		if (!p?.pre?.length) for (const x of d.farm.slice(0, 2)) t.push(x);
		t.push(`Rujuk${p?.ke ? ` ke ${p.ke}` : " ke spesialis/fasilitas yang sesuai"} dengan surat rujukan berisi temuan & terapi yang telah diberikan`);
		if (d.edu[0]) t.push(`Edukasi: ${trimDot(d.edu[0])}`);
		return t;
	}
	for (const x of d.non.slice(0, 2)) t.push(x);
	for (const x of d.farm.slice(0, 3)) t.push(x);
	if (d.edu[0]) t.push(`Edukasi: ${trimDot(d.edu[0])}`);
	if (p?.ktrl?.[0]) t.push(`Kontrol: ${trimDot(p.ktrl[0])}`);
	if (d.rujuk?.[0]) t.push(`Rujuk bila: ${trimDot(d.rujuk[0])}`);
	return t;
}
const AGE: [RegExp, string][] = [[/neonat|bayi baru lahir|bblr|ikterus neonatorum|asfiksia neonatorum/i, "Seorang bayi berusia 3 hari"], [/kehamilan|hamil|persalinan|nifas|abortus|plasenta|eklamsia|preeklamsia|ketuban|postpartum|pascapersalinan/i, "Seorang perempuan hamil berusia 27 tahun"], [/anak|balita|kejang demam|campak|bronkiolitis|difteri|pertusis|varisela|kwashiorkor|marasmus|stunting/i, "Seorang anak berusia 4 tahun"], [/prostat|pria|testis|skrotum|fimosis|hipospadia|ereksi/i, "Seorang laki-laki berusia 45 tahun"], [/vagina|vulva|serviks|ovarium|uterus|haid|menstruasi|payudara|mastitis|bartholin/i, "Seorang perempuan berusia 30 tahun"], [/lansia|demensia|alzheimer|osteoporosis|presbiopia|katarak/i, "Seorang pasien berusia 68 tahun"]];
function autoKasus(d: Disease): DzKasus {
	const txt = `${d.name} ${d.def} ${d.klinis.join(" ")}`;
	const who = AGE.find(([re]) => re.test(txt))?.[1] ?? "Seorang pasien berusia 35 tahun";
	const kl = d.klinis.slice(0, 3).map(trimDot);
	const pf = d.pf.slice(0, 2).map(trimDot);
	const pj = (DEEP[d.id]?.pj ?? []).slice(0, 2).map(([a, b]) => `${trimDot(a)}: ${lc1(trimDot(b))}`);
	const s = [`${who} datang dengan ${lc1(kl[0] ?? "keluhan")}${kl.length > 1 ? `; juga ${kl.slice(1).map(lc1).join("; ")}` : ""}.`, pf.length ? `Pemeriksaan fisik: ${pf.map(lc1).join("; ")}.` : "", pj.length ? `Hasil penunjang: ${pj.join("; ")}.` : ""].filter(Boolean).join(" ");
	const tx = d.lvl === "4" || d.lvl === "4A" ? (d.farm[0] ?? d.non[0] ?? "") : (PLUS[d.id]?.pre?.[0] ?? d.farm[0] ?? "");
	return { s, a: `${d.name}. ${tx ? `Langkah awal: ${sentence(trimDot(tx))}` : ""}${d.lvl !== "4" && d.lvl !== "4A" ? " Lalu rujuk sesuai kompetensi." : ""}`.trim() };
}

// ------------------------------------------------------------------ pencarian nama penyakit (untuk tautan banding)
const nz = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const NAMES = new Map<string, Disease>();
export function findDisease(name: string, self = ""): Disease | undefined {
	if (!NAMES.size) for (const d of DISEASES) { NAMES.set(nz(d.name), d); NAMES.set(nz(d.name.replace(/\s*\(.*?\)\s*/g, " ")), d); if (d.en) NAMES.set(nz(d.en), d); }
	const n = nz(name.replace(/\s*\(.*?\)\s*/g, " "));
	if (n.length < 4) return undefined;
	const exact = NAMES.get(n);
	if (exact && exact.id !== self) return exact;
	let best: Disease | undefined; let bl = 0;
	for (const [k, d] of NAMES) { if (d.id === self || k.length < 5) continue; if ((n.startsWith(k + " ") || n === k || k.startsWith(n + " ")) && k.length > bl) { best = d; bl = k.length; } }
	return best;
}

// ------------------------------------------------------------------ tampilan gabungan
export interface DeepView {
	d: Disease;
	x: Required<Omit<DzDeep, "kasus">> & { kasus: DzKasus };
	/** true bila bagian itu ditulis manual (bukan pelengkap otomatis). */
	man: Partial<Record<keyof DzDeep, boolean>>;
	written: boolean;
}
const CACHE = new Map<string, DeepView>();
export function deepOf(d: Disease): DeepView {
	const c = CACHE.get(d.id);
	if (c) return c;
	const w = DEEP[d.id];
	const man: DeepView["man"] = {};
	const pick = <K extends keyof DzDeep>(k: K, auto: () => NonNullable<DzDeep[K]>): NonNullable<DzDeep[K]> => { const v = w?.[k]; if (v && (!Array.isArray(v) || v.length)) { man[k] = true; return v as NonNullable<DzDeep[K]>; } return auto(); };
	const v: DeepView = {
		d, written: !!w, man,
		x: {
			nar: pick("nar", () => autoNar(d)),
			anam: pick("anam", () => autoAnam(d)),
			pato: pick("pato", () => []),
			klinis: pick("klinis", () => []),
			pj: pick("pj", () => []),
			bd: pick("bd", () => autoBd(d)),
			tl: pick("tl", () => autoTl(d)),
			komp: pick("komp", () => []),
			pearl: pick("pearl", () => PLUS[d.id]?.hy ?? []),
			kasus: pick("kasus", () => autoKasus(d)),
		},
	};
	CACHE.set(d.id, v);
	return v;
}
/** Kerangka sistem untuk penyakit (anamnesis, PF, penunjang, tanda bahaya umum). */
export const frameOf = (d: Disease) => SYS_FRAME[d.sys];
/** Pisahkan "pertanyaan → jawaban". */
export function qa(s: string): [string, string] { const i = s.search(/\s(?:→|->|=>)\s/); return i < 0 ? [s, ""] : [s.slice(0, i).trim(), s.slice(i).replace(/^\s*(?:→|->|=>)\s*/, "").trim()]; }
/** Ringkasan inti (3–5 poin) untuk kotak "Intinya". */
export function keyPoints(d: Disease): string[] {
	const v = deepOf(d);
	const p = PLUS[d.id];
	const out: string[] = [firstSent(d.def)];
	if (d.klinis[0]) out.push(`Klinis kunci: ${trimDot(d.klinis[0])}`);
	if (d.dx[0]) out.push(`Diagnosis: ${trimDot(d.dx[0])}`);
	const tx = d.lvl === "4" || d.lvl === "4A" ? d.farm[0] ?? d.non[0] : p?.pre?.[0] ?? d.farm[0];
	if (tx) out.push(`${d.lvl === "4" || d.lvl === "4A" ? "Terapi utama" : "Tindakan awal"}: ${trimDot(tx)}`);
	if (v.x.pearl[0]) out.push(`Ingat: ${trimDot(v.x.pearl[0])}`);
	return out.slice(0, 5);
}
export { diseaseById };
