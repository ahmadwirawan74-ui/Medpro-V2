/**
 * MedPro 2.6 — "Dosis obat & puyer": satu halaman untuk semua hitungan dosis.
 *   1. Satu obat     — dosis otomatis dari database (BB, usia, ginjal) → mL / tablet / resep.
 *   2. Puyer otomatis — pilih beberapa obat; dosis per bungkus diambil dari database sesuai BB/usia, jumlah tablet,
 *                       pembulatan, saran jumlah bungkus, saccharum lactis, resep dtd & tanpa dtd, etiket pasien.
 *   3. Dosis manual   — ketik sendiri dosis & sediaan (obat di luar database).
 *   4. TDM antibiotik.
 * Rujukan racikan: Farmakope Indonesia VI; Syamsuni, Ilmu Resep; Pedoman Pelayanan Kefarmasian di Puskesmas 2019.
 */
import { Notice } from "obsidian";
import { etiketCard, packetArt, puyerStage } from "./dosevis";
import type { HubView } from "./hub-view";
import type { Drug, Prep, Reg } from "./med-data";
import { usiaPt, ageMonths, ageText, apls, calc, checkIx, num as fnum, pick, regText } from "./med-engine";
import type { Patient } from "./med-engine";
import { isiN, alertBox, btn, fmtN, num, store, text, uid } from "./kit";
import { cpptPrefill } from "./med-cppt";
import { allDrugs, copyText, drugPicker, med, renderMedCalc, renderMedEmerg } from "./medis";
import { hitungManual} from "./f-dosis";
import { tdm } from "./f-g5";
import { renderGerus } from "./f-obat2";
import { renderRacik } from "./racik";
import { hubTab, setHubTab, tabHub } from "./tab-hub";
import { bacaSpuit, konversiSediaan } from "./resep/dosis";
import { konversiTab, programTab, renalHepTab, taperTab } from "./obat-x";

type Tab = "satu" | "sediaan" | "spuit" | "puyer" | "racik" | "ginjal" | "konversi" | "taper" | "program" | "darurat" | "gerus" | "manual" | "tdm";
const KEY = "dosis";
export function setDosisTab(hub: HubView, tab: Tab) { setHubTab(hub, KEY, tab); }

export function renderDosisHub(hub: HubView, el: HTMLElement) {
	// pindahkan pilihan tab lama (3.5 ke bawah) sekali saja
	const old = store<{ tab?: Tab }>(hub, "dosishub", () => ({}));
	if (old.tab) { setHubTab(hub, KEY, hubTab(hub, KEY, old.tab)); delete old.tab; }
	const pt = med(hub.plugin).pt;
	const nP = ps(hub).items.length;
	tabHub(hub, el, {
		key: KEY, title: "Dosis, puyer & racikan", icon: "calculator", color: "#0d9488",
		sub: "Satu tempat untuk semua hitungan obat: isi pasien sekali — dosis, mL sirup, tablet, puyer, salep racikan, aturan pakai & resep dihitung otomatis.",
		patient: (bar) => {
			const b = bar.createEl("button", { cls: "mp-th-ptchip" });
			b.createSpan({ text: pt.type === "anak" ? "🧒" : "🧑" });
			b.createSpan({ text: `${pt.type === "anak" ? "Anak" : "Dewasa"} · ${pt.type === "anak" ? usiaPt(pt) : pt.ageY > 0 ? `${pt.ageY} th` : "usia belum diisi"} · ${pt.w > 0 ? `${fmtN(pt.w, 1)} kg` : "berat belum diisi"}` });
			b.title = "Data pasien dipakai bersama di tab Satu obat, Puyer & Darurat anak";
			b.onclick = () => { const t = el.querySelector<HTMLElement>(".mp-dz3-pt, .mp-md-pt, .mp-k-card"); t?.scrollIntoView({ behavior: "smooth", block: "center" }); };
		},
		tabs: [
			{ id: "satu", emoji: "💊", label: "Satu obat", icon: "pill", desc: "Dosis per BB → mL / tablet", render: (h, b) => { const box = b.createDiv("mp-dz2-satu"); renderMedCalc(h, box); box.querySelector(".mp-md-hero")?.remove(); } },
			{ id: "puyer", emoji: "📦", label: "Puyer otomatis", icon: "package", desc: "Tablet, SL & resep dtd", render: renderPuyer, badge: nP ? String(nP) : undefined },
			{ id: "sediaan", emoji: "🧪", label: "Konversi sediaan", icon: "arrow-left-right", desc: "mg ↔ mL, dua kadar", render: konversiSediaan },
			{ id: "spuit", emoji: "💉", label: "Baca spuit", icon: "syringe", desc: "Skala & kuis volume", render: bacaSpuit },
			{ id: "racik", emoji: "🧴", label: "Racik salep & krim", icon: "flask-conical", desc: "Gram, FTU, etiket obat luar", render: (h, b) => renderRacik(h, b, true) },
			{ id: "ginjal", emoji: "🫘", label: "Ginjal & hati", icon: "activity", desc: "eGFR, Child-Pugh → dosis", render: renalHepTab },
			{ id: "konversi", emoji: "🔄", label: "Konversi obat", icon: "repeat", desc: "Steroid, opioid, insulin, statin", render: konversiTab },
			{ id: "taper", emoji: "📉", label: "Tapering", icon: "trending-down", desc: "Jadwal turun dosis", render: taperTab },
			{ id: "program", emoji: "🎗️", label: "Obat program", icon: "flag", desc: "OAT, malaria, filariasis, ARV", render: programTab },
			{ id: "darurat", emoji: "🚑", label: "Darurat anak", icon: "heart-pulse", desc: "Resusitasi & kejang per BB", render: renderMedEmerg },
			{ id: "gerus", emoji: "🚫", label: "Jangan digerus", icon: "ban", desc: "Cek sebelum meracik puyer", render: renderGerus },
			{ id: "manual", emoji: "✍️", label: "Dosis manual", icon: "pencil", desc: "Obat di luar database", render: hitungManual },
			{ id: "tdm", emoji: "🧪", label: "TDM antibiotik", icon: "flask-conical", desc: "Vankomisin & aminoglikosida", render: tdm },
		],
	});
}

