/**
 * MedPro 4.6 — Tipografi & penekanan otomatis untuk halaman materi (Penyakit, Obat, Pemeriksaan fisik, Prosedur).
 *  • ukuran huruf, jarak baris & jenis huruf yang bisa diatur (tombol "Aa")
 *  • penekanan otomatis: angka/dosis/ambang ditebalkan, kata peringatan disorot merah, kata kunci distabilo kuning,
 *    istilah sebelum titik dua ditebalkan
 *  • stabilo pribadi: ketuk dua kali sebuah butir untuk menandainya (tersimpan per materi)
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { med } from "./medis";
import { artiDari, kartuArti } from "./f9/istilah";
import { ABBR, ABBR_RX } from "./ui/singkatan";
import { icon } from "./ui/kit8";
import { saatLepas } from "./ui/lepas";

export const READ_PAGES = new Set(["medpenyakit", "medobat", "medpf", "mprosedur"]);
interface RS { size: number; lh: number; hl: boolean; serif: boolean; marks: Record<string, string[]> }
const rs = (hub: HubView): RS => {
	const x = (((med(hub.plugin) as unknown as { x?: Record<string, unknown> }).x ??= {}) as Record<string, unknown>);
	const r = (x.read ??= { size: 1, lh: 1, hl: true, serif: false, marks: {} }) as RS;
	r.marks ??= {}; if (r.size === undefined) r.size = 1; if (r.lh === undefined) r.lh = 1; if (r.hl === undefined) r.hl = true;
	return r;
};
const LHS = [1.45, 1.65, 1.85];

// ------------------------------------------------------------------ penekanan otomatis
const UNIT = "%|mg\\/kg\\/hari|mg\\/kg\\/jam|mg\\/kg|mcg\\/kg\\/menit|mcg\\/kg|mg\\/hari|mL\\/kg\\/jam|mL\\/kg|mL\\/jam|mL|L\\/menit|liter|mcg|µg|mg|gram|g|kg|mmHg|mmol\\/L|mEq\\/L|mg\\/dL|g\\/dL|\\/µL|\\/mm³|x\\/menit|×\\/menit|kali\\/menit|°C|cm|mm|detik|menit|jam|hari|minggu|bulan|tahun|IU|unit|tetes|tpm|kkal|tablet|kapsul";
const NUM = `(?:[<>≤≥±~]\\s?)?\\d+(?:[.,]\\d+)?(?:\\s?(?:–|-|s\\/d|\\/)\\s?\\d+(?:[.,]\\d+)?)?\\s?(?:${UNIT})(?![A-Za-z])|[<>≤≥]\\s?\\d+(?:[.,]\\d+)?`;
const WARN = "\\b(?:kontraindikasi|kontra-indikasi|jangan|hindari|berbahaya|bahaya|fatal|segera|gawat darurat|kegawatan|waspada|hati-hati|tidak boleh|dilarang|mengancam nyawa)\\b";
const KEY = "\\b(?:lini pertama|lini kedua|pilihan utama|terapi pilihan|obat pilihan|baku emas|gold standard|diagnosis pasti|patognomonik|tanda khas|khas|wajib|rujuk segera|dirujuk|rujuk)\\b";
const RX = new RegExp(`(?<num>${NUM})|(?<warn>${WARN})|(?<key>${KEY})`, "gi");
const LEAD = /^(\s*)([A-Za-zÀ-ÿ0-9(][^:\n]{1,42}?):(\s)/;
const TARGET = "li, p, td, .mp-mx-gl-t, .mp-md-p, [class*='-desc'], [class*='-how'], [class*='step-d'], .mp-k-note-b";
const SKIP = "button, a, input, textarea, select, h1, h2, h3, h4, code, pre, .mp-hl, .mp-ar-ov, .mp-ar-strip, .mp-ar-finish, .mp-flow, .mp-v3-jump, .mp-mx-top, .mp-k-head, .mp-mx-hero, .mp-dzh-hero, .mp-md-disc, [data-no-hl]";
const mk = (tag: string, cls: string, txt: string) => { const e = document.createElement(tag); e.className = cls; e.textContent = txt; return e; };
function wrapNode(tn: Text, lead: boolean) {
	let s = tn.data; const frag = document.createDocumentFragment(); let any = false;
	if (lead) { const m = s.match(LEAD); if (m && !/\d{1,2}$/.test(m[2])) { frag.appendChild(document.createTextNode(m[1])); frag.appendChild(mk("strong", "mp-hl mp-hl-lead", m[2] + ":")); s = m[3] + s.slice(m[0].length); any = true; } }
	RX.lastIndex = 0; let last = 0; let m: RegExpExecArray | null;
	while ((m = RX.exec(s))) {
		if (!m[0]) { RX.lastIndex++; continue; }
		if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
		const g = m.groups ?? {};
		frag.appendChild(g.num ? mk("b", "mp-hl mp-hl-num", m[0]) : g.warn ? mk("mark", "mp-hl mp-hl-warn", m[0]) : mk("mark", "mp-hl mp-hl-key", m[0]));
		last = m.index + m[0].length; any = true;
	}
	if (!any) return;
	if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
	tn.replaceWith(frag);
}
function emphasize(root: HTMLElement) {
	const els = root.matches?.(TARGET) ? [root] : [...root.querySelectorAll<HTMLElement>(TARGET)];
	for (const el of els) {
		if (el.dataset.hl || el.closest(SKIP)) continue;
		el.dataset.hl = "1";
		const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
		const nodes: Text[] = []; let n: Node | null;
		while ((n = w.nextNode())) { const t = n as Text; if (!t.data.trim()) continue; const p = t.parentElement; if (!p || p.closest(SKIP) || (p !== el && p.closest(TARGET) !== el)) continue; nodes.push(t); }
		nodes.forEach((t, i) => wrapNode(t, i === 0 && el.tagName !== "TD"));
	}
}

// ------------------------------------------------------------------ singkatan: garis titik + kepanjangan saat diarahkan/diketuk
/** Penanda pertama tiap singkatan per bagian (bukan setiap kemunculan) supaya teks tetap tenang. */
function abbreviate(root: HTMLElement) {
	for (const sec of Array.from(root.querySelectorAll<HTMLElement>(":is([data-ab], .mp-ml-chb, .mp-mx-acc-b, .mp-dzx-rf, .mp-dza-c):not([data-abd])"))) {
		sec.dataset.abd = "1"; const seen = new Set<string>(); const w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT); const L: Text[] = []; let n: Node | null; while ((n = w.nextNode())) { const p = (n as Text).parentElement; if (p && !p.closest("button, a, input, textarea, select, h1, h2, h3, code, abbr, summary, [data-no-hl]")) L.push(n as Text); }
		for (const t of L) { ABBR_RX.lastIndex = 0; const s = t.data; let m: RegExpExecArray | null, last = 0; const f = document.createDocumentFragment(); let any = false; while ((m = ABBR_RX.exec(s))) { if (seen.has(m[0])) continue; seen.add(m[0]); any = true; if (m.index > last) f.appendChild(document.createTextNode(s.slice(last, m.index))); const a = document.createElement("abbr"); a.className = "mp-abbr mp-hl"; a.tabIndex = 0; a.dataset.tip = ABBR[m[0]]; a.setAttribute("aria-label", `${m[0]}, ${ABBR[m[0]]}`); a.textContent = m[0]; f.appendChild(a); last = m.index + m[0].length; } if (!any) continue; if (last < s.length) f.appendChild(document.createTextNode(s.slice(last))); t.replaceWith(f); }
	}
}

