/**
 * Bagian Medis v19: panduan golongan obat (farmakologi), antidot & keracunan, kuis farmakologi,
 * dan kalkulator klinis tambahan (ekuivalensi steroid, konversi opioid, skor klinis).
 */
import { catatJawab } from "./f9/dasar";
import { Notice } from "obsidian";
import { pregCat } from "./f-preg";
import type { HubView } from "./hub-view";
import { DRUGS, Drug, IX, SEV_INFO } from "./med-data";
import { Patient, isRate, num, perKgUnit, range } from "./med-engine";
import { ANTIDOTES, CLASSES, CLASS_GROUPS, DrugClass, OPIOIDS, SCORES, STEROIDS } from "./med-ref";
import { UKM } from "./ukm-farma";
import { fst } from "./obat-x";
import { allDrugs, catOf, disclaimer, drugById, field, hero, list, med, openDrug, section, setObatMode, seg, toNum } from "./medis";
import { play } from "./sound";
import { CALCS, antidoteCalcs } from "./med-antidot";
import { btn, confetti } from "./util";
import { moaDiagram } from "./obat/mekanisme";

// ================================================================ util
const shuffle = <T>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pickOne = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

export function membersOf(c: DrugClass, all: Drug[] = DRUGS): Drug[] {
	return all.filter((d) => c.ids?.includes(d.id) || d.tags.some((t) => c.tags?.includes(t)));
}
/** Golongan utama sebuah obat (id eksplisit didahulukan, lalu tag sesuai urutan daftar). */
export function classOfDrug(d: Drug): DrugClass | undefined {
	return CLASSES.find((c) => c.ids?.includes(d.id)) ?? CLASSES.find((c) => d.tags.some((t) => c.tags?.includes(t)));
}

// ================================================================ 1. FARMAKOLOGI (golongan obat)
let openCls: string | null = null;
let clsQ = "";
let clsGroup = "";
/** 7.5: tampilan penjelajah golongan — kartu, pohon, atau peta (mindmap) */
let clsView: "kartu" | "pohon" | "peta" = "kartu";
export function openClass(hub: HubView, id: string) { openCls = id; if (hub.page === "medclass") hub.renderPage(); else hub.navigate("medclass"); }

export function renderMedClass(hub: HubView, el: HTMLElement) {
	const all = allDrugs(hub.plugin);
	const cur = openCls ? CLASSES.find((c) => c.id === openCls) : undefined;
	if (cur) return classDetail(hub, el, cur, all);
	hero(el, "Farmakologi · Golongan Obat", "Mekanisme kerja, prototipe, indikasi, efek samping khas, dan mutiara klinis tiap golongan — terhubung ke database obat.", "📚", (t) => {
		const st = t.createDiv("mp-md-hero-stats");
		const s = (v: string, l: string) => { const x = st.createDiv("mp-md-hstat"); x.createDiv({ cls: "mp-md-hstat-v", text: v }); x.createDiv({ cls: "mp-md-hstat-l", text: l }); };
		s(String(CLASSES.length), "golongan");
		s(String(new Set(CLASSES.flatMap((c) => membersOf(c, all).map((d) => d.id))).size), "obat terhubung");
	});
	const bar = el.createDiv("mp-md-bar");
	const box = bar.createDiv("mp-md-search mp-grow");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari golongan, mekanisme, atau efek samping… (mis. “kanal kalsium”, “QT”, “hiperkalemia”)" } });
	inp.value = clsQ;
	btn(bar, { text: "Kuis golongan", icon: "target", cls: "mp-btn-sm", onClick: () => { QZ.mode = "gol"; QZ.cls = ""; resetQuiz(); hub.navigate("medquiz"); } });
	const chips = el.createDiv("mp-md-chips");
	const mk = (id: string, label: string) => {
		const c = chips.createEl("button", { cls: "mp-md-chip" + (clsGroup === id ? " is-on" : "") });
		c.style.setProperty("--c", "#8b5cf6");
		c.setText(label);
		c.onclick = () => { clsGroup = id; chips.querySelectorAll(".mp-md-chip").forEach((x) => x.removeClass("is-on")); c.addClass("is-on"); draw(); };
	};
	mk("", "✨ Semua");
	for (const g of CLASS_GROUPS) if (CLASSES.some((c) => c.group === g)) mk(g, g);
	const vw = bar.createDiv("mp-k-seg mp-cls-view"); vw.setAttr("role", "radiogroup"); vw.setAttr("aria-label", "Tampilan golongan");
	for (const [id, l] of [["kartu", "Kartu"], ["pohon", "Pohon"], ["peta", "Peta"]] as const) { const b = vw.createEl("button", { cls: "mp-k-seg-b" + (clsView === id ? " is-on" : ""), text: l, attr: { type: "button", role: "radio", "aria-checked": String(clsView === id) } }); b.onclick = () => { clsView = id; vw.querySelectorAll(".mp-k-seg-b").forEach((x) => { x.toggleClass("is-on", x === b); x.setAttr("aria-checked", String(x === b)); }); draw(); }; }
	const grid = el.createDiv("mp-md-clsgrid");
	const draw = () => {
		grid.empty(); grid.toggleClass("is-tree", clsView === "pohon"); grid.toggleClass("is-map", clsView === "peta");
		const s = clsQ.trim().toLowerCase();
		const hit = (c: DrugClass) => !s || [c.name, c.mech, c.proto, c.pearl, ...c.use, ...c.ae, ...c.caution].some((x) => x.toLowerCase().includes(s)) || membersOf(c, all).some((d) => d.name.toLowerCase().includes(s));
		const list2 = CLASSES.filter((c) => (!clsGroup || c.group === clsGroup) && hit(c));
		if (!list2.length) { grid.createDiv({ cls: "mp-md-empty", text: "Tidak ada golongan yang cocok." }); return; }
		if (clsView === "pohon") return clsTree(hub, grid, list2, all, !!s);
		if (clsView === "peta") return clsMap(hub, grid, list2, all, (g) => { clsGroup = g; chips.querySelectorAll(".mp-md-chip").forEach((x, i) => x.toggleClass("is-on", (i === 0 && !g) || x.textContent === g)); draw(); });
		list2.forEach((c, i) => {
			const card = grid.createEl("button", { cls: "mp-md-clscard" });
			card.style.setProperty("--c", c.color);
			card.style.animationDelay = `${Math.min(i, 20) * 0.03}s`;
			const top = card.createDiv("mp-md-clscard-top");
			top.createSpan({ cls: "mp-md-clscard-ic", text: c.icon });
			top.createSpan({ cls: "mp-md-mini", text: c.group });
			card.createDiv({ cls: "mp-md-dcard-name", text: c.name });
			card.createDiv({ cls: "mp-small mp-muted", text: `Prototipe: ${c.proto}` });
			card.createDiv({ cls: "mp-md-clscard-mech", text: c.mech });
			const n = membersOf(c, all).length;
			card.createDiv({ cls: "mp-small mp-md-clscard-n", text: `💊 ${n} obat di database` });
			card.onclick = () => { openCls = c.id; hub.renderPage(); };
		});
	};
	inp.oninput = () => { clsQ = inp.value; draw(); };
	draw();
	disclaimer(el);
}

