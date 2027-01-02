/**
 * MedPro 3.3 — "Tulis resep" (Resep Pro): editor resep bebas yang menghitung sendiri jumlah obat, menyesuaikan dosis
 * ginjal, memeriksa keamanan (lansia, hamil/menyusui, high-alert, LASA, narkotika, antibiotik, makanan, stok, Fornas),
 * lalu mengeluarkan resep (salin/PDF ber-QR & tanda tangan), etiket bergambar, dan pesan WhatsApp berbahasa awam.
 * Tab: Tulis · Per penyakit · Favorit · Riwayat · Stok · Statistik.
 */
import { PT, ctxPop, ptShort } from "./smart";
import { alatResep, belumDiisi, catat, hapusBaris, jaga, resetUndo, statusKategori, sumberPasien, tandaBaris, tombolResep } from "./rx/alat";
import { doseVisual, ixMatrix, quickBar, scheduleCard } from "./rx/studio";
import { parkAndNew, parked, touch } from "./rx/drafts";
import { tandaiTersimpan } from "./rx/sidik";
import { keStudio, pintasStudio, renderStudio } from "./resep/studio";
import { pitaBeda, segarkanDraf } from "./resep/alur";
import { pakaiPasien } from "./padu/pasien";
import { siar } from "./padu/peristiwa";
import { dsToast, tanya, dsBuang } from "./ui/ds";
import { Notice, normalizePath, setIcon } from "obsidian";
import qrcode from "qrcode-generator";
import type { HubView } from "./hub-view";
import type { Drug, Prep } from "./med-data";
import { acuanLvl, DISEASES, Disease, RxItem } from "./med-dis";
import { DOSIS_TETAP, DEFAULT_PT, Patient, ageMonths, apls, calc, crcl, num as nf, regText, searchDrugs } from "./med-engine";
import { autoPrep, autoReg, parseAgeMonths, roman } from "./med-rx";
import { allDrugs, catOf, med, openDrug } from "./medis";
import { runCheck } from "./f-rxcheck";
import { cppt, cpptPrefill } from "./med-cppt";
import { patientAge, lastWeight } from "./f-common";
import { labsOf } from "./f-labtren";
import { fornasOf } from "./f-icd";
import { FORNAS_INFO } from "./f-icd-data";
import { MEREK } from "./obat-merek";
import { CRUSH, DANGER, PRICE0, faskes, hs, waNum } from "./f-obat2";
import { timingOf } from "./drug-edu";
import { lactCat, pregCat } from "./f-preg";
import { drawInk, kop, measure, newPdf, para, pdfSafe, savePdf, signExtra, tglIndoLong } from "./med-pdf";
import { askText, badge, btn, card, copy, empty, fmtN, isoDay, note, pageHead, seg, select, store, tabs, tgl, toggle, uid } from "./kit";
import * as RD from "./rx-data";
import { cpOf, hepRule, HepRule } from "./renal-dose";
import { HERBS, qtList } from "./obat-x-data";
import { play } from "./sound";
import { AREAS_FTU, SED, Sed, SedK, qtyFor, sedOf, siteTxt } from "./sediaan";
import { Etk, doseThumb, etiketCard as etkCard, jarArt, packetArt } from "./dosevis";

// ================================================================== model
export type Meal = "sebelum" | "sesudah" | "bersama" | "kosong" | "bebas" | "-";
export interface PLine { k: string; d?: string; from?: string; name: string; prep: number; dose: number; unit: string; freq: number; days: number; qty?: number; meal: Meal; hs?: boolean; pg?: string; r?: string; s?: string; note?: string; auto?: boolean; form?: string; reg?: number;
	/** 4.4: jumlah per pakai untuk sediaan non-mg (tetes, semprot, hirupan, ovula) */ per?: number; /** 4.4: lokasi pakai (OD/OS/ODS, AD/AS/ADS, NDS) */ site?: string; /** 4.4: area kulit (FTU) */ area?: string; /** 4.4: indikasi p.r.n. */ prn?: string; /** 4.4: jenis sediaan manual */ sk?: SedK; /** 4.4: baris racikan (salep/krim) */ rk?: boolean;
	/** Resep Studio: interval jam yang ditulis dokter (mis. 8 = tiap 8 jam). Berbeda dari "3× sehari" dan tidak pernah diubah diam-diam. */ iv?: number; /** batas pemakaian per 24 jam untuk obat bila perlu */ mk?: number; /** jam minum yang ditetapkan pengguna, "HH:MM" */ jam?: string[]; /** regimen (indikasi) yang dipilih pengguna */ rf?: number; /** isi satu botol (mL) yang diserahkan */ isi?: number; /** mulai halaman baru di lembar resep */ pb?: boolean }
