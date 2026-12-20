/**
 * 7.7 · Halaman utama Penyakit: koleksi pribadi, penyakit & kasus hari ini, dan tabel katalog yang bisa diurutkan.
 * Data: daftar penyakit MedPro (tidak dikurangi), status dipelajari, favorit, dan riwayat yang sudah ada.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { DISEASES, diseaseById, type Disease } from "../med-dis";
import { med } from "../medis";
import { isLearned } from "../dz-learn";
import { diseaseOfDay } from "../home/widgets";
import { dsConfirm, dsPopover } from "../ui/ds";
import { btn, pane } from "../ui/kit8";
import { SYS_B, tile } from "../ui/tiles";

export interface Coll { id: string; name: string; ids: string[] }
const CS = (hub: HubView) => store<{ list: Coll[] }>(hub, "dzColl", () => ({ list: [] }));
const TB = (hub: HubView) => store<{ sort: string; sys: string; st: string; n: number }>(hub, "dzTable", () => ({ sort: "az", sys: "", st: "", n: 60 }));
const CONTOH = ["Stase Bedah", "Persiapan UKMPPD", "Jaga IGD", "Internsip", "Kasus Puskesmas", "Sulit dipahami"];

/** Tambah/keluarkan penyakit dari koleksi (popover). */
export function collPopover(hub: HubView, anchor: HTMLElement, d: Disease) {
	dsPopover(hub.contentEl, anchor, (b, close) => {
		const S = CS(hub); b.createDiv({ cls: "mp5-col-h", text: "Simpan ke koleksi" });
		for (const c of S.list) { const l = b.createEl("label", { cls: "mp5-col-o" }); const x = l.createEl("input", { type: "checkbox" }); x.checked = c.ids.includes(d.id); l.createSpan({ text: `${c.name} (${c.ids.length})` }); x.onchange = () => { c.ids = x.checked ? [...new Set([...c.ids, d.id])] : c.ids.filter((y) => y !== d.id); hub.plugin.requestSave(); l.querySelector("span")!.setText(`${c.name} (${c.ids.length})`); }; }
		const f = b.createDiv("mp5-col-new"), i = f.createEl("input", { type: "text", attr: { placeholder: S.list.length ? "Nama koleksi baru" : `mis. ${CONTOH[0]}`, "aria-label": "Nama koleksi baru" } });
		const add = () => { const n = i.value.trim(); if (!n) return; S.list.push({ id: Math.random().toString(36).slice(2, 9), name: n, ids: [d.id] }); hub.plugin.requestSave(); close(); };
		btn(f, "Buat", "plus", add, "primary", { sm: true }); i.onkeydown = (e) => { if (e.key === "Enter") add(); };
		if (!S.list.length) { const s = b.createDiv("mp5-col-sug"); for (const n of CONTOH) s.createEl("button", { text: n, attr: { type: "button" } }).onclick = () => { i.value = n; i.focus(); }; }
	}, "mp5-col-pop");
}

/** Penyakit & kasus hari ini (ringkas). */
export function todayStrip(hub: HubView, host: HTMLElement, openDz: (id: string) => void) {
	const d = diseaseOfDay(), w = host.createDiv("mp5-today"), c = SYS_B[d.sys] ?? { c: "#4f46e5", t: "buku" };
	const a = w.createEl("button", { cls: "mp5-today-c", attr: { type: "button" } }); a.style.setProperty("--c", c.c); tile(a, c.t, 40); const t = a.createDiv("t"); t.createDiv({ cls: "k", text: "Penyakit hari ini" }); t.createDiv({ cls: "n", text: d.name }); t.createDiv({ cls: "s", text: d.def.length > 110 ? d.def.slice(0, 108) + "…" : d.def }); a.onclick = () => openDz(d.id);
	const b = w.createEl("button", { cls: "mp5-today-c", attr: { type: "button" } }); b.style.setProperty("--c", "#7c3aed"); tile(b, "pixel", 40); const u = b.createDiv("t"); u.createDiv({ cls: "k", text: "Kasus klinis hari ini" }); u.createDiv({ cls: "n", text: "Pixel Clinic" }); u.createDiv({ cls: "s", text: "Pasien virtual (data fiktif) dari database penyakit MedPro: anamnesis, pemeriksaan, diagnosis." }); b.onclick = () => hub.navigate("mgame");
}

