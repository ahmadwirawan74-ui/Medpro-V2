/**
 * MedPro 8 — Ruang penyakit: tiga panel (daftar · materi · konteks) dengan lima mode baca.
 *   Ringkas  = satu layar untuk mengingat kembali   Klinis = alur kerja di depan pasien
 *   Lengkap  = 14 bab                              Ujian  = poin, pembeda, kasus, kuis, kartu
 *   Fokus    = satu bab per layar tanpa panel
 * Isi medis seluruhnya dari database yang sama (med-dis, dz51, dz-plus); modul ini hanya menyusun tampilannya.
 */
import { Notice } from "obsidian";
import { arenaPanel, practiceStrip } from "../arena";
import { bagianStrip } from "../bagian";
import { bookDone, bookJump, bookMarks, dzBook } from "../dz-book";
import { bookToc, type BookCtl } from "../ui/buku";
import { cardsOf, dueCards, dxExtra, dzSettings, dzStats, fotoTab, klasTables, noteLearned, pasienTab, PLUS, popTab, redFlags, ringkasExtra, roleBox, srcExtra, srsPanel, txExtra, txLead } from "../dz-extra";
import { dzGallery } from "../dz-img";
import { dzQuiz, isLearned, quizBest, toggleLearned } from "../dz-learn";
import { renderPatoMap } from "../dz-mindmap";
import { patoMap } from "../dz-pato";
import { openCompare, openQuickCard } from "../dz-tools";
import { deepOf, findDisease } from "../dz51/index";
import { openBinder } from "../f-binder";
import { diseaseSpeech, ttsButton } from "../f-tts";
import { epiCard, openGeoTopic } from "../geo/epi-card";
import { topicsForDisease } from "../geo/kemenkes";
import { diseaseOfDay } from "../home/widgets";
import type { HubView, Page } from "../hub-view";
import { store } from "../kit";
import { anatForDisease, openAnat } from "../med-anat";
import { cpptPrefill } from "../med-cppt";
import { DRUGS } from "../med-data";
import type { Disease } from "../med-dis";
import { DISEASES, diseaseById, LEVELS, rowsOf } from "../med-dis";
import { checkIx } from "../med-engine";
import { PF } from "../med-pf";
import { openPf } from "../med-pfui";
import { SKDI_CATS, SKDI_ROWS, SKDI_SYS } from "../med-skdi";
import { acc, mlist } from "../med-ui";
import { disclaimer, drugById, med, openDrug } from "../medis";
import { diseaseCards, rxPanel, TODO } from "../medis3";
import { racikForDz, racikLoad } from "../racik";
import { progForDisease } from "../rehab/data";
import { openRehabFromLink } from "../rehab/link";
import { rnHasDz } from "../rn/store";
import { rnDiseaseTab, rnQuizBox } from "../rn/ui";
import { addDrugToRx, rxForDisease } from "../rx-pro";
import { homeMode } from "../shell/mode";
import { modColor, modIcon } from "../shell/modul";
import { pvDisease, pvDrug } from "../shell/preview";
import { SYS_B, tile } from "../ui/tiles";
import { actTiles, glanceB, kicker, ringPct } from "../ui/studio513";
import { pageState } from "../shell/state";
import { SK26_LONG, sk26Items, sk26Of } from "../skd26";
import { SKD26_REF } from "../skd2026";
import { dsMenuItem, dsPopover } from "../ui/ds";
import { hoverCard } from "../ui/hover";
import { calcChips, clinicalWs, knowledgeGraph } from "./klinis";
import { collPane, collPopover, tablePane, todayStrip } from "./koleksi";
import { highlights } from "./sorot";
import { fuzzyScore } from "./cari";
import { dsConfirm } from "../ui/ds";
import { SYS_ICON } from "../ui/icons";
import { btn, empty, ib, icon, line, pane, ring, search, seg, split, status, tag, vlist, type Split, type VList } from "../ui/kit8";

export type DzMode = "ringkas" | "klinis" | "lengkap" | "ujian" | "fokus";
/** Keadaan halaman (dipulihkan per tab & riwayat lewat pageState). */
export const DZ = { q: "", sys: "", lvl: "", sk26: "", mode: "all", grp: "skdi" as "skdi" | "az", open: "", tab: "buku", rx: 0 };
pageState("medpenyakit", { get: () => ({ open: DZ.open, tab: DZ.tab, sys: DZ.sys }), set: (s) => Object.assign(DZ, { open: "", tab: DZ.tab }, (s as object) ?? {}), title: () => (DZ.open && DZ.open !== "@" ? diseaseById(DZ.open)?.name : undefined) });

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const SN = new Map(SKDI_SYS.map((s) => [s.id, s.name.replace(/^Sistem /, "")]));
const sysName = (id: string) => SN.get(id) ?? id;
const sico = (id: string) => SYS_ICON[id] ?? "stetoskop";

/** Buka materi. Tanpa `tab`: memakai mode baca terakhir (awal: Lengkap di mode Belajar, Alur klinis di mode Klinis). */
export function openDisease(hub: HubView, id: string, tab?: string) {
	if (hub.page === "medpenyakit") hub.pushHist();
	DZ.open = id; DZ.tab = tab ?? (pref(hub).tab || (homeMode(hub) === "clinic" ? "alur" : "buku"));
	const m = med(hub.plugin); m.disRecent = [id, ...(m.disRecent ?? []).filter((x) => x !== id)].slice(0, 30); const qq = DZ.q.trim(); if (qq.length >= 2 && hub.page === "medpenyakit") { const H = qHist(hub); H.list = [qq, ...H.list.filter((x) => x.toLowerCase() !== qq.toLowerCase())].slice(0, 8); } hub.plugin.requestSave(); hub.scrollTopNext = true;
	if (hub.page === "medpenyakit") hub.renderPage(); else hub.navigate("medpenyakit");
}
export function openDiseaseSys(hub: HubView, sys: string) { if (hub.page === "medpenyakit") hub.pushHist(); Object.assign(DZ, { open: "", sys, q: "", lvl: "", mode: "all" }); hub.scrollTopNext = true; if (hub.page === "medpenyakit") hub.renderPage(); else hub.navigate("medpenyakit"); }
const pref = (hub: HubView) => store<{ tab: string }>(hub, "dzRuang", () => ({ tab: "" }));
const TAB_SCROLL = new Map<string, number>();
const qHist = (hub: HubView) => store<{ list: string[] }>(hub, "dzQHist", () => ({ list: [] }));

// ================================================================ data daftar
interface It { d: Disease; cat: string; no: number; key: string; alias: string }
let ITEMS: It[] | null = null; const TXT = new Map<string, string>();
/** Semua penyakit, urut sistem → kategori SKDI → nomor; nama butir SKDI lain jadi alias pencarian. */
function items(): It[] {
	if (ITEMS) return ITEMS; const m = new Map<string, It>(); const so = new Map(SKDI_SYS.map((s, i) => [s.id, i]));
	SKDI_ROWS.forEach((r, i) => { const d = DISEASES.find((x) => x.skdi?.includes(i)) ?? rowDisease(i); if (!d) return; const e = m.get(d.id); if (e) { if (!e.alias.includes(r[3])) e.alias += " · " + r[3]; } else m.set(d.id, { d, cat: SKDI_CATS[r[1]], no: i, key: "", alias: r[3] === d.name ? "" : r[3] }); });
	for (const d of DISEASES) if (!m.has(d.id)) m.set(d.id, { d, cat: "Tambahan di luar daftar SKDI", no: 9e5, key: "", alias: "" });
	ITEMS = [...m.values()]; for (const x of ITEMS) x.key = norm(`${x.d.name} ${x.d.en ?? ""} ${x.d.icd ?? ""} ${x.alias}`);
	ITEMS.sort((a, b) => (so.get(a.d.sys) ?? 99) - (so.get(b.d.sys) ?? 99) || a.no - b.no); return ITEMS;
}
const RD = new Map<number, Disease>(); for (const d of DISEASES) for (const i of rowsOf(d.id)) if (!RD.has(i)) RD.set(i, d);
const rowDisease = (i: number) => RD.get(i);
const deepText = (d: Disease) => { let t = TXT.get(d.id); if (t === undefined) { t = norm([d.def, ...d.klinis, ...d.drugs, ...d.etio.slice(0, 3)].join(" ")); TXT.set(d.id, t); } return t; };
const FILTER: [string, string][] = [["all", "Semua"], ["todo", "Belum"], ["fav", "Favorit"], ["recent", "Riwayat"], ["learned", "Dipelajari"], ["mark", "Penanda bab"], ["rx", "Ada resep"], ["note", "Catatan saya"], ["deep", "Materi mendalam"]];

// ================================================================ halaman
export function renderMedDisease(hub: HubView, el: HTMLElement) {
	const d = DZ.open && DZ.open !== "@" ? diseaseById(DZ.open) : undefined, fokus = DZ.tab === "fokus" && !!d; if (DZ.open && DZ.open !== "@" && !d) DZ.open = "";
	const sp = split(hub, el, { key: "dz", left: "Daftar penyakit", right: d ? "Konteks penyakit" : undefined, detail: !!DZ.open, read: !!d, cls: fokus ? "is-fokus" : "" });
	if (!fokus) listPanel(hub, sp.left, sp);
	if (d) detail(hub, sp, d, el); else landing(hub, sp.main);
}

