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
import { activeDrafts, pageSections } from "./v45";
import { ANTIDOTES } from "./med-ref";
import { openToxQuery } from "./medis2";
import { dsEmpty, dsHighlight } from "./ui/ds";

export interface Hit { t: string; s: string; ic: string; c: string; go: () => void; svg?: string }
export type Group = [string, Hit[]];

/** Cari halaman/alat berdasarkan label, deskripsi, dan kata kunci tambahan. */
export function searchPages(q: string): Page[] {
	const ws = nrm(q).split(" ").filter(Boolean); if (!ws.length) return [];
	const hay = (pg: Page) => nrm(`${PAGES[pg]!.label} ${PAGES[pg]!.desc} ${PAGE_KEYS[pg] ?? ""}`);
	const hits = (Object.keys(PAGES) as Page[]).filter((pg) => pg !== "med" && PAGES[pg] && ws.every((w) => hay(pg).includes(w)));
	const lab = (pg: Page) => nrm(PAGES[pg]!.label);
	return hits.sort((a, b) => Number(!lab(a).startsWith(ws[0])) - Number(!lab(b).startsWith(ws[0])) || Number(!lab(a).includes(ws[0])) - Number(!lab(b).includes(ws[0])));
}

export function searchAll(hub: HubView, Q: string): Group[] {
	const q = nrm(Q); if (q.length < 2) return [];
	const ws = q.split(" ");
	const groups: Group[] = [];
	try { const ig = intents(hub, Q); if (ig) groups.push(ig); } catch (e) { console.warn("MedPro: perintah cepat dilewati", e); }
	groups.push(["Menu & alat", searchPages(Q).slice(0, 6).map((pg) => ({ t: PAGES[pg]!.label, s: PAGES[pg]!.desc, ic: "", svg: PAGES[pg]!.icon, c: PAGES[pg]!.color, go: () => hub.navigate(pg) }))]);
	try { groups.push(["Bagian & alat interaktif", bagianSearch(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian bagian dilewati", e); }
	try { groups.push(["Peta kesehatan Indonesia", geoSearch(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian peta dilewati", e); }
	try { groups.push(["Catatan RemNote", rnSearchHits(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian catatan RemNote dilewati", e); }
	// 5.13: ejaan disamakan (tuberculosis = tuberkulosis, haemorrhoid = hemoroid, dll.) bila pencarian biasa tidak cocok
	const fq = fold(Q).split(" ").filter(Boolean); const DF = foldedDz();
	const dz = DISEASES.map((d, i) => ({ d, n: nrm(`${d.name} ${d.en ?? ""} ${d.icd ?? ""}`), f: DF[i] })).filter((x) => ws.every((w) => x.n.includes(w)) || (fq.length > 0 && fq.every((w) => x.f.includes(` ${w}`)))).slice(0, 6);
	groups.push(["Penyakit", dz.map(({ d }) => ({ t: d.name, s: [d.icd, `SKDI ${d.lvl}`].filter(Boolean).join(" · "), ic: "🩺", c: sysColor(d.sys), go: () => openDisease(hub, d.id) }))]);
	const dr = searchDrugs(Q, allDrugs(hub.plugin)).slice(0, 6);
	groups.push(["Obat", dr.map((d) => ({ t: d.name, s: d.cls, ic: catOf(d.cat).icon, c: catOf(d.cat).color, go: () => openDrug(hub, d.id) }))]);
	const pf = PFM.filter((x) => { const n = nrm(x.name + " " + x.steps.map((s) => s[0]).join(" ")); return ws.every((w) => n.includes(w)) || (fq.length > 0 && fq.every((w) => ` ${fold(x.name)}`.includes(` ${w}`))); }).slice(0, 5);
	groups.push(["Pemeriksaan fisik", pf.map((x) => ({ t: x.name, s: pfGroup(x.g).name, ic: pfGroup(x.g).icon, c: sysColor(x.g), go: () => openPfMat(hub, x.id) }))]);
	// 5.2: satu sumber gagal (mis. aset anatomi 3D belum termuat) tidak boleh menggagalkan seluruh pencarian
	let an: ReturnType<typeof anatSearch> = []; try { an = anatSearch(Q).slice(0, 5); } catch (e) { console.warn("MedPro: pencarian anatomi dilewati", e); }
	groups.push(["Anatomi", an.map(({ s: sy, p: pt }) => ({ t: pt.name, s: sy.name, ic: sy.icon, c: sy.color, go: () => openAnat(hub, sy.id, pt.id) }))]);
	const labs = REF.filter((r) => ws.every((w) => nrm(r[1] + " " + r[0]).includes(w))).slice(0, 4);
	groups.push(["Nilai lab", labs.map((r) => ({ t: r[1], s: `${r[2]} ${r[3]}`.trim(), ic: "🧪", c: "#f59e0b", go: () => hub.navigate("medlab") }))]);
	const ek = RHYTHMS.filter((r) => ws.every((w) => nrm(r.name).includes(w))).slice(0, 3);
	groups.push(["EKG", ek.map((r) => ({ t: r.name, s: r.group, ic: "📈", c: "#ef4444", go: () => hub.navigate("medekg") }))]);
	let icdH: ReturnType<typeof icdSearch> = []; try { icdH = icdSearch(Q, 4); } catch (e) { console.warn("MedPro: pencarian ICD-10 dilewati", e); }
	groups.push(["Kode ICD-10", icdH.map((h) => ({ t: `${h.code} — ${h.title}`, s: "Buka di halaman ICD-10 untuk salin/masukkan ke CPPT", ic: "🏷️", c: "#4f46e5", go: () => hub.navigate("micd") }))]);
	const pr = PROCS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Prosedur", pr.map((x) => ({ t: x.name, s: x.sub, ic: "🖐️", c: x.color, go: () => openProc(hub, x.id) }))]);
	const fl = FLOWS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Algoritma gawat darurat", fl.map((x) => ({ t: x.name, s: x.sub, ic: "🚨", c: x.color, go: () => hub.navigate("mdarurat") }))]);
	const ax = ANTIDOTES.filter((x) => ws.every((w) => nrm(`${x.tox} ${x.anti} ${x.sign} ${(x.tags ?? []).join(" ")} ${(x.cause ?? []).join(" ")}`).includes(w))).slice(0, 4);
	groups.push(["Antidot & keracunan", ax.map((x) => ({ t: `${x.tox} → ${x.anti}`, s: x.sign, ic: x.icon, svg: "shield-alert", c: "#475569", go: () => openToxQuery(hub, x.tox) }))]);
	const pts = cppt(hub).patients.filter((x) => ws.every((w) => nrm(`${x.name} ${x.rm} ${x.room}`).includes(w))).slice(0, 4);
	groups.push(["Pasien CPPT", pts.map((x) => ({ t: x.name, s: [x.rm ? `RM ${x.rm}` : "", x.room].filter(Boolean).join(" · "), ic: "📋", c: "#0ea5e9", go: () => cpptOpenPatient(hub, x.id) }))]);
	return groups.filter((g) => g[1].length);
}

/** Ikon Lucide per kelompok hasil (5.2: menggantikan emoji). */
const GROUP_IC: Record<string, string> = { "Penyakit": "stethoscope", "Obat": "pill", "Pemeriksaan fisik": "scan-eye", "Anatomi": "bone", "Nilai lab": "flask-conical", "EKG": "activity", "Kode ICD-10": "tag", "Prosedur": "hand", "Algoritma gawat darurat": "siren", "Pasien CPPT": "clipboard-list", "Bagian & alat interaktif": "layout-grid", "Antidot & keracunan": "shield-alert" };
/** Tampilkan hasil; kembalikan daftar aksi berurutan (untuk Enter/panah). `q` = kata kunci untuk disorot. */
export function drawResults(host: HTMLElement, groups: Group[], done: () => void, q = ""): HTMLButtonElement[] {
	const btns: HTMLButtonElement[] = [];
	for (const [title, items] of groups) {
		host.createDiv({ cls: "mp-mh-res-h", text: `${title} (${items.length})` });
		for (const it of items) {
			const b = host.createEl("button", { cls: "mp-mh-hit" });
			b.style.setProperty("--c", it.c);
			const ic = b.createSpan({ cls: "mp-mh-hit-ic", text: it.ic, attr: { "aria-hidden": "true" } });
			const svg = it.svg ?? GROUP_IC[title];
			if (svg) setIcon(ic, svg);
			const t = b.createDiv("mp-grow");
			const tt = t.createDiv({ cls: "mp-strong" });
			if (q) dsHighlight(tt, it.t, q); else tt.setText(it.t);
			if (it.s) t.createDiv({ cls: "mp-small mp-muted mp-mh-hit-s", text: it.s });
			setIcon(b.createSpan({ cls: "mp-mh-hit-go", attr: { "aria-hidden": "true" } }), "corner-down-left");
			b.onclick = () => { done(); it.go(); };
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

/** Jendela cari cepat (Ctrl/Cmd+K atau kolom cari di bilah atas). 5.2: saring kategori, pencarian terakhir, sorot kata kunci. */
export function openQuickSearch(hub: HubView, initial = "") {
	const root = hub.contentEl;
	root.querySelector(".mp-qs")?.remove();
	const ov = root.createDiv({ cls: "mp-qs", attr: { role: "dialog", "aria-modal": "true", "aria-label": "Cari di MedPro" } });
	const panel = ov.createDiv("mp-qs-panel");
	const box = panel.createDiv("mp-qs-box");
	setIcon(box.createSpan({ cls: "mp-qs-ic", attr: { "aria-hidden": "true" } }), "search");
	const inp = box.createEl("input", { type: "search", cls: "mp-qs-in", attr: { placeholder: "Cari penyakit, obat, gejala, kalkulator, antidot… atau perintah: dosis amoksisilin 15 kg", "aria-label": "Cari", "aria-controls": "mp-qs-res" } });
	const x = box.createEl("button", { cls: "mp-qs-x", text: "Esc", attr: { "aria-label": "Tutup pencarian" } });
	const cats = panel.createDiv({ cls: "mp-qs-cats", attr: { role: "tablist", "aria-label": "Kategori hasil" } });
	const res = panel.createDiv({ cls: "mp-qs-res", attr: { id: "mp-qs-res" } });
	const foot = panel.createDiv("mp-qs-foot");
	for (const [k, l] of [["↑↓", "pilih"], ["Enter", "buka"], ["Esc", "tutup"], ["Ctrl K", "dari mana saja"]]) { const sp = foot.createSpan(); sp.createEl("kbd", { text: k }); sp.appendText(l); }
	let btns: HTMLButtonElement[] = [];
	let cat = "";
	const D = hub.plugin.data as { qsRecent?: string[] };
	const remember = () => { const q = inp.value.trim(); if (nrm(q).length < 2) return; const r = (D.qsRecent ??= []).filter((y) => y.toLowerCase() !== q.toLowerCase()); r.unshift(q); D.qsRecent = r.slice(0, 8); hub.plugin.requestSave(); };
	const close = () => ov.remove();
	const pick = () => { remember(); close(); };
	const draw = () => {
		res.empty(); cats.empty();
		const q = inp.value;
		if (nrm(q).length < 2) {
			cats.addClass("is-hidden");
			const Dn = hub.navData;
			const sec = (title: string, pages: Page[]) => { if (!pages.length) return; drawGroupPages(res, title, pages, hub, close); };
			const rec = D.qsRecent ?? [];
			if (rec.length) {
				res.createDiv({ cls: "mp-mh-res-h", text: "Pencarian terakhir" });
				const rw = res.createDiv("mp-qs-recent");
				for (const r of rec) { const c = rw.createEl("button", { cls: "mp-ds-chip", attr: { type: "button" } }); setIcon(c.createSpan({ attr: { "aria-hidden": "true" } }), "history"); c.createSpan({ text: r }); c.onclick = () => { inp.value = r; draw(); inp.focus(); }; }
				const clr = rw.createEl("button", { cls: "mp-ds-link", text: "Hapus riwayat" }); clr.onclick = () => { D.qsRecent = []; hub.plugin.requestSave(); draw(); };
			}
			// 4.5: draf yang belum selesai + bagian halaman ini
			const dr = activeDrafts(hub);
			if (dr.length) drawResults(res, [["Lanjutkan draf", dr.map((d) => ({ t: d.t, s: d.s || "Belum selesai", ic: d.ic, svg: "file-pen-line", c: "#6366f1", go: () => (d.go ? d.go() : hub.navigate(d.page as Page)) }))]], close);
			const ps = pageSections(hub);
			if (ps.length >= 3) drawResults(res, [[`Bagian di ${PAGES[hub.page]?.label ?? "halaman ini"}`, ps.slice(0, 8).map((y) => ({ t: y.t, s: "Lompat ke bagian ini", ic: "↘", svg: "corner-right-down", c: PAGES[hub.page]?.color ?? "#64748b", go: y.go }))]], close);
			sec("Favorit", Dn.favPages);
			sec("Terakhir dibuka", Dn.recentPages.filter((p) => !Dn.favPages.includes(p)).slice(0, 6));
			res.createDiv({ cls: "mp-qs-tip", text: "Ketik minimal 2 huruf: nama penyakit, obat, gejala (mis. \"demam ruam\"), kode ICD-10, antidot, atau nama menu. Perintah cepat: \"dosis amoksisilin 15 kg\", \"anak 4 th 16 kg\", \"aktifkan budi\"." });
			btns = Array.from(res.querySelectorAll<HTMLButtonElement>(".mp-mh-hit"));
			return;
		}
		let g = searchAll(hub, q);
		{ const n = nrm(q); const here = pageSections(hub).filter((y) => nrm(y.t).includes(n)).slice(0, 4); if (here.length) g.unshift([`Di halaman ini`, here.map((y) => ({ t: y.t, s: `${PAGES[hub.page]?.label ?? ""} · lompat ke bagian`, ic: "↘", svg: "corner-right-down", c: PAGES[hub.page]?.color ?? "#64748b", go: y.go }))]); }
		// 5.2: saring per kategori
		cats.toggleClass("is-hidden", g.length < 2);
		if (cat && !g.some(([t]) => t === cat)) cat = "";
		if (g.length >= 2) {
			const chip = (id: string, label: string, n: number) => { const on = cat === id; const c = cats.createEl("button", { cls: "mp-ds-chip" + (on ? " is-on" : ""), attr: { role: "tab", "aria-selected": String(on), type: "button" } }); c.createSpan({ text: label }); c.createSpan({ cls: "mp-qs-cn", text: String(n) }); c.onclick = () => { cat = id; draw(); inp.focus(); }; };
			chip("", "Semua", g.reduce((a, [, it]) => a + it.length, 0));
			for (const [t, it] of g) chip(t, t, it.length);
		}
		if (cat) g = g.filter(([t]) => t === cat);
		if (!g.length) { dsEmpty(res, "search-x", "Tidak ditemukan", "Coba kata lain, singkatan, ejaan lain, atau nama generik obat.").addClass("mp-qs-empty"); btns = []; return; }
		btns = drawResults(res, g, pick, q);
	};
	inp.value = initial;
	inp.oninput = () => { cat = ""; draw(); };
	keyNav(inp, () => btns, close);
	x.onclick = close;
	ov.onclick = (e) => { if (e.target === ov) close(); };
	draw();
	window.setTimeout(() => inp.focus(), 20);
}
function drawGroupPages(host: HTMLElement, title: string, pages: Page[], hub: HubView, done: () => void) {
	drawResults(host, [[title, pages.filter((p) => PAGES[p]).map((pg) => ({ t: PAGES[pg]!.label, s: PAGES[pg]!.desc, ic: "", svg: PAGES[pg]!.icon, c: PAGES[pg]!.color, go: () => hub.navigate(pg) }))]], done);
	host.querySelectorAll(".mp-mh-res-h").forEach((h) => { if (h.textContent?.startsWith(title)) h.textContent = title; });
}
