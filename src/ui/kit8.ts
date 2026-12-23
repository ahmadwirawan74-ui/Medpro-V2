/**
 * MedPro — komponen untuk fitur 6.x–8.x, memakai komponen ASLI 5.13 (src/ui/ds.ts & src/kit.ts):
 * kartu, tombol, lencana, segmen, kolom cari, keadaan kosong, kepala halaman, daftar, dan grafik kecil.
 * Nama & tanda tangan fungsi tidak berubah supaya logika modul baru tidak perlu disentuh; yang berubah hanya markup-nya.
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { pageHead, searchBox, seg as segK } from "../kit";
import { dsBadge, dsBtn, dsEmpty, dsIconBtn, type DsTone } from "./ds";
import { lineIcon, lineName } from "./ikon";

export type Tone = DsTone;
export const icon = (h: HTMLElement, name: string, size = 16): HTMLElement => lineIcon(h, name, size);

const VAR = { "": "", primary: "primary", mod: "primary", soft: "soft", ghost: "ghost", danger: "danger" } as const;
export function btn(h: HTMLElement, label: string, ic: string, on: (e: MouseEvent) => void, kind: "" | "primary" | "mod" | "soft" | "ghost" | "danger" = "", o: { sm?: boolean; title?: string; cls?: string } = {}): HTMLButtonElement {
	const b = dsBtn(h, label, { icon: ic ? lineName(ic) : undefined, variant: VAR[kind], size: o.sm ? "sm" : undefined, title: o.title, cls: o.cls }); b.type = "button";
	b.onclick = (e) => { e.stopPropagation(); on(e); }; return b;
}
export function ib(h: HTMLElement, ic: string, label: string, on: (e: MouseEvent) => void, o: { on?: boolean; cls?: string; text?: string } = {}): HTMLButtonElement {
	const b = dsIconBtn(h, lineName(ic), label, on, { cls: o.cls, on: o.on }); if (o.on !== undefined) b.setAttr("aria-pressed", String(o.on)); if (o.text) { b.addClass("has-t"); b.createSpan({ text: o.text }); } return b;
}
/** Lencana kecil. `code` = huruf mono untuk ICD, kompetensi, RM, dosis. */
export function tag(h: HTMLElement, text: string, o: { tone?: Tone; code?: boolean; icon?: string; title?: string; line?: boolean } = {}): HTMLElement {
	const t = dsBadge(h, "", o.tone ?? ""); t.addClass("mp-tag"); if (o.code) t.addClass("is-code"); if (o.line) t.addClass("is-line"); if (o.title) t.title = o.title;
	if (o.icon) icon(t, o.icon, 12); t.createSpan({ text }); return t;
}
const ST: Record<string, string> = { red: "octagon-alert", amber: "triangle-alert", green: "circle-check", blue: "info", slate: "minus", "": "circle", violet: "circle-dot", teal: "circle-dot" };
/** Status klinis: selalu ikon + teks + warna (tidak mengandalkan warna saja). */
export const status = (h: HTMLElement, tone: Tone, text: string): HTMLElement => { const s = h.createSpan({ cls: "mp-sts" + (tone ? " is-" + tone : "") }); icon(s, ST[tone], 14); s.createSpan({ text }); return s; };

