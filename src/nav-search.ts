/**
 * Pencarian universal MedPro (dipakai di beranda & jendela cari cepat Ctrl/Cmd+K):
 * halaman/alat (label, deskripsi, sinonim), penyakit, obat, pemeriksaan fisik, anatomi, lab, EKG, ICD-10, prosedur,
 * algoritma gawat darurat, dan pasien CPPT.
 */
import { bagianSearch } from "./bagian";
import { geoSearch } from "./geo/epi-card";
import { rnSearchHits } from "./rn/ui";
import { fold } from "./rn/match";
let DZF: string[] | null = null;
const foldedDz = () => (DZF ??= DISEASES.map((d) => ` ${fold(`${d.name} ${d.en ?? ""}`)} `));
let DZN: string[] | null = null;
const normDz = () => (DZN ??= DISEASES.map((d) => nrm(`${d.name} ${d.en ?? ""} ${d.icd ?? ""}`)));
let PFN: string[] | null = null;
const normPf = () => (PFN ??= PFM.map((x) => nrm(x.name + " " + x.steps.map((y) => y[0]).join(" "))));
let PGH: Map<Page, string> | null = null;
const pageHay = () => (PGH ??= new Map((Object.keys(PAGES) as Page[]).map((pg) => [pg, nrm(`${modName(pg)} ${PAGES[pg]!.label} ${PAGES[pg]!.desc} ${PAGE_KEYS[pg] ?? ""}`)])));
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES, PAGE_KEYS } from "./hub-view";
import { icdSearch } from "./f-icd";
import { PROCS } from "./f-proc-data";
import { openProc } from "./f-proc";
import { FLOWS } from "./f-emerg";
import { DISEASES } from "./med-dis";
import { searchDrugs } from "./med-engine";
import { PFM } from "./med-pf-skdi";
import { allDrugs, catOf, openDrug } from "./medis";
import { openDisease } from "./medis3";
import { openPfMat, pfGroup } from "./med-pfui";
import { cppt, cpptOpenPatient } from "./med-cppt";
import { nrm, sysColor } from "./med-ui";
import { anatSearch, openAnat } from "./med-anat";
import { REF } from "./med-lab";
import { RHYTHMS } from "./med-ekg";
import { intents } from "./smart";
import { ANTIDOTES } from "./med-ref";
import { openToxQuery } from "./medis2";
import { dsHighlight } from "./ui/ds";
import { medIcon, SYS_ICON } from "./ui/icons";
import { modColor, modIcon, modName } from "./shell/modul";
import { pvDisease, pvDrug } from "./shell/preview";

export interface Hit { t: string; s: string; ic: string; c: string; go: () => void; svg?: string; /** 8.0: ikon dua nada, kode (ICD/kompetensi) & pratinjau di palet */ med?: string; code?: string; pv?: (el: HTMLElement) => void }
export type Group = [string, Hit[]];

/** Cari halaman/alat berdasarkan label, deskripsi, dan kata kunci tambahan. */
export function searchPages(q: string): Page[] {
	const ws = nrm(q).split(" ").filter(Boolean); if (!ws.length) return [];
	const H = pageHay();
	const hits = (Object.keys(PAGES) as Page[]).filter((pg) => pg !== "med" && PAGES[pg] && ws.every((w) => H.get(pg)!.includes(w)));
	const lab = (pg: Page) => nrm(modName(pg));
	return hits.sort((a, b) => Number(!lab(a).startsWith(ws[0])) - Number(!lab(b).startsWith(ws[0])) || Number(!lab(a).includes(ws[0])) - Number(!lab(b).includes(ws[0])));
}

