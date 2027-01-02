/**
 * Bagian Medis v20: Penyakit (SKDI 2019 + materi lengkap), Pemeriksaan Fisik (Macleod), dan Resep lengkap.
 * Tata letak, urutan tab, dan alur = 5.13.0. Kemampuan setelahnya (pencarian toleran salah ketik + saran, tampilan kisi/tabel,
 * koleksi, ruang klinis, peta pengetahuan, sorotan, konteks cepat) menempel pada struktur yang sama.
 */
import { dzGallery } from "./dz-img";
import { topicsForDisease } from "./geo/kemenkes";
import { epiCard, openGeoTopic } from "./geo/epi-card";
import { rnHasDz } from "./rn/store";
import { rnDiseaseTab, rnQuizBox } from "./rn/ui";
import { arenaPanel, practiceStrip } from "./arena";
import { bagianStrip } from "./bagian";
import { Notice, TFile } from "obsidian";
import type { HubView } from "./hub-view";
import { moreMenu } from "./mx-kit";
import { racikForDz, racikLoad } from "./racik";
import { diseaseSpeech, ttsButton } from "./f-tts";
import { openBinder } from "./f-binder";
import { DRUGS } from "./med-data";
import { acuanLvl, DISEASES, Disease, LEVELS, Rx, diseaseById, rowsOf } from "./med-dis";
import { ageText, apls, checkIx, num } from "./med-engine";
import { PF, PfModule } from "./med-pf";
import { parseAgeMonths, rxLine, rxText } from "./med-rx";
import { SKDI_ROWS, SKDI_SKILLS, SKDI_SYS } from "./med-skdi";
import { SK26_LONG, sk26Badge, sk26Items, sk26Of } from "./skd26";
import { SKD26_REF } from "./skd2026";
import { tautObat } from "./resep/taut";
import { copyText, disclaimer, drugById, list, med, openDrug, section } from "./medis";
import { play } from "./sound";
import { dzQuiz, isLearned, progressPanel, toggleLearned } from "./dz-learn";
import { bookJump, bookMarks, dzBookTab } from "./dz-book";
import { deepCoverage } from "./dz51/index";
import { organ } from "./ui/art";
import { btn } from "./util";
import { cpptPrefill, dariMateri } from "./med-cppt";
import { openPf } from "./med-pfui";
import { anatForDisease, openAnat } from "./med-anat";
import { rxPdfDoc, savePdf } from "./med-pdf";
import { loadTemplate, renderRxPro, rxForDisease } from "./rx-pro";
import { PASANGAN, openCompare, openQuickCard } from "./dz-tools";
import { pintasDz } from "./f9/konteks";
import { renderPatoMap } from "./dz-mindmap";
import { patoMap } from "./dz-pato";
import { ChipItem, acc, chipRow, heroCard, ibtn, mlist, sysColor } from "./med-ui";
import { DZ, allRows, barisLuar, lihat, norm, openDisease, pref, qHist, rowKey, rowText, sysOf, sysSeq, type SkdiRow } from "./dz/keadaan";
import { fuzzyScore } from "./dz/cari";
import { collPane, collPopover, kisi, tabel, todayStrip } from "./dz/koleksi";
import { EXTRA_TABS, extraView, konteks, txExplorer } from "./dz/fitur";
import { ISI_DZ } from "./isi/data"; import "./isi/ke-dz"; import "./isi/ke-dalam"; import "./isi/ke-plus"; import { daftarSumber, punyaDalaman, sumberBuku, tandaiSumber } from "./isi/sumber";
import { GRUP, IKON_DZ, ikhtisar, terkait } from "./dz/jelajah";
import { aksiCepat, jangkar, type Bag, type Jangkar } from "./ui/jangkar";
import { highlights } from "./dz/sorot";
import { pvDisease } from "./shell/preview";
import { calcChips } from "./dz/klinis";
import { dsIconBtn } from "./ui/ds";
import { daftarMenu } from "./ui/gerak";
import { hoverCard } from "./ui/hover";
import { bertahap, pasangSaran, sorotKata } from "./ui/saran";
import { fokusBaca } from "./ui/fokus";
import { PLUS, cardsOf, dueCards, dxExtra, dzSettings, dzStats, fotoTab, klasTables, noteLearned, pasienTab, popTab, ringkasExtra, roleBox, txLead, srcExtra, srsPanel, txExtra } from "./dz-extra";
import { tahapTx } from "./dz/tahap";
import { alurBelajar, bagianAlat, bagianRadiologi } from "./rl/alur-dz";
import { sisipDz } from "./sk/pintu";

// ================================================================ util
export { openDisease, openDiseaseSys } from "./dz/keadaan";
export function lvlBadge(parent: HTMLElement, lvl: string, long = false, d?: { id: string } | null) {
	const L = LEVELS[lvl] ?? LEVELS["2"];
	const b = parent.createSpan({ cls: "mp-dz-lvl", text: long ? `${acuanLvl(d)} ${lvl} · ${L.short}` : `${acuanLvl(d)} ${lvl}` });
	b.style.setProperty("--c", L.color);
	b.setAttr("title", L.desc);
	return b;
}