/** Pohon: kelompok → golongan → obat (data golongan & anggota dari database). */
function clsTree(hub: HubView, host: HTMLElement, list2: DrugClass[], all: Drug[], open: boolean) {
	for (const g of CLASS_GROUPS) {
		const cs = list2.filter((c) => c.group === g); if (!cs.length) continue;
		const n = new Set(cs.flatMap((c) => membersOf(c, all).map((d) => d.id))).size;
		const det = host.createEl("details", { cls: "mp-cls-tg" }); det.open = open || !!clsGroup || list2.length <= 12; det.style.setProperty("--c", cs[0].color);
		const sm = det.createEl("summary"); sm.createSpan({ cls: "t", text: g }); sm.createSpan({ cls: "n", text: `${cs.length} golongan · ${n} obat` });
		const ul = det.createDiv("mp-cls-tl");
		for (const c of cs) {
			const ms = membersOf(c, all), r = ul.createDiv("mp-cls-tc"); r.style.setProperty("--c", c.color);
			const h = r.createEl("button", { cls: "mp-cls-tch", attr: { type: "button", title: c.mech } }); h.createSpan({ cls: "i", text: c.icon }); const tx = h.createSpan("x"); tx.createSpan({ cls: "t", text: c.name }); tx.createSpan({ cls: "s", text: `Prototipe: ${c.proto}` }); h.createSpan({ cls: "n", text: String(ms.length) });
			h.onclick = () => { openCls = c.id; hub.renderPage(); };
			if (ms.length) { const dl = r.createDiv("mp-cls-td"); for (const d of ms.slice(0, 14)) { const b = dl.createEl("button", { cls: "mp-cls-dr", text: d.name, attr: { type: "button" } }); b.onclick = () => openDrug(hub, d.id); } if (ms.length > 14) dl.createSpan({ cls: "mp-cls-more", text: `+${ms.length - 14} lainnya` }); }
		}
	}
}
/** Peta (mindmap) radial: tanpa filter = kelompok di sekeliling pusat; dengan kelompok = golongan di sekeliling kelompok. */
function clsMap(hub: HubView, host: HTMLElement, list2: DrugClass[], all: Drug[], pickGroup: (g: string) => void) {
	const nN = clsGroup ? list2.length : CLASS_GROUPS.filter((g) => list2.some((c) => c.group === g)).length, two = nN > 11;
	const NS = "http://www.w3.org/2000/svg", W = two ? 980 : 780, H = two ? 660 : 520, cx = W / 2, cy = H / 2;
	const el = (p: Element, t: string, a: Record<string, string | number>) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); p.appendChild(e); return e; };
	const wrap = host.createDiv("mp-cls-map"), svg = el(wrap, "svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Peta golongan obat" }) as SVGSVGElement;
	type N = { label: string; sub: string; color: string; on: () => void };
	const center = clsGroup || "Golongan obat";
	const nodes: N[] = clsGroup
		? list2.map((c) => ({ label: c.name, sub: `${membersOf(c, all).length} obat`, color: c.color, on: () => { openCls = c.id; hub.renderPage(); } }))
		: CLASS_GROUPS.filter((g) => list2.some((c) => c.group === g)).map((g) => { const cs = list2.filter((c) => c.group === g); return { label: g, sub: `${cs.length} golongan`, color: cs[0].color, on: () => pickGroup(g) }; });
	// 7.5: satu elips bila sedikit; dua elips berselang-seling bila banyak agar simpul tidak bertumpuk
	const n = nodes.length, outer = two ? Math.ceil(n / 2) : n;
	nodes.forEach((nd, i) => {
		const inner = two && i >= outer, k = inner ? i - outer : i, m = inner ? n - outer : outer;
		const a = ((k + (inner ? 0.5 : 0)) / m) * Math.PI * 2 - Math.PI / 2, rx = (W / 2 - 86) * (inner ? 0.58 : 1), ry = (H / 2 - 42) * (inner ? 0.6 : 1);
		const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
		el(svg, "path", { d: `M${cx} ${cy} Q${(cx + x) / 2 + Math.sin(a) * 30} ${(cy + y) / 2 - Math.cos(a) * 30} ${x} ${y}`, fill: "none", stroke: nd.color, "stroke-width": 2.5, opacity: 0.45 });
		const g = el(svg, "g", { class: "mp-cls-node", tabindex: 0, role: "button", "aria-label": `${nd.label}, ${nd.sub}` });
		const lab = nd.label.length > 19 ? nd.label.slice(0, 18) + "…" : nd.label, w = Math.max(92, lab.length * 6.9 + 22);
		el(g, "rect", { x: x - w / 2, y: y - 22, width: w, height: 44, rx: 22, fill: nd.color, opacity: 0.95 });
		const t1 = el(g, "text", { x, y: y - 3, "text-anchor": "middle", fill: "#fff", "font-size": 12.5, "font-weight": 700 }); t1.textContent = lab;
		const t2 = el(g, "text", { x, y: y + 13, "text-anchor": "middle", fill: "#fff", "font-size": 10.5, opacity: 0.9 }); t2.textContent = nd.sub;
		el(g, "title", {}).textContent = nd.label;
		g.addEventListener("click", nd.on); g.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") { e.preventDefault(); nd.on(); } });
	});
	const cg = el(svg, "g", { class: "mp-cls-center" + (clsGroup ? " is-back" : ""), tabindex: clsGroup ? 0 : -1, role: clsGroup ? "button" : "img" });
	el(cg, "circle", { cx, cy, r: 64, fill: "url(#mpclsg)" });
	const df = el(svg, "defs", {}), lg = el(df, "linearGradient", { id: "mpclsg", x1: 0, y1: 0, x2: 1, y2: 1 }); el(lg, "stop", { offset: 0, "stop-color": "#6366f1" }); el(lg, "stop", { offset: 1, "stop-color": "#a855f7" });
	const words = center.split(" "), lines: string[] = []; for (const w of words) { if (lines.length && (lines[lines.length - 1] + " " + w).length <= 14) lines[lines.length - 1] += " " + w; else lines.push(w); }
	lines.slice(0, 3).forEach((l, i, A) => { const t = el(cg, "text", { x: cx, y: cy + (i - (A.length - 1) / 2) * 15 + 4, "text-anchor": "middle", fill: "#fff", "font-size": 13, "font-weight": 800 }); t.textContent = l; });
	if (clsGroup) { const t = el(cg, "text", { x: cx, y: cy + 44, "text-anchor": "middle", fill: "#fff", "font-size": 10, opacity: 0.85 }); t.textContent = "‹ semua kelompok"; cg.addEventListener("click", () => pickGroup("")); }
	window.requestAnimationFrame(() => { if (wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; });
	wrap.createDiv({ cls: "mp-k-hint", text: clsGroup ? "Klik golongan untuk membuka mekanisme, indikasi, dan daftar obatnya." : "Klik kelompok untuk melihat golongan di dalamnya." });
}

