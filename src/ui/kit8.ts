/**
 * MedPro 8 — komponen pakai ulang (kelas mpu-*, gaya di css/02-komponen.css & css/03-tata.css).
 * Panel, baris, label kode, status klinis, kolom cari, daftar virtual, ruang kerja tiga panel, dan grafik kecil.
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { dsDrawer } from "./ds";
import { isMed, medIcon } from "./icons";

export type Tone = "" | "red" | "amber" | "green" | "blue" | "violet" | "slate" | "teal";
export const icon = (h: HTMLElement, name: string, size = 16): HTMLElement => (isMed(name) ? medIcon(h, name, size) : (() => { const s = h.createSpan({ cls: "mpu-li", attr: { "aria-hidden": "true" } }); setIcon(s, name); return s; })());

export function btn(h: HTMLElement, label: string, ic: string, on: (e: MouseEvent) => void, kind: "" | "primary" | "mod" | "soft" | "ghost" | "danger" = "", o: { sm?: boolean; title?: string; cls?: string } = {}): HTMLButtonElement {
	const b = h.createEl("button", { cls: ["mpu-btn", kind ? "is-" + kind : "", o.sm ? "is-sm" : "", o.cls ?? ""].filter(Boolean).join(" "), attr: { type: "button", ...(o.title ? { title: o.title } : {}) } });
	if (ic) icon(b, ic, 16); if (label) b.createSpan({ text: label }); b.onclick = (e) => { e.stopPropagation(); on(e); }; return b;
}
export function ib(h: HTMLElement, ic: string, label: string, on: (e: MouseEvent) => void, o: { on?: boolean; cls?: string; text?: string } = {}): HTMLButtonElement {
	const b = h.createEl("button", { cls: ("mpu-ib " + (o.cls ?? "")).trim(), attr: { type: "button", "aria-label": label, title: label, ...(o.on !== undefined ? { "aria-pressed": String(o.on) } : {}) } });
	icon(b, ic, 17); if (o.text) b.createSpan({ text: o.text }); b.onclick = (e) => { e.stopPropagation(); on(e); }; return b;
}
/** Label kecil. `code` = huruf mono untuk ICD, kompetensi, RM, dosis. */
export function tag(h: HTMLElement, text: string, o: { tone?: Tone; code?: boolean; icon?: string; title?: string; line?: boolean } = {}): HTMLElement {
	const t = h.createSpan({ cls: ["mpu-tag", o.tone ? "is-" + o.tone : "", o.code ? "is-code" : "", o.line ? "is-line" : ""].filter(Boolean).join(" "), attr: o.title ? { title: o.title } : {} });
	if (o.icon) icon(t, o.icon, 12); t.createSpan({ text }); return t;
}
const ST: Record<string, string> = { red: "octagon-alert", amber: "triangle-alert", green: "circle-check", blue: "info", slate: "minus", "": "circle", violet: "circle-dot", teal: "circle-dot" };
/** Status klinis: selalu ikon + teks + warna (tidak mengandalkan warna saja). */
export const status = (h: HTMLElement, tone: Tone, text: string): HTMLElement => { const s = h.createSpan({ cls: "mpu-st" + (tone ? " is-" + tone : "") }); icon(s, ST[tone], 13); s.createSpan({ text }); return s; };

