/**
 * MedPro 1.2 — Cek resep pintar: satu panel peringatan untuk alergi pasien, duplikasi golongan, dosis melebihi batas,
 * penyesuaian ginjal (kreatinin dari lab CPPT), keamanan kehamilan/menyusui, usia, dan interaksi obat.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { allergyHits, cppt } from "./med-cppt";
import { DEFAULT_PT, Patient, SEV_ORDER, calc, checkIx, num as numTxt, patientAlerts, regText } from "./med-engine";
import { SEV_INFO } from "./med-data";
import type { Drug } from "./med-data";
import { ageWarn } from "./med-rx";
import { allDrugs, drugPicker, openDrug } from "./medis";
import { labsOf } from "./f-labtren";
import { lastWeight, patientAge, patientById, patientSelect } from "./f-common";
import { fornasOf } from "./f-icd";
import { FORNAS_INFO } from "./f-icd-data";
import { alertBox, badge, btn, card, copy, empty, fmtN, grid, iconBtn, note, num, pageHead, result, save, seg, select, store, text, toggle, Tone } from "./kit";

interface Line { id: string; reg: number; dose: number; freq: number }
interface RS { pid: string; lines: Line[]; pt: { w: number; ageY: number; sex: "L" | "P"; scr: number; preg: boolean; lact: boolean; allergy: string } }
const rs = (hub: HubView) => store<RS>(hub, "rxcheck", () => ({ pid: "", lines: [], pt: { w: 60, ageY: 40, sex: "L", scr: 0, preg: false, lact: false, allergy: "" } }));
type Warn = { lvl: "red" | "amber" | "blue"; cat: string; t: string; drug?: string };

export function addToRxCheck(hub: HubView, drugId: string) { const s = rs(hub); if (!s.lines.some((l) => l.id === drugId)) s.lines.push({ id: drugId, reg: -1, dose: NaN, freq: NaN }); save(hub); hub.navigate("mcekresep"); }

function patientOf(s: RS): Patient {
	const p = s.pt;
	return { ...DEFAULT_PT, type: p.ageY < 18 ? "anak" : "dewasa", w: p.w, ageY: Math.floor(p.ageY), ageM: Math.round((p.ageY % 1) * 12), h: 0, sex: p.sex, scr: p.scr, preg: p.preg, lact: p.lact, wAuto: false };
}
export function runCheck(hub: HubView, s: RS): Warn[] {
	const D = allDrugs(hub.plugin);
	const ds = s.lines.map((l) => D.find((d) => d.id === l.id)).filter(Boolean) as Drug[];
	const pt = patientOf(s);
	const W: Warn[] = [];
	for (const n of allergyHits(s.pt.allergy, ds)) W.push({ lvl: "red", cat: "Alergi", t: `${n} — pasien punya riwayat alergi: ${s.pt.allergy}`, drug: n });
	const ix = checkIx(ds);
	for (const d of ix.dupes) W.push({ lvl: "amber", cat: "Duplikasi", t: `${d.label}: ${d.drugs.map((x) => x.name).join(" + ")}` });
	if (ix.triple) W.push({ lvl: "red", cat: "Interaksi", t: `"Triple whammy" (OAINS + ACEi/ARB + diuretik): ${ix.triple.map((x) => x.name).join(", ")} — risiko gagal ginjal akut` });
	for (const h of [...ix.hits].sort((a, b) => SEV_ORDER[a.rule.sev] - SEV_ORDER[b.rule.sev])) W.push({ lvl: h.rule.sev === "kontra" || h.rule.sev === "mayor" ? "red" : h.rule.sev === "moderat" ? "amber" : "blue", cat: "Interaksi · " + SEV_INFO[h.rule.sev].label, t: `${h.a.name} + ${h.b.name}: ${h.rule.eff}. ${h.rule.act}` });
	for (const l of s.lines) {
		const d = D.find((x) => x.id === l.id); if (!d) continue;
		for (const a of patientAlerts(d, pt)) W.push({ lvl: a.lvl, cat: /Ginjal/.test(a.t) ? "Ginjal" : /Kehamilan/.test(a.t) ? "Kehamilan" : /Menyusui/.test(a.t) ? "Menyusui" : "Usia", t: `${d.name} — ${a.t}`, drug: d.name });
		const aw = ageWarn(d, pt); if (aw) W.push({ lvl: "amber", cat: "Usia", t: `${d.name} — ${aw}`, drug: d.name });
		// dosis
		const regs = d.regs.filter((r) => r.who === pt.type);
		const r = regs[l.reg >= 0 ? l.reg : 0];
		if (r && isFinite(l.dose) && l.dose > 0) {
			const c = calc(r, pt);
			const freq = isFinite(l.freq) && l.freq > 0 ? l.freq : r.freq ?? 1;
			const hi = c.hi;
			if (hi && hi.per > 0 && l.dose > hi.per * 1.1) W.push({ lvl: "red", cat: "Dosis", t: `${d.name}: ${fmtN(l.dose)} ${c.unit}/kali melebihi dosis lazim maksimal ${numTxt(hi.per)} ${c.unit} (${regText(r)})`, drug: d.name });
			if (hi?.day && l.dose * freq > hi.day * 1.1) W.push({ lvl: "red", cat: "Dosis", t: `${d.name}: total ${fmtN(l.dose * freq)} ${c.unit}/hari melebihi maksimal ${numTxt(hi.day)} ${c.unit}/hari`, drug: d.name });
			if (r.maxDay && l.dose * freq > r.maxDay * 1.0001) W.push({ lvl: "red", cat: "Dosis", t: `${d.name}: melebihi dosis maksimal harian ${numTxt(r.maxDay)} ${c.unit}`, drug: d.name });
			if (c.lo && l.dose < c.lo.per * 0.6) W.push({ lvl: "blue", cat: "Dosis", t: `${d.name}: ${fmtN(l.dose)} ${c.unit} di bawah dosis lazim (${numTxt(c.lo.per)} ${c.unit}) — kurang efektif?`, drug: d.name });
		}
		const f = fornasOf(hub, d.id);
		if (f === "x") W.push({ lvl: "blue", cat: "Fornas", t: `${d.name} tidak termasuk Fornas (non-formularium BPJS di faskes Anda)`, drug: d.name });
	}
	const seen = new Set<string>();
	return W.filter((w) => (seen.has(w.t) ? false : (seen.add(w.t), true))).sort((a, b) => ({ red: 0, amber: 1, blue: 2 })[a.lvl] - ({ red: 0, amber: 1, blue: 2 })[b.lvl]);
}

export function renderRxCheck(hub: HubView, el: HTMLElement) {
	const s = rs(hub);
	const act = pageHead(el, { icon: "shield-check", title: "Cek resep pintar", sub: "Satu panel peringatan: alergi pasien, duplikasi golongan, dosis melebihi batas, penyesuaian ginjal, kehamilan & menyusui, usia, dan interaksi obat", color: "#0891b2" });
	btn(act, "Resep per penyakit", "file-text", () => hub.navigate("medresep"), "soft");
	const sp = el.createDiv("mp-k-split");
	const L = sp.createDiv(), R = sp.createDiv();
	// pasien
	const pc = card(L, { title: "Pasien", icon: "user" });
	patientSelect(pc, hub, s.pid, (v) => {
		s.pid = v; const p = patientById(hub, v);
		if (p) {
			s.pt.allergy = p.allergy || ""; if (p.sex) s.pt.sex = p.sex;
			const a = patientAge(p); if (a) s.pt.ageY = a.m / 12;
			const w = lastWeight(hub, v); if (w) s.pt.w = w;
			const cr = [...labsOf(hub, v)].reverse().find((e) => e.v.cr !== undefined)?.v.cr; if (cr) s.pt.scr = cr;
			new Notice(`Data pasien dimuat${cr ? " (kreatinin dari lab: " + fmtN(cr, 2) + ")" : ""}`);
		}
		save(hub); hub.renderPage();
	}, "Ambil dari pasien CPPT");
	const r1 = pc.createDiv("mp-k-row");
	num(r1, "Usia", fmtN(s.pt.ageY, 1), (v) => { if (v >= 0) { s.pt.ageY = v; save(hub); upd(); } }, { tetap: () => s.pt.ageY, unit: "tahun", w: "110px" });
	num(r1, "BB", s.pt.w, (v) => { if (v > 0) { s.pt.w = v; save(hub); upd(); } }, { tetap: () => s.pt.w, unit: "kg", w: "100px" });
	num(r1, "Kreatinin", s.pt.scr || "", (v) => { s.pt.scr = isFinite(v) ? v : 0; save(hub); upd(); }, { unit: "mg/dL", w: "120px" });
	seg(r1, [["L", "L"], ["P", "P"]], s.pt.sex, (v) => { s.pt.sex = v; save(hub); upd(); }, "JK");
	text(pc, "Alergi obat", s.pt.allergy, (v) => { s.pt.allergy = v; save(hub); upd(); }, { ph: "mis. amoksisilin, sulfa, OAINS — kosongkan bila tidak ada" });
	const r2 = pc.createDiv("mp-k-row");
	toggle(r2, "Hamil", s.pt.preg, (v) => { s.pt.preg = v; save(hub); upd(); });
	toggle(r2, "Menyusui", s.pt.lact, (v) => { s.pt.lact = v; save(hub); upd(); });
	// obat
	const oc = card(L, { title: `Obat dalam resep (${s.lines.length})`, icon: "pill", right: (h) => { if (s.lines.length) btn(h, "Kosongkan", "trash-2", () => { s.lines = []; save(hub); hub.renderPage(); }, "ghost"); } });
	drugPicker(oc, hub.plugin, (d) => { if (!s.lines.some((l) => l.id === d.id)) s.lines.push({ id: d.id, reg: -1, dose: NaN, freq: NaN }); save(hub); hub.renderPage(); }, "Tambah obat ke resep…");
	const D = allDrugs(hub.plugin);
	const pt = patientOf(s);
	for (const l of s.lines) {
		const d = D.find((x) => x.id === l.id); if (!d) continue;
		const row = oc.createDiv("mp-rxc-line");
		const h = row.createDiv("mp-rxc-h");
		const a = h.createEl("a", { cls: "mp-strong", text: d.name }); a.onclick = () => openDrug(hub, d.id);
		h.createSpan({ cls: "mp-k-muted", text: " · " + d.cls });
		const f = fornasOf(hub, d.id); if (f && f !== "x") { const b = badge(h, FORNAS_INFO[f].label); b.style.color = FORNAS_INFO[f].color; }
		iconBtn(h, "x", "Hapus", () => { s.lines = s.lines.filter((x) => x !== l); save(hub); hub.renderPage(); });
		const regs = d.regs.filter((r) => r.who === pt.type);
		const rr = row.createDiv("mp-k-row");
		if (regs.length) select(rr, "Regimen", regs.map((r, i) => [String(i), r.label + " — " + regText(r)] as [string, string]), String(Math.max(0, l.reg)), (v) => { l.reg = +v; save(hub); upd(); }, { w: "260px" });
		const r = regs[Math.max(0, l.reg)];
		const c = r ? calc(r, pt) : null;
		num(rr, "Dosis per kali", l.dose, (v) => { l.dose = v; save(hub); upd(); }, { unit: c?.unit ?? "mg", w: "130px", ph: c?.hi ? fmtN(c.hi.per) : "" });
		num(rr, "Frekuensi", l.freq, (v) => { l.freq = v; save(hub); upd(); }, { unit: "x/hari", w: "110px", ph: String(r?.freq ?? "") });
		if (c?.lo && c.hi) row.createDiv({ cls: "mp-k-muted", text: `Dosis lazim: ${numTxt(c.lo.per)}–${numTxt(c.hi.per)} ${c.unit}/kali${c.hi.day ? ` (maks ${numTxt(c.hi.day)} ${c.unit}/hari)` : ""}` });
	}
	if (!s.lines.length) empty(oc, "pill", "Belum ada obat", "Tambahkan obat untuk mulai memeriksa.");
	// hasil
	const out = R.createDiv("mp-rxc-out");
	const upd = () => {
		out.empty();
		const W = runCheck(hub, s);
		const g = grid(out, 120);
		result(g, { label: "Bahaya", value: String(W.filter((w) => w.lvl === "red").length), tone: W.some((w) => w.lvl === "red") ? "red" : "green", icon: "octagon-alert" });
		result(g, { label: "Perhatian", value: String(W.filter((w) => w.lvl === "amber").length), tone: W.some((w) => w.lvl === "amber") ? "amber" : "green", icon: "triangle-alert" });
		result(g, { label: "Info", value: String(W.filter((w) => w.lvl === "blue").length), tone: "blue", icon: "info" });
		if (!s.lines.length) { note(out, "Panel peringatan akan muncul di sini.", "blue"); return; }
		if (!W.length) { alertBox(out, "green", "Tidak ditemukan masalah", "Tidak ada alergi, duplikasi, interaksi, atau dosis berlebih yang terdeteksi dari database MedPro. Tetap gunakan penilaian klinis."); }
		const cats = [...new Set(W.map((w) => w.cat.split(" · ")[0]))];
		for (const c of cats) { const ws = W.filter((w) => w.cat.startsWith(c)); const worst: Tone = ws.some((w) => w.lvl === "red") ? "red" : ws.some((w) => w.lvl === "amber") ? "amber" : "blue"; alertBox(out, worst, `${c} (${ws.length})`, ws.map((w) => (w.lvl === "red" ? "⛔ " : w.lvl === "amber" ? "⚠️ " : "ℹ️ ") + w.t)); }
		btn(out, "Salin hasil pemeriksaan", "copy", () => void copy(["CEK RESEP — MedPro", ...s.lines.map((l) => "• " + (D.find((d) => d.id === l.id)?.name ?? l.id) + (isFinite(l.dose) ? ` ${fmtN(l.dose)} × ${isFinite(l.freq) ? l.freq : "?"}/hari` : "")), "", ...W.map((w) => `[${w.cat}] ${w.t}`)].join("\n")), "ghost");
	};
	upd();
	note(el, "Peringatan dihasilkan dari database obat & interaksi MedPro; tidak menggantikan apoteker dan penilaian klinis.", "amber");
}
export const _rx = { cppt };
