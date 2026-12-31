/**
 * MedPro 1.2 — "kit": komponen antarmuka bersama untuk semua fitur baru.
 * Desain: kartu lembut, kepala halaman bergradasi, hasil angka besar, input yang ramah sentuh.
 * Semua kelas berawalan `mp-k-`. Warna aksen per halaman lewat variabel CSS `--c`.
 */
import { Modal, Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { med } from "./medis";
import { ikonHalaman, punyaIkon } from "./ui/art2";
import { luncur } from "./ui/gerak";
import { drawInk, footerPages, kop, measure, newPdf, para, PdfCtx, pdfSafe, savePdf, signExtra } from "./med-pdf";
import { saatLepas } from "./ui/lepas";

export type Tone = "" | "red" | "amber" | "green" | "blue" | "violet" | "slate" | "teal";

/** Penyimpanan yang baru dibaca beserta nilai bawaannya, untuk mengenali kolom yang masih berisi angka contoh. */
const BARU: { k: string; v: Record<string, unknown>; d: Record<string, unknown> }[] = [], SENTUH = new Set<string>(), UKUR = /^(mg|g|unit|bar|psi|orang|dB(\(A\))?|kg|cm|th|tahun|bulan|bln|mgg|minggu|hr|%|fL|x\/(mnt|menit)|L\/(mnt|menit)|mL\/(mnt|menit)|mmHg|juta\/µL|×?10³\/µL|(mg|g|ng|mcg|µg)\/(d?L|mL)|m?(Eq|mol)\/L|U\/L)$/i, SETEL = /target|faktor|interval|konsentrasi|densitas|kadar larutan|kekuatan|ulang|bungkus|sediaan|larutan|rumatan/i;
/** Menandai label bila isinya masih angka bawaan yang belum disentuh. Mengembalikan pelepas tandanya. Setelan seperti faktor tetes atau target tidak ditandai. */
export function tandaBawaan(l: HTMLElement, label: string, val: unknown, unit = ""): () => void {
	if (typeof val !== "number" || !val || !UKUR.test(unit) || SETEL.test(label)) return () => undefined; const x = BARU.find((b) => Object.keys(b.d).some((q) => b.d[q] === val && b.v[q] === val)); if (!x) return () => undefined; const id = `${x.k}|${label}`; if (SENTUH.has(id)) return () => undefined;
	l.dataset.ag = "contoh"; return () => { SENTUH.add(id); if (l.dataset.ag) delete l.dataset.ag; };
}
/** Status persisten per fitur, disimpan di data plugin (med.x[key]). */
export function store<T extends object>(hub: HubView, key: string, def: () => T): T {
	const m = med(hub.plugin) as unknown as Record<string, unknown>;
	const x = (m.x ??= {}) as Record<string, unknown>;
	if (!x[key]) x[key] = def();
	const v = x[key] as T;
	// isi kunci baru dari nilai bawaan (migrasi ringan)
	const d = def() as Record<string, unknown>;
	/* kolom angka yang dikosongkan tersimpan sebagai null; dibaca lagi sebagai "belum diisi", bukan nol */
	for (const k in d) { const q = (v as Record<string, unknown>)[k]; if (q === undefined) (v as Record<string, unknown>)[k] = d[k]; else if (q === null && typeof d[k] === "number") (v as Record<string, unknown>)[k] = NaN; }
	BARU.unshift({ k: key, v: v as Record<string, unknown>, d }); if (BARU.length > 3) BARU.length = 3; return v;
}
export const save = (hub: HubView) => hub.plugin.requestSave();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/** Benar bila semua angka ini sudah diisi. Dipakai sebelum menarik kesimpulan atau menghitung dosis. */
export const lengkap = (...n: unknown[]) => n.every((x) => typeof x === "number" && Number.isFinite(x));
export const fmtN = (n: number, d = 1) => (lengkap(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");
/** Angka untuk ditulis di kolom isian: koma desimal, tanpa titik ribuan. "1.250" di kolom isian akan terbaca lagi sebagai 1,25. */
export const isiN = (n: number, d = 2) => (lengkap(n) ? String(Math.round(n * 10 ** d) / 10 ** d).replace(".", ",") : "");
export const toN = (v: string | number | undefined) => { if (typeof v === "number") return v; const t = String(v ?? "").trim(), n = parseFloat(/^[-+]?\d{1,3}(\.\d{3})+,\d+$/.test(t) ? /* 1.234,5: titiknya jelas pemisah ribuan */ t.replace(/\./g, "").replace(",", ".") : t.replace(",", ".")); return isFinite(n) ? n : NaN; };
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const tgl = (t: number | Date, time = false) => { const d = new Date(t); return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) + (time ? " " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : ""); };
export const jam = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// ------------------------------------------------------------------ tata letak
/** Satu pintu untuk ikon komponen (kepala halaman, kartu, tab). */
export const kitIcon = (h: HTMLElement, name: string, size = 18) => { setIcon(h, name); };
/** Kepala halaman bergradasi: ikon, judul, subjudul, dan wadah tombol aksi (dikembalikan). */
export function pageHead(el: HTMLElement, o: { icon: string; title: string; sub?: string; color: string; badge?: string }): HTMLElement {
	el.addClass("mp-k");
	el.style.setProperty("--c", o.color);
	const h = el.createDiv("mp-k-head");
	// kotak ikon 5.13 tetap; isinya ikon ilustratif modul bila ada (kepala utama halaman saja), selain itu ikon garis asli
	const pg = el.closest<HTMLElement>(".mp[data-page]")?.dataset.page ?? "", ic = h.createDiv("mp-k-head-ic"), utama = !!pg && punyaIkon(pg) && !el.closest(".mp-page")?.querySelector(".mp-k-head-ic.is-art");
	if (utama) { ic.addClass("is-art"); ic.appendChild(ikonHalaman(pg)); } else kitIcon(ic, o.icon, 23);
	const t = h.createDiv("mp-k-head-t");
	const tt = t.createDiv({ cls: "mp-k-head-title", attr: { role: "heading", "aria-level": el.hasClass("mp-page") ? "1" : "2" } });
	tt.createSpan({ text: o.title });
	if (o.badge) tt.createSpan({ cls: "mp-k-head-badge", text: o.badge });
	if (o.sub) t.createDiv({ cls: "mp-k-head-sub", text: o.sub });
	return h.createDiv("mp-k-head-act");
}

export type TabItem = { id: string; label: string; icon?: string; n?: number };
/** Deret tab (bisa digulir di HP, ←/→ untuk berpindah). */
export function tabs(el: HTMLElement, items: TabItem[], cur: string, on: (id: string) => void, cls = ""): HTMLElement {
	const row = el.createDiv({ cls: "mp-k-tabs " + cls, attr: { role: "tablist" } });
	for (const it of items) {
		const sel = it.id === cur;
		const b = row.createEl("button", { cls: "mp-k-tab" + (sel ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(sel), tabindex: sel ? "0" : "-1" } });
		if (it.icon) kitIcon(b.createSpan("mp-k-tab-ic"), it.icon, 16);
		b.createSpan({ text: it.label });
		if (it.n) b.createSpan({ cls: "mp-k-tab-n", text: String(it.n) });
		b.setAttr("data-id", it.id);
		b.onclick = () => { if (it.id !== cur) on(it.id); };
	}
	tabKeys(row); luncur(row);
	return row;
}
/** ←/→/Home/End berpindah fokus antartab; tab terpilih digulir ke dalam pandangan. */
export function tabKeys(row: HTMLElement) {
	row.addEventListener("keydown", (e) => {
		const B = Array.from(row.querySelectorAll<HTMLElement>("[role=tab]")); const i = B.indexOf(row.ownerDocument.activeElement as HTMLElement); if (i < 0) return;
		const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? B.length - 1 : -9; if (n === -9) return;
		e.preventDefault(); B[(n + B.length) % B.length].focus();
	});
	window.requestAnimationFrame(() => { const on = row.querySelector<HTMLElement>("[aria-selected=true]"); if (on && row.scrollWidth > row.clientWidth + 2) row.scrollLeft = Math.max(0, on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2); });
}

/** Kartu dengan judul opsional; mengembalikan badan kartu. */
export function card(el: HTMLElement, o: { title?: string; icon?: string; tone?: Tone; cls?: string; sub?: string; right?: (h: HTMLElement) => void } = {}): HTMLElement {
	const c = el.createDiv("mp-k-card " + (o.tone ? "is-" + o.tone : "") + " " + (o.cls ?? ""));
	if (o.title) {
		const h = c.createDiv("mp-k-card-h");
		if (o.icon) kitIcon(h.createSpan("mp-k-card-ic"), o.icon);
		const tw = h.createDiv("mp-k-card-tw");
		tw.createDiv({ cls: "mp-k-card-t", text: o.title });
		if (o.sub) tw.createDiv({ cls: "mp-k-card-sub", text: o.sub });
		if (o.right) o.right(h.createDiv("mp-k-card-r"));
		// 3.7: semua kartu berjudul bisa dilipat (ketuk judul)
		const key = o.title;
		const chev = h.createSpan({ cls: "mp-k-card-chev", attr: { "aria-hidden": "true" } }); setIcon(chev, "chevron-down");
		if (FOLD.has(key)) c.addClass("is-fold");
		h.addClass("is-foldable");
		h.setAttrs({ role: "button", tabindex: "0", "aria-expanded": String(!FOLD.has(key)) });
		const flip = () => { const f = !c.hasClass("is-fold"); c.toggleClass("is-fold", f); h.setAttr("aria-expanded", String(!f)); if (f) FOLD.add(key); else FOLD.delete(key); };
		h.onclick = (e) => { if ((e.target as HTMLElement).closest("button, a, input, select, textarea, .mp-k-card-r")) return; flip(); };
		h.onkeydown = (e) => { if (e.target === h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); flip(); } };
	}
	return c.createDiv("mp-k-card-b");
}
const FOLD = new Set<string>();
export function grid(el: HTMLElement, min = 220, cls = ""): HTMLElement {
	const g = el.createDiv("mp-k-grid " + cls);
	g.style.setProperty("--min", min + "px");
	return g;
}
export function row(el: HTMLElement, cls = ""): HTMLElement { return el.createDiv("mp-k-row " + cls); }
export function note(el: HTMLElement, text: string, tone: Tone = "", icon = "info"): HTMLElement {
	const n = el.createDiv("mp-k-note " + (tone ? "is-" + tone : ""));
	setIcon(n.createSpan("mp-k-note-ic"), icon);
	n.createDiv({ cls: "mp-k-note-t", text });
	return n;
}
export function alertBox(el: HTMLElement, tone: Tone, title: string, items: string[] | string, icon?: string): HTMLElement {
	const a = el.createDiv("mp-k-alert is-" + (tone || "blue"));
	const h = a.createDiv("mp-k-alert-h");
	setIcon(h.createSpan(), icon ?? (tone === "red" ? "octagon-alert" : tone === "amber" ? "triangle-alert" : tone === "green" ? "circle-check" : "info"));
	h.createSpan({ text: title });
	if (typeof items === "string") a.createDiv({ cls: "mp-k-alert-t", text: items });
	else if (items.length) { const u = a.createEl("ul"); for (const i of items) u.createEl("li", { text: i }); }
	return a;
}
export function badge(el: HTMLElement, text: string, tone: Tone = "", cls = ""): HTMLElement { return el.createSpan({ cls: "mp-k-badge " + (tone ? "is-" + tone : "") + " " + cls, text }); }
export function empty(el: HTMLElement, icon: string, title: string, sub = ""): HTMLElement {
	const e = el.createDiv("mp-k-empty");
	kitIcon(e.createDiv("mp-k-empty-ic"), icon, 24);
	e.createDiv({ cls: "mp-k-empty-t", text: title });
	if (sub) e.createDiv({ cls: "mp-k-empty-s", text: sub });
	return e;
}
export function h3(el: HTMLElement, text: string, icon?: string): HTMLElement {
	const h = el.createDiv("mp-k-h3");
	if (icon) setIcon(h.createSpan(), icon);
	h.createSpan({ text });
	return h;
}
export function bullets(el: HTMLElement, items: (string | undefined)[], cls = ""): HTMLElement {
	const u = el.createEl("ul", { cls: "mp-k-ul " + cls });
	for (const i of items) if (i) u.createEl("li", { text: i });
	return u;
}
export function kv(el: HTMLElement, rows: [string, string | number | undefined][], cls = ""): HTMLElement {
	const t = el.createDiv("mp-k-kv " + cls);
	for (const [k, v] of rows) {
		if (v === undefined || v === "") continue;
		const r = t.createDiv("mp-k-kv-r");
		r.createDiv({ cls: "mp-k-kv-k", text: k });
		r.createDiv({ cls: "mp-k-kv-v", text: String(v) });
	}
	return t;
}
export function table(el: HTMLElement, head: string[], rows: (string | number)[][], cls = ""): HTMLTableElement {
	// 3.7: tabel bisa diurutkan (ketuk judul kolom) & disaring bila baris banyak
	let flt: HTMLInputElement | null = null;
	if (rows.length > 10) { flt = el.createEl("input", { cls: "mp-k-tflt", attr: { type: "search", placeholder: `Saring ${rows.length} baris…`, "aria-label": `Saring ${rows.length} baris` } }); }
	const w = el.createDiv("mp-k-tablewrap " + cls);
	const t = w.createEl("table", { cls: "mp-k-table" });
	const tr = t.createEl("thead").createEl("tr");
	const tb = t.createEl("tbody");
	let sortC = -1, asc = true;
	const val = (x: string | number) => { if (typeof x === "number") return x; const m = /^[^\d-]*(-?\d+(?:[.,]\d+)?)/.exec(String(x)); return m ? parseFloat(m[1].replace(",", ".")) : NaN; };
	const draw = () => {
		tb.empty();
		let rs = rows;
		const q = flt?.value.trim().toLowerCase();
		if (q) rs = rs.filter((r) => r.some((c) => String(c).toLowerCase().includes(q)));
		if (sortC >= 0) rs = [...rs].sort((a, b) => { const x = val(a[sortC]), y = val(b[sortC]); const d = isFinite(x) && isFinite(y) ? x - y : String(a[sortC]).localeCompare(String(b[sortC]), "id"); return asc ? d : -d; });
		for (const r of rs) { const x = tb.createEl("tr"); for (const c of r) x.createEl("td", { text: String(c) }); }
		if (!rs.length) tb.createEl("tr").createEl("td", { cls: "mp-k-tempty", text: "Tidak ada baris yang cocok", attr: { colspan: String(head.length) } });
	};
	head.forEach((h, i) => {
		const th = tr.createEl("th", { text: h });
		if (rows.length > 2 && h) {
			th.addClass("is-sort"); th.setAttr("title", "Ketuk untuk mengurutkan");
			th.tabIndex = 0;
			th.onclick = () => { if (sortC === i) asc = !asc; else { sortC = i; asc = true; } tr.querySelectorAll("th").forEach((x) => { x.removeAttribute("data-dir"); x.removeAttribute("aria-sort"); }); th.setAttr("data-dir", asc ? "asc" : "desc"); th.setAttr("aria-sort", asc ? "ascending" : "descending"); draw(); };
			th.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); th.click(); } };
		}
	});
	if (flt) flt.oninput = draw;
	draw();
	return t;
}

