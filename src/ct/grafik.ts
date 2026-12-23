/**
 * MedPro 8 — grafik alat klinis (SVG tanpa pustaka). Lebar mengikuti wadah, satu sumbu Y per grafik, garis acuan bernama,
 * dan pembacaan nilai lewat kursor, sentuh, atau papan ketik. Nilai yang sama selalu tersedia di tabel halaman.
 * Warna seri memakai --mp-g1..7 (urutan tetap, lolos uji buta warna & kontras pada tema terang dan gelap).
 */
import { angka } from "./angka";
import { svg } from "../ui/kit8";

export const jamPendek = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };
export const tglPendek = (t: number) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
export const waktuPendek = (t: number, kini = Date.now()) => (new Date(t).toDateString() === new Date(kini).toDateString() ? jamPendek(t) : `${tglPendek(t)} ${jamPendek(t)}`);

/** Titik sumbu yang rapi: kelipatan 1, 2, 2,5, atau 5 × 10ⁿ. */
export function sumbuRapi(a: number, b: number, n = 4): number[] { if (!(b > a)) return [a]; const k = (b - a) / n, p = 10 ** Math.floor(Math.log10(k)), s = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= k - 1e-12)!, r: number[] = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) r.push(Math.abs(v) < s * 1e-6 ? 0 : +v.toPrecision(12)); return r; }
const LANGKAH = [1, 2, 3, 4, 6, 12, 24, 48, 72, 168, 336, 720].map((x) => x * 36e5);
/** Titik sumbu waktu pada jam atau hari bulat setempat. */
export function sumbuWaktu(a: number, b: number, n: number): number[] { const s = LANGKAH.find((x) => (b - a) / x <= n) ?? (b - a) / n, d = new Date(a); d.setHours(0, 0, 0, 0); const r: number[] = []; for (let t = d.getTime(); t <= b; t += s) if (t >= a) r.push(t); return r; }

export interface Seri { n: string; k: number; p: [number, number][]; /** putus-putus: perkiraan/proyeksi */ putus?: boolean; titik?: boolean; /** kelas warna khusus, mis. "g-in" */ kls?: string }
export interface GrafikO { label: string; tinggi?: number; y?: [number, number]; x?: [number, number]; pita?: { a?: number; b?: number; t?: string }; acuan?: { v: number; t: string; bahaya?: boolean }[]; fx?: (x: number) => string; fy?: (y: number) => string; u?: string; /** garis "sekarang" */ kini?: number; waktu?: boolean; tanda?: { x: number; t: string }[]; legenda?: boolean; nol?: boolean; pilih?: (x: number) => void; xl?: string }

const L0 = 44, R0 = 14, T0 = 12, B0 = 24;
/** Wadah grafik yang menggambar ulang saat lebar berubah; berhenti sendiri ketika dilepas dari halaman. */
export function kanvas(h: HTMLElement, tinggi: number, label: string, draw: (s: SVGElement, W: number, H: number, box: HTMLElement) => void): HTMLElement {
	const box = h.createDiv({ cls: "mp-ak-gr" }); box.style.height = `${tinggi}px`; let w0 = 0; const go = (W: number) => { if (W < 40) return; w0 = W; box.querySelectorAll("svg, .mp-ak-tip").forEach((x) => x.remove()); const s = svg("svg", { viewBox: `0 0 ${W} ${tinggi}`, width: W, height: tinggi, role: "img", "aria-label": label, tabindex: 0 }) as SVGElement; box.appendChild(s); draw(s, W, tinggi, box); };
	const ro = new ResizeObserver((e) => { if (!box.isConnected) { ro.disconnect(); return; } const W = Math.round(e[0].contentRect.width); if (Math.abs(W - w0) > 1) go(W); }); ro.observe(box); window.setTimeout(() => { if (!w0 && box.clientWidth) go(box.clientWidth); }, 0); return box;
}
export const teksSvg = (s: Element, x: number, y: number, t: string, cls: string, a: Record<string, string | number> = {}) => { const e = svg("text", { x, y, class: cls, ...a }, s); e.textContent = t; return e; };
/** Lapisan baca nilai: tip mengikuti titik terdekat, juga dengan panah kiri/kanan. */
export function bacaNilai(box: HTMLElement, s: SVGElement, X: number[], px: (v: number) => number, isi: (i: number) => { j: string; r: [string, string, string][] }, o: { atas: number; bawah: number; pilih?: (i: number) => void }) {
	if (!X.length) return; const tip = box.createDiv({ cls: "mp-ak-tip" }), ln = svg("line", { y1: o.atas, y2: o.bawah, class: "hair" }, s); let i = -1; const W = () => s.clientWidth || box.clientWidth;
	const show = (n: number) => { i = n; const D = isi(n), x = px(X[n]); ln.setAttribute("x1", String(x)); ln.setAttribute("x2", String(x)); s.classList.add("is-baca"); tip.empty(); tip.createDiv({ cls: "j", text: D.j }); for (const [kls, n2, v] of D.r) { const r = tip.createDiv("r"); if (kls) r.createSpan({ cls: "k " + kls }); r.createEl("b", { text: v }); r.createSpan({ text: n2 }); } tip.addClass("is-on"); const tw = tip.offsetWidth; tip.style.left = `${Math.max(0, Math.min(W() - tw, x + 12 + tw > W() ? x - tw - 12 : x + 12))}px`; }, hide = () => { i = -1; s.classList.remove("is-baca"); tip.removeClass("is-on"); };
	const at = (e: PointerEvent) => { const x = e.clientX - s.getBoundingClientRect().left; let b = 0; X.forEach((v, n) => { if (Math.abs(px(v) - x) < Math.abs(px(X[b]) - x)) b = n; }); return b; };
	s.addEventListener("pointermove", (e) => show(at(e as PointerEvent))); s.addEventListener("pointerdown", (e) => show(at(e as PointerEvent))); s.addEventListener("pointerleave", hide); s.addEventListener("blur", hide); if (o.pilih) s.addEventListener("click", (e) => o.pilih!(at(e as PointerEvent)));
	s.addEventListener("keydown", (ev) => { const e = ev as KeyboardEvent, d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); show(Math.max(0, Math.min(X.length - 1, i < 0 ? X.length - 1 : i + d))); } else if (e.key === "Enter" && i >= 0 && o.pilih) o.pilih(i); else if (e.key === "Escape") hide(); });
}
export function legenda(h: HTMLElement, L: { n: string; kls: string; garis?: boolean; putus?: boolean }[]) { const g = h.createDiv("mp-ak-lg"); for (const x of L) { const s = g.createSpan(); s.createSpan({ cls: `k ${x.kls}${x.garis ? " is-garis" : ""}${x.putus ? " is-putus" : ""}` }); s.appendText(x.n); } return g; }
const kls = (s: Seri) => s.kls ?? `g${s.k}`;

