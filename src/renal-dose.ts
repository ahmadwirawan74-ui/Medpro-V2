/**
 * MedPro 4.0 — Fungsi organ & penyesuaian dosis otomatis per pasien.
 * Ginjal: CrCl Cockcroft-Gault & eGFR CKD-EPI 2021 dari kreatinin lab terakhir, BB & usia di CPPT → aturan RENAL (rx-data).
 * Hati: skor Child-Pugh (bilirubin, albumin, INR otomatis dari lab + asites & ensefalopati) → aturan HEPAR di bawah.
 * Kelas Child-Pugh tersimpan per pasien dan dipakai otomatis di halaman Resep (penyesuaian dosis + peringatan).
 * Rujukan: label produk (BPOM/FDA/EMA), BNF 88 "Hepatic impairment", Lexicomp Hepatic Dose Adjustments, KDIGO 2024.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type { CpptPatient } from "./med-cppt";
import { cppt } from "./med-cppt";
import { DRUGS, Drug } from "./med-data";
import { ckdEpi, crcl, searchDrugs } from "./med-engine";
import { labsOf } from "./f-labtren";
import { patientAge } from "./f-common";
import { renalRule, RenalRule } from "./rx-data";
import { rxFromVisit, rxs } from "./rx-pro";
import { store } from "./kit";

export type CP = "" | "A" | "B" | "C";
export interface HepRule { f?: number; freq?: number; maxDay?: number; avoid?: boolean; t: string }
/** Aturan hati per kelas Child-Pugh (B = sedang, C = berat). Kelas A umumnya tanpa penyesuaian. */
export const HEPAR: Record<string, { B?: HepRule; C?: HepRule }> = {
	paracetamol: { B: { maxDay: 3000, t: "Child-Pugh B: maks 2–3 g/hari, hindari pemakaian lama" }, C: { maxDay: 2000, t: "Child-Pugh C: maks 2 g/hari, dosis efektif terendah" } },
	tramadol: { B: { freq: 2, maxDay: 100, t: "Sirosis: 50 mg tiap 12 jam" }, C: { freq: 2, maxDay: 100, t: "Sirosis berat: 50 mg tiap 12 jam, pantau sedasi" } },
	morfin: { B: { f: 0.5, t: "Kurangi dosis ± 50%, perpanjang interval (risiko ensefalopati)" }, C: { f: 0.5, freq: 3, t: "Kurangi dosis ± 50%, interval ≥ 8 jam; hindari bila ensefalopati" } },
	kodein: { B: { f: 0.5, t: "Kurangi dosis" }, C: { avoid: true, t: "Hindari (dapat mencetuskan koma hepatikum)" } },
	fentanil: { B: { f: 0.75, t: "Titrasi hati-hati, mulai dosis lebih rendah" }, C: { f: 0.5, t: "Mulai 50% dosis, titrasi hati-hati" } },
	diazepam: { B: { f: 0.5, t: "Kurangi 50%; waspada ensefalopati" }, C: { avoid: true, t: "Hindari — pilih lorazepam bila sangat perlu" } },
	alprazolam: { B: { f: 0.5, t: "Mulai 0,25 mg 2–3× sehari" }, C: { f: 0.5, t: "Mulai 0,25 mg 2–3× sehari, hindari bila ensefalopati" } },
	// obat tambahan: BNF 85 (2023) bagian "Hepatic impairment"
	dabigatran: { C: { avoid: true, t: "Hindari" } }, tikagrelor: { B: { t: "Hati-hati" }, C: { avoid: true, t: "Hindari" } }, ezetimib: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } }, "sakubitril-valsartan": { B: { f: 0.5, t: "Mulai 24/26 mg 2× sehari" }, C: { avoid: true, t: "Hindari" } },
	telmisartan: { B: { maxDay: 40, t: "Maksimal 40 mg/hari" }, C: { avoid: true, t: "Hindari" } }, teofilin: { B: { f: 0.5, t: "Kurangi dosis, pantau kadar" }, C: { f: 0.5, t: "Kurangi dosis, pantau kadar" } }, valgansiklovir: { C: { avoid: true, t: "Hindari" } }, klozapin: { B: { t: "Pantau enzim hati" }, C: { avoid: true, t: "Hindari" } },
	lamotrigin: { B: { f: 0.5, t: "Kurangi dosis" }, C: { f: 0.25, t: "Kurangi dosis lebih banyak; spesialis" } }, nortriptilin: { C: { avoid: true, t: "Hindari" } }, venlafaksin: { B: { f: 0.5, t: "Separuh dosis" }, C: { f: 0.5, t: "Kurang dari separuh dosis; hati-hati" } }, duloksetin: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } },
	paroksetin: { B: { maxDay: 20, t: "Dosis terendah" }, C: { maxDay: 20, t: "Dosis terendah" } }, memantin: { C: { avoid: true, t: "Hindari" } }, pramipeksol: { B: { t: "Hati-hati" }, C: { avoid: true, t: "Hindari" } }, zolpidem: { B: { f: 0.5, maxDay: 5, t: "5 mg menjelang tidur" }, C: { avoid: true, t: "Hindari (ensefalopati)" } }, melatonin: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } },
	leflunomid: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Kontraindikasi" } }, azatioprin: { B: { f: 0.5, t: "Dosis terendah, pantau darah dan enzim hati" }, C: { f: 0.5, t: "Dosis terendah; spesialis" } }, oktreotid: { C: { t: "Pertimbangkan dosis lebih rendah" } },
	midazolam: { B: { f: 0.5, t: "Kurangi dosis; efek memanjang" }, C: { f: 0.5, t: "Kurangi dosis ≥ 50%; efek memanjang" } },
	metronidazol: { C: { f: 0.5, t: "Child-Pugh C: kurangi 50% dosis" } },
	klindamisin: { C: { t: "Gangguan hati berat: pantau fungsi hati (umumnya tanpa penyesuaian)" } },
	seftriakson: { C: { maxDay: 2000, t: "Bila juga ada gangguan ginjal: maks 2 g/hari" } },
	flukonazol: { B: { t: "Pantau fungsi hati" }, C: { t: "Gunakan hati-hati, pantau fungsi hati" } },
	isoniazid: { C: { avoid: true, t: "Penyakit hati berat: hindari / regimen khusus oleh spesialis" } },
	rifampisin: { C: { avoid: true, t: "Penyakit hati berat: hindari / regimen khusus oleh spesialis" } },
	pirazinamid: { B: { avoid: true, t: "Hindari pada penyakit hati kronik/sedang–berat" }, C: { avoid: true, t: "Kontraindikasi" } },
	simvastatin: { B: { avoid: true, t: "Penyakit hati aktif/dekompensata: kontraindikasi" }, C: { avoid: true, t: "Kontraindikasi" } },
	atorvastatin: { B: { avoid: true, t: "Penyakit hati aktif/dekompensata: kontraindikasi" }, C: { avoid: true, t: "Kontraindikasi" } },
	rosuvastatin: { C: { avoid: true, t: "Kontraindikasi pada penyakit hati aktif" } },
	ibuprofen: { B: { t: "Hindari bila ada asites/varises (perdarahan, gagal ginjal)" }, C: { avoid: true, t: "Hindari OAINS pada sirosis berat" } },
	diklofenak: { B: { t: "Hindari bila asites/varises" }, C: { avoid: true, t: "Hindari OAINS pada sirosis berat" } },
	naproksen: { B: { f: 0.5, t: "Kurangi dosis 50%; hindari bila asites" }, C: { avoid: true, t: "Hindari" } },
	celecoxib: { B: { f: 0.5, t: "Child-Pugh B: 50% dosis" }, C: { avoid: true, t: "Child-Pugh C: hindari" } },
	meloksikam: { C: { avoid: true, t: "Hindari" } }, ketorolak: { C: { avoid: true, t: "Hindari" } }, metamizol: { C: { avoid: true, t: "Hindari dosis berulang" } },
	metformin: { B: { avoid: true, t: "Gangguan hati: hindari (asidosis laktat)" }, C: { avoid: true, t: "Kontraindikasi" } },
	glibenklamid: { B: { avoid: true, t: "Hindari (hipoglikemia berkepanjangan)" }, C: { avoid: true, t: "Hindari" } },
	glimepirid: { C: { avoid: true, t: "Hindari" } }, gliklazid: { C: { avoid: true, t: "Hindari" } },
	ptu: { B: { avoid: true, t: "Hindari (hepatotoksik berat) — pilih metimazol" }, C: { avoid: true, t: "Hindari" } },
	valproat: { B: { avoid: true, t: "Hindari pada penyakit hati signifikan" }, C: { avoid: true, t: "Kontraindikasi" } },
	karbamazepin: { C: { avoid: true, t: "Hindari pada gangguan hati berat" } },
	fenitoin: { B: { f: 0.75, t: "Kurangi dosis, pantau kadar bebas" }, C: { f: 0.5, t: "Kurangi dosis, pantau kadar bebas" } },
	fenobarbital: { B: { f: 0.5, t: "Kurangi dosis" }, C: { avoid: true, t: "Hindari (koma hepatikum)" } },
	amitriptilin: { C: { avoid: true, t: "Hindari" } }, klorpromazin: { B: { avoid: true, t: "Hindari (ikterus kolestatik)" }, C: { avoid: true, t: "Hindari" } },
	haloperidol: { B: { f: 0.5, t: "Mulai 50% dosis, titrasi pelan" }, C: { f: 0.5, t: "Mulai 50% dosis, titrasi pelan" } },
	ondansetron: { C: { maxDay: 8, t: "Child-Pugh C: maks 8 mg/hari" } },
	omeprazol: { C: { maxDay: 20, t: "Gangguan hati berat: maks 20 mg/hari" } }, esomeprazol: { C: { maxDay: 20, t: "Child-Pugh C: maks 20 mg/hari" } }, pantoprazol: { C: { maxDay: 20, t: "Gangguan berat: maks 20 mg/hari" } }, lansoprazol: { C: { f: 0.5, t: "Gangguan berat: 50% dosis" } },
	propranolol: { B: { f: 0.5, t: "Kurangi dosis (bioavailabilitas oral naik)" }, C: { f: 0.5, t: "Kurangi dosis, mulai rendah" } },
	labetalol: { B: { avoid: true, t: "Hindari (hepatotoksik)" }, C: { avoid: true, t: "Hindari" } },
	metildopa: { B: { avoid: true, t: "Kontraindikasi pada penyakit hati aktif" }, C: { avoid: true, t: "Kontraindikasi" } },
	amlodipin: { B: { f: 0.5, t: "Mulai 2,5 mg" }, C: { f: 0.5, t: "Mulai 2,5 mg, titrasi pelan" } },
	losartan: { B: { f: 0.5, t: "Mulai 25 mg" }, C: { f: 0.5, t: "Mulai 25 mg" } },
	kolkisin: { C: { avoid: true, t: "Hindari (terutama bersama penghambat CYP3A4)" } },
	warfarin: { B: { f: 0.5, t: "Sensitivitas meningkat — mulai dosis lebih kecil, INR ketat" }, C: { f: 0.5, t: "Sensitivitas meningkat — mulai dosis lebih kecil, INR ketat" } },
	metotreksat: { B: { avoid: true, t: "Kontraindikasi pada penyakit hati" }, C: { avoid: true, t: "Kontraindikasi" } },
	allopurinol: { C: { f: 0.5, t: "Kurangi dosis, pantau fungsi hati" } },
	spironolakton: { C: { t: "Pantau ketat elektrolit & kesadaran (dapat mencetuskan ensefalopati)" } },
	furosemid: { C: { t: "Pantau ketat elektrolit (hipokalemia → ensefalopati)" } },
	sertralin: { B: { f: 0.5, t: "Kurangi dosis atau frekuensi" }, C: { f: 0.5, t: "Kurangi dosis atau frekuensi" } },
	fluoksetin: { B: { f: 0.5, t: "Kurangi dosis atau beri selang sehari" }, C: { f: 0.5, t: "Kurangi dosis atau selang sehari" } },
	escitalopram: { B: { maxDay: 10, t: "Maks 10 mg/hari" }, C: { maxDay: 10, t: "Maks 10 mg/hari, titrasi hati-hati" } },
	olanzapin: { B: { f: 0.5, t: "Mulai 5 mg" }, C: { f: 0.5, t: "Mulai 5 mg" } },
	// obat lain yang perlu dihindari pada gangguan hati berat
	aspirin: { B: { t: "Hati-hati, terutama bila ada varises" }, C: { avoid: true, t: "Hindari" } }, piroksikam: { B: { t: "Hindari bila ada asites atau varises" }, C: { avoid: true, t: "Hindari" } }, mefenamat: { B: { t: "Hindari bila ada asites atau varises" }, C: { avoid: true, t: "Hindari" } },
	apixaban: { B: { t: "Hati-hati" }, C: { avoid: true, t: "Hindari" } }, rivaroxaban: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } }, fenofibrat: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Kontraindikasi" } }, metilergometrin: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } },
	klomifen: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } }, kok: { B: { avoid: true, t: "Hindari" }, C: { avoid: true, t: "Hindari" } }, indapamid: { C: { avoid: true, t: "Hindari" } }, tamsulosin: { C: { avoid: true, t: "Hindari" } }, tamoksifen: { B: { t: "Hati-hati; pantau enzim hati" }, C: { avoid: true, t: "Hindari" } },
};
export function hepRule(id: string | undefined, cp: CP): HepRule | null {
	if (!id || (cp !== "B" && cp !== "C")) return null;
	const r = HEPAR[id]; if (!r) return null;
	return cp === "C" ? r.C ?? r.B ?? null : r.B ?? null;
}

