/** MedPro 7.0.0 — beranda widget yang bisa diatur; modul bersama, progres belajar dan Pomodoro. */
import { atlas, clinicTools, progress, quickOrder, review } from "../ui/v6/workspace";
import { homeMode, noteWidget, renderHome7, type Chip, type Size, type Widget } from "../ui/v7/home";
import { rehabWeekMin, rehabWidget } from "../rehab/ui";
import { openPusat } from "../pusat";
import { fcInit, fcSet, streak, todayCounts } from "../fc/store";
import { summary } from "../fc/stats";
import { studyDue } from "../fc/studio";
import { geoDashCard } from "../geo/widget";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { arenaDays, arenaStreak, arenaToday, dueCount, levelOf } from "../arena";
import { DISEASES } from "../med-dis";
import { SKDI_SYS } from "../med-skdi";
import { allDrugs, disclaimer, med, openDrug } from "../medis";
import { openDisease } from "../medis3";
import { cppt, cpptOpenPatient } from "../med-cppt";
import { todayWidget } from "../f-agenda";
import { focusMinBetween, mmss, pause, PHASE, pomo, PRESETS, remaining, resume, startPhase, stop, todayCount, onPomo } from "../pomo";
import { learnedCount } from "../dz-learn";
import { DEEP } from "../dz51/index";
import { attentionCard, activeCard } from "../smart";
import { whatsNewCard, whatsNewSeen } from "../v45";
import { homeSearch, resumeCard } from "../med-home";
import { prefs, profileOf, profilePicker } from "../nav-profile";
import { clinicPulse, spaceLauncher } from "../home-spaces";
import { gameHomeCard } from "../game/launcher";
import { setKalkTab } from "../f-kalk";
import { art, chubby, drugForm, organ } from "../ui/art";
import { dsBtn, dsDrawer, dsRing } from "../ui/ds";
import { QUOTES, ofDay } from "../ui/quotes";
import { setIcon } from "obsidian";

const DAY = 864e5;
const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const safe = (f: () => void) => { try { f(); } catch (e) { console.error(e); } };
let INS: 7 | 30 | 365 = 7;

