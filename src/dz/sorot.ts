/**
 * 7.7 · Sorotan & catatan pribadi pada materi penyakit.
 * Pilih teks → bilah alat: 5 warna kategori, catatan, salin, salin Markdown, cari istilah, dengar (bila perangkat mendukung suara).
 * Disimpan: id penyakit, id bab, teks terpilih + potongan sebelum/sesudah (jangkar tahan perubahan kecil), warna, catatan, tanggal.
 * Sorotan yang tidak lagi ditemukan di teks terbaru TIDAK dihapus; tetap tampil di daftar dengan tanda.
 */
import { artiDari, kartuArti } from "../f9/istilah";
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { store } from "../kit";
import type { Disease } from "../med-dis";
import { med } from "../medis";
import { dsPrompt } from "../ui/ds";
import { saatLepas } from "../ui/lepas";

export interface Hl { id: string; ch: string; text: string; pre: string; suf: string; c: string; note: string; t: number }
export const HL_C: [string, string, string][] = [["y", "Penting", "#facc15"], ["r", "Tanda bahaya", "#f87171"], ["g", "Tata laksana", "#4ade80"], ["b", "Diagnosis", "#60a5fa"], ["p", "Pelajari ulang", "#c084fc"]];
const HS = (hub: HubView) => store<{ by: Record<string, Hl[]> }>(hub, "dzHl", () => ({ by: {} }));
const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/** Bungkus kemunculan teks dengan <mark>. Pencocokan mengabaikan spasi, dan teks boleh melintasi beberapa simpul
 *  (mis. kalimat yang sebagian katanya sudah ditebalkan pembaca otomatis): tiap potongan mendapat <mark> dengan data-hid yang sama. */
function wrap(root: HTMLElement, h: Hl): boolean {
	const T = h.text.replace(/\s+/g, ""), pra = h.pre.replace(/\s+/g, "").slice(-12); if (!T) return false;
	const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement?.closest(".mp-hll, script, style, textarea, select") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
	const N: Text[] = [], at: [number, number][] = []; let s = "", n: Node | null; while ((n = w.nextNode())) { const v = n.nodeValue ?? "", k = N.push(n as Text) - 1; for (let i = 0; i < v.length; i++) if (!/\s/.test(v[i])) { s += v[i]; at.push([k, i]); } }
	let i = s.indexOf(T); if (i < 0) return false;
	if (pra) for (let j = i; j >= 0; j = s.indexOf(T, j + 1)) if (s.slice(Math.max(0, j - 12), j).endsWith(pra) || pra.endsWith(s.slice(Math.max(0, j - 12), j)) && j > 0) { i = j; break; }
	const potong = new Map<number, [number, number]>(); for (let k = i; k < i + T.length; k++) { const [a, b] = at[k], x = potong.get(a); if (x) x[1] = b + 1; else potong.set(a, [b, b + 1]); }
	let ok = false; for (const [k, [a, b]] of potong) {
		const t = N[k]; if (t.parentElement?.closest("mark.mp-srt")) { ok = true; continue; }
		const r = document.createRange(); r.setStart(t, a); r.setEnd(t, b); const m = createEl("mark", { cls: "mp-srt is-" + h.c, attr: { "data-hid": h.id, title: h.note || HL_C.find((x) => x[0] === h.c)?.[1] || "" } }); try { r.surroundContents(m); ok = true; } catch { /* simpul berubah saat dibungkus: potongan lain tetap diproses */ }
	}
	return ok;
}

