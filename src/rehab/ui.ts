/**
 * MedPro 7.0 — Rehab & Olahraga.
 * Hari ini · Program rehab (23 kondisi) · Pustaka 1.185 latihan · Resep latihan (FITT-VP, zona, kalori, 1RM)
 * · Tes fungsional (6MWT, TUG, 30CST, 5×STS, kecepatan jalan, genggam, SPPB, SARC-F) · Jurnal.
 * Pemutar sesi: set/repetisi, timer tahan & istirahat, ganti sisi, skala nyeri & RPE, XP.
 */
import { Notice, normalizePath, setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { pageHead, store, uid } from "../kit";
import { dsBtn, dsConfirm, dsDrawer, dsEmpty, dsRing } from "../ui/ds";
import { play } from "../sound";
import { confetti } from "../util";
import { arenaAddXp } from "../arena";
import { speak } from "../f-tts";
import { cppt } from "../med-cppt";
import { footerPages, kop, newPdf, para, savePdf, tglIndoLong } from "../med-pdf";
import { REHAB_LINK } from "./link";
import { doseSecs, doseText, encDose, parseDose, PROG_BY, PROGS, progForDisease, RX_BY, RXS, type Prog, type RX } from "./data";
import { ATTR_MOVEKIT, ATTR_REPDB, BODY, CAT, DIFF, EQ_GROUPS, eqName, exImg, FORCE, fold, GOAL, GROUPS, importLib, kcalPerMin, libCached, loadLib, MECH, MUS, musImg, PATTERN, SAFE, search, type Lib, type LibEx, type LibQuery } from "./lib";

// ==================================================================== data pengguna
interface Item { x: string; d: string }
interface Routine { id: string; t: string; items: Item[]; upd: number }
interface Sess { id: string; t: number; title: string; src: string; ref?: string; ph?: number; min: number; aer: number; lt: number; str: boolean; rpe?: number; p0?: number; p1?: number; note?: string; done?: number; total?: number }
interface TestRec { id: string; t: number; k: string; v: number; txt: string }
interface Assign { id: string; name: string; prog: string; ph: number; t: number; note: string }
interface RS { v: number; prog: string; ph: number; start: number; rest: number; kg: number; target: number; rut: Routine[]; log: Sess[]; tests: TestRec[]; pts: Assign[]; fitt: { age: number; sex: "l" | "p"; kg: number; cm: number; hr: number; bb: boolean; act: boolean; sym: boolean; cond: string[] } }
const S = (h: HubView) => store<RS>(h, "rehab7", () => ({ v: 1, prog: "", ph: 0, start: 0, rest: 30, kg: 60, target: 150, rut: [], log: [], tests: [], pts: [], fitt: { age: 40, sex: "l", kg: 60, cm: 165, hr: 72, bb: false, act: false, sym: false, cond: [] } }));
const save = (h: HubView) => h.plugin.requestSave();
const DAY = 864e5;
const weekStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const ic = (el: HTMLElement, n: string, cls = "mp-rh-ic") => setIcon(el.createSpan({ cls, attr: { "aria-hidden": "true" } }), n);
const fmt = (n: number, d = 0) => n.toLocaleString("id-ID", { maximumFractionDigits: d });

export function rehabWeekMin(h: HubView): number {
	const w0 = weekStart();
	return Math.round(S(h).log.filter((s) => s.t >= w0).reduce((a, s) => a + s.aer, 0));
}
function weekStats(h: HubView, w0 = weekStart()) {
	const L = S(h).log.filter((s) => s.t >= w0 && s.t < w0 + 7 * DAY);
	return { aer: Math.round(L.reduce((a, s) => a + s.aer, 0)), lt: Math.round(L.reduce((a, s) => a + s.lt, 0)), str: L.filter((s) => s.str).length, n: L.length };
}
function streakDays(h: HubView): number {
	const days = new Set(S(h).log.map((s) => new Date(s.t).toDateString()));
	let d = new Date(); if (!days.has(d.toDateString())) d = new Date(Date.now() - DAY);
	let n = 0; while (days.has(d.toDateString()) && n < 999) { n++; d = new Date(d.getTime() - DAY); }
	return n;
}

// ==================================================================== status tampilan
type Tab = "hari" | "program" | "pustaka" | "resep" | "tes" | "jurnal";
let TAB: Tab = "hari";
let OPEN: { prog?: string; ph?: number } = {};
let LIBQ: LibQuery = { q: "", cat: "", grp: "", eg: "", diff: "", safe: "", src: "", rehab: false };
let LIBMODE: "rx" | "lib" = "rx";
let LIBN = 36;
let PGRP = "";
/** Buka program tertentu dari halaman lain (mis. halaman penyakit). */
export function openRehabProgram(h: HubView, id: string) { TAB = "program"; OPEN = { prog: id, ph: 0 }; if (h.page === "mrehab") h.renderPage(); else h.navigate("mrehab"); }

const QUICK: { id: string; t: string; ic: string; sub: string; items: [string, string][] }[] = [
	{ id: "kantor", t: "Peregangan kantor", ic: "monitor", sub: "±10 menit · leher, bahu, punggung & panggul", items: [["chin-tuck", "2x10@5"], ["neck-side", "1x20d/s"], ["scap-squeeze", "2x10@5"], ["thoracic-ext", "2x10"], ["doorway", "1x30d"], ["hip-flexor", "1x30d/s"], ["hamstring", "1x30d/s"], ["calf-stretch", "1x30d/s"]] },
	{ id: "kuat", t: "Kekuatan tanpa alat", ic: "dumbbell", sub: "±20 menit · seluruh tubuh di rumah", items: [["mini-squat", "3x12"], ["wall-pushup", "3x12"], ["bridge", "3x12"], ["bird-dog", "3x8/s"], ["plank", "3x30d"], ["calf-raise", "3x15"], ["step-up", "2x10/s"]] },
	{ id: "seimbang", t: "Keseimbangan & kaki kuat", ic: "accessibility", sub: "±15 menit · cocok untuk lansia", items: [["sit-stand", "2x10"], ["calf-raise", "2x12"], ["stand-abd", "2x10/s"], ["tandem", "3x15d"], ["sl-stand", "3x10d/s"], ["tandem-walk", "2x10"], ["stepping", "2x10/s"]] },
	{ id: "punggung", t: "Punggung sehat", ic: "bone", sub: "±12 menit · mobilitas & stabilitas", items: [["cat-cow", "2x10"], ["pelvic-tilt", "2x10@5"], ["bird-dog", "2x8@5/s"], ["bridge", "2x12"], ["side-plank", "2x20d/s"], ["child-pose", "1x30d"]] },
	{ id: "napas", t: "Napas & relaksasi", ic: "wind", sub: "±6 menit · redakan sesak & tegang", items: [["diaphragm", "2x10"], ["pursed-lip", "2x10"], ["child-pose", "2x30d"], ["trunk-rot", "1x10/s"]] },
];

// ==================================================================== halaman
export function renderRehab(h: HubView, el: HTMLElement) {
	if (REHAB_LINK.pending) { TAB = "program"; OPEN = { prog: REHAB_LINK.pending, ph: 0 }; REHAB_LINK.pending = ""; }
	el.addClass("mp-rh");
	const act = pageHead(el, { icon: "dumbbell", title: "Rehab & Olahraga", sub: "Program rehabilitasi per kondisi, pustaka 1.185 latihan bergambar, resep latihan, tes fungsional dan jurnal", color: "#0d9488", badge: "7.0" });
	dsBtn(act, "Kedokteran olahraga", { icon: "stethoscope", size: "sm", on: () => h.navigate("molahraga"), title: "PAR-Q+, evaluasi pra-partisipasi & cedera olahraga" });
	const T: [Tab, string, string][] = [["hari", "Hari ini", "sun"], ["program", "Program rehab", "clipboard-list"], ["pustaka", "Pustaka latihan", "library"], ["resep", "Resep latihan", "calculator"], ["tes", "Tes fungsional", "timer"], ["jurnal", "Jurnal", "line-chart"]];
	const nav = el.createDiv({ cls: "mp-rh-tabs", attr: { role: "tablist", "aria-label": "Bagian Rehab & Olahraga" } });
	for (const [id, label, glyph] of T) {
		const b = nav.createEl("button", { cls: "mp-rh-tab" + (TAB === id ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(TAB === id) } });
		ic(b, glyph); b.createSpan({ text: label });
		b.onclick = () => { if (TAB === id && !OPEN.prog) return; TAB = id; OPEN = {}; h.renderPage(); };
	}
	const body = el.createDiv("mp-rh-body");
	try {
		if (TAB === "hari") today(h, body);
		else if (TAB === "program") OPEN.prog && PROG_BY.has(OPEN.prog) ? progView(h, body, PROG_BY.get(OPEN.prog)!) : progList(h, body);
		else if (TAB === "pustaka") library(h, body);
		else if (TAB === "resep") prescription(h, body);
		else if (TAB === "tes") tests(h, body);
		else journal(h, body);
	} catch (e) { console.error(e); body.createDiv({ cls: "mp-rh-note is-red", text: "Bagian ini gagal dimuat: " + (e as Error).message }); }
	credits(el);
}
function credits(el: HTMLElement) {
	const f = el.createDiv("mp-rh-credit");
	f.createSpan({ text: "Ilustrasi & data latihan: " });
	f.createEl("a", { text: ATTR_REPDB, href: "https://repdb.co", attr: { target: "_blank", rel: "noopener" } });
	f.createSpan({ text: " · " });
	f.createEl("a", { text: ATTR_MOVEKIT, href: "https://movekit.com", attr: { target: "_blank", rel: "noopener" } });
	f.createSpan({ text: ". Program & teks bahasa Indonesia oleh MedPro. Edukasi, bukan pengganti penilaian dokter/fisioterapis." });
}

// ==================================================================== kartu & bagian kecil
function sec(parent: HTMLElement, title: string, glyph: string, sub?: string): HTMLElement {
	const s = parent.createEl("section", { cls: "mp-rh-sec" });
	const hd = s.createDiv("mp-rh-sec-h"); ic(hd, glyph); hd.createEl("h3", { text: title });
	if (sub) s.createDiv({ cls: "mp-rh-sub", text: sub });
	return s;
}
function note(parent: HTMLElement, tone: "red" | "amber" | "green" | "blue", title: string, lines: string[]) {
	const n = parent.createDiv("mp-rh-note is-" + tone);
	const hd = n.createDiv("mp-rh-note-h"); ic(hd, tone === "red" ? "octagon-alert" : tone === "amber" ? "triangle-alert" : tone === "green" ? "circle-check" : "info"); hd.createSpan({ text: title });
	const ul = n.createEl("ul"); for (const l of lines) ul.createEl("li", { text: l });
}
function thumb(parent: HTMLElement, rxOrLib: RX | LibEx | undefined, cls = "mp-rh-thumb") {
	const box = parent.createDiv(cls);
	const lib = libCached();
	const le = rxOrLib && "st" in rxOrLib ? (rxOrLib.r && lib ? lib.by.get(rxOrLib.r) : undefined) : (rxOrLib as LibEx | undefined);
	const src = lib && le ? exImg(lib, le) : null;
	if (src) box.createEl("img", { attr: { src, alt: "", loading: "lazy", draggable: "false" } });
	else { box.addClass("is-icon"); ic(box, rxOrLib && "k" in rxOrLib ? KIND_IC[(rxOrLib as RX).k] ?? "dumbbell" : "dumbbell"); }
	return box;
}
const KIND_IC: Record<string, string> = { mobilitas: "move", peregangan: "stretch-horizontal", penguatan: "dumbbell", isometrik: "pause", keseimbangan: "scale", napas: "wind", aerobik: "footprints", fungsional: "armchair" };
/** Pose awal ↔ puncak bergantian (animasi lembut). */
function poseViewer(parent: HTMLElement, lib: Lib | null, le: LibEx | undefined, fallbackIcon = "dumbbell"): HTMLElement {
	const box = parent.createDiv("mp-rh-pose");
	const a = lib && le ? exImg(lib, le, "s") : null, b = lib && le ? exImg(lib, le, "p") : null, m = lib && le ? exImg(lib, le) : null;
	if (a && b) {
		const i1 = box.createEl("img", { cls: "is-a", attr: { src: a, alt: "Pose awal" } });
		const i2 = box.createEl("img", { cls: "is-b", attr: { src: b, alt: "Pose puncak" } });
		const lab = box.createDiv({ cls: "mp-rh-pose-l", text: "Pose awal" });
		let on = false, paused = false;
		const t = window.setInterval(() => { if (!box.isConnected) { window.clearInterval(t); return; } if (paused) return; on = !on; i2.toggleClass("is-on", on); i1.toggleClass("is-off", on); lab.setText(on ? "Pose puncak" : "Pose awal"); }, 1400);
		box.setAttr("title", "Ketuk untuk jeda/lanjut animasi");
		box.onclick = () => { paused = !paused; box.toggleClass("is-paused", paused); };
	} else if (m) box.createEl("img", { attr: { src: m, alt: "" } });
	else { box.addClass("is-icon"); ic(box, fallbackIcon); box.createDiv({ cls: "mp-rh-pose-l", text: lib ? "Tanpa ilustrasi" : "Unduh pustaka untuk ilustrasi" }); }
	return box;
}

// ==================================================================== HARI INI
function today(h: HubView, el: HTMLElement) {
	const s = S(h);
	const w = weekStats(h);
	const hero = el.createDiv("mp-rh-hero");
	const ringBox = hero.createDiv("mp-rh-hero-ring");
	dsRing(ringBox, Math.min(1, w.aer / Math.max(1, s.target)), String(w.aer), "menit", { size: 132, color: "#0d9488", width: 12 });
	const ht = hero.createDiv("mp-rh-hero-t");
	ht.createDiv({ cls: "mp-rh-kick", text: "MINGGU INI" });
	ht.createEl("h2", { text: w.aer >= s.target ? "Target aerobik tercapai! 🎉" : `${Math.max(0, s.target - w.aer)} menit lagi menuju ${s.target} menit` });
	const stats = ht.createDiv("mp-rh-stats");
	const stat = (v: string, l: string, glyph: string) => { const d = stats.createDiv("mp-rh-stat"); ic(d, glyph); d.createSpan({ cls: "v", text: v }); d.createSpan({ cls: "l", text: l }); };
	stat(`${w.str}/2`, "sesi kekuatan", "dumbbell"); stat(String(streakDays(h)), "hari beruntun", "flame"); stat(String(w.lt), "menit ringan", "footprints");
	const ha = ht.createDiv("mp-rh-row");
	dsBtn(ha, "Catat aktivitas", { icon: "plus", variant: "primary", on: () => logActivity(h) });
	dsBtn(ha, "Jurnal", { icon: "line-chart", on: () => { TAB = "jurnal"; h.renderPage(); } });

	// program aktif
	const P = s.prog ? PROG_BY.get(s.prog) : undefined;
	const pc = sec(el, P ? "Program aktif saya" : "Mulai program", P ? P.ic : "clipboard-list");
	if (P) {
		const ph = P.ph[Math.min(s.ph, P.ph.length - 1)];
		const card = pc.createDiv("mp-rh-active"); card.style.setProperty("--c", P.col);
		const top = card.createDiv("mp-rh-active-h");
		const pi = top.createDiv("mp-rh-pic"); ic(pi, P.ic);
		const tt = top.createDiv();
		tt.createDiv({ cls: "mp-rh-active-t", text: P.t });
		tt.createDiv({ cls: "mp-rh-sub", text: `Fase ${Math.min(s.ph, P.ph.length - 1) + 1}/${P.ph.length} · ${ph.t} · ${ph.wk}` + (s.start ? ` · minggu ke-${Math.floor((Date.now() - s.start) / (7 * DAY)) + 1}` : "") });
		const strip = card.createDiv("mp-rh-strip");
		for (const [id, d] of ph.ex) { const r = RX_BY.get(id); const c = strip.createDiv("mp-rh-strip-it"); thumb(c, r); c.createDiv({ cls: "n", text: r?.n ?? id }); c.createDiv({ cls: "d", text: doseText(d) }); c.onclick = () => rxDrawer(h, id, d); }
		const mins = Math.round(ph.ex.reduce((a, [, d]) => a + doseSecs(d, s.rest), 0) / 60);
		const row = card.createDiv("mp-rh-row");
		dsBtn(row, `Mulai sesi (±${mins} menit)`, { icon: "play", variant: "primary", on: () => openPlayer(h, { title: `${P.t} · ${ph.t}`, items: ph.ex.map(([x, d]) => ({ x, d })), src: "prog", ref: P.id, ph: s.ph }) });
		dsBtn(row, "Detail program", { icon: "book-open", on: () => openRehabProgram(h, P.id) });
		if (s.ph < P.ph.length - 1) dsBtn(row, "Naik fase", { icon: "chevrons-up", variant: "ghost", on: async () => { if (await dsConfirm(h.contentEl, { title: "Naik ke fase berikutnya?", message: "Kriteria naik fase: " + ph.go, confirm: "Naik fase", icon: "chevrons-up" })) { s.ph++; save(h); h.renderPage(); } } });
	} else {
		pc.createDiv({ cls: "mp-rh-sub", text: "Pilih program sesuai kondisi (nyeri punggung, lutut, pascastroke, jantung, diabetes, kehamilan, lansia, dll.) atau mulai rutinitas cepat di bawah." });
		dsBtn(pc, "Pilih program rehab", { icon: "clipboard-list", variant: "primary", on: () => { TAB = "program"; h.renderPage(); } });
	}
	// rutinitas cepat
	const qc = sec(el, "Rutinitas cepat", "zap", "Tanpa alat khusus — langsung mulai dengan pemutar sesi.");
	const grid = qc.createDiv("mp-rh-quick");
	for (const q of QUICK) {
		const b = grid.createEl("button", { cls: "mp-rh-qcard", attr: { type: "button" } });
		const i = b.createDiv("mp-rh-pic"); ic(i, q.ic);
		b.createDiv({ cls: "t", text: q.t }); b.createDiv({ cls: "s", text: q.sub });
		b.onclick = () => openPlayer(h, { title: q.t, items: q.items.map(([x, d]) => ({ x, d })), src: "cepat", ref: q.id });
	}
	for (const r of s.rut.slice(0, 6)) {
		const b = grid.createEl("button", { cls: "mp-rh-qcard is-mine", attr: { type: "button" } });
		const i = b.createDiv("mp-rh-pic"); ic(i, "bookmark");
		b.createDiv({ cls: "t", text: r.t }); b.createDiv({ cls: "s", text: `${r.items.length} latihan · rutinitas saya` });
		b.onclick = () => openPlayer(h, { title: r.t, items: r.items, src: "rut", ref: r.id });
	}
	note(el, "red", "Hentikan latihan dan cari pertolongan bila", ["Nyeri dada, berdebar tidak teratur, sesak berat atau pusing hampir pingsan", "Nyeri tajam/menjalar yang makin berat (> 5/10) atau tidak mereda dalam 24 jam", "Kelemahan, baal atau bicara pelo yang baru muncul"]);
}

function logActivity(h: HubView) {
	const s = S(h);
	dsDrawer(h.contentEl, "Catat aktivitas", (body, close) => {
		body.addClass("mp-rh-form");
		const TYPES: [string, string, number, number][] = [["Jalan kaki", "footprints", 3.5, 4.3], ["Lari", "zap", 8.3, 9.8], ["Bersepeda", "bike", 4.0, 8.0], ["Renang", "waves", 5.8, 9.8], ["Senam/aerobik", "music", 5.0, 7.3], ["Futsal/sepak bola", "goal", 7.0, 10.0], ["Bulu tangkis", "feather", 5.5, 7.0], ["Yoga/peregangan", "flower-2", 2.5, 4.0], ["Latihan beban", "dumbbell", 3.5, 6.0], ["Lainnya", "activity", 3.5, 6.0]];
		let ty = 0, int: "ringan" | "sedang" | "berat" = "sedang";
		const tl = body.createDiv("mp-rh-chips");
		TYPES.forEach(([t, g], i) => { const b = tl.createEl("button", { cls: "mp-rh-chip" + (i === ty ? " is-on" : ""), attr: { type: "button" } }); ic(b, g); b.createSpan({ text: t }); b.onclick = () => { ty = i; tl.querySelectorAll(".mp-rh-chip").forEach((x, k) => x.toggleClass("is-on", k === i)); upd(); }; });
		const row = body.createDiv("mp-rh-grid2");
		const min = numField(row, "Durasi (menit)", 30, 1, 600);
		const kg = numField(row, "Berat badan (kg)", s.kg, 20, 300);
		body.createDiv({ cls: "mp-rh-lbl", text: "Intensitas" });
		const seg = body.createDiv("mp-rh-seg");
		for (const [v, l] of [["ringan", "Ringan · bisa bernyanyi"], ["sedang", "Sedang · bisa bicara"], ["berat", "Berat · sulit bicara"]] as const) {
			const b = seg.createEl("button", { cls: "mp-rh-segb" + (int === v ? " is-on" : ""), text: l, attr: { type: "button" } });
			b.onclick = () => { int = v; seg.querySelectorAll("button").forEach((x) => x.toggleClass("is-on", x === b)); upd(); };
		}
		const out = body.createDiv("mp-rh-out");
		const upd = () => {
			const [, , mMod, mVig] = TYPES[ty]; const met = int === "berat" ? mVig : int === "sedang" ? mMod : Math.max(2, mMod - 1.5);
			out.setText(`≈ ${fmt(kcalPerMin(met, +kg.value || s.kg) * (+min.value || 0))} kkal · ${met} MET · ${int === "ringan" ? "tidak dihitung ke target aerobik" : int === "berat" ? "dihitung 2× ke target (setara sedang)" : "dihitung ke target aerobik"}`);
		};
		min.oninput = upd; kg.oninput = upd; upd();
		const nt = body.createEl("input", { cls: "mp-rh-input", type: "text", attr: { placeholder: "Catatan (opsional)", "aria-label": "Catatan" } });
		dsBtn(body, "Simpan", { icon: "check", variant: "primary", on: () => {
			const m = Math.max(1, Math.round(+min.value || 0)); s.kg = +kg.value || s.kg;
			const t = TYPES[ty][0];
			s.log.push({ id: uid(), t: Date.now(), title: t, src: "manual", min: m, aer: int === "sedang" ? m : int === "berat" ? 2 * m : 0, lt: int === "ringan" ? m : 0, str: t === "Latihan beban", note: nt.value.trim() || undefined });
			save(h); arenaAddXp(h, 5); play("coin"); close(); h.renderPage(); new Notice(`${t} ${m} menit dicatat`);
		} });
	});
}
function numField(parent: HTMLElement, label: string, val: number, min: number, max: number, step = 1): HTMLInputElement {
	const l = parent.createEl("label", { cls: "mp-rh-field" }); l.createSpan({ text: label });
	const i = l.createEl("input", { cls: "mp-rh-input", type: "number", attr: { min: String(min), max: String(max), step: String(step), inputmode: "decimal" } });
	i.value = String(val); return i;
}

// ==================================================================== PROGRAM
function progList(h: HubView, el: HTMLElement) {
	const s = S(h);
	const top = el.createDiv("mp-rh-row mp-rh-filter");
	const q = top.createEl("input", { cls: "mp-rh-input mp-rh-search", type: "search", attr: { placeholder: "Cari kondisi, mis. lutut, stroke, hamil…", "aria-label": "Cari program" } });
	const groups = ["", ...new Set(PROGS.map((p) => p.grp))];
	const chips = el.createDiv("mp-rh-chips");
	for (const g of groups) { const b = chips.createEl("button", { cls: "mp-rh-chip" + (PGRP === g ? " is-on" : ""), text: g || "Semua", attr: { type: "button" } }); b.onclick = () => { PGRP = g; h.renderPage(); }; }
	const grid = el.createDiv("mp-rh-pgrid");
	const draw = () => {
		grid.empty();
		const f = fold(q.value);
		const list = PROGS.filter((p) => (!PGRP || p.grp === PGRP) && (!f || fold(p.t + " " + p.sum + " " + p.grp + " " + p.dz.join(" ")).includes(f)));
		if (!list.length) dsEmpty(grid, "search-x", "Program tidak ditemukan", "Coba kata lain.");
		for (const p of list) {
			const b = grid.createEl("button", { cls: "mp-rh-pcard" + (s.prog === p.id ? " is-active" : ""), attr: { type: "button" } });
			b.style.setProperty("--c", p.col);
			const top2 = b.createDiv("mp-rh-pcard-h"); const pi = top2.createDiv("mp-rh-pic"); ic(pi, p.ic);
			top2.createDiv({ cls: "g", text: p.grp + (s.prog === p.id ? " · aktif" : "") });
			b.createDiv({ cls: "t", text: p.t });
			b.createDiv({ cls: "s", text: p.sum });
			b.createDiv({ cls: "m", text: `${p.ph.length} fase · ${new Set(p.ph.flatMap((x) => x.ex.map((e) => e[0]))).size} latihan` });
			b.onclick = () => { OPEN = { prog: p.id, ph: s.prog === p.id ? s.ph : 0 }; h.renderPage(); };
		}
	};
	q.oninput = draw; draw();
	// pasien & rutinitas
	const pt = sec(el, "Program untuk pasien", "users", "Catatan pemberian program & cetak handout ulang.");
	if (!s.pts.length) pt.createDiv({ cls: "mp-rh-sub", text: "Belum ada. Buka sebuah program lalu pilih “Berikan ke pasien”." });
	for (const a of s.pts.slice().reverse()) {
		const p = PROG_BY.get(a.prog); if (!p) continue;
		const r = pt.createDiv("mp-rh-li");
		const t = r.createDiv("mp-rh-li-t"); t.createDiv({ cls: "n", text: a.name }); t.createDiv({ cls: "s", text: `${p.t} · fase ${a.ph + 1} · ${new Date(a.t).toLocaleDateString("id-ID")}${a.note ? " · " + a.note : ""}` });
		const ra = r.createDiv("mp-rh-row");
		dsBtn(ra, "PDF", { icon: "file-down", size: "sm", on: () => void handout(h, p, a.ph, a.name) });
		dsBtn(ra, "", { icon: "trash-2", size: "sm", variant: "ghost", title: "Hapus", on: () => { s.pts = s.pts.filter((x) => x.id !== a.id); save(h); h.renderPage(); } });
	}
	routines(h, el);
}
function routines(h: HubView, el: HTMLElement) {
	const s = S(h);
	const rc = sec(el, "Rutinitas saya", "bookmark", "Susun sendiri dari latihan rehab atau pustaka; tersimpan & ikut tersinkron.");
	for (const r of s.rut) {
		const row = rc.createDiv("mp-rh-li");
		const t = row.createDiv("mp-rh-li-t"); t.createDiv({ cls: "n", text: r.t }); t.createDiv({ cls: "s", text: r.items.map((i) => itemName(i.x)).join(" · ") || "Belum ada latihan" });
		const a = row.createDiv("mp-rh-row");
		if (r.items.length) dsBtn(a, "Mulai", { icon: "play", size: "sm", variant: "primary", on: () => openPlayer(h, { title: r.t, items: r.items, src: "rut", ref: r.id }) });
		dsBtn(a, "Ubah", { icon: "pencil", size: "sm", on: () => editRoutine(h, r) });
	}
	dsBtn(rc, "Rutinitas baru", { icon: "plus", on: () => { const r: Routine = { id: uid(), t: "Rutinitas " + (s.rut.length + 1), items: [], upd: Date.now() }; s.rut.push(r); save(h); editRoutine(h, r); } });
}
function itemName(x: string): string { if (x.startsWith("lib:")) return libCached()?.by.get(x.slice(4))?.n ?? x.slice(4); return RX_BY.get(x)?.n ?? x; }
function editRoutine(h: HubView, r: Routine) {
	const s = S(h);
	dsDrawer(h.contentEl, "Ubah rutinitas", (body, close) => {
		body.addClass("mp-rh-form");
		const name = body.createEl("input", { cls: "mp-rh-input", type: "text", attr: { "aria-label": "Nama rutinitas" } }); name.value = r.t;
		name.onchange = () => { r.t = name.value.trim() || r.t; r.upd = Date.now(); save(h); };
		const list = body.createDiv("mp-rh-edit");
		const draw = () => {
			list.empty();
			if (!r.items.length) list.createDiv({ cls: "mp-rh-sub", text: "Tambahkan latihan dari daftar di bawah atau dari Pustaka (tombol “Tambah ke rutinitas”)." });
			r.items.forEach((it, i) => {
				const row = list.createDiv("mp-rh-li");
				row.createDiv({ cls: "mp-rh-li-t", text: itemName(it.x) });
				const d = row.createEl("input", { cls: "mp-rh-input mp-rh-dose", type: "text", attr: { "aria-label": "Dosis", title: "Format: 3x10 · 3x30d (tahan detik) · 1x10m (menit) · @5 tahan · /s per sisi" } }); d.value = it.d;
				d.onchange = () => { const p = parseDose(d.value); it.d = encDose(p); d.value = it.d; save(h); };
				const up = row.createEl("button", { cls: "mp-rh-ibtn", attr: { type: "button", "aria-label": "Naikkan" } }); setIcon(up, "arrow-up"); up.disabled = i === 0;
				up.onclick = () => { [r.items[i - 1], r.items[i]] = [r.items[i], r.items[i - 1]]; save(h); draw(); };
				const del = row.createEl("button", { cls: "mp-rh-ibtn", attr: { type: "button", "aria-label": "Hapus" } }); setIcon(del, "x");
				del.onclick = () => { r.items.splice(i, 1); save(h); draw(); };
			});
		};
		draw();
		body.createDiv({ cls: "mp-rh-lbl", text: "Tambah latihan rehab (bahasa Indonesia)" });
		const sel = body.createEl("select", { cls: "mp-rh-input", attr: { "aria-label": "Pilih latihan" } });
		sel.createEl("option", { text: "— pilih —", value: "" });
		for (const reg of [...new Set(RXS.map((x) => x.reg))]) { const og = sel.createEl("optgroup", { attr: { label: reg } }); for (const x of RXS.filter((y) => y.reg === reg)) og.createEl("option", { text: x.n, value: x.id }); }
		sel.onchange = () => { if (!sel.value) return; r.items.push({ x: sel.value, d: "3x10" }); sel.value = ""; save(h); draw(); };
		const row = body.createDiv("mp-rh-row");
		dsBtn(row, "Selesai", { icon: "check", variant: "primary", on: () => { close(); h.renderPage(); } });
		dsBtn(row, "Hapus rutinitas", { icon: "trash-2", variant: "danger", on: async () => { if (await dsConfirm(h.contentEl, { title: "Hapus rutinitas?", message: r.t, confirm: "Hapus", danger: true })) { s.rut = s.rut.filter((x) => x.id !== r.id); save(h); close(); h.renderPage(); } } });
	});
}
function progView(h: HubView, el: HTMLElement, p: Prog) {
	const s = S(h);
	const back = el.createEl("button", { cls: "mp-rh-back", attr: { type: "button" } }); ic(back, "arrow-left"); back.createSpan({ text: "Semua program" });
	back.onclick = () => { OPEN = {}; h.renderPage(); };
	const hd = el.createDiv("mp-rh-phead"); hd.style.setProperty("--c", p.col);
	const pi = hd.createDiv("mp-rh-pic is-lg"); ic(pi, p.ic);
	const ht = hd.createDiv(); ht.createDiv({ cls: "g", text: p.grp }); ht.createEl("h2", { text: p.t }); ht.createEl("p", { text: p.sum });
	const acts = el.createDiv("mp-rh-row mp-rh-acts");
	let phi = Math.min(OPEN.ph ?? 0, p.ph.length - 1);
	const isMine = s.prog === p.id;
	dsBtn(acts, isMine ? "Program aktif saya ✓" : "Jadikan program aktif saya", { icon: "target", variant: isMine ? "soft" : "primary", on: () => { s.prog = p.id; s.ph = phi; s.start = Date.now(); save(h); new Notice("Program aktif: " + p.t); h.renderPage(); } });
	dsBtn(acts, "Berikan ke pasien", { icon: "user-plus", on: () => assign(h, p, phi) });
	dsBtn(acts, "Cetak PDF", { icon: "printer", on: () => void handout(h, p, phi) });
	dsBtn(acts, "Bagikan teks", { icon: "share-2", on: () => share(p, phi) });
	note(el, "red", "Tanda bahaya — hentikan & rujuk", p.red);
	note(el, "amber", "Perhatian", p.pre);
	const tabs = el.createDiv({ cls: "mp-rh-phtabs", attr: { role: "tablist", "aria-label": "Fase" } });
	const pane = el.createDiv("mp-rh-phase");
	const draw = () => {
		tabs.empty(); pane.empty();
		p.ph.forEach((ph, i) => { const b = tabs.createEl("button", { cls: "mp-rh-phtab" + (i === phi ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(i === phi) } }); b.createSpan({ cls: "n", text: `Fase ${i + 1}` }); b.createSpan({ cls: "t", text: ph.t }); b.createSpan({ cls: "w", text: ph.wk }); b.onclick = () => { phi = i; OPEN.ph = i; draw(); }; });
		const ph = p.ph[phi];
		const g = pane.createDiv("mp-rh-grid2");
		const gl = g.createDiv("mp-rh-box"); gl.createDiv({ cls: "mp-rh-lbl", text: "Tujuan" }); const ul = gl.createEl("ul"); ph.goal.forEach((x) => ul.createEl("li", { text: x }));
		const gr = g.createDiv("mp-rh-box"); gr.createDiv({ cls: "mp-rh-lbl", text: "Kriteria naik fase" }); gr.createEl("p", { text: ph.go });
		if (ph.aero) pane.createDiv({ cls: "mp-rh-aero", text: "Aerobik: " + ph.aero });
		const list = pane.createDiv("mp-rh-exlist");
		ph.ex.forEach(([id, d], i) => {
			const r = RX_BY.get(id);
			const row = list.createEl("button", { cls: "mp-rh-exrow", attr: { type: "button" } });
			row.createSpan({ cls: "no", text: String(i + 1) });
			thumb(row, r);
			const t = row.createDiv("t"); t.createDiv({ cls: "n", text: r?.n ?? id }); t.createDiv({ cls: "d", text: doseText(d) + (r ? " · " + r.eq : "") });
			ic(row, "chevron-right", "mp-rh-chev");
			row.onclick = () => rxDrawer(h, id, d);
		});
		const mins = Math.round(ph.ex.reduce((a, [, d]) => a + doseSecs(d, s.rest), 0) / 60);
		const r2 = pane.createDiv("mp-rh-row");
		dsBtn(r2, `Mulai sesi fase ${phi + 1} (±${mins} menit)`, { icon: "play", variant: "primary", size: "lg", on: () => openPlayer(h, { title: `${p.t} · ${ph.t}`, items: ph.ex.map(([x, dd]) => ({ x, d: dd })), src: "prog", ref: p.id, ph: phi }) });
	};
	draw();
	const ed = sec(el, "Edukasi", "message-circle-heart"); const ul = ed.createEl("ul", { cls: "mp-rh-ul" }); p.edu.forEach((x) => ul.createEl("li", { text: x }));
	const rf = sec(el, "Rujukan pedoman", "book-marked"); const ol = rf.createEl("ol", { cls: "mp-rh-ul is-ref" }); p.ref.forEach((x) => ol.createEl("li", { text: x }));
	if (!libCached()) void loadLib(h.plugin, undefined, false).then((l) => { if (l && el.isConnected) h.renderPage(); });
}
function progText(p: Prog, phi: number, who = ""): string {
	const ph = p.ph[phi];
	const L = [`*Program latihan: ${p.t}*`, who ? `Untuk: ${who}` : "", `Fase ${phi + 1}: ${ph.t} (${ph.wk})`, "", ...ph.ex.map(([id, d], i) => { const r = RX_BY.get(id); return `${i + 1}. ${r?.n ?? id} — ${doseText(d)}\n   ${(r?.st ?? []).join(" ")}`; }), ph.aero ? `\nAerobik: ${ph.aero}` : "", "", "Hentikan & hubungi dokter bila:", ...p.red.map((x) => "• " + x), "", "— MedPro · Rehab & Olahraga"];
	return L.filter((x, i) => x !== "" || L[i - 1] !== "").join("\n");
}
function share(p: Prog, phi: number) {
	const txt = progText(p, phi);
	void navigator.clipboard?.writeText(txt).then(() => new Notice("Teks program disalin")).catch(() => undefined);
	window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank");
}
function assign(h: HubView, p: Prog, phi: number) {
	const s = S(h);
	dsDrawer(h.contentEl, "Berikan ke pasien", (body, close) => {
		body.addClass("mp-rh-form");
		body.createDiv({ cls: "mp-rh-sub", text: `${p.t} · fase ${phi + 1} (${p.ph[phi].t})` });
		const nm = body.createEl("input", { cls: "mp-rh-input", type: "text", attr: { placeholder: "Nama/inisial pasien", "aria-label": "Nama pasien", list: "mp-rh-pts" } });
		const dl = body.createEl("datalist", { attr: { id: "mp-rh-pts" } });
		try { const pts = (cppt(h) as unknown as { patients?: { name?: string }[] }).patients ?? []; for (const x of pts.slice(0, 50)) if (x.name) dl.createEl("option", { attr: { value: x.name } }); } catch { /* */ }
		const nt = body.createEl("input", { cls: "mp-rh-input", type: "text", attr: { placeholder: "Catatan (mis. 3×/minggu, kontrol 2 minggu)", "aria-label": "Catatan" } });
		const row = body.createDiv("mp-rh-row");
		dsBtn(row, "Simpan & cetak PDF", { icon: "printer", variant: "primary", on: () => { const name = nm.value.trim() || "Pasien"; s.pts.push({ id: uid(), name, prog: p.id, ph: phi, t: Date.now(), note: nt.value.trim() }); save(h); close(); void handout(h, p, phi, name, nt.value.trim()); } });
		dsBtn(row, "Simpan saja", { icon: "check", on: () => { s.pts.push({ id: uid(), name: nm.value.trim() || "Pasien", prog: p.id, ph: phi, t: Date.now(), note: nt.value.trim() }); save(h); close(); new Notice("Disimpan"); } });
	});
}
async function handout(h: HubView, p: Prog, phi: number, who = "", extra = "") {
	try {
		const ph = p.ph[phi];
		const c = newPdf("a4"); const { doc, W, M } = c; const CW = W - 2 * M;
		const need = (n: number) => { if (c.y + n > c.H - 16) { doc.addPage(); c.y = M; } };
		const H = cppt(h).header;
		kop(c, H.faskes || "Program Latihan", [H.unit, H.addr].filter(Boolean), tglIndoLong());
		c.y += para(c, `Program latihan: ${p.t}`, M, CW, 15, "bold") + 1;
		c.y += para(c, `Fase ${phi + 1} dari ${p.ph.length}: ${ph.t} (${ph.wk})${who ? " · Untuk: " + who : ""}`, M, CW, 10.5) + 1;
		if (extra) c.y += para(c, "Catatan: " + extra, M, CW, 10, "italic") + 1;
		c.y += para(c, p.sum, M, CW, 9.5) + 3;
		c.y += para(c, "Tujuan: " + ph.goal.join("; ") + ". Naik fase bila: " + ph.go + ".", M, CW, 9.5) + 3;
		ph.ex.forEach(([id, d], i) => {
			const r = RX_BY.get(id); if (!r) return;
			const txt = r.st.map((x, k) => `${k + 1}) ${x}`).join("  ");
			need(24);
			doc.setDrawColor(203, 213, 225); doc.setFillColor(248, 250, 252);
			c.y += para(c, `${i + 1}. ${r.n}   —   ${doseText(d)}`, M, CW, 11, "bold") + 0.8;
			c.y += para(c, txt, M + 4, CW - 4, 9.5) + 0.6;
			if (r.cue) c.y += para(c, "Catatan: " + r.cue, M + 4, CW - 4, 8.8, "italic") + 0.6;
			c.y += 2.4;
		});
		if (ph.aero) { need(12); c.y += para(c, "Aerobik: " + ph.aero, M, CW, 9.5, "bold") + 3; }
		need(20); c.y += para(c, "Hentikan latihan & hubungi dokter bila:", M, CW, 10.5, "bold") + 1;
		for (const x of p.red) { need(8); c.y += para(c, "• " + x, M + 3, CW - 3, 9.3) + 0.6; }
		c.y += 2; need(14);
		for (const x of p.pre) { need(8); c.y += para(c, "• " + x, M + 3, CW - 3, 9) + 0.5; }
		c.y += 3; need(10);
		c.y += para(c, "Lakukan pemanasan 5 menit sebelum dan pendinginan setelah latihan. Nyeri ringan yang mereda dalam 24 jam masih wajar.", M, CW, 8.5, "italic");
		footerPages(c, "MedPro · Rehab & Olahraga");
		await savePdf(h.plugin, c, normalizePath(`${h.plugin.data.settings.noteFolder || "MedPro"}/Rehab`), `Program ${p.t}${who ? " - " + who : ""}`);
	} catch (e) { new Notice("Gagal membuat PDF: " + (e as Error).message); }
}

// ==================================================================== DETAIL LATIHAN
function rxDrawer(h: HubView, id: string, dose?: string) {
	const r = RX_BY.get(id); if (!r) return;
	dsDrawer(h.contentEl, r.n, (body) => {
		body.addClass("mp-rh-det");
		const lib = libCached();
		const le = r.r && lib ? lib.by.get(r.r) : undefined;
		poseViewer(body, lib, le, KIND_IC[r.k]);
		const chips = body.createDiv("mp-rh-chips");
		for (const t of [r.reg, r.k[0].toUpperCase() + r.k.slice(1), ["", "Mudah", "Sedang", "Lanjut"][r.lv], r.eq]) chips.createSpan({ cls: "mp-rh-tag", text: t });
		if (dose) body.createDiv({ cls: "mp-rh-dosebig", text: doseText(dose) });
		body.createDiv({ cls: "mp-rh-lbl", text: "Cara melakukan" });
		const ol = body.createEl("ol", { cls: "mp-rh-steps" }); r.st.forEach((x) => ol.createEl("li", { text: x }));
		if (r.cue) body.createDiv({ cls: "mp-rh-cue", text: r.cue });
		const row = body.createDiv("mp-rh-row");
		dsBtn(row, "Coba sekarang", { icon: "play", variant: "primary", on: () => openPlayer(h, { title: r.n, items: [{ x: id, d: dose || "2x10" }], src: "satu", ref: id }) });
		dsBtn(row, "Bacakan", { icon: "volume-2", on: () => speak(r.n, r.st.join(". "), body) });
		dsBtn(row, "Tambah ke rutinitas", { icon: "bookmark-plus", on: () => addToRoutine(h, id, dose || "3x10") });
		if (le) { const more = body.createEl("details", { cls: "mp-rh-more" }); more.createEl("summary", { text: "Detail dari pustaka (bahasa Inggris, RepDB)" }); libDetail(h, more, le, lib!, true); }
		if (!lib) void loadLib(h.plugin, undefined, false).then((l) => { if (l && body.isConnected && r.r) { const v = body.querySelector(".mp-rh-pose"); if (v) { const nv = document.createElement("div"); poseViewer(nv, l, l.by.get(r.r), KIND_IC[r.k]); v.replaceWith(nv.firstChild as Node); } } });
	});
}
function addToRoutine(h: HubView, x: string, d: string) {
	const s = S(h);
	dsDrawer(h.contentEl, "Tambah ke rutinitas", (body, close) => {
		body.addClass("mp-rh-form");
		body.createDiv({ cls: "mp-rh-sub", text: itemName(x) + " · " + doseText(d) });
		for (const r of s.rut) { const b = body.createEl("button", { cls: "mp-rh-li is-btn", attr: { type: "button" } }); b.createDiv({ cls: "mp-rh-li-t", text: r.t }); b.createSpan({ cls: "mp-rh-sub", text: r.items.length + " latihan" }); b.onclick = () => { r.items.push({ x, d }); r.upd = Date.now(); save(h); close(); new Notice("Ditambahkan ke " + r.t); }; }
		dsBtn(body, "Rutinitas baru", { icon: "plus", variant: "primary", on: () => { s.rut.push({ id: uid(), t: "Rutinitas " + (s.rut.length + 1), items: [{ x, d }], upd: Date.now() }); save(h); close(); new Notice("Rutinitas baru dibuat"); } });
	});
}
function libDetail(h: HubView, host: HTMLElement, e: LibEx, lib: Lib, inner = false) {
	if (!inner) poseViewer(host, lib, e);
	const chips = host.createDiv("mp-rh-chips");
	for (const t of [CAT[e.cat], DIFF[e.diff], e.eq.map(eqName).join(", "), e.mech ? MECH[e.mech] : "", e.force ? FORCE[e.force] : "", e.uni ? "Satu sisi" : "", e.body ? BODY[e.body] : "", ...(e.mp ?? []).map((m) => PATTERN[m] ?? m)].filter(Boolean)) chips.createSpan({ cls: "mp-rh-tag", text: t as string });
	const mus = host.createDiv("mp-rh-mus");
	const mrow = (title: string, list: string[]) => { if (!list.length) return; mus.createDiv({ cls: "mp-rh-lbl", text: title }); const r = mus.createDiv("mp-rh-mus-r"); for (const m of list) { const c = r.createDiv("mp-rh-mus-c"); const u = musImg(lib, m); if (u) c.createEl("img", { attr: { src: u, alt: "" } }); c.createSpan({ text: MUS[m] ?? m.replace(/_/g, " ") }); } };
	mrow("Otot utama", e.pm); mrow("Otot pendukung", e.sm);
	const safe = e.tags.filter((t) => SAFE[t]); if (safe.length) { const r = host.createDiv("mp-rh-chips"); for (const t of safe) { const c = r.createSpan({ cls: "mp-rh-tag is-green" }); ic(c, "shield-check"); c.createSpan({ text: SAFE[t] }); } }
	if (e.goals.length) host.createDiv({ cls: "mp-rh-sub", text: "Tujuan: " + e.goals.map((g) => GOAL[g] ?? g).join(", ") });
	if (e.ds) { host.createDiv({ cls: "mp-rh-lbl", text: "Deskripsi (EN)" }); host.createEl("p", { cls: "mp-rh-en", text: e.ds, attr: { lang: "en" } }); }
	if (e.ins?.length) { host.createDiv({ cls: "mp-rh-lbl", text: "Langkah (EN, RepDB)" }); const ol = host.createEl("ol", { cls: "mp-rh-steps mp-rh-en", attr: { lang: "en" } }); e.ins.forEach((x) => ol.createEl("li", { text: x })); }
	if (e.tips?.length) { host.createDiv({ cls: "mp-rh-lbl", text: "Tips (EN)" }); const ul = host.createEl("ul", { cls: "mp-rh-en", attr: { lang: "en" } }); e.tips.forEach((x) => ul.createEl("li", { text: x })); }
	if (e.al?.length) host.createDiv({ cls: "mp-rh-sub", text: "Nama lain: " + e.al.join(", ") });
	if (e.met) {
		const s = S(h); const box = host.createDiv("mp-rh-box");
		box.createDiv({ cls: "mp-rh-lbl", text: `Perkiraan energi · ${fmt(e.met, 1)} MET` });
		const r = box.createDiv("mp-rh-grid2"); const kg = numField(r, "Berat badan (kg)", s.kg, 20, 300); const mn = numField(r, "Durasi (menit)", 10, 1, 300);
		const o = box.createDiv("mp-rh-out"); const u = () => o.setText(`≈ ${fmt(kcalPerMin(e.met!, +kg.value || 60) * (+mn.value || 0))} kkal`); kg.oninput = u; mn.oninput = u; u();
	}
	if (e.vg && !inner) {
		const sib = lib.ex.filter((x) => x.vg === e.vg && x.id !== e.id).slice(0, 8);
		if (sib.length) { host.createDiv({ cls: "mp-rh-lbl", text: "Variasi" }); const g = host.createDiv("mp-rh-chips"); for (const x of sib) { const b = g.createEl("button", { cls: "mp-rh-chip", text: x.n, attr: { type: "button" } }); b.onclick = () => libDrawer(h, x); } }
	}
	if (e.url) { const a = host.createEl("a", { cls: "mp-rh-ext", text: "Lihat animasi 3D di movekit.com ↗", href: e.url, attr: { target: "_blank", rel: "noopener" } }); a.title = "Situs MoveKit (pratinjau berwatermark, di luar MedPro)"; }
}
function libDrawer(h: HubView, e: LibEx) {
	const lib = libCached(); if (!lib) return;
	dsDrawer(h.contentEl, e.n, (body) => {
		body.addClass("mp-rh-det");
		libDetail(h, body, e, lib);
		const row = body.createDiv("mp-rh-row");
		const d = e.cat === "stretching" ? "2x30d" : e.cat === "cardio" ? "1x10m" : "3x10";
		dsBtn(row, "Coba sekarang", { icon: "play", variant: "primary", on: () => openPlayer(h, { title: e.n, items: [{ x: "lib:" + e.id, d }], src: "satu", ref: e.id }) });
		dsBtn(row, "Tambah ke rutinitas", { icon: "bookmark-plus", on: () => addToRoutine(h, "lib:" + e.id, d) });
	});
}

// ==================================================================== PUSTAKA
function library(h: HubView, el: HTMLElement) {
	const seg = el.createDiv("mp-rh-seg is-wide");
	for (const [v, l] of [["rx", `Latihan rehab MedPro (${RXS.length}, bahasa Indonesia)`], ["lib", "Pustaka lengkap (1.185 latihan)"]] as const) {
		const b = seg.createEl("button", { cls: "mp-rh-segb" + (LIBMODE === v ? " is-on" : ""), text: l, attr: { type: "button" } });
		b.onclick = () => { LIBMODE = v; h.renderPage(); };
	}
	if (LIBMODE === "rx") return rxLibrary(h, el);
	const host = el.createDiv();
	const lib = libCached();
	if (lib) return libBrowser(h, host, lib);
	const st = host.createDiv("mp-rh-pack");
	ic(st, "package");
	st.createEl("h3", { text: "Pustaka latihan bergambar" });
	st.createEl("p", { text: "708 latihan berilustrasi (pose awal & puncak, otot, alat, instruksi) dari RepDB + 477 latihan metadata MoveKit. Diunduh sekali (±8 MB) dari rilis GitHub MedPro, lalu dapat dipakai tanpa internet." });
	const msg = st.createDiv({ cls: "mp-rh-sub", text: "Memeriksa paket di folder plugin…" });
	const row = st.createDiv("mp-rh-row");
	void loadLib(h.plugin, undefined, false).then((l) => {
		if (l) { if (host.isConnected) h.renderPage(); return; }
		msg.setText("Paket belum terpasang di perangkat ini.");
		dsBtn(row, "Unduh pustaka (±8 MB)", { icon: "download", variant: "primary", on: () => { msg.setText("Mengunduh…"); void loadLib(h.plugin, (t) => msg.setText(t)).then((x) => { if (x) { new Notice("Pustaka latihan terpasang ✓"); h.renderPage(); } }); } });
		dsBtn(row, "Impor file .bin", { icon: "upload", on: () => importLib(h.plugin, (ok) => { new Notice(ok ? "Pustaka latihan terpasang ✓" : "File tidak valid"); if (ok) h.renderPage(); }) });
	});
}
function rxLibrary(h: HubView, el: HTMLElement) {
	const q = el.createEl("input", { cls: "mp-rh-input mp-rh-search", type: "search", attr: { placeholder: "Cari latihan rehab: lutut, bahu, napas, keseimbangan…", "aria-label": "Cari latihan rehab" } });
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		const f = fold(q.value);
		for (const reg of [...new Set(RXS.map((x) => x.reg))]) {
			const list = RXS.filter((x) => x.reg === reg && (!f || fold(x.n + " " + x.reg + " " + x.k + " " + x.eq + " " + x.st.join(" ")).includes(f)));
			if (!list.length) continue;
			out.createDiv({ cls: "mp-rh-lbl is-reg", text: `${reg} · ${list.length}` });
			const g = out.createDiv("mp-rh-cards");
			for (const x of list) {
				const b = g.createEl("button", { cls: "mp-rh-card", attr: { type: "button" } });
				thumb(b, x, "mp-rh-cimg");
				b.createDiv({ cls: "n", text: x.n });
				b.createDiv({ cls: "s", text: `${x.k} · ${x.eq}` });
				b.onclick = () => rxDrawer(h, x.id);
			}
		}
		if (!out.childElementCount) dsEmpty(out, "search-x", "Tidak ditemukan", "Coba kata lain.");
	};
	q.oninput = draw; draw();
	if (!libCached()) void loadLib(h.plugin, undefined, false).then((l) => { if (l && el.isConnected) draw(); });
}
function libBrowser(h: HubView, el: HTMLElement, lib: Lib) {
	const top = el.createDiv("mp-rh-libtop");
	const q = top.createEl("input", { cls: "mp-rh-input mp-rh-search", type: "search", attr: { placeholder: "Cari: squat, dada, tanpa alat, kettlebell…", "aria-label": "Cari latihan" } });
	q.value = LIBQ.q;
	const sel = (label: string, opts: [string, string][], key: keyof LibQuery) => {
		const s = top.createEl("select", { cls: "mp-rh-input", attr: { "aria-label": label } });
		for (const [v, l] of opts) s.createEl("option", { text: l, value: v });
		s.value = String(LIBQ[key]); s.onchange = () => { (LIBQ as unknown as Record<string, string>)[key] = s.value; LIBN = 36; draw(); };
	};
	sel("Kategori", [["", "Semua kategori"], ...Object.entries(CAT)], "cat");
	sel("Alat", [["", "Semua alat"], ...EQ_GROUPS], "eg");
	sel("Tingkat", [["", "Semua tingkat"], ...Object.entries(DIFF)], "diff");
	sel("Keamanan", [["", "Semua"], ...Object.entries(SAFE)], "safe");
	sel("Sumber", [["", "Semua sumber"], ["repdb", "RepDB (bergambar)"], ["mk", "MoveKit (metadata)"]], "src");
	const rb = top.createEl("button", { cls: "mp-rh-chip" + (LIBQ.rehab ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(LIBQ.rehab) } }); ic(rb, "heart-handshake"); rb.createSpan({ text: "Ramah rehab" });
	rb.onclick = () => { LIBQ.rehab = !LIBQ.rehab; rb.toggleClass("is-on", LIBQ.rehab); rb.setAttr("aria-pressed", String(LIBQ.rehab)); LIBN = 36; draw(); };
	const mg = el.createDiv({ cls: "mp-rh-musgrid", attr: { role: "group", "aria-label": "Pilih kelompok otot" } });
	for (const g of GROUPS) {
		const b = mg.createEl("button", { cls: "mp-rh-musb" + (LIBQ.grp === g.id ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(LIBQ.grp === g.id) } });
		const u = musImg(lib, g.img); if (u) b.createEl("img", { attr: { src: u, alt: "" } });
		b.createSpan({ text: g.t });
		b.onclick = () => { LIBQ.grp = LIBQ.grp === g.id ? "" : g.id; mg.querySelectorAll(".mp-rh-musb").forEach((x) => { const on = x === b && LIBQ.grp === g.id; x.toggleClass("is-on", on); x.setAttr("aria-pressed", String(on)); }); LIBN = 36; draw(); };
	}
	const count = el.createDiv({ cls: "mp-rh-sub", attr: { "aria-live": "polite" } });
	const grid = el.createDiv("mp-rh-cards");
	const more = el.createDiv("mp-rh-row is-center");
	let t = 0;
	q.oninput = () => { window.clearTimeout(t); t = window.setTimeout(() => { LIBQ.q = q.value; LIBN = 36; draw(); }, 160); };
	function draw() {
		const res = search(lib, LIBQ);
		count.setText(`${res.length.toLocaleString("id-ID")} latihan`);
		grid.empty(); more.empty();
		if (!res.length) { dsEmpty(grid, "search-x", "Tidak ada latihan yang cocok", "Kurangi filter atau ganti kata kunci."); return; }
		for (const e of res.slice(0, LIBN)) {
			const b = grid.createEl("button", { cls: "mp-rh-card" + (e.src === "mk" ? " is-mk" : ""), attr: { type: "button" } });
			const im = b.createDiv("mp-rh-cimg"); const u = exImg(lib, e); if (u) im.createEl("img", { attr: { src: u, alt: "", loading: "lazy" } }); else { im.addClass("is-icon"); ic(im, "dumbbell"); }
			b.createDiv({ cls: "n", text: e.n });
			b.createDiv({ cls: "s", text: [e.grp.map((g) => GROUPS.find((x) => x.id === g)?.t).filter(Boolean).slice(0, 2).join(", "), e.eq.map(eqName).join(", ")].filter(Boolean).join(" · ") });
			b.createSpan({ cls: "mp-rh-lv is-" + e.diff, text: DIFF[e.diff] ?? "" });
			b.onclick = () => libDrawer(h, e);
		}
		if (res.length > LIBN) dsBtn(more, `Muat lagi (${res.length - LIBN} tersisa)`, { icon: "chevrons-down", on: () => { LIBN += 48; draw(); } });
	}
	draw();
}