export interface PaneOpt { title?: string; icon?: string; sub?: string; cls?: string; tone?: Tone; right?: (h: HTMLElement) => void; fold?: boolean; open?: boolean }
/** Kartu berjudul 5.13 (.mp-k-card). */
export function pane(h: HTMLElement, o: PaneOpt = {}): HTMLElement {
	const p = h.createDiv(["mp-k-card", o.tone ? "is-" + o.tone : "", o.cls ?? ""].filter(Boolean).join(" "));
	if (o.title) {
		const hd = p.createDiv("mp-k-card-h"); if (o.icon) setIcon(hd.createSpan("mp-k-card-ic"), lineName(o.icon));
		const t = hd.createDiv("mp-k-card-tw"); t.createDiv({ cls: "mp-k-card-t", text: o.title }); if (o.sub) t.createDiv({ cls: "mp-k-card-sub", text: o.sub });
		if (o.right) o.right(hd.createDiv("mp-k-card-r"));
		if (o.fold) {
			setIcon(hd.createSpan({ cls: "mp-k-card-chev", attr: { "aria-hidden": "true" } }), "chevron-down"); hd.addClass("is-foldable"); hd.tabIndex = 0; hd.setAttr("role", "button");
			const set = (v: boolean) => { p.toggleClass("is-fold", !v); hd.setAttr("aria-expanded", String(v)); }; set(o.open !== false); const go = () => set(p.hasClass("is-fold"));
			hd.onclick = (e) => { if (!(e.target as HTMLElement).closest("button, a, input, select, .mp-k-card-r")) go(); }; hd.onkeydown = (e) => { if (e.target === hd && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(); } };
		}
	}
	return p.createDiv("mp-k-card-b");
}
export function seg<T extends string>(h: HTMLElement, opts: readonly (readonly [T, string, string?])[], cur: T, on: (v: T) => void, label = "Pilihan", cls = ""): HTMLElement {
	const s = segK(h, opts.map(([v, l]) => [v, l] as [T, string]), cur, on); s.setAttr("aria-label", label); if (cls) s.addClass(...cls.split(" ").filter(Boolean));
	const B = Array.from(s.querySelectorAll<HTMLButtonElement>(".mp-k-seg-b")); opts.forEach(([, , ic], i) => { if (ic) B[i].prepend(icon(B[i], ic, 15)); });
	s.onkeydown = (e) => { const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (!d) return; e.preventDefault(); const i = Math.max(0, B.findIndex((b) => b.hasClass("is-on"))), n = (i + d + B.length) % B.length; B[n].click(); B[n].focus(); };
	return s;
}
export function search(h: HTMLElement, ph: string, val: string, on: (q: string) => void, o: { wait?: number; cls?: string } = {}): HTMLInputElement {
	let t = 0; const i = searchBox(h, ph, val, () => { window.clearTimeout(t); t = window.setTimeout(() => on(i.value), o.wait ?? 80); }, o.cls ?? ""); i.setAttrs({ "data-nosave": "1", "data-no-frasa": "", autocomplete: "off", spellcheck: "false" }); return i;
}
export function empty(h: HTMLElement, ic: string, title: string, sub = "", act?: { label: string; icon?: string; on: () => void }): HTMLElement { return dsEmpty(h, lineName(ic), title, sub, act ? { ...act, icon: act.icon ? lineName(act.icon) : undefined } : undefined); }
/** Kepala halaman 5.13: ikon, judul, keterangan; mengembalikan wadah aksi. */
export const head = (h: HTMLElement, o: { icon: string; title: string; sub?: string; color?: string }): HTMLElement => pageHead(h, { icon: lineName(o.icon), title: o.title, sub: o.sub ?? "", color: o.color ?? "" });

