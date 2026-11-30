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
import type { HubView } from "./hub-view";
import type { Drug, Prep, Reg } from "./med-data";
import { ageMonths, ageText, apls, calc, checkIx, num as fnum, pick, regText } from "./med-engine";
import type { Patient } from "./med-engine";
import { alertBox, btn, card, fmtN, grid, note, num, pageHead, result, select, seg, store, table, tabs, text, uid } from "./kit";
import { allDrugs, copyText, drugPicker, med, renderMedCalc } from "./medis";
import { hitungManual, patientCard } from "./f-dosis";
import { tdm } from "./f-g5";

type Tab = "satu" | "puyer" | "manual" | "tdm";
interface HS { tab: Tab }
const hs = (hub: HubView) => store<HS>(hub, "dosishub", () => ({ tab: "satu" }));
export function setDosisTab(hub: HubView, tab: Tab) { hs(hub).tab = tab; }

export function renderDosisHub(hub: HubView, el: HTMLElement) {
	const s = hs(hub);
	pageHead(el, { icon: "calculator", title: "Dosis obat & puyer", sub: "Satu tempat untuk semua hitungan dosis. Isi berat badan sekali — dosis, mL sirup, jumlah tablet, puyer, dan resep dihitung otomatis.", color: "#0d9488" });
	tabs(el, [
		{ id: "satu", label: "Satu obat", icon: "pill" },
		{ id: "puyer", label: "Puyer otomatis", icon: "package" },
		{ id: "manual", label: "Dosis manual", icon: "pencil" },
		{ id: "tdm", label: "TDM antibiotik", icon: "flask-conical" },
	], s.tab, (id) => { s.tab = id as Tab; hub.plugin.requestSave(); hub.renderPage(); });
	const guide = el.createDiv("mp-dz2-guide");
	const G: Record<Tab, string> = {
		satu: "Pilih anak/dewasa → isi BB & usia → cari obat → pilih indikasi. Hasil: dosis per kali, berapa mL / tablet, dan resep siap salin.",
		puyer: "Isi BB & usia → tambahkan obat (tombol cepat atau cari) → atur berapa kali sehari & berapa hari. Dosis tiap obat, jumlah tablet, dan SL dihitung sendiri.",
		manual: "Untuk obat yang tidak ada di database atau dosis khusus: ketik sendiri dosis per kg/kali dan kekuatan sediaan fasilitas Anda.",
		tdm: "Pemantauan kadar vankomisin/aminoglikosida.",
	};
	guide.setText("💡 " + G[s.tab]);
	if (s.tab === "satu") { const box = el.createDiv("mp-dz2-satu"); renderMedCalc(hub, box); box.querySelector(".mp-md-hero")?.remove(); return; }
	if (s.tab === "puyer") return renderPuyer(hub, el);
	if (s.tab === "manual") return hitungManual(hub, el);
	return tdm(hub, el);
}

