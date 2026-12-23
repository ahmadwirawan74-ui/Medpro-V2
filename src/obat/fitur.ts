/**
 * Kemampuan Obat 6.x–8.x dengan komponen asli 5.13: dosis untuk pasien aktif, tabel dosis, status kelompok khusus, dan
 * laci "Konteks cepat". Aturan tampilan: dosis, satuan, rute, frekuensi, dan batas maksimal selalu ditulis utuh;
 * dewasa & anak dipisah; tingkat keparahan selalu ikon + teks + warna. Data yang tidak ada ditulis "belum ada data".
 */
import { setDosisTab } from "../f-dosis2";
import { PCAT, lactCat, pregCat, type PCat } from "../f-preg";
import type { HubView } from "../hub-view";
import type { Drug, Reg, Sev } from "../med-data";
import { SEV_INFO } from "../med-data";
import { ageText, amount, calc, ixOf, num, regParts } from "../med-engine";
import { allDrugs, calcDrug, med, prepOrder } from "../medis";
import { classOfDrug, membersOf } from "../medis2";
import { openDisease } from "../dz/keadaan";
import { addCompare } from "../obat-x";
import { usesOf } from "../obat54";
import { RACIK_DRUGS, racikWith } from "../racik";
import { RENAL } from "../rx-data";
import { PT, ptShort } from "../smart";
import { dsDrawer, dsIconBtn } from "../ui/ds";
import { status, type Tone } from "../ui/kit8";
import { btn } from "../util";
import { openDrug, setObatMode } from "./keadaan";

const PT_TONE: Record<PCat, Tone> = { pilih: "green", aman: "green", hati: "amber", hindari: "red", kontra: "red", khusus: "blue", na: "slate", nodata: "slate" };
const SEVT: Record<Sev, Tone> = { kontra: "red", mayor: "red", moderat: "amber", minor: "blue" };

/** Dosis untuk pasien aktif dari satu regimen (mesin yang sama dengan Kalkulator dosis). null = tidak berlaku. */
export function forPatient(hub: HubView, d: Drug, r: Reg): { t: string; s: string; w: string[] } | null {
	const pt = PT(hub); if (!pt.setAt || r.who !== pt.type || r.kind === "text") return null; const c = calc(r, pt);
	if (c.steps) return { t: c.steps.map((s) => `${s.txt}: ${num(s.mg, c.unit)}`).join("; "), s: "", w: c.warns };
	if (!c.ok || !c.lo || !c.hi) return c.warns.length ? { t: "–", s: "", w: c.warns } : null;
	const a = num(c.lo.per), z = num(c.hi.per), pr = prepOrder(d, r, pt.type)[0], A = pr ? amount(pr, c.lo.per, c.unit) : null, B = pr && a !== z ? amount(pr, c.hi.per, c.unit) : null;
	return { t: `${a === z ? a : `${a}–${z}`} ${c.unit}${r.every ? ` ${r.every}` : ""}`, s: A && pr ? `${A.main}${B && B.main !== A.main ? ` sampai ${B.main}` : ""} (${pr.label})` : "", w: [...new Set([...c.warns, ...c.lo.capped, ...c.hi.capped])] };
}