// ------------------------------------------------------------------ tombol & input
export function btn(el: HTMLElement, text: string, icon: string | null, on: () => void, kind: "primary" | "ghost" | "danger" | "soft" | "" = "", cls = ""): HTMLButtonElement {
	const b = el.createEl("button", { cls: `mp-k-btn ${kind ? "is-" + kind : ""} ${cls}` });
	if (icon) setIcon(b.createSpan("mp-k-btn-ic"), icon);
	if (text) b.createSpan({ text });
	b.onclick = (e) => { e.preventDefault(); on(); };
	return b;
}
export function iconBtn(el: HTMLElement, icon: string, label: string, on: () => void, cls = ""): HTMLButtonElement {
	const b = el.createEl("button", { cls: "mp-k-ibtn " + cls, attr: { "aria-label": label, title: label } });
	setIcon(b, icon);
	b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); on(); };
	return b;
}

let FID = 0;
export interface NumOpts { unit?: string; step?: number; min?: number; max?: number; ph?: string; hint?: string; w?: string; cls?: string; /** Nilai yang tetap dipakai hitungan bila kolom dikosongkan; ditulis kembali saat kolom ditinggalkan, jadi yang tampil selalu yang dihitung. */ tetap?: () => number }
/** Kolom angka berlabel dengan satuan. `on` dipanggil tiap ketikan. */
export function num(el: HTMLElement, label: string, value: number | string | undefined, on: (v: number, raw: string) => void, o: NumOpts = {}): HTMLInputElement {
	const f = el.createDiv("mp-k-field " + (o.cls ?? ""));
	if (o.w) f.style.setProperty("--w", o.w);
	const fid = "mpk" + ++FID, lb = f.createEl("label", { cls: "mp-k-label", text: label, attr: { for: fid } }), sentuh = tandaBawaan(lb, label, value, o.unit);
	const box = f.createDiv("mp-k-inbox");
	const wpx = o.w ? parseFloat(o.w) : 999;
	const stepper = !(o.w && /px$/.test(o.w) && wpx < 100);
	const minus = stepper ? box.createEl("button", { cls: "mp-k-step", text: "−", attr: { "aria-label": `Kurangi ${label}`, tabindex: "-1", type: "button" } }) : null;
	const i = box.createEl("input", { type: "text", cls: "mp-k-in", attr: { id: fid, inputmode: "decimal", placeholder: o.ph ?? "", autocomplete: "off" } });
	i.value = value == null || (typeof value === "number" && !isFinite(value)) ? "" : String(value).replace(".", ",");
	if (o.unit) box.createSpan({ cls: "mp-k-unit", text: o.unit });
	/* batas kolom dibaca ui/salah.ts, yang langsung memberi tahu salah ketik */ if (o.min !== undefined) i.dataset.min = String(o.min); if (o.max !== undefined) i.dataset.max = String(o.max);
	i.oninput = () => { sentuh(); on(toN(i.value), i.value); }; if (o.tetap) i.addEventListener("blur", () => { const v = o.tetap!(); if (!i.value.trim() && isFinite(v)) i.value = String(v).replace(".", ","); });
	if (stepper && minus) {
		const plus = box.createEl("button", { cls: "mp-k-step", text: "+", attr: { "aria-label": `Tambah ${label}`, tabindex: "-1", type: "button" } });
		const bump = (dir: number) => {
			const cur = toN(i.value); const base = isFinite(cur) ? cur : (o.min ?? 0);
			const st = o.step ?? (Math.abs(base) >= 1000 ? 10 : Math.abs(base) >= 200 ? 5 : Number.isInteger(base) ? 1 : base < 10 ? 0.1 : 0.5);
			let nv = Math.round((base + dir * st) / st) * st;
			if (o.min !== undefined) nv = Math.max(o.min, nv); else nv = Math.max(0, nv);
			if (o.max !== undefined) nv = Math.min(o.max, nv);
			const txt = String(+nv.toFixed(3)).replace(".", ",");
			sentuh(); i.value = txt; on(nv, txt); i.dispatchEvent(new Event("change"));
			box.addClass("is-bump"); window.setTimeout(() => box.removeClass("is-bump"), 160);
		};
		const hold = (b: HTMLButtonElement, dir: number) => {
			let t1 = 0, t2 = 0;
			const stop = () => { window.clearTimeout(t1); window.clearInterval(t2); };
			b.onpointerdown = (e) => { e.preventDefault(); bump(dir); t1 = window.setTimeout(() => { t2 = window.setInterval(() => bump(dir), 90); }, 450); };
			b.onpointerup = stop; b.onpointerleave = stop; b.onpointercancel = stop;
			b.onclick = (e) => e.preventDefault();
		};
		hold(minus, -1); hold(plus, 1);
		box.addClass("has-step");
	}
	if (o.hint) f.createDiv({ cls: "mp-k-hint", text: o.hint });
	return i;
}
export function text(el: HTMLElement, label: string, value: string | undefined, on: (v: string) => void, o: { ph?: string; area?: boolean; rows?: number; w?: string; cls?: string; type?: string } = {}): HTMLInputElement | HTMLTextAreaElement {
	const f = el.createDiv("mp-k-field " + (o.cls ?? ""));
	if (o.w) f.style.setProperty("--w", o.w);
	const fid = "mpk" + ++FID; if (label) f.createEl("label", { cls: "mp-k-label", text: label, attr: { for: fid } });
	const box = f.createDiv("mp-k-inbox"); const at: Record<string, string> = { id: fid, placeholder: o.ph ?? "" }; if (!label) at["aria-label"] = o.ph || "Isian";
	const i = o.area ? box.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: String(o.rows ?? 3), ...at } }) : box.createEl("input", { type: o.type ?? "text", cls: "mp-k-in", attr: at });
	i.value = value ?? "";
	i.oninput = () => on(i.value);
	return i;
}
export function select<T extends string>(el: HTMLElement, label: string, opts: [T, string][], cur: T, on: (v: T) => void, o: { w?: string; cls?: string } = {}): HTMLSelectElement {
	const f = el.createDiv("mp-k-field " + (o.cls ?? ""));
	if (o.w) f.style.setProperty("--w", o.w);
	const fid = "mpk" + ++FID; if (label) f.createEl("label", { cls: "mp-k-label", text: label, attr: { for: fid } });
	const box = f.createDiv("mp-k-inbox");
	const s = box.createEl("select", { cls: "mp-k-in mp-k-sel", attr: { id: fid, ...(label ? {} : { "aria-label": "Pilihan" }) } });
	for (const [v, l] of opts) { const op = s.createEl("option", { text: l, value: v }); if (v === cur) op.selected = true; }
	s.onchange = () => on(s.value as T);
	return s;
}
/** Pilihan tersegmentasi (pil). */
export function seg<T extends string>(el: HTMLElement, opts: [T, string][], cur: T, on: (v: T) => void, label = "", cls = ""): HTMLElement {
	const f = el.createDiv("mp-k-field mp-k-segf " + cls);
	if (label) f.createDiv({ cls: "mp-k-label", text: label });
	const s = f.createDiv({ cls: "mp-k-seg", attr: { role: "radiogroup", "aria-label": label || "Pilihan" } });
	for (const [v, l] of opts) {
		const b = s.createEl("button", { cls: "mp-k-seg-b" + (v === cur ? " is-on" : ""), text: l, attr: { type: "button", role: "radio", "aria-checked": String(v === cur) } });
		b.onclick = (e) => { e.preventDefault(); s.querySelectorAll(".mp-k-seg-b").forEach((x) => { x.removeClass("is-on"); x.setAttribute("aria-checked", "false"); }); b.addClass("is-on"); b.setAttr("aria-checked", "true"); luncur(s, { segmen: true, pilih: true }); on(v); };
	}
	luncur(s, { segmen: true });
	return s;
}
export function toggle(el: HTMLElement, label: string, val: boolean, on: (v: boolean) => void, sub = ""): HTMLElement {
	const r = el.createEl("label", { cls: "mp-k-toggle" + (val ? " is-on" : "") });
	const i = r.createEl("input", { type: "checkbox" });
	i.checked = val;
	r.createSpan("mp-k-toggle-sw");
	const t = r.createSpan("mp-k-toggle-t");
	t.createSpan({ text: label });
	if (sub) t.createSpan({ cls: "mp-k-toggle-s", text: sub });
	i.onchange = () => { r.toggleClass("is-on", i.checked); on(i.checked); };
	return r;
}

