/**
 * Widget tambahan: Jelajah tubuh, Progres hari ini, Agenda bulanan.
 * Semua memakai data asli MedPro; tidak ada angka contoh. Mode Belajar tidak menampilkan identitas pasien.
 */
import { addD, agenda, dOf, isoD, occurrences } from "../agenda";
import { arenaDays, arenaStreak, arenaToday } from "../arena";
import { learnedCount } from "../dz-learn";
import { fcInit, fcSet } from "../fc/store";
import { summary } from "../fc/stats";
import { studyDue } from "../fc/studio";
import { DISEASES, type Disease } from "../med-dis";
import { SKDI_SYS } from "../med-skdi";
import { openDisease, openDiseaseSys } from "../medis3";
import { sysColor } from "../med-ui";
import { tile } from "../ui/ikon";
import type { Ctx } from "./ruang";

const NS = "http://www.w3.org/2000/svg";
const svgEl = <K extends keyof SVGElementTagNameMap>(p: Element, k: K, a: Record<string, string | number>): SVGElementTagNameMap[K] => { const e = document.createElementNS(NS, k); for (const [x, v] of Object.entries(a)) e.setAttribute(x, String(v)); p.appendChild(e); return e; };

/** Kepala kartu: label kecil, judul opsional, tautan di kanan. */
function head(h: HTMLElement, label: string, c: string, o: { title?: string; link?: [string, () => void] } = {}) {
	const t = h.createDiv("mp-hb-th"); const k = t.createSpan({ cls: "mp-hb-k", text: label }); k.style.setProperty("--c", c);
	if (o.title) t.createEl("b", { text: o.title });
	if (o.link) { const a = t.createEl("button", { cls: "mp-hb-lnk", text: o.link[0], attr: { type: "button" } }); a.onclick = o.link[1]; }
	return t;
}
/** Cincin progres SVG (0..1). */
function ringSvg(host: HTMLElement, p: number, c: string, size: number, w: number, text = "", cls = "") {
	const s = svgEl(host, "svg", { viewBox: "0 0 32 32", width: size, height: size, class: "mp-hb-ring " + cls, "aria-hidden": "true" }); const r = 16 - w / 4, L = 2 * Math.PI * r;
	svgEl(s, "circle", { cx: 16, cy: 16, r, fill: "none", stroke: c, "stroke-opacity": 0.16, "stroke-width": w / 2 });
	const v = svgEl(s, "circle", { class: "mp-hb-rv", cx: 16, cy: 16, r, fill: "none", stroke: c, "stroke-width": w / 2, "stroke-linecap": "round", "stroke-dasharray": L, "stroke-dashoffset": L * (1 - Math.max(0, Math.min(1, p))), transform: "rotate(-90 16 16)" });
	if (text) { const t = svgEl(s, "text", { x: 16, y: 19.2, "text-anchor": "middle", "font-size": 8.5, "font-weight": 800, fill: "currentColor" }); t.textContent = text; }
	return { svg: s, set: (q: number) => v.setAttribute("stroke-dashoffset", String(L * (1 - Math.max(0, Math.min(1, q))))) };
}

// ================================================================ Jelajah tubuh
/** warna & ikon ubin per sistem SKDI */
const sysName = (id: string) => SKDI_SYS.find((s) => s.id === id)?.name.replace(/^Sistem /, "").replace(/ \(.*\)$/, "") ?? id;
const LV = (d: Disease) => (/^4/.test(d.lvl) ? 0 : /^3B/.test(d.lvl) ? 1 : /^3A/.test(d.lvl) ? 2 : 3);
const SPOTS: [string, number, number][] = [["saraf", 100, 32], ["indra", 115, 44], ["respirasi", 85, 116], ["kardio", 109, 122], ["gi", 112, 158], ["ginjal", 86, 174], ["reproduksi", 100, 212], ["muskulo", 68, 268], ["kulit", 140, 236], ["endokrin", 94, 92], ["hemato", 128, 150]];

