/**
 * MedPro 3.3 — "Tulis resep" (Resep Pro): editor resep bebas yang menghitung sendiri jumlah obat, menyesuaikan dosis
 * ginjal, memeriksa keamanan (lansia, hamil/menyusui, high-alert, LASA, narkotika, antibiotik, makanan, stok, Fornas),
 * lalu mengeluarkan resep (salin/PDF ber-QR & tanda tangan), etiket bergambar, dan pesan WhatsApp berbahasa awam.
 * Tab: Tulis · Per penyakit · Favorit · Riwayat · Stok · Statistik.
 */
import { PT, ctxPop, ptShort } from "./smart";
import { Notice, normalizePath, setIcon } from "obsidian";
import qrcode from "qrcode-generator";
import type { HubView } from "./hub-view";
import type { Drug, Prep } from "./med-data";
import { DISEASES, Disease, RxItem } from "./med-dis";
import { DEFAULT_PT, Patient, ageMonths, apls, calc, crcl, num as nf, regText, searchDrugs } from "./med-engine";
import { autoPrep, autoReg, parseAgeMonths, roman } from "./med-rx";
import { allDrugs, catOf, med, openDrug } from "./medis";
import { runCheck } from "./f-rxcheck";
import { cppt, cpptPrefill } from "./med-cppt";
import { patientAge, lastWeight, patientSelect } from "./f-common";
import { labsOf } from "./f-labtren";
import { fornasOf } from "./f-icd";
import { FORNAS_INFO } from "./f-icd-data";
import { MEREK } from "./obat-merek";
import { CRUSH, DANGER, PRICE0, faskes, hs, waNum } from "./f-obat2";
import { timingOf } from "./drug-edu";
import { lactCat, pregCat } from "./f-preg";
import { drawInk, kop, measure, newPdf, para, pdfSafe, savePdf, signExtra, tglIndoLong } from "./med-pdf";
import { askText, badge, btn, card, copy, empty, fmtN, isoDay, note, pageHead, select, store, tabs, tgl, toggle, uid } from "./kit";
import * as RD from "./rx-data";
import { cpOf, hepRule, HepRule } from "./renal-dose";
import { HERBS, qtList } from "./obat-x-data";
import { play } from "./sound";

