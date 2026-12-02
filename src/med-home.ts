/**
 * Beranda MedPro (tampilan klasik, 2.1.1): sederhana & mudah dicari.
 * Urutan: sapaan singkat → pencarian universal → akses cepat (favorit) → terakhir dibuka → lanjutkan & pasien CPPT →
 * semua fitur per kategori (dengan penjelasan satu baris).
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { NAV, PAGES } from "./hub-view";
import { DISEASES } from "./med-dis";
import { PFM } from "./med-pf-skdi";
import { disclaimer, drugById, med, openDrug } from "./medis";
import { openDisease } from "./medis3";
import { openPfMat } from "./med-pfui";
import { cppt, cpptOpenPatient } from "./med-cppt";
import { todayWidget } from "./f-agenda";
import { drawResults, keyNav, searchAll } from "./nav-search";
import { corePages, isHidden, prefs, profileOf, profilePicker, topUsed } from "./nav-profile";

let Q = "";
let OPEN_CAT = "";

export function renderMedHome(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const m = med(p);
	const c = cppt(hub);
	el.addClass("mp-mh", "mp-home2");

	// ---- sapaan singkat
	const h = new Date().getHours();
	const greet = h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
	const dn = m.doc?.name ? (m.doc.name.toLowerCase().startsWith("dr") ? m.doc.name : `dr. ${m.doc.name}`) : "dokter";
	const hd = el.createDiv("mp-h2-head");
	hd.createDiv({ cls: "mp-h2-date", text: new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	hd.createEl("h1", { cls: "mp-h2-title", text: `${greet}, ${dn}` });
	hd.createDiv({ cls: "mp-h2-sub", text: "Mau cari apa hari ini?" });
	try { todayWidget(hub, el); } catch (e) { console.error(e); }

	// ---- impor data lama dari Flashcard Hafalan
	if (!p.data.importAsked) {
		const bn = el.createDiv("mp-cp-banner mp-mh-import is-hidden");
		void p.flashcardHasMed().then((has) => {
			if (!has) return;
			bn.removeClass("is-hidden");
			bn.createDiv({ cls: "mp-grow", text: "📦 Ditemukan data Medis lama di Flashcard Hafalan (pasien CPPT, favorit, catatan). Impor ke MedPro?" });
			const a = bn.createDiv("mp-dz-links");
			const yes = a.createEl("button", { cls: "mp-btn mp-btn-primary mp-btn-sm", text: "Impor sekarang" });
			yes.onclick = () => void p.importFromFlashcard(true);
			const no = a.createEl("button", { cls: "mp-btn mp-btn-ghost mp-btn-sm", text: "Nanti" });
			no.onclick = () => { p.data.importAsked = true; p.requestSave(); bn.remove(); };
		});
	}

	// ---- pencarian universal
	const sw = el.createDiv("mp-mh-searchwrap mp-h2-search");
	const box = sw.createDiv("mp-md-search mp-mx-search mp-mh-search");
	setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "search", cls: "mp-md-search-in mp-mh-q", attr: { placeholder: "Cari penyakit, obat, menu, anatomi, lab, ICD-10, pasien… (mis. pneumonia, dosis anak, JVP)", "aria-label": "Cari" } });
	inp.value = Q;
	const chips = sw.createDiv("mp-h2-try");
	chips.createSpan({ cls: "mp-small mp-muted", text: "Coba:" });
	for (const w of ["demam berdarah", "amoksisilin", "dosis anak", "EKG", "CPPT", "hipertensi"]) { const b = chips.createEl("button", { cls: "mp-h2-chip", text: w }); b.onclick = () => { Q = w; inp.value = w; draw(); inp.focus(); }; }
	const res = sw.createDiv("mp-mh-res");
	let btns: HTMLButtonElement[] = [];
	const draw = () => {
		res.empty(); btns = [];
		const on = Q.trim().length >= 2;
		res.toggleClass("is-open", on); chips.toggleClass("is-hidden", on);
		if (!on) return;
		const g = searchAll(hub, Q);
		if (!g.length) { res.createDiv({ cls: "mp-md-empty", text: "Tidak ditemukan. Coba kata lain, singkatan, atau ejaan lain." }); return; }
		btns = drawResults(res, g, () => { Q = ""; });
	};
	inp.oninput = () => { Q = inp.value; draw(); };
	keyNav(inp, () => btns, () => { Q = ""; inp.value = ""; draw(); });
	draw();
	if (Q) window.setTimeout(() => inp.focus(), 20);

	// ---- profil kerja (sekali) → menu inti
	const D = hub.navData;
	if (!prefs(hub).profile) profilePicker(hub, el, () => { hub.refreshNav(); hub.renderPage(); });
	const tiles = (title: string, hint: string, pages: Page[], edit?: () => void) => {
		const ps = pages.filter((x) => PAGES[x] && !isHidden(hub, x)); if (!ps.length) return;
		const qh = el.createDiv("mp-h2-sech"); qh.createEl("h3", { text: title });
		if (edit) { const e = qh.createEl("button", { cls: "mp-h2-edit", text: "Ubah" }); e.onclick = edit; } else qh.createSpan({ cls: "mp-small mp-muted", text: hint });
		const qg = el.createDiv("mp-h2-quick");
		for (const pg of ps) {
			const mt = PAGES[pg]!;
			const b = qg.createEl("button", { cls: "mp-h2-qt" });
			b.style.setProperty("--c", mt.color);
			setIcon(b.createSpan("mp-h2-qt-ic"), mt.icon);
			b.createSpan({ cls: "mp-h2-qt-t", text: mt.label });
			b.setAttr("title", mt.desc);
			b.onclick = () => hub.navigate(pg);
		}
	};
	const prof = profileOf(hub);
	const core = corePages(hub);
	tiles(prof ? `${prof.emoji} Menu inti — ${prof.label}` : "⭐ Menu inti", "", core, () => hub.navigate("msetmenu"));
	const favs = D.favPages.filter((x) => !core.includes(x));
	if (favs.length) tiles("★ Favorit saya", "Ketuk ☆ di bilah atas halaman mana pun untuk menyimpannya di sini", favs);
	const used = topUsed(hub, 6, [...core, ...favs]);
	if (used.length) tiles("🔥 Sering Anda pakai", "Otomatis dari kebiasaan Anda", used);
	const fav = [...core, ...favs, ...used];

	const cols = el.createDiv("mp-mh-cols mp-h2-cols");
	// ---- lanjutkan
	const rec = cols.createDiv("mp-mh-card");
	rec.createDiv({ cls: "mp-mh-card-h", text: "🕘 Lanjutkan" });
	const items: { t: string; s: string; ic: string; go: () => void }[] = [];
	for (const id of (m.disRecent ?? []).slice(0, 4)) { const d = DISEASES.find((x) => x.id === id); if (d) items.push({ t: d.name, s: "Penyakit", ic: "🩺", go: () => openDisease(hub, d.id) }); }
	for (const id of m.recent.slice(0, 3)) { const d = drugById(p, id); if (d) items.push({ t: d.name, s: "Obat", ic: "💊", go: () => openDrug(hub, d.id) }); }
	const notes = m.notes;
	for (const x of PFM.filter((x) => notes[`pfm:${x.id}`] && !m.pfDone?.[x.id]).slice(0, 3)) items.push({ t: x.name, s: "Pemeriksaan fisik · sedang dipelajari", ic: "🫀", go: () => openPfMat(hub, x.id) });
	if (!items.length) rec.createDiv({ cls: "mp-small mp-muted", text: "Belum ada riwayat. Buka penyakit, obat, atau materi pemeriksaan fisik — akan muncul di sini." });
	for (const it of items.slice(0, 7)) { const b = rec.createEl("button", { cls: "mp-mh-row" }); b.createSpan({ text: it.ic }); const t = b.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: it.t }); t.createDiv({ cls: "mp-small mp-muted", text: it.s }); b.onclick = it.go; }

	// ---- CPPT mini
	const cp = cols.createDiv("mp-mh-card");
	const ch = cp.createDiv("mp-mh-card-h");
	ch.createSpan({ text: "📋 Pasien CPPT" });
	const act = c.patients.filter((x) => !x.done);
	const last = (pid: string) => c.notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t)[0];
	act.sort((a, b) => (last(b.id)?.t ?? b.created) - (last(a.id)?.t ?? a.created));
	if (!act.length) cp.createDiv({ cls: "mp-small mp-muted", text: "Belum ada pasien aktif. Catat perkembangan pasien dengan format SOAP lalu ekspor ke PDF." });
	for (const x of act.slice(0, 4)) {
		const ln = last(x.id);
		const b = cp.createEl("button", { cls: "mp-mh-row" });
		b.createSpan({ text: x.sex === "P" ? "👩" : "👨" });
		const t = b.createDiv("mp-grow");
		t.createDiv({ cls: "mp-strong", text: x.name });
		t.createDiv({ cls: "mp-small mp-muted", text: [x.room, ln ? ln.dx.map((d) => d.name).join("; ") || "catatan terakhir " + new Date(ln.t).toLocaleDateString("id-ID") : "belum ada catatan"].filter(Boolean).join(" · ") });
		b.onclick = () => cpptOpenPatient(hub, x.id);
	}
	const ab = cp.createEl("button", { cls: "mp-mh-add", text: "+ Pasien / catatan baru" });
	ab.onclick = () => hub.navigate("medcppt");

	// ---- semua fitur: kategori ringkas (buka satu per satu)
	const lh = el.createDiv("mp-h2-sech");
	lh.createEl("h3", { text: "📂 Semua fitur per kategori" });
	lh.createSpan({ cls: "mp-small mp-muted", text: "Ketuk kategori untuk membuka" });
	const grid = el.createDiv("mp-h2-catgrid");
	const panel = el.createDiv("mp-h2-catpanel");
	const groups = NAV.filter(([g]) => g).map(([g, ps]) => [g, ps.filter((x) => PAGES[x] && !isHidden(hub, x))] as [string, Page[]]).filter(([, ps]) => ps.length);
	const showCat = (g: string) => {
		OPEN_CAT = OPEN_CAT === g ? "" : g;
		grid.querySelectorAll(".mp-h2-cattile").forEach((x) => x.toggleClass("is-on", (x as HTMLElement).dataset.g === OPEN_CAT));
		panel.empty(); if (!OPEN_CAT) return;
		const ps = groups.find(([x]) => x === OPEN_CAT)?.[1] ?? [];
		for (const pg of ps) {
			const mt = PAGES[pg]!;
			const b = panel.createEl("button", { cls: "mp-h2-row" });
			b.style.setProperty("--c", mt.color);
			setIcon(b.createSpan("mp-h2-row-ic"), mt.icon);
			const t = b.createDiv("mp-h2-row-t");
			t.createDiv({ cls: "mp-h2-row-n", text: mt.label });
			t.createDiv({ cls: "mp-h2-row-d", text: mt.desc });
			b.setAttr("data-page", pg);
			b.onclick = () => hub.navigate(pg);
		}
	};
	for (const [g, ps] of groups) {
		const [emo, ...rest] = g.split(" ");
		const t = grid.createEl("button", { cls: "mp-h2-cattile" + (OPEN_CAT === g ? " is-on" : ""), attr: { "data-g": g } });
		t.createDiv({ cls: "mp-h2-cat-emo", text: emo });
		t.createDiv({ cls: "mp-h2-cat-n", text: rest.join(" ") });
		t.createDiv({ cls: "mp-h2-cat-c", text: `${ps.length} menu` });
		t.onclick = () => showCat(g);
	}
	if (OPEN_CAT) { const g = OPEN_CAT; OPEN_CAT = ""; showCat(g); }
	void fav;

	disclaimer(el);
}