// ================================================================ panel kiri: daftar
let LIST: { el: HTMLElement; v: VList<It | string> } | null = null;
function listPanel(hub: HubView, host: HTMLElement, sp: Split) {
	const B = hub.contentEl.hasClass("mp-b");
	const m = med(hub.plugin); m.disFav ??= []; const all = items(), marks = new Set(bookMarks(hub).map((x) => x[0]));
	const h = host.createDiv("mpu-sp-h"); h.createEl("h2", { text: "Penyakit" }); const n = h.createSpan({ cls: "mpu-hint" });
	ib(h, "shuffle", "Buka penyakit acak yang belum dipelajari", () => { const p = all.filter((x) => !isLearned(hub, x.d.id) && (!DZ.sys || x.d.sys === DZ.sys)); const q = p.length ? p : all; openDisease(hub, q[Math.floor(Math.random() * q.length)].d.id); }, { cls: "is-sm" });
	ib(h, "toga", "Beranda penyakit: progres, koleksi, tabel, penyakit hari ini", () => { if (DZ.open !== "@") { hub.pushHist(); DZ.open = "@"; hub.scrollTopNext = true; hub.renderPage(); } }, { cls: "is-sm" });
	const f = host.createDiv("mpu-sp-f"), inp = search(f, "Cari penyakit, gejala, ICD, atau istilah medis…", DZ.q, (q) => { DZ.q = q; draw(); }, { wait: 110 });
	inp.onkeydown = (e) => { if (e.key === "ArrowDown") { e.preventDefault(); v.focus(); } else if (e.key === "Enter") { const x = rows.find((r) => typeof r !== "string") as It | undefined; if (x) openDisease(hub, x.d.id); } };
	{ // 7.7: riwayat pencarian (hanya kata kunci, tersimpan lokal; bisa dihapus)
		const qh = f.createDiv({ cls: "mpz-qh is-hidden", attr: { "aria-label": "Riwayat pencarian" } }); let tm = 0;
		const fill = () => { qh.empty(); const H = qHist(hub).list; if (!H.length || inp.value.trim()) { qh.addClass("is-hidden"); return; } qh.removeClass("is-hidden"); qh.createSpan({ cls: "k", text: "Terakhir dicari" }); for (const t of H) { const b = qh.createEl("button", { text: t, attr: { type: "button" } }); b.onmousedown = (e) => e.preventDefault(); b.onclick = () => { inp.value = t; inp.dispatchEvent(new Event("input", { bubbles: true })); qh.addClass("is-hidden"); }; } const x = qh.createEl("button", { cls: "x", text: "Hapus riwayat", attr: { type: "button" } }); x.onmousedown = (e) => e.preventDefault(); x.onclick = () => { qHist(hub).list = []; hub.plugin.requestSave(); fill(); }; };
		inp.addEventListener("focus", fill); inp.addEventListener("input", () => qh.addClass("is-hidden")); inp.addEventListener("blur", () => { window.clearTimeout(tm); tm = window.setTimeout(() => qh.addClass("is-hidden"), 150); });
	}
	const sysRow = f.createDiv({ cls: "mpz-sys", attr: { role: "group", "aria-label": "Sistem organ" } });
	for (const [id, t] of [["", "Semua sistem"], ...SKDI_SYS.map((s) => [s.id, sysName(s.id)])]) { const b = sysRow.createEl("button", { cls: DZ.sys === id ? "is-on" : "", attr: { type: "button", title: t, "aria-label": t, "aria-pressed": String(DZ.sys === id) } }); if (!(B && id && tile(b, SYS_B[id]?.t ?? "buku", 26))) icon(b, id ? sico(id) : "layout-grid", 18); b.onclick = () => { DZ.sys = DZ.sys === id ? "" : id; sysRow.querySelectorAll("button").forEach((x) => { const on = x === b ? DZ.sys === id : !DZ.sys && x === sysRow.firstChild; x.toggleClass("is-on", on); x.setAttr("aria-pressed", String(on)); }); draw(); }; }
	const fr = f.createDiv("mpz-filt"); const st = fr.createEl("select", { attr: { "aria-label": "Status" } }); for (const [id, l] of FILTER) st.createEl("option", { value: id, text: l }); st.value = DZ.mode; st.onchange = () => { DZ.mode = st.value; draw(); };
	const lv = fr.createEl("select", { attr: { "aria-label": "Kompetensi SKDI" } }); for (const [id, l] of [["", "Kompetensi"], ...Object.keys(LEVELS).map((k) => [k, `${k} · ${LEVELS[k].short}`])]) lv.createEl("option", { value: id, text: l }); lv.value = DZ.lvl; lv.onchange = () => { DZ.lvl = lv.value; draw(); };
	const more = ib(fr, "sliders-horizontal", "Filter lain", (e) => dsPopover(hub.contentEl, e.currentTarget as HTMLElement, (p) => {
		const b = p.createDiv("mpz-fpop"); b.createDiv({ cls: "mpu-hint", text: "Standar Kompetensi Dokter 2026" }); seg(b, [["", "Semua"], ["T", "Tuntas"], ["R", "Awal & rujuk"], ["x", "Tidak tercantum"]] as const, DZ.sk26 as "", (x) => { DZ.sk26 = x; more.toggleClass("is-on", !!DZ.sk26); draw(); }, "SKD 2026"); b.createDiv({ cls: "mpu-hint", text: "Urutan" }); seg(b, [["skdi", "Sistem & kategori SKDI"], ["az", "A–Z"]] as const, DZ.grp, (x) => { DZ.grp = x; draw(); }, "Urutan"); b.createDiv({ cls: "mpu-hint", text: "Belajar harian & penyakit endemik daerah" }); dzSettings(hub, b);
	}), { cls: "is-sm" + (DZ.sk26 ? " is-on" : "") });
	const box = host.createDiv("mpz-list"), narrow = hub.contentEl.hasClass("mp-narrow"); let rows: (It | string)[] = []; const RH = Math.round(45 * Math.max(.94, parseFloat(getComputedStyle(document.body).getPropertyValue("--mp-fz")) || 1));
	const v: VList<It | string> = vlist<It | string>(box, { label: "Daftar penyakit", rowH: (x) => (typeof x === "string" ? 30 : narrow ? 58 : RH), skip: (x) => typeof x === "string", on: (x) => typeof x !== "string" && x.d.id === DZ.open, open: (x) => { if (typeof x !== "string") openDisease(hub, x.d.id); }, row: (r, x) => {
		if (typeof x === "string") { r.createSpan({ text: x }); return; }
		const { d } = x, lr = isLearned(hub, d.id); { const ic = r.createSpan("ic"); if (!(B && tile(ic, SYS_B[d.sys]?.t ?? "buku", 26))) icon(ic, sico(d.sys), 18); } const t = r.createSpan("t"); const nm = t.createSpan("n"); hl(nm, d.name, DZ.q); const alias = DZ.q && x.alias && !d.name.toLowerCase().includes(DZ.q.toLowerCase()) ? x.alias.split(" · ").find((a) => a.toLowerCase().includes(DZ.q.toLowerCase())) : ""; t.createSpan({ cls: "s", text: alias ? `SKDI: ${alias}` : d.en && d.en !== d.name ? d.en : x.cat });
		const e = r.createSpan("e"); if (d.icd) e.createSpan({ cls: "c", text: d.icd.split(/[,;/]/)[0].trim() }); const k = e.createSpan("k"); if (m.disFav!.includes(d.id)) icon(k.createSpan("fv"), "star", 12); if (lr) icon(k.createSpan({ cls: "ok", attr: { title: "Sudah dipelajari" } }), "circle-check", 13); k.createSpan({ cls: "lv is-" + d.lvl[0], text: d.lvl });
	} });
	const draw = () => {
		const q = norm(DZ.q); let L = all.filter((x) => (!DZ.sys || x.d.sys === DZ.sys) && (!DZ.lvl || x.d.lvl === DZ.lvl) && (!DZ.sk26 || (DZ.sk26 === "x" ? !sk26Of(x.d.id) : sk26Of(x.d.id) === DZ.sk26)));
		const M = DZ.mode; if (M === "fav") L = L.filter((x) => m.disFav!.includes(x.d.id)); else if (M === "learned") L = L.filter((x) => isLearned(hub, x.d.id)); else if (M === "todo") L = L.filter((x) => !isLearned(hub, x.d.id)); else if (M === "deep") L = L.filter((x) => PLUS[x.d.id]); else if (M === "rx") L = L.filter((x) => x.d.rx.length); else if (M === "note") L = L.filter((x) => noteOf(hub, x.d)); else if (M === "mark") L = L.filter((x) => marks.has(x.d.id)); else if (M === "recent") { const r = m.disRecent ?? []; L = r.map((id) => L.find((x) => x.d.id === id)).filter((x): x is It => !!x); }
		let fz = false, deepFrom = -1; const base = L;
		if (q) { const ws = q.split(" "), sc = (x: It) => (x.key.startsWith(q) ? 4 : ws.every((w) => x.key.includes(" " + w) || x.key.startsWith(w)) ? 3 : ws.every((w) => x.key.includes(w)) ? 2 : ws.every((w) => x.key.includes(w) || deepText(x.d).includes(w)) ? 1 : 0); const S = L.map((x) => [x, sc(x)] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]); L = S.map((x) => x[0]); deepFrom = S.findIndex((x) => x[1] === 1); }
		// 7.7: tidak ada hasil persis → coba ejaan mirip (toleran salah ketik), diberi label jelas.
		if (q && !L.length && q.replace(/ /g, "").length >= 4) { L = base.map((x) => [x, fuzzyScore(x.key, q)] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 40).map((x) => x[0]); fz = L.length > 0; }
		if (DZ.grp === "az" && !q && M !== "recent") L = [...L].sort((a, b) => a.d.name.localeCompare(b.d.name, "id"));
		rows = []; if (!q && DZ.grp === "skdi" && M !== "recent") { let c = ""; for (const x of L) { const g = (DZ.sys ? "" : sysName(x.d.sys) + ", ") + x.cat; if (g !== c) { rows.push(g); c = g; } rows.push(x); } } else if (fz) rows = [`Ejaan mirip dengan \u201c${DZ.q.trim()}\u201d`, ...L]; else if (deepFrom > 0) rows = [...L.slice(0, deepFrom), "Cocok dengan isi materi (gejala/obat) \u2014 bukan diagnosis", ...L.slice(deepFrom)]; else if (deepFrom === 0) rows = ["Cocok dengan isi materi (gejala/obat) \u2014 bukan diagnosis", ...L]; else rows = L;
		n.setText(`${L.length}`); box.querySelector(".mpu-empty")?.remove(); v.el.toggleClass("is-hidden", !L.length); if (!L.length) empty(box, "search", "Tidak ada yang cocok", M === "fav" ? "Belum ada favorit. Buka penyakit lalu tekan ikon bintang." : M === "mark" ? "Belum ada bab yang ditandai." : "Coba kata lain, atau longgarkan filter."); v.set(rows);
	}; LIST = { el: host, v }; window.requestAnimationFrame(draw); void sp; void LIST;
}
function hl(h: HTMLElement, t: string, q: string) { const i = q.trim() ? t.toLowerCase().indexOf(q.trim().toLowerCase()) : -1; if (i < 0) { h.setText(t); return; } h.appendText(t.slice(0, i)); h.createEl("mark", { text: t.slice(i, i + q.trim().length) }); h.appendText(t.slice(i + q.trim().length)); }
function noteOf(hub: HubView, d: Disease): string { const N = med(hub.plugin).notes; return N[`dz:${d.id}`] ?? rowsOf(d.id).map((i) => N[`skdi:${SKDI_ROWS[i]?.[3]}`]).find(Boolean) ?? ""; }