// ================================================================== model
type Meal = "sebelum" | "sesudah" | "bersama" | "kosong" | "bebas" | "-";
export interface PLine { k: string; d?: string; from?: string; name: string; prep: number; dose: number; unit: string; freq: number; days: number; qty?: number; meal: Meal; hs?: boolean; pg?: string; r?: string; s?: string; note?: string; auto?: boolean; form?: string; reg?: number }
interface PPt { name: string; age: string; w: string; addr: string; sex: "L" | "P"; scr: string; egfr: string; preg: boolean; lact: boolean; allergy: string; phone: string }
interface DxRef { name: string; id: string; icd: string }
interface Draft { pid: string; pt: PPt; dx: string; dxId: string; icd: string; more?: DxRef[]; lines: PLine[]; note: string; ctrl: string; iter: number; renalAuto: boolean }
interface Fav { id: string; name: string; dx: string; dxId: string; lines: PLine[]; t: number }
interface Hist { id: string; t: number; pid: string; pname: string; dx: string; dxId: string; lines: PLine[]; pt: PPt; txt: string; n: number; abx: boolean; inj: boolean }
type Stock = "ada" | "sedikit" | "habis";
interface RS { tab: string; draft: Draft; fav: Fav[]; hist: Hist[]; stock: Record<string, Stock>; sig: string; useSig: boolean; qr: boolean; month: string; hq: string; sq: string; showSig: boolean; panel: string }
const newPt = (): PPt => ({ name: "", age: "", w: "", addr: "", sex: "L", scr: "", egfr: "", preg: false, lact: false, allergy: "", phone: "" });
const newDraft = (): Draft => ({ pid: "", pt: newPt(), dx: "", dxId: "", icd: "", more: [], lines: [], note: "", ctrl: "", iter: 0, renalAuto: true });
/** Semua diagnosis resep (utama + tambahan), mis. BPPV + Hipertensi + Vascular headache. */
const allDx = (dr: Draft): DxRef[] => [...(dr.dx ? [{ name: dr.dx, id: dr.dxId, icd: dr.icd }] : []), ...(dr.more ?? [])];
const dxLabel = (dr: Draft) => allDx(dr).map((x) => x.name).join(" + ");
function addDx(dr: Draft, x: DxRef) {
	if (allDx(dr).some((y) => (x.id && y.id === x.id) || y.name.toLowerCase() === x.name.toLowerCase())) return false;
	if (!dr.dx) { dr.dx = x.name; dr.dxId = x.id; dr.icd = x.icd; } else (dr.more ??= []).push(x);
	return true;
}
function removeDx(dr: Draft, i: number) {
	const all = allDx(dr); all.splice(i, 1);
	const [a, ...rest] = all; dr.dx = a?.name ?? ""; dr.dxId = a?.id ?? ""; dr.icd = a?.icd ?? ""; dr.more = rest;
	for (const l of dr.lines) if (l.from && !all.some((x) => x.name === l.from)) delete l.from;
}
export const rxs = (hub: HubView) => store<RS>(hub, "rxpro", () => ({ tab: "tulis", draft: newDraft(), fav: [], hist: [], stock: {}, sig: "", useSig: true, qr: true, month: "", hq: "", sq: "", showSig: false, panel: "" }));
const sv = (hub: HubView) => hub.plugin.requestSave();
let busy = false;
/** Render ulang aman (tidak bersarang saat elemen fokus dicabut dari DOM). */
function rerender(hub: HubView) { if (busy) return; busy = true; try { hub.renderPage(); } finally { busy = false; } }
/** Render ulang setelah kolom selesai diubah — kecuali pengguna sudah pindah ke kolom lain (agar keyboard HP tidak tertutup). */
function softRerender(hub: HubView, from: HTMLElement) {
	window.setTimeout(() => { if (busy) return; const a = document.activeElement as HTMLElement | null; if (a && a !== from && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.isConnected) return; rerender(hub); }, 0);
}
const toNum = (s: string) => { const n = parseFloat(String(s ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };

// ================================================================== konteks pasien
interface Ctx { pt: Patient; ageM: number | null; type: "anak" | "dewasa"; wAuto: boolean; w: number; cr: number; crLbl: string; old: boolean; dr: Draft; D: Drug[]; hub: HubView }
function ctxOf(hub: HubView, dr: Draft): Ctx {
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
const toMg = (v: number, u: string) => (u === "g" ? v * 1000 : u === "mcg" ? v / 1000 : v);
function defPrep(d: Drug, type: "anak" | "dewasa"): number {
	const order = type === "anak" ? ["syr", "drop", "tab", "kap"] : ["tab", "kap", "syr", "drop"];
	for (const f of order) { const i = d.preps.findIndex((p) => p.form === f); if (i >= 0) return i; }
	return 0;
}
function defDays(d: Drug): number { return isAbx(d) ? 5 : ["kardio", "endo"].includes(d.cat) ? 30 : d.cat === "topikal" ? 7 : 3; }
interface Auto { dose: number; unit: string; freq: number; prep: number; reg: number; lo?: number; hi?: number; regTxt?: string }
/** Hitung dosis bawaan untuk pasien: regimen & sediaan dipilih otomatis (dosis anak per kg). */
function autoDose(d: Drug, c: Ctx, prepForce?: number): Auto {
	const picked = autoReg(d, c.pt);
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
function newLine(d: Drug, c: Ctx, prepForce?: number, days?: number): PLine {
	const a = autoDose(d, c, prepForce);
	let meal: Meal = "-", hsx = false;
	try { const t = timingOf(d); meal = t.meal as Meal; hsx = t.when === "malam"; } catch { /* */ }
	return { k: uid(), d: d.id, name: d.name, prep: a.prep, dose: a.dose, unit: a.unit, freq: a.freq, days: days ?? defDays(d), meal, hs: hsx, auto: true, reg: a.reg };
}
/** Nilai yang dipakai: baris otomatis dihitung ulang tiap kali data pasien berubah. */
function eff(l: PLine, d: Drug | undefined, c: Ctx): { dose: number; unit: string; freq: number; a?: Auto } {
	if (d && l.auto) { const a = autoDose(d, c, l.prep); return { dose: a.dose, unit: a.unit, freq: l.freq === 0 ? 0 : a.freq, a }; }
	return { dose: l.dose, unit: l.unit, freq: l.freq };
}
function freeze(l: PLine, d: Drug | undefined, c: Ctx) { if (!l.auto) return; const e = eff(l, d, c); l.dose = e.dose; l.unit = e.unit; if (l.freq !== 0) l.freq = e.freq; l.auto = false; }

// ================================================================== teks resep per baris
type Lvl = "red" | "amber" | "blue";
interface W { lvl: Lvl; cat: string; t: string; k?: string; act?: [string, () => void][] }
interface LO { l: PLine; d?: Drug; p?: Prep; form: string; r: string; s: string; qty: number; units: number | null; ml: number | null; dose: number; unit: string; freq: number; puyer: boolean; abx: boolean; renal?: RD.RenalRule; renalOn: boolean; lay: string; slots: string[]; mealTxt: string; price: [number, number] | null; strength: string; narko: boolean; psiko: boolean; hep?: HepRule; hepOn?: boolean }
const strengthOf = (p?: Prep) => (p ? p.label.replace(/^(Tablet|Kapsul|Kaplet|Sirup( kering)?( forte)?|Suspensi( forte)?|Drops?|Tetes|Injeksi|Ampul|Vial|Supositoria|Salep|Krim|Gel)\s*/i, "") : "");
function fracWord(u: number): string { const w = Math.floor(u + 1e-9), f = u - w; const fr = Math.abs(f - 0.5) < 0.01 ? "½" : Math.abs(f - 0.25) < 0.01 ? "¼" : Math.abs(f - 0.75) < 0.01 ? "¾" : f > 0.01 ? nf(f) : ""; return w && fr ? `${w}${fr}` : w ? String(w) : fr || nf(u); }
function romanU(u: number): string { const w = Math.floor(u + 1e-9), f = u - w; const fr = Math.abs(f - 0.5) < 0.01 ? "½" : Math.abs(f - 0.25) < 0.01 ? "¼" : Math.abs(f - 0.75) < 0.01 ? "¾" : ""; if (!fr && f > 0.01) return nf(u); return `${w ? roman(w) : ""}${fr}` || "I"; }
function spoon(ml: number): string | null { const q = Math.round((ml / 5) * 4) / 4; if (Math.abs(q * 5 - ml) > 0.26 || q <= 0) return null; return `cth ${romanU(q)}`; }
function slotsOf(freq: number, hsx?: boolean): string[] { if (freq <= 0) return []; if (freq < 1) return [hsx ? "Malam" : "Pagi"]; return freq === 1 ? [hsx ? "Malam" : "Pagi"] : freq === 2 ? ["Pagi", "Malam"] : freq === 3 ? ["Pagi", "Siang", "Malam"] : ["Pagi", "Siang", "Sore", "Malam"]; }
const MEAL_ABBR: Record<Meal, string> = { sebelum: "a.c.", sesudah: "p.c.", bersama: "d.c.", kosong: "a.c.", bebas: "", "-": "" };
const MEAL_LAY: Record<Meal, string> = { sebelum: "30 menit sebelum makan", sesudah: "sesudah makan", bersama: "bersama makan", kosong: "saat perut kosong (1 jam sebelum makan)", bebas: "boleh sebelum atau sesudah makan", "-": "" };
function priceRows(hub: HubView) { return hs(hub).prices ?? PRICE0; }
function lineOut(hub: HubView, l: PLine, c: Ctx): LO {
	const d = l.d ? c.D.find((x) => x.id === l.d) : undefined;
	const p = d?.preps[l.prep];
	const form = p?.form ?? l.form ?? "lain";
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
	if (p && (form === "tab" || form === "kap") && p.mg && unit !== "x") units = mg / p.mg;
	if (p && (form === "syr" || form === "drop") && p.mgMl && !topical && unit !== "x") ml = Math.round((mg / p.mgMl) * 10) / 10;
	const am = c.ageM ?? 360;
	const nice = units !== null && Math.abs(units * 2 - Math.round(units * 2)) < 1e-6 && units >= 0.5 && !(form === "kap" && units % 1 !== 0);
	const puyer = !l.pg && units !== null && form !== "kap" && (!nice || (c.type === "anak" && am < 72 && units % 1 !== 0));
	const doses = freq > 0 ? Math.max(1, Math.ceil(freq * l.days - 1e-9)) : Math.max(1, Math.ceil(2 * l.days));
	let qty = l.qty ?? 0;
	const abbr = ABBR[form] ?? "";
	const strength = strengthOf(p);
	const fq = freq <= 0 ? "p.r.n." : freq < 1 ? "1 dd" : `${fmtN(freq, 0)} dd`;
	const meal = MEAL_ABBR[l.meal] ? ` ${MEAL_ABBR[l.meal]}` : "";
	const tail = `${meal}${l.hs && freq === 1 ? " h.s." : ""}${freq > 0 && freq < 1 ? " (tiap 48 jam)" : ""}${abx && freq > 0 ? " (habiskan)" : ""}${l.note ? ` (${l.note})` : ""}`;
	const qtyTxt = (q: number) => `${roman(q)}${narko || psiko ? ` (${RD.terbilang(q)})` : ""}`;
	let r = "", s = "", lay = "";
	if (units !== null && !puyer) {
		if (!qty) qty = Math.ceil(units * doses - 1e-9);
		r = `${l.name} ${abbr} ${strength} No. ${qtyTxt(qty)}`;
		s = `S ${fq} ${abbr} ${romanU(units)}${tail}`;
		lay = `${fracWord(units)} ${form === "kap" ? "kapsul" : "tablet"}`;
	} else if (units !== null && puyer) {
		const per = mg >= 10 ? Math.round(mg) : Math.round(mg * 10) / 10;
		if (!qty) qty = doses;
		r = `${l.name} ${nf(per)} mg\n    m.f. pulv. dtd No. ${qtyTxt(qty)}`;
		s = `S ${fq} pulv I${tail}`;
		lay = "1 bungkus puyer";
	} else if (ml !== null) {
		const vol = form === "drop" ? 15 : 60;
		if (!qty) qty = Math.max(1, Math.ceil((ml * doses) / vol - 1e-9));
		r = `${l.name} ${abbr} ${strength} fl. ${roman(qty)}`;
		const sp = form === "syr" ? spoon(ml) : null;
		s = `S ${fq} ${sp ?? `${nf(ml)} mL`}${tail}`;
		lay = sp ? `${sp.replace("cth ", "").replace(/^I$/, "1").replace(/^II$/, "2").replace(/^III$/, "3")} sendok teh (${nf(ml)} mL)` : `${nf(ml)} mL${form === "drop" ? " (pakai pipet/takaran)" : ""}`;
	} else {
		if (!qty) qty = 1;
		r = `${l.name}${p ? ` ${p.label}` : ""} No. ${qtyTxt(qty)}`;
		s = form === "inj" || form === "inf" ? "S imm" : form === "supp" ? `S ${fq} supp I${tail}` : form === "neb" ? `S ${fq} nebul I${tail}` : form === "drop" ? `S ${fq} gtt I${tail}` : `S ${fq} u.e.${tail}`;
		lay = form === "supp" ? "1 supositoria (lewat dubur)" : form === "neb" ? "1 ampul untuk nebul/uap" : form === "inj" || form === "inf" ? "diberikan oleh petugas kesehatan" : form === "drop" ? "1 tetes" : topical ? "oleskan tipis di bagian yang sakit" : "sesuai petunjuk";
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
	return { l, d, p, form, r, s, qty, units, ml, dose, unit, freq, puyer, abx, renal: rule ?? undefined, renalOn, hep: hrule ?? undefined, hepOn, lay, slots: inj ? [] : slotsOf(freq, l.hs), mealTxt: inj || topical ? "" : MEAL_LAY[l.meal], price, strength, narko, psiko };
}

/** Blok resep: satu R/ (baris tunggal) atau puyer campuran (beberapa obat dalam satu puyer). */
interface Block { r: string; s: string; los: LO[]; pg?: string; qty: number }
function blocksOf(hub: HubView, c: Ctx): { blocks: Block[]; los: LO[] } {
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
		const fq = f.freq <= 0 ? "p.r.n." : `${fmtN(Math.max(1, f.freq), 0)} dd`;
		const meal = MEAL_ABBR[f.l.meal] ? ` ${MEAL_ABBR[f.l.meal]}` : "";
		const r = `${rows.join("\n")}\n    m.f. pulv. dtd No. ${roman(n)}${narko ? ` (${RD.terbilang(n)})` : ""}`;
		const s = `S ${fq} pulv I${meal}${grp.some((x) => x.abx) && f.freq > 0 ? " (habiskan)" : ""}${f.l.note ? ` (${f.l.note})` : ""}`;
		for (const x of grp) { x.lay = "1 bungkus puyer"; x.qty = n; x.puyer = true; }
		blocks.push({ r, s, los: grp, pg: g, qty: n });
	}
	return { blocks, los };
}

// ================================================================== pemeriksaan keamanan
function safety(hub: HubView, c: Ctx, los: LO[], rerender: () => void): W[] {
	const s = rxs(hub);
	const dr = c.dr;
	const W: W[] = [];
	const ds = los.map((o) => o.d).filter((x): x is Drug => !!x);
	const swap = (o: LO, id: string) => { const d2 = c.D.find((x) => x.id === id); if (!d2) return; const i = dr.lines.indexOf(o.l); if (i < 0) return; const nl = newLine(d2, c, undefined, o.l.days); nl.pg = o.l.pg; dr.lines[i] = nl; sv(hub); rerender(); new Notice(`${o.l.name} diganti ${d2.name}`); };
	const altBtns = (o: LO, ids: string[], max = 3): [string, () => void][] => ids.filter((id) => c.D.some((x) => x.id === id) && !dr.lines.some((l) => l.d === id)).slice(0, max).map((id) => [`Ganti → ${c.D.find((x) => x.id === id)!.name}`, () => swap(o, id)]);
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
		} else if (c.cr > 0 && c.cr < 60 && d.renal) W.push({ lvl: c.cr < 30 ? "amber" : "blue", cat: "Ginjal", k, t: `${d.name} — ${d.renal}` });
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
	if (c.ageM === null && los.length) W.push({ lvl: "blue", cat: "Pasien", t: "Umur pasien belum diisi — dihitung sebagai dewasa 30 tahun." });
	const seen = new Set<string>();
	return W.filter((w) => (seen.has(w.t) ? false : (seen.add(w.t), true))).sort((a, b) => ({ red: 0, amber: 1, blue: 2 })[a.lvl] - ({ red: 0, amber: 1, blue: 2 })[b.lvl]);
}

// ================================================================== teks keluaran
const docOf = (hub: HubView) => med(hub.plugin).doc ?? { name: "", sip: "", addr: "", city: "", phone: "" };
const dName = (n: string) => (n ? (n.toLowerCase().startsWith("dr") ? n : `dr. ${n}`) : "dr. ……………………");
function hashCode(s: string): string { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } let h2 = 0x12345; for (let i = s.length - 1; i >= 0; i--) { h2 = Math.imul(h2 ^ s.charCodeAt(i), 0x5bd1e995) >>> 0; } const x = (h.toString(36) + h2.toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(8, "7").slice(0, 8); return `${x.slice(0, 4)}-${x.slice(4)}`; }
function rxPlain(hub: HubView, c: Ctx, blocks: Block[]): string {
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
function layLine(o: LO): string {
	if (o.form === "inj" || o.form === "inf") return o.lay;
	const when = o.freq <= 0 ? "bila perlu" : o.freq < 1 ? "1 kali setiap 2 hari" : `${fmtN(o.freq, 0)} kali sehari${o.slots.length ? ` (${o.slots.join(", ").toLowerCase()})` : ""}`;
	return `${o.lay}, ${when}${o.mealTxt ? `, ${o.mealTxt}` : ""}${o.l.days && o.freq > 0 ? `, selama ${DAYS_TXT(o.l.days)}` : ""}${o.l.note ? ` — ${o.l.note}` : ""}`;
}
function waText(hub: HubView, c: Ctx, los: LO[]): string {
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
function rxPdf(hub: HubView, ctx: Ctx, blocks: Block[]) {
	const s = rxs(hub); const doc = docOf(hub); const dr = ctx.dr;
	const c = newPdf("a5"); const { doc: P, W, M } = c;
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
	los.forEach((o, i) => {
		const y = 5 + i * (Hh + gap);
		rr(6, y, Wd - 12, Hh, 22); g.fillStyle = "#f8fafc"; g.fill(); g.lineWidth = 3; g.strokeStyle = o.abx ? "#dc2626" : "#0d9488"; g.stroke();
		rr(6, y, Wd - 12, 54, 22); g.fillStyle = o.abx ? "#dc2626" : "#0d9488"; g.fill(); g.fillRect(6, y + 30, Wd - 12, 24);
		g.fillStyle = "#fff"; g.font = "bold 22px sans-serif"; g.fillText(fit(fk.name || dName(doc.name), 470), 26, y + 35);
		g.font = "18px sans-serif"; g.textAlign = "right"; g.fillText(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }), Wd - 26, y + 35); g.textAlign = "left";
		g.fillStyle = "#334155"; g.font = "20px sans-serif"; g.fillText(fit(`Untuk: ${c.dr.pt.name || "……………"}`, Wd - 60), 26, y + 86);
		g.fillStyle = "#0f172a"; g.font = "bold 30px sans-serif"; g.fillText(fit(`${o.l.name}${o.strength ? ` ${o.strength}` : ""}`, Wd - 60), 26, y + 126);
		g.font = "22px sans-serif"; g.fillStyle = "#1e293b"; g.fillText(fit(`Sekali minum: ${o.lay}`, Wd - 60), 26, y + 160);
		const slots = ["Pagi", "Siang", "Sore", "Malam"]; const bw = (Wd - 12 - 40 - 3 * 12) / 4;
		if (o.freq > 0) slots.forEach((sl, j) => {
			const x = 26 + j * (bw + 12), on = o.slots.includes(sl);
			rr(x, y + 176, bw, 74, 14); g.fillStyle = on ? (o.abx ? "#fee2e2" : "#ccfbf1") : "#f1f5f9"; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? (o.abx ? "#dc2626" : "#0d9488") : "#cbd5e1"; g.stroke();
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
	const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-");
	let path = normalizePath(`${dir}/${base.replace(/[\\/:*?"<>|#^[\]()]/g, "").slice(0, 50)} ${stamp}.png`);
	for (let i = 2; v.getAbstractFileByPath(path); i++) path = path.replace(/( \(\d+\))?\.png$/, ` (${i}).png`);
	await v.createBinary(path, await blob.arrayBuffer());
	new Notice("🖼️ Etiket disimpan: " + path);
	try { const file = new File([blob], "etiket-obat.png", { type: "image/png" }); const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean }; if (nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Etiket obat" }); } catch { /* dibatalkan */ }
}

// ================================================================== riwayat & favorit
const cloneLines = (ls: PLine[]) => ls.map((l) => ({ ...l, k: uid() }));
function pushHist(hub: HubView, c: Ctx, los: LO[], txt: string, quiet = false) {
	const s = rxs(hub); const dr = c.dr;
	if (!dr.lines.length) return;
	const last = s.hist[0];
	const entry: Hist = { id: uid(), t: Date.now(), pid: dr.pid, pname: dr.pt.name, dx: dxLabel(dr), dxId: dr.dxId, lines: cloneLines(dr.lines.map((l) => { const o = los.find((x) => x.l === l); return o && l.auto ? { ...l, dose: o.dose, unit: o.unit, freq: o.freq } : { ...l }; })), pt: { ...dr.pt }, txt, n: los.length, abx: los.some((o) => o.abx), inj: los.some((o) => o.form === "inj") };
	if (last && last.txt === txt && Date.now() - last.t < 30 * 60e3) { last.t = Date.now(); sv(hub); return; }
	s.hist.unshift(entry); if (s.hist.length > 800) s.hist.length = 800;
	sv(hub);
	if (!quiet) new Notice("🕘 Resep disimpan ke riwayat");
}
function loadLines(hub: HubView, ls: PLine[], keepPt = true) {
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
const DX_ALIAS: [RegExp, string[]][] = [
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
function bestTpl(d: Disease, type: "anak" | "dewasa"): number { const i = d.rx.findIndex((r) => (r.who === "anak") === (type === "anak")); return i >= 0 ? i : 0; }
/** 3.8: buka Tulis Resep dari kunjungan IGD/Poli — pasien & semua diagnosis terisi, template dimuat. */
export function rxFromVisit(hub: HubView, o: { pid: string; name: string; age: string; sex: "L" | "P"; w: string; allergy: string; dx: { name: string; icd: string; id?: string }[] }) {
	const s = rxs(hub); const d = newDraft();
	d.pid = o.pid; d.pt = { ...newPt(), name: o.name, age: o.age, sex: o.sex, w: o.w, allergy: o.allergy };
	s.draft = d; s.tab = "tulis";
	let n = 0;
	for (const x of o.dx) {
		const dz = x.id ? DISEASES.find((z) => z.id === x.id) : DISEASES.find((z) => z.name.toLowerCase() === x.name.toLowerCase());
		addDx(d, { name: x.name, id: dz?.id ?? x.id ?? "", icd: x.icd || dz?.icd || "" });
		if (dz?.rx?.length) { const r = loadTemplate(hub, dz, 0, true); n += r?.added ?? 0; }
	}
	hub.plugin.requestSave(); hub.navigate("medresep");
	new Notice(n ? `💊 ${n} obat dimuat dari template diagnosis — periksa & sesuaikan.` : "💊 Resep dibuka dengan data pasien & diagnosis.");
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

// ================================================================== pemilih obat + sediaan (autocomplete)
function rxPicker(parent: HTMLElement, hub: HubView, onPick: (d: Drug, prep?: number) => void) {
	const s = rxs(hub);
	const wrap = parent.createDiv("mp-rxp-pick");
	const box = wrap.createDiv("mp-md-search");
	setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Ketik obat… mis. amox, para 500, sirup ibu", autocomplete: "off" } });
	const sug = wrap.createDiv("mp-rxp-sug");
	let first: (() => void) | null = null;
	const draw = () => {
		sug.empty(); first = null;
		const raw = inp.value.trim(); if (!raw) { sug.removeClass("is-open"); return; }
		const toks = raw.toLowerCase().split(/\s+/);
		const q = toks[0];
		const want = toks.slice(1).join(" ");
		const formQ = /sir|syr|sus/.test(want) ? ["syr"] : /tet|drop|gtt/.test(want) ? ["drop"] : /tab/.test(want) ? ["tab"] : /kap|caps/.test(want) ? ["kap"] : /inj|amp/.test(want) ? ["inj", "inf"] : null;
		const mgQ = want.match(/\d+(?:[.,]\d+)?/)?.[0];
		const items = searchDrugs(q, allDrugs(hub.plugin)).slice(0, 6);
		sug.toggleClass("is-open", items.length > 0);
		for (const d of items) {
			const g = sug.createDiv("mp-rxp-g");
			const h = g.createDiv("mp-rxp-h");
			h.createSpan({ cls: "mp-rxp-ic", text: catOf(d.cat).icon });
			const t = h.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: d.name }); t.createDiv({ cls: "mp-small mp-muted", text: d.cls });
			const st = s.stock[d.id]; if (st && st !== "ada") badge(h, st === "habis" ? "Habis" : "Sedikit", st === "habis" ? "red" : "amber");
			const fn = fornasOf(hub, d.id); if (fn && fn !== "x") badge(h, FORNAS_INFO[fn].label.replace("Fornas · ", ""), "green"); else if (fn === "x") badge(h, "Non-Fornas", "slate");
			h.createSpan({ cls: "mp-rxp-auto", text: "otomatis" });
			h.onmousedown = (e) => { e.preventDefault(); inp.value = ""; draw(); onPick(d); };
			const ch = g.createDiv("mp-rxp-preps");
			d.preps.forEach((p, i) => {
				if (formQ && !formQ.includes(p.form)) return;
				if (mgQ && !p.label.replace(",", ".").includes(mgQ.replace(",", "."))) return;
				const b = ch.createEl("button", { cls: "mp-rxp-prep", text: p.label });
				b.onmousedown = (e) => { e.preventDefault(); inp.value = ""; draw(); onPick(d, i); };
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
function sigPad(hub: HubView, el: HTMLElement) {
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
	const act = pageHead(el, { icon: "file-text", title: "Resep", sub: "Tulis resep bebas dengan hitung jumlah otomatis, cek keamanan, PDF ber-QR, etiket bergambar & WhatsApp", color: "#0891b2" });
	btn(act, "Cek resep pintar", "shield-check", () => hub.navigate("mcekresep"), "soft");
	const T: [string, string, string, number?][] = [["tulis", "Tulis", "pen-line", s.draft.lines.length], ["penyakit", "Per penyakit", "stethoscope"], ["fav", "Favorit", "star", s.fav.length], ["riwayat", "Riwayat", "history", s.hist.length], ["stok", "Stok", "package", Object.values(s.stock).filter((x) => x === "habis").length], ["stat", "Statistik", "bar-chart-3"]];
	tabs(el, T.map(([id, label, icon, n]) => ({ id, label, icon, n })), s.tab, (id) => { s.tab = id; sv(hub); rerender(hub); }, "mp-rxp-tabs");
	if (s.tab === "penyakit") { const w = el.createDiv(); diseaseList(w); return; }
	if (s.tab === "fav") return favTab(hub, el);
	if (s.tab === "riwayat") return histTab(hub, el);
	if (s.tab === "stok") return stockTab(hub, el);
	if (s.tab === "stat") return statTab(hub, el);
	writeTab(hub, el);
}

const ctxFilled = new WeakSet<object>();
/** 4.1: resep baru otomatis memakai pasien aktif (sekali per draf). */
function fillFromActive(hub: HubView, dr: Draft): boolean {
	const A = PT(hub); const p = dr.pt;
	if (ctxFilled.has(dr) || !A.setAt || p.name || p.age || p.w || dr.lines.length) return false;
	ctxFilled.add(dr);
	if (A.pid && cppt(hub).patients.some((x) => x.id === A.pid)) {
		const pt = cppt(hub).patients.find((x) => x.id === A.pid)!; dr.pid = pt.id;
		p.name = pt.name; p.addr = pt.addr || ""; p.allergy = pt.allergy || ""; if (pt.sex === "L" || pt.sex === "P") p.sex = pt.sex;
		const lastDx = cppt(hub).notes.filter((n) => n.pid === pt.id && n.dx?.length).sort((a, b) => b.t - a.t)[0]?.dx[0];
		if (lastDx && !dr.dx) { dr.dx = lastDx.name; dr.dxId = lastDx.id ?? ""; dr.icd = lastDx.icd; }
	} else if (A.name) p.name = A.name;
	const m = ageMonths(A); p.age = m < 24 ? `${m} bulan` : `${A.ageY} tahun`;
	p.w = String(A.w).replace(".", ","); p.sex = A.sex; if (A.scr) p.scr = String(A.scr); p.preg = !!A.preg; p.lact = !!A.lact;
	return true;
}
function writeTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub); const dr = s.draft; const p = dr.pt;
	const rer = () => rerender(hub);
	const filled = fillFromActive(hub, dr); if (filled) sv(hub);
	// ---------------- pasien
	const pc = card(el, { title: "Pasien", icon: "user", cls: "mp-rxp-pt" });
	if (ctxFilled.has(dr) && PT(hub).setAt) { const n = pc.createDiv("mp-rxp-ctx"); n.createSpan({ text: `👤 Diisi dari pasien aktif · ${ptShort(PT(hub))}` }); const b = n.createEl("button", { text: "Ganti" }); b.onclick = () => ctxPop(hub); }
	if (cppt(hub).patients.length) patientSelect(pc, hub, dr.pid, (pid) => {
		dr.pid = pid; const pt = cppt(hub).patients.find((x) => x.id === pid);
		if (pt) {
			p.name = pt.name; p.addr = pt.addr || p.addr; p.allergy = pt.allergy || p.allergy; if (pt.sex === "L" || pt.sex === "P") p.sex = pt.sex;
			const ag = patientAge(pt); if (ag) p.age = ag.m < 24 ? `${ag.m} bulan` : `${ag.y} tahun`;
			const w = lastWeight(hub, pid); if (w) p.w = String(w);
			const lab = labsOf(hub, pid).filter((x) => x.v.cr > 0).pop(); if (lab) p.scr = String(lab.v.cr);
			const lastDx = cppt(hub).notes.filter((n) => n.pid === pid && n.dx?.length).sort((a, b) => b.t - a.t)[0]?.dx[0];
			if (lastDx && !dr.dx) { dr.dx = lastDx.name; dr.dxId = lastDx.id ?? ""; dr.icd = lastDx.icd; }
		}
		sv(hub); rer();
	}, "Ambil dari pasien CPPT");
	const live = () => { sv(hub); refresh(); };
	const f = (row: HTMLElement, label: string, val: string, on: (v: string) => void, o: { ph?: string; w?: string; type?: string; mode?: string } = {}) => {
		const w = row.createDiv("mp-k-field"); if (o.w) w.style.setProperty("--w", o.w);
		w.createEl("label", { cls: "mp-k-label", text: label });
		const b = w.createDiv("mp-k-inbox");
		const i = b.createEl("input", { type: o.type ?? "text", cls: "mp-k-in", attr: { placeholder: o.ph ?? "", ...(o.mode ? { inputmode: o.mode } : {}) } });
		i.value = val; i.oninput = () => { on(i.value); live(); };
		return i;
	};
	const r1 = pc.createDiv("mp-k-row");
	f(r1, "Nama (Pro)", p.name, (v) => (p.name = v), { ph: "Tn./Ny./An. …" });
	f(r1, "Umur", p.age, (v) => (p.age = v), { ph: "35 tahun / 8 bulan", w: "130px" });
	f(r1, "BB (kg)", p.w, (v) => (p.w = v), { ph: "anak: kosong = perkiraan", w: "120px", mode: "decimal" });
	const more = pc.createEl("details", { cls: "mp-md-det mp-rxp-more" });
	if (p.addr || p.allergy || p.scr || p.egfr || p.phone || p.preg || p.lact || p.sex === "P") more.open = true;
	more.createEl("summary", { text: "Data lain: alamat, JK, alergi, ginjal, hamil/menyusui, WhatsApp" });
	const r2 = more.createDiv("mp-k-row");
	f(r2, "Alamat", p.addr, (v) => (p.addr = v), { ph: "wajib untuk narkotika" });
	select(r2, "JK", [["L", "Laki-laki"], ["P", "Perempuan"]], p.sex, (v) => { p.sex = v; if (v === "L") { p.preg = false; p.lact = false; } sv(hub); rer(); }, { w: "130px" });
	f(r2, "No. WhatsApp", p.phone, (v) => (p.phone = v), { ph: "08…", w: "150px", mode: "tel" });
	const r3 = more.createDiv("mp-k-row");
	f(r3, "Alergi obat", p.allergy, (v) => (p.allergy = v), { ph: "mis. amoksisilin, sulfa" });
	f(r3, "Kreatinin (mg/dL)", p.scr, (v) => (p.scr = v), { w: "130px", mode: "decimal" });
	f(r3, "atau eGFR/CrCl", p.egfr, (v) => (p.egfr = v), { w: "130px", mode: "decimal", ph: "mL/menit" });
	const r4 = more.createDiv("mp-k-row mp-rxp-tg");
	if (p.sex === "P") { toggle(r4, "Hamil", p.preg, (v) => { p.preg = v; sv(hub); rer(); }); toggle(r4, "Menyusui", p.lact, (v) => { p.lact = v; sv(hub); rer(); }); }
	toggle(r4, "Sesuaikan dosis ginjal otomatis", dr.renalAuto, (v) => { dr.renalAuto = v; sv(hub); rer(); });
	const chips = pc.createDiv("mp-k-chips mp-rxp-ptchips");
	// ---------------- diagnosis (bisa lebih dari satu) & saran
	const dc = card(el, { cls: "mp-rxp-dropcard", title: "Diagnosis & saran resep", icon: "stethoscope", sub: "Bisa lebih dari satu diagnosis (mis. BPPV + hipertensi + vascular headache) — resep panduan tiap diagnosis digabung menjadi satu resep, obat yang sama tidak dobel." });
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
			del.onclick = () => {
				const own = dr.lines.filter((l) => l.from === x.name);
				if (own.length && confirmLite(`Hapus juga ${own.length} obat yang dimuat dari ${x.name}?`)) dr.lines = dr.lines.filter((l) => l.from !== x.name);
				removeDx(dr, i); sv(hub); rer();
			};
		});
	}
	const dRow = dc.createDiv("mp-rxp-dx");
	const dIn = f(dRow, dxs.length ? "Tambah diagnosis lain" : "Diagnosis", "", () => undefined, { ph: dxs.length ? "+ diagnosis berikutnya… (mis. hipertensi, I10)" : "ketik diagnosis / kode ICD… (mis. faringitis, J02)" });
	const dSug = dRow.createDiv("mp-rxp-sug");
	const pickDx = (x: DxRef) => { if (!addDx(dr, x)) new Notice(`${x.name} sudah ada`); sv(hub); rer(); };
	dIn.addEventListener("input", () => {
		dSug.empty(); const q = nrm(dIn.value).trim(); if (q.length < 2) { dSug.removeClass("is-open"); return; }
		const al = DX_ALIAS.filter(([re]) => re.test(q)).flatMap(([, ids]) => ids);
		const rank = (d: Disease) => (nrm(d.name).startsWith(q) ? 0 : 2) + (d.rx.length ? 0 : 1);
		const hits = [...al.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is Disease => !!d), ...DISEASES.filter((d) => nrm(`${d.name} ${d.en ?? ""} ${d.icd ?? ""}`).includes(q)).sort((a, b) => rank(a) - rank(b))].filter((d, i, arr) => arr.indexOf(d) === i && !dxs.some((x) => x.id === d.id)).slice(0, 8);
		dSug.addClass("is-open");
		for (const d of hits) { const r = dSug.createDiv("mp-rxp-h"); r.createDiv({ cls: "mp-grow", text: d.name }); r.createSpan({ cls: "mp-small mp-muted", text: `${d.icd ?? ""}${d.rx.length ? ` · ${d.rx.length} resep` : ""}` }); r.onmousedown = (e) => { e.preventDefault(); pickDx({ name: d.name, id: d.id, icd: d.icd ?? "" }); }; }
		const raw = dIn.value.trim();
		const fr = dSug.createDiv("mp-rxp-h is-free"); fr.createDiv({ cls: "mp-grow", text: `＋ Tambah “${raw}” sebagai diagnosis bebas` }); fr.onmousedown = (e) => { e.preventDefault(); pickDx({ name: raw, id: "", icd: "" }); };
	});
	dIn.addEventListener("keydown", (e) => { if (e.key === "Enter" && dIn.value.trim()) { e.preventDefault(); const first = dSug.querySelector<HTMLElement>(".mp-rxp-h"); if (first) first.dispatchEvent(new MouseEvent("mousedown")); else pickDx({ name: dIn.value.trim(), id: "", icd: "" }); } });
	dIn.addEventListener("blur", () => window.setTimeout(() => dSug.removeClass("is-open"), 150));
	if (dr.pid) {
		const ns = cppt(hub).notes.filter((n) => n.pid === dr.pid && n.dx?.length).sort((a, b) => b.t - a.t);
		const cx = [...new Map(ns.flatMap((n) => n.dx).map((x) => [x.name, x])).values()].slice(0, 6).filter((x) => !dxs.some((y) => y.name === x.name));
		if (cx.length) { const w = dc.createDiv("mp-k-chips"); w.createSpan({ cls: "mp-small mp-muted", text: "Diagnosis di CPPT:" }); for (const x of cx) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: `＋ ${x.name}` }); b.onclick = () => pickDx({ name: x.name, id: x.id ?? "", icd: x.icd }); } }
	}
	const ctx0 = ctxOf(hub, dr);
	const dzs = dxs.map((x) => ({ x, dz: dzOf(x) }));
	const withRx = dzs.filter((z) => z.dz && z.dz.rx.length);
	const loaded = (name: string) => dr.lines.some((l) => l.from?.includes(name));
	if (withRx.length > 1) {
		const todo = withRx.filter((z) => !loaded(z.dz!.name));
		const gb = dc.createDiv("mp-rxp-combo");
		const gt = gb.createDiv("mp-grow");
		gt.createDiv({ cls: "mp-strong", text: `🧩 Resep gabungan ${withRx.length} diagnosis` });
		gt.createDiv({ cls: "mp-small mp-muted", text: todo.length ? `Muat resep panduan terbaik (${ctx0.type}) untuk: ${todo.map((z) => z.dz!.name).join(", ")}. Obat yang sama hanya ditulis sekali, lalu interaksi & duplikasi dicek otomatis.` : "Semua diagnosis sudah dimuat — periksa interaksi & dosis di bawah." });
		if (todo.length) btn(gb, "Muat semua", "wand-2", () => {
			let n = 0; const sk: string[] = [];
			for (const z of todo) { const r = loadTemplate(hub, z.dz!, bestTpl(z.dz!, ctx0.type), true); if (r) { n += r.added; sk.push(...r.skipped); } }
			sv(hub); rer();
			new Notice(`🧩 Resep gabungan: ${n} obat dimuat${sk.length ? ` · dilewati (sudah ada): ${[...new Set(sk)].join(", ")}` : ""}`);
		}, "primary");
	}
	for (const { x, dz } of dzs) {
		if (dz && dz.rx.length) {
			const w = dc.createDiv("mp-rxp-tpl");
			w.createDiv({ cls: "mp-small mp-strong", text: `💡 Resep panduan untuk ${dz.name}${loaded(dz.name) ? " · ✓ sudah dimuat" : ""}` });
			dz.rx.forEach((rx, i) => { const b = w.createEl("button", { cls: "mp-rxp-tplb" + ((rx.who === "anak") === (ctx0.type === "anak") ? " is-fit" : "") }); b.createDiv({ cls: "mp-strong", text: `＋ ${rx.label}` }); b.createDiv({ cls: "mp-small mp-muted", text: `${rx.who === "anak" ? "🧒 Anak" : "🧑 Dewasa"} · ${rx.items.map((y) => y.r.split(/\s+/)[0]).join(", ")}` }); b.onclick = () => loadTemplate(hub, dz, i); });
		} else if (dz && !dz.rx.length) dc.createDiv({ cls: "mp-small mp-muted", text: `${dz.name}: tingkat ${dz.lvl} — tidak ada resep mandiri di layanan primer (rujuk).` });
		else if (!dz && x.name) dc.createDiv({ cls: "mp-small mp-muted", text: `${x.name}: diagnosis bebas — tambahkan obat secara manual.` });
	}
	const favs = s.fav.filter((x) => dxs.some((y) => (y.id && x.dxId === y.id) || (x.dx && nrm(x.dx).includes(nrm(y.name)))));
	if (favs.length) { const w = dc.createDiv("mp-k-chips"); w.createSpan({ cls: "mp-small mp-muted", text: "⭐ Favorit Anda:" }); for (const fv of favs) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: fv.name }); b.onclick = () => { loadLines(hub, fv.lines); rer(); new Notice(`⭐ ${fv.name} dimuat`); }; } }
	const prev = s.hist.filter((h) => (dr.pid && h.pid === dr.pid) || (!dr.pid && p.name.trim().length > 2 && h.pname.trim().toLowerCase() === p.name.trim().toLowerCase())).slice(0, 4);
	if (prev.length) {
		const w = dc.createDiv("mp-rxp-prev"); w.createDiv({ cls: "mp-small mp-strong", text: "🕘 Resep sebelumnya untuk pasien ini" });
		for (const h of prev) { const r = w.createDiv("mp-rxp-prevrow"); const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-small mp-strong", text: `${tgl(h.t)} · ${h.dx || "tanpa diagnosis"}` }); t.createDiv({ cls: "mp-small mp-muted", text: h.lines.map((l) => l.name).join(", ") }); btn(r, "Ulangi", "repeat", () => { loadLines(hub, h.lines.map((l) => ({ ...l, auto: false }))); rer(); new Notice("🔁 Resep diulang — periksa kembali dosisnya"); }, "soft"); }
	}
	// ---------------- obat
	const oc = card(el, { cls: "mp-rxp-dropcard", title: "Obat", icon: "pill", sub: "Ketik nama obat lalu pilih sediaannya. Jumlah dihitung dari dosis × frekuensi × lama hari." });
	rxPicker(oc, hub, (d, prep) => { const c = ctxOf(hub, dr); dr.lines.push(newLine(d, c, prep)); sv(hub); rer(); });
	const ab = oc.createDiv("mp-k-row");
	btn(ab, "Obat manual (di luar database)", "plus", () => { dr.lines.push({ k: uid(), name: "", prep: -1, dose: 1, unit: "x", freq: 3, days: 3, meal: "sesudah", form: "tab", r: "", s: "", auto: false }); sv(hub); rer(); }, "ghost");
	if (dr.lines.length) btn(ab, "Kosongkan resep", "trash-2", () => { if (!confirmLite("Kosongkan semua obat di resep ini?")) return; dr.lines = []; dr.iter = 0; sv(hub); rer(); }, "ghost");
	const lineBox = oc.createDiv("mp-rxp-lines");
	const sumEls = new Map<string, HTMLElement>();
	const hints = new Map<string, () => void>();
	const ctx = ctxOf(hub, dr);
	dr.lines.forEach((l, i) => lineEditor(hub, lineBox, l, i, ctx, sumEls, live, rer, hints));
	if (!dr.lines.length) empty(lineBox, "pill", "Belum ada obat", "Ketik nama obat di atas, pilih resep panduan dari diagnosis, atau ambil dari Favorit/Riwayat.");
	// ---------------- hasil (dihitung ulang tiap ketikan)
	const out = el.createDiv("mp-rxp-out");
	const refresh = () => {
		const c = ctxOf(hub, dr);
		chips.empty();
		badge(chips, c.type === "anak" ? `🧒 Anak${c.ageM !== null ? ` ${Math.floor(c.ageM / 12) ? `${Math.floor(c.ageM / 12)} th ` : ""}${Math.round(c.ageM % 12)} bl` : ""}` : `🧑 Dewasa${c.ageM !== null ? ` ${Math.floor(c.ageM / 12)} th` : ""}`, "blue");
		badge(chips, `⚖️ ${nf(c.w)} kg${c.wAuto ? " (perkiraan)" : toNum(p.w) > 0 ? "" : " (anggapan)"}`, c.wAuto ? "amber" : "");
		if (c.cr > 0) badge(chips, `🫘 ${c.crLbl} ${nf(c.cr)} mL/mnt`, c.cr < 30 ? "red" : c.cr < 60 ? "amber" : "green");
		if (c.old) badge(chips, "👵 Lansia ≥ 65 th: cek Beers", "violet");
		if (p.preg) badge(chips, "🤰 Hamil", "red");
		if (p.lact) badge(chips, "🤱 Menyusui", "amber");
		if (p.allergy) badge(chips, `⚠️ Alergi: ${p.allergy}`, "red");
		const { blocks, los } = blocksOf(hub, c);
		for (const o of los) { const e = sumEls.get(o.l.k); if (e) lineSummary(e, o); }
		for (const h of hints.values()) h();
		out.empty();
		if (!los.length) return;
		const W = safety(hub, c, los, rer);
		for (const o of los) { const e = sumEls.get(o.l.k); if (!e) continue; const ws = W.filter((w) => w.k === o.l.k && w.lvl !== "blue"); e.parentElement?.querySelector(":scope > .mp-rxp-lw")?.remove(); if (ws.length) { const x = (e.parentElement ?? e).createDiv("mp-rxp-lw"); for (const w of ws.slice(0, 3)) x.createDiv({ cls: "mp-rxp-lwi is-" + w.lvl, text: `${w.lvl === "red" ? "⛔" : "⚠️"} ${w.cat}: ${w.t}` }); } }
		safetyCard(out, W);
		paperCard(hub, out, c, blocks, los);
		costCard(hub, out, los);
		if (s.panel === "etiket") etiketCard(hub, out, c, los);
		if (s.panel === "wa") waCard(hub, out, c, los);
	};
	refresh();
}

function confirmLite(msg: string): boolean { try { return window.confirm(msg); } catch { return true; } }

const FREQS: [string, string][] = [["1", "1× sehari"], ["2", "2× sehari"], ["3", "3× sehari"], ["4", "4× sehari"], ["6", "6× sehari (tiap 4 jam)"], ["0.5", "Tiap 48 jam"], ["0", "Bila perlu (p.r.n.)"]];
const MEALS: [Meal, string][] = [["-", "—"], ["sesudah", "Sesudah makan (p.c.)"], ["sebelum", "Sebelum makan (a.c.)"], ["bersama", "Bersama makan (d.c.)"], ["kosong", "Perut kosong"], ["bebas", "Bebas"]];
function lineEditor(hub: HubView, box: HTMLElement, l: PLine, i: number, c: Ctx, sumEls: Map<string, HTMLElement>, live: () => void, rer: () => void, hints: Map<string, () => void>) {
	const s = rxs(hub); const dr = s.draft;
	const d = l.d ? c.D.find((x) => x.id === l.d) : undefined;
	const it = box.createEl("details", { cls: "mp-rxp-line" + (l.pg ? " is-pg" : "") });
	if (s.panel === "open:" + l.k) it.open = true;
	it.ontoggle = () => { s.panel = it.open ? "open:" + l.k : s.panel === "open:" + l.k ? "" : s.panel; };
	const sm = it.createEl("summary", { cls: "mp-rxp-lsum" });
	const num0 = sm.createSpan({ cls: "mp-rxp-ln", text: l.pg ? l.pg : String(i + 1) });
	if (l.pg) num0.setAttr("title", `Puyer campuran ${l.pg}`);
	const sum = sm.createDiv("mp-grow mp-rxp-lsumt");
	sumEls.set(l.k, sum);
	if (l.from && allDx(dr).length > 1) sum.dataset.from = l.from;
	const tools = sm.createDiv("mp-rxp-ltools");
	const ib = (icon: string, title: string, fn: () => void) => { const b = tools.createEl("button", { cls: "mp-rxp-ib", attr: { "aria-label": title, title } }); setIcon(b, icon); b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fn(); }; };
	if (i > 0) ib("arrow-up", "Naikkan", () => { dr.lines.splice(i, 1); dr.lines.splice(i - 1, 0, l); sv(hub); rer(); });
	ib("copy", "Duplikat", () => { dr.lines.splice(i + 1, 0, { ...l, k: uid() }); sv(hub); rer(); });
	ib("trash-2", "Hapus", () => { dr.lines.splice(i, 1); sv(hub); rer(); });
	const body = it.createDiv("mp-rxp-lbody");
	const set = (fn: () => void, full = false) => { freeze(l, d, ctxOf(hub, dr)); fn(); sv(hub); if (full) rer(); else live(); };
	const fld = (row: HTMLElement, label: string, val: string, on: (v: string) => void, o: { w?: string; ph?: string; mode?: string } = {}) => { const w = row.createDiv("mp-k-field"); if (o.w) w.style.setProperty("--w", o.w); w.createEl("label", { cls: "mp-k-label", text: label }); const b = w.createDiv("mp-k-inbox"); const x = b.createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: o.ph ?? "", ...(o.mode ? { inputmode: o.mode } : {}) } }); x.value = val; x.oninput = () => on(x.value); x.onchange = () => softRerender(hub, x); return x; };
	if (!d) {
		const r = body.createDiv("mp-k-row");
		fld(r, "Nama obat & kekuatan", l.name, (v) => { l.name = v; sv(hub); live(); }, { ph: "mis. Salep 2-4 / Racikan X" });
		select(r, "Bentuk", [["tab", "Tablet"], ["kap", "Kapsul"], ["syr", "Sirup"], ["drop", "Tetes"], ["supp", "Supositoria"], ["inj", "Injeksi"], ["lain", "Salep/lainnya"]], (l.form ?? "lain") as string, (v) => { l.form = v; sv(hub); rer(); }, { w: "140px" });
	} else {
		const r = body.createDiv("mp-k-row");
		select(r, "Sediaan", d.preps.map((pp, j) => [String(j), pp.label] as [string, string]), String(l.prep), (v) => { l.prep = +v; delete l.qty; if (!l.auto) { const a = autoDose(d, c, +v); l.dose = a.dose; l.unit = a.unit; } sv(hub); rer(); }, { cls: "mp-grow" });
		const a = eff(l, d, c);
		fld(r, `Dosis per kali (${a.unit === "x" ? "jumlah" : a.unit})`, nf(a.dose).replace(/\./g, ""), (v) => { const n = toNum(v.replace(/\./g, "").replace(",", ".")); if (n > 0) set(() => { l.dose = n; delete l.qty; }); }, { w: "150px", mode: "decimal" });
		const hint = body.createDiv("mp-k-hint");
		const upd = () => {
			const cc = ctxOf(hub, dr);
			const aa = autoDose(d, cc, l.prep);
			hint.empty();
			hint.createSpan({ text: `${l.auto ? "⚙️ Otomatis" : "✍️ Manual"} · ${aa.regTxt ? `regimen: ${aa.regTxt}` : "dosis dari sediaan"}${aa.lo !== undefined ? ` · rentang untuk pasien ini ${nf(aa.lo)}–${nf(aa.hi!)} ${aa.unit}/kali` : ""}` });
			if (!l.auto) { const b = hint.createEl("a", { text: " · kembali ke otomatis", href: "#" }); b.onclick = (e) => { e.preventDefault(); l.auto = true; delete l.qty; sv(hub); rer(); }; }
		};
		upd(); hints.set(l.k, upd);
	}
	const r2 = body.createDiv("mp-k-row");
	select(r2, "Frekuensi", FREQS, String(eff(l, d, c).freq), (v) => set(() => { l.freq = +v; delete l.qty; }, true), { w: "180px" });
	fld(r2, "Lama (hari)", String(l.days), (v) => { const n = Math.round(toNum(v)); if (n > 0) { l.days = n; delete l.qty; sv(hub); live(); } }, { w: "100px", mode: "numeric" });
	select(r2, "Waktu minum", MEALS, l.meal, (v) => { l.meal = v; sv(hub); rer(); }, { w: "190px" });
	const r3 = body.createDiv("mp-k-row");
	fld(r3, "Catatan signa", l.note ?? "", (v) => { l.note = v || undefined; sv(hub); live(); }, { ph: "mis. bila demam > 38 °C" });
	fld(r3, "Jumlah manual", l.qty ? String(l.qty) : "", (v) => { const n = Math.round(toNum(v)); if (n > 0) l.qty = n; else delete l.qty; sv(hub); live(); }, { w: "120px", ph: "otomatis", mode: "numeric" });
	select(r3, "Puyer campur", [["", "—"], ["A", "Puyer A"], ["B", "Puyer B"], ["C", "Puyer C"]], l.pg ?? "", (v) => { l.pg = v || undefined; sv(hub); rer(); }, { w: "130px" });
	const r4 = body.createDiv("mp-k-row");
	toggle(r4, "Sebelum tidur (h.s.)", !!l.hs, (v) => { l.hs = v; sv(hub); live(); });
	const ed = body.createEl("details", { cls: "mp-md-det" });
	ed.createEl("summary", { text: l.r || l.s ? "✍️ Teks R/ & signa (diedit manual)" : "✍️ Edit teks R/ & signa langsung" });
	const o0 = lineOut(hub, l, c);
	const ta = (label: string, val: string, on: (v: string) => void) => { const w = ed.createDiv("mp-k-field"); w.createEl("label", { cls: "mp-k-label", text: label }); const t = w.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: "2" } }); t.value = val; t.oninput = () => { on(t.value); sv(hub); live(); }; return t; };
	ta("Baris R/", l.r ?? o0.r, (v) => (l.r = v));
	ta("Signa", l.s ?? o0.s, (v) => (l.s = v));
	if (l.r || l.s) btn(ed, "Kembalikan teks otomatis", "rotate-ccw", () => { delete l.r; delete l.s; sv(hub); rer(); }, "ghost");
	if (d) { const lk = body.createEl("a", { cls: "mp-small", text: "Buka halaman obat ↗", href: "#" }); lk.onclick = (e) => { e.preventDefault(); openDrug(hub, d.id); hub.navigate("medobat"); }; }
}
function lineSummary(e: HTMLElement, o: LO) {
	e.empty();
	const t = e.createDiv("mp-rxp-lt");
	t.createSpan({ cls: "mp-strong", text: o.l.name || "(obat manual)" });
	if (o.strength) t.createSpan({ cls: "mp-muted", text: ` ${o.strength}` });
	const sub = e.createDiv("mp-small mp-muted mp-rxp-ls");
	const parts: string[] = [];
	if (o.units !== null) parts.push(`${nf(o.dose)} ${o.unit} = ${o.puyer ? "puyer" : `${fracWord(o.units)} ${o.form === "kap" ? "kaps" : "tab"}`}`);
	else if (o.ml !== null) parts.push(`${nf(o.dose)} ${o.unit} = ${nf(o.ml)} mL`);
	parts.push(o.freq <= 0 ? "p.r.n." : o.freq < 1 ? "tiap 48 jam" : `${fmtN(o.freq, 0)}×/hari`);
	if (o.freq > 0) parts.push(`${o.l.days} hari`);
	parts.push(`→ ${o.l.pg ? `puyer ${o.l.pg}` : o.ml !== null ? `${roman(o.qty)} botol` : `No. ${roman(o.qty)}`}`);
	sub.setText(parts.join(" · "));
	const tags = e.createDiv("mp-rxp-tags");
	if (o.l.auto) tags.createSpan({ cls: "mp-rxp-tag is-auto", text: "otomatis" });
	if (o.renalOn) tags.createSpan({ cls: "mp-rxp-tag is-renal", text: "🫘 disesuaikan ginjal" });
	if (o.hepOn) tags.createSpan({ cls: "mp-rxp-tag is-renal", text: "🫀 disesuaikan hati" });
	if (o.abx) tags.createSpan({ cls: "mp-rxp-tag is-abx", text: "antibiotik" });
	if (o.narko) tags.createSpan({ cls: "mp-rxp-tag is-red", text: "narkotika" });
	if (o.psiko) tags.createSpan({ cls: "mp-rxp-tag is-red", text: "psikotropika" });
	if (o.d && RD.HIGH_ALERT[o.d.id]) tags.createSpan({ cls: "mp-rxp-tag is-red", text: "high-alert" });
	if (e.dataset.from) tags.createSpan({ cls: "mp-rxp-tag mp-rxp-from", text: e.dataset.from, attr: { title: "Dimuat dari resep panduan diagnosis ini" } });
}

