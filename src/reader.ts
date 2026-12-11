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

export const READ_PAGES = new Set(["medpenyakit", "medobat", "medpf", "mprosedur"]);
interface RS { size: number; lh: number; hl: boolean; serif: boolean; marks: Record<string, string[]> }
const rs = (hub: HubView): RS => {
	const x = (((med(hub.plugin) as unknown as { x?: Record<string, unknown> }).x ??= {}) as Record<string, unknown>);
	const r = (x.read ??= { size: 1, lh: 1, hl: true, serif: false, marks: {} }) as RS;
	r.marks ??= {}; if (r.size === undefined) r.size = 1; if (r.lh === undefined) r.lh = 1; if (r.hl === undefined) r.hl = true;
	return r;
};
const SIZES = [14.5, 16, 17.5, 19];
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

// ------------------------------------------------------------------ stabilo pribadi
const keyOf = (hub: HubView, page: HTMLElement) => `${hub.page}:${(page.querySelector(".mp-mx-title, .mp-k-head-t, .mp-k-head h2, h2")?.textContent ?? "").trim().slice(0, 60)}`;
const hashOf = (s: string) => { let h = 0; for (const c of s.replace(/\s+/g, " ").trim().slice(0, 120)) h = (h * 31 + c.charCodeAt(0)) | 0; return String(h); };
function applyMarks(hub: HubView, page: HTMLElement) {
	const set = new Set(rs(hub).marks[keyOf(hub, page)] ?? []);
	if (!set.size) return;
	page.querySelectorAll<HTMLElement>("li, p").forEach((li) => { if (set.has(hashOf(li.textContent ?? ""))) li.addClass("is-mark"); });
}

// ------------------------------------------------------------------ pengaturan "Aa"
function sheet(hub: HubView, page: HTMLElement) {
	const root = (hub.mainEl?.closest(".mp") as HTMLElement | null) ?? hub.containerEl;
	root.querySelector(".mp-rd-sheet")?.remove();
	const r = rs(hub);
	const sh = root.createDiv("mp-rd-sheet");
	const h = sh.createDiv("mp-rd-sh"); h.createSpan({ text: "Aa · Tampilan baca materi" }); const x = h.createEl("button", { text: "✕", attr: { "aria-label": "Tutup" } }); x.onclick = () => sh.remove();
	const row = (label: string, opts: [string, boolean, () => void][]) => { const w = sh.createDiv("mp-rd-row"); w.createDiv({ cls: "mp-rd-l", text: label }); const g = w.createDiv("mp-rd-seg"); for (const [t, on, f] of opts) { const b = g.createEl("button", { cls: "mp-rd-sb" + (on ? " is-on" : ""), text: t }); b.onclick = () => { f(); hub.plugin.requestSave(); apply(hub, page); sheet(hub, page); }; } };
	row("Ukuran huruf", SIZES.map((v, i) => [["A−", "A", "A+", "A++"][i], r.size === i, () => (r.size = i)] as [string, boolean, () => void]));
	row("Jarak baris", LHS.map((v, i) => [["Rapat", "Nyaman", "Lega"][i], r.lh === i, () => (r.lh = i)] as [string, boolean, () => void]));
	row("Jenis huruf", [["Sans", !r.serif, () => (r.serif = false)], ["Serif (buku)", r.serif, () => (r.serif = true)]]);
	row("Penekanan otomatis", [["Aktif", r.hl, () => { if (!r.hl) { r.hl = true; hub.renderPage(); } }], ["Mati", !r.hl, () => { if (r.hl) { r.hl = false; hub.renderPage(); } }]]);
	const lg = sh.createDiv("mp-rd-legend");
	lg.createSpan({ text: "Contoh: " }); lg.appendChild(mk("b", "mp-hl mp-hl-num", "≥ 38,5 °C")); lg.createSpan({ text: " · " }); lg.appendChild(mk("mark", "mp-hl mp-hl-warn", "kontraindikasi")); lg.createSpan({ text: " · " }); lg.appendChild(mk("mark", "mp-hl mp-hl-key", "lini pertama")); lg.createSpan({ text: " · " }); lg.appendChild(mk("strong", "mp-hl mp-hl-lead", "Istilah:"));
	const k = keyOf(hub, page); const n = (r.marks[k] ?? []).length;
	const st = sh.createDiv("mp-rd-tip"); st.setText(`🖍️ Stabilo pribadi: ketuk dua kali sebuah butir untuk menandai/menghapus. ${n ? `${n} butir ditandai di materi ini.` : ""}`);
	if (n) { const c = sh.createEl("button", { cls: "mp-rd-clear", text: "Hapus semua stabilo di materi ini" }); c.onclick = () => { delete r.marks[k]; hub.plugin.requestSave(); page.querySelectorAll(".is-mark").forEach((e) => e.removeClass("is-mark")); sheet(hub, page); }; }
}
function apply(hub: HubView, page: HTMLElement) {
	const r = rs(hub);
	page.addClass("mp-rd");
	page.style.setProperty("--rd-fs", `${SIZES[r.size] ?? 16}px`);
	page.style.setProperty("--rd-lh", String(LHS[r.lh] ?? 1.65));
	page.toggleClass("is-serif", !!r.serif);
	page.toggleClass("mp-rd-hl", !!r.hl);
}

