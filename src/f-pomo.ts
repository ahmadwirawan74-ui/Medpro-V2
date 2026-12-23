/**
 * MedPro 3.1 — Halaman Fokus Pomodoro: timer cincin / dot-matrix, preset 25/5–50/10–90/20–bebas, topik belajar
 * (penyakit SKDI, sistem, stase, anatomi), tugas terhubung, suara & musik latar, kuis kilat setelah fokus,
 * kartu ulang & saran istirahat sehat saat istirahat, mode jaga malam, layar penuh, target & statistik.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { addMin, byTopic, dueCards, focusSessions, grade, isRunning, mmss, pause, PHASE, Phase, pomo, PomoState, PRESETS, remaining, resume, skip, startPhase, stop, todayCount, weekCount, onPomo, Topic, minutesByDay } from "./pomo";
import { MUSIC, MusicKind, play, playMusic, stopMusic, configureSound } from "./sound";
import { DISEASES, diseaseById } from "./med-dis";
import { SKDI_SYS } from "./med-skdi";
import { buildQuiz, toggleLearned } from "./dz-learn";
import { openDisease } from "./medis3";
import { jaga } from "./med-jaga";
import { agenda, isoD } from "./agenda";
import { caseOfDay, currentStase, examSuggestion } from "./study";
import { dotScreen } from "./f-dot";
import { nrm } from "./med-ui";

const UI = { tab: "timer", q: "", full: false, quizI: 0, quizScore: 0, quizPick: -1, quizSeed: 1, flashShow: false, health: 0 };
let unsub: (() => void) | null = null;

export function topicOfDisease(id: string): Topic | undefined { const d = diseaseById(id); return d ? { kind: "penyakit", id: d.id, label: d.name } : undefined; }

export function renderPomo(hub: HubView, el: HTMLElement) {
	const p = hub.plugin; const s = pomo(p);
	el.addClass("mp-pm-page");
	unsub?.(); unsub = null;

	// ---------- panggung timer
	const stage = el.createDiv("mp-pm-stage" + (UI.full ? " is-full" : ""));
	const top = stage.createDiv("mp-pm-top");
	const ph = top.createDiv("mp-pm-phase");
	const fsb = top.createEl("button", { cls: "mp-pm-ib", attr: { "aria-label": "Layar penuh", title: UI.full ? "Keluar layar penuh" : "Layar penuh (minim distraksi)" } }); setIcon(fsb, UI.full ? "minimize-2" : "maximize-2");
	fsb.onclick = () => { UI.full = !UI.full; hub.renderPage(); };
	const sty = top.createEl("button", { cls: "mp-pm-ib", attr: { "aria-label": "Ganti tampilan timer", title: s.style === "ring" ? "Tampilan LED dot-matrix" : "Tampilan cincin" } }); setIcon(sty, s.style === "ring" ? "grid-3x3" : "circle");
	sty.onclick = () => { s.style = s.style === "ring" ? "dot" : "ring"; p.requestSave(); hub.renderPage(); };

	const face = stage.createDiv("mp-pm-face");
	const R = 118, C = 2 * Math.PI * R;
	let ringFg: SVGCircleElement | null = null, timeEl: HTMLElement | null = null, dot: ReturnType<typeof dotScreen> | null = null;
	if (s.style === "ring") {
		const ns = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 280 280"); svg.classList.add("mp-pm-ring");
		const bg = document.createElementNS(ns, "circle"); bg.setAttribute("cx", "140"); bg.setAttribute("cy", "140"); bg.setAttribute("r", String(R)); bg.setAttribute("class", "mp-pm-rbg");
		ringFg = document.createElementNS(ns, "circle"); ringFg.setAttribute("cx", "140"); ringFg.setAttribute("cy", "140"); ringFg.setAttribute("r", String(R)); ringFg.setAttribute("class", "mp-pm-rfg");
		ringFg.setAttribute("stroke-dasharray", String(C)); ringFg.setAttribute("transform", "rotate(-90 140 140)");
		svg.append(bg, ringFg); face.appendChild(svg);
		timeEl = face.createDiv("mp-pm-time");
	} else {
		dot = dotScreen(face.createDiv("mp-pm-dotwrap"), "mp-pm-dot", { dot: 9, on: "#fb7185", off: "#1f1f24", bg: "#0b0b0f" });
	}
	const sub = face.createDiv("mp-pm-sub");
	const cyc = stage.createDiv("mp-pm-cycles");
	const ctrls = stage.createDiv("mp-pm-ctrls");
	const meta = stage.createDiv("mp-pm-meta");

	const drawCtrls = () => {
		ctrls.empty();
		const r = s.run;
		const big = (icon: string, label: string, on: () => void, cls = "") => { const b = ctrls.createEl("button", { cls: "mp-pm-btn " + cls, attr: { "aria-label": label } }); setIcon(b.createSpan(), icon); b.createSpan({ cls: "mp-pm-btnl", text: label }); b.onclick = on; return b; };
		if (!r) { big("play", "Mulai fokus", () => startPhase(p, "focus", 0), "is-main"); return; }
		if (r.waiting) { big("play", `Mulai ${PHASE[r.phase].label.toLowerCase()}`, () => resume(p), "is-main"); big("skip-forward", "Lewati", () => { startPhase(p, r.phase === "focus" ? "short" : "focus", r.cycle); }); big("square", "Selesai", () => stop(p)); return; }
		if (r.left !== undefined) big("play", "Lanjut", () => resume(p), "is-main"); else big("pause", "Jeda", () => pause(p), "is-main");
		big("plus", "+5 menit", () => addMin(p, 5));
		big("skip-forward", "Lewati", () => skip(p));
		big("square", "Stop", () => stop(p));
		if (s.night && r.phase === "focus" && r.left === undefined) big("siren", "Ada pasien", () => { pause(p, true); new Notice("🚑 Sesi dijeda — lanjutkan setelah pasien tertangani. Menit fokus tetap terhitung."); }, "is-night");
	};
	const update = () => {
		const r = s.run;
		const phase: Phase = r?.phase ?? "focus";
		const total = r?.total ?? s.focus * 60e3;
		const left = !r ? total : r.waiting ? total : remaining(r);
		const frac = Math.max(0, Math.min(1, 1 - left / total));
		stage.style.setProperty("--pc", PHASE[phase].color);
		ph.setText(!r ? "Siap fokus" : r.waiting ? `${PHASE[phase].icon} Berikutnya: ${PHASE[phase].label}` : `${PHASE[phase].icon} ${PHASE[phase].label}${r.left !== undefined ? " · dijeda" : ""}`);
		if (ringFg) ringFg.setAttribute("stroke-dashoffset", String(C * (1 - frac)));
		if (timeEl) timeEl.setText(mmss(left));
		if (dot) dot.set(mmss(left));
		sub.setText(r?.topic ? r.topic.label : s.topic ? s.topic.label : "Pilih topik di bawah (opsional)");
		cyc.empty(); const n = Math.max(1, s.every); const done = (r?.cycle ?? 0) % n;
		for (let i = 0; i < n; i++) cyc.createSpan({ cls: "mp-pm-cd" + (i < done ? " is-on" : "") });
		meta.setText(`Hari ini ${todayCount(s)}/${s.daily} 🍅 · minggu ini ${weekCount(s)}/${s.weekly}`);
		stage.toggleClass("is-run", isRunning(s));
	};
	let lastState = "";
	const sig = () => `${s.run?.phase}|${s.run?.left === undefined}|${!!s.run}|${s.run?.waiting}|${s.night}`;
	unsub = onPomo(() => { if (!el.isConnected) { unsub?.(); unsub = null; return; } update(); const g = sig(); if (g !== lastState) { lastState = g; drawCtrls(); drawBreak(); } });
	lastState = sig(); drawCtrls(); update();
	if (UI.full) { const x = stage.createEl("button", { cls: "mp-pm-exitfull", text: "Esc · keluar layar penuh" }); x.onclick = () => { UI.full = false; hub.renderPage(); }; el.ownerDocument.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { UI.full = false; el.ownerDocument.removeEventListener("keydown", esc); if (el.isConnected) hub.renderPage(); } }); }

	// ---------- area istirahat / kuis
	const brk = el.createDiv("mp-pm-break");
	function drawBreak() {
		brk.empty();
		const r = s.run;
		if (s.pendingQuiz && s.quiz) quizCard(hub, brk, s, () => drawBreak());
		if (r && (r.phase !== "focus") && !r.waiting) {
			if (s.health) healthCard(brk);
			if (s.flash) flashCard(hub, brk, s, () => drawBreak());
		}
	}
	drawBreak();
	if (UI.full) return;

	// ---------- tab pengaturan
	const tabs = el.createDiv("mp-pm-tabs");
	for (const [id, l] of [["timer", "🎯 Topik & tugas"], ["suara", "🎧 Suara"], ["atur", "⚙️ Siklus & opsi"], ["stat", "📊 Statistik"]]) {
		const b = tabs.createEl("button", { cls: "mp-pm-tab" + (UI.tab === id ? " is-on" : ""), text: l }); b.onclick = () => { UI.tab = id; hub.renderPage(); };
	}
	const body = el.createDiv("mp-pm-body");
	if (UI.tab === "timer") topicPanel(hub, body, s);
	else if (UI.tab === "suara") soundPanel(hub, body, s);
	else if (UI.tab === "atur") optPanel(hub, body, s);
	else statPanel(hub, body, s);
}

// ---------------------------------------------------------------- topik & tugas
function topicPanel(hub: HubView, el: HTMLElement, s: PomoState) {
	const p = hub.plugin;
	const cur = el.createDiv("mp-pm-cur");
	cur.createSpan({ cls: "mp-small mp-muted", text: "Topik sesi:" });
	if (s.topic) { const c = cur.createSpan({ cls: "mp-pm-chip is-on", text: `${s.topic.label} ✕` }); c.onclick = () => { s.topic = undefined; p.requestSave(); hub.renderPage(); }; }
	else cur.createSpan({ cls: "mp-small", text: "belum dipilih" });
	const set = (t: Topic) => { s.topic = t; if (s.run && s.run.phase === "focus") s.run.topic = t; p.requestSave(); play("click"); hub.renderPage(); };
	// saran
	const sg = el.createDiv("mp-pm-sugg");
	const ex = examSuggestion(hub);
	if (ex?.d) { const b = sg.createEl("button", { cls: "mp-pm-sg" }); b.createDiv({ cls: "mp-pm-sgk", text: `📝 ${ex.exam} · ${ex.days} hari lagi` }); b.createDiv({ cls: "mp-strong", text: ex.d.name }); b.createDiv({ cls: "mp-small mp-muted", text: `Target ±${ex.perDay} penyakit/hari agar tuntas` }); b.onclick = () => set({ kind: "penyakit", id: ex.d!.id, label: ex.d!.name }); }
	const st = currentStase(hub);
	const cd = caseOfDay(hub, st?.name);
	{ const b = sg.createEl("button", { cls: "mp-pm-sg" }); b.createDiv({ cls: "mp-pm-sgk", text: `🩺 Kasus hari ini${st ? ` · stase ${st.name}` : ""}` }); b.createDiv({ cls: "mp-strong", text: cd.name }); b.createDiv({ cls: "mp-small mp-muted", text: `SKDI ${cd.lvl}` }); b.onclick = () => set({ kind: "penyakit", id: cd.id, label: cd.name }); }
	if (st) { const b = sg.createEl("button", { cls: "mp-pm-sg" }); b.createDiv({ cls: "mp-pm-sgk", text: "🎓 Stase berjalan" }); b.createDiv({ cls: "mp-strong", text: `Stase ${st.name}` }); b.onclick = () => set({ kind: "stase", id: st.name, label: `Stase ${st.name}` }); }
	// cari penyakit
	const box = el.createDiv("mp-md-search mp-mx-search");
	setIcon(box.createSpan("mp-md-search-ic"), "search");
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari penyakit SKDI untuk dipelajari…" } }); inp.value = UI.q;
	const res = el.createDiv("mp-pm-res");
	const draw = () => { res.empty(); const q = nrm(UI.q); if (q.length < 2) return; for (const d of DISEASES.filter((x) => nrm(x.name + " " + (x.en ?? "")).includes(q)).slice(0, 8)) { const b = res.createEl("button", { cls: "mp-pm-chip", text: `${d.name} · ${d.lvl}` }); b.onclick = () => { UI.q = ""; set({ kind: "penyakit", id: d.id, label: d.name }); }; } };
	inp.oninput = () => { UI.q = inp.value; draw(); }; draw();
	const sy = el.createDiv("mp-pm-chips");
	for (const x of SKDI_SYS) { const b = sy.createEl("button", { cls: "mp-pm-chip", text: `${x.icon} ${x.name.replace(/^Sistem /, "")}` }); b.onclick = () => set({ kind: "sistem", id: x.id, label: x.name }); }
	const other = el.createDiv("mp-pm-chips");
	for (const [k, l] of [["anatomi", "🫀 Anatomi 3D"], ["bebas", "📖 Referat / jurnal"], ["bebas", "📝 Laporan kasus"], ["bebas", "📚 Bacaan bebas"]] as [Topic["kind"], string][]) { const b = other.createEl("button", { cls: "mp-pm-chip", text: l }); b.onclick = () => set({ kind: k, id: l, label: l.replace(/^\S+\s/, "") }); }
	// tugas terhubung
	const tk = el.createDiv("mp-pm-task");
	tk.createDiv({ cls: "mp-pm-h", text: "🔗 Tugas/kebiasaan untuk sesi ini (dicentang otomatis saat sesi selesai)" });
	const sel = tk.createEl("select", { cls: "dropdown" });
	sel.createEl("option", { value: "", text: "— tanpa tugas —" });
	const tasks = jaga(p).tasks.filter((t) => !t.done);
	for (const t of tasks) sel.createEl("option", { value: "t:" + t.id, text: `✅ ${t.text}` });
	for (const h of agenda(p).habits) sel.createEl("option", { value: "h:" + h.id, text: `🔁 ${h.icon} ${h.name}` });
	sel.value = s.task ?? ""; sel.onchange = () => { s.task = sel.value || undefined; if (s.run) s.run.task = s.task; p.requestSave(); };
	if (s.topic?.kind === "penyakit") { const r = el.createDiv("mp-pm-row"); const b = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Buka materi penyakit" }); b.onclick = () => openDisease(hub, s.topic!.id); }
}

// ---------------------------------------------------------------- suara
function soundPanel(hub: HubView, el: HTMLElement, s: PomoState) {
	const p = hub.plugin;
	const tg = (label: string, sub: string, val: boolean, on: (v: boolean) => void) => { const r = el.createEl("label", { cls: "mp-pm-tg" }); const c = r.createEl("input", { type: "checkbox", attr: { "data-nosave": "1" } }); c.checked = val; c.onchange = () => { on(c.checked); p.requestSave(); }; const t = r.createDiv(); t.createDiv({ cls: "mp-strong", text: label }); t.createDiv({ cls: "mp-small mp-muted", text: sub }); };
	tg("Bel mulai & selesai", "Bunyi lembut saat fase berganti", s.bell, (v) => (s.bell = v));
	tg("Detak jam", "Tik-tok pelan selama fokus (bisa membantu konsentrasi)", s.tick, (v) => (s.tick = v));
	el.createDiv({ cls: "mp-pm-h", text: "🎵 Suara latar saat fokus" });
	const g = el.createDiv("mp-pm-music");
	for (const m of [{ id: "off" as MusicKind, label: "Hening", icon: "🔇", desc: "Tanpa suara latar" }, ...MUSIC]) {
		const b = g.createEl("button", { cls: "mp-pm-mus" + (s.music === m.id ? " is-on" : "") }); b.createDiv({ cls: "mp-pm-musi", text: m.icon }); b.createDiv({ cls: "mp-strong", text: m.label }); b.createDiv({ cls: "mp-small mp-muted", text: m.desc });
		b.onclick = () => { s.music = m.id; p.requestSave(); if (s.run && s.run.phase === "focus" && isRunning(s)) { configureSound({ enabled: p.data.settings.sound, sfxVol: s.sfxVol, musicVol: s.musicVol }); if (m.id === "off") stopMusic(); else playMusic(m.id); } hub.renderPage(); };
	}
	const vol = (label: string, v: number, on: (x: number) => void) => { const r = el.createDiv("mp-pm-vol"); r.createSpan({ text: label }); const i = r.createEl("input", { type: "range", attr: { min: "0", max: "1", step: "0.05", "data-nosave": "1" } }); i.value = String(v); i.oninput = () => { on(Number(i.value)); configureSound({ enabled: p.data.settings.sound, sfxVol: s.sfxVol, musicVol: s.musicVol }); }; i.onchange = () => p.requestSave(); };
	vol("🎵 Volume musik", s.musicVol, (x) => (s.musicVol = x));
	vol("🔔 Volume efek", s.sfxVol, (x) => (s.sfxVol = x));
	const t = el.createDiv("mp-pm-row"); const b = t.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Coba bunyi bel" }); b.onclick = () => { configureSound({ enabled: true, sfxVol: s.sfxVol, musicVol: s.musicVol }); play("victory"); };
	if (!p.data.settings.sound) el.createDiv({ cls: "mp-pm-warn", text: "🔇 Suara MedPro dimatikan di Pengaturan — nyalakan agar bel & musik terdengar." });
}

// ---------------------------------------------------------------- siklus & opsi
function optPanel(hub: HubView, el: HTMLElement, s: PomoState) {
	const p = hub.plugin;
	const g = el.createDiv("mp-pm-presets");
	for (const [id, f, sh, lg, d] of PRESETS) {
		const b = g.createEl("button", { cls: "mp-pm-pre" + (s.preset === id ? " is-on" : "") }); b.createDiv({ cls: "mp-pm-pren", text: id }); b.createDiv({ cls: "mp-small mp-muted", text: `${d} · istirahat panjang ${lg} mnt` });
		b.onclick = () => { Object.assign(s, { preset: id, focus: f, short: sh, long: lg }); p.requestSave(); hub.renderPage(); };
	}
	{ const b = g.createEl("button", { cls: "mp-pm-pre" + (s.preset === "bebas" ? " is-on" : "") }); b.createDiv({ cls: "mp-pm-pren", text: "Bebas" }); b.createDiv({ cls: "mp-small mp-muted", text: "Atur sendiri" }); b.onclick = () => { s.preset = "bebas"; p.requestSave(); hub.renderPage(); }; }
	const nums = el.createDiv("mp-pm-nums");
	const num = (label: string, v: number, on: (x: number) => void, min = 1, max = 180) => { const w = nums.createDiv("mp-pm-num"); w.createEl("label", { text: label }); const i = w.createEl("input", { type: "number", cls: "mp-md-in", attr: { min: String(min), max: String(max) } }); i.value = String(v); i.onchange = () => { const x = Math.round(Number(i.value)); if (x >= min && x <= max) { on(x); s.preset = "bebas"; p.requestSave(); } }; };
	num("Fokus (menit)", s.focus, (x) => (s.focus = x)); num("Istirahat (menit)", s.short, (x) => (s.short = x)); num("Istirahat panjang", s.long, (x) => (s.long = x)); num("Istirahat panjang tiap", s.every, (x) => (s.every = x), 2, 8);
	num("Target harian (🍅)", s.daily, (x) => (s.daily = x), 1, 30); num("Target mingguan (🍅)", s.weekly, (x) => (s.weekly = x), 1, 200);
	const tg = (label: string, sub: string, val: boolean, on: (v: boolean) => void) => { const r = el.createEl("label", { cls: "mp-pm-tg" }); const c = r.createEl("input", { type: "checkbox", attr: { "data-nosave": "1" } }); c.checked = val; c.onchange = () => { on(c.checked); p.requestSave(); hub.renderPage(); }; const t = r.createDiv(); t.createDiv({ cls: "mp-strong", text: label }); t.createDiv({ cls: "mp-small mp-muted", text: sub }); };
	tg("Lanjut otomatis", "Istirahat & fokus berikutnya dimulai sendiri", s.auto, (v) => (s.auto = v));
	tg("Kuis kilat setelah fokus", "3–5 soal tentang topik tadi (active recall)", s.quiz, (v) => (s.quiz = v));
	tg("Kartu ulang saat istirahat", "Ulangi kartu penyakit yang jatuh tempo (sistem Leitner)", s.flash, (v) => (s.flash = v));
	tg("Saran istirahat sehat", "Peregangan, aturan mata 20-20-20, minum air, napas 4-7-8", s.health, (v) => (s.health = v));
	tg("Mode jaga malam", "Tombol “Ada pasien” untuk menjeda tanpa merusak statistik", s.night, (v) => (s.night = v));
	tg("Mini-timer melayang", "Timer kecil di pojok semua halaman MedPro", s.mini, (v) => (s.mini = v));
}

// ---------------------------------------------------------------- statistik
function statPanel(hub: HubView, el: HTMLElement, s: PomoState) {
	const ses = focusSessions(s);
	const wk = Date.now() - 7 * 864e5;
	const mins = ses.filter((x) => x.t >= wk).reduce((a, x) => a + x.min, 0);
	const g = el.createDiv("mp-pm-kpis");
	for (const [n, l] of [[todayCount(s), "🍅 hari ini"], [weekCount(s), "🍅 minggu ini"], [`${Math.round(mins / 6) / 10} j`, "fokus 7 hari"], [ses.length, "sesi total"]] as [number | string, string][]) { const b = g.createDiv("mp-pm-kpi"); b.createDiv({ cls: "mp-pm-kpin", text: String(n) }); b.createDiv({ cls: "mp-small mp-muted", text: l }); }
	// 14 hari
	const m = minutesByDay(s); const bars = el.createDiv("mp-pm-bars");
	const mx = Math.max(25, ...[...Array(14)].map((_, i) => m.get(isoD(Date.now() - i * 864e5)) ?? 0));
	for (let i = 13; i >= 0; i--) { const d = isoD(Date.now() - i * 864e5); const v = m.get(d) ?? 0; const c = bars.createDiv("mp-pm-bar"); c.createDiv({ cls: "mp-pm-barf" }).style.height = `${(v / mx) * 100}%`; c.createDiv({ cls: "mp-pm-barl", text: new Date(d).toLocaleDateString("id-ID", { weekday: "narrow" }) }); c.setAttr("title", `${d}: ${Math.round(v)} menit`); }
	el.createDiv({ cls: "mp-pm-h", text: "⏱️ Waktu per topik (30 hari)" });
	const tp = el.createDiv("mp-pm-topics");
	const rows = byTopic(s, Date.now() - 30 * 864e5); const tmx = Math.max(1, ...rows.map((x) => x[1]));
	if (!rows.length) tp.createDiv({ cls: "mp-small mp-muted", text: "Belum ada sesi. Mulai satu sesi fokus 🍅" });
	for (const [k, v] of rows.slice(0, 12)) { const r = tp.createDiv("mp-pm-trow"); r.createSpan({ cls: "mp-pm-tn", text: k }); const b = r.createDiv("mp-pm-tb"); b.createDiv().style.width = `${(v / tmx) * 100}%`; r.createSpan({ cls: "mp-pm-tv", text: `${Math.round(v)} mnt` }); }
	const intr = ses.filter((x) => x.t >= wk).reduce((a, x) => a + (x.interrupts ?? 0), 0);
	if (intr) el.createDiv({ cls: "mp-small mp-muted", text: `🚑 ${intr} kali dijeda karena pasien minggu ini — tetap luar biasa!` });
	const b = el.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Lihat peta aktivitas & rekap di Kalender" }); b.onclick = () => { agenda(hub.plugin).tab = "rekap"; hub.navigate("magenda"); };
}

// ---------------------------------------------------------------- kuis kilat
export function quizCard(hub: HubView, el: HTMLElement, s: PomoState, redraw: () => void) {
	const t = s.pendingQuiz!; const p = hub.plugin;
	let d = t.kind === "penyakit" ? diseaseById(t.id) : undefined;
	if (!d && t.kind === "sistem") { const xs = DISEASES.filter((x) => x.sys === t.id); d = xs[(UI.quizSeed + todayCount(s)) % Math.max(1, xs.length)]; }
	if (!d && t.kind === "stase") d = caseOfDay(hub, t.id, UI.quizSeed);
	const card = el.createDiv("mp-pm-quiz");
	const h = card.createDiv("mp-pm-qh"); h.createSpan({ text: "🧠 Kuis kilat" }); const x = h.createEl("button", { cls: "mp-pm-ib", attr: { "aria-label": "Tutup kuis" } }); setIcon(x, "x"); x.onclick = () => { s.pendingQuiz = null; p.requestSave(); redraw(); };
	if (!d) { card.createDiv({ cls: "mp-small mp-muted", text: "Topik ini belum punya bank soal — pilih topik penyakit atau sistem SKDI untuk kuis otomatis." }); return; }
	const qs = buildQuiz(d, UI.quizSeed).slice(0, 5);
	if (UI.quizI >= qs.length) {
		card.createDiv({ cls: "mp-pm-qres", text: `Skor ${UI.quizScore}/${qs.length} — ${d.name}` });
		const r = card.createDiv("mp-pm-row");
		const a = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Tandai sudah dipelajari" }); a.onclick = () => { toggleLearned(hub, d!.id, true); new Notice(`📗 ${d!.name} ditandai sudah dipelajari`); s.pendingQuiz = null; UI.quizI = 0; UI.quizScore = 0; UI.quizSeed++; p.requestSave(); redraw(); };
		const b = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "Selesai" }); b.onclick = () => { s.pendingQuiz = null; UI.quizI = 0; UI.quizScore = 0; UI.quizSeed++; p.requestSave(); redraw(); };
		const o = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-ghost", text: "Buka materi" }); o.onclick = () => openDisease(hub, d!.id);
		return;
	}
	const q = qs[UI.quizI];
	card.createDiv({ cls: "mp-small mp-muted", text: `${d.name} · soal ${UI.quizI + 1}/${qs.length} · ${q.kind}` });
	card.createDiv({ cls: "mp-pm-qq", text: q.q });
	if (q.sub) card.createDiv({ cls: "mp-dzq-sub", text: q.sub });
	const opts = card.createDiv("mp-pm-qopts");
	q.opts.forEach((o, i) => {
		const b = opts.createEl("button", { cls: "mp-pm-qo" + (UI.quizPick >= 0 ? (i === q.ans ? " is-ok" : i === UI.quizPick ? " is-bad" : "") : ""), text: o });
		b.disabled = UI.quizPick >= 0;
		b.onclick = () => { UI.quizPick = i; if (i === q.ans) { UI.quizScore++; play("correct"); } else play("wrong"); redraw(); };
	});
	if (UI.quizPick >= 0) { card.createDiv({ cls: "mp-pm-qwhy", text: q.why }); const n = card.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: UI.quizI + 1 < qs.length ? "Soal berikutnya" : "Lihat skor" }); n.onclick = () => { UI.quizI++; UI.quizPick = -1; redraw(); }; }
}

// ---------------------------------------------------------------- kartu ulang
function flashCard(hub: HubView, el: HTMLElement, s: PomoState, redraw: () => void) {
	const due = dueCards(s);
	const card = el.createDiv("mp-pm-flash");
	const h = card.createDiv("mp-pm-qh"); h.createSpan({ text: `🃏 Kartu ulang · ${due.length} jatuh tempo` });
	if (!due.length) { card.createDiv({ cls: "mp-small mp-muted", text: "Tidak ada kartu jatuh tempo. Penyakit yang Anda pelajari di sesi fokus otomatis menjadi kartu." }); return; }
	const d = diseaseById(due[0]); if (!d) { delete s.deck[due[0]]; redraw(); return; }
	card.createDiv({ cls: "mp-pm-fq", text: d.name });
	card.createDiv({ cls: "mp-small mp-muted", text: "Sebutkan: definisi singkat · 2 gejala khas · terapi lini pertama" });
	if (!UI.flashShow) { const b = card.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "Tampilkan jawaban" }); b.onclick = () => { UI.flashShow = true; redraw(); }; return; }
	const a = card.createDiv("mp-pm-fa");
	a.createDiv({ text: d.def.slice(0, 220) + (d.def.length > 220 ? "…" : "") });
	a.createDiv({ text: "Klinis: " + d.klinis.slice(0, 2).join("; ") });
	if (d.farm[0]) a.createDiv({ text: "Terapi: " + d.farm[0] });
	const r = card.createDiv("mp-pm-row");
	const ok = r.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "✓ Ingat" }); ok.onclick = () => { grade(hub.plugin, d.id, true); UI.flashShow = false; play("correct"); redraw(); };
	const no = r.createEl("button", { cls: "mp-btn mp-btn-sm", text: "✗ Lupa" }); no.onclick = () => { grade(hub.plugin, d.id, false); UI.flashShow = false; redraw(); };
}

// ---------------------------------------------------------------- istirahat sehat
const HEALTH: { t: string; d: string; anim: string }[] = [
	{ t: "👀 Aturan 20-20-20", d: "Lihat benda sejauh ±6 meter selama 20 detik. Kedipkan mata pelan 10 kali.", anim: "eye" },
	{ t: "🧘 Peregangan leher", d: "Miringkan kepala ke kanan 15 detik, lalu ke kiri. Putar bahu ke belakang 10 kali.", anim: "neck" },
	{ t: "💧 Minum air", d: "Minum segelas air putih. Dehidrasi ringan menurunkan konsentrasi.", anim: "water" },
	{ t: "🌬️ Napas 4-7-8", d: "Tarik napas 4 detik · tahan 7 detik · hembuskan 8 detik. Ulangi 4 kali.", anim: "breath" },
	{ t: "🚶 Jalan sebentar", d: "Berdiri dan berjalan 2 menit untuk melancarkan sirkulasi tungkai.", anim: "walk" },
];
function healthCard(el: HTMLElement) {
	const h = HEALTH[UI.health % HEALTH.length];
	const c = el.createDiv("mp-pm-health is-" + h.anim);
	c.createDiv({ cls: "mp-pm-hanim" }).createDiv("mp-pm-hdot");
	const t = c.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: h.t }); t.createDiv({ cls: "mp-small", text: h.d });
	const n = c.createEl("button", { cls: "mp-pm-ib", attr: { "aria-label": "Saran lain" } }); setIcon(n, "refresh-cw"); n.onclick = () => { UI.health++; c.replaceWith(el.createDiv()); healthCard(el); };
}

/** Dipanggil mesin saat fase selesai: kuis kilat, centang tugas, catat kebiasaan. */
/** Sesi fokus selesai belum tentu tugasnya selesai, jadi pengguna yang memutuskan. */
function tanyaSelesai(p: HubView["plugin"], t: string, on: () => void) { const f = document.createDocumentFragment(), w = f.createDiv("mp-kal-ntf"); w.createDiv({ cls: "t", text: "Sesi fokus selesai" }); w.createDiv({ cls: "s", text: `Tandai “${t}” selesai?` }); const b = w.createDiv("b"), n = new Notice(f, 20000); for (const [l, g] of [["Tandai selesai", on], ["Belum", () => undefined]] as [string, () => void][]) b.createEl("button", { text: l, attr: { type: "button" } }).onclick = (e) => { e.stopPropagation(); g(); n.hide(); if (g === on) { p.requestSave(); p.refreshViews(true); } }; }
export function onPomoPhaseEnd(hub: HubView | null, ended: Phase, s: PomoState, plugin: HubView["plugin"]) {
	if (ended !== "focus") { UI.health++; return; }
	if (s.quiz && s.run?.topic && s.run.topic.kind !== "bebas" && s.run.topic.kind !== "anatomi") s.pendingQuiz = s.run.topic;
	const task = s.run?.task;
	if (task?.startsWith("t:")) { const t = jaga(plugin).tasks.find((x) => x.id === task.slice(2)); if (t && !t.done) tanyaSelesai(plugin, t.text, () => { t.done = true; t.doneAt = Date.now(); }); s.task = undefined; }
	if (task?.startsWith("e:")) { const [id, d] = task.slice(2).split("|"); void import("./kal/ingat").then(({ sumber, selesaikan }) => { const b = sumber(plugin, `ev:${id}:${d}:0`); if (b?.kej && b.kej.st !== "selesai") tanyaSelesai(plugin, b.t, () => selesaikan(plugin, b)); }); }
	if (task?.startsWith("h:")) { const h = agenda(plugin).habits.find((x) => x.id === task.slice(2)); if (h) { h.log[isoD()] = (h.log[isoD()] ?? 0) + 1; new Notice(`🔁 ${h.name} tercatat hari ini`); } }
	void hub;
}