export function renderDashboard(hub: HubView, el: HTMLElement) {
	el.addClass("mp-dash");
	const critical = el.createDiv("m6-critical");
	safe(() => attentionCard(hub, critical));
	if (!critical.childElementCount) critical.remove();
	// 7.0: beranda berbasis widget yang bisa diatur (urutan, ukuran, tampil/sembunyi, preset, gaya)
	const W: Widget[] = [
		{ id: "atlas", t: "Jelajah organ", icon: "heart-pulse", desc: "Ilustrasi organ interaktif: topik penyakit (Belajar) atau alat per sistem (Klinis).", size: "l", sizes: ["m", "l", "xl"], full: true, render: (b, c) => atlas(hub, b, c.clinic) },
		{ id: "xp", t: "Aktivitas belajar", icon: "flame", desc: "XP hari ini, target harian dan grafik tujuh hari.", modes: ["learn"], size: "s", sizes: ["s", "m"], render: (b) => progress(hub, b) },
		{ id: "review", t: "Ulangan & farmasi", icon: "layers", desc: "Flashcard jatuh tempo (Belajar) atau cek obat dan resep (Klinis).", size: "s", sizes: ["s", "m"], render: (b, c) => review(hub, b, c.clinic) },
		{ id: "pomodoro", t: "Pomodoro", icon: "timer", desc: "Timer fokus 25/5, 50/10 dan 90/20 beserta statistik sesi.", modes: ["learn"], size: "s", sizes: ["s", "m", "l"], full: true, render: (b) => pomodoroCard(hub, b) },
		{ id: "agenda", t: "Agenda belajar", icon: "list-checks", desc: "Rencana belajar hari ini yang disusun dari data Anda.", modes: ["learn"], size: "s", sizes: ["s", "m", "l"], full: true, render: (b) => planCard(hub, b) },
		{ id: "quick", t: "Akses cepat", icon: "layout-grid", desc: "Hingga sepuluh pintasan fitur pilihan Anda.", size: "xl", sizes: ["l", "xl"], full: true, render: (b, c) => quickWidget(hub, b, c.clinic) },
		{ id: "clinic", t: "Ringkasan klinis", icon: "stethoscope", desc: "Pasien aktif, antrean, IGD, alur pelayanan dan pintasan gawat darurat.", modes: ["clinic"], size: "l", sizes: ["m", "l", "xl"], full: true, render: (b) => clinicTools(hub, b.createDiv("m7-clinic")) },
		{ id: "rehab", t: "Rehab & olahraga", icon: "dumbbell", desc: "Sesi latihan hari ini, menit aktif minggu ini dan program rehabilitasi.", size: "m", sizes: ["s", "m", "l"], full: true, render: (b) => rehabWidget(hub, b) },
		{ id: "today", t: "Hari ini", icon: "calendar-days", desc: "Agenda, jadwal dan pasien hari ini.", modes: ["clinic"], size: "m", sizes: ["m", "l", "xl"], full: true, render: (b) => todayRow(hub, b) },
		{ id: "disease", t: "Penyakit", icon: "book-open", desc: "Penyakit yang sering ditemui dan yang terakhir dipelajari.", size: "m", sizes: ["s", "m", "l"], full: true, render: (b) => diseaseCard(hub, b) },
		{ id: "insight", t: "Statistik belajar", icon: "chart-column", desc: "Ringkasan kemajuan 7, 30 atau 365 hari.", modes: ["learn"], size: "m", sizes: ["m", "l", "xl"], full: true, render: (b) => insightCard(hub, b) },
		{ id: "drug", t: "Obat", icon: "pill", desc: "Obat yang sering diresepkan, langsung ke monografi.", modes: ["clinic"], size: "s", sizes: ["s", "m"], render: (b) => drugCard(hub, b) },
		{ id: "calc", t: "Kalkulator", icon: "calculator", desc: "Kalkulator klinis yang paling sering dipakai.", modes: ["clinic"], size: "s", sizes: ["s", "m"], render: (b) => calcCard(hub, b) },
		{ id: "tip", t: "Mutiara klinis", icon: "lightbulb", desc: "Satu mutiara klinis setiap hari.", size: "s", sizes: ["s", "m"], render: (b) => tipCard(hub, b) },
		{ id: "note", t: "Catatan cepat", icon: "sticky-note", desc: "Tulis pengingat singkat; tersimpan otomatis dan bisa dipindah ke catatan.", size: "m", sizes: ["s", "m", "l"], full: true, render: (b) => noteWidget(hub, b) },
		{ id: "quote", t: "Kutipan & cari gejala", icon: "quote", desc: "Kutipan harian, langkah belajar berikutnya dan pencarian gejala.", size: "xl", sizes: ["m", "l", "xl"], full: true, render: (b) => heroBanner(hub, b) },
		{ id: "map", t: "Peta Kesehatan Indonesia", icon: "map", desc: "Peta interaktif data resmi Kemenkes per provinsi.", size: "xl", sizes: ["l", "xl"], full: true, render: (b) => geoDashCard(hub, b) },
		{ id: "game", t: "Pixel Clinic", icon: "gamepad-2", desc: "Game simulasi klinik: kasus, OSCE dan peta Sentosa.", size: "xl", sizes: ["m", "l", "xl"], full: true, render: (b) => gameHomeCard(hub, b) },
	];
	if (hub.fullNav) W.push(
		{ id: "pulse", t: "Denyut klinik", icon: "activity", desc: "Ringkasan pekerjaan klinis yang sedang berjalan.", modes: ["clinic"], size: "xl", sizes: ["l", "xl"], full: true, render: (b) => clinicPulse(hub, b) },
		{ id: "spaces", t: "Ruang kerja", icon: "panels-top-left", desc: "Peluncur ruang kerja per kebutuhan.", size: "xl", sizes: ["l", "xl"], full: true, render: (b) => spaceLauncher(hub, b) },
	);
	const L = (x: string) => x.split(" ").map((p) => p.split(":") as [string, Size]);
	renderHome7(hub, el, {
		widgets: W,
		defaults: {
			learn: L("atlas:l xp:s review:s quick:xl pomodoro:s agenda:s tip:s rehab:m insight:m disease:m note:m map:xl game:xl"),
			clinic: L("clinic:l review:s calc:s quick:xl today:m rehab:m drug:s note:s tip:s atlas:m disease:m map:xl"),
		},
		presets: [
			{ id: "belajar", t: "Belajar harian", icon: "graduation-cap", desc: "Organ interaktif, XP, ulangan, Pomodoro dan agenda.", mode: "learn", items: L("atlas:l xp:s review:s quick:xl pomodoro:s agenda:s tip:s rehab:m insight:m disease:m note:m map:xl game:xl") },
			{ id: "ukmppd", t: "UKMPPD intensif", icon: "target", desc: "Ulangan, target harian dan statistik di bagian atas.", mode: "learn", items: L("xp:s review:s agenda:s pomodoro:m insight:m disease:m note:m quick:xl tip:s") },
			{ id: "koas", t: "Koas di bangsal", icon: "bed", desc: "Ringkasan pasien, kalkulator, obat dan catatan cepat.", mode: "clinic", items: L("clinic:l review:s calc:s quick:xl drug:s note:s tip:s today:m disease:m") },
			{ id: "igd", t: "Jaga IGD", icon: "siren", desc: "Pintasan gawat darurat, kalkulator dan obat di depan.", mode: "clinic", items: L("clinic:xl calc:s drug:s note:s quick:xl today:m atlas:m") },
			{ id: "fktp", t: "Puskesmas / FKTP", icon: "building-2", desc: "Pasien, obat, penyakit tersering dan peta kesehatan.", mode: "clinic", items: L("clinic:l review:s calc:s quick:xl today:m disease:m drug:s note:s tip:s map:xl") },
			{ id: "rehab", t: "Rehab & kebugaran", icon: "dumbbell", desc: "Program latihan, menit aktif dan Pomodoro.", mode: "learn", items: L("rehab:l xp:s pomodoro:s quick:xl note:m tip:s") },
			{ id: "minimal", t: "Minimalis", icon: "minimize-2", desc: "Hanya pintasan, ulangan dan catatan.", mode: "learn", items: L("quick:xl review:s xp:s note:m") },
		],
		chips: (c) => {
			const week = (): Chip => ({ icon: "dumbbell", label: "latihan minggu ini", value: rehabWeekMin(hub) + " mnt", go: () => hub.navigate("mrehab") });
			if (c.clinic) return [
				{ icon: "users", label: "pasien aktif", value: hub.badge("medcppt") || "0", go: () => hub.navigate("medcppt") },
				{ icon: "clock", label: "tunggu poli", value: hub.badge("mpoli") || "0", go: () => hub.navigate("mpoli") },
				{ icon: "siren", label: "di IGD", value: hub.badge("migd") || "0", go: () => hub.navigate("migd") },
				week(),
			];
			const xp = arenaToday(hub);
			return [
				{ icon: "zap", label: "XP hari ini", value: `${xp.xp}/${xp.goal}`, go: () => hub.navigate("mlatihan") },
				{ icon: "flame", label: "hari beruntun", value: String(Math.max(streakSafe(), 0)), go: () => hub.navigate("mlatihan") },
				{ icon: "layers", label: "kartu jatuh tempo", value: fcInit(hub.plugin).then(() => { const sm = summary(fcSet().leech); return String(sm.due + sm.dueNow); }), go: () => hub.navigate("mflash") },
				week(),
			];
		},
		notices: (n) => {
			n.addClass("mp-dash-strips");
			safe(() => whatsNewStrip(hub, n));
			if (!prefs(hub).profile) safe(() => profileStrip(hub, n));
			safe(() => importBanner(hub, n));
			if (homeMode(hub) === "learn") safe(() => fcStrip(hub, n));
			safe(() => resumeCard(hub, n));
		},
	});
	disclaimer(el);
	safe(() => countUp(el));
	function streakSafe() { try { return arenaStreak(hub); } catch { return 0; } }
}

