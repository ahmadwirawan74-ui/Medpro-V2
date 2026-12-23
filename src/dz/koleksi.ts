/**
 * Halaman Penyakit — koleksi pribadi, penyakit & kasus hari ini, kisi bergambar, dan tabel medis yang bisa diurutkan.
 * Data: daftar penyakit MedPro (tidak dikurangi), status dipelajari, favorit, dan koleksi pengguna yang sudah ada.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { LEVELS, diseaseById, type Disease } from "../med-dis";
import { med } from "../medis";
import { sysColor } from "../med-ui";
import { isLearned } from "../dz-learn";
import { diseaseOfDay } from "../home/widgets";
import { sk26Of } from "../skd26";
import { organ } from "../ui/art";
import { dsBadge, dsBtn, dsConfirm, dsEmpty, dsPopover } from "../ui/ds";
import { tile } from "../ui/ikon";
import { sysName, type SkdiRow } from "./keadaan";
import { saatLepas } from "../ui/lepas";

export interface Coll { id: string; name: string; ids: string[] }
const CS = (hub: HubView) => store<{ list: Coll[] }>(hub, "dzColl", () => ({ list: [] }));
const TB = (hub: HubView) => store<{ sort: string; sys: string; st: string; n: number }>(hub, "dzTable", () => ({ sort: "", sys: "", st: "", n: 60 }));
const CONTOH = ["Stase Bedah", "Persiapan UKMPPD", "Jaga IGD", "Internsip", "Kasus Puskesmas", "Sulit dipahami"];

/** Tambah/keluarkan penyakit dari koleksi (popover). */
export function collPopover(hub: HubView, anchor: HTMLElement, d: Disease) {
	dsPopover(hub.contentEl, anchor, (b, close) => {
		const S = CS(hub); b.createDiv({ cls: "mp-kol-h", text: "Simpan ke koleksi" });
		for (const c of S.list) { const l = b.createEl("label", { cls: "mp-kol-o" }); const x = l.createEl("input", { type: "checkbox" }); x.checked = c.ids.includes(d.id); l.createSpan({ text: `${c.name} (${c.ids.length})` }); x.onchange = () => { c.ids = x.checked ? [...new Set([...c.ids, d.id])] : c.ids.filter((y) => y !== d.id); hub.plugin.requestSave(); l.querySelector("span")!.setText(`${c.name} (${c.ids.length})`); }; }
		const f = b.createDiv("mp-kol-new"), i = f.createEl("input", { type: "text", cls: "mp-ds-input", attr: { placeholder: S.list.length ? "Nama koleksi baru" : `mis. ${CONTOH[0]}`, "aria-label": "Nama koleksi baru" } });
		const add = () => { const n = i.value.trim(); if (!n) return; S.list.push({ id: Math.random().toString(36).slice(2, 9), name: n, ids: [d.id] }); hub.plugin.requestSave(); close(); };
		dsBtn(f, "Buat", { icon: "plus", variant: "primary", size: "sm", on: () => add() }); i.onkeydown = (e) => { if (e.key === "Enter") add(); };
		if (!S.list.length) { const s = b.createDiv("mp-kol-sug"); for (const n of CONTOH) s.createEl("button", { cls: "mp-md-rchip is-link", text: n, attr: { type: "button" } }).onclick = () => { i.value = n; i.focus(); }; }
	}, "mp-kol-pop");
}

/** Penyakit & kasus hari ini. */
export function todayStrip(hub: HubView, host: HTMLElement, openDz: (id: string) => void) {
	const d = diseaseOfDay(), w = host.createDiv("mp-hari");
	const a = w.createEl("button", { cls: "mp-hari-c", attr: { type: "button" } }); a.style.setProperty("--c", sysColor(d.sys)); const og = organ(d.sys); if (og) a.appendChild(og); const t = a.createDiv("mp-grow"); t.createDiv({ cls: "mp-hari-k", text: "Penyakit hari ini" }); t.createDiv({ cls: "mp-hari-n", text: d.name }); t.createDiv({ cls: "mp-small mp-muted", text: d.def.length > 110 ? d.def.slice(0, 108) + "…" : d.def }); a.onclick = () => openDz(d.id);
	const b = w.createEl("button", { cls: "mp-hari-c", attr: { type: "button" } }); b.style.setProperty("--c", "#7c3aed"); tile(b, "pixel", 40); const u = b.createDiv("mp-grow"); u.createDiv({ cls: "mp-hari-k", text: "Kasus klinis hari ini" }); u.createDiv({ cls: "mp-hari-n", text: "Pixel Clinic" }); u.createDiv({ cls: "mp-small mp-muted", text: "Pasien virtual (data fiktif) dari database penyakit MedPro: anamnesis, pemeriksaan, diagnosis." }); b.onclick = () => hub.navigate("mgame");
}

