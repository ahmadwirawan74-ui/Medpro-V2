/**
 * MedPro 4.6 — Visual takaran: gambar sediaan yang menunjukkan jumlah tepat per pemberian.
 * Tablet terbelah (½, ¼, ¾ …), kapsul, supositoria, botol + sendok takar 5 mL yang terisi sebagian,
 * spuit oral/injeksi berskala dengan cairan sampai garis dosis, pipet tetes, kantong infus.
 * SVG murni (tanpa gambar eksternal), beranimasi, ikut warna tema.
 */
import type { Prep } from "./med-data";

export interface Amt { main: string; sub?: string; ml?: number; tabs?: number; rate?: boolean; warn?: string }
const NS = "http://www.w3.org/2000/svg";
let gid = 0;
const S = (tag: string, a: Record<string, string | number> = {}, parent?: Element) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); parent?.appendChild(e); return e; };
const svg = (w: number, h: number, cls: string) => S("svg", { viewBox: `0 0 ${w} ${h}`, class: "mp-dv " + cls, role: "img" });
const id = (p: string) => `${p}${++gid}`;
const n1 = (v: number) => (Math.round(v * 10) / 10).toString().replace(".", ",");
const n2 = (v: number) => (v < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10).toString().replace(".", ",");
const frac = (v: number) => { const w = Math.floor(v + 1e-9), f = Math.round((v - w) * 4) / 4; const F: Record<number, string> = { 0.25: "¼", 0.5: "½", 0.75: "¾" }; return w ? `${w}${F[f] ? " " + F[f] : ""}` : F[f] ?? "0"; };
function grad(defs: Element, gidv: string, stops: [number, string][], x2 = 0, y2 = 1) { const g = S("linearGradient", { id: gidv, x1: 0, y1: 0, x2, y2 }, defs); for (const [o, c] of stops) S("stop", { offset: o, "stop-color": c }, g); return g; }
function rgrad(defs: Element, gidv: string, stops: [number, string][]) { const g = S("radialGradient", { id: gidv, cx: "38%", cy: "32%", r: "75%" }, defs); for (const [o, c] of stops) S("stop", { offset: o, "stop-color": c }, g); return g; }
const pie = (cx: number, cy: number, r: number, p: number) => { if (p >= 0.999) return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`; const a = p * Math.PI * 2; const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a); return `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${p > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`; };
const syrupColor = (pr: Prep) => /forte/i.test(pr.label) ? "#fb923c" : /drop/i.test(pr.label) ? "#f472b6" : "#f59e0b";

// ------------------------------------------------------------------ tablet & kapsul
function tabletsArt(q: number, cap: boolean, big: boolean): SVGElement {
	const lim = big ? 6 : 4; const many = Math.ceil(q - 1e-9) > lim;
	const n = many ? lim - 1 : Math.min(lim, Math.ceil(q - 1e-9)); const R = 30, gap = 78;
	const W = Math.max(1, n) * gap + 6 + (many ? 70 : 0), H = 92;
	const s = svg(W, H, "is-tab" + (big ? " is-big" : ""));
	const defs = S("defs", {}, s); const gT = id("t"), gS = id("ts");
	rgrad(defs, gT, [[0, "#ffffff"], [0.7, "#eef2f7"], [1, "#cbd5e1"]]);
	S("filter", { id: gS }, defs).appendChild(S("feDropShadow", { dx: 0, dy: 3, stdDeviation: 2.5, "flood-opacity": 0.22 }));
	for (let i = 0; i < n; i++) {
		const part = many ? 1 : Math.max(0, Math.min(1, q - i)); const cx = 6 + gap / 2 + i * gap, cy = H / 2;
		const g = S("g", { class: "mp-dv-pc", style: `--i:${i}` }, s);
		if (cap) {
			const cg = S("g", { transform: `rotate(-28 ${cx} ${cy})`, filter: `url(#${gS})` }, g);
			S("rect", { x: cx - 30, y: cy - 13, width: 32, height: 26, rx: 13, fill: "#ef4444" }, cg);
			S("rect", { x: cx - 2, y: cy - 13, width: 32, height: 26, rx: 13, fill: "#fde68a" }, cg);
			S("rect", { x: cx - 24, y: cy - 8, width: 46, height: 5, rx: 2.5, fill: "#fff", opacity: 0.45 }, cg);
			continue;
		}
		if (many && i === n - 1) { /* tablet terakhir ditampilkan utuh; sisanya lewat label ×N */ }
		if (part < 0.999 && !many) S("circle", { cx, cy, r: R, fill: "none", stroke: "currentColor", "stroke-opacity": 0.28, "stroke-width": 2, "stroke-dasharray": "5 5" }, g);
		const body = S("path", { d: pie(cx, cy, R, part), fill: `url(#${gT})`, stroke: "#94a3b8", "stroke-width": 1.4, filter: `url(#${gS})`, class: part < 0.999 ? "mp-dv-split" : "" }, g);
		void body;
		if (part >= 0.999) { S("line", { x1: cx - R + 7, y1: cy, x2: cx + R - 7, y2: cy, stroke: "#94a3b8", "stroke-width": 2, "stroke-linecap": "round" }, g); S("line", { x1: cx, y1: cy - R + 7, x2: cx, y2: cy + R - 7, stroke: "#cbd5e1", "stroke-width": 1.2, "stroke-linecap": "round" }, g); }
		else S("line", { x1: cx, y1: cy - R + 2, x2: cx, y2: cy + R - 2, stroke: "#64748b", "stroke-width": 1.4, "stroke-dasharray": "3 3" }, g);
	}
	if (many) S("text", { x: 6 + n * gap + 34, y: H / 2 + 9, "text-anchor": "middle", class: "mp-dv-tv", style: "font-size:26px" }, s).textContent = `×${frac(q)}`;
	return s;
}
function suppArt(q: number, big: boolean): SVGElement {
	const n = Math.min(big ? 5 : 3, Math.ceil(q - 1e-9)); const gap = 52; const W = n * gap + 8, H = 96;
	const s = svg(W, H, "is-supp" + (big ? " is-big" : ""));
	const defs = S("defs", {}, s); const gS = id("sp"); grad(defs, gS, [[0, "#fff7ed"], [0.5, "#fde7c7"], [1, "#f5c98f"]], 1, 0);
	for (let i = 0; i < n; i++) {
		const part = Math.max(0, Math.min(1, q - i)); const x = 8 + i * gap + 8; const top = 8, len = 80;
		const g = S("g", { class: "mp-dv-pc", style: `--i:${i}` }, s);
		const path = `M ${x} ${top + len} L ${x} ${top + 26} Q ${x} ${top} ${x + 16} ${top} Q ${x + 32} ${top} ${x + 32} ${top + 26} L ${x + 32} ${top + len} Z`;
		if (part < 0.999) S("path", { d: path, fill: "none", stroke: "currentColor", "stroke-opacity": 0.28, "stroke-dasharray": "4 4", "stroke-width": 1.6 }, g);
		const cp = id("cl"); const c = S("clipPath", { id: cp }, defs); S("rect", { x: x - 1, y: top, width: part < 0.999 ? 17 + 0.01 : 34, height: len + 1 }, c);
		S("path", { d: path, fill: `url(#${gS})`, stroke: "#d6a35c", "stroke-width": 1.4, "clip-path": `url(#${cp})` }, g);
	}
	return s;
}