function classDetail(hub: HubView, el: HTMLElement, c: DrugClass, all: Drug[]) {
	const head = el.createDiv("mp-md-dhead");
	head.style.setProperty("--c", c.color);
	const top = head.createDiv("mp-md-dhead-top");
	btn(top, { icon: "arrow-left", text: "Semua golongan", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { openCls = null; hub.renderPage(); } });
	top.createDiv("mp-grow");
	btn(top, { text: "Kuis golongan ini", icon: "target", cls: "mp-btn-sm", onClick: () => { QZ.mode = "mix"; QZ.cls = c.id; resetQuiz(); hub.navigate("medquiz"); } });
	const main = head.createDiv("mp-md-dhead-main");
	main.createDiv("mp-md-pill").createSpan({ text: c.icon });
	const info = main.createDiv("mp-grow");
	info.createDiv({ cls: "mp-md-dhead-cat", text: c.group });
	info.createEl("h1", { text: c.name });
	info.createDiv({ cls: "mp-md-dhead-cls", text: `Prototipe: ${c.proto}` });
	const g = el.createDiv("mp-md-two mp-mt");
	section(g, "⚙️", "Mekanisme kerja", "is-teal").createDiv({ cls: "mp-md-p", text: c.mech });
	try { const mh = createDiv(); if (moaDiagram(mh, c)) g.before(mh.firstElementChild as HTMLElement); } catch (e) { console.error(e); }
	list(section(g, "🎯", "Penggunaan klinis"), c.use);
	list(section(g, "🤒", "Efek samping khas", "is-amber"), c.ae);
	list(section(g, "⚠️", "Perhatian & interaksi", "is-red"), c.caution);
	const pe = section(el, "💡", "Mutiara klinis", "is-pink mp-mt");
	pe.createDiv({ cls: "mp-md-p mp-md-pearl", text: c.pearl });
	const uk = UKM[c.id];
	if (uk) {
		const u = section(el, "🎓", "Ringkas UKMPPD", "is-teal mp-mt mp-ukm");
		if (uk.mn) u.createDiv({ cls: "mp-ukm-mn", text: `🧠 ${uk.mn}` });
		const ol = u.createEl("ol", { cls: "mp-ukm-pts" }); for (const t of uk.pts) ol.createEl("li", { text: t });
	}
	// uji diri: kartu balik
	const qz = section(el, "🃏", "Uji diri — ketuk kartu untuk membuka jawaban", "mp-mt");
	const fg = qz.createDiv("mp-ukm-flips");
	for (const [q, a2] of [["Mekanisme kerja?", c.mech], ["Efek samping khas?", c.ae.slice(0, 4).join(" · ")], ["Perhatian & interaksi penting?", c.caution.slice(0, 3).join(" · ")], ["Prototipe & penggunaan?", `${c.proto} — ${c.use.slice(0, 3).join(" · ")}`]] as const) {
		const f = fg.createEl("button", { cls: "mp-ukm-flip" });
		const inner = f.createDiv("mp-ukm-in"); inner.createDiv({ cls: "mp-ukm-front", text: `❓ ${q}` }); inner.createDiv({ cls: "mp-ukm-back", text: a2 });
		f.onclick = () => f.toggleClass("is-flip", !f.hasClass("is-flip"));
	}
	const mem = membersOf(c, all);
	if (mem.length >= 2) { const cb = qz.createEl("button", { cls: "mp-ukm-cmp", text: `⚖️ Bandingkan ${mem.slice(0, 3).map((d) => d.name).join(" vs ")}` }); cb.onclick = () => { const f = fst(hub); f.cmp = mem.slice(0, 3).map((d) => d.id); hub.plugin.requestSave(); setObatMode(hub, "banding"); }; }
	const ms = section(el, "💊", `Anggota di database (${mem.length})`, "mp-mt");
	const wrap = ms.createDiv("mp-md-memgrid");
	mem.forEach((d, i) => {
		const b = wrap.createEl("button", { cls: "mp-md-mem" });
		b.style.setProperty("--c", catOf(d.cat).color);
		b.style.animationDelay = `${i * 0.03}s`;
		b.createDiv({ cls: "mp-strong", text: d.name });
		b.createDiv({ cls: "mp-small mp-muted", text: d.cls });
		b.onclick = () => openDrug(hub, d.id);
	});
	if (!mem.length) ms.createDiv({ cls: "mp-md-empty", text: "Belum ada anggota di database." });
	disclaimer(el);
}