/** Koleksi pribadi (dapat dilipat). */
export function collPane(hub: HubView, host: HTMLElement, openDz: (id: string) => void) {
	const S = CS(hub); const p = pane(host, { title: "Koleksi saya", icon: "folder-heart", sub: S.list.length ? `${S.list.length} koleksi` : "Kelompokkan penyakit sesuai kebutuhan Anda", fold: true, open: S.list.length > 0 });
	if (!S.list.length) { p.createDiv({ cls: "mpu-hint", text: "Buka penyakit lalu tekan \u201cKoleksi\u201d untuk menyimpannya, mis. Stase Bedah, Jaga IGD, atau Persiapan UKMPPD." }); return; }
	for (const c of S.list) {
		const r = p.createDiv("mp5-col-r"), h = r.createDiv("h"); h.createSpan({ cls: "n", text: c.name }); h.createSpan({ cls: "c", text: `${c.ids.length} penyakit` });
		const ren = h.createEl("button", { cls: "mp5-col-x", text: "Ubah nama", attr: { type: "button" } }); ren.onclick = () => { const i = createEl("input", { type: "text" }); i.value = c.name; h.querySelector(".n")!.replaceWith(i); i.focus(); const done = () => { c.name = i.value.trim() || c.name; hub.plugin.requestSave(); hub.renderPage(); }; i.onblur = done; i.onkeydown = (e) => { if (e.key === "Enter") done(); }; };
		const del = h.createEl("button", { cls: "mp5-col-x", text: "Hapus", attr: { type: "button" } }); del.onclick = async () => { if (await dsConfirm(hub.contentEl, { title: `Hapus koleksi \u201c${c.name}\u201d?`, message: "Hanya koleksinya yang dihapus; materi penyakit tidak berubah.", confirm: "Hapus", danger: true })) { S.list = S.list.filter((x) => x !== c); hub.plugin.requestSave(); hub.renderPage(); } };
		const L = r.createDiv("l"); for (const id of c.ids) { const d = diseaseById(id); if (!d) continue; const x = L.createEl("button", { attr: { type: "button" } }); x.style.setProperty("--c", SYS_B[d.sys]?.c ?? "#4f46e5"); tile(x, SYS_B[d.sys]?.t ?? "buku", 22); x.createSpan({ text: d.name }); x.onclick = () => openDz(d.id); }
	}
}