// ------------------------------------------------------------------ cairan: sendok takar, botol, spuit, pipet, infus
function spoonsArt(ml: number, color: string, big: boolean): SVGElement {
	const n = Math.min(big ? 6 : 3, Math.max(1, Math.ceil(ml / 5 - 1e-9))); const gap = 70; const W = n * gap + 4, H = 100;
	const s = svg(W, H, "is-spoon" + (big ? " is-big" : ""));
	const defs = S("defs", {}, s); const gL = id("sl"); grad(defs, gL, [[0, color], [1, color]]);
	for (let i = 0; i < n; i++) {
		const f = Math.max(0, Math.min(1, (ml - i * 5) / 5)); const cx = 4 + gap / 2 + i * gap; const cy = 34;
		const g = S("g", { class: "mp-dv-pc", style: `--i:${i}` }, s);
		S("rect", { x: cx - 5, y: cy + 22, width: 10, height: 40, rx: 5, fill: "#e2e8f0", stroke: "#94a3b8", "stroke-width": 1.2 }, g);
		S("text", { x: cx, y: cy + 50, "text-anchor": "middle", class: "mp-dv-t", style: "font-size:8px" }, g).textContent = "5mL";
		const cp = id("sb"); const c = S("clipPath", { id: cp }, defs); S("ellipse", { cx, cy, rx: 28, ry: 24 }, c);
		S("ellipse", { cx, cy, rx: 28, ry: 24, fill: "#f8fafc", stroke: "#94a3b8", "stroke-width": 1.6 }, g);
		const h = 48 * f;
		S("rect", { x: cx - 30, y: cy + 24 - h, width: 60, height: h, fill: color, opacity: 0.92, "clip-path": `url(#${cp})`, class: "mp-dv-rise" }, g);
		if (f > 0 && f < 0.999) S("line", { x1: cx - 26, y1: cy + 24 - h, x2: cx + 26, y2: cy + 24 - h, stroke: "#fff", "stroke-width": 1.4, "stroke-dasharray": "3 2", "clip-path": `url(#${cp})` }, g);
		S("ellipse", { cx: cx - 9, cy: cy - 9, rx: 8, ry: 4, fill: "#fff", opacity: 0.55 }, g);
		S("text", { x: cx, y: cy + 5, "text-anchor": "middle", class: "mp-dv-tv" }, g).textContent = f >= 0.999 ? "penuh" : `${n1(f * 5)} mL`;
	}
	return s;
}
function bottleArt(pr: Prep, color: string): SVGElement {
	const s = svg(70, 110, "is-bottle");
	const defs = S("defs", {}, s); const gG = id("bg"); grad(defs, gG, [[0, "rgba(255,255,255,.55)"], [0.5, "rgba(255,255,255,.08)"], [1, "rgba(255,255,255,.3)"]], 1, 0);
	S("rect", { x: 24, y: 4, width: 22, height: 14, rx: 3, fill: "#475569" }, s);
	S("rect", { x: 27, y: 18, width: 16, height: 8, fill: "#94a3b8" }, s);
	const body = "M 14 40 Q 14 28 26 26 L 44 26 Q 56 28 56 40 L 56 98 Q 56 106 48 106 L 22 106 Q 14 106 14 98 Z";
	const cp = id("bc"); S("path", { d: body }, S("clipPath", { id: cp }, defs));
	S("path", { d: body, fill: "#fff7ed", stroke: "#cbd5e1", "stroke-width": 1.5 }, s);
	const lq = S("g", { "clip-path": `url(#${cp})` }, s);
	S("rect", { x: 10, y: 50, width: 52, height: 60, fill: color, class: "mp-dv-liq" }, lq);
	S("path", { d: "M 10 52 Q 22 46 34 52 T 62 52 L 62 58 L 10 58 Z", fill: color, class: "mp-dv-wave" }, lq);
	S("rect", { x: 18, y: 62, width: 34, height: 26, rx: 4, fill: "#fff", opacity: 0.92 }, s);
	const t = S("text", { x: 35, y: 73, "text-anchor": "middle", class: "mp-dv-lb" }, s); t.textContent = (pr.label.match(/\d[\d.,]*\s?mg\/\d*\s?m?L/i)?.[0] ?? "sirup").replace(/\s/g, "");
	S("text", { x: 35, y: 83, "text-anchor": "middle", class: "mp-dv-lb2" }, s).textContent = /forte/i.test(pr.label) ? "forte" : /drop/i.test(pr.label) ? "drops" : "sirup";
	S("path", { d: body, fill: `url(#${gG})` }, s);
	return s;
}
export function syringeArt(ml: number, opts: { color?: string; big?: boolean; oral?: boolean } = {}): SVGElement {
	const cap = ml <= 1 ? 1 : ml <= 3 ? 3 : ml <= 5 ? 5 : ml <= 10 ? 10 : ml <= 20 ? 20 : 50;
	const W = 320, H = 92; const x0 = 44, x1 = 264; const L = x1 - x0; const y = 30, h = 34;
	const s = svg(W, H, "is-syr" + (opts.big ? " is-big" : ""));
	const defs = S("defs", {}, s); const gL = id("sy"); grad(defs, gL, [[0, opts.color ?? "#38bdf8"], [1, opts.color ? opts.color : "#0ea5e9"]], 0, 1);
	const gB = id("sg"); grad(defs, gB, [[0, "rgba(255,255,255,.75)"], [0.45, "rgba(255,255,255,.15)"], [1, "rgba(255,255,255,.4)"]], 0, 1);
	const f = Math.min(1, ml / cap); const xf = x0 + L * f;
	// ujung/jarum
	if (opts.oral) S("rect", { x: 22, y: y + 11, width: 24, height: 12, rx: 4, fill: "#cbd5e1", stroke: "#94a3b8" }, s);
	else { S("rect", { x: 30, y: y + 12, width: 16, height: 10, rx: 2, fill: "#94a3b8" }, s); S("line", { x1: 2, y1: y + h / 2, x2: 32, y2: y + h / 2, stroke: "#94a3b8", "stroke-width": 2 }, s); }
	// cairan
	S("rect", { x: x0, y: y + 2, width: Math.max(0, xf - x0), height: h - 4, fill: `url(#${gL})`, class: "mp-dv-fill" }, s);
	// tabung
	S("rect", { x: x0, y, width: L, height: h, rx: 5, fill: "none", stroke: "#64748b", "stroke-width": 1.8 }, s);
	S("rect", { x: x0, y: y + 2, width: L, height: 9, rx: 3, fill: `url(#${gB})` }, s);
	// skala
	const major = cap <= 1 ? 0.1 : cap <= 3 ? 0.5 : cap <= 5 ? 1 : cap <= 10 ? 1 : cap <= 20 ? 2 : 5;
	const minor = major / (cap <= 1 ? 2 : 5);
	for (let v = 0; v <= cap + 1e-9; v += minor) {
		const x = x0 + (v / cap) * L; const isM = Math.abs(v / major - Math.round(v / major)) < 1e-6;
		S("line", { x1: x, y1: y, x2: x, y2: y + (isM ? 13 : 7), stroke: "#475569", "stroke-width": isM ? 1.4 : 0.9 }, s);
		if (isM && (cap > 1 || Math.round(v * 10) % 2 === 0)) S("text", { x, y: y - 5, "text-anchor": "middle", class: "mp-dv-sc" }, s).textContent = n1(v);
	}
	// piston & batang
	S("rect", { x: xf - 3, y: y + 1, width: 9, height: h - 2, rx: 2, fill: "#1e293b", class: "mp-dv-pist" }, s);
	S("rect", { x: xf + 6, y: y + h / 2 - 4, width: Math.max(0, W - 30 - xf), height: 8, fill: "#cbd5e1", stroke: "#94a3b8", class: "mp-dv-rod" }, s);
	S("rect", { x: W - 26, y: y - 4, width: 8, height: h + 8, rx: 3, fill: "#94a3b8" }, s);
	// penanda garis dosis
	S("line", { x1: xf, y1: y + h + 2, x2: xf, y2: y + h + 12, stroke: "#ef4444", "stroke-width": 2 }, s);
	S("text", { x: Math.min(W - 40, Math.max(40, xf)), y: y + h + 24, "text-anchor": "middle", class: "mp-dv-mark" }, s).textContent = `${n2(ml)} mL`;
	S("text", f > 0.5 ? { x: x0, y: y + h + 24, "text-anchor": "start", class: "mp-dv-sc" } : { x: x0 + L, y: y + h + 24, "text-anchor": "end", class: "mp-dv-sc" }, s).textContent = `spuit ${cap} mL`;
	return s;
}
function dropperArt(ml: number, color: string, big: boolean): SVGElement {
	const cap = 1; const n = Math.min(big ? 4 : 3, Math.max(1, Math.ceil(ml / cap - 1e-9)));
	const gap = 46; const W = n * gap + 8, H = 120;
	const s = svg(W, H, "is-drop" + (big ? " is-big" : ""));
	const defs = S("defs", {}, s);
	for (let i = 0; i < n; i++) {
		const f = Math.max(0, Math.min(1, (ml - i * cap) / cap)); const cx = 8 + gap / 2 + i * gap;
		const g = S("g", { class: "mp-dv-pc", style: `--i:${i}` }, s);
		S("rect", { x: cx - 9, y: 4, width: 18, height: 24, rx: 9, fill: "#475569" }, g);
		const tube = `M ${cx - 6} 28 L ${cx + 6} 28 L ${cx + 6} 96 L ${cx + 2} 112 L ${cx - 2} 112 L ${cx - 6} 96 Z`;
		const cp = id("dp"); S("path", { d: tube }, S("clipPath", { id: cp }, defs));
		const top = 96 - 66 * f;
		S("rect", { x: cx - 8, y: top, width: 16, height: 120 - top, fill: color, "clip-path": `url(#${cp})`, class: "mp-dv-rise" }, g);
		S("path", { d: tube, fill: "none", stroke: "#64748b", "stroke-width": 1.4 }, g);
		for (let k = 1; k <= 5; k++) { const yy = 96 - (66 * k) / 5; S("line", { x1: cx + 6, y1: yy, x2: cx + (k % 5 === 0 ? 12 : 9), y2: yy, stroke: "#475569", "stroke-width": 1 }, g); }
		S("text", { x: cx + 14, y: 33, class: "mp-dv-sc", style: "font-size:7px" }, g).textContent = "1";
		S("text", { x: cx, y: 120, "text-anchor": "middle", class: "mp-dv-tv", style: "font-size:8px" }, g).textContent = f >= 0.999 ? "1 mL" : `${n2(f)} mL`;
	}
	return s;
}
function bagArt(ml: number, total: number, big: boolean): SVGElement {
	const s = svg(110, 130, "is-bag" + (big ? " is-big" : ""));
	const defs = S("defs", {}, s);
	S("rect", { x: 47, y: 2, width: 16, height: 10, rx: 4, fill: "#94a3b8" }, s);
	const body = "M 18 18 Q 18 12 26 12 L 84 12 Q 92 12 92 18 L 92 92 Q 92 104 80 108 L 30 108 Q 18 104 18 92 Z";
	const cp = id("ib"); S("path", { d: body }, S("clipPath", { id: cp }, defs));
	S("path", { d: body, fill: "#f8fafc", stroke: "#94a3b8", "stroke-width": 1.6 }, s);
	const g = S("g", { "clip-path": `url(#${cp})` }, s);
	S("rect", { x: 14, y: 22, width: 82, height: 90, fill: "#bae6fd" }, g);
	const part = total > 0 ? Math.min(1, ml / total) : 0;
	const hy = 22 + 86 * (1 - part);
	S("rect", { x: 14, y: hy, width: 82, height: 112 - hy, fill: "#0ea5e9", class: "mp-dv-rise" }, g);
	S("line", { x1: 18, y1: hy, x2: 92, y2: hy, stroke: "#ef4444", "stroke-width": 1.6, "stroke-dasharray": "4 3" }, s);
	for (let k = 1; k < 5; k++) S("line", { x1: 18, y1: 22 + (86 * k) / 5, x2: 26, y2: 22 + (86 * k) / 5, stroke: "#64748b", "stroke-width": 1 }, s);
	S("rect", { x: 50, y: 108, width: 10, height: 8, fill: "#94a3b8" }, s);
	S("line", { x1: 55, y1: 116, x2: 55, y2: 130, stroke: "#94a3b8", "stroke-width": 2 }, s);
	S("text", { x: 55, y: 60, "text-anchor": "middle", class: "mp-dv-tv" }, s).textContent = `${n1(ml)} mL`;
	S("text", { x: 55, y: 72, "text-anchor": "middle", class: "mp-dv-sc" }, s).textContent = total ? `dari ${n1(total)} mL` : "";
	return s;
}