export interface PaneOpt { title?: string; icon?: string; sub?: string; cls?: string; tone?: Tone; right?: (h: HTMLElement) => void; fold?: boolean; open?: boolean }
export function pane(h: HTMLElement, o: PaneOpt = {}): HTMLElement {
	const p = h.createDiv(["mpu-pane", o.tone ? "is-" + o.tone : "", o.cls ?? ""].filter(Boolean).join(" "));
	if (o.title) {
		const hd = p.createDiv("mpu-pane-h"); if (o.icon) icon(hd.createSpan("mpu-pane-ic"), o.icon, 18); const t = hd.createDiv("mpu-pane-tw"); t.createDiv({ cls: "mpu-pane-t", text: o.title }); if (o.sub) t.createDiv({ cls: "mpu-pane-s", text: o.sub });
		if (o.right) o.right(hd.createDiv("mpu-pane-r"));
		if (o.fold) { const c = hd.createSpan("mpu-pane-v"); setIcon(c, "chevron-down"); hd.addClass("is-fold"); hd.tabIndex = 0; hd.setAttr("role", "button"); const set = (v: boolean) => { p.toggleClass("is-shut", !v); hd.setAttr("aria-expanded", String(v)); }; set(o.open !== false); const go = () => set(p.hasClass("is-shut")); hd.onclick = (e) => { if (!(e.target as HTMLElement).closest("button, a, input, select")) go(); }; hd.onkeydown = (e) => { if (e.target === hd && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(); } }; }
	}
	return p.createDiv("mpu-pane-b");
}
export function seg<T extends string>(h: HTMLElement, opts: readonly (readonly [T, string, string?])[], cur: T, on: (v: T) => void, label = "Pilihan", cls = ""): HTMLElement {
	const s = h.createDiv({ cls: ("mpu-seg " + cls).trim(), attr: { role: "radiogroup", "aria-label": label } });
	const B = opts.map(([v, l, ic]) => { const b = s.createEl("button", { cls: "mpu-seg-b" + (v === cur ? " is-on" : ""), attr: { type: "button", role: "radio", "aria-checked": String(v === cur), tabindex: v === cur ? "0" : "-1" } }); if (ic) icon(b, ic, 15); b.createSpan({ text: l }); b.onclick = () => pick(v); return b; });
	const pick = (v: T) => { B.forEach((b, i) => { const o = opts[i][0] === v; b.toggleClass("is-on", o); b.setAttr("aria-checked", String(o)); b.tabIndex = o ? 0 : -1; }); on(v); };
	s.onkeydown = (e) => { const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (!d) return; e.preventDefault(); const i = B.findIndex((b) => b.hasClass("is-on")); const n = (i + d + B.length) % B.length; pick(opts[n][0]); B[n].focus(); };
	return s;
}
export function search(h: HTMLElement, ph: string, val: string, on: (q: string) => void, o: { wait?: number; cls?: string } = {}): HTMLInputElement {
	const b = h.createDiv(("mpu-search " + (o.cls ?? "")).trim()); setIcon(b.createSpan("mpu-search-ic"), "search"); const i = b.createEl("input", { type: "search", attr: { placeholder: ph, "aria-label": ph, "data-nosave": "1", "data-no-frasa": "", autocomplete: "off", spellcheck: "false" } }); i.value = val;
	let t = 0; i.oninput = () => { window.clearTimeout(t); t = window.setTimeout(() => on(i.value), o.wait ?? 80); }; return i;
}
export function empty(h: HTMLElement, ic: string, title: string, sub = "", act?: { label: string; icon?: string; on: () => void }): HTMLElement {
	const e = h.createDiv("mpu-empty"); icon(e.createDiv("mpu-empty-ic"), ic, 24); e.createDiv({ cls: "mpu-empty-t", text: title }); if (sub) e.createDiv({ cls: "mpu-empty-s", text: sub }); if (act) btn(e, act.label, act.icon ?? "", act.on, "soft"); return e;
}
/** Kepala halaman ringkas: ikon modul, judul, keterangan, aksi. */
export function head(h: HTMLElement, o: { icon: string; title: string; sub?: string }): HTMLElement {
	const d = h.createDiv("mp-k-head"); icon(d.createDiv("mp-k-head-ic"), o.icon, 23); const t = d.createDiv("mp-k-head-t"); t.createEl("h1", { cls: "mp-k-head-title", text: o.title }); if (o.sub) t.createDiv({ cls: "mp-k-head-sub", text: o.sub }); return d.createDiv("mp-k-head-act");
}

// ---------------------------------------------------------------- daftar virtual
export interface VList<T> { set: (items: T[], keep?: boolean) => void; show: (i: number) => void; refresh: () => void; focus: () => void; el: HTMLElement }
/** Daftar panjang: hanya baris yang terlihat (+ cadangan) yang ada di DOM. Tinggi baris boleh berbeda per butir.
 *  ↑/↓/PageUp/PageDown/Home/End/Enter didukung; `skip` menandai baris judul kelompok yang tidak bisa dipilih. */