// ================================================================ beranda modul: progres & latihan
function landing(hub: HubView, el: HTMLElement) {
	if (hub.contentEl.hasClass("mp-b")) { landingB(hub, el); return; }
	const m = med(hub.plugin), st = dzStats(hub), L = DISEASES.filter((d) => isLearned(hub, d.id)).length, w = el.createDiv("mpz-home");
	const h = w.createDiv("mp-k-head"); icon(h.createDiv("mp-k-head-ic"), "virus", 23); const t = h.createDiv("mp-k-head-t"); t.createEl("h1", { cls: "mp-k-head-title", text: "Pustaka penyakit" }); t.createDiv({ cls: "mp-k-head-sub", text: `${DISEASES.length} penyakit dari ${SKDI_ROWS.length} butir SKDI. Pilih dari daftar, atau lanjutkan dari sini.` }); if (hub.contentEl.hasClass("mp-narrow")) btn(h.createDiv("mp-k-head-act"), "Daftar", "arrow-left", () => { DZ.open = ""; hub.renderPage(); }, "", { sm: true });
	const g = w.createDiv("mpz-home-g"), a = pane(g, { title: "Progres belajar", icon: "statistik", sub: `${st.today} dari ${st.target} target hari ini, ${st.streak} hari beruntun` }), r = a.createDiv("mpz-prog"); ring(r, L / DISEASES.length, { size: 92, w: 8, big: `${Math.round((L / DISEASES.length) * 100)}%`, small: `${L}/${DISEASES.length}`, label: "Penyakit dipelajari" });
	const b = r.createDiv("mph-sys"); for (const s of SKDI_SYS) { const X = DISEASES.filter((d) => d.sys === s.id); if (!X.length) continue; const k = X.filter((d) => isLearned(hub, d.id)).length, o = b.createEl("button", { cls: "mph-sy", attr: { type: "button" } }); icon(o, sico(s.id), 16); o.createSpan({ cls: "n", text: sysName(s.id) }); o.createSpan("b").createSpan().style.width = `${(k / X.length) * 100}%`; o.createSpan({ cls: "c", text: `${k}/${X.length}` }); o.onclick = () => openDiseaseSys(hub, s.id); }
	const c = pane(g, { title: "Lanjutkan", icon: "buku" }), rec = (m.disRecent ?? []).slice(0, 5).map((id) => diseaseById(id)).filter((d): d is Disease => !!d); for (const d of rec) dzLine(hub, c, d); const dd = diseaseOfDay(); line(c, { icon: sico(dd.sys), color: modColor("medpenyakit"), t: dd.name, s: "Penyakit hari ini", on: () => openDisease(hub, dd.id) });
	const mk = bookMarks(hub); if (mk.length) { const k = pane(g, { title: "Penanda bab", icon: "bookmark" }); for (const [id, ch] of mk.slice(-6).reverse()) { const d = diseaseById(id); if (d) line(k, { icon: "bookmark", t: d.name, s: CH[ch] ?? ch, on: () => { bookJump(ch); openDisease(hub, id, "buku"); } }); } }
	const s = pane(g, { title: "Kartu ulang", icon: "kartu", sub: st.due.length ? `${st.due.length} kartu jatuh tempo` : "Tidak ada kartu jatuh tempo" }), sh = s.createDiv(); if (st.due.length) btn(s.createDiv("mpu-actrow"), "Mulai ulangan", "play", () => { sh.empty(); srsPanel(hub, sh, st.due.slice(0, 30), "Ulangan hari ini"); }, "mod", { sm: true }); else s.createDiv({ cls: "mpu-hint", text: "Kartu dibuat otomatis dari materi; nilai kartu pertama di mode Ujian." });
	try { arenaPanel(hub, w, "penyakit"); } catch (e) { console.error(e); } try { bagianStrip(hub, w); } catch (e) { console.error(e); } disclaimer(w);
}
/** Tampilan B: kartu sistem organ berwarna (besar untuk sistem dengan penyakit terbanyak), terakhir dipelajari, favorit, lalu progres & latihan. */
function landingB(hub: HubView, el: HTMLElement) {
	const m = med(hub.plugin), st = dzStats(hub), N = DISEASES.length, L = DISEASES.filter((d) => isLearned(hub, d.id)).length, w = el.createDiv("mpz-home mpb-dz");
	const hd = w.createDiv("mp-k-head"); icon(hd.createDiv("mp-k-head-ic"), "virus", 23); const ht = hd.createDiv("mp-k-head-t"); ht.createDiv({ cls: "mp-hero-eye", text: `Database medis lengkap · ${N} penyakit` }); ht.createEl("h1", { cls: "mp-k-head-title", text: "Penyakit" }); ht.createDiv({ cls: "mp-k-head-sub", text: `${N} penyakit · ${SKDI_ROWS.length} butir SKDI · ${L} sudah dipelajari` });
	const ch = ht.createDiv("mp-hero-chips"); const chip = (ic: string, t: string, on: () => void) => { const b = ch.createEl("button", { cls: "mp-hero-chip", attr: { type: "button" } }); icon(b, ic, 14); b.createSpan({ text: t }); b.onclick = on; };
	chip("target", `${st.today}/${st.target} target hari ini`, () => { DZ.open = "@"; hub.renderPage(); }); chip("flame", `${st.streak} hari beruntun`, () => { DZ.open = "@"; hub.renderPage(); }); chip("kartu", `${st.due.length} kartu ulang`, () => { DZ.open = "@"; hub.renderPage(); });
	if (hub.contentEl.hasClass("mp-narrow")) btn(hd.createDiv("mp-k-head-act"), "Daftar", "list", () => { DZ.open = ""; hub.renderPage(); }, "", { sm: true });
	const sy = SKDI_SYS.map((s) => ({ s, X: DISEASES.filter((d) => d.sys === s.id) })).filter((x) => x.X.length).sort((a, b) => b.X.length - a.X.length);
	const g = w.createDiv("mpb-organs");
	sy.forEach(({ s, X }, i) => {
		const c = SYS_B[s.id] ?? { c: "#4f46e5", t: "buku" }, k = X.filter((d) => isLearned(hub, d.id)).length;
		const o = g.createEl("button", { cls: "mpb-org" + (i < 4 ? " big" : "") + (i === 0 ? " xl" : ""), attr: { type: "button", "aria-label": `${sysName(s.id)}: ${X.length} penyakit, ${k} dipelajari` } }); o.style.setProperty("--c", c.c);
		tile(o, c.t, i === 0 ? 92 : i < 4 ? 64 : 42); o.createEl("b", { text: sysName(s.id).replace(/ & .*/, "") }); o.createEl("small", { text: `${X.length} penyakit` });
		const bar = o.createSpan("mpb-org-p"); bar.createSpan().style.width = `${(k / X.length) * 100}%`; o.onclick = () => openDiseaseSys(hub, s.id);
	});
	const row = w.createDiv("mpb-row2");
	const rec = (m.disRecent ?? []).slice(0, 4).map((id) => diseaseById(id)).filter((d): d is Disease => !!d);
	const a = row.createDiv("mpb-tile"); const ak = a.createDiv("mpb-th").createSpan({ cls: "mpb-k", text: "Terakhir dipelajari" }); ak.style.setProperty("--c", "#059669");
	if (rec.length) { const hc = a.createDiv("mpb-hcards"); for (const d of rec) { const x = hc.createEl("button", { attr: { type: "button" } }); x.style.setProperty("--c", SYS_B[d.sys]?.c ?? "#e11d48"); tile(x, SYS_B[d.sys]?.t ?? "buku", 40); x.createEl("b", { text: d.name }); x.createEl("small", { text: d.icd?.split(/[,;/]/)[0].trim() ?? sysName(d.sys) }); x.onclick = () => openDisease(hub, d.id); } }
	else { const dd = diseaseOfDay(); a.createDiv({ cls: "mpu-hint", text: "Materi yang Anda buka akan muncul di sini." }); const x = a.createEl("button", { cls: "mpb-btn sm", text: `Mulai: ${dd.name}`, attr: { type: "button" } }); x.style.setProperty("--c", "#059669"); x.onclick = () => openDisease(hub, dd.id); }
	const f = row.createDiv("mpb-tile"); const fk = f.createDiv("mpb-th").createSpan({ cls: "mpb-k", text: "Favorit" }); fk.style.setProperty("--c", "#d97706");
	const fav = (m.disFav ?? []).map((id) => diseaseById(id)).filter((d): d is Disease => !!d).slice(0, 6); const fl = f.createDiv("mpb-favl");
	if (!fav.length) f.createDiv({ cls: "mpu-hint", text: "Tekan bintang di halaman penyakit untuk menyimpannya di sini." });
	for (const d of fav) { const x = fl.createEl("button", { attr: { type: "button" } }); tile(x, SYS_B[d.sys]?.t ?? "buku", 28); x.createSpan({ text: d.name }); if (d.icd) x.createEl("small", { text: d.icd.split(/[,;/]/)[0].trim() }); x.onclick = () => openDisease(hub, d.id); }
	try { todayStrip(hub, w, (id) => openDisease(hub, id)); collPane(hub, w, (id) => openDisease(hub, id)); tablePane(hub, w, sysName, (id) => openDisease(hub, id)); } catch (e) { console.error(e); }
	const s = pane(w, { title: "Kartu ulang", icon: "kartu", sub: st.due.length ? `${st.due.length} kartu jatuh tempo` : "Tidak ada kartu jatuh tempo" }), sh = s.createDiv(); if (st.due.length) btn(s.createDiv("mpu-actrow"), "Mulai ulangan", "play", () => { sh.empty(); srsPanel(hub, sh, st.due.slice(0, 30), "Ulangan hari ini"); }, "mod", { sm: true }); else s.createDiv({ cls: "mpu-hint", text: "Kartu dibuat otomatis dari materi; nilai kartu pertama di mode Ujian." });
	try { arenaPanel(hub, w, "penyakit"); } catch (e) { console.error(e); } try { bagianStrip(hub, w); } catch (e) { console.error(e); } disclaimer(w);
}
const CH: Record<string, string> = { inti: "Pengertian", epi: "Epidemiologi & etiologi", pato: "Patofisiologi", klinis: "Manifestasi klinis", pf: "Pemeriksaan fisik", dx: "Diagnosis & penunjang", klas: "Klasifikasi", ddx: "Diagnosis banding", tx: "Tata laksana", edu: "Edukasi & pencegahan", komp: "Komplikasi & prognosis", rujuk: "Tanda bahaya & rujukan", pearl: "Mutiara klinis", kasus: "Kasus klinis" };
const dzLine = (hub: HubView, h: HTMLElement, d: Disease, tab?: string) => { const r = line(h, { icon: sico(d.sys), color: modColor("medpenyakit"), t: d.name, s: sysName(d.sys), on: () => openDisease(hub, d.id, tab), right: (x) => { if (d.icd) tag(x, d.icd.split(/[,;/]/)[0].trim(), { code: true }); if (isLearned(hub, d.id)) icon(x, "check", 14); } }); hoverCard(r, (c) => pvDisease(c, d)); return r; };

