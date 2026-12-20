/**
 * MedPro 7.4 — widget tampilan B (Colorful Clinical), sesuai pratinjau yang dipilih pengguna:
 * Jelajah tubuh, Pomodoro cincin besar, Progres hari ini, Agenda bulanan, Clinical pearl, Obat hari ini (ringkas).
 * Semua memakai data asli MedPro; tidak ada angka contoh. Mode Belajar tidak menampilkan identitas pasien.
 */
import { addD, agenda, dOf, isoD, occurrences } from "../agenda";
import { arenaDays, arenaStreak, arenaToday } from "../arena";
import { learnedCount } from "../dz-learn";
import { DEEP } from "../dz51/index";
import { fcInit, fcSet } from "../fc/store";
import { summary } from "../fc/stats";
import { studyDue } from "../fc/studio";
import { DISEASES, type Disease } from "../med-dis";
import { SKDI_SYS } from "../med-skdi";
import { allDrugs, openDrug } from "../medis";
import { openDisease, openDiseaseSys } from "../medis3";
import { focusMinBetween, mmss, onPomo, pause, PHASE, pomo, PRESETS, remaining, resume, startPhase, stop, todayCount } from "../pomo";
import { dayNumber } from "../ui/quotes";
import { SYS_B, tile } from "../ui/tiles";
import { art6 } from "../ui/art6";
import { icon } from "../ui/kit8";
import type { Ctx } from "./engine";

const NS = "http://www.w3.org/2000/svg";
const sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const svgEl = <K extends keyof SVGElementTagNameMap>(p: Element, k: K, a: Record<string, string | number>): SVGElementTagNameMap[K] => { const e = document.createElementNS(NS, k); for (const [x, v] of Object.entries(a)) e.setAttribute(x, String(v)); p.appendChild(e); return e; };

/** Kepala kartu B: label kapital kecil berwarna + titik, judul opsional, tautan di kanan. */
function head(h: HTMLElement, label: string, c: string, o: { title?: string; link?: [string, () => void] } = {}) {
	const t = h.createDiv("mpb-th"); const k = t.createSpan({ cls: "mpb-k", text: label }); k.style.setProperty("--c", c);
	if (o.title) t.createEl("b", { text: o.title });
	if (o.link) { const a = t.createEl("button", { cls: "mpb-lnk", text: o.link[0], attr: { type: "button" } }); a.onclick = o.link[1]; }
	return t;
}
/** Cincin progres SVG (0..1). */
function ringSvg(host: HTMLElement, p: number, c: string, size: number, w: number, text = "", cls = "") {
	const s = svgEl(host, "svg", { viewBox: "0 0 32 32", width: size, height: size, class: "mpb-ring " + cls, "aria-hidden": "true" }); const r = 16 - w / 4, L = 2 * Math.PI * r;
	svgEl(s, "circle", { cx: 16, cy: 16, r, fill: "none", stroke: c, "stroke-opacity": 0.16, "stroke-width": w / 2 });
	const v = svgEl(s, "circle", { class: "mpb-rv", cx: 16, cy: 16, r, fill: "none", stroke: c, "stroke-width": w / 2, "stroke-linecap": "round", "stroke-dasharray": L, "stroke-dashoffset": L * (1 - Math.max(0, Math.min(1, p))), transform: "rotate(-90 16 16)" });
	if (text) { const t = svgEl(s, "text", { x: 16, y: 19.2, "text-anchor": "middle", "font-size": 8.5, "font-weight": 800, fill: "currentColor" }); t.textContent = text; }
	return { svg: s, set: (q: number) => v.setAttribute("stroke-dashoffset", String(L * (1 - Math.max(0, Math.min(1, q))))) };
}

// ================================================================ Jelajah tubuh
/** warna & ikon ubin per sistem SKDI */
const sysName = (id: string) => SKDI_SYS.find((s) => s.id === id)?.name.replace(/^Sistem /, "").replace(/ \(.*\)$/, "") ?? id;
const LV = (d: Disease) => (/^4/.test(d.lvl) ? 0 : /^3B/.test(d.lvl) ? 1 : /^3A/.test(d.lvl) ? 2 : 3);
const SPOTS: [string, number, number][] = [["saraf", 100, 32], ["indra", 115, 44], ["respirasi", 85, 116], ["kardio", 109, 122], ["gi", 112, 158], ["ginjal", 86, 174], ["reproduksi", 100, 212], ["muskulo", 68, 268], ["kulit", 140, 236], ["endokrin", 94, 92], ["hemato", 128, 150]];