export function vlist<T>(h: HTMLElement, o: { rowH: (it: T) => number; row: (el: HTMLElement, it: T, i: number) => void; open: (it: T, e: MouseEvent | KeyboardEvent) => void; on?: (it: T) => boolean; skip?: (it: T) => boolean; label: string; cls?: string }): VList<T> {
	const box = h.createDiv({ cls: ("mpu-vl " + (o.cls ?? "")).trim(), attr: { role: "listbox", "aria-label": o.label, tabindex: "0" } }), pad = box.createDiv("mpu-vl-p"), win = pad.createDiv("mpu-vl-w");
	let L: T[] = [], Y: number[] = [0], a = -1, b = -1, cur = -1, raf = 0;
	const measure = () => { Y = new Array(L.length + 1); Y[0] = 0; for (let i = 0; i < L.length; i++) Y[i + 1] = Y[i] + o.rowH(L[i]); pad.style.height = Y[L.length] + "px"; };
	const at = (y: number) => { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (Y[m + 1] <= y) lo = m + 1; else hi = m; } return lo; };
	const draw = (force = false) => {
		raf = 0; if (!box.isConnected) return; const n = L.length, vh = box.clientHeight || 600, s = Math.max(0, at(box.scrollTop) - 6), e = Math.min(n, at(box.scrollTop + vh) + 7);
		if (!force && s === a && e === b) return; a = s; b = e; win.empty(); win.style.transform = `translateY(${Y[s] ?? 0}px)`;
		for (let i = s; i < e; i++) {
			const sk = o.skip?.(L[i]), on = !sk && !!o.on?.(L[i]), r = win.createDiv({ cls: "mpu-vl-r" + (sk ? " is-cat" : "") + (i === cur ? " is-cur" : "") + (on ? " is-on" : ""), attr: sk ? { role: "presentation" } : { role: "option", "aria-selected": String(on), "aria-posinset": String(i + 1), "aria-setsize": String(n) } });
			r.style.height = Y[i + 1] - Y[i] + "px"; o.row(r, L[i], i); if (!sk) r.onclick = (ev) => { if ((ev.target as HTMLElement).closest("[data-act]")) return; cur = i; o.open(L[i], ev); };
		}
	};
	const req = () => { if (!raf) raf = window.requestAnimationFrame(() => draw()); };
	box.addEventListener("scroll", req, { passive: true });
	const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } draw(true); }); ro.observe(box);
	const show = (i: number) => { if (i < 0) return; const y = Y[i], z = Y[i + 1]; if (y < box.scrollTop) box.scrollTop = Math.max(0, y - 40); else if (z > box.scrollTop + box.clientHeight) box.scrollTop = z - box.clientHeight + 40; draw(true); };
	box.onkeydown = (e) => { const n = L.length; if (!n) return; let i = cur, d = 1; if (e.key === "ArrowDown") i++; else if (e.key === "ArrowUp") { i--; d = -1; } else if (e.key === "Home") i = 0; else if (e.key === "End") { i = n - 1; d = -1; } else if (e.key === "PageDown") i += 10; else if (e.key === "PageUp") { i -= 10; d = -1; } else if (e.key === "Enter" && cur >= 0) { e.preventDefault(); o.open(L[cur], e); return; } else return; e.preventDefault(); i = Math.max(0, Math.min(n - 1, i)); while (i > 0 && i < n - 1 && o.skip?.(L[i])) i += d; if (o.skip?.(L[i])) i -= d; cur = Math.max(0, Math.min(n - 1, i)); show(cur); };
	return { el: box, set: (items, keep = false) => { L = items; measure(); cur = L.findIndex((x) => !o.skip?.(x) && !!o.on?.(x)); if (!keep) box.scrollTop = 0; a = b = -1; draw(true); if (cur >= 0 && !keep) { const y = Y[cur]; box.scrollTop = y > box.clientHeight * .6 ? y - box.clientHeight * .35 : 0; draw(true); } }, show, refresh: () => draw(true), focus: () => { box.focus({ preventScroll: true }); if (cur < 0) { cur = L.findIndex((x) => !o.skip?.(x)); draw(true); } } };
}