// ================================================================ 1. DAFTAR PENYAKIT
const LVL_SHORT: Record<string, string> = { "1": "Mengenali", "2": "Diagnosis & rujuk", "3A": "Terapi awal, bukan darurat", "3B": "Terapi awal gawat darurat", "4": "Tuntas" };
const MODES: ChipItem[] = [{ id: "all", label: "Semua", icon: "✨" }, { id: "todo", label: "Belum dipelajari", icon: "⬜" }, { id: "learned", label: "Sudah dipelajari", icon: "✅" }, { id: "fav", label: "Favorit", icon: "★" }, { id: "rx", label: "Punya resep", icon: "📝" }, { id: "note", label: "Catatan saya", icon: "🗒️" }, { id: "mark", label: "Penanda bab", icon: "🔖" }, { id: "deep", label: "Materi mendalam", icon: "⭐" }, { id: "recent", label: "Terakhir dibuka", icon: "🕘" }];
export function renderMedDisease(hub: HubView, el: HTMLElement) {
	const d = DZ.open ? diseaseById(DZ.open) : undefined;
	if (d) return diseaseDetail(hub, el, d);
	if (DZ.skdi) return skdiInfo(hub, el, DZ.skdi);
	const p = hub.plugin;
	const m = med(p);
	const rowsAll = [...allRows(), ...barisLuar()];
	const st = dzStats(hub);
	const learnedN = DISEASES.filter((x) => isLearned(hub, x.id)).length;
	const root = el.createDiv("mp-dzh");
	// ---- hero: judul, cincin progres, pencarian, statistik harian
	const hero = root.createDiv("mp-dzh-hero");
	const top = hero.createDiv("mp-dzh-top");
	const tt = top.createDiv("mp-grow");
	tt.createDiv({ cls: "mp-dzh-eye", text: "Pustaka klinis · SKDI & SKD 2026" });
	tt.createEl("h2", { cls: "mp-dzh-h", text: "Penyakit" });
	tt.createDiv({ cls: "mp-dzh-sub", text: `${DISEASES.length} penyakit · ${SKDI_ROWS.length} butir SKDI · ${deepCoverage().n} bermateri lengkap 5.1` });
	const pct = Math.round((learnedN * 100) / DISEASES.length);
	const ring = top.createDiv({ cls: "mp-dzh-ring", attr: { role: "img", "aria-label": `${learnedN} dari ${DISEASES.length} dipelajari` } });
	ring.style.setProperty("--p", String(Math.max(pct, learnedN ? 2 : 0)));
	ring.createDiv({ cls: "mp-dzh-ringv", text: `${pct}%` });
	ring.createDiv({ cls: "mp-dzh-ringl", text: `${learnedN}/${DISEASES.length}` });
	const box = hero.createDiv("mp-md-search mp-mx-search mp-dzh-search");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari penyakit, gejala, ICD, atau obat…", enterkeyhint: "search" } });
	inp.value = DZ.q;
	const clr = box.createEl("button", { cls: "mp-mx-clear", text: "✕", attr: { "aria-label": "Hapus" } });
	clr.onclick = () => { inp.value = ""; DZ.q = ""; draw(); inp.focus(); };
	const stats = hero.createDiv("mp-dzh-stats");
	const stat = (ic: string, v: string, l: string, on?: () => void, pr?: number) => {
		const b = stats.createEl(on ? "button" : "div", { cls: "mp-dzh-stat" + (on ? " is-btn" : "") });
		b.createSpan({ cls: "mp-dzh-stic", text: ic });
		const t = b.createDiv(); t.createDiv({ cls: "mp-dzh-stv", text: v }); t.createDiv({ cls: "mp-dzh-stl", text: l });
		if (pr !== undefined) { const bar = b.createDiv("mp-dzh-stbar"); bar.createDiv().style.width = `${Math.min(100, pr)}%`; }
		if (on) (b as HTMLButtonElement).onclick = on;
		return b;
	};
	stat("🎯", `${st.today}/${st.target}`, "target hari ini", undefined, (st.today / Math.max(1, st.target)) * 100);
	stat("🔥", `${st.streak} hari`, "beruntun");
	const rev = root.createDiv("mp-dzh-rev");
	stat("🗂️", String(st.due.length), st.due.length ? "kartu diulang" : "kartu ulang", () => { rev.empty(); if (st.due.length) { srsPanel(hub, rev, st.due.slice(0, 30), "Ulangan hari ini"); rev.scrollIntoView({ behavior: "smooth", block: "start" }); } else new Notice("Belum ada kartu jatuh tempo. Mulai dari tab Kuis & kartu di tiap penyakit."); });
	// ---- aksi cepat
	const quick = root.createDiv("mp-dzh-quick");
	const qa = (ic: string, l: string, on: () => void, cls = "") => { const b = quick.createEl("button", { cls: "mp-dzh-qa " + cls }); b.createSpan({ cls: "mp-dzh-qai", text: ic }); b.createSpan({ text: l }); b.onclick = on; return b; };
	const lastId = (m.disRecent ?? [])[0]; const last = lastId ? diseaseById(lastId) : undefined;
	if (last) qa("▶", `Lanjutkan: ${last.name.length > 26 ? last.name.slice(0, 25) + "…" : last.name}`, () => openDisease(hub, last.id), "is-primary");
	qa("🎲", "Acak", () => { const xs = DISEASES.filter((x) => !isLearned(hub, x.id)); const pool = xs.length ? xs : DISEASES; openDisease(hub, pool[Math.floor(Math.random() * pool.length)].id); });
	qa("⭐", "Materi mendalam", () => { DZ.mode = DZ.mode === "deep" ? "all" : "deep"; hub.renderPage(); }, DZ.mode === "deep" ? "is-on" : "");
	qa("★", `Favorit${m.disFav!.length ? ` · ${m.disFav!.length}` : ""}`, () => { DZ.mode = DZ.mode === "fav" ? "all" : "fav"; hub.renderPage(); }, DZ.mode === "fav" ? "is-on" : "");
	qa("🕘", "Terakhir dibuka", () => { DZ.mode = DZ.mode === "recent" ? "all" : "recent"; hub.renderPage(); }, DZ.mode === "recent" ? "is-on" : "");
	const lipat = root.createDiv("mp-dzh-lipat"); // koleksi & sorotan harian: terbuka hanya bila diminta
	const fold = (ic: string, l: string, k: string, f: (h: HTMLElement) => void) => { const b = qa(ic, l, () => { const on = lipat.dataset.k !== k; lipat.empty(); lipat.dataset.k = on ? k : ""; quick.querySelectorAll("[data-lipat]").forEach((x) => x.toggleClass("is-on", on && x === b)); if (on) f(lipat); }); b.dataset.lipat = k; };
	fold("🗂️", "Koleksi saya", "kol", (h) => collPane(hub, h, (id) => openDisease(hub, id)));
	qa("⚖️", "Bandingkan", () => openCompare(hub, DISEASES[0], (id) => openDisease(hub, id), PASANGAN[0][1]));
	fold("📅", "Penyakit hari ini", "hari", (h) => todayStrip(hub, h, (id) => openDisease(hub, id)));
	try { bagianStrip(hub, root); } catch (e) { console.error(e); }
	try { arenaPanel(hub, root, "penyakit"); } catch (e) { console.error(e); }
	// ---- jelajah per sistem
	const sh = root.createDiv("mp-dzh-sec"); sh.createSpan({ text: "Jelajahi per sistem" });
	if (DZ.sys) { const x = sh.createEl("button", { cls: "mp-dzh-link", text: "Semua sistem ✕" }); x.onclick = () => { DZ.sys = ""; hub.renderPage(); }; }
	const grid = root.createDiv("mp-dzh-sys");
	for (const sy of SKDI_SYS) {
		const xs = DISEASES.filter((x) => x.sys === sy.id); if (!xs.length) continue;
		const n = xs.filter((x) => isLearned(hub, x.id)).length;
		const b = grid.createEl("button", { cls: "mp-dzh-tile" + (DZ.sys === sy.id ? " is-on" : "") });
		b.style.setProperty("--c", sysColor(sy.id));
		const ti = b.createDiv({ cls: "mp-dzh-ti", text: sy.icon });
		const og = organ(sy.id); if (og) { ti.empty(); ti.appendChild(og); ti.addClass("has-organ"); }
		b.createDiv({ cls: "mp-dzh-tn", text: sy.name.replace(/^Sistem /, "") });
		b.createDiv({ cls: "mp-dzh-tc", text: `${n}/${xs.length} dipelajari` });
		const bar = b.createDiv("mp-dzh-tbar"); bar.createDiv().style.width = `${(n * 100) / xs.length}%`;
		b.onclick = () => { DZ.sys = DZ.sys === sy.id ? "" : sy.id; hub.renderPage(); };
		if (DZ.sys === sy.id) window.setTimeout(() => b.scrollIntoView({ inline: "center", block: "nearest" }), 0);
	}
	// ---- daftar + filter
	const lh = root.createDiv("mp-dzh-listhead");
	const lht = lh.createDiv("mp-grow"); lht.createDiv({ cls: "mp-dzh-lt", text: DZ.sys ? `${sysOf(DZ.sys).icon} ${sysOf(DZ.sys).name.replace(/^Sistem /, "")}` : "Semua penyakit" });
	const cnt = lht.createDiv({ cls: "mp-dzh-lc" });
	const nAct = [DZ.mode !== "all", !!DZ.lvl, !!DZ.sk26].filter(Boolean).length;
	const V = lihat(hub), vw = lh.createDiv({ cls: "mp-dzh-view", attr: { role: "group", "aria-label": "Tampilan daftar" } });
	for (const [id, ic, l] of [["list", "list", "Daftar ringkas"], ["kartu", "layout-grid", "Kisi bergambar"], ["tabel", "table", "Tabel medis"]] as const) { const b = dsIconBtn(vw, ic, l, () => { V.v = id; p.requestSave(); vw.querySelectorAll("button").forEach((x) => { x.toggleClass("is-on", x === b); x.setAttr("aria-pressed", String(x === b)); }); draw(); }, { on: V.v === id }); b.setAttr("aria-pressed", String(V.v === id)); }
	const fb = lh.createEl("button", { cls: "mp-dzh-fbtn" + (nAct ? " is-on" : ""), text: nAct ? `Filter · ${nAct}` : "Filter" });
	const fp = root.createDiv("mp-dzh-filter" + (DZ.fopen ? " is-open" : ""));
	fb.onclick = () => { DZ.fopen = !DZ.fopen; fp.toggleClass("is-open", DZ.fopen); };
	const fl = (t: string) => fp.createDiv({ cls: "mp-dzh-fl", text: t });
	fl("Status belajar");
	chipRow(fp, MODES, DZ.mode, (v) => { DZ.mode = v; hub.renderPage(); }, "mp-dz-modes");
	fl("Tingkat kemampuan SKDI");
	chipRow(fp, [{ id: "", label: "Semua" }, ...Object.keys(LEVELS).map((k) => ({ id: k, label: `${k} · ${LVL_SHORT[k] ?? LEVELS[k].short}`, color: LEVELS[k].color, n: rowsAll.filter((r) => r.lvl === k).length }))], DZ.lvl, (v) => { DZ.lvl = v; hub.renderPage(); }, "mp-dz-lvls");
	fl("Label SKD 2026 (KKI)");
	chipRow(fp, [{ id: "", label: "Semua" }, { id: "T", label: "✅ Tuntas", color: "#16a34a", n: rowsAll.filter((r) => r.d && sk26Of(r.d.id) === "T").length }, { id: "R", label: "↗️ Awal & rujuk", color: "#d97706", n: rowsAll.filter((r) => r.d && sk26Of(r.d.id) === "R").length }, { id: "x", label: "Tidak tercantum", n: rowsAll.filter((r) => !r.d || !sk26Of(r.d.id)).length }], DZ.sk26, (v) => { DZ.sk26 = v; hub.renderPage(); }, "mp-dz-lvls");
	fl("Urutan");
	chipRow(fp, [{ id: "", label: "Sistem & kategori SKDI" }, { id: "az", label: "Nama A–Z" }], V.az ? "az" : "", (v) => { V.az = v === "az"; p.requestSave(); hub.renderPage(); }, "mp-dz-lvls");
	fl("Belajar harian & daerah");
	dzSettings(hub, fp);
	if (nAct) {
		const pills = root.createDiv("mp-dzh-pills");
		const pill = (t: string, off: () => void) => { const b = pills.createEl("button", { cls: "mp-dzh-pill", text: `${t}  ✕` }); b.onclick = () => { off(); hub.renderPage(); }; };
		if (DZ.mode !== "all") pill(MODES.find((x) => x.id === DZ.mode)?.label ?? (DZ.mode === "deep" ? "Materi mendalam" : DZ.mode), () => (DZ.mode = "all"));
		if (DZ.lvl) pill(`SKDI ${DZ.lvl}`, () => (DZ.lvl = ""));
		if (DZ.sk26) pill(DZ.sk26 === "T" ? "SKD 2026: tuntas" : DZ.sk26 === "R" ? "SKD 2026: awal & rujuk" : "SKD 2026: tidak tercantum", () => (DZ.sk26 = ""));
	}
	const listEl = root.createDiv("mp-dz-list");
	const draw = () => {
		listEl.empty();
		clr.toggleClass("is-hidden", !DZ.q);
		const q = norm(DZ.q);
		let rows = rowsAll.filter((r) => (!DZ.sys || r.sys.id === DZ.sys) && (!DZ.lvl || r.lvl === DZ.lvl) && (!DZ.sk26 || (DZ.sk26 === "x" ? !r.d || !sk26Of(r.d.id) : !!r.d && sk26Of(r.d.id) === DZ.sk26)));
		if (DZ.mode === "fav") rows = rows.filter((r) => r.d && m.disFav!.includes(r.d.id));
		else if (DZ.mode === "learned") rows = rows.filter((r) => r.d && isLearned(hub, r.d.id));
		else if (DZ.mode === "todo") rows = rows.filter((r) => r.d && !isLearned(hub, r.d.id));
		else if (DZ.mode === "deep") rows = rows.filter((r) => r.d && PLUS[r.d.id]);
		else if (DZ.mode === "rx") rows = rows.filter((r) => r.d?.rx.length);
		else if (DZ.mode === "note") rows = rows.filter((r) => r.d && (m.notes[`dz:${r.d.id}`] ?? m.notes[`skdi:${r.name}`]));
		else if (DZ.mode === "mark") { const mk = new Set(bookMarks(hub).map((x) => x[0])); rows = rows.filter((r) => r.d && mk.has(r.d.id)); }
		else if (DZ.mode === "recent") { const rec = m.disRecent ?? []; rows = rec.map((id) => rows.find((r) => r.d?.id === id)).filter((r): r is SkdiRow => !!r); }
		let hint = "", deepAt = -1;
		if (q) { const h = cari(rows, q); rows = h.rows; hint = h.fuzzy ? `Tidak ada yang persis sama. Ejaan mirip dengan “${DZ.q.trim()}”:` : ""; deepAt = h.deepAt; }
		else if (V.az && DZ.mode !== "recent") rows = [...rows].sort((a, b) => a.name.localeCompare(b.name, "id"));
		cnt.setText(`${rows.length} butir${q ? " cocok" : ""}`);
		listEl.className = "mp-dz-list" + (V.v === "kartu" ? " is-kisi" : V.v === "tabel" ? " is-tabel" : "");
		if (!rows.length) listEl.createDiv({ cls: "mp-md-empty", text: DZ.mode === "fav" ? "Belum ada favorit. Buka penyakit lalu ketuk ☆ Simpan." : DZ.mode === "mark" ? "Belum ada bab yang ditandai. Ketuk ikon penanda di kepala bab." : "Tidak ditemukan. Coba kata lain (nama penyakit, gejala, atau obat)." });
		if (hint) listEl.createDiv({ cls: "mp-dz-hint", text: hint });
		const buka = (r: SkdiRow) => { if (r.d) openDisease(hub, r.d.id); else { DZ.skdi = r; hub.renderPage(); } };
		if (rows.length && V.v === "tabel") { tabel(hub, listEl, rows, buka); return; }
		let lastCat = "";
		const baris = (r: SkdiRow, i: number) => {
			if (i === deepAt) listEl.createDiv({ cls: "mp-dz-cat", text: "Cocok dengan isi materi (gejala/obat) — bukan diagnosis" });
			if (!q && DZ.mode !== "recent" && !V.az && r.sys.id + r.cat !== lastCat) { listEl.createDiv({ cls: "mp-dz-cat", text: `${r.sys.icon} ${r.cat}` }); lastCat = r.sys.id + r.cat; }
			if (V.v === "kartu") { kisi(hub, listEl, r, () => buka(r)); return; }
			const row = listEl.createEl("button", { cls: "mp-dz-row" + (r.d ? " has-full" : " is-skdi"), attr: r.d ? { "data-menu": `dz:${r.d.id}` } : {} });
			row.style.setProperty("--c", sysColor(r.sys.id));
			const og = organ(r.sys.id), ic = row.createSpan({ cls: "mp-dz-row-ic" + (og ? " has-organ" : ""), text: og ? "" : r.sys.icon }); if (og) ic.appendChild(og);
			const t = row.createDiv("mp-grow");
			const nt = t.createDiv({ cls: "mp-dz-row-t", text: (r.d && isLearned(hub, r.d.id) ? "✅ " : "") + (r.d && m.disFav!.includes(r.d.id) ? "★ " : "") }); sorotKata(nt, r.name, DZ.q);
			if (r.d && isLearned(hub, r.d.id)) row.addClass("is-learned");
			t.createDiv({ cls: "mp-dz-row-s", text: [r.d?.icd, q || DZ.mode !== "all" || V.az ? r.cat : "", r.d?.rx.length ? "📝 resep" : "", r.d && r.d.name !== r.name ? `↳ ${r.d.name}` : ""].filter(Boolean).join(" · ") });
			const bd = row.createDiv("mp-dz-row-b");
			lvlBadge(bd, r.lvl, false, r.d);
			if (r.d) sk26Badge(bd, r.d.id);
			if (r.d && PLUS[r.d.id]) bd.createSpan({ cls: "mp-dz-deep", text: "⭐", attr: { title: "Materi mendalam" } });
			row.createSpan({ cls: "mp-dz-chev", text: "›" });
			row.onclick = () => buka(r);
			if (r.d) { const d = r.d; hoverCard(row, (c) => pvDisease(c, d)); }
		};
		bertahap(listEl, rows.length, (i) => baris(rows[i], i), { root: hub.mainEl }); // digambar bertahap saat digulir
	};
	const sg = pasangSaran(root, box, inp, { kosong: "Tidak ada yang cocok. Coba nama lain, gejala, atau kode ICD-10.", hist: { get: () => qHist(hub).list, clear: () => { qHist(hub).list = []; p.requestSave(); } }, pakai: (t) => { DZ.q = t; draw(); }, semua: () => lh.scrollIntoView({ behavior: "smooth", block: "start" }), cari: (t) => {
		const h = cari(rowsAll, norm(t)); return { total: h.rows.length, note: h.fuzzy ? "Ejaan mirip:" : "", rows: h.rows.slice(0, 6).map((r) => ({ n: r.name, s: [r.d?.icd, r.sys.name.replace(/^Sistem /, "")].filter(Boolean).join(" · "), ic: (x) => { const og = organ(r.sys.id); if (og) x.appendChild(og); }, r: (x) => lvlBadge(x, r.lvl), on: () => { if (r.d) openDisease(hub, r.d.id); else { DZ.skdi = r; hub.renderPage(); } } })) };
	} });
	let tm = 0; inp.oninput = () => { DZ.q = inp.value; clr.toggleClass("is-hidden", !DZ.q); window.clearTimeout(tm); tm = window.setTimeout(() => { draw(); sg.buka(); }, 90); };
	draw();
	disclaimer(el);
}
/** Urutan hasil: nama/ICD → isi materi; bila kosong, ejaan mirip. */
function cari(rows: SkdiRow[], q: string): { rows: SkdiRow[]; fuzzy: boolean; deepAt: number } {
	const ws = q.split(" "), S: { r: SkdiRow; s: number }[] = [];
	for (const r of rows) { const k = rowKey(r); const s = k.startsWith(q) ? 4 : ws.every((w) => k.startsWith(w) || k.includes(" " + w)) ? 3 : ws.every((w) => k.includes(w)) ? 2 : ws.every((w) => k.includes(w) || rowText(r).includes(w)) ? 1 : 0; if (s) S.push({ r, s }); }
	if (S.length || q.replace(/ /g, "").length < 4) { S.sort((a, b) => b.s - a.s); const at = S.findIndex((x) => x.s === 1); return { rows: S.map((x) => x.r), fuzzy: false, deepAt: at }; }
	const F = rows.map((r) => ({ r, s: fuzzyScore(rowKey(r), q) })).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 40); return { rows: F.map((x) => x.r), fuzzy: F.length > 0, deepAt: -1 };
}