export function wTubuh(h: HTMLElement, { hub }: Ctx) {
	const st = (hub.plugin.data as { mpbSys?: string }); let cur = st.mpbSys && SYS_B[st.mpbSys] ? st.mpbSys : "kardio";
	const box = h.createDiv("mpb-tile mpb-map"); box.style.setProperty("--c", "#e11d48");
	head(box, "Jelajah tubuh", "#e11d48", { title: "Ketuk organ untuk mulai belajar" });
	const row = box.createDiv("mpb-map-r");
	const s = svgEl(row, "svg", { viewBox: "0 0 200 360", class: "mpb-body", role: "group", "aria-label": "Peta tubuh: pilih sistem organ" });
	const df = svgEl(s, "defs", {}); const lg = svgEl(df, "linearGradient", { id: "mpb-sk", x1: 0, y1: 0, x2: 0, y2: 1 }); svgEl(lg, "stop", { offset: 0, "stop-color": "#ffe7d6" }); svgEl(lg, "stop", { offset: 1, "stop-color": "#f8c9a8" });
	svgEl(s, "circle", { cx: 100, cy: 40, r: 26, fill: "url(#mpb-sk)" }); svgEl(s, "rect", { x: 90, y: 62, width: 20, height: 14, rx: 6, fill: "url(#mpb-sk)" });
	svgEl(s, "path", { d: "M58 84q42-14 84 0l14 70q2 10-8 12l-8-50-2 70q12 56 10 120 0 8-10 8h-14l-8-110h-6l-8 110h-14q-10 0-10-8-2-64 10-120l-2-70-8 50q-10-2-8-12Z", fill: "url(#mpb-sk)" });
	const spots = new Map<string, SVGGElement>();
	for (const [id, x, y] of SPOTS) {
		const c = SYS_B[id].c, g = svgEl(s, "g", { class: "mpb-spot", tabindex: 0, role: "button", "aria-label": sysName(id), "data-sys": id }); g.style.setProperty("--c", c);
		svgEl(g, "circle", { class: "halo", cx: x, cy: y, r: 14, fill: c }); svgEl(g, "circle", { cx: x, cy: y, r: 7.5, fill: c, stroke: "#fff", "stroke-width": 2.6 });
		const tt = svgEl(g, "title", {}); tt.textContent = sysName(id);
		const pick = () => { cur = id; st.mpbSys = id; hub.plugin.requestSave(); card(); }; g.addEventListener("click", pick); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }); spots.set(id, g);
	}
	const cw = row.createDiv("mpb-ocw");
	const card = () => {
		for (const [id, g] of spots) g.classList.toggle("on", id === cur);
		cw.empty(); const S = SYS_B[cur], L = DISEASES.filter((d) => d.sys === cur), top = [...L].sort((a, b) => LV(a) - LV(b) || a.name.localeCompare(b.name)).slice(0, 3);
		const o = cw.createDiv("mpb-oc"); o.style.setProperty("--c", S.c); if (!tile(o, S.t, 46)) icon(o, "stetoskop", 32);
		const t = o.createDiv(); t.createEl("b", { text: sysName(cur) }); t.createEl("small", { text: `${L.length} penyakit di MedPro` });
		const ul = t.createEl("ul"); for (const d of top) { const li = ul.createEl("li"); const b = li.createEl("button", { text: d.name, attr: { type: "button" } }); b.onclick = () => openDisease(hub, d.id); }
		const a = o.createEl("button", { cls: "mpb-btn sm", text: "Lihat semua", attr: { type: "button" } }); a.onclick = () => openDiseaseSys(hub, cur);
	}; card();
}