// ------------------------------------------------------------------ alat untuk teks yang dipilih
let SEL: HTMLElement | null = null;
const selOff = () => { SEL?.remove(); SEL = null; };
function selectionTools(hub: HubView, page: HTMLElement) {
	const doc = page.ownerDocument; let t = 0;
	const on = () => {
		if (!page.isConnected) { doc.removeEventListener("selectionchange", on); selOff(); return; } window.clearTimeout(t);
		t = window.setTimeout(() => {
			const s = doc.getSelection(), txt = s?.toString().trim() ?? ""; const a = s?.anchorNode?.parentElement; if (!s || s.isCollapsed || txt.length < 3 || !a || !page.contains(a) || a.closest("input, textarea, [contenteditable], .mp-selmenu, button, [data-sorot]")) { if (!SEL?.matches(":hover")) selOff(); return; }
			selOff(); const root = hub.contentEl, R = root.getBoundingClientRect(), r = s.getRangeAt(0).getBoundingClientRect(); if (!r.width) return; const b = (SEL = root.createDiv({ cls: "mp-selmenu", attr: { role: "toolbar", "aria-label": "Teks terpilih" } })); b.onpointerdown = (e) => e.preventDefault(); const title = (page.querySelector("[data-title], h1")?.textContent ?? "").trim();
			const act = (ic: string, l: string, f: () => void) => { const x = b.createEl("button", { attr: { type: "button" } }); icon(x, ic, 15); x.createSpan({ text: l }); x.onclick = () => { f(); selOff(); }; };
			act("copy", "Salin", () => { void navigator.clipboard?.writeText(`${txt}\n(MedPro: ${title})`); }); const li = a.closest<HTMLElement>("li, p"); if (li && !li.closest(SKIP)) act("highlighter", li.hasClass("is-mark") ? "Hapus stabilo" : "Stabilo", () => { toggleMark(hub, page, li); s.removeAllRanges(); });
			const k = page.dataset.note; if (k) act("sticky-note", "Ke catatan", () => { const n = med(hub.plugin).notes; n[k] = `${n[k] ? n[k].trimEnd() + "\n" : ""}- ${txt}`; hub.plugin.requestSave(); page.dispatchEvent(new CustomEvent("mp-note", { detail: n[k] })); s.removeAllRanges(); }); act("search", "Cari", () => hub.palette(txt.slice(0, 60))); const ar = artiDari(txt); if (ar) act("book-a", "Arti", () => kartuArti(hub, ar, r));
			const w = b.offsetWidth; b.style.left = Math.max(8, Math.min(R.width - w - 8, r.left - R.left + r.width / 2 - w / 2)) + "px"; const y = r.top - R.top - b.offsetHeight - 8; b.style.top = (y < 60 ? r.bottom - R.top + 8 : y) + "px";
		}, 220);
	}; doc.addEventListener("selectionchange", on); saatLepas(page, () => { window.clearTimeout(t); doc.removeEventListener("selectionchange", on); });
}
function toggleMark(hub: HubView, page: HTMLElement, li: HTMLElement) {
	const r = rs(hub), k = keyOf(hub, page), hs = hashOf(li.textContent ?? ""), arr = r.marks[k] ?? [], on = !li.hasClass("is-mark"); li.toggleClass("is-mark", on); r.marks[k] = on ? [...new Set([...arr, hs])] : arr.filter((x) => x !== hs); if (!r.marks[k].length) delete r.marks[k]; hub.plugin.requestSave();
}