/** 7.0: akses cepat sebagai widget (tombol "Atur" tetap menyimpan 10 pintasan per mode). */
function quickWidget(hub: HubView, host: HTMLElement, clinic: boolean) {
	const w = host.createDiv("m7-quick" + (clinic ? " m6-clinical" : ""));
	const line = w.createDiv("m6-line");
	line.createEl("h2", { text: clinic ? "Alat klinis" : "Akses cepat" });
	const all = line.createEl("button", { cls: "m6-btn m6-all", attr: { type: "button", "aria-label": "Semua fitur", title: "Semua fitur" } });
	setIcon(all.createSpan({ cls: "m6-icon", attr: { "aria-hidden": "true" } }), "layout-grid");
	all.createSpan({ text: "Semua fitur" });
	all.onclick = () => openPusat(hub);
	quickTiles(hub, w);
}

/** 5.13: flashcard jatuh tempo hari ini (Studio Flashcard, semua perangkat). */
function fcStrip(hub: HubView, host: HTMLElement) {
	const slot = host.createDiv("mp-fc-dashslot");
	void fcInit(hub.plugin).then(() => {
		if (!slot.isConnected) return;
		const sm = summary(fcSet().leech); const due = sm.due + sm.dueNow; const tc = todayCounts();
		if (!due && !tc.rev && !sm.total) { slot.remove(); return; }
		const s = slot.createDiv({ cls: "mp-strip is-fc", attr: { role: "status" } });
		setIcon(s.createSpan({ cls: "mp-strip-ic", attr: { "aria-hidden": "true" } }), "layers");
		const t = s.createDiv("mp-strip-t");
		t.createSpan({ cls: "mp-strip-b", text: due ? `${due} kartu` : "Flashcard ✓" });
		t.createSpan({ text: due ? `jatuh tempo hari ini${tc.rev ? ` · sudah ${tc.rev} ulangan` : ""} · 🔥 ${streak()} hari beruntun` : `Semua kartu hari ini beres — ${tc.rev} ulangan · 🔥 ${streak()} hari` });
		const a = s.createDiv("mp-strip-a");
		if (due) dsBtn(a, "Mulai", { size: "sm", variant: "primary", on: () => studyDue(hub) });
		dsBtn(a, "Studio", { size: "sm", on: () => hub.navigate("mflash") });
	});
}
/** Pengumuman versi dalam satu baris; detail lengkap di panel samping. */
function whatsNewStrip(hub: HubView, host: HTMLElement) {
	if (whatsNewSeen(hub)) return;
	const s = host.createDiv({ cls: "mp-strip is-new", attr: { role: "status" } });
	setIcon(s.createSpan({ cls: "mp-strip-ic", attr: { "aria-hidden": "true" } }), "sparkles");
	const t = s.createDiv("mp-strip-t");
	t.createSpan({ cls: "mp-strip-b", text: "Baru di 7.0.0" });
	t.createSpan({ text: "Beranda bisa diatur sesuka Anda, logo MedPro baru, dan fitur Rehab & Olahraga dengan 1.185 latihan." });
	const a = s.createDiv("mp-strip-a");
	dsBtn(a, "Lihat", { size: "sm", variant: "primary", on: () => dsDrawer(hub.contentEl, "Apa yang baru", (body, close) => whatsNewCard(hub, body, () => { close(); s.remove(); })) });
	const x = a.createEl("button", { cls: "mp-strip-x", attr: { type: "button", "aria-label": "Tutup pengumuman", title: "Tutup" } }); setIcon(x, "x");
	x.onclick = () => { whatsNewSeen(hub, true); s.addClass("is-out"); window.setTimeout(() => s.remove(), 220); };
}
/** Ajakan memilih profil kerja dalam satu baris; pilihan lengkap di panel samping. */
function profileStrip(hub: HubView, host: HTMLElement) {
	const s = host.createDiv("mp-strip is-prof");
	setIcon(s.createSpan({ cls: "mp-strip-ic", attr: { "aria-hidden": "true" } }), "user-round-cog");
	const t = s.createDiv("mp-strip-t");
	t.createSpan({ cls: "mp-strip-b", text: "Atur sesuai peran" });
	t.createSpan({ text: "Dokter FKTP, jaga IGD, koas/internsip, atau semua fitur — 12 menu terpenting akan ditaruh di depan." });
	const a = s.createDiv("mp-strip-a");
	dsBtn(a, "Pilih peran", { size: "sm", variant: "primary", on: () => dsDrawer(hub.contentEl, "Profil kerja", (body, close) => profilePicker(hub, body, () => { close(); hub.refreshNav(); hub.renderPage(); })) });
}

/** Angka berjalan (0 → nilai) untuk elemen ber-data-count — hanya saat halaman baru dibuka dan animasi aktif. */
function countUp(root: HTMLElement) {
	const page = root.closest(".mp-page");
	if (!page?.hasClass("mp-enter") || root.closest(".mp-no-motion") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
	root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
		const to = Number(el.dataset.count); const suffix = el.dataset.suffix ?? "";
		if (!isFinite(to) || to <= 0) return;
		const t0 = performance.now(), dur = Math.min(1100, 500 + to * 8);
		const tick = (now: number) => {
			if (!el.isConnected) return;
			const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
			el.setText(`${Math.round(to * e)}${suffix}`);
			if (k < 1) window.requestAnimationFrame(tick);
		};
		el.setText(`0${suffix}`); window.requestAnimationFrame(tick);
	});
}

