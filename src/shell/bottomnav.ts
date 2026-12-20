/**
 * MedPro 8 — navigasi bawah HP (maks. 5, bisa dikustom), lembar Aksi cepat, dan lembar Menu lengkap.
 * Semua target sentuh ≥ 44 px dan berada di jangkauan ibu jari.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { isHidden } from "../nav-profile";
import { dsDrawer } from "../ui/ds";
import { medIcon } from "../ui/icons";
import { actsFor } from "./actions";
import { homeMode, setHomeMode } from "./mode";
import { catsFor, modColor, modIcon, modName, NAV_TOP } from "./modul";
import { ui, type BnavId } from "./prefs";
import { catTile, matchPages, navItem, pageTile } from "./sidebar";
import { tile } from "../ui/tiles";

export const BNAV_FIX: Record<"@cari" | "@aksi" | "@menu", [string, string]> = { "@cari": ["Cari", "search"], "@aksi": ["Aksi", "plus"], "@menu": ["Menu", "layout-grid"] };
export const bnavName = (id: BnavId) => (id.startsWith("@") ? BNAV_FIX[id as "@cari"][0] : modName(id as Page));
export function drawBottomNav(hub: HubView, el: HTMLElement) {
	el.empty(); const L = ui(hub.plugin).bottom.filter((x) => x.startsWith("@") || PAGES[x as Page]).slice(0, 5);
	for (const id of L) {
		const fix = id.startsWith("@") ? BNAV_FIX[id as "@cari"] : null, on = !fix && hub.page === id;
		const b = el.createEl("button", { cls: "mpu-bn" + (on ? " is-on" : "") + (id === "@aksi" ? " is-act" : ""), attr: { type: "button", "aria-label": bnavName(id), ...(on ? { "aria-current": "page" } : {}) } });
		const ic = b.createSpan("mpu-bn-ic"); if (fix) setIcon(ic, fix[1]); else { b.style.setProperty("--mp-mod", modColor(id as Page)); if (!hub.contentEl.hasClass("mp-b") || !tile(ic, pageTile(id as Page), 30)) medIcon(ic, modIcon(id as Page), 22); }
		b.createSpan({ cls: "mpu-bn-l", text: shorten(bnavName(id)) });
		const n = fix ? "" : hub.badge(id as Page); if (n) b.createSpan({ cls: "mpu-bn-n", text: n });
		b.onclick = () => { if (id === "@cari") hub.palette(); else if (id === "@aksi") openActions(hub); else if (id === "@menu") openMenu(hub); else hub.navigate(id as Page); };
	}
}
const shorten = (s: string) => (s.length > 11 ? s.split(" ")[0] : s);
export function openActions(hub: HubView) {
	dsDrawer(hub.contentEl, "Aksi cepat", (b, close) => {
		const g = b.createDiv("mpu-acts");
		for (const a of actsFor(hub, 10)) { const x = g.createEl("button", { cls: "mpu-act", attr: { type: "button" } }); if (a.c) x.style.setProperty("--mp-mod", a.c); medIcon(x, a.ic, 24); const t = x.createSpan("mpu-act-t"); t.createSpan({ text: a.t }); t.createSpan({ cls: "mpu-act-s", text: a.s }); x.onclick = () => { close(); a.go(); }; }
	});
}
/** Lembar menu: cari, mode kerja, favorit, lalu kategori yang bisa dibuka. */
export function openMenu(hub: HubView) {
	dsDrawer(hub.contentEl, "Menu", (b, close) => {
		b.addClass("mpu-menu"); const B = hub.contentEl.hasClass("mp-b");
		const s = b.createDiv("mpu-search"); setIcon(s.createSpan("mpu-search-ic"), "search"); const i = s.createEl("input", { type: "search", attr: { placeholder: "Cari menu, mis. antidot, KB, IMT", "aria-label": "Cari menu", "data-nosave": "1", "data-no-frasa": "" } });
		const md = b.createDiv({ cls: "mpu-nav-mode", attr: { role: "radiogroup", "aria-label": "Mode kerja" } });
		for (const [id, l, ic] of [["learn", "Belajar", "toga"], ["clinic", "Klinis", "stetoskop"]] as const) { const on = homeMode(hub) === id; const x = md.createEl("button", { cls: on ? "is-on" : "", attr: { type: "button", role: "radio", "aria-checked": String(on) } }); medIcon(x, ic, 18); x.createSpan({ text: l }); x.onclick = () => { if (!on) { setHomeMode(hub, id); close(); openMenu(hub); } }; }
		const body = b.createDiv("mpu-menu-b");
		const draw = () => {
			body.empty(); const q = i.value.trim(); md.toggleClass("is-hidden", !!q);
			if (q) { const H = matchPages(hub, q).slice(0, 30); for (const p of H) navItem(hub, body, p, close, { sub: true }); const all = body.createEl("button", { cls: "mpu-nav-i is-find", attr: { type: "button" } }); setIcon(all.createSpan("mpu-mi"), "search"); all.createSpan({ cls: "mpu-nav-l", text: `Cari “${q}” di semua materi` }); all.onclick = () => { close(); hub.palette(q); }; return; }
			const grid = (title: string, ps: Page[]) => { if (!ps.length) return; body.createDiv({ cls: "mpu-nav-s", text: title }); const g = body.createDiv("mpu-menu-g"); for (const p of ps) { const x = g.createEl("button", { cls: "mpu-menu-i" + (hub.page === p ? " is-on" : ""), attr: { type: "button" } }); x.style.setProperty("--mp-mod", modColor(p)); if (!B || !tile(x, pageTile(p), 46)) medIcon(x, modIcon(p), 24); x.createSpan({ text: modName(p) }); x.onclick = () => { close(); hub.navigate(p); }; } };
			grid("Utama", NAV_TOP); grid("Favorit", hub.navData.favPages);
			for (const c of catsFor(homeMode(hub))) {
				const ps = c.subs.flatMap((x) => x[1]).filter((p) => PAGES[p] && !isHidden(hub, p)); if (!ps.length) continue;
				const d = body.createEl("details", { cls: "mpu-menu-c" }); d.style.setProperty("--mp-mod", modColor(ps[0])); if (ps.includes(hub.page)) d.open = true;
				const sm = d.createEl("summary"); if (!B || !tile(sm, catTile(c.id), 34)) medIcon(sm, c.icon, 22); sm.createSpan({ cls: "mpu-nav-l", text: c.t }); sm.createSpan({ cls: "mpu-nav-k", text: String(ps.length) }); setIcon(sm.createSpan("mpu-nav-v"), "chevron-right");
				const g = d.createDiv("mpu-menu-l"); for (const p of ps) { const it = navItem(hub, g, p, close); it.toggleClass("is-on", hub.page === p); }
			}
		};
		i.oninput = draw; draw();
	});
}
