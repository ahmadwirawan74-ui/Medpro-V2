/**
 * MedPro 8 — tampilan buku per bab (dipakai materi penyakit & pemeriksaan fisik).
 * Semua bab berurutan (paged = false) atau satu bab per layar (paged = true); tanda paham, penanda, salin, ciutkan,
 * uji cepat per bab, dan pelacakan bab yang sedang dibaca untuk daftar isi di panel konteks.
 */
import { colorChapter } from "./studio513";
import { Notice, setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { save } from "../kit";
import { play } from "../sound";
import { btn, ib } from "./kit8";

export interface BookCh { id: string; ic: string; t: string; size: number; draw: (el: HTMLElement) => void }
export interface BookStore { done: Record<string, string[]>; mk?: Record<string, string[]>; at?: Record<string, number> }
export interface BookCtl { chs: { id: string; t: string; ic: string }[]; cur: () => number; go: (i: number) => void; isDone: (id: string) => boolean; isMark: (id: string) => boolean; mins: number; foldAll: () => void }
export interface BookOpt<C extends BookCh> { id: string; title: string; color: string; paged: boolean; jump?: string; onState: () => void; onAllDone?: () => void; finish?: { text: string; label: string; icon: string; on: () => void }; quiz?: (host: HTMLElement, c: C, onRight: () => void) => void; after?: (b: HTMLElement, c: C) => void }

export function bookView<C extends BookCh>(hub: HubView, body: HTMLElement, chs: C[], s: BookStore, d: BookOpt<C>): BookCtl {
	s.mk ??= {}; s.at ??= {}; const done = new Set((s.done[d.id] ?? []).filter((id) => chs.some((c) => c.id === id))), marks = new Set(s.mk[d.id] ?? []);
	const mins = Math.max(3, Math.round(chs.reduce((a, c) => a + c.size, 0) / 1000)), area = body.createDiv("mpz-book"); area.style.setProperty("--c", d.color);
	const els: HTMLElement[] = []; let cur = Math.max(0, Math.min(chs.length - 1, d.paged ? s.at[d.id] ?? 0 : 0));
	const mark = (c: C, on: boolean) => { const n0 = done.size; if (on) done.add(c.id); else done.delete(c.id); s.done[d.id] = [...done]; save(hub); d.onState(); if (on && done.size === chs.length && n0 < chs.length) { play("victory"); d.onAllDone?.(); finish(); } };
	const copyCh = (c: C, sec: HTMLElement) => { const b = sec.querySelector<HTMLElement>(".mpz-ch-b"); if (!b) return; const L = Array.from(b.querySelectorAll<HTMLElement>("p, li, tr, h3, .mp-ml-deft, .mp-ml-cst, .mp-ml-stt, .mp-ml-pearl, .mp-ml-cases, .mp-ml-casea")).filter((e) => !e.querySelector("p, li")).map((e) => (e.tagName === "H3" ? "\n" + e.textContent : e.tagName === "TR" ? Array.from(e.children).map((x) => x.textContent).join(": ") : "- " + e.textContent)); void navigator.clipboard?.writeText(`${d.title} — ${c.t}\n${L.join("\n").trim()}\n\n(MedPro)`); new Notice(`Bab “${c.t}” disalin`); };
	const render = (host: HTMLElement, c: C, i: number) => {
		const sec = host.createEl("section", { cls: "mpz-ch" + (done.has(c.id) ? " is-done" : ""), attr: { "data-ch": c.id, "data-ab": "", "aria-labelledby": `mpz-${c.id}` } }), h = sec.createDiv("mpz-ch-h"); h.createSpan({ cls: "n", text: String(i + 1) }); const ti = h.createEl("h2", { text: c.t, attr: { id: `mpz-${c.id}` } });
		const a = h.createDiv("a"), ok = a.createSpan({ cls: "ok", attr: { title: "Sudah dipahami" } }); setIcon(ok, "circle-check"); ib(a, "copy", `Salin bab ${c.t}`, () => copyCh(c, sec), { cls: "is-sm" });
		const mk = ib(a, "bookmark", "Tandai bab ini", () => { if (marks.has(c.id)) marks.delete(c.id); else marks.add(c.id); if (marks.size) s.mk![d.id] = [...marks]; else delete s.mk![d.id]; save(hub); mk.setAttr("aria-pressed", String(marks.has(c.id))); d.onState(); }, { cls: "is-sm is-mk", on: marks.has(c.id) });
		if (!d.paged) { const f = ib(a, "chevron-down", "Ciutkan / buka bab", () => fold(!sec.hasClass("is-fold")), { cls: "is-sm is-fd" }); const fold = (v: boolean) => { sec.toggleClass("is-fold", v); f.setAttr("aria-expanded", String(!v)); }; ti.onclick = () => fold(!sec.hasClass("is-fold")); }
		if (host.closest(".mp-b")) colorChapter(sec); const b = sec.createDiv("mpz-ch-b"); try { c.draw(b); } catch (e) { console.error(e); b.createDiv({ cls: "mpu-hint", text: "Bab ini gagal ditampilkan." }); } try { d.after?.(b, c); } catch (e) { console.error(e); }
		const f = sec.createDiv("mpz-ch-f"), qh = sec.createDiv(); if (d.quiz) { const q = btn(f, "Uji bab ini", "kuis", () => { q.remove(); d.quiz!(qh, c, () => { if (!done.has(c.id)) set(true); }); }, "", { sm: true }); }
		const pk = btn(f, "", "check", () => { const on = !done.has(c.id); set(on); if (on && d.paged && i < chs.length - 1) window.setTimeout(() => go(i + 1), 260); }, "", { sm: true, cls: "is-pk" }); const pt = pk.createSpan(); const set = (on: boolean) => { mark(c, on); paint(); }; const paint = () => { const on = done.has(c.id); sec.toggleClass("is-done", on); pk.setAttr("aria-pressed", String(on)); pt.setText(on ? "Sudah paham" : "Tandai paham"); }; paint(); return sec;
	};
	const finish = () => { const F = d.finish; if (!F) return; const c = area.createDiv("mpz-fin"); c.createDiv({ cls: "t", text: "Semua bab sudah dipahami" }); c.createDiv({ cls: "mpu-hint", text: F.text }); const r = c.createDiv("mpu-actrow"); btn(r, F.label, F.icon, F.on, "mod", { sm: true }); btn(r, "Tutup", "", () => c.remove(), "ghost", { sm: true }); c.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
	const sc = () => body.closest<HTMLElement>(".mp-main"), off = () => (body.closest(".mpu-sp-m")?.querySelector<HTMLElement>(".mpz-bar")?.offsetHeight ?? 44) + 10;
	const draw = () => { area.empty(); els.length = 0; if (!d.paged) { chs.forEach((c, i) => els.push(render(area, c, i))); return; } render(area, chs[cur], cur); const n = area.createDiv("mpz-pn"); for (const [j, l, k] of [[cur - 1, "Bab sebelumnya", "is-prev"], [cur + 1, "Bab berikutnya", "is-next"]] as const) { const c = chs[j]; if (!c) { n.createDiv(); continue; } const b = n.createEl("button", { cls: k, attr: { type: "button" } }); b.createSpan({ cls: "l", text: l }); b.createSpan({ cls: "t", text: c.t }); b.onclick = () => go(j); } };
	const go = (i: number) => { if (i < 0 || i >= chs.length) return; cur = i; s.at![d.id] = i; save(hub); const m = sc(); if (d.paged) { draw(); d.onState(); if (m) { const y = m.scrollTop + body.getBoundingClientRect().top - m.getBoundingClientRect().top - off(); if (m.scrollTop > y) m.scrollTo({ top: Math.max(0, y), behavior: "instant" as ScrollBehavior }); } return; } const e = els[i]; e.removeClass("is-fold"); if (m) m.scrollTo({ top: Math.max(0, m.scrollTop + e.getBoundingClientRect().top - m.getBoundingClientRect().top - off()), behavior: document.body.hasClass("mp-ui") && hub.contentEl.hasClass("mp-no-motion") ? ("instant" as ScrollBehavior) : "smooth" }); e.addClass("is-flash"); window.setTimeout(() => e.removeClass("is-flash"), 900); d.onState(); };
	if (d.jump) { const j = chs.findIndex((c) => c.id === d.jump); if (j >= 0) { cur = j; window.setTimeout(() => go(j), 140); } } draw();
	if (!d.paged) { const m = sc(); let raf = 0; const spy = () => { raf = 0; if (!area.isConnected || !m) { m?.removeEventListener("scroll", on); return; } const y = m.getBoundingClientRect().top + off() + 24; let k = 0; for (let i = 0; i < els.length; i++) if (els[i].getBoundingClientRect().top <= y) k = i; if (k !== cur) { cur = k; d.onState(); } }; const on = () => { if (!raf) raf = requestAnimationFrame(spy); }; m?.addEventListener("scroll", on, { passive: true }); }
	return { chs, cur: () => cur, go, isDone: (id) => done.has(id), isMark: (id) => marks.has(id), mins, foldAll: () => { const any = els.some((e) => !e.hasClass("is-fold")); els.forEach((e) => { e.toggleClass("is-fold", any); e.querySelector(".is-fd")?.setAttribute("aria-expanded", String(!any)); }); } };
}
/** Daftar isi buku (panel konteks). */
export function bookToc(h: HTMLElement, C: BookCtl) { h.empty(); const i = C.cur(); C.chs.forEach((c, j) => { const b = h.createEl("button", { cls: "mpz-toc" + (j === i ? " is-on" : "") + (C.isDone(c.id) ? " is-done" : ""), attr: { type: "button", ...(j === i ? { "aria-current": "true" } : {}) } }); b.createSpan({ cls: "n", text: String(j + 1) }); b.createSpan({ cls: "t", text: c.t }); for (const [on, ic] of [[C.isMark(c.id), "bookmark"], [C.isDone(c.id), "check"]] as const) if (on) { const s = b.createSpan({ cls: "mpu-li", attr: { "aria-hidden": "true" } }); setIcon(s, ic); } b.onclick = () => C.go(j); }); }
