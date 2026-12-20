/**
 * 7.5 · Penjelajah farmakokinetik — SIMULASI PENDIDIKAN.
 * Model satu kompartemen, eliminasi orde satu; oral = absorpsi orde satu (persamaan Bateman), IV = bolus.
 * Dosis berulang dengan superposisi. Semua parameter hipotetis buatan pengguna: tidak diambil dari obat tertentu
 * dan tidak boleh dipakai sebagai rekomendasi dosis pasien.
 * Rujukan model: Rowland M, Tozer TN. Clinical Pharmacokinetics and Pharmacodynamics: Concepts and Applications (Wolters Kluwer).
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";

export interface PK { route: "oral" | "iv"; dose: number; F: number; Vd: number; t12: number; ka: number; tau: number; n: number }
export const PK0: PK = { route: "oral", dose: 500, F: 0.8, Vd: 40, t12: 6, ka: 1.2, tau: 8, n: 6 };

export const keOf = (p: PK) => Math.LN2 / p.t12;
/** Kadar plasma (mg/L) pada waktu t (jam) setelah dosis pertama, dengan superposisi n dosis tiap tau jam. */
export function conc(p: PK, t: number): number {
	const k = keOf(p); let c = 0;
	for (let i = 0; i < p.n; i++) {
		const td = t - i * p.tau; if (td < 0) break;
		if (p.route === "iv") c += (p.dose / p.Vd) * Math.exp(-k * td);
		else if (Math.abs(p.ka - k) < 1e-6) c += ((p.F * p.dose) / p.Vd) * k * td * Math.exp(-k * td);
		else c += ((p.F * p.dose * p.ka) / (p.Vd * (p.ka - k))) * (Math.exp(-k * td) - Math.exp(-p.ka * td));
	}
	return Math.max(0, c);
}
/** Tmax & Cmax dosis tunggal (analitik). */
export function single(p: PK): { tmax: number; cmax: number } {
	if (p.route === "iv") return { tmax: 0, cmax: p.dose / p.Vd };
	const k = keOf(p), tmax = Math.abs(p.ka - k) < 1e-6 ? 1 / k : Math.log(p.ka / k) / (p.ka - k);
	return { tmax, cmax: conc({ ...p, n: 1 }, tmax) };
}
/** Faktor akumulasi R = 1 / (1 − e^(−ke·τ)). */
export const accR = (p: PK) => 1 / (1 - Math.exp(-keOf(p) * p.tau));
/** AUC0–∞ dosis tunggal = F·D / CL, CL = ke·Vd. */
export const auc = (p: PK) => ((p.route === "iv" ? 1 : p.F) * p.dose) / (keOf(p) * p.Vd);
/** Kadar tunak (maks & min) secara numerik: 60 dosis, interval terakhir. */
export function steady(p: PK): { max: number; min: number } {
	const q = { ...p, n: 60 }, t0 = 59 * p.tau; let mx = 0, mn = Infinity;
	for (let i = 0; i <= 200; i++) { const c = conc(q, t0 + (i / 200) * p.tau); mx = Math.max(mx, c); mn = Math.min(mn, c); }
	return { max: mx, min: mn };
}

const fmt = (v: number, d = 1) => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString("id-ID") : v.toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const NS = "http://www.w3.org/2000/svg";
const sv = (p: Element, k: string, a: Record<string, string | number>) => { const e = document.createElementNS(NS, k); for (const [x, v] of Object.entries(a)) e.setAttribute(x, String(v)); p.appendChild(e); return e; };