// ================================================================ materi
const MODE_OF: Record<string, DzMode> = { ringkas: "ringkas", ws: "klinis", graf: "lengkap", alur: "klinis", dx: "klinis", tx: "klinis", rx: "klinis", obat: "klinis", pop: "klinis", pasien: "klinis", buku: "lengkap", pato: "lengkap", foto: "lengkap", src: "lengkap", poin: "ujian", quiz: "ujian", rn: "ujian", fokus: "fokus" };
const SUB: Record<DzMode, [string, string][]> = { ringkas: [], klinis: [["ws", "Ruang klinis"], ["alur", "Alur klinis"], ["dx", "Diagnosis & PF"], ["tx", "Tata laksana"], ["rx", "Resep"], ["obat", "Obat"], ["pop", "Populasi khusus"], ["pasien", "Edukasi & bagikan"]], lengkap: [["buku", "Materi"], ["pato", "Peta patofisiologi"], ["foto", "Gambar"], ["src", "Sumber"]], ujian: [["poin", "Poin & kasus"], ["quiz", "Kuis & kartu"], ["rn", "RemNote"]], fokus: [] };
const MODES: [DzMode, string, string, string][] = [["ringkas", "Ringkas", "zap", "Satu layar untuk mengingat kembali"], ["klinis", "Klinis", "stetoskop", "Alur kerja di depan pasien"], ["lengkap", "Lengkap", "buku", "Seluruh bab"], ["ujian", "Ujian", "kuis", "Poin, pembeda, kuis, dan kartu"], ["fokus", "Fokus", "maximize-2", "Satu bab per layar tanpa panel"]];
let MEMO = false;
function detail(hub: HubView, sp: Split, d: Disease, page: HTMLElement) {
	const p = hub.plugin, m = med(p), rn = rnHasDz(hub, d.id); if (!MODE_OF[DZ.tab] || (DZ.tab === "rn" && !rn)) DZ.tab = "buku"; const mode = MODE_OF[DZ.tab]; page.addClass("mpz"); page.toggleClass("mp-mx-memo", MEMO); page.dataset.note = `dz:${d.id}`; el0(page);
	const w = sp.main.createDiv("mpz-d is-" + mode), seq = items().filter((x) => x.d.sys === d.sys), at = seq.findIndex((x) => x.d.id === d.id), prev = seq[at - 1]?.d, next = seq[at + 1]?.d, narrow = hub.contentEl.hasClass("mp-narrow");
	const goTab = (t: string) => { if (t === DZ.tab) return; const m0 = hub.mainEl; if (m0) TAB_SCROLL.set(`${DZ.open}:${DZ.tab}`, m0.scrollTop); DZ.tab = t; pref(hub).tab = t; hub.plugin.requestSave(); hub.renderPage(); const mn = hub.mainEl, b = mn.querySelector<HTMLElement>(".mpz-bar"), keep = TAB_SCROLL.get(`${DZ.open}:${t}`);
		// 7.7: posisi gulir tiap mode diingat selama sesi; kunjungan pertama mulai dari bilah tab.
		if (keep !== undefined && b && keep > b.offsetTop) window.requestAnimationFrame(() => mn.scrollTo({ top: keep, behavior: "instant" as ScrollBehavior })); else if (b && b.offsetTop < mn.scrollTop) mn.scrollTo({ top: b.offsetTop, behavior: "instant" as ScrollBehavior }); };

	// ---------------------------------------------------------- kepala
	const h = w.createEl("header", { cls: "mpz-h" }); const ic = h.createDiv("mpz-h-ic"); ic.style.setProperty("--c", SYS_B[d.sys]?.c ?? "#e11d48"); if (!(hub.contentEl.hasClass("mp-b") && tile(ic, SYS_B[d.sys]?.t ?? "buku", 72))) icon(ic, sico(d.sys), 34); const t = h.createDiv("mpz-h-t"); t.createEl("h1", { text: d.name, attr: { "data-title": "" } }); if (d.en && d.en !== d.name) t.createDiv({ cls: "en", text: d.en });
	const k = t.createDiv("mpz-h-k"); if (d.icd) { const c = k.createEl("button", { cls: "mpu-tag is-code is-btn", attr: { type: "button", title: "Salin kode ICD-10" } }); c.createSpan({ text: `ICD-10 ${d.icd}` }); c.onclick = () => { void navigator.clipboard?.writeText(d.icd!); new Notice(`Kode ${d.icd} disalin`); }; } const LV = LEVELS[d.lvl]; tag(k, `SKDI ${d.lvl}${LV ? `: ${LV.short}` : ""}`, { tone: d.lvl[0] === "4" ? "green" : d.lvl[0] === "3" ? "amber" : "slate", title: LV?.desc }); const s26 = sk26Of(d.id); if (s26) tag(k, `SKD 2026: ${s26 === "T" ? "tuntas" : "awal & rujuk"}`, { title: SK26_LONG[s26] }); tag(k, sysName(d.sys));
	const a = h.createDiv({ cls: "mpz-h-a", attr: { "data-rdbar": "" } }), fav = m.disFav!.includes(d.id), lr = isLearned(hub, d.id);
	const fb = ib(a, "star", fav ? "Hapus dari favorit" : "Simpan ke favorit", () => { const on = m.disFav!.includes(d.id); m.disFav = on ? m.disFav!.filter((x) => x !== d.id) : [...m.disFav!, d.id]; p.requestSave(); fb.setAttr("aria-pressed", String(!on)); LIST?.v.refresh(); }, { on: fav, cls: "is-star" });
	const lb = btn(a, lr ? "Dipelajari" : "Tandai dipelajari", "circle-check", () => { toggleLearned(hub, d.id); const on = isLearned(hub, d.id); if (on) noteLearned(hub, d.id); lb.setAttr("aria-pressed", String(on)); lb.querySelector("span:last-child")?.setText(on ? "Dipelajari" : "Tandai dipelajari"); LIST?.v.refresh(); }, "", { sm: true, cls: "is-pk" }); lb.setAttr("aria-pressed", String(lr));
	if (narrow) ib(a, "info", "Konteks: fakta cepat, banding, catatan", () => sp.openRight()); ttsButton(hub, a, d.name, () => diseaseSpeech(d));
	ib(a, "ellipsis", "Tindakan lain", (e) => dsPopover(hub.contentEl, e.currentTarget as HTMLElement, (b, close) => {
		const it = (i: string, l: string, s: string, f: () => void) => dsMenuItem(b, { icon: i, label: l, sub: s, on: () => { close(); f(); } });
		it("git-compare", "Bandingkan penyakit", "berdampingan dengan diagnosis banding", () => cmp()); it("zap", "Kartu jaga 60 detik", "kenali, pastikan, tangani", () => openQuickCard(hub, d, d.rx.length ? () => rxForDisease(hub, d) : undefined, () => undefined)); it("clipboard-plus", "Pakai di CPPT", "isi diagnosis di catatan baru", () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }] })); if (d.rx.length) it("pen-line", "Tulis resep", "untuk pasien aktif", () => rxForDisease(hub, d)); it(MEMO ? "eye" : "eye-off", MEMO ? "Matikan mode hafalan" : "Mode hafalan", "samarkan butir sampai diketuk", () => { MEMO = !MEMO; hub.renderPage(); }); it("layers", "Buat catatan flashcard", "di vault Obsidian", () => void diseaseCards(hub, d)); it("book-open-text", "Baca sebagai buku", "dua halaman", () => openBinder(hub, { kind: "dz", id: d.id })); if (["4", "4A", "3A", "3B"].includes(d.lvl)) it("gamepad-2", "Latih di Pixel Clinic", "jadi pasien di gim simulasi", () => void p.openGame(d.id)); it("printer", "Salin ringkasan", "", () => { void navigator.clipboard?.writeText(`${d.name}${d.icd ? ` (${d.icd})` : ""}\n${d.def}\n\nKlinis:\n${d.klinis.map((x) => "- " + x).join("\n")}\n\nDiagnosis:\n${d.dx.map((x) => "- " + x).join("\n")}\n\nTerapi:\n${[...d.farm, ...d.non].map((x) => "- " + x).join("\n")}`); new Notice("Ringkasan disalin"); });
	}));
	const cmp = () => openCompare(hub, d, (id) => openDisease(hub, id));

	// 7.4 · gaya 5.13: kicker sistem & ICD, cincin bab dibaca, "Intinya", kartu sekilas berwarna, dan ubin aksi
	if (hub.contentEl.hasClass("mp-b") && mode !== "fokus") {
		const col = SYS_B[d.sys]?.c ?? "#e11d48"; h.addClass("mp5-hero"); h.style.setProperty("--c", col);
		kicker(t, `${sysName(d.sys)}${d.icd ? " · ICD-10 " + d.icd.split(/[,;]/)[0].trim() : ""}`, col, t.firstElementChild);
		const nb = bookDone(hub, d.id); ringPct(h, Math.min(100, (nb / 14) * 100), col, `${nb} dari 14 bab dibaca`);
		const ch = t.createDiv("mp5-chips"); const chip = (ic: string, txt: string, on?: () => void) => { const b = ch.createEl("button", { cls: "mp5-chip", attr: { type: "button" } }); icon(b, ic, 14); b.createSpan({ text: txt }); if (on) b.onclick = on; else b.disabled = true; };
		if (d.rx.length) chip("resep", `${d.rx.length} resep`, () => goTab("rx")); if (d.pfMod.length) chip("stetoskop", "PF terarah", () => goTab("dx")); if (d.drugs.length) chip("obat", `${d.drugs.length} obat terkait`, () => goTab("obat"));
		{ const kb = ch.createEl("button", { cls: "mp5-chip", attr: { type: "button", title: "Simpan ke koleksi pribadi" } }); icon(kb, "folder-heart", 14); kb.createSpan({ text: "Koleksi" }); kb.onclick = () => collPopover(hub, kb, d); }
		const it = w.createDiv("mp5-intinya"); it.style.setProperty("--c", col); it.createDiv({ cls: "mp5-intinya-k", text: "Intinya" }); it.createDiv({ text: d.def });
		glanceB(w, [
			{ tile: "stetoskop", label: "Klinis kunci", color: "#ea580c", items: d.klinis, go: () => goTab("dx") },
			{ tile: "lab", label: "Diagnosis", color: "#db2777", items: d.dx, go: () => goTab("dx") },
			{ tile: "kapsul", label: "Terapi utama", color: "#059669", items: [...d.farm, ...d.non], go: () => goTab("tx") },
			{ tile: "ambulans", label: "Rujuk bila", color: "#e11d48", items: d.rujuk ?? [], tone: "red", empty: "Tidak ada kriteria rujukan khusus di database", go: () => goTab("tx") },
		]);
		const acts = [
			{ tile: "igd", label: "Kartu jaga 60 detik", sub: "kenali, pastikan, tangani", color: "#2563eb", on: () => openQuickCard(hub, d, d.rx.length ? () => rxForDisease(hub, d) : undefined, () => undefined) },
			{ tile: "statistik", label: "Bandingkan", sub: "dengan diagnosis banding", color: "#0891b2", on: () => cmp() },
		];
		if (d.rx.length) acts.push({ tile: "resep", label: "Tulis resep", sub: "untuk pasien aktif", color: "#059669", on: () => rxForDisease(hub, d) });
		acts.push({ tile: "pixel", label: "Latih di Pixel Clinic", sub: "kasus pasien virtual", color: "#7c3aed", on: () => void import("../game/view").then((x) => x.openPixelClinic(hub.plugin, d.id)) });
		actTiles(w, acts);
	}

	// ---------------------------------------------------------- bilah lengket: mode, bagian, bab
	const bar = w.createDiv("mpz-bar mpu-sticky"), b1 = bar.createDiv("mpz-bar-1"); if (!narrow && mode !== "fokus") ib(b1, "panel-left", "Tampilkan / sembunyikan daftar", () => sp.setLeft(!sp.has.l()), { cls: "is-sm" });
	const FLAT = hub.contentEl.hasClass("mp-b"); // 7.4: tab datar seperti 5.13 — Tata laksana, Diagnosis, Resep, dst. langsung terlihat
	if (FLAT) { const fr = b1.createDiv({ cls: "mpz-modes mp5-flat", attr: { role: "tablist", "aria-label": "Bagian materi" } }); for (const [id, l] of DZ_FLAT.filter(([id]) => id !== "rn" || rn)) { const on = id === DZ.tab, x = fr.createEl("button", { cls: "mpu-tab" + (on ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(on) } }); x.createSpan({ text: l }); if (id === "rx" && d.rx.length) x.createSpan({ cls: "mpu-n", text: String(d.rx.length) }); x.onclick = () => goTab(id); if (on) window.requestAnimationFrame(() => { fr.scrollLeft = x.offsetLeft - fr.clientWidth / 2 + x.offsetWidth / 2; }); } }
	else seg(b1, MODES.map(([id, l, i]) => [id, l, i] as const), mode, (v) => { const last = LASTSUB[v]; goTab(v === "fokus" ? "fokus" : v === "ringkas" ? "ringkas" : last ?? SUB[v][0][0]); }, "Mode baca", "mpz-modes"); LASTSUB[mode] = DZ.tab;
	const r1 = b1.createDiv("mpz-bar-r"); ib(r1, "chevron-left", prev ? `Sebelumnya: ${prev.name}` : "Sudah yang pertama", () => prev && openDisease(hub, prev.id, DZ.tab), { cls: "is-sm" }).disabled = !prev; r1.createSpan({ cls: "mpz-pos", text: `${at + 1}/${seq.length}`, attr: { title: `Urutan di ${sysName(d.sys)}` } }); ib(r1, "chevron-right", next ? `Berikutnya: ${next.name}` : "Sudah yang terakhir", () => next && openDisease(hub, next.id, DZ.tab), { cls: "is-sm" }).disabled = !next; if (!narrow && mode !== "fokus") ib(r1, "panel-right", "Tampilkan / sembunyikan konteks", () => (sp.has.r() ? (getComputedStyle(sp.right).display === "none" ? sp.openRight() : sp.setRight(false)) : sp.setRight(true)), { cls: "is-sm" });
	const subs = FLAT ? [] : SUB[mode].filter(([id]) => id !== "rn" || rn), b2 = bar.createDiv("mpz-bar-2"); if (subs.length) { const tb = b2.createDiv({ cls: "mpu-tabs", attr: { role: "tablist" } }); for (const [id, l] of subs) { const on = id === DZ.tab, x = tb.createEl("button", { cls: "mpu-tab" + (on ? " is-on" : ""), text: l, attr: { type: "button", role: "tab", "aria-selected": String(on) } }); if (id === "rx" && d.rx.length) x.createSpan({ cls: "mpu-n", text: String(d.rx.length) }); x.onclick = () => goTab(id); if (on) window.requestAnimationFrame(() => { tb.scrollLeft = x.offsetLeft - tb.clientWidth / 2 + x.offsetWidth / 2; }); } }
	const chb = b2.createDiv("mpz-chnav"), body = w.createDiv("mpz-b mp-dz-body"); let ctl: BookCtl | null = null, toc: HTMLElement | null = null;
	const drawCh = () => { chb.empty(); if (!ctl) { chb.remove(); return; } const C = ctl, i = C.cur(); ib(chb, "chevron-up", "Bab sebelumnya", () => C.go(i - 1), { cls: "is-sm" }).disabled = i <= 0; const c = chb.createEl("button", { cls: "cur", attr: { type: "button", "aria-haspopup": "listbox", title: "Daftar bab" } }); c.createSpan({ cls: "n", text: `${i + 1}/${C.chs.length}` }); c.createSpan({ cls: "t", text: C.chs[i].t }); icon(c, "chevrons-up-down", 13); c.onclick = () => dsPopover(hub.contentEl, c, (b, close) => { C.chs.forEach((x, j) => dsMenuItem(b, { label: x.t, right: C.isDone(x.id) ? "paham" : "", active: j === i, on: () => { close(); C.go(j); } })); }, "mpz-chpop"); ib(chb, "chevron-down", "Bab berikutnya", () => C.go(i + 1), { cls: "is-sm" }).disabled = i >= C.chs.length - 1; if (toc) bookToc(toc, C); };

	// ---------------------------------------------------------- isi
	const bookNav = { openD: (id: string, tab?: string) => openDisease(hub, id, tab === "ringkas" ? undefined : tab), goTab: (x: string) => (x === "__compare" ? cmp() : goTab(x)), onAllDone: () => { if (!isLearned(hub, d.id)) { toggleLearned(hub, d.id, true); noteLearned(hub, d.id); } } };
	if (DZ.tab === "buku" || DZ.tab === "fokus") {
		const top = body.createDiv("mpz-bk"), paged = DZ.tab === "fokus"; ctl = dzBook(hub, body, d, bookNav, modColor("medpenyakit"), { paged, onState: () => drawCh() }); const C = ctl; top.createSpan({ cls: "mpu-hint", text: `${C.chs.length} bab, sekitar ${C.mins} menit baca` }); if (!paged) btn(top, "Ciutkan / buka semua", "", () => C.foldAll(), "ghost", { sm: true }); else btn(top, "Keluar mode fokus", "minimize-2", () => goTab("buku"), "ghost", { sm: true }); if (!paged) try { dzGallery(hub, top.createDiv("mpz-gal"), d); } catch (e) { console.error(e); }
	} else VIEW[DZ.tab]?.(hub, body, d, { goTab, cmp });
	if (mode !== "fokus") context(hub, sp.right, d, { goTab, cmp, toc: (x) => { toc = x; }, body, book: () => ctl }); drawCh();
	if (DZ.tab === "buku") window.setTimeout(() => { try { practiceStrip(hub, body, "penyakit", d.id); } catch (e) { console.error(e); } }, 0);
	if (DZ.tab === "buku" || DZ.tab === "fokus") { try { highlights(hub, body, d); } catch (e) { console.error(e); } }
	if (MEMO) bar.createDiv({ cls: "mpz-memo", text: "Mode hafalan aktif: ingat dulu, lalu ketuk butir untuk membukanya." }); disclaimer(w);
}
const LASTSUB: Partial<Record<DzMode, string>> = {};
/** 7.4 · daftar tab datar gaya 5.13 (urutan belajar → klinis → latihan) */
const DZ_FLAT: [string, string][] = [["buku", "Materi lengkap"], ["ringkas", "Ringkasan"], ["ws", "Ruang klinis"], ["graf", "Peta pengetahuan"], ["pato", "Patofisiologi"], ["dx", "Diagnosis & PF"], ["tx", "Tata laksana"], ["alur", "Alur klinis"], ["pop", "Populasi khusus"], ["rx", "Resep"], ["obat", "Obat"], ["foto", "Gambar"], ["poin", "Poin & kasus"], ["quiz", "Kuis & kartu"], ["rn", "RemNote"], ["pasien", "Edukasi & bagikan"], ["src", "Sumber"], ["fokus", "Fokus"]];
const el0 = (page: HTMLElement) => { page.style.setProperty("--mp-mod", modColor("medpenyakit")); };

