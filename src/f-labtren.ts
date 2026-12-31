/**
 * MedPro 1.2 — Grafik lab serial per pasien CPPT: masukkan hasil berulang, lihat tren, nilai abnormal ditandai,
 * dan ringkasan tren ikut masuk ke SBAR serta PDF CPPT.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { pilihDulu } from "./ct/ui";
import { pakaiPasien, pidAktif } from "./padu/pasien";
import { siar } from "./padu/peristiwa";
import { cppt } from "./med-cppt";
import { openLabOcr } from "./cppt-plus";
import { patientById, patientSelect } from "./f-common";
import { alertBox, badge, btn, card, empty, fmtN, iconBtn, lineChart, note, num, pageHead, save, store, tabs, text, tgl, uid } from "./kit";
import { ambilTab } from "./f9/galeri";
import { dasborTren } from "./f9/lab9";
import { tanya } from "./ui/ds";

export interface LabP { k: string; l: string; u: string; lo?: number; hi?: number; loF?: number; hiF?: number; g: string; d?: number }
export const LABP: LabP[] = [
	{ k: "hb", l: "Hemoglobin", u: "g/dL", lo: 13, hi: 17, loF: 12, hiF: 15, g: "Hematologi", d: 1 },
	{ k: "ht", l: "Hematokrit", u: "%", lo: 40, hi: 50, loF: 36, hiF: 46, g: "Hematologi", d: 0 },
	{ k: "leu", l: "Leukosit", u: "×10³/µL", lo: 4, hi: 11, g: "Hematologi", d: 1 },
	{ k: "plt", l: "Trombosit", u: "×10³/µL", lo: 150, hi: 450, g: "Hematologi", d: 0 },
	{ k: "gds", l: "Gula darah sewaktu", u: "mg/dL", lo: 70, hi: 200, g: "Kimia", d: 0 },
	{ k: "gdp", l: "Gula darah puasa", u: "mg/dL", lo: 70, hi: 100, g: "Kimia", d: 0 },
	{ k: "hba1c", l: "HbA1c", u: "%", lo: 4, hi: 6.5, g: "Kimia", d: 1 },
	{ k: "ur", l: "Ureum", u: "mg/dL", lo: 10, hi: 50, g: "Ginjal", d: 0 },
	{ k: "cr", l: "Kreatinin", u: "mg/dL", lo: 0.6, hi: 1.2, loF: 0.5, hiF: 1.1, g: "Ginjal", d: 2 },
	{ k: "na", l: "Natrium", u: "mEq/L", lo: 135, hi: 145, g: "Elektrolit", d: 0 },
	{ k: "k", l: "Kalium", u: "mEq/L", lo: 3.5, hi: 5.0, g: "Elektrolit", d: 1 },
	{ k: "cl", l: "Klorida", u: "mEq/L", lo: 98, hi: 107, g: "Elektrolit", d: 0 },
	{ k: "ca", l: "Kalsium", u: "mg/dL", lo: 8.5, hi: 10.5, g: "Elektrolit", d: 1 },
	{ k: "mg", l: "Magnesium", u: "mg/dL", lo: 1.7, hi: 2.2, g: "Elektrolit", d: 1 },
	{ k: "alb", l: "Albumin", u: "g/dL", lo: 3.5, hi: 5, g: "Hati", d: 1 },
	{ k: "sgot", l: "SGOT/AST", u: "U/L", lo: 0, hi: 40, g: "Hati", d: 0 },
	{ k: "sgpt", l: "SGPT/ALT", u: "U/L", lo: 0, hi: 41, g: "Hati", d: 0 },
	{ k: "bil", l: "Bilirubin total", u: "mg/dL", lo: 0.2, hi: 1.2, g: "Hati", d: 1 },
	{ k: "inr", l: "INR", u: "", lo: 0.8, hi: 1.2, g: "Koagulasi", d: 2 },
	{ k: "aptt", l: "aPTT", u: "detik", lo: 25, hi: 35, g: "Koagulasi", d: 0 },
	{ k: "crp", l: "CRP", u: "mg/L", lo: 0, hi: 5, g: "Inflamasi", d: 0 },
	{ k: "pct", l: "Prokalsitonin", u: "ng/mL", lo: 0, hi: 0.5, g: "Inflamasi", d: 2 },
	{ k: "lak", l: "Laktat", u: "mmol/L", lo: 0.5, hi: 2, g: "Inflamasi", d: 1 },
	{ k: "trop", l: "Troponin", u: "ng/L", lo: 0, hi: 14, g: "Jantung", d: 0 },
	{ k: "ph", l: "pH", u: "", lo: 7.35, hi: 7.45, g: "AGD", d: 2 },
	{ k: "pco2", l: "PaCO₂", u: "mmHg", lo: 35, hi: 45, g: "AGD", d: 0 },
	{ k: "hco3", l: "HCO₃", u: "mEq/L", lo: 22, hi: 26, g: "AGD", d: 0 },
];
export interface LabEntry { id: string; t: number; v: Record<string, number> }
const TB = { v: "serial" };
interface LS { labs: Record<string, LabEntry[]>; pid: string; sel: string[] }
const ls = (hub: HubView) => store<LS>(hub, "labs", () => ({ labs: {}, pid: "", sel: ["hb", "cr", "k"] }));
const range = (p: LabP, sex: string): [number | undefined, number | undefined] => (sex === "P" && p.loF !== undefined ? [p.loF, p.hiF] : [p.lo, p.hi]);
export const flag = (p: LabP, v: number, sex = ""): "" | "H" | "L" => { const [lo, hi] = range(p, sex); return hi !== undefined && v > hi ? "H" : lo !== undefined && v < lo ? "L" : ""; };
/** Tambah satu set hasil lab (dipakai OCR CPPT). */
export function addLabEntry(hub: HubView, pid: string, t: number, v: Record<string, number>) { const L = ls(hub); const id = uid(); (L.labs[pid] ??= []).push({ id, t, v }); save(hub); siar("laboratory:updated", { pid, vid: "", id }); }
export const labsOf = (hub: HubView, pid: string) => (ls(hub).labs[pid] ?? []).slice().sort((a, b) => a.t - b.t);

