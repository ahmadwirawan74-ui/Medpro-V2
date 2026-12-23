/**
 * MedPro 1.2 — Kode ICD-10 (WHO 2019, ±12.000 kode), ICD-9-CM tindakan, & penanda Formularium Nasional.
 * Pencarian bahasa Indonesia (nama penyakit MedPro + kamus) maupun Inggris/kode; kode bisa langsung masuk CPPT & disalin ke resep.
 */
import { strFromU8, unzlibSync } from "fflate";
import ICDBIN from "../assets/icd.bin";
import type { HubView } from "./hub-view";
import { FORNAS, FORNAS_INFO, FornasLv, ICD9, ID_EN } from "./f-icd-data";
import { badge, card, copy, empty, iconBtn, note, pageHead, save, searchBox, select, store, tabs } from "./kit";
import { DISEASES } from "./med-dis";
import { cpptPrefill } from "./med-cppt";
import { allDrugs, openDrug } from "./medis";
import { openDisease } from "./medis3";
import { nrm } from "./med-ui";
import { ambilTab } from "./f9/galeri";
import { pohonIcd } from "./f9/icdpohon";

interface IcdData { v: string; chapters: [string, string, string, string][]; codes: [string, string, number][] }
let ICD: IcdData | null = null;
export function icd(): IcdData { if (!ICD) ICD = JSON.parse(strFromU8(unzlibSync(ICDBIN))) as IcdData; return ICD; }
export const icdTitle = (code: string) => icd().codes.find((c) => c[0] === code)?.[1];

export interface IS { fornas: Record<string, FornasLv | "x">; fav: string[]; recent: string[] }
const ui = { tab: "icd10", q: "", q9: "", qf: "", ch: -1, g9: "", lv: "" as string };
const is = (hub: HubView) => store<IS>(hub, "icd", () => ({ fornas: {}, fav: [], recent: [] }));
export const fornasOf = (hub: HubView, id: string): FornasLv | "x" => is(hub).fornas[id] ?? FORNAS[id] ?? "";

/** Cari ICD-10: kode, judul Inggris, nama penyakit Indonesia (database MedPro), kamus Indonesia→Inggris. */
export function icdSearch(q0: string, max = 60): { code: string; title: string; id?: string; ch: number }[] {
	const q = nrm(q0); if (q.length < 2) return [];
	const D = icd();
	const out = new Map<string, { code: string; title: string; id?: string; ch: number; s: number }>();
	const codeQ = q0.trim().toUpperCase().replace(/\s/g, "");
	if (/^[A-Z]\d/.test(codeQ)) for (const [c, t, ch] of D.codes) if (c.replace(".", "").startsWith(codeQ.replace(".", ""))) out.set(c, { code: c, title: t, ch, s: 100 - c.length });
	const terms = [q, ...ID_EN.filter(([i]) => q.includes(i) || i.includes(q)).map(([, e]) => e.toLowerCase())];
	for (const d of DISEASES) if (d.icd && (nrm(d.name + " " + (d.en ?? "")).includes(q) || terms.slice(1).some((t) => t.length > 3 && (d.en ?? "").toLowerCase().includes(t)))) for (const c of d.icd.split(/[,;/ ]+/).filter((x) => /^[A-Z]\d/.test(x))) { const t = D.codes.find((x) => x[0] === c); out.set(c, { code: c, title: t?.[1] ?? d.en ?? "", id: d.id, ch: t?.[2] ?? -1, s: 90 }); }
	for (const [c, t, ch] of D.codes) {
		const tl = t.toLowerCase();
		for (const term of terms) { if (term.length > 2 && tl.includes(term)) { const s = (tl.startsWith(term) ? 52 : 44) - t.length * 0.06 - (c.includes(".") ? 3 : 0) + (/unspecified|primary|essential/.test(tl) ? 2 : 0); const ex = out.get(c); if (!ex || ex.s < s) out.set(c, { code: c, title: t, ch, s, id: ex?.id }); break; } }
	}
	return [...out.values()].sort((a, b) => b.s - a.s || a.code.localeCompare(b.code)).slice(0, max);
}