// ================================================================ panel kanan: konteks
interface CtxO { goTab: (t: string) => void; cmp: () => void; toc: (h: HTMLElement) => void; body: HTMLElement; book: () => BookCtl | null }
const sec = (h: HTMLElement, t: string, right?: (r: HTMLElement) => void) => { const s = h.createEl("section", { cls: "mpu-sp-sec" }), x = s.createDiv("mpu-sp-st"); x.createEl("h3", { text: t }); if (right) right(x.createSpan("r")); return s; };
function context(hub: HubView, h: HTMLElement, d: Disease, o: CtxO) {
	const p = hub.plugin, m = med(p), C = o.book();
	if (C) { const n = C.chs.filter((c) => C.isDone(c.id)).length, s = sec(h, "Daftar isi", (r) => r.createSpan({ cls: "mpu-hint", text: `${n}/${C.chs.length} paham` })); const t = s.createDiv(); o.toc(t); }
	else window.setTimeout(() => { const H = Array.from(o.body.querySelectorAll<HTMLElement>(".mp-mx-acc-t, .mpz-sec-t")).filter((x) => x.offsetParent); if (H.length < 3 || !h.isConnected) return; const s = sec(h, "Di halaman ini"); h.prepend(s); for (const x of H) { const b = s.createEl("button", { cls: "mpz-toc", attr: { type: "button" } }); b.createSpan({ cls: "t", text: x.textContent ?? "" }); b.onclick = () => { x.closest("details")?.setAttribute("open", ""); const mn = hub.mainEl; mn.scrollTo({ top: mn.scrollTop + x.getBoundingClientRect().top - mn.getBoundingClientRect().top - 100, behavior: "smooth" }); }; } }, 60);
	const q = quizBest(hub, d.id), f = sec(h, "Fakta cepat").createDiv("mpz-kv"); const kv = (k: string, v: string) => { if (!v) return; const r = f.createDiv(); r.createSpan({ text: k }); r.createSpan({ text: v }); }; kv("ICD-10", d.icd ?? ""); kv("Kompetensi", `${d.lvl}${LEVELS[d.lvl] ? `, ${LEVELS[d.lvl].short}` : ""}`); const s26 = sk26Of(d.id); kv("SKD 2026", s26 ? SK26_LONG[s26] : "tidak tercantum"); kv("Progres", `${bookDone(hub, d.id)} bab dipahami`); kv("Kuis terbaik", q ? `${Math.round(q.best)}%` : ""); if (PLUS[d.id]?.ke) kv("Rujuk ke", PLUS[d.id]!.ke!);
	const bd = deepOf(d).x.bd; if (bd.length) { const s = sec(h, "Diagnosis banding", (r) => btn(r, "Bandingkan", "", o.cmp, "ghost", { sm: true })); for (const [n, w] of bd.slice(0, 7)) { const x = findDisease(n, d.id), r = line(s, { t: n, s: w, on: x ? () => openDisease(hub, x.id) : undefined, cls: "is-dd" }); if (x) hoverCard(r, (c) => pvDisease(c, x)); } }
	const dr = [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v))])].map((id) => drugById(p, id)).filter((x): x is NonNullable<typeof x> => !!x); if (dr.length) { const g = sec(h, "Obat terkait").createDiv("mph-pins"); for (const x of dr.slice(0, 12)) { const b = g.createEl("button", { cls: "mph-pin", attr: { type: "button" } }); b.style.setProperty("--mp-mod", modColor("medobat")); icon(b, "obat", 14); b.createSpan({ text: x.name }); b.onclick = () => openDrug(hub, x.id); hoverCard(b, (c) => pvDrug(c, x)); } }
	const s = sec(h, "Alat terkait"); const tl = (pg: Page, t: string, x: string, on: () => void) => line(s, { icon: modIcon(pg), color: modColor(pg), t, s: x, on }); if (d.rx.length) tl("medresep", "Tulis resep", `${d.rx.length} regimen panduan`, () => rxForDisease(hub, d)); for (const id of d.pfMod.slice(0, 3)) { const x = PF.find((y) => y.id === id); if (x) tl("medpf", x.name, "Pemeriksaan fisik", () => openPf(hub, x.id)); } tl("medtools", "Skor & kalkulator", "Di bagian Diagnosis & PF", () => o.goTab("dx")); for (const { s: sy, p: pt } of anatForDisease(d.id).slice(0, 2)) tl("medanat", pt.name, "Atlas 3D", () => openAnat(hub, sy.id, pt.id)); for (const x of progForDisease(d.id).slice(0, 2)) tl("mrehab", x.t, "Program rehabilitasi", () => openRehabFromLink(hub, x.id)); for (const x of racikForDz(d.id).slice(0, 2)) tl("mracik", x.name, "Racikan topikal", () => racikLoad(hub, x.id)); let geo: string[] = []; try { geo = topicsForDisease(d.id); } catch { /* */ } if (geo.length) tl("mgeo", geo[0] + " di Indonesia", "Peta data Kemenkes", () => openGeoTopic(hub, geo[0]));
	const N = m.notes, key = `dz:${d.id}`, st = { e: null as HTMLElement | null }, n = sec(h, "Catatan pribadi", (r) => { st.e = r.createSpan({ cls: "mpu-hint" }); }), ta = n.createEl("textarea", { cls: "mpz-note", attr: { rows: "4", placeholder: "Kasus, tips konsulen, atau sumber lain", "aria-label": "Catatan pribadi", "data-nosave": "1" } }); ta.value = noteOf(hub, d); let t = 0; ta.oninput = () => { st.e?.setText("Menyimpan…"); window.clearTimeout(t); t = window.setTimeout(() => { N[key] = ta.value; p.requestSave(); st.e?.setText("Tersimpan"); }, 400); }; h.closest(".mp-page")?.addEventListener("mp-note", (e) => { ta.value = (e as CustomEvent<string>).detail; st.e?.setText("Ditambahkan"); });
	const rel = items().filter((x) => x.d.sys === d.sys && x.d.id !== d.id && x.cat === items().find((y) => y.d.id === d.id)?.cat).slice(0, 5); if (rel.length) { const r = sec(h, "Materi terkait"); for (const x of rel) dzLine(hub, r, x.d, DZ.tab); }
	const rf = sec(h, "Referensi"); const ol = rf.createEl("ol", { cls: "mpz-src" }); for (const x of d.src.slice(0, 5)) ol.createEl("li", { text: x }); btn(rf, "Semua sumber & pembaruan", "", () => o.goTab("src"), "ghost", { sm: true });
}