// ---------------------------------------------------------------- kerangka kartu
function card(parent: HTMLElement, o: { title: string; icon: string; cls?: string; action?: { label: string; on: () => void }; right?: (h: HTMLElement) => void }): HTMLElement {
	const c = parent.createEl("section", { cls: "mp-dcard " + (o.cls ?? ""), attr: { "aria-label": o.title } });
	const h = c.createDiv("mp-dcard-h");
	const ic = chubby(o.icon, "mp-dcard-ic"); if (ic) h.appendChild(ic); else setIcon(h.createSpan("mp-dcard-ic is-lucide"), o.icon);
	h.createEl("h2", { cls: "mp-dcard-t", text: o.title });
	if (o.right) o.right(h.createDiv("mp-dcard-r"));
	if (o.action) { const a = h.createEl("button", { cls: "mp-dcard-more", attr: { type: "button" } }); a.createSpan({ text: o.action.label }); setIcon(a.createSpan({ attr: { "aria-hidden": "true" } }), "arrow-right"); a.onclick = o.action.on; }
	return c.createDiv("mp-dcard-b");
}

// ---------------------------------------------------------------- banner sapaan
function heroBanner(hub: HubView, host: HTMLElement) {
	const b = host.createEl("section", { cls:"m6-extra", attr:{"aria-label":"Cari berdasarkan gejala"} });
	const t=b.createDiv("m6-quote");
	t.createSpan({text:"Kutipan hari ini",cls:"m6-over"});
	t.createEl("p",{text:"“"+ofDay(QUOTES,0)+"”"});
	const row=b.createDiv("m6-extra-row");
	const next = nextStep(hub);
	const go = row.createEl("button", { cls: "m6-btn m6-solid", attr: { type: "button", title: next.why } });
	go.createSpan({ text: next.label }); setIcon(go.createSpan({ attr: { "aria-hidden": "true" } }), "arrow-right");
	go.onclick = next.go;
	homeSearch(hub, row.createDiv("m6-symptoms"));
}

/** Langkah belajar berikutnya yang paling berguna (dari data nyata). */
function nextStep(hub: HubView): { label: string; why: string; go: () => void } {
	const plan = studyPlan(hub);
	const open = plan.find((x) => !x.done);
	if (open) return { label: "Mulai belajar sekarang", why: open.t, go: open.go };
	const last = med(hub.plugin).disRecent?.[0];
	const d = last ? DISEASES.find((x) => x.id === last) : undefined;
	if (d) return { label: `Lanjutkan ${d.name}`, why: "Materi terakhir dibuka", go: () => openDisease(hub, d.id) };
	return { label: "Jelajahi materi penyakit", why: "815 penyakit, 14 bab per penyakit", go: () => hub.navigate("medpenyakit") };
}

// ---------------------------------------------------------------- Pomodoro bertomat
function pomodoroCard(hub: HubView, host: HTMLElement) {
	const p = hub.plugin;
	const c = host.createEl("section", { cls: "mp-pomo2", attr: { "aria-label": "Pomodoro" } });
	let timer = 0; let off: (() => void) | null = null;
	const cleanup = () => { window.clearInterval(timer); off?.(); off = null; };
	// 5.9.1: kartu hanya dibangun ulang bila keadaannya berubah (mulai/jeda/fase/durasi). Dulu dibangun ulang
	// setiap detik selama sesi berjalan/menunggu → animasi tomat & tombol mulai dari awal terus = berkedip.
	const sigOf = () => { const s = pomo(p); const r = s.run; return `${!!r}|${r?.waiting}|${r?.left !== undefined}|${r?.phase}|${r?.topic?.label ?? ""}|${s.preset}|${s.focus}`; };
	let sig = "";
	const draw = () => {
		sig = sigOf();
		c.empty();
		const s = pomo(p); const r = s.run;
		c.toggleClass("is-running", !!r && !r.waiting && r.left === undefined);
		const h = c.createDiv("mp-pomo2-h");
		setIcon(h.createSpan("mp-pomo2-ic"),"timer");
		h.createSpan({ cls: "mp-pomo2-n", text: "Pomodoro" });
		const fm = h.createEl("button", { cls: "mp-pomo2-fm", text: "Mode fokus", attr: { type: "button", title: "Layar penuh + halaman Fokus (topik, musik, kuis kilat)" } });
		fm.onclick = () => { if (!hub.fullMode) hub.setFull(true); hub.navigate("mpomodoro"); };
		const left = r ? (r.waiting ? r.total : remaining(r)) : s.focus * 60e3;
		const ph = r ? PHASE[r.phase] : PHASE.focus;
		c.createDiv({ cls: "mp-pomo2-time" + (left >= 3600000 ? " m6-hours" : ""), text: mmss(left), attr: { "aria-live": "off" } });
		c.createDiv({ cls: "mp-pomo2-s", text: !r ? "Fokus belajar yuk!" : r.waiting ? "Siap untuk sesi berikutnya?" : r.left !== undefined ? "Dijeda — lanjutkan kapan saja" : r.phase === "focus" ? `Sedang fokus${r.topic ? ` · ${r.topic.label}` : ""}` : `${ph.label} — tarik napas dulu` });
		const ctl = c.createDiv("mp-pomo2-ctl");
		const main = ctl.createEl("button", { cls: "mp-pomo2-main", attr: { type: "button" } });
		const mi = main.createSpan({ attr: { "aria-hidden": "true" } });
		if (!r) { setIcon(mi, "play"); main.createSpan({ text: "Mulai" }); main.onclick = () => startPhase(p, "focus", 0); }
		else if (r.waiting) { setIcon(mi, "skip-forward"); main.createSpan({ text: "Lanjut" }); main.onclick = () => resume(p); }
		else if (r.left === undefined) { setIcon(mi, "pause"); main.createSpan({ text: "Jeda" }); main.onclick = () => pause(p); }
		else { setIcon(mi, "play"); main.createSpan({ text: "Lanjutkan" }); main.onclick = () => resume(p); }
		const rs = ctl.createEl("button", { cls: "mp-pomo2-round", attr: { "aria-label": "Reset", title: "Reset", type: "button" } }); setIcon(rs, "rotate-ccw"); rs.disabled = !r; rs.onclick = () => stop(p);
		const st = ctl.createEl("button", { cls: "mp-pomo2-round", attr: { "aria-label": "Statistik & pengaturan fokus", title: "Statistik & pengaturan fokus", type: "button" } }); setIcon(st, "bar-chart-3"); st.onclick = () => hub.navigate("mpomodoro");
		// 5.3: sesi hari ini + pilihan durasi dalam satu baris (lebih ringkas)
		const foot = c.createDiv("mp-pomo2-foot");
		const meta = foot.createDiv("mp-pomo2-meta");
		meta.createSpan({ text: `${todayCount(s)}/${s.daily} sesi · ${Math.round(focusMinBetween(s, startOfDay(), Date.now()))} mnt fokus` });
		if (!r) {
			const pr = foot.createDiv({ cls: "mp-pomo2-pre", attr: { role: "radiogroup", "aria-label": "Durasi fokus/istirahat" } });
			for (const [id, f, sh, lg, lab] of PRESETS.slice(0, 3)) {
				const on = s.preset === id;
				const b = pr.createEl("button", { cls: on ? "is-on" : "", text: id, attr: { role: "radio", "aria-checked": String(on), title: lab, type: "button" } });
				b.onclick = () => { s.preset = id; s.focus = f; s.short = sh; s.long = lg; p.requestSave(); draw(); };
			}
		}
		const bar = c.createDiv("mp-pomo2-bar"); bar.createDiv().style.width = `${r && !r.waiting ? (1 - left / r.total) * 100 : 0}%`;

	};
	draw();
	off = onPomo(() => { if (!c.isConnected) { cleanup(); return; } if (sigOf() !== sig) draw(); });
	timer = window.setInterval(() => {
		if (!c.isConnected) { cleanup(); return; }
		const r = pomo(p).run; if (!r || r.waiting || r.left !== undefined) return;
		const t = c.querySelector<HTMLElement>(".mp-pomo2-time"); if (t) { t.setText(mmss(remaining(r))); t.toggleClass("m6-hours", remaining(r) >= 3600000); }
		const f = c.querySelector<HTMLElement>(".mp-pomo2-bar > div"); if (f) f.style.width = `${Math.max(0, Math.min(1, 1 - remaining(r) / r.total)) * 100}%`;
	}, 1000);
}