type Slider = { k: keyof PK; l: string; u: string; min: number; max: number; step: number; adme: string; oral?: boolean };
const SL: Slider[] = [
	{ k: "dose", l: "Dosis per pemberian", u: "mg", min: 25, max: 2000, step: 25, adme: "a" },
	{ k: "F", l: "Bioavailabilitas (F)", u: "", min: 0.05, max: 1, step: 0.05, adme: "a", oral: true },
	{ k: "ka", l: "Konstanta absorpsi (ka)", u: "/jam", min: 0.1, max: 4, step: 0.1, adme: "a", oral: true },
	{ k: "Vd", l: "Volume distribusi (Vd)", u: "L", min: 5, max: 400, step: 5, adme: "d" },
	{ k: "t12", l: "Waktu paruh eliminasi (t½)", u: "jam", min: 0.5, max: 48, step: 0.5, adme: "e" },
	{ k: "tau", l: "Interval dosis (τ)", u: "jam", min: 2, max: 48, step: 1, adme: "" },
	{ k: "n", l: "Jumlah dosis", u: "kali", min: 1, max: 20, step: 1, adme: "" },
];
const PRESETS: [string, Partial<PK>][] = [["Waktu paruh pendek", { t12: 2, tau: 6, n: 6 }], ["Waktu paruh panjang", { t12: 30, tau: 24, n: 8 }], ["Absorpsi lambat", { route: "oral", ka: 0.3 }], ["Bolus IV", { route: "iv" }]];
const ADME: [string, string, string, string][] = [
	["a", "Absorpsi", "Obat masuk ke sirkulasi sistemik. Fraksi yang sampai = bioavailabilitas F; kecepatannya = ka. Bolus IV melewati tahap ini (F = 1).", "#0ea5e9"],
	["d", "Distribusi", "Obat menyebar ke jaringan. Vd besar → kadar plasma lebih rendah untuk dosis yang sama.", "#8b5cf6"],
	["m", "Metabolisme", "Pengubahan obat (terutama di hati). Bersama ekskresi menentukan klirens (CL).", "#f59e0b"],
	["e", "Ekskresi", "Pengeluaran (terutama ginjal). Laju eliminasi orde satu: ke = ln 2 / t½; CL = ke × Vd.", "#10b981"],
];