// ==================================================================== PEMUTAR SESI
interface PlayOpts { title: string; items: Item[]; src: string; ref?: string; ph?: number }
export function openPlayer(h: HubView, o: PlayOpts) {
	const s = S(h);
	const items = o.items.filter((i) => (i.x.startsWith("lib:") ? true : RX_BY.has(i.x)));
	if (!items.length) { new Notice("Tidak ada latihan untuk dimainkan"); return; }
	const ov = h.contentEl.createDiv({ cls: "mp-rh-player", attr: { role: "dialog", "aria-modal": "true", "aria-label": "Pemutar sesi: " + o.title } });
	let wake: { release: () => Promise<void> } | null = null;
	try { void (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((w) => (wake = w)).catch(() => undefined); } catch { /* */ }
	let i = 0, set = 1, side = 0, phase: "pre" | "work" | "rest" | "done" = "pre", left = 0, run = false, started = false, timer = 0, p0 = 0, done = 0;
	const t0 = Date.now(); let aerSec = 0;
	const lib0 = libCached();
	if (!lib0) void loadLib(h.plugin, undefined, false).then(() => { if (ov.isConnected) draw(); });
	const cur = () => items[i];
	const meta = (it: Item) => { const d = parseDose(it.d); if (it.x.startsWith("lib:")) { const e = libCached()?.by.get(it.x.slice(4)); return { n: e?.n ?? it.x.slice(4), st: e?.ins ?? [], cue: "", le: e, kind: e?.cat === "cardio" ? "aerobik" : "penguatan", d }; } const r = RX_BY.get(it.x)!; return { n: r.n, st: r.st, cue: r.cue ?? "", le: r.r ? libCached()?.by.get(r.r) : undefined, kind: r.k, d }; };
	const close = async (ask = true) => {
		if (ask && phase !== "pre" && phase !== "done" && !(await dsConfirm(h.contentEl, { title: "Akhiri sesi?", message: "Kemajuan sesi ini tidak disimpan.", confirm: "Akhiri", danger: true }))) return;
		window.clearInterval(timer); ov.remove(); void wake?.release().catch(() => undefined); document.removeEventListener("keydown", key, true);
	};
	const key = (e: KeyboardEvent) => { if (!ov.isConnected) return; if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); void close(); } else if (e.key === " " && phase === "work") { e.preventDefault(); primary(); } };
	document.addEventListener("keydown", key, true);
	const tick = () => {
		if (!run) return;
		left--;
		if (left <= 3 && left > 0) play("click");
		if (left <= 0) { run = false; window.clearInterval(timer); play("chime"); if (phase === "work") finishSet(); else if (phase === "rest") { started = false; phase = "work"; draw(); } return; }
		const tv = ov.querySelector(".mp-rh-ptime"); if (tv) tv.setText(mmss(left));
		const bar = ov.querySelector<HTMLElement>(".mp-rh-pbar2 > i"); if (bar) bar.style.width = ((1 - left / Math.max(1, Number(bar.dataset.total))) * 100) + "%";
	};
	const startTimer = (secs: number) => { left = secs; run = true; window.clearInterval(timer); timer = window.setInterval(tick, 1000); };
	const workSecs = () => { const d = parseDose(cur().d); return d.unit === "mnt" ? d.reps * 60 : d.unit === "dtk" ? d.reps : 0; };
	function finishSet() {
		started = false;
		const m = meta(cur()); const d = m.d;
		if (m.kind === "aerobik") aerSec += workSecs() || 60;
		if (d.side && side === 0) { side = 1; phase = "work"; play("flip"); draw(); return; }
		side = 0;
		if (set < d.sets) { set++; phase = "rest"; draw(); startTimer(s.rest); return; }
		done++; set = 1;
		if (i < items.length - 1) { i++; phase = "rest"; draw(); startTimer(Math.max(s.rest, 20)); return; }
		phase = "done"; play("victory"); draw();
	}
	function primary() {
		if (phase !== "work") return;
		const w = workSecs();
		if (w) {
			if (!run && started && left > 0) { run = true; window.clearInterval(timer); timer = window.setInterval(tick, 1000); draw(); return; }
			if (!run) { started = true; startTimer(w); draw(); return; }
			run = false; window.clearInterval(timer); draw(); return;
		}
		finishSet();
	}
	const mmss = (x: number) => `${Math.floor(x / 60)}:${String(Math.max(0, x) % 60).padStart(2, "0")}`;
	function draw() {
		ov.empty();
		const top = ov.createDiv("mp-rh-ptop");
		const x = top.createEl("button", { cls: "mp-rh-ibtn is-light", attr: { type: "button", "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = () => void close();
		const tt = top.createDiv("mp-rh-ptt"); tt.createDiv({ cls: "t", text: o.title }); tt.createDiv({ cls: "s", text: phase === "done" ? "Selesai" : `Latihan ${i + 1} dari ${items.length}` });
		const pb = ov.createDiv("mp-rh-pbar"); pb.createEl("i").style.width = ((phase === "done" ? items.length : i) / items.length) * 100 + "%";
		const main = ov.createDiv("mp-rh-pmain");
		if (phase === "pre") {
			main.createEl("h2", { text: "Siap mulai?" });
			main.createDiv({ cls: "mp-rh-sub", text: `${items.length} latihan · ±${Math.round(items.reduce((a, it) => a + doseSecs(it.d, s.rest), 0) / 60)} menit · istirahat ${s.rest} detik` });
			scale(main, "Nyeri saat ini (0–10)", p0, (v) => (p0 = v));
			const rr = main.createDiv("mp-rh-row is-center");
			for (const r of [15, 30, 45, 60, 90]) { const b = rr.createEl("button", { cls: "mp-rh-chip" + (s.rest === r ? " is-on" : ""), text: `Istirahat ${r} dtk`, attr: { type: "button" } }); b.onclick = () => { s.rest = r; save(h); draw(); }; }
			const list = main.createDiv("mp-rh-plist");
			items.forEach((it) => { const m = meta(it); const r = list.createDiv("mp-rh-li"); r.createDiv({ cls: "mp-rh-li-t", text: m.n }); r.createSpan({ cls: "mp-rh-sub", text: doseText(it.d) }); });
			const go = dsBtn(main, "Mulai", { icon: "play", variant: "primary", size: "lg", on: () => { phase = "work"; play("click"); draw(); } }); go.focus();
			return;
		}
		if (phase === "done") {
			const mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
			main.createEl("h2", { text: "Sesi selesai! 🎉" });
			main.createDiv({ cls: "mp-rh-sub", text: `${done} dari ${items.length} latihan · ${mins} menit` });
			let rpe = 4, p1 = p0;
			scale(main, "Seberapa berat? (Borg CR10: 0 = istirahat, 10 = maksimal)", rpe, (v) => (rpe = v));
			scale(main, "Nyeri sekarang (0–10)", p1, (v) => (p1 = v));
			const nt = main.createEl("input", { cls: "mp-rh-input", type: "text", attr: { placeholder: "Catatan (opsional)", "aria-label": "Catatan sesi" } });
			const row = main.createDiv("mp-rh-row is-center");
			dsBtn(row, "Simpan ke jurnal", { icon: "check", variant: "primary", size: "lg", on: () => {
				const aer = Math.round(aerSec / 60);
				s.log.push({ id: uid(), t: Date.now(), title: o.title, src: o.src, ref: o.ref, ph: o.ph, min: mins, aer, lt: 0, str: items.some((it) => !["aerobik", "napas"].includes(meta(it).kind)), rpe, p0, p1, note: nt.value.trim() || undefined, done, total: items.length });
				save(h); arenaAddXp(h, 10 + done * 2); confetti(ov); new Notice("Sesi tersimpan · +" + (10 + done * 2) + " XP");
				window.setTimeout(() => { void close(false); if (h.page === "mrehab" || h.page === "med") h.renderPage(); }, 900);
			} });
			dsBtn(row, "Tutup", { on: () => void close(false) });
			if (p1 - p0 >= 3 || p1 >= 7) note(main, "amber", "Nyeri meningkat bermakna", ["Turunkan dosis/rentang gerak pada sesi berikutnya", "Bila nyeri tidak mereda dalam 24 jam atau disertai tanda bahaya, konsultasikan ke dokter/fisioterapis"]);
			return;
		}
		const it = cur(), m = meta(it), d = m.d;
		if (phase === "rest") {
			main.addClass("is-rest");
			main.createDiv({ cls: "mp-rh-kick", text: "ISTIRAHAT" });
			main.createDiv({ cls: "mp-rh-ptime", text: mmss(left) });
			main.createDiv({ cls: "mp-rh-sub", text: set > 1 ? `Berikutnya: ${m.n} · set ${set}/${d.sets}` : `Berikutnya: ${m.n} · ${doseText(it.d)}` });
			const nb = main.createDiv("mp-rh-pnext"); thumb(nb, m.le ?? RX_BY.get(it.x));
			const row = main.createDiv("mp-rh-row is-center");
			dsBtn(row, "+15 detik", { icon: "plus", on: () => { left += 15; const tv = ov.querySelector(".mp-rh-ptime"); if (tv) tv.setText(mmss(left)); } });
			dsBtn(row, "Lewati istirahat", { icon: "skip-forward", variant: "primary", on: () => { run = false; started = false; window.clearInterval(timer); phase = "work"; draw(); } });
			return;
		}
		poseViewer(main, libCached(), m.le, KIND_IC[m.kind] ?? "dumbbell");
		main.createEl("h2", { cls: "mp-rh-pname", text: m.n });
		const info = main.createDiv("mp-rh-pinfo");
		info.createSpan({ cls: "mp-rh-tag is-strong", text: `Set ${set}/${d.sets}` });
		if (d.side) info.createSpan({ cls: "mp-rh-tag is-amber", text: side === 0 ? "Sisi kanan" : "Sisi kiri" });
		info.createSpan({ cls: "mp-rh-tag", text: d.unit === "rep" ? `${d.reps} repetisi${d.hold ? ` · tahan ${d.hold} dtk` : ""}` : d.unit === "dtk" ? `tahan ${d.reps} detik` : `${d.reps} menit` });
		const w = workSecs();
		if (w) {
			main.createDiv({ cls: "mp-rh-ptime", text: mmss(started ? left : w) });
			const b2 = main.createDiv("mp-rh-pbar2"); const ii = b2.createEl("i"); ii.dataset.total = String(w); ii.style.width = started ? ((1 - left / w) * 100) + "%" : "0%";
		}
		const steps = main.createEl("details", { cls: "mp-rh-more" }); steps.createEl("summary", { text: "Cara melakukan" });
		const ol = steps.createEl("ol", { cls: "mp-rh-steps" }); m.st.forEach((z) => ol.createEl("li", { text: z }));
		if (m.cue) steps.createDiv({ cls: "mp-rh-cue", text: m.cue });
		const ctl = ov.createDiv("mp-rh-pctl");
		const prev = ctl.createEl("button", { cls: "mp-rh-ibtn is-light", attr: { type: "button", "aria-label": "Latihan sebelumnya" } }); setIcon(prev, "skip-back"); prev.disabled = i === 0;
		prev.onclick = () => { run = false; started = false; window.clearInterval(timer); i = Math.max(0, i - 1); set = 1; side = 0; draw(); };
		const big = ctl.createEl("button", { cls: "mp-rh-pbig", attr: { type: "button" } });
		ic(big, w ? (run ? "pause" : "play") : "check");
		big.createSpan({ text: w ? (run ? "Jeda" : started ? "Lanjutkan" : "Mulai timer") : d.side && side === 0 ? "Selesai sisi kanan" : "Selesai set" });
		big.onclick = primary;
		const sp = ctl.createEl("button", { cls: "mp-rh-ibtn is-light", attr: { type: "button", "aria-label": "Bacakan langkah" } }); setIcon(sp, "volume-2"); sp.onclick = () => speak(m.n, m.st.join(". "), ov);
		const nx = ctl.createEl("button", { cls: "mp-rh-ibtn is-light", attr: { type: "button", "aria-label": "Lewati latihan" } }); setIcon(nx, "skip-forward");
		nx.onclick = () => { run = false; started = false; window.clearInterval(timer); set = 1; side = 0; if (i < items.length - 1) { i++; phase = "work"; } else phase = "done"; draw(); };
		big.focus();
	}
	draw();
}
function scale(parent: HTMLElement, label: string, val: number, on: (v: number) => void) {
	parent.createDiv({ cls: "mp-rh-lbl", text: label });
	const row = parent.createDiv({ cls: "mp-rh-scale", attr: { role: "radiogroup", "aria-label": label } });
	for (let v = 0; v <= 10; v++) {
		const b = row.createEl("button", { cls: "mp-rh-sc" + (v === val ? " is-on" : ""), text: String(v), attr: { type: "button", role: "radio", "aria-checked": String(v === val) } });
		b.style.setProperty("--h", String(130 - v * 13));
		b.onclick = () => { on(v); row.querySelectorAll("button").forEach((x) => { x.toggleClass("is-on", x === b); x.setAttr("aria-checked", String(x === b)); }); };
	}
}

// ==================================================================== RESEP LATIHAN (FITT-VP)
const CONDS: [string, string, string][] = [["ht", "Hipertensi", "ht"], ["dm", "Diabetes", "dm"], ["jantung", "Penyakit jantung", "jantung"], ["paru", "PPOK/asma", "paru"], ["obes", "Obesitas", "obes"], ["osteo", "Osteoporosis", "osteoporosis"], ["oa", "Osteoartritis", "oa"], ["hamil", "Hamil", "hamil"], ["kanker", "Kanker", "onko"]];
function prescription(h: HubView, el: HTMLElement) {
	const s = S(h), f = s.fitt;
	const c = sec(el, "Data pasien", "user-round");
	const g = c.createDiv("mp-rh-grid3");
	const age = numField(g, "Usia (tahun)", f.age, 5, 110), kg = numField(g, "BB (kg)", f.kg, 20, 300), cm = numField(g, "TB (cm)", f.cm, 80, 230), hr = numField(g, "Denyut istirahat (x/mnt)", f.hr, 30, 140);
	const sx = c.createDiv("mp-rh-seg");
	for (const [v, l] of [["l", "Laki-laki"], ["p", "Perempuan"]] as const) { const b = sx.createEl("button", { cls: "mp-rh-segb" + (f.sex === v ? " is-on" : ""), text: l, attr: { type: "button" } }); b.onclick = () => { f.sex = v; sx.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === b)); calc(); }; }
	const tg = (label: string, k: "bb" | "act" | "sym") => { const b = c.createEl("label", { cls: "mp-rh-check" }); const i = b.createEl("input", { type: "checkbox" }); i.checked = f[k]; b.createSpan({ text: label }); i.onchange = () => { f[k] = i.checked; calc(); }; };
	tg("Rutin berolahraga ≥ 30 menit intensitas sedang, ≥ 3×/minggu selama ≥ 3 bulan", "act");
	tg("Ada gejala saat aktivitas (nyeri dada, sesak tidak wajar, pusing/pingsan, berdebar, klaudikasio, edema tungkai)", "sym");
	tg("Minum penyekat beta", "bb");
	c.createDiv({ cls: "mp-rh-lbl", text: "Kondisi penyerta" });
	const cc = c.createDiv("mp-rh-chips");
	for (const [id, l] of CONDS) { const b = cc.createEl("button", { cls: "mp-rh-chip" + (f.cond.includes(id) ? " is-on" : ""), text: l, attr: { type: "button", "aria-pressed": String(f.cond.includes(id)) } }); b.onclick = () => { f.cond = f.cond.includes(id) ? f.cond.filter((x) => x !== id) : [...f.cond, id]; b.toggleClass("is-on", f.cond.includes(id)); b.setAttr("aria-pressed", String(f.cond.includes(id))); calc(); }; }
	const out = el.createDiv();
	for (const i of [age, kg, cm, hr]) i.oninput = () => calc();
	function calc() {
		f.age = +age.value || f.age; f.kg = +kg.value || f.kg; f.cm = +cm.value || f.cm; f.hr = +hr.value || f.hr; s.kg = f.kg; save(h);
		out.empty();
		const cmr = f.cond.some((x) => ["ht", "dm", "jantung"].includes(x));
		// skrining ACSM
		const scr = f.sym ? ["red", "Hentikan/tunda latihan dan dapatkan izin medis terlebih dahulu (ada gejala).", ""] as const
			: !f.act && cmr ? ["amber", "Disarankan izin medis sebelum mulai latihan. Setelah itu mulai intensitas ringan–sedang dan naikkan bertahap.", ""] as const
			: f.act && cmr ? ["amber", "Boleh melanjutkan intensitas sedang. Izin medis dianjurkan sebelum naik ke intensitas berat.", ""] as const
			: !f.act ? ["green", "Tidak perlu izin medis. Mulai ringan–sedang lalu naikkan bertahap.", ""] as const
			: ["green", "Lanjutkan latihan sedang–berat dan naikkan bertahap.", ""] as const;
		note(out, scr[0], "Skrining pra-partisipasi (algoritme ACSM)", [scr[1], "Penyakit kardiovaskular, metabolik (diabetes) atau ginjal yang diketahui mengubah rekomendasi; hipertensi saja dinilai klinis."]);
		const mx = Math.round(208 - 0.7 * f.age), hrr = mx - f.hr, z = (p: number) => Math.round(f.hr + (hrr * p) / 100);
		const zc = sec(out, "Zona intensitas", "heart-pulse", `Denyut maksimal (Tanaka) ${mx} x/mnt · cadangan denyut ${hrr} x/mnt (Karvonen)`);
		const tb = zc.createEl("table", { cls: "mp-rh-table" });
		const tr = (cells: string[], th = false) => { const r = tb.createEl("tr"); for (const x of cells) r.createEl(th ? "th" : "td", { text: x }); };
		tr(["Intensitas", "% cadangan denyut", "Denyut target", "RPE 6–20", "CR10", "Uji bicara"], true);
		tr(["Ringan", "30–39%", `${z(30)}–${z(39)}`, "9–11", "2", "Bisa bernyanyi"]);
		tr(["Sedang", "40–59%", `${z(40)}–${z(59)}`, "12–13", "3–4", "Bisa bicara, tidak bisa bernyanyi"]);
		tr(["Berat", "60–89%", `${z(60)}–${z(89)}`, "14–17", "5–6", "Hanya beberapa kata"]);
		if (f.bb) zc.createDiv({ cls: "mp-rh-note is-amber", text: "Penyekat beta menumpulkan respons denyut — gunakan RPE 12–13 (sedang) dan uji bicara, bukan denyut target." });
		const fc = sec(out, "Resep FITT-VP", "clipboard-list", "Frekuensi · Intensitas · Waktu · Tipe · Volume · Progresi");
		const lansia = f.age >= 65;
		const rows: [string, string, string, string, string][] = [
			["Aerobik", "3–5 hari/minggu", "Sedang (40–59%) atau berat (60–89%)", "150–300 mnt sedang atau 75–150 mnt berat per minggu", "Jalan cepat, sepeda, renang, senam"],
			["Kekuatan", "2–3 hari/minggu (tidak berturut-turut)", lansia || !f.act ? "40–50% 1RM (pemula/lansia) → 60–70%" : "60–70% 1RM (RPE 5–6/10)", "8–10 latihan otot besar, 1–3 set × 8–12 repetisi", "Beban bebas, band, berat badan, mesin"],
			["Kelenturan", "≥ 2–3 hari/minggu", "Sampai terasa tegang ringan", lansia ? "Tahan 30–60 detik, 2–4 kali" : "Tahan 10–30 detik, 2–4 kali", "Peregangan statis/dinamis otot utama"],
			["Neuromotor/keseimbangan", lansia ? "≥ 3 hari/minggu (wajib untuk lansia)" : "2–3 hari/minggu", "—", "20–30 menit", "Latihan keseimbangan, tai chi, yoga"],
		];
		const t2 = fc.createEl("table", { cls: "mp-rh-table" });
		const r0 = t2.createEl("tr"); for (const x of ["Komponen", "Frekuensi", "Intensitas", "Waktu/volume", "Tipe"]) r0.createEl("th", { text: x });
		for (const r of rows) { const rr = t2.createEl("tr"); for (const x of r) rr.createEl("td", { text: x }); }
		fc.createDiv({ cls: "mp-rh-sub", text: "Progresi: naikkan durasi dahulu, lalu frekuensi, terakhir intensitas — sekitar 5–10% per minggu. Kurangi waktu duduk; aktivitas apa pun lebih baik daripada tidak sama sekali (WHO 2020)." });
		for (const id of f.cond) {
			const p = PROG_BY.get(CONDS.find((x) => x[0] === id)?.[2] ?? ""); if (!p) continue;
			const n = out.createDiv("mp-rh-note is-blue"); const hd = n.createDiv("mp-rh-note-h"); ic(hd, p.ic); hd.createSpan({ text: p.t });
			const ul = n.createEl("ul"); for (const x of [...p.pre, ...p.red.slice(0, 1)]) ul.createEl("li", { text: x });
			const b = n.createEl("button", { cls: "mp-rh-link", text: "Buka program " + p.t + " →", attr: { type: "button" } }); b.onclick = () => openRehabProgram(h, p.id);
		}
		// kalori
		const kc = sec(out, "Perkiraan kalori aktivitas", "flame", `Untuk BB ${f.kg} kg · rumus MET × 3,5 × BB ÷ 200 (kkal/menit) · nilai MET perkiraan (Compendium of Physical Activities)`);
		const t3 = kc.createEl("table", { cls: "mp-rh-table" }); const h3 = t3.createEl("tr"); for (const x of ["Aktivitas", "MET", "30 menit", "60 menit"]) h3.createEl("th", { text: x });
		for (const [n, met] of [["Jalan santai (± 4 km/jam)", 3.0], ["Jalan cepat (± 5,6 km/jam)", 4.3], ["Lari 8 km/jam", 8.3], ["Bersepeda santai", 4.0], ["Bersepeda 19–22 km/jam", 8.0], ["Renang santai", 5.8], ["Senam aerobik", 7.3], ["Bulu tangkis rekreasi", 5.5], ["Futsal/sepak bola rekreasi", 7.0], ["Latihan beban sedang", 5.0], ["Yoga hatha", 2.5], ["Tai chi", 3.0]] as [string, number][]) {
			const r = t3.createEl("tr"); r.createEl("td", { text: n }); r.createEl("td", { text: fmt(met, 1) }); r.createEl("td", { text: fmt(kcalPerMin(met, f.kg) * 30) }); r.createEl("td", { text: fmt(kcalPerMin(met, f.kg) * 60) });
		}
		const bmi = f.kg / Math.pow(f.cm / 100, 2);
		kc.createDiv({ cls: "mp-rh-sub", text: `IMT ${fmt(bmi, 1)} kg/m² — ${bmi < 18.5 ? "berat badan kurang" : bmi < 23 ? "normal" : bmi < 25 ? "berat badan lebih (berisiko)" : bmi < 30 ? "obesitas I" : "obesitas II"} (klasifikasi Asia-Pasifik WHO)` });
		oneRM(out);
	}
	calc();
}
function oneRM(el: HTMLElement) {
	const c = sec(el, "Perkiraan 1RM & beban latihan", "dumbbell", "Masukkan beban dan jumlah repetisi maksimal (≤ 10) yang bisa dilakukan dengan teknik baik.");
	const g = c.createDiv("mp-rh-grid2");
	const w = numField(g, "Beban (kg)", 20, 1, 500, 0.5), r = numField(g, "Repetisi", 8, 1, 15);
	const out = c.createDiv();
	const u = () => {
		out.empty(); const W = +w.value || 0, R = Math.max(1, +r.value || 1);
		const ep = W * (1 + R / 30), br = R < 37 ? (W * 36) / (37 - R) : NaN, one = (ep + (isFinite(br) ? br : ep)) / 2;
		out.createDiv({ cls: "mp-rh-out", text: `1RM ≈ ${fmt(one, 1)} kg (Epley ${fmt(ep, 1)} · Brzycki ${fmt(br, 1)})` });
		const t = out.createEl("table", { cls: "mp-rh-table" }); const hh = t.createEl("tr"); for (const x of ["% 1RM", "Beban", "Tujuan"]) hh.createEl("th", { text: x });
		for (const [p, goal] of [[40, "Pemula/lansia, rehab awal"], [50, "Daya tahan otot"], [60, "Kekuatan pemula"], [70, "Hipertrofi/kekuatan"], [80, "Kekuatan (terlatih)"], [90, "Kekuatan maksimal (atlet)"]] as [number, string][]) { const tr = t.createEl("tr"); tr.createEl("td", { text: p + "%" }); tr.createEl("td", { text: fmt((one * p) / 100, 1) + " kg" }); tr.createEl("td", { text: goal }); }
	};
	w.oninput = u; r.oninput = u; u();
}