export interface PPt { name: string; age: string; w: string; addr: string; sex: "L" | "P"; scr: string; egfr: string; preg: boolean; lact: boolean; allergy: string; phone: string; /** Resep Studio, semua opsional */ dob?: string; h?: string; hx?: string; hepar?: string; rutin?: string[]; kode?: string; /** status hamil/menyusui sudah ditanyakan */ tanyaHamil?: boolean }
export interface DxRef { name: string; id: string; icd: string }
export interface Draft { pid: string; pt: PPt; dx: string; dxId: string; icd: string; more?: DxRef[]; lines: PLine[]; note: string; ctrl: string; iter: number; renalAuto: boolean; cito?: boolean; pim?: boolean; pgOpt?: Record<string, { caps?: boolean; fill?: boolean }>; pgNext?: string; /** sidik isi resep saat ditinjau pengguna; berubah isi = kembali DRAF */ sah?: { h: string; t: number } }
export interface Fav { id: string; name: string; dx: string; dxId: string; lines: PLine[]; t: number }
export interface Hist { id: string; t: number; pid: string; pname: string; dx: string; dxId: string; lines: PLine[]; pt: PPt; txt: string; n: number; abx: boolean; inj: boolean }
export type Stock = "ada" | "sedikit" | "habis";
export interface RS { tab: string; draft: Draft; fav: Fav[]; hist: Hist[]; stock: Record<string, Stock>; sig: string; useSig: boolean; qr: boolean; month: string; hq: string; sq: string; showSig: boolean; panel: string; ptEdit?: boolean; safeOpen?: boolean; rkBack?: boolean; gaya?: "klasik" | "studio"; pilihGaya?: boolean }
export const newPt = (): PPt => ({ name: "", age: "", w: "", addr: "", sex: "L", scr: "", egfr: "", preg: false, lact: false, allergy: "", phone: "" });
export const newDraft = (): Draft => ({ pid: "", pt: newPt(), dx: "", dxId: "", icd: "", more: [], lines: [], note: "", ctrl: "", iter: 0, renalAuto: true });
/** Semua diagnosis resep (utama + tambahan), mis. BPPV + Hipertensi + Vascular headache. */
export const allDx = (dr: Draft): DxRef[] => [...(dr.dx ? [{ name: dr.dx, id: dr.dxId, icd: dr.icd }] : []), ...(dr.more ?? [])];
export const dxLabel = (dr: Draft) => allDx(dr).map((x) => x.name).join(" + ");
export function addDx(dr: Draft, x: DxRef) {
	if (allDx(dr).some((y) => (x.id && y.id === x.id) || y.name.toLowerCase() === x.name.toLowerCase())) return false;
	if (!dr.dx) { dr.dx = x.name; dr.dxId = x.id; dr.icd = x.icd; } else (dr.more ??= []).push(x);
	return true;
}
export function removeDx(dr: Draft, i: number) {
	const all = allDx(dr); all.splice(i, 1);
	const [a, ...rest] = all; dr.dx = a?.name ?? ""; dr.dxId = a?.id ?? ""; dr.icd = a?.icd ?? ""; dr.more = rest;
	for (const l of dr.lines) if (l.from && !all.some((x) => x.name === l.from)) delete l.from;
}
export const rxs = (hub: HubView) => store<RS>(hub, "rxpro", () => ({ tab: "tulis", draft: newDraft(), fav: [], hist: [], stock: {}, sig: "", useSig: true, qr: true, month: "", hq: "", sq: "", showSig: false, panel: "" }));
export const sv = (hub: HubView) => hub.plugin.requestSave();
let busy = false;
/** Render ulang aman (tidak bersarang saat elemen fokus dicabut dari DOM). */
export function rerender(hub: HubView) { if (busy) return; busy = true; try { hub.renderPage(); } finally { busy = false; } }
/** Render ulang setelah kolom selesai diubah — kecuali pengguna sudah pindah ke kolom lain (agar keyboard HP tidak tertutup). */
function softRerender(hub: HubView, from: HTMLElement) {
	window.setTimeout(() => { if (busy) return; const a = document.activeElement as HTMLElement | null; if (a && a !== from && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.isConnected) return; rerender(hub); }, 0);
}
export const toNum = (s: string) => { const n = parseFloat(String(s ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };

// ================================================================== konteks pasien
export interface Ctx { pt: Patient; ageM: number | null; type: "anak" | "dewasa"; wAuto: boolean; w: number; cr: number; crLbl: string; old: boolean; dr: Draft; D: Drug[]; hub: HubView }
export function ctxOf(hub: HubView, dr: Draft): Ctx {
	const p = dr.pt;
	const ageM = parseAgeMonths(p.age, "dewasa");
	const type: "anak" | "dewasa" = ageM !== null && ageM < 216 ? "anak" : "dewasa";
	const am = ageM ?? 360;
	const wIn = toNum(p.w);
	const est = type === "anak" ? apls(am) : NaN;
	const wAuto = !(wIn > 0) && type === "anak" && isFinite(est);
	const w = wIn > 0 ? wIn : wAuto ? Math.round(est * 10) / 10 : type === "dewasa" ? 60 : 0;
	const scr = toNum(p.scr), eg = toNum(p.egfr);
	let cr = NaN, crLbl = "";
	if (eg > 0) { cr = eg; crLbl = "eGFR/CrCl"; }
	else if (scr > 0 && type === "dewasa" && wIn > 0) { cr = crcl(Math.floor(am / 12), wIn, scr, p.sex); crLbl = "CrCl (Cockcroft-Gault)"; }
	const pt: Patient = { ...DEFAULT_PT, type, w, ageY: Math.floor(am / 12), ageM: Math.round(am % 12), h: 0, sex: p.sex, scr: scr > 0 ? scr : 0, preg: !!p.preg, lact: !!p.lact, wAuto };
	return { pt, ageM, type, wAuto, w, cr, crLbl, old: am >= 780, dr, D: allDrugs(hub.plugin), hub };
}

// ================================================================== dosis otomatis
const ORALF = new Set(["tab", "kap", "syr", "drop"]);
const ABBR: Record<string, string> = { tab: "tab", kap: "caps", syr: "syr", drop: "gtt", inj: "inj", inf: "inf", supp: "supp", neb: "nebul", lain: "" };
const isAbx = (d?: Drug) => !!d && d.cat !== "topikal" && (d.cat === "antibiotik" || RD.ABX_EXTRA.has(d.id));
export const toMg = (v: number, u: string) => (u === "g" ? v * 1000 : u === "mcg" ? v / 1000 : v);
function defPrep(d: Drug, type: "anak" | "dewasa"): number {
	const order = type === "anak" ? ["syr", "drop", "tab", "kap"] : ["tab", "kap", "syr", "drop"];
	for (const f of order) { const i = d.preps.findIndex((p) => p.form === f); if (i >= 0) return i; }
	return 0;
}
function defDays(d: Drug): number { return isAbx(d) ? 5 : ["kardio", "endo"].includes(d.cat) ? 30 : d.cat === "topikal" ? 7 : 3; }
export interface Auto { dose: number; unit: string; freq: number; prep: number; reg: number; lo?: number; hi?: number; regTxt?: string }
/** Hitung dosis bawaan untuk pasien: regimen & sediaan dipilih otomatis (dosis anak per kg). */
export function autoDose(d: Drug, c: Ctx, prepForce?: number, regForce?: number): Auto {
	const picked = regForce !== undefined && d.regs[regForce] ? { reg: d.regs[regForce], idx: regForce } : autoReg(d, c.pt);
	let prep = prepForce !== undefined && prepForce >= 0 && d.preps[prepForce] ? prepForce : -1, dose = 0, unit = "mg", freq = 1, reg = -1, lo: number | undefined, hi: number | undefined, regTxt: string | undefined;
	if (picked) {
		reg = picked.idx; regTxt = regText(picked.reg);
		const cc = calc(picked.reg, c.pt);
		const am = (c.ageM ?? 360);
		freq = picked.reg.kind === "age" ? (picked.reg.ages!.find((x) => am <= x.to)?.freq ?? picked.reg.freq ?? 1) : picked.reg.freq ?? 1;
		if (cc.ok && cc.lo && cc.hi) {
			lo = Math.min(cc.lo.per, cc.hi.per); hi = Math.max(cc.lo.per, cc.hi.per); unit = cc.unit;
			const big = c.type === "dewasa" || (am >= 144 && c.w >= 40);
			const wu = big ? wholeUnits(d, lo, hi, unit, prep >= 0 ? prep : undefined) : null;
			if (wu) { prep = wu.prep; dose = wu.per; }
			else { const pp = autoPrep(d, lo, hi, c.pt, prep >= 0 ? prep : undefined); if (pp) { prep = d.preps.indexOf(pp.prep); dose = pp.per; } }
		}
	}
	if (prep < 0) prep = defPrep(d, c.type);
	const p = d.preps[prep];
	if (!(dose > 0)) { dose = p?.mg ?? (p?.mgMl ? p.mgMl * 5 : 1); unit = p?.mg || p?.mgMl ? "mg" : "x"; }
	dose = dose >= 10 ? Math.round(dose) : Math.round(dose * 100) / 100;
	return { dose, unit, freq: Math.max(0, freq), prep, reg, lo, hi, regTxt };
}
/** Dewasa: pilih sediaan tablet/kapsul yang memberi jumlah utuh (1, 2, ½ …) di dalam rentang dosis. */
function wholeUnits(d: Drug, lo: number, hi: number, unit: string, force?: number): { prep: number; per: number } | null {
	if (!["mg", "g", "mcg"].includes(unit)) return null;
	const tol = Math.abs(hi - lo) < 1e-9 ? 0.1 : 0.001;
	const L = toMg(lo, unit) * (1 - tol), H = toMg(hi, unit) * (1 + tol), mid = (toMg(lo, unit) + toMg(hi, unit)) / 2;
	const ks = [1, 2, 0.5, 1.5, 3, 4];
	let best: { prep: number; per: number; score: number } | null = null;
	d.preps.forEach((p, i) => {
		if (force !== undefined && i !== force) return;
		const mg = p.mg;
		if (!(p.form === "tab" || p.form === "kap") || !mg) return;
		ks.forEach((k, ki) => {
			if (p.form === "kap" && k % 1) return;
			const v = k * mg;
			if (v < L || v > H) return;
			const score = ki * 10 + Math.abs(v - mid) / Math.max(mid, 1);
			if (!best || score < best.score) best = { prep: i, per: v, score };
		});
	});
	if (!best) return null;
	const b = best as { prep: number; per: number };
	return { prep: b.prep, per: unit === "g" ? b.per / 1000 : unit === "mcg" ? b.per * 1000 : b.per };
}
/** 4.4: frekuensi bawaan untuk sediaan non-mg (tetes mata, krim, inhaler, …). */
const DEF_FREQ: Partial<Record<SedK, number>> = { mata: 4, salepmata: 3, telinga: 3, hidung: 2, krim: 2, salep: 2, gel: 2, losio: 2, bedak: 2, sampo: 1, pasta: 2, larutan: 2, mdi: 0, dpi: 2, vagina: 1, kumur: 3, oralgel: 3, spraysl: 0, patch: 1, sachet: 1 };
const DEF_PRN: Partial<Record<SedK, string>> = { mdi: "sesak", spraysl: "nyeri dada" };
export function newLine(d: Drug, c: Ctx, prepForce?: number, days?: number): PLine {
	const a = autoDose(d, c, prepForce);
	let meal: Meal = "-", hsx = false;
	try { const t = timingOf(d); meal = t.meal as Meal; hsx = t.when === "malam"; } catch { /* */ }
	const sd = sedOf(d.preps[a.prep], d.name);
	const oralit = /oralit|\bors\b/i.test(`${d.id} ${d.name}`);
	if (oralit || (!["oral", "cair", "parenteral", "rektal"].includes(sd.g) && sd.k !== "neb")) {
		const fq = oralit ? 0 : DEF_FREQ[sd.k] ?? (a.freq || 1);
		return { k: uid(), d: d.id, name: d.name, prep: a.prep, dose: a.dose, unit: a.unit, freq: fq, days: days ?? (oralit ? 3 : defDays(d)), meal: "-", auto: false, reg: a.reg, prn: oralit ? "tiap kali BAB cair" : fq === 0 ? DEF_PRN[sd.k] : undefined };
	}
	return { k: uid(), d: d.id, name: d.name, prep: a.prep, dose: a.dose, unit: a.unit, freq: a.freq, days: days ?? defDays(d), meal, hs: hsx, auto: true, reg: a.reg };
}
/** Nilai yang dipakai: baris otomatis dihitung ulang tiap kali data pasien berubah. */
export function eff(l: PLine, d: Drug | undefined, c: Ctx): { dose: number; unit: string; freq: number; a?: Auto } {
	if (d && l.auto) { const a = autoDose(d, c, l.prep, l.rf); return { dose: a.dose, unit: a.unit, freq: l.freq === 0 ? 0 : l.iv ? 24 / l.iv : a.freq, a }; }
	return { dose: l.dose, unit: l.unit, freq: l.iv && l.freq > 0 ? 24 / l.iv : l.freq };
}
export function freeze(l: PLine, d: Drug | undefined, c: Ctx) { if (!l.auto) return; const e = eff(l, d, c); l.dose = e.dose; l.unit = e.unit; if (l.freq !== 0) l.freq = e.freq; l.auto = false; }

// ================================================================== teks resep per baris
type Lvl = "red" | "amber" | "blue";
export interface W { lvl: Lvl; cat: string; t: string; k?: string; act?: [string, () => void][] }
export interface LO { sd: Sed; l: PLine; d?: Drug; p?: Prep; form: string; r: string; s: string; qty: number; units: number | null; ml: number | null; dose: number; unit: string; freq: number; puyer: boolean; abx: boolean; renal?: RD.RenalRule; renalOn: boolean; lay: string; slots: string[]; mealTxt: string; price: [number, number] | null; strength: string; narko: boolean; psiko: boolean; hep?: HepRule; hepOn?: boolean }
export const strengthOf = (p?: Prep) => (p ? p.label.replace(/^(Tablet( vagina)?|Kapsul|Kaplet|Sirup( kering)?( forte)?|Suspensi( forte)?|Drops?|Tetes( mata| telinga)?|Salep( mata)?|Injeksi|Ampul|Vial|Supositoria|Krim(\/salep|\/losio)?|Salep\/krim|Gel(\/krim| oral)?|Losio(\/sampo)?|Bedak|Sampo|Larutan(\/foam)?|Obat kumur|Semprot hidung|Spray|MDI|Turbuhaler|Patch|Sachet( untuk)?|Serbuk(\/suspensi)?|Pasta|Tinktur)\s*/i, "").trim() : "");
/** Nama zat tanpa kata bentuk sediaan (mis. "Hidrokortison krim 1% / 2,5%" → "Hidrokortison"). */
const baseName = (n: string) => { const x = n.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+(krim|salep|gel|losio|tetes|tablet|kapsul|sirup|suspensi|bedak|sampo|larutan|obat kumur|semprot|inhaler|injeksi|supositoria|ovula|patch|tinktur)\b.*$/i, "").replace(/\s+\d.*$/, "").trim(); return x.length >= 3 ? x : n; };
export function fracWord(u: number): string { const w = Math.floor(u + 1e-9), f = u - w; const fr = Math.abs(f - 0.5) < 0.01 ? "½" : Math.abs(f - 0.25) < 0.01 ? "¼" : Math.abs(f - 0.75) < 0.01 ? "¾" : f > 0.01 ? nf(f) : ""; return w && fr ? `${w}${fr}` : w ? String(w) : fr || nf(u); }
function romanU(u: number): string { const w = Math.floor(u + 1e-9), f = u - w; const fr = Math.abs(f - 0.5) < 0.01 ? "½" : Math.abs(f - 0.25) < 0.01 ? "¼" : Math.abs(f - 0.75) < 0.01 ? "¾" : ""; if (!fr && f > 0.01) return nf(u); return `${w ? roman(w) : ""}${fr}` || "I"; }
export function spoon(ml: number): string | null { const q = Math.round((ml / 5) * 4) / 4; if (Math.abs(q * 5 - ml) > 0.26 || q <= 0) return null; return `cth ${romanU(q)}`; }
export function slotsOf(freq: number, hsx?: boolean): string[] { if (freq <= 0) return []; if (freq < 1) return [hsx ? "Malam" : "Pagi"]; return freq === 1 ? [hsx ? "Malam" : "Pagi"] : freq === 2 ? ["Pagi", "Malam"] : freq === 3 ? ["Pagi", "Siang", "Malam"] : ["Pagi", "Siang", "Sore", "Malam"]; }
const MEAL_ABBR: Record<Meal, string> = { sebelum: "a.c.", sesudah: "p.c.", bersama: "d.c.", kosong: "a.c.", bebas: "", "-": "" };
const MEAL_LAY: Record<Meal, string> = { sebelum: "30 menit sebelum makan", sesudah: "sesudah makan", bersama: "bersama makan", kosong: "saat perut kosong (1 jam sebelum makan)", bebas: "boleh sebelum atau sesudah makan", "-": "" };
function priceRows(hub: HubView) { return hs(hub).prices ?? PRICE0; }
export function lineOut(hub: HubView, l: PLine, c: Ctx): LO {
	const d = l.d ? c.D.find((x) => x.id === l.d) : undefined;
	const p = d?.preps[l.prep];
	const form = p?.form ?? l.form ?? "lain";
	const sd: Sed = l.sk ? SED[l.sk] : p ? sedOf(p, d?.name) : (SED[(l.form ?? "lain") as SedK] ?? SED.lain);
	const topical = d?.cat === "topikal" || form === "lain";
	let { dose, unit, freq } = eff(l, d, c);
	const rule = d ? RD.renalRule(d.id, c.cr) : null;
	const renalOn = !!rule && c.dr.renalAuto && !l.r && !rule.avoid;
	if (renalOn && rule) {
		if (rule.f) dose = dose * rule.f;
		if (rule.freq !== undefined && freq > 0) freq = Math.min(freq, rule.freq);
		if (rule.maxDay && freq > 0 && toMg(dose, unit) * Math.max(1, freq) > rule.maxDay) dose = rule.maxDay / Math.max(1, freq);
		dose = dose >= 10 ? Math.round(dose) : Math.round(dose * 100) / 100;
	}
	// 4.0: penyesuaian hati otomatis (kelas Child-Pugh tersimpan di rekam pasien)
	const hrule = d ? hepRule(d.id, cpOf(c.hub, c.dr.pid)) : null;
	const hepOn = !!hrule && c.dr.renalAuto && !l.r && !hrule.avoid && !!(hrule.f || hrule.maxDay || hrule.freq);
	if (hepOn && hrule) {
		if (hrule.f) dose = dose * hrule.f;
		if (hrule.freq !== undefined && freq > 0) freq = Math.min(freq, hrule.freq);
		if (hrule.maxDay && freq > 0 && toMg(dose, unit) * Math.max(1, freq) > hrule.maxDay) dose = hrule.maxDay / Math.max(1, freq);
		dose = dose >= 10 ? Math.round(dose) : Math.round(dose * 100) / 100;
	}
	const abx = isAbx(d);
	const narko = !!d && RD.NARKO.has(d.id), psiko = !!d && RD.PSIKO.has(d.id);
	const mg = toMg(dose, unit);
	let units: number | null = null, ml: number | null = null;
	if (p && (form === "tab" || form === "kap" || form === "supp") && p.mg && unit !== "x") units = form === "supp" ? Math.max(0.5, Math.round((mg / p.mg) * 2) / 2) : mg / p.mg;
	if (p && (form === "syr" || form === "drop") && p.mgMl && !topical && unit !== "x") ml = Math.round((mg / p.mgMl) * 10) / 10;
	const am = c.ageM ?? 360;
	const nice = units !== null && Math.abs(units * 2 - Math.round(units * 2)) < 1e-6 && units >= 0.5 && !(form === "kap" && units % 1 !== 0);
	const puyer = !l.pg && units !== null && form !== "kap" && form !== "supp" && (!nice || (c.type === "anak" && am < 72 && units % 1 !== 0));
	const doses = freq > 0 ? Math.max(1, Math.ceil(freq * l.days - 1e-9)) : Math.max(1, Math.ceil(2 * l.days));
	let qty = l.qty ?? 0;
	const abbr = ABBR[form] ?? "";
	const strength = strengthOf(p);
	const fq = freq <= 0 ? "p.r.n." : l.iv ? `o.${fmtN(l.iv, 0)}.h.` : freq < 1 ? "1 dd" : `${fmtN(freq, 0)} dd`;
	const meal = MEAL_ABBR[l.meal] ? ` ${MEAL_ABBR[l.meal]}` : "";
	const tail = `${meal}${l.hs && freq === 1 ? " h.s." : ""}${l.iv && freq > 0 ? ` (tiap ${fmtN(l.iv, 0)} jam)` : freq > 0 && freq < 1 ? " (tiap 48 jam)" : ""}${freq <= 0 && l.prn ? ` (bila ${l.prn})` : ""}${freq <= 0 && l.mk ? ` (maks. ${fmtN(l.mk, 0)}× dalam 24 jam)` : ""}${abx && freq > 0 ? " (habiskan)" : ""}${l.note ? ` (${l.note})` : ""}`;
	const qtyTxt = (q: number) => `${roman(q)}${narko || psiko ? ` (${RD.terbilang(q)})` : ""}`;
	let r = "", s = "", lay = "";
	if (units !== null && !puyer) {
		if (!qty) qty = Math.ceil(units * doses - 1e-9);
		r = `${l.name} ${abbr} ${strength} No. ${qtyTxt(qty)}`;
		s = `S ${fq} ${abbr} ${romanU(units)}${tail}`;
		lay = `${fracWord(units)} ${form === "kap" ? "kapsul" : form === "supp" ? "supositoria (lewat dubur)" : "tablet"}`;
	} else if (units !== null && puyer) {
		const per = mg >= 10 ? Math.round(mg) : Math.round(mg * 10) / 10;
		if (!qty) qty = doses;
		r = `${l.name} ${nf(per)} mg\n    m.f. pulv. dtd No. ${qtyTxt(qty)}`;
		s = `S ${fq} pulv I${tail}`;
		lay = "1 bungkus puyer";
	} else if (ml !== null) {
		const vol = l.isi && l.isi > 0 ? l.isi : form === "drop" ? 15 : 60;
		if (!qty) qty = Math.max(1, Math.ceil((ml * doses) / vol - 1e-9));
		r = `${l.name} ${abbr} ${strength} fl. ${roman(qty)}`;
		const sp = form === "syr" ? spoon(ml) : null;
		s = `S ${fq} ${sp ?? `${nf(ml)} mL`}${tail}`;
		lay = sp ? `${sp.replace("cth ", "").replace(/^I$/, "1").replace(/^II$/, "2").replace(/^III$/, "3")} sendok teh (${nf(ml)} mL)` : `${nf(ml)} mL${form === "drop" ? " (pakai pipet/takaran)" : ""}`;
	} else {
		// 4.4: sediaan non-mg (topikal, mata, telinga, hidung, inhaler, vagina, rektal, sachet, patch, kumur, injeksi)
		const per = l.per ?? sd.per;
		const site = l.site ?? (sd.sites ? sd.sites[0][0] : undefined);
		const st = siteTxt(sd, sd.g === "topikal" ? l.area : site);
		const am2 = c.ageM ?? 360;
		const ageF = am2 < 24 ? 0.3 : am2 < 72 ? 0.5 : am2 < 144 ? 0.7 : 1;
		const inj2 = form === "inj" || form === "inf";
		if (!qty) qty = inj2 ? 1 : qtyFor(sd, { label: p?.label ?? l.name, per, freq, days: l.days, site, area: l.area, ageFactor: ageF });
		const base = d ? baseName(l.name) : l.name;
		const str = (p ? strengthOf(p) : "").replace(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "").replace(/^(untuk\s+)?\d+\s*mL air$/i, "").replace(/\s*untuk\s+\d+\s*mL air/i, "").trim();
		const lat = sd.lat && !new RegExp(`\\b${sd.lat.replace(/[.]/g, "\\.")}`, "i").test(base) ? ` ${sd.lat}` : "";
		r = d ? `${base}${lat}${str ? ` ${str}` : ""} No. ${qtyTxt(qty)}` : `${l.name}${l.name && sd.lat && !l.name.toLowerCase().includes(sd.lat.toLowerCase()) ? ` ${sd.lat}` : ""} No. ${qtyTxt(qty)}`;
		const perR = per % 1 ? romanU(per) : roman(Math.max(1, Math.round(per)));
		const loc = st.lat ? ` ${st.lat}` : "";
		switch (sd.k) {
			case "mata": s = `S ${fq} gtt ${perR}${loc}${tail}`; lay = `${per} tetes ke ${st.lay || "mata yang sakit"}`; break;
			case "salepmata": s = `S ${fq} u.e.${loc}${tail}`; lay = `oleskan salep ± 1 cm ke kelopak mata bawah (${st.lay || "mata yang sakit"})`; break;
			case "telinga": s = `S ${fq} gtt ${perR}${loc}${tail}`; lay = `${per} tetes ke ${st.lay || "telinga yang sakit"} (miringkan kepala 2–3 menit)`; break;
			case "hidung": s = `S ${fq} spray ${perR}${site === "NDS" ? " (tiap lubang hidung)" : loc}${tail}`; lay = `${per} semprotan ke ${st.lay || "tiap lubang hidung"}`; break;
			case "mdi": s = `S ${fq} puff ${perR}${tail}`; lay = `hirup ${per} semprot (kocok dahulu; lebih baik dengan spacer)`; break;
			case "dpi": s = `S ${fq} inhal ${perR}${tail}`; lay = `hirup ${per} kali dengan tarikan napas cepat & dalam, lalu kumur`; break;
			case "vagina": s = `S ${fq} tab. vag. ${perR} (malam, per vaginam)${tail}`; lay = `masukkan ${per} tablet ke dalam vagina sebelum tidur`; break;
			case "sachet": s = `S ${fq} sach. ${romanU(per)}${tail}`; lay = `${fracWord(per)} sachet dilarutkan dalam air`; break;
			case "patch": s = `S patch I, ganti tiap 72 jam${tail}`; lay = "tempel 1 plester di kulit bersih, ganti tiap 3 hari"; break;
			case "kumur": s = `S ${fq} collut.${tail}`; lay = "kumur 10–15 mL selama 30 detik lalu buang (jangan ditelan)"; break;
			case "spraysl": s = `S ${fq} spray ${perR} s.l.${tail}`; lay = `${per} semprot di bawah lidah`; break;
			case "supp": s = `S ${fq} supp ${romanU(per)}${tail}`; lay = `${fracWord(per)} supositoria (lewat dubur)`; break;
			case "neb": s = `S ${fq} nebul ${romanU(per)}${tail}`; lay = `${fracWord(per)} respul diuapkan dengan nebulizer`; break;
			case "oralgel": s = `S ${fq} u.e. (oles di mulut)${tail}`; lay = "oleskan tipis di bagian mulut yang sakit"; break;
			case "inj": case "inf": case "pen": s = "S imm"; lay = "diberikan oleh petugas kesehatan"; break;
			default:
				if (sd.g === "topikal") { s = `S ${fq} u.e.${st.lay ? ` (${st.lay})` : ""}${tail}`; lay = `${sd.verb}${st.lay ? ` pada ${st.lay}` : " pada bagian kulit yang sakit"}`; }
				else { s = `S ${fq} u.c.${tail}`; lay = "sesuai petunjuk"; }
		}
	}
	r = r.replace(/\s+No\./, " No.").replace(/ {2,}/g, " ").trim();
	if (l.r) r = l.r;
	if (l.s) s = l.s;
	// harga
	let price: [number, number] | null = null;
	if (d && (units !== null)) {
		const rows = priceRows(hub).filter((x) => x[0] === d.id);
		const row = rows.find((x) => p?.mg && new RegExp(`\\b${String(p.mg).replace(".", "[.,]")}\\b`).test(x[1])) ?? (rows.length === 1 ? rows[0] : undefined);
		if (row) { const tabs = puyer ? Math.ceil(units * qty) : qty; price = [row[2] * tabs, row[3] * tabs]; }
	}
	const inj = form === "inj" || form === "inf";
	return { sd, l, d, p, form, r, s, qty, units, ml, dose, unit, freq, puyer, abx, renal: rule ?? undefined, renalOn, hep: hrule ?? undefined, hepOn, lay, slots: inj || l.iv ? [] : slotsOf(freq, l.hs), mealTxt: inj || topical || !(["oral", "cair"].includes(sd.g) || puyer) ? "" : MEAL_LAY[l.meal], price, strength, narko, psiko };
}

/** Blok resep: satu R/ (baris tunggal) atau puyer campuran (beberapa obat dalam satu puyer). */
export interface Block { r: string; s: string; los: LO[]; pg?: string; qty: number }
export function blocksOf(hub: HubView, c: Ctx): { blocks: Block[]; los: LO[] } {
	const los = c.dr.lines.map((l) => lineOut(hub, l, c));
	const blocks: Block[] = [];
	const done = new Set<string>();
	for (const o of los) {
		const g = o.l.pg;
		if (!g) { blocks.push({ r: o.r, s: o.s, los: [o], qty: o.qty }); continue; }
		if (done.has(g)) continue;
		done.add(g);
		const grp = los.filter((x) => x.l.pg === g);
		const f = grp[0];
		const n = f.l.qty ?? (f.freq > 0 ? Math.max(1, Math.ceil(f.freq * f.l.days - 1e-9)) : Math.max(1, 2 * f.l.days));
		const rows = grp.map((x) => { const mg = toMg(x.dose, x.unit); return `${x.l.name} ${nf(mg >= 10 ? Math.round(mg) : Math.round(mg * 10) / 10)} ${x.unit === "x" ? "" : "mg"}`.trim(); });
		const narko = grp.some((x) => x.narko || x.psiko);
		const fq = f.freq <= 0 ? "p.r.n." : f.l.iv ? `o.${fmtN(f.l.iv, 0)}.h.` : `${fmtN(Math.max(1, f.freq), 0)} dd`;
		const meal = MEAL_ABBR[f.l.meal] ? ` ${MEAL_ABBR[f.l.meal]}` : "";
		const opt = c.dr.pgOpt?.[g] ?? {};
		const r = `${rows.join("\n")}${opt.fill ? "\nSacch. lact. q.s." : ""}\n    m.f. ${opt.caps ? "caps." : "pulv."} dtd No. ${roman(n)}${narko ? ` (${RD.terbilang(n)})` : ""}`;
		const s = `S ${fq} ${opt.caps ? "caps" : "pulv"} I${meal}${f.freq <= 0 && f.l.prn ? ` (bila ${f.l.prn})` : ""}${grp.some((x) => x.abx) && f.freq > 0 ? " (habiskan)" : ""}${f.l.note ? ` (${f.l.note})` : ""}`;
		for (const x of grp) { x.lay = opt.caps ? "1 kapsul racikan" : "1 bungkus puyer"; x.qty = n; x.puyer = true; x.s = s; }
		blocks.push({ r, s, los: grp, pg: g, qty: n });
	}
	return { blocks, los };
}

// ================================================================== pemeriksaan keamanan
export function safety(hub: HubView, c: Ctx, los: LO[], rerender: () => void): W[] {
	const s = rxs(hub);
	const dr = c.dr;
	const W: W[] = [];
	const ds = los.map((o) => o.d).filter((x): x is Drug => !!x);
	const swap = (o: LO, id: string) => { const d2 = c.D.find((x) => x.id === id); if (!d2) return; const i = dr.lines.indexOf(o.l); if (i < 0) return; const nl = newLine(d2, c, undefined, o.l.days); nl.pg = o.l.pg; dr.lines[i] = nl; sv(hub); rerender(); new Notice(`${o.l.name} diganti ${d2.name}`); };
	const altBtns = (o: LO, ids: string[], max = 3): [string, () => void][] => ids.filter((id) => c.D.some((x) => x.id === id) && !dr.lines.some((l) => l.d === id)).slice(0, max).map((id) => [`Ganti → ${c.D.find((x) => x.id === id)!.name}`, () => swap(o, id)]);
	// 4.4: sediaan tidak cocok dengan dosis (mis. supositoria 125 mg untuk dosis dewasa)
	for (const o of los) {
		if (o.form === "supp" && o.units !== null && (o.units > 2 || o.units < 0.5) && o.d) {
			const alt = o.d.preps.map((pp, i) => ({ pp, i })).filter((x) => x.pp.form === "supp" && x.pp.mg && toMg(o.dose, o.unit) / x.pp.mg >= 0.5 && toMg(o.dose, o.unit) / x.pp.mg <= 2);
			W.push({ lvl: "red", cat: "Sediaan", k: o.l.k, t: `${o.l.name} ${o.strength}: dosis ${nf(toMg(o.dose, o.unit))} mg = ${fracWord(o.units)} supositoria per kali — kekuatan sediaan tidak sesuai. Pilih kekuatan lain atau sediaan oral.`, act: alt.slice(0, 2).map((x) => [`Pakai ${x.pp.label}`, () => { o.l.prep = x.i; delete o.l.qty; sv(hub); rerender(); }] as [string, () => void]) });
		}
		else if (o.form === "supp" && o.units !== null && o.units % 1 !== 0) W.push({ lvl: "amber", cat: "Sediaan", k: o.l.k, t: `${o.l.name} ${o.strength}: ${fracWord(o.units)} supositoria per kali. Supositoria tidak terbagi akurat, utamakan kekuatan yang pas atau sediaan lain.` });
		if (o.sd.g === "mata" && o.d && o.d.cat !== "topikal") W.push({ lvl: "amber", cat: "Sediaan", k: o.l.k, t: `${o.l.name}: periksa sediaan mata yang dipilih.` });
	}
	// pemeriksaan bersama (alergi, duplikasi, interaksi, usia, kehamilan, Fornas)
	const uniq = [...new Map(ds.map((d) => [d.id, d])).values()];
	{ const q = qtList(uniq.map((d) => d.id)); if (q.known.length && q.known.length + q.poss.length >= 2) W.push({ lvl: "amber", cat: "QT memanjang", t: `${[...q.known, ...q.poss].map((id) => uniq.find((d) => d.id === id)?.name ?? id).join(" + ")}: beberapa obat pemanjang QT sekaligus → risiko torsades de pointes. Pilih alternatif atau periksa EKG, kalium & magnesium.` }); }
	for (const d of uniq) { const hs = HERBS.filter((h) => h.sev === "mayor" && h.ids.includes(d.id)); if (hs.length) W.push({ lvl: "blue", cat: "Herbal & makanan", t: `${d.name}: tanyakan ${hs.map((h) => h.name.toLowerCase()).join(", ")} — ${hs[0].act}` }); }
	for (const d of uniq) { const n = los.filter((o) => o.d?.id === d.id).length; if (n > 1) W.push({ lvl: "amber", cat: "Duplikasi", t: `${d.name} ditulis ${n}× dalam resep ini — pastikan disengaja (mis. sediaan berbeda) dan total dosis harian tidak berlebih.` }); }
	if (uniq.length) {
		const base = runCheck(hub, { pid: dr.pid, lines: uniq.map((d) => ({ id: d.id, reg: -1, dose: NaN, freq: NaN })), pt: { w: c.w, ageY: (c.ageM ?? 360) / 12, sex: dr.pt.sex, scr: c.pt.scr, preg: dr.pt.preg, lact: dr.pt.lact, allergy: dr.pt.allergy } } as Parameters<typeof runCheck>[1]);
		for (const w of base) { if (w.cat === "Ginjal" || w.cat === "Fornas") continue; if ((w.cat === "Kehamilan" || w.cat === "Menyusui") && w.lvl === "blue") continue; W.push({ lvl: w.lvl, cat: w.cat, t: w.t.replace(/\.\./g, ".") }); }
	}
	const lasaSeen = new Set<string>();
	const abxL = los.filter((o) => o.abx);
	for (const o of los) {
		const d = o.d; const k = o.l.k;
		if (!d) continue;
		// dosis maksimal
		const e = eff(o.l, d, c);
		const reg = d.regs[o.l.reg ?? -1] ?? autoReg(d, c.pt)?.reg;
		if (reg && !o.l.auto && o.units !== null && e.unit !== "x") {
			const cc = calc(reg, c.pt);
			if (cc.ok && cc.hi && cc.hi.per > 0 && o.dose > cc.hi.per * 1.1) W.push({ lvl: "red", cat: "Dosis", k, t: `${d.name} ${nf(o.dose)} ${o.unit}/kali melebihi dosis lazim maksimal ${nf(cc.hi.per)} ${cc.unit}.` });
			if (reg.maxDay && o.freq > 0 && o.dose * o.freq > reg.maxDay * 1.0001) W.push({ lvl: "red", cat: "Dosis", k, t: `${d.name}: total ${nf(o.dose * o.freq)} ${o.unit}/hari melebihi maksimal ${nf(reg.maxDay)}/hari.` });
		}
		// ginjal
		if (o.renal) {
			if (o.renal.avoid) W.push({ lvl: "red", cat: "Ginjal", k, t: `${d.name} — ${o.renal.t}.` });
			else if (o.renalOn) W.push({ lvl: "blue", cat: "Ginjal", k, t: `${d.name} disesuaikan otomatis (${c.crLbl} ${nf(c.cr)}): ${o.renal.t}.` });
			else W.push({ lvl: "amber", cat: "Ginjal", k, t: `${d.name} perlu disesuaikan (${c.crLbl} ${nf(c.cr)}): ${o.renal.t}.`, act: o.l.r ? undefined : [["Sesuaikan otomatis", () => { dr.renalAuto = true; sv(hub); rerender(); }]] });
		} else if (c.cr > 0 && c.cr < 60 && d.renal) W.push({ lvl: c.cr < 30 && !DOSIS_TETAP.test(d.renal) ? "amber" : "blue", cat: "Ginjal", k, t: `${d.name} — ${d.renal}` });
		// hati (Child-Pugh)
		if (o.hep) {
			const cls = cpOf(c.hub, dr.pid);
			if (o.hep.avoid) W.push({ lvl: "red", cat: "Hati", k, t: `${d.name} — Child-Pugh ${cls}: ${o.hep.t}.` });
			else if (o.hepOn) W.push({ lvl: "blue", cat: "Hati", k, t: `${d.name} disesuaikan otomatis (Child-Pugh ${cls}): ${o.hep.t}.` });
			else W.push({ lvl: "amber", cat: "Hati", k, t: `${d.name} — Child-Pugh ${cls}: ${o.hep.t}.` });
		}
		// kehamilan & menyusui: tombol ganti
		if (dr.pt.preg) { const pc = pregCat(d); const alt = RD.PREG_ALT[d.id]; if (alt && (pc === "kontra" || pc === "hindari" || alt.t)) W.push({ lvl: "red", cat: "Kehamilan", k, t: `${d.name}: ${alt.t ?? "hindari pada kehamilan."}`, act: altBtns(o, alt.alt) }); }
		if (dr.pt.lact) { const lc = lactCat(d); const alt = RD.LACT_ALT[d.id]; if (alt && (lc === "kontra" || lc === "hindari" || alt.t)) W.push({ lvl: "amber", cat: "Menyusui", k, t: `${d.name}: ${alt.t ?? "hindari saat menyusui."}`, act: altBtns(o, alt.alt) }); }
		// lansia
		if (c.old && RD.BEERS[d.id]) W.push({ lvl: "amber", cat: "Lansia (Beers)", k, t: `${d.name} — ${RD.BEERS[d.id]}`, act: altBtns(o, d.id === "ctm" || d.id === "difenhidramin" || d.id === "deksklorfeniramin" ? ["setirizin", "loratadin"] : d.id === "glibenklamid" ? ["gliklazid", "metformin"] : ["ibuprofen", "mefenamat", "diklofenak", "meloksikam", "naproksen", "piroksikam", "ketorolak"].includes(d.id) ? ["paracetamol"] : []) });
		// penanda khusus
		if (o.narko) W.push({ lvl: "amber", cat: "Narkotika", k, t: `${d.name} (narkotika): resep asli, tidak boleh iter/kopi, jumlah ditulis angka & huruf, cantumkan alamat pasien, tanda tangan lengkap (bukan paraf).` });
		if (o.psiko) W.push({ lvl: "amber", cat: "Psikotropika", k, t: `${d.name} (psikotropika): tidak boleh diulang (iter), jumlah ditulis angka & huruf, tanda tangan lengkap.` });
		if (RD.OOT.has(d.id)) W.push({ lvl: "blue", cat: "Obat-obat tertentu", k, t: `${d.name} termasuk obat-obat tertentu yang sering disalahgunakan (PerBPOM 10/2019) — resepkan seperlunya.` });
		if (RD.HIGH_ALERT[d.id]) W.push({ lvl: "amber", cat: "High-alert", k, t: `${d.name}: ${RD.HIGH_ALERT[d.id]}` });
		for (const [a, b, tm] of RD.LASA) {
			if (d.id !== a && d.id !== b) continue;
			const other = d.id === a ? b : a;
			const key = [a, b].sort().join("|");
			if (lasaSeen.has(key)) continue;
			lasaSeen.add(key);
			if (ds.some((x) => x.id === other)) W.push({ lvl: "red", cat: "LASA", t: `${tm}: dua obat bernama mirip dalam satu resep — tulis huruf kapital pembeda & periksa ulang.` });
			else W.push({ lvl: "blue", cat: "LASA", k, t: `Nama mirip: ${tm}. Tulis jelas agar tidak tertukar.` });
		}
		// makanan
		if (RD.FOOD[d.id]) W.push({ lvl: "blue", cat: "Makanan", k, t: `${d.name}: ${RD.FOOD[d.id]}` });
		// stok
		const st = s.stock[d.id];
		if (st === "habis") { const alt = c.D.filter((x) => x.id !== d.id && x.cls === d.cls && s.stock[x.id] !== "habis" && x.preps.some((p) => ORALF.has(p.form)) === d.preps.some((p) => ORALF.has(p.form))).map((x) => x.id); W.push({ lvl: "amber", cat: "Stok", k, t: `${d.name} ditandai HABIS di stok klinik.`, act: altBtns(o, alt) }); }
		else if (st === "sedikit") W.push({ lvl: "blue", cat: "Stok", k, t: `${d.name}: stok tinggal sedikit.` });
		// Fornas
		const fn = fornasOf(hub, d.id);
		if (fn === "x" || fn === "FKRTL") { const alt = c.D.filter((x) => x.id !== d.id && x.cls === d.cls && fornasOf(hub, x.id) === "FKTP").map((x) => x.id); W.push({ lvl: "blue", cat: "Fornas", k, t: fn === "x" ? `${d.name} tidak termasuk Fornas (non-formularium di faskes Anda).` : `${d.name}: Fornas hanya untuk FKRTL (rumah sakit).`, act: altBtns(o, alt) }); }
		// puyer: tidak boleh digerus
		if (o.l.pg || o.puyer) {
			const n0 = d.name.toLowerCase().split(/[\s/(]/)[0];
			const cr = CRUSH.find((x) => x[0].toLowerCase().startsWith(n0));
			if (cr) W.push({ lvl: "red", cat: "Puyer", k, t: `${d.name} tidak boleh digerus: ${cr[1]}. Alternatif: ${cr[2]}.` });
			if (o.form === "kap") W.push({ lvl: "amber", cat: "Puyer", k, t: `${d.name} sediaan kapsul — pastikan isi kapsul boleh dibuka/dicampur.` });
		}
	}
	// puyer campuran
	const groups = [...new Set(los.map((o) => o.l.pg).filter((x): x is string => !!x))];
	for (const g of groups) {
		const grp = los.filter((o) => o.l.pg === g);
		if (grp.length === 1) W.push({ lvl: "blue", cat: "Puyer", t: `Puyer ${g} hanya berisi satu obat — gabungkan dengan obat lain atau hapus grup.` });
		if (new Set(grp.map((o) => `${o.freq}|${o.l.days}`)).size > 1) W.push({ lvl: "amber", cat: "Puyer", t: `Puyer ${g}: frekuensi/lama berbeda antarobat — hanya obat dengan jadwal sama yang boleh dicampur (dipakai aturan obat pertama).` });
		if (grp.length > 4) W.push({ lvl: "amber", cat: "Puyer", t: `Puyer ${g} berisi ${grp.length} obat — sulit diatur dosisnya; batasi ± 3 obat per puyer.` });
	}
	// antibiotik
	const dxs = dxLabel(dr);
	if (abxL.length >= 2 && !/pylori|tb|tuberkulosis|kusta|lepra/i.test(dxs)) W.push({ lvl: "amber", cat: "Antibiotik", t: `Dua antibiotik sekaligus (${abxL.map((o) => o.l.name).join(" + ")}) — pastikan ada indikasi kombinasi (mis. H. pylori, TB, PID).` });
	if (abxL.length) {
		const nx = RD.NO_ABX.find(([re]) => re.test(dxs) && !/pneumonia|disentri|kolera/i.test(dxs));
		if (nx) W.push({ lvl: "amber", cat: "Antibiotik", t: nx[1] });
		const du = RD.ABX_DUR.find(([re]) => re.test(dxs));
		if (du) {
			const off = abxL.filter((o) => o.l.days !== du[3] && du[3] < 100);
			W.push({ lvl: off.length ? "amber" : "blue", cat: "Antibiotik", t: `Durasi standar ${du[1]}: ${du[2]}.`, act: off.length ? [[`Set ${du[3]} hari`, () => { for (const o of off) { o.l.days = du[3]; delete o.l.qty; } sv(hub); rerender(); }]] : undefined });
		} else for (const o of abxL) if (o.freq > 0 && o.l.days < 3) W.push({ lvl: "amber", cat: "Antibiotik", k: o.l.k, t: `${o.l.name} hanya ${o.l.days} hari — terlalu singkat untuk sebagian besar infeksi (kecuali regimen dosis tunggal).` });
	}
	if (dr.iter > 0 && los.some((o) => o.narko || o.psiko)) W.push({ lvl: "red", cat: "Iter", t: "Resep berisi narkotika/psikotropika tidak boleh diberi iter." });
	if (c.wAuto && los.some((o) => o.l.auto)) W.push({ lvl: "amber", cat: "BB", t: `BB belum diisi — dosis anak memakai perkiraan dari usia (± ${nf(c.w)} kg). Timbang pasien agar dosis tepat.` });
	const perKg = c.type === "dewasa" && !(toNum(dr.pt.w) > 0) ? los.filter((o) => { const r = o.l.auto && o.d ? (o.l.rf ?? o.l.reg) !== undefined ? o.d.regs[(o.l.rf ?? o.l.reg)!] : autoReg(o.d, c.pt)?.reg : undefined; return r?.kind === "kg" || r?.kind === "kgday"; }) : []; if (perKg.length) W.push({ lvl: "red", cat: "BB", t: `Berat pasien belum diisi. Dosis per kg untuk ${perKg.map((o) => o.l.name).join(", ")} memakai anggapan 60 kg dan belum boleh dipakai.` });
	if (c.ageM === null && los.length) W.push({ lvl: "blue", cat: "Pasien", t: "Umur pasien belum diisi — dihitung sebagai dewasa 30 tahun." });
	const seen = new Set<string>();
	return W.filter((w) => (seen.has(w.t) ? false : (seen.add(w.t), true))).sort((a, b) => ({ red: 0, amber: 1, blue: 2 })[a.lvl] - ({ red: 0, amber: 1, blue: 2 })[b.lvl]);
}

// ================================================================== teks keluaran
export const docOf = (hub: HubView) => med(hub.plugin).doc ?? { name: "", sip: "", addr: "", city: "", phone: "" };
export const dName = (n: string) => (n ? (n.toLowerCase().startsWith("dr") ? n : `dr. ${n}`) : "dr. ……………………");
export function hashCode(s: string): string { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } let h2 = 0x12345; for (let i = s.length - 1; i >= 0; i--) { h2 = Math.imul(h2 ^ s.charCodeAt(i), 0x5bd1e995) >>> 0; } const x = (h.toString(36) + h2.toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(8, "7").slice(0, 8); return `${x.slice(0, 4)}-${x.slice(4)}`; }
export function rxPlain(hub: HubView, c: Ctx, blocks: Block[]): string {
	const doc = docOf(hub); const dr = c.dr; const W = 46;
	const center = (s: string) => " ".repeat(Math.max(0, Math.floor((W - s.length) / 2))) + s;
	const out = [center(dName(doc.name)), center(`SIP: ${doc.sip || "……………………"}`)];
	if (doc.addr) out.push(center(doc.addr));
	if (doc.phone) out.push(center(`Telp. ${doc.phone}`));
	out.push("─".repeat(W), `${doc.city || "…………"}, ${tglIndoLong()}`, "");
	if (dr.iter > 0) out.push(`iter ${dr.iter}×`);
	for (const b of blocks) { const [r1, ...rr] = b.r.split("\n"); out.push(`R/ ${r1}`, ...rr, `   ${b.s}`, `${" ".repeat(W - 6)}——∫`, ""); }
	out.push("─".repeat(W), `Pro    : ${dr.pt.name || "……………………"}`, `Umur   : ${dr.pt.age || "……"}${dr.pt.w ? `      BB: ${dr.pt.w} kg` : c.wAuto ? `      BB: ± ${nf(c.w)} kg` : ""}`, `Alamat : ${dr.pt.addr || "……………………"}`);
	if (dr.note) out.push("", `Catatan: ${dr.note}`);
	return out.join("\n");
}
function verifyText(hub: HubView, c: Ctx, blocks: Block[]): { code: string; text: string } {
	const doc = docOf(hub); const dr = c.dr;
	const body = [`Tgl: ${isoDay()}`, `Dokter: ${dName(doc.name)}${doc.sip ? ` (SIP ${doc.sip})` : ""}`, `Pasien: ${dr.pt.name || "-"}${dr.pt.age ? `, ${dr.pt.age}` : ""}`, ...blocks.map((b, i) => `${i + 1}. ${b.r.replace(/\n\s*/g, " / ")} | ${b.s}`)].join("\n");
	const code = hashCode(body);
	const short = blocks.map((b) => b.los.map((o) => `${o.l.name.split(/[\s(]/)[0]} ${o.strength}`.trim()).join("+") + ` x${b.qty}`).join("; ");
	return { code, text: `MEDPRO-RESEP ${code}\n${isoDay()} ${dName(doc.name)}${doc.sip ? ` ${doc.sip}` : ""}\nPro: ${dr.pt.name || "-"}\n${short}`.slice(0, 380) };
}
const DAYS_TXT = (n: number) => (n >= 28 && n % 7 === 0 ? `${n / 7} minggu` : `${n} hari`);
export function layLine(o: LO): string {
	if (o.form === "inj" || o.form === "inf") return o.lay;
	const when = o.freq <= 0 ? `bila perlu${o.l.prn ? ` (${o.l.prn})` : ""}${o.l.mk ? `, paling banyak ${fmtN(o.l.mk, 0)} kali dalam 24 jam` : ""}` : o.l.iv ? `setiap ${fmtN(o.l.iv, 0)} jam` : o.freq < 1 ? "1 kali setiap 2 hari" : `${fmtN(o.freq, 0)} kali sehari${o.slots.length ? ` (${o.slots.join(", ").toLowerCase()})` : ""}`;
	return `${o.lay}, ${when}${o.mealTxt ? `, ${o.mealTxt}` : ""}${o.l.days && o.freq > 0 ? `, selama ${DAYS_TXT(o.l.days)}` : ""}${o.l.note ? ` — ${o.l.note}` : ""}`;
}
export function waText(hub: HubView, c: Ctx, los: LO[]): string {
	const dr = c.dr; const fk = faskes(hub);
	const L: string[] = [`Halo ${dr.pt.name || "Bapak/Ibu"} 👋`, `Berikut cara minum obat dari ${dName(docOf(hub).name)}${fk.name ? ` (${fk.name})` : ""}${dr.dx ? ` untuk ${dxLabel(dr)}` : ""}:`, ""];
	los.forEach((o, i) => {
		L.push(`${i + 1}. *${o.l.name}${o.strength ? ` ${o.strength}` : ""}*`);
		L.push(`   ${layLine(o)}`);
		if (o.abx && o.freq > 0) L.push("   ⚠️ Antibiotik: *habiskan* walaupun sudah merasa sehat.");
		if (o.d && RD.FOOD[o.d.id]) L.push(`   🍽️ ${RD.FOOD[o.d.id]}`);
	});
	L.push("", "Simpan obat di tempat sejuk, jauh dari jangkauan anak.", "", "⚠️ *Segera kembali/ke IGD bila:*", ...DANGER.slice(0, 4).map((d) => `• ${d}`));
	if (dr.ctrl) L.push("", `📅 Kontrol: ${dr.ctrl}`);
	if (fk.phone) L.push(`📞 ${fk.phone}`);
	L.push("", "Semoga lekas sembuh 🙏");
	return L.join("\n");
}

// ================================================================== PDF resep (QR + tanda tangan)
function qrDraw(c: ReturnType<typeof newPdf>, text: string, x: number, y: number, size: number) {
	const q = qrcode(0, "L"); q.addData(unescape(encodeURIComponent(text))); q.make();
	const n = q.getModuleCount(); const m = size / n;
	c.doc.setFillColor(0, 0, 0);
	for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.doc.rect(x + k * m, y + r * m, m + 0.02, m + 0.02, "F");
}
export function rxPdf(hub: HubView, ctx: Ctx, blocks: Block[]) {
	const s = rxs(hub); const doc = docOf(hub); const dr = ctx.dr;
	const c = newPdf((s as RS & { paper?: string }).paper === "a4" ? "a4" : "a5"); const { doc: P, W, M } = c; // ukuran kertas dipilih pengguna
	kop(c, dName(doc.name), [`SIP: ${doc.sip || "……………………"}`, [doc.addr, doc.phone ? `Telp. ${doc.phone}` : ""].filter(Boolean).join(" · ")]);
	P.setFont("helvetica", "normal"); P.setFontSize(9);
	P.text(pdfSafe(`${doc.city || "…………"}, ${tglIndoLong()}`), W - M, c.y + 2, { align: "right" });
	c.y += 8;
	if (dr.iter > 0) { P.setFont("helvetica", "bolditalic"); P.setFontSize(10); P.text(`iter ${dr.iter}x`, M, c.y + 2); c.y += 6; }
	const xR = M + 9, wR = W - M - xR - 8;
	for (const b of blocks) {
		const [r1, ...rr] = b.r.split("\n").map((x) => x.trim());
		const need = measure(c, r1, wR, 10.5, "bold") + rr.reduce((a, x) => a + measure(c, x, wR, 9.5), 0) + measure(c, b.s, wR, 10, "italic") + 6;
		if (c.y + need > c.H - 46) { P.addPage(); c.y = M; }
		P.setFont("times", "bolditalic"); P.setFontSize(15); P.text("R/", M, c.y + 5);
		const y0 = c.y;
		c.y += para(c, r1, xR, wR, 10.5, "bold");
		for (const x of rr) c.y += para(c, x, x.startsWith("m.f.") ? xR + 4 : xR, wR, 9.5);
		if (b.los.some((o) => o.narko)) { P.setDrawColor(220, 38, 38); P.setLineWidth(0.6); P.line(xR, y0 + 5.6, xR + Math.min(wR, P.getTextWidth(pdfSafe(r1)) + 2), y0 + 5.6); P.setDrawColor(0); }
		c.y += para(c, b.s, xR + 2, wR - 2, 10, "italic");
		P.setLineWidth(0.25); P.line(W - M - 22, c.y + 1.5, W - M - 4, c.y + 1.5);
		P.setFont("times", "italic"); P.setFontSize(12); P.text("f", W - M - 3, c.y + 2.2);
		c.y += 6;
	}
	if (dr.note) { c.y += para(c, `Catatan: ${dr.note}`, M, W - 2 * M, 8.5, "italic") + 1; }
	if (c.y > c.H - 46) { P.addPage(); c.y = M; }
	c.y = Math.max(c.y + 2, c.H - 44);
	// tanda tangan
	const sx = W - M - 40;
	let inked = false;
	if (s.useSig && s.sig) { try { P.addImage(s.sig, "PNG", sx, c.y - 19, 38, 15); inked = true; } catch { /* */ } }
	if (!inked) inked = drawInk(c, W - M - 36, c.y - 19, 34, 15);
	P.setFont("helvetica", "normal"); P.setFontSize(7.5);
	if (inked) P.text(pdfSafe(dName(doc.name)), W - M - 2, c.y - 2.5, { align: "right" });
	// QR verifikasi
	const v = verifyText(hub, ctx, blocks);
	if (s.qr) { qrDraw(c, v.text, W - M - 24, c.y + 1.5, 23); }
	P.setLineWidth(0.3); P.line(M, c.y, W - M, c.y); c.y += 2;
	const kv = (k: string, val: string) => { P.setFont("helvetica", "bold"); P.setFontSize(9.5); P.text(k, M, c.y + 3.5); P.setFont("helvetica", "normal"); P.text(pdfSafe(": " + val), M + 15, c.y + 3.5); c.y += 5; };
	kv("Pro", dr.pt.name || "……………………");
	kv("Umur", `${dr.pt.age || "……"}${dr.pt.w ? `      BB: ${dr.pt.w} kg` : ctx.wAuto ? `      BB: ± ${nf(ctx.w)} kg` : ""}`);
	kv("Alamat", dr.pt.addr || "……………………");
	P.setFont("helvetica", "italic"); P.setFontSize(7); P.setTextColor(110);
	P.text(pdfSafe([dr.dx ? `Dx: ${dxLabel(dr)}` : "", s.qr ? `Kode verifikasi: ${v.code}` : "", signExtra()].filter(Boolean).join(" · ")), M, c.H - 9);
	P.text(pdfSafe(dr.iter > 0 ? `Resep boleh diulang ${dr.iter} kali.` : "Resep tidak boleh diulang tanpa resep baru (n.i.). Pindai QR untuk mencocokkan isi resep."), M, c.H - 6);
	P.setTextColor(0);
	return c;
}

// ================================================================== etiket bergambar
const SLOT_IC: Record<string, string> = { Pagi: "☀️", Siang: "🌤️", Sore: "🌇", Malam: "🌙" };
function etiketCanvas(hub: HubView, c: Ctx, los: LO[]): HTMLCanvasElement {
	const Wd = 720, Hh = 330, gap = 18;
	const cv = document.createElement("canvas");
	cv.width = Wd; cv.height = Math.max(1, los.length) * (Hh + gap) + 10;
	const g = cv.getContext("2d")!;
	g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
	const fk = faskes(hub); const doc = docOf(hub);
	const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
	const fit = (t: string, max: number) => { let s = t; while (g.measureText(s).width > max && s.length > 4) s = s.slice(0, -2); return s === t ? t : s + "…"; };
	// 4.7: gambar takaran (tablet/kapsul/supositoria utuh-terbelah, sendok sirup, bungkus puyer, tube salep, tetes)
	const drawDose = (o: LO, x: number, y: number, w: number, h: number): boolean => {
		const cx = x + w / 2, cy = y + h / 2 - 8; g.save(); g.lineWidth = 2.5; g.strokeStyle = "#64748b"; let ok = true;
		if (o.puyer) {
			g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(cx - 38, cy - 24); g.lineTo(cx + 38, cy - 24); g.lineTo(cx + 38, cy + 24); g.lineTo(cx - 38, cy + 24); g.closePath(); g.fill(); g.stroke();
			g.beginPath(); g.moveTo(cx - 38, cy - 24); g.lineTo(cx, cy + 2); g.lineTo(cx + 38, cy - 24); g.stroke();
		} else if (o.units !== null && ["tab", "kap", "supp"].includes(o.sd.k)) {
			const u = o.units, whole = Math.floor(u + 1e-9), fr = u - whole; const n = whole + (fr > 0.01 ? 1 : 0); const show = Math.min(Math.max(n, 1), 4); const sp = 40, st = cx - ((show - 1) * sp) / 2;
			for (let k = 0; k < show; k++) {
				const px = st + k * sp; const part = k === show - 1 && fr > 0.01 && n <= 4 ? fr : 1;
				if (o.sd.k === "kap") { g.fillStyle = "#f472b6"; rr(px - 19, cy - 9, 22, 18, 9); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; rr(px - 3, cy - 9, 22, 18, 9); g.fill(); g.stroke(); }
				else if (o.sd.k === "supp") { g.fillStyle = "#fef3c7"; g.beginPath(); g.moveTo(px - 9, cy + 16); g.lineTo(px - 9, cy - 6); g.quadraticCurveTo(px, cy - 30, px + 9, cy - 6); g.lineTo(px + 9, cy + 16); g.closePath(); g.fill(); g.stroke(); }
				else {
					g.fillStyle = "#ffffff";
					if (part >= 0.99) { g.beginPath(); g.arc(px, cy, 17, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(px - 10, cy); g.lineTo(px + 10, cy); g.stroke(); }
					else { g.beginPath(); g.moveTo(px, cy); g.arc(px, cy, 17, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * part); g.closePath(); g.fill(); g.stroke(); g.setLineDash([4, 4]); g.beginPath(); g.arc(px, cy, 17, Math.PI / 2 + Math.PI * 2 * part, Math.PI * 2.5); g.stroke(); g.setLineDash([]); }
				}
			}
			if (n > 4) { g.fillStyle = "#0f172a"; g.font = "bold 18px sans-serif"; g.textAlign = "center"; g.fillText(`× ${n}`, cx + 2 * sp + 8, cy + 6); g.textAlign = "left"; }
		} else if (o.ml !== null && ["syr", "susp"].includes(o.sd.k)) {
			const n = Math.min(3, Math.max(1, Math.ceil(o.ml / 5 - 0.01))); const sp = 50, st = cx - ((n - 1) * sp) / 2;
			for (let k = 0; k < n; k++) { const px = st + k * sp; const fill = Math.min(1, Math.max(0, o.ml / 5 - k)); g.fillStyle = "#e2e8f0"; g.beginPath(); g.ellipse(px, cy, 20, 13, 0, 0, Math.PI * 2); g.fill(); g.stroke(); if (fill > 0) { g.fillStyle = "#fb923c"; g.beginPath(); g.ellipse(px, cy + 2, 16 * Math.sqrt(fill), 10 * Math.sqrt(fill), 0, 0, Math.PI * 2); g.fill(); } g.lineWidth = 5; g.beginPath(); g.moveTo(px + 18, cy - 6); g.lineTo(px + 30, cy - 24); g.stroke(); g.lineWidth = 2.5; }
		} else if (["krim", "salep", "gel", "losio", "pasta", "salepmata"].includes(o.sd.k)) {
			g.fillStyle = "#e0f2fe"; rr(cx - 40, cy - 14, 64, 28, 8); g.fill(); g.stroke(); g.fillStyle = "#1d4ed8"; rr(cx + 24, cy - 9, 16, 18, 4); g.fill(); g.stroke();
		} else if (["mata", "telinga", "hidung", "drop"].includes(o.sd.k)) {
			const n = Math.min(3, Math.max(1, Math.round(o.dose || 1)));
			for (let k = 0; k < n; k++) { const px = cx - (n - 1) * 16 + k * 32; g.fillStyle = "#38bdf8"; g.beginPath(); g.moveTo(px, cy - 18); g.quadraticCurveTo(px + 14, cy + 2, px, cy + 12); g.quadraticCurveTo(px - 14, cy + 2, px, cy - 18); g.fill(); g.stroke(); }
		} else ok = false;
		g.restore();
		if (ok) { g.fillStyle = "#334155"; g.font = "bold 16px sans-serif"; g.textAlign = "center"; g.fillText(fit(o.lay, w), cx, y + h - 4); g.textAlign = "left"; }
		return ok;
	};
	los.forEach((o, i) => {
		const y = 5 + i * (Hh + gap);
		const luar = isLuar(o); const hc = luar ? "#1d4ed8" : "#0f766e";
		rr(6, y, Wd - 12, Hh, 22); g.fillStyle = luar ? "#eff6ff" : "#ffffff"; g.fill(); g.lineWidth = 3; g.strokeStyle = o.abx ? "#dc2626" : hc; g.stroke();
		rr(6, y, Wd - 12, 54, 22); g.fillStyle = hc; g.fill(); g.fillRect(6, y + 30, Wd - 12, 24);
		const pic = drawDose(o, Wd - 200, y + 62, 170, 104); const tw = pic ? Wd - 250 : Wd - 60;
		g.fillStyle = "#fff"; g.font = "bold 22px sans-serif"; g.fillText(fit(fk.name || dName(doc.name), 470), 26, y + 35);
		g.font = "18px sans-serif"; g.textAlign = "right"; g.fillText(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }), Wd - 26, y + 35); g.textAlign = "left";
		g.fillStyle = hc; g.font = "bold 16px sans-serif"; g.fillText(luar ? "OBAT LUAR" : "OBAT DALAM", 26, y + 84); const kw = g.measureText(luar ? "OBAT LUAR" : "OBAT DALAM").width;
		g.fillStyle = "#334155"; g.font = "20px sans-serif"; g.fillText(fit(`· Untuk: ${c.dr.pt.name || "……………"}`, tw - kw - 10), 26 + kw + 8, y + 86);
		g.fillStyle = "#0f172a"; g.font = "bold 30px sans-serif"; g.fillText(fit(`${o.d ? baseName(o.l.name) : o.l.name}${o.strength ? ` ${o.strength}` : ""}`, tw), 26, y + 126);
		g.font = "22px sans-serif"; g.fillStyle = "#1e293b"; g.fillText(fit(`Sekali ${luar ? "pakai" : "minum"}: ${o.lay}`, tw), 26, y + 160);
		const slots = ["Pagi", "Siang", "Sore", "Malam"]; const bw = (Wd - 12 - 40 - 3 * 12) / 4;
		if (o.freq > 0) slots.forEach((sl, j) => {
			const x = 26 + j * (bw + 12), on = o.slots.includes(sl);
			rr(x, y + 176, bw, 74, 14); g.fillStyle = on ? (o.abx ? "#fee2e2" : luar ? "#dbeafe" : "#ccfbf1") : "#f1f5f9"; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? (o.abx ? "#dc2626" : luar ? "#1d4ed8" : "#0d9488") : "#cbd5e1"; g.stroke();
			g.globalAlpha = on ? 1 : 0.35; g.font = "28px sans-serif"; g.textAlign = "center"; g.fillText(SLOT_IC[sl], x + bw / 2, y + 210);
			g.font = on ? "bold 18px sans-serif" : "18px sans-serif"; g.fillStyle = on ? "#0f172a" : "#94a3b8"; g.fillText(on ? `${sl} ✓` : sl, x + bw / 2, y + 238); g.globalAlpha = 1; g.textAlign = "left";
		});
		else { rr(26, y + 176, Wd - 64, 74, 14); g.fillStyle = "#fef3c7"; g.fill(); g.fillStyle = "#92400e"; g.font = "bold 22px sans-serif"; g.fillText(fit(`Bila perlu${o.l.note ? `: ${o.l.note}` : ""}`, Wd - 100), 44, y + 222); }
		g.font = "20px sans-serif"; g.fillStyle = "#334155";
		const info = [o.mealTxt ? `🍽️ ${o.mealTxt}` : "", o.freq > 0 && o.l.days ? `⏳ ${DAYS_TXT(o.l.days)}` : "", o.abx && o.freq > 0 ? "❗ HABISKAN" : ""].filter(Boolean).join("   ");
		g.fillText(fit(info, Wd - 60), 26, y + 284);
		const fd = o.d ? RD.FOOD[o.d.id] : ""; if (fd) { g.font = "16px sans-serif"; g.fillStyle = "#64748b"; g.fillText(fit(fd.split(/(?<=\.)\s/)[0], Wd - 60), 26, y + 312); }
	});
	return cv;
}
function etiketPdf(hub: HubView, c: Ctx, los: LO[]) {
	const p = newPdf("a4"); const { doc: P, M, W } = p;
	const bw = (W - 2 * M - 6) / 2, bh = 62; let col = 0, y = M;
	const fk = faskes(hub);
	for (const o of los) {
		if (y + bh > p.H - M) { P.addPage(); y = M; }
		const x = M + col * (bw + 6);
		const tone: [number, number, number] = o.abx ? [220, 38, 38] : [13, 148, 136];
		P.setDrawColor(...tone); P.setLineWidth(0.6); P.roundedRect(x, y, bw, bh, 3, 3, "S");
		P.setFillColor(...tone); P.rect(x, y, bw, 8, "F");
		P.setTextColor(255); P.setFont("helvetica", "bold"); P.setFontSize(8.5); P.text(pdfSafe((fk.name || dName(docOf(hub).name)).slice(0, 48)), x + 3, y + 5.4);
		P.setFont("helvetica", "normal"); P.text(tglIndoLong(), x + bw - 3, y + 5.4, { align: "right" });
		P.setTextColor(60); P.setFontSize(8.5); P.text(pdfSafe(`Untuk: ${c.dr.pt.name || "....................."}`), x + 3, y + 13);
		P.setTextColor(0); P.setFont("helvetica", "bold"); P.setFontSize(11.5); P.text(pdfSafe(`${o.l.name}${o.strength ? ` ${o.strength}` : ""}`.slice(0, 44)), x + 3, y + 19.5);
		P.setFont("helvetica", "normal"); P.setFontSize(9); P.text(pdfSafe(`Sekali minum: ${o.lay}`.slice(0, 60)), x + 3, y + 25.5);
		const sw = (bw - 6 - 9) / 4;
		["Pagi", "Siang", "Sore", "Malam"].forEach((sl, j) => {
			const sx = x + 3 + j * (sw + 3), on = o.freq > 0 && o.slots.includes(sl);
			if (on) { P.setFillColor(o.abx ? 254 : 204, o.abx ? 226 : 251, o.abx ? 226 : 241); P.roundedRect(sx, y + 29, sw, 13, 2, 2, "F"); }
			P.setDrawColor(on ? tone[0] : 200, on ? tone[1] : 200, on ? tone[2] : 200); P.setLineWidth(0.4); P.roundedRect(sx, y + 29, sw, 13, 2, 2, "S");
			P.setTextColor(on ? 0 : 170); P.setFont("helvetica", on ? "bold" : "normal"); P.setFontSize(9); P.text(sl + (on ? " v" : ""), sx + sw / 2, y + 37, { align: "center" });
		});
		P.setTextColor(40); P.setFont("helvetica", "normal"); P.setFontSize(8.5);
		const info = o.freq <= 0 ? `Bila perlu${o.l.note ? `: ${o.l.note}` : ""}` : [o.abx ? "HABISKAN" : "", o.l.days ? `${DAYS_TXT(o.l.days)}` : "", o.mealTxt].filter(Boolean).join(" · ");
		P.text((P.splitTextToSize(pdfSafe(info), bw - 6) as string[])[0] ?? "", x + 3, y + 48);
		const fd = o.d ? RD.FOOD[o.d.id] : ""; if (fd) { P.setFontSize(7); P.setTextColor(110); const ln = P.splitTextToSize(pdfSafe(fd), bw - 6) as string[]; P.text(ln.slice(0, 2), x + 3, y + 53); }
		P.setTextColor(0);
		col = 1 - col; if (col === 0) y += bh + 6;
	}
	return p;
}
async function savePng(hub: HubView, cv: HTMLCanvasElement, base: string) {
	const blob = pngBlob(cv);
	const v = hub.plugin.app.vault; const dir = normalizePath(`${hub.plugin.data.settings.noteFolder || "MedPro"}/Resep/Etiket`);
	try { if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir); } catch { /* */ }
	const stamp = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace(/[T:]/g, "-");
	let path = normalizePath(`${dir}/${base.replace(/[\\/:*?"<>|#^[\]()]/g, "").slice(0, 50)} ${stamp}.png`);
	for (let i = 2; v.getAbstractFileByPath(path); i++) path = path.replace(/( \(\d+\))?\.png$/, ` (${i}).png`);
	await v.createBinary(path, await blob.arrayBuffer());
	new Notice("🖼️ Etiket disimpan: " + path);
	try { const file = new File([blob], "etiket-obat.png", { type: "image/png" }); const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean }; if (nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Etiket obat" }); } catch { /* dibatalkan */ }
}

// ================================================================== riwayat & favorit
export const cloneLines = (ls: PLine[]) => ls.map((l) => ({ ...l, k: uid() }));
export function pushHist(hub: HubView, c: Ctx, los: LO[], txt: string, quiet = false) {
	const s = rxs(hub); const dr = c.dr;
	if (!dr.lines.length) return;
	const last = s.hist[0];
	const entry: Hist = { id: uid(), t: Date.now(), pid: dr.pid, pname: dr.pt.name, dx: dxLabel(dr), dxId: dr.dxId, lines: cloneLines(dr.lines.map((l) => { const o = los.find((x) => x.l === l); return o && l.auto ? { ...l, dose: o.dose, unit: o.unit, freq: o.freq } : { ...l }; })), pt: { ...dr.pt }, txt, n: los.length, abx: los.some((o) => o.abx), inj: los.some((o) => o.form === "inj") };
	tandaiTersimpan(dr); if (last && last.txt === txt && Date.now() - last.t < 30 * 60e3) { last.t = Date.now(); sv(hub); return; }
	s.hist.unshift(entry); if (s.hist.length > 3000) { const P = new Set(cppt(hub).patients.map((x) => x.id)); s.hist = s.hist.filter((x, i) => i < 3000 || (x.pid && P.has(x.pid))); } // 10.1: resep milik pasien yang masih terdaftar tidak pernah dipotong
	sv(hub); if (dr.pid) siar("prescription:updated", { pid: dr.pid, vid: "", id: entry.id });
	if (!quiet) new Notice("🕘 Resep disimpan ke riwayat");
}
export function loadLines(hub: HubView, ls: PLine[], keepPt = true) {
	const s = rxs(hub); const dr = s.draft;
	if (!keepPt) dr.pt = newPt();
	dr.lines.push(...cloneLines(ls));
	s.tab = "tulis"; sv(hub);
}
/** Ubah item resep penyakit (database) menjadi baris editor; item statis diurai bila bisa (jumlah → lama hari). */
function fromItem(hub: HubView, it: RxItem, c: Ctx): PLine {
	const d = it.d ? c.D.find((x) => x.id === it.d) : undefined;
	const tailMeal = (s: string): Meal => (/a\.c\./.test(s) ? "sebelum" : /p\.c\./.test(s) ? "sesudah" : /d\.c\./.test(s) ? "bersama" : "-");
	if (d && it.kg) { const l = newLine(d, c, it.kg.prep, it.kg.days); if (it.kg.reg !== undefined) l.reg = it.kg.reg; const m = tailMeal(it.s); if (m !== "-") l.meal = m; if (/p\.r\.n/.test(it.s)) l.freq = 0; return l; }
	if (d) {
		const fq = it.s.match(/(\d+)\s*dd/); const freq = fq ? +fq[1] : /p\.r\.n/.test(it.s) ? 0 : NaN;
		const pi = d.preps.findIndex((p) => p.mg && new RegExp(`\\b${String(p.mg).replace(".", "[.,]")}\\s*(mg|g)`, "i").test(it.r));
		const um = it.s.match(/(?:tab|caps|kap)\s*([IVX]+)?\s*(½)?/i);
		const qm = it.r.match(/No\.\s*([IVXLC]+)/);
		if (pi >= 0 && um && (um[1] || um[2]) && qm && isFinite(freq)) {
			const units = (um[1] ? fromRoman(um[1]) : 0) + (um[2] ? 0.5 : 0); const qty = fromRoman(qm[1]);
			const days = freq > 0 ? Math.max(1, Math.round(qty / (units * freq))) : 3;
			let meal: Meal = tailMeal(it.s); if (meal === "-") { try { meal = timingOf(d).meal as Meal; } catch { /* */ } }
			const note = (it.s.match(/\(([^)]*)\)/)?.[1] ?? "").replace(/habiskan/i, "").trim();
			return { k: uid(), d: d.id, name: d.name, prep: pi, dose: units * (d.preps[pi].mg ?? 0), unit: "mg", freq, days, meal, auto: false, note: note || undefined, hs: /h\.s\./.test(it.s) };
		}
		return { k: uid(), d: d.id, name: d.name, prep: Math.max(0, pi), dose: d.preps[Math.max(0, pi)]?.mg ?? 1, unit: "mg", freq: isFinite(freq) ? freq : 1, days: 3, meal: tailMeal(it.s), r: it.r, s: it.s, auto: false };
	}
	return { k: uid(), name: it.r.split(/\s+/).slice(0, 2).join(" "), prep: -1, dose: 1, unit: "x", freq: 1, days: 3, meal: "-", r: it.r, s: it.s, form: "lain", auto: false };
}
function fromRoman(s: string): number { const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; let n = 0; for (let i = 0; i < s.length; i++) { const a = v[s[i]] ?? 0, b = v[s[i + 1]] ?? 0; n += a < b ? -a : a; } return n; }
/** Dipakai halaman penyakit: muat resep panduan ke editor. */
/** Singkatan & istilah lama yang sering dipakai di resep (dicari selain nama penyakit). */
export const DX_ALIAS: [RegExp, string[]][] = [
	[/\bht\b|darah tinggi/, ["hipertensi", "hipertensi-penyulit"]], [/vascular|vaskular head|nyeri kepala vaskular/, ["migren", "cluster-headache"]], [/\bvertigo\b/, ["bppv"]],
	[/\bdm\b|kencing manis|gula/, ["dm2", "dm1"]], [/\bgea\b|mencret/, ["diare-akut"]], [/\bisk\b|uti\b/, ["isk"]], [/maag|\bsindrom dispepsia\b/, ["dispepsia"]], [/\bispa\b|selesma|pilek/, ["rinitis-akut"]],
	[/\boa\b/, ["osteoartritis"]], [/asam urat/, ["gout"]], [/kolesterol/, ["dislipidemia"]], [/\btth\b|tegang/, ["tth"]],
];
/** Gabungkan baris resep; obat yang sama (zat aktif sama) tidak diduplikasi. */
function mergeLines(dr: Draft, ls: PLine[], from: string): { added: number; skipped: string[] } {
	let added = 0; const skipped: string[] = [];
	for (const l of ls) {
		const dup = l.d ? dr.lines.find((x) => x.d === l.d) : dr.lines.find((x) => !x.d && x.name && x.name.toLowerCase() === l.name.toLowerCase());
		if (dup) { skipped.push(l.name.replace(/\s*\(.*\)$/, "")); if (dup.from && !dup.from.includes(from)) dup.from = `${dup.from} + ${from}`; continue; }
		l.from = from; dr.lines.push(l); added++;
	}
	return { added, skipped };
}
/** Pilih resep panduan yang paling cocok dengan pasien (anak/dewasa). */
export function bestTpl(d: Disease, type: "anak" | "dewasa"): number { const i = d.rx.findIndex((r) => (r.who === "anak") === (type === "anak")); return i >= 0 ? i : 0; }
/** 3.8: buka Tulis Resep dari kunjungan IGD/Poli — pasien & semua diagnosis terisi, template dimuat. */
export function rxFromVisit(hub: HubView, o: { pid: string; name: string; age: string; sex: "L" | "P"; w: string; allergy: string; dx: { name: string; icd: string; id?: string }[] }) {
	// 10.1: draf yang sudah berisi tidak lagi ditimpa. Draf pasien yang sama dilanjutkan, draf lain diparkir.
	const s = rxs(hub); if (o.pid) pakaiPasien(hub, o.pid, { diam: true }); if (!(o.pid && s.draft.pid === o.pid && s.draft.lines.length)) { parkAndNew(hub); s.draft.pid = o.pid; s.draft.pt = { ...newPt(), name: o.name, age: o.age, sex: o.sex, w: o.w, allergy: o.allergy }; }
	const d = s.draft; s.tab = "tulis"; let n = 0;
	for (const x of o.dx) {
		const dz = x.id ? DISEASES.find((z) => z.id === x.id) : DISEASES.find((z) => z.name.toLowerCase() === x.name.toLowerCase());
		addDx(d, { name: x.name, id: dz?.id ?? x.id ?? "", icd: x.icd || dz?.icd || "" });
		if (dz?.rx?.length) n++;
	}
	hub.plugin.requestSave(); hub.navigate("medresep");
	// 10.1: obat tidak dimuat sendiri dari diagnosis; dokter memilihnya dari tombol Resep panduan.
	new Notice(n ? "Resep dibuka dengan data pasien dan diagnosis. Obat panduan ada di tombol Resep panduan." : "Resep dibuka dengan data pasien dan diagnosis.");
}
/** Resep terakhir pasien hari ini (untuk ringkasan kunjungan). */
export function rxTodayFor(hub: HubView, pid: string): string {
	const d0 = new Date(); d0.setHours(0, 0, 0, 0);
	const h = rxs(hub).hist.find((x) => x.pid === pid && x.t >= d0.getTime());
	return h?.txt ?? "";
}
export function loadTemplate(hub: HubView, d: Disease, idx: number, quiet = false): { added: number; skipped: string[] } | undefined {
	const s = rxs(hub); const dr = s.draft;
	const rx = d.rx[idx]; if (!rx) return undefined;
	const c = ctxOf(hub, dr);
	const { added, skipped } = mergeLines(dr, rx.items.map((it) => fromItem(hub, it, c)), d.name);
	addDx(dr, { name: d.name, id: d.id, icd: d.icd ?? "" });
	if (rx.note) dr.note = dr.note ? (dr.note.includes(rx.note) ? dr.note : `${dr.note}\n${rx.note}`) : rx.note;
	s.tab = "tulis"; sv(hub);
	if (!quiet) {
		if (hub.page === "medresep") rerender(hub); else hub.navigate("medresep");
		new Notice(`📝 ${rx.label}: ${added} obat dimuat${skipped.length ? ` · dilewati (sudah ada): ${skipped.join(", ")}` : ""}`);
	}
	return { added, skipped };
}

