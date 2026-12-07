/**
 * MedPro 3.8 — Komponen bersama segmen IGD & Poli: cari/tambah pasien, form tanda vital dengan skor peringatan dini
 * langsung, pemilih diagnosis ICD-10, cincin progres, dan halaman rekap harian/bulanan.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { DISEASES } from "./med-dis";
import type { CpptDx, CpptPatient } from "./med-cppt";
import { nrm } from "./med-ui";
import { btn, copy, fmtN, isoDay } from "./kit";
import { Dispo, DISPO_NAME, Ews, KVit, POLI_NAME, TRI, ageText, dur, findPatients, ks, news2, pews, rekap, rekapCsv, rekapRange, rekapText, shareWa, sv } from "./klinik";

// ------------------------------------------------------------------ cincin progres (SVG)
export function ring(el: HTMLElement, frac: number, color: string, label: string, sub = "", size = 64): HTMLElement {
	const w = el.createDiv("mp-kl-ring");
	w.style.setProperty("--rc", color);
	w.style.width = w.style.height = size + "px";
	const r = 26, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
	w.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="mp-kl-ring-bg"/><circle cx="32" cy="32" r="${r}" class="mp-kl-ring-fg" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - f)).toFixed(1)}"/></svg>`;
	const t = w.createDiv("mp-kl-ring-t");
	t.createDiv({ cls: "mp-kl-ring-v", text: label });
	if (sub) t.createDiv({ cls: "mp-kl-ring-s", text: sub });
	return w;
}
export function setRing(w: HTMLElement, frac: number, label?: string, color?: string) {
	const fg = w.querySelector<SVGCircleElement>(".mp-kl-ring-fg"); if (!fg) return;
	const c = 2 * Math.PI * 26; fg.setAttribute("stroke-dashoffset", (c * (1 - Math.max(0, Math.min(1, frac)))).toFixed(1));
	if (label !== undefined) w.querySelector(".mp-kl-ring-v")?.setText(label);
	if (color) w.style.setProperty("--rc", color);
}

// ------------------------------------------------------------------ chip skor
export const TONE_C: Record<string, string> = { green: "#16a34a", amber: "#d97706", red: "#dc2626" };
export function ewsChip(el: HTMLElement, e: Ews | null, big = false): HTMLElement {
	const c = el.createSpan({ cls: "mp-kl-ews" + (big ? " is-big" : "") + (e ? " is-" + e.tone : " is-none") });
	c.createSpan({ cls: "mp-kl-ews-k", text: e?.kind ?? "EWS" });
	c.createSpan({ cls: "mp-kl-ews-v", text: e ? String(e.score) : "–" });
	if (e) c.setAttr("title", e.label);
	return c;
}

// ------------------------------------------------------------------ cari / tambah pasien
export interface NewPt { name: string; sex: "L" | "P" | ""; age: string; allergy: string; pid: string }
export function patientField(hub: HubView, el: HTMLElement, f: NewPt, onChange: () => void) {
	const w = el.createDiv("mp-kl-ptf");
	const r1 = w.createDiv("mp-kl-ptf-r");
	const nameBox = r1.createDiv("mp-kl-in mp-kl-grow");
	nameBox.createEl("label", { text: "Nama pasien" });
	const ni = nameBox.createEl("input", { type: "text", attr: { placeholder: "Ketik nama / no. RM (pasien lama muncul)" } }); ni.value = f.name;
	const sugg = w.createDiv("mp-kl-sugg");
	const linked = w.createDiv("mp-kl-linked");
	const r2 = w.createDiv("mp-kl-ptf-r");
	const sexB = r2.createDiv("mp-kl-sex");
	const age = inp(r2, "Umur", f.age, "mis. 35 th / 8 bln", (v) => { f.age = v; onChange(); }, "mp-kl-w110");
	const alg = inp(r2, "Alergi", f.allergy, "tidak ada", (v) => { f.allergy = v; onChange(); }, "mp-kl-grow");
	const drawSex = () => { sexB.empty(); for (const [k, l] of [["L", "♂ L"], ["P", "♀ P"]] as const) { const b = sexB.createEl("button", { cls: "mp-kl-pill" + (f.sex === k ? " is-on" : ""), text: l }); b.onclick = () => { f.sex = k; drawSex(); onChange(); }; } };
	drawSex();
	const drawLinked = () => {
		linked.empty();
		if (!f.pid) return;
		const t = linked.createDiv("mp-kl-linked-t"); setIcon(t.createSpan(), "user-check"); t.createSpan({ text: "Pasien lama — riwayat & data tersambung" });
		const x = linked.createEl("button", { cls: "mp-kl-x", text: "✕ bukan" }); x.onclick = () => { f.pid = ""; drawLinked(); onChange(); };
	};
	const drawSugg = () => {
		sugg.empty();
		if (f.pid) return;
		for (const p of findPatients(hub, ni.value)) {
			const b = sugg.createEl("button", { cls: "mp-kl-sugg-i" });
			b.createSpan({ cls: "mp-kl-sugg-n", text: p.name });
			b.createSpan({ cls: "mp-kl-sugg-m", text: `${p.sex || ""} ${ageText(p)} · RM ${p.rm}${p.allergy ? " · ⚠ " + p.allergy : ""}` });
			b.onclick = () => { pick(p); };
		}
	};
	const pick = (p: CpptPatient) => {
		f.pid = p.id; f.name = p.name; f.sex = p.sex; f.age = ageText(p) || p.age; f.allergy = p.allergy;
		ni.value = p.name; (age as HTMLInputElement).value = f.age; (alg as HTMLInputElement).value = f.allergy; drawSex(); drawSugg(); drawLinked(); onChange();
	};
	ni.oninput = () => { f.name = ni.value; if (f.pid) { f.pid = ""; drawLinked(); } drawSugg(); onChange(); };
	drawLinked();
	return w;
}
export function inp(el: HTMLElement, label: string, val: string, ph: string, on: (v: string) => void, cls = "", type = "text"): HTMLInputElement {
	const b = el.createDiv("mp-kl-in " + cls);
	b.createEl("label", { text: label });
	const i = b.createEl("input", { type, attr: { placeholder: ph, inputmode: type === "num" ? "decimal" : "text" } });
	if (type === "num") i.type = "text";
	i.value = val; i.oninput = () => on(i.value);
	return i;
}

// ------------------------------------------------------------------ tanda vital
const VF: [keyof KVit, string, string, string][] = [["td", "TD", "mmHg", "120/80"], ["n", "Nadi", "x/m", "88"], ["rr", "RR", "x/m", "20"], ["s", "Suhu", "°C", "36,8"], ["spo2", "SpO₂", "%", "98"], ["gcs", "GCS", "", "15"], ["gds", "GDS", "mg/dL", ""], ["nyeri", "Nyeri", "/10", ""], ["bb", "BB", "kg", ""]];
export function vitForm(el: HTMLElement, ageY: number, onAdd: (v: KVit) => void, o: { compact?: boolean; title?: string } = {}) {
	const d: KVit = { t: 0, avpu: "A" };
	const w = el.createDiv("mp-kl-vf" + (o.compact ? " is-compact" : ""));
	const g = w.createDiv("mp-kl-vf-g");
	const live = w.createDiv("mp-kl-vf-live");
	const upd = () => {
		live.empty();
		const any = d.rr || d.spo2 || d.n || d.td || d.s;
		if (!any) { live.createSpan({ cls: "mp-kl-muted", text: "Skor peringatan dini muncul saat diisi" }); return; }
		const e = ageY < 16 ? pews({ ...d, t: 0 }, ageY) : news2({ ...d, t: 0 });
		ewsChip(live, e); live.createSpan({ cls: "mp-kl-vf-lab is-" + e.tone, text: e.label });
	};
	for (const [k, l, u, ph] of VF) {
		const b = g.createDiv("mp-kl-vf-i");
		b.createEl("label", { text: l });
		const i = b.createEl("input", { type: "text", attr: { placeholder: ph, inputmode: k === "td" ? "numeric" : "decimal" } });
		if (u) b.createSpan({ cls: "mp-kl-vf-u", text: u });
		i.oninput = () => {
			const raw = i.value.trim();
			if (k === "td") d.td = raw || undefined;
			else { const n = parseFloat(raw.replace(",", ".")); (d as unknown as Record<string, number | undefined>)[k] = isFinite(n) ? n : undefined; }
			bad(b, k, d); upd();
		};
	}
	const r = w.createDiv("mp-kl-vf-r");
	const o2 = r.createEl("button", { cls: "mp-kl-pill", text: "O₂ tambahan" });
	o2.onclick = () => { d.o2 = !d.o2; o2.toggleClass("is-on", !!d.o2); upd(); };
	const av = r.createDiv("mp-kl-avpu");
	av.createSpan({ cls: "mp-kl-muted", text: "AVPU" });
	for (const k of ["A", "C", "V", "P", "U"] as const) {
		const b = av.createEl("button", { cls: "mp-kl-pill is-sm" + (d.avpu === k ? " is-on" : ""), text: k, attr: { title: { A: "Alert", C: "Confusion (bingung baru)", V: "Respons suara", P: "Respons nyeri", U: "Tidak respons" }[k] } });
		b.onclick = () => { d.avpu = k; av.querySelectorAll(".mp-kl-pill").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); upd(); };
	}
	const add = r.createEl("button", { cls: "mp-kl-cta", text: "＋ Simpan TTV" });
	add.onclick = () => {
		if (!d.td && !d.n && !d.rr && !d.spo2 && !d.s && !d.gds && !d.bb) return;
		onAdd({ ...d, t: Date.now() });
	};
	upd();
	return w;
}
function bad(b: HTMLElement, k: keyof KVit, d: KVit) {
	const v = d[k] as number | undefined;
	let x = false;
	if (k === "td" && d.td) { const [s, di] = d.td.split("/").map((n) => parseInt(n, 10)); x = s < 90 || s >= 180 || di >= 110; }
	else if (v !== undefined) x = ({ n: v < 50 || v > 120, rr: v < 10 || v > 24, s: v < 35.5 || v >= 38.5, spo2: v < 94, gcs: v < 13, gds: v < 70 || v > 300, nyeri: v >= 7 } as Record<string, boolean>)[k] ?? false;
	b.toggleClass("is-bad", x);
}

// ------------------------------------------------------------------ diagnosis
export function dxPicker(el: HTMLElement, list: CpptDx[], onChange: () => void, ph = "Cari diagnosis / ICD-10 (mis. ISPA, J06, hipertensi)") {
	const w = el.createDiv("mp-kl-dxp");
	const chips = w.createDiv("mp-kl-dxp-chips");
	const box = w.createDiv("mp-kl-dxp-box");
	const i = box.createEl("input", { type: "text", attr: { placeholder: ph } });
	const sug = w.createDiv("mp-kl-sugg");
	const drawChips = () => {
		chips.empty();
		list.forEach((d, idx) => {
			const c = chips.createSpan("mp-kl-dxp-chip" + (idx === 0 ? " is-main" : ""));
			if (d.icd) c.createSpan({ cls: "mp-kl-dxp-icd", text: d.icd });
			c.createSpan({ text: d.name });
			const x = c.createEl("button", { text: "✕", attr: { "aria-label": "Hapus" } }); x.onclick = () => { list.splice(idx, 1); drawChips(); onChange(); };
		});
	};
	const search = () => {
		sug.empty();
		const q = nrm(i.value); if (q.length < 2) return;
		const up = i.value.trim().toUpperCase();
		const hits = DISEASES.filter((d) => nrm(d.name).includes(q) || (d.en && nrm(d.en).includes(q)) || (d.icd && d.icd.toUpperCase().startsWith(up))).slice(0, 7);
		for (const d of hits) {
			const b = sug.createEl("button", { cls: "mp-kl-sugg-i" });
			b.createSpan({ cls: "mp-kl-sugg-n", text: d.name });
			b.createSpan({ cls: "mp-kl-sugg-m", text: d.icd ?? "" });
			b.onclick = () => { if (!list.some((x) => x.name === d.name)) list.push({ name: d.name, icd: d.icd ?? "", id: d.id }); i.value = ""; sug.empty(); drawChips(); onChange(); };
		}
		const free = sug.createEl("button", { cls: "mp-kl-sugg-i is-free" });
		free.createSpan({ cls: "mp-kl-sugg-n", text: `＋ Tambah “${i.value.trim()}” sebagai teks` });
		free.onclick = () => { list.push({ name: i.value.trim(), icd: "" }); i.value = ""; sug.empty(); drawChips(); onChange(); };
	};
	i.oninput = search;
	drawChips();
	return w;
}

// ------------------------------------------------------------------ chip pilihan
export function chips(el: HTMLElement, items: string[], on: string[] | ((t: string) => boolean), click: (t: string) => void, cls = ""): HTMLElement {
	const w = el.createDiv("mp-kl-chips " + cls);
	for (const t of items) {
		const isOn = Array.isArray(on) ? on.includes(t) : on(t);
		const b = w.createEl("button", { cls: "mp-kl-chip" + (isOn ? " is-on" : ""), text: t });
		b.onclick = () => { click(t); b.toggleClass("is-on", Array.isArray(on) ? on.includes(t) : on(t)); };
	}
	return w;
}
export function sect(el: HTMLElement, emoji: string, title: string, sub = "", cls = ""): HTMLElement {
	const c = el.createDiv("mp-kl-sec " + cls);
	const h = c.createDiv("mp-kl-sec-h");
	h.createSpan({ cls: "mp-kl-sec-e", text: emoji });
	const t = h.createDiv("mp-kl-sec-tt");
	t.createDiv({ cls: "mp-kl-sec-t", text: title });
	if (sub) t.createDiv({ cls: "mp-kl-sec-s", text: sub });
	return c;
}
export function flash(b: HTMLElement) { b.addClass("is-flash"); window.setTimeout(() => b.removeClass("is-flash"), 700); }

// ------------------------------------------------------------------ rekap
export function renderRekap(hub: HubView, el: HTMLElement, fixedUnit?: "igd" | "poli") {
	const s = ks(hub);
	const unit = fixedUnit ?? s.rekU;
	const top = el.createDiv("mp-kl-rek-top");
	const per = top.createDiv("mp-kl-seg");
	for (const [k, l] of [["hari", "Hari ini"], ["7", "7 hari"], ["bulan", "Bulanan"]] as const) {
		const b = per.createEl("button", { cls: "mp-kl-seg-b" + (s.rekP === k ? " is-on" : ""), text: l }); b.onclick = () => { s.rekP = k; sv(hub); hub.renderPage(); };
	}
	if (s.rekP === "bulan") {
		const m = top.createEl("input", { type: "month", cls: "mp-kl-month" });
		const now = new Date(); m.value = s.rekM || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
		m.onchange = () => { s.rekM = m.value; sv(hub); hub.renderPage(); };
	}
	if (!fixedUnit) {
		const u = top.createDiv("mp-kl-seg");
		for (const [k, l] of [["semua", "Semua"], ["igd", "IGD"], ["poli", "Poli"]] as const) { const b = u.createEl("button", { cls: "mp-kl-seg-b" + (s.rekU === k ? " is-on" : ""), text: l }); b.onclick = () => { s.rekU = k; sv(hub); hub.renderPage(); }; }
	}
	const [from, to, label] = rekapRange(s.rekP, s.rekM);
	const r = rekap(hub, from, to, unit);
	el.createDiv({ cls: "mp-kl-rek-label", text: label });
	const kp = el.createDiv("mp-kl-kpis");
	const kpi = (e: string, v: string, l: string, c: string) => { const k = kp.createDiv("mp-kl-kpi"); k.style.setProperty("--kc", c); k.createDiv({ cls: "mp-kl-kpi-e", text: e }); k.createDiv({ cls: "mp-kl-kpi-v", text: v }); k.createDiv({ cls: "mp-kl-kpi-l", text: l }); };
	kpi("👥", String(r.n), "Kunjungan", "#0ea5e9");
	if (unit !== "poli") kpi("🚨", String(r.igd), "IGD", "#dc2626");
	if (unit !== "igd") kpi("🏥", String(r.poli), "Poli", "#16a34a");
	kpi("🚑", String(r.rujuk), "Rujukan", "#7c3aed");
	if (unit !== "poli" && r.los) kpi("⏱️", dur(r.los), "Rerata di IGD", "#f59e0b");
	if (unit !== "igd" && r.wait) kpi("⌛", dur(r.wait), "Rerata tunggu poli", "#0d9488");
	if (!r.n) {
		const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "📭" }); e.createDiv({ text: "Belum ada kunjungan pada periode ini." }); e.createDiv({ cls: "mp-kl-muted", text: "Data rekap terisi otomatis dari pasien IGD & Poli yang dicatat." });
		return;
	}
	if (unit !== "poli" && r.igd) {
		const c = sect(el, "🎨", "Proporsi triase", `${r.igd} pasien IGD`);
		const bar = c.createDiv("mp-kl-stack");
		r.tri.forEach((n, i) => { if (!n) return; const sgm = bar.createDiv("mp-kl-stack-s"); sgm.style.flex = String(n); sgm.style.background = TRI[i].c; sgm.setText(String(n)); sgm.setAttr("title", TRI[i].l); });
		const lg = c.createDiv("mp-kl-legend"); TRI.forEach((t, i) => { const x = lg.createSpan(); x.createSpan({ cls: "mp-kl-dot" }).style.background = t.c; x.createSpan({ text: `${t.l} (${r.tri[i]})` }); });
		if (Object.keys(r.dispo).length) {
			const d = sect(el, "🚪", "Disposisi");
			const max = Math.max(...Object.values(r.dispo));
			for (const [k, n] of Object.entries(r.dispo)) bars(d, DISPO_NAME[k as Dispo], n, max, "#0ea5e9");
		}
	}
	if (unit !== "igd" && Object.keys(r.poliN).length) {
		const d = sect(el, "🏥", "Kunjungan per poli");
		const max = Math.max(...Object.values(r.poliN));
		for (const [k, n] of Object.entries(r.poliN)) bars(d, POLI_NAME[k] ?? k, n, max, "#16a34a");
	}
	const dx = sect(el, "🏷️", "10 besar diagnosis (ICD-10)", "Untuk laporan LB1 / laporan bulanan");
	if (!r.dx.length) dx.createDiv({ cls: "mp-kl-muted", text: "Belum ada diagnosis tercatat." });
	const mx = r.dx[0]?.[2] ?? 1;
	r.dx.slice(0, 10).forEach((d, i) => bars(dx, `${i + 1}. ${d[1] ? d[1] + " · " : ""}${d[0]}`, d[2], mx, "#f97316"));
	if (r.proc.length) {
		const p = sect(el, "🛠️", "Tindakan (ICD-9-CM)");
		const m2 = r.proc[0][2];
		r.proc.slice(0, 10).forEach((d) => bars(p, `${d[1] ? d[1] + " · " : ""}${d[0]}`, d[2], m2, "#7c3aed"));
	}
	const act = el.createDiv("mp-kl-actions");
	const txt = rekapText(r, label, unit);
	btn(act, "Salin laporan", "copy", () => void copy(txt), "primary");
	btn(act, "Kirim WA", "send", () => void shareWa(txt), "soft");
	btn(act, "Unduh CSV (Excel)", "file-spreadsheet", () => {
		const csv = rekapCsv(hub, from, to, unit);
		const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = `rekap-${unit}-${isoDay()}.csv`; a.click();
	}, "soft");
}
function bars(el: HTMLElement, label: string, n: number, max: number, color: string) {
	const r = el.createDiv("mp-kl-hb");
	r.createDiv({ cls: "mp-kl-hb-l", text: label });
	const t = r.createDiv("mp-kl-hb-t"); const f = t.createDiv("mp-kl-hb-f"); f.style.width = `${Math.max(4, (n / max) * 100)}%`; f.style.background = color;
	r.createDiv({ cls: "mp-kl-hb-n", text: fmtN(n, 0) });
}
