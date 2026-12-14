/**
 * Pembantu beranda: kolom cari universal & kartu "lanjutkan pekerjaan" (dipakai dashboard Klinis).
 * 5.4: beranda klasik (tema lama) dihapus bersama tema lama.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { openDisease } from "./medis3";
import { activeDrafts } from "./v45";
import { drawResults, keyNav, searchAll } from "./nav-search";
import { SYMS, ddxRank, detectSyms, openDdxWith } from "./f-ddx";

let Q = "";

function symptomBlock(hub: HubView, el: HTMLElement, syms: string[]) {
	const R = ddxRank(syms).slice(0, 5); if (!R.length) return;
	const b = el.createDiv("mp-sx");
	b.createDiv({ cls: "mp-sx-h", text: "🧠 KEMUNGKINAN DIAGNOSIS DARI GEJALA" });
	const sy = b.createDiv("mp-sx-syms");
	for (const id of syms) sy.createSpan({ cls: "mp-sx-sym", text: SYMS.find((x) => x.id === id)?.l ?? id });
	const top = Math.max(...R.map((r) => r.score), 1);
	for (const r of R) {
		const row = b.createEl("button", { cls: "mp-sx-row mp-mh-hit" });
		const bar = row.createDiv("mp-sx-bar"); bar.createEl("i").style.width = `${Math.round((r.score / top) * 100)}%`;
		row.createSpan({ cls: "mp-sx-n", text: (r.urgent ? "🚨 " : "") + r.d.name });
		row.createSpan({ cls: "mp-sx-c", text: `${r.hit.length}/${syms.length} gejala` });
		row.onclick = () => openDisease(hub, r.d.id);
	}
	const all = b.createEl("button", { cls: "mp-sx-row mp-mh-hit" }); all.createSpan({ cls: "mp-sx-n", text: "➜ Buka diagnosis banding lengkap (tambah gejala negatif, usia, endemis)" });
	all.onclick = () => openDdxWith(hub, syms);
}

/** 4.5: "Lanjutkan pekerjaan" — draf yang belum selesai (resep, ronde, racikan, puyer). */
export function resumeCard(hub: HubView, el: HTMLElement) {
	const ds = activeDrafts(hub);
	if (!ds.length) return;
	const c = el.createDiv("mp-v3-resume");
	const h = c.createDiv("mp-v3-rh"); h.createSpan({ cls: "mp-v3-rk", text: "LANJUTKAN PEKERJAAN" }); h.createSpan({ cls: "mp-v3-rn", text: `${ds.length} draf belum selesai` });
	const g = c.createDiv("mp-v3-rd");
	for (const d of ds) { const b = g.createEl("button", { cls: "mp-v3-rdb" }); b.createSpan({ cls: "mp-v3-rdi", text: d.ic }); const t = b.createDiv(); t.createDiv({ cls: "mp-v3-rdt", text: d.t }); if (d.s) t.createDiv({ cls: "mp-v3-rds", text: d.s }); b.createSpan({ cls: "mp-v3-rdgo", text: "Lanjut →" }); b.onclick = () => (d.go ? d.go() : hub.navigate(d.page as Parameters<HubView["navigate"]>[0])); }
}

/** Kolom cari universal beranda (dipakai beranda klasik & dashboard 5.2): penyakit, obat, menu, gejala → diagnosis banding. */
export function homeSearch(hub: HubView, slot: HTMLElement) {
	const sw = slot.createDiv("mp-mh-searchwrap mp-h2-search");
	const box = sw.createDiv("mp-md-search mp-mx-search mp-mh-search");
	setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "search", cls: "mp-md-search-in mp-mh-q", attr: { placeholder: "Cari penyakit, obat, menu, anatomi, lab, ICD-10, pasien… (mis. pneumonia, dosis anak, JVP)", "aria-label": "Cari" } });
	inp.value = Q;
	const chips = sw.createDiv("mp-h2-try");
	chips.createSpan({ cls: "mp-small mp-muted", text: "Coba:" });
	for (const w of ["demam ruam nyeri sendi", "amoksisilin", "dosis anak", "batuk sesak demam", "CPPT", "hipertensi"]) { const b = chips.createEl("button", { cls: "mp-h2-chip", text: w }); b.onclick = () => { Q = w; inp.value = w; draw(); inp.focus(); }; }
	const res = sw.createDiv("mp-mh-res");
	let btns: HTMLButtonElement[] = [];
	const draw = () => {
		res.empty(); btns = [];
		const on = Q.trim().length >= 2;
		res.toggleClass("is-open", on); chips.toggleClass("is-hidden", on);
		if (!on) return;
		const syms = detectSyms(Q);
		if (syms.length >= 2) symptomBlock(hub, res, syms);
		const g = searchAll(hub, Q);
		if (!g.length) { if (syms.length < 2) res.createDiv({ cls: "mp-md-empty", text: "Tidak ditemukan. Coba kata lain, singkatan, atau ejaan lain." }); return; }
		btns = drawResults(res, g, () => { Q = ""; }, Q);
	};
	inp.oninput = () => { Q = inp.value; draw(); };
	keyNav(inp, () => btns, () => { Q = ""; inp.value = ""; draw(); });
	draw();
	if (Q) window.setTimeout(() => inp.focus(), 20);
}