/** Kartu ringkas untuk penyakit SKDI tanpa materi lengkap: arti tingkat kemampuan + catatan pribadi. */
function skdiInfo(hub: HubView, el: HTMLElement, r: SkdiRow) {
	const p = hub.plugin;
	const m = med(p);
	const top = el.createDiv("mp-dz-dtop");
	btn(top, { icon: "arrow-left", text: "Daftar", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { DZ.skdi = null; hub.renderPage(); } });
	el.createEl("h2", { text: r.name });
	const meta = el.createDiv("mp-dz-meta");
	lvlBadge(meta, r.lvl, true, r.d);
	meta.createSpan({ cls: "mp-small mp-muted", text: `${r.sys.icon} ${r.sys.name} · ${r.cat} · No. ${r.no}` });
	const L = LEVELS[r.lvl];
	section(el, "🎯", "Kompetensi dokter (SKD 2026 · SKDI 2019)", "is-teal").createDiv({ cls: "mp-md-p", text: L?.desc ?? "" });
	list(section(el, "✅", "Yang harus dilakukan"), TODO[r.lvl] ?? []);
	const key = `skdi:${r.name}`;
	const nc = section(el, "📝", "Catatan pribadi");
	const ta = nc.createEl("textarea", { cls: "mp-md-note", attr: { placeholder: "Tulis ringkasan dari CMDT/Macleod atau catatan Anda…" } });
	ta.value = m.notes[key] ?? "";
	ta.oninput = () => { m.notes[key] = ta.value; p.requestSave(); };
	disclaimer(el);
}

