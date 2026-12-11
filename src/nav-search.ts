/**
 * Pencarian universal MedPro (dipakai di beranda & jendela cari cepat Ctrl/Cmd+K):
 * halaman/alat (label, deskripsi, sinonim), penyakit, obat, pemeriksaan fisik, anatomi, lab, EKG, ICD-10, prosedur,
 * algoritma gawat darurat, dan pasien CPPT.
 */
import { bagianSearch } from "./bagian";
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
	const ig = intents(hub, Q); if (ig) groups.push(ig);
	groups.push(["Menu & alat", searchPages(Q).slice(0, 6).map((pg) => ({ t: PAGES[pg]!.label, s: PAGES[pg]!.desc, ic: "", svg: PAGES[pg]!.icon, c: PAGES[pg]!.color, go: () => hub.navigate(pg) }))]);
	groups.push(["Bagian & alat interaktif", bagianSearch(hub, Q)]);
	const dz = DISEASES.map((d) => ({ d, n: nrm(`${d.name} ${d.en ?? ""} ${d.icd ?? ""}`) })).filter((x) => ws.every((w) => x.n.includes(w))).slice(0, 6);
	groups.push(["Penyakit", dz.map(({ d }) => ({ t: d.name, s: [d.icd, `SKDI ${d.lvl}`].filter(Boolean).join(" · "), ic: "🩺", c: sysColor(d.sys), go: () => openDisease(hub, d.id) }))]);
	const dr = searchDrugs(Q, allDrugs(hub.plugin)).slice(0, 6);
	groups.push(["Obat", dr.map((d) => ({ t: d.name, s: d.cls, ic: catOf(d.cat).icon, c: catOf(d.cat).color, go: () => openDrug(hub, d.id) }))]);
	const pf = PFM.filter((x) => { const n = nrm(x.name + " " + x.steps.map((s) => s[0]).join(" ")); return ws.every((w) => n.includes(w)); }).slice(0, 5);
	groups.push(["Pemeriksaan fisik", pf.map((x) => ({ t: x.name, s: pfGroup(x.g).name, ic: pfGroup(x.g).icon, c: sysColor(x.g), go: () => openPfMat(hub, x.id) }))]);
	const an = anatSearch(Q).slice(0, 5);
	groups.push(["Anatomi", an.map(({ s: sy, p: pt }) => ({ t: pt.name, s: sy.name, ic: sy.icon, c: sy.color, go: () => openAnat(hub, sy.id, pt.id) }))]);
	const labs = REF.filter((r) => ws.every((w) => nrm(r[1] + " " + r[0]).includes(w))).slice(0, 4);
	groups.push(["Nilai lab", labs.map((r) => ({ t: r[1], s: `${r[2]} ${r[3]}`.trim(), ic: "🧪", c: "#f59e0b", go: () => hub.navigate("medlab") }))]);
	const ek = RHYTHMS.filter((r) => ws.every((w) => nrm(r.name).includes(w))).slice(0, 3);
	groups.push(["EKG", ek.map((r) => ({ t: r.name, s: r.group, ic: "📈", c: "#ef4444", go: () => hub.navigate("medekg") }))]);
	const icdH = icdSearch(Q, 4);
	groups.push(["Kode ICD-10", icdH.map((h) => ({ t: `${h.code} — ${h.title}`, s: "Buka di halaman ICD-10 untuk salin/masukkan ke CPPT", ic: "🏷️", c: "#4f46e5", go: () => hub.navigate("micd") }))]);
	const pr = PROCS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Prosedur", pr.map((x) => ({ t: x.name, s: x.sub, ic: "🖐️", c: x.color, go: () => openProc(hub, x.id) }))]);
	const fl = FLOWS.filter((x) => ws.every((w) => nrm(x.name + " " + x.sub).includes(w))).slice(0, 3);
	groups.push(["Algoritma gawat darurat", fl.map((x) => ({ t: x.name, s: x.sub, ic: "🚨", c: x.color, go: () => hub.navigate("mdarurat") }))]);
	const pts = cppt(hub).patients.filter((x) => ws.every((w) => nrm(`${x.name} ${x.rm} ${x.room}`).includes(w))).slice(0, 4);
	groups.push(["Pasien CPPT", pts.map((x) => ({ t: x.name, s: [x.rm ? `RM ${x.rm}` : "", x.room].filter(Boolean).join(" · "), ic: "📋", c: "#0ea5e9", go: () => cpptOpenPatient(hub, x.id) }))]);
	return groups.filter((g) => g[1].length);
}