// ------------------------------------------------------------------ pemilih gambar + cara pemberian
const bagTotal = (pr: Prep) => { const m = pr.label.match(/\/\s?(\d+(?:[.,]\d+)?)\s?mL/i); return m ? parseFloat(m[1].replace(",", ".")) : 0; };
/** Gambar kecil untuk kartu sediaan. */
export function doseThumb(pr: Prep, a: Amt): SVGElement | null {
	if (a.rate) return null;
	if (a.tabs !== undefined) return pr.form === "supp" ? suppArt(a.tabs, false) : tabletsArt(a.tabs, pr.form === "kap", false);
	if (a.ml === undefined) return null;
	if (pr.form === "syr") return spoonsArt(a.ml, syrupColor(pr), false);
	if (pr.form === "drop") return dropperArt(a.ml, "#f472b6", false);
	if (pr.form === "inf") return bagArt(a.ml, bagTotal(pr), false);
	return syringeArt(a.ml, {});
}
/** Panel besar: gambar beranimasi + langkah cara memberikan. */
export function doseStage(parent: HTMLElement, pr: Prep, a: Amt) {
	if (a.rate) return false;
	const st = parent.createDiv("mp-dv-stage");
	const art = st.createDiv("mp-dv-art");
	const how: string[] = [];
	if (a.tabs !== undefined) {
		const q = a.tabs; const w = Math.floor(q + 1e-9), f = Math.round((q - w) * 4) / 4;
		if (pr.form === "supp") {
			art.appendChild(suppArt(q, true));
			how.push(w ? `Siapkan ${w} supositoria ${pr.label.replace(/^Supositoria\s*/i, "")}.` : "", f === 0.5 ? "Untuk ½ bagian: potong supositoria **memanjang** (bukan melintang) dengan pisau bersih — kandungan obat tidak merata di sepanjang supositoria." : f ? `**${frac(f)} supositoria tidak dapat dibagi akurat** — pilih kekuatan supositoria lain atau sediaan cair.` : "", "Basahi ujung dengan air, masukkan ke anus dengan ujung tumpul lebih dulu, rapatkan bokong ± 1 menit.");
		} else if (pr.form === "kap") {
			art.appendChild(tabletsArt(q, true, true));
			how.push(`Berikan ${frac(q)} kapsul ${pr.label.replace(/^Kapsul\s*/i, "")} utuh — kapsul tidak boleh dibagi.`);
		} else {
			art.appendChild(tabletsArt(q, false, true));
			how.push(w ? `Berikan ${w} tablet ${pr.label.replace(/^Tablet\s*/i, "")} utuh.` : "", f ? `Belah tablet menjadi ${f === 0.5 ? "2" : "4"} bagian sama besar (pakai pemotong tablet pada garis belah), berikan ${frac(f)} bagian.` : "", f ? "Bila sulit dibelah rata atau untuk anak kecil, pertimbangkan sediaan cair (sirup/drops) agar dosis lebih tepat." : "");
		}
	} else if (a.ml !== undefined) {
		const ml = a.ml;
		if (pr.form === "syr") {
			const row = art.createDiv("mp-dv-row"); row.appendChild(bottleArt(pr, syrupColor(pr))); row.createDiv({ cls: "mp-dv-arrow", text: "→" }); row.appendChild(spoonsArt(ml, syrupColor(pr), true));
			const full = Math.floor(ml / 5 + 1e-9), rest = Math.round((ml - full * 5) * 10) / 10;
			how.push("Kocok botol sebelum dipakai.", full ? `Isi sendok takar 5 mL **penuh ${full}×**${rest > 0 ? `, lalu sendok berikutnya hanya sampai **${n1(rest)} mL**` : ""}.` : `Isi sendok takar 5 mL hanya sampai **${n1(ml)} mL**.`, `Lebih tepat: pakai **spuit oral** — tarik sampai garis **${n2(ml)} mL**.`, "Jangan memakai sendok makan/teh dapur — ukurannya tidak standar.");
			const sy = art.createDiv("mp-dv-sub"); sy.appendChild(syringeArt(ml, { oral: true, color: syrupColor(pr) }));
		} else if (pr.form === "drop") {
			art.appendChild(dropperArt(ml, "#f472b6", true));
			const full = Math.floor(ml + 1e-9), rest = Math.round((ml - full) * 100) / 100;
			how.push("Gunakan pipet bawaan kemasan (skala mL).", full ? `Isi pipet sampai garis **1 mL** sebanyak **${full}×**${rest > 0 ? `, lalu **${n2(rest)} mL**` : ""}.` : `Isi pipet sampai garis **${n2(ml)} mL**.`, "Teteskan ke sisi dalam pipi bayi perlahan, atau campur sedikit ASI/air.");
		} else if (pr.form === "inf") {
			const total = bagTotal(pr);
			art.appendChild(bagArt(ml, total, true));
			how.push(total && ml < total ? `Dari kantong ${pr.label}, berikan hanya **${n1(ml)} mL** — sisa ${n1(total - ml)} mL dibuang/tidak diberikan.` : `Berikan **${n1(ml)} mL** dari ${pr.label}.`, "Pakai infus pump/burette (buret) agar volume tepat, sesuai lama infus di regimen.");
		} else {
			art.appendChild(syringeArt(ml, { big: true }));
			how.push(`Tarik **${n2(ml)} mL** ke spuit yang sesuai (lihat garis merah).`, pr.mgMl ? `Kadar: ${n2(pr.mgMl)} mg/mL — cek ulang label ampul/vial dan nama obat (5 benar).` : "Cek ulang label ampul/vial (5 benar).", "Buang gelembung udara sebelum memberikan.");
		}
	}
	const h = st.createDiv("mp-dv-how");
	h.createDiv({ cls: "mp-dv-howt", text: "Cara memberikan" });
	const ol = h.createEl("ol");
	for (const x of how.filter(Boolean)) { const li = ol.createEl("li"); x.split("**").forEach((part, i) => (i % 2 ? li.createEl("strong", { text: part }) : li.appendText(part))); }
	return true;
}