/** Yang harus dilakukan dokter umum menurut tingkat kompetensi SKDI. */
export const TODO: Record<string, string[]> = {
		"1": ["Kenali gambaran klinis utama.", "Jelaskan kepada pasien & keluarga, rujuk ke spesialis yang tepat.", "Tindak lanjuti setelah pasien kembali dari rujukan."],
		"2": ["Tegakkan diagnosis klinis dari anamnesis & pemeriksaan fisik.", "Rujuk ke fasilitas yang tepat dengan surat rujukan lengkap.", "Tindak lanjuti setelah rujukan."],
		"3A": ["Diagnosis dengan anamnesis, pemeriksaan fisik & penunjang sederhana.", "Berikan terapi pendahuluan (bukan gawat darurat).", "Rujuk untuk tata laksana lanjutan."],
		"3B": ["Kenali kegawatan dan stabilisasi (ABCDE) segera.", "Berikan terapi pendahuluan untuk menyelamatkan nyawa/mencegah kecacatan.", "Rujuk secepatnya dengan pendampingan bila perlu."],
		"4": ["Diagnosis klinis lengkap termasuk penunjang yang tersedia di FKTP.", "Tata laksana mandiri dan tuntas (farmakologi, nonfarmakologi, edukasi).", "Rujuk hanya bila ada komplikasi atau gagal terapi."],
};