/** Tabel katalog: urutkan & saring; dirender bertahap. */
export function tablePane(hub: HubView, host: HTMLElement, sysName: (id: string) => string, openDz: (id: string) => void) {
	const T = TB(hub), m = med(hub.plugin) as ReturnType<typeof med> & { disFav?: string[]; disRecent?: string[] };
	const p = pane(host, { title: "Tabel penyakit", icon: "table", sub: `${DISEASES.length} penyakit · urutkan dan saring`, fold: true, open: false });
	const bar = p.createDiv("mp5-tb-bar"), box = p.createDiv("mp5-tb-box");
	const sel = (lab: string, opts: [string, string][], v: string, on: (x: string) => void) => { const s = bar.createEl("select", { attr: { "aria-label": lab } }); for (const [k, l] of opts) s.createEl("option", { value: k, text: l }); s.value = v; s.onchange = () => { on(s.value); T.n = 60; hub.plugin.requestSave(); draw(); }; };
	sel("Urutkan", [["az", "Nama A–Z"], ["za", "Nama Z–A"], ["recent", "Terakhir dibuka"], ["skdi", "Kompetensi SKDI"]], T.sort, (x) => (T.sort = x));
	sel("Sistem", [["", "Semua sistem"], ...[...new Set(DISEASES.map((d) => d.sys))].map((s) => [s, sysName(s)] as [string, string]).sort((a, b) => a[1].localeCompare(b[1]))], T.sys, (x) => (T.sys = x));
	sel("Status", [["", "Semua status"], ["belum", "Belum dipelajari"], ["sudah", "Sudah dipelajari"], ["fav", "Favorit"]], T.st, (x) => (T.st = x));
	const cnt = bar.createSpan("mp5-tb-n");
	const draw = () => {
		box.empty(); const fav = new Set(m.disFav ?? []), rec = m.disRecent ?? [];
		let X = DISEASES.filter((d) => (!T.sys || d.sys === T.sys) && (!T.st || (T.st === "belum" ? !isLearned(hub, d.id) : T.st === "sudah" ? isLearned(hub, d.id) : fav.has(d.id))));
		if (T.sort === "az") X = [...X].sort((a, b) => a.name.localeCompare(b.name)); else if (T.sort === "za") X = [...X].sort((a, b) => b.name.localeCompare(a.name)); else if (T.sort === "skdi") X = [...X].sort((a, b) => b.lvl.localeCompare(a.lvl) || a.name.localeCompare(b.name)); else X = [...X].sort((a, b) => { const i = rec.indexOf(a.id), j = rec.indexOf(b.id); return (i < 0 ? 1e9 : i) - (j < 0 ? 1e9 : j) || a.name.localeCompare(b.name); });
		cnt.setText(`${X.length} hasil`);
		const tw = box.createDiv("mp-k-tablewrap"), t = tw.createEl("table", { cls: "mp-k-table mp5-tb" }), hr = t.createEl("thead").createEl("tr"); for (const h of ["Penyakit", "Sistem", "ICD-10", "SKDI", "Status", ""]) hr.createEl("th", { text: h });
		const tb = t.createEl("tbody");
		for (const d of X.slice(0, T.n)) {
			const r = tb.createEl("tr"), a = r.createEl("td").createEl("button", { cls: "mp5-tb-n2", attr: { type: "button" } }); a.createSpan({ cls: "n", text: d.name }); if (d.en) a.createSpan({ cls: "e", text: d.en }); a.onclick = () => openDz(d.id);
			const sy = r.createEl("td"), sc = SYS_B[d.sys]; sy.createSpan({ cls: "mp5-tb-sys", text: sysName(d.sys) }).style.setProperty("--c", sc?.c ?? "#64748b");
			r.createEl("td", { text: d.icd?.split(/[,;]/)[0].trim() ?? "—" }); r.createEl("td", { text: d.lvl });
			const L = isLearned(hub, d.id); r.createEl("td").createSpan({ cls: "mp5-tb-st " + (L ? "is-ok" : ""), text: L ? "Sudah" : "Belum" });
			const f = r.createEl("td").createEl("button", { cls: "mp5-tb-fav" + (fav.has(d.id) ? " is-on" : ""), text: fav.has(d.id) ? "★" : "☆", attr: { type: "button", "aria-label": fav.has(d.id) ? `Hapus ${d.name} dari favorit` : `Tambah ${d.name} ke favorit` } });
			f.onclick = () => { const F = (m.disFav ??= []); const on = F.includes(d.id); m.disFav = on ? F.filter((y) => y !== d.id) : [...F, d.id]; hub.plugin.requestSave(); f.toggleClass("is-on", !on); f.setText(on ? "☆" : "★"); };
		}
		if (X.length > T.n) btn(box, `Tampilkan ${Math.min(60, X.length - T.n)} lagi`, "chevron-down", () => { T.n += 60; draw(); }, "", { sm: true });
	};
	// Baris tabel baru dibuat saat panel dibuka (menghemat waktu render halaman utama).
	const host2 = p.closest(".mpu-pane") ?? p; if (!host2.hasClass("is-shut")) draw(); else { const mo = new MutationObserver(() => { if (!host2.hasClass("is-shut")) { mo.disconnect(); draw(); } }); mo.observe(host2, { attributes: true, attributeFilter: ["class"] }); }
}