// ------------------------------------------------------------------ hasil
/** Ubin hasil angka besar. */
const RUSAK = /NaN|Infinity|undefined|\bnull\b/, KOSONG = /^[\s–—-]*$/, PANDU = /\b(isi|isikan|lengkapi|masukkan|pilih|tulis|belum|hanya|perlu|tidak dapat|tidak bisa)\b/i, KURANG = "Lengkapi isian di atas";
/** Pengganti hasil selama bahannya belum lengkap: tidak ada angka dan tidak ada kesimpulan. */
export const belumHasil = (el: HTMLElement, label: string, kurang = KURANG, big = false) => result(el, { label, value: "–", sub: kurang, tone: "slate", big });
export function result(el: HTMLElement, o: { label: string; value: string; unit?: string; sub?: string; tone?: Tone; icon?: string; big?: boolean }): HTMLElement {
	/* 11.0: hasil dari isian yang belum lengkap tidak boleh membawa kesimpulan. "NaN", "–", dan tafsir di bawahnya diganti ajakan melengkapi */
	if (RUSAK.test(o.value) || KOSONG.test(o.value)) o = { ...o, value: "–", unit: undefined, sub: o.sub && PANDU.test(o.sub) && !RUSAK.test(o.sub) ? o.sub : KURANG, tone: "slate", label: RUSAK.test(o.label) ? o.label.replace(/\s*\(?[^\s(]*(NaN|Infinity|undefined|null)[^\s)]*\)?/g, "") : o.label };
	else if (o.sub && RUSAK.test(o.sub)) o = { ...o, sub: KURANG }; if (o.unit && RUSAK.test(o.unit)) o = { ...o, unit: undefined };
	const r = el.createDiv("mp-k-res " + (o.tone ? "is-" + o.tone : "") + (o.big ? " is-big" : ""));
	const h = r.createDiv("mp-k-res-l");
	if (o.icon) setIcon(h.createSpan(), o.icon);
	h.createSpan({ text: o.label });
	const v = r.createDiv("mp-k-res-v");
	v.createSpan({ text: o.value });
	if (o.unit) v.createSpan({ cls: "mp-k-res-u", text: o.unit });
	if (o.sub) r.createDiv({ cls: "mp-k-res-s", text: o.sub });
	// 3.7: ketuk hasil untuk menyalin
	r.setAttrs({ title: "Ketuk untuk menyalin", role: "button", tabindex: "0" });
	r.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); r.click(); } };
	r.onclick = () => { void navigator.clipboard?.writeText(`${o.label}: ${o.value}${o.unit ? " " + o.unit : ""}`); r.addClass("is-copied"); window.setTimeout(() => r.removeClass("is-copied"), 900); };
	return r;
}
/** Meteran horizontal 0..1 dengan zona warna. */
export function meter(el: HTMLElement, frac: number, zones: [number, Tone][] = [[0.33, "green"], [0.66, "amber"], [1, "red"]], label = ""): HTMLElement {
	const m = el.createDiv("mp-k-meter");
	const bar = m.createDiv("mp-k-meter-bar");
	let prev = 0;
	for (const [to, tone] of zones) { const z = bar.createDiv("mp-k-meter-z is-" + tone); z.style.left = prev * 100 + "%"; z.style.width = (to - prev) * 100 + "%"; prev = to; }
	const k = bar.createDiv("mp-k-meter-k");
	k.style.left = clamp(frac, 0, 1) * 100 + "%";
	if (label) m.createDiv({ cls: "mp-k-meter-l", text: label });
	return m;
}

