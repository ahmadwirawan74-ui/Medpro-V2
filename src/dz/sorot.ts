/**
 * 7.7 · Sorotan & catatan pribadi pada materi penyakit.
 * Pilih teks → bilah alat: 5 warna kategori, catatan, salin, salin Markdown, cari istilah, dengar (bila perangkat mendukung suara).
 * Disimpan: id penyakit, id bab, teks terpilih + potongan sebelum/sesudah (jangkar tahan perubahan kecil), warna, catatan, tanggal.
 * Sorotan yang tidak lagi ditemukan di teks terbaru TIDAK dihapus; tetap tampil di daftar dengan tanda.
 */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { store } from "../kit";
import type { Disease } from "../med-dis";

export interface Hl { id: string; ch: string; text: string; pre: string; suf: string; c: string; note: string; t: number }
export const HL_C: [string, string, string][] = [["y", "Penting", "#facc15"], ["r", "Tanda bahaya", "#f87171"], ["g", "Tata laksana", "#4ade80"], ["b", "Diagnosis", "#60a5fa"], ["p", "Pelajari ulang", "#c084fc"]];
const HS = (hub: HubView) => store<{ by: Record<string, Hl[]> }>(hub, "dzHl", () => ({ by: {} }));
const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/** Bungkus kemunculan teks (dalam satu simpul teks) dengan <mark>. */
function wrap(root: HTMLElement, h: Hl): boolean {
	const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n: Node | null; const T = h.text;
	while ((n = w.nextNode())) {
		const v = n.nodeValue ?? ""; let i = v.indexOf(T); if (i < 0) continue;
		if (h.pre) { let j = i; while (j >= 0) { const before = norm(v.slice(Math.max(0, j - 24), j)); if (!before || h.pre.endsWith(before.slice(-12)) || before.endsWith(h.pre.slice(-12))) break; j = v.indexOf(T, j + 1); if (j < 0) break; } if (j >= 0) i = j; }
		if ((n.parentElement as HTMLElement | null)?.closest("mark.mp5-hl")) return true;
		const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + T.length); const m = createEl("mark", { cls: "mp5-hl is-" + h.c, attr: { "data-hid": h.id, title: h.note || HL_C.find((x) => x[0] === h.c)?.[1] || "" } }); try { r.surroundContents(m); } catch { return false; } return true;
	}
	return false;
}