// ================================================================ isi per bagian
type V = (hub: HubView, b: HTMLElement, d: Disease, o: { goTab: (t: string) => void; cmp: () => void }) => void;
const list = (h: HTMLElement, L: string[] | undefined, n = 6) => { if (!L?.length) return; mlist(h, L.slice(0, n)); if (L.length > n) { const b = btn(h, `${L.length - n} butir lagi`, "chevron-down", () => { mlist(h, L.slice(n)); b.remove(); }, "ghost", { sm: true }); } };
const blk = (h: HTMLElement, t: string, ic: string, tone = "", cls = "") => { const s = h.createEl("section", { cls: `mpz-sec ${tone ? "is-" + tone : ""} ${cls}`.trim(), attr: { "data-ab": "" } }), x = s.createDiv("mpz-sec-h"); icon(x, ic, 17); x.createEl("h2", { cls: "mpz-sec-t", text: t }); return s.createDiv("mpz-sec-b"); };
function redFlag(h: HTMLElement, d: Disease) { const R = redFlags(d); if (!R.length) return; const b = h.createDiv({ cls: "mpz-rf", attr: { role: "note", "data-ab": "" } }), x = b.createDiv("mpz-rf-h"); icon(x, "octagon-alert", 17); x.createSpan({ text: "Tanda bahaya" }); x.createSpan({ cls: "mpu-hint", text: PLUS[d.id]?.rf ? "tangani atau rujuk segera" : "dari kriteria rujukan" }); const u = b.createEl("ul"); for (const r of R) u.createEl("li", { text: r }); }
function ddxTable(hub: HubView, h: HTMLElement, d: Disease) { const L = deepOf(d).x.bd; if (!L.length) return; const t = h.createDiv("mpu-tw").createEl("table", { cls: "mpu-table mpz-dd" }), r = t.createEl("thead").createEl("tr"); r.createEl("th", { text: "Diagnosis banding" }); r.createEl("th", { text: "Ciri yang mengarah ke sana" }); const b = t.createEl("tbody"); for (const [n, w] of L) { const x = b.createEl("tr"), c = x.createEl("th", { attr: { scope: "row" } }), y = findDisease(n, d.id); if (y) { const k = c.createEl("button", { cls: "mpu-link", text: n, attr: { type: "button" } }); k.onclick = () => openDisease(hub, y.id); hoverCard(k, (z) => pvDisease(z, y)); } else c.setText(n); x.createEl("td", { text: w || "–" }); } }
const VIEW: Record<string, V> = {
	ws: (hub, b, d, o) => clinicalWs(hub, b, d, o.goTab, (id) => openDisease(hub, id)),
	graf: (hub, b, d) => knowledgeGraph(hub, b, d, (id) => openDisease(hub, id)),
	ringkas: (hub, b, d, o) => {
		b.createEl("p", { cls: "mpz-lead", text: d.def, attr: { "data-ab": "" } }); redFlag(b, d); const g = b.createDiv("mpz-2"); list(blk(g, "Klinis kunci", "pasien"), d.klinis); list(blk(g, "Menegakkan diagnosis", "kuis"), d.dx); const tx = blk(g, "Tata laksana", "obat"); list(tx, d.farm, 6); if (d.non.length) { tx.createDiv({ cls: "mpz-k", text: "Nonfarmakologi" }); list(tx, d.non, 3); } if (d.rx.length) btn(tx.createDiv("mpu-actrow"), "Lihat resep panduan", "resep", () => o.goTab("rx"), "soft", { sm: true }); list(blk(g, "Rujuk bila", "ambulans", d.rujuk?.length ? "red" : ""), d.rujuk?.length ? d.rujuk : TODO[d.lvl] ?? []);
		const dd = blk(b, "Diagnosis banding", "git-compare"); ddxTable(hub, dd, d); btn(dd.createDiv("mpu-actrow"), "Bandingkan berdampingan", "", o.cmp, "soft", { sm: true }); if (d.etio.length) list(blk(b, "Etiologi & faktor risiko", "virus"), d.etio, 5); roleBox(b, d); ringkasExtra(hub, b, d, (id) => openDisease(hub, id)); if (d.klas.length) klasTables(acc(b, "🗂️", "Klasifikasi", false), d);
		const S = sk26Items(d.id); if (S.length) { const k = acc(b, "🏛️", "Standar Kompetensi Dokter 2026 (KKI)", false); for (const it of S) { const r = k.createDiv("mp-dz-skrow"); tag(r, it.cat === "T" ? "Tuntas" : "Awal & rujuk", { tone: it.cat === "T" ? "green" : "amber" }); r.createSpan({ text: ` ${it.name}. ${SK26_LONG[it.cat]}, ${it.sys}` }); } k.createDiv({ cls: "mpu-hint", text: S.some((x) => x.cat === "T") ? "Tuntas: menegakkan diagnosis, tata laksana komprehensif, pemantauan & edukasi sampai stabil/terkendali; rujuk bila perburukan/komplikasi/keterbatasan sarana." : "Awal & rujuk: menegakkan diagnosis, tata laksana awal & stabilisasi, lalu merujuk tepat waktu dengan komunikasi rujukan yang lengkap." }); k.createDiv({ cls: "mpu-hint", text: SKD26_REF }); }
		const R = rowsOf(d.id); if (R.length) { const k = acc(b, "🎯", "Tingkat kemampuan SKDI (2012/2019)", false); for (const i of R) { const r = SKDI_ROWS[i]; if (!r) continue; const l = k.createDiv("mp-dz-skrow"); tag(l, r[4], { code: true }); l.createSpan({ text: ` ${r[3]}. ${LEVELS[r[4]]?.short ?? ""}${i >= 913 ? " (SKDI 2012)" : ""}` }); } mlist(k, TODO[d.lvl] ?? []); }
		let geo: string[] = []; try { geo = topicsForDisease(d.id); } catch { /* */ } if (geo.length) try { epiCard(hub, b, geo, { title: "Situasi di Indonesia", sub: "Data resmi Kemenkes per provinsi" }); } catch (e) { console.error(e); }
	},
	alur: (hub, b, d, o) => {
		const x = deepOf(d).x, pl = PLUS[d.id]; redFlag(b, d); const W = b.createEl("ol", { cls: "mpz-path" }); let n = 0;
		const st = (t: string, s: string, tone: string, f: (h: HTMLElement) => void) => { const l = W.createEl("li", { cls: tone ? "is-" + tone : "", attr: { "data-ab": "" } }); l.createSpan({ cls: "n", text: String(++n) }); const c = l.createDiv("c"), h = c.createDiv("h"); h.createEl("h2", { cls: "mpz-sec-t", text: t }); h.createSpan({ cls: "mpu-hint", text: s }); f(c); };
		st("Kenali", "keluhan & tanda", "", (c) => { list(c, d.klinis, 5); if (x.anam.length) btn(c.createDiv("mpu-actrow"), "Anamnesis terarah", "", () => { bookJump("klinis"); o.goTab("buku"); }, "ghost", { sm: true }); }); st("Periksa & pastikan", "pemeriksaan fisik, kriteria, penunjang", "", (c) => { const g = c.createDiv("mpz-2"); const a = g.createDiv(); a.createDiv({ cls: "mpz-k", text: "Kriteria & langkah" }); list(a, d.dx, 5); const k = g.createDiv(); k.createDiv({ cls: "mpz-k", text: "Pemeriksaan fisik" }); list(k, d.pf, 4); if (x.pj.length) { const t = c.createDiv("mpu-tw").createEl("table", { cls: "mpu-table" }); const r = t.createEl("thead").createEl("tr"); r.createEl("th", { text: "Penunjang" }); r.createEl("th", { text: "Hasil khas & maknanya" }); const tb = t.createEl("tbody"); for (const [p, q] of x.pj.slice(0, 6)) { const y = tb.createEl("tr"); y.createEl("th", { text: p, attr: { scope: "row" } }); y.createEl("td", { text: q }); } } btn(c.createDiv("mpu-actrow"), "Skor, kode, dan PF lengkap", "", () => o.goTab("dx"), "ghost", { sm: true }); });
		if (x.bd.length) st("Singkirkan", "diagnosis banding", "", (c) => ddxTable(hub, c, d)); st("Tangani", d.lvl[0] === "4" ? "tuntas di layanan primer" : "terapi awal, lalu rujuk", "go", (c) => { const s = c.createEl("ol", { cls: "mpz-steps" }); for (const t of x.tl.length ? x.tl : d.farm) s.createEl("li", { text: t }); const a = c.createDiv("mpu-actrow"); if (d.rx.length) btn(a, `Resep panduan (${d.rx.length})`, "resep", () => o.goTab("rx"), "mod", { sm: true }); btn(a, "Tata laksana lengkap", "", () => o.goTab("tx"), "soft", { sm: true }); btn(a, "Pakai di CPPT", "clipboard-plus", () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }], p: [...d.farm.slice(0, 3), ...d.edu.slice(0, 2)].join("\n") }), "ghost", { sm: true }); });
		const ed = [...(pl?.ktrl ?? []), ...d.edu]; if (ed.length) st("Pantau & edukasi", "kontrol, target, pesan untuk pasien", "", (c) => { list(c, ed, 6); btn(c.createDiv("mpu-actrow"), "Leaflet & kalimat edukasi", "", () => o.goTab("pasien"), "ghost", { sm: true }); }); if (d.rujuk?.length || pl?.ke) st("Rujuk", pl?.ke ? `ke ${pl.ke}` : "bila ada salah satu", "red", (c) => list(c, d.rujuk, 8)); txLead(hub, b, d);
	},
	dx: (hub, b, d) => {
		list(blk(b, "Kriteria diagnosis", "kuis"), d.dx, 20); const pf = blk(b, "Pemeriksaan fisik terarah", "stetoskop"); list(pf, d.pf, 20); const g = pf.createDiv("mph-pins"); for (const id of d.pfMod) { const x = PF.find((y) => y.id === id); if (!x) continue; const k = g.createEl("button", { cls: "mph-pin", attr: { type: "button" } }); k.style.setProperty("--mp-mod", modColor("medpf")); icon(k, "stetoskop", 15); k.createSpan({ text: `Langkah: ${x.name}` }); k.onclick = () => openPf(hub, x.id); } ddxTable(hub, blk(b, "Diagnosis banding", "git-compare"), d); dxExtra(hub, b, d, (id, tab) => openDisease(hub, id, tab));
	},
	tx: (hub, b, d, o) => {
		redFlag(b, d); txExplorer(hub, b, d); calcChips(hub, b, d);
		txLead(hub, b, d); const x = deepOf(d).x; if (x.tl.length) { const s = blk(b, "Langkah tata laksana", "list-ordered").createEl("ol", { cls: "mpz-steps" }); for (const t of x.tl) s.createEl("li", { text: t }); } const g = b.createDiv("mpz-2"); if (d.farm.length) list(blk(g, "Farmakologi", "obat"), d.farm, 20); if (d.non.length) list(blk(g, "Nonfarmakologi", "gizi"), d.non, 20);
		const rk = racikForDz(d.id); if (rk.length) { const s = blk(b, "Racikan topikal siap pakai", "lab"), r = s.createDiv("mph-pins"); for (const t of rk) { const k = r.createEl("button", { cls: "mph-pin", text: t.name, attr: { type: "button" } }); k.onclick = () => racikLoad(hub, t.id); } s.createDiv({ cls: "mpu-hint", text: "Gram, aturan pakai, etiket, dan resep dihitung otomatis di halaman racik." }); }
		list(blk(b, "Edukasi pasien & keluarga", "komunitas"), d.edu, 20); const h = b.createDiv("mpz-2"); if (d.komp?.length) list(blk(h, "Komplikasi", "triangle-alert", "amber"), d.komp, 20); if (d.rujuk?.length) list(blk(h, "Kriteria rujukan", "ambulans", "red"), d.rujuk, 20); txExtra(hub, b, d); const a = b.createDiv("mpu-actrow"); if (d.rx.length) btn(a, "Buka resep panduan", "resep", () => o.goTab("rx"), "mod"); btn(a, "Pakai di CPPT", "clipboard-plus", () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }], p: [...d.farm.slice(0, 3), ...d.edu.slice(0, 2)].join("\n") }));
	},
	rx: (hub, b, d) => rxPanel(hub, b, d),
	obat: (hub, b, d) => {
		const ids = [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v))])].map((id) => drugById(hub.plugin, id)).filter((x): x is NonNullable<typeof x> => !!x); const s = blk(b, `Obat terkait (${ids.length})`, "obat"); if (!ids.length) s.createDiv({ cls: "mpu-hint", text: "Tidak ada obat yang ditautkan untuk penyakit ini." }); for (const x of ids) hoverCard(line(s, { icon: "obat", color: modColor("medobat"), t: x.name, s: `${x.cls}. ${x.ind.slice(0, 2).join(", ")}`, on: () => openDrug(hub, x.id) }), (c) => pvDrug(c, x));
		const H = checkIx(d.rx.flatMap((r) => r.items.map((i) => i.d)).filter((v, i, a): v is string => !!v && a.indexOf(v) === i).map((i) => DRUGS.find((y) => y.id === i)!).filter(Boolean)).hits.filter((h) => h.rule.sev !== "minor"), k = blk(b, "Interaksi antarobat dalam resep panduan", "interaksi"); if (!H.length) status(k, "green", "Tidak ada interaksi mayor atau moderat di database"); for (const x of H.slice(0, 8)) { const r = k.createDiv("mpz-ix"); status(r, x.rule.sev === "mayor" ? "red" : "amber", x.rule.sev); r.createSpan({ cls: "b", text: `${x.a.name} + ${x.b.name}` }); r.createSpan({ text: x.rule.eff }); }
	},
	pop: (hub, b, d) => popTab(hub, b, d),
	pasien: (hub, b, d) => pasienTab(hub, b, d),
	pato: (hub, b, d) => { const P = patoMap(d); const f = blk(b, "Alur mekanisme", "dna").createDiv("mpz-flow"); const grp = (t: string, L: string[], c: string) => { if (!L.length) return; const g = f.createDiv("g " + c); g.createDiv({ cls: "k", text: t }); for (const x of L) g.createDiv({ cls: "x", text: x }); }; grp("Pemicu & faktor risiko", P.a.slice(0, 6), "is-a"); P.m.forEach((x, i) => { const g = f.createDiv("g is-m"); g.createSpan({ cls: "n", text: String(i + 1) }); g.createDiv({ cls: "x", text: x }); }); if (P.g.length) { const g = f.createDiv("g is-g"); g.createDiv({ cls: "k", text: "Manifestasi dan sebabnya" }); const t = g.createDiv("gg"); for (const [a, c] of P.g.slice(0, 10)) { const y = t.createDiv("x"); y.createSpan({ cls: "b", text: a }); if (c) y.createSpan({ text: c }); } } grp("Bila berlanjut", P.k.slice(0, 6), "is-k"); renderPatoMap(hub, b, d); },
	foto: (hub, b, d) => { try { dzGallery(hub, b, d); } catch (e) { console.error(e); } fotoTab(hub, b, d, (b2) => { const an = anatForDisease(d.id), a = blk(b2, "Atlas anatomi 3D", "tubuh"); if (!an.length) { a.createDiv({ cls: "mpu-hint", text: "Belum ada organ yang ditautkan. Buka Atlas 3D dari menu Anatomi." }); return; } const w = a.createDiv("mph-pins"); for (const { s: sy, p: pt } of an) { const k = w.createEl("button", { cls: "mph-pin", text: pt.name, attr: { type: "button" } }); k.onclick = () => openAnat(hub, sy.id, pt.id); } }); },
	src: (_h, b, d) => { const o = blk(b, "Sumber", "buku").createEl("ol", { cls: "mpz-src" }); for (const x of d.src) o.createEl("li", { text: x }); srcExtra(b, d); b.createDiv({ cls: "mpu-hint", text: "Materi ditulis ulang dengan bahasa sendiri dari CURRENT Medical Diagnosis & Treatment 2026 dan Macleod's Clinical Examination 15th ed., disesuaikan dengan SKDI 2019 dan pedoman nasional. Selalu verifikasi dengan pedoman terbaru." }); },
	poin: (hub, b, d, o) => {
		const v = deepOf(d), pl = PLUS[d.id], P = [...new Set([...v.x.pearl, ...(pl?.hy ?? [])])]; const s = blk(b, "Mutiara klinis & poin ujian", "lightbulb", "amber"); list(s, P, 12); if (pl?.mn) { const n = s.createDiv("mpz-mn"); n.createSpan({ cls: "mpz-k", text: "Mnemonik" }); n.createSpan({ text: pl.mn }); } const K = v.x.kasus, c = blk(b, "Kasus klinis", "kuis"); c.createEl("p", { cls: "mpz-case", text: K.s }); c.createDiv({ cls: "mpz-case-q", text: K.q ?? "Apa diagnosis yang paling mungkin, dan apa langkah awal Anda?" }); const bt = btn(c, "Buka pembahasan", "", () => { bt.remove(); const a = c.createDiv("mpz-case-a"); a.createDiv({ cls: "mpz-k", text: "Pembahasan" }); a.createEl("p", { text: K.a }); }, "soft", { sm: true });
		ddxTable(hub, blk(b, "Pembeda yang sering diuji", "git-compare"), d); list(blk(b, "Kriteria diagnosis", "stetoskop"), d.dx, 8); const a = b.createDiv("mpu-actrow"); btn(a, "Kuis 10 soal", "kuis", () => o.goTab("quiz"), "mod"); btn(a, MEMO ? "Matikan mode hafalan" : "Mode hafalan", "", () => { MEMO = !MEMO; hub.renderPage(); }); btn(a, "Ringkasan satu layar", "", () => o.goTab("ringkas"), "ghost"); try { practiceStrip(hub, b, "penyakit", d.id); } catch (e) { console.error(e); }
	},
	quiz: (hub, b, d, o) => { try { rnQuizBox(hub, b, d.id, d.name); } catch (e) { console.error(e); } const cs = cardsOf(d), due = dueCards(hub, [d.id]), s = blk(b, `Kartu hafalan: ${due.length} siap diulang dari ${cs.length}`, "kartu"); srsPanel(hub, s, due, d.name); s.createDiv({ cls: "mpu-hint", text: "Jawab dalam hati, balik kartu, lalu nilai. Jadwal ulang mengikuti kekuatan ingatan (FSRS): 10 menit, 1 jam, lalu hari sampai bulan." }); dzQuiz(hub, b, d, (ch) => { bookJump(ch); o.goTab("buku"); }); },
	rn: (hub, b, d) => rnDiseaseTab(hub, b, d.id),
};