// ------------------------------------------------------------------ daftar periksa & langkah
/** Daftar centang dengan bilah kemajuan. state disimpan oleh pemanggil. */
export function checklist(el: HTMLElement, items: string[], state: Record<string, boolean>, onChange: () => void, o: { title?: string; key?: string } = {}): HTMLElement {
	const w = el.createDiv("mp-k-check");
	const pre = o.key ? o.key + ":" : "";
	const head = w.createDiv("mp-k-check-h");
	if (o.title) head.createSpan({ cls: "mp-k-check-t", text: o.title });
	const cnt = head.createSpan("mp-k-check-n");
	const prog = w.createDiv("mp-k-prog").createDiv("mp-k-prog-f");
	const upd = () => { const n = items.filter((_, i) => state[pre + i]).length; cnt.setText(`${n}/${items.length}`); prog.style.width = (items.length ? (n / items.length) * 100 : 0) + "%"; w.toggleClass("is-done", n === items.length && n > 0); };
	items.forEach((t, i) => {
		const r = w.createEl("label", { cls: "mp-k-check-r" + (state[pre + i] ? " is-on" : "") });
		const cb = r.createEl("input", { type: "checkbox" });
		cb.checked = !!state[pre + i];
		r.createSpan("mp-k-check-box");
		r.createSpan({ cls: "mp-k-check-l", text: t });
		cb.onchange = () => { state[pre + i] = cb.checked; r.toggleClass("is-on", cb.checked); upd(); onChange(); };
	});
	upd();
	return w;
}
/** Langkah bernomor (timeline vertikal). */
export function steps(el: HTMLElement, list: { t: string; d?: string; tone?: Tone; warn?: string }[], cls = ""): HTMLElement {
	const o = el.createEl("ol", { cls: "mp-k-steps " + cls });
	list.forEach((s, i) => {
		const li = o.createEl("li", { cls: s.tone ? "is-" + s.tone : "" });
		li.createSpan({ cls: "mp-k-steps-n", text: String(i + 1) });
		const b = li.createDiv("mp-k-steps-b");
		b.createDiv({ cls: "mp-k-steps-t", text: s.t });
		if (s.d) b.createDiv({ cls: "mp-k-steps-d", text: s.d });
		if (s.warn) b.createDiv({ cls: "mp-k-steps-w", text: "⚠ " + s.warn });
	});
	return o;
}

