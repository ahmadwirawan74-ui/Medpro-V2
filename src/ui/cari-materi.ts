/** Cari di dalam materi yang sedang dibaca (Ctrl/Cmd+F di tab Materi lengkap).
 *  Hasil ditandai lewat CSS Custom Highlight API sehingga isi halaman tidak diubah (sorotan & singkatan pengguna aman);
 *  di WebView lama tanpa API itu, pencarian tetap berpindah ke hasil, hanya tanpa warna. */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { dsIconBtn } from "./ds";
import { saatLepas } from "./lepas";

const BLOK = "p, li, td, th, h1, h2, h3, h4, h5, dt, dd, blockquote, summary, figcaption, .mp-ml-cst, .mp-ml-stt, .mp-ml-def, button, div";
const LEWAT = "script, style, svg, textarea, [hidden], .mp-ml-cha, .mp-ml-chf, .mp-ml-qhost, .is-hid";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Semua kemunculan `q` yang terlihat, termasuk frasa yang terpotong oleh tebal/stabilo. */
function temukan(area: HTMLElement, q: string): Range[] {
	const G = new Map<Element, Text[]>(), w = document.createTreeWalker(area, NodeFilter.SHOW_TEXT); let n: Node | null;
	while ((n = w.nextNode())) { const t = n as Text, p = t.parentElement; if (!p || !t.data || p.closest(LEWAT)) continue; const b = p.closest(BLOK) ?? area, L = G.get(b); if (L) L.push(t); else G.set(b, [t]); }
	const rx = new RegExp(esc(q.trim()).replace(/\s+/g, "\\s+"), "gi"), R: Range[] = [];
	for (const L of G.values()) {
		const s = L.map((t) => t.data).join(""); rx.lastIndex = 0; let m: RegExpExecArray | null;
		const titik = (i: number, akhir: boolean): [Text, number] => { let a = 0; for (const t of L) { const z = a + t.data.length; if (i < z || (akhir && i === z)) return [t, i - a]; a = z; } const t = L[L.length - 1]; return [t, t.data.length]; };
		while ((m = rx.exec(s))) { if (!m[0]) { rx.lastIndex++; continue; } const r = document.createRange(), a = titik(m.index, false), z = titik(m.index + m[0].length, true); r.setStart(a[0], a[1]); r.setEnd(z[0], z[1]); if (r.getClientRects().length) R.push(r); if (R.length >= 800) return R; }
	}
	return R.sort((a, b) => a.compareBoundaryPoints(Range.START_TO_START, b));
}

export interface CariMateri { segarkan: () => void }
/** Tombol kaca pembesar di `alat`; bilah pencarian muncul di antara peta bab dan isi, lengket di bawah tab selama dibuka. */
export function pasangCariMateri(hub: HubView, alat: HTMLElement, area: HTMLElement, o: { satuBab: () => boolean; semuaBab: () => void }): CariMateri {
	const H = typeof Highlight === "function" && "highlights" in CSS ? CSS.highlights : null;
	const buka = dsIconBtn(alat, "search", "Cari di materi ini (Ctrl+F)", () => (bar.hidden ? tampil() : tutup()), { size: "sm", cls: "mp-cm-b" });
	const bar = createDiv({ cls: "mp-cm", attr: { role: "search", "aria-label": "Cari di materi ini" } }); area.before(bar); bar.hidden = true;
	setIcon(bar.createSpan("ic"), "search"); const inp = bar.createEl("input", { type: "search", attr: { placeholder: "Cari kata di materi ini", "aria-label": "Cari kata di materi ini", autocomplete: "off", "data-nosave": "1", "data-no-frasa": "1", enterkeyhint: "search" } });
	const jml = bar.createSpan({ cls: "n", attr: { "aria-live": "polite" } }), naik = dsIconBtn(bar, "chevron-up", "Hasil sebelumnya (Shift+Enter)", () => ke(at - 1), { size: "sm" }), turun = dsIconBtn(bar, "chevron-down", "Hasil berikutnya (Enter)", () => ke(at + 1), { size: "sm" });
	dsIconBtn(bar, "x", "Tutup pencarian (Esc)", () => tutup(), { size: "sm" });
	const semua = bar.createEl("button", { cls: "mp-ml-mini", text: "Cari di semua bab", attr: { type: "button" } }); semua.onclick = () => o.semuaBab();
	let R: Range[] = [], at = -1, jam = 0;
	const bersih = () => { area.removeClass("mp-cari-on"); H?.delete("mp-cari"); H?.delete("mp-cari-kini"); R = []; at = -1; };
	const ket = () => { const q = inp.value.trim(); jml.setText(q.length < 2 ? "" : R.length ? `${at + 1} dari ${R.length}` : "Tidak ada"); naik.disabled = turun.disabled = R.length < 2; semua.hidden = !o.satuBab() || q.length < 2; };
	const cari = (lompat: boolean) => {
		bersih(); const q = inp.value.trim();
		if (q.length >= 2) { area.querySelectorAll(".mp-ml-ch.is-fold").forEach((e) => e.removeClass("is-fold")); R = temukan(area, q); if (R.length && H) { area.addClass("mp-cari-on"); H.set("mp-cari", new Highlight(...R)); } }
		if (R.length) { const y = hub.mainEl.getBoundingClientRect().top + 190; at = Math.max(0, R.findIndex((r) => r.getBoundingClientRect().top >= y)); if (lompat) ke(at); }
		ket();
	};
	function ke(i: number) {
		if (!R.length) return; at = (i + R.length) % R.length; const r = R[at]; if (H) H.set("mp-cari-kini", new Highlight(r));
		const m = hub.mainEl, b = r.getBoundingClientRect(), t = m.getBoundingClientRect(), atas = 250; if (b.top < t.top + atas - 10 || b.bottom > t.bottom - 90) m.scrollTo({ top: m.scrollTop + b.top - t.top - atas, behavior: "instant" as ScrollBehavior }); ket();
	}
	function tampil() { bar.hidden = false; buka.addClass("is-on"); buka.setAttr("aria-expanded", "true"); const s = window.getSelection()?.toString().trim() ?? ""; if (s && s.length < 60 && !s.includes("\n")) inp.value = s; inp.focus({ preventScroll: true }); inp.select(); cari(false); }
	function tutup() { bar.hidden = true; buka.removeClass("is-on"); buka.setAttr("aria-expanded", "false"); bersih(); buka.focus({ preventScroll: true }); }
	inp.oninput = () => { window.clearTimeout(jam); jam = window.setTimeout(() => cari(true), 180); };
	inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); window.clearTimeout(jam); if (!R.length) cari(true); else ke(at + (e.shiftKey ? -1 : 1)); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); tutup(); } };
	const root = hub.contentEl, key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "f" && area.offsetParent) { e.preventDefault(); e.stopPropagation(); if (bar.hidden) tampil(); else { inp.focus({ preventScroll: true }); inp.select(); } } };
	root.addEventListener("keydown", key, true); buka.setAttr("aria-expanded", "false");
	saatLepas(area, () => { window.clearTimeout(jam); root.removeEventListener("keydown", key, true); H?.delete("mp-cari"); H?.delete("mp-cari-kini"); });
	return { segarkan: () => { if (!bar.hidden) window.setTimeout(() => cari(true), 60); } };
}