// ---------------------------------------------------------------- akses cepat
const QUICK: [Page, string, string][] = [["medpenyakit", "Penyakit", "book"], ["medobat", "Obat & farmakologi", "capsule"], ["medresep", "Resep", "clipboard"], ["medpf", "Pemeriksaan fisik", "stethoscope"], ["mdosis", "Kalkulator dosis", "calculator"], ["medtools", "Kalkulator klinis", "chart"], ["mgadar", "Kartu darurat", "firstaid"], ["medinter", "Interaksi obat", "interaction"], ["medtox", "Antidot", "flask"], ["mlatihan", "Kuis & latihan", "checklist"]];
function quickTiles(hub: HubView, host: HTMLElement) {
	const g = host.createEl("nav", { cls: "mp-qtiles", attr: { "aria-label": "Akses cepat modul" } });
	const clinical:[Page,string,string][] = [["mpasien","Pasien","users"],["medresep","Resep","clipboard"],["mdosis","Dosis","calculator"],["medlab","Laboratorium","flask"],["medtools","Kalkulator","chart"],["medtox","Antidot","firstaid"],["medobat","Obat","capsule"],["medinter","Interaksi","interaction"],["medpf","Pemfis","stethoscope"],["medekg","EKG","activity"]];
	for (const [pg, label, icon] of quickOrder(hub,host,host.hasClass("m6-clinical")?clinical:QUICK)) {
		const meta = PAGES[pg]; if (!meta) continue;
		const b = g.createEl("button", { cls: "mp-qtile", attr: { type: "button", title: meta.desc } });
		const ic = icon ? chubby(icon, "mp-qtile-ic") : null; if (ic) b.appendChild(ic); else setIcon(b.createSpan("mp-qtile-ic"),meta.icon);
		b.setAttr("data-pg",pg);
		b.createSpan({ cls: "mp-qtile-t", text: label });
		const n = hub.badge(pg); if (n) b.createSpan({ cls: "mp-qtile-n", text: n });
		b.onclick = () => hub.navigate(pg);
	}
}

// ---------------------------------------------------------------- penyakit (sering ditemui / terakhir dipelajari)
const COMMON = [/^tuberkulosis/i, /diabetes mel/i, /^hipertensi/i, /dengue/i, /^pneumonia/i, /^asma/i, /^gastritis|dispepsia/i, /^isk|infeksi saluran kemih/i];
const sysName = (id: string) => SKDI_SYS.find((s) => s.id === id)?.name.replace(/^Sistem /, "") ?? id;
function snippet(id: string): string {
	const n = DEEP[id]?.nar?.[0] ?? "";
	const s = n.split(/(?<=[.;])\s/)[0] ?? "";
	return s.length > 92 ? s.slice(0, 90).replace(/\s+\S*$/, "") + "…" : s;
}
function diseaseCard(hub: HubView, host: HTMLElement) {
	const m = med(hub.plugin);
	const rec = (m.disRecent ?? []).map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is (typeof DISEASES)[number] => !!d);
	const mine = rec.length >= 1;
	const list: { d: (typeof DISEASES)[number]; pop: boolean }[] = rec.slice(0, 5).map((d) => ({ d, pop: false }));
	// sisa baris diisi penyakit yang sering ditemui (diberi label "Populer", bukan diaku sebagai riwayat)
	for (const re of COMMON) { if (list.length >= 5) break; const d = DISEASES.find((x) => re.test(x.name) && !list.some((y) => y.d.id === x.id)); if (d) list.push({ d, pop: true }); }
	for (const d of DISEASES) { if (list.length >= 5) break; if (!list.some((y) => y.d.id === d.id)) list.push({ d, pop: true }); }
	const b = card(host, { title: mine ? "Terakhir dipelajari" : "Penyakit sering ditemui", icon: "book", cls: "mp-dz-card", action: { label: "Lihat semua", on: () => hub.navigate("medpenyakit") } });
	const ul = b.createDiv({ cls: "mp-dlist", attr: { role: "list" } });
	for (const { d, pop } of list) {
		const r = ul.createEl("button", { cls: "mp-drow", attr: { role: "listitem", type: "button" } });
		const o = organ(d.sys, "mp-drow-ic"); if (o) r.appendChild(o); else setIcon(r.createSpan("mp-drow-ic"), "stethoscope");
		const t = r.createSpan("mp-drow-t"); const nn = t.createSpan({ cls: "mp-drow-n", text: d.name });
		if (pop && mine) nn.createSpan({ cls: "mp-drow-tag", text: "Populer" });
		t.createSpan({ cls: "mp-drow-s", text: snippet(d.id) || sysName(d.sys) });
		setIcon(r.createSpan({ cls: "mp-drow-go", attr: { "aria-hidden": "true" } }), "chevron-right");
		r.onclick = () => openDisease(hub, d.id);
	}
	const deco = b.createDiv({ cls: "mp-dz-deco", attr: { "aria-hidden": "true" } });
	deco.appendChild(art("lungs"));
	deco.createSpan({ cls: "mp-dz-tag", text: "Terus belajar!" });
}