/** Ringkasan tren untuk SBAR/PDF (nilai terakhir + perubahan + tanda abnormal). */
export function labSummary(hub: HubView, pid: string, max = 10): string[] {
	const E = labsOf(hub, pid); if (!E.length) return [];
	const sex = patientById(hub, pid)?.sex ?? "";
	const last = E[E.length - 1]; const out: { s: string; ab: boolean }[] = [];
	for (const p of LABP) {
		const v = last.v[p.k]; if (v === undefined) continue;
		const prev = [...E].reverse().slice(1).find((e) => e.v[p.k] !== undefined)?.v[p.k];
		const f = flag(p, v, sex);
		const arrow = prev === undefined ? "" : v > prev ? ` naik dari ${fmtN(prev, p.d)}` : v < prev ? ` turun dari ${fmtN(prev, p.d)}` : " tetap";
		out.push({ s: `${p.l} ${fmtN(v, p.d)}${p.u ? " " + p.u : ""}${f ? " (" + f + ")" : ""}${arrow}`, ab: !!f });
	}
	return out.sort((a, b) => Number(b.ab) - Number(a.ab)).slice(0, max).map((x) => x.s).concat(E.length ? [`(lab terakhir ${tgl(last.t, true)})`] : []);
}

/** Buka grafik lab untuk pasien tertentu. */
export function labTrenFor(hub: HubView, pid: string) { pakaiPasien(hub, pid, { diam: true }); hub.navigate("mlabtren"); }
export function renderLabTren(hub: HubView, el: HTMLElement) {
	const s = ls(hub);
	const act = pageHead(el, { icon: "chart-line", title: "Grafik lab serial", sub: "Hasil lab berulang per pasien CPPT: grafik tren, nilai abnormal ditandai, dan ringkasan otomatis masuk ke SBAR & PDF CPPT", color: "#f59e0b" });
	btn(act, "Lab & AGD", "flask-conical", () => hub.navigate("medlab"), "soft");
	const dari = ambilTab(hub, "mlabtren"); if (dari) TB.v = dari === "dasbor" ? "dasbor" : "serial";
	tabs(el, [{ id: "serial", label: "Lab serial", icon: "chart-line" }, { id: "dasbor", label: "Dasbor tren", icon: "layout-dashboard" }], TB.v, (v) => { TB.v = v; hub.renderPage(); });
	if (TB.v === "dasbor") { dasborTren(hub, el.createDiv()); return; }
	const top = el.createDiv("mp-k-row");
	s.pid = pidAktif(hub); // 10.1: selalu pasien yang sedang dikerjakan
	if (s.pid) patientSelect(top, hub, s.pid, () => hub.renderPage(), "Pasien", false);
	if (!cppt(hub).patients.length) { empty(el, "users", "Belum ada pasien CPPT", "Tambahkan pasien di menu CPPT terlebih dahulu."); btn(el, "Buka CPPT", "clipboard-list", () => hub.navigate("medcppt"), "primary"); return; }
	if (!patientById(hub, s.pid)) { pilihDulu(hub, el, "flask-conical", "Pilih pasien dulu", "Hasil laboratorium dicatat dan dibandingkan per pasien. Nilai rujukan bisa dibuka tanpa pasien di Lab & AGD."); return; }
	const pt = patientById(hub, s.pid)!;
	const E = labsOf(hub, s.pid);
	// form
	const f = card(el, { title: "Tambah hasil lab", icon: "plus", sub: "Isi parameter yang diperiksa saja — atau foto lembar hasil lab", right: (h) => { btn(h, "Foto hasil lab", "camera", () => openLabOcr(hub, pt.id, () => hub.renderPage()), "primary"); } });
	const entry: LabEntry = { id: uid(), t: Date.now(), v: {} };
	text(f, "Waktu pengambilan", new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16), (v) => { const d = new Date(v); if (!isNaN(d.getTime())) entry.t = d.getTime(); }, { type: "datetime-local", w: "220px" });
	const groups = [...new Set(LABP.map((p) => p.g))];
	for (const g of groups) {
		const d = f.createEl("details", { cls: "mp-lt-grp" }); d.open = ["Hematologi", "Ginjal", "Elektrolit"].includes(g);
		d.createEl("summary", { text: g });
		const r = d.createDiv("mp-k-row");
		for (const p of LABP.filter((x) => x.g === g)) num(r, p.l, "", (v) => { if (isFinite(v)) entry.v[p.k] = v; else delete entry.v[p.k]; }, { unit: p.u, w: "130px" });
	}
	btn(f, "Simpan hasil", "save", () => { if (!Object.keys(entry.v).length) { new Notice("Isi minimal satu parameter."); return; } addLabEntry(hub, s.pid, entry.t, entry.v); new Notice("Hasil lab disimpan"); hub.renderPage(); }, "primary");
	if (!E.length) { note(el, "Belum ada hasil lab untuk pasien ini.", "blue"); return; }
	// ringkasan
	const sum = labSummary(hub, s.pid);
	const ab = sum.filter((x) => /\((H|L)\)/.test(x));
	if (ab.length) alertBox(el, "amber", "Nilai abnormal terakhir", ab);
	// grafik
	const avail = LABP.filter((p) => E.some((e) => e.v[p.k] !== undefined));
	const g = card(el, { title: "Grafik tren", icon: "chart-line", sub: "Pilih parameter (pita hijau = rentang normal bila satu parameter)" });
	const ch = g.createDiv("mp-k-chips");
	const COLORS = ["#ef4444", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777"];
	s.sel = s.sel.filter((k) => avail.some((p) => p.k === k));
	if (!s.sel.length && avail.length) s.sel = [avail[0].k];
	for (const p of avail) { const b = ch.createEl("button", { cls: "mp-k-chip" + (s.sel.includes(p.k) ? " is-on" : ""), text: p.l }); b.onclick = () => { s.sel = s.sel.includes(p.k) ? s.sel.filter((x) => x !== p.k) : [...s.sel, p.k].slice(-4); save(hub); hub.renderPage(); }; }
	const sel = LABP.filter((p) => s.sel.includes(p.k));
	if (sel.length === 1) { const p = sel[0]; const [lo, hi] = range(p, pt.sex); lineChart(g, [{ name: p.l, color: COLORS[0], pts: E.filter((e) => e.v[p.k] !== undefined).map((e) => [e.t, e.v[p.k]]) }], { band: lo !== undefined && hi !== undefined ? [lo, hi] : undefined, xFmt: (x) => new Date(x).toLocaleDateString("id-ID", { day: "numeric", month: "short" }), yFmt: (y) => fmtN(y, p.d) }); }
	else if (sel.length > 1) {
		// normalisasi: % dari batas atas normal agar bisa dibandingkan
		lineChart(g, sel.map((p, i) => ({ name: `${p.l} (% batas atas)`, color: COLORS[i % COLORS.length], pts: E.filter((e) => e.v[p.k] !== undefined).map((e) => [e.t, (e.v[p.k] / (range(p, pt.sex)[1] || 1)) * 100] as [number, number]) })), { band: [0, 100], xFmt: (x) => new Date(x).toLocaleDateString("id-ID", { day: "numeric", month: "short" }), yFmt: (y) => fmtN(y, 0) + "%" });
	}
	// tabel
	const t = card(el, { title: "Tabel hasil", icon: "table" });
	const wrap = t.createDiv("mp-k-tablewrap");
	const tbl = wrap.createEl("table", { cls: "mp-k-table mp-lt-table" });
	const hr = tbl.createEl("thead").createEl("tr"); hr.createEl("th", { text: "Parameter" });
	const cols = E.slice(-8);
	for (const e of cols) { const th = hr.createEl("th"); th.createDiv({ text: new Date(e.t).toLocaleDateString("id-ID", { day: "2-digit", month: "short" }) }); th.createDiv({ cls: "mp-k-muted", text: new Date(e.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) }); const x = th.createDiv(); iconBtn(x, "trash-2", "Hapus", async () => { if (await tanya("Hapus hasil lab ini?")) { s.labs[s.pid] = (s.labs[s.pid] ?? []).filter((y) => y.id !== e.id); save(hub); hub.renderPage(); } }); }
	const tb = tbl.createEl("tbody");
	for (const p of avail) {
		const tr = tb.createEl("tr"); const td0 = tr.createEl("td"); td0.createDiv({ cls: "mp-strong", text: p.l }); const [lo, hi] = range(p, pt.sex); td0.createDiv({ cls: "mp-k-muted", text: `${p.u}${lo !== undefined ? ` · ${fmtN(lo, p.d)}–${fmtN(hi!, p.d)}` : ""}` });
		let prev: number | undefined;
		for (const e of cols) {
			const v = e.v[p.k]; const td = tr.createEl("td");
			if (v === undefined) { td.setText("–"); continue; }
			const f2 = flag(p, v, pt.sex); td.addClass("mp-lt-v"); if (f2) td.addClass(f2 === "H" ? "is-hi" : "is-lo");
			td.setText(fmtN(v, p.d) + (prev !== undefined ? (v > prev ? " ↑" : v < prev ? " ↓" : "") : ""));
			prev = v;
		}
	}
	badge(el, "Ringkasan tren otomatis tampil di SBAR (Jaga) dan PDF CPPT pasien ini", "teal");
}