// ------------------------------------------------------------------ stabilo pribadi
const keyOf = (hub: HubView, page: HTMLElement) => `${hub.page}:${(page.querySelector("[data-title], .mp-mx-title, .mp-k-head-t, .mp-k-head h2, h2")?.textContent ?? "").trim().slice(0, 60)}`;
const hashOf = (s: string) => { let h = 0; for (const c of s.replace(/\s+/g, " ").trim().slice(0, 120)) h = (h * 31 + c.charCodeAt(0)) | 0; return String(h); };
function applyMarks(hub: HubView, page: HTMLElement) {
	const set = new Set(rs(hub).marks[keyOf(hub, page)] ?? []);
	if (!set.size) return;
	page.querySelectorAll<HTMLElement>("li, p").forEach((li) => { if (set.has(hashOf(li.textContent ?? ""))) li.addClass("is-mark"); });
}

// ------------------------------------------------------------------ pengaturan "Aa"
/** 5.4: skala isi materi (seluruh teks, tabel, kartu & kasus ikut membesar — bukan hanya sebagian kelas). */
const ZOOM = [0.92, 1, 1.1, 1.22];
const curPage = (hub: HubView) => hub.mainEl?.querySelector<HTMLElement>(":scope > .mp-page") ?? null;
/** Lembar "Aa": selalu di dalam layar (HP: di atas navigasi bawah), pilihan langsung diterapkan ke halaman yang sedang terbuka. */
function sheet(hub: HubView) {
	const root = hub.contentEl;
	const old = root.querySelector(".mp-rdx"); if (old) { old.remove(); return; }
	const r = rs(hub);
	const sh = root.createDiv({ cls: "mp-rdx", attr: { role: "dialog", "aria-label": "Tampilan baca materi" } });
	const close = () => { sh.remove(); document.removeEventListener("pointerdown", off, true); };
	const off = (e: Event) => { const t = e.target as HTMLElement; if (!sh.contains(t) && !t.closest?.(".mp-rd-btn")) close(); };
	window.setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
	const h = sh.createDiv("mp-rdx-h");
	const ht = h.createDiv("mp-rdx-ht"); ht.createDiv({ cls: "mp-rdx-t", text: "Tampilan baca" }); ht.createDiv({ cls: "mp-rdx-s", text: "Berlaku untuk semua materi penyakit, obat, pemeriksaan fisik & prosedur" });
	const x = h.createEl("button", { cls: "mp-rdx-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = close;
	// pratinjau langsung
	const pv = sh.createDiv("mp-rdx-prev");
	const pvt = pv.createDiv("mp-rdx-pvt");
	pvt.appendChild(mk("strong", "mp-hl mp-hl-lead", "Tata laksana:")); pvt.appendText(" parasetamol bila demam "); pvt.appendChild(mk("b", "mp-hl mp-hl-num", "≥ 38,5 °C")); pvt.appendText("; "); pvt.appendChild(mk("mark", "mp-hl mp-hl-warn", "hindari")); pvt.appendText(" aspirin pada anak; "); pvt.appendChild(mk("mark", "mp-hl mp-hl-key", "rujuk segera")); pvt.appendText(" bila ada tanda bahaya.");
	const paints: (() => void)[] = [];
	const paintPrev = () => { pv.style.setProperty("--rd-z", String(ZOOM[r.size] ?? 1)); pv.style.setProperty("--rd-lh", String(LHS[r.lh] ?? 1.65)); pv.toggleClass("is-serif", !!r.serif); pv.toggleClass("is-plain", !r.hl); };
	const commit = (rerender = false) => { hub.plugin.requestSave(); if (rerender) hub.renderPage(); else { const p = curPage(hub); if (p) apply(hub, p); } paintPrev(); paints.forEach((f) => f()); };
	const row = (label: string, opts: [string, () => boolean, () => void, string?][], rerender = false) => {
		const w = sh.createDiv("mp-rdx-row"); w.createDiv({ cls: "mp-rdx-l", text: label });
		const g = w.createDiv("mp-rdx-seg");
		for (const [t, on, f, title] of opts) {
			const b = g.createEl("button", { cls: "mp-rdx-b", text: t, attr: title ? { title, "aria-label": title } : {} });
			paints.push(() => { b.toggleClass("is-on", on()); b.setAttr("aria-pressed", String(on())); });
			b.onclick = () => { if (on()) return; f(); commit(rerender); };
		}
	};
	row("Ukuran", ZOOM.map((_, i) => [["A−", "A", "A+", "A++"][i], () => r.size === i, () => (r.size = i), ["Kecil", "Normal", "Besar", "Sangat besar"][i]] as [string, () => boolean, () => void, string]));
	row("Jarak baris", LHS.map((_, i) => [["Rapat", "Nyaman", "Lega"][i], () => r.lh === i, () => (r.lh = i)] as [string, () => boolean, () => void]));
	row("Huruf", [["Sans", () => !r.serif, () => (r.serif = false)], ["Serif (buku)", () => r.serif, () => (r.serif = true)]]);
	row("Penekanan", [["Aktif", () => r.hl, () => (r.hl = true)], ["Mati", () => !r.hl, () => (r.hl = false)]], true);
	const foot = sh.createDiv("mp-rdx-foot");
	const page = curPage(hub);
	const k = page ? keyOf(hub, page) : ""; const n = k ? (r.marks[k] ?? []).length : 0;
	foot.createDiv({ cls: "mp-rdx-tip", text: `🖍️ Ketuk dua kali sebuah butir untuk menandai (stabilo pribadi).${n ? ` ${n} butir ditandai di materi ini.` : ""}` });
	const fb = foot.createDiv("mp-rdx-fb");
	if (n) { const c = fb.createEl("button", { cls: "mp-rdx-lnk", text: "Hapus stabilo materi ini" }); c.onclick = () => { delete r.marks[k]; hub.plugin.requestSave(); curPage(hub)?.querySelectorAll(".is-mark").forEach((e) => e.removeClass("is-mark")); c.remove(); }; }
	const rs0 = fb.createEl("button", { cls: "mp-rdx-lnk", text: "Kembalikan bawaan" });
	rs0.onclick = () => { const hl = r.hl; r.size = 1; r.lh = 1; r.serif = false; r.hl = true; commit(!hl); };
	paintPrev(); paints.forEach((f) => f());
}
function apply(hub: HubView, page: HTMLElement) {
	const r = rs(hub);
	page.addClass("mp-rd");
	page.style.setProperty("--rd-fs", "16px");
	page.style.setProperty("--rd-z", String(ZOOM[r.size] ?? 1));
	page.style.setProperty("--rd-lh", String(LHS[r.lh] ?? 1.65));
	page.toggleClass("is-serif", !!r.serif);
	page.toggleClass("mp-rd-hl", !!r.hl);
	page.toggleClass("rd-lh-set", r.lh !== 1);
}

const OBS = new WeakMap<HTMLElement, MutationObserver>();
export function enhanceReading(hub: HubView, page: HTMLElement) {
	if (!READ_PAGES.has(hub.page as string)) { hub.contentEl.querySelector(".mp-rdx")?.remove(); return; }
	apply(hub, page);
	const r = rs(hub);
	const run = () => { if (r.hl) emphasize(page); abbreviate(page); applyMarks(hub, page); };
	run();
	if (!OBS.has(page)) {
		let raf = 0;
		const mo = new MutationObserver((ms) => { if (ms.every((m) => [...m.addedNodes].every((n) => n.nodeType !== 1 || (n as HTMLElement).matches?.(".mp-hl, .mp-srt")))) return; if (raf) return; raf = window.requestAnimationFrame(() => { raf = 0; run(); }); });
		mo.observe(page, { childList: true, subtree: true }); OBS.set(page, mo); saatLepas(page, () => mo.disconnect()); selectionTools(hub, page);
		page.addEventListener("dblclick", (e) => {
			const li = (e.target as HTMLElement).closest<HTMLElement>("li, p");
			if (!li || li.closest(SKIP) || !page.contains(li)) return;
			e.preventDefault(); window.getSelection()?.removeAllRanges();
			toggleMark(hub, page, li);
		});
	}
	// tombol "Aa" di bilah alat materi (atau di kepala halaman prosedur)
	if (!page.querySelector(".mp-rd-btn")) {
		const bar = page.querySelector<HTMLElement>("[data-rdbar]") ?? page.querySelector<HTMLElement>(".mp-mx-top") ?? page.querySelector<HTMLElement>(".mp-k-head .mp-k-head-act") ?? page.querySelector<HTMLElement>(".mp-k-head");
		if (bar) {
			const b = document.createElement("button"); b.className = "mp-rd-btn" + (bar.hasClass("mp-k-head") ? " is-head" : ""); b.setAttribute("aria-label", "Tampilan baca (ukuran huruf, penekanan, stabilo)"); b.title = "Tampilan baca";
			b.createSpan({ cls: "mp-rd-aa", text: "Aa" });
			b.onclick = (e) => { e.stopPropagation(); sheet(hub); };
			const more = bar.querySelector(".mp-mx-more, .mp-mx-more-btn");
			if (more && more.parentElement === bar) bar.insertBefore(b, more); else bar.appendChild(b);
		}
	}
	void setIcon;
}