// ---------------------------------------------------------------- daftar virtual
export interface VList<T> { set: (items: T[], keep?: boolean) => void; show: (i: number) => void; refresh: () => void; focus: () => void; el: HTMLElement }
/** Daftar panjang: hanya baris yang terlihat (+ cadangan) yang ada di DOM. ↑/↓/PageUp/PageDown/Home/End/Enter didukung. */
export function vlist<T>(h: HTMLElement, o: { rowH: (it: T) => number; row: (el: HTMLElement, it: T, i: number) => void; open: (it: T, e: MouseEvent | KeyboardEvent) => void; on?: (it: T) => boolean; skip?: (it: T) => boolean; label: string; cls?: string }): VList<T> {
	const box = h.createDiv({ cls: ("mp-vl " + (o.cls ?? "")).trim(), attr: { role: "listbox", "aria-label": o.label, tabindex: "0" } }), pad = box.createDiv("mp-vl-p"), win = pad.createDiv("mp-vl-w");
	let L: T[] = [], Y: number[] = [0], a = -1, b = -1, cur = -1, raf = 0;
	const measure = () => { Y = new Array(L.length + 1); Y[0] = 0; for (let i = 0; i < L.length; i++) Y[i + 1] = Y[i] + o.rowH(L[i]); pad.style.height = Y[L.length] + "px"; };
	const at = (y: number) => { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (Y[m + 1] <= y) lo = m + 1; else hi = m; } return lo; };
	const draw = (force = false) => {
		raf = 0; if (!box.isConnected) return; const n = L.length, vh = box.clientHeight || 600, s = Math.max(0, at(box.scrollTop) - 6), e = Math.min(n, at(box.scrollTop + vh) + 7);
		if (!force && s === a && e === b) return; a = s; b = e; win.empty(); win.style.transform = `translateY(${Y[s] ?? 0}px)`;
		for (let i = s; i < e; i++) {
			const sk = o.skip?.(L[i]), on = !sk && !!o.on?.(L[i]), r = win.createDiv({ cls: "mp-vl-r" + (sk ? " is-cat" : "") + (i === cur ? " is-cur" : "") + (on ? " is-on" : ""), attr: sk ? { role: "presentation" } : { role: "option", "aria-selected": String(on), "aria-posinset": String(i + 1), "aria-setsize": String(n) } });
			r.style.height = Y[i + 1] - Y[i] + "px"; o.row(r, L[i], i); if (!sk) r.onclick = (ev) => { if ((ev.target as HTMLElement).closest("[data-act]")) return; cur = i; o.open(L[i], ev); };
		}
	};
	const req = () => { if (!raf) raf = window.requestAnimationFrame(() => draw()); };
	box.addEventListener("scroll", req, { passive: true });
	const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } draw(true); }); ro.observe(box);
	const show = (i: number) => { if (i < 0) return; const y = Y[i], z = Y[i + 1]; if (y < box.scrollTop) box.scrollTop = Math.max(0, y - 40); else if (z > box.scrollTop + box.clientHeight) box.scrollTop = z - box.clientHeight + 40; draw(true); };
	box.onkeydown = (e) => { const n = L.length; if (!n) return; let i = cur, d = 1; if (e.key === "ArrowDown") i++; else if (e.key === "ArrowUp") { i--; d = -1; } else if (e.key === "Home") i = 0; else if (e.key === "End") { i = n - 1; d = -1; } else if (e.key === "PageDown") i += 10; else if (e.key === "PageUp") { i -= 10; d = -1; } else if (e.key === "Enter" && cur >= 0) { e.preventDefault(); o.open(L[cur], e); return; } else return; e.preventDefault(); i = Math.max(0, Math.min(n - 1, i)); while (i > 0 && i < n - 1 && o.skip?.(L[i])) i += d; if (o.skip?.(L[i])) i -= d; cur = Math.max(0, Math.min(n - 1, i)); show(cur); };
	return { el: box, set: (items, keep = false) => { L = items; measure(); cur = L.findIndex((x) => !o.skip?.(x) && !!o.on?.(x)); if (!keep) box.scrollTop = 0; a = b = -1; draw(true); }, show, refresh: () => draw(true), focus: () => { box.focus({ preventScroll: true }); if (cur < 0) { cur = L.findIndex((x) => !o.skip?.(x)); draw(true); } } };
}