/** Grafik garis: nilai serial, proyeksi, pita rentang, dan garis acuan bernama. */
export function garis(h: HTMLElement, S: Seri[], o: GrafikO): HTMLElement {
	const A = S.flatMap((s) => s.p), fy = o.fy ?? ((v: number) => angka(v)), fx = o.fx ?? ((v: number) => (o.waktu ? waktuPendek(v) : angka(v))), w = h.createDiv("mp-ak-gw"); if (o.legenda !== false && S.length > 1) legenda(w, S.map((s) => ({ n: s.n, kls: kls(s), garis: true, putus: s.putus })));
	return kanvas(w, o.tinggi ?? 190, o.label, (s, W, H, box) => {
		const ys = [...A.map((p) => p[1]), ...(o.acuan ?? []).map((a) => a.v), ...(o.nol ? [0] : [])].filter(isFinite), xs = A.map((p) => p[0]), x0 = o.x?.[0] ?? Math.min(...xs, o.kini ?? Infinity), x1 = o.x?.[1] ?? Math.max(...xs, o.kini ?? -Infinity); let y0 = o.y?.[0] ?? Math.min(...ys), y1 = o.y?.[1] ?? Math.max(...ys); if (!o.y) { const r = y1 - y0 || Math.abs(y1) * .2 || 1; y0 -= r * .1; y1 += r * .12; if (o.nol && y0 < 0 && Math.min(...ys) >= 0) y0 = 0; }
		const px = (v: number) => (x1 === x0 ? (L0 + W - R0) / 2 : L0 + ((v - x0) / (x1 - x0)) * (W - L0 - R0)), py = (v: number) => T0 + (1 - (v - y0) / (y1 - y0)) * (H - T0 - B0), cl = (v: number) => Math.max(T0, Math.min(H - B0, v));
		if (o.pita) { const a = cl(o.pita.b === undefined ? T0 : py(o.pita.b)), b = cl(o.pita.a === undefined ? H - B0 : py(o.pita.a)); if (b > a) svg("rect", { x: L0, y: a, width: W - L0 - R0, height: b - a, class: "pita" }, s); if (o.pita.t) teksSvg(s, W - R0 - 5, Math.max(a + 12, T0 + 10), o.pita.t, "ax", { "text-anchor": "end" }); }
		for (const v of sumbuRapi(y0, y1, H < 130 ? 3 : 4)) { svg("line", { x1: L0, x2: W - R0, y1: py(v), y2: py(v), class: "gr" }, s); teksSvg(s, L0 - 7, py(v) + 3.5, fy(v), "ax", { "text-anchor": "end" }); }
		const tk = x1 === x0 ? [x0] : o.waktu ? sumbuWaktu(x0, x1, Math.max(2, Math.floor((W - L0) / 74))) : sumbuRapi(x0, x1, Math.max(2, Math.floor((W - L0) / 70))), hari = o.waktu && tk.length > 1 && tk[1] - tk[0] >= 864e5; for (const v of tk) teksSvg(s, px(v), H - 7, o.waktu ? (hari || new Date(v).getHours() === 0 ? tglPendek(v) : jamPendek(v)) : fx(v), "ax", { "text-anchor": px(v) > W - R0 - 18 ? "end" : "middle" });
		for (const m of o.tanda ?? []) { svg("line", { x1: px(m.x), x2: px(m.x), y1: T0, y2: H - B0, class: "md" }, s); teksSvg(s, px(m.x) + 4, T0 + 9, m.t, "ax"); } if (o.kini !== undefined && o.kini >= x0 && o.kini <= x1) svg("line", { x1: px(o.kini), x2: px(o.kini), y1: T0, y2: H - B0, class: "kini" }, s);
		let pakai: number[] = []; for (const a of o.acuan ?? []) { if (a.v < y0 || a.v > y1) continue; const y = py(a.v); svg("line", { x1: L0, x2: W - R0, y1: y, y2: y, class: "ac" + (a.bahaya ? " is-bad" : "") }, s); let ty = y - 4; while (pakai.some((q) => Math.abs(q - ty) < 12)) ty += 12; pakai.push(ty); teksSvg(s, L0 + 4, ty, a.t, "act"); } pakai = [];
		for (const q of S) { const P = q.p.filter((p) => isFinite(p[1])); if (!P.length) continue; if (P.length > 1) svg("polyline", { points: P.map((p) => `${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join(" "), class: `ln ${kls(q)}${q.putus ? " is-putus" : ""}` }, s); if (q.titik !== false) for (const p of P.length > 16 ? [P[P.length - 1]] : P) svg("circle", { cx: px(p[0]), cy: py(p[1]), r: 4, class: `pt ${kls(q)}` }, s); }
		const X = [...new Set(xs)].sort((a, b) => a - b); bacaNilai(box, s, X, px, (i) => ({ j: fx(X[i]), r: S.map((q) => { const p = q.p.find((z) => z[0] === X[i]); return p && isFinite(p[1]) ? ([kls(q), S.length > 1 ? q.n : q.n, `${fy(p[1])}${o.u ? ` ${o.u}` : ""}`] as [string, string, string]) : null; }).filter((z): z is [string, string, string] => !!z) }), { atas: T0, bawah: H - B0, pilih: o.pilih ? (i) => o.pilih!(X[i]) : undefined });
	});
}

export interface Batang { x: string; a: number; b: number; j: string; /** kolom berjalan/belum lengkap */ jalan?: boolean }
/** Batang cermin: nilai a ke atas garis nol, nilai b ke bawah, skala sama. */
export function cermin(h: HTMLElement, D: Batang[], o: { label: string; a: string; b: string; u: string; tinggi?: number; pilih?: (i: number) => void }): HTMLElement {
	const w = h.createDiv("mp-ak-gw"); legenda(w, [{ n: o.a, kls: "g-in" }, { n: o.b, kls: "g-out" }]);
	return kanvas(w, o.tinggi ?? 176, o.label, (s, W, H, box) => {
		const mx = Math.max(1, ...D.map((d) => d.a)), mn = Math.max(1, ...D.map((d) => d.b)), sp = (H - T0 - B0) / (mx + mn), y0 = T0 + mx * sp, bw = (W - L0 - R0) / D.length, t = Math.min(24, Math.max(3, bw - 2)), px = (i: number) => L0 + bw * (i + .5); for (const v of sumbuRapi(-mn, mx, 4)) { const y = y0 - v * sp; svg("line", { x1: L0, x2: W - R0, y1: y, y2: y, class: v === 0 ? "nol" : "gr" }, s); teksSvg(s, L0 - 7, y + 3.5, angka(Math.abs(v)), "ax", { "text-anchor": "end" }); }
		const bar = (x: number, n: number, up: boolean, c: string) => { const z = Math.max(n * sp, n > 0 ? 1.5 : 0); if (!z) return; const r = Math.min(4, z, t / 2), l = x - t / 2, e = x + t / 2, a = up ? y0 - .5 : y0 + .5, b = up ? a - z : a + z, k = up ? 1 : -1; svg("path", { d: `M${l} ${a}V${b + r * k}Q${l} ${b} ${l + r} ${b}H${e - r}Q${e} ${b} ${e} ${b + r * k}V${a}Z`, class: `bt ${c}` }, s); }; D.forEach((d, i) => { bar(px(i), d.a, true, "g-in" + (d.jalan ? " is-jalan" : "")); bar(px(i), d.b, false, "g-out" + (d.jalan ? " is-jalan" : "")); }); const e = Math.max(1, Math.ceil(D.length / Math.max(2, Math.floor((W - L0) / 46)))); D.forEach((d, i) => { if (i % e === 0) teksSvg(s, px(i), H - 7, d.x, "ax", { "text-anchor": "middle" }); });
		bacaNilai(box, s, D.map((_, i) => i), px, (i) => ({ j: D[i].j, r: [["g-in", o.a, `${angka(D[i].a)} ${o.u}`], ["g-out", o.b, `${angka(D[i].b)} ${o.u}`], ["", "selisih", `${D[i].a - D[i].b > 0 ? "+" : ""}${angka(D[i].a - D[i].b)} ${o.u}`]] }), { atas: T0, bawah: H - B0, pilih: o.pilih });
	});
}