// ------------------------------------------------------------------ state per pasien
interface OF { scr: string; w: string; asc: 0 | 1 | 2; enc: 0 | 1 | 2; bil: string; alb: string; inr: string }
interface OS { by: Record<string, OF>; q: string }
const os = (hub: HubView) => store<OS>(hub, "organfx", () => ({ by: {}, q: "" }));
const ofOf = (hub: HubView, pid: string): OF => (os(hub).by[pid] ??= { scr: "", w: "", asc: 0, enc: 0, bil: "", alb: "", inr: "" });
const nm = (x: string) => { const n = parseFloat(String(x).replace(",", ".")); return isFinite(n) ? n : NaN; };
const lab = (hub: HubView, pid: string, k: string) => { const E = labsOf(hub, pid).filter((e) => e.v[k] !== undefined); return E.length ? E[E.length - 1].v[k] : NaN; };
const fmt = (n: number, d = 1) => (isFinite(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");

export function childPugh(bil: number, alb: number, inr: number, asc: number, enc: number): { score: number; cls: CP; miss: string[] } {
	const miss: string[] = []; let s = 0;
	if (isFinite(bil)) s += bil < 2 ? 1 : bil <= 3 ? 2 : 3; else miss.push("bilirubin");
	if (isFinite(alb)) s += alb > 3.5 ? 1 : alb >= 2.8 ? 2 : 3; else miss.push("albumin");
	if (isFinite(inr)) s += inr < 1.7 ? 1 : inr <= 2.3 ? 2 : 3; else miss.push("INR");
	s += asc + 1; s += enc + 1;
	return { score: s, cls: miss.length ? "" : s <= 6 ? "A" : s <= 9 ? "B" : "C", miss };
}
/** Kelas Child-Pugh tersimpan untuk pasien (dipakai halaman Resep). */
export function cpOf(hub: HubView, pid: string): CP {
	if (!pid) return "";
	const f = os(hub).by[pid]; if (!f) return "";
	const r = childPugh(isFinite(nm(f.bil)) ? nm(f.bil) : lab(hub, pid, "bil"), isFinite(nm(f.alb)) ? nm(f.alb) : lab(hub, pid, "alb"), isFinite(nm(f.inr)) ? nm(f.inr) : lab(hub, pid, "inr"), f.asc, f.enc);
	return r.cls;
}
export function organOf(hub: HubView, pt: CpptPatient) {
	const f = ofOf(hub, pt.id);
	const a = patientAge(pt); const age = a ? a.y : NaN; const sex: "L" | "P" = pt.sex === "P" ? "P" : "L";
	const scrL = lab(hub, pt.id, "cr"); const scr = isFinite(nm(f.scr)) ? nm(f.scr) : scrL;
	const wN = cppt(hub).notes.filter((n) => n.pid === pt.id && n.vit?.bb).sort((x, y) => y.t - x.t)[0];
	const w = isFinite(nm(f.w)) ? nm(f.w) : wN ? nm(wN.vit.bb!) : NaN;
	const cr = isFinite(scr) && isFinite(age) && isFinite(w) && age >= 18 ? crcl(age, w, scr, sex) : NaN;
	const eg = isFinite(scr) && isFinite(age) && age >= 18 ? ckdEpi(scr, age, sex) : NaN;
	const bil = isFinite(nm(f.bil)) ? nm(f.bil) : lab(hub, pt.id, "bil"), alb = isFinite(nm(f.alb)) ? nm(f.alb) : lab(hub, pt.id, "alb"), inr = isFinite(nm(f.inr)) ? nm(f.inr) : lab(hub, pt.id, "inr");
	return { f, age, sex, scr, scrL, w, cr, eg, bil, alb, inr, cp: childPugh(bil, alb, inr, f.asc, f.enc) };
}

// ================================================================== PANEL (di rekam pasien)
export function renalPanel(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const O = organOf(hub, pt); const f = O.f; const sv = () => { hub.plugin.requestSave(); hub.renderPage(); };
	const g = el.createDiv("mp-of-grid");
	// ---- ginjal
	const k = g.createDiv("mp-of-card is-renal");
	k.createDiv({ cls: "mp-of-h", text: "🫘 Fungsi ginjal" });
	const kv = k.createDiv("mp-of-big");
	const crV = isFinite(O.cr) ? O.cr : O.eg;
	kv.createDiv({ cls: "mp-of-num", text: isFinite(crV) ? fmt(crV, 0) : "–" });
	kv.createDiv({ cls: "mp-of-lbl", text: isFinite(O.cr) ? "CrCl (mL/menit)" : isFinite(O.eg) ? "eGFR (mL/mnt/1,73m²)" : "Isi kreatinin & BB" });
	const stage = !isFinite(crV) ? "" : crV < 15 ? "Sangat berat (< 15)" : crV < 30 ? "Berat (15–29)" : crV < 60 ? "Sedang (30–59)" : crV < 90 ? "Ringan (60–89)" : "Normal (≥ 90)";
	if (stage) k.createDiv({ cls: "mp-of-stage " + (crV < 30 ? "is-red" : crV < 60 ? "is-amber" : "is-green"), text: stage });
	const row = k.createDiv("mp-of-ins");
	inp(row, "Kreatinin", f.scr, isFinite(O.scrL) ? `lab: ${fmt(O.scrL, 2)}` : "mg/dL", (v) => { f.scr = v; sv(); });
	inp(row, "BB", f.w, isFinite(O.w) ? `${fmt(O.w)} kg` : "kg", (v) => { f.w = v; sv(); });
	k.createDiv({ cls: "mp-of-mut", text: [isFinite(O.age) ? `Usia ${O.age} th` : "Usia belum ada", isFinite(O.eg) && isFinite(O.cr) ? `eGFR ${fmt(O.eg, 0)}` : ""].filter(Boolean).join(" · ") });
	// ---- hati
	const h = g.createDiv("mp-of-card is-hep");
	h.createDiv({ cls: "mp-of-h", text: "🫀 Fungsi hati (Child-Pugh)" });
	const hv = h.createDiv("mp-of-big");
	hv.createDiv({ cls: "mp-of-num", text: O.cp.cls ? `${O.cp.cls}` : "–" });
	hv.createDiv({ cls: "mp-of-lbl", text: O.cp.cls ? `skor ${O.cp.score} · ${O.cp.cls === "A" ? "kompensata" : O.cp.cls === "B" ? "gangguan bermakna" : "dekompensata"}` : `Belum lengkap: ${O.cp.miss.join(", ")}` });
	const r2 = h.createDiv("mp-of-ins");
	inp(r2, "Bilirubin", f.bil, isFinite(lab(hub, pt.id, "bil")) ? `lab: ${fmt(lab(hub, pt.id, "bil"))}` : "mg/dL", (v) => { f.bil = v; sv(); });
	inp(r2, "Albumin", f.alb, isFinite(lab(hub, pt.id, "alb")) ? `lab: ${fmt(lab(hub, pt.id, "alb"))}` : "g/dL", (v) => { f.alb = v; sv(); });
	inp(r2, "INR", f.inr, isFinite(lab(hub, pt.id, "inr")) ? `lab: ${fmt(lab(hub, pt.id, "inr"), 2)}` : "", (v) => { f.inr = v; sv(); });
	const segs = (l: string, cur: number, opts: string[], on: (i: 0 | 1 | 2) => void) => { const w = h.createDiv("mp-of-seg"); w.createSpan({ cls: "mp-of-segl", text: l }); opts.forEach((o, i) => { const b = w.createEl("button", { cls: "mp-of-sb" + (cur === i ? " is-on" : ""), text: o }); b.onclick = () => on(i as 0 | 1 | 2); }); };
	segs("Asites", f.asc, ["Tidak ada", "Ringan", "Sedang–berat"], (i) => { f.asc = i; sv(); });
	segs("Ensefalopati", f.enc, ["Tidak ada", "Derajat 1–2", "Derajat 3–4"], (i) => { f.enc = i; sv(); });
	// ---- obat pasien
	const lastRx = rxs(hub).hist.filter((x) => x.pid === pt.id).sort((a, b) => b.t - a.t)[0];
	const ids = [...new Set((lastRx?.lines ?? []).map((l) => (l as { d?: string }).d).filter(Boolean) as string[])];
	const S = os(hub);
	const box = el.createDiv("mp-of-drugs");
	const hh = box.createDiv("mp-of-dh"); hh.createSpan({ cls: "mp-of-h", text: "💊 Penyesuaian dosis obat" });
	const go = hh.createEl("button", { cls: "mp-of-rx", text: "Tulis resep (disesuaikan otomatis) →" });
	go.onclick = () => { const ln = cppt(hub).notes.filter((n) => n.pid === pt.id).sort((a, b) => b.t - a.t)[0]; rxFromVisit(hub, { pid: pt.id, name: pt.name, age: pt.age, sex: pt.sex === "P" ? "P" : "L", w: isFinite(O.w) ? String(O.w) : "", allergy: pt.allergy, dx: ln?.dx ?? [] }); };
	const sr = box.createDiv("mp-of-search"); setIcon(sr.createSpan(), "search");
	const qi = sr.createEl("input", { type: "text", attr: { placeholder: "Cek obat lain… (mis. metformin, tramadol)" } }); qi.value = S.q;
	const list = box.createDiv("mp-of-list");
	const draw = () => {
		list.empty();
		const q = qi.value.trim();
		const pick: Drug[] = q ? searchDrugs(q, DRUGS).slice(0, 8) : ids.map((id) => DRUGS.find((d) => d.id === id)).filter((d): d is Drug => !!d);
		if (!pick.length) { list.createDiv({ cls: "mp-of-mut", text: q ? "Obat tidak ditemukan." : "Belum ada resep untuk pasien ini — cari obat di atas untuk melihat penyesuaiannya." }); return; }
		if (!q) list.createDiv({ cls: "mp-of-mut", text: `Dari resep terakhir (${new Date(lastRx!.t).toLocaleDateString("id-ID")})` });
		for (const d of pick) {
			const rr: RenalRule | null = isFinite(crV) ? renalRule(d.id, crV) : null;
			const hr = hepRule(d.id, O.cp.cls);
			const tone = rr?.avoid || hr?.avoid ? "red" : rr || hr ? "amber" : "green";
			const c = list.createDiv("mp-of-drug is-" + tone);
			const t = c.createDiv("mp-of-dn"); t.createSpan({ text: d.name }); t.createSpan({ cls: "mp-of-badge", text: tone === "red" ? "Hindari" : tone === "amber" ? "Sesuaikan" : "Dosis biasa" });
			if (rr) c.createDiv({ cls: "mp-of-line", text: `🫘 ${rr.t}${rr.f ? ` → ${Math.round(rr.f * 100)}% dosis` : ""}${rr.freq !== undefined && rr.freq >= 1 ? ` · maks ${rr.freq}× sehari` : ""}${rr.maxDay ? ` · maks ${fmt(rr.maxDay, 0)} mg/hari` : ""}` });
			else if (isFinite(crV) && crV < 60 && d.renal) c.createDiv({ cls: "mp-of-line", text: `🫘 Catatan ginjal: ${d.renal}` });
			if (hr) c.createDiv({ cls: "mp-of-line", text: `🫀 ${hr.t}` });
			else if ((O.cp.cls === "B" || O.cp.cls === "C") && d.hepar) c.createDiv({ cls: "mp-of-line", text: `🫀 Catatan hati: ${d.hepar}` });
			if (!rr && !hr && !(isFinite(crV) && crV < 60 && d.renal) && !((O.cp.cls === "B" || O.cp.cls === "C") && d.hepar)) c.createDiv({ cls: "mp-of-line", text: isFinite(crV) || O.cp.cls ? "Tidak perlu penyesuaian pada fungsi organ saat ini." : "Isi kreatinin/BB atau data hati untuk menilai." });
		}
	};
	qi.oninput = () => { S.q = qi.value; draw(); };
	draw();
}
function inp(el: HTMLElement, l: string, v: string, hint: string, on: (v: string) => void) {
	const w = el.createDiv("mp-of-in"); w.createDiv({ cls: "mp-of-inl", text: l });
	const i = w.createEl("input", { type: "text", attr: { inputmode: "decimal", placeholder: hint } }); i.value = v;
	i.onchange = () => on(i.value.trim());
}
