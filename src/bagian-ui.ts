/**
 * MedPro 4.7 — Komponen kecil untuk alat interaktif Bagian klinis: SVG, chip, ubin skor, cincin hasil, pita nilai, vonis.
 */
import type { HubView } from "./hub-view";
import { store, toN } from "./kit";
import { diseaseById } from "./med-dis";
import { openDisease } from "./medis3";

export type Tone = "green" | "amber" | "red" | "blue" | "violet" | "slate" | "";
export const NS = "http://www.w3.org/2000/svg";
export function S(tag: string, a: Record<string, string | number> = {}, parent?: Element): SVGElement {
	const e = document.createElementNS(NS, tag) as SVGElement;
	for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
	parent?.appendChild(e);
	return e;
}
export function svg(parent: Element, w: number, h: number, cls = ""): SVGSVGElement {
	const s = S("svg", { viewBox: `0 0 ${w} ${h}`, class: "mp-bt-svg " + cls, role: "img" }, parent) as SVGSVGElement;
	return s;
}
export function txt(parent: Element, x: number, y: number, t: string, a: Record<string, string | number> = {}) { const e = S("text", { x, y, ...a }, parent); e.textContent = t; return e; }
export const fmt = (n: number, d = 1) => (Number.isFinite(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");
export const num = (v: string | number) => toN(v);

/** Nilai alat yang disimpan per pengguna (tetap ada saat halaman dibuka lagi). */
/** Isian awal alat yang berupa angka contoh. Selama belum diubah, alatnya memberi tahu bahwa hasilnya bukan milik pasien. */
const AWAL = new Map<string, string>(), CONTOH = new Set("visus spiro tensi dipstik kdigo aki janin tfu dm metsin hitjenis jahit tetanus kusta akne".split(" ")); let KEEP: (() => void) | null = null;
export const masihContoh = (hub: HubView, key: string): boolean => CONTOH.has(key) && AWAL.has(key) && JSON.stringify(store<Record<string, unknown>>(hub, "bgtv", () => ({}))[key]) === AWAL.get(key);
export const saatKeep = (f: (() => void) | null) => { KEEP = f; };
export function tv<T extends object>(hub: HubView, key: string, def: () => T): T {
	if (CONTOH.has(key)) AWAL.set(key, JSON.stringify(def()));
	const s = store<Record<string, unknown>>(hub, "bgtv", () => ({}));
	if (!s[key] || typeof s[key] !== "object") s[key] = def();
	const v = s[key] as T; const d = def() as Record<string, unknown>;
	for (const k of Object.keys(d)) { const q = (v as Record<string, unknown>)[k]; if (q === undefined) (v as Record<string, unknown>)[k] = d[k]; else if (q === null && typeof d[k] === "number") (v as Record<string, unknown>)[k] = NaN; }
	return v;
}
export const keep = (hub: HubView) => { hub.plugin.requestSave(); KEEP?.(); };

export function sec(el: HTMLElement, title: string, sub = "", cls = ""): HTMLElement {
	const w = el.createDiv("mp-bt-sec " + cls);
	const h = w.createDiv("mp-bt-sech"); h.createSpan({ cls: "mp-bt-sect", text: title }); if (sub) h.createSpan({ cls: "mp-bt-secs", text: sub });
	return w.createDiv("mp-bt-secb");
}

/** Chip pilihan tunggal. */
export function chips<T extends string>(el: HTMLElement, opts: [T, string][], cur: T, on: (v: T) => void, cls = ""): HTMLElement {
	const r = el.createDiv("mp-bt-chips " + cls);
	for (const [v, l] of opts) {
		const b = r.createEl("button", { cls: "mp-bt-chip" + (v === cur ? " is-on" : ""), text: l, attr: { "aria-pressed": String(v === cur) } });
		b.onclick = () => { r.querySelectorAll(".mp-bt-chip").forEach((x) => { x.removeClass("is-on"); x.setAttr("aria-pressed", "false"); }); b.addClass("is-on"); b.setAttr("aria-pressed", "true"); on(v); };
	}
	return r;
}
/** Chip pilihan ganda (on/off). */
export function mchips(el: HTMLElement, opts: [string, string][], st: Record<string, boolean>, on: () => void, cls = ""): HTMLElement {
	const r = el.createDiv("mp-bt-chips is-multi " + cls);
	for (const [k, l] of opts) {
		const b = r.createEl("button", { cls: "mp-bt-chip" + (st[k] ? " is-on" : ""), text: l, attr: { "aria-pressed": String(!!st[k]) } });
		b.onclick = () => { st[k] = !st[k]; b.toggleClass("is-on", st[k]); b.setAttr("aria-pressed", String(st[k])); on(); };
	}
	return r;
}
/** Baris berlabel berisi chip pilihan tunggal. */
export function field<T extends string>(el: HTMLElement, label: string, opts: [T, string][], cur: T, on: (v: T) => void): HTMLElement {
	const f = el.createDiv("mp-bt-field"); f.createDiv({ cls: "mp-bt-fl", text: label });
	chips(f, opts, cur, on);
	return f;
}

/** Ubin skor ya/tidak bernilai poin. */
export interface TItem { k: string; t: string; pts: number; sub?: string; off?: number }
export function tiles(el: HTMLElement, items: TItem[], st: Record<string, boolean>, on: () => void, cls = ""): HTMLElement {
	const g = el.createDiv("mp-bt-tiles " + cls);
	items.forEach((it, i) => {
		const b = g.createEl("button", { cls: "mp-bt-tile" + (st[it.k] ? " is-on" : ""), attr: { "aria-pressed": String(!!st[it.k]) } });
		b.style.setProperty("--i", String(i));
		const p = b.createSpan({ cls: "mp-bt-tpts", text: (it.pts > 0 ? "+" : "") + it.pts });
		if (it.pts < 0) p.addClass("is-neg");
		const t = b.createDiv("mp-bt-ttx"); t.createDiv({ cls: "mp-bt-tt", text: it.t }); if (it.sub) t.createDiv({ cls: "mp-bt-ts", text: it.sub });
		b.createSpan({ cls: "mp-bt-tck", text: "✓" });
		b.onclick = () => { st[it.k] = !st[it.k]; b.toggleClass("is-on", st[it.k]); b.setAttr("aria-pressed", String(st[it.k])); b.addClass("is-pop"); window.setTimeout(() => b.removeClass("is-pop"), 260); on(); };
	});
	return g;
}
export const tileSum = (items: TItem[], st: Record<string, boolean>) => items.reduce((a, it) => a + (st[it.k] ? it.pts : it.off ?? 0), 0);

/** Baris pilihan berpoin (mis. 0/1/2). st menyimpan indeks pilihan. */
export interface OItem { k: string; t: string; opts: [string, number][]; big?: string }
export function optRows(el: HTMLElement, items: OItem[], st: Record<string, number>, on: () => void, cls = ""): HTMLElement {
	const w = el.createDiv("mp-bt-orows " + cls);
	items.forEach((it, i) => {
		const r = w.createDiv("mp-bt-orow"); r.style.setProperty("--i", String(i));
		const h = r.createDiv("mp-bt-oh");
		if (it.big) h.createSpan({ cls: "mp-bt-obig", text: it.big });
		h.createSpan({ cls: "mp-bt-ot", text: it.t });
		const v = h.createSpan({ cls: "mp-bt-ov" });
		const c = r.createDiv("mp-bt-oc");
		const paint = () => { const k = st[it.k] ?? 0; v.setText(String(it.opts[k]?.[1] ?? 0)); c.querySelectorAll(".mp-bt-ob").forEach((x, j) => x.toggleClass("is-on", j === k)); };
		it.opts.forEach(([l, p], j) => {
			const b = c.createEl("button", { cls: "mp-bt-ob" });
			b.createSpan({ cls: "mp-bt-obl", text: l }); b.createSpan({ cls: "mp-bt-obp", text: String(p) });
			b.onclick = () => { st[it.k] = j; paint(); on(); };
		});
		paint();
	});
	return w;
}
export const optSum = (items: OItem[], st: Record<string, number>) => items.reduce((a, it) => a + (it.opts[st[it.k] ?? 0]?.[1] ?? 0), 0);

/** Cincin hasil besar. */
export function ring(el: HTMLElement, value: string, frac: number, tone: Tone, label: string, sub = ""): HTMLElement {
	const w = el.createDiv("mp-bt-ring is-" + (tone || "slate") + (value.length > 6 ? " is-xlong" : value.length > 4 ? " is-long" : ""));
	const r = w.createDiv("mp-bt-ringc"); r.style.setProperty("--p", String(Math.max(0, Math.min(1, frac)) * 100));
	r.createDiv({ cls: "mp-bt-ringv", text: value });
	const t = w.createDiv("mp-bt-ringt"); t.createDiv({ cls: "mp-bt-ringl", text: label }); if (sub) t.createDiv({ cls: "mp-bt-rings", text: sub });
	return w;
}
/** Kotak vonis/interpretasi. */
export function verdict(el: HTMLElement, tone: Tone, title: string, body?: string | string[], ic = ""): HTMLElement {
	const v = el.createDiv("mp-bt-verdict is-" + (tone || "slate"));
	const h = v.createDiv("mp-bt-vh"); if (ic) h.createSpan({ cls: "mp-bt-vic", text: ic }); h.createSpan({ text: title });
	if (typeof body === "string") rich(v.createDiv("mp-bt-vb"), body);
	else if (body?.length) { const u = v.createEl("ul", { cls: "mp-bt-vu" }); for (const x of body) rich(u.createEl("li"), x); }
	return v;
}
/** Teks dengan **tebal**. */
export function rich(el: HTMLElement, s: string) { s.split("**").forEach((p, i) => (i % 2 ? el.createEl("strong", { text: p }) : el.appendText(p))); return el; }

/** Pita nilai berwarna dengan penanda. zones: [batas atas, nada, label]. */
export function band(el: HTMLElement, o: { label: string; v: number; min: number; max: number; unit: string; zones: [number, Tone, string][] }): HTMLElement {
	const w = el.createDiv("mp-bt-band");
	const h = w.createDiv("mp-bt-bandh"); h.createSpan({ cls: "mp-bt-bandl", text: o.label });
	const ok = Number.isFinite(o.v);
	h.createSpan({ cls: "mp-bt-bandv", text: ok ? `${fmt(o.v)} ${o.unit}` : "—" });
	const bar = w.createDiv("mp-bt-bandbar"); let prev = o.min;
	const pos = (x: number) => ((Math.max(o.min, Math.min(o.max, x)) - o.min) / (o.max - o.min)) * 100;
	for (const [to, tone, lab] of o.zones) { const z = bar.createDiv("mp-bt-bandz is-" + tone); z.style.left = pos(prev) + "%"; z.style.width = pos(to) - pos(prev) + "%"; z.createSpan({ text: lab }); prev = to; }
	if (ok) { const k = bar.createDiv("mp-bt-bandk"); k.style.left = pos(o.v) + "%"; }
	return w;
}
/** Zona yang berisi nilai. */
export const zoneOf = (v: number, zones: [number, Tone, string][]) => zones.find(([to]) => v < to) ?? zones[zones.length - 1];

export function copyBtn(el: HTMLElement, label: string, get: () => string): HTMLButtonElement {
	const b = el.createEl("button", { cls: "mp-bt-btn is-pri", text: "📋 " + label });
	b.onclick = () => { void navigator.clipboard?.writeText(get()); b.setText("✓ Tersalin"); b.addClass("is-done"); window.setTimeout(() => { b.setText("📋 " + label); b.removeClass("is-done"); }, 1400); };
	return b;
}
export function btn(el: HTMLElement, label: string, on: () => void, cls = ""): HTMLButtonElement { const b = el.createEl("button", { cls: "mp-bt-btn " + cls, text: label }); b.onclick = on; return b; }

/** Chip tautan ke materi penyakit (hanya yang ada di database). */
export function dzLinks(hub: HubView, el: HTMLElement, ids: string[], title = "Buka materi"): HTMLElement | null {
	const ok = ids.map((id) => diseaseById(id)).filter((d): d is NonNullable<typeof d> => !!d);
	if (!ok.length) return null;
	const w = el.createDiv("mp-bt-dzl"); w.createSpan({ cls: "mp-bt-dzlt", text: title });
	for (const d of ok) { const b = w.createEl("button", { cls: "mp-bt-dzc", text: d.name.replace(/\s*\(.*\)\s*$/, "") }); b.onclick = () => openDisease(hub, d.id); }
	return w;
}
export function srcLine(el: HTMLElement, t: string) { el.createDiv({ cls: "mp-bt-src", text: "Rujukan: " + t }); }
export function note(el: HTMLElement, t: string, ic = "💡") { const n = el.createDiv("mp-bt-note"); n.createSpan({ cls: "mp-bt-noteic", text: ic }); rich(n.createSpan(), t); return n; }

/** Kuis kecil serbaguna: tampilkan soal, 4 pilihan, umpan balik & skor beruntun. */
export function quizBox(el: HTMLElement, o: { make: () => { draw: (host: HTMLElement) => void; opts: string[]; ans: number; why?: string }; streakKey?: { get: () => number; set: (n: number) => void } }) {
	const w = el.createDiv("mp-bt-quiz");
	let streak = 0;
	const round = () => {
		w.empty();
		const q = o.make();
		const head = w.createDiv("mp-bt-qh"); head.createSpan({ text: "Tebak!" }); const sk = head.createSpan({ cls: "mp-bt-qs", text: `🔥 ${streak}` });
		const stage = w.createDiv("mp-bt-qstage"); q.draw(stage);
		const opts = w.createDiv("mp-bt-qopts");
		const fb = w.createDiv("mp-bt-qfb");
		q.opts.forEach((t, i) => {
			const b = opts.createEl("button", { cls: "mp-bt-qo", text: t });
			b.onclick = () => {
				if (opts.hasClass("is-done")) return; opts.addClass("is-done");
				const ok = i === q.ans; streak = ok ? streak + 1 : 0; sk.setText(`🔥 ${streak}`);
				const best = o.streakKey?.get() ?? 0; if (streak > best) o.streakKey?.set(streak);
				b.addClass(ok ? "is-ok" : "is-bad"); (opts.children[q.ans] as HTMLElement)?.addClass("is-ok");
				fb.empty(); fb.addClass(ok ? "is-ok" : "is-bad");
				fb.createDiv({ cls: "mp-bt-qfbt", text: ok ? "✅ Benar!" : `❌ Jawaban: ${q.opts[q.ans]}` });
				if (q.why) rich(fb.createDiv({ cls: "mp-bt-qfbw" }), q.why);
				const nx = fb.createEl("button", { cls: "mp-bt-btn is-pri", text: "Soal berikutnya →" }); nx.onclick = round;
			};
		});
		if (o.streakKey) w.createDiv({ cls: "mp-bt-qbest", text: `Rekor beruntun: ${o.streakKey.get()}` });
	};
	round();
	return w;
}
/** Daftar centang besar (tanpa poin). items: [kunci, teks, keterangan]. */
export function checks(el: HTMLElement, items: [string, string, string?][], st: Record<string, boolean>, on: () => void, cls = ""): HTMLElement {
	const w = el.createDiv("mp-bt-checks " + cls);
	items.forEach(([k, t, sub], i) => {
		const b = w.createEl("button", { cls: "mp-bt-ck" + (st[k] ? " is-on" : ""), attr: { "aria-pressed": String(!!st[k]) } });
		b.style.setProperty("--i", String(i));
		b.createSpan({ cls: "mp-bt-ckb" });
		const tx = b.createDiv("mp-bt-ckt"); tx.createDiv({ cls: "mp-bt-ckl", text: t }); if (sub) tx.createDiv({ cls: "mp-bt-cks", text: sub });
		b.onclick = () => { st[k] = !st[k]; b.toggleClass("is-on", st[k]); b.setAttr("aria-pressed", String(st[k])); on(); };
	});
	return w;
}
export const cnt = (keys: string[], st: Record<string, boolean>) => keys.filter((k) => st[k]).length;
/** Deret pil terisi n dari max, dengan penanda ambang. */
export function pills(el: HTMLElement, label: string, n: number, max: number, marks: [number, string][] = []): HTMLElement {
	const w = el.createDiv("mp-bt-pills");
	const h = w.createDiv("mp-bt-pillh"); h.createSpan({ text: label }); h.createSpan({ cls: "mp-bt-pilln", text: `${n}/${max}` });
	const r = w.createDiv("mp-bt-pillr");
	for (let i = 0; i < max; i++) { const p = r.createDiv("mp-bt-pill" + (i < n ? " is-on" : "")); p.style.setProperty("--i", String(i)); const m = marks.find(([at]) => at === i + 1); if (m) { p.addClass("has-mark"); p.createSpan({ cls: "mp-bt-pillm", text: m[1] }); } }
	return w;
}
/** Penggeser angka besar (range + nilai). */
export function slider(el: HTMLElement, o: { label: string; v: number; min: number; max: number; step?: number; unit?: string; fmt?: (v: number) => string; on: (v: number) => void }): HTMLInputElement {
	const w = el.createDiv("mp-bt-slider");
	const h = w.createDiv("mp-bt-slh"); h.createSpan({ cls: "mp-bt-sll", text: o.label }); const val = h.createSpan({ cls: "mp-bt-slv" });
	const r = w.createEl("input", { type: "range", cls: "mp-bt-range", attr: { min: String(o.min), max: String(o.max), step: String(o.step ?? 1), "aria-label": o.label } });
	r.value = String(o.v);
	const paint = () => { const v = +r.value; val.setText((o.fmt ? o.fmt(v) : fmt(v)) + (o.unit ? " " + o.unit : "")); r.style.setProperty("--p", `${((v - o.min) / (o.max - o.min)) * 100}%`); };
	r.oninput = () => { paint(); o.on(+r.value); };
	paint();
	return r;
}
/** Input angka ringkas berlabel (desimal koma diterima). */
export function numIn(el: HTMLElement, label: string, v: number | undefined, on: (v: number) => void, unit = "", ph = ""): HTMLInputElement {
	const f = el.createDiv("mp-bt-num"); f.createEl("label", { cls: "mp-bt-numl", text: label });
	const box = f.createDiv("mp-bt-numb");
	const i = box.createEl("input", { type: "text", cls: "mp-bt-numi", attr: { inputmode: "decimal", placeholder: ph, "aria-label": label } });
	i.value = v === undefined || !Number.isFinite(v) ? "" : String(v).replace(".", ",");
	if (unit) box.createSpan({ cls: "mp-bt-numu", text: unit });
	i.oninput = () => on(num(i.value));
	return i;
}
export const shuffle = <T,>(a: T[]): T[] => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** Animasi rAF yang berhenti sendiri saat elemen dilepas dari DOM. */
export function loop(el: Element, f: (t: number) => void) {
	const t0 = performance.now();
	const step = (now: number) => { if (!el.isConnected) return; f((now - t0) / 1000); requestAnimationFrame(step); };
	requestAnimationFrame(step);
}
export const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