export function renderIcd(hub: HubView, el: HTMLElement) {
	if (ambilTab(hub, "micd") === "pohon") ui.tab = "pohon";
	const s = is(hub);
	pageHead(el, { icon: "file-badge", title: "Kode ICD & Fornas", sub: "Cari kode diagnosis ICD-10 (WHO 2019) dan tindakan ICD-9-CM untuk klaim BPJS, plus penanda obat Formularium Nasional dan tingkat faskesnya", color: "#4f46e5" });
	tabs(el, [{ id: "icd10", label: "ICD-10 diagnosis", icon: "stethoscope" }, { id: "pohon", label: "Pohon kode", icon: "list-tree" }, { id: "icd9", label: "ICD-9-CM tindakan", icon: "hand" }, { id: "fornas", label: "Fornas", icon: "pill" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "icd10") icd10(hub, el, s);
	else if (ui.tab === "pohon") pohonIcd(hub, el.createDiv(), s);
	else if (ui.tab === "icd9") icd9(hub, el);
	else fornas(hub, el, s);
}
function codeRow(hub: HubView, el: HTMLElement, s: IS, code: string, title: string, id?: string, ch?: number) {
	const r = el.createDiv("mp-icd-row");
	r.createSpan({ cls: "mp-icd-code", text: code });
	const t = r.createDiv("mp-icd-t");
	t.createDiv({ cls: "mp-icd-title", text: id ? DISEASES.find((d) => d.id === id)?.name ?? title : title });
	if (id) t.createDiv({ cls: "mp-k-muted", text: title });
	else if (ch !== undefined && ch >= 0) t.createDiv({ cls: "mp-k-muted", text: icd().chapters[ch]?.[2] ?? "" });
	const a = r.createDiv("mp-icd-a");
	iconBtn(a, s.fav.includes(code) ? "star" : "star-off", "Favorit", () => { s.fav = s.fav.includes(code) ? s.fav.filter((x) => x !== code) : [code, ...s.fav]; save(hub); hub.renderPage(); }, s.fav.includes(code) ? "is-on" : "");
	iconBtn(a, "copy", "Salin", () => { void copy(`${code} — ${title}`, "Kode disalin"); s.recent = [code, ...s.recent.filter((x) => x !== code)].slice(0, 15); save(hub); });
	iconBtn(a, "clipboard-plus", "Masukkan ke CPPT", () => { s.recent = [code, ...s.recent.filter((x) => x !== code)].slice(0, 15); save(hub); cpptPrefill(hub, { dx: [{ name: id ? DISEASES.find((d) => d.id === id)!.name : title, icd: code, id }], a: `${id ? DISEASES.find((d) => d.id === id)!.name : title} (${code})` }); });
	if (id) iconBtn(a, "book-open", "Materi penyakit", () => openDisease(hub, id));
}
function icd10(hub: HubView, el: HTMLElement, s: IS) {
	searchBox(el, "Cari: nama penyakit (Indonesia/Inggris) atau kode, mis. tifoid, darah tinggi, J18, luka bakar", ui.q, (q) => { ui.q = q; draw(); });
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		const D = icd();
		if (ui.q.trim().length >= 2) {
			const hits = icdSearch(ui.q);
			if (!hits.length) { body.createDiv({ cls: "mp-k-muted", text: "Tidak ditemukan. Coba istilah Inggris atau kode." }); return; }
			const c = card(body, { title: `${hits.length} hasil`, icon: "search" });
			for (const h of hits) codeRow(hub, c, s, h.code, h.title, h.id, h.ch);
			return;
		}
		if (s.fav.length) { const c = card(body, { title: "Favorit", icon: "star" }); for (const code of s.fav) codeRow(hub, c, s, code, icdTitle(code) ?? "", DISEASES.find((d) => d.icd === code)?.id); }
		if (s.recent.length) { const c = card(body, { title: "Terakhir dipakai", icon: "history" }); for (const code of s.recent.slice(0, 8)) codeRow(hub, c, s, code, icdTitle(code) ?? ""); }
		const c = card(body, { title: "Telusuri per bab", icon: "book", sub: D.v });
		const sel = select(c, "Bab", [["-1", "— Pilih bab —"], ...D.chapters.map(([r, , id, rg], i) => [String(i), `${r}. ${id} (${rg})`] as [string, string])], String(ui.ch), (v) => { ui.ch = +v; draw(); });
		sel.addClass("mp-icd-chsel");
		if (ui.ch >= 0) { const list = D.codes.filter((x) => x[2] === ui.ch && !x[0].includes(".")); for (const [code, t] of list.slice(0, 400)) codeRow(hub, c, s, code, t, undefined, ui.ch); if (list.length > 400) c.createDiv({ cls: "mp-k-muted", text: "Gunakan pencarian untuk subkategori." }); }
		note(body, "ICD-10 versi WHO 2019 (judul resmi berbahasa Inggris). BPJS/INA-CBG memakai ICD-10 WHO 2010 & ICD-9-CM 2010 — perbedaan versi kecil; ikuti juga aturan koding dari koder RS.", "blue");
	};
	draw();
}
function icd9(hub: HubView, el: HTMLElement) {
	searchBox(el, "Cari tindakan (jahit, infus, kateter, nebulisasi, SC, EKG…) atau kode", ui.q9, (q) => { ui.q9 = q; draw(); });
	const groups = ["", ...new Set(ICD9.map((x) => x[2]))];
	const chips = el.createDiv("mp-k-chips");
	for (const g of groups) { const b = chips.createEl("button", { cls: "mp-k-chip" + (ui.g9 === g ? " is-on" : ""), text: g || "Semua" }); b.onclick = () => { ui.g9 = g; chips.querySelectorAll(".mp-k-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; }
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		const q = nrm(ui.q9);
		const list = ICD9.filter(([c, t, g]) => (!ui.g9 || g === ui.g9) && (!q || nrm(c + " " + t).includes(q) || c.startsWith(ui.q9.trim())));
		const c = card(body, { title: `${list.length} tindakan`, icon: "hand" });
		for (const [code, t, g] of list) {
			const r = c.createDiv("mp-icd-row");
			r.createSpan({ cls: "mp-icd-code is-9", text: code });
			const tt = r.createDiv("mp-icd-t"); tt.createDiv({ cls: "mp-icd-title", text: t }); tt.createDiv({ cls: "mp-k-muted", text: g });
			const a = r.createDiv("mp-icd-a");
			iconBtn(a, "copy", "Salin", () => void copy(`${code} — ${t}`, "Kode disalin"));
		}
	};
	draw();
	note(el, "Daftar ICD-9-CM tindakan yang sering dipakai di layanan primer & RS (bukan daftar lengkap ±3.900 kode). Konfirmasi dengan koder/rekam medis.", "blue");
}
function fornas(hub: HubView, el: HTMLElement, s: IS) {
	note(el, "Status Fornas berdasarkan Fornas 2023 sejauh dapat dipastikan; tidak semua obat sudah diverifikasi. Ketuk status untuk mengoreksi sesuai faskes/RS Anda (tersimpan di perangkat ini).", "amber");
	searchBox(el, "Cari obat…", ui.qf, (q) => { ui.qf = q; draw(); });
	const chips = el.createDiv("mp-k-chips");
	for (const [v, l] of [["", "Semua"], ["FKTP", "FKTP"], ["FKRTL", "FKRTL"], ["Program", "Program"], ["?", "Belum diverifikasi"]]) { const b = chips.createEl("button", { cls: "mp-k-chip" + (ui.lv === v ? " is-on" : ""), text: l }); b.onclick = () => { ui.lv = v; chips.querySelectorAll(".mp-k-chip").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); draw(); }; }
	const lg = el.createDiv("mp-k-chips");
	for (const v of Object.values(FORNAS_INFO)) { const b = badge(lg, v.label); b.style.color = v.color; b.style.borderColor = v.color; b.title = v.desc; }
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		const q = nrm(ui.qf);
		const drugs = allDrugs(hub.plugin).filter((d) => !q || nrm(d.name + " " + (d.alias ?? []).join(" ") + " " + d.cls).includes(q)).filter((d) => { const f = fornasOf(hub, d.id); return !ui.lv || (ui.lv === "?" ? !f : f === ui.lv); });
		const rows = drugs.slice(0, 300);
		const wrap = body.createDiv("mp-k-tablewrap");
		const t = wrap.createEl("table", { cls: "mp-k-table" });
		const hr = t.createEl("thead").createEl("tr"); for (const h of ["Obat", "Golongan", "Status Fornas", ""]) hr.createEl("th", { text: h });
		const tb = t.createEl("tbody");
		for (const d of rows) {
			const tr = tb.createEl("tr");
			const n = tr.createEl("td"); const a = n.createEl("a", { text: d.name, cls: "mp-strong" }); a.onclick = () => openDrug(hub, d.id);
			tr.createEl("td", { text: d.cls, cls: "mp-k-muted" });
			const st = tr.createEl("td");
			const f = fornasOf(hub, d.id);
			const sel = st.createEl("select", { cls: "mp-k-in mp-k-sel mp-fornas-sel" });
			for (const [v, l] of [["", "Belum diverifikasi"], ["FKTP", "Fornas · FKTP"], ["FKRTL", "Fornas · FKRTL"], ["Program", "Obat program"], ["x", "Tidak di Fornas"]]) { const o = sel.createEl("option", { text: l, value: v }); if (v === f) o.selected = true; }
			if (f && f !== "x") sel.style.color = FORNAS_INFO[f].color;
			sel.onchange = () => { s.fornas[d.id] = sel.value as FornasLv | "x"; save(hub); draw(); };
			const ac = tr.createEl("td");
			if (s.fornas[d.id] !== undefined) iconBtn(ac, "rotate-ccw", "Kembalikan ke bawaan", () => { delete s.fornas[d.id]; save(hub); draw(); });
		}
		if (!rows.length) empty(body, "pill", "Tidak ada obat yang cocok");
	};
	draw();
}