// ==================================================================== PUYER OTOMATIS
interface PItem { id: string; drug: string; name: string; reg: number; lvl: number; man: number; prep: number; str: number; wt: number }
interface PS { items: PItem[]; freq: number; days: number; target: number; when: string; big: boolean; step: number }
const ps = (hub: HubView) => store<PS>(hub, "puyer26", () => ({ items: [], freq: 3, days: 3, target: 300, when: "pc", big: false, step: 0.5 }));
/** Dipanggil dari halaman Obat: tambahkan obat ke puyer lalu buka tab puyer. */
export function addToPuyer(hub: HubView, id: string) {
	const s = ps(hub);
	hs(hub).tab = "puyer";
	if (s.items.some((x) => x.drug === id)) return;
	const d = allDrugs(hub.plugin).find((x) => x.id === id); if (!d) return;
	s.items.push({ id: uid(), drug: id, name: d.name, reg: 0, lvl: d.tags.includes("steroid") ? 0 : 0.5, man: NaN, prep: tabPreps(d).length ? 0 : -1, str: 0, wt: 0 });
	new Notice(`${d.name} ditambahkan ke puyer`);
}
const WHEN: [string, string, string][] = [["pc", "sesudah makan", "p.c."], ["ac", "sebelum makan", "a.c."], ["prn", "bila perlu", "p.r.n."], ["hs", "malam sebelum tidur", "h.s."]];
/** Obat yang lazim diracik puyer (tombol tambah cepat). */
const QUICK = ["paracetamol", "ibuprofen", "ctm", "deksklorfeniramin", "setirizin", "ambroksol", "bromheksin", "salbutamol", "deksametason", "metilprednisolon", "triamsinolon", "amoksisilin", "kotrimoksazol", "eritromisin", "sefadroksil", "domperidon", "zinc", "fenobarbital"];
/** Jangan digerus / perhatian khusus bila diracik. */
const NOCRUSH: Record<string, string> = {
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

function patientBar(hub: HubView, el: HTMLElement, onChange: () => void) {
	const pt = med(hub.plugin).pt;
	const sv = () => hub.plugin.requestSave();
	const c = card(el, { title: "Pasien", icon: "user" });
	seg(c, [["anak", "🧒 Anak"], ["dewasa", "🧑 Dewasa"]], pt.type, (v) => { pt.type = v; if (v === "dewasa") { if (pt.ageY < 18) pt.ageY = 30; if (pt.w < 30) pt.w = 60; pt.wAuto = false; } else { if (pt.ageY >= 18) { pt.ageY = 4; pt.ageM = 0; } pt.wAuto = true; const w = apls(ageMonths(pt)); if (isFinite(w)) pt.w = Math.round(w * 10) / 10; } sv(); hub.renderPage(); });
	const r = c.createDiv("mp-k-row mp-k-wrap");
	const wIn = num(r, "Berat badan", pt.w, (v) => { pt.w = v; pt.wAuto = false; sv(); hint(); onChange(); }, { unit: "kg", w: "120px" });
	const auto = () => { if (pt.type !== "anak" || !pt.wAuto) return; const w = apls(ageMonths(pt)); if (isFinite(w)) { pt.w = Math.round(w * 10) / 10; wIn.value = String(pt.w).replace(".", ","); } };
	num(r, "Usia", pt.ageY, (v) => { pt.ageY = isFinite(v) ? v : 0; auto(); sv(); hint(); onChange(); }, { unit: "tahun", w: "110px" });
	if (pt.type === "anak") num(r, "", pt.ageM, (v) => { pt.ageM = isFinite(v) ? v : 0; auto(); sv(); hint(); onChange(); }, { unit: "bulan", w: "100px" });
	const h = c.createDiv("mp-k-hint");
	const hint = () => { h.empty(); if (pt.type !== "anak") return; if (pt.wAuto) h.setText(`BB ${fmtN(pt.w, 1)} kg = perkiraan dari usia ${ageText(ageMonths(pt))}. Ketik BB hasil timbang bila ada.`); else { h.setText(`Usia ${ageText(ageMonths(pt))} · BB ditimbang. `); const a = h.createEl("a", { text: "Pakai perkiraan dari usia", href: "#" }); a.onclick = (e) => { e.preventDefault(); pt.wAuto = true; auto(); sv(); hint(); onChange(); }; } };
	hint();
}

function renderPuyer(hub: HubView, el: HTMLElement) {
	const s = ps(hub);
	for (const it of s.items) { if (typeof it.man !== "number") it.man = NaN; if (typeof it.wt !== "number") it.wt = 0; if (typeof it.str !== "number") it.str = 0; }
	const pt = med(hub.plugin).pt;
	const list = allDrugs(hub.plugin);
	const sv = () => hub.plugin.requestSave();
	patientBar(hub, el, () => upd());

	// ---- aturan pakai
	const c1 = card(el, { title: "Aturan pakai puyer", icon: "calendar-clock" });
	const r1 = c1.createDiv("mp-k-row mp-k-wrap");
	seg(r1, [["2", "2× sehari"], ["3", "3× sehari"], ["4", "4× sehari"]], String(s.freq) as "3", (v) => { s.freq = +v; sv(); hub.renderPage(); }, "Berapa kali sehari");
	num(r1, "Lama", s.days, (v) => { s.days = Math.max(1, Math.round(v || 1)); sv(); upd(); }, { unit: "hari", w: "100px" });
	select(r1, "Waktu minum", WHEN.map(([a, b]) => [a, b] as [string, string]), s.when, (v) => { s.when = v; sv(); upd(); }, { w: "190px" });
	num(r1, "Berat 1 bungkus", s.target, (v) => { s.target = v; sv(); upd(); }, { unit: "mg", w: "130px", hint: "Lazim 200–500 mg (termasuk SL)" });
	seg(r1, [["0.5", "½ tablet"], ["0.25", "¼ tablet"]], String(s.step) as "0.5", (v) => { s.step = +v; sv(); upd(); }, "Pembulatan tablet");

	// ---- bahan
	const c2 = card(el, { title: "Isi puyer", icon: "package", sub: "Dosis diambil otomatis dari database sesuai BB & usia — semua angka bisa diubah" });
	const q = c2.createDiv("mp-dz2-quick");
	q.createSpan({ cls: "mp-small mp-muted", text: "Tambah cepat:" });
	for (const id of QUICK) {
		const d = list.find((x) => x.id === id); if (!d || s.items.some((x) => x.drug === id)) continue;
		const b = q.createEl("button", { cls: "mp-k-chip", text: d.name.replace(/\s*\(.*\)$/, "") });
		b.onclick = () => { add(d); };
	}
	drugPicker(c2, hub.plugin, (d) => add(d), "Cari obat lain untuk ditambahkan ke puyer…");
	const add = (d: Drug) => {
		if (s.items.some((x) => x.drug === d.id)) return void new Notice(`${d.name} sudah ada di puyer`);
		const tp = tabPreps(d);
		// pilih kekuatan tablet yang pembulatannya paling pas
		const n = s.freq * s.days;
		let best = 0;
		if (tp.length > 1) {
			let bd = Infinity;
			tp.forEach((_, i) => { const r = itemRes({ id: "", drug: d.id, name: d.name, reg: 0, lvl: 0.5, man: NaN, prep: i, str: 0, wt: 0 }, pt, s.freq, n, list, s.step); const sc = isFinite(r.dev) ? Math.abs(r.dev) + (r.exact < 1 ? 0.2 : 0) : 9; if (sc < bd - 0.01) { bd = sc; best = i; } });
		}
		s.items.push({ id: uid(), drug: d.id, name: d.name, reg: 0, lvl: d.tags.includes("steroid") ? 0 : 0.5, man: NaN, prep: tp.length ? best : -1, str: 0, wt: 0 });
		sv(); hub.renderPage();
	};
	btn(c2, "Tambah bahan manual (di luar database)", "plus", () => { s.items.push({ id: uid(), drug: "", name: "", reg: 0, lvl: 0.5, man: NaN, prep: -1, str: 0, wt: 0 }); sv(); hub.renderPage(); }, "ghost");

	const itemsBox = c2.createDiv("mp-dz2-items");
	const n0 = () => s.freq * s.days;
	const cards: { it: PItem; out: HTMLElement }[] = [];
	for (const it of s.items) {
		const box = itemsBox.createDiv("mp-dz2-item");
		const d = it.drug ? list.find((x) => x.id === it.drug) : null;
		const head = box.createDiv("mp-dz2-item-h");
		if (d) head.createDiv({ cls: "mp-strong", text: d.name });
		else text(head, "Nama bahan", it.name, (v) => { it.name = v; sv(); upd(); }, { w: "200px", ph: "mis. Racikan X" });
		btn(head, "", "trash-2", () => { s.items = s.items.filter((x) => x.id !== it.id); sv(); hub.renderPage(); }, "ghost");
		const r = box.createDiv("mp-k-row mp-k-wrap");
		const regs = d ? oralRegs(d, pt.type) : [];
		if (regs.length > 1) select(r, "Indikasi / regimen", regs.map((g, i) => [String(i), g.label] as [string, string]), String(Math.min(it.reg, regs.length - 1)), (v) => { it.reg = +v; it.man = NaN; sv(); hub.renderPage(); }, { w: "230px" });
		const rg = regs[Math.min(it.reg, regs.length - 1)];
		if (rg && rg.dose && rg.dose[1] > rg.dose[0] && (rg.kind === "kg" || rg.kind === "kgday" || rg.kind === "fixed")) seg(r, [["0", "Rendah"], ["0.5", "Tengah"], ["1", "Tinggi"]], String(it.lvl) as "0.5", (v) => { it.lvl = +v; it.man = NaN; sv(); hub.renderPage(); }, "Dosis");
		const tp = d ? tabPreps(d) : [];
		if (tp.length) select(r, "Tablet tersedia", [...tp.map((p, i) => [String(i), p.label] as [string, string]), ["-1", "Kekuatan lain…"]], String(Math.min(it.prep, tp.length - 1)), (v) => { it.prep = +v; it.wt = 0; sv(); hub.renderPage(); }, { w: "190px" });
		if (!tp.length || it.prep < 0) num(r, "Kekuatan tablet", it.str, (v) => { it.str = v; sv(); upd(); }, { unit: "mg", w: "130px" });
		num(r, "Dosis per bungkus", it.man, (v) => { it.man = v; sv(); upd(); }, { unit: "mg", w: "150px", ph: d ? "otomatis" : "isi mg", hint: d ? "Kosongkan = otomatis" : "" });
		num(r, "Berat 1 tablet", it.wt > 0 ? it.wt : NaN, (v) => { it.wt = v; sv(); upd(); }, { unit: "mg", w: "130px", ph: "perkiraan", hint: "Isi bila ditimbang" });
		if (rg) box.createDiv({ cls: "mp-small mp-muted", text: `Regimen: ${regText(rg)}` });
		cards.push({ it, out: box.createDiv("mp-dz2-item-out") });
	}

	// ---- hasil
	const res = el.createDiv();
	const upd = () => {
		const n = n0();
		res.empty();
		const rs = s.items.map((it) => ({ it, r: itemRes(it, pt, s.freq, n, list, s.step) }));
		for (const { it, r } of rs) {
			const o = cards.find((x) => x.it.id === it.id)?.out; if (!o) continue;
			o.empty();
			if (!isFinite(r.per)) { o.createDiv({ cls: "mp-dz2-miss", text: "Isi dosis per bungkus (mg)." }); continue; }
			const line = o.createDiv("mp-dz2-line");
			const chip = (l: string, v: string, cl = "") => { const c = line.createDiv("mp-dz2-chip " + cl); c.createDiv({ cls: "mp-dz2-chip-v", text: v }); c.createDiv({ cls: "mp-dz2-chip-l", text: l }); };
			chip(r.auto ? "dosis/bungkus (otomatis)" : "dosis/bungkus (manual)", `${fmtN(r.per, 2)} mg`, "is-main");
			if (pt.w > 0) chip("per kg", `${fmtN(r.per / pt.w, 2)} mg/kg/kali`);
			chip("per hari", `${fmtN(r.per * s.freq, 1)} mg`);
			if (isFinite(r.take)) { chip(`total tablet ${fmtN(r.str, 2)} mg untuk ${n} bungkus`, `${frac2(r.take)} tab`, "is-ok"); chip("dosis nyata/bungkus", `${fmtN(r.real, 2)} mg`, Math.abs(r.dev) > 0.1 ? "is-warn" : ""); }
			for (const x of r.info) o.createDiv({ cls: "mp-small mp-muted", text: "• " + x });
			for (const x of r.warn) o.createDiv({ cls: "mp-dz2-warn", text: "⚠ " + x });
			if (isFinite(r.dev) && Math.abs(r.dev) > 0.1) o.createDiv({ cls: "mp-dz2-warn", text: `⚠ Pembulatan ke ${frac2(r.take)} tablet menggeser dosis ${fmtN(r.dev * 100, 0)}% — lihat saran jumlah bungkus di bawah atau pilih kekuatan lain.` });
		}
		const ok = rs.filter(({ r }) => isFinite(r.take));
		if (!s.items.length) { res.createDiv({ cls: "mp-dz2-empty", text: "Belum ada obat. Klik tombol “Tambah cepat” atau cari obat di atas." }); return; }
		if (!ok.length) return;
		const powder = ok.reduce((a, { r }) => a + r.take * r.wt, 0);
		const sl = Math.max(0, n * s.target - powder);
		const per = (powder + sl) / n;
		const out = card(res, { title: "Hasil racikan", icon: "check-circle-2", tone: "green" });
		const g = grid(out, 170);
		result(g, { label: "Jumlah bungkus", value: String(n), unit: "bungkus", sub: `${s.freq}× sehari × ${s.days} hari`, tone: "blue", big: true });
		result(g, { label: "Saccharum lactis (SL)", value: fmtN(sl, 0), unit: "mg total", sub: sl > 0 ? `± ${fmtN(sl / n, 0)} mg per bungkus` : "Serbuk obat sudah melebihi target — tanpa SL" });
		result(g, { label: "Berat per bungkus", value: fmtN(per, 0), unit: "mg", sub: "perkiraan (berat tablet ditaksir bila tidak diisi)" });
		const worst = Math.max(0, ...ok.map(({ r }) => Math.abs(r.dev)));
		if (worst > 0.05) {
			const sg = suggestN(s.items, pt, s.freq, s.days, list, s.step);
			if (sg && sg !== n) { const a = alertBox(out, "amber", "Saran supaya tablet terbagi pas", `Pakai ${sg} bungkus (${sg / s.freq} hari) — semua bahan bergeser ≤ 5%.`); btn(a, `Pakai ${sg} bungkus`, "wand-2", () => { s.days = sg / s.freq; sv(); hub.renderPage(); }, "soft"); }
		}
		table(out, ["Bahan", "Dosis/bungkus", "Tablet total (tepat)", "Ambil", "Dosis nyata"], ok.map(({ it, r }) => [r.d?.name ?? (it.name || "—"), `${fmtN(r.per, 2)} mg`, fmtN(r.exact, 2), `${frac2(r.take)} × ${fmtN(r.str, 2)} mg`, `${fmtN(r.real, 2)} mg`]));
		// interaksi & duplikasi
		const ds = ok.map(({ r }) => r.d).filter((x): x is Drug => !!x);
		if (ds.length > 1) {
			const ix = checkIx(ds);
			const bad = ix.hits.filter((h) => h.rule.sev === "kontra" || h.rule.sev === "mayor");
			const items = [...ix.dupes.map((x) => `Duplikasi ${x.label}: ${x.drugs.map((d) => d.name).join(" + ")}`), ...bad.map((h) => `${h.a.name} + ${h.b.name}: ${h.rule.eff}`)];
			if (items.length) alertBox(out, "red", "Periksa kombinasi", items);
		}
		// resep
		const w = WHEN.find((x) => x[0] === s.when)!;
		const nm = (it: PItem, r: IRes) => r.d?.name.replace(/\s*\(.*\)$/, "") ?? (it.name || "Bahan");
		const dtd = `R/ ${ok.map(({ it, r }) => `${nm(it, r)} ${fmtN(r.real, r.real >= 10 ? 0 : 2)} mg`).join("\n    ")}\n    SL q.s.\n    m.f. pulv. dtd No. ${roman(n)}\n    S ${s.freq} dd pulv I ${w[2]}`;
		const tot = `R/ ${ok.map(({ it, r }) => `${nm(it, r)} tab ${fmtN(r.str, 2)} mg   ${frac2(r.take)} tab`).join("\n    ")}\n    SL ${sl > 0 ? fmtN(sl, 0) + " mg" : "q.s."}\n    m.f. pulv. No. ${roman(n)}\n    S ${s.freq} dd pulv I ${w[2]}`;
		const g2 = grid(out, 260);
		const a = card(g2, { title: "Resep format dtd", icon: "file-text", sub: "dosis per bungkus" }); a.createEl("pre", { cls: "mp-rx-pre", text: dtd }); btn(a, "Salin", "copy", () => copyText(dtd), "soft");
		const b = card(g2, { title: "Resep jumlah total", icon: "file-text", sub: "jumlah tablet yang diambil" }); b.createEl("pre", { cls: "mp-rx-pre", text: tot }); btn(b, "Salin", "copy", () => copyText(tot), "soft");
		const et = `Puyer — ${s.freq}× sehari 1 bungkus ${w[1]}, selama ${s.days} hari (${n} bungkus). Isi: ${ok.map(({ it, r }) => nm(it, r)).join(", ")}.`;
		const rr = out.createDiv("mp-k-row");
		btn(rr, "Salin etiket", "tag", () => copyText(et), "soft");
		btn(rr, s.big ? "Tutup tampilan pasien" : "Tampilkan ke pasien", "maximize", () => { s.big = !s.big; sv(); upd(); }, "primary");
		if (s.big) patientCard(out, "Puyer", "1 bungkus (larutkan dengan sedikit air/ASI)", s.freq, w[1], s.days);
	};
	upd();
	alertBox(el, "amber", "Prinsip puyer yang aman", ["Satu puyer sebaiknya berisi sesedikit mungkin obat; antibiotik lebih tepat sebagai sirup kering terpisah", "Jangan menggerus tablet salut enterik, lepas lambat, atau sublingual (ditandai ⚠ otomatis)", "Dosis anak dihitung dari BB — timbang anak, jangan hanya memakai perkiraan usia bila memungkinkan", "Periksa ulang dosis maksimal, alergi, fungsi ginjal/hati sebelum menyerahkan resep"]);
	note(el, "Berat tablet hanya ditaksir untuk menghitung SL (tidak memengaruhi dosis obat). Isi berat hasil timbang untuk SL yang tepat.", "", "info");
}