// ---------------------------------------------------------------- insight belajar
function insightCard(hub: HubView, host: HTMLElement) {
	const n = INS;
	const b = card(host, {
		title: "Insight belajar", icon: "chart", cls: "mp-ins-card",
		right: (r) => {
			const seg = r.createDiv({ cls: "mp-ins-seg", attr: { role: "radiogroup", "aria-label": "Rentang waktu" } });
			for (const [v, l] of [[7, "7H"], [30, "30H"], [365, "1T"]] as [7 | 30 | 365, string][]) {
				const x = seg.createEl("button", { cls: v === n ? "is-on" : "", text: l, attr: { role: "radio", "aria-checked": String(v === n), title: v === 365 ? "1 tahun" : `${v} hari`, type: "button" } });
				x.onclick = () => { INS = v; hub.renderPage(); };
			}
		},
	});
	const N = DISEASES.length, L = learnedCount(hub);
	const days = arenaDays(hub, n * 2);
	const cur = days.slice(n), prev = days.slice(0, n);
	const xp = cur.reduce((a, d) => a + d.xp, 0), xpPrev = prev.reduce((a, d) => a + d.xp, 0);
	const pm = pomo(hub.plugin);
	const mins = Math.round(focusMinBetween(pm, startOfDay() - (n - 1) * DAY, Date.now()));
	const top = b.createDiv("mp-ins-top");
	const ringBox = top.createDiv("mp-ins-ring");
	dsRing(ringBox, L / N, `${Math.round((L / N) * 100)}%`, "", { size: 118, width: 12 });
	ringBox.createDiv({ cls: "mp-ins-rl", text: "Progres materi" });
	const st = top.createDiv("mp-ins-stats");
	const stat = (icon: string, v: string, l: string, count?: number, suffix = "") => { const x = st.createDiv("mp-ins-stat"); const ic = chubby(icon, "mp-ins-sic"); if (ic) x.appendChild(ic); const t = x.createDiv(); const vv = t.createDiv({ cls: "mp-ins-v", text: v }); if (count !== undefined) { vv.dataset.count = String(count); vv.dataset.suffix = suffix; } t.createDiv({ cls: "mp-ins-l", text: l }); };
	stat("book", `${L}`, `dari ${N} penyakit dipelajari`, L);
	stat("tomato", mins >= 60 ? `${Math.floor(mins / 60)} j ${mins % 60} m` : `${mins} mnt`, "waktu fokus", mins < 60 ? mins : undefined, " mnt");
	stat("star", `${xp} XP`, `latihan · level ${levelOf(arenaToday(hub).total).n}`, xp, " XP");
	// grafik garis XP
	const pts: number[] = n === 365 ? Array.from({ length: 12 }, (_, i) => cur.slice(Math.floor((i * 365) / 12), Math.floor(((i + 1) * 365) / 12)).reduce((a, d) => a + d.xp, 0)) : cur.map((d) => d.xp);
	const chart = b.createDiv({ cls: "mp-ins-chart", attr: { role: "img", "aria-label": `XP latihan ${n === 365 ? "per bulan" : "per hari"}: ${pts.join(", ")}` } });
	const W = 300, H = 64, mx = Math.max(1, ...pts);
	const ns = "http://www.w3.org/2000/svg";
	const sv = document.createElementNS(ns, "svg"); sv.setAttribute("viewBox", `0 0 ${W} ${H}`); sv.setAttribute("preserveAspectRatio", "none");
	const xy = pts.map((v, i) => [pts.length === 1 ? W / 2 : (i / (pts.length - 1)) * (W - 12) + 6, H - 8 - (v / mx) * (H - 18)] as [number, number]);
	let d = ""; xy.forEach(([x, y], i) => { if (!i) d = `M${x} ${y}`; else { const [px, py] = xy[i - 1]; const cx = (px + x) / 2; d += ` C${cx} ${py} ${cx} ${y} ${x} ${y}`; } });
	const area = document.createElementNS(ns, "path"); area.setAttribute("d", `${d} L${xy[xy.length - 1][0]} ${H} L${xy[0][0]} ${H} Z`); area.setAttribute("class", "mp-ins-area"); sv.appendChild(area);
	const line = document.createElementNS(ns, "path"); line.setAttribute("d", d); line.setAttribute("class", "mp-ins-line"); sv.appendChild(line);
	xy.forEach(([x, y], i) => { if (pts.length <= 12 || i === xy.length - 1) { const c = document.createElementNS(ns, "circle"); c.setAttribute("cx", String(x)); c.setAttribute("cy", String(y)); c.setAttribute("r", "3.2"); c.setAttribute("class", "mp-ins-dot"); sv.appendChild(c); } });
	chart.appendChild(sv);
	if (xpPrev > 0 || xp > 0) {
		const pct = xpPrev > 0 ? Math.round(((xp - xpPrev) / xpPrev) * 100) : 100;
		chart.createSpan({ cls: "mp-ins-trend" + (pct < 0 ? " is-down" : ""), text: xpPrev > 0 ? `${pct >= 0 ? "+" : ""}${pct}%` : "Baru!" , attr: { title: "Dibanding periode sebelumnya" } });
	}
}

