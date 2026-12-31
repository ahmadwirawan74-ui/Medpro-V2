/**
 * Alat baca untuk buku materi 5.13 (Penyakit & Pemeriksaan fisik): tombol kecil di kepala bab (salin, tandai, lipat),
 * pelacak bab yang sedang dibaca, dan "Daftar isi" untuk lompat antar bab tanpa menggulir ke atas.
 */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { dsDrawer, dsIconBtn } from "./ds";
import { setIcon } from "obsidian";
import { saatLepas } from "./lepas";

/** Isi bab sebagai teks biasa (untuk disalin ke catatan). */
function teksBab(b: HTMLElement): string {
	return Array.from(b.querySelectorAll<HTMLElement>("p, li, tr, h3, h4, .mp-ml-deft, .mp-ml-cst, .mp-ml-stt, .mp-ml-pearl, .mp-ml-cases, .mp-ml-casea")).filter((e) => !e.querySelector("p, li, tr")).map((e) => (/^H\d$/.test(e.tagName) ? "\n" + e.textContent : e.tagName === "TR" ? "- " + Array.from(e.children).map((x) => x.textContent).join(": ") : "- " + (e.textContent ?? "").trim())).filter((x) => x.trim() !== "-").join("\n").trim();
}
export function alatBab(hub: HubView, h: HTMLElement, sec: HTMLElement, b: HTMLElement, o: { judul: string; bab: string; lipat: boolean; tanda: () => boolean; setTanda: (on: boolean) => void }) {
	const a = h.createDiv("mp-ml-cha");
	dsIconBtn(a, "copy", `Salin bab ${o.bab}`, () => { void navigator.clipboard?.writeText(`${o.judul}\n${teksBab(b)}\n\n(MedPro)`); new Notice(`Bab “${o.bab}” disalin`); }, { size: "sm" });
	const mk = dsIconBtn(a, "bookmark", "Tandai bab ini", () => { const on = !o.tanda(); o.setTanda(on); paint(); }, { size: "sm", cls: "is-mk" }), paint = () => { const on = o.tanda(); mk.toggleClass("is-on", on); mk.setAttr("aria-pressed", String(on)); }; paint();
	if (o.lipat) { const f = dsIconBtn(a, "chevron-down", "Ciutkan / buka bab", () => { const v = !sec.hasClass("is-fold"); sec.toggleClass("is-fold", v); f.setAttr("aria-expanded", String(!v)); }, { size: "sm", cls: "is-fd" }); f.setAttr("aria-expanded", "true"); }
}
/** Beri tahu bab mana yang sedang di layar (untuk menyorot daftar isi). */
export function babBerjalan(area: HTMLElement, els: () => HTMLElement[], on: (i: number) => void) {
	let raf = 0, last = -1; window.setTimeout(() => {
		const m = area.closest<HTMLElement>(".mp-main"); if (!m) return;
		const spy = () => { raf = 0; if (!area.isConnected) { m.removeEventListener("scroll", ev); return; } const E = els(); if (!E.length) return; const y = m.getBoundingClientRect().top + 236; let k = -1; for (let i = 0; i < E.length; i++) if (E[i].getBoundingClientRect().top <= y) k = i; if (k !== last) { last = k; on(k); } };
		const ev = () => { if (!raf) raf = window.requestAnimationFrame(spy); }; m.addEventListener("scroll", ev, { passive: true }); saatLepas(area, () => m.removeEventListener("scroll", ev));
	}, 60);
}
/** Daftar isi buku materi: dibuka lewat tombol bulat "Lompat ke bagian" 5.13 (tidak menambah tombol melayang baru).
 *  Tombol itu diberi angka posisi bab (mis. 3/14); daftarnya menandai bab yang sudah dipahami dan yang diberi penanda. */
export interface Berdaftar extends HTMLElement { mpDaftar?: () => void }
export function daftarIsi(hub: HubView, wrap: HTMLElement, bab: () => { t: string; ic: string; done: boolean; mark: boolean }[], go: (i: number) => void): { paint: (i: number) => void } {
	let cur = -1; wrap.addClass("mp-ml-berdaftar");
	(wrap as Berdaftar).mpDaftar = () => dsDrawer(hub.contentEl, "Daftar isi", (h, close) => { const L = h.createDiv("mp-ml-dis"); bab().forEach((c, i) => { const r = L.createEl("button", { cls: "mp-ml-di" + (i === cur ? " is-on" : "") + (c.done ? " is-done" : ""), attr: { type: "button", ...(i === cur ? { "aria-current": "true" } : {}) } }); r.createSpan({ cls: "no", text: String(i + 1) }); r.createSpan({ cls: "ic", text: c.ic }); r.createSpan({ cls: "t", text: c.t }); if (c.mark) setIcon(r.createSpan("mk"), "bookmark"); if (c.done) setIcon(r.createSpan("ok"), "check"); r.onclick = () => { close(); go(i); }; }); });
	return { paint: (i) => { cur = i; const b = hub.contentEl.querySelector<HTMLElement>(":scope > .mp-v3-jumpb"); if (!b) return; if (i >= 0 && wrap.isConnected) b.dataset.n = `${i + 1}/${bab().length}`; else delete b.dataset.n; } };
}
/** Tandai bahwa satu bab sedang dituju, supaya gulir ke judul bagiannya tidak berebut. */
export function tujuBab(w: HTMLElement) { w.dataset.tuju = "1"; window.setTimeout(() => { delete w.dataset.tuju; }, 2500); }
/** Gulir tepat ke satu bab yang dituju dari luar halaman. Diulang sebentar karena isi di atasnya bisa berubah tinggi saat digambar; berhenti begitu pengguna menggulir sendiri. */
export function tepatKe(e: HTMLElement) {
	const m = e.closest<HTMLElement>(".mp-main"); if (!m) { e.scrollIntoView({ block: "start" }); return; }
	const J = ["wheel", "touchstart", "pointerdown", "keydown"] as const; let n = 0, usai = false; const henti = () => { usai = true; for (const j of J) m.removeEventListener(j, henti); }; for (const j of J) m.addEventListener(j, henti, { passive: true });
	const langkah = () => { if (usai) return; if (!e.isConnected || n++ > 9) { henti(); return; } const d = e.getBoundingClientRect().top - m.getBoundingClientRect().top - (parseFloat(getComputedStyle(e).scrollMarginTop) || 0); if (Math.abs(d) > 2) m.scrollTo({ top: Math.max(0, m.scrollTop + d), behavior: "instant" as ScrollBehavior }); window.setTimeout(langkah, n < 6 ? 90 : 190); }; langkah();
}
