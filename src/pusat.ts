/**
 * MedPro 8 — Semua fitur: seluruh modul dalam satu halaman padat yang bisa dicari, memakai pohon menu yang sama dengan
 * sidebar (src/shell/modul.ts). Dipakai juga untuk "Terkait" di bawah halaman.
 */
import type { HubView, Page } from "./hub-view";
import { PAGES, PAGE_KEYS } from "./hub-view";
import { store } from "./kit";
import { catOfPage, MOD, modColor, modIcon, modName, NAV_ALIAS, NAV_TREE } from "./shell/modul";
import { empty, head, ib, icon, search } from "./ui/kit8";

const pv = (hub: HubView) => store<{ id: string; q: string }>(hub, "pusatv", () => ({ id: "", q: "" }));
export function openPusat(hub: HubView, id = "") { const s = pv(hub); s.id = id; s.q = ""; hub.scrollTopNext = true; if (hub.page === "mpusat") hub.renderPage(); else hub.navigate("mpusat"); }
export const pusatOf = (pg: Page) => catOfPage(pg);
/** Halaman sesaudara dalam subkategori yang sama, lalu kategori yang sama. */
export function siblingsOf(pg: Page): Page[] { const c = catOfPage(pg); if (!c) return []; const p = NAV_ALIAS[pg] ?? pg, own = c.subs.find((s) => s[1].includes(p))?.[1] ?? []; return [...new Set([...own, ...c.subs.flatMap((s) => s[1])])].filter((x) => x !== p && x !== pg); }

export function renderPusat(hub: HubView, el: HTMLElement) {
	const s = pv(hub), n = NAV_TREE.reduce((a, c) => a + c.subs.reduce((b, x) => b + x[1].length, 0), 0); head(el, { icon: "layout-grid", title: "Semua fitur", sub: `${n} modul dalam ${NAV_TREE.length} kelompok. Tekan bintang untuk menyematkan ke sidebar.` });
	search(el, "Cari modul, mis. dosis, NEWS2, rujukan, partograf", s.q, (q) => { s.q = q; s.id = ""; draw(); }, { cls: "mpd-q" }); const nav = el.createDiv({ cls: "mpd-nav", attr: { role: "group", "aria-label": "Kelompok" } }), out = el.createDiv();
	const item = (g: HTMLElement, p: Page) => { const r = g.createDiv("mpd-i"); r.style.setProperty("--mp-mod", modColor(p)); const b = r.createEl("button", { cls: "mpd-o", attr: { type: "button" } }); icon(b, modIcon(p), 20); const t = b.createSpan("t"); const l = t.createSpan("n"); l.createSpan({ text: modName(p) }); const bd = hub.badge(p); if (bd) l.createSpan({ cls: "mpu-tag is-blue", text: bd }); t.createSpan({ cls: "d", text: PAGES[p]!.desc }); b.onclick = () => hub.navigate(p); const f = ib(r, "star", hub.isFav(p) ? `Lepas ${modName(p)}` : `Sematkan ${modName(p)}`, () => { hub.toggleFav(p); f.setAttr("aria-pressed", String(hub.isFav(p))); }, { on: hub.isFav(p), cls: "is-sm mpd-f" }); };
	const draw = () => {
		nav.empty(); for (const [id, l] of [["", "Semua"], ...NAV_TREE.map((c) => [c.id, c.t])]) { const b = nav.createEl("button", { cls: "mpu-chip" + (s.id === id && !s.q ? " is-on" : ""), text: l, attr: { type: "button", "aria-pressed": String(s.id === id) } }); b.onclick = () => { s.id = id; s.q = ""; const i = el.querySelector<HTMLInputElement>(".mpd-q input"); if (i) i.value = ""; draw(); }; }
		out.empty(); const ws = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean), ok = (p: Page) => ws.every((w) => `${modName(p)} ${PAGES[p]!.label} ${PAGES[p]!.desc} ${PAGE_KEYS[p] ?? ""}`.toLowerCase().includes(w)); let k = 0;
		for (const c of NAV_TREE) { if (s.id && !ws.length && c.id !== s.id) continue; const L = c.subs.map(([t, ps]) => [t, ps.filter((p) => PAGES[p] && (!ws.length || ok(p)))] as const).filter((x) => x[1].length); if (!L.length) continue; k++; const sec = out.createEl("section", { cls: "mpd-c", attr: { "aria-label": c.t } }); sec.style.setProperty("--mp-mod", MOD[c.hue]); const h = sec.createEl("h2", { cls: "mpd-h" }); icon(h, c.icon, 19); h.createSpan({ text: c.t }); for (const [t, ps] of L) { if (t) sec.createDiv({ cls: "mpd-s", text: t }); const g = sec.createDiv("mpd-g"); for (const p of ps) item(g, p); } }
		if (!k) empty(out, "search", "Modul tidak ditemukan", "Coba kata lain, atau tekan Ctrl K untuk mencari penyakit dan obat.");
	}; draw();
}