// ================================================================ 2. ANTIDOT & KERACUNAN
let toxQ = "";
/** 5.2: buka halaman Antidot dengan kata kunci terisi (dari pencarian global). */
export function openToxQuery(hub: HubView, q: string) { toxQ = q; if (hub.page === "medtox") hub.renderPage(); else hub.navigate("medtox"); }
export function renderMedTox(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const pt = med(p).pt;
	hero(el, "Antidot & Keracunan", `Tanda klinis, antidot, dan dosisnya untuk keracunan yang sering ditemui di IGD — dengan ${CALCS.length} kalkulator dosis antidot berbasis berat badan.`, "☠️");
	const prin = section(el, "🧭", "Prinsip umum tata laksana keracunan", "is-teal");
	list(prin, [
		"ABCDE & stabilisasi lebih dahulu; periksa gula darah pada setiap penurunan kesadaran.",
		"Dekontaminasi: arang aktif 1 g/kg (maks 50 g) bila tertelan < 1 jam dan jalan napas aman; tidak untuk alkohol, besi, litium, logam, korosif, hidrokarbon.",
		"Kenali toksidrom: opioid, kolinergik, antikolinergik, simpatomimetik, sedatif-hipnotik, serotonin.",
		"Periksa EKG (QRS, QTc), elektrolit, analisis gas darah (anion gap, osmolal gap), kadar paracetamol pada semua overdosis disengaja.",
		"Hubungi Sentra Informasi Keracunan Nasional (SIKerNas BPOM) untuk konsultasi.",
	]);
	antidoteCalcs(el, pt.w);
	nacCalc(el, pt);
	const bar = el.createDiv("mp-md-bar mp-mt");
	const box = bar.createDiv("mp-md-search mp-grow");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari racun, obat, gejala, atau antidot… (mis. “pupil”, “QRS”, “insektisida”)" } });
	inp.value = toxQ;
	const grid = el.createDiv("mp-md-toxgrid");
	const draw = () => {
		grid.empty();
		const s = toxQ.trim().toLowerCase();
		const ok = ANTIDOTES.filter((a) => !s || [a.tox, a.sign, a.anti, a.dose, a.note ?? ""].some((x) => x.toLowerCase().includes(s)));
		if (!ok.length) grid.createDiv({ cls: "mp-md-empty", text: "Tidak ditemukan." });
		ok.forEach((a, i) => {
			const c = grid.createDiv("mp-md-tox");
			c.style.animationDelay = `${Math.min(i, 20) * 0.03}s`;
			const h = c.createDiv("mp-md-tox-h");
			h.createSpan({ cls: "mp-md-tox-ic", text: a.icon });
			const t = h.createDiv("mp-grow");
			t.createDiv({ cls: "mp-strong", text: a.tox });
			t.createDiv({ cls: "mp-md-tox-anti", text: `🧯 ${a.anti}` });
			c.createDiv({ cls: "mp-small mp-md-tox-sign", text: `Gejala: ${a.sign}` });
			c.createDiv({ cls: "mp-md-tox-dose", text: a.dose });
			if (a.note) c.createDiv({ cls: "mp-small mp-muted", text: `ℹ️ ${a.note}` });
			const links = [...(a.cause ?? []), ...(a.cure ?? [])].map((id) => drugById(p, id)).filter((d): d is Drug => !!d);
			const tagged = a.tags ? allDrugs(p).filter((d) => d.tags.some((x) => a.tags!.includes(x)) && !links.includes(d)).slice(0, 6) : [];
			if (links.length || tagged.length) {
				const row = c.createDiv("mp-md-tox-links");
				for (const d of [...links, ...tagged]) {
					const isCure = a.cure?.includes(d.id);
					const b = row.createEl("button", { cls: "mp-md-rchip" + (isCure ? " is-cure" : ""), text: `${isCure ? "🧯" : "⚠️"} ${d.name}` });
					b.onclick = () => openDrug(hub, d.id);
				}
			}
		});
	};
	inp.oninput = () => { toxQ = inp.value; draw(); };
	draw();
	disclaimer(el);
}