export function wTubuh(h: HTMLElement, { hub }: Ctx) {
	const st = (hub.plugin.data as { mpbSys?: string }); let cur = st.mpbSys && SPOTS.some((x) => x[0] === st.mpbSys) ? st.mpbSys : "kardio";
	const box = h.createDiv("mp-hb-tile mp-hb-map"); box.style.setProperty("--c", "#e11d48");
	head(box, "Jelajah tubuh", "#e11d48", { title: "Ketuk organ untuk mulai belajar" });
	const row = box.createDiv("mp-hb-map-r");
	const s = svgEl(row, "svg", { viewBox: "0 0 200 360", class: "mp-hb-body", role: "group", "aria-label": "Peta tubuh: pilih sistem organ" });
	const df = svgEl(s, "defs", {}); const lg = svgEl(df, "linearGradient", { id: "mp-hb-sk", x1: 0, y1: 0, x2: 0, y2: 1 }); svgEl(lg, "stop", { offset: 0, "stop-color": "#ffe7d6" }); svgEl(lg, "stop", { offset: 1, "stop-color": "#f8c9a8" });
	svgEl(s, "circle", { cx: 100, cy: 40, r: 26, fill: "url(#mp-hb-sk)" }); svgEl(s, "rect", { x: 90, y: 62, width: 20, height: 14, rx: 6, fill: "url(#mp-hb-sk)" });
	svgEl(s, "path", { d: "M58 84q42-14 84 0l14 70q2 10-8 12l-8-50-2 70q12 56 10 120 0 8-10 8h-14l-8-110h-6l-8 110h-14q-10 0-10-8-2-64 10-120l-2-70-8 50q-10-2-8-12Z", fill: "url(#mp-hb-sk)" });
	const spots = new Map<string, SVGGElement>();
	for (const [id, x, y] of SPOTS) {
		const c = sysColor(id), g = svgEl(s, "g", { class: "mp-hb-spot", tabindex: 0, role: "button", "aria-label": sysName(id), "data-sys": id }); g.style.setProperty("--c", c);
		svgEl(g, "circle", { class: "halo", cx: x, cy: y, r: 14, fill: c }); svgEl(g, "circle", { cx: x, cy: y, r: 7.5, fill: c, stroke: "#fff", "stroke-width": 2.6 });
		const tt = svgEl(g, "title", {}); tt.textContent = sysName(id);
		const pick = () => { cur = id; st.mpbSys = id; hub.plugin.requestSave(); card(); }; g.addEventListener("click", pick); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }); spots.set(id, g);
	}
	const cw = row.createDiv("mp-hb-ocw");
	const card = () => {
		for (const [id, g] of spots) g.classList.toggle("on", id === cur);
		cw.empty(); const L = DISEASES.filter((d) => d.sys === cur), top = [...L].sort((a, b) => LV(a) - LV(b) || a.name.localeCompare(b.name)).slice(0, 3);
		const o = cw.createDiv("mp-hb-oc"); o.style.setProperty("--c", sysColor(cur)); tile(o, cur, 46);
		const t = o.createDiv(); t.createEl("b", { text: sysName(cur) }); t.createEl("small", { text: `${L.length} penyakit di MedPro` });
		const ul = t.createEl("ul"); for (const d of top) { const li = ul.createEl("li"); const b = li.createEl("button", { text: d.name, attr: { type: "button" } }); b.onclick = () => openDisease(hub, d.id); }
		const a = o.createEl("button", { cls: "mp-hb-btn sm", text: "Lihat semua", attr: { type: "button" } }); a.onclick = () => openDiseaseSys(hub, cur);
	}; card();
}

