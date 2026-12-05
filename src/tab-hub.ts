/**
 * MedPro 3.6 — Halaman gabungan bertab: beberapa fitur yang saling berhubungan tampil dalam satu halaman
 * (mis. Dosis + Puyer + Racik salep + Darurat anak + Jangan digerus) dengan satu kepala & satu deret tab kartu.
 * Halaman lama tetap bisa dibuka (dialihkan ke tab yang sesuai), jadi tautan & favorit lama tidak rusak.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { store } from "./kit";

export interface HubTab { id: string; label: string; icon: string; emoji: string; desc: string; render: (hub: HubView, el: HTMLElement) => void; badge?: string }
interface THS { cur: Record<string, string> }
const ths = (hub: HubView) => store<THS>(hub, "tabhub", () => ({ cur: {} }));
export function setHubTab(hub: HubView, key: string, id: string) { ths(hub).cur[key] = id; }
export function hubTab(hub: HubView, key: string, def: string) { return ths(hub).cur[key] ?? def; }

export function tabHub(hub: HubView, el: HTMLElement, o: { key: string; title: string; sub: string; icon: string; color: string; tabs: HubTab[]; patient?: (bar: HTMLElement) => void }) {
	const s = ths(hub);
	const cur = o.tabs.find((t) => t.id === s.cur[o.key]) ?? o.tabs[0];
	el.addClass("mp-th");
	el.style.setProperty("--th", o.color);
	const head = el.createDiv("mp-th-head");
	const ic = head.createDiv("mp-th-ic"); setIcon(ic, o.icon);
	const tt = head.createDiv("mp-th-tt");
	tt.createDiv({ cls: "mp-th-title", text: o.title });
	tt.createDiv({ cls: "mp-th-sub", text: o.sub });
	if (o.patient) o.patient(head.createDiv("mp-th-pt"));
	const strip = el.createDiv("mp-th-tabs");
	strip.setAttr("role", "tablist");
	for (const t of o.tabs) {
		const b = strip.createEl("button", { cls: "mp-th-tab" + (t === cur ? " is-on" : ""), attr: { role: "tab", "aria-selected": String(t === cur) } });
		b.createSpan({ cls: "mp-th-tab-e", text: t.emoji });
		const tx = b.createSpan("mp-th-tab-t");
		tx.createSpan({ cls: "mp-th-tab-l", text: t.label });
		tx.createSpan({ cls: "mp-th-tab-d", text: t.desc });
		if (t.badge) b.createSpan({ cls: "mp-th-tab-b", text: t.badge });
		b.onclick = () => { if (t === cur) return; s.cur[o.key] = t.id; hub.plugin.requestSave(); hub.scrollTopNext = true; hub.renderPage(); };
	}
	window.requestAnimationFrame(() => { const on = strip.querySelector<HTMLElement>(".is-on"); if (on && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: on.offsetLeft - 12 }); });
	const body = el.createDiv("mp-th-body mp-th-" + cur.id);
	cur.render(hub, body);
	// halaman yang ditanam tidak perlu kepala sendiri
	body.querySelector(":scope > .mp-k-head, :scope > .mp-md-hero, :scope > .mp-k > .mp-k-head")?.remove();
	return body;
}