/** Kalkulator NAC rejimen 3 kantong (21 jam) + garis terapi nomogram BNF (100 mg/L pada 4 jam). */
function nacCalc(el: HTMLElement, pt: Patient) {
	const s = { w: pt.w || 60, mg: 0, hr: 0, lvl: 0, conc: 200 as 100 | 200 };
	const c = section(el, "💊", "Kalkulator N-asetilsistein (overdosis paracetamol)", "mp-mt mp-md-nac");
	const row = c.createDiv("mp-md-row");
	field(row, "Berat badan", s.w, (v) => { s.w = toNum(v); u(); }, { suffix: "kg" });
	field(row, "Paracetamol tertelan", "", (v) => { s.mg = toNum(v); u(); }, { suffix: "mg", ph: "opsional" });
	const row2 = c.createDiv("mp-md-row");
	field(row2, "Jam sejak tertelan", "", (v) => { s.hr = toNum(v); u(); }, { suffix: "jam", ph: "opsional" });
	field(row2, "Kadar paracetamol", "", (v) => { s.lvl = toNum(v); u(); }, { suffix: "mg/L", ph: "opsional" });
	const r3 = c.createDiv("mp-md-row mp-md-row-c");
	r3.createSpan({ cls: "mp-small", text: "Sediaan NAC:" });
	seg(r3, [["200", "200 mg/mL"], ["100", "100 mg/mL"]], String(s.conc) as "100" | "200", (v) => { s.conc = v === "100" ? 100 : 200; u(); }, "mp-md-seg-sm");
	const out = c.createDiv("mp-md-nac-out");
	const u = () => {
		out.empty();
		if (!(s.w > 0)) { out.createDiv({ cls: "mp-md-warnline", text: "Isi berat badan." }); return; }
		const w = Math.min(s.w, 110);
		const risk = out.createDiv("mp-md-nac-risk");
		if (s.mg > 0) {
			const mk = s.mg / s.w;
			risk.createDiv({ cls: `mp-md-alert ${mk >= 150 ? "is-red" : mk >= 75 ? "is-amber" : "is-ok"}`, text: `Dosis tertelan ≈ ${num(mk)} mg/kg — ${mk >= 150 ? "berpotensi hepatotoksik: berikan NAC" : mk >= 75 ? "pertimbangkan berdasarkan kadar & faktor risiko" : "risiko rendah bila tunggal dan waktu jelas"}` });
		}
		if (s.hr > 0 && s.lvl > 0) {
			if (s.hr < 4) risk.createDiv({ cls: "mp-md-alert is-amber", text: "Kadar sebelum 4 jam tidak dapat diinterpretasi; ulangi pada jam ke-4." });
			else if (s.hr > 24) risk.createDiv({ cls: "mp-md-alert is-amber", text: "> 24 jam: nomogram tidak berlaku; nilai klinis, ALT, INR." });
			else {
				const line = 100 * Math.pow(2, -(s.hr - 4) / 4);
				const over = s.lvl >= line;
				risk.createDiv({ cls: `mp-md-alert ${over ? "is-red" : "is-ok"}`, text: `Garis terapi pada jam ke-${num(s.hr)} ≈ ${num(line)} mg/L. Kadar ${num(s.lvl)} mg/L → ${over ? "DI ATAS garis: berikan NAC" : "di bawah garis: NAC umumnya tidak perlu (kecuali waktu tak pasti/staggered)"}.` });
			}
		}
		const kid = s.w < 40;
		const vol = kid ? (s.w < 20 ? [3 * s.w, 7 * s.w, 14 * s.w] : [100, 250, 500]) : [200, 500, 1000];
		const bags: [string, number, number, number][] = [["Kantong 1", 150, 1, vol[0]], ["Kantong 2", 50, 4, vol[1]], ["Kantong 3", 100, 16, vol[2]]];
		const tb = out.createDiv("mp-md-nac-bags");
		bags.forEach(([n, mgkg, h, v], i) => {
			const mg = mgkg * w;
			const b = tb.createDiv("mp-md-nac-bag");
			b.style.animationDelay = `${i * 0.1}s`;
			b.createDiv({ cls: "mp-small mp-muted", text: `${n} · ${mgkg} mg/kg dalam ${h} jam` });
			b.createDiv({ cls: "mp-md-nac-mg", text: `${num(Math.round(mg))} mg` });
			b.createDiv({ cls: "mp-small", text: `= ${num(Math.round((mg / s.conc) * 10) / 10)} mL NAC ${s.conc} mg/mL` });
			b.createDiv({ cls: "mp-small", text: `dalam ${num(Math.round(v))} mL dekstrosa 5%/NaCl 0,9% → ${num(Math.round(((v + mg / s.conc) / h) * 10) / 10)} mL/jam` });
		});
		out.createDiv({ cls: "mp-small mp-muted", text: `Total ${num(Math.round(300 * w))} mg selama 21 jam${s.w > 110 ? " (BB dihitung 110 kg)" : ""}. Periksa ALT, INR, kreatinin, dan kadar paracetamol menjelang akhir infus; lanjutkan kantong 3 bila ALT naik/INR > 1,3. Reaksi anafilaktoid (flushing, mengi) → hentikan sementara, antihistamin, lanjutkan dengan laju lebih lambat.` });
	};
	u();
}

// ================================================================ 3. KUIS FARMAKOLOGI
interface Q { kind: string; prompt: string; opts: string[]; ans: number; explain: string; drug?: string }
type QMode = "mix" | "gol" | "dosis" | "aman" | "ix";
export const QZ: { mode: QMode; cls: string; qs: Q[]; i: number; score: number; streak: number; picked: number | null; coins: number; done: boolean } = { mode: "mix", cls: "", qs: [], i: 0, score: 0, streak: 0, picked: null, coins: 0, done: false };
function resetQuiz() { QZ.qs = []; QZ.i = 0; QZ.score = 0; QZ.streak = 0; QZ.picked = null; QZ.coins = 0; QZ.done = false; }

const trimOpt = (s: string, n = 150) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
/** Bangun pilihan: 1 benar + 3 pengecoh unik (tidak identik/tidak saling memuat). */
function opts(correct: string, pool: string[]): { opts: string[]; ans: number } | null {
	const c = correct.trim();
	const lc = c.toLowerCase();
	const ds = shuffle([...new Set(pool.map((x) => x.trim()))].filter((x) => x && x.toLowerCase() !== lc && !x.toLowerCase().includes(lc) && !lc.includes(x.toLowerCase()))).slice(0, 3);
	if (ds.length < 3) return null;
	const o = shuffle([c, ...ds]);
	return { opts: o.map((x) => trimOpt(x)), ans: o.indexOf(c) };
}