// ================================================================ 2. DETAIL PENYAKIT
const TABS: [string, string, string][] = [["buku", "Materi lengkap", "📘"], ["ringkas", "Ringkasan", "📖"], ["pato", "Patofisiologi", "🧠"], ["dx", "Diagnosis & PF", "🎯"], ["tx", "Tata laksana", "💊"], ["pop", "Populasi khusus", "👪"], ["rx", "Resep", "📝"], ["obat", "Obat", "💉"], ["foto", "Gambar", "🖼️"], ["pasien", "Pasien & bagikan", "💬"], ["quiz", "Kuis & kartu", "🗂️"], ["src", "Sumber", "📚"]];
let MEMO = false;
let LAST_DZ = "";
function diseaseDetail(hub: HubView, el: HTMLElement, d: Disease) {
	if (LAST_DZ !== d.id) { LAST_DZ = d.id; hub.scrollTopNext = true; }
	const p = hub.plugin;
	const m = med(p);
	const sys = sysOf(d.sys);
	const color = sysColor(d.sys);
	const seq = sysSeq(d.sys);
	const at = seq.findIndex((x) => x.id === d.id);
	const prev = at > 0 ? seq[at - 1] : undefined;
	const next = at >= 0 && at < seq.length - 1 ? seq[at + 1] : undefined;
	el.addClass("mp-mx-page", "mp-jz");
	el.toggleClass("mp-mx-memo", MEMO);
	el.dataset.note = `dz:${d.id}`; // catatan dari teks terpilih masuk ke penyakit ini
	const top = el.createDiv("mp-dz-dtop mp-mx-top");
	btn(top, { icon: "arrow-left", text: "Daftar", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { DZ.open = ""; hub.renderPage(); } });
	const nav = top.createDiv("mp-mx-nav");
	const pb = ibtn(nav, "chevron-left", prev ? `Sebelumnya: ${prev.name}` : "Sebelumnya", () => prev && openDisease(hub, prev.id), "mp-mx-only-ic");
	pb.disabled = !prev;
	nav.createSpan({ cls: "mp-small mp-muted", text: at >= 0 ? `${at + 1}/${seq.length}` : "" });
	const nb = ibtn(nav, "chevron-right", next ? `Berikutnya: ${next.name}` : "Berikutnya", () => next && openDisease(hub, next.id), "mp-mx-only-ic");
	nb.disabled = !next;
	top.createDiv("mp-grow");
	const fav = m.disFav!.includes(d.id);
	ibtn(top, "star", fav ? "Favorit" : "Simpan", () => { m.disFav = fav ? m.disFav!.filter((x) => x !== d.id) : [...m.disFav!, d.id]; p.requestSave(); hub.renderPage(); }, "mp-dz-fav" + (fav ? " is-on" : ""));
	const lr = isLearned(hub, d.id);
	ibtn(top, lr ? "check-circle-2" : "circle", lr ? "Sudah dipelajari" : "Tandai dipelajari", () => { toggleLearned(hub, d.id); if (!lr) noteLearned(hub, d.id); hub.renderPage(); }, "mp-dz-learn" + (lr ? " is-on" : ""));
	ibtn(top, MEMO ? "eye" : "eye-off", MEMO ? "Hafalan: aktif" : "Mode hafalan", () => { MEMO = !MEMO; hub.renderPage(); }, "mp-dz-memo" + (MEMO ? " is-on" : ""));
	ttsButton(hub, top, d.name, () => diseaseSpeech(d));
	moreMenu(top, [
		{ icon: "panel-right", label: "Konteks cepat", on: () => konteks(hub, d, (t) => st?.go(t, true)), cls: "mp-dz-ctx" },
		{ icon: "folder-heart", label: "Simpan ke koleksi", on: () => collPopover(hub, top.querySelector<HTMLElement>(".mp-mx-more-btn") ?? top, d) },
		{ icon: "maximize-2", label: "Mode fokus membaca", on: () => fokusBaca(hub) },
		{ icon: "layers", label: "Buat flashcard", on: () => void diseaseCards(hub, d) },
		{ icon: "book-open-text", label: "Baca sebagai buku", on: () => openBinder(hub, { kind: "dz", id: d.id }), cls: "mp-dz-binder" },
		{ icon: "copy", label: "Salin ringkasan", on: () => { void navigator.clipboard?.writeText(`${d.name}${d.icd ? ` (${d.icd})` : ""}\n${d.def}`); new Notice("Ringkasan disalin"); } },
		...racikForDz(d.id).slice(0, 2).map((t) => ({ icon: "flask-conical", label: `Racik: ${t.name}`, on: () => racikLoad(hub, t.id) })),
	]);

	const { chips, ring } = heroCard(el, { color, emoji: sys.icon, kicker: `${sys.name}${d.icd ? ` \u00b7 ICD-10 ${d.icd}` : ""}`, title: d.name, titleCls: "mp-dz-title", sub: d.en });
	lvlBadge(chips, d.lvl, true, d);
	sk26Badge(chips, d.id, true);
	if (PLUS[d.id]) chips.createSpan({ cls: "mp-mx-pill", text: "Materi diperdalam" });
	if (MEMO) el.createDiv({ cls: "mp-mx-memo-tip", text: "Mode hafalan: butir-butir disamarkan. Coba ingat dulu, lalu ketuk butir untuk membukanya." });
	const goTab = (id: string) => st?.go(id, true);
	// 10.1: aksi cepat, ikhtisar klinis, dan alat terkait; sisanya ada di bagian masing-masing
	aksiCepat(hub, el, [
		...(d.rx.length ? [["rx", "Tulis resep", "Untuk pasien aktif, dari resep panduan penyakit ini", () => rxForDisease(hub, d), true] as [string, string, string, () => void, boolean]] : []),
		["petir", "Kartu jaga 60 detik", "Kenali, pastikan, tangani", () => openQuickCard(hub, d, d.rx.length ? () => rxForDisease(hub, d) : undefined, () => undefined)], ["timbangan", "Bandingkan", "Beda dengan diagnosis banding", () => openCompare(hub, d, (id) => openDisease(hub, id))], ["clipboard", "Pakai di CPPT", "Masukkan sebagai diagnosis di catatan", () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }] })]]);
	ikhtisar(hub, el, d, goTab); try { alurBelajar(hub, el, d); } catch (e) { console.error(e); } terkait(hub, el, d);
	const geoT = (() => { try { return topicsForDisease(d.id); } catch { return []; } })();

	let st: Jangkar | undefined;
	const cnt: Record<string, number> = { rx: d.rx.length, obat: new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter(Boolean))]).size };
	const draw = (body: HTMLElement, tab: string) => {
		pref(hub).tab = tab; p.requestSave();
		const tools = body.createDiv("mp-mx-tools");
		if (EXTRA_TABS.some((t) => t[0] === tab)) { tools.remove(); extraView(hub, body, d, tab, { goTab: (t) => st?.go(t, true), cmp: () => openCompare(hub, d, (id) => openDisease(hub, id)), memo: () => { MEMO = !MEMO; hub.renderPage(); }, isMemo: MEMO }); return; }
		const sec = (icon: string, title: string, items: string[] | undefined, open = true, tone = "") => { if (items?.length) mlist(acc(body, icon, `${title}`, open, tone), items); };
		if (tab === "dalaman") { tools.remove(); const w = body.createDiv(); void import("./isi/dalaman").then((x) => { if (w.isConnected) x.tabDalaman(hub, w, d); }); return; }
		if (tab === "buku") {
			tools.remove();
			dzBookTab(hub, body, d, {
				openD: (id, tab) => openDisease(hub, id, tab ?? "buku"),
				goTab: (tab) => { if (tab === "__compare") openCompare(hub, d, (id) => openDisease(hub, id)); else st?.go(tab, true); },
				onAllDone: () => { if (!isLearned(hub, d.id)) { toggleLearned(hub, d.id, true); noteLearned(hub, d.id); } },
			}, color);
			try { highlights(hub, body, d); } catch (e) { console.error(e); }
			return;
		} else if (tab === "ringkas") {
			const df = acc(body, "📖", "Definisi", true, "is-accent");
			df.createDiv({ cls: "mp-md-p", text: d.def });
			roleBox(body, d);
			sec("🦠", "Etiologi & faktor risiko", d.etio);
			sec("🤒", "Gambaran klinis", d.klinis);
			ringkasExtra(hub, body, d, (id, tab) => openDisease(hub, id, tab));
			sec("🌏", "Epidemiologi", d.epi, false);
			if (d.klas.length) klasTables(acc(body, "🗂️", "Klasifikasi", true), d);
			sec("⚙️", "Patofisiologi (alur mekanisme — mindmap di tab Patofisiologi)", patoMap(d).m.map((x, i) => `${i + 1}. ${x}`), false);
			sec("🔀", "Subtipe & varian", d.sub, false);
			sec("🔬", "Patologi", d.patol, false);
			const an = anatForDisease(d.id);
			if (an.length) {
				const a = acc(body, "🫀", `Anatomi terkait (${an.length})`, true);
				const w = a.createDiv("mp-dz-links");
				for (const { s: sy, p: pt } of an) { const b = w.createEl("button", { cls: "mp-md-rchip is-link mp-dz-anat", text: `${sy.icon} ${pt.name}` }); b.onclick = () => openAnat(hub, sy.id, pt.id); }
			}
			const s26 = sk26Items(d.id);
			if (s26.length) {
				const k = acc(body, "🏛️", "Standar Kompetensi Dokter 2026 (KKI)", true);
				for (const it of s26) { const ln = k.createDiv("mp-dz-skrow"); sk26Badge(ln, d.id); ln.createSpan({ text: ` ${it.name} — ${SK26_LONG[it.cat]} · ${it.sys}` }); }
				k.createDiv({ cls: "mp-small mp-muted", text: s26.some((x) => x.cat === "T") ? "Tuntas: menegakkan diagnosis, tata laksana komprehensif, pemantauan & edukasi sampai stabil/terkendali; rujuk bila perburukan/komplikasi/keterbatasan sarana." : "Awal & rujuk: menegakkan diagnosis, tata laksana awal & stabilisasi, lalu merujuk tepat waktu dengan komunikasi rujukan yang efektif." });
				k.createDiv({ cls: "mp-small mp-muted", text: SKD26_REF });
			}
			const rs = rowsOf(d.id);
			if (rs.length) {
				const k = acc(body, "🎯", "Tingkat kemampuan SKDI (2012/2019) — rujukan lama", false);
				for (const i of rs) { const r = allRows()[i]; if (!r) continue; const ln = k.createDiv("mp-dz-skrow"); lvlBadge(ln, r.lvl); ln.createSpan({ text: ` ${r.name} — ${LEVELS[r.lvl]?.short ?? ""}${i >= 913 ? " (SKDI 2012)" : ""}` }); }
				list(k, TODO[d.lvl] ?? []);
			}
			const key = `dz:${d.id}`;
			const nc = acc(body, "📝", "Catatan pribadi", !!m.notes[key]);
			const ta = nc.createEl("textarea", { cls: "mp-md-note", attr: { placeholder: "Tambahkan catatan Anda (kasus, tips konsulen, sumber lain)…" } });
			ta.value = m.notes[key] ?? (rs.map((i) => m.notes[`skdi:${allRows()[i]?.name}`]).find(Boolean) ?? "");
			ta.oninput = () => { m.notes[key] = ta.value; p.requestSave(); };
		} else if (tab === "pato") {
			renderPatoMap(hub, body, d, (ch) => { bookJump(ch); st?.go("buku", true); });
		} else if (tab === "dx") {
			sec("🎯", "Kriteria diagnosis", d.dx, true, "is-accent");
			const pf = acc(body, "🩺", "Pemeriksaan fisik terarah", true);
			mlist(pf, d.pf);
			const links = pf.createDiv("mp-dz-links");
			for (const id of d.pfMod) { const mod = PF.find((x) => x.id === id); if (!mod) continue; const b = links.createEl("button", { cls: "mp-md-rchip is-link", text: `${mod.icon} Langkah lengkap: ${mod.name}` }); b.onclick = () => openPf(hub, mod.id); }
			const dd = acc(body, "⚖️", "Diagnosis banding", true);
			const wrap = dd.createDiv("mp-dz-links");
			for (const x of d.ddx) {
				const nx = norm(x);
				const hit = DISEASES.find((y) => { if (y.id === d.id) return false; const ny = norm(y.name); return ny.length >= 5 && (nx === ny || nx.startsWith(ny + " ") || nx.includes(" " + ny) || ny.startsWith(nx)); });
				const b = wrap.createEl(hit ? "button" : "span", { cls: "mp-md-rchip" + (hit ? " is-link" : ""), text: hit ? `${x} ↗` : x });
				if (hit) b.onclick = () => openDisease(hub, hit.id, "ringkas");
			}
			dxExtra(hub, body, d, (id, tab) => openDisease(hub, id, tab)); try { bagianRadiologi(hub, body, d); bagianAlat(hub, body, d); } catch (e) { console.error(e); }
		} else if (tab === "tx") {
			tahapTx(hub, body, d);
			txLead(hub, body, d);
			const rk = racikForDz(d.id);
			if (rk.length) {
				const rb = body.createDiv("mp-rk-dzbox");
				rb.createDiv({ cls: "mp-rk-dzbox-t", text: "🧴 Racikan topikal siap pakai" });
				const rc = rb.createDiv("mp-rk-chips");
				for (const t of rk) { const b = rc.createEl("button", { cls: "mp-rk-chip is-on", text: `${t.icon} ${t.name}` }); b.onclick = () => racikLoad(hub, t.id); }
				rb.createDiv({ cls: "mp-rk-hint", text: "Gram, aturan pakai, etiket & resep dihitung otomatis di halaman Racik salep." });
			}
			sec("💊", "Farmakologi", d.farm, true, "is-accent"); window.setTimeout(() => { try { tautObat(hub, body); } catch (e) { console.error(e); } }, 0);
			sec("🥗", "Nonfarmakologi", d.non);
			sec("🗣️", "Edukasi pasien & keluarga", d.edu);
			sec("⚠️", "Komplikasi", d.komp, true, "is-amber");
			sec("🚑", "Kriteria rujukan", d.rujuk, true, "is-red");
			txExtra(hub, body, d);
			txExplorer(hub, body, d);
			calcChips(hub, body, d);
			try { sisipDz(hub, body, d.id, `Kembali ke ${d.name.replace(/\s*\(.*\)\s*$/, "").toLowerCase()}`); } catch (e) { console.error(e); }
			const go = body.createDiv("mp-dz-links");
			if (d.rx.length) btn(go, { text: "Lihat resep lengkap", icon: "file-text", cls: "mp-btn-primary", onClick: () => st?.go("rx", true) });
			btn(go, { text: "Pakai di CPPT", icon: "clipboard-plus", onClick: () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }], p: dariMateri([...d.farm.slice(0, 3), ...d.edu.slice(0, 2)]) }) });
		} else if (tab === "rn") {
			tools.remove();
			rnDiseaseTab(hub, body, d.id);
			return;
		} else if (tab === "quiz") {
			tools.remove();
			try { practiceStrip(hub, body, "penyakit", d.id); } catch (e) { console.error(e); }
			if (["4", "4A", "3A", "3B"].includes(d.lvl)) { const g = body.createDiv("mp-dz-links"); btn(g, { text: "Latih di Pixel Clinic", icon: "gamepad-2", onClick: () => void hub.plugin.openGame(d.id) }); }
			try { pintasDz(hub, body, d); } catch (e) { console.error(e); }
			try { rnQuizBox(hub, body, d.id, d.name); } catch (e) { console.error(e); }
			const cs = cardsOf(d); const due = dueCards(hub, [d.id]);
			const sk = acc(body, "🗂️", `Kartu hafalan FSRS — ${due.length} siap diulang dari ${cs.length} kartu`, true, "is-accent");
			srsPanel(hub, sk, due, d.name);
			sk.createDiv({ cls: "mp-small mp-muted", text: "Jawab dalam hati, balik kartu, lalu nilai: Lagi · Sulit · Bisa · Mudah. Kartu baru muncul lagi dalam 10 menit → 1 jam, lalu hari → minggu → bulan sesuai kekuatan ingatanmu." });
			dzQuiz(hub, body, d, (ch) => { bookJump(ch); st?.go("buku", true); }); return;
		} else if (tab === "pop") {
			popTab(hub, body, d);
		} else if (tab === "epi") {
			tools.remove(); epiCard(hub, body, geoT, { title: "Situasi di Indonesia", sub: "Data resmi Kemenkes per provinsi, ketuk untuk melihat peta" }); const b = body.createDiv("mp-dz-links"); btn(b, { text: "Buka peta lengkap", icon: "map", onClick: () => openGeoTopic(hub, geoT[0]) }); return;
		} else if (tab === "foto") {
			try { dzGallery(hub, body, d); } catch (e) { console.error(e); }
			fotoTab(hub, body, d, (b2) => { const an = anatForDisease(d.id); const a = acc(b2, "🫀", an.length ? `Atlas anatomi 3D terkait (${an.length})` : "Atlas anatomi 3D", true); if (!an.length) { a.createDiv({ cls: "mp-small mp-muted", text: "Belum ada organ yang ditautkan — buka Atlas 3D dari menu Anatomi." }); return; } const w = a.createDiv("mp-dz-links"); for (const { s: sy, p: pt } of an) { const b = w.createEl("button", { cls: "mp-md-rchip is-link mp-dz-anat", text: `${sy.icon} ${pt.name}` }); b.onclick = () => openAnat(hub, sy.id, pt.id); } });
		} else if (tab === "pasien") {
			pasienTab(hub, body, d);
		} else if (tab === "rx") {
			rxPanel(hub, body, d);
		} else if (tab === "obat") {
			const grid = body.createDiv("mp-dz-drugs");
			for (const id of [...new Set([...d.drugs, ...d.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v))])]) {
				const x = drugById(p, id);
				if (!x) continue;
				const b = grid.createEl("button", { cls: "mp-dz-drug" });
				b.createDiv({ cls: "mp-strong", text: x.name });
				b.createDiv({ cls: "mp-small mp-muted", text: x.cls });
				b.onclick = () => openDrug(hub, x.id);
			}
			const ids = [...new Set(d.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v)))];
			const ix = checkIx(ids.map((i) => DRUGS.find((y) => y.id === i)!).filter(Boolean));
			const s = acc(body, "⚡", "Interaksi antarobat dalam resep penyakit ini", true);
			const hits = ix.hits.filter((h) => h.rule.sev !== "minor");
			if (!hits.length) s.createDiv({ cls: "mp-md-p", text: "Tidak ada interaksi mayor/moderat di database." });
			for (const x of hits.slice(0, 8)) s.createDiv({ cls: "mp-md-p", text: `${x.a.name} + ${x.b.name}: ${x.rule.eff}` });
		} else {
			sec("📚", "Sumber", d.src);
			daftarSumber(body, sumberBuku(ISI_DZ, "dz", d.id)); srcExtra(body, d);
			body.createDiv({ cls: "mp-small mp-muted", text: "Materi ditulis ulang dengan bahasa sendiri dari CURRENT Medical Diagnosis & Treatment 2026 dan Macleod's Clinical Examination 15th ed., disesuaikan dengan SKDI 2019 dan pedoman nasional. Selalu verifikasi dengan pedoman terbaru." });
		}
		const accs = body.querySelectorAll("details.mp-mx-acc");
		if (accs.length > 1) {
			ibtn(tools, "chevrons-down-up", "Buka/tutup semua", () => { const anyClosed = [...accs].some((x) => !(x as HTMLDetailsElement).open); accs.forEach((x) => ((x as HTMLDetailsElement).open = anyClosed)); }, "mp-mx-sm");
			if (MEMO) ibtn(tools, "eye", "Ungkap semua", () => body.querySelectorAll(".mp-mx-list li").forEach((x) => x.addClass("is-shown")), "mp-mx-sm");
		} else tools.remove();
	};
	// 5.12: tab catatan RemNote bila ada catatan pengguna yang tertaut ke penyakit ini
	const rnOn = rnHasDz(hub, d.id);
	const tabs: [string, string, string][] = rnOn ? [...TABS.slice(0, 1), ["rn", "Catatan RemNote", "📒"], ...TABS.slice(1)] : TABS;
	if (!rnOn && DZ.tab === "rn") DZ.tab = "buku";
	if (![...tabs, ...EXTRA_TABS].some((t) => t[0] === DZ.tab) && !(DZ.tab === "epi" && geoT.length) && !(DZ.tab === "dalaman" && punyaDalaman(d.id))) DZ.tab = "buku";
	const nObat = cnt.obat, ket: Record<string, string> = { alur: "Kenali, periksa, singkirkan, tangani, pantau, rujuk", ws: "Checklist temuan dan draf SOAP", buku: "Semua bab, dari definisi sampai prognosis", ringkas: "Definisi, etiologi, klinis, klasifikasi, dan anatomi", dx: "Kriteria, pemeriksaan fisik, penunjang, dan pembeda", tx: "Farmakologi, nonfarmakologi, komplikasi, dan rujukan", rx: d.rx.length ? `${d.rx.length} resep panduan` : "Belum ada resep panduan", obat: nObat ? `${nObat} obat dan interaksinya` : "", pato: "Alur mekanisme sebagai peta pikiran", foto: "Gambar klinis dan anatomi", graf: "Hubungan dengan penyakit, obat, dan alat lain", pop: "Anak, hamil, lansia, dan gangguan organ", pasien: "Penjelasan untuk pasien dan bahan yang bisa dibagikan", quiz: "Kuis, kartu hafalan, dan latihan kasus", poin: "Mutiara klinis, mnemonik, dan pembeda ujian", rn: "Catatan RemNote yang tertaut", epi: "Angka resmi per provinsi", src: "Rujukan materi ini", dalaman: "Langkah, mutiara, kesalahan yang sering, pembeda, dan soal" };
	const bag: Bag[] = [...tabs, ...(punyaDalaman(d.id) ? [["dalaman", "Pendalaman", ""] as [string, string, string]] : []), ...EXTRA_TABS, ...(geoT.length ? [["epi", "Situasi di Indonesia", ""] as [string, string, string]] : [])].map(([id, t]) => ({ id, t, ic: IKON_DZ[id], s: ket[id], n: cnt[id] }));
	st = jangkar(hub, el, { kunci: `dz:${d.id}`, warna: color, bag, grup: GRUP, hitung: TABS.map((t) => t[0]), K: DZ, bawaan: "buku", render: (b, id) => draw(b, id), maju: (n, t) => ring((n / t) * 100, lr ? "dipelajari \u2713" : `${n}/${t} bagian`) });
	if (prev || next) {
		const pn = el.createDiv("mp-mx-prevnext");
		for (const [x, lbl, cls] of [[prev, "← Penyakit sebelumnya", "is-prev"], [next, "Penyakit berikutnya →", "is-next"]] as const) {
			if (!x) { pn.createDiv(); continue; }
			const b = pn.createEl("button", { cls: "mp-mx-pn " + cls });
			b.createDiv({ cls: "mp-small mp-muted", text: lbl });
			b.createDiv({ cls: "mp-strong", text: x.name });
			b.onclick = () => openDisease(hub, x.id, DZ.tab);
		}
	}
	tandaiSumber(el, ISI_DZ, "dz", d.id);
	disclaimer(el);
}