// ---------------------------------------------------------------- daftar belajar hari ini (otomatis dari data)
interface Step { t: string; s: string; done: boolean; go: () => void }
function pearlPick(): string | null {
	const ids = Object.keys(DEEP).filter((id) => (DEEP[id].pearl?.length ?? 0) > 0 && DISEASES.some((d) => d.id === id));
	return ids.length ? ids[Math.floor(startOfDay() / DAY) % ids.length] : null;
}
function studyPlan(hub: HubView): Step[] {
	const p = hub.plugin; const D = p.data as { dashPearl?: string };
	const due = (["penyakit", "obat", "pf", "prosedur"] as const).reduce((a, d) => a + dueCount(hub, d), 0);
	const td = arenaToday(hub); const pm = pomo(p);
	const pid = pearlPick(); const pd = pid ? DISEASES.find((d) => d.id === pid) : undefined;
	const out: Step[] = [
		{ t: due ? `Ulang ${due} kartu yang jatuh tempo` : "Kartu ulang sudah beres", s: "Pengulangan berjarak — ±5 menit", done: due === 0, go: () => hub.navigate("mlatihan") },
		{ t: `Capai target ${td.goal} XP latihan`, s: `${td.xp}/${td.goal} XP hari ini`, done: td.xp >= td.goal, go: () => hub.navigate("mlatihan") },
		{ t: "Selesaikan 1 sesi Pomodoro", s: `${todayCount(pm)}/${pm.daily} sesi hari ini`, done: todayCount(pm) >= 1, go: () => { if (!pm.run) startPhase(p, "focus", 0); else hub.navigate("mpomodoro"); } },
	];
	if (pd) out.push({ t: `Baca mutiara klinis: ${pd.name}`, s: "Tips harian dari materi lengkap", done: D.dashPearl === isoToday(), go: () => { D.dashPearl = isoToday(); p.requestSave(); openDisease(hub, pd.id); } });
	return out;
}
function planCard(hub: HubView, host: HTMLElement) {
	const plan = studyPlan(hub);
	const done = plan.filter((x) => x.done).length;
	const b = card(host, { title: "Agenda belajar", icon: "calendar", cls: "mp-plan-card", right: (r) => r.createSpan({ cls: "mp-plan-n", text: `${done}/${plan.length}` }) });
	const ul = b.createDiv({ cls: "mp-plan", attr: { role: "list" } });
	for (const it of plan) {
		const r = ul.createEl("button", { cls: "mp-plan-it" + (it.done ? " is-done" : ""), attr: { role: "listitem", type: "button", "aria-label": `${it.t}${it.done ? " (selesai)" : ""}` } });
		const ck = r.createSpan({ cls: "mp-plan-ck", attr: { "aria-hidden": "true" } }); if (it.done) setIcon(ck, "check");
		const t = r.createSpan("mp-plan-t"); t.createSpan({ cls: "mp-plan-tt", text: it.t }); t.createSpan({ cls: "mp-plan-ts", text: it.s });
		r.onclick = it.go;
	}
	const next = plan.find((x) => !x.done);
	const go = b.createEl("button", { cls: "mp-plan-go", attr: { type: "button" } });
	setIcon(go.createSpan({ attr: { "aria-hidden": "true" } }), next ? "rocket" : "party-popper");
	go.createSpan({ text: next ? "Lanjut belajar" : "Semua selesai — jelajahi materi" });
	go.onclick = next ? next.go : () => hub.navigate("medpenyakit");
}

