/**
 * MedPro 2.1 — Kalkulator dosis fleksibel: dokter mengetik sendiri dosis (mg/kg/dosis, mg/kg/hari, atau mg/kali) dan
 * kekuatan sediaan yang benar-benar tersedia di RS/Puskesmas; sediaan fasilitas bisa disimpan. Ditambah kalkulator
 * puyer (pulveres) dengan vehiculum saccharum lactis, format resep racikan, dan (edukasi cara pakai obat kini di halaman Obat) dengan
 * tampilan besar untuk ditunjukkan ke pasien.
 * Rujukan: Farmakope Indonesia VI; Ilmu Resep (Syamsuni); Pedoman Pelayanan Kefarmasian di Puskesmas (Kemenkes 2019);
 * GINA 2024 (teknik inhaler); NHS & BNF patient information (tetes mata/telinga, supositoria, insulin pen).
 */
import { tdm } from "./f-g5";
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { alertBox, btn, card, fmtN, grid, note, num, pageHead, result, seg, select, store, table, tabs, text, uid } from "./kit";
import { copyText, drugPicker } from "./medis";

type Mode = "kgdose" | "kgday" | "fixed";
type Form = "tab" | "syr" | "drop" | "kap" | "inj";
interface FacPrep { id: string; name: string; form: Form; mg: number; ml: number }
interface PuyItem { id: string; name: string; dose: number; str: number; wt: number }
interface DS { tab: string; drug: string; name: string; w: number; mode: Mode; dose: number; freq: number; maxDose: number; days: number; form: Form; mg: number; ml: number; when: string; fac: FacPrep[]; pn: number; pTarget: number; pFreq: number; pItems: PuyItem[]; edu: string; big: boolean }
const ds = (hub: HubView) => store<DS>(hub, "dosis", () => ({ tab: "hitung", drug: "", name: "Parasetamol", w: 12, mode: "kgdose", dose: 15, freq: 3, maxDose: 1000, days: 3, form: "syr", mg: 120, ml: 5, when: "pc", fac: [], pn: 10, pTarget: 300, pFreq: 3, pItems: [{ id: "a", name: "Parasetamol", dose: 120, str: 500, wt: 600 }], edu: "waktu", big: false }));

const WHEN: [string, string, string][] = [["pc", "setelah makan", "p.c."], ["ac", "30–60 menit sebelum makan", "a.c."], ["dc", "bersama makan", "d.c."], ["hs", "malam sebelum tidur", "h.s."], ["prn", "bila perlu (bila demam/nyeri)", "p.r.n."], ["free", "kapan saja (dengan air putih)", ""]];
const FORMS: [Form, string][] = [["syr", "Sirup/suspensi"], ["drop", "Tetes (drops)"], ["tab", "Tablet"], ["kap", "Kapsul"], ["inj", "Injeksi"]];
const quarter = (x: number) => Math.round(x * 4) / 4;
const frac = (x: number) => { const w = Math.floor(x + 1e-9); const r = Math.round((x - w) * 4); const f = ["", "¼", "½", "¾"][r % 4] ?? ""; const ww = r === 4 ? w + 1 : w; return `${ww || !f ? ww : ""}${f && ww ? " " : ""}${f}`.trim() || "0"; };
const spoon = (ml: number) => Math.abs(ml - 5) < 0.05 ? "1 sendok takar (5 mL)" : Math.abs(ml - 2.5) < 0.05 ? "½ sendok takar (2,5 mL)" : Math.abs(ml - 10) < 0.05 ? "2 sendok takar (10 mL)" : Math.abs(ml - 7.5) < 0.05 ? "1½ sendok takar (7,5 mL)" : `${fmtN(ml, 1)} mL (pakai spuit/pipet takar)`;