// ------------------------------------------------------------------ puyer: gerus → campur → bagi
function mortarArt(): SVGElement {
	const s = svg(120, 96, "is-mortar");
	const defs = S("defs", {}, s); const gM = id("mo"); grad(defs, gM, [[0, "#f8fafc"], [1, "#cbd5e1"]]);
	S("path", { d: "M 10 40 L 110 40 Q 106 84 60 88 Q 14 84 10 40 Z", fill: `url(#${gM})`, stroke: "#94a3b8", "stroke-width": 1.6 }, s);
	S("ellipse", { cx: 60, cy: 40, rx: 50, ry: 8, fill: "#e2e8f0", stroke: "#94a3b8", "stroke-width": 1.4 }, s);
	S("ellipse", { cx: 60, cy: 41, rx: 40, ry: 5, fill: "#fff", class: "mp-dv-powder" }, s);
	const pe = S("g", { class: "mp-dv-pestle" }, s);
	S("rect", { x: 70, y: 2, width: 14, height: 44, rx: 7, fill: "#e2e8f0", stroke: "#94a3b8", "stroke-width": 1.4, transform: "rotate(28 77 24)" }, pe);
	S("rect", { x: 44, y: 88, width: 32, height: 6, rx: 3, fill: "#cbd5e1" }, s);
	return s;
}
function packetsArt(n: number): SVGElement {
	const show = Math.min(12, n); const cols = Math.min(6, show); const rowsN = Math.ceil(show / cols);
	const W = cols * 34 + 8, H = rowsN * 34 + 8;
	const s = svg(W, H, "is-pack");
	for (let i = 0; i < show; i++) {
		const x = 4 + (i % cols) * 34 + 15, y = 4 + Math.floor(i / cols) * 34 + 15;
		const g = S("g", { class: "mp-dv-pc", style: `--i:${i}` }, s);
		S("path", { d: `M ${x} ${y - 13} L ${x + 13} ${y} L ${x} ${y + 13} L ${x - 13} ${y} Z`, fill: "#fffbeb", stroke: "#d6b46a", "stroke-width": 1.3 }, g);
		S("path", { d: `M ${x - 13} ${y} L ${x + 13} ${y} M ${x} ${y - 13} L ${x} ${y + 13}`, stroke: "#e7cf96", "stroke-width": 0.9 }, g);
		S("circle", { cx: x, cy: y, r: 3.2, fill: "#fff", stroke: "#d6b46a", "stroke-width": 0.8 }, g);
	}
	return s;
}
export function puyerStage(parent: HTMLElement, o: { items: { name: string; take: number; per: number }[]; n: number; sl: number; per: number; freq: number; days: number; caps?: boolean }) {
	const st = parent.createDiv("mp-dv-stage mp-dv-puyer");
	st.createDiv({ cls: "mp-dv-howt", text: "Alur meracik puyer" });
	const flow = st.createDiv("mp-dv-flow");
	const step = (k: string, t: string) => { const c = flow.createDiv("mp-dv-step"); c.createDiv({ cls: "mp-dv-sk", text: k }); c.createDiv({ cls: "mp-dv-st", text: t }); return c; };
	const s1 = step("1", "Siapkan & gerus");
	const tl = s1.createDiv("mp-dv-tl");
	for (const it of o.items.slice(0, 5)) { const r = tl.createDiv("mp-dv-ti"); const a = r.createDiv("mp-dv-tia"); a.appendChild(tabletsArt(it.take, false, false)); const t = r.createDiv(); t.createDiv({ cls: "mp-dv-tin", text: it.name }); t.createDiv({ cls: "mp-dv-tis", text: `${frac(it.take)} tablet · ${n1(it.per)} mg/bungkus` }); }
	s1.appendChild(mortarArt());
	const s2 = step("2", "Campur rata");
	s2.createDiv({ cls: "mp-dv-heap", text: o.sl > 0 ? `+ Saccharum lactis ${Math.round(o.sl)} mg` : "Tanpa Saccharum lactis (serbuk obat sudah cukup)" });
	s2.createDiv({ cls: "mp-dv-tis", text: "Gerus halus, campur homogen dengan pengenceran bertingkat (bahan dosis kecil dulu)." });
	const s3 = step("3", `Bagi ${o.n} ${o.caps ? "kapsul" : "bungkus"}`);
	s3.appendChild(packetsArt(o.n));
	s3.createDiv({ cls: "mp-dv-tis", text: `${o.n > 12 ? `(${o.n} bungkus; tampil 12) · ` : ""}± ${Math.round(o.per)} mg tiap ${o.caps ? "kapsul" : "bungkus"} · ${o.freq}× sehari selama ${o.days} hari` });
}