// ================================================================ Pomodoro (cincin besar)
export function wPomoB(h: HTMLElement, { hub }: Ctx) {
	// gaya 6.0.0: kartu ungu bergradien, waktu besar, tomat berwajah; hijau saat istirahat
	const p = hub.plugin, box = h.createDiv("mpb-tile mpb-pomo6"); let off: (() => void) | null = null, iv = 0, sig = "";
	const of = () => { const s = pomo(p), r = s.run; return `${!!r}|${r?.waiting}|${r?.left !== undefined}|${r?.phase}|${s.preset}|${s.focus}|${todayCount(s)}`; };
	let T: HTMLElement | null = null, bar: HTMLElement | null = null;
	const draw = () => {
		sig = of(); box.empty(); const s = pomo(p), r = s.run, left = r ? (r.waiting ? r.total : remaining(r)) : s.focus * 6e4, run = !!r && !r.waiting && r.left === undefined, brk = !!r && r.phase !== "focus";
		box.toggleClass("jalan", run); box.toggleClass("rehat", brk);
		const tx = box.createDiv("mpb-p6-t"); const k = tx.createDiv("mpb-p6-k"); k.createSpan({ cls: "mpb-p6-chip", text: "Pomodoro" }); if (run) k.createSpan({ cls: "mpb-p6-chip is-on", text: brk ? "Istirahat" : "Mode fokus" });
		T = tx.createDiv({ cls: "mpb-p6-time", text: mmss(left), attr: { "aria-live": "off" } }); tx.createDiv({ cls: "mpb-p6-s", text: !r ? "Fokus belajar yuk!" : r.waiting ? "Lanjut ke sesi berikutnya?" : r.left !== undefined ? "Dijeda" : PHASE[r.phase].label });
		bar = tx.createDiv("mpb-p6-bar").createDiv(); bar.style.width = `${r && !r.waiting ? Math.round((1 - left / r.total) * 100) : 0}%`;
		const pb = tx.createDiv("mpb-pb"); const go = pb.createEl("button", { cls: "mpb-p6-go", attr: { type: "button" } }); icon(go, run ? "pause" : "play", 16); go.createSpan({ text: !r ? "Mulai" : r.waiting ? "Lanjut" : run ? "Jeda" : "Lanjutkan" });
		go.onclick = () => { if (!r) startPhase(p, "focus", 0); else if (run) pause(p); else resume(p); };
		if (r) { const u = pb.createEl("button", { cls: "mpb-p6-ib", attr: { type: "button", "aria-label": "Hentikan & atur ulang", title: "Hentikan & atur ulang" } }); icon(u, "rotate-ccw", 16); u.onclick = () => stop(p); }
		const st = pb.createEl("button", { cls: "mpb-p6-ib", attr: { type: "button", "aria-label": "Statistik fokus", title: "Statistik fokus" } }); icon(st, "bar-chart-3", 16); st.onclick = () => hub.navigate("mpomodoro");
		tx.createDiv({ cls: "mpb-p6-n", text: `${todayCount(s)}/${s.daily} sesi · ${Math.round(focusMinBetween(s, sod(), Date.now()))} mnt fokus` });
		if (!r) { const sg = tx.createDiv({ cls: "mpb-p6-seg", attr: { role: "radiogroup", "aria-label": "Durasi fokus/istirahat" } }); for (const x of PRESETS.slice(0, 3)) { const b = sg.createEl("button", { cls: x[0] === s.preset ? "on" : "", text: x[0], attr: { type: "button", role: "radio", "aria-checked": String(x[0] === s.preset) } }); b.onclick = () => { s.preset = x[0]; s.focus = x[1]; s.short = x[2]; s.long = x[3]; p.requestSave(); draw(); }; } }
		art6(box, "tomat", 120);
	}; draw();
	const stopAll = () => { window.clearInterval(iv); off?.(); off = null; }; off = onPomo(() => { if (!box.isConnected) stopAll(); else if (of() !== sig) draw(); });
	iv = window.setInterval(() => { if (!box.isConnected) { stopAll(); return; } const r = pomo(p).run; if (r && !r.waiting && r.left === undefined) { T?.setText(mmss(remaining(r))); if (bar) bar.style.width = `${Math.round((1 - remaining(r) / r.total) * 100)}%`; } }, 1000);
}