/** Koleksi pribadi. */
export function collPane(hub: HubView, host: HTMLElement, openDz: (id: string) => void) {
	const S = CS(hub), p = host.createDiv("mp-md-card mp-kol"); const hd = p.createDiv("mp-md-card-h"); hd.createSpan({ cls: "mp-md-card-ic", text: "🗂️" }); hd.createSpan({ cls: "mp-md-card-t", text: S.list.length ? `Koleksi saya (${S.list.length})` : "Koleksi saya" });
	if (!S.list.length) { dsEmpty(p, "folder-heart", "Belum ada koleksi", "Buka penyakit, tekan ⋯ lalu “Simpan ke koleksi” — mis. Stase Bedah, Jaga IGD, atau Persiapan UKMPPD."); return; }
	for (const c of S.list) {
		const r = p.createDiv("mp-kol-r"), h = r.createDiv("mp-kol-rh"); h.createSpan({ cls: "n", text: c.name }); h.createSpan({ cls: "mp-small mp-muted", text: `${c.ids.length} penyakit` });
		dsBtn(h, "Ubah nama", { variant: "ghost", size: "sm", on: () => { const i = createEl("input", { type: "text", cls: "mp-ds-input" }); i.value = c.name; h.querySelector(".n")!.replaceWith(i); i.focus(); let ok = false; const done = () => { if (ok) return; ok = true; c.name = i.value.trim() || c.name; hub.plugin.requestSave(); host.empty(); collPane(hub, host, openDz); }; i.onblur = done; i.onkeydown = (e) => { if (e.key === "Enter") done(); }; } });
		dsBtn(h, "Hapus", { variant: "ghost", size: "sm", on: async () => { if (await dsConfirm(hub.contentEl, { title: `Hapus koleksi “${c.name}”?`, message: "Hanya koleksinya yang dihapus; materi penyakit tidak berubah.", confirm: "Hapus", danger: true })) { S.list = S.list.filter((x) => x !== c); hub.plugin.requestSave(); host.empty(); collPane(hub, host, openDz); } } });
		const L = r.createDiv("mp-dz-links"); for (const id of c.ids) { const d = diseaseById(id); if (!d) continue; const x = L.createEl("button", { cls: "mp-md-rchip is-link", attr: { type: "button" } }); const og = organ(d.sys); if (og) x.appendChild(og); x.createSpan({ text: d.name }); x.onclick = () => openDz(d.id); }
	}
}

/** Satu kartu di tampilan kisi bergambar. */
export function kisi(hub: HubView, host: HTMLElement, r: SkdiRow, on: () => void) {
	const d = r.d, b = host.createEl("button", { cls: "mp-kisi" + (d ? "" : " is-skdi"), attr: { type: "button", ...(d ? { "data-menu": `dz:${d.id}` } : {}) } }); b.style.setProperty("--c", sysColor(r.sys.id)); const og = organ(r.sys.id), ic = b.createDiv("mp-kisi-ic"); if (og) ic.appendChild(og); else ic.setText(r.sys.icon);
	b.createDiv({ cls: "mp-kisi-n", text: r.name }); b.createDiv({ cls: "mp-kisi-d", text: d?.def ?? r.cat }); const f = b.createDiv("mp-kisi-f"); if (d?.icd) f.createSpan({ cls: "mp-kisi-i", text: d.icd.split(/[,;/]/)[0].trim() }); const lv = f.createSpan({ cls: "mp-dz-lvl", text: `SKDI ${r.lvl}` }); lv.style.setProperty("--c", LEVELS[r.lvl]?.color ?? "#64748b"); if (d && isLearned(hub, d.id)) { b.addClass("is-learned"); f.createSpan({ cls: "mp-kisi-ok", text: "✓ dipelajari" }); } b.onclick = on;
}