// ---------------------------------------------------------------- ruang kerja tiga panel
interface PanelStore { panel?: Record<string, { l?: boolean; r?: boolean }> }
export interface Split { left: HTMLElement; main: HTMLElement; right: HTMLElement; detail: (on: boolean) => void; openRight: () => void; setLeft: (on: boolean) => void; setRight: (on: boolean) => void; has: { l: () => boolean; r: () => boolean } }
/**
 * Tiga panel responsif: daftar · isi · konteks. Panel samping menempel & menggulir sendiri, isi memakai gulir halaman.
 * Layar sedang: panel kanan menjadi laci. HP: daftar ↔ isi bergantian, panel kanan lewat lembar bawah.
 */
export function split(hub: HubView, el: HTMLElement, o: { key: string; left: string; right?: string; detail?: boolean; cls?: string; read?: boolean }): Split {
	el.addClass("is-ws"); const w = el.createDiv(("mpu-split " + (o.cls ?? "")).trim()); const S = ((hub.plugin.data as PanelStore).panel ??= {}), st = (S[o.key] ??= {});
	const left = w.createEl("aside", { cls: "mpu-sp-l", attr: { "aria-label": o.left } }), main = w.createDiv("mpu-sp-m"), right = w.createEl("aside", { cls: "mpu-sp-r", attr: { "aria-label": o.right ?? "Konteks" } });
	if (!o.right) w.addClass("no-right"); const cr = hub.contentEl.hasClass("mp-cr"); /* 8.0 Classic Reborn: materi = satu kolom (daftar & konteks lewat tombol/laci), beranda modul = daftar di bawah isi */ w.toggleClass("is-cr-land", cr && !o.detail); w.toggleClass("hide-l", st.l === undefined ? (!!o.read && (cr || (hub.contentEl.hasClass("mp-b") && hub.contentEl.clientWidth < 1700))) || (cr && o.key === "rx") : !!st.l); if (cr && o.read && st.r === undefined && !hub.contentEl.hasClass("mp-cr-c")) w.addClass("hide-r"); /* 7.4: materi terbuka → ruang baca lega (daftar bisa dibuka lagi) */ if (st.r !== undefined || !w.hasClass("hide-r")) w.toggleClass("hide-r", !!st.r); w.toggleClass("has-detail", !!o.detail);
	const set = (k: "l" | "r", on: boolean) => { st[k] = !on; w.toggleClass("hide-" + k, !on); hub.plugin.requestSave(); };
	const wide = () => getComputedStyle(right).display !== "none";
	return { left, main, right, detail: (on) => w.toggleClass("has-detail", on), setLeft: (on) => set("l", on), setRight: (on) => set("r", on), has: { l: () => !w.hasClass("hide-l"), r: () => !w.hasClass("hide-r") },
		openRight: () => { if (wide()) { set("r", false); return; } if (w.hasClass("hide-r") && w.clientWidth >= 1080) { set("r", true); return; } dsDrawer(hub.contentEl, o.right ?? "Konteks", (b) => { b.addClass("mpu-sp-r", "is-sheet"); const kids = Array.from(right.childNodes); for (const k of kids) b.appendChild(k); const mo = new MutationObserver(() => { if (!b.isConnected) { mo.disconnect(); for (const k of kids) right.appendChild(k); } }); mo.observe(hub.contentEl, { childList: true }); }); } };
}