// ================================================================ Progres hari ini
export function wProgres(h: HTMLElement, { hub }: Ctx) {
	const box = h.createDiv("mpb-tile mpb-rings"); head(box, "Progres hari ini", "#059669");
	const rr = box.createDiv("mpb-rr"); const x = arenaToday(hub), N = DISEASES.length, n = learnedCount(hub);
	const cell = (p: number, c: string, t: string, l: string, s: string, on: () => void) => { const d = rr.createEl("button", { cls: "mpb-rc", attr: { type: "button", "aria-label": `${l}: ${t} ${s}` } }); const r = ringSvg(d, p, c, 76, 7, t); d.createEl("b", { text: l }); const sm = d.createEl("small", { text: s }); d.onclick = on; return { r, d, sm }; };
	cell(x.goal ? x.xp / x.goal : 0, "#4f46e5", String(x.xp), "XP", `dari ${x.goal}`, () => hub.navigate("mlatihan"));
	const k = cell(0, "#d97706", "…", "Kartu", "jatuh tempo", () => void studyDue(hub));
	cell(N ? n / N : 0, "#059669", `${Math.round((n / Math.max(1, N)) * 100)}%`, "Materi", `${n}/${N}`, () => hub.navigate("medpenyakit"));
	void fcInit(hub.plugin).then(() => { const s = summary(fcSet().leech), due = s.due + s.dueNow; k.d.empty(); const r = ringSvg(k.d, due ? 1 : 0, "#d97706", 76, 7, String(due)); void r; k.d.createEl("b", { text: "Kartu" }); k.d.createEl("small", { text: due ? "jatuh tempo" : "tidak ada tunggakan" }); }).catch(() => undefined);
	const days = arenaDays(hub, 7), mx = Math.max(1, ...days.map((d) => d.xp)); const sp = box.createDiv("mpb-spark");
	const s = svgEl(sp, "svg", { viewBox: "0 0 180 56", preserveAspectRatio: "none", "aria-hidden": "true" }); const pts = days.map((d, i) => `${(i * 180) / Math.max(1, days.length - 1)},${54 - (d.xp / mx) * 46}`).join(" ");
	svgEl(s, "polygon", { points: `0,56 ${pts} 180,56`, fill: "#4f46e5", "fill-opacity": 0.12 }); svgEl(s, "polyline", { points: pts, fill: "none", stroke: "#4f46e5", "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" });
	sp.createEl("small", { text: `XP 7 hari · ${arenaStreak(hub)} hari beruntun` });
}

// ================================================================ Agenda bulanan
export function wKalender(h: HTMLElement, { hub, clinic }: Ctx) {
	const p = hub.plugin, box = h.createDiv("mpb-tile mpb-agenda"); const today = isoD(); let sel = today;
	const hd = head(box, "Agenda", "#ea580c", { title: dOf(today).toLocaleDateString("id-ID", { month: "long", year: "numeric" }) });
	const add = hd.createEl("button", { cls: "mpb-lnk", text: "Buka", attr: { type: "button", "aria-label": "Buka kalender" } }); add.onclick = () => { agenda(p).tab = "kalender"; hub.navigate("magenda"); };
	const d0 = dOf(today), first = isoD(new Date(d0.getFullYear(), d0.getMonth(), 1)), dim = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), last = addD(first, dim - 1);
	// mode Belajar: kegiatan pasien tidak ditampilkan (nama pasien hanya di mode Klinis)
	const occ = occurrences(p, first, last, false).filter((o) => o.kind !== "konsulen" && (clinic || !o.pid));
	const has = new Set(occ.map((o) => o.date));
	const cal = box.createDiv({ cls: "mpb-cal", attr: { role: "grid", "aria-label": "Kalender bulan ini" } });
	for (const d of ["S", "S", "R", "K", "J", "S", "M"]) cal.createEl("i", { text: d });
	const lead = (dOf(first).getDay() + 6) % 7; for (let i = 0; i < lead; i++) cal.createSpan();
	const btns: HTMLButtonElement[] = [];
	for (let i = 1; i <= dim; i++) { const ds = addD(first, i - 1), b = cal.createEl("button", { text: String(i), cls: (ds === today ? "on " : "") + (has.has(ds) ? "dot" : ""), attr: { type: "button", "aria-label": dOf(ds).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) } }); b.onclick = () => { sel = ds; mark(); list(); }; btns.push(b); }
	const mark = () => btns.forEach((b, i) => b.toggleClass("sel", addD(first, i) === sel && sel !== today));
	const tl = box.createEl("ol", { cls: "mpb-tl" });
	const list = () => {
		tl.empty(); const L = occ.filter((o) => o.date === sel).sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));
		if (!L.length) { const li = tl.createEl("li", { cls: "kosong" }); li.createEl("time", { text: sel === today ? "Hari ini" : dOf(sel).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) }); li.createSpan({ text: "Belum ada agenda" }); return; }
		for (const o of L.slice(0, 4)) { const li = tl.createEl("li", { cls: "k-" + o.kind + (o.done ? " is-done" : "") }); li.createEl("time", { text: o.allDay ? "Sepanjang hari" : o.start ?? "" }); li.createSpan({ text: o.title }); li.onclick = () => { agenda(p).cursor = o.date; agenda(p).tab = "kalender"; hub.navigate("magenda"); }; }
		if (L.length > 4) tl.createEl("li", { cls: "kosong", text: `+${L.length - 4} agenda lain` });
	}; list();
}