function genQuestion(mode: QMode, pool: Drug[], used: Set<string>): Q | null {
	const kinds: Record<QMode, string[]> = { mix: ["cls", "ind", "se", "ci", "mech", "dose", "anti", "ix", "member", "tox"], gol: ["cls", "mech", "member", "pearl"], dosis: ["dose", "dose", "dosekid"], aman: ["se", "ci", "preg"], ix: ["ix", "anti", "tox"] };
	const kind = pickOne(kinds[mode]);
	const fresh = pool.filter((d) => !used.has(d.id));
	const d = pickOne(fresh.length ? fresh : pool);
	const others = DRUGS.filter((x) => x.id !== d.id);
	const diffCat = others.filter((x) => x.cat !== d.cat);
	const ex = (o: { opts: string[]; ans: number } | null, prompt: string, explain: string, drug?: string): Q | null => (o ? { kind, prompt, ...o, explain, drug } : null);
	switch (kind) {
		case "cls": return ex(opts(d.cls, others.filter((x) => classOfDrug(x)?.id !== classOfDrug(d)?.id).map((x) => x.cls)), `${d.name} termasuk golongan…`, `${d.name}: ${d.cls}.${d.mech ? " " + d.mech : ""}`, d.id);
		case "ind": { if (!d.ind.length) return null; const c = pickOne(d.ind); return ex(opts(c, diffCat.flatMap((x) => x.ind)), `Manakah indikasi ${d.name}?`, `Indikasi ${d.name}: ${d.ind.join("; ")}.`, d.id); }
		case "se": { if (!d.se.length) return null; const c = pickOne(d.se.slice(0, 3)); return ex(opts(c, diffCat.flatMap((x) => x.se).filter((s) => !d.se.some((y) => y.toLowerCase() === s.toLowerCase()))), `Efek samping yang khas dari ${d.name} adalah…`, `Efek samping ${d.name}: ${d.se.join(", ")}.`, d.id); }
		case "ci": { if (!d.ci.length) return null; const c = pickOne(d.ci.slice(0, 4)); return ex(opts(c, diffCat.flatMap((x) => x.ci).filter((s) => !d.ci.includes(s))), `Manakah yang merupakan kontraindikasi ${d.name}?`, `Kontraindikasi ${d.name}: ${d.ci.join("; ")}.`, d.id); }
		case "mech": { if (!d.mech) return null; return ex(opts(d.mech, others.filter((x) => x.cls !== d.cls && x.mech).map((x) => x.mech!)), `Mekanisme kerja ${d.name}?`, `${d.name} (${d.cls}): ${d.mech}`, d.id); }
		case "preg": {
			const bad = pool.filter((x) => pregCat(x) === "kontra");
			const safe = DRUGS.filter((x) => ["pilih", "aman"].includes(pregCat(x)));
			if (!bad.length || safe.length < 3) return null;
			const x = pickOne(bad);
			return ex(opts(x.name, safe.map((y) => y.name)), "Obat manakah yang KONTRAINDIKASI pada kehamilan?", `${x.name}: ${x.preg}`, x.id);
		}
		case "dose": case "dosekid": {
			const who = kind === "dosekid" ? "anak" : "dewasa";
			const cand = pool.flatMap((x) => x.regs.filter((r) => r.who === who && (r.kind === "fixed" || r.kind === "kg") && r.dose && r.dose[0] > 0).map((r) => [x, r] as const));
			if (!cand.length) return null;
			const [dx, r] = pickOne(cand);
			const u = r.unit ?? "mg";
			const fq = r.freq ?? 1;
			const rate = isRate(u);
			const fmt = (k: number) => `${range(r.dose![0] * k, r.dose![1] * k)} ${r.kind === "kg" ? perKgUnit(r) : u}${rate ? "" : " per kali"}${fq > 1 ? ` · ${fq}x sehari` : ""}`.replace("/kg/dosis per kali", "/kg per kali");
			const correct = fmt(1);
			const wrong = shuffle([10, 0.1, 4, 0.25, 3]).slice(0, 3).map(fmt);
			const o = shuffle([correct, ...wrong]);
			return { kind, prompt: `Dosis ${who} ${dx.name} untuk “${r.label}” (${r.route})?`,  opts: o.map((x) => trimOpt(x)), ans: o.indexOf(correct), explain: `${dx.name} — ${r.label}: ${correct} (${r.every ?? ""})${r.max ? ` (maks ${num(r.max)} ${u}/dosis)` : ""}${r.maxDay ? ` (maks ${num(r.maxDay)} ${u}/hari)` : ""}.`, drug: dx.id };
		}
		case "anti": {
			const cand = pool.filter((x) => x.antidote);
			if (!cand.length) return null;
			const x = pickOne(cand);
			const first = (s: string) => trimOpt(s.split(/[.;]/)[0].trim(), 90);
			return ex(opts(first(x.antidote!), DRUGS.filter((y) => y.antidote && y.id !== x.id).map((y) => first(y.antidote!)).concat(ANTIDOTES.map((a) => a.anti))), `Antidot / tata laksana toksisitas ${x.name}?`, `${x.name}: ${x.antidote}`, x.id);
		}
		case "tox": {
			const a = pickOne(ANTIDOTES);
			return ex(opts(a.anti, ANTIDOTES.filter((b) => b !== a).map((b) => b.anti)), `Antidot / terapi spesifik untuk: ${a.tox}?`, `${a.tox}: ${a.anti}. ${a.dose}`);
		}
		case "ix": {
			const ids = new Set(pool.map((x) => x.id));
			const rules = IX.filter((r) => !r.a.startsWith("@") && !r.b.startsWith("@") && (r.sev === "kontra" || r.sev === "mayor") && (ids.has(r.a) || ids.has(r.b)));
			if (!rules.length) return null;
			const r = pickOne(rules);
			const A = DRUGS.find((y) => y.id === r.a), B = DRUGS.find((y) => y.id === r.b);
			if (!A || !B) return null;
			return ex(opts(r.eff, IX.filter((y) => y.eff !== r.eff && y.sev !== "minor").map((y) => y.eff)), `Risiko utama kombinasi ${A.name} + ${B.name}?`, `${SEV_INFO[r.sev].icon} ${SEV_INFO[r.sev].label}: ${r.eff} ➜ ${r.act}`, A.id);
		}
		case "member": {
			const cs = CLASSES.filter((c) => membersOf(c).length >= 1);
			const c = QZ.cls ? CLASSES.find((k) => k.id === QZ.cls) ?? pickOne(cs) : pickOne(cs);
			const mem = membersOf(c);
			if (!mem.length) return null;
			const right = pickOne(mem);
			return ex(opts(right.name, DRUGS.filter((y) => !mem.includes(y)).map((y) => y.name)), `Obat manakah yang termasuk golongan ${c.name}?`, `${right.name} termasuk ${c.name}. Anggota lain: ${mem.filter((y) => y !== right).slice(0, 5).map((y) => y.name).join(", ") || "—"}.`, right.id);
		}
		case "pearl": {
			const c = QZ.cls ? CLASSES.find((k) => k.id === QZ.cls) ?? pickOne(CLASSES) : pickOne(CLASSES);
			return ex(opts(c.name, CLASSES.filter((k) => k !== c).map((k) => k.name)), `Mekanisme berikut milik golongan apa?\n“${trimOpt(c.mech, 220)}”`, `${c.name} — prototipe ${c.proto}. ${c.pearl}`);
		}
	}
	return null;
}

function buildRound(n = 10): Q[] {
	const cls = QZ.cls ? CLASSES.find((c) => c.id === QZ.cls) : undefined;
	const pool = cls ? membersOf(cls) : DRUGS;
	const out: Q[] = [];
	const used = new Set<string>();
	const seen = new Set<string>();
	for (let tries = 0; out.length < n && tries < n * 30; tries++) {
		const q = genQuestion(QZ.mode, pool.length ? pool : DRUGS, used);
		if (!q || seen.has(q.prompt)) continue;
		seen.add(q.prompt);
		if (q.drug) used.add(q.drug);
		out.push(q);
	}
	return out;
}

