/**
 * Beranda MedPro (tampilan klasik, 2.1.1): sederhana & mudah dicari.
 * Urutan: sapaan singkat → pencarian universal → akses cepat (favorit) → terakhir dibuka → lanjutkan & pasien CPPT →
 * semua fitur per kategori (dengan penjelasan satu baris).
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES } from "./hub-view";
import { clinicPulse, recentChips, spaceLauncher } from "./home-spaces";
import { DISEASES } from "./med-dis";
import { PFM } from "./med-pf-skdi";
import { disclaimer, drugById, med, openDrug } from "./medis";
import { openDisease } from "./medis3";
import { activeCard, attentionCard } from "./smart";
import { pusatHome } from "./pusat";
import { activeDrafts, whatsNewCard } from "./v45";
import { openPfMat } from "./med-pfui";
import { cppt, cpptOpenPatient } from "./med-cppt";
import { todayWidget } from "./f-agenda";
import { focusMinBetween, PHASE, pomo, remaining, mmss, streak, todayCount, startPhase } from "./pomo";
import { cpptDays } from "./cppt-plus";
import { drawResults, keyNav, searchAll } from "./nav-search";
import { SYMS, ddxRank, detectSyms, openDdxWith } from "./f-ddx";
import { corePages, isHidden, prefs, profileOf, profilePicker, topUsed } from "./nav-profile";
import { gameHomeCard } from "./game/launcher";

let Q = "";

export function renderMedHome(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const m = med(p);
	const c = cppt(hub);
	el.addClass("mp-mh", "mp-home2");

	// ---- sapaan singkat
	const h = new Date().getHours();
	const greet = h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
	const dn = m.doc?.name ? (m.doc.name.toLowerCase().startsWith("dr") ? m.doc.name : `dr. ${m.doc.name}`) : "dokter";
	const hero = el.createDiv("mp-hx-hero");
	hero.createDiv("mp-hx-glow");
	const hd = hero.createDiv("mp-h2-head");
	hd.createDiv({ cls: "mp-h2-date", text: new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	hd.createEl("h1", { cls: "mp-h2-title", text: `${greet}, ${dn}` });
	hd.createDiv({ cls: "mp-h2-sub", text: "Mau cari apa hari ini?" });
	const heroSlot = hero.createDiv("mp-hx-slot");
	// lingkaran akses cepat (seperti ikon bulat di referensi)
	const simple = !hub.fullNav;
	const circ = hero.createDiv("mp-hx-circles"); if (simple) circ.addClass("is-hidden");
	for (const pg of simple ? [] : corePages(hub).slice(0, 6)) { const mt = PAGES[pg]; if (!mt) continue; const b = circ.createEl("button", { cls: "mp-hx-circle", attr: { title: mt.label, "aria-label": mt.label } }); setIcon(b.createSpan("mp-hx-cic"), mt.icon); b.createSpan({ cls: "mp-hx-cl", text: mt.label.split(/[ &,]/)[0] }); b.onclick = () => hub.navigate(pg); }
	try { whatsNewCard(hub, el); } catch (e) { console.error(e); }
	try { activeCard(hub, el); } catch (e) { console.error(e); }
	try { attentionCard(hub, el); } catch (e) { console.error(e); }
	try { resumeCard(hub, el); } catch (e) { console.error(e); }
	if (simple) try { pusatHome(hub, el); } catch (e) { console.error(e); }
	if (!simple) try { clinicPulse(hub, el); } catch (e) { console.error(e); }
	try { todayWidget(hub, el); } catch (e) { console.error(e); }
	if (!simple) try { focusAndPatients(hub, el); } catch (e) { console.error(e); }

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
	homeSearch(hub, heroSlot);
	try { recentChips(hub, heroSlot); } catch (e) { console.error(e); }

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
	if (!simple) tiles(prof ? `${prof.emoji} Menu inti — ${prof.label}` : "⭐ Menu inti", "", core, () => hub.navigate("msetmenu"));
	const favs = D.favPages.filter((x) => !core.includes(x));
	if (favs.length) tiles("★ Favorit saya", "Ketuk ☆ di bilah atas halaman mana pun untuk menyimpannya di sini", favs);
	const used = topUsed(hub, 6, [...core, ...favs]);
	if (used.length && !simple) tiles("🔥 Sering Anda pakai", "Otomatis dari kebiasaan Anda", used);
	const fav = [...core, ...favs, ...used];

	const cols = el.createDiv("mp-mh-cols mp-h2-cols");
	// ---- lanjutkan
	const rec = cols.createDiv("mp-mh-card");
	rec.createDiv({ cls: "mp-mh-card-h", text: "🕘 Terakhir dibaca" });
	const items: { t: string; s: string; ic: string; go: () => void }[] = [];
	for (const id of (m.disRecent ?? []).slice(0, 4)) { const d = DISEASES.find((x) => x.id === id); if (d) items.push({ t: d.name, s: "Penyakit", ic: "🩺", go: () => openDisease(hub, d.id) }); }
	for (const id of m.recent.slice(0, 3)) { const d = drugById(p, id); if (d) items.push({ t: d.name, s: "Obat", ic: "💊", go: () => openDrug(hub, d.id) }); }
	const notes = m.notes;
	for (const x of PFM.filter((x) => notes[`pfm:${x.id}`] && !m.pfDone?.[x.id]).slice(0, 3)) items.push({ t: x.name, s: "Pemeriksaan fisik · sedang dipelajari", ic: "🫀", go: () => openPfMat(hub, x.id) });
	if (!items.length) rec.remove();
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

	// ---- 3.9: ruang kerja (grup besar + sub-grup)
	if (!simple) spaceLauncher(hub, el);
	void fav;

	// ---- 5.0: Pixel Clinic — bagian paling akhir beranda
	try { gameHomeCard(hub, el); } catch (e) { console.error(e); }

	disclaimer(el);
}

/** Kartu fokus (cincin progres harian) + karosel pasien aktif ala kartu destinasi. */
function focusAndPatients(hub: HubView, el: HTMLElement) {
	const p = hub.plugin; const pm = pomo(p);
	const row = el.createDiv("mp-hx-row");
	// --- kartu fokus
	const fc = row.createDiv("mp-hx-focus");
	const done = todayCount(pm), tgt = Math.max(1, pm.daily), pct = Math.min(1, done / tgt);
	const ring = fc.createDiv("mp-hx-ring"); ring.style.setProperty("--v", String(pct));
	const rin = ring.createDiv("mp-hx-ringin");
	const run = pm.run;
	rin.createDiv({ cls: "mp-hx-ringn", text: run && !run.waiting ? mmss(remaining(run)) : `${Math.round(pct * 100)}%` });
	rin.createDiv({ cls: "mp-hx-ringl", text: run && !run.waiting ? PHASE[run.phase].label : "target hari ini" });
	const ft = fc.createDiv("mp-hx-ft");
	ft.createDiv({ cls: "mp-hx-kick", text: "🍅 Fokus belajar" });
	ft.createDiv({ cls: "mp-hx-ftitle", text: run ? (run.topic?.label ?? "Sesi berjalan") : pm.topic?.label ?? "Siap fokus?" });
	const st = ft.createDiv("mp-hx-stats");
	const mins = focusMinBetween(pm, new Date(new Date().setHours(0, 0, 0, 0)).getTime(), Date.now());
	for (const [n, l] of [[`${done}/${tgt}`, "sesi"], [`${Math.round(mins)}`, "menit"], [`${streak(pm)}`, "hari 🔥"]]) { const b = st.createDiv("mp-hx-stat"); b.createDiv({ cls: "mp-hx-statn", text: n }); b.createDiv({ cls: "mp-hx-statl", text: l }); }
	const act = ft.createDiv("mp-hx-cta");
	const go = act.createEl("button", { cls: "mp-hx-pill", text: run ? "Buka sesi" : `Mulai ${pm.focus} menit` });
	go.onclick = () => { if (!pm.run) startPhase(p, "focus", 0); hub.navigate("mpomodoro" as never); };
	const ar = act.createEl("button", { cls: "mp-hx-round", attr: { "aria-label": "Buka Fokus" } }); setIcon(ar, "arrow-up-right"); ar.onclick = () => hub.navigate("mpomodoro" as never);
	// --- karosel pasien
	const c = cppt(hub); const act2 = c.patients.filter((x) => !x.done);
	const pc = row.createDiv("mp-hx-pts");
	const ph = pc.createDiv("mp-hx-ph"); ph.createSpan({ cls: "mp-hx-h3", text: "Pasien aktif" });
	const add = ph.createEl("button", { cls: "mp-hx-chipbtn", text: act2.length ? `${act2.length} pasien ›` : "+ Pasien" }); add.onclick = () => hub.navigate("medcppt");
	const sc = pc.createDiv("mp-hx-scroll");
	if (!act2.length) { const e = sc.createDiv("mp-hx-pcard is-empty"); e.createDiv({ cls: "mp-hx-pname", text: "Belum ada pasien" }); e.createDiv({ cls: "mp-hx-psub", text: "Catat SOAP harian, visite per bed, dan sinkron dengan tim." }); const b = e.createEl("button", { cls: "mp-hx-pill", text: "Tambah pasien" }); b.onclick = () => hub.navigate("medcppt"); return; }
	const last = (pid: string) => c.notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t)[0];
	for (const x of act2.sort((a, b) => (last(b.id)?.t ?? b.created) - (last(a.id)?.t ?? a.created)).slice(0, 8)) {
		const ln = last(x.id);
		const k = sc.createDiv("mp-hx-pcard");
		const top = k.createDiv("mp-hx-ptop"); top.createSpan({ cls: "mp-hx-pcode", text: [x.room, x.bed ? `Bed ${x.bed}` : ""].filter(Boolean).join(" · ") || "Pasien" }); top.createSpan({ cls: "mp-hx-ptag", text: `H${cpptDays(x)}` });
		k.createDiv({ cls: "mp-hx-pname", text: x.name });
		k.createDiv({ cls: "mp-hx-psub", text: ln?.dx.length ? ln.dx.map((d) => d.name).join("; ") : ln?.a || "Belum ada asesmen" });
		if (x.allergy) k.createDiv({ cls: "mp-hx-palg", text: `⚠ ${x.allergy}` });
		const a2 = k.createDiv("mp-hx-cta");
		const o = a2.createEl("button", { cls: "mp-hx-pill", text: "Buka" }); o.onclick = () => cpptOpenPatient(hub, x.id);
		const r = a2.createEl("button", { cls: "mp-hx-round", attr: { "aria-label": "Catatan baru" } }); setIcon(r, "plus"); r.onclick = () => cpptOpenPatient(hub, x.id);
	}
}

/** 4.0: pencarian pintar berbasis gejala — ketik keluhan bebas (≥ 2 gejala) → diagnosis banding teratas. */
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