// ---------------------------------------------------------------- grafik kecil (SVG)
const NS = "http://www.w3.org/2000/svg";
export const svg = (tag: string, a: Record<string, string | number>, p?: Element) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); p?.appendChild(e); return e; };
/** Sparkline dengan pita rentang normal. */
export function spark(h: HTMLElement, v: number[], o: { w?: number; h?: number; band?: [number | undefined, number | undefined]; tone?: Tone; label?: string } = {}): SVGElement {
	const W = o.w ?? 72, H = o.h ?? 22, s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "mp-spark" + (o.tone ? " is-" + o.tone : ""), role: "img", "aria-label": o.label ?? `Tren ${v.join(", ")}` }) as SVGElement; h.appendChild(s); if (!v.length) return s;
	const lo0 = Math.min(...v, o.band?.[0] ?? Infinity), hi0 = Math.max(...v, o.band?.[1] ?? -Infinity), r = hi0 - lo0 || 1, lo = lo0 - r * .08, hi = hi0 + r * .08; const x = (i: number) => (v.length === 1 ? W / 2 : 3 + (i / (v.length - 1)) * (W - 6)), y = (n: number) => 2 + (1 - (n - lo) / (hi - lo)) * (H - 4);
	if (o.band && (o.band[0] !== undefined || o.band[1] !== undefined)) { const t = o.band[1] !== undefined ? y(o.band[1]) : 0, b = o.band[0] !== undefined ? y(o.band[0]) : H; svg("rect", { x: 0, y: Math.max(0, t), width: W, height: Math.max(1, Math.min(H, b) - Math.max(0, t)), class: "b" }, s); }
	if (v.length > 1) svg("polyline", { points: v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(" "), class: "l" }, s); svg("circle", { cx: x(v.length - 1), cy: y(v[v.length - 1]), r: 2.4, class: "p" }, s); return s;
}
/** Batang kecil (mis. 7 hari). `goal` menggambar garis target. */
export function bars(h: HTMLElement, v: { l: string; n: number; on?: boolean; t?: string }[], o: { h?: number; goal?: number } = {}): HTMLElement {
	const max = Math.max(o.goal ?? 0, ...v.map((x) => x.n), 1), w = h.createDiv("mp-bars"); w.style.setProperty("--h", (o.h ?? 56) + "px"); if (o.goal) { const g = w.createDiv("mp-bars-g"); g.style.bottom = `calc(16px + ${(o.goal / max) * 100}% - ${(o.goal / max) * 16}px)`; }
	for (const x of v) { const c = w.createDiv({ cls: "mp-bar" + (x.on ? " is-on" : ""), attr: { title: x.t ?? `${x.l}: ${x.n}` } }); c.createDiv("mp-bar-b").createDiv().style.height = `${Math.max(x.n ? 5 : 0, (x.n / max) * 100)}%`; c.createSpan({ text: x.l }); } return w;
}
/** Peta panas kalender (kolom = minggu, baris = Sen–Min). */
export function heat(h: HTMLElement, val: (iso: string) => number, weeks: number, o: { unit: string; levels?: number[] } = { unit: "" }): HTMLElement {
	const lv = o.levels ?? [1, 25, 50, 90], w = h.createDiv({ cls: "mp-heat", attr: { role: "img", "aria-label": `Aktivitas ${weeks} minggu terakhir` } }); const t = new Date(); t.setHours(12, 0, 0, 0); const d = new Date(t); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - (weeks - 1) * 7);
	for (let i = 0; i < weeks * 7; i++) { const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; const n = d > t ? -1 : val(iso); const c = w.createDiv({ cls: "mp-heat-c l" + (n < 0 ? "x" : lv.filter((x) => n >= x).length) }); if (n >= 0) c.title = `${d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })} · ${n} ${o.unit}`; d.setDate(d.getDate() + 1); } return w;
}
/** Radar kompetensi (0..1 per sumbu). */
export function radar(h: HTMLElement, ax: { l: string; v: number; t?: string }[], size = 230): SVGElement {
	const R = size / 2 - 34, C = size / 2, s = svg("svg", { viewBox: `-40 0 ${size + 80} ${size}`, class: "mp-radar", role: "img", "aria-label": ax.map((a) => `${a.l} ${Math.round(a.v * 100)}%`).join(", ") }) as SVGElement; h.appendChild(s); const P = (i: number, r: number) => { const t = -Math.PI / 2 + (i / ax.length) * Math.PI * 2; return [C + Math.cos(t) * r, C + Math.sin(t) * r]; };
	for (const k of [.25, .5, .75, 1]) svg("polygon", { points: ax.map((_, i) => P(i, R * k).map((n) => n.toFixed(1)).join(",")).join(" "), class: "g" }, s); ax.forEach((_, i) => { const [x, y] = P(i, R); svg("line", { x1: C, y1: C, x2: x, y2: y, class: "g" }, s); });
	svg("polygon", { points: ax.map((a, i) => P(i, R * Math.max(.02, a.v)).map((n) => n.toFixed(1)).join(",")).join(" "), class: "v" }, s);
	ax.forEach((a, i) => { const [x, y] = P(i, R * Math.max(.02, a.v)); const c = svg("circle", { cx: x, cy: y, r: 2.6, class: "p" }, s); svg("title", {}, c).textContent = a.t ?? `${a.l}: ${Math.round(a.v * 100)}%`; const [lx, ly] = P(i, R + 13); const t = svg("text", { x: lx, y: ly + 3.5, class: "t", "text-anchor": Math.abs(lx - C) < 8 ? "middle" : lx > C ? "start" : "end" }, s); t.textContent = a.l; }); return s;
}
/** Cincin kemajuan dengan teks di tengah. `set` memperbarui tanpa menggambar ulang. */
export function ring(h: HTMLElement, frac: number, o: { size?: number; w?: number; big?: string; small?: string; tone?: Tone; label?: string } = {}): { el: HTMLElement; set: (f: number, big?: string) => void } {
	const S = o.size ?? 64, w = o.w ?? 6, r = (S - w) / 2, C = 2 * Math.PI * r, box = h.createDiv({ cls: "mp-rg" + (o.tone ? " is-" + o.tone : ""), attr: { role: "img", "aria-label": o.label ?? `${Math.round(frac * 100)}%` } }); box.style.width = box.style.height = S + "px";
	const s = svg("svg", { viewBox: `0 0 ${S} ${S}`, width: S, height: S }) as SVGElement; box.appendChild(s); svg("circle", { cx: S / 2, cy: S / 2, r, "stroke-width": w, class: "t" }, s); const f = svg("circle", { cx: S / 2, cy: S / 2, r, "stroke-width": w, class: "f", "stroke-dasharray": C.toFixed(1), transform: `rotate(-90 ${S / 2} ${S / 2})` }, s);
	const c = box.createDiv("mp-rg-c"), b = c.createDiv({ cls: "mp-rg-b", text: o.big ?? "" }); if (o.small) c.createDiv({ cls: "mp-rg-s", text: o.small });
	const set = (x: number, big?: string) => { f.setAttribute("stroke-dashoffset", (C * (1 - Math.max(0, Math.min(1, x)))).toFixed(1)); if (big !== undefined) b.setText(big); }; set(frac); return { el: box, set };
}
/** Baris daftar ringkas: ikon · judul + keterangan · kanan. */
export function line(h: HTMLElement, o: { icon?: string; color?: string; t: string; s?: string; right?: string | ((r: HTMLElement) => void); on?: () => void; cls?: string; title?: string }): HTMLElement {
	const r = h.createEl(o.on ? "button" : "div", { cls: ("mp-ln " + (o.cls ?? "")).trim(), attr: { ...(o.on ? { type: "button" } : {}), ...(o.title ? { title: o.title } : {}) } }); if (o.color) r.style.setProperty("--c", o.color);
	if (o.icon) icon(r.createSpan("mp-ln-ic"), o.icon, 17); const t = r.createSpan("mp-ln-t"); t.createSpan({ cls: "mp-ln-n", text: o.t }); if (o.s) t.createSpan({ cls: "mp-ln-s", text: o.s });
	if (typeof o.right === "string") r.createSpan({ cls: "mp-ln-r", text: o.right }); else if (o.right) o.right(r.createSpan("mp-ln-r")); if (o.on) r.onclick = o.on; return r;
}