export function renderMedQuiz(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const m = med(p);
	const st = m.quiz!;
	hero(el, "Kuis Farmakologi", "Soal pilihan ganda yang dibuat otomatis dari database obat, golongan, interaksi, dan antidot. Setiap jawaban benar memberi koin.", "🎯", (t) => {
		const s0 = t.createDiv("mp-md-hero-stats");
		const s = (v: string, l: string) => { const x = s0.createDiv("mp-md-hstat"); x.createDiv({ cls: "mp-md-hstat-v", text: v }); x.createDiv({ cls: "mp-md-hstat-l", text: l }); };
		s(String(st.best), "rekor");
		s(String(st.played), "ronde");
		s(st.total ? `${Math.round((st.correct / st.total) * 100)}%` : "–", "akurasi");
	});
	const modes: [QMode, string][] = [["mix", "🎲 Campuran"], ["gol", "📚 Golongan & mekanisme"], ["dosis", "💊 Dosis"], ["aman", "🛡️ Keamanan"], ["ix", "⚡ Interaksi & antidot"]];
	const bar = el.createDiv("mp-md-qzbar");
	seg(bar.createDiv("mp-md-qzsegwrap"), modes, QZ.mode, (v) => { QZ.mode = v; resetQuiz(); window.setTimeout(() => hub.renderPage(), 200); }, "mp-md-qzseg");
	if (QZ.cls) {
		const c = CLASSES.find((k) => k.id === QZ.cls);
		const chip = bar.createDiv("mp-md-qzcls");
		chip.setText(`Fokus: ${c?.icon ?? ""} ${c?.name ?? QZ.cls}`);
		const x = chip.createEl("button", { cls: "mp-md-qzx", text: "✕", attr: { "aria-label": "Hapus fokus golongan" } });
		x.onclick = () => { QZ.cls = ""; resetQuiz(); hub.renderPage(); };
	}
	if (!QZ.qs.length) QZ.qs = buildRound();
	const stage = el.createDiv("mp-md-qz");
	if (!QZ.qs.length) { stage.createDiv({ cls: "mp-md-empty", text: "Soal tidak dapat dibuat untuk pilihan ini." }); return; }

	if (QZ.done) {
		const pct = QZ.score / QZ.qs.length;
		const end = stage.createDiv("mp-md-qzend");
		end.createDiv({ cls: "mp-md-qzend-ic", text: pct === 1 ? "🏆" : pct >= 0.7 ? "🎉" : pct >= 0.4 ? "👍" : "📖" });
		end.createEl("h2", { text: `${QZ.score} / ${QZ.qs.length} benar` });
		end.createDiv({ cls: "mp-md-p", text: pct === 1 ? "Sempurna! Hafalan obat Anda sangat kuat." : pct >= 0.7 ? "Bagus sekali — tinggal sedikit lagi." : pct >= 0.4 ? "Lumayan. Ulas obat yang terlewat lalu coba lagi." : "Jadikan ini daftar belajar: buka obat yang salah dan buat flashcard-nya." });
		end.createDiv({ cls: "mp-md-qzcoin", text: `🪙 +${QZ.coins} koin` });
		const wrong = QZ.qs.filter((q) => (q as Q & { got?: boolean }).got === false && q.drug);
		if (wrong.length) {
			const w = end.createDiv("mp-md-qzwrong");
			w.createDiv({ cls: "mp-small mp-muted", text: "Perlu diulas:" });
			for (const q of wrong) { const d = DRUGS.find((x) => x.id === q.drug); if (!d) continue; const b = w.createEl("button", { cls: "mp-md-rchip", text: `💊 ${d.name}` }); b.onclick = () => openDrug(hub, d.id); }
		}
		btn(end, { text: "Ronde baru", icon: "refresh-cw", cls: "mp-btn-primary mp-btn-lg", onClick: () => { resetQuiz(); hub.renderPage(); } });
		disclaimer(el);
		return;
	}

	const q = QZ.qs[QZ.i];
	const top = stage.createDiv("mp-md-qztop");
	top.createSpan({ cls: "mp-small", text: `Soal ${QZ.i + 1} dari ${QZ.qs.length}` });
	top.createDiv("mp-grow");
	top.createSpan({ cls: "mp-md-qzstreak" + (QZ.streak >= 3 ? " is-hot" : ""), text: `🔥 ${QZ.streak}` });
	top.createSpan({ cls: "mp-strong", text: `✅ ${QZ.score}` });
	const prog = stage.createDiv("mp-md-qzprog");
	prog.createDiv("mp-md-qzprog-fill").style.setProperty("--w", `${(QZ.i / QZ.qs.length) * 100}%`);
	const card = stage.createDiv("mp-md-qzcard");
	card.createDiv({ cls: "mp-md-qzq", text: q.prompt });
	const grid = card.createDiv("mp-md-qzopts");
	const fb = card.createDiv("mp-md-qzfb");
	const answered = QZ.picked !== null;
	q.opts.forEach((o, i) => {
		const b = grid.createEl("button", { cls: "mp-md-qzopt" });
		b.createSpan({ cls: "mp-md-qzopt-k", text: "ABCD"[i] });
		b.createSpan({ text: o });
		b.style.animationDelay = `${i * 0.06}s`;
		if (answered) {
			b.disabled = true;
			if (i === q.ans) b.addClass("is-right");
			else if (i === QZ.picked) b.addClass("is-wrong");
		}
		b.onclick = () => {
			if (QZ.picked !== null) return;
			QZ.picked = i; catatJawab(hub, { modul: "Kuis obat", topik: DRUGS.find((x) => x.id === q.drug)?.name ?? "Obat", benar: i === q.ans, soal: q.prompt, jawab: q.opts[i], kunci: q.opts[q.ans], bahas: q.explain, xp: 0 });
			const ok = i === q.ans;
			(q as Q & { got?: boolean }).got = ok;
			st.total++;
			if (ok) { QZ.score++; QZ.streak++; st.correct++; const c = 3 + (QZ.streak >= 3 ? 2 : 0); QZ.coins += c; play("correct"); } else { QZ.streak = 0; play("wrong"); }
			p.requestSave();
			hub.renderPage();
		};
	});
	if (answered) {
		const ok = QZ.picked === q.ans;
		fb.addClass(ok ? "is-ok" : "is-bad");
		fb.createDiv({ cls: "mp-strong", text: ok ? pickOne(["Tepat sekali!", "Benar!", "Mantap!", "Betul, lanjut!"]) : `Kurang tepat — jawaban: ${"ABCD"[q.ans]}` });
		fb.createDiv({ cls: "mp-md-p", text: q.explain });
		const acts = fb.createDiv("mp-md-qzacts");
		if (q.drug) btn(acts, { text: "Buka obat", icon: "pill", cls: "mp-btn-sm", onClick: () => openDrug(hub, q.drug!) });
		const last = QZ.i === QZ.qs.length - 1;
		const next = btn(acts, { text: last ? "Lihat hasil" : "Soal berikutnya", icon: last ? "flag" : "arrow-right", cls: "mp-btn-primary", onClick: () => {
			if (last) {
				QZ.done = true;
				if (QZ.score === QZ.qs.length) QZ.coins += 10;
				st.played++;
				st.best = Math.max(st.best, QZ.score);
				p.addCoins(QZ.coins);
				p.requestSave();
				play(QZ.score >= QZ.qs.length * 0.7 ? "victory" : "chime");
				if (QZ.score === QZ.qs.length && p.data.settings.confetti) confetti(hub.mainEl);
				new Notice(`🎯 Kuis selesai: ${QZ.score}/${QZ.qs.length} · +${QZ.coins} koin`);
			} else { QZ.i++; QZ.picked = null; }
			hub.renderPage();
		} });
		window.setTimeout(() => next.focus(), 30);
	}
	disclaimer(el);
}

