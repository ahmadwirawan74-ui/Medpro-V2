/**
 * MedPro 5.12 — lapisan layar penuh untuk kartu, kuis & editor image occlusion (gaya Arena).
 */
import type { HubView } from "../hub-view";
import { fcFlush } from "../fc/store";

export const RN_C = "#7c3aed";
export interface Ov { ov: HTMLElement; body: HTMLElement; score: HTMLElement; bar: HTMLElement; close: () => void; key: (f: ((e: KeyboardEvent) => void) | null) => void }
export function overlay(hub: HubView, title: string, sub: string, ic: string, opt: { sticky?: boolean; onClose?: () => void } = {}): Ov {
	const root = (hub.mainEl?.closest(".mp") as HTMLElement | null) ?? hub.containerEl;
	root.querySelector(".mp-ar-ov")?.remove();
	const ov = root.createDiv("mp-ar-ov mp-rn-ov");
	const box = ov.createDiv("mp-ar-box"); box.style.setProperty("--c", RN_C);
	const h = box.createDiv("mp-ar-head");
	h.createSpan({ cls: "mp-ar-hic", text: ic });
	const ht = h.createDiv("mp-grow"); ht.createDiv({ cls: "mp-ar-ht", text: title }); ht.createDiv({ cls: "mp-ar-hs", text: sub });
	const score = h.createDiv("mp-ar-score");
	const x = h.createEl("button", { cls: "mp-ar-x", text: "✕", attr: { "aria-label": "Tutup" } });
	const bar = box.createDiv("mp-ar-bar"); bar.createDiv();
	const body = box.createDiv("mp-ar-body mp-rn-body");
	let k: ((e: KeyboardEvent) => void) | null = null;
	const kd = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); return; } k?.(e); };
	const close = () => { document.removeEventListener("keydown", kd, true); ov.addClass("is-out"); window.setTimeout(() => ov.remove(), 220); void fcFlush(); opt.onClose?.(); };
	document.addEventListener("keydown", kd, true);
	x.onclick = close; ov.onclick = (e) => { if (e.target === ov && !opt.sticky) close(); };
	return { ov, body, score, bar, close, key: (f) => (k = f) };
}
export const setBar = (o: Ov, f: number) => { (o.bar.firstElementChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; };