/** 4.4: tambahkan satu obat (dengan sediaan tertentu) ke resep yang sedang ditulis. */
export function addDrugToRx(hub: HubView, id: string, prep?: number, go = false) {
	const s = rxs(hub); fillFromActive(hub, s.draft);
	const d = allDrugs(hub.plugin).find((x) => x.id === id); if (!d) return;
	if (s.draft.lines.some((l) => l.d === id && (prep === undefined || l.prep === prep))) { new Notice(`${d.name} sudah ada di resep`); if (go) hub.navigate("medresep"); return; }
	const ln = newLine(d, ctxOf(hub, s.draft), prep);
	s.draft.lines.push(ln); s.tab = "tulis"; s.panel = "open:" + ln.k; sv(hub); play("click");
	if (go) hub.navigate("medresep");
	else new Notice(`📝 ${d.name}${prep !== undefined && d.preps[prep] ? ` (${d.preps[prep].label})` : ""} masuk resep — total ${s.draft.lines.length} obat. Buka menu Resep untuk melanjutkan.`);
}
/** Jumlah obat di resep yang sedang ditulis. */
export const rxCount = (hub: HubView) => rxs(hub).draft.lines.length;
/** 4.4: resep panduan terbaik untuk pasien aktif dari halaman penyakit. */
export function rxForDisease(hub: HubView, d: Disease) {
	const s = rxs(hub); fillFromActive(hub, s.draft);
	return loadTemplate(hub, d, bestTpl(d, ctxOf(hub, s.draft).type));
}

