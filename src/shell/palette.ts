/**
 * MedPro 8 — palet perintah (Ctrl/Cmd+K): satu kotak untuk materi, pasien, menu, dan perintah.
 * ↑/↓ pilih · Enter buka · Ctrl+Enter buka di tab baru · Tab pindah kategori · ketik ">" untuk perintah saja.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { drawResults, searchAll, type Group, type Hit } from "../nav-search";
import { nrm } from "../med-ui";
import { dsEmpty } from "../ui/ds";
import { activeDrafts, pageSections } from "../v45";
import { acts, actsFor, sysActs, type Act } from "./actions";
import { modColor, modIcon, modName } from "./modul";
import { keyOf, keyText, type KeyId } from "./prefs";

const pageHit = (hub: HubView, p: Page): Hit => ({ t: modName(p), s: PAGES[p]!.desc, ic: "", med: modIcon(p), c: modColor(p), go: () => hub.navigate(p) });
const actHit = (hub: HubView, a: Act): Hit => ({ t: a.t, s: a.s, ic: "", med: a.ic, c: a.c ?? "#526078", go: a.go, code: a.k ? keyText(keyOf(hub.plugin, a.k as KeyId)).join(" ") : undefined });

export function openPalette(hub: HubView, initial = "") {
	const root = hub.contentEl; root.querySelector(":scope > .mpu-pal")?.remove();
	const last = root.ownerDocument.activeElement as HTMLElement | null;
	const ov = root.createDiv({ cls: "mpu-pal", attr: { role: "dialog", "aria-modal": "true", "aria-label": "Cari atau ketik perintah" } });
	const box = ov.createDiv("mpu-pal-box"), top = box.createDiv("mpu-pal-q"); setIcon(top.createSpan({ attr: { "aria-hidden": "true" } }), "search");
	const inp = top.createEl("input", { type: "search", attr: { placeholder: "Cari penyakit, obat, pasien, ICD — atau ketik > untuk perintah", role: "combobox", "aria-expanded": "true", "aria-controls": "mpu-pal-l", "aria-label": "Cari", autocomplete: "off", spellcheck: "false", "data-nosave": "1", "data-no-frasa": "" } });
	const x = top.createEl("button", { cls: "mpu-ib", attr: { type: "button", "aria-label": "Tutup" } }); setIcon(x, "x");
	const cats = box.createDiv({ cls: "mpu-pal-c", attr: { role: "tablist", "aria-label": "Kategori" } });
	const mid = box.createDiv("mpu-pal-m"), list = mid.createDiv({ cls: "mpu-pal-l", attr: { id: "mpu-pal-l", role: "listbox" } }), pv = mid.createDiv({ cls: "mpu-pal-p", attr: { "aria-hidden": "true" } });
	const ft = box.createDiv("mpu-pal-f"); for (const [k, l] of [["↑ ↓", "pilih"], ["Enter", "buka"], [`${keyText("Mod")[0]} Enter`, "tab baru"], ["Tab", "kategori"], [">", "perintah"]]) { const s = ft.createSpan(); s.createEl("kbd", { text: k }); s.appendText(" " + l); }
	const D = hub.plugin.data as { qsRecent?: string[] };
	let btns: HTMLButtonElement[] = [], i = 0, cat = "", all: Group[] = [], T = 0;
	const remember = () => { const q = inp.value.trim(); if (nrm(q).length < 2 || q.startsWith(">")) return; D.qsRecent = [q, ...(D.qsRecent ?? []).filter((y) => y.toLowerCase() !== q.toLowerCase())].slice(0, 8); hub.plugin.requestSave(); };
	const close = (back = true) => { window.clearTimeout(T); ov.remove(); if (back && last?.isConnected) last.focus({ preventScroll: true }); };
	const pick = () => { remember(); close(false); };
	let shown: Hit | null = null;
	const preview = (h: Hit | null) => { if (h === shown) return; shown = h; pv.empty(); pv.toggleClass("is-empty", !h?.pv); if (h?.pv) { pv.style.setProperty("--mp-mod", h.c); h.pv(pv); } };
	const mark = (scroll = true) => { btns.forEach((b, k) => { b.toggleClass("is-sel", k === i); b.setAttr("aria-selected", String(k === i)); }); const b = btns[i]; if (b && scroll) b.scrollIntoView({ block: "nearest" }); preview((b as (HTMLButtonElement & { hit?: Hit }) | undefined)?.hit ?? null); };
	const paint = (g: Group[], q: string) => { list.empty(); btns = drawResults(list, g, pick, q); btns.forEach((b, k) => { b.onmousemove = () => { if (i !== k) { i = k; mark(false); } }; }); i = 0; mark(); };
	const chips = () => {
		cats.empty(); cats.toggleClass("is-hidden", all.length < 2); if (all.length < 2) return;
		const mk = (id: string, l: string, n: number) => { const on = cat === id; const c = cats.createEl("button", { cls: "mpu-chip" + (on ? " is-on" : ""), attr: { type: "button", role: "tab", "aria-selected": String(on), tabindex: "-1" } }); c.createSpan({ text: l }); c.createSpan({ cls: "mpu-n", text: String(n) }); c.onclick = () => { cat = id; show(); inp.focus(); }; };
		mk("", "Semua", all.reduce((a, [, h]) => a + h.length, 0)); for (const [t, h] of all) mk(t, t, h.length);
	};
	const show = () => { if (cat && !all.some(([t]) => t === cat)) cat = ""; chips(); const q = inp.value.replace(/^>\s*/, ""); const g = cat ? all.filter(([t]) => t === cat) : all; if (!g.length) { list.empty(); btns = []; preview(null); dsEmpty(list, "search-x", "Tidak ditemukan", "Coba singkatan, ejaan lain, nama generik, atau kode ICD-10."); return; } paint(g, q); };
	const run = () => {
		const raw = inp.value, q = raw.trim();
		if (q.startsWith(">")) { const w = nrm(q.slice(1)).split(" ").filter(Boolean); const L = [...acts(hub), ...sysActs(hub)].filter((a) => w.every((y) => nrm(`${a.t} ${a.s}`).includes(y))); all = L.length ? [["Perintah", L.map((a) => actHit(hub, a))]] : []; show(); return; }
		if (nrm(q).length < 2) { all = home(); cat = ""; cats.empty(); cats.addClass("is-hidden"); list.empty(); recent(); btns = drawResults(list, all, pick, ""); btns.forEach((b, k) => { b.onmousemove = () => { if (i !== k) { i = k; mark(false); } }; }); i = 0; mark(); return; }
		const n = nrm(q), w = n.split(" "); all = searchAll(hub, q);
		const cmd = [...acts(hub), ...sysActs(hub)].filter((a) => w.every((y) => nrm(a.t).includes(y))).slice(0, 4); if (cmd.length) all.push(["Perintah", cmd.map((a) => actHit(hub, a))]);
		const here = pageSections(hub).filter((y) => nrm(y.t).includes(n)).slice(0, 4); if (here.length) all.unshift(["Di halaman ini", here.map((y) => ({ t: y.t, s: "Lompat ke bagian", ic: "", svg: "corner-right-down", c: modColor(hub.page), go: y.go }))]);
		show();
	};
	const recent = () => { const R = D.qsRecent ?? []; if (!R.length) return; const r = list.createDiv("mpu-pal-r"); for (const t of R.slice(0, 6)) { const c = r.createEl("button", { cls: "mpu-chip", attr: { type: "button", tabindex: "-1" } }); setIcon(c.createSpan(), "history"); c.createSpan({ text: t }); c.onclick = () => { inp.value = t; run(); inp.focus(); }; } };
	const home = (): Group[] => {
		const g: Group[] = [], dr = activeDrafts(hub); if (dr.length) g.push(["Lanjutkan draf", dr.map((d) => ({ t: d.t, s: d.s || "Belum selesai", ic: "", svg: "file-pen-line", c: "#d97706", go: () => (d.go ? d.go() : hub.navigate(d.page as Page)) }))]);
		g.push(["Aksi cepat", actsFor(hub, 5).map((a) => actHit(hub, a))]);
		const ps = pageSections(hub); if (ps.length >= 4) g.push([`Bagian di ${modName(hub.page)}`, ps.slice(0, 6).map((y) => ({ t: y.t, s: "", ic: "", svg: "corner-right-down", c: modColor(hub.page), go: y.go }))]);
		const N = hub.navData; if (N.favPages.length) g.push(["Favorit", N.favPages.slice(0, 6).map((p) => pageHit(hub, p))]);
		const rc = N.recentPages.filter((p) => p !== hub.page && !N.favPages.includes(p)).slice(0, 5); if (rc.length) g.push(["Terakhir dibuka", rc.map((p) => pageHit(hub, p))]); return g;
	};
	inp.value = initial; inp.oninput = () => { window.clearTimeout(T); T = window.setTimeout(run, 70); };
	inp.onkeydown = (e) => {
		if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (btns.length) { i = (i + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length; mark(); } }
		else if (e.key === "Enter") { e.preventDefault(); window.clearTimeout(T); if (T) run(); const b = btns[i]; if (!b) return; if (e.ctrlKey || e.metaKey) hub.nextInNewTab = true; b.click(); hub.nextInNewTab = false; }
		else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
		else if (e.key === "Tab" && all.length > 1) { e.preventDefault(); const ids = ["", ...all.map(([t]) => t)]; cat = ids[(ids.indexOf(cat) + (e.shiftKey ? -1 : 1) + ids.length) % ids.length]; show(); }
	};
	x.onclick = () => close(); ov.onpointerdown = (e) => { if (e.target === ov) { e.preventDefault(); close(); } };
	run(); window.setTimeout(() => { inp.focus(); inp.select(); }, 0);
}