// ------------------------------------------------------------------ racik salep: pot berlapis sesuai komposisi
export function salepJar(parent: HTMLElement, parts: { color: string; g: number; name: string }[], total: number, form: string) {
	const w = parent.createDiv("mp-dv-jarw");
	const s = svg(150, 130, "is-jar");
	const defs = S("defs", {}, s);
	const body = "M 22 40 L 128 40 L 124 112 Q 123 122 112 122 L 38 122 Q 27 122 26 112 Z";
	const cp = id("jr"); S("path", { d: body }, S("clipPath", { id: cp }, defs));
	S("path", { d: body, fill: "#f8fafc", stroke: "#94a3b8", "stroke-width": 1.6 }, s);
	const g = S("g", { "clip-path": `url(#${cp})` }, s);
	let y = 122; const H = 78; const act = parts.reduce((a, p) => a + Math.max(0, p.g), 0); const baseG = Math.max(0, total - act);
	const layers = [...parts.filter((p) => p.g > 0), { color: form === "pasta" ? "#e7e5e4" : "#fffbeb", g: baseG, name: "basis" }];
	layers.forEach((p, i) => { const h = total > 0 ? (p.g / total) * H : 0; y -= h; S("rect", { x: 18, y, width: 114, height: h + 0.6, fill: p.color, class: "mp-dv-layer", style: `--i:${i}` }, g); });
	S("path", { d: "M 22 44 Q 75 34 128 44 L 128 48 Q 75 38 22 48 Z", fill: "#fff", opacity: 0.55 }, g);
	S("rect", { x: 16, y: 26, width: 118, height: 16, rx: 5, fill: "#475569" }, s);
	S("rect", { x: 20, y: 30, width: 110, height: 4, rx: 2, fill: "#64748b" }, s);
	S("rect", { x: 46, y: 70, width: 58, height: 26, rx: 6, fill: "#fff", opacity: 0.92 }, s);
	S("text", { x: 75, y: 82, "text-anchor": "middle", class: "mp-dv-lb" }, s).textContent = `${n1(total)} g`;
	S("text", { x: 75, y: 92, "text-anchor": "middle", class: "mp-dv-lb2" }, s).textContent = form;
	w.appendChild(s);
	const sc = w.createDiv("mp-dv-scale"); sc.createDiv({ cls: "mp-dv-scv", text: `${n1(total)} g` }); sc.createDiv({ cls: "mp-dv-scl", text: "timbangan" });
}