// ================================================================== pemilih obat + sediaan (autocomplete)
function rxPicker(parent: HTMLElement, hub: HubView, onPick: (d: Drug, prep?: number) => void) {
	const s = rxs(hub);
	const wrap = parent.createDiv("mp-rxp-pick");
	const box = wrap.createDiv("mp-md-search");
	setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Ketik obat… mis. amox sir, para 500, salep mata, salbutamol inhal", autocomplete: "off", "data-no-frasa": "1" } });
	const sug = wrap.createDiv("mp-rxp-sug");
	let first: (() => void) | null = null;
	const draw = () => {
		sug.empty(); first = null;
		const raw = inp.value.trim(); if (!raw) { sug.removeClass("is-open"); return; }
		const toks = raw.toLowerCase().split(/\s+/);
		const q = toks[0];
		const want = toks.slice(1).join(" ");
		const FQ: [RegExp, SedK[]][] = [[/mata|opht/, ["mata", "salepmata"]], [/telinga|auric/, ["telinga"]], [/hidung|nasal/, ["hidung"]], [/sir|syr|sus/, ["syr", "susp"]], [/tet|drop|gtt/, ["drop", "mata", "telinga"]], [/krim|cream/, ["krim"]], [/salep|ungt|oint/, ["salep", "salepmata"]], [/gel/, ["gel", "oralgel"]], [/losio|lotion/, ["losio"]], [/bedak|powder/, ["bedak"]], [/inhal|mdi|puff|semprot/, ["mdi", "dpi", "hidung", "spraysl"]], [/supp|dubur|rekt/, ["supp"]], [/vag|ovul/, ["vagina"]], [/sach|serbuk/, ["sachet"]], [/neb/, ["neb"]], [/tab/, ["tab"]], [/kap|caps/, ["kap"]], [/inj|amp|vial|iv\b/, ["inj", "inf"]]];
		const formQ = FQ.find(([re]) => re.test(want))?.[1] ?? null;
		const mgQ = want.match(/\d+(?:[.,]\d+)?/)?.[0];
		const want0 = !!(formQ || mgQ);
		const okPrep = (d: Drug, p: Prep) => { const sdp = sedOf(p, d.name); if (formQ && !formQ.includes(sdp.k)) return false; if (mgQ && !p.label.replace(",", ".").includes(mgQ.replace(",", "."))) return false; return true; };
		let items = searchDrugs(q, allDrugs(hub.plugin)).slice(0, 10);
		if (want0) { const hit = items.filter((d) => d.preps.some((p) => okPrep(d, p))); if (hit.length) items = hit; }
		items = items.slice(0, 6);
		sug.toggleClass("is-open", items.length > 0);
		for (const d of items) {
			const g = sug.createDiv("mp-rxp-g");
			const h = g.createDiv("mp-rxp-h");
			h.createSpan({ cls: "mp-rxp-ic", text: catOf(d.cat).icon });
			const t = h.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: d.name }); t.createDiv({ cls: "mp-small mp-muted", text: d.cls });
			const st = s.stock[d.id]; if (st && st !== "ada") badge(h, st === "habis" ? "Habis" : "Sedikit", st === "habis" ? "red" : "amber");
			const fn = fornasOf(hub, d.id); if (fn && fn !== "x") badge(h, FORNAS_INFO[fn].label.replace("Fornas · ", ""), "green"); else if (fn === "x") badge(h, "Non-Fornas", "slate");
			h.createSpan({ cls: "mp-rxp-auto", text: "otomatis" });
			h.onmousedown = (e) => e.preventDefault(); h.onclick = () => { inp.value = ""; draw(); onPick(d); };
			const ch = g.createDiv("mp-rxp-preps");
			d.preps.forEach((p, i) => {
				const sdp = sedOf(p, d.name);
				if (want0 && !okPrep(d, p)) return;
				const b = ch.createEl("button", { cls: "mp-rxp-prep", text: `${sdp.ic} ${p.label}` });
				b.onmousedown = (e) => e.preventDefault(); b.onclick = () => { inp.value = ""; draw(); onPick(d, i); };
				if (!first && (formQ || mgQ)) first = () => onPick(d, i);
			});
			if (!first) first = () => onPick(d);
		}
	};
	inp.oninput = draw;
	inp.onkeydown = (e) => { if (e.key === "Enter" && first) { e.preventDefault(); const f = first; inp.value = ""; draw(); f(); } if (e.key === "Escape") { inp.value = ""; draw(); } };
	inp.onblur = () => window.setTimeout(() => sug.removeClass("is-open"), 150);
	inp.onfocus = () => { if (inp.value.trim()) draw(); };
	return inp;
}