export function renderDosis(hub: HubView, el: HTMLElement) {
	const s = ds(hub); el.addClass("mp-k");
	pageHead(el, { icon: "calculator", title: "Kalkulator dosis & puyer", sub: "Ketik sendiri dosis dan kekuatan sediaan yang ada di RS/Puskesmas Anda dan hitung puyer dengan saccharum lactis. Edukasi cara pakai & waktu minum ada di halaman Obat.", color: "#0d9488" });
	if (!["hitung", "puyer", "tdm"].includes(s.tab)) s.tab = "hitung";
	tabs(el, [{ id: "hitung", label: "Hitung dosis", icon: "calculator" }, { id: "puyer", label: "Puyer (racikan)", icon: "package" }, { id: "tdm", label: "TDM antibiotik", icon: "flask-conical" }], s.tab, (id) => { s.tab = id; s.big = false; hub.plugin.requestSave(); hub.renderPage(); });
	if (s.tab === "tdm") return tdm(hub, el);
	({ hitung, puyer } as Record<string, (h: HubView, e: HTMLElement, s: DS) => void>)[s.tab](hub, el, s);
}

// ------------------------------------------------------------------ hitung dosis
export function hitungManual(hub: HubView, el: HTMLElement) { el.addClass("mp-k"); hitung(hub, el, ds(hub)); }
function hitung(hub: HubView, el: HTMLElement, s: DS) {
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Obat & dosis", icon: "pill", sub: "Semua angka bisa diubah — tidak terkunci pada nilai bawaan" });
	drugPicker(c, hub.plugin, (d) => {
		s.drug = d.id; s.name = d.name;
		const reg = d.regs.find((r) => r.who === "anak" && (r.kind === "kg" || r.kind === "kgday")) ?? d.regs.find((r) => r.kind === "fixed");
		if (reg?.dose) { s.mode = reg.kind === "kg" ? "kgdose" : reg.kind === "kgday" ? "kgday" : "fixed"; s.dose = reg.dose[1] ?? reg.dose[0]; s.freq = reg.freq ?? s.freq; if (reg.max) s.maxDose = reg.max; }
		const p = d.preps.find((x) => x.form === "syr" || x.form === "drop") ?? d.preps.find((x) => x.form === "tab");
		if (p) { s.form = p.form as Form; if (p.mgMl) { s.mg = p.mgMl * 5; s.ml = 5; } else if (p.mg) { s.mg = p.mg; s.ml = 0; } }
		sv(); hub.renderPage();
	});
	const r1 = c.createDiv("mp-k-row mp-k-wrap");
	text(r1, "Nama obat", s.name, (v) => { s.name = v; sv(); }, { w: "200px" });
	num(r1, "Berat badan", s.w, (v) => { s.w = v; sv(); upd(); }, { unit: "kg", w: "110px" });
	const r2 = c.createDiv("mp-k-row mp-k-wrap");
	seg(r2, [["kgdose", "mg/kg/dosis"], ["kgday", "mg/kg/hari"], ["fixed", "mg/kali (tetap)"]], s.mode, (v) => { s.mode = v; sv(); hub.renderPage(); }, "Satuan dosis");
	num(r2, "Dosis", s.dose, (v) => { s.dose = v; sv(); upd(); }, { unit: s.mode === "kgdose" ? "mg/kg/dosis" : s.mode === "kgday" ? "mg/kg/hari" : "mg/kali", w: "150px" });
	num(r2, "Frekuensi", s.freq, (v) => { s.freq = v; sv(); upd(); }, { unit: "x/hari", w: "110px" });
	num(r2, "Dosis maks/kali", s.maxDose, (v) => { s.maxDose = v; sv(); upd(); }, { unit: "mg", w: "130px", hint: "Kosongkan = tanpa batas" });
	num(r2, "Lama", s.days, (v) => { s.days = v; sv(); upd(); }, { unit: "hari", w: "100px" });
	const sp = card(el, { title: "Sediaan yang tersedia di fasilitas", icon: "warehouse" });
	const r3 = sp.createDiv("mp-k-row mp-k-wrap");
	select(r3, "Bentuk", FORMS, s.form, (v) => { s.form = v; if ((v === "tab" || v === "kap") && s.ml) s.ml = 0; if ((v === "syr" || v === "drop" || v === "inj") && !s.ml) s.ml = v === "drop" ? 1 : 5; sv(); hub.renderPage(); });
	num(r3, "Kekuatan", s.mg, (v) => { s.mg = v; sv(); upd(); }, { unit: "mg", w: "120px" });
	if (s.form === "syr" || s.form === "drop" || s.form === "inj") num(r3, "per", s.ml, (v) => { s.ml = v; sv(); upd(); }, { unit: "mL", w: "100px" });
	select(r3, "Waktu minum", WHEN.map(([a, b]) => [a, b] as [string, string]), s.when, (v) => { s.when = v; sv(); upd(); });
	const fr = sp.createDiv("mp-k-chips");
	for (const f of s.fac) { const b = fr.createEl("button", { cls: "mp-k-chip", text: f.name }); b.onclick = () => { s.form = f.form; s.mg = f.mg; s.ml = f.ml; sv(); hub.renderPage(); }; b.oncontextmenu = (e) => { e.preventDefault(); s.fac = s.fac.filter((x) => x.id !== f.id); sv(); hub.renderPage(); }; }
	btn(fr, "Simpan sediaan ini", "bookmark-plus", () => { const name = `${s.name || "Obat"} ${FORMS.find((x) => x[0] === s.form)?.[1].split("/")[0].toLowerCase()} ${fmtN(s.mg, 1)} mg${s.ml ? "/" + fmtN(s.ml, 1) + " mL" : ""}`; s.fac.push({ id: uid(), name, form: s.form, mg: s.mg, ml: s.ml }); sv(); hub.renderPage(); new Notice("Sediaan disimpan untuk fasilitas Anda (klik kanan chip untuk menghapus)"); }, "ghost");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		let per = s.mode === "kgdose" ? s.dose * s.w : s.mode === "kgday" ? (s.dose * s.w) / Math.max(1, s.freq) : s.dose;
		const capped = s.maxDose > 0 && per > s.maxDose; if (capped) per = s.maxDose;
		const day = per * s.freq;
		const liquid = s.form === "syr" || s.form === "drop" || s.form === "inj";
		const amt = liquid ? (s.mg > 0 ? (per * s.ml) / s.mg : NaN) : s.mg > 0 ? per / s.mg : NaN;
		const amtR = liquid ? Math.round(amt * 10) / 10 : quarter(amt);
		const realPer = liquid ? (amtR * s.mg) / s.ml : amtR * s.mg;
		const g = grid(out, 200);
		result(g, { label: "Dosis per kali", value: fmtN(per, 1), unit: "mg", sub: capped ? `Dibatasi dosis maksimal ${fmtN(s.maxDose, 0)} mg` : `${fmtN(day, 0)} mg/hari`, tone: capped ? "amber" : "blue" });
		result(g, { label: "Diberikan", value: liquid ? fmtN(amtR, 1) : frac(amtR), unit: liquid ? "mL" : s.form === "kap" ? "kapsul" : "tablet", sub: liquid ? (s.form === "drop" ? `${fmtN(amtR, 1)} mL dengan pipet` : spoon(amtR)) : `= ${fmtN(realPer, 1)} mg (dibulatkan ke ¼ tablet)`, tone: "green", big: true });
		const total = amtR * s.freq * s.days;
		result(g, { label: `Jumlah untuk ${fmtN(s.days, 0)} hari`, value: liquid ? fmtN(total, 0) : fmtN(Math.ceil(total), 0), unit: liquid ? "mL" : s.form === "kap" ? "kapsul" : "tablet", sub: liquid && s.form === "syr" ? `≈ ${Math.ceil(total / 60)} botol 60 mL` : "" });
		if (!liquid && Math.abs(amt - amtR) / (amt || 1) > 0.15) alertBox(out, "amber", "Pembulatan tablet > 15%", `Dosis tepat ${fmtN(amt, 2)} tablet. Pertimbangkan sediaan sirup atau puyer agar dosis lebih akurat.`);
		if (s.form === "kap" && amtR % 1) alertBox(out, "red", "Kapsul tidak dapat dibagi", "Gunakan kekuatan lain, sirup, atau buka kapsul untuk puyer bila stabil.");
		const w = WHEN.find((x) => x[0] === s.when)!;
		const sig = `S ${fmtN(s.freq, 0)} dd ${liquid ? (s.form === "drop" ? `gtt ${fmtN(amtR, 1)} mL` : `${fmtN(amtR, 1)} mL`) : `tab ${frac(amtR)}`} ${w[2]}`.trim();
		const rx = `R/ ${s.name} ${FORMS.find((x) => x[0] === s.form)?.[1].split("/")[0].toLowerCase()} ${fmtN(s.mg, 1)} mg${s.ml ? "/" + fmtN(s.ml, 1) + " mL" : ""}  No. ${liquid ? `${Math.ceil(total / 60)} fl` : Math.ceil(total)}\n    ${sig}`;
		const rr = out.createDiv("mp-k-row");
		out.createEl("pre", { cls: "mp-rx-pre", text: rx });
		btn(rr, "Salin resep", "copy", () => copyText(rx), "soft");
		btn(rr, "Tampilkan ke pasien", "maximize", () => { s.big = !s.big; sv(); upd(); }, "primary");
		if (s.big) patientCard(out, s.name, liquid ? (s.form === "drop" ? `${fmtN(amtR, 1)} mL dengan pipet` : spoon(amtR)) : `${frac(amtR)} ${s.form === "kap" ? "kapsul" : "tablet"}`, s.freq, w[1], s.days);
	};
	upd();
	note(el, "Hasil adalah perhitungan dari angka yang Anda masukkan. Periksa kembali dosis lazim, dosis maksimal, fungsi ginjal/hati, dan usia pasien.", "amber");
}
export function patientCard(el: HTMLElement, name: string, how: string, freq: number, when: string, days: number) {
	const p = el.createDiv("mp-pt-card");
	p.createDiv({ cls: "mp-pt-name", text: name });
	p.createDiv({ cls: "mp-pt-how", text: how });
	const sch = p.createDiv("mp-pt-sch");
	const slots = freq >= 4 ? ["🌅 Pagi", "☀️ Siang", "🌇 Sore", "🌙 Malam"] : freq === 3 ? ["🌅 Pagi", "☀️ Siang", "🌙 Malam"] : freq === 2 ? ["🌅 Pagi", "🌙 Malam"] : ["🌅 Pagi"];
	for (const x of slots) sch.createDiv({ cls: "mp-pt-slot", text: x });
	p.createDiv({ cls: "mp-pt-when", text: `${freq}× sehari · ${when}` });
	p.createDiv({ cls: "mp-pt-days", text: `Selama ${days} hari` });
}