function safetyCard(el: HTMLElement, W: W[]) {
	const red = W.filter((w) => w.lvl === "red").length, amb = W.filter((w) => w.lvl === "amber").length;
	const k = card(el, { title: "Pemeriksaan keamanan", icon: "shield-check", tone: red ? "red" : amb ? "amber" : "green", sub: !W.length ? "Tidak ditemukan masalah di database MedPro" : `${red} serius · ${amb} perhatian · ${W.length - red - amb} info` });
	if (!W.length) { k.createDiv({ cls: "mp-small", text: "✅ Tidak ada alergi, duplikasi, interaksi mayor, atau masalah dosis yang terdeteksi." }); return; }
	const cats = [...new Set(W.map((w) => w.cat))];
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
	if (cats.length > 2) { const f = k.createDiv("mp-k-chips mp-rxp-wf"); let cur = ""; const mk = (cat: string, label: string) => { const b = f.createEl("button", { cls: "mp-rxp-wfb" + (cat === cur ? " is-on" : ""), text: label }); b.onclick = () => { cur = cat; f.querySelectorAll(".mp-rxp-wfb").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(cat); }; }; mk("", `Semua (${W.length})`); for (const ct of cats) mk(ct, `${ct} (${W.filter((w) => w.cat === ct).length})`); }
	draw("");
}