// ------------------------------------------------------------------ pencarian & daftar
export function searchBox(el: HTMLElement, ph: string, value: string, on: (q: string) => void, cls = ""): HTMLInputElement {
	const b = el.createDiv("mp-k-search " + cls);
	setIcon(b.createSpan("mp-k-search-ic"), "search");
	const i = b.createEl("input", { type: "search", cls: "mp-k-search-in", attr: { placeholder: ph, "aria-label": ph } });
	i.value = value;
	i.oninput = () => on(i.value);
	return i;
}
/** Ubin pilihan (launcher). */
export function tile(el: HTMLElement, o: { icon: string; title: string; sub?: string; color?: string; badge?: string; on: () => void; cls?: string }): HTMLElement {
	const t = el.createEl("button", { cls: "mp-k-tile " + (o.cls ?? "") });
	if (o.color) t.style.setProperty("--c", o.color);
	const ic = t.createDiv("mp-k-tile-ic");
	if (/^[a-z-]+$/.test(o.icon)) setIcon(ic, o.icon); else ic.setText(o.icon);
	const tw = t.createDiv("mp-k-tile-t");
	tw.createDiv({ cls: "mp-k-tile-title", text: o.title });
	if (o.sub) tw.createDiv({ cls: "mp-k-tile-sub", text: o.sub });
	if (o.badge) t.createSpan({ cls: "mp-k-tile-badge", text: o.badge });
	t.onclick = o.on;
	return t;
}
/** Baris daftar yang bisa diketuk. */
export function listItem(el: HTMLElement, o: { title: string; sub?: string; icon?: string; color?: string; right?: string; tone?: Tone; on?: () => void; cls?: string }): HTMLElement {
	const r = el.createEl(o.on ? "button" : "div", { cls: "mp-k-li " + (o.tone ? "is-" + o.tone : "") + " " + (o.cls ?? "") });
	if (o.color) r.style.setProperty("--c", o.color);
	if (o.icon) { const ic = r.createDiv("mp-k-li-ic"); if (/^[a-z-]+$/.test(o.icon)) setIcon(ic, o.icon); else ic.setText(o.icon); }
	const t = r.createDiv("mp-k-li-t");
	t.createDiv({ cls: "mp-k-li-title", text: o.title });
	if (o.sub) t.createDiv({ cls: "mp-k-li-sub", text: o.sub });
	if (o.right) r.createDiv({ cls: "mp-k-li-r", text: o.right });
	if (o.on) { setIcon(r.createSpan("mp-k-li-chev"), "chevron-right"); r.onclick = o.on; }
	return r;
}
export function backBar(el: HTMLElement, label: string, on: () => void): HTMLElement {
	const b = el.createEl("button", { cls: "mp-k-back" });
	setIcon(b.createSpan(), "arrow-left");
	b.createSpan({ text: label });
	b.onclick = on;
	return b;
}