// ==================================================================== TES FUNGSIONAL
interface TestDef { k: string; t: string; ic: string; sub: string; build: (box: HTMLElement, done: (v: number, txt: string) => void) => void }
const STEADI: Record<"l" | "p", number[]> = { l: [14, 12, 12, 11, 10, 8, 7], p: [12, 11, 10, 10, 9, 8, 4] };
function tests(h: HubView, el: HTMLElement) {
	const s = S(h), f = s.fitt;
	const out = (box: HTMLElement, tone: "green" | "amber" | "red" | "blue", txt: string) => { box.querySelector(".mp-rh-res")?.remove(); const d = box.createDiv("mp-rh-res is-" + tone); d.setText(txt); };
	const sexSeg = (box: HTMLElement, on: () => void) => { const sg = box.createDiv("mp-rh-seg"); for (const [v, l] of [["l", "Laki-laki"], ["p", "Perempuan"]] as const) { const b = sg.createEl("button", { cls: "mp-rh-segb" + (f.sex === v ? " is-on" : ""), text: l, attr: { type: "button" } }); b.onclick = () => { f.sex = v; sg.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === b)); on(); }; } };
	const DEF: TestDef[] = [
		{ k: "6mwt", t: "Tes jalan 6 menit (6MWT)", ic: "footprints", sub: "Kapasitas fungsional — PPOK, gagal jantung, rehab", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid3"); const d = numField(g, "Jarak (m)", 400, 0, 1200), a = numField(g, "Usia", f.age, 18, 100), t = numField(g, "TB (cm)", f.cm, 100, 220), w = numField(g, "BB (kg)", f.kg, 25, 250);
			sexSeg(b, () => u());
			const u = () => { const age = +a.value, ht = +t.value, wt = +w.value, dist = +d.value; const pred = f.sex === "l" ? 7.57 * ht - 5.02 * age - 1.76 * wt - 309 : 2.11 * ht - 2.29 * wt - 5.78 * age + 667; const lln = pred - (f.sex === "l" ? 153 : 139); const pct = (dist / pred) * 100;
				const txt = `${fmt(dist)} m = ${fmt(pct)}% prediksi (${fmt(pred)} m; batas bawah normal ${fmt(lln)} m) · ${dist < lln ? "di bawah normal" : "dalam batas normal"}. Perubahan ≥ 30 m bermakna klinis (penyakit paru kronik).`;
				out(b, dist < lln ? "amber" : "green", txt); return txt; };
			for (const i of [d, a, t, w]) i.oninput = () => u(); u();
			dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+d.value, u()) });
		} },
		{ k: "tug", t: "Timed Up and Go (TUG)", ic: "timer", sub: "Risiko jatuh lansia — bangun dari kursi, jalan 3 m, kembali duduk", build: (b, done) => {
			const tm = stopwatch(b); const g = b.createDiv("mp-rh-grid2"); const v = numField(g, "Waktu (detik)", 10, 1, 120, 0.1);
			tm.onStop = (x) => { v.value = String(x); u(); };
			const u = () => { const x = +v.value; const txt = `${fmt(x, 1)} detik · ${x >= 12 ? "≥ 12 detik: risiko jatuh meningkat — lakukan penilaian jatuh lengkap" : "di bawah ambang risiko jatuh (12 detik)"}`; out(b, x >= 12 ? "amber" : "green", txt); return txt; };
			v.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+v.value, u()) });
		} },
		{ k: "30cst", t: "30-second chair stand", ic: "armchair", sub: "Kekuatan tungkai lansia (norma CDC STEADI usia 60–94)", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid2"); const n = numField(g, "Jumlah berdiri", 12, 0, 40), a = numField(g, "Usia", Math.max(60, f.age), 60, 94);
			sexSeg(b, () => u());
			const u = () => { const age = +a.value, x = +n.value; const idx = Math.min(6, Math.max(0, Math.floor((age - 60) / 5))); const cut = STEADI[f.sex][idx]; const low = x < cut; const txt = `${x} kali · ${low ? `di bawah rata-rata (< ${cut}) → risiko jatuh meningkat` : `rata-rata atau lebih (ambang ${cut})`}`; out(b, low ? "amber" : "green", txt); return txt; };
			n.oninput = () => u(); a.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+n.value, u()) });
		} },
		{ k: "5sts", t: "5× sit-to-stand", ic: "armchair", sub: "Performa fisik (AWGS 2019)", build: (b, done) => {
			const tm = stopwatch(b); const g = b.createDiv("mp-rh-grid2"); const v = numField(g, "Waktu 5 kali (detik)", 11, 1, 120, 0.1);
			tm.onStop = (x) => { v.value = String(x); u(); };
			const u = () => { const x = +v.value; const txt = `${fmt(x, 1)} detik · ${x >= 12 ? "≥ 12 detik: performa fisik rendah (curiga sarkopenia — nilai kekuatan genggam & massa otot)" : "normal (< 12 detik)"}`; out(b, x >= 12 ? "amber" : "green", txt); return txt; };
			v.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+v.value, u()) });
		} },
		{ k: "gait", t: "Kecepatan jalan", ic: "gauge", sub: "Jalan biasa 4–6 m (AWGS 2019 < 1,0 m/detik)", build: (b, done) => {
			const tm = stopwatch(b); const g = b.createDiv("mp-rh-grid2"); const d = numField(g, "Jarak (m)", 6, 2, 20, 0.5), t = numField(g, "Waktu (detik)", 6, 0.5, 120, 0.1);
			tm.onStop = (x) => { t.value = String(x); u(); };
			const u = () => { const v = +d.value / Math.max(0.1, +t.value); const txt = `${fmt(v, 2)} m/detik · ${v < 0.8 ? "< 0,8: sangat lambat (risiko disabilitas & jatuh tinggi)" : v < 1.0 ? "< 1,0: performa fisik rendah" : "normal"}`; out(b, v < 1 ? "amber" : "green", txt); return txt; };
			d.oninput = () => u(); t.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+d.value / Math.max(0.1, +t.value), u()) });
		} },
		{ k: "grip", t: "Kekuatan genggam", ic: "hand", sub: "Dinamometer, nilai terbaik (AWGS 2019: L < 28 kg, P < 18 kg)", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid2"); const v = numField(g, "Genggaman terbaik (kg)", 26, 1, 100, 0.5); sexSeg(b, () => u());
			const u = () => { const x = +v.value, cut = f.sex === "l" ? 28 : 18; const txt = `${fmt(x, 1)} kg · ${x < cut ? `rendah (< ${cut} kg) → kemungkinan sarkopenia` : "normal"}`; out(b, x < cut ? "amber" : "green", txt); return txt; };
			v.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => done(+v.value, u()) });
		} },
		{ k: "sppb", t: "Short Physical Performance Battery (SPPB)", ic: "list-checks", sub: "Keseimbangan + kecepatan jalan 4 m + 5× duduk-berdiri (0–12)", build: (b, done) => {
			const g = b.createDiv("mp-rh-grid3");
			const s1 = numField(g, "Kaki rapat (detik, maks 10)", 10, 0, 10), s2 = numField(g, "Semi-tandem (detik, maks 10)", 10, 0, 10), s3 = numField(g, "Tandem (detik, maks 10)", 10, 0, 10), gw = numField(g, "Jalan 4 m (detik; 0 = tidak mampu)", 4.5, 0, 60, 0.1), ch = numField(g, "5× duduk-berdiri (detik; 0 = tidak mampu)", 12, 0, 120, 0.1);
			const u = () => { const a = +s1.value >= 10 ? 1 : 0, bb = a && +s2.value >= 10 ? 1 : 0, c = a && bb ? (+s3.value >= 10 ? 2 : +s3.value >= 3 ? 1 : 0) : 0; const gt = +gw.value; const gs = !gt ? 0 : gt < 4.82 ? 4 : gt <= 6.2 ? 3 : gt <= 8.7 ? 2 : 1; const ct = +ch.value; const cs = !ct || ct > 60 ? 0 : ct <= 11.19 ? 4 : ct <= 13.69 ? 3 : ct <= 16.69 ? 2 : 1; const tot = a + bb + c + gs + cs;
				const txt = `SPPB ${tot}/12 (keseimbangan ${a + bb + c}, jalan ${gs}, kursi ${cs}) · ${tot <= 9 ? "≤ 9: performa fisik rendah (AWGS 2019)" : "baik"}`; out(b, tot <= 9 ? "amber" : "green", txt); return { tot, txt }; };
			for (const i of [s1, s2, s3, gw, ch]) i.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => { const r = u(); done(r.tot, r.txt); } });
		} },
		{ k: "sarcf", t: "SARC-F + lingkar betis", ic: "ruler", sub: "Penapisan sarkopenia di layanan primer", build: (b, done) => {
			const Q: [string, string[]][] = [["Kekuatan: kesulitan mengangkat/membawa beban 4,5 kg", ["Tidak", "Sedikit", "Banyak/tidak mampu"]], ["Bantuan berjalan: kesulitan berjalan melintasi ruangan", ["Tidak", "Sedikit", "Banyak/pakai alat/tidak mampu"]], ["Bangkit dari kursi/tempat tidur", ["Tidak", "Sedikit", "Banyak/perlu bantuan"]], ["Naik 10 anak tangga", ["Tidak", "Sedikit", "Banyak/tidak mampu"]], ["Jatuh dalam 1 tahun terakhir", ["Tidak pernah", "1–3 kali", "≥ 4 kali"]]];
			const ans = Q.map(() => 0);
			Q.forEach(([q, o], qi) => { b.createDiv({ cls: "mp-rh-lbl", text: q }); const sg = b.createDiv("mp-rh-seg"); o.forEach((l, k) => { const x = sg.createEl("button", { cls: "mp-rh-segb" + (k === 0 ? " is-on" : ""), text: `${l} (${k})`, attr: { type: "button" } }); x.onclick = () => { ans[qi] = k; sg.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === x)); u(); }; }); });
			const g = b.createDiv("mp-rh-grid2"); const cf = numField(g, "Lingkar betis (cm)", 34, 15, 60, 0.5); sexSeg(b, () => u());
			const u = () => { const sc = ans.reduce((a, x) => a + x, 0); const cut = f.sex === "l" ? 34 : 33; const lowC = +cf.value < cut; const calf = sc + (lowC ? 10 : 0); const pos = sc >= 4 || lowC || calf >= 11;
				const txt = `SARC-F ${sc}/10 · lingkar betis ${fmt(+cf.value, 1)} cm${lowC ? ` (< ${cut})` : ""} · SARC-CalF ${calf} → ${pos ? "positif: periksa kekuatan genggam/5× duduk-berdiri (kemungkinan sarkopenia)" : "negatif"}`; out(b, pos ? "amber" : "green", txt); return { sc, txt }; };
			cf.oninput = () => u(); u(); dsBtn(b, "Simpan hasil", { icon: "save", size: "sm", on: () => { const r = u(); done(r.sc, r.txt); } });
		} },
	];
	el.createDiv({ cls: "mp-rh-sub", text: "Ketuk tes untuk membuka. Stopwatch bawaan dapat dipakai langsung; hasil tersimpan di riwayat (ikut tersinkron)." });
	for (const d of DEF) {
		const det = el.createEl("details", { cls: "mp-rh-test" });
		const sm = det.createEl("summary"); const pi = sm.createDiv("mp-rh-pic"); ic(pi, d.ic); const tt = sm.createDiv(); tt.createDiv({ cls: "t", text: d.t }); tt.createDiv({ cls: "mp-rh-sub", text: d.sub });
		const last = s.tests.filter((x) => x.k === d.k).slice(-1)[0]; if (last) sm.createSpan({ cls: "mp-rh-tag", text: new Date(last.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
		let built = false;
		det.ontoggle = () => {
			if (!det.open || built) return; built = true;
			const box = det.createDiv("mp-rh-testb");
			d.build(box, (v, txt) => { s.tests.push({ id: uid(), t: Date.now(), k: d.k, v, txt }); save(h); arenaAddXp(h, 3); new Notice("Hasil tes disimpan"); hist(); });
			const hb = det.createDiv("mp-rh-hist");
			const hist = () => { hb.empty(); const L = s.tests.filter((x) => x.k === d.k).slice(-6).reverse(); if (!L.length) return; hb.createDiv({ cls: "mp-rh-lbl", text: "Riwayat" }); for (const x of L) { const r = hb.createDiv("mp-rh-li"); r.createDiv({ cls: "mp-rh-li-t", text: new Date(x.t).toLocaleDateString("id-ID") + " · " + x.txt }); const del = r.createEl("button", { cls: "mp-rh-ibtn", attr: { type: "button", "aria-label": "Hapus" } }); setIcon(del, "x"); del.onclick = () => { s.tests = s.tests.filter((y) => y.id !== x.id); save(h); hist(); }; } };
			hist();
		};
	}
	note(el, "blue", "Catatan", ["Diagnosis sarkopenia (AWGS 2019) memerlukan massa otot (DXA/BIA) bersama kekuatan genggam atau performa fisik.", "Lakukan tes dengan pengaman/pendamping untuk pasien berisiko jatuh."]);
}
function stopwatch(parent: HTMLElement): { onStop?: (secs: number) => void } {
	const api: { onStop?: (secs: number) => void } = {};
	const w = parent.createDiv("mp-rh-sw");
	const disp = w.createDiv({ cls: "mp-rh-sw-t", text: "0,0 dtk" });
	let t0 = 0, raf = 0;
	const b = w.createEl("button", { cls: "mp-rh-sw-b", attr: { type: "button" } }); ic(b, "play"); const lb = b.createSpan({ text: "Mulai stopwatch" });
	const loop = () => { disp.setText(fmt((performance.now() - t0) / 1000, 1) + " dtk"); raf = requestAnimationFrame(loop); };
	b.onclick = () => {
		if (!t0) { t0 = performance.now(); loop(); lb.setText("Berhenti"); b.addClass("is-run"); play("click"); return; }
		cancelAnimationFrame(raf); const secs = Math.round((performance.now() - t0) / 100) / 10; t0 = 0; lb.setText("Mulai lagi"); b.removeClass("is-run"); disp.setText(fmt(secs, 1) + " dtk"); play("chime"); api.onStop?.(secs);
	};
	return api;
}

// ==================================================================== JURNAL
function journal(h: HubView, el: HTMLElement) {
	const s = S(h);
	const top = el.createDiv("mp-rh-grid2");
	const tc = top.createDiv("mp-rh-box");
	tc.createDiv({ cls: "mp-rh-lbl", text: "Target aerobik mingguan" });
	const seg = tc.createDiv("mp-rh-seg");
	for (const v of [75, 150, 200, 300]) { const b = seg.createEl("button", { cls: "mp-rh-segb" + (s.target === v ? " is-on" : ""), text: `${v} mnt`, attr: { type: "button" } }); b.onclick = () => { s.target = v; save(h); h.renderPage(); }; }
	tc.createDiv({ cls: "mp-rh-sub", text: "WHO 2020: dewasa 150–300 menit sedang (atau 75–150 menit berat) per minggu + kekuatan ≥ 2 hari." });
	const ex = top.createDiv("mp-rh-box");
	ex.createDiv({ cls: "mp-rh-lbl", text: "Ekspor" });
	dsBtn(ex, "Simpan jurnal ke catatan", { icon: "file-down", on: () => void exportJournal(h) });
	// grafik 8 minggu
	const ch = sec(el, "Menit aerobik setara sedang · 8 minggu", "bar-chart-3");
	const W = 8, w0 = weekStart();
	const data = Array.from({ length: W }, (_, k) => { const ws = w0 - (W - 1 - k) * 7 * DAY; return { ws, ...weekStats(h, ws) }; });
	const max = Math.max(s.target, ...data.map((d) => d.aer), 1);
	const svgW = 560, svgH = 170, bw = svgW / W;
	const svg = svgEl("svg", { viewBox: `0 0 ${svgW} ${svgH + 24}`, class: "mp-rh-chart", role: "img", "aria-label": "Grafik menit aerobik per minggu" });
	const ty = svgH - (s.target / max) * (svgH - 10);
	data.forEach((d, k) => {
		const hgt = (d.aer / max) * (svgH - 10);
		svg.appendChild(svgEl("rect", { x: k * bw + bw * 0.2, y: svgH - hgt, width: bw * 0.6, height: Math.max(1, hgt), rx: 6, class: d.aer >= s.target ? "ok" : "bar" }));
		const tx = svgEl("text", { x: k * bw + bw / 2, y: svgH + 16, "text-anchor": "middle", class: "lbl" }); tx.textContent = new Date(d.ws).toLocaleDateString("id-ID", { day: "numeric", month: "short" }); svg.appendChild(tx);
		if (d.aer) { const v = svgEl("text", { x: k * bw + bw / 2, y: svgH - hgt - 4, "text-anchor": "middle", class: "val" }); v.textContent = String(d.aer); svg.appendChild(v); }
	});
	svg.appendChild(svgEl("line", { x1: 0, x2: svgW, y1: ty, y2: ty, class: "tgt" }));
	ch.appendChild(svg);
	ch.createDiv({ cls: "mp-rh-sub", text: `Garis putus = target ${s.target} menit. Sesi kekuatan minggu ini: ${weekStats(h).str} (target ≥ 2).` });
	// nyeri
	const pn = s.log.filter((x) => x.p0 !== undefined && x.p1 !== undefined).slice(-20);
	if (pn.length >= 2) {
		const pc = sec(el, "Tren nyeri (sebelum → sesudah sesi)", "activity");
		const pw = 560, ph = 140, step = pw / Math.max(1, pn.length - 1);
		const sv = svgEl("svg", { viewBox: `0 0 ${pw} ${ph + 10}`, class: "mp-rh-chart", role: "img", "aria-label": "Tren nyeri" });
		const path = (key: "p0" | "p1") => pn.map((x, k) => `${k ? "L" : "M"}${k * step},${ph - ((x[key] ?? 0) / 10) * (ph - 10) + 5}`).join(" ");
		sv.appendChild(svgEl("path", { d: path("p0"), class: "l0" })); sv.appendChild(svgEl("path", { d: path("p1"), class: "l1" }));
		pc.appendChild(sv);
		pc.createDiv({ cls: "mp-rh-sub", text: "Abu-abu = sebelum sesi · hijau = sesudah sesi (skala 0–10)." });
	}
	const lc = sec(el, "Riwayat sesi", "history");
	if (!s.log.length) dsEmpty(lc, "notebook-pen", "Belum ada catatan", "Selesaikan sesi atau catat aktivitas dari tab Hari ini.");
	for (const x of s.log.slice().reverse().slice(0, 60)) {
		const r = lc.createDiv("mp-rh-li");
		const t = r.createDiv("mp-rh-li-t"); t.createDiv({ cls: "n", text: x.title });
		t.createDiv({ cls: "s", text: [new Date(x.t).toLocaleString("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), `${x.min} mnt`, x.aer ? `${x.aer} mnt aerobik` : "", x.str ? "kekuatan" : "", x.rpe !== undefined ? `RPE ${x.rpe}` : "", x.p0 !== undefined ? `nyeri ${x.p0}→${x.p1}` : "", x.note ?? ""].filter(Boolean).join(" · ") });
		const del = r.createEl("button", { cls: "mp-rh-ibtn", attr: { type: "button", "aria-label": "Hapus catatan" } }); setIcon(del, "trash-2");
		del.onclick = async () => { if (await dsConfirm(h.contentEl, { title: "Hapus catatan sesi?", message: x.title, confirm: "Hapus", danger: true })) { s.log = s.log.filter((y) => y.id !== x.id); save(h); h.renderPage(); } };
	}
}
function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
	const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
	for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
	return e;
}
async function exportJournal(h: HubView) {
	const s = S(h);
	const rows = s.log.slice().reverse().map((x) => `| ${new Date(x.t).toLocaleString("id-ID")} | ${x.title.replace(/\|/g, "/")} | ${x.min} | ${x.aer} | ${x.str ? "ya" : ""} | ${x.rpe ?? ""} | ${x.p0 ?? ""}→${x.p1 ?? ""} | ${(x.note ?? "").replace(/\|/g, "/")} |`);
	const md = `# Jurnal latihan MedPro\n\nDiperbarui ${new Date().toLocaleString("id-ID")}\n\n| Waktu | Sesi | Menit | Aerobik | Kekuatan | RPE | Nyeri | Catatan |\n|---|---|---|---|---|---|---|---|\n${rows.join("\n")}\n`;
	const dir = normalizePath(`${h.plugin.data.settings.noteFolder || "MedPro"}/Rehab`), path = normalizePath(dir + "/Jurnal latihan.md");
	const v = h.plugin.app.vault;
	try {
		if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir).catch(() => undefined);
		const f = v.getAbstractFileByPath(path);
		if (f && "extension" in f) await v.modify(f as never, md); else await v.create(path, md);
		new Notice("Jurnal disimpan ke " + path);
	} catch (e) { new Notice("Gagal menyimpan: " + (e as Error).message); }
}

// ==================================================================== WIDGET BERANDA & TAUTAN PENYAKIT
export function rehabWidget(h: HubView, host: HTMLElement) {
	const s = S(h), w = weekStats(h);
	const c = host.createDiv("m7-card mp-rh-w");
	const hd = c.createDiv("m7-card-h"); ic(hd, "dumbbell", "m7-ic"); hd.createSpan({ cls: "m7-card-t", text: "Rehab & olahraga" });
	const go = hd.createEl("button", { cls: "m7-btn is-ghost is-sm m7-card-go", attr: { type: "button", "aria-label": "Buka Rehab & Olahraga", title: "Buka Rehab & Olahraga" } }); setIcon(go, "arrow-up-right"); go.onclick = () => h.navigate("mrehab");
	const b = c.createDiv("mp-rh-w-b");
	dsRing(b.createDiv("mp-rh-w-ring"), Math.min(1, w.aer / Math.max(1, s.target)), String(w.aer), `/${s.target} mnt`, { size: 92, color: "#0d9488", width: 9 });
	const t = b.createDiv("mp-rh-w-t");
	const P = s.prog ? PROG_BY.get(s.prog) : undefined;
	if (P) {
		const ph = P.ph[Math.min(s.ph, P.ph.length - 1)];
		t.createDiv({ cls: "n", text: P.t }); t.createDiv({ cls: "s", text: `Fase ${Math.min(s.ph, P.ph.length - 1) + 1} · ${ph.t} · ${ph.ex.length} latihan` });
		dsBtn(t, "Mulai sesi", { icon: "play", size: "sm", variant: "primary", on: () => openPlayer(h, { title: `${P.t} · ${ph.t}`, items: ph.ex.map(([x, d]) => ({ x, d })), src: "prog", ref: P.id, ph: s.ph }) });
	} else {
		t.createDiv({ cls: "n", text: "Bergerak hari ini" }); t.createDiv({ cls: "s", text: `${w.str}/2 sesi kekuatan · ${streakDays(h)} hari beruntun` });
		dsBtn(t, "Peregangan 10 menit", { icon: "play", size: "sm", variant: "primary", on: () => openPlayer(h, { title: QUICK[0].t, items: QUICK[0].items.map(([x, d]) => ({ x, d })), src: "cepat", ref: QUICK[0].id }) });
	}
	const row = c.createDiv("mp-rh-row");
	dsBtn(row, "Catat aktivitas", { icon: "plus", size: "sm", on: () => logActivity(h) });
	dsBtn(row, "Program", { icon: "clipboard-list", size: "sm", variant: "ghost", on: () => { TAB = "program"; OPEN = {}; h.navigate("mrehab"); } });
}
/** Tombol program rehab di halaman penyakit (bila ada program yang cocok). */
export function rehabDiseaseLinks(h: HubView, host: HTMLElement, dz: string) {
	const ps = progForDisease(dz); if (!ps.length) return;
	const box = host.createDiv("mp-rh-dz");
	ic(box, "dumbbell");
	box.createSpan({ cls: "t", text: "Rehab & latihan:" });
	for (const p of ps) { const b = box.createEl("button", { cls: "mp-rh-chip", text: p.t, attr: { type: "button" } }); b.onclick = () => openRehabProgram(h, p.id); }
}