// ================================================================== tanda tangan digital
export function sigPad(hub: HubView, el: HTMLElement) {
	const s = rxs(hub);
	const box = el.createDiv("mp-rxp-sig");
	const cv = box.createEl("canvas", { cls: "mp-rxp-sigcv", attr: { width: "600", height: "220" } });
	const g = cv.getContext("2d")!;
	const reset = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = "#e2e8f0"; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 170); g.lineTo(570, 170); g.stroke(); };
	reset();
	if (s.sig) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, cv.width, cv.height); im.src = s.sig; }
	let drawing = false, dirty = false;
	const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height]; };
	cv.onpointerdown = (e) => { drawing = true; dirty = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); g.strokeStyle = "#0b2a6b"; g.lineWidth = 4.5; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(x, y); e.preventDefault(); };
	cv.onpointermove = (e) => { if (!drawing) return; const [x, y] = pos(e); g.lineTo(x, y); g.stroke(); e.preventDefault(); };
	cv.onpointerup = () => { drawing = false; };
	cv.style.touchAction = "none";
	const r = box.createDiv("mp-k-row");
	btn(r, "Simpan tanda tangan", "check", () => {
		if (!dirty && s.sig) { new Notice("Tidak ada perubahan"); return; }
		// buat latar transparan agar rapi di PDF
		const out = document.createElement("canvas"); out.width = cv.width; out.height = cv.height; const o = out.getContext("2d")!;
		const id = g.getImageData(0, 0, cv.width, cv.height); for (let i = 0; i < id.data.length; i += 4) { const lum = id.data[i] + id.data[i + 1] + id.data[i + 2]; if (lum > 600) id.data[i + 3] = 0; }
		o.putImageData(id, 0, 0); s.sig = out.toDataURL("image/png"); s.useSig = true; sv(hub); new Notice("✍️ Tanda tangan disimpan");
	}, "primary");
	btn(r, "Hapus", "eraser", () => { reset(); s.sig = ""; dirty = false; sv(hub); }, "ghost");
	note(box, "Tanda tangan disimpan di perangkat/vault Anda saja dan dipakai pada PDF resep. Lindungi vault Anda (kunci layar, enkripsi).", "slate");
}

// ================================================================== halaman
export function renderRxPro(hub: HubView, el: HTMLElement, diseaseList: (el: HTMLElement) => void) {
	const s = rxs(hub);
	el.addClass("mp-k");
	if (!s.pilihGaya) s.gaya = "studio"; // 10.1: satu alur di Studio; tampilan Klasik tetap dipakai bila pengguna memilihnya
	if (["tulis", ""].includes(s.tab)) { if (fillFromActive(hub, s.draft)) sv(hub); if (segarkanDraf(hub, s.draft)) sv(hub); }
	if (s.gaya === "studio") { renderStudio(hub, el, diseaseList); return; }
	const act = pageHead(el, { icon: "file-text", title: "Resep", sub: "Tulis resep bebas dengan hitung jumlah otomatis, cek keamanan, PDF ber-QR, etiket bergambar & WhatsApp", color: "#0891b2" });
	btn(act, "Cek resep pintar", "shield-check", () => hub.navigate("mcekresep"), "soft");
	btn(act, "Tampilan Studio", "sparkles", () => { keStudio(hub, s.draft.lines.length ? "tulis" : "mulai"); }, "soft");
	if (["tulis", ""].includes(s.tab) || !["penyakit", "fav", "riwayat", "stok", "stat"].includes(s.tab)) alatResep(hub, act, () => rerender(hub));
	const T: [string, string, string, number?][] = [["tulis", "Tulis", "pen-line", s.draft.lines.length], ["penyakit", "Per penyakit", "stethoscope"], ["fav", "Favorit", "star", s.fav.length], ["riwayat", "Riwayat", "history", s.hist.length], ["stok", "Stok", "package", Object.values(s.stock).filter((x) => x === "habis").length], ["stat", "Statistik", "bar-chart-3"]];
	tabs(el, T.map(([id, label, icon, n]) => ({ id, label, icon, n })), s.tab, (id) => { s.tab = id; sv(hub); rerender(hub); }, "mp-rxp-tabs");
	if (!["penyakit", "fav", "riwayat", "stok", "stat"].includes(s.tab)) { pitaBeda(hub, el, s.draft, () => rerender(hub)); pintasStudio(hub, el); }
	if (s.tab === "penyakit") { const w = el.createDiv(); diseaseList(w); return; }
	if (s.tab === "fav") return favTab(hub, el);
	if (s.tab === "riwayat") return histTab(hub, el);
	if (s.tab === "stok") return stockTab(hub, el);
	if (s.tab === "stat") return statTab(hub, el);
	writeTab(hub, el);
}

export const ctxFilled = new WeakSet<object>();
/** 4.1: resep baru otomatis memakai pasien aktif (sekali per draf). */
export function fillFromActive(hub: HubView, dr: Draft): boolean {
	const A = PT(hub); const p = dr.pt;
	if (ctxFilled.has(dr) || !A.setAt || p.name || p.age || p.w || dr.lines.length) return false;
	ctxFilled.add(dr);
	if (A.pid && cppt(hub).patients.some((x) => x.id === A.pid)) {
		const pt = cppt(hub).patients.find((x) => x.id === A.pid)!; dr.pid = pt.id;
		p.name = pt.name; p.addr = pt.addr || ""; p.allergy = pt.allergy || ""; if (pt.sex === "L" || pt.sex === "P") p.sex = pt.sex;
		const lastDx = cppt(hub).notes.filter((n) => n.pid === pt.id && n.dx?.length).sort((a, b) => b.t - a.t)[0]?.dx[0];
		if (lastDx && !dr.dx) { dr.dx = lastDx.name; dr.dxId = lastDx.id ?? ""; dr.icd = lastDx.icd; }
	} else if (A.name) p.name = A.name;
	const m = ageMonths(A); p.age = A.usiaKosong ? "" : m < 24 ? `${m} bulan` : `${A.ageY} tahun`;
	p.w = A.pid && A.wAuto ? "" : String(A.w).replace(".", ","); // 10.1: berat perkiraan tidak ditulis sebagai berat pasien
	 p.sex = A.sex; if (A.scr) p.scr = String(A.scr); p.preg = !!A.preg; p.lact = !!A.lact;
	return true;
}
/** 4.4: racikan salep/krim dari halaman Racik → satu baris resep. */
export function addRacikToRx(hub: HubView, o: { name: string; r: string; s: string; freq: number; days: number; sk: SedK }) {
	const s = rxs(hub);
	s.draft.lines.push({ k: uid(), name: o.name, prep: -1, dose: 1, unit: "x", freq: o.freq, days: Math.max(1, o.days || 7), meal: "-", form: "lain", sk: o.sk, r: o.r, s: o.s, qty: 1, auto: false, rk: true });
	s.tab = "tulis"; s.panel = ""; s.rkBack = false; sv(hub);
	new Notice("🫙 Racikan dimasukkan ke resep");
	hub.navigate("medresep");
}
// ================================================================== 4.4: penulis resep (tata letak baru)
export const PRN_IND = ["demam", "nyeri", "sesak", "mual/muntah", "batuk", "gatal", "diare", "kejang", "gelisah", "sulit tidur"];
const DAY_CHIPS = [1, 3, 5, 7, 10, 14, 30];
export const capFirst = (x: string) => (x ? x[0].toUpperCase() + x.slice(1) : x);
function stepper(el: HTMLElement, o: { label: string; val: string; unit?: string; sub?: string; dec: () => void; inc: () => void; set?: (v: string) => void; mode?: string; cls?: string }): HTMLElement {
	const w = el.createDiv("mp-rx4-st " + (o.cls ?? ""));
	w.createDiv({ cls: "mp-rx4-stl", text: o.label });
	const r = w.createDiv("mp-rx4-str");
	const m = r.createEl("button", { cls: "mp-rx4-stb", text: "−", attr: { "aria-label": `Kurangi ${o.label}` } }); m.onclick = o.dec;
	const v = r.createDiv("mp-rx4-stv");
	if (o.set) { const i = v.createEl("input", { type: "text", cls: "mp-rx4-sti", attr: { inputmode: o.mode ?? "decimal", "aria-label": o.label, "data-no-frasa": "1" } }); i.value = o.val; i.onchange = () => o.set!(i.value); i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; i.onfocus = () => i.select(); }
	else v.createSpan({ cls: "mp-rx4-stn", text: o.val });
	if (o.unit) v.createSpan({ cls: "mp-rx4-stu", text: o.unit });
	const pl = r.createEl("button", { cls: "mp-rx4-stb", text: "+", attr: { "aria-label": `Tambah ${o.label}` } }); pl.onclick = o.inc;
	if (o.sub) w.createDiv({ cls: "mp-rx4-sts", text: o.sub });
	return w;
}
function chipRow(el: HTMLElement, label: string, opts: [string, string][], cur: string, on: (v: string) => void, cls = ""): HTMLElement {
	const w = el.createDiv("mp-rx4-cr " + cls);
	if (label) w.createDiv({ cls: "mp-rx4-crl", text: label });
	const r = w.createDiv("mp-rx4-chips");
	for (const [v, t] of opts) { const b = r.createEl("button", { cls: "mp-rx4-chip" + (v === cur ? " is-on" : ""), text: t }); b.onclick = () => on(v); }
	return r;
}
/** Kartu tambahan yang sedang dibuka (per jendela). */
const OPEN = new WeakMap<HubView, Set<string>>();
interface LineReg { sum: HTMLElement; warn: HTMLElement; card: HTMLElement }

function writeTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub); const dr = s.draft; const p = dr.pt;
	const rer = () => { catat(hub); touch(hub); rerender(hub); };
	if (fillFromActive(hub, dr)) sv(hub);
	catat(hub); tombolResep(hub, el, rer);
	const grid = el.createDiv("mp-rx4" + (dr.lines.length ? "" : " is-empty")).createDiv("mp-rx4-in");
	const main = grid.createDiv("mp-rx4-main");
	const side = grid.createDiv("mp-rx4-side");
	const live = () => { catat(hub, true); touch(hub); sv(hub); refresh(); };
	const ctx0 = ctxOf(hub, dr);
	const ss = s;
	// ---------------------------------------------------------------- 1. pasien
	const ptEmpty = !p.name && !p.age && !p.w;
	const QB = s as RS & { cepat?: boolean };
	const pc = main.createDiv("mp-rx4-pt" + (ss.ptEdit || ptEmpty ? " is-edit" : ""));
	const ph = pc.createDiv("mp-rx4-pth");
	ph.createDiv({ cls: "mp-rx4-av", text: ctx0.type === "anak" ? "🧒" : p.sex === "P" ? "👩" : "🧑" });
	const pti = ph.createDiv("mp-rx4-pti");
	pti.createDiv({ cls: "mp-rx4-ptn", text: p.name || "Pasien belum diisi" });
	const pts = pti.createDiv("mp-rx4-pts");
	const chips = pti.createDiv("mp-rx4-ptc");
	if (!ptEmpty) { const eb = ph.createEl("button", { cls: "mp-rx4-ptb", text: ss.ptEdit ? "Selesai" : "Ubah" }); eb.onclick = () => { ss.ptEdit = !ss.ptEdit; sv(hub); rer(); }; }
	if (ctxFilled.has(dr) && PT(hub).setAt) { const n = pc.createDiv("mp-rxp-ctx"); n.createSpan({ text: `👤 Diisi dari pasien aktif · ${ptShort(PT(hub))}` }); const b = n.createEl("button", { text: "Ganti" }); b.onclick = () => ctxPop(hub); }
	sumberPasien(hub, pti, dr);
	const f = (row: HTMLElement, label: string, val: string, on: (v: string) => void, o: { ph?: string; w?: string; type?: string; mode?: string } = {}) => {
		const w = row.createDiv("mp-k-field"); if (o.w) w.style.setProperty("--w", o.w);
		w.createEl("label", { cls: "mp-k-label", text: label });
		const b = w.createDiv("mp-k-inbox");
		const i = b.createEl("input", { type: o.type ?? "text", cls: "mp-k-in", attr: { placeholder: o.ph ?? "", ...(o.mode ? { inputmode: o.mode } : {}) } });
		i.value = val; i.oninput = () => { on(i.value); live(); };
		return i;
	};
	if (ss.ptEdit || ptEmpty) {
		const pf = pc.createDiv("mp-rx4-ptf");
		const recent = cppt(hub).patients.filter((x) => !x.done).sort((a, b) => b.created - a.created).slice(0, 8);
		if (recent.length) {
			const rr = pf.createDiv("mp-rx4-cr"); rr.createDiv({ cls: "mp-rx4-crl", text: "Ambil dari pasien" });
			const rc = rr.createDiv("mp-rx4-chips is-scroll");
			for (const x of recent) { const b = rc.createEl("button", { cls: "mp-rx4-chip" + (dr.pid === x.id ? " is-on" : ""), text: `${x.name}${x.room ? ` · ${x.room}` : ""}` }); b.onclick = () => pickPt(x.id); }
		}
		const pickPt = (pid: string) => {
			dr.pid = pid; const pt = cppt(hub).patients.find((x) => x.id === pid);
			if (pt) {
				p.name = pt.name; p.addr = pt.addr || p.addr; p.allergy = pt.allergy || p.allergy; if (pt.sex === "L" || pt.sex === "P") p.sex = pt.sex;
				const ag = patientAge(pt); if (ag) p.age = ag.m < 24 ? `${ag.m} bulan` : `${ag.y} tahun`;
				const w = lastWeight(hub, pid); if (w) p.w = String(w);
				const lab = labsOf(hub, pid).filter((x) => x.v.cr > 0).pop(); if (lab) p.scr = String(lab.v.cr);
				const lastDx = cppt(hub).notes.filter((n) => n.pid === pid && n.dx?.length).sort((a, b) => b.t - a.t)[0]?.dx[0];
				if (lastDx && !dr.dx) { dr.dx = lastDx.name; dr.dxId = lastDx.id ?? ""; dr.icd = lastDx.icd; }
			}
			ss.ptEdit = false; sv(hub); rer();
		};
		const r1 = pf.createDiv("mp-k-row");
		f(r1, "Nama (Pro)", p.name, (v) => (p.name = v), { ph: "Tn./Ny./An. …" });
		f(r1, "Umur", p.age, (v) => (p.age = v), { ph: "35 tahun / 8 bulan", w: "130px" });
		f(r1, "BB (kg)", p.w, (v) => (p.w = v), { ph: "anak: kosong = perkiraan", w: "120px", mode: "decimal" });
		const sx = pf.createDiv("mp-rx4-cr");
		chipRow(sx, "", [["L", "♂ Laki-laki"], ["P", "♀ Perempuan"]], p.sex, (v) => { p.sex = v as "L" | "P"; if (v === "L") { p.preg = false; p.lact = false; } sv(hub); rer(); });
		const more = pf.createEl("details", { cls: "mp-md-det mp-rxp-more" });
		if (p.addr || p.allergy || p.scr || p.egfr || p.phone || p.preg || p.lact) more.open = true;
		more.createEl("summary", { text: "Alergi, ginjal, hamil/menyusui, alamat & WhatsApp" });
		const r3 = more.createDiv("mp-k-row");
		f(r3, "Alergi obat", p.allergy, (v) => (p.allergy = v), { ph: "mis. amoksisilin, sulfa" });
		f(r3, "Kreatinin (mg/dL)", p.scr, (v) => (p.scr = v), { w: "130px", mode: "decimal" });
		f(r3, "atau eGFR/CrCl", p.egfr, (v) => (p.egfr = v), { w: "130px", mode: "decimal", ph: "mL/menit" });
		const r2 = more.createDiv("mp-k-row");
		f(r2, "Alamat", p.addr, (v) => (p.addr = v), { ph: "wajib untuk narkotika" });
		f(r2, "No. WhatsApp", p.phone, (v) => (p.phone = v), { ph: "08…", w: "150px", mode: "tel" });
		const r4 = more.createDiv("mp-k-row mp-rxp-tg");
		if (p.sex === "P") { toggle(r4, "Hamil", p.preg, (v) => { p.preg = v; sv(hub); rer(); }); toggle(r4, "Menyusui", p.lact, (v) => { p.lact = v; sv(hub); rer(); }); }
		toggle(r4, "Sesuaikan dosis ginjal/hati otomatis", dr.renalAuto, (v) => { dr.renalAuto = v; sv(hub); rer(); });
	}
	// ---------------------------------------------------------------- 2. diagnosis & resep panduan
	const dc = main.createDiv("mp-rx4-sec mp-rx4-dx");
	const dh = dc.createDiv("mp-rx4-sh"); dh.createSpan({ cls: "mp-rx4-shn", text: "1" }); dh.createSpan({ cls: "mp-rx4-sht", text: "Diagnosis" }); dh.createSpan({ cls: "mp-rx4-shs", text: "boleh lebih dari satu — resep panduan digabung tanpa obat dobel" });
	const nrm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ");
	const dxs = allDx(dr);
	const dzOf = (x: DxRef) => (x.id ? DISEASES.find((d) => d.id === x.id) : undefined) ?? DISEASES.find((d) => nrm(d.name).trim() === nrm(x.name).trim());
	if (dxs.length) {
		const cw = dc.createDiv("mp-rxp-dxchips");
		dxs.forEach((x, i) => {
			const ch = cw.createDiv("mp-rxp-dxchip" + (i === 0 ? " is-main" : ""));
			ch.createSpan({ cls: "mp-rxp-dxn", text: i === 0 ? "utama" : String(i + 1) });
			ch.createSpan({ cls: "mp-rxp-dxt", text: x.name });
			if (x.icd) ch.createSpan({ cls: "mp-rxp-dxi", text: x.icd });
			const n = dr.lines.filter((l) => l.from?.includes(x.name)).length;
			if (n) ch.createSpan({ cls: "mp-rxp-dxc", text: `${n} obat` });
			const del = ch.createEl("button", { cls: "mp-rxp-dxx", text: "✕", attr: { "aria-label": `Hapus diagnosis ${x.name}` } });
			del.onclick = async () => {
				const own = dr.lines.filter((l) => l.from === x.name);
				if (own.length && await tanya(`Hapus juga ${own.length} obat yang dimuat dari ${x.name}?`)) dr.lines = dr.lines.filter((l) => l.from !== x.name);
				removeDx(dr, i); sv(hub); rer();
			};
		});
	}
	const dRow = dc.createDiv("mp-rxp-dx");
	const dBox = dRow.createDiv("mp-md-search mp-rx4-dxs"); setIcon(dBox.createSpan("mp-md-search-ic"), "stethoscope");
	const dIn = dBox.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: dxs.length ? "+ diagnosis lain… (mis. hipertensi, I10)" : "Ketik diagnosis / kode ICD… (mis. faringitis, J02)", autocomplete: "off", "data-no-frasa": "1" } });
	const dSug = dRow.createDiv("mp-rxp-sug");
	const pickDx = (x: DxRef) => { if (!addDx(dr, x)) new Notice(`${x.name} sudah ada`); sv(hub); rer(); };
	dIn.addEventListener("input", () => {
		dSug.empty(); const q = nrm(dIn.value).trim(); if (q.length < 2) { dSug.removeClass("is-open"); return; }
		const al = DX_ALIAS.filter(([re]) => re.test(q)).flatMap(([, ids]) => ids);
		const rank = (d: Disease) => (nrm(d.name).startsWith(q) ? 0 : 2) + (d.rx.length ? 0 : 1);
		const hits = [...al.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is Disease => !!d), ...DISEASES.filter((d) => nrm(`${d.name} ${d.en ?? ""} ${d.icd ?? ""}`).includes(q)).sort((a, b) => rank(a) - rank(b))].filter((d, i, arr) => arr.indexOf(d) === i && !dxs.some((x) => x.id === d.id)).slice(0, 8);
		dSug.addClass("is-open");
		for (const d of hits) { const r = dSug.createDiv("mp-rxp-h"); r.createDiv({ cls: "mp-grow", text: d.name }); r.createSpan({ cls: "mp-small mp-muted", text: `${d.icd ?? ""}${d.rx.length ? ` · ${d.rx.length} resep` : ""}` }); r.onmousedown = (e) => e.preventDefault(); r.onclick = () => { pickDx({ name: d.name, id: d.id, icd: d.icd ?? "" }); }; }
		const raw = dIn.value.trim();
		const fr = dSug.createDiv("mp-rxp-h is-free"); fr.createDiv({ cls: "mp-grow", text: `＋ Tambah “${raw}” sebagai diagnosis bebas` }); fr.onmousedown = (e) => e.preventDefault(); fr.onclick = () => { pickDx({ name: raw, id: "", icd: "" }); };
	});
	dIn.addEventListener("keydown", (e) => { if (e.key === "Enter" && dIn.value.trim()) { e.preventDefault(); const first = dSug.querySelector<HTMLElement>(".mp-rxp-h"); if (first) first.dispatchEvent(new MouseEvent("mousedown")); else pickDx({ name: dIn.value.trim(), id: "", icd: "" }); } });
	dIn.addEventListener("blur", () => window.setTimeout(() => dSug.removeClass("is-open"), 150));
	if (dr.pid) {
		const ns = cppt(hub).notes.filter((n) => n.pid === dr.pid && n.dx?.length).sort((a, b) => b.t - a.t);
		const cx = [...new Map(ns.flatMap((n) => n.dx).map((x) => [x.name, x])).values()].slice(0, 6).filter((x) => !dxs.some((y) => y.name === x.name));
		if (cx.length) { const w = dc.createDiv("mp-rx4-chips"); w.createSpan({ cls: "mp-rx4-crl", text: "Dari CPPT:" }); for (const x of cx) { const b = w.createEl("button", { cls: "mp-rx4-chip is-add", text: `＋ ${x.name}` }); b.onclick = () => pickDx({ name: x.name, id: x.id ?? "", icd: x.icd }); } }
	}
	const dzs = dxs.map((x) => ({ x, dz: dzOf(x) }));
	const withRx = dzs.filter((z) => z.dz && z.dz.rx.length);
	const loaded = (name: string) => dr.lines.some((l) => l.from?.includes(name));
	if (withRx.length > 1) {
		const todo = withRx.filter((z) => !loaded(z.dz!.name));
		const gb = dc.createDiv("mp-rxp-combo");
		const gt = gb.createDiv("mp-grow");
		gt.createDiv({ cls: "mp-strong", text: `🧩 Resep gabungan ${withRx.length} diagnosis` });
		gt.createDiv({ cls: "mp-small mp-muted", text: todo.length ? `Muat resep panduan terbaik (${ctx0.type}) untuk: ${todo.map((z) => z.dz!.name).join(", ")}.` : "Semua diagnosis sudah dimuat — periksa interaksi & dosis di kertas resep." });
		if (todo.length) btn(gb, "Muat semua", "wand-2", () => {
			let n = 0; const sk: string[] = [];
			for (const z of todo) { const r = loadTemplate(hub, z.dz!, bestTpl(z.dz!, ctx0.type), true); if (r) { n += r.added; sk.push(...r.skipped); } }
			sv(hub); rer();
			new Notice(`🧩 Resep gabungan: ${n} obat dimuat${sk.length ? ` · dilewati (sudah ada): ${[...new Set(sk)].join(", ")}` : ""}`);
		}, "primary");
	}
	for (const { x, dz } of dzs) {
		if (dz && dz.rx.length) {
			const w = dc.createDiv("mp-rx4-tplw");
			w.createDiv({ cls: "mp-rx4-tplh", text: `💡 Resep panduan · ${dz.name}${loaded(dz.name) ? " · ✓ dimuat" : ""}` });
			const rw = w.createDiv("mp-rx4-tpls");
			dz.rx.forEach((rx, i) => {
				const fit = (rx.who === "anak") === (ctx0.type === "anak");
				const b = rw.createEl("button", { cls: "mp-rx4-tpl" + (fit ? " is-fit" : "") });
				b.createDiv({ cls: "mp-rx4-tplw2", text: `${rx.who === "anak" ? "🧒 Anak" : "🧑 Dewasa"}${fit ? " · cocok" : ""}` });
				b.createDiv({ cls: "mp-rx4-tplt", text: rx.label });
				b.createDiv({ cls: "mp-rx4-tpli", text: rx.items.map((y) => y.r.split(/\s+/)[0]).join(" · ") });
				b.createDiv({ cls: "mp-rx4-tplgo", text: "＋ Muat" });
				b.onclick = () => loadTemplate(hub, dz, i);
			});
		} else if (dz && !dz.rx.length) dc.createDiv({ cls: "mp-rx4-mut", text: `${dz.name}: ${acuanLvl(dz)} ${dz.lvl} — tidak ada resep mandiri di layanan primer (rujuk).` });
		else if (!dz && x.name) dc.createDiv({ cls: "mp-rx4-mut", text: `${x.name}: diagnosis bebas — tambahkan obat secara manual.` });
	}
	const favs = s.fav.filter((x) => dxs.some((y) => (y.id && x.dxId === y.id) || (x.dx && nrm(x.dx).includes(nrm(y.name)))));
	if (favs.length) { const w = dc.createDiv("mp-rx4-chips"); w.createSpan({ cls: "mp-rx4-crl", text: "⭐ Favorit:" }); for (const fv of favs) { const b = w.createEl("button", { cls: "mp-rx4-chip is-add", text: fv.name }); b.onclick = () => { loadLines(hub, fv.lines); rer(); new Notice(`⭐ ${fv.name} dimuat`); }; } }
	const prev = s.hist.filter((h) => (dr.pid && h.pid === dr.pid) || (!dr.pid && p.name.trim().length > 2 && h.pname.trim().toLowerCase() === p.name.trim().toLowerCase())).slice(0, 4);
	if (prev.length) {
		const w = dc.createDiv("mp-rxp-prev"); w.createDiv({ cls: "mp-small mp-strong", text: "🕘 Resep sebelumnya untuk pasien ini" });
		for (const h of prev) { const r = w.createDiv("mp-rxp-prevrow"); const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-small mp-strong", text: `${tgl(h.t)} · ${h.dx || "tanpa diagnosis"}` }); t.createDiv({ cls: "mp-small mp-muted", text: h.lines.map((l) => l.name).join(", ") }); btn(r, "Ulangi", "repeat", () => { loadLines(hub, h.lines.map((l) => ({ ...l, auto: false }))); rer(); new Notice("🔁 Resep diulang — periksa kembali dosisnya"); }, "soft"); }
	}
	// ---------------------------------------------------------------- 3. tambah obat
	const oc = main.createDiv("mp-rx4-sec mp-rx4-add");
	const oh = oc.createDiv("mp-rx4-sh"); oh.createSpan({ cls: "mp-rx4-shn", text: "2" }); oh.createSpan({ cls: "mp-rx4-sht", text: "Obat" }); oh.createSpan({ cls: "mp-rx4-shs", text: "ketik nama → pilih sediaan; dosis, signa & jumlah dihitung otomatis" });
	if (dr.pgNext) {
		const bn = oc.createDiv("mp-rx4-pgban");
		bn.createSpan({ text: `🧪 Racikan ${dr.pgNext} — pilih obat yang dicampur (tablet digerus jadi ${dr.pgOpt?.[dr.pgNext]?.caps ? "kapsul" : "puyer"}). Komponen: ${dr.lines.filter((l) => l.pg === dr.pgNext).map((l) => l.name).join(", ") || "belum ada"}` });
		const done = bn.createEl("button", { text: "Selesai" }); done.onclick = () => { dr.pgNext = undefined; sv(hub); rer(); };
	}
	const onPick = (d: Drug, prep?: number) => {
		const c = ctxOf(hub, dr);
		let pf = prep;
		if (dr.pgNext && pf === undefined) { const ti = d.preps.findIndex((x) => x.form === "tab"); if (ti >= 0) pf = ti; }
		const ln = newLine(d, c, pf);
		if (dr.pgNext) { ln.pg = dr.pgNext; const g0 = dr.lines.find((l) => l.pg === dr.pgNext); if (g0) { ln.freq = g0.freq; ln.days = g0.days; ln.meal = g0.meal; } }
		dr.lines.push(ln); if (!dr.pgNext) s.panel = "open:" + ln.k;
		sv(hub); rer();
		play("click");
	};
	const pin = rxPicker(oc, hub, onPick);
	// obat yang sering Anda tulis
	const cnt = new Map<string, number>();
	for (const h of s.hist.slice(0, 120)) for (const l of h.lines) if (l.d) cnt.set(l.d, (cnt.get(l.d) ?? 0) + 1);
	const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => ctx0.D.find((d) => d.id === id)).filter((d): d is Drug => !!d && !dr.lines.some((l) => l.d === d.id)).slice(0, 8);
	if (top.length) { const w = oc.createDiv("mp-rx4-chips is-scroll"); w.createSpan({ cls: "mp-rx4-crl", text: "Sering:" }); for (const d of top) { const b = w.createEl("button", { cls: "mp-rx4-chip is-add", text: `＋ ${d.name.replace(/\s*\(.*?\)/g, "")}` }); b.onclick = () => onPick(d); } }
	const ab = oc.createDiv("mp-rx4-addb");
	const ad = (ic: string, t: string, sub: string, fn: () => void) => { const b = ab.createEl("button", { cls: "mp-rx4-addbt" }); b.createSpan({ cls: "mp-rx4-addi", text: ic }); const x = b.createDiv(); x.createDiv({ cls: "mp-rx4-addt", text: t }); x.createDiv({ cls: "mp-rx4-adds", text: sub }); b.onclick = fn; };
	ad("🧪", "Racikan puyer / kapsul", "campur beberapa obat", () => {
		const used = new Set(dr.lines.map((l) => l.pg).filter(Boolean));
		const g = ["A", "B", "C", "D"].find((x) => !used.has(x)) ?? "A";
		dr.pgNext = g; dr.pgOpt = { ...(dr.pgOpt ?? {}), [g]: dr.pgOpt?.[g] ?? { caps: false, fill: true } };
		sv(hub); rer(); window.setTimeout(() => el.querySelector<HTMLInputElement>(".mp-rx4-add .mp-rxp-pick input")?.focus(), 60);
	});
	ad("🫙", "Racikan salep / krim", "bahan + basis ad, FTU", () => { s.rkBack = true; sv(hub); hub.navigate("mracik"); });
	ad("⌨️", "Ketik satu baris", "mis. amox 500 3x1 5 hari", () => { QB.cepat = !QB.cepat; sv(hub); rer(); if (QB.cepat) window.setTimeout(() => el.querySelector<HTMLInputElement>(".mp-rxq input")?.focus(), 60); });
	ad("✍️", "Obat manual", "di luar database", () => { const ln: PLine = { k: uid(), name: "", prep: -1, dose: 1, unit: "x", freq: 3, days: 3, meal: "sesudah", form: "tab", sk: "tab", auto: false }; dr.lines.push(ln); s.panel = "open:" + ln.k; sv(hub); rer(); });
	void pin;
	if (QB.cepat) quickBar(oc, hub, dr, ctx0, (l) => { dr.lines.push(l); sv(hub); rer(); });
	// ---------------------------------------------------------------- 4. daftar obat
	const lineBox = main.createDiv("mp-rx4-lines");
	const reg = new Map<string, LineReg>();
	dr.lines.forEach((l, i) => lineCard(hub, lineBox, l, i, ctx0, reg, live, rer));
	if (!dr.lines.length) {
		const e = lineBox.createDiv("mp-rx4-empty");
		e.createDiv({ cls: "mp-rx4-emi", text: "📝" });
		e.createDiv({ cls: "mp-rx4-emt", text: "Resep masih kosong" });
		e.createDiv({ cls: "mp-rx4-ems", text: "Ketik obat di atas (mis. “amox sir”, “para 500”, “salep mata”), muat resep panduan dari diagnosis, atau ulangi dari Favorit/Riwayat." });
	} else {
		const tl = lineBox.createDiv("mp-rx4-ltools2");
		const tb = tl.createEl("button", { cls: "mp-rx4-mini", text: "🗑 Kosongkan resep" }); tb.onclick = async () => { if (!await tanya("Kosongkan semua obat di resep ini?")) return; hapusBaris(hub, "Semua obat", () => { dr.lines = []; dr.iter = 0; dr.pgNext = undefined; }, rer); };
	}
	// ---------------------------------------------------------------- 5. opsi resep
	if (dr.lines.length) {
		const op = main.createDiv("mp-rx4-sec mp-rx4-opt");
		const oh2 = op.createDiv("mp-rx4-sh"); oh2.createSpan({ cls: "mp-rx4-shn", text: "3" }); oh2.createSpan({ cls: "mp-rx4-sht", text: "Pengaturan resep" });
		const groups = [...new Set(dr.lines.map((l) => l.pg).filter((x): x is string => !!x))];
		for (const g of groups) {
			const o = dr.pgOpt?.[g] ?? {};
			const r = op.createDiv("mp-rx4-pgopt");
			r.createSpan({ cls: "mp-rx4-pgl", text: `🧪 Racikan ${g}` });
			chipRow(r, "", [["pulv", "Puyer"], ["caps", "Kapsul"]], o.caps ? "caps" : "pulv", (v) => { dr.pgOpt = { ...(dr.pgOpt ?? {}), [g]: { ...o, caps: v === "caps" } }; sv(hub); rer(); });
			const fb = r.createEl("button", { cls: "mp-rx4-chip" + (o.fill ? " is-on" : ""), text: "+ Sacch. lact. q.s." }); fb.onclick = () => { dr.pgOpt = { ...(dr.pgOpt ?? {}), [g]: { ...o, fill: !o.fill } }; sv(hub); rer(); };
		}
		chipRow(op, "Iter (boleh diulang)", [["0", "Tidak"], ["1", "iter 1×"], ["2", "iter 2×"], ["3", "iter 3×"]], String(dr.iter), (v) => { dr.iter = +v; sv(hub); rer(); });
		const fl = op.createDiv("mp-rx4-chips");
		const tg = (on: boolean, t: string, fn: () => void) => { const b = fl.createEl("button", { cls: "mp-rx4-chip" + (on ? " is-on is-red" : ""), text: t }); b.onclick = fn; };
		tg(!!dr.cito, "⚡ Cito (segera)", () => { dr.cito = !dr.cito; sv(hub); rer(); });
		tg(!!dr.pim, "⚠️ P.I.M. (berbahaya bila ditunda)", () => { dr.pim = !dr.pim; sv(hub); rer(); });
		const r2 = op.createDiv("mp-k-row");
		const nf2 = r2.createDiv("mp-k-field mp-grow"); nf2.createEl("label", { cls: "mp-k-label", text: "Catatan resep" }); const ni = nf2.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "mis. kontrol 3 hari bila tidak membaik" } }); ni.value = dr.note; ni.oninput = () => { dr.note = ni.value; live(); };
		const cf = r2.createDiv("mp-k-field"); cf.style.setProperty("--w", "180px"); cf.createEl("label", { cls: "mp-k-label", text: "Jadwal kontrol (untuk WA)" }); const ci = cf.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "mis. Senin, 8 Des" } }); ci.value = dr.ctrl; ci.oninput = () => { dr.ctrl = ci.value; sv(hub); };
	}
	// ---------------------------------------------------------------- dok bawah (HP)
	const dock = dr.lines.length ? main.createDiv("mp-rx4-dock") : null;
	// ---------------------------------------------------------------- hasil (dihitung ulang tiap perubahan)
	const refresh = () => {
		const c = ctxOf(hub, dr);
		pts.setText([c.ageM !== null ? (c.type === "anak" ? `${Math.floor(c.ageM / 12) ? `${Math.floor(c.ageM / 12)} th ` : ""}${Math.round(c.ageM % 12)} bl` : `${Math.floor(c.ageM / 12)} th`) : "umur ?", `${nf(c.w)} kg${c.wAuto ? " (perkiraan)" : toNum(p.w) > 0 ? "" : " (anggapan)"}`, p.sex === "P" ? "♀" : "♂"].join(" · "));
		chips.empty();
		badge(chips, c.type === "anak" ? "🧒 Anak" : "🧑 Dewasa", "blue");
		if (c.cr > 0) badge(chips, `🫘 ${c.crLbl} ${nf(c.cr)}`, c.cr < 30 ? "red" : c.cr < 60 ? "amber" : "green");
		if (c.old) badge(chips, "👵 Lansia: cek Beers", "violet");
		if (p.preg) badge(chips, "🤰 Hamil", "red");
		if (p.lact) badge(chips, "🤱 Menyusui", "amber");
		if (p.allergy) badge(chips, `⚠️ Alergi: ${p.allergy}`, "red"); else if (dr.lines.length) badge(chips, "Alergi belum diisi", "amber");
		const { blocks, los } = blocksOf(hub, c);
		const W = los.length ? safety(hub, c, los, rer) : [];
		for (const o of los) {
			const rg = reg.get(o.l.k); if (!rg) continue;
			lineSum(rg.sum, o, dr);
			rg.warn.empty();
			const ws = W.filter((w) => w.k === o.l.k && w.lvl !== "blue");
			rg.card.toggleClass("is-warn", ws.some((w) => w.lvl === "amber")); rg.card.toggleClass("is-danger", ws.some((w) => w.lvl === "red"));
			for (const w of ws.slice(0, 3)) rg.warn.createDiv({ cls: "mp-rxp-lwi is-" + w.lvl, text: `${w.lvl === "red" ? "⛔" : "⚠️"} ${w.cat}: ${w.t}` });
		}
		side.empty();
		const red = W.filter((w) => w.lvl === "red").length, amb = W.filter((w) => w.lvl === "amber").length;
		if (dock) {
			dock.empty();
			const st = dock.createDiv("mp-rx4-dk" + (red ? " is-red" : amb ? " is-amber" : " is-green"));
			st.createSpan({ text: `R/ ${blocks.length}` });
			st.createSpan({ cls: "mp-rx4-dks", text: red ? `⛔ ${red} serius` : amb ? `⚠️ ${amb} perhatian` : "✅ tak ada temuan" });
			const b1 = dock.createEl("button", { cls: "mp-rx4-dkb", text: "📄 Kertas resep" }); b1.onclick = () => side.scrollIntoView({ behavior: "smooth", block: "start" });
			const b2 = dock.createEl("button", { cls: "mp-rx4-dkb is-pri", text: "PDF" }); b2.onclick = () => void jaga(hub, W, los, belumDiisi(dr, c, los), () => { pushHist(hub, c, los, rxPlain(hub, c, blocks), true); void savePdf(hub.plugin, rxPdf(hub, c, blocks), `${hub.plugin.data.settings.noteFolder || "MedPro"}/Resep`, `Resep ${dr.pt.name || dxLabel(dr) || "pasien"}`); play("chime"); });
		}
		if (!los.length) {
			const e = side.createDiv("mp-rx4-sideempty");
			e.createDiv({ cls: "mp-rx4-paper0", text: "R/" });
			e.createDiv({ cls: "mp-rx4-emt", text: "Kertas resep tampil di sini" });
			e.createDiv({ cls: "mp-rx4-ems", text: "Lengkap dengan kop dokter, signa Latin, jumlah romawi, Pro, PDF ber-QR & tanda tangan." });
			return;
		}
		// status keamanan
		const sb = side.createEl("button", { cls: "mp-rx4-safe " + (red ? "is-red" : amb ? "is-amber" : "is-green") });
		sb.createSpan({ cls: "mp-rx4-safei", text: red ? "⛔" : amb ? "⚠️" : "✅" });
		const sbt = sb.createDiv("mp-grow"); sbt.createDiv({ cls: "mp-rx4-safet", text: red ? `${red} masalah serius` : amb ? `${amb} perlu perhatian` : "Tidak ditemukan masalah pada data tersedia" }); sbt.createDiv({ cls: "mp-rx4-safes", text: `Alergi · dosis · ginjal · hamil · interaksi · dobel${W.length - red - amb ? ` · ${W.length - red - amb} info` : ""}${W.length ? "" : " · bukan jaminan aman"}` });
		sb.createSpan({ cls: "mp-rx4-safec", text: ss.safeOpen ? "▲" : "▼" });
		sb.onclick = () => { ss.safeOpen = !ss.safeOpen; sv(hub); refresh(); };
		if (ss.safeOpen) { if (W.length) safetyCard(side, W); statusKategori(side.createDiv("mp-rx4-safel"), W, dr); }
		const M = belumDiisi(dr, c, los); if (M.length) { const k = side.createDiv("mp-rxl"); k.createDiv({ cls: "k", text: "Belum diisi" }); for (const m of M) k.createSpan({ text: m }); }
		paperCard(hub, side, c, blocks, los, W);
		const cd = side.createEl("details", { cls: "mp-md-det mp-rx4-cost" }); cd.createEl("summary", { text: "💰 Merek, Fornas & perkiraan biaya" });
		costCard(hub, cd, los);
		// pemeriksaan tambahan: terbuka hanya bila diminta, digambar saat dibuka
		const lipat = (k: "ix" | "jd", t: string, f: (h: HTMLElement) => void) => { const d = side.createEl("details", { cls: "mp-md-det mp-rx4-cost" }); d.createEl("summary", { text: t }); const O = OPEN.get(hub) ?? new Set<string>(); OPEN.set(hub, O); let done = false; const go = () => { if (d.open) O.add(k); else O.delete(k); if (d.open && !done) { done = true; try { f(d.createDiv()); } catch (e) { console.error(e); } } }; d.addEventListener("toggle", go); if (O.has(k)) d.open = true; };
		if (los.length > 1) lipat("ix", "⚡ Matriks interaksi semua obat", (h) => ixMatrix(hub, h, los));
		lipat("jd", "🕘 Jadwal minum & garis waktu 24 jam", (h) => scheduleCard(h, los));
		if (s.panel === "etiket") etiketCard(hub, side, c, los);
		if (s.panel === "wa") waCard(hub, side, c, los);
	};
	refresh();
}