// ================================================================ 3. RESEP
export function rxPanel(hub: HubView, el: HTMLElement, d: Disease) {
	const p = hub.plugin;
	const m = med(p);
	const doc = m.doc!;
	const pa = m.rxPt!;
	if (!d.rx.length) {
		const box = el.createDiv("mp-dz-empty");
		box.createDiv({ cls: "mp-strong", text: `Tingkat ${d.lvl}: tidak ada resep mandiri di layanan primer` });
		box.createDiv({ cls: "mp-small mp-muted", text: d.lvl === "1" || d.lvl === "2" ? "Dokter umum mengenali/mendiagnosis lalu merujuk. Tata laksana definitif dilakukan spesialis — lihat tab Tata laksana untuk terapi awal & persiapan rujukan." : "Tata laksana dilakukan sesuai tab Tata laksana." });
		return;
	}
	if (DZ.rx >= d.rx.length) DZ.rx = 0;
	const pick = el.createDiv("mp-dz-rxpick");
	d.rx.forEach((r, i) => {
		const b = pick.createEl("button", { cls: "mp-dz-rxopt" + (i === DZ.rx ? " is-on" : "") });
		b.createDiv({ cls: "mp-strong", text: r.label });
		b.createDiv({ cls: "mp-small mp-muted", text: r.who === "anak" ? "🧒 Anak" : "🧑 Dewasa" });
		b.onclick = () => { DZ.rx = i; hub.renderPage(); };
	});
	const rx = d.rx[DZ.rx];
	const hasKg = rx.items.some((i) => i.kg);
	if (pa.preg === undefined) pa.preg = false;
	// pasien
	const form = el.createDiv("mp-dz-rxform");
	const f = (label: string, val: string, on: (v: string) => void, ph = "", type = "text") => {
		const w = form.createDiv("mp-md-field");
		w.createEl("label", { text: label });
		const i = w.createEl("input", { type, cls: "mp-md-in", attr: { placeholder: ph } });
		i.value = val;
		i.oninput = () => { on(i.value); p.requestSave(); redraw(); };
		return i;
	};
	f("Nama pasien (Pro)", pa.name, (v) => (pa.name = v), "Tn./Ny./An. …");
	f("Umur", pa.age, (v) => (pa.age = v), rx.who === "anak" ? "4 tahun" : "35 tahun");
	f("BB (kg)", pa.w, (v) => (pa.w = v), hasKg ? "kosong = perkiraan dari usia" : "opsional", "number");
	f("Alamat", pa.addr, (v) => (pa.addr = v), "opsional");
	const pg = form.createEl("label", { cls: "mp-md-check" });
	const pgi = pg.createEl("input", { type: "checkbox" });
	pgi.checked = !!pa.preg;
	pg.append(" Hamil");
	pgi.onchange = () => { pa.preg = pgi.checked; p.requestSave(); redraw(); };
	const det = el.createEl("details", { cls: "mp-md-det" });
	det.createEl("summary", { text: `🧑‍⚕️ Identitas dokter (kop resep)${doc.name ? `: ${doc.name}` : ""}` });
	const df = det.createDiv("mp-dz-rxform");
	const g = (label: string, k: keyof typeof doc, ph: string) => { const w = df.createDiv("mp-md-field"); w.createEl("label", { text: label }); const i = w.createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: ph } }); i.value = doc[k]; i.oninput = () => { doc[k] = i.value; p.requestSave(); redraw(); }; };
	g("Nama dokter", "name", "dr. Nama Anda"); g("No. SIP", "sip", "SIP …"); g("Alamat praktik", "addr", "Jl. …"); g("Kota", "city", "Makassar"); g("Telepon", "phone", "08…");
	const out = el.createDiv("mp-dz-rxout");
	const redraw = () => {
		out.empty();
		const wIn = parseFloat(pa.w.replace(",", "."));
		const am0 = parseAgeMonths(pa.age, rx.who);
		const ageM = am0 ?? (rx.who === "anak" ? 48 : 360);
		const type: "anak" | "dewasa" = am0 !== null ? (ageM < 216 ? "anak" : "dewasa") : rx.who;
		const est = type === "anak" ? apls(ageM) : NaN;
		const wAuto = !(wIn > 0) && type === "anak" && isFinite(est);
		const w = wIn > 0 ? wIn : wAuto ? Math.round(est * 10) / 10 : 0;
		const pt = { ...m.pt, type, w, ageY: Math.floor(ageM / 12), ageM: ageM % 12, preg: !!pa.preg, wAuto };
		const lines = rx.items.map((it) => rxLine(it, pt));
		const warnBox = (t: string, act?: [string, () => void]) => { const x = out.createDiv({ cls: "mp-md-warnline", text: t }); if (act) { const b = x.createEl("a", { text: ` ${act[0]}`, href: "#" }); b.onclick = (e) => { e.preventDefault(); act[1](); }; } };
		const other = (who: "anak" | "dewasa") => d.rx.findIndex((r) => r.who === who);
		if (am0 === null && hasKg) warnBox(`Isi umur pasien (mis. "3 tahun", "8 bulan"). Sementara dihitung untuk ${rx.who === "anak" ? "anak 4 tahun" : "dewasa"}.`);
		if (rx.who === "dewasa" && type === "anak" && ageM < 144) { const j = other("anak"); warnBox(`Resep ini untuk dewasa, pasien berusia ${ageText(ageM)}.`, j >= 0 ? ["Pakai resep anak →", () => { DZ.rx = j; hub.renderPage(); }] : undefined); }
		if (rx.who === "anak" && type === "dewasa") { const j = other("dewasa"); warnBox(`Resep ini untuk anak, pasien berusia ${ageText(ageM)}.`, j >= 0 ? ["Pakai resep dewasa →", () => { DZ.rx = j; hub.renderPage(); }] : undefined); }
		if (wAuto && hasKg) out.createDiv({ cls: "mp-md-wnote", text: `⚖️ BB belum diisi — dipakai perkiraan dari usia (APLS): ${num(w)} kg. Timbang pasien untuk dosis yang tepat.` });
		if (wIn > 0 && type === "anak" && isFinite(est) && (wIn > est * 1.8 || wIn < est * 0.55)) warnBox(`BB ${num(wIn)} kg jauh dari perkiraan usia ${ageText(ageM)} (± ${num(Math.round(est))} kg). Cek ulang BB/usia; bila benar (gizi kurang/obesitas), dosis per kg tetap dipakai dengan batas maksimal.`);
		const paper = out.createDiv("mp-dz-paper");
		const kop = paper.createDiv("mp-dz-kop");
		kop.createDiv({ cls: "mp-dz-kop-n", text: doc.name ? (doc.name.toLowerCase().startsWith("dr") ? doc.name : `dr. ${doc.name}`) : "dr. ……………………" });
		kop.createDiv({ cls: "mp-small", text: `SIP: ${doc.sip || "……………………"}` });
		if (doc.addr || doc.phone) kop.createDiv({ cls: "mp-small", text: [doc.addr, doc.phone ? `Telp. ${doc.phone}` : ""].filter(Boolean).join(" · ") });
		paper.createDiv({ cls: "mp-dz-date", text: `${doc.city || "…………"}, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` });
		for (const l of lines) {
			const r = paper.createDiv("mp-dz-r");
			const rl = r.createDiv("mp-dz-rl");
			rl.createSpan({ cls: "mp-dz-rsym", text: "R/" });
			const txt = rl.createDiv("mp-grow");
			for (const [i, ln] of l.r.split("\n").entries()) txt.createDiv({ cls: i ? "mp-dz-rsub" : "mp-dz-rmain", text: ln.trim() });
			txt.createDiv({ cls: "mp-dz-sig", text: l.s });
			if (l.auto && l.note) txt.createDiv({ cls: "mp-dz-auto", text: `⚖️ dihitung: ${l.note}` });
			if (l.warn) txt.createDiv({ cls: "mp-dz-auto is-warn", text: `⚠️ ${l.warn}` });
			r.createDiv({ cls: "mp-dz-paraf", text: "∫" });
			if (l.d) { const a = txt.createEl("a", { cls: "mp-small", text: "lihat obat ↗", href: "#" }); a.onclick = (e) => { e.preventDefault(); openDrug(hub, l.d!.id); }; }
		}
		const pro = paper.createDiv("mp-dz-pro");
		pro.createDiv({ text: `Pro : ${pa.name || "……………………"}` });
		pro.createDiv({ text: `Umur : ${pa.age || "……"}${pa.w ? `   BB: ${pa.w} kg` : wAuto && hasKg ? `   BB: ± ${num(w)} kg (perkiraan)` : ""}` });
		pro.createDiv({ text: `Alamat : ${pa.addr || "……………………"}` });
		if (rx.note) out.createDiv({ cls: "mp-dz-rxnote", text: `📝 ${rx.note}` });
		const act = out.createDiv("mp-dz-links");
		const txt = rxText(rx, lines, doc, pa);
		btn(act, { text: "Edit di Tulis resep", icon: "pen-line", cls: "mp-btn-primary", onClick: () => loadTemplate(hub, d, DZ.rx) });
		btn(act, { text: "Salin resep", icon: "copy", onClick: () => copyText(txt, "Resep disalin") });
		btn(act, { text: "Ekspor PDF", icon: "file-down", cls: "mp-dz-rxpdf", onClick: () => void savePdf(p, rxPdfDoc({ doc, pa, lines, title: rx.label, dx: d.name, note: rx.note, wText: pa.w ? `${pa.w} kg` : wAuto && hasKg ? `± ${num(w)} kg (perkiraan)` : "" }), "Medis/Resep", `Resep ${pa.name || d.name}`) });
		btn(act, { text: "Simpan ke catatan", icon: "file-plus", onClick: () => void saveRx(hub, d, rx, txt) });
		btn(act, { text: "Pakai di CPPT", icon: "clipboard-plus", onClick: () => cpptPrefill(hub, { dx: [{ name: d.name, icd: d.icd ?? "", id: d.id }], p: [`Resep panduan ${rx.label}, sesuaikan dengan pasien:`, ...lines.map((l) => `- R/ ${l.r.replace(/\n/g, " ")} — ${l.s}`)].join("\n") }) });
		btn(act, { text: "Cek interaksi", icon: "zap", onClick: () => { m.inter = [...new Set(lines.map((l) => l.d?.id).filter((v): v is string => !!v))]; p.requestSave(); hub.navigate("medinter"); } });
		const legend = out.createEl("details", { cls: "mp-md-det" });
		legend.createEl("summary", { text: "📖 Singkatan resep" });
		list(legend, ["R/ = recipe (ambillah) · No. = jumlah (angka Romawi) · fl. = botol · m.f. pulv. dtd = buatlah puyer, berikan sebanyak", "S = signa (tandai/aturan pakai) · dd = de die (sehari) · cth = sendok teh 5 mL · C = sendok makan 15 mL · gtt = tetes", "a.c. = sebelum makan · p.c. = sesudah makan · p.r.n. = bila perlu · h.s. = sebelum tidur · mane = pagi · u.e. = pemakaian luar · imm = diberikan oleh dokter", "OD/OS/ODS = mata kanan/kiri/kedua · applic. = oleskan · ∫ = paraf dokter di akhir tiap R/"]);
	};
	redraw();
}