export function searchAll(hub: HubView, Q: string): Group[] {
	const q = nrm(Q); if (q.length < 2) return [];
	const ws = q.split(" ");
	const groups: Group[] = [];
	try { const ig = intents(hub, Q); if (ig) groups.push(ig); } catch (e) { console.warn("MedPro: perintah cepat dilewati", e); }
	groups.push(["Menu & alat", searchPages(Q).slice(0, 6).map((pg) => ({ t: modName(pg), s: PAGES[pg]!.desc, ic: "", med: modIcon(pg), c: modColor(pg), go: () => hub.navigate(pg) }))]);
	try { groups.push(["Bagian & alat interaktif", bagianSearch(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian bagian dilewati", e); }
	try { groups.push(["Peta kesehatan Indonesia", geoSearch(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian peta dilewati", e); }
	try { groups.push(["Catatan RemNote", rnSearchHits(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian catatan RemNote dilewati", e); }
	// 5.13: ejaan disamakan (tuberculosis = tuberkulosis, haemorrhoid = hemoroid, dll.) bila pencarian biasa tidak cocok
	const fq = fold(Q).split(" ").filter(Boolean); const DF = foldedDz(), DN = normDz();
	const rank = (n: string) => (n.startsWith(q) ? 0 : n.startsWith(ws[0]) ? 1 : 2);
	const dz = DISEASES.map((d, i) => ({ d, n: DN[i], f: DF[i] })).filter((x) => ws.every((w) => x.n.includes(w)) || (fq.length > 0 && fq.every((w) => x.f.includes(` ${w}`)))).sort((a, b) => rank(a.n) - rank(b.n)).slice(0, 8);
	groups.push(["Penyakit", dz.map(({ d }) => ({ t: d.name, s: d.en ?? "", code: [d.icd, d.lvl].filter(Boolean).join("  "), ic: "", med: SYS_ICON[d.sys] ?? "virus", c: sysColor(d.sys), go: () => openDisease(hub, d.id), pv: (el: HTMLElement) => pvDisease(el, d) }))]);
	const dr = searchDrugs(Q, allDrugs(hub.plugin)).slice(0, 6);
	groups.push(["Obat", dr.map((d) => ({ t: d.name, s: d.cls, ic: "", med: "obat", c: catOf(d.cat).color, go: () => openDrug(hub, d.id), pv: (el: HTMLElement) => pvDrug(el, d) }))]);
	const PN = normPf(); const pf = PFM.filter((x, i) => { const n = PN[i]; return ws.every((w) => n.includes(w)) || (fq.length > 0 && fq.every((w) => ` ${fold(x.name)}`.includes(` ${w}`))); }).slice(0, 5);
	groups.push(["Pemeriksaan fisik", pf.map((x) => ({ t: x.name, s: pfGroup(x.g).name, ic: "", med: "stetoskop", c: sysColor(x.g), go: () => openPfMat(hub, x.id) }))]);
	// 5.2: satu sumber gagal (mis. aset anatomi 3D belum termuat) tidak boleh menggagalkan seluruh pencarian
	let an: ReturnType<typeof anatSearch> = []; try { an = anatSearch(Q).slice(0, 5); } catch (e) { console.warn("MedPro: pencarian anatomi dilewati", e); }
	groups.push(["Anatomi", an.map(({ s: sy, p: pt }) => ({ t: pt.name, s: sy.name, ic: "", med: "tubuh", c: sy.color, go: () => openAnat(hub, sy.id, pt.id) }))]);
	const labs = REF.filter((r) => ws.every((w) => nrm(r[1] + " " + r[0]).includes(w))).slice(0, 4);
	groups.push(["Nilai lab", labs.map((r) => ({ t: r[1], s: `${r[2]} ${r[3]}`.trim(), ic: "", med: "lab", c: "#f59e0b", go: () => hub.navigate("medlab") }))]);
	const ek = RHYTHMS.filter((r) => ws.every((w) => nrm(r.name).includes(w))).slice(0, 3);
	groups.push(["EKG", ek.map((r) => ({ t: r.name, s: r.group, ic: "", med: "ekg", c: "#ef4444", go: () => hub.navigate("medekg") }))]);
	let icdH: ReturnType<typeof icdSearch> = []; try { icdH = icdSearch(Q, 4); } catch (e) { console.warn("MedPro: pencarian ICD-10 dilewati", e); }
	groups.push(["Kode ICD-10", icdH.map((h) => ({ t: h.title, s: "Salin atau masukkan ke CPPT", code: h.code, ic: "", med: "dokumen", c: "#4f46e5", go: () => hub.navigate("micd") }))]);
	const pr = PROCS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Prosedur", pr.map((x) => ({ t: x.name, s: x.sub, ic: "", med: "bedah", c: x.color, go: () => openProc(hub, x.id) }))]);
	const fl = FLOWS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Algoritma gawat darurat", fl.map((x) => ({ t: x.name, s: x.sub, ic: "", med: "sirene", c: x.color, go: () => hub.navigate("mdarurat") }))]);
	const ax = ANTIDOTES.filter((x) => ws.every((w) => nrm(`${x.tox} ${x.anti} ${x.sign} ${(x.tags ?? []).join(" ")} ${(x.cause ?? []).join(" ")}`).includes(w))).slice(0, 4);
	groups.push(["Antidot & keracunan", ax.map((x) => ({ t: `${x.tox} → ${x.anti}`, s: x.sign, ic: "", med: "racun", c: "#475569", go: () => openToxQuery(hub, x.tox) }))]);
	const pts = cppt(hub).patients.filter((x) => ws.every((w) => nrm(`${x.name} ${x.rm} ${x.room}`).includes(w))).slice(0, 4);
	groups.push(["Pasien CPPT", pts.map((x) => ({ t: x.name, s: [x.rm ? `RM ${x.rm}` : "", x.room].filter(Boolean).join(" · "), ic: "", med: "pasien", c: "#2563eb", go: () => cpptOpenPatient(hub, x.id) }))]);
	return groups.filter((g) => g[1].length);
}

/** Ikon Lucide per kelompok hasil (5.2: menggantikan emoji). */
const GROUP_IC: Record<string, string> = { "Penyakit": "stethoscope", "Obat": "pill", "Pemeriksaan fisik": "scan-eye", "Anatomi": "bone", "Nilai lab": "flask-conical", "EKG": "activity", "Kode ICD-10": "tag", "Prosedur": "hand", "Algoritma gawat darurat": "siren", "Pasien CPPT": "clipboard-list", "Bagian & alat interaktif": "layout-grid", "Antidot & keracunan": "shield-alert" };
/** Tampilkan hasil; kembalikan daftar aksi berurutan (untuk Enter/panah). `q` = kata kunci untuk disorot. */
export function drawResults(host: HTMLElement, groups: Group[], done: () => void, q = "", onSel?: (h: Hit) => void): HTMLButtonElement[] {
	const btns: HTMLButtonElement[] = [];
	for (const [title, items] of groups) {
		host.createDiv({ cls: "mpu-hit-h", text: title });
		for (const it of items) {
			const b = host.createEl("button", { cls: "mpu-hit", attr: { type: "button", role: "option" } });
			b.style.setProperty("--mp-mod", it.c);
			const ic = b.createSpan({ cls: "mpu-hit-ic", attr: { "aria-hidden": "true" } });
			if (it.med) medIcon(ic, it.med, 18); else { const svg = it.svg ?? GROUP_IC[title]; if (svg) setIcon(ic, svg); else ic.setText(it.ic); }
			const t = b.createSpan("mpu-hit-t"); const tt = t.createSpan("mpu-hit-n");
			if (q) dsHighlight(tt, it.t, q); else tt.setText(it.t);
			if (it.s) t.createSpan({ cls: "mpu-hit-s", text: it.s });
			if (it.code) b.createSpan({ cls: "mpu-tag is-code", text: it.code });
			b.onclick = (e) => { done(); void e; it.go(); };
			if (onSel) { b.onmouseenter = () => onSel(it); b.onfocus = () => onSel(it); }
			(b as HTMLButtonElement & { hit?: Hit }).hit = it;
			btns.push(b);
		}
	}
	return btns;
}

/** Navigasi keyboard ↑/↓/Enter pada daftar hasil. */
export function keyNav(inp: HTMLInputElement, get: () => HTMLButtonElement[], onEsc: () => void) {
	let i = -1;
	const mark = (b: HTMLButtonElement[]) => { b.forEach((x, k) => x.toggleClass("is-sel", k === i)); b[i]?.scrollIntoView({ block: "nearest" }); };
	inp.addEventListener("input", () => { i = -1; });
	inp.onkeydown = (e) => {
		const b = get();
		if (e.key === "ArrowDown") { e.preventDefault(); i = Math.min(b.length - 1, i + 1); mark(b); }
		else if (e.key === "ArrowUp") { e.preventDefault(); i = Math.max(0, i - 1); mark(b); }
		else if (e.key === "Enter") { e.preventDefault(); (b[i] ?? b[0])?.click(); }
		else if (e.key === "Escape") { e.preventDefault(); onEsc(); }
	};
}

/** 8.0: jendela pencarian & perintah pindah ke src/shell/palette.ts. */
export { openPalette as openQuickSearch } from "./shell/palette";