/** 7.6 · Penjelajah tata laksana: obat yang disebut materi ini dengan aksi cepat. Tidak membuat resep otomatis. */
function txExplorer(hub: HubView, b: HTMLElement, d: Disease) {
	const ds = d.drugs.map((id) => drugById(hub.plugin, id)).filter((x): x is NonNullable<ReturnType<typeof drugById>> => !!x); if (!ds.length) return;
	const w = b.createDiv({ cls: "mp5-txx", attr: { "data-ab": "" } }), h = w.createDiv("mp5-txx-h"); h.createEl("h3", { text: `Obat dalam materi ini (${ds.length})` });
	h.createDiv({ cls: "mpu-hint", text: "Pilihan terapi di materi bersifat umum dan tidak otomatis berlaku untuk setiap pasien. Tambahkan ke resep hanya setelah menilai pasien." });
	const g = w.createDiv("mp5-txx-g");
	for (const x of ds.slice(0, 18)) {
		const c = g.createDiv("mp5-txx-d"), top = c.createEl("button", { cls: "t", attr: { type: "button", title: "Pratinjau ringkas" } }); top.createSpan({ cls: "n", text: x.name }); top.createSpan({ cls: "s", text: x.cls }); hoverCard(top, (k) => pvDrug(k, x)); top.onclick = () => openDrug(hub, x.id);
		const a = c.createDiv("a");
		btn(a, "Monografi", "book-open", () => openDrug(hub, x.id), "ghost", { sm: true });
		btn(a, "Cek interaksi", "zap", () => { const m = med(hub.plugin); if (!m.inter.includes(x.id)) m.inter.push(x.id); hub.plugin.requestSave(); new Notice(`${x.name} masuk daftar cek interaksi (${m.inter.length} obat)`); }, "ghost", { sm: true });
		btn(a, "Kandidat resep", "plus", async () => { if (await dsConfirm(hub.contentEl, { title: `Tambahkan ${x.name} ke draf resep?`, message: "Dosis diisi dari regimen database dan wajib Anda periksa sesuai kondisi pasien (umur, berat badan, ginjal, alergi, kehamilan).", confirm: "Tambahkan" })) addDrugToRx(hub, x.id); }, "ghost", { sm: true });
	}
}