// ---------------------------------------------------------------- tata letak alat: kartu pilihan + isi (tanpa tiga panel permanen)
export interface Split { left: HTMLElement; main: HTMLElement; right: HTMLElement; detail: (on: boolean) => void; openRight: () => void; setLeft: (on: boolean) => void; setRight: (on: boolean) => void; has: { l: () => boolean; r: () => boolean } }
/** Kartu "kanan" yang berisi HASIL ditaruh setelah isi; yang berisi ISIAN ditaruh sebelum isi (di HP). */
const AFTER = new Set(["kaliper", "neuro", "ausk", "polalab"]);
/**
 * Pola halaman alat 5.13: kepala halaman di atas, kolom samping berisi kartu pilihan (dan kartu isian), isi utama di sebelahnya.
 * HP: semuanya bertumpuk satu kolom; kartu pilihan bisa dilipat dan otomatis terlipat setelah sesuatu dipilih.
 */
export function split(hub: HubView, el: HTMLElement, o: { key: string; left: string; right?: string; detail?: boolean; cls?: string; read?: boolean }): Split {
	el.createDiv("mp-ws-atas"); const narrow = hub.contentEl.hasClass("mp-narrow"), w = el.createDiv(["mp-ws", o.cls ?? "", AFTER.has(o.key) ? "is-after" : ""].filter(Boolean).join(" "));
	const L = w.createEl("aside", { cls: "mp-ws-l mp-k-card", attr: { "aria-label": o.left } }), main = w.createDiv("mp-ws-m"), R = w.createEl("aside", { cls: "mp-ws-r mp-k-card", attr: { "aria-label": o.right ?? "" } });
	if (!o.right) R.remove();
	const hd = L.createDiv("mp-ws-fold"); hd.createSpan({ text: o.left }); setIcon(hd.createSpan({ attr: { "aria-hidden": "true" } }), "chevron-down"); hd.setAttrs({ role: "button", tabindex: "0" });
	const left = L.createDiv("mp-ws-b"), right = R.createDiv("mp-ws-b");
	const fold = (v: boolean) => { L.toggleClass("is-fold", v); hd.setAttr("aria-expanded", String(!v)); }; fold(narrow && !!o.detail); hd.onclick = () => fold(!L.hasClass("is-fold")); hd.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hd.click(); } };
	return { left, main, right, detail: (on) => { if (narrow) fold(on); }, setLeft: (on) => fold(!on), setRight: () => undefined, has: { l: () => !L.hasClass("is-fold"), r: () => R.isConnected }, openRight: () => { R.scrollIntoView({ behavior: "smooth", block: "nearest" }); R.querySelector<HTMLElement>("input, select, textarea, button")?.focus({ preventScroll: true }); } };
}