// ==================================================================== PUYER OTOMATIS
interface PItem { id: string; drug: string; name: string; reg: number; lvl: number; man: number; prep: number; str: number; wt: number }
interface PS { items: PItem[]; freq: number; days: number; target: number; when: string; big: boolean; step: number }
const ps = (hub: HubView) => store<PS>(hub, "puyer26", () => ({ items: [], freq: 3, days: 3, target: 300, when: "pc", big: false, step: 0.5 }));
/** Dipanggil dari halaman Obat: tambahkan obat ke puyer lalu buka tab puyer. */
export function addToPuyer(hub: HubView, id: string) {
	const s = ps(hub);
	setHubTab(hub, KEY, "puyer");
	if (s.items.some((x) => x.drug === id)) return;
	const d = allDrugs(hub.plugin).find((x) => x.id === id); if (!d) return;
	s.items.push({ id: uid(), drug: id, name: d.name, reg: 0, lvl: d.tags.includes("steroid") ? 0 : 0.5, man: NaN, prep: tabPreps(d).length ? 0 : -1, str: 0, wt: 0 });
	new Notice(`${d.name} ditambahkan ke puyer`);
}
const WHEN: [string, string, string][] = [["pc", "sesudah makan", "p.c."], ["ac", "sebelum makan", "a.c."], ["prn", "bila perlu", "p.r.n."], ["hs", "malam sebelum tidur", "h.s."]];
/** Obat yang lazim diracik puyer (tombol tambah cepat). */
const QUICK = ["paracetamol", "ibuprofen", "ctm", "deksklorfeniramin", "setirizin", "ambroksol", "bromheksin", "salbutamol", "deksametason", "metilprednisolon", "triamsinolon", "amoksisilin", "kotrimoksazol", "eritromisin", "sefadroksil", "domperidon", "zinc", "fenobarbital"];
/** Jangan digerus / perhatian khusus bila diracik. */
export const NOCRUSH: Record<string, string> = {
	omeprazol: "Kapsul berisi butiran salut enterik — jangan digerus (rusak oleh asam lambung). Pakai sediaan cair/sachet atau buka kapsul tanpa menggerus butiran.",
	esomeprazol: "Salut enterik — jangan digerus.", lansoprazol: "Salut enterik — jangan digerus.", pantoprazol: "Salut enterik — jangan digerus.",
	bisakodil: "Salut enterik — jangan digerus (kram, iritasi lambung).", aspirin: "Tablet salut enterik jangan digerus; pakai tablet biasa/kunyah.",
	diklofenak: "Banyak sediaan salut enterik/lepas lambat — jangan digerus.", eritromisin: "Tablet salut enterik — utamakan sirup (etilsuksinat).",
	doksisiklin: "Sangat iritatif bagi esofagus; tidak untuk anak < 8 tahun.", nifedipin: "Jangan digerus (sediaan lepas lambat/kapsul lunak).",
	tamsulosin: "Kapsul lepas termodifikasi — jangan dibuka.", valproat: "Sediaan salut enterik/lepas lambat — pakai sirup.", metformin: "Hanya tablet biasa (IR) yang boleh digerus; XR jangan.",
	mesalazin: "Salut enterik/lepas lambat — jangan digerus.", sulfasalazin: "Tablet EN — jangan digerus.", metotreksat: "Sitotoksik — jangan diracik.", tamoksifen: "Sitotoksik — jangan diracik.", finasterid: "Teratogenik — jangan digerus.",
};