export const FREQS: [string, string][] = [["1", "1×"], ["2", "2×"], ["3", "3×"], ["4", "4×"], ["6", "6× (tiap 4 jam)"], ["0.5", "Tiap 48 jam"], ["0", "Bila perlu"]];
export const MEALS: [Meal, string][] = [["sesudah", "Sesudah makan (p.c.)"], ["sebelum", "Sebelum makan (a.c.)"], ["bersama", "Bersama makan (d.c.)"], ["kosong", "Perut kosong"], ["bebas", "Bebas"], ["-", "—"]];
export const MANUAL_K: [SedK, string][] = [["tab", "💊 Tablet"], ["kap", "💊 Kapsul"], ["syr", "🥄 Sirup"], ["drop", "💧 Drop"], ["supp", "🔻 Supositoria"], ["krim", "🧴 Krim"], ["salep", "🧴 Salep"], ["gel", "🧴 Gel"], ["losio", "🧴 Losio"], ["mata", "👁️ Tetes mata"], ["salepmata", "👁️ Salep mata"], ["telinga", "👂 Tetes telinga"], ["hidung", "👃 Semprot hidung"], ["mdi", "🌬️ Inhaler"], ["sachet", "🧂 Sachet"], ["inj", "💉 Injeksi"], ["lain", "📦 Lainnya"]];
export const SK_FORM = (k: SedK) => (["tab", "kap", "syr", "drop", "supp", "inj"].includes(k) ? k : "lain");

function lineCard(hub: HubView, box: HTMLElement, l: PLine, i: number, c: Ctx, reg: Map<string, LineReg>, live: () => void, rer: () => void) {
	const s = rxs(hub); const dr = s.draft;
	const d = l.d ? c.D.find((x) => x.id === l.d) : undefined;
	const open = s.panel === "open:" + l.k;
	const card = box.createDiv("mp-rx4-line" + (open ? " is-open" : "") + (l.pg ? " is-pg" : ""));
	card.style.setProperty("--c", d ? catOf(d.cat).color : "#64748b");
	const o0 = lineOut(hub, l, c);
	const head = card.createDiv("mp-rx4-lh");
	head.setAttr("role", "button"); head.setAttr("aria-expanded", String(open)); head.tabIndex = 0;
	const ic = head.createDiv("mp-rx4-lic"); ic.createSpan({ cls: "mp-rx4-lice", text: o0.sd.ic }); ic.createSpan({ cls: "mp-rx4-lno", text: l.pg ? l.pg : String(i + 1) });
	const sum = head.createDiv("mp-rx4-lsum");
	const tools = head.createDiv("mp-rx4-ltools");
	const ib = (icon: string, title: string, fn: () => void) => { const b = tools.createEl("button", { cls: "mp-rx4-ib", attr: { "aria-label": title, title } }); setIcon(b, icon); b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fn(); }; };
	if (i > 0) ib("arrow-up", "Naikkan", () => { dr.lines.splice(i, 1); dr.lines.splice(i - 1, 0, l); sv(hub); rer(); });
	if (i < dr.lines.length - 1) ib("arrow-down", "Turunkan", () => { dr.lines.splice(i, 1); dr.lines.splice(i + 1, 0, l); sv(hub); rer(); });
	ib("copy", "Duplikat", () => { dr.lines.splice(i + 1, 0, { ...l, k: uid() }); sv(hub); rer(); });
	ib("trash-2", "Hapus", () => hapusBaris(hub, l.name, () => { dr.lines.splice(i, 1); if (s.panel === "open:" + l.k) s.panel = ""; }, rer));
	const chev = head.createSpan({ cls: "mp-rx4-chev" }); setIcon(chev, open ? "chevron-up" : "chevron-down");
	const toggleOpen = () => { s.panel = open ? "" : "open:" + l.k; sv(hub); rer(); };
	head.onclick = (e) => { if ((e.target as HTMLElement).closest(".mp-rx4-ltools")) return; toggleOpen(); };
	head.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(); } };
	const warn = card.createDiv("mp-rx4-lw");
	reg.set(l.k, { sum, warn, card }); tandaBaris(hub, box, card, ic, head, l, dr, rer);
	if (!open) return;
	const body = card.createDiv("mp-rx4-lb");
	const draw = () => {
		body.empty();
		const cc = ctxOf(hub, dr);
		const o = lineOut(hub, l, cc);
		const set = (fn: () => void) => { freeze(l, d, ctxOf(hub, dr)); fn(); sv(hub); draw(); live(); };
		// --- sediaan
		if (d) {
			const r = body.createDiv("mp-rx4-cr"); r.createDiv({ cls: "mp-rx4-crl", text: "Sediaan & kekuatan" });
			const ch = r.createDiv("mp-rx4-chips mp-rx4-preps");
			d.preps.forEach((pp, j) => {
				const sd = sedOf(pp, d.name);
				const b = ch.createEl("button", { cls: "mp-rx4-chip mp-rx4-prep" + (j === l.prep ? " is-on" : "") });
				b.createSpan({ cls: "mp-rx4-prepi", text: sd.ic }); b.createSpan({ text: pp.label });
				b.onclick = () => { l.prep = j; delete l.qty; delete l.per; delete l.site; if (!l.auto) { const a = autoDose(d, cc, j); l.dose = a.dose; l.unit = a.unit; } sv(hub); draw(); live(); };
			});
		} else {
			const r = body.createDiv("mp-k-row");
			const w = r.createDiv("mp-k-field mp-grow"); w.createEl("label", { cls: "mp-k-label", text: "Nama obat & kekuatan" });
			const x = w.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "mis. Ambroksol sirup 15 mg/5 mL" } }); x.value = l.name; x.oninput = () => { l.name = x.value; sv(hub); live(); };
			chipRow(body, "Bentuk sediaan", MANUAL_K, l.sk ?? (l.form as SedK) ?? "tab", (v) => { l.sk = v as SedK; l.form = SK_FORM(v as SedK); delete l.qty; sv(hub); draw(); live(); }, "mp-rx4-scroll");
		}
		// --- dosis
		const g = body.createDiv("mp-rx4-g");
		if (d && (o.units !== null || o.ml !== null)) {
			const a = eff(l, d, cc);
			let step = Math.max(a.dose * 0.1, 0.01);
			if (o.units !== null && o.p?.mg) step = o.p.mg * (o.form === "kap" ? 1 : 0.5);
			else if (o.ml !== null && o.p?.mgMl) step = o.p.mgMl * (o.form === "drop" ? 0.1 : 1.25);
			if (a.unit === "g") step /= 1000; else if (a.unit === "mcg") step *= 1000;
			const rnd = (x: number) => (x >= 10 ? Math.round(x * 10) / 10 : Math.round(x * 1000) / 1000);
			const eq = o.units !== null ? `= ${o.puyer ? "puyer" : `${fracWord(o.units)} ${o.form === "kap" ? "kapsul" : o.form === "supp" ? "supositoria" : "tablet"}`}` : `= ${nf(o.ml!)} mL${o.form === "syr" && spoon(o.ml!) ? ` · ${spoon(o.ml!)}` : ""}`;
			const aa = autoDose(d, cc, l.prep);
			stepper(g, { cls: "is-dose", label: "Dosis per kali", val: nf(a.dose).replace(/\./g, ""), unit: a.unit, sub: eq, dec: () => set(() => { l.dose = Math.max(step, rnd(a.dose - step)); delete l.qty; }), inc: () => set(() => { l.dose = rnd(a.dose + step); delete l.qty; }), set: (v) => { const n = toNum(v.replace(/\./g, "").replace(",", ".")); if (n > 0) set(() => { l.dose = n; delete l.qty; }); } });
			const hint = body.createDiv("mp-rx4-hint");
			hint.createSpan({ text: `${l.auto ? "⚙️ Dosis otomatis" : "✍️ Dosis manual"}${aa.regTxt ? ` · ${aa.regTxt}` : ""}${aa.lo !== undefined ? ` · rentang pasien ini ${nf(aa.lo)}–${nf(aa.hi!)} ${aa.unit}/kali` : ""}` });
			if (!l.auto) { const b = hint.createEl("button", { cls: "mp-rx4-link", text: "↺ kembali otomatis" }); b.onclick = () => { l.auto = true; delete l.qty; sv(hub); draw(); live(); }; }
		} else if (!["inj", "inf", "pen"].includes(o.sd.k)) {
			const per = l.per ?? o.sd.per;
			const stp = o.sd.k === "sachet" || o.sd.k === "supp" ? 0.5 : 1;
			const PU: Partial<Record<SedK, string>> = { mata: "tetes", telinga: "tetes", hidung: "semprot", mdi: "semprot", dpi: "hirupan", vagina: "tablet", sachet: "sachet", supp: "supp", neb: "respul", spraysl: "semprot", patch: "plester" };
			stepper(g, { label: `Jumlah per pakai`, val: nf(per), unit: PU[o.sd.k] ?? (o.sd.g === "topikal" ? "× oles" : o.sd.lay), dec: () => { l.per = Math.max(stp, per - stp); delete l.qty; sv(hub); draw(); live(); }, inc: () => { l.per = per + stp; delete l.qty; sv(hub); draw(); live(); } });
		}
		// --- lama
		stepper(g, { label: "Lama", val: String(l.days), unit: "hari", dec: () => { l.days = Math.max(1, l.days - 1); delete l.qty; sv(hub); draw(); live(); }, inc: () => { l.days = l.days + 1; delete l.qty; sv(hub); draw(); live(); }, set: (v) => { const n = Math.round(toNum(v)); if (n > 0) { l.days = n; delete l.qty; sv(hub); draw(); live(); } }, mode: "numeric" });
		// --- jumlah
		const q = o.qty;
		stepper(g, { label: l.qty ? "Jumlah (manual)" : "Jumlah (otomatis)", val: `No. ${roman(q)}`, sub: `${q} ${o.units !== null && !o.puyer ? (o.form === "kap" ? "kapsul" : o.form === "supp" ? "supositoria" : "tablet") : o.ml !== null ? "botol" : o.puyer ? "bungkus" : o.sd.cont || "buah"}`, dec: () => { l.qty = Math.max(1, q - 1); sv(hub); draw(); live(); }, inc: () => { l.qty = q + 1; sv(hub); draw(); live(); }, cls: "is-qty" });
		if (l.qty) { const b = body.createEl("button", { cls: "mp-rx4-link", text: "↺ jumlah otomatis" }); b.onclick = () => { delete l.qty; sv(hub); draw(); live(); }; }
		const dw = body.createDiv("mp-rx4-chips mp-rx4-days");
		for (const n of DAY_CHIPS) { const b = dw.createEl("button", { cls: "mp-rx4-chip is-sm" + (n === l.days ? " is-on" : ""), text: `${n} hari` }); b.onclick = () => { l.days = n; delete l.qty; sv(hub); draw(); live(); }; }
		if (!l.rk) doseVisual(body.createDiv("mp-rxv"), o);
		// --- frekuensi
		const fq = eff(l, d, cc).freq;
		chipRow(body, "Berapa kali sehari", FREQS, l.iv ? "" : String(fq), (v) => set(() => { l.freq = +v; delete l.iv; delete l.qty; }));
		if (fq <= 0) {
			const r = chipRow(body, "Bila perlu untuk", PRN_IND.map((x) => [x, x] as [string, string]), l.prn ?? "", (v) => { l.prn = l.prn === v ? undefined : v; sv(hub); draw(); live(); });
			const b = r.createEl("button", { cls: "mp-rx4-chip is-add", text: "lainnya…" }); b.onclick = async () => { const t = await askText("Bila perlu untuk…", l.prn ?? "", "mis. nyeri kepala"); if (t !== null) { l.prn = t.trim() || undefined; sv(hub); draw(); live(); } };
		}
		// --- waktu (oral)
		if (["oral", "cair"].includes(o.sd.g) || o.puyer) {
			const r = chipRow(body, "Waktu minum", MEALS, l.meal, (v) => { l.meal = v as Meal; sv(hub); draw(); live(); });
			const h = r.createEl("button", { cls: "mp-rx4-chip" + (l.hs ? " is-on" : ""), text: "🌙 Sebelum tidur (h.s.)" }); h.onclick = () => { l.hs = !l.hs; sv(hub); draw(); live(); };
		}
		// --- lokasi / area
		if (o.sd.sites) chipRow(body, o.sd.g === "mata" ? "Mata" : o.sd.g === "telinga" ? "Telinga" : "Lubang hidung", o.sd.sites, l.site ?? o.sd.sites[0][0], (v) => { l.site = v; delete l.qty; sv(hub); draw(); live(); });
		if (["krim", "salep", "gel", "losio", "pasta", "bedak"].includes(o.sd.k)) chipRow(body, "Area kulit (perkiraan gram dari FTU)", AREAS_FTU.map(([k, t, ftu]) => [k, `${t} · ${ftu} FTU`] as [string, string]), l.area ?? "", (v) => { l.area = l.area === v ? undefined : v; delete l.qty; sv(hub); draw(); live(); }, "mp-rx4-scroll");
		// --- racikan puyer
		if (d && o.form === "tab") chipRow(body, "Racikan (puyer/kapsul campur)", [["", "Tidak"], ["A", "Racikan A"], ["B", "Racikan B"], ["C", "Racikan C"]], l.pg ?? "", (v) => { l.pg = v || undefined; if (v) dr.pgOpt = { ...(dr.pgOpt ?? {}), [v]: dr.pgOpt?.[v] ?? { caps: false, fill: true } }; sv(hub); rer(); });
		// --- catatan & teks
		const r3 = body.createDiv("mp-k-row");
		const nw = r3.createDiv("mp-k-field mp-grow"); nw.createEl("label", { cls: "mp-k-label", text: "Catatan signa (opsional)" }); const ni = nw.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "mis. kocok dahulu · bila demam > 38 °C" } }); ni.value = l.note ?? ""; ni.oninput = () => { l.note = ni.value || undefined; sv(hub); live(); };
		const ed = body.createEl("details", { cls: "mp-md-det" });
		ed.createEl("summary", { text: l.r || l.s ? "✍️ Teks R/ & signa (diedit manual)" : "✍️ Edit teks R/ & signa langsung" });
		const ta = (label: string, val: string, on: (v: string) => void) => { const w = ed.createDiv("mp-k-field"); w.createEl("label", { cls: "mp-k-label", text: label }); const t = w.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: "2" } }); t.value = val; t.oninput = () => { on(t.value); sv(hub); live(); }; return t; };
		ta("Baris R/", l.r ?? o.r, (v) => (l.r = v));
		ta("Signa", l.s ?? o.s, (v) => (l.s = v));
		if (l.r || l.s) btn(ed, "Kembalikan teks otomatis", "rotate-ccw", () => { delete l.r; delete l.s; sv(hub); draw(); live(); }, "ghost");
		const fr = body.createDiv("mp-rx4-lfoot");
		if (d) { const lk = fr.createEl("button", { cls: "mp-rx4-link", text: "Buka halaman obat ↗" }); lk.onclick = () => { openDrug(hub, d.id); hub.navigate("medobat"); }; }
		const cl = fr.createEl("button", { cls: "mp-rx4-link", text: "Tutup ▲" }); cl.onclick = () => { s.panel = ""; sv(hub); rer(); };
	};
	draw();
}
function lineSum(e: HTMLElement, o: LO, dr: Draft) {
	e.empty();
	const t = e.createDiv("mp-rx4-lt");
	t.createSpan({ cls: "mp-rx4-lname", text: o.l.name || "(obat manual — ketuk untuk isi)" });
	if (o.strength && !o.l.rk) t.createSpan({ cls: "mp-rx4-lstr", text: o.strength });
	if (o.l.pg) t.createSpan({ cls: "mp-rx4-lpg", text: `racikan ${o.l.pg}${dr.pgOpt?.[o.l.pg]?.caps ? " · kapsul" : ""}` });
	const rx = e.createDiv("mp-rx4-lrx");
	rx.createSpan({ cls: "mp-rx4-lr", text: o.l.pg ? `${o.l.name} ${nf(toMg(o.dose, o.unit) >= 10 ? Math.round(toMg(o.dose, o.unit)) : Math.round(toMg(o.dose, o.unit) * 10) / 10)} mg / bungkus` : o.r.split("\n").join(" · ") });
	rx.createSpan({ cls: "mp-rx4-ls", text: o.s });
	e.createDiv({ cls: "mp-rx4-llay", text: capFirst(layLine(o)) });
	const tags = e.createDiv("mp-rx4-tags");
	const tg = (cls: string, text: string) => tags.createSpan({ cls: "mp-rxp-tag " + cls, text });
	if (o.l.auto) tg("is-auto", "dosis otomatis");
	if (o.renalOn) tg("is-renal", "🫘 disesuaikan ginjal");
	if (o.hepOn) tg("is-renal", "🫀 disesuaikan hati");
	if (o.abx) tg("is-abx", "antibiotik");
	if (o.narko) tg("is-red", "narkotika");
	if (o.psiko) tg("is-red", "psikotropika");
	if (o.d && RD.HIGH_ALERT[o.d.id]) tg("is-red", "high-alert");
	if (o.l.from && allDx(dr).length > 1) tg("mp-rxp-from", o.l.from);
}