// ---------------------------------------------------------------- obat
const COMMON_DRUGS = [/^parasetamol|^paracetamol/i, /^amoksisilin\b|^amoxicillin\b/i, /^omeprazol/i, /^metformin/i, /^amlodipin/i, /^setirizin|^cetirizin/i, /^ibuprofen/i];
function drugCard(hub: HubView, host: HTMLElement) {
	const m = med(hub.plugin); const all = allDrugs(hub.plugin);
	const mine = [...m.fav, ...m.recent.filter((x) => !m.fav.includes(x))].map((id) => all.find((d) => d.id === id)).filter((d): d is (typeof all)[number] => !!d);
	let list = mine.slice(0, 5);
	const personal = list.length >= 3;
	if (!personal) { list = []; for (const re of COMMON_DRUGS) { const d = all.find((x) => re.test(x.name)); if (d && !list.includes(d)) list.push(d); if (list.length >= 5) break; } }
	const b = card(host, { title: personal ? "Obat favorit & terakhir" : "Obat sering dipakai", icon: "capsule", cls: "mp-drug-card", action: { label: "Lihat semua", on: () => hub.navigate("medobat") } });
	const g = b.createDiv("mp-dtiles");
	for (const d of list) {
		const pr = d.preps[0];
		const t = g.createEl("button", { cls: "mp-dtile", attr: { type: "button", title: `${d.name} — ${d.cls}` } });
		t.appendChild(drugForm(`${pr?.label ?? ""} ${pr?.form ?? ""}`, "mp-dtile-ic"));
		t.createSpan({ cls: "mp-dtile-n", text: d.name });
		const mg = pr?.label?.match(/\d[\d.,]*\s?(mg|g|mcg|µg|IU|mL|%)(\/\d*\s?mL)?/i)?.[0];
		t.createSpan({ cls: "mp-dtile-s", text: mg ?? d.cls.split(/[,(]/)[0] });
		t.onclick = () => openDrug(hub, d.id);
	}
}

// ---------------------------------------------------------------- kalkulator cepat
function calcCard(hub: HubView, host: HTMLElement) {
	const b = card(host, { title: "Kalkulator cepat", icon: "calculator", cls: "mp-calc-card", action: { label: "Semua", on: () => hub.navigate("medtools") } });
	const g = b.createDiv("mp-ctiles");
	const tile = (label: string, ic: () => HTMLElement | null, go: () => void, title: string) => { const t = g.createEl("button", { cls: "mp-ctile", attr: { type: "button", title } }); const i = ic(); if (i) { i.addClass("mp-ctile-ic"); t.appendChild(i); } t.createSpan({ cls: "mp-ctile-t", text: label }); t.onclick = go; };
	tile("IMT & BSA", () => chubby("user"), () => { setKalkTab(hub, "alat"); hub.navigate("medtools"); }, "Antropometri: IMT, BSA, BB ideal");
	tile("Dosis anak", () => chubby("calculator"), () => hub.navigate("mdosis"), "Dosis per BB → mL sirup/tablet/puyer");
	tile("eGFR & CrCl", () => organ("ginjal"), () => { setKalkTab(hub, "alat"); hub.navigate("medtools"); }, "Fungsi ginjal: Cockcroft-Gault, CKD-EPI, Schwartz");
	tile("Skor klinis", () => chubby("chart"), () => { setKalkTab(hub, "skor"); hub.navigate("medtools"); }, "GRACE, TIMI, CHA₂DS₂-VASc, qSOFA, NIHSS, dll.");
	tile("Cairan & infus", () => chubby("syringe"), () => { setKalkTab(hub, "cairan"); hub.navigate("medtools"); }, "Rumatan, dehidrasi, syok, Parkland, tetesan");
	tile("GCS", () => organ("saraf"), () => { setKalkTab(hub, "alat"); hub.navigate("medtools"); }, "Glasgow Coma Scale");
}

// ---------------------------------------------------------------- tips harian (mutiara klinis)
function tipCard(hub: HubView, host: HTMLElement) {
	const id = pearlPick(); if (!id) return;
	const d = DISEASES.find((x) => x.id === id)!; const pearl = DEEP[id].pearl![0];
	const b = card(host, { title: "Tips hari ini", icon: "star", cls: "mp-tip-card" });
	const t = b.createDiv("mp-tip-t");
	t.createDiv({ cls: "mp-tip-d", text: d.name });
	t.createEl("p", { cls: "mp-tip-p", text: pearl });
	const go = t.createEl("button", { cls: "mp-tip-go", attr: { type: "button" } });
	go.createSpan({ text: "Pelajari selengkapnya" }); setIcon(go.createSpan({ attr: { "aria-hidden": "true" } }), "arrow-right");
	go.onclick = () => { (hub.plugin.data as { dashPearl?: string }).dashPearl = isoToday(); hub.plugin.requestSave(); openDisease(hub, d.id); };
	b.appendChild(art("brain", "mp-tip-art"));
}

// ---------------------------------------------------------------- hari ini: agenda, pasien aktif, konteks pasien
function todayRow(hub: HubView, host: HTMLElement) {
	const row = host.createDiv("mp-dash-today");
	safe(() => { const box = row.createDiv("mp-dash-tw"); todayWidget(hub, box); if (!box.childElementCount) box.remove(); });
	safe(() => { const box = row.createDiv("mp-dash-act"); activeCard(hub, box); if (!box.childElementCount) box.remove(); });
	safe(() => patientsMini(hub, row));
	if (!row.childElementCount) row.remove();
}
function patientsMini(hub: HubView, host: HTMLElement) {
	const c = cppt(hub); const act = c.patients.filter((x) => !x.done);
	if (!act.length && profileOf(hub)?.id === "koas") return;
	const last = (pid: string) => c.notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t)[0];
	act.sort((a, b) => (last(b.id)?.t ?? b.created) - (last(a.id)?.t ?? a.created));
	const b = card(host, { title: "Pasien aktif", icon: "user", cls: "mp-pts-card", action: { label: act.length ? "Buka CPPT" : "Tambah pasien", on: () => hub.navigate("medcppt") } });
	if (!act.length) { b.createDiv({ cls: "mp-dash-muted", text: "Catat perkembangan pasien (SOAP), visite per bed, dan serah terima SBAR — semuanya tersimpan di vault Anda." }); return; }
	for (const x of act.slice(0, 4)) {
		const ln = last(x.id);
		const r = b.createEl("button", { cls: "mp-drow is-pt", attr: { type: "button" } });
		r.createSpan({ cls: "mp-drow-av", text: (x.name.trim()[0] ?? "?").toUpperCase() });
		const t = r.createSpan("mp-drow-t"); t.createSpan({ cls: "mp-drow-n", text: x.name });
		t.createSpan({ cls: "mp-drow-s", text: [x.room, ln ? ln.dx.map((dd) => dd.name).join("; ") || `catatan ${new Date(ln.t).toLocaleDateString("id-ID")}` : "belum ada catatan"].filter(Boolean).join(" · ") });
		setIcon(r.createSpan({ cls: "mp-drow-go", attr: { "aria-hidden": "true" } }), "chevron-right");
		r.onclick = () => cpptOpenPatient(hub, x.id);
	}
}

function importBanner(hub: HubView, host: HTMLElement) {
	const p = hub.plugin; if (p.data.importAsked) return;
	const bn = host.createDiv("mp-cp-banner mp-mh-import is-hidden");
	void p.flashcardHasMed().then((has) => {
		if (!has) { bn.remove(); return; }
		bn.removeClass("is-hidden");
		bn.createDiv({ cls: "mp-grow", text: "Ditemukan data Medis lama di Flashcard Hafalan (pasien CPPT, favorit, catatan). Impor ke MedPro?" });
		const a = bn.createDiv("mp-dz-links");
		dsBtn(a, "Impor sekarang", { variant: "primary", size: "sm", on: () => p.importFromFlashcard(true) });
		dsBtn(a, "Nanti", { variant: "ghost", size: "sm", on: () => { p.data.importAsked = true; p.requestSave(); bn.remove(); } });
	});
}