// ------------------------------------------------------------------ etiket pasien (putih = obat dalam, biru = obat luar)
export interface Etk { kind: "dalam" | "luar"; title: string; art?: SVGElement | null; dose: string; freq: number; when?: string; days?: number; total?: string; notes?: string[]; patient?: string; prn?: boolean; footer?: string; big?: boolean; schedule?: string[] }
const SLOT: Record<number, [string, string][]> = {
	1: [["🌅", "Pagi"]], 2: [["🌅", "Pagi"], ["🌙", "Malam"]], 3: [["🌅", "Pagi"], ["☀️", "Siang"], ["🌙", "Malam"]],
	4: [["🌅", "06.00"], ["☀️", "12.00"], ["🌇", "18.00"], ["🌙", "24.00"]], 5: [["🕕", "06"], ["🕘", "10"], ["🕑", "14"], ["🕕", "18"], ["🕙", "22"]], 6: [["🕕", "06"], ["🕙", "10"], ["🕑", "14"], ["🕕", "18"], ["🕙", "22"], ["🕑", "02"]],
};
export function packetArt(n = 1): SVGElement { return packetsArt(n); }
export function jarArt(color = "#fde68a"): SVGElement {
	const s = svg(80, 70, "is-jarmini");
	S("rect", { x: 10, y: 8, width: 60, height: 12, rx: 4, fill: "#475569" }, s);
	S("path", { d: "M 14 20 L 66 20 L 63 60 Q 62 66 56 66 L 24 66 Q 18 66 17 60 Z", fill: color, stroke: "#94a3b8", "stroke-width": 1.4 }, s);
	S("rect", { x: 24, y: 34, width: 32, height: 16, rx: 4, fill: "#fff", opacity: 0.9 }, s);
	return s;
}
export function etiketCard(parent: HTMLElement, o: Etk): HTMLElement {
	const card = parent.createDiv(`mp-et is-${o.kind}${o.big ? " is-big" : ""}`);
	const hd = card.createDiv("mp-et-h");
	hd.createSpan({ cls: "mp-et-k", text: o.kind === "luar" ? "OBAT LUAR" : "OBAT DALAM" });
	hd.createSpan({ cls: "mp-et-d", text: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" }) });
	const pt = card.createDiv("mp-et-pt"); pt.createSpan({ text: "Nama: " }); pt.createSpan({ cls: "mp-et-ptn", text: o.patient?.trim() || "……………………" });
	const main = card.createDiv("mp-et-main");
	if (o.art) { const a = main.createDiv("mp-et-art"); a.appendChild(o.art); }
	const tx = main.createDiv("mp-et-tx");
	const onlyPrn = o.freq <= 0 && !(o.schedule ?? []).length;
	tx.createDiv({ cls: "mp-et-big", text: onlyPrn ? `${o.dose} bila perlu` : `${o.freq} × sehari ${o.dose}` });
	tx.createDiv({ cls: "mp-et-title", text: o.title });
	if (o.prn) tx.createDiv({ cls: "mp-et-prn", text: "bila perlu (p.r.n.)" });
	if (onlyPrn) {
		const log = card.createDiv("mp-et-log");
		const lb = log.createEl("button", { cls: "mp-et-logb", text: "＋ Catat pemakaian sekarang" });
		lb.onclick = () => { const t = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }); const c = log.createSpan({ cls: "mp-et-logt", text: `✓ ${t}` }); c.onclick = () => c.remove(); };
		card.createDiv({ cls: "mp-et-prog", text: "Pakai hanya saat perlu — jaga jarak antar-pemakaian sesuai petunjuk dokter/apoteker" });
	}
	const sch = card.createDiv("mp-et-sch");
	if (onlyPrn) { const meta0 = card.createDiv("mp-et-meta"); if (o.when) meta0.createSpan({ cls: "mp-et-m", text: `🍽️ ${o.when}` }); if (o.total) meta0.createSpan({ cls: "mp-et-m", text: `📦 ${o.total}` }); for (const n of o.notes ?? []) card.createDiv({ cls: "mp-et-note", text: n }); if (o.footer) card.createDiv({ cls: "mp-et-foot", text: o.footer }); return card; }
	const icOf = (x: string) => (/^pagi/i.test(x) ? "🌅" : /^siang/i.test(x) ? "☀️" : /^sore/i.test(x) ? "🌇" : /^malam/i.test(x) ? "🌙" : "🕒");
	const slots = (o.schedule ?? []).length ? o.schedule!.map((x) => [icOf(x), x] as [string, string]) : SLOT[Math.max(1, Math.min(6, o.freq))] ?? SLOT[3];
	slots.forEach(([ic, l], i) => {
		const b = sch.createEl("button", { cls: "mp-et-slot", attr: { "aria-pressed": "false", title: "Ketuk bila dosis ini sudah diminum/dipakai" } });
		b.style.setProperty("--i", String(i));
		b.createSpan({ cls: "mp-et-si", text: ic }); b.createSpan({ cls: "mp-et-sl", text: l }); b.createSpan({ cls: "mp-et-sc", text: "✓" });
		b.onclick = () => { const on = !b.hasClass("is-on"); b.toggleClass("is-on", on); b.setAttr("aria-pressed", String(on)); const all = sch.querySelectorAll(".mp-et-slot").length, dn = sch.querySelectorAll(".mp-et-slot.is-on").length; prog.setText(dn === all ? "✓ Semua dosis hari ini selesai" : `${dn}/${all} dosis hari ini`); prog.toggleClass("is-done", dn === all); };
	});
	const prog = card.createDiv({ cls: "mp-et-prog", text: `0/${slots.length} dosis hari ini · ketuk jam minum untuk menandai` });
	const meta = card.createDiv("mp-et-meta");
	if (o.when) meta.createSpan({ cls: "mp-et-m", text: `🍽️ ${o.when}` });
	if (o.days) meta.createSpan({ cls: "mp-et-m", text: `📅 selama ${o.days} hari` });
	if (o.total) meta.createSpan({ cls: "mp-et-m", text: `📦 ${o.total}` });
	for (const n of o.notes ?? []) card.createDiv({ cls: "mp-et-note", text: n });
	if (o.footer) card.createDiv({ cls: "mp-et-foot", text: o.footer });
	return card;
}