export function highlights(hub: HubView, body: HTMLElement, d: Disease) {
	const S = HS(hub), L = (S.by[d.id] ??= []);
	body.dataset.sorot = "";
	let mo: MutationObserver | null = null; const quiet = (f: () => void) => { f(); mo?.takeRecords(); };
	const restore = () => quiet(() => { for (const h of L) { if (body.querySelector(`mark[data-hid="${h.id}"]`)) continue; const sec = (h.ch && body.querySelector<HTMLElement>(`[data-ch="${CSS.escape(h.ch)}"]`)) || body; wrap(sec, h); } list(); });
	// daftar sorotan (di atas materi)
	const box = createDiv("mp-hll"), top = body.querySelector(".mp-ml-map"); if (top) top.after(box); else body.prepend(box); const ac = new AbortController();
	const list = () => {
		box.empty(); if (!L.length) { box.addClass("is-empty"); return; } box.removeClass("is-empty");
		const det = box.createEl("details"); det.createEl("summary", { text: `Sorotan & catatan saya (${L.length})` });
		for (const h of [...L].sort((a, b) => b.t - a.t)) { const r = det.createDiv("r"), dot = r.createSpan("d"); dot.style.background = HL_C.find((x) => x[0] === h.c)?.[2] ?? "#facc15";
			const found = !!body.querySelector(`mark[data-hid="${h.id}"]`), t = r.createDiv("t"); t.createDiv({ cls: "q", text: `\u201c${h.text.length > 140 ? h.text.slice(0, 138) + "…" : h.text}\u201d` }); if (h.note) t.createDiv({ cls: "n", text: h.note }); if (!found) t.createDiv({ cls: "w", text: "Tidak ditemukan di teks terbaru (materi mungkin diperbarui) — sorotan tetap disimpan." });
			const go = r.createEl("button", { cls: "b", text: "Lihat", attr: { type: "button" } }); go.disabled = !found; go.onclick = () => body.querySelector(`mark[data-hid="${h.id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
			const del = r.createEl("button", { cls: "b", text: "Hapus", attr: { type: "button" } }); del.onclick = () => quiet(() => { const i = L.indexOf(h); if (i >= 0) L.splice(i, 1); body.querySelectorAll(`mark[data-hid="${h.id}"]`).forEach((m) => m.replaceWith(...Array.from(m.childNodes))); body.normalize(); hub.plugin.requestSave(); list(); }); }
		const md = det.createEl("button", { cls: "b", text: "Salin semua sebagai Markdown", attr: { type: "button" } }); md.onclick = () => { void navigator.clipboard?.writeText(`## Sorotan — ${d.name}\n\n` + L.map((h) => `- ==${h.text}==${h.note ? `\n  - ${h.note}` : ""}`).join("\n")); new Notice("Sorotan disalin"); };
	};
	// bilah alat seleksi
	let bar: HTMLElement | null = null; const kill = () => { bar?.remove(); bar = null; };
	const show = () => {
		const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) { kill(); return; } const rg = sel.getRangeAt(0), txt = norm(sel.toString());
		if (!txt || txt.length < 3 || txt.length > 600 || !body.contains(rg.commonAncestorContainer)) { kill(); return; }
		const rect = rg.getBoundingClientRect(); kill(); bar = document.body.createDiv({ cls: "mp-selbar", attr: { role: "toolbar", "aria-label": "Alat sorotan" } });
		const chEl = (rg.commonAncestorContainer.nodeType === 1 ? (rg.commonAncestorContainer as HTMLElement) : rg.commonAncestorContainer.parentElement)?.closest<HTMLElement>("[data-ch]");
		const node = rg.startContainer, full = node.nodeValue ?? "", pre = norm(full.slice(Math.max(0, rg.startOffset - 24), rg.startOffset)), suf = norm((rg.endContainer.nodeValue ?? "").slice(rg.endOffset, rg.endOffset + 24));
		const single = rg.startContainer === rg.endContainer && rg.startContainer.nodeType === 3;
		const add = (c: string, note = "") => { const raw = rg.toString(); const h: Hl = { id: Math.random().toString(36).slice(2, 10), ch: chEl?.dataset.ch ?? "", text: single ? raw : txt, pre, suf, c, note, t: Date.now() }; L.push(h); hub.plugin.requestSave(); sel.removeAllRanges(); kill(); quiet(() => { if (!wrap(chEl ?? body, h)) new Notice("Sorotan disimpan di daftar (teks melintasi beberapa bagian)."); list(); }); };
		for (const [c, l, col] of HL_C) { const b = bar.createEl("button", { cls: "c", attr: { type: "button", title: l, "aria-label": `Sorot: ${l}` } }); b.style.background = col; b.onmousedown = (e) => e.preventDefault(); b.onclick = () => add(c); }
		const B = (t: string, f: () => void) => { const b = bar!.createEl("button", { cls: "t", text: t, attr: { type: "button" } }); b.onmousedown = (e) => e.preventDefault(); b.onclick = f; };
		B("Beri catatan", () => { const keep = rg.cloneRange(); void dsPrompt(hub.contentEl, { title: "Catatan untuk teks ini", label: `“${txt.length > 120 ? txt.slice(0, 118) + "…" : txt}”`, area: true, ph: "Tulis catatan Anda…" }).then((n) => { if (n === null) return; const g = window.getSelection(); g?.removeAllRanges(); g?.addRange(keep); add("y", n.trim()); }); });
		B("Simpan ke catatan", () => { const N = med(hub.plugin).notes, k = `dz:${d.id}`; N[k] = `${N[k] ? N[k].trimEnd() + "\n" : ""}- ${txt}`; hub.plugin.requestSave(); kill(); sel.removeAllRanges(); new Notice("Ditambahkan ke catatan penyakit ini"); });
		B("Salin", () => { void navigator.clipboard?.writeText(sel.toString()); kill(); new Notice("Teks disalin"); });
		B("Markdown", () => { void navigator.clipboard?.writeText(`> ${txt}\n> — ${d.name}`); kill(); new Notice("Disalin sebagai Markdown"); });
		const ar = artiDari(txt); if (ar) B("Arti", () => { kill(); kartuArti(hub, ar, rect); });
		B("Cari", () => { kill(); hub.palette(txt); });
		if ("speechSynthesis" in window) B("Dengar", () => { kill(); try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = "id-ID"; window.speechSynthesis.speak(u); } catch { new Notice("Pembaca suara tidak tersedia di perangkat ini"); } });
		const bw = bar.offsetWidth, bh = bar.offsetHeight; bar.style.left = `${Math.max(8, Math.min(window.innerWidth - bw - 8, rect.left + rect.width / 2 - bw / 2))}px`; bar.style.top = `${rect.top - bh - 10 > 8 ? rect.top - bh - 10 : Math.min(window.innerHeight - bh - 8, rect.bottom + 10)}px`;
	};
	let tm = 0; const later = () => { window.clearTimeout(tm); tm = window.setTimeout(show, 30); };
	body.addEventListener("mouseup", later); body.addEventListener("touchend", () => window.setTimeout(show, 350)); body.addEventListener("keyup", (e) => { if (e.shiftKey) later(); });
	hub.mainEl?.addEventListener("scroll", () => kill(), { passive: true, signal: ac.signal }); saatLepas(body, () => { mo?.disconnect(); kill(); ac.abort(); });
	let rt = 0; mo = new MutationObserver(() => { if (!body.isConnected) { mo?.disconnect(); kill(); ac.abort(); return; } window.clearTimeout(rt); rt = window.setTimeout(restore, 150); }); mo.observe(body, { childList: true, subtree: true });
	window.setTimeout(restore, 200);
}