/** Halaman penjelajah farmakokinetik (dipasang sebagai sub-halaman Obat). */
export function renderPkSim(hub: HubView, host: HTMLElement) {
	const st = store<{ p: PK; cmp: PK | null }>(hub, "pkSim", () => ({ p: { ...PK0 }, cmp: null })); st.p = { ...PK0, ...st.p };
	const w = host.createDiv("mp-pk");
	const flag = w.createDiv({ cls: "mp-pk-flag", attr: { role: "note" } }); flag.createEl("b", { text: "SIMULASI PENDIDIKAN" }); flag.createSpan({ text: " · semua parameter hipotetis, bukan data obat tertentu dan bukan rekomendasi dosis untuk pasien." });
	const adme = w.createDiv("mp-pk-adme"); const AD: Record<string, HTMLElement> = {};
	ADME.forEach(([id, t, d, c], i) => { const b = adme.createDiv("mp-pk-ad"); b.style.setProperty("--c", c); b.createDiv({ cls: "n", text: String(i + 1) }); b.createDiv({ cls: "t", text: t }); b.createDiv({ cls: "d", text: d }); AD[id] = b; if (i < 3) adme.createDiv({ cls: "mp-pk-ar", text: "→" }); });
	const lit = (id: string) => { for (const [k, b] of Object.entries(AD)) b.toggleClass("is-lit", !!id && (k === id || (id === "e" && k === "m"))); };
	const g = w.createDiv("mp-pk-g"), ctl = g.createDiv("mp-pk-ctl"), main = g.createDiv("mp-pk-main");
	// rute + contoh
	const rt = ctl.createDiv({ cls: "mp-k-seg", attr: { role: "radiogroup", "aria-label": "Rute" } });
	const routeB = (["oral", "iv"] as const).map((r) => { const b = rt.createEl("button", { cls: "mp-k-seg-b", text: r === "oral" ? "Oral" : "Bolus IV", attr: { type: "button", role: "radio" } }); b.onclick = () => { st.p.route = r; sync(); }; return [r, b] as const; });
	const pr = ctl.createDiv("mp-pk-pre"); for (const [l, v] of PRESETS) pr.createEl("button", { cls: "mp-pk-chip", text: l, attr: { type: "button", title: "Contoh parameter hipotetis" } }).onclick = () => { Object.assign(st.p, v); sync(); };
	const rows: Record<string, { r: HTMLElement; i: HTMLInputElement; v: HTMLElement }> = {};
	for (const s of SL) {
		const r = ctl.createDiv("mp-pk-sl"), top = r.createDiv("h"); top.createSpan({ cls: "l", text: s.l }); const v = top.createSpan("v");
		const i = r.createEl("input", { type: "range", attr: { min: s.min, max: s.max, step: s.step, "aria-label": s.l } });
		i.oninput = () => { (st.p[s.k] as number) = +i.value; sync(false); }; i.onchange = () => hub.plugin.requestSave();
		for (const e of ["focus", "pointerenter"]) i.addEventListener(e, () => lit(s.adme)); for (const e of ["blur", "pointerleave"]) i.addEventListener(e, () => lit(""));
		rows[s.k] = { r, i, v };
	}
	// grafik
	const bar = main.createDiv("mp-pk-bar"), play = bar.createEl("button", { cls: "mp-k-btn is-primary", text: "Putar", attr: { type: "button" } }), reset = bar.createEl("button", { cls: "mp-k-btn", text: "Ulang", attr: { type: "button" } });
	const keep = bar.createEl("button", { cls: "mp-k-btn", attr: { type: "button" } }), drop = bar.createEl("button", { cls: "mp-k-btn", text: "Hapus pembanding", attr: { type: "button" } });
	const box = main.createDiv("mp-pk-chart"), tip = box.createDiv({ cls: "mp-pk-tip", attr: { "aria-hidden": "true" } });
	const stats = main.createDiv("mp-pk-stats");
	const W = 720, H = 340, L = 56, R = 16, T = 18, B = 42; let reveal = 1, raf = 0, playing = false;
	let X = (t: number) => t, Y = (c: number) => c, tEnd = 1;
	const draw = () => {
		box.querySelector("svg")?.remove(); const p = st.p, q = st.cmp, s1 = single(p), ss = p.n > 1 ? steady(p) : null;
		tEnd = Math.min(360, (p.n - 1) * p.tau + Math.max(p.tau, 5 * p.t12)); const N = 360;
		const pts = Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * tEnd; return [t, conc(p, t)] as const; });
		const qp = q ? Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * tEnd; return [t, conc(q, t)] as const; }) : [];
		const cMax = Math.max(1e-6, ...pts.map((x) => x[1]), ...qp.map((x) => x[1]), ss ? ss.max : 0) * 1.12;
		X = (t) => L + (t / tEnd) * (W - L - R); Y = (c) => H - B - (c / cMax) * (H - T - B);
		const svg = sv(box, "svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Kurva kadar-waktu simulasi; Cmax dosis pertama ${fmt(s1.cmax, 2)} mg/L pada ${fmt(s1.tmax, 1)} jam` }) as SVGSVGElement; box.prepend(svg);
		const defs = sv(svg, "defs", {}), lg = sv(defs, "linearGradient", { id: "mppkg", x1: 0, y1: 0, x2: 0, y2: 1 }); sv(lg, "stop", { offset: 0, "stop-color": "#6366f1", "stop-opacity": 0.35 }); sv(lg, "stop", { offset: 1, "stop-color": "#6366f1", "stop-opacity": 0.02 });
		const cp = sv(defs, "clipPath", { id: "mppkc" }), cr = sv(cp, "rect", { x: 0, y: 0, width: L + reveal * (W - L - R), height: H });
		for (let i = 0; i <= 4; i++) { const c = (cMax / 1.12) * (i / 4), y = Y(c); sv(svg, "line", { x1: L, y1: y, x2: W - R, y2: y, stroke: "currentColor", opacity: 0.1 }); sv(svg, "text", { x: L - 8, y: y + 4, "text-anchor": "end", "font-size": 11, fill: "currentColor", opacity: 0.65 }).textContent = fmt(c, c < 10 ? 1 : 0); }
		const stepT = tEnd > 120 ? 24 : tEnd > 48 ? 12 : tEnd > 24 ? 6 : 2; for (let t = 0; t <= tEnd + 1e-9; t += stepT) { sv(svg, "text", { x: X(t), y: H - B + 18, "text-anchor": "middle", "font-size": 11, fill: "currentColor", opacity: 0.65 }).textContent = String(Math.round(t)); }
		sv(svg, "text", { x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle", "font-size": 11.5, fill: "currentColor", opacity: 0.8 }).textContent = "waktu (jam)";
		const yl = sv(svg, "text", { x: 14, y: (T + H - B) / 2, "text-anchor": "middle", "font-size": 11.5, fill: "currentColor", opacity: 0.8, transform: `rotate(-90 14 ${(T + H - B) / 2})` }); yl.textContent = "kadar plasma (mg/L)";
		sv(svg, "line", { x1: L, y1: H - B, x2: W - R, y2: H - B, stroke: "currentColor", opacity: 0.35 });
		for (let i = 0; i < p.n; i++) { const x = X(i * p.tau); if (x > W - R) break; sv(svg, "path", { d: `M${x - 5} ${H - B + 7} L${x + 5} ${H - B + 7} L${x} ${H - B + 1} Z`, fill: "#6366f1" }); }
		if (ss) { for (const [v, l] of [[ss.max, "tunak maks"], [ss.min, "tunak min"]] as const) { sv(svg, "line", { x1: L, y1: Y(v), x2: W - R, y2: Y(v), stroke: "#10b981", "stroke-dasharray": "6 5", "stroke-width": 1.5 }); sv(svg, "text", { x: W - R - 4, y: Y(v) - 5, "text-anchor": "end", "font-size": 10.5, fill: "#059669", "font-weight": 700 }).textContent = `${l} ≈ ${fmt(v, 2)}`; } }
		const path = (P: readonly (readonly [number, number])[]) => P.map(([t, c], i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(c).toFixed(1)}`).join(" ");
		if (qp.length) sv(svg, "path", { d: path(qp), fill: "none", stroke: "#f97316", "stroke-width": 2.2, "stroke-dasharray": "7 5", opacity: 0.9 });
		const gC = sv(svg, "g", { "clip-path": "url(#mppkc)" });
		sv(gC, "path", { d: `${path(pts)} L${X(tEnd)} ${H - B} L${X(0)} ${H - B} Z`, fill: "url(#mppkg)" });
		sv(gC, "path", { d: path(pts), fill: "none", stroke: "#6366f1", "stroke-width": 3, "stroke-linejoin": "round" });
		if (s1.tmax <= tEnd) { sv(gC, "circle", { cx: X(s1.tmax), cy: Y(s1.cmax), r: 5, fill: "#fff", stroke: "#6366f1", "stroke-width": 2.5 }); sv(gC, "text", { x: X(s1.tmax) + 8, y: Y(s1.cmax) - 8, "font-size": 11, "font-weight": 700, fill: "#4f46e5" }).textContent = `Cmax ${fmt(s1.cmax, 2)} · Tmax ${fmt(s1.tmax, 1)} j`; }
		const hl = sv(svg, "line", { x1: 0, y1: T, x2: 0, y2: H - B, stroke: "currentColor", opacity: 0, "stroke-dasharray": "3 3" }), hd = sv(svg, "circle", { cx: 0, cy: 0, r: 4.5, fill: "#6366f1", opacity: 0 });
		svg.onpointermove = (e) => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; if (x < L || x > W - R) { svg.onpointerleave?.(e as unknown as PointerEvent); return; } const t = ((x - L) / (W - L - R)) * tEnd, c = conc(p, t); hl.setAttribute("x1", String(x)); hl.setAttribute("x2", String(x)); hl.setAttribute("opacity", "0.4"); hd.setAttribute("cx", String(x)); hd.setAttribute("cy", String(Y(c))); hd.setAttribute("opacity", "1"); tip.setText(`t = ${fmt(t, 1)} jam · C = ${fmt(c, 2)} mg/L${q ? ` · pembanding ${fmt(conc(q, t), 2)}` : ""}`); tip.addClass("is-on"); tip.style.left = `${((x / W) * 100).toFixed(1)}%`; };
		svg.onpointerleave = () => { hl.setAttribute("opacity", "0"); hd.setAttribute("opacity", "0"); tip.removeClass("is-on"); };
		(box as HTMLElement & { _cr?: Element })._cr = cr;
		// ringkasan
		stats.empty(); const k = keOf(p), S = (l: string, v: string, s2: string, c: string) => { const d = stats.createDiv("mp-pk-st"); d.style.setProperty("--c", c); d.createDiv({ cls: "l", text: l }); d.createDiv({ cls: "v", text: v }); d.createDiv({ cls: "s", text: s2 }); };
		S("Konstanta eliminasi", `${fmt(k, 3)} /jam`, "ke = ln 2 / t½", "#10b981"); S("Klirens", `${fmt(k * p.Vd, 2)} L/jam`, "CL = ke × Vd", "#f59e0b");
		S("Cmax dosis pertama", `${fmt(s1.cmax, 2)} mg/L`, p.route === "iv" ? "C0 = D / Vd" : `Tmax ${fmt(s1.tmax, 1)} jam`, "#6366f1"); S("AUC0–∞ dosis tunggal", `${fmt(auc(p), 1)} mg·jam/L`, "AUC = F·D / CL", "#0ea5e9");
		if (p.n > 1) { S("Faktor akumulasi", `${fmt(accR(p), 2)}×`, "R = 1 / (1 − e^(−ke·τ))", "#8b5cf6"); S("Menuju kadar tunak", `≈ ${fmt(4.3 * p.t12, 0)} jam`, "≈ 4–5 × t½ (≈ 95%)", "#db2777"); }
	};
	const animate = () => { const cr = (box as HTMLElement & { _cr?: Element })._cr; if (!playing) return; reveal = Math.min(1, reveal + 0.012); cr?.setAttribute("width", String(L + reveal * (W - L - R))); if (reveal >= 1) { playing = false; play.setText("Putar"); return; } raf = window.requestAnimationFrame(animate); };
	play.onclick = () => { if (playing) { playing = false; play.setText("Lanjut"); window.cancelAnimationFrame(raf); return; } if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { reveal = 1; draw(); return; } if (reveal >= 1) reveal = 0; playing = true; play.setText("Jeda"); draw(); raf = window.requestAnimationFrame(animate); };
	reset.onclick = () => { playing = false; window.cancelAnimationFrame(raf); reveal = 1; Object.assign(st.p, PK0); hub.plugin.requestSave(); sync(); play.setText("Putar"); };
	keep.onclick = () => { st.cmp = { ...st.p }; hub.plugin.requestSave(); sync(); };
	drop.onclick = () => { st.cmp = null; hub.plugin.requestSave(); sync(); };
	const sync = (save = true) => {
		const p = st.p; for (const [r, b] of routeB) { b.toggleClass("is-on", p.route === r); b.setAttr("aria-checked", String(p.route === r)); }
		for (const s of SL) { const o = rows[s.k]; o.i.value = String(p[s.k]); o.v.setText(`${fmt(p[s.k] as number, 2)}${s.u ? " " + s.u : ""}`); o.r.toggleClass("is-off", !!s.oral && p.route === "iv"); o.i.disabled = !!s.oral && p.route === "iv"; }
		keep.setText(st.cmp ? "Perbarui pembanding" : "Simpan sebagai pembanding"); drop.toggleClass("is-hidden", !st.cmp);
		draw(); if (save) hub.plugin.requestSave();
	};
	const how = w.createEl("details", { cls: "mp-pk-how" }); how.createEl("summary", { text: "Rumus & keterbatasan model" });
	const ul = how.createEl("ul"); for (const t of [
		"Oral (persamaan Bateman): C(t) = F·D·ka / [Vd·(ka − ke)] × (e^(−ke·t) − e^(−ka·t)).",
		"Bolus IV: C(t) = D / Vd × e^(−ke·t).",
		"Dosis berulang dihitung dengan superposisi: kadar = jumlah kontribusi tiap dosis yang sudah diberikan.",
		"Tmax (oral) = ln(ka/ke) / (ka − ke); ke = ln 2 / t½; CL = ke × Vd; AUC0–∞ = F·D / CL; R = 1 / (1 − e^(−ke·τ)).",
		"Keterbatasan: satu kompartemen, kinetika linear (orde satu), tanpa variasi antarpasien, tanpa metabolit aktif, tanpa ikatan protein atau kinetika jenuh. Obat nyata bisa sangat berbeda.",
		"Rujukan model: Rowland M, Tozer TN. Clinical Pharmacokinetics and Pharmacodynamics: Concepts and Applications (Wolters Kluwer).",
	]) ul.createEl("li", { text: t });
	sync(false);
}