/** Tabel dosis: satu baris per regimen, kolom dosis/frekuensi/maksimal terpisah. */
export function tabelDosis(hub: HubView, h: HTMLElement, d: Drug) {
	const pt = PT(hub), O = pt.setAt && pt.type === "anak" ? (["anak", "dewasa"] as const) : (["dewasa", "anak"] as const);
	for (const who of O) {
		const R = d.regs.map((r, i) => [r, i] as const).filter(([r]) => r.who === who), mine = !!pt.setAt && pt.type === who, s = h.createDiv("mp-dzx-tw mp-dgt"); s.createDiv({ cls: "mp-dzx-tt", text: who === "dewasa" ? "🧑 Dewasa" : "🧒 Anak" });
		if (!R.length) { s.createDiv({ cls: "mp-md-empty", text: who === "anak" ? "Tidak ada regimen anak di database. Jangan menyimpulkan dosis anak dari dosis dewasa." : "Tidak ada regimen dewasa di database." }); continue; }
		const t = s.createDiv("mp-dzx-ts").createEl("table", { cls: "mp-dzx-t mp-dgt-t", attr: { "data-no-hl": "" } }), hr = t.createEl("thead").createEl("tr"); for (const x of ["Indikasi", "Dosis", "Frekuensi", "Maksimal", "Rute", "Lama", ...(mine ? ["Untuk pasien ini"] : []), ""]) hr.createEl("th", { text: x, attr: { scope: "col" } }); const tb = t.createEl("tbody");
		for (const [r, i] of R) {
			const P = regParts(r), tr = tb.createEl("tr"), c = (l: string, cls = "") => tr.createEl("td", { cls, attr: { "data-l": l } }), a = tr.createEl("th", { attr: { scope: "row" } }); a.createDiv({ text: r.label }); if (r.minAge) a.createDiv({ cls: "mp-small mp-muted", text: `Usia minimal ${ageText(r.minAge)}` }); if (r.minKg) a.createDiv({ cls: "mp-small mp-muted", text: `BB di atas ${num(r.minKg)} kg` });
			const q = c("Dosis", "is-v"); for (const x of P.dose) q.createDiv({ text: x }); c("Frekuensi").setText(P.freq || "–"); const mx = c("Maksimal"); if (P.max.length) for (const x of P.max) mx.createDiv({ text: x }); else mx.setText("–"); c("Rute").setText(r.route || "–"); c("Lama").setText(r.dur || "–");
			if (mine) { const u = c("Untuk pasien ini", "is-u"), y = forPatient(hub, d, r); if (!y) u.setText("–"); else { u.createDiv({ cls: "mp-strong", text: y.t }); if (y.s) u.createDiv({ text: y.s }); for (const z of y.w) status(u, "amber", z); } }
			const g = c("", "is-g"); if (r.kind !== "text") dsIconBtn(g, "calculator", `Hitung ${r.label}`, () => calcDrug(hub, d.id, i), { size: "sm" }); if (r.note) tb.createEl("tr", { cls: "is-note" }).createEl("td", { text: r.note, attr: { colspan: mine ? "8" : "7" } });
		}
		if (mine) s.createDiv({ cls: "mp-dzx-tn", text: `Dihitung untuk ${ptShort(pt)}. Periksa kembali berat badan, fungsi ginjal, dan sediaan sebelum meresepkan.` });
	}
}

const khusus = (d: Drug): [string, Tone, string, string][] => { const P = pregCat(d), L = lactCat(d); return [["Kehamilan", PT_TONE[P], PCAT[P].l, "aman"], ["Menyusui", PT_TONE[L], PCAT[L].l, "aman"], ["Ginjal", d.renal || RENAL[d.id] ? "amber" : "slate", d.renal || RENAL[d.id] ? "Perlu penyesuaian" : "Tidak ada catatan khusus", "dosis"], ["Hati", d.hepar ? "amber" : "slate", d.hepar ? "Perlu perhatian" : "Tidak ada catatan khusus", "dosis"]]; };
/** Status kelompok khusus dalam satu baris (warna + ikon + teks). */
export function statusKhusus(h: HTMLElement, d: Drug) { const g = h.createDiv({ cls: "mp-dgk", attr: { role: "list", "aria-label": "Status kelompok khusus" } }); for (const [l, t, s] of khusus(d)) { const x = g.createDiv({ cls: "mp-dgk-i is-" + (t || "slate"), attr: { role: "listitem" } }); x.createDiv({ cls: "k", text: l }); status(x, t, s); } }

