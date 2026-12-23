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
import { cariFitur } from "./f9/konteks";
import { nrm, sysColor } from "./med-ui";
import { anatSearch, openAnat } from "./med-anat";
import { REF } from "./med-lab";
import { RHYTHMS } from "./med-ekg";
import { intents } from "./smart";
import { ANTIDOTES } from "./med-ref";
import { openToxQuery } from "./medis2";
import { dsEmpty, dsHighlight } from "./ui/ds";
import { activeDrafts, pageSections } from "./v45";
import { acts, actsFor, sysActs, type Act } from "./shell/actions";
import { fuzzyScore } from "./dz/cari";
import { kalkSearch } from "./kalk/def";
import { openKalk } from "./kalk/ruang";
import { keyOf, keyText, type KeyId } from "./shell/prefs";
import { modColor, modIcon, modName } from "./shell/modul";
import { pvDisease, pvDrug } from "./shell/preview";

export interface Hit { t: string; s: string; ic: string; c: string; go: () => void; svg?: string; /** 7.x: kode (ICD/kompetensi) & pratinjau di jendela cari */ code?: string; pv?: (el: HTMLElement) => void }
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
	groups.push(["Menu & alat", searchPages(Q).slice(0, 6).map((pg) => ({ t: modName(pg), s: PAGES[pg]!.desc, ic: "", svg: modIcon(pg), c: modColor(pg), go: () => hub.navigate(pg) }))]);
	groups.push(["Fitur", cariFitur(hub, Q).map(({ f, go }) => ({ t: f.t, s: `${f.d.split(/[.:]/)[0]}, di ${modName(f.pg)}`, ic: "", svg: modIcon(f.pg), c: modColor(f.pg), go }))]);
	try { groups.push(["Bagian & alat interaktif", bagianSearch(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian bagian dilewati", e); }
	try { groups.push(["Peta kesehatan Indonesia", geoSearch(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian peta dilewati", e); }
	try { groups.push(["Catatan RemNote", rnSearchHits(hub, Q)]); } catch (e) { console.warn("MedPro: pencarian catatan RemNote dilewati", e); }
	// 5.13: ejaan disamakan (tuberculosis = tuberkulosis, haemorrhoid = hemoroid, dll.) bila pencarian biasa tidak cocok
	const fq = fold(Q).split(" ").filter(Boolean); const DF = foldedDz(), DN = normDz();
	const rank = (n: string) => (n.startsWith(q) ? 0 : n.startsWith(ws[0]) ? 1 : 2);
	const dz = DISEASES.map((d, i) => ({ d, n: DN[i], f: DF[i] })).filter((x) => ws.every((w) => x.n.includes(w)) || (fq.length > 0 && fq.every((w) => x.f.includes(` ${w}`)))).sort((a, b) => rank(a.n) - rank(b.n)).slice(0, 8);
	groups.push(["Penyakit", dz.map(({ d }) => ({ t: d.name, s: d.en ?? "", code: [d.icd, d.lvl].filter(Boolean).join("  "), ic: "", svg: "stethoscope", c: sysColor(d.sys), go: () => openDisease(hub, d.id), pv: (el: HTMLElement) => pvDisease(el, d) }))]);
	const dr = searchDrugs(Q, allDrugs(hub.plugin)).slice(0, 6);
	groups.push(["Obat", dr.map((d) => ({ t: d.name, s: d.cls, ic: catOf(d.cat).icon, c: catOf(d.cat).color, go: () => openDrug(hub, d.id), pv: (el: HTMLElement) => pvDrug(el, d) }))]);
	const kk = kalkSearch(Q).slice(0, 4);
	groups.push(["Kalkulator", kk.map((k) => ({ t: k.t, s: k.s, ic: "", svg: "calculator", c: modColor("medtools"), go: () => openKalk(hub, k.id) }))]);
	const PN = normPf(); const pf = PFM.filter((x, i) => { const n = PN[i]; return ws.every((w) => n.includes(w)) || (fq.length > 0 && fq.every((w) => ` ${fold(x.name)}`.includes(` ${w}`))); }).slice(0, 5);
	groups.push(["Pemeriksaan fisik", pf.map((x) => ({ t: x.name, s: pfGroup(x.g).name, ic: pfGroup(x.g).icon, c: sysColor(x.g), go: () => openPfMat(hub, x.id) }))]);
	// 5.2: satu sumber gagal (mis. aset anatomi 3D belum termuat) tidak boleh menggagalkan seluruh pencarian
	let an: ReturnType<typeof anatSearch> = []; try { an = anatSearch(Q).slice(0, 5); } catch (e) { console.warn("MedPro: pencarian anatomi dilewati", e); }
	groups.push(["Anatomi", an.map(({ s: sy, p: pt }) => ({ t: pt.name, s: sy.name, ic: sy.icon, c: sy.color, go: () => openAnat(hub, sy.id, pt.id) }))]);
	const labs = REF.filter((r) => ws.every((w) => nrm(r[1] + " " + r[0]).includes(w))).slice(0, 4);
	groups.push(["Nilai lab", labs.map((r) => ({ t: r[1], s: `${r[2]} ${r[3]}`.trim(), ic: "🧪", c: "#f59e0b", go: () => hub.navigate("medlab") }))]);
	const ek = RHYTHMS.filter((r) => ws.every((w) => nrm(r.name).includes(w))).slice(0, 3);
	groups.push(["EKG", ek.map((r) => ({ t: r.name, s: r.group, ic: "📈", c: "#ef4444", go: () => hub.navigate("medekg") }))]);
	let icdH: ReturnType<typeof icdSearch> = []; try { icdH = icdSearch(Q, 4); } catch (e) { console.warn("MedPro: pencarian ICD-10 dilewati", e); }
	groups.push(["Kode ICD-10", icdH.map((h) => ({ t: h.title, s: "Salin atau masukkan ke CPPT", code: h.code, ic: "🏷️", c: "#4f46e5", go: () => hub.navigate("micd") }))]);
	const pr = PROCS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Prosedur", pr.map((x) => ({ t: x.name, s: x.sub, ic: "🖐️", c: x.color, go: () => openProc(hub, x.id) }))]);
	const fl = FLOWS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Algoritma gawat darurat", fl.map((x) => ({ t: x.name, s: x.sub, ic: "🚨", c: x.color, go: () => hub.navigate("mdarurat") }))]);
	const ax = ANTIDOTES.filter((x) => ws.every((w) => nrm(`${x.tox} ${x.anti} ${x.sign} ${(x.tags ?? []).join(" ")} ${(x.cause ?? []).join(" ")}`).includes(w))).slice(0, 4);
	groups.push(["Antidot & keracunan", ax.map((x) => ({ t: `${x.tox} → ${x.anti}`, s: x.sign, ic: x.icon, svg: "shield-alert", c: "#475569", go: () => openToxQuery(hub, x.tox) }))]);
	const pts = cppt(hub).patients.filter((x) => ws.every((w) => nrm(`${x.name} ${x.rm} ${x.room}`).includes(w))).slice(0, 4);
	groups.push(["Pasien CPPT", pts.map((x) => ({ t: x.name, s: [x.rm ? `RM ${x.rm}` : "", x.room].filter(Boolean).join(" · "), ic: "📋", c: "#2563eb", go: () => cpptOpenPatient(hub, x.id) }))]);
	const ada = groups.filter((g) => g[1].length);
	// salah ketik: hanya dicoba bila penyakit, obat, dan alat sama-sama kosong, supaya hasil yang tepat tidak tertutup hasil mirip
	if (!dz.length && !dr.length && q.length >= 4 && !kk.length) {
		const M: { n: number; h: Hit }[] = [];
		DISEASES.forEach((d, i) => { const n = fuzzyScore(DN[i], q); if (n) M.push({ n: n + (DN[i].startsWith(q[0]) ? 0.5 : 0), h: { t: d.name, s: "Penyakit", ic: "", svg: "stethoscope", c: sysColor(d.sys), go: () => openDisease(hub, d.id), pv: (el: HTMLElement) => pvDisease(el, d) } }); });
		for (const d of allDrugs(hub.plugin)) { const n = fuzzyScore(nrm(`${d.name} ${(d.alias ?? []).join(" ")}`), q); if (n) M.push({ n: n + 0.25, h: { t: d.name, s: `Obat · ${d.cls}`, ic: "", svg: "pill", c: catOf(d.cat).color, go: () => openDrug(hub, d.id), pv: (el: HTMLElement) => pvDrug(el, d) } }); }
		if (M.length) ada.push(["Mungkin maksud Anda", M.sort((a, b) => b.n - a.n).slice(0, 6).map((x) => x.h)]);
	}
	return ada;
}

/** Ikon Lucide per kelompok hasil (5.2: menggantikan emoji). */
const GROUP_IC: Record<string, string> = { "Penyakit": "stethoscope", "Obat": "pill", "Pemeriksaan fisik": "scan-eye", "Anatomi": "bone", "Nilai lab": "flask-conical", "EKG": "activity", "Kode ICD-10": "tag", "Kalkulator": "calculator", "Mungkin maksud Anda": "spell-check", "Prosedur": "hand", "Algoritma gawat darurat": "siren", "Pasien CPPT": "clipboard-list", "Bagian & alat interaktif": "layout-grid", "Antidot & keracunan": "shield-alert" };
/** Tampilkan hasil; kembalikan daftar aksi berurutan (untuk Enter/panah). `q` = kata kunci untuk disorot. */
export function drawResults(host: HTMLElement, groups: Group[], done: () => void, q = "", onSel?: (h: Hit) => void): HTMLButtonElement[] {
	const btns: HTMLButtonElement[] = [];
	for (const [title, items] of groups) {
		host.createDiv({ cls: "mp-mh-res-h", text: `${title} (${items.length})` });
		for (const it of items) {
			const b = host.createEl("button", { cls: "mp-mh-hit", attr: { type: "button" } });
			b.style.setProperty("--c", it.c);
			const ic = b.createSpan({ cls: "mp-mh-hit-ic", text: it.ic, attr: { "aria-hidden": "true" } });
			const svg = it.svg ?? GROUP_IC[title];
			if (svg) setIcon(ic, svg);
			const t = b.createDiv("mp-grow");
			const tt = t.createDiv({ cls: "mp-strong" });
			if (q) dsHighlight(tt, it.t, q); else tt.setText(it.t);
			if (it.s) t.createDiv({ cls: "mp-small mp-muted mp-mh-hit-s", text: it.s });
			if (it.code) b.createSpan({ cls: "mp-mh-hit-code", text: it.code });
			setIcon(b.createSpan({ cls: "mp-mh-hit-go", attr: { "aria-hidden": "true" } }), "corner-down-left");
			b.onclick = () => { done(); it.go(); };
			if (onSel) { b.onmouseenter = () => onSel(it); b.onfocus = () => onSel(it); }
			(b as HTMLButtonElement & { hit?: Hit }).hit = it;
			btns.push(b);
		}
	}
	return btns;
}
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
	const last = root.ownerDocument.activeElement as HTMLElement | null;
	const ov = root.createDiv({ cls: "mp-qs", attr: { role: "dialog", "aria-modal": "true", "aria-label": "Cari di MedPro" } });
	const panel = ov.createDiv("mp-qs-panel");
	const box = panel.createDiv("mp-qs-box");
	setIcon(box.createSpan({ cls: "mp-qs-ic", attr: { "aria-hidden": "true" } }), "search");
	const inp = box.createEl("input", { type: "search", cls: "mp-qs-in", attr: { placeholder: "Cari penyakit, obat, gejala, kalkulator, antidot… atau perintah: dosis amoksisilin 15 kg", "aria-label": "Cari", "aria-controls": "mp-qs-res" } });
	const x = box.createEl("button", { cls: "mp-qs-x", text: "Esc", attr: { "aria-label": "Tutup pencarian" } });
	const cats = panel.createDiv({ cls: "mp-qs-cats", attr: { role: "tablist", "aria-label": "Kategori hasil" } });
	const mid = panel.createDiv("mp-qs-mid");
	const res = mid.createDiv({ cls: "mp-qs-res", attr: { id: "mp-qs-res" } });
	const pv = mid.createDiv({ cls: "mp-qs-pv is-empty", attr: { "aria-hidden": "true" } });
	const foot = panel.createDiv("mp-qs-foot");
	for (const [k, l] of [["↑↓", "pilih"], ["Enter", "buka"], [`${keyText("Mod")[0]} Enter`, "tab baru"], ["Tab", "kategori"], [">", "perintah"], ["Esc", "tutup"]]) { const sp = foot.createSpan(); sp.createEl("kbd", { text: k }); sp.appendText(l); }
	let btns: HTMLButtonElement[] = [];
	let cat = "";
	const D = hub.plugin.data as { qsRecent?: string[] };
	const remember = () => { const q = inp.value.trim(); if (nrm(q).length < 2) return; const r = (D.qsRecent ??= []).filter((y) => y.toLowerCase() !== q.toLowerCase()); r.unshift(q); D.qsRecent = r.slice(0, 8); hub.plugin.requestSave(); };
	const close = (back = true) => { window.clearTimeout(T); ov.remove(); if (back && last?.isConnected) last.focus({ preventScroll: true }); };
	const pick = () => { remember(); close(false); };
	let T = 0, all: Group[] = [], shown: Hit | null = null;
	/** Pratinjau singkat penyakit & obat di sisi kanan (layar lebar). */
	const preview = (h: Hit | null) => { if (h === shown) return; shown = h; pv.empty(); pv.toggleClass("is-empty", !h?.pv); if (h?.pv) { pv.style.setProperty("--c", h.c); h.pv(pv); } };
	const cmd = (a: Act): Hit => ({ t: a.t, s: a.s, ic: "", svg: a.ic, c: a.c ?? "#475569", go: a.go, code: a.k ? keyText(keyOf(hub.plugin, a.k as KeyId)).join(" ") : undefined });
	const draw = () => {
		inp.dataset.q = inp.value;
		res.empty(); cats.empty(); preview(null); all = [];
		const q = inp.value;
		if (q.trim().startsWith(">")) { // perintah saja
			cats.addClass("is-hidden"); const w = nrm(q.replace(/^\s*>\s*/, "")).split(" ").filter(Boolean);
			const L = [...acts(hub), ...sysActs(hub)].filter((a) => w.every((y) => nrm(`${a.t} ${a.s}`).includes(y)));
			if (!L.length) { dsEmpty(res, "search-x", "Perintah tidak ditemukan", "Contoh: > mode gelap, > tab baru, > catat SOAP.").addClass("mp-qs-empty"); btns = []; return; }
			btns = drawResults(res, [["Perintah", L.map(cmd)]], pick, ""); return;
		}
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
			drawResults(res, [["Aksi cepat", actsFor(hub, 4).map(cmd)]], close);
			sec("Favorit", Dn.favPages);
			sec("Terakhir dibuka", Dn.recentPages.filter((p) => !Dn.favPages.includes(p)).slice(0, 6));
			res.createDiv({ cls: "mp-qs-tip", text: "Ketik minimal 2 huruf: nama penyakit, obat, gejala (mis. \"demam ruam\"), kode ICD-10, antidot, atau nama menu. Perintah cepat: \"dosis amoksisilin 15 kg\", \"anak 4 th 16 kg\", \"aktifkan budi\". Ketik > untuk daftar perintah." });
			btns = Array.from(res.querySelectorAll<HTMLButtonElement>(".mp-mh-hit"));
			return;
		}
		let g = searchAll(hub, q);
		{ const n = nrm(q); const here = pageSections(hub).filter((y) => nrm(y.t).includes(n)).slice(0, 4); if (here.length) g.unshift([`Di halaman ini`, here.map((y) => ({ t: y.t, s: `${PAGES[hub.page]?.label ?? ""} · lompat ke bagian`, ic: "↘", svg: "corner-right-down", c: PAGES[hub.page]?.color ?? "#64748b", go: y.go }))]); }
		{ const w = nrm(q).split(" "); const L = [...acts(hub), ...sysActs(hub)].filter((a) => w.every((y) => nrm(a.t).includes(y))).slice(0, 4); if (L.length) g.push(["Perintah", L.map(cmd)]); }
		all = g;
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
		btns = drawResults(res, g, pick, q, preview); preview((btns[0] as (HTMLButtonElement & { hit?: Hit }) | undefined)?.hit ?? null);
	};
	inp.value = initial;
	inp.oninput = () => { cat = ""; window.clearTimeout(T); T = window.setTimeout(draw, 70); };
	// ditangkap lebih dulu daripada keyNav: Tab = ganti kategori, Ctrl+Enter = buka di tab baru
	inp.addEventListener("keydown", (e) => {
		if (e.key === "Tab" && all.length > 1) { e.preventDefault(); e.stopImmediatePropagation(); const ids = ["", ...all.map(([t]) => t)]; cat = ids[(ids.indexOf(cat) + (e.shiftKey ? -1 : 1) + ids.length) % ids.length]; draw(); }
		else if (e.key === "Enter") { window.clearTimeout(T); if (!btns.length || inp.dataset.q !== inp.value) draw(); hub.nextInNewTab = e.ctrlKey || e.metaKey; window.setTimeout(() => { hub.nextInNewTab = false; }, 0); }
		else if (e.key === "ArrowDown" || e.key === "ArrowUp") window.setTimeout(() => preview((res.querySelector(".mp-mh-hit.is-sel, .mp-mh-hit.is-cur, .mp-mh-hit:focus") as (HTMLButtonElement & { hit?: Hit }) | null)?.hit ?? shown), 0);
	}, true);
	keyNav(inp, () => btns, close);
	x.onclick = () => close();
	ov.onclick = (e) => { if (e.target === ov) close(); };
	draw();
	window.setTimeout(() => inp.focus(), 20);
}
function drawGroupPages(host: HTMLElement, title: string, pages: Page[], hub: HubView, done: () => void) {
	drawResults(host, [[title, pages.filter((p) => PAGES[p]).map((pg) => ({ t: PAGES[pg]!.label, s: PAGES[pg]!.desc, ic: "", svg: PAGES[pg]!.icon, c: PAGES[pg]!.color, go: () => hub.navigate(pg) }))]], done);
	host.querySelectorAll(".mp-mh-res-h").forEach((h) => { if (h.textContent?.startsWith(title)) h.textContent = title; });
}