function paperCard(hub: HubView, el: HTMLElement, c: Ctx, blocks: Block[], los: LO[]) {
	const s = rxs(hub); const dr = c.dr; const doc = docOf(hub);
	const k = card(el, { title: "Resep", icon: "file-text" });
	const paper = k.createDiv("mp-dz-paper mp-rxp-paper");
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
	const pro = paper.createDiv("mp-dz-pro");
	pro.createDiv({ text: `Pro : ${dr.pt.name || "……………………"}` });
	pro.createDiv({ text: `Umur : ${dr.pt.age || "……"}${dr.pt.w ? `   BB: ${dr.pt.w} kg` : c.wAuto ? `   BB: ± ${nf(c.w)} kg (perkiraan)` : ""}` });
	pro.createDiv({ text: `Alamat : ${dr.pt.addr || "……………………"}` });
	// opsi
	const op = k.createDiv("mp-k-row");
	select(op, "Iter (ulang)", [["0", "Tidak"], ["1", "iter 1×"], ["2", "iter 2×"], ["3", "iter 3×"]], String(dr.iter), (v) => { dr.iter = +v; sv(hub); rerender(hub); }, { w: "130px" });
	const nf2 = op.createDiv("mp-k-field mp-grow"); nf2.createEl("label", { cls: "mp-k-label", text: "Catatan resep" }); const ni = nf2.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "mis. kontrol 3 hari bila tidak membaik" } }); ni.value = dr.note; ni.oninput = () => { dr.note = ni.value; sv(hub); }; ni.onchange = () => softRerender(hub, ni);
	const cf = op.createDiv("mp-k-field"); cf.style.setProperty("--w", "180px"); cf.createEl("label", { cls: "mp-k-label", text: "Kontrol (untuk WA)" }); const ci = cf.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: "mis. Senin, 8 Des" } }); ci.value = dr.ctrl; ci.onchange = () => { dr.ctrl = ci.value; sv(hub); };
	const txt = rxPlain(hub, c, blocks);
	const a = k.createDiv("mp-dz-links mp-rxp-acts");
	btn(a, "Salin resep", "copy", () => { void copy(txt, "Resep disalin"); pushHist(hub, c, los, txt, true); }, "primary");
	btn(a, "PDF resep", "file-down", () => { pushHist(hub, c, los, txt, true); void savePdf(hub.plugin, rxPdf(hub, c, blocks), `${hub.plugin.data.settings.noteFolder || "MedPro"}/Resep`, `Resep ${dr.pt.name || dxLabel(dr) || "pasien"}`); play("chime"); });
	btn(a, "Etiket bergambar", "tags", () => { s.panel = s.panel === "etiket" ? "" : "etiket"; sv(hub); rerender(hub); }, s.panel === "etiket" ? "soft" : "");
	btn(a, "WhatsApp pasien", "message-circle", () => { s.panel = s.panel === "wa" ? "" : "wa"; sv(hub); rerender(hub); }, s.panel === "wa" ? "soft" : "");
	btn(a, "Simpan ke riwayat", "history", () => pushHist(hub, c, los, txt));
	btn(a, "Jadikan favorit", "star", async () => {
		const name = (await askText("Nama favorit (mis. ISPA anak versi saya):", dr.dx ? `${dxLabel(dr)}${c.type === "anak" ? " (anak)" : ""}` : "")) ?? "";
		if (!name.trim()) return;
		s.fav.unshift({ id: uid(), name: name.trim(), dx: dxLabel(dr), dxId: dr.dxId, lines: cloneLines(dr.lines), t: Date.now() }); sv(hub); new Notice(`⭐ Favorit "${name.trim()}" disimpan`); rerender(hub);
	});
	btn(a, "Pakai di CPPT", "clipboard-plus", () => { pushHist(hub, c, los, txt, true); cpptPrefill(hub, { dx: dr.dx ? allDx(dr).map((x) => ({ name: x.name, icd: x.icd, id: x.id || undefined })) : undefined, p: ["Terapi:", ...blocks.map((b) => `- R/ ${b.r.replace(/\n\s*/g, " ")} — ${b.s}`)].join("\n") }); });
	btn(a, "Resep baru", "file-plus-2", () => { if (!confirmLite("Mulai resep baru? Resep saat ini tetap tersimpan bila sudah disimpan ke riwayat.")) return; s.draft = newDraft(); s.panel = ""; sv(hub); rerender(hub); }, "ghost");
	// identitas & tanda tangan
	const det = k.createEl("details", { cls: "mp-md-det" });
	if (s.showSig) det.open = true;
	det.ontoggle = () => { s.showSig = det.open; };
	det.createEl("summary", { text: `🧑‍⚕️ Kop dokter, tanda tangan digital & QR${doc.name ? ` — ${doc.name}` : ""}` });
	const df = det.createDiv("mp-k-row");
	const g = (label: string, key: "name" | "sip" | "addr" | "city" | "phone", ph: string) => { const w = df.createDiv("mp-k-field"); w.createEl("label", { cls: "mp-k-label", text: label }); const i = w.createDiv("mp-k-inbox").createEl("input", { type: "text", cls: "mp-k-in", attr: { placeholder: ph } }); i.value = doc[key]; i.oninput = () => { doc[key] = i.value; sv(hub); }; i.onchange = () => softRerender(hub, i); };
	g("Nama dokter", "name", "dr. Nama Anda"); g("No. SIP", "sip", "SIP …"); g("Alamat praktik", "addr", "Jl. …"); g("Kota", "city", "Makassar"); g("Telepon", "phone", "08…");
	const tg = det.createDiv("mp-k-row");
	toggle(tg, "QR verifikasi di PDF", s.qr, (v) => { s.qr = v; sv(hub); }, "apotek memindai QR untuk mencocokkan isi resep");
	toggle(tg, "Tanda tangan digital di PDF", s.useSig, (v) => { s.useSig = v; sv(hub); }, s.sig ? "tanda tangan tersimpan" : "gambar tanda tangan di bawah");
	sigPad(hub, det);
	const v = verifyText(hub, c, blocks);
	if (s.qr) det.createDiv({ cls: "mp-small mp-muted", text: `Kode verifikasi resep ini: ${v.code} (berubah bila isi resep berubah).` });
}