const OBS = new WeakMap<HTMLElement, MutationObserver>();
export function enhanceReading(hub: HubView, page: HTMLElement) {
	if (!READ_PAGES.has(hub.page as string)) return;
	apply(hub, page);
	const r = rs(hub);
	const run = () => { if (r.hl) emphasize(page); applyMarks(hub, page); };
	run();
	if (!OBS.has(page)) {
		let raf = 0;
		const mo = new MutationObserver((ms) => { if (ms.every((m) => [...m.addedNodes].every((n) => n.nodeType !== 1 || (n as HTMLElement).classList?.contains("mp-hl")))) return; if (raf) return; raf = window.requestAnimationFrame(() => { raf = 0; run(); }); });
		mo.observe(page, { childList: true, subtree: true }); OBS.set(page, mo);
		page.addEventListener("dblclick", (e) => {
			const li = (e.target as HTMLElement).closest<HTMLElement>("li, p");
			if (!li || li.closest(SKIP) || !page.contains(li)) return;
			e.preventDefault(); window.getSelection()?.removeAllRanges();
			const k = keyOf(hub, page); const hs = hashOf(li.textContent ?? ""); const arr = r.marks[k] ?? [];
			const on = !li.hasClass("is-mark"); li.toggleClass("is-mark", on);
			r.marks[k] = on ? [...new Set([...arr, hs])] : arr.filter((x) => x !== hs); if (!r.marks[k].length) delete r.marks[k];
			hub.plugin.requestSave();
		});
	}
	// tombol "Aa" di bilah alat materi (atau di kepala halaman prosedur)
	if (!page.querySelector(".mp-rd-btn")) {
		const bar = page.querySelector<HTMLElement>(".mp-mx-top") ?? page.querySelector<HTMLElement>(".mp-k-head .mp-k-head-act") ?? page.querySelector<HTMLElement>(".mp-k-head");
		if (bar) {
			const b = document.createElement("button"); b.className = "mp-rd-btn" + (bar.hasClass("mp-k-head") ? " is-head" : ""); b.setAttribute("aria-label", "Tampilan baca (ukuran huruf, penekanan, stabilo)"); b.title = "Tampilan baca";
			b.createSpan({ cls: "mp-rd-aa", text: "Aa" });
			b.onclick = (e) => { e.stopPropagation(); sheet(hub, page); };
			const more = bar.querySelector(".mp-mx-more, .mp-mx-more-btn");
			if (more && more.parentElement === bar) bar.insertBefore(b, more); else bar.appendChild(b);
		}
	}
	void setIcon;
}