/** Tampilkan hasil; kembalikan daftar aksi berurutan (untuk Enter/panah). */
export function drawResults(host: HTMLElement, groups: Group[], done: () => void): HTMLButtonElement[] {
	const btns: HTMLButtonElement[] = [];
	for (const [title, items] of groups) {
		host.createDiv({ cls: "mp-mh-res-h", text: `${title} (${items.length})` });
		for (const it of items) {
			const b = host.createEl("button", { cls: "mp-mh-hit" });
			b.style.setProperty("--c", it.c);
			const ic = b.createSpan({ cls: "mp-mh-hit-ic", text: it.ic });
			if (it.svg) setIcon(ic, it.svg);
			const t = b.createDiv("mp-grow");
			t.createDiv({ cls: "mp-strong", text: it.t });
			if (it.s) t.createDiv({ cls: "mp-small mp-muted mp-mh-hit-s", text: it.s });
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

/** Jendela cari cepat (Ctrl/Cmd+K atau tombol 🔍 di bilah atas). */
export function openQuickSearch(hub: HubView, initial = "") {
	const root = hub.contentEl;
	root.querySelector(".mp-qs")?.remove();
	const ov = root.createDiv("mp-qs");
	const panel = ov.createDiv("mp-qs-panel");
	const box = panel.createDiv("mp-qs-box");
	setIcon(box.createSpan("mp-qs-ic"), "search");
	const inp = box.createEl("input", { type: "search", cls: "mp-qs-in", attr: { placeholder: "Cari apa saja, atau ketik perintah: dosis amoksisilin 15 kg", "aria-label": "Cari" } });
	const x = box.createEl("button", { cls: "mp-qs-x", text: "Esc" });
	const res = panel.createDiv("mp-qs-res");
	let btns: HTMLButtonElement[] = [];
	const close = () => ov.remove();
	const draw = () => {
		res.empty();
		const q = inp.value;
		if (nrm(q).length < 2) {
			const D = hub.navData;
			const sec = (title: string, pages: Page[]) => { if (!pages.length) return; drawGroupPages(res, title, pages, hub, close); };
			// 4.5: draf yang belum selesai + bagian halaman ini
			const dr = activeDrafts(hub);
			if (dr.length) drawResults(res, [["📝 Lanjutkan draf", dr.map((d) => ({ t: d.t, s: d.s || "Belum selesai", ic: d.ic, c: "#6366f1", go: () => (d.go ? d.go() : hub.navigate(d.page as Page)) }))]], close);
			const ps = pageSections(hub);
			if (ps.length >= 3) drawResults(res, [[`🧭 Bagian di ${PAGES[hub.page]?.label ?? "halaman ini"}`, ps.slice(0, 8).map((x) => ({ t: x.t, s: "Lompat ke bagian ini", ic: "↘", c: PAGES[hub.page]?.color ?? "#64748b", go: x.go }))]], close);
			sec("★ Favorit", D.favPages);
			sec("🕘 Terakhir dibuka", D.recentPages.filter((p) => !D.favPages.includes(p)).slice(0, 6));
			res.createDiv({ cls: "mp-qs-tip", text: "Ketik minimal 2 huruf. Contoh: pneumonia, amoksisilin, A09, CPPT. Perintah cepat: \"dosis amoksisilin 15 kg\", \"anak 4 th 16 kg\", \"aktifkan budi\". Gunakan ↑ ↓ lalu Enter." });
			btns = Array.from(res.querySelectorAll<HTMLButtonElement>(".mp-mh-hit"));
			return;
		}
		const g = searchAll(hub, q);
		{ const n = nrm(q); const here = pageSections(hub).filter((x) => nrm(x.t).includes(n)).slice(0, 4); if (here.length) g.unshift([`🧭 Di halaman ini`, here.map((x) => ({ t: x.t, s: `${PAGES[hub.page]?.label ?? ""} · lompat ke bagian`, ic: "↘", c: PAGES[hub.page]?.color ?? "#64748b", go: x.go }))]); }
		if (!g.length) { res.createDiv({ cls: "mp-md-empty", text: "Tidak ditemukan. Coba kata lain, singkatan, atau ejaan lain." }); btns = []; return; }
		btns = drawResults(res, g, close);
	};
	inp.value = initial;
	inp.oninput = draw;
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