/** Tabel medis: judul kolom untuk mengurutkan, baris digambar bertahap. */
export function tabel(hub: HubView, host: HTMLElement, rows: SkdiRow[], on: (r: SkdiRow) => void) {
	const T = TB(hub), m = med(hub.plugin), fav = () => (m.disFav ??= []);
	const COL: [string, string, ((a: SkdiRow, b: SkdiRow) => number) | null][] = [["az", "Penyakit", (a, b) => a.name.localeCompare(b.name, "id")], ["sys", "Sistem", (a, b) => sysName(a.sys.id).localeCompare(sysName(b.sys.id), "id")], ["icd", "ICD-10", (a, b) => (a.d?.icd ?? "zz").localeCompare(b.d?.icd ?? "zz")], ["skdi", "SKDI", (a, b) => b.lvl.localeCompare(a.lvl)], ["skd", "SKD 2026", (a, b) => (sk26Of(b.d?.id ?? "") ?? "").localeCompare(sk26Of(a.d?.id ?? "") ?? "")], ["st", "Status", (a, b) => Number(!!b.d && isLearned(hub, b.d.id)) - Number(!!a.d && isLearned(hub, a.d.id))], ["", "", null]];
	const [key, dir] = [T.sort.replace(/^-/, ""), T.sort.startsWith("-") ? -1 : 1], c = COL.find((x) => x[0] === key)?.[2], X = c ? [...rows].sort((a, b) => c(a, b) * dir) : rows; let n = 60;
	const tw = host.createDiv("mp-dzx-ts mp-dzt-w"), t = tw.createEl("table", { cls: "mp-dzx-t mp-dzt" }), hr = t.createEl("thead").createEl("tr");
	for (const [k, l, f] of COL) { const th = hr.createEl("th", { attr: { scope: "col" } }); if (!f) continue; const b = th.createEl("button", { cls: "mp-dzt-h" + (key === k ? " is-on" : ""), text: l + (key === k ? (dir > 0 ? " ↑" : " ↓") : ""), attr: { type: "button", title: `Urutkan menurut ${l}` } }); th.setAttr("aria-sort", key === k ? (dir > 0 ? "ascending" : "descending") : "none"); b.onclick = () => { T.sort = key === k ? (dir > 0 ? "-" + k : "") : k; hub.plugin.requestSave(); host.empty(); tabel(hub, host, rows, on); }; }
	const tb = t.createEl("tbody"); let at = 0;
	const add = () => { for (const r of X.slice(at, n)) {
		at++; const d = r.d, tr = tb.createEl("tr"), a = tr.createEl("th", { attr: { scope: "row" } }).createEl("button", { cls: "mp-dz-lk", attr: { type: "button" } }); a.createSpan({ text: r.name }); if (d?.en && d.en !== r.name) a.createSpan({ cls: "mp-dzt-e", text: d.en }); a.onclick = () => on(r);
		const sy = tr.createEl("td").createSpan({ cls: "mp-dzt-s" }), og = organ(r.sys.id); if (og) sy.appendChild(og); sy.createSpan({ text: sysName(r.sys.id) }); tr.createEl("td", { cls: "mp-dzt-i", text: d?.icd?.split(/[,;]/)[0].trim() ?? "—" }); const lv = tr.createEl("td").createSpan({ cls: "mp-dz-lvl", text: r.lvl }); lv.style.setProperty("--c", LEVELS[r.lvl]?.color ?? "#64748b"); const k = d ? sk26Of(d.id) : undefined; tr.createEl("td", { text: k === "T" ? "Tuntas" : k === "R" ? "Awal & rujuk" : "—" });
		const L = !!d && isLearned(hub, d.id); dsBadge(tr.createEl("td"), d ? (L ? "Sudah" : "Belum") : "Ringkas SKDI", L ? "green" : ""); const fc = tr.createEl("td"); if (!d) continue; const f = fc.createEl("button", { cls: "mp-dzt-f", attr: { type: "button" } }); const paint = () => { const o = fav().includes(d.id); f.toggleClass("is-on", o); f.setText(o ? "★" : "☆"); f.setAttr("aria-label", o ? `Hapus ${d.name} dari favorit` : `Tambah ${d.name} ke favorit`); }; paint(); f.dataset.emoji = "1"; f.onclick = () => { m.disFav = fav().includes(d.id) ? fav().filter((y) => y !== d.id) : [...fav(), d.id]; hub.plugin.requestSave(); paint(); };
	} };
	add(); const end = host.createDiv("mp-dz-end"); if (X.length <= n) { end.remove(); return; } const io = new IntersectionObserver((e) => { if (!end.isConnected) { io.disconnect(); return; } if (!e.some((x) => x.isIntersecting)) return; n += 60; add(); if (at >= X.length) { io.disconnect(); end.remove(); } else { io.unobserve(end); io.observe(end); } }, { root: hub.mainEl, rootMargin: "700px" }); io.observe(end); saatLepas(end, () => io.disconnect());
}