// ================================================================ 4. KALKULATOR KLINIS TAMBAHAN
type ToolFn = (icon: string, title: string, build: (body: HTMLElement, out: HTMLElement) => () => void) => void;
type ResFn = (out: HTMLElement, rows: [string, string, string?][]) => void;

export function moreTools(tool: ToolFn, res: ResFn, _pt: Patient) {
	tool("🧪", "Ekuivalensi kortikosteroid", (b, out) => {
		const s = { from: "prednison", dose: 40 };
		const f = b.createDiv("mp-md-field mp-md-field-wide");
		f.createEl("label", { text: "Dari" });
		const se = f.createEl("select", { cls: "dropdown mp-md-sel" });
		for (const x of STEROIDS) se.createEl("option", { text: x.name, attr: { value: x.id } });
		se.value = s.from;
		se.onchange = () => { s.from = se.value; u(); };
		field(b.createDiv("mp-md-row"), "Dosis per hari", s.dose, (v) => { s.dose = toNum(v); u(); }, { suffix: "mg" });
		const u = () => {
			const src = STEROIDS.find((x) => x.id === s.from)!;
			if (!(s.dose > 0)) return res(out, [["", "Isi dosis"]]);
			const pe = (s.dose / src.eq) * 5;
			res(out, [["Setara prednison", `${num(pe)} mg`, pe > 7.5 ? "is-amber" : ""], ...STEROIDS.filter((x) => x.id !== s.from).map((x) => [x.name, `${num((s.dose / src.eq) * x.eq)} mg · MK ${x.mc}`] as [string, string]), ["Catatan", "Ekuivalensi antiinflamasi (glukokortikoid). Efek mineralokortikoid berbeda; hidrokortison dipilih untuk insufisiensi adrenal."]]);
		};
		return u;
	});
	tool("🌙", "Konversi opioid", (b, out) => {
		const s = { from: "morfin-po", to: "oksikodon", dose: 60, red: 30 };
		const sel = (label: string, k: "from" | "to") => {
			const f = b.createDiv("mp-md-field mp-md-field-wide");
			f.createEl("label", { text: label });
			const se = f.createEl("select", { cls: "dropdown mp-md-sel" });
			for (const x of OPIOIDS) se.createEl("option", { text: `${x.name} (${x.unit})`, attr: { value: x.id } });
			se.value = s[k];
			se.onchange = () => { s[k] = se.value; u(); };
		};
		sel("Opioid saat ini", "from");
		const row = b.createDiv("mp-md-row");
		field(row, "Total per hari", s.dose, (v) => { s.dose = toNum(v); u(); });
		field(row, "Reduksi toleransi silang", s.red, (v) => { s.red = toNum(v); u(); }, { suffix: "%" });
		sel("Ganti ke", "to");
		const u = () => {
			const a = OPIOIDS.find((x) => x.id === s.from)!, z = OPIOIDS.find((x) => x.id === s.to)!;
			if (!(s.dose > 0)) return res(out, [["", "Isi dosis harian"]]);
			const ome = s.dose * a.f;
			const target = (ome / z.f) * (1 - Math.min(75, Math.max(0, s.red)) / 100);
			res(out, [["Ekuivalen morfin oral", `${num(ome)} mg/hari`, ome >= 90 ? "is-red" : ome >= 50 ? "is-amber" : ""], [`${z.name} (setelah reduksi ${num(s.red)}%)`, `${num(target)} ${z.unit}`], ...(z.id === "fentanil-td" ? [["Patch terdekat", `${[12, 25, 37, 50, 75, 100].reduce((p, c) => (Math.abs(c - target) < Math.abs(p - target) ? c : p), 12)} mcg/jam`] as [string, string]] : []), ["Dosis penyelamat (breakthrough)", `≈ ${num(ome / 6)} mg morfin oral (1/6 dosis harian) bila perlu`], ...(z.note ? [["Catatan", z.note] as [string, string]] : []), ["Peringatan", "Rasio bersifat perkiraan (BNF). Titrasi ulang sesuai respons; hati-hati pada lansia, gangguan ginjal/hati."]]);
		};
		return u;
	});
	for (const sc of SCORES) {
		tool(sc.icon, sc.name, (b, out) => {
			const on = new Set<number>();
			const wrap = b.createDiv("mp-md-score");
			sc.items.forEach((it, i) => {
				const r = wrap.createEl("label", { cls: "mp-md-scorerow" });
				const cb = r.createEl("input", { type: "checkbox" });
				r.createSpan({ cls: "mp-grow", text: it.t });
				r.createSpan({ cls: "mp-md-scorep" + (it.p < 0 ? " is-neg" : ""), text: it.p > 0 ? `+${it.p}` : String(it.p) });
				cb.onchange = () => { if (cb.checked) on.add(i); else on.delete(i); r.toggleClass("is-on", cb.checked); u(); };
			});
			const u = () => {
				const n = [...on].reduce((a, i) => a + sc.items[i].p, 0);
				const [t, cl] = sc.interp(n);
				res(out, [["Skor", String(n), cl], ["Interpretasi", t]]);
			};
			return u;
		});
	}
}