// ------------------------------------------------------------------ grafik garis (SVG)
export interface Series { name: string; color: string; pts: [number, number][]; dash?: boolean }
/** Grafik garis sederhana; x numerik (mis. waktu ms atau bulan). band = rentang normal. */
export function lineChart(el: HTMLElement, series: Series[], o: { h?: number; band?: [number, number]; xFmt?: (x: number) => string; yFmt?: (y: number) => string; yMin?: number; yMax?: number; points?: { x: number; y: number; label?: string; color?: string }[]; cls?: string } = {}): HTMLElement {
	const NS = "http://www.w3.org/2000/svg";
	const all = series.flatMap((s) => s.pts).concat((o.points ?? []).map((p) => [p.x, p.y] as [number, number]));
	const wrap = el.createDiv("mp-k-chart " + (o.cls ?? ""));
	// digambar pada lebar sebenarnya, jadi tulisannya sama besar di HP dan di layar lebar
	const W = Math.max(300, Math.min(1200, Math.round(wrap.clientWidth) || 640)), H = o.h ?? 220, L = 44, R = 12, T = 12, B = 26;
	if (!all.length) { wrap.createDiv({ cls: "mp-k-chart-empty", text: "Belum ada data untuk grafik." }); return wrap; }
	let x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
	let y0 = o.yMin ?? Math.min(...all.map((p) => p[1]), o.band?.[0] ?? Infinity), y1 = o.yMax ?? Math.max(...all.map((p) => p[1]), o.band?.[1] ?? -Infinity);
	if (x0 === x1) { x0 -= 1; x1 += 1; }
	if (y0 === y1) { y0 -= 1; y1 += 1; }
	const pad = (y1 - y0) * 0.08; if (o.yMin === undefined) y0 -= pad; if (o.yMax === undefined) y1 += pad;
	const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R), sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
	const svg = document.createElementNS(NS, "svg");
	svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
	svg.setAttribute("class", "mp-k-chart-svg");
	const add = (tag: string, attrs: Record<string, string | number>, parent: Element = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, String(attrs[k])); parent.appendChild(e); return e; };
	if (o.band) add("rect", { x: L, y: sy(o.band[1]), width: W - L - R, height: Math.max(0, sy(o.band[0]) - sy(o.band[1])), class: "mp-k-chart-band" });
	const yf = o.yFmt ?? ((y: number) => fmtN(y, Math.abs(y1 - y0) < 10 ? 1 : 0));
	for (let i = 0; i <= 4; i++) {
		const y = y0 + ((y1 - y0) * i) / 4;
		add("line", { x1: L, x2: W - R, y1: sy(y), y2: sy(y), class: "mp-k-chart-grid" });
		const t = add("text", { x: L - 6, y: sy(y) + 4, class: "mp-k-chart-ax", "text-anchor": "end" }); t.textContent = yf(y);
	}
	const xf = o.xFmt ?? ((x: number) => fmtN(x, 0));
	const nx = Math.min(6, Math.max(2, Math.floor((W - L - R) / 68)), Math.max(2, new Set(all.map((p) => p[0])).size));
	for (let i = 0; i < nx; i++) {
		const x = x0 + ((x1 - x0) * i) / (nx - 1);
		const t = add("text", { x: sx(x), y: H - 8, class: "mp-k-chart-ax", "text-anchor": i === 0 ? "start" : i === nx - 1 ? "end" : "middle" }); t.textContent = xf(x);
	}
	for (const s of series) {
		if (!s.pts.length) continue;
		const pts = [...s.pts].sort((a, b) => a[0] - b[0]);
		add("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join(" "), stroke: s.color, class: "mp-k-chart-line" + (s.dash ? " is-dash" : "") });
		if (pts.length < 60 && !s.dash) for (const p of pts) add("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 3.4, fill: s.color, class: "mp-k-chart-dot" });
	}
	for (const p of o.points ?? []) {
		add("circle", { cx: sx(p.x), cy: sy(p.y), r: 6, fill: p.color ?? "var(--c, #0d9488)", class: "mp-k-chart-pt" });
		if (p.label) { const t = add("text", { x: sx(p.x) + 9, y: sy(p.y) - 8, class: "mp-k-chart-ptl" }); t.textContent = p.label; }
	}
	wrap.appendChild(svg);
	if (series.length > 1) {
		const lg = wrap.createDiv("mp-k-chart-lg");
		for (const s of series) { const i = lg.createSpan("mp-k-chart-lgi"); const sw = i.createSpan("mp-k-chart-sw"); sw.style.background = s.color; if (s.dash) sw.addClass("is-dash"); i.createSpan({ text: s.name }); }
	}
	return wrap;
}

// ------------------------------------------------------------------ salin & PDF sederhana
export async function copy(txt: string, msg = "Disalin ke papan klip") {
	try { await navigator.clipboard.writeText(txt); new Notice("📋 " + msg); } catch { new Notice("Gagal menyalin"); }
}

export type PdfBlock =
	| { h: string } | { h2: string } | { p: string; size?: number; style?: "normal" | "bold" | "italic" }
	| { kv: [string, string][] } | { list: string[] } | { table: { head: string[]; rows: string[][]; widths?: number[] } }
	| { space: number } | { sign: { city?: string; name: string; sub?: string } } | { check: [string, boolean][] }
	| { img: string; iw: number; ih: number; center?: boolean } | { page: true };

/** Bangun PDF dari blok sederhana. format a4/a5; kop opsional. */
export function pdfBuild(o: { title: string; kop?: { title: string; lines: string[]; right?: string }; blocks: PdfBlock[]; format?: "a4" | "a5" | "f4"; footer?: string; orient?: "p" | "l" }): PdfCtx {
	const c = newPdf(o.format ?? "a4", o.orient ?? "p");
	const { doc, W, M } = c;
	const CW = W - 2 * M;
	const need = (h: number) => { if (c.y + h > c.H - 14) { doc.addPage(); c.y = M; } };
	if (o.kop) kop(c, o.kop.title, o.kop.lines, o.kop.right);
	doc.setFont("helvetica", "bold"); doc.setFontSize(o.format === "a5" ? 12 : 14);
	const tl = doc.splitTextToSize(pdfSafe(o.title), CW) as string[];
	tl.forEach((l) => { need(7); doc.text(l, W / 2, c.y + 5, { align: "center" }); c.y += 6.5; });
	c.y += 2;
	for (const b of o.blocks) {
		if ("h" in b) { need(26); c.y += 2; doc.setFillColor(13, 148, 136); doc.rect(M, c.y + 1, 1.4, 5, "F"); c.y += para(c, b.h, M + 3.5, CW - 3.5, 11, "bold") + 1.5; }
		else if ("h2" in b) { need(8); c.y += para(c, b.h2, M, CW, 9.5, "bold") + 0.8; }
		else if ("p" in b) { const h = measure(c, b.p, CW, b.size ?? 9.5, b.style ?? "normal"); need(Math.min(h, 40)); c.y += para(c, b.p, M, CW, b.size ?? 9.5, b.style ?? "normal") + 1.5; }
		else if ("kv" in b) {
			for (const [k, v] of b.kv) { const h = Math.max(measure(c, v || "-", CW - 52, 9.5), 4.6); need(h); para(c, k, M, 50, 9.5, "bold"); c.y += para(c, v || "-", M + 52, CW - 52, 9.5) + 0.6; }
			c.y += 1.5;
		} else if ("list" in b) { for (const i of b.list) { const h = measure(c, i, CW - 5, 9.5); need(h); para(c, "-", M + 1, 4, 9.5); c.y += para(c, i, M + 5, CW - 5, 9.5) + 0.5; } c.y += 1.5; }
		else if ("check" in b) { for (const [t, on] of b.check) { const h = measure(c, t, CW - 7, 9.5); need(h); doc.setLineWidth(0.3); doc.rect(M + 0.5, c.y + 0.8, 3, 3); if (on) { doc.line(M + 1, c.y + 2.3, M + 1.8, c.y + 3.3); doc.line(M + 1.8, c.y + 3.3, M + 3.2, c.y + 1.2); } c.y += para(c, t, M + 6, CW - 6, 9.5) + 0.6; } c.y += 1.5; }
		else if ("table" in b) {
			const n = b.table.head.length; const ws = b.table.widths ?? Array(n).fill(CW / n);
			const rowH = (cells: string[], size: number, st: "normal" | "bold") => Math.max(...cells.map((t, i) => measure(c, t || "-", ws[i] - 2, size, st))) + 1.6;
			const drawRow = (cells: string[], head: boolean) => {
				const size = head ? 8.5 : 8.5; const st = head ? "bold" : "normal"; const h = rowH(cells, size, st);
				need(h);
				if (head) { doc.setFillColor(236, 247, 245); doc.rect(M, c.y, CW, h, "F"); }
				let x = M; const y0 = c.y;
				cells.forEach((t, i) => { const yy = c.y; c.y = y0 + 0.8; para(c, t || "-", x + 1, ws[i] - 2, size, st); c.y = yy; x += ws[i]; });
				doc.setDrawColor(200); doc.setLineWidth(0.15); doc.line(M, y0 + h, M + CW, y0 + h); doc.setDrawColor(0);
				c.y = y0 + h;
			};
			drawRow(b.table.head, true);
			for (const r of b.table.rows) drawRow(r, false);
			c.y += 3;
		} else if ("space" in b) c.y += b.space;
		else if ("img" in b) { const w = Math.min(b.iw, CW), h = b.ih * (w / b.iw); need(h + 2); try { doc.addImage(b.img, b.img.startsWith("data:image/jpeg") ? "JPEG" : "PNG", b.center === false ? M : M + (CW - w) / 2, c.y, w, h); } catch (e) { console.error(e); } c.y += h + 3; }
		else if ("page" in b) { doc.addPage(); c.y = M; }
		else if ("sign" in b) {
			need(34); c.y += 4;
			const x = W - M - 62;
			c.y += para(c, `${b.sign.city ? b.sign.city + ", " : ""}${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`, x, 62, 9.5);
			drawInk(c, x, c.y + 0.5, 58, 18);
			c.y += 19.5;
			c.y += para(c, b.sign.name || "(.................................)", x, 62, 9.5, "bold");
			if (b.sign.sub) c.y += para(c, b.sign.sub, x, 62, 8.5);
			const ex = signExtra(); if (ex) c.y += para(c, ex, x, 62, 8);
		}
	}
	footerPages(c, o.footer ?? `MedPro All In One · ${o.title}`);
	return c;
}
export async function pdfSave(hub: HubView, c: PdfCtx, folder: string, name: string) { return savePdf(hub.plugin, c, `${hub.plugin.data.settings.noteFolder || "MedPro"}/${folder}`, name); }

/** Identitas dokter untuk kop/tanda tangan. */
export function docInfo(hub: HubView) { return med(hub.plugin).doc ?? { name: "", sip: "", addr: "", city: "", phone: "" }; }

/** Penanda waktu yang berdetak (untuk timer). Mengembalikan fungsi berhenti. */
export function ticker(el: HTMLElement, ms: number, fn: () => void): () => void {
	const id = window.setInterval(() => { if (!el.isConnected) { window.clearInterval(id); return; } fn(); }, ms); saatLepas(el, () => window.clearInterval(id));
	return () => window.clearInterval(id);
}
export const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

/** Rasterisasi string SVG → data URL PNG (untuk PDF). */
export function svgToPng(svg: string, w: number, h: number, scale = 2, bg = "#ffffff"): Promise<string> {
	return new Promise((res, rej) => {
		const img = new Image();
		img.onload = () => {
			const cv = document.createElement("canvas"); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
			const g = cv.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
			res(cv.toDataURL("image/png"));
		};
		img.onerror = () => rej(new Error("SVG gagal dirender"));
		img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
	});
}
/** Escape teks untuk disisipkan ke SVG/HTML string. */
export const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 3.12: pengganti window.prompt (tidak didukung di Obsidian desktop/Electron). Mengembalikan null bila dibatalkan. */
export function askText(title: string, def = "", ph = ""): Promise<string | null> {
	return new Promise((res) => {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const m = new Modal((window as any).app);
		let done = false;
		const fin = (v: string | null) => { if (done) return; done = true; res(v); m.close(); };
		m.onOpen = () => {
			m.modalEl.addClass("mp-ask-modal");
			m.titleEl.setText(title);
			const el = m.contentEl; el.addClass("mp", "mp-ask");
			const i = el.createEl("input", { type: "text", cls: "mp-ask-in", attr: { placeholder: ph } }); i.value = def;
			const r = el.createDiv("mp-ask-acts");
			const no = r.createEl("button", { cls: "mp-btn mp-btn-ghost", text: "Batal" }); no.onclick = () => fin(null);
			const ok = r.createEl("button", { cls: "mp-btn mp-btn-primary mod-cta", text: "OK" }); ok.onclick = () => fin(i.value.trim() || null);
			i.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fin(i.value.trim() || null); } else if (e.key === "Escape") fin(null); };
			window.setTimeout(() => { i.focus(); i.select(); }, 30);
		};
		m.onClose = () => { m.contentEl.empty(); if (!done) { done = true; res(null); } };
		m.open();
	});
}