// ================================================================ Progres hari ini
export function wProgres(h: HTMLElement, { hub }: Ctx) {
	const box = h.createDiv("mp-hb-tile mp-hb-rings"); head(box, "Progres hari ini", "#059669");
	const rr = box.createDiv("mp-hb-rr"); const x = arenaToday(hub), N = DISEASES.length, n = learnedCount(hub);
	const cell = (p: number, c: string, t: string, l: string, s: string, on: () => void) => { const d = rr.createEl("button", { cls: "mp-hb-rc", attr: { type: "button", "aria-label": `${l}: ${t} ${s}` } }); const r = ringSvg(d, p, c, 76, 7, t); d.createEl("b", { text: l }); const sm = d.createEl("small", { text: s }); d.onclick = on; return { r, d, sm }; };
	cell(x.goal ? x.xp / x.goal : 0, "#4f46e5", String(x.xp), "XP", `dari ${x.goal}`, () => hub.navigate("mlatihan"));
	const k = cell(0, "#d97706", "…", "Kartu", "jatuh tempo", () => void studyDue(hub));
	cell(N ? n / N : 0, "#059669", `${Math.round((n / Math.max(1, N)) * 100)}%`, "Materi", `${n}/${N}`, () => hub.navigate("medpenyakit"));
	void fcInit(hub.plugin).then(() => { const s = summary(fcSet().leech), due = s.due + s.dueNow; k.d.empty(); const r = ringSvg(k.d, due ? 1 : 0, "#d97706", 76, 7, String(due)); void r; k.d.createEl("b", { text: "Kartu" }); k.d.createEl("small", { text: due ? "jatuh tempo" : "tidak ada tunggakan" }); }).catch(() => undefined);
	const days = arenaDays(hub, 7), mx = Math.max(1, ...days.map((d) => d.xp)); const sp = box.createDiv("mp-hb-spark");
	const s = svgEl(sp, "svg", { viewBox: "0 0 180 56", preserveAspectRatio: "none", "aria-hidden": "true" }); const pts = days.map((d, i) => `${(i * 180) / Math.max(1, days.length - 1)},${54 - (d.xp / mx) * 46}`).join(" ");
	svgEl(s, "polygon", { points: `0,56 ${pts} 180,56`, fill: "#4f46e5", "fill-opacity": 0.12 }); svgEl(s, "polyline", { points: pts, fill: "none", stroke: "#4f46e5", "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" });
	sp.createEl("small", { text: `XP 7 hari · ${arenaStreak(hub)} hari beruntun` });
}

// ================================================================ Agenda bulanan
export function wKalender(h: HTMLElement, { hub, clinic }: Ctx) {
	const p = hub.plugin, box = h.createDiv("mp-hb-tile mp-hb-agenda"); const today = isoD(); let sel = today;
	const hd = head(box, "Agenda", "#ea580c", { title: dOf(today).toLocaleDateString("id-ID", { month: "long", year: "numeric" }) });
	const add = hd.createEl("button", { cls: "mp-hb-lnk", text: "Buka", attr: { type: "button", "aria-label": "Buka kalender" } }); add.onclick = () => { agenda(p).tab = "kalender"; hub.navigate("magenda"); };
	const d0 = dOf(today), first = isoD(new Date(d0.getFullYear(), d0.getMonth(), 1)), dim = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), last = addD(first, dim - 1);
	// mode Belajar: kegiatan pasien tidak ditampilkan (nama pasien hanya di mode Klinis)
	const occ = occurrences(p, first, last, false).filter((o) => o.kind !== "konsulen" && (clinic || !o.pid));
	const has = new Set(occ.map((o) => o.date));
	const cal = box.createDiv({ cls: "mp-hb-cal", attr: { role: "grid", "aria-label": "Kalender bulan ini" } });
	for (const d of ["S", "S", "R", "K", "J", "S", "M"]) cal.createEl("i", { text: d });
	const lead = (dOf(first).getDay() + 6) % 7; for (let i = 0; i < lead; i++) cal.createSpan();
	const btns: HTMLButtonElement[] = [];
	for (let i = 1; i <= dim; i++) { const ds = addD(first, i - 1), b = cal.createEl("button", { text: String(i), cls: (ds === today ? "on " : "") + (has.has(ds) ? "dot" : ""), attr: { type: "button", "aria-label": dOf(ds).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) } }); b.onclick = () => { sel = ds; mark(); list(); }; btns.push(b); }
	const mark = () => btns.forEach((b, i) => b.toggleClass("sel", addD(first, i) === sel && sel !== today));
	const tl = box.createEl("ol", { cls: "mp-hb-tl" });
	const list = () => {
		tl.empty(); const L = occ.filter((o) => o.date === sel).sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));
		if (!L.length) { const li = tl.createEl("li", { cls: "kosong" }); li.createEl("time", { text: sel === today ? "Hari ini" : dOf(sel).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) }); li.createSpan({ text: "Belum ada agenda" }); return; }
		for (const o of L.slice(0, 4)) { const li = tl.createEl("li", { cls: "k-" + o.kind + (o.done ? " is-done" : "") }); li.createEl("time", { text: o.allDay ? "Sepanjang hari" : o.start ?? "" }); li.createSpan({ text: o.title }); li.onclick = () => { agenda(p).cursor = o.date; agenda(p).tab = "kalender"; hub.navigate("magenda"); }; }
		if (L.length > 4) tl.createEl("li", { cls: "kosong", text: `+${L.length - 4} agenda lain` });
	}; list();
}
