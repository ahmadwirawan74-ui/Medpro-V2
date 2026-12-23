/**
 * MedPro 3.6 — Halaman gabungan bertab: beberapa fitur yang saling berhubungan tampil dalam satu halaman
 * (mis. Dosis + Puyer + Racik salep + Darurat anak + Jangan digerus) dengan satu kepala & satu deret tab kartu.
 * Halaman lama tetap bisa dibuka (dialihkan ke tab yang sesuai), jadi tautan & favorit lama tidak rusak.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { store, tabKeys } from "./kit";
import { ikon } from "./ui/art2";

export interface HubTab { id: string; label: string; icon: string; emoji: string; desc: string; render: (hub: HubView, el: HTMLElement) => void; badge?: string }
interface THS { cur: Record<string, string> }
const ths = (hub: HubView) => store<THS>(hub, "tabhub", () => ({ cur: {} }));
export function setHubTab(hub: HubView, key: string, id: string) { ths(hub).cur[key] = id; }
export function hubTab(hub: HubView, key: string, def: string) { return ths(hub).cur[key] ?? def; }

/** Ikon bergambar kepala halaman gabungan (tanpa padanan → ikon garis 5.13). */
const KEPALA: Record<string, string> = { asesmen: "clipboard", bencana: "sirene", cairan37: "infus", dosis: "dosis", gizi: "gizi", inter: "interaksi", jadwal: "jamklinis", igd: "igd", intern: "toga", karier: "medali", poli: "stethoscope", resus: "jantungalat", rawat: "operan" };
export function tabHub(hub: HubView, el: HTMLElement, o: { key: string; title: string; sub: string; icon: string; color: string; tabs: HubTab[]; patient?: (bar: HTMLElement) => void }) {
	const s = ths(hub);
	const cur = o.tabs.find((t) => t.id === s.cur[o.key]) ?? o.tabs[0];
	el.addClass("mp-th");
	el.style.setProperty("--th", o.color);
	const head = el.createDiv("mp-th-head");
	const ic = head.createDiv("mp-th-ic"), gb = ikon(KEPALA[o.key] ?? ""); if (gb) { ic.addClass("is-art"); ic.appendChild(gb); } else setIcon(ic, o.icon);
	const tt = head.createDiv("mp-th-tt");
	tt.createDiv({ cls: "mp-th-title", text: o.title });
	tt.createDiv({ cls: "mp-th-sub", text: o.sub });
	if (o.patient) o.patient(head.createDiv("mp-th-pt"));
	const strip = el.createDiv("mp-th-tabs");
	strip.setAttr("role", "tablist");
	for (const t of o.tabs) {
		const b = strip.createEl("button", { cls: "mp-th-tab" + (t === cur ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(t === cur), tabindex: t === cur ? "0" : "-1", title: t.desc } });
		b.createSpan({ cls: "mp-th-tab-e", text: t.emoji });
		const tx = b.createSpan("mp-th-tab-t");
		tx.createSpan({ cls: "mp-th-tab-l", text: t.label });
		tx.createSpan({ cls: "mp-th-tab-d", text: t.desc });
		if (t.badge) b.createSpan({ cls: "mp-th-tab-b", text: t.badge });
		b.onclick = () => { if (t === cur) return; s.cur[o.key] = t.id; hub.plugin.requestSave(); hub.scrollTopNext = true; hub.renderPage(); };
	}
	const edge = () => { const sc = strip.scrollWidth > strip.clientWidth + 2; strip.toggleClass("is-scroll", sc); strip.toggleClass("at-start", strip.scrollLeft < 6); strip.toggleClass("at-end", strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 6); };
	strip.addEventListener("scroll", edge, { passive: true });
	tabKeys(strip);
	window.requestAnimationFrame(() => { const on = strip.querySelector<HTMLElement>(".is-on"); if (on && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: on.offsetLeft - 12 }); edge(); });
	const body = el.createDiv("mp-th-body mp-th-" + cur.id);
	// 4.1: geser kiri/kanan di badan halaman untuk pindah tab (layar sentuh)
	if (o.tabs.length > 1) {
		let x0 = 0, y0 = 0, ok = false;
		const blocked = (t: EventTarget | null) => { const e = t as HTMLElement | null; if (!e || !e.closest) return true; if (e.closest("input, textarea, select, canvas, svg, [contenteditable], .mp-k-seg, [class*='slider'], [class*='-range'], .mp-no-swipe")) return true; for (let p: HTMLElement | null = e; p && p !== body; p = p.parentElement) { if (p.scrollWidth > p.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowX)) return true; } return false; };
		body.addEventListener("touchstart", (e) => { const t = e.touches[0]; ok = e.touches.length === 1 && !blocked(e.target); x0 = t.clientX; y0 = t.clientY; }, { passive: true });
		body.addEventListener("touchend", (e) => {
			if (!ok) return; const t = e.changedTouches[0]; const dx = t.clientX - x0, dy = t.clientY - y0;
			if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) * 0.5) return;
			const i = o.tabs.indexOf(cur), j = i + (dx < 0 ? 1 : -1); if (j < 0 || j >= o.tabs.length) return;
			s.cur[o.key] = o.tabs[j].id; hub.plugin.requestSave(); hub.scrollTopNext = true; hub.renderPage();
		}, { passive: true });
	}
	cur.render(hub, body);
	// halaman yang ditanam tidak perlu kepala sendiri
	body.querySelector(":scope > .mp-k-head, :scope > .mp-md-hero, :scope > .mp-k > .mp-k-head")?.remove();
	return body;
}