function safetyCard(el: HTMLElement, W: W[]) {
	const k = el.createDiv("mp-rx4-safel");
	const cats = [...new Set(W.map((w) => w.cat))];
	const fbox = k.createDiv();
	const list = k.createDiv("mp-rxp-wl");
	const draw = (cat: string) => {
		list.empty();
		for (const w of W.filter((x) => !cat || x.cat === cat)) {
			const r = list.createDiv("mp-rxp-w is-" + w.lvl);
			r.createSpan({ cls: "mp-rxp-wc", text: w.cat });
			const t = r.createDiv("mp-grow"); t.createDiv({ text: w.t });
			if (w.act?.length) { const a = t.createDiv("mp-k-chips"); for (const [lbl, fn] of w.act) { const b = a.createEl("button", { cls: "mp-rxp-wa", text: lbl }); b.onclick = fn; } }
		}
	};
	if (cats.length > 2) { const f = fbox.createDiv("mp-rx4-chips mp-rxp-wf"); let cur = ""; const mk = (cat: string, label: string) => { const b = f.createEl("button", { cls: "mp-rx4-chip is-sm" + (cat === cur ? " is-on" : ""), text: label }); b.onclick = () => { cur = cat; f.querySelectorAll(".mp-rx4-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(cat); }; }; mk("", `Semua (${W.length})`); for (const ct of cats) mk(ct, `${ct} (${W.filter((w) => w.cat === ct).length})`); }
	draw("");
}

export function paperCard(hub: HubView, el: HTMLElement, c: Ctx, blocks: Block[], los: LO[], W: W[] = []) {
	const s = rxs(hub); const dr = c.dr; const doc = docOf(hub);
	const k = el.createDiv("mp-rx4-paperw");
	const paper = k.createDiv("mp-dz-paper mp-rxp-paper mp-rx4-paper");
	if (dr.cito || dr.pim) { const stp = paper.createDiv("mp-rx4-stamp"); stp.setText([dr.cito ? "CITO" : "", dr.pim ? "P.I.M." : ""].filter(Boolean).join(" · ")); }
	const kp = paper.createDiv("mp-dz-kop");
	kp.createDiv({ cls: "mp-dz-kop-n", text: dName(doc.name) });
	kp.createDiv({ cls: "mp-small", text: `SIP: ${doc.sip || "……………………"}` });
	if (doc.addr || doc.phone) kp.createDiv({ cls: "mp-small", text: [doc.addr, doc.phone ? `Telp. ${doc.phone}` : ""].filter(Boolean).join(" · ") });
	paper.createDiv({ cls: "mp-dz-date", text: `${doc.city || "…………"}, ${tglIndoLong()}` });
	if (dr.iter > 0) paper.createDiv({ cls: "mp-rxp-iter", text: `iter ${dr.iter}×` });
	for (const b of blocks) {
		const r = paper.createDiv("mp-dz-r");
		const rl = r.createDiv("mp-dz-rl");
		rl.createSpan({ cls: "mp-dz-rsym", text: "R/" });
		const tx = rl.createDiv("mp-grow");
		for (const [i, ln] of b.r.split("\n").entries()) tx.createDiv({ cls: (i ? "mp-dz-rsub" : "mp-dz-rmain") + (i === 0 && b.los.some((o) => o.narko) ? " mp-rxp-narko" : ""), text: ln.trim() });
		tx.createDiv({ cls: "mp-dz-sig", text: b.s });
		r.createDiv({ cls: "mp-dz-paraf", text: "∫" });
	}
	if (dr.note) paper.createDiv({ cls: "mp-rx4-pnote", text: dr.note });
	const pro = paper.createDiv("mp-dz-pro");
	pro.createDiv({ text: `Pro : ${dr.pt.name || "……………………"}` });
	pro.createDiv({ text: `Umur : ${dr.pt.age || "……"}${dr.pt.w ? `   BB: ${dr.pt.w} kg` : c.wAuto && c.type === "anak" ? `   BB: ± ${nf(c.w)} kg (perkiraan dari umur)` : ""}` });
	pro.createDiv({ text: `Alamat : ${dr.pt.addr || "……………………"}` });
	const txt = rxPlain(hub, c, blocks);
	const a = k.createDiv("mp-rx4-acts");
	const act = (ic: string, t: string, fn: () => void, pri = false, on = false) => { const b = a.createEl("button", { cls: "mp-rx4-act" + (pri ? " is-pri" : "") + (on ? " is-on" : "") }); setIcon(b.createSpan("mp-rx4-acti"), ic); b.createSpan({ text: t }); b.onclick = fn; };
	act("file-down", "PDF resep", () => void jaga(hub, W, los, belumDiisi(dr, c, los), () => { pushHist(hub, c, los, txt, true); void savePdf(hub.plugin, rxPdf(hub, c, blocks), `${hub.plugin.data.settings.noteFolder || "MedPro"}/Resep`, `Resep ${dr.pt.name || dxLabel(dr) || "pasien"}`); play("chime"); }), true);
	act("copy", "Salin", () => void jaga(hub, W, los, belumDiisi(dr, c, los), () => { void copy(txt, "Resep disalin"); pushHist(hub, c, los, txt, true); }));
	act("message-circle", "WA pasien", () => { s.panel = s.panel === "wa" ? "" : "wa"; sv(hub); rerender(hub); }, false, s.panel === "wa");
	act("tags", "Etiket", () => { s.panel = s.panel === "etiket" ? "" : "etiket"; sv(hub); rerender(hub); }, false, s.panel === "etiket");
	act("clipboard-plus", "Ke CPPT", () => { pushHist(hub, c, los, txt, true); cpptPrefill(hub, { dx: dr.dx ? allDx(dr).map((x) => ({ name: x.name, icd: x.icd, id: x.id || undefined })) : undefined, p: ["Terapi:", ...blocks.map((b) => `- R/ ${b.r.replace(/\n\s*/g, " ")} — ${b.s}`)].join("\n") }); });
	act("history", "Simpan", () => pushHist(hub, c, los, txt));
	act("star", "Favorit", async () => {
		const name = (await askText("Nama favorit (mis. ISPA anak versi saya):", dr.dx ? `${dxLabel(dr)}${c.type === "anak" ? " (anak)" : ""}` : "")) ?? "";
		if (!name.trim()) return;
		s.fav.unshift({ id: uid(), name: name.trim(), dx: dxLabel(dr), dxId: dr.dxId, lines: cloneLines(dr.lines), t: Date.now() }); sv(hub); new Notice(`⭐ Favorit "${name.trim()}" disimpan`); rerender(hub);
	});
	act("file-plus-2", "Resep baru", () => { const had = parkAndNew(hub); s.panel = ""; resetUndo(hub); sv(hub); rerender(hub); if (had) dsToast(hub.contentEl, `Resep sebelumnya disimpan sebagai draf · ${parked(hub).length} draf`, { kind: "success" }); }); // resep lama tidak hilang: diparkir di tombol Draf
	// identitas & tanda tangan
	const det = k.createEl("details", { cls: "mp-md-det" });
	if (s.showSig) det.open = true;
	det.ontoggle = () => { s.showSig = det.open; };
	det.createEl("summary", { text: `🧑‍⚕️ Kop dokter, tanda tangan digital & QR${doc.name ? ` — ${doc.name}` : ""}` });
	const df = det.createDiv("mp-k-row");
	const g = (label: string, key: "name" | "sip" | "addr" | "city" | "phone", ph: string) => { const w = df.createDiv("mp-k-field"); w.createEl("label", { cls: "mp-k-label", text: label }); const i = w.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: ph } }); i.value = doc[key]; i.oninput = () => { doc[key] = i.value; sv(hub); }; i.onchange = () => softRerender(hub, i); };
	g("Nama dokter", "name", "dr. Nama Anda"); g("No. SIP", "sip", "SIP …"); g("Alamat praktik", "addr", "Jl. …"); g("Kota", "city", "Makassar"); g("Telepon", "phone", "08…");
	const PS = s as RS & { paper?: string }; seg(det, [["a5", "A5"], ["a4", "A4"]], PS.paper === "a4" ? "a4" : "a5", (v) => { PS.paper = v; sv(hub); }, "Ukuran kertas PDF");
	const tg = det.createDiv("mp-k-row");
	toggle(tg, "QR verifikasi di PDF", s.qr, (v) => { s.qr = v; sv(hub); }, "apotek memindai QR untuk mencocokkan isi resep");
	toggle(tg, "Tanda tangan digital di PDF", s.useSig, (v) => { s.useSig = v; sv(hub); }, s.sig ? "tanda tangan tersimpan" : "gambar tanda tangan di bawah");
	sigPad(hub, det);
	const v = verifyText(hub, c, blocks);
	if (s.qr) det.createDiv({ cls: "mp-small mp-muted", text: `Kode verifikasi resep ini: ${v.code} (berubah bila isi resep berubah).` });
}

export function costCard(hub: HubView, el: HTMLElement, los: LO[]) {
	const k = card(el, { title: "Merek & perkiraan biaya", icon: "receipt" });
	const t = k.createEl("table", { cls: "mp-k-table mp-rxp-cost" });
	const h = t.createEl("thead").createEl("tr"); for (const x of ["Obat", "Jumlah", "Fornas", "Contoh merek", "Perkiraan"]) h.createEl("th", { text: x });
	const tb = t.createEl("tbody");
	let lo = 0, hi = 0, unk = 0;
	for (const o of los) {
		const r = tb.createEl("tr");
		r.createEl("td", { text: `${o.l.name}${o.strength ? ` ${o.strength}` : ""}` });
		r.createEl("td", { text: o.l.pg ? `puyer ${o.l.pg}` : o.units !== null ? `${o.puyer ? `${roman(o.qty)} puyer` : `${o.qty} ${o.form === "kap" ? "kaps" : "tab"}`}` : o.ml !== null ? `${o.qty} botol` : String(o.qty) });
		const fn = o.d ? fornasOf(hub, o.d.id) : ""; const fc = r.createEl("td"); if (fn && fn !== "x") badge(fc, FORNAS_INFO[fn].label.replace("Fornas · ", ""), fn === "FKTP" ? "green" : fn === "Program" ? "violet" : "blue"); else if (fn === "x") badge(fc, "Non-Fornas", "slate"); else fc.setText("–");
		r.createEl("td", { cls: "mp-small", text: o.d ? (MEREK[o.d.id] ?? []).slice(0, 3).map((x) => x.replace(/\s*\(kombinasi\)$/, "")).join(", ") || "–" : "–" });
		r.createEl("td", { text: o.price ? `Rp${Math.round(o.price[0]).toLocaleString("id-ID")}–${Math.round(o.price[1]).toLocaleString("id-ID")}` : "–" });
		if (o.price) { lo += o.price[0]; hi += o.price[1]; } else unk++;
	}
	const f = k.createDiv("mp-rxp-total");
	f.createDiv({ cls: "mp-strong", text: lo ? `Total ± Rp${Math.round(lo).toLocaleString("id-ID")} – Rp${Math.round(hi).toLocaleString("id-ID")}` : "Belum ada harga untuk obat ini" });
	f.createDiv({ cls: "mp-small mp-muted", text: `${unk ? `${unk} obat tanpa data harga (sirup/salep/injeksi). ` : ""}Harga eceran generik kasar — sunting tabelnya di menu Perkiraan harga resep.` });
	const a = f.createEl("a", { cls: "mp-small", text: "Buka tabel harga ↗", href: "#" }); a.onclick = (e) => { e.preventDefault(); hub.navigate("mharga"); };
}

/** 4.7: obat luar (selain per oral) memakai etiket biru, obat dalam etiket putih. */
const isLuar = (o: LO) => !["oral", "cair", "lain"].includes(o.sd.g);
export function etkOf(hub: HubView, c: Ctx, o: LO): Etk {
	const fk = faskes(hub); const doc = docOf(hub);
	const prn = o.freq <= 0 || /p\.?\s?r\.?\s?n|bila perlu/i.test(`${o.s} ${o.l.note ?? ""}`);
	const pr = (o.p ?? { form: o.sd.k === "kap" ? "kap" : o.sd.k === "supp" ? "supp" : o.sd.k === "drop" ? "drop" : ["syr", "susp"].includes(o.sd.k) ? "syr" : "tab", label: "" }) as Prep;
	let art: SVGElement | null = null;
	try {
		if (o.puyer) art = packetArt(1);
		else if (o.units !== null && ["tab", "kap", "supp"].includes(o.sd.k)) art = doseThumb(pr, { main: o.lay, tabs: o.units });
		else if (o.ml !== null && ["syr", "susp", "drop"].includes(o.sd.k)) art = doseThumb(pr, { main: o.lay, ml: o.ml });
		else if (["krim", "salep", "gel", "losio", "pasta", "salepmata"].includes(o.sd.k)) art = jarArt(o.sd.k === "gel" ? "#bae6fd" : o.sd.k === "losio" ? "#fef9c3" : "#fde68a");
	} catch (e) { console.error(e); }
	const notes: string[] = [];
	if (o.abx && o.freq > 0) notes.push("❗ Antibiotik — HABISKAN walau sudah merasa sehat");
	if (o.narko || o.psiko) notes.push("🔒 Simpan di tempat aman, jangan diberikan ke orang lain");
	if (o.l.note) notes.push(`📝 ${o.l.note}`);
	const fd = o.d ? RD.FOOD[o.d.id] : ""; if (fd) notes.push(`🥛 ${fd.split(/(?<=\.)\s/)[0]}`);
	return { kind: isLuar(o) ? "luar" : "dalam", title: `${o.d ? baseName(o.l.name) : o.l.name}${o.strength ? ` ${o.strength}` : ""}`, art, dose: o.lay, freq: o.freq > 0 ? Math.max(1, Math.round(o.freq)) : 0, when: o.mealTxt || undefined, days: o.freq > 0 && o.l.days ? o.l.days : undefined, total: o.qty > 0 ? `${o.qty} ${o.sd.lay}` : undefined, notes, patient: c.dr.pt.name, prn, footer: `${fk.name || dName(doc.name)}`, schedule: o.slots.length ? o.slots : undefined };
}
export function etiketCard(hub: HubView, el: HTMLElement, c: Ctx, los: LO[]) {
	const k = card(el, { title: "Etiket bergambar", icon: "tags", sub: "Putih = obat dalam (diminum) · biru = obat luar. Ketuk jam minum untuk mencoba menandai dosis; simpan gambar untuk difoto/dikirim atau cetak PDF untuk ditempel" });
	if (!los.length) { k.createDiv({ cls: "mp-muted mp-small", text: "Tambahkan obat ke resep dahulu." }); return; }
	const grid = k.createDiv("mp-rxp-etgrid");
	for (const o of los) { try { etkCard(grid, etkOf(hub, c, o)); } catch (e) { console.error(e); } }
	const det = k.createEl("details", { cls: "mp-rxp-etdet" });
	det.createEl("summary", { text: "🖼️ Pratinjau gambar etiket untuk dibagikan" });
	const cv = etiketCanvas(hub, c, los); cv.addClass("mp-rxp-etcv"); det.appendChild(cv);
	const a = k.createDiv("mp-k-row");
	btn(a, "Simpan / bagikan gambar", "image-down", () => void savePng(hub, cv, `Etiket ${c.dr.pt.name || "obat"}`), "primary");
	btn(a, "PDF etiket (tempel)", "printer", () => void savePdf(hub.plugin, etiketPdf(hub, c, los), `${hub.plugin.data.settings.noteFolder || "MedPro"}/Resep/Etiket`, `Etiket ${c.dr.pt.name || "obat"}`), "soft");
}
export function waCard(hub: HubView, el: HTMLElement, c: Ctx, los: LO[]) {
	const dr = c.dr;
	const msg = waText(hub, c, los);
	const k = card(el, { title: "Pesan WhatsApp (bahasa awam)", icon: "message-circle", sub: `${msg.length} karakter` });
	k.createDiv({ cls: "mp-jw-msg", text: msg });
	const r = k.createDiv("mp-k-row");
	const ph = dr.pt.phone ? waNum(dr.pt.phone) : "";
	const a = r.createEl("a", { cls: "mp-k-btn is-primary", text: ph ? `Kirim ke ${dr.pt.phone}` : "Buka WhatsApp", attr: { href: `https://wa.me/${ph}?text=${encodeURIComponent(msg)}` } });
	a.onclick = () => pushHist(hub, c, los, rxPlain(hub, c, blocksOf(hub, c).blocks), true);
	btn(r, "Salin pesan", "copy", () => void copy(msg), "soft");
	if (!dr.pt.phone) note(k, "Isi No. WhatsApp di kartu Pasien agar pesan langsung terkirim ke nomornya.", "slate");
}

// ================================================================== tab lain
export function favTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub);
	note(el, "Simpan racikan Anda dari tab Tulis (tombol Jadikan favorit). Dosis yang dihitung otomatis akan disesuaikan ulang dengan BB/usia pasien berikutnya.", "blue");
	if (!s.fav.length) { empty(el, "star", "Belum ada favorit", "Susun resep di tab Tulis lalu tekan Jadikan favorit."); return; }
	for (const fv of s.fav) {
		const k = card(el, { title: fv.name, icon: "star", sub: `${fv.dx || "tanpa diagnosis"} · ${fv.lines.length} obat` });
		k.createDiv({ cls: "mp-small", text: fv.lines.map((l) => `${l.name}${l.pg ? ` (puyer ${l.pg})` : ""}`).join(" · ") });
		const a = k.createDiv("mp-k-row");
		btn(a, "Pakai", "plus", () => { loadLines(hub, fv.lines); if (!s.draft.dx && fv.dx) { s.draft.dx = fv.dx; s.draft.dxId = fv.dxId; } sv(hub); rerender(hub); new Notice(`⭐ ${fv.name} dimuat`); }, "primary");
		btn(a, "Ganti nama", "pencil", async () => { const n = await askText("Nama favorit:", fv.name); if (n && n.trim()) { fv.name = n.trim(); sv(hub); rerender(hub); } }, "ghost");
		btn(a, "Hapus", "trash-2", async () => { if (!await tanya(`Hapus favorit "${fv.name}"?`)) return; s.fav = s.fav.filter((x) => x !== fv); sv(hub); rerender(hub); }, "ghost");
	}
}
export function histTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub);
	const k = card(el, { title: "Cari riwayat", icon: "search" });
	const box = k.createDiv("mp-md-search"); setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Nama pasien, diagnosis, atau obat…" } }); inp.value = s.hq;
	const list = el.createDiv();
	const draw = () => {
		list.empty();
		const q = inp.value.trim().toLowerCase();
		const hs2 = s.hist.filter((h) => !q || `${h.pname} ${h.dx} ${h.lines.map((l) => l.name).join(" ")}`.toLowerCase().includes(q)).slice(0, 120);
		if (!hs2.length) { empty(list, "history", s.hist.length ? "Tidak ada yang cocok" : "Belum ada riwayat", "Resep tersimpan otomatis saat disalin, dibuat PDF, atau dikirim ke WhatsApp."); return; }
		let day = "";
		for (const h of hs2) {
			const dd = tgl(h.t); if (dd !== day) { day = dd; list.createDiv({ cls: "mp-rxp-day", text: dd }); }
			const c = list.createDiv("mp-k-card mp-rxp-hist");
			const t = c.createDiv("mp-rxp-histh");
			t.createDiv({ cls: "mp-strong", text: h.pname || "Tanpa nama" });
			t.createSpan({ cls: "mp-small mp-muted", text: `${new Date(h.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}${h.dx ? ` · ${h.dx}` : ""}` });
			c.createDiv({ cls: "mp-small", text: h.lines.map((l) => l.name).join(" · ") });
			const a = c.createDiv("mp-k-row");
			btn(a, "Ulangi resep", "repeat", async () => { const dr = s.draft; if (dr.lines.length && !await tanya("Tambahkan ke resep yang sedang ditulis?")) return; if (!dr.lines.length) { dr.pt = { ...h.pt }; dr.pid = h.pid; dr.dx = h.dx; dr.dxId = h.dxId; } loadLines(hub, h.lines.map((l) => ({ ...l, auto: false }))); rerender(hub); new Notice("🔁 Resep diulang — periksa dosis & kondisi pasien terbaru"); }, "primary");
			btn(a, "Salin", "copy", () => void copy(h.txt), "soft");
			btn(a, "Hapus", "trash-2", () => dsBuang(hub.contentEl, () => s.hist, (L) => { s.hist = L; sv(hub); }, h, "Resep", draw), "ghost");
		}
	};
	inp.oninput = () => { s.hq = inp.value; draw(); };
	draw();
}
export function stockTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub);
	note(el, "Tandai ketersediaan obat di klinik/apotek Anda. Obat bertanda Habis akan diberi peringatan di resep beserta usulan penggantinya (golongan sama).", "blue");
	const k = card(el, { title: "Stok obat klinik", icon: "package" });
	const box = k.createDiv("mp-md-search"); setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari obat…" } }); inp.value = s.sq;
	const flt = k.createDiv("mp-k-chips");
	const cnt = (v: Stock) => Object.values(s.stock).filter((x) => x === v).length;
	badge(flt, `Habis ${cnt("habis")}`, "red"); badge(flt, `Sedikit ${cnt("sedikit")}`, "amber"); badge(flt, `Ada ${cnt("ada")}`, "green");
	const list = k.createDiv("mp-rxp-stock");
	const used = new Set(s.hist.flatMap((h) => h.lines.map((l) => l.d)).filter(Boolean) as string[]);
	const draw = () => {
		list.empty();
		const q = inp.value.trim();
		const D = q ? searchDrugs(q, allDrugs(hub.plugin)).slice(0, 60) : allDrugs(hub.plugin).filter((d) => s.stock[d.id] || used.has(d.id)).sort((a, b) => a.name.localeCompare(b.name));
		if (!D.length) { list.createDiv({ cls: "mp-small mp-muted", text: "Ketik nama obat untuk menandai stoknya. Obat yang pernah Anda resepkan akan muncul di sini." }); return; }
		for (const d of D) {
			const r = list.createDiv("mp-rxp-srow");
			const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: d.name }); t.createDiv({ cls: "mp-small mp-muted", text: d.cls });
			const sg = r.createDiv("mp-k-seg");
			for (const [v, lbl] of [["ada", "Ada"], ["sedikit", "Sedikit"], ["habis", "Habis"]] as [Stock, string][]) { const b = sg.createEl("button", { cls: "mp-k-seg-b is-" + v + (s.stock[d.id] === v ? " is-on" : ""), text: lbl }); b.onclick = () => { if (s.stock[d.id] === v) delete s.stock[d.id]; else s.stock[d.id] = v; sv(hub); rerender(hub); }; }
		}
	};
	inp.oninput = () => { s.sq = inp.value; draw(); };
	draw();
}
export function statTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub);
	if (!s.hist.length) { empty(el, "bar-chart-3", "Belum ada data", "Statistik dihitung dari riwayat resep."); return; }
	const mk = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
	const months = [...new Set(s.hist.map((h) => mk(h.t)))].sort().reverse();
	if (!s.month || !months.includes(s.month)) s.month = months[0];
	const r = el.createDiv("mp-k-row");
	select(r, "Bulan", months.map((m) => [m, new Date(m + "-01").toLocaleDateString("id-ID", { month: "long", year: "numeric" })] as [string, string]), s.month, (v) => { s.month = v; sv(hub); rerender(hub); }, { w: "200px" });
	const H = s.hist.filter((h) => mk(h.t) === s.month);
	const items = H.reduce((a, h) => a + h.n, 0);
	const rate = (f: (h: Hist) => boolean, g: (h: Hist) => boolean) => { const base = H.filter(f); return base.length ? [base.filter(g).length, base.length] : null; };
	const ispa = rate((h) => /ispa|common cold|rinofaringitis|nasofaringitis|faringitis akut|batuk/i.test(h.dx) && !/pneumonia/i.test(h.dx), (h) => h.abx);
	const diare = rate((h) => /diare|gastroenteritis/i.test(h.dx) && !/disentri|kolera/i.test(h.dx), (h) => h.abx);
	const mial = rate((h) => /mialgia|myalgia/i.test(h.dx), (h) => h.inj);
	const g = el.createDiv("mp-k-grid mp-rxp-kpi");
	const kpi = (label: string, val: string, sub: string, ok: boolean | null) => { const c = g.createDiv("mp-k-card mp-rxp-kpic" + (ok === null ? "" : ok ? " is-ok" : " is-bad")); c.createDiv({ cls: "mp-small mp-muted", text: label }); c.createDiv({ cls: "mp-rxp-kpiv", text: val }); c.createDiv({ cls: "mp-small", text: sub }); };
	kpi("Jumlah resep", String(H.length), `${items} item obat`, null);
	kpi("Rata-rata item/resep", H.length ? fmtN(items / H.length, 1) : "–", "target POR ≤ 2,6", H.length ? items / H.length <= 2.6 : null);
	kpi("Resep berantibiotik", H.length ? `${Math.round((H.filter((h) => h.abx).length / H.length) * 100)}%` : "–", `${H.filter((h) => h.abx).length} resep`, null);
	if (ispa) kpi("Antibiotik ISPA non-pneumonia", `${Math.round((ispa[0] / ispa[1]) * 100)}%`, `${ispa[0]}/${ispa[1]} · target ≤ 20%`, ispa[0] / ispa[1] <= 0.2);
	if (diare) kpi("Antibiotik diare non-spesifik", `${Math.round((diare[0] / diare[1]) * 100)}%`, `${diare[0]}/${diare[1]} · target ≤ 8%`, diare[0] / diare[1] <= 0.08);
	if (mial) kpi("Injeksi pada mialgia", `${Math.round((mial[0] / mial[1]) * 100)}%`, `${mial[0]}/${mial[1]} · target ≤ 1%`, mial[0] / mial[1] <= 0.01);
	const cnt = new Map<string, number>();
	for (const h of H) for (const l of h.lines) cnt.set(l.name, (cnt.get(l.name) ?? 0) + 1);
	const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
	const k = card(el, { title: "Obat paling sering diresepkan", icon: "bar-chart-3" });
	const mx = top[0]?.[1] ?? 1;
	for (const [n, v] of top) { const row = k.createDiv("mp-rxp-bar"); row.createDiv({ cls: "mp-rxp-barl", text: n }); const b = row.createDiv("mp-rxp-bart"); const fill = b.createDiv("mp-rxp-barf"); fill.style.width = `${Math.max(4, (v / mx) * 100)}%`; row.createDiv({ cls: "mp-rxp-barv", text: String(v) }); }
	const dx = new Map<string, number>(); for (const h of H) if (h.dx) dx.set(h.dx, (dx.get(h.dx) ?? 0) + 1);
	if (dx.size) { const k2 = card(el, { title: "Diagnosis terbanyak", icon: "stethoscope" }); for (const [n, v] of [...dx.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) { const row = k2.createDiv("mp-rxp-bar"); row.createDiv({ cls: "mp-rxp-barl", text: n }); const b = row.createDiv("mp-rxp-bart"); b.createDiv("mp-rxp-barf is-dx").style.width = `${Math.max(4, (v / ([...dx.values()].reduce((a, x) => Math.max(a, x), 1))) * 100)}%`; row.createDiv({ cls: "mp-rxp-barv", text: String(v) }); } }
	note(el, "Indikator Penggunaan Obat Rasional (POR) Kemenkes dihitung dari kata kunci diagnosis pada riwayat resep. Isi diagnosis di setiap resep agar angkanya akurat.", "slate");
}

/** Canvas → PNG Blob secara sinkron (toBlob kadang tidak memanggil balik di WebView tertentu). */
function pngBlob(cv: HTMLCanvasElement): Blob { const b64 = cv.toDataURL("image/png").split(",")[1]; const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: "image/png" }); }