async function saveRx(hub: HubView, d: Disease, rx: Rx, txt: string) {
	const p = hub.plugin;
	const now = new Date();
	const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
	const path = `Medis/Resep/${stamp} ${d.name.replace(/[\\/:*?"<>|#^[\]()]/g, "").slice(0, 60)}.md`;
	const md = [`## ${rx.label}`, "", "```text", txt, "```", ""].join("\n");
	const f = await p.appendToNote(path, md);
	if (f) { new Notice(`💾 Resep disimpan di ${path}`); play("chime"); }
}

export async function diseaseCards(hub: HubView, d: Disease) {
	const p = hub.plugin;
	const path = `Medis/Penyakit/${d.name.replace(/[\\/:*?"<>|#^[\]()]/g, "").replace(/\s+/g, " ").trim()}.md`;
	if (p.app.vault.getAbstractFileByPath(path) instanceof TFile) { new Notice("Catatan sudah ada. Membukanya…"); void p.openAt(path, 0); return; }
	const c = (s: string) => s.replace(/::/g, ":").replace(/\{\{|\}\}/g, "");
	const blk = (q: string, items?: string[]) => (items?.length ? [`${q}`, "?", ...items.map((x) => `- ${c(x)}`), ""] : []);
	const L = [`> Dibuat dari bagian Medis · ${acuanLvl(d)} ${d.lvl} · ${(d.src[0] ?? "").replace(/::/g, ":")}`, "", `# ${d.name}`, "", `Definisi ${d.name} :: ${c(d.def)}`, `Tingkat kemampuan (${acuanLvl(d)}) ${d.name} :: ${d.lvl} — ${LEVELS[d.lvl]?.short ?? ""}`, ""];
	L.push(...blk(`Etiologi & faktor risiko ${d.name}`, d.etio), ...blk(`Klasifikasi ${d.name}`, d.klas), ...blk(`Patofisiologi ${d.name}`, patoMap(d).m), ...blk(`Gambaran klinis ${d.name}`, d.klinis));
	L.push(...blk(`Kriteria diagnosis ${d.name}`, d.dx), ...blk(`Temuan pemeriksaan fisik ${d.name}`, d.pf), ...blk(`Diagnosis banding ${d.name}`, d.ddx));
	L.push(...blk(`Terapi farmakologi ${d.name}`, d.farm), ...blk(`Terapi nonfarmakologi ${d.name}`, d.non), ...blk(`Edukasi ${d.name}`, d.edu), ...blk(`Komplikasi ${d.name}`, d.komp), ...blk(`Kriteria rujukan ${d.name}`, d.rujuk));
	for (const r of d.rx) L.push(`Resep ${d.name} — ${c(r.label)}`, "?", ...r.items.map((i) => `- R/ ${c(i.r)} — ${c(i.s)}`), "");
	const f = await p.appendToNote(path, L.join("\n"));
	if (f) { new Notice(`🃏 Flashcard ${d.name} dibuat di ${path}`); play("chime"); void p.openAt(f.path, 0); }
}