// ------------------------------------------------------------------ puyer
function puyer(hub: HubView, el: HTMLElement, s: DS) {
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Racikan puyer (pulveres)", icon: "package", sub: "Isi dosis per bungkus dan tablet yang tersedia — jumlah tablet & SL dihitung otomatis" });
	const r = c.createDiv("mp-k-row mp-k-wrap");
	num(r, "Jumlah bungkus", s.pn, (v) => { s.pn = v; sv(); upd(); }, { unit: "bungkus", w: "140px" });
	num(r, "Berat per bungkus", s.pTarget, (v) => { s.pTarget = v; sv(); upd(); }, { unit: "mg", w: "140px", hint: "Lazim 200–500 mg" });
	num(r, "Aturan pakai", s.pFreq, (v) => { s.pFreq = v; sv(); upd(); }, { unit: "x/hari", w: "120px" });
	const list = c.createDiv("mp-puy-list");
	for (const it of s.pItems) {
		const row = list.createDiv("mp-k-row mp-k-wrap mp-puy-row");
		text(row, "Bahan", it.name, (v) => { it.name = v; sv(); upd(); }, { w: "170px" });
		num(row, "Dosis/bungkus", it.dose, (v) => { it.dose = v; sv(); upd(); }, { unit: "mg", w: "130px" });
		num(row, "Kekuatan tablet", it.str, (v) => { it.str = v; sv(); upd(); }, { unit: "mg", w: "130px" });
		num(row, "Berat 1 tablet", it.wt, (v) => { it.wt = v; sv(); upd(); }, { unit: "mg", w: "130px", hint: "Timbang; ≈ 1,2× kekuatan bila tidak tahu" });
		btn(row, "", "trash-2", () => { s.pItems = s.pItems.filter((x) => x.id !== it.id); sv(); hub.renderPage(); }, "ghost");
	}
	btn(c, "Tambah bahan", "plus", () => { s.pItems.push({ id: uid(), name: "", dose: 0, str: 0, wt: 0 }); sv(); hub.renderPage(); }, "soft");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const rows: (string | number)[][] = []; let powder = 0; const warns: string[] = [];
		const items = s.pItems.filter((x) => x.dose > 0 && x.str > 0);
		for (const it of items) {
			const exact = (s.pn * it.dose) / it.str;
			const half = Math.ceil(exact * 2 - 1e-9) / 2;
			const real = (half * it.str) / s.pn;
			const wt = it.wt > 0 ? it.wt : it.str * 1.2;
			powder += half * wt;
			if (Math.abs(real - it.dose) / it.dose > 0.05) warns.push(`${it.name}: ${fmtN(exact, 2)} tablet dibulatkan ke ${frac(half)} → ${fmtN(real, 1)} mg/bungkus (selisih ${fmtN(((real - it.dose) / it.dose) * 100, 0)}%). Ubah jumlah bungkus agar pas, mis. ${suggestN(it)} bungkus.`);
			rows.push([it.name || "—", `${fmtN(it.dose, 1)} mg`, fmtN(exact, 2), frac(half), `${fmtN(real, 1)} mg`]);
		}
		if (!items.length) { out.createDiv({ cls: "mp-k-muted", text: "Isi minimal satu bahan dengan dosis dan kekuatan tablet." }); return; }
		table(out, ["Bahan", "Dosis/bungkus", "Tablet tepat", "Tablet diambil", "Dosis nyata/bungkus"], rows);
		const sl = Math.max(0, s.pn * s.pTarget - powder);
		const g = grid(out, 200);
		result(g, { label: "Saccharum lactis (SL)", value: fmtN(sl, 0), unit: "mg total", sub: `≈ ${fmtN(sl / s.pn, 0)} mg per bungkus`, tone: "blue" });
		result(g, { label: "Berat per bungkus", value: fmtN((powder + sl) / s.pn, 0), unit: "mg", sub: powder / s.pn > s.pTarget ? "Serbuk obat melebihi target — tanpa SL" : `Target ${fmtN(s.pTarget, 0)} mg` });
		result(g, { label: "Lama pemakaian", value: fmtN(s.pn / Math.max(1, s.pFreq), 1), unit: "hari" });
		for (const w of warns) alertBox(out, "amber", "Pembulatan tablet", w);
		const dtd = `R/ ${items.map((it) => `${it.name} ${fmtN(it.dose, 1)} mg`).join("\n    ")}\n    SL q.s.\n    m.f. pulv. dtd No. ${roman(s.pn)}\n    S ${fmtN(s.pFreq, 0)} dd pulv I`;
		const non = `R/ ${items.map((it) => `${it.name} tab ${fmtN(it.str, 0)} mg  ${frac(Math.ceil(((s.pn * it.dose) / it.str) * 2 - 1e-9) / 2)} tab`).join("\n    ")}\n    SL ${fmtN(sl, 0)} mg\n    m.f. pulv. No. ${roman(s.pn)}\n    S ${fmtN(s.pFreq, 0)} dd pulv I`;
		const g2 = grid(out, 260);
		const a = card(g2, { title: "Format dtd (dosis per bungkus)", icon: "file-text" }); a.createEl("pre", { cls: "mp-rx-pre", text: dtd }); btn(a, "Salin", "copy", () => copyText(dtd), "soft");
		const b = card(g2, { title: "Format jumlah total (tanpa dtd)", icon: "file-text" }); b.createEl("pre", { cls: "mp-rx-pre", text: non }); btn(b, "Salin", "copy", () => copyText(non), "soft");
	};
	upd();
	alertBox(el, "amber", "Perhatian puyer", ["Jangan menggerus tablet lepas lambat (SR/XR/CR), salut enterik, atau sublingual", "Hindari mencampur obat yang tidak tercampurkan; satu obat per puyer lebih aman bila ragu", "Antibiotik untuk anak: utamakan sirup kering bila tersedia (dosis lebih tepat)"]);
}
function suggestN(it: PuyItem): number { for (let n = 6; n <= 30; n++) { const t = (n * it.dose) / it.str; if (Math.abs(t * 2 - Math.round(t * 2)) < 0.05) return n; } return 10; }
function roman(n: number): string { const m: [number, string][] = [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let s = ""; let x = Math.round(n); for (const [v, l] of m) while (x >= v) { s += l; x -= v; } return s || "0"; }