// ================================================================ Clinical pearl
export function wPearl(h: HTMLElement, { hub }: Ctx) {
	const ids = Object.keys(DEEP).filter((id) => DEEP[id].pearl?.length && DISEASES.some((d) => d.id === id)); let off = 0;
	const box = h.createDiv("mpb-tile mpb-pearl"); const ic = box.createDiv("mpb-pearl-ic"); tile(ic, "mikroskop", 48); const tx = box.createDiv("mpb-pearl-t");
	const draw = () => {
		tx.empty(); const hd = head(tx, "Clinical pearl", "#7c3aed"); if (!ids.length) { tx.createEl("p", { text: "Belum ada mutiara klinis di database." }); return; }
		const id = ids[(dayNumber() + off) % ids.length], d = DISEASES.find((x) => x.id === id)!, P = DEEP[id].pearl!; tx.createEl("p", { text: P[(dayNumber() + off) % P.length] });
		const src = tx.createEl("button", { cls: "mpb-src", text: `Dari materi: ${d.name}`, attr: { type: "button" } }); src.onclick = () => openDisease(hub, d.id);
		const nx = hd.createEl("button", { cls: "mpb-lnk", text: "Lainnya", attr: { type: "button" } }); nx.onclick = () => { off++; draw(); };
	}; draw();
}

// ================================================================ Obat hari ini (ringkas)
const FORM_T: [RegExp, string][] = [[/sirup|syr|susp|eliks/i, "sirup"], [/tetes|drop/i, "tetes"], [/salep|krim|gel|oint/i, "salep"], [/inj|amp|vial|iv|im\b/i, "injeksi"], [/inhal|puff|nebu/i, "inhaler"], [/supp/i, "supositoria"], [/kap|cap/i, "kapsul"]];
export function wObatB(h: HTMLElement, { hub }: Ctx) {
	const all = allDrugs(hub.plugin).filter((d) => !d.custom && d.ind.length); let off = 0; const box = h.createDiv("mpb-tile mpb-drug");
	const draw = () => {
		box.empty(); if (!all.length) return; const d = all[(dayNumber() * 13 + off * 47) % all.length]; const f = `${d.preps[0]?.label ?? ""} ${d.preps[0]?.form ?? ""}`;
		const ic = box.createDiv("mpb-drug-ic"); tile(ic, FORM_T.find(([r]) => r.test(f))?.[1] ?? "tablet", 60);
		const t = box.createDiv("mpb-drug-t"); const hd = head(t, "Obat hari ini", "#2563eb"); const nx = hd.createEl("button", { cls: "mpb-lnk", text: "Lainnya", attr: { type: "button" } }); nx.onclick = () => { off++; draw(); };
		const n = t.createEl("button", { cls: "mpb-drug-n", text: d.name, attr: { type: "button" } }); n.onclick = () => openDrug(hub, d.id);
		t.createEl("small", { text: [d.cls, d.ind[0]].filter(Boolean).join(" · ") });
	}; draw();
}