// ---------------------------------------------------------------- grafik kecil (SVG)
const NS = "http://www.w3.org/2000/svg";
export const svg = (tag: string, a: Record<string, string | number>, p?: Element) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); p?.appendChild(e); return e; };
/** Sparkline dengan pita rentang normal. */
export function spark(h: HTMLElement, v: number[], o: { w?: number; h?: number; band?: [number | undefined, number | undefined]; tone?: Tone; label?: string } = {}): SVGElement {
	const W = o.w ?? 72, H = o.h ?? 22, s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "mpu-spark" + (o.tone ? " is-" + o.tone : ""), role: "img", "aria-label": o.label ?? `Tren ${v.join(", ")}` }) as SVGElement; h.appendChild(s); if (!v.length) return s;
	const lo0 = Math.min(...v, o.band?.[0] ?? Infinity), hi0 = Math.max(...v, o.band?.[1] ?? -Infinity), r = hi0 - lo0 || 1, lo = lo0 - r * .08, hi = hi0 + r * .08; const x = (i: number) => (v.length === 1 ? W / 2 : 3 + (i / (v.length - 1)) * (W - 6)), y = (n: number) => 2 + (1 - (n - lo) / (hi - lo)) * (H - 4);
	if (o.band && (o.band[0] !== undefined || o.band[1] !== undefined)) { const t = o.band[1] !== undefined ? y(o.band[1]) : 0, b = o.band[0] !== undefined ? y(o.band[0]) : H; svg("rect", { x: 0, y: Math.max(0, t), width: W, height: Math.max(1, Math.min(H, b) - Math.max(0, t)), class: "b" }, s); }
	if (v.length > 1) svg("polyline", { points: v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(" "), class: "l" }, s); svg("circle", { cx: x(v.length - 1), cy: y(v[v.length - 1]), r: 2.4, class: "p" }, s); return s;
}
/** Batang kecil (mis. 7 hari). `goal` menggambar garis target. */
export function bars(h: HTMLElement, v: { l: string; n: number; on?: boolean; t?: string }[], o: { h?: number; goal?: number } = {}): HTMLElement {
	const max = Math.max(o.goal ?? 0, ...v.map((x) => x.n), 1), w = h.createDiv("mpu-bars"); w.style.setProperty("--h", (o.h ?? 56) + "px"); if (o.goal) { const g = w.createDiv("mpu-bars-g"); g.style.bottom = `calc(16px + ${(o.goal / max) * 100}% - ${(o.goal / max) * 16}px)`; }
	for (const x of v) { const c = w.createDiv({ cls: "mpu-bar" + (x.on ? " is-on" : ""), attr: { title: x.t ?? `${x.l}: ${x.n}` } }); c.createDiv("mpu-bar-b").createDiv().style.height = `${Math.max(x.n ? 5 : 0, (x.n / max) * 100)}%`; c.createSpan({ text: x.l }); } return w;
}
/** Peta panas kalender (kolom = minggu, baris = Sen–Min). */
export function heat(h: HTMLElement, val: (iso: string) => number, weeks: number, o: { unit: string; levels?: number[] } = { unit: "" }): HTMLElement {
	const lv = o.levels ?? [1, 25, 50, 90], w = h.createDiv({ cls: "mpu-heat", attr: { role: "img", "aria-label": `Aktivitas ${weeks} minggu terakhir` } }); const t = new Date(); t.setHours(12, 0, 0, 0); const d = new Date(t); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - (weeks - 1) * 7);
	for (let i = 0; i < weeks * 7; i++) { const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; const n = d > t ? -1 : val(iso); const c = w.createDiv({ cls: "mpu-heat-c l" + (n < 0 ? "x" : lv.filter((x) => n >= x).length) }); if (n >= 0) c.title = `${d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })} · ${n} ${o.unit}`; d.setDate(d.getDate() + 1); } return w;
}
/** Radar kompetensi (0..1 per sumbu). */
export function radar(h: HTMLElement, ax: { l: string; v: number; t?: string }[], size = 230): SVGElement {
	const R = size / 2 - 34, C = size / 2, s = svg("svg", { viewBox: `0 0 ${size} ${size}`, class: "mpu-radar", role: "img", "aria-label": ax.map((a) => `${a.l} ${Math.round(a.v * 100)}%`).join(", ") }) as SVGElement; h.appendChild(s); const P = (i: number, r: number) => { const t = -Math.PI / 2 + (i / ax.length) * Math.PI * 2; return [C + Math.cos(t) * r, C + Math.sin(t) * r]; };
	for (const k of [.25, .5, .75, 1]) svg("polygon", { points: ax.map((_, i) => P(i, R * k).map((n) => n.toFixed(1)).join(",")).join(" "), class: "g" }, s); ax.forEach((_, i) => { const [x, y] = P(i, R); svg("line", { x1: C, y1: C, x2: x, y2: y, class: "g" }, s); });
	svg("polygon", { points: ax.map((a, i) => P(i, R * Math.max(.02, a.v)).map((n) => n.toFixed(1)).join(",")).join(" "), class: "v" }, s);
	ax.forEach((a, i) => { const [x, y] = P(i, R * Math.max(.02, a.v)); const c = svg("circle", { cx: x, cy: y, r: 2.6, class: "p" }, s); svg("title", {}, c).textContent = a.t ?? `${a.l}: ${Math.round(a.v * 100)}%`; const [lx, ly] = P(i, R + 13); const t = svg("text", { x: lx, y: ly + 3.5, class: "t", "text-anchor": Math.abs(lx - C) < 8 ? "middle" : lx > C ? "start" : "end" }, s); t.textContent = a.l; }); return s;
}
/** Cincin kemajuan dengan teks di tengah. `set` memperbarui tanpa menggambar ulang. */
export function ring(h: HTMLElement, frac: number, o: { size?: number; w?: number; big?: string; small?: string; tone?: Tone; label?: string } = {}): { el: HTMLElement; set: (f: number, big?: string) => void } {
	const S = o.size ?? 64, w = o.w ?? 6, r = (S - w) / 2, C = 2 * Math.PI * r, box = h.createDiv({ cls: "mpu-ring" + (o.tone ? " is-" + o.tone : ""), attr: { role: "img", "aria-label": o.label ?? `${Math.round(frac * 100)}%` } }); box.style.width = box.style.height = S + "px";
	const s = svg("svg", { viewBox: `0 0 ${S} ${S}`, width: S, height: S }) as SVGElement; box.appendChild(s); svg("circle", { cx: S / 2, cy: S / 2, r, "stroke-width": w, class: "t" }, s); const f = svg("circle", { cx: S / 2, cy: S / 2, r, "stroke-width": w, class: "f", "stroke-dasharray": C.toFixed(1), transform: `rotate(-90 ${S / 2} ${S / 2})` }, s);
	const c = box.createDiv("mpu-ring-c"), b = c.createDiv({ cls: "mpu-ring-b", text: o.big ?? "" }); if (o.small) c.createDiv({ cls: "mpu-ring-s", text: o.small });
	const set = (x: number, big?: string) => { f.setAttribute("stroke-dashoffset", (C * (1 - Math.max(0, Math.min(1, x)))).toFixed(1)); if (big !== undefined) b.setText(big); }; set(frac); return { el: box, set };
}
/** Baris daftar ringkas: ikon · judul + keterangan · kanan. */
export function line(h: HTMLElement, o: { icon?: string; color?: string; t: string; s?: string; right?: string | ((r: HTMLElement) => void); on?: () => void; cls?: string; title?: string }): HTMLElement {
	const r = h.createEl(o.on ? "button" : "div", { cls: ("mpu-line " + (o.cls ?? "")).trim(), attr: { ...(o.on ? { type: "button" } : {}), ...(o.title ? { title: o.title } : {}) } }); if (o.color) r.style.setProperty("--mp-mod", o.color);
	if (o.icon) icon(r.createSpan("mpu-line-ic"), o.icon, 17); const t = r.createSpan("mpu-line-t"); t.createSpan({ cls: "mpu-line-n", text: o.t }); if (o.s) t.createSpan({ cls: "mpu-line-s", text: o.s });
	if (typeof o.right === "string") r.createSpan({ cls: "mpu-line-r", text: o.right }); else if (o.right) o.right(r.createSpan("mpu-line-r")); if (o.on) r.onclick = o.on; return r;
}