function costCard(hub: HubView, el: HTMLElement, los: LO[]) {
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

function etiketCard(hub: HubView, el: HTMLElement, c: Ctx, los: LO[]) {
	const k = card(el, { title: "Etiket / jadwal minum bergambar", icon: "tags", sub: "Simpan sebagai gambar untuk difoto/dikirim, atau cetak PDF untuk ditempel di plastik obat" });
	const cv = etiketCanvas(hub, c, los); cv.addClass("mp-rxp-etcv"); k.appendChild(cv);
	const a = k.createDiv("mp-k-row");
	btn(a, "Simpan / bagikan gambar", "image-down", () => void savePng(hub, cv, `Etiket ${c.dr.pt.name || "obat"}`), "primary");
	btn(a, "PDF etiket (tempel)", "printer", () => void savePdf(hub.plugin, etiketPdf(hub, c, los), `${hub.plugin.data.settings.noteFolder || "MedPro"}/Resep/Etiket`, `Etiket ${c.dr.pt.name || "obat"}`), "soft");
}
function waCard(hub: HubView, el: HTMLElement, c: Ctx, los: LO[]) {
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
function favTab(hub: HubView, el: HTMLElement) {
	const s = rxs(hub);
	note(el, "Simpan racikan Anda dari tab Tulis (tombol Jadikan favorit). Dosis yang dihitung otomatis akan disesuaikan ulang dengan BB/usia pasien berikutnya.", "blue");
	if (!s.fav.length) { empty(el, "star", "Belum ada favorit", "Susun resep di tab Tulis lalu tekan Jadikan favorit."); return; }
	for (const fv of s.fav) {
		const k = card(el, { title: fv.name, icon: "star", sub: `${fv.dx || "tanpa diagnosis"} · ${fv.lines.length} obat` });
		k.createDiv({ cls: "mp-small", text: fv.lines.map((l) => `${l.name}${l.pg ? ` (puyer ${l.pg})` : ""}`).join(" · ") });
		const a = k.createDiv("mp-k-row");
		btn(a, "Pakai", "plus", () => { loadLines(hub, fv.lines); if (!s.draft.dx && fv.dx) { s.draft.dx = fv.dx; s.draft.dxId = fv.dxId; } sv(hub); rerender(hub); new Notice(`⭐ ${fv.name} dimuat`); }, "primary");
		btn(a, "Ganti nama", "pencil", async () => { const n = await askText("Nama favorit:", fv.name); if (n && n.trim()) { fv.name = n.trim(); sv(hub); rerender(hub); } }, "ghost");
		btn(a, "Hapus", "trash-2", () => { if (!confirmLite(`Hapus favorit "${fv.name}"?`)) return; s.fav = s.fav.filter((x) => x !== fv); sv(hub); rerender(hub); }, "ghost");
	}
}
function histTab(hub: HubView, el: HTMLElement) {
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
			btn(a, "Ulangi resep", "repeat", () => { const dr = s.draft; if (dr.lines.length && !confirmLite("Tambahkan ke resep yang sedang ditulis?")) return; if (!dr.lines.length) { dr.pt = { ...h.pt }; dr.pid = h.pid; dr.dx = h.dx; dr.dxId = h.dxId; } loadLines(hub, h.lines.map((l) => ({ ...l, auto: false }))); rerender(hub); new Notice("🔁 Resep diulang — periksa dosis & kondisi pasien terbaru"); }, "primary");
			btn(a, "Salin", "copy", () => void copy(h.txt), "soft");
			btn(a, "Hapus", "trash-2", () => { s.hist = s.hist.filter((x) => x !== h); sv(hub); draw(); }, "ghost");
		}
	};
	inp.oninput = () => { s.hq = inp.value; draw(); };
	draw();
}
function stockTab(hub: HubView, el: HTMLElement) {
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
function statTab(hub: HubView, el: HTMLElement) {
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
