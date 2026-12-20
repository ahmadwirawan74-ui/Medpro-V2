/**
 * MedPro 3.6 — Halaman gabungan bertab: beberapa fitur yang saling berhubungan tampil dalam satu halaman
 * (mis. Dosis + Puyer + Racik salep + Darurat anak + Jangan digerus) dengan satu kepala & satu deret tab kartu.
 * Halaman lama tetap bisa dibuka (dialihkan ke tab yang sesuai), jadi tautan & favorit lama tidak rusak.
 */
import type { HubView } from "./hub-view";
import { kitIcon, store, tabKeys } from "./kit";
import { modColor, modIcon, pageIdOf } from "./shell/modul";

export interface HubTab { id: string; label: string; icon: string; emoji: string; desc: string; render: (hub: HubView, el: HTMLElement) => void; badge?: string }
interface THS { cur: Record<string, string> }
const ths = (hub: HubView) => store<THS>(hub, "tabhub", () => ({ cur: {} }));
export function setHubTab(hub: HubView, key: string, id: string) { ths(hub).cur[key] = id; }
export function hubTab(hub: HubView, key: string, def: string) { return ths(hub).cur[key] ?? def; }

export function tabHub(hub: HubView, el: HTMLElement, o: { key: string; title: string; sub: string; icon: string; color: string; tabs: HubTab[]; patient?: (bar: HTMLElement) => void }) {
	const s = ths(hub);
	const cur = o.tabs.find((t) => t.id === s.cur[o.key]) ?? o.tabs[0];
	el.addClass("mp-th");
	const pid = pageIdOf(el); const c = pid ? modColor(pid) : o.color;
	el.style.setProperty("--th", c); el.style.setProperty("--c", c);
	const head = el.createDiv("mp-k-head mp-th-head");
	kitIcon(head.createDiv("mp-k-head-ic"), pid ? modIcon(pid) : o.icon, 23);
	const tt = head.createDiv("mp-k-head-t");
	tt.createEl("h1", { cls: "mp-k-head-title", text: o.title });
	tt.createDiv({ cls: "mp-k-head-sub", text: o.sub });
	if (o.patient) o.patient(head.createDiv("mp-k-head-act mp-th-pt"));
	const strip = el.createDiv({ cls: "mp-k-tabs mp-th-tabs", attr: { role: "tablist", "aria-label": o.title } });
	for (const t of o.tabs) {
		const b = strip.createEl("button", { cls: "mp-k-tab mp-th-tab" + (t === cur ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(t === cur), tabindex: t === cur ? "0" : "-1", title: t.desc } });
		kitIcon(b.createSpan("mp-k-tab-ic"), t.icon, 16);
		b.createSpan({ cls: "mp-th-tab-l", text: t.label });
		if (t.badge) b.createSpan({ cls: "mp-k-tab-n", text: t.badge });
		b.onclick = () => { if (t === cur) return; s.cur[o.key] = t.id; hub.plugin.requestSave(); hub.scrollTopNext = true; hub.renderPage(); };
	}
	tabKeys(strip);
	const edge = () => { const sc = strip.scrollWidth > strip.clientWidth + 2; strip.toggleClass("is-scroll", sc); strip.toggleClass("at-start", strip.scrollLeft < 6); strip.toggleClass("at-end", strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 6); };
	strip.addEventListener("scroll", edge, { passive: true });
	window.requestAnimationFrame(edge);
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