const tabPreps = (d: Drug): Prep[] => d.preps.filter((p) => (p.form === "tab" || p.form === "kap") && p.mg);
const oralRegs = (d: Drug, who: string): Reg[] => {
	const mine = d.regs.filter((r) => r.who === who);
	const pool = mine.length ? mine : d.regs;
	const oral = pool.filter((r) => /oral/i.test(r.route) && (r.unit ?? "mg") === "mg");
	return oral.length ? oral : pool.filter((r) => (r.unit ?? "mg") === "mg");
};
const estWt = (str: number, kap: boolean) => kap ? str * 1.1 : str <= 10 ? 100 : str <= 50 ? 150 : Math.round(str * 1.25);
const frac2 = (x: number) => { const w = Math.floor(x + 1e-9); const r = x - w; const f = Math.abs(r - 0.5) < 0.01 ? "½" : Math.abs(r - 0.25) < 0.01 ? "¼" : Math.abs(r - 0.75) < 0.01 ? "¾" : ""; return (w ? String(w) : "") + (w && f ? " " : "") + f || "0"; };
function roman(n: number): string { const m: [number, string][] = [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let s = ""; let x = Math.round(n); for (const [v, l] of m) while (x >= v) { s += l; x -= v; } return s || "0"; }

interface IRes { d: Drug | null; reg: Reg | null; regs: Reg[]; per: number; auto: boolean; info: string[]; warn: string[]; str: number; kap: boolean; wt: number; exact: number; take: number; real: number; dev: number }
function itemRes(it: PItem, pt: Patient, F: number, n: number, list: Drug[], step = 0.5): IRes {
	const d = it.drug ? list.find((x) => x.id === it.drug) ?? null : null;
	const info: string[] = [], warn: string[] = [];
	let per = NaN, auto = false, reg: Reg | null = null;
	const regs = d ? oralRegs(d, pt.type) : [];
	if (d && regs.length) {
		reg = regs[Math.min(Math.max(0, it.reg), regs.length - 1)];
		const c = calc(reg, pt);
		warn.push(...c.warns.filter((w) => !/Isi berat/.test(w)));
		if (reg.kind === "kg" || reg.kind === "kgday" || reg.kind === "fixed") {
			const p = pick(reg, pt, it.lvl);
			if (p) {
				if (reg.kind === "kgday") { const day = p.day ?? p.per * (reg.freq ?? 1); per = day / F; if (reg.max !== undefined && per > reg.max) { per = reg.max; info.push(`dibatasi maks ${fnum(reg.max, "mg")}/dosis`); } }
				else { per = p.per; if (reg.kind === "fixed" && /per hari/.test(reg.every ?? "")) per = p.per / F; }
				info.push(...p.capped.filter((x) => reg!.kind !== "kgday" || !/hari/.test(x)));
				auto = true;
			}
		} else if (reg.kind === "age" || reg.kind === "band") {
			if (c.lo) { per = c.lo.per; auto = true; if (c.label) info.push(c.label); }
		} else warn.push("Regimen ini tidak bisa dihitung otomatis — isi dosis per bungkus manual.");
		if (isFinite(per)) {
			const dayMax = Math.min(reg.maxDay ?? Infinity, reg.maxDayKg !== undefined ? reg.maxDayKg * Math.min(pt.w, reg.capKg ?? Infinity) : Infinity);
			if (per * F > dayMax + 1e-9) { per = dayMax / F; info.push(`total harian dibatasi ${fnum(dayMax, "mg")}`); }
			const rf = reg.kind === "age" ? (reg.ages?.find((a) => ageMonths(pt) <= a.to)?.freq ?? reg.freq) : reg.freq;
			if (rf && rf !== F && reg.kind !== "kgday" && !/per hari/.test(reg.every ?? "")) info.push(`regimen asli ${rf}× sehari (${reg.every ?? ""})`);
		}
		if (NOCRUSH[d.id]) warn.push(NOCRUSH[d.id]);
		if (d.tags.includes("steroid")) info.push("kortikosteroid: hanya bila ada indikasi jelas, 3–5 hari");
	} else if (d) warn.push("Tidak ada regimen oral di database — isi dosis manual.");
	if (isFinite(it.man) && it.man > 0) { per = it.man; auto = false; }
	// sediaan tablet
	const tp = d ? tabPreps(d) : [];
	let str = it.str, kap = false;
	if (d && tp.length && it.prep >= 0) { const p = tp[Math.min(it.prep, tp.length - 1)]; str = p.mg!; kap = p.form === "kap"; }
	if (d && !tp.length && it.prep >= 0) warn.push(`${d.name} tidak punya sediaan tablet di database — isi kekuatan tablet manual atau resepkan sirup terpisah.`);
	const wt = it.wt > 0 ? it.wt : str > 0 ? estWt(str, kap) : 0;
	const exact = str > 0 && isFinite(per) ? (n * per) / str : NaN;
	const take = isFinite(exact) ? Math.max(step, Math.round(exact / step) * step) : NaN;
	const real = isFinite(take) ? (take * str) / n : NaN;
	const dev = isFinite(real) && per > 0 ? (real - per) / per : NaN;
	if (kap && isFinite(take) && take % 1) warn.push("Kapsul tidak bisa dibagi dua secara akurat — isi kapsul dibuka lalu dibagi rata; pastikan obat boleh dibuka.");
	if (isFinite(exact) && exact < step) warn.push(`Total hanya ${fmtN(exact, 2)} tablet — terlalu kecil untuk dibagi rata. Pakai kekuatan lebih kecil atau sirup.`);
	return { d, reg, regs, per, auto, info, warn, str, kap, wt, exact, take, real, dev };
}

/** Saran jumlah bungkus (kelipatan frekuensi) agar pembulatan tablet ≤ 5% untuk semua bahan. */
function suggestN(items: PItem[], pt: Patient, F: number, days: number, list: Drug[], step: number): number | null {
	const order = [days, days + 1, days + 2, days + 3, days + 4, days - 1, days - 2].filter((d) => d >= 1);
	for (const dd of order) {
		const n = F * dd;
		let worst = 0;
		for (const it of items) { const r = itemRes(it, pt, F, n, list, step); if (isFinite(r.dev)) worst = Math.max(worst, Math.abs(r.dev)); }
		if (worst <= 0.05) return n;
	}
	return null;
}

/** Kartu pasien ringkas dengan tombol −/+ BB, dipakai bersama tab Satu obat & Darurat anak (med.pt). */
function patientBar(hub: HubView, el: HTMLElement, onChange: () => void) {
	const pt = med(hub.plugin).pt;
	const sv = () => hub.plugin.requestSave();
	const c = el.createDiv("mp-pu-card mp-dz3-pt");
	const hd = c.createDiv("mp-pu-step"); hd.createSpan({ cls: "mp-pu-n", text: "1" }); hd.createSpan({ text: "Pasien" });
	const ty = c.createDiv("mp-pu-seg");
	for (const [v, l] of [["anak", "🧒 Anak"], ["dewasa", "🧑 Dewasa"]] as const) {
		const b = ty.createEl("button", { cls: "mp-pu-segb" + (pt.type === v ? " is-on" : ""), text: l });
		b.onclick = () => { if (pt.type === v) return; pt.type = v; if (v === "dewasa") { if (pt.ageY < 18) pt.ageY = 30; if (pt.w < 30) pt.w = 60; pt.wAuto = false; } else { if (pt.ageY >= 18) { pt.ageY = 4; pt.ageM = 0; } pt.wAuto = true; const w = apls(ageMonths(pt)); if (isFinite(w)) pt.w = Math.round(w * 10) / 10; } sv(); hub.renderPage(); };
	}
	const r = c.createDiv("mp-pu-ptrow");
	// BB dengan stepper
	const wb = r.createDiv("mp-pu-bb");
	wb.createDiv({ cls: "mp-pu-lab", text: "Berat badan" });
	const st = wb.createDiv("mp-pu-stepper");
	const minus = st.createEl("button", { text: "−", attr: { "aria-label": "Kurangi berat" } });
	const wIn = st.createEl("input", { cls: "mp-pu-big", attr: { inputmode: "decimal" } });
	st.createSpan({ cls: "mp-pu-u", text: "kg" });
	const plus = st.createEl("button", { text: "+", attr: { "aria-label": "Tambah berat" } });
	const showW = () => { wIn.value = isiN(pt.w, 1); };
	showW();
	const stepW = (d: number) => { const inc = pt.w < 10 ? 0.1 : pt.w < 30 ? 0.5 : 1; pt.w = Math.max(0.5, Math.round((pt.w + d * inc) * 10) / 10); pt.wAuto = false; showW(); sv(); hint(); onChange(); };
	minus.onclick = () => stepW(-1); plus.onclick = () => stepW(1);
	wIn.oninput = () => { const v = parseFloat(wIn.value.replace(",", ".")); if (isFinite(v) && v > 0) { pt.w = v; pt.wAuto = false; sv(); hint(); onChange(); } };
	const auto = () => { if (pt.type !== "anak" || !pt.wAuto) return; const w = apls(ageMonths(pt)); if (isFinite(w)) { pt.w = Math.round(w * 10) / 10; showW(); } };
	const ab = r.createDiv("mp-pu-age");
	num(ab, "Usia", pt.ageY, (v) => { pt.ageY = isFinite(v) ? v : 0; auto(); sv(); hint(); onChange(); }, { unit: "tahun", w: "110px" });
	if (pt.type === "anak") num(ab, "", pt.ageM, (v) => { pt.ageM = isFinite(v) ? v : 0; auto(); sv(); hint(); onChange(); }, { unit: "bulan", w: "100px" });
	const h = c.createDiv("mp-pu-hint");
	const hint = () => { h.empty(); if (pt.type !== "anak") return; if (pt.wAuto) h.setText(`⚖️ ${fmtN(pt.w, 1)} kg = perkiraan dari usia ${ageText(ageMonths(pt))}. Ketik BB hasil timbang bila ada.`); else { h.setText(`Usia ${ageText(ageMonths(pt))} · BB ditimbang. `); const a = h.createEl("a", { text: "Pakai perkiraan dari usia", href: "#" }); a.onclick = (e) => { e.preventDefault(); pt.wAuto = true; auto(); sv(); hint(); onChange(); }; } };
	hint();
}

/** Paket puyer yang sering dipakai — hanya titik awal, sesuaikan indikasi. */
const PACKS: { name: string; emoji: string; ids: string[]; note: string }[] = [
	{ name: "Demam / nyeri", emoji: "🌡️", ids: ["paracetamol"], note: "parasetamol tunggal" },
	{ name: "Common cold", emoji: "🤧", ids: ["paracetamol", "ctm"], note: "parasetamol + CTM" },
	{ name: "Batuk pilek berdahak", emoji: "😷", ids: ["paracetamol", "ctm", "ambroksol"], note: "+ ambroksol" },
	{ name: "Alergi / urtikaria", emoji: "🌿", ids: ["ctm"], note: "antihistamin" },
	{ name: "Mengi ringan (oral)", emoji: "🫁", ids: ["salbutamol"], note: "inhalasi tetap pilihan utama" },
];
const SHADE = ["#0d9488", "#7c3aed", "#ea580c", "#0284c7", "#db2777", "#65a30d", "#ca8a04", "#4f46e5"];
/** Gambar tablet: ● utuh, ◐ setengah, ◔ seperempat. */
function pills(el: HTMLElement, take: number) {
	el.empty();
	if (!isFinite(take) || take <= 0) return;
	const whole = Math.floor(take + 1e-9), rest = take - whole;
	if (whole > 12) { el.createSpan({ cls: "mp-pu-pill", text: "●" }); el.createSpan({ cls: "mp-pu-pillx", text: `× ${frac2(take)}` }); return; }
	for (let i = 0; i < whole; i++) el.createSpan({ cls: "mp-pu-pill", text: "●" });
	if (rest > 0.6) el.createSpan({ cls: "mp-pu-pill", text: "◕" }); else if (rest > 0.4) el.createSpan({ cls: "mp-pu-pill", text: "◐" }); else if (rest > 0.1) el.createSpan({ cls: "mp-pu-pill", text: "◔" });
}

function renderPuyer(hub: HubView, el: HTMLElement) {
	const s = ps(hub);
	for (const it of s.items) { if (typeof it.man !== "number") it.man = NaN; if (typeof it.wt !== "number") it.wt = 0; if (typeof it.str !== "number") it.str = 0; }
	const pt = med(hub.plugin).pt;
	const list = allDrugs(hub.plugin);
	const sv = () => hub.plugin.requestSave();
	el.addClass("mp-pu");
	patientBar(hub, el, () => upd());

	// ---- 2. aturan pakai
	const c1 = el.createDiv("mp-pu-card");
	const h1 = c1.createDiv("mp-pu-step"); h1.createSpan({ cls: "mp-pu-n", text: "2" }); h1.createSpan({ text: "Aturan pakai" });
	const chips = (parent: HTMLElement, label: string, opts: [string, string][], cur: string, on: (v: string) => void) => {
		const f = parent.createDiv("mp-pu-f"); f.createDiv({ cls: "mp-pu-lab", text: label });
		const w = f.createDiv("mp-pu-seg");
		for (const [v, l] of opts) { const b = w.createEl("button", { cls: "mp-pu-segb" + (v === cur ? " is-on" : ""), text: l }); b.onclick = () => { w.querySelectorAll(".is-on").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); on(v); }; }
		return f;
	};
	const g1 = c1.createDiv("mp-pu-grid");
	chips(g1, "Berapa kali sehari", [["2", "2×"], ["3", "3×"], ["4", "4×"]], String(s.freq), (v) => { s.freq = +v; sv(); upd(); });
	const df = g1.createDiv("mp-pu-f"); df.createDiv({ cls: "mp-pu-lab", text: "Lama" });
	const ds = df.createDiv("mp-pu-stepper is-sm");
	const dm = ds.createEl("button", { text: "−" }); const dv = ds.createEl("input", { cls: "mp-pu-big", attr: { inputmode: "numeric" } }); ds.createSpan({ cls: "mp-pu-u", text: "hari" }); const dp = ds.createEl("button", { text: "+" });
	dv.value = String(s.days);
	const setD = (d: number) => { s.days = Math.max(1, Math.min(30, Math.round(d || 1))); dv.value = String(s.days); sv(); upd(); };
	dm.onclick = () => setD(s.days - 1); dp.onclick = () => setD(s.days + 1); dv.oninput = () => { const v = parseInt(dv.value); if (v > 0) setD(v); };
	chips(g1, "Waktu minum", WHEN.map(([a, b]) => [a, b] as [string, string]), s.when, (v) => { s.when = v; sv(); upd(); });
	chips(g1, "Berat 1 bungkus", [["200", "200 mg"], ["300", "300 mg"], ["500", "500 mg"]], String(s.target), (v) => { s.target = +v; sv(); upd(); });
	chips(g1, "Pembulatan tablet", [["0.5", "½ tablet"], ["0.25", "¼ tablet"]], String(s.step), (v) => { s.step = +v; sv(); upd(); });

	// ---- 3. isi puyer
	const c2 = el.createDiv("mp-pu-card");
	const h2 = c2.createDiv("mp-pu-step"); h2.createSpan({ cls: "mp-pu-n", text: "3" }); h2.createSpan({ text: "Isi puyer" }); h2.createSpan({ cls: "mp-pu-stepsub", text: "dosis otomatis dari database sesuai BB & usia — semua bisa diubah" });
	if (s.items.length) { const clr = h2.createEl("button", { cls: "mp-pu-clr", text: "Kosongkan" }); clr.onclick = () => { s.items = []; sv(); hub.renderPage(); }; }
	const add = (d: Drug, quiet = false) => {
		if (s.items.some((x) => x.drug === d.id)) { if (!quiet) new Notice(`${d.name} sudah ada di puyer`); return; }
		const tp = tabPreps(d);
		const n = s.freq * s.days;
		let best = 0;
		if (tp.length > 1) {
			let bd = Infinity;
			tp.forEach((_, i) => { const r = itemRes({ id: "", drug: d.id, name: d.name, reg: 0, lvl: 0.5, man: NaN, prep: i, str: 0, wt: 0 }, pt, s.freq, n, list, s.step); const sc = isFinite(r.dev) ? Math.abs(r.dev) + (r.exact < 1 ? 0.2 : 0) : 9; if (sc < bd - 0.01) { bd = sc; best = i; } });
		}
		s.items.push({ id: uid(), drug: d.id, name: d.name, reg: 0, lvl: d.tags.includes("steroid") ? 0 : 0.5, man: NaN, prep: tp.length ? best : -1, str: 0, wt: 0 });
	};
	if (!s.items.length) {
		const pk = c2.createDiv("mp-pu-packs");
		for (const p of PACKS) {
			const ds2 = p.ids.map((id) => list.find((x) => x.id === id)).filter((x): x is Drug => !!x);
			if (!ds2.length) continue;
			const b = pk.createEl("button", { cls: "mp-pu-pack" });
			b.createSpan({ cls: "mp-pu-pack-e", text: p.emoji });
			const t = b.createSpan("mp-pu-pack-t"); t.createSpan({ cls: "mp-pu-pack-n", text: p.name }); t.createSpan({ cls: "mp-pu-pack-d", text: p.note });
			b.onclick = () => { for (const d of ds2) add(d, true); sv(); hub.renderPage(); };
		}
	}
	const q = c2.createDiv("mp-pu-quick");
	for (const id of QUICK) {
		const d = list.find((x) => x.id === id); if (!d || s.items.some((x) => x.drug === id)) continue;
		const b = q.createEl("button", { cls: "mp-pu-qchip", text: "+ " + d.name.replace(/\s*\(.*\)$/, "") });
		b.onclick = () => { add(d); sv(); hub.renderPage(); };
	}
	drugPicker(c2, hub.plugin, (d) => { add(d); sv(); hub.renderPage(); }, "Cari obat lain untuk ditambahkan ke puyer…");

	const itemsBox = c2.createDiv("mp-pu-items");
	const n0 = () => s.freq * s.days;
	const cards: { it: PItem; out: HTMLElement; pill: HTMLElement; big: HTMLElement; sub: HTMLElement; lvlL?: HTMLElement }[] = [];
	s.items.forEach((it, idx) => {
		const box = itemsBox.createDiv("mp-pu-item");
		box.style.setProperty("--ic", SHADE[idx % SHADE.length]);
		const d = it.drug ? list.find((x) => x.id === it.drug) : null;
		const head = box.createDiv("mp-pu-item-h");
		head.createSpan({ cls: "mp-pu-idx", text: String(idx + 1) });
		if (d) head.createDiv({ cls: "mp-pu-item-n", text: d.name });
		else text(head, "", it.name, (v) => { it.name = v; sv(); upd(); }, { w: "200px", ph: "Nama bahan, mis. Racikan X" });
		const x = head.createEl("button", { cls: "mp-pu-x", text: "✕", attr: { "aria-label": "Hapus bahan" } });
		x.onclick = () => { s.items = s.items.filter((y) => y.id !== it.id); sv(); hub.renderPage(); };
		// hasil besar di kartu
		const hero = box.createDiv("mp-pu-ihero");
		const big = hero.createDiv("mp-pu-ibig");
		const pill = hero.createDiv("mp-pu-pills");
		const sub = box.createDiv("mp-pu-isub");
		// kontrol
		const regs = d ? oralRegs(d, pt.type) : [];
		const ctl = box.createDiv("mp-pu-ctl");
		if (regs.length > 1) {
			const f = ctl.createDiv("mp-pu-f mp-pu-wide"); f.createDiv({ cls: "mp-pu-lab", text: "Indikasi / regimen" });
			const w = f.createDiv("mp-pu-seg is-wrap");
			regs.forEach((g, i) => { const b = w.createEl("button", { cls: "mp-pu-segb" + (i === Math.min(it.reg, regs.length - 1) ? " is-on" : ""), text: g.label }); b.onclick = () => { it.reg = i; it.man = NaN; sv(); hub.renderPage(); }; });
		}
		const rg = regs[Math.min(it.reg, regs.length - 1)];
		let lvlL: HTMLElement | undefined;
		if (rg && rg.dose && rg.dose[1] > rg.dose[0] && (rg.kind === "kg" || rg.kind === "kgday" || rg.kind === "fixed")) {
			const f = ctl.createDiv("mp-pu-f mp-pu-wide"); const lb = f.createDiv({ cls: "mp-pu-lab" }); lb.createSpan({ text: "Tingkat dosis " }); lvlL = lb.createSpan({ cls: "mp-pu-lvl" });
			const u = rg.kind === "fixed" ? "mg" : rg.kind === "kgday" ? "mg/kg/hari" : "mg/kg";
			const lv = f.createDiv("mp-pu-lvls");
			const lvB: [number, HTMLButtonElement][] = [];
			const sl = f.createEl("input", { cls: "mp-pu-range", attr: { type: "range", min: "0", max: "1", step: "0.05", "aria-label": "Atur halus tingkat dosis" } });
			const mark = () => { for (const [v, b] of lvB) b.toggleClass("is-on", Math.abs(it.lvl - v) < 0.17); sl.style.setProperty("--p", `${it.lvl * 100}%`); };
			for (const [v, l] of [[0, "Rendah"], [0.5, "Tengah"], [1, "Tinggi"]] as const) {
				const b = lv.createEl("button", { cls: "mp-pu-lvb" });
				b.createSpan({ cls: "mp-pu-lvb-l", text: l });
				b.createSpan({ cls: "mp-pu-lvb-v", text: `${fmtN(rg.dose[0] + (rg.dose[1] - rg.dose[0]) * v, 2)} ${u}` });
				b.onclick = (e) => { e.preventDefault(); it.lvl = v; it.man = NaN; sl.value = String(v); mark(); sv(); upd(); };
				lvB.push([v, b]);
			}
			sl.value = String(it.lvl);
			sl.oninput = () => { it.lvl = parseFloat(sl.value); it.man = NaN; mark(); upd(); };
			sl.onchange = () => sv();
			mark();
		}
		const tp = d ? tabPreps(d) : [];
		if (tp.length) {
			const f = ctl.createDiv("mp-pu-f"); f.createDiv({ cls: "mp-pu-lab", text: "Tablet tersedia" });
			const w = f.createDiv("mp-pu-seg is-wrap");
			const opts: [number, string][] = [...tp.map((p, i) => [i, p.label.replace(/^Tablet\s*/, "").replace(/^Kapsul\s*/, "kap ")] as [number, string]), [-1, "lain…"]];
			for (const [v, l] of opts) { const b = w.createEl("button", { cls: "mp-pu-segb" + (v === (it.prep < 0 ? -1 : Math.min(it.prep, tp.length - 1)) ? " is-on" : ""), text: l }); b.onclick = () => { it.prep = v; it.wt = 0; sv(); hub.renderPage(); }; }
		}
		const more = ctl.createEl("details", { cls: "mp-pu-more" });
		more.createEl("summary", { text: "Ubah manual (dosis, kekuatan, berat tablet)" });
		if (!d) more.open = true;
		const mr = more.createDiv("mp-pu-mrow");
		if (!tp.length || it.prep < 0) num(mr, "Kekuatan tablet", it.str, (v) => { it.str = v; sv(); upd(); }, { unit: "mg", w: "130px" });
		num(mr, "Dosis per bungkus", it.man, (v) => { it.man = v; sv(); upd(); }, { unit: "mg", w: "150px", ph: d ? "otomatis" : "isi mg", hint: d ? "Kosongkan = otomatis" : "" });
		num(mr, "Berat 1 tablet", it.wt > 0 ? it.wt : NaN, (v) => { it.wt = v; sv(); upd(); }, { unit: "mg", w: "130px", ph: "perkiraan", hint: "Isi bila ditimbang" });
		if (rg) more.createDiv({ cls: "mp-pu-reg", text: `Regimen database: ${regText(rg)}` });
		cards.push({ it, out: box.createDiv("mp-pu-iout"), pill, big, sub, lvlL });
	});

	// ---- 4. hasil + bilah ringkas menempel
	const res = el.createDiv("mp-pu-res");
	const dock = el.createDiv("mp-pu-dock");
	const upd = () => {
		const n = n0();
		res.empty(); dock.empty();
		const rs = s.items.map((it) => ({ it, r: itemRes(it, pt, s.freq, n, list, s.step) }));
		let nWarn = 0;
		for (const { it, r } of rs) {
			const cd = cards.find((x) => x.it.id === it.id); if (!cd) continue;
			const o = cd.out; o.empty(); cd.big.empty(); cd.sub.empty();
			if (cd.lvlL) { const rg2 = r.reg; cd.lvlL.setText(rg2?.dose ? `· ${fmtN(rg2.dose[0] + (rg2.dose[1] - rg2.dose[0]) * it.lvl, 2)} ${rg2.kind === "fixed" ? "mg" : rg2.kind === "kgday" ? "mg/kg/hari" : "mg/kg"}` : ""); }
			if (!isFinite(r.per)) { cd.big.createDiv({ cls: "mp-pu-miss", text: "Isi dosis per bungkus (mg) di “Ubah manual”." }); pills(cd.pill, NaN); continue; }
			const b1 = cd.big.createDiv("mp-pu-kpi is-main"); b1.createDiv({ cls: "mp-pu-kv", text: `${fmtN(r.per, r.per >= 10 ? 1 : 2)} mg` }); b1.createDiv({ cls: "mp-pu-kl", text: r.auto ? "per bungkus · otomatis" : "per bungkus · manual" });
			if (isFinite(r.take)) { const b2 = cd.big.createDiv("mp-pu-kpi"); b2.createDiv({ cls: "mp-pu-kv", text: `${frac2(r.take)} tab` }); b2.createDiv({ cls: "mp-pu-kl", text: `${fmtN(r.str, 2)} mg untuk ${n} bks` }); }
			pills(cd.pill, r.take);
			const bits = [pt.w > 0 ? `${fmtN(r.per / pt.w, 2)} mg/kg/kali` : "", `${fmtN(r.per * s.freq, 1)} mg/hari`, isFinite(r.real) ? `nyata ${fmtN(r.real, 2)} mg/bks` : ""].filter(Boolean);
			cd.sub.setText(bits.join(" · "));
			cd.sub.toggleClass("is-dev", isFinite(r.dev) && Math.abs(r.dev) > 0.1);
			for (const x of r.info) o.createDiv({ cls: "mp-pu-info", text: "• " + x });
			for (const x of r.warn) { o.createDiv({ cls: "mp-pu-warn", text: "⚠ " + x }); nWarn++; }
			if (isFinite(r.dev) && Math.abs(r.dev) > 0.1) { o.createDiv({ cls: "mp-pu-warn", text: `⚠ Pembulatan ke ${frac2(r.take)} tablet menggeser dosis ${fmtN(r.dev * 100, 0)}% — pakai saran jumlah bungkus atau kekuatan lain.` }); nWarn++; }
		}
		const ok = rs.filter(({ r }) => isFinite(r.take));
		if (!s.items.length) { res.createDiv({ cls: "mp-pu-empty", text: "Belum ada obat. Pilih paket cepat, tombol “+ obat”, atau cari obat di atas." }); return; }
		if (!ok.length) return;
		const powder = ok.reduce((a, { r }) => a + r.take * r.wt, 0);
		const sl = Math.max(0, n * s.target - powder);
		const per = (powder + sl) / n;
		const h4 = res.createDiv("mp-pu-step is-out"); h4.createSpan({ cls: "mp-pu-n", text: "4" }); h4.createSpan({ text: "Hasil racikan" });
		const kp = res.createDiv("mp-pu-kpis");
		const k = (v: string, l: string, sub: string, cls = "") => { const d = kp.createDiv("mp-pu-tile " + cls); d.createDiv({ cls: "mp-pu-tv", text: v }); d.createDiv({ cls: "mp-pu-tl", text: l }); d.createDiv({ cls: "mp-pu-ts", text: sub }); };
		k(`${n}`, "bungkus", `${s.freq}× sehari × ${s.days} hari`, "is-main");
		k(`${fmtN(sl, 0)} mg`, "Saccharum lactis", sl > 0 ? `± ${fmtN(sl / n, 0)} mg/bungkus` : "serbuk obat sudah cukup berat");
		k(`${fmtN(per, 0)} mg`, "berat/bungkus", "perkiraan");
		// 4.6: alur meracik bergambar (tablet → lumpang → bungkus)
		try { puyerStage(res, { items: ok.map(({ it, r }) => ({ name: it.name || "Obat", take: r.take, per: r.per })), n, sl, per, freq: s.freq, days: s.days }); } catch (e) { console.error(e); }
		const worst = Math.max(0, ...ok.map(({ r }) => Math.abs(r.dev)));
		if (worst > 0.05) {
			const sg = suggestN(s.items, pt, s.freq, s.days, list, s.step);
			if (sg && sg !== n) { const a = alertBox(res, "amber", "Saran supaya tablet terbagi pas", `Pakai ${sg} bungkus (${sg / s.freq} hari) — semua bahan bergeser ≤ 5%.`); btn(a, `Pakai ${sg} bungkus`, "wand-2", () => { s.days = sg / s.freq; sv(); hub.renderPage(); }, "soft"); }
		}
		// tabel bahan sebagai baris visual
		const tb = res.createDiv("mp-pu-table");
		for (const { it, r } of ok) {
			const row = tb.createDiv("mp-pu-tr");
			row.createDiv({ cls: "mp-pu-tn", text: r.d?.name ?? (it.name || "—") });
			row.createDiv({ cls: "mp-pu-tg", text: `${frac2(r.take)} × ${fmtN(r.str, 2)} mg` });
			row.createDiv({ cls: "mp-pu-tg is-mute", text: `${fmtN(r.real, 2)} mg/bks` });
		}
		const ds2 = ok.map(({ r }) => r.d).filter((x): x is Drug => !!x);
		if (ds2.length > 1) {
			const ix = checkIx(ds2);
			const bad = ix.hits.filter((h) => h.rule.sev === "kontra" || h.rule.sev === "mayor");
			const items = [...ix.dupes.map((x) => `Duplikasi ${x.label}: ${x.drugs.map((d) => d.name).join(" + ")}`), ...bad.map((h) => `${h.a.name} + ${h.b.name}: ${h.rule.eff}`)];
			if (items.length) { alertBox(res, "red", "Periksa kombinasi", items); nWarn += items.length; }
		}
		// resep (tab dtd / total)
		const w = WHEN.find((x) => x[0] === s.when)!;
		const nm = (it: PItem, r: IRes) => r.d?.name.replace(/\s*\(.*\)$/, "") ?? (it.name || "Bahan");
		const dtd = `R/ ${ok.map(({ it, r }) => `${nm(it, r)} ${fmtN(r.real, r.real >= 10 ? 0 : 2)} mg`).join("\n    ")}\n    SL q.s.\n    m.f. pulv. dtd No. ${roman(n)}\n    S ${s.freq} dd pulv I ${w[2]}`;
		const tot = `R/ ${ok.map(({ it, r }) => `${nm(it, r)} tab ${fmtN(r.str, 2)} mg   ${frac2(r.take)} tab`).join("\n    ")}\n    SL ${sl > 0 ? fmtN(sl, 0) + " mg" : "q.s."}\n    m.f. pulv. No. ${roman(n)}\n    S ${s.freq} dd pulv I ${w[2]}`;
		const rx = res.createDiv("mp-pu-rx");
		const rt = rx.createDiv("mp-pu-seg");
		const pre = rx.createEl("pre", { cls: "mp-pu-pre" });
		let mode: "dtd" | "tot" = "dtd";
		const showRx = () => pre.setText(mode === "dtd" ? dtd : tot);
		for (const [v, l] of [["dtd", "Format dtd (dosis/bungkus)"], ["tot", "Jumlah tablet total"]] as const) { const b = rt.createEl("button", { cls: "mp-pu-segb" + (v === mode ? " is-on" : ""), text: l }); b.onclick = () => { mode = v; rt.querySelectorAll(".is-on").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); showRx(); }; }
		showRx();
		const et = `Puyer — ${s.freq}× sehari 1 bungkus ${w[1]}, selama ${s.days} hari (${n} bungkus). Isi: ${ok.map(({ it, r }) => nm(it, r)).join(", ")}.`;
		// 4.6: etiket bergambar & interaktif (ketuk jam minum untuk menandai)
		etiketCard(rx, { kind: "dalam", title: `Puyer · ${ok.map(({ it }) => it.name).slice(0, 3).join(" + ")}${ok.length > 3 ? " …" : ""}`, art: packetArt(1), dose: "1 bungkus", freq: s.freq, when: w[1], days: s.days, total: `${n} bungkus`, patient: (pt as { name?: string } | undefined)?.name, notes: ["Larutkan isi 1 bungkus dengan sedikit air/ASI, minum segera.", "Simpan di tempat kering; jauhkan dari jangkauan anak."], big: !!s.big });
		const ra = rx.createDiv("mp-pu-acts");
		btn(ra, "Salin resep", "copy", () => copyText(mode === "dtd" ? dtd : tot, "Resep puyer disalin"), "primary");
		btn(ra, "Salin etiket", "tag", () => copyText(et), "soft");
		btn(ra, "Kirim ke CPPT", "clipboard-plus", () => cpptPrefill(hub, { p: `${mode === "dtd" ? dtd : tot}\n\n${et}` }), "soft");
		btn(ra, s.big ? "Tutup tampilan pasien" : "Tampilkan ke pasien", "maximize", () => { s.big = !s.big; sv(); upd(); }, "soft");
		
		// dock
		const dk = (v: string, l: string) => { const d = dock.createDiv("mp-pu-dk"); d.createSpan({ cls: "mp-pu-dkv", text: v }); d.createSpan({ cls: "mp-pu-dkl", text: l }); };
		dk(String(n), "bungkus"); dk(`${fmtN(sl / n, 0)}`, "mg SL/bks"); dk(`${ok.length}`, "obat");
		const wv = dock.createDiv("mp-pu-dk" + (nWarn ? " is-warn" : " is-ok")); wv.createSpan({ cls: "mp-pu-dkv", text: nWarn ? `⚠ ${nWarn}` : "✓" }); wv.createSpan({ cls: "mp-pu-dkl", text: nWarn ? "periksa" : "aman" });
		const go = dock.createEl("button", { cls: "mp-pu-dkgo", text: "Resep ↓" });
		go.onclick = () => rx.scrollIntoView({ behavior: "smooth", block: "start" });
	};
	upd();
	const tips = el.createEl("details", { cls: "mp-pu-tips" });
	tips.createEl("summary", { text: "🛡️ Prinsip puyer yang aman" });
	const ul = tips.createEl("ul");
	for (const t of ["Satu puyer sebaiknya berisi sesedikit mungkin obat; antibiotik lebih tepat sebagai sirup kering terpisah.", "Jangan menggerus tablet salut enterik, lepas lambat, atau sublingual (ditandai ⚠ otomatis) — cek daftar lengkap di tab “Jangan digerus”.", "Dosis anak dihitung dari BB — timbang anak, jangan hanya memakai perkiraan usia bila memungkinkan.", "Periksa ulang dosis maksimal, alergi, fungsi ginjal/hati sebelum menyerahkan resep.", "Berat tablet hanya ditaksir untuk menghitung SL (tidak memengaruhi dosis obat). Isi berat hasil timbang untuk SL yang tepat."]) ul.createEl("li", { text: t });
}