// ================================================================ 4. PEMERIKSAAN FISIK — alur per sistem (Macleod); halaman utama ada di med-pfui.ts
export function pfFlowDetail(hub: HubView, el: HTMLElement, x: PfModule, onBack: () => void) {
	const p = hub.plugin;
	const top = el.createDiv("mp-dz-dtop");
	btn(top, { icon: "arrow-left", text: "Pemeriksaan fisik", cls: "mp-btn-ghost mp-btn-sm", onClick: onBack });
	el.createEl("h2", { cls: "mp-dz-title", text: `${x.icon} ${x.name}` });
	el.createDiv({ cls: "mp-md-p", text: x.intro });
	const pr = el.createEl("details", { cls: "mp-md-det" });
	pr.createEl("summary", { text: "Persiapan (wajib)" });
	list(pr, x.prep);
	const key = `pf:${x.id}`;
	const m = med(p);
	const done = new Set((m.notes[key] ?? "").split(",").filter(Boolean));
	for (const [si, s] of x.sections.entries()) {
		const c = section(el, "▸", s.title, "mp-mt");
		const ol = c.createEl("ol", { cls: "mp-pf-steps" });
		s.steps.forEach((st, i) => {
			const id = `${si}.${i}`;
			const li = ol.createEl("li", { cls: done.has(id) ? "is-done" : "" });
			const lab = li.createEl("label", { cls: "mp-pf-step" });
			const cb = lab.createEl("input", { type: "checkbox" });
			cb.checked = done.has(id);
			const tx = lab.createDiv("mp-grow");
			tx.createDiv({ cls: "mp-strong", text: st.t });
			if (st.how) tx.createDiv({ cls: "mp-small", text: st.how });
			cb.onchange = () => { if (cb.checked) done.add(id); else done.delete(id); li.toggleClass("is-done", cb.checked); m.notes[key] = [...done].join(","); p.requestSave(); };
		});
		if (s.abn?.length) {
			const t = c.createDiv("mp-pf-abn");
			t.createDiv({ cls: "mp-small mp-strong", text: "Temuan abnormal → makna" });
			for (const [a, b] of s.abn) { const r = t.createDiv("mp-pf-abnrow"); r.createDiv({ cls: "mp-pf-a", text: a }); r.createDiv({ cls: "mp-pf-b", text: b }); }
		}
	}
	if (x.pearls?.length) list(section(el, "💡", "Tips", "is-amber mp-mt"), x.pearls);
	const act = el.createDiv("mp-dz-links");
	btn(act, { text: "Reset centang", icon: "rotate-ccw", cls: "mp-btn-sm", onClick: () => { m.notes[key] = ""; p.requestSave(); hub.renderPage(); } });
	const sk = SKDI_SKILLS.filter((s) => s[0] === x.skdi);
	if (sk.length) {
		const d = el.createEl("details", { cls: "mp-md-det mp-mt" });
		d.createEl("summary", { text: `📋 Keterampilan klinis SKDI 2019 — ${sysOf(x.skdi).name || x.skdi} (${sk.length})` });
		const t = d.createDiv("mp-pf-skills");
		for (const [, name, lvl] of sk) { const r = t.createDiv("mp-pf-skill"); r.createDiv({ cls: "mp-grow", text: name }); if (lvl) lvlBadge(r, lvl === "4" ? "4" : lvl === "3" ? "3A" : lvl); }
	}
	const rel = DISEASES.filter((d) => d.pfMod.includes(x.id));
	if (rel.length) {
		const s = section(el, "🩺", "Penyakit terkait", "mp-mt");
		const w = s.createDiv("mp-dz-links");
		for (const d of rel) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: d.name }); b.onclick = () => openDisease(hub, d.id, "dx"); }
	}
	disclaimer(el);
}

// ================================================================ 5. HALAMAN RESEP (pilih penyakit)
export function renderMedRx(hub: HubView, el: HTMLElement) { renderRxPro(hub, el, (w) => rxDiseaseList(hub, w)); }
function rxDiseaseList(hub: HubView, el: HTMLElement) {
	const head = el.createDiv("mp-dz-head");
	head.createEl("h2", { text: "📝 Resep berdasarkan penyakit" });
	head.createDiv({ cls: "mp-small mp-muted", text: "Pilih penyakit → pilih regimen → isi data pasien. Dosis anak dihitung otomatis dari BB." });
	const box = el.createDiv("mp-md-search");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari penyakit…" } });
	progressPanel(hub, el, (sys) => { DZ.sys = DZ.sys === sys ? "" : sys; hub.renderPage(); }, DZ.sys);
	const listEl = el.createDiv("mp-dz-list");
	const draw = () => {
		listEl.empty();
		const q = norm(inp.value);
		for (const d of DISEASES.filter((x) => !q || norm(x.name + " " + (x.en ?? "")).includes(q))) {
			const row = listEl.createEl("button", { cls: "mp-dz-row" });
			row.createSpan({ cls: "mp-dz-row-ic", text: sysOf(d.sys).icon });
			const t = row.createDiv("mp-grow");
			t.createDiv({ cls: "mp-dz-row-t", text: d.name });
			t.createDiv({ cls: "mp-dz-row-s", text: d.rx.map((r) => r.label).join(" · ") });
			lvlBadge(row, d.lvl, false, d);
			row.onclick = () => { DZ.rx = 0; openDisease(hub, d.id, "rx"); };
		}
	};
	inp.oninput = draw;
	draw();
	disclaimer(el);
}

// ---------------------------------------------------------------- menu tekan-lama / klik kanan pada baris & kartu penyakit
daftarMenu("dz", (hub, id) => {
	const d = diseaseById(id); if (!d) return []; const m = med(hub.plugin), fav = !!m.disFav?.includes(id), lr = isLearned(hub, id);
	return [
		["Buka", "arrow-right", () => openDisease(hub, id)],
		["Buka di tab baru", "plus", () => { hub.tabs.open("medpenyakit", { st: { open: id, tab: "buku", sys: d.sys } }); }],
		null,
		[fav ? "Lepas dari favorit" : "Tambah ke favorit", fav ? "star-off" : "star", () => { m.disFav = fav ? m.disFav!.filter((x) => x !== id) : [...(m.disFav ?? []), id]; hub.plugin.requestSave(); hub.renderPage(); }],
		[lr ? "Tandai belum dipelajari" : "Tandai sudah dipelajari", lr ? "circle" : "circle-check", () => { toggleLearned(hub, id); if (!lr) noteLearned(hub, id); hub.renderPage(); }],
		["Salin nama & ICD-10", "copy", () => copyText([d.name, d.icd].filter(Boolean).join(" — "), "Nama & kode disalin")],
	];
});