export function highlights(hub: HubView, body: HTMLElement, d: Disease) {
	const S = HS(hub), L = (S.by[d.id] ??= []);
	let mo: MutationObserver | null = null; const quiet = (f: () => void) => { f(); mo?.takeRecords(); };
	const restore = () => quiet(() => { for (const h of L) { if (body.querySelector(`mark[data-hid="${h.id}"]`)) continue; const sec = (h.ch && body.querySelector<HTMLElement>(`[data-ch="${CSS.escape(h.ch)}"]`)) || body; wrap(sec, h); } list(); });
	// daftar sorotan (di atas materi)
	const box = createDiv("mp5-hll"), top = body.querySelector(".mpz-bk"); if (top) top.after(box); else body.prepend(box); const ac = new AbortController();
	const list = () => {
		box.empty(); if (!L.length) { box.addClass("is-empty"); return; } box.removeClass("is-empty");
		const det = box.createEl("details"); det.createEl("summary", { text: `Sorotan & catatan saya (${L.length})` });
		for (const h of [...L].sort((a, b) => b.t - a.t)) { const r = det.createDiv("r"), dot = r.createSpan("d"); dot.style.background = HL_C.find((x) => x[0] === h.c)?.[2] ?? "#facc15";
			const found = !!body.querySelector(`mark[data-hid="${h.id}"]`), t = r.createDiv("t"); t.createDiv({ cls: "q", text: `\u201c${h.text.length > 140 ? h.text.slice(0, 138) + "…" : h.text}\u201d` }); if (h.note) t.createDiv({ cls: "n", text: h.note }); if (!found) t.createDiv({ cls: "w", text: "Tidak ditemukan di teks terbaru (materi mungkin diperbarui) — sorotan tetap disimpan." });
			const go = r.createEl("button", { cls: "b", text: "Lihat", attr: { type: "button" } }); go.disabled = !found; go.onclick = () => body.querySelector(`mark[data-hid="${h.id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
			const del = r.createEl("button", { cls: "b", text: "Hapus", attr: { type: "button" } }); del.onclick = () => quiet(() => { const i = L.indexOf(h); if (i >= 0) L.splice(i, 1); const m = body.querySelector(`mark[data-hid="${h.id}"]`); if (m) m.replaceWith(...Array.from(m.childNodes)); hub.plugin.requestSave(); list(); }); }
		const md = det.createEl("button", { cls: "b", text: "Salin semua sebagai Markdown", attr: { type: "button" } }); md.onclick = () => { void navigator.clipboard?.writeText(`## Sorotan — ${d.name}\n\n` + L.map((h) => `- ==${h.text}==${h.note ? `\n  - ${h.note}` : ""}`).join("\n")); new Notice("Sorotan disalin"); };
	};
	// bilah alat seleksi
	let bar: HTMLElement | null = null; const kill = () => { bar?.remove(); bar = null; };
	const show = () => {
		const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) { kill(); return; } const rg = sel.getRangeAt(0), txt = norm(sel.toString());
		if (!txt || txt.length < 3 || txt.length > 600 || !body.contains(rg.commonAncestorContainer)) { kill(); return; }
		const rect = rg.getBoundingClientRect(); kill(); bar = document.body.createDiv({ cls: "mp5-selbar", attr: { role: "toolbar", "aria-label": "Alat sorotan" } });
		const chEl = (rg.commonAncestorContainer.nodeType === 1 ? (rg.commonAncestorContainer as HTMLElement) : rg.commonAncestorContainer.parentElement)?.closest<HTMLElement>("[data-ch]");
		const node = rg.startContainer, full = node.nodeValue ?? "", pre = norm(full.slice(Math.max(0, rg.startOffset - 24), rg.startOffset)), suf = norm((rg.endContainer.nodeValue ?? "").slice(rg.endOffset, rg.endOffset + 24));
		const single = rg.startContainer === rg.endContainer && rg.startContainer.nodeType === 3;
		const add = (c: string, note = "") => { const raw = sel.toString(); const h: Hl = { id: Math.random().toString(36).slice(2, 10), ch: chEl?.dataset.ch ?? "", text: single ? raw : txt, pre, suf, c, note, t: Date.now() }; L.push(h); hub.plugin.requestSave(); sel.removeAllRanges(); kill(); quiet(() => { if (!wrap(chEl ?? body, h)) new Notice("Sorotan disimpan di daftar (teks melintasi beberapa bagian)."); list(); }); };
		for (const [c, l, col] of HL_C) { const b = bar.createEl("button", { cls: "c", attr: { type: "button", title: l, "aria-label": `Sorot: ${l}` } }); b.style.background = col; b.onmousedown = (e) => e.preventDefault(); b.onclick = () => add(c); }
		const B = (t: string, f: () => void) => { const b = bar!.createEl("button", { cls: "t", text: t, attr: { type: "button" } }); b.onmousedown = (e) => e.preventDefault(); b.onclick = f; };
		B("Catatan", () => { const n = window.prompt("Catatan untuk teks ini:", ""); if (n !== null) add("y", n.trim()); });
		B("Salin", () => { void navigator.clipboard?.writeText(sel.toString()); kill(); new Notice("Teks disalin"); });
		B("Markdown", () => { void navigator.clipboard?.writeText(`> ${txt}\n> — ${d.name}`); kill(); new Notice("Disalin sebagai Markdown"); });
		B("Cari", () => { kill(); hub.palette(txt); });
		if ("speechSynthesis" in window) B("Dengar", () => { kill(); try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = "id-ID"; window.speechSynthesis.speak(u); } catch { new Notice("Pembaca suara tidak tersedia di perangkat ini"); } });
		const bw = bar.offsetWidth, bh = bar.offsetHeight; bar.style.left = `${Math.max(8, Math.min(window.innerWidth - bw - 8, rect.left + rect.width / 2 - bw / 2))}px`; bar.style.top = `${rect.top - bh - 10 > 8 ? rect.top - bh - 10 : Math.min(window.innerHeight - bh - 8, rect.bottom + 10)}px`;
	};
	let tm = 0; const later = () => { window.clearTimeout(tm); tm = window.setTimeout(show, 30); };
	body.addEventListener("mouseup", later); body.addEventListener("touchend", () => window.setTimeout(show, 350)); body.addEventListener("keyup", (e) => { if (e.shiftKey) later(); });
	hub.mainEl?.addEventListener("scroll", () => kill(), { passive: true, signal: ac.signal });
	let rt = 0; mo = new MutationObserver(() => { if (!body.isConnected) { mo?.disconnect(); kill(); ac.abort(); return; } window.clearTimeout(rt); rt = window.setTimeout(restore, 150); }); mo.observe(body, { childList: true, subtree: true });
	window.setTimeout(restore, 200);
}