/** Laci "Konteks cepat" monografi: keamanan, interaksi dengan daftar, dipakai pada, segolongan, alat, catatan. */
export function konteksObat(hub: HubView, d: Drug, go: (t: string) => void) {
	dsDrawer(hub.contentEl, d.name, (h, close) => {
		const p = hub.plugin, m = med(p), all = allDrugs(p), pergi = (f: () => void) => () => { close(); f(); }, sec = (t: string) => { h.createDiv({ cls: "mp-dza-k", text: t }); return h.createDiv("mp-dzk"); };
		const row = (g: HTMLElement, l: string, t: Tone, s: string, on: () => void) => { const r = g.createEl("button", { cls: "mp-dzk-kv", attr: { type: "button" } }); r.createSpan({ text: l }); status(r, t, s); r.onclick = pergi(on); };
		const chip = (g: HTMLElement, t: string, on: () => void) => { const b = g.createEl("button", { cls: "mp-md-rchip is-link", text: t, attr: { type: "button" } }); b.onclick = pergi(on); };
		const k = sec("Keamanan sekilas"), ix = ixOf(d, all), big = ix.filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor").length; for (const [l, t, s, tab] of khusus(d)) row(k, l, t, s, () => go(tab)); row(k, "Interaksi berat", big ? "red" : "slate", big ? `${big} tercatat` : "Tidak tercatat di database", () => go("ix"));
		if (m.inter.length) { const g = sec("Dengan daftar cek interaksi"), H = ixOf(d, all.filter((x) => x.id !== d.id && m.inter.includes(x.id))); if (!H.length) status(g, "slate", "Tidak ada interaksi tercatat (bukan jaminan aman)"); for (const x of H.slice(0, 6)) { const r = g.createDiv("mp-dzk-r"); status(r, SEVT[x.rule.sev], `${SEV_INFO[x.rule.sev].label}: ${x.other.name}`); r.createDiv({ cls: "mp-small mp-muted", text: x.rule.act }); } }
		const U = [...usesOf(d)].sort((a, b) => b.rx.length - a.rx.length); if (U.length) { const g = sec(`Dipakai pada ${U.length} penyakit`).createDiv("mp-dz-links"); for (const u of U.slice(0, 10)) chip(g, u.rx.length ? `${u.x.name} · ${u.rx.length} resep` : u.x.name, () => openDisease(hub, u.x.id, "tx")); if (U.length > 10) chip(g, "Semua →", () => go("klinis")); }
		const c = classOfDrug(d), M = c ? membersOf(c, all).filter((x) => x.id !== d.id) : []; if (M.length) { const g = sec("Obat segolongan").createDiv("mp-dz-links"); for (const x of M.slice(0, 8)) chip(g, x.name, () => openDrug(hub, x.id)); chip(g, "⚖️ Bandingkan", () => { addCompare(hub, d.id); addCompare(hub, M[0].id); setObatMode(hub, "banding"); }); }
		const A = sec("Alat terkait").createDiv("mp-dz-links"); chip(A, "🧮 Hitung dosis", () => calcDrug(hub, d.id)); chip(A, "🫘 Ginjal & hati", () => { setDosisTab(hub, "ginjal"); hub.navigate("mdosis"); }); chip(A, "⚡ Cek interaksi", () => { if (!m.inter.includes(d.id)) { m.inter.push(d.id); p.requestSave(); } hub.navigate("medinter"); }); chip(A, "📈 Simulasi kadar obat", () => setObatMode(hub, "fk")); if (RACIK_DRUGS.has(d.id)) chip(A, "🧴 Racik salep", () => racikWith(hub, d.id));
		const n = sec("Catatan pribadi"), st = createDiv({ cls: "mp-small mp-muted" }), ta = n.createEl("textarea", { cls: "mp-md-note", attr: { rows: "4", placeholder: "Protokol RS, merek dan harga setempat, pengalaman klinis", "aria-label": "Catatan pribadi obat" } }); n.appendChild(st); ta.value = m.notes[d.id] ?? ""; let t = 0; ta.oninput = () => { st.setText("Menyimpan…"); window.clearTimeout(t); t = window.setTimeout(() => { if (ta.value.trim()) m.notes[d.id] = ta.value; else delete m.notes[d.id]; p.requestSave(); st.setText("Tersimpan"); }, 400); };
		btn(n, { text: "Buka tab Catatan", icon: "notebook-pen", cls: "mp-btn-ghost mp-btn-sm", onClick: pergi(() => go("note")) });
	});
}
