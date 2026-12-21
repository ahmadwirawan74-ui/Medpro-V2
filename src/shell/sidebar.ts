/**
 * MedPro 8 — sidebar: mode kerja, saring menu, favorit (bisa diseret), pohon kategori, terakhir dibuka.
 * Dibangun sekali lalu diselaraskan (bukan digambar ulang tiap pindah halaman) agar posisi gulir & fokus tetap.
 * Mode ikon (rail) menampilkan kategori sebagai ikon dengan panel terbang; lebarnya bisa ditarik pada mode penuh.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES, PAGE_KEYS } from "../hub-view";
import { isHidden } from "../nav-profile";
import { learnedCount } from "../dz-learn";
import { DISEASES } from "../med-dis";
import { nrm } from "../med-ui";
import { medIcon } from "../ui/icons";
import { PAGE_TILE, tile } from "../ui/tiles";
import { logoSvg } from "../ui/logo";
import { catOfPage, catsFor, modColor, modIcon, modName, NAV_TOP, type NavCat } from "./modul";
import { keyOf, keyText, ui } from "./prefs";
import { homeMode, setHomeMode } from "./mode";
import { crRecent, crTree } from "./sidebar-cr";
import { openPusat } from "../pusat";

interface NavStore { navCats?: string[]; navY?: number }
const TIP = (el: HTMLElement, t: string) => { el.setAttr("aria-label", t); el.setAttr("data-tooltip-position", "right"); };

/** Pencarian menu (label, nama pendek, deskripsi, kata kunci). */
export function matchPages(hub: HubView, q: string): Page[] {
	const ws = nrm(q).split(" ").filter(Boolean); if (!ws.length) return [];
	const name = (p: Page) => nrm(`${modName(p)} ${PAGES[p]!.label}`);
	const hits = (Object.keys(PAGES) as Page[]).filter((p) => PAGES[p] && !isHidden(hub, p) && ws.every((w) => `${name(p)} ${nrm(`${PAGES[p]!.desc} ${PAGE_KEYS[p] ?? ""}`)}`.includes(w)));
	const score = (p: Page) => (name(p).startsWith(ws[0]) ? 0 : name(p).includes(ws[0]) ? 1 : 2);
	return hits.sort((a, b) => score(a) - score(b));
}

const CAT_TILE: Record<string, string> = { penyakit: "buku", obat: "kapsul", penunjang: "kalkulator", pasien: "pasien", darurat: "igd", belajar: "kuis", ibuanak: "bayi", spesial: "otak", kesmas: "geo", dokumen: "catatan", karier: "statistik", atur: "pengaturan" };
const TOP_TILE: Partial<Record<Page, string>> = { med: "rumah", mklinis: "stetoskop", magenda: "kalender", mpomodoro: "pomodoro", mfavorit: "favorit" };
/** Ikon ubin berwarna untuk halaman (tampilan B); bila halaman tidak punya ubin sendiri, pakai ubin kategorinya. */
export function pageTile(pg: Page): string { return PAGE_TILE[pg] ?? TOP_TILE[pg] ?? CAT_TILE[catOfPage(pg)?.id ?? ""] ?? "buku"; }
export const catTile = (id: string) => CAT_TILE[id] ?? "buku";

/** Satu baris menu. Dipakai sidebar & lembar menu HP. */
export function navItem(hub: HubView, host: HTMLElement, pg: Page, done: () => void, o: { sub?: boolean; star?: boolean } = {}): HTMLElement {
	const it = host.createEl("button", { cls: "mpu-nav-i", attr: { type: "button", "data-page": pg, title: PAGES[pg]?.desc ?? "" } });
	it.style.setProperty("--mp-mod", modColor(pg));
	const R = hub.contentEl;
	if (R.hasClass("mp-cr-a")) setIcon(it.createSpan("mpu-nav-ico"), PAGES[pg]?.icon || "circle"); // 8.0 A: ikon Lucide dalam kotak berwarna (5.13)
	else if (!R.hasClass("mp-b") || !tile(it.createSpan("mpu-nav-tile"), pageTile(pg), R.hasClass("mp-cr-c") ? 30 : R.hasClass("mp-cr") ? 24 : 28)) medIcon(it, modIcon(pg), 18);
	const t = it.createSpan({ cls: "mpu-nav-l", text: modName(pg) });
	if (o.sub) t.createSpan({ cls: "mpu-nav-d", text: PAGES[pg]?.desc ?? "" });
	it.createSpan({ cls: "mpu-nav-n", attr: { "data-badge": pg } });
	if (o.star && pg !== "med") {
		const s = it.createSpan({ cls: "mpu-nav-star", attr: { role: "button", tabindex: "-1" } }); setIcon(s, "star");
		const paint = () => { const on = hub.isFav(pg); s.toggleClass("is-on", on); s.setAttr("aria-label", on ? "Hapus dari favorit" : "Tambahkan ke favorit"); }; paint();
		s.onclick = (e) => { e.stopPropagation(); hub.toggleFav(pg); paint(); };
	}
	it.onclick = (e) => { if (e.ctrlKey || e.metaKey) hub.newTab(pg); else hub.navigate(pg); done(); };
	it.onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); hub.newTab(pg); } };
	return it;
}

export class Sidebar {
	private list!: HTMLElement; private favBox!: HTMLElement; private recBox!: HTMLElement; private q = ""; private sig = ""; private fly: HTMLElement | null = null;
	constructor(private hub: HubView, private el: HTMLElement) {}
	private get st() { return this.hub.plugin.data as NavStore; }
	private openCats(): string[] { return (this.st.navCats ??= homeMode(this.hub) === "clinic" ? ["pasien", "darurat"] : ["penyakit", "obat", "belajar"]); }

	/** Gambar ulang hanya bila susunannya berubah; selain itu cukup menyelaraskan penanda. */
	sync(force = false) {
		const h = this.hub, rail = h.railMode, narrow = h.contentEl.hasClass("mp-narrow"); if (narrow) { this.el.empty(); this.sig = ""; return; }
		const hid = JSON.stringify((h.plugin.data as { navHide?: unknown }).navHide ?? "") + JSON.stringify((h.plugin.data as { navProfile?: unknown }).navProfile ?? "");
		const sig = `${rail}|${homeMode(h)}|${hid}|${h.contentEl.hasClass("mp-b")}|${["a", "b", "c"].find((v) => h.contentEl.hasClass("mp-cr-" + v)) ?? ""}`;
		if (force || sig !== this.sig) { this.sig = sig; this.build(rail); }
		this.drawFav(); this.drawRecent(); this.mark();
	}
	private mark() {
		const h = this.hub, cat = catOfPage(h.page)?.id;
		this.el.querySelectorAll<HTMLElement>(".mpu-nav-i[data-page]").forEach((i) => { const on = i.dataset.page === h.page; i.toggleClass("is-on", on); if (on) i.setAttr("aria-current", "page"); else i.removeAttribute("aria-current"); });
		this.el.querySelectorAll<HTMLElement>("[data-cat]").forEach((c) => c.toggleClass("has-on", c.dataset.cat === cat));
		this.badges();
	}
	badges() { this.el.querySelectorAll<HTMLElement>("[data-badge]").forEach((b) => { const t = this.hub.badge(b.dataset.badge as Page); if (b.textContent !== t) b.setText(t); }); }

	private build(rail: boolean) {
		const h = this.hub, el = this.el; const y = this.list?.scrollTop ?? this.st.navY ?? 0;
		el.empty(); el.toggleClass("is-rail", rail); this.closeFly();
		// kepala
		const hd = el.createDiv("mpu-nav-h");
		const br = hd.createEl("button", { cls: "mpu-brand", attr: { type: "button", "aria-label": "MedPro — ke Beranda" } }); br.appendChild(logoSvg(26)); if (!rail) { const w = br.createSpan("mpu-brand-t"); w.createSpan({ text: "Med" }); w.createEl("b", { text: "Pro" }); }
		br.onclick = () => h.navigate("med"); if (rail) TIP(br, "Beranda");
		const cl = hd.createEl("button", { cls: "mpu-ib", attr: { type: "button" } }); setIcon(cl, rail ? "panel-left-open" : "panel-left-close"); TIP(cl, rail ? "Bentangkan sidebar" : "Ciutkan sidebar"); cl.onclick = () => h.toggleRail();
		// mode kerja
		const md = el.createDiv({ cls: "mpu-nav-mode", attr: { role: "radiogroup", "aria-label": "Mode kerja" } });
		for (const [id, l, ic] of [["learn", "Belajar", "toga"], ["clinic", "Klinis", "stetoskop"]] as const) {
			const on = homeMode(h) === id; const b = md.createEl("button", { cls: on ? "is-on" : "", attr: { type: "button", role: "radio", "aria-checked": String(on) } }); medIcon(b, ic, 16); if (!rail) b.createSpan({ text: l }); else TIP(b, `Mode ${l}`);
			b.onclick = () => { if (on) return; delete this.st.navCats; setHomeMode(h, id); };
		}
		// saring menu
		if (rail) { const s = el.createEl("button", { cls: "mpu-nav-i is-find", attr: { type: "button" } }); setIcon(s.createSpan("mpu-mi"), "search"); TIP(s, "Cari"); s.onclick = () => h.palette(); }
		else {
			const s = el.createDiv("mpu-search mpu-nav-q"); setIcon(s.createSpan("mpu-search-ic"), "search");
			const i = s.createEl("input", { type: "search", attr: { placeholder: "Saring menu", "aria-label": "Saring menu", "data-no-frasa": "", "data-nosave": "1" } }); i.value = this.q;
			s.createEl("kbd", { text: keyText(keyOf(h.plugin, "palet")).join(" "), attr: { title: "Cari semua materi" } }).onclick = () => h.palette();
			i.oninput = () => { this.q = i.value; this.tree(); this.drawFav(); this.drawRecent(); this.mark(); };
			i.onkeydown = (e) => { if (e.key === "Escape") { this.q = i.value = ""; i.oninput!(e as never); } else if (e.key === "Enter") { e.preventDefault(); const f = this.list.querySelector<HTMLElement>(".mpu-nav-i"); if (this.q.trim() && f) { f.click(); this.q = i.value = ""; i.oninput!(e as never); } else if (this.q.trim()) h.palette(this.q); } else if (e.key === "ArrowDown") { e.preventDefault(); this.list.querySelector<HTMLElement>(".mpu-nav-i")?.focus(); } };
		}
		this.list = el.createDiv({ cls: "mpu-nav-list", attr: { role: "navigation", "aria-label": "Menu MedPro" } });
		this.list.addEventListener("scroll", () => { this.st.navY = this.list.scrollTop; }, { passive: true });
		this.list.onkeydown = (e) => { if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const L = [...this.list.querySelectorAll<HTMLElement>("button.mpu-nav-i, button.mpu-nav-c")].filter((x) => x.offsetParent); const k = L.indexOf(e.target as HTMLElement); if (k < 0) return; e.preventDefault(); L[Math.max(0, Math.min(L.length - 1, k + (e.key === "ArrowDown" ? 1 : -1)))]?.focus(); };
		this.tree(); this.list.scrollTop = y; window.requestAnimationFrame(() => { this.list.scrollTop = y; });
		this.foot(rail);
		if (!rail) this.grip();
	}
	/** Isi daftar: hasil saringan, atau menu tetap + favorit + kategori + terakhir dibuka. */
	private tree() {
		const h = this.hub, L = this.list, rail = h.railMode; L.empty();
		const q = this.q.trim(); const none = () => undefined;
		if (q && !rail) {
			const hits = matchPages(h, q).slice(0, 40); L.createDiv({ cls: "mpu-nav-s", text: hits.length ? `${hits.length} menu cocok` : "Tidak ada menu yang cocok" });
			for (const p of hits) navItem(h, L, p, none, { sub: true, star: true });
			const b = L.createEl("button", { cls: "mpu-nav-i is-find", attr: { type: "button" } }); setIcon(b.createSpan("mpu-mi"), "search"); b.createSpan({ cls: "mpu-nav-l", text: `Cari “${q}” di semua materi` }); b.onclick = () => h.palette(q);
			this.favBox = createDiv(); this.recBox = createDiv(); return;
		}
		if (h.contentEl.hasClass("mp-cr")) { // 8.0 Classic Reborn: kelompok datar ala 5.13
			const r = crTree(h, L, rail, (host, p) => { const i = navItem(h, host, p, none, { star: true }); if (rail) TIP(i, modName(p)); return i; }, h.navData.recentPages.filter((p) => p !== h.page), () => openPusat(h));
			this.favBox = r.fav; this.recBox = r.rec; return;
		}
		const top = L.createDiv("mpu-nav-g"); for (const p of NAV_TOP) { const i = navItem(h, top, p, none); if (rail) TIP(i, modName(p)); }
		this.favBox = L.createDiv("mpu-nav-g is-fav");
		for (const c of catsFor(homeMode(h))) this.cat(L, c, rail);
		this.recBox = L.createDiv("mpu-nav-g is-rec");
	}
	private cat(L: HTMLElement, c: NavCat, rail: boolean) {
		const h = this.hub; const subs = c.subs.map(([t, ps]) => [t, ps.filter((p) => PAGES[p] && !isHidden(h, p))] as [string, Page[]]).filter((s) => s[1].length); if (!subs.length) return;
		const box = L.createDiv({ cls: "mpu-nav-cat", attr: { "data-cat": c.id } }); const pages = subs.flatMap((s) => s[1]);
		const hd = box.createEl("button", { cls: "mpu-nav-c", attr: { type: "button" } }); hd.style.setProperty("--mp-mod", modColor(pages[0])); if (!h.contentEl.hasClass("mp-b") || !tile(hd.createSpan("mpu-nav-tile"), catTile(c.id), 28)) medIcon(hd, c.icon, 18);
		if (rail) { TIP(hd, c.t); hd.onclick = (e) => { e.stopPropagation(); this.openFly(hd, c, subs); }; return; }
		hd.createSpan({ cls: "mpu-nav-l", text: c.t }); hd.createSpan({ cls: "mpu-nav-k", text: String(pages.length) }); setIcon(hd.createSpan({ cls: "mpu-nav-v", attr: { "aria-hidden": "true" } }), "chevron-right");
		const body = box.createDiv("mpu-nav-b"); let built = false;
		const fill = () => { if (built) return; built = true; for (const [t, ps] of subs) { if (t) body.createDiv({ cls: "mpu-nav-s", text: t }); for (const p of ps) navItem(h, body, p, () => undefined, { star: true }); } };
		const set = (on: boolean) => { box.toggleClass("is-open", on); hd.setAttr("aria-expanded", String(on)); if (on) { fill(); this.mark(); } };
		set(this.openCats().includes(c.id));
		hd.onclick = () => { const O = this.openCats(), i = O.indexOf(c.id); if (i >= 0) O.splice(i, 1); else O.push(c.id); h.plugin.requestSave(); set(i < 0); };
	}
	/** Panel terbang kategori pada mode ikon. */
	private openFly(anchor: HTMLElement, c: NavCat, subs: [string, Page[]][]) {
		const same = this.fly?.dataset.cat === c.id; this.closeFly(); if (same) return;
		const root = this.hub.contentEl, f = root.createDiv({ cls: "mpu-fly", attr: { "data-cat": c.id, role: "menu", "aria-label": c.t } }); this.fly = f;
		f.createDiv({ cls: "mpu-fly-t", text: c.t });
		for (const [t, ps] of subs) { if (t) f.createDiv({ cls: "mpu-nav-s", text: t }); for (const p of ps) navItem(this.hub, f, p, () => this.closeFly(), { star: true }); }
		const a = anchor.getBoundingClientRect(), r = root.getBoundingClientRect(); f.style.left = a.right - r.left + 8 + "px"; f.style.top = Math.max(8, Math.min(a.top - r.top - 6, r.height - f.offsetHeight - 8)) + "px";
		this.mark(); f.querySelectorAll<HTMLElement>(".mpu-nav-i").forEach((i) => i.toggleClass("is-on", i.dataset.page === this.hub.page)); f.querySelector<HTMLElement>(".mpu-nav-i")?.focus({ preventScroll: true });
		const off = (e: Event) => { if (f.contains(e.target as Node) || anchor.contains(e.target as Node)) return; this.closeFly(); }; const key = (e: KeyboardEvent) => { if (e.key === "Escape") { this.closeFly(); anchor.focus(); } };
		window.setTimeout(() => document.addEventListener("pointerdown", off, true), 0); f.addEventListener("keydown", key);
		this.flyOff = () => document.removeEventListener("pointerdown", off, true);
	}
	private flyOff: (() => void) | null = null;
	closeFly() { this.flyOff?.(); this.flyOff = null; this.fly?.remove(); this.fly = null; }

	private drawFav() {
		const h = this.hub, b = this.favBox, rail = h.railMode; if (!b) return; b.empty(); const F = h.navData.favPages; if (!F.length) return;
		if (!rail) b.createDiv({ cls: "mpu-nav-s", text: "Favorit" });
		for (const p of F) {
			const i = navItem(h, b, p, () => undefined, { star: true }); if (rail) { TIP(i, modName(p)); continue; }
			i.draggable = true; i.ondragstart = (e) => { e.dataTransfer?.setData("text/medpro-fav", p); i.addClass("is-drag"); }; i.ondragend = () => i.removeClass("is-drag");
			i.ondragover = (e) => { if (!e.dataTransfer?.types.includes("text/medpro-fav")) return; e.preventDefault(); const lo = e.offsetY > i.offsetHeight / 2; i.toggleClass("is-dn", lo); i.toggleClass("is-up", !lo); };
			i.ondragleave = () => i.removeClass("is-dn", "is-up");
			i.ondrop = (e) => { e.preventDefault(); const s = e.dataTransfer?.getData("text/medpro-fav") as Page; const lo = i.hasClass("is-dn"); i.removeClass("is-dn", "is-up"); if (!s || s === p) return; const k = F.indexOf(s); if (k >= 0) F.splice(k, 1); F.splice(F.indexOf(p) + (lo ? 1 : 0), 0, s); h.plugin.requestSave(); this.drawFav(); this.mark(); };
			i.addEventListener("keydown", (e) => { if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return; e.preventDefault(); e.stopPropagation(); const k = F.indexOf(p), n = k + (e.key === "ArrowUp" ? -1 : 1); if (n < 0 || n >= F.length) return; F.splice(k, 1); F.splice(n, 0, p); h.plugin.requestSave(); this.drawFav(); this.mark(); this.favBox.querySelectorAll<HTMLElement>(".mpu-nav-i")[n]?.focus(); });
		}
	}
	private drawRecent() {
		const h = this.hub, b = this.recBox; if (!b) return; b.empty(); if (h.railMode) return;
		if (h.contentEl.hasClass("mp-cr")) { crRecent(h, b, h.navData.recentPages.filter((p) => p !== h.page)); return; }
		const R = h.navData.recentPages.filter((p) => p !== h.page && !h.navData.favPages.includes(p)).slice(0, 4); if (!R.length) return;
		b.createDiv({ cls: "mpu-nav-s", text: "Terakhir dibuka" }); for (const p of R) navItem(h, b, p, () => undefined);
	}
	private foot(rail: boolean) {
		const h = this.hub, f = this.el.createDiv("mpu-nav-f");
		try {
			const n = learnedCount(h), N = DISEASES.length, pc = Math.round((n / N) * 100);
			const b = f.createEl("button", { cls: "mpu-nav-pr", attr: { type: "button", "aria-label": `${n} dari ${N} penyakit sudah dipelajari` } }); b.style.setProperty("--p", String(n / N)); b.createSpan({ cls: "mpu-nav-pr-r", text: rail ? `${pc}%` : "" });
			if (!rail) { const t = b.createSpan("mpu-nav-pr-t"); t.createSpan({ text: `${n}/${N} penyakit` }); t.createSpan({ cls: "mpu-nav-pr-b" }).createSpan().style.width = `${Math.max(1.5, pc)}%`; } else TIP(b, `${n}/${N} penyakit dipelajari`);
			b.onclick = () => h.navigate("medpenyakit");
		} catch (e) { console.error(e); }
		const a = f.createDiv("mpu-nav-fa"); const ib = (ic: string, l: string, on: () => void) => { const b = a.createEl("button", { cls: "mpu-ib", attr: { type: "button" } }); setIcon(b, ic); TIP(b, l); if (!rail) b.setAttr("data-tooltip-position", "top"); b.onclick = on; };
		ib("palette", "Pusat tampilan", () => h.navigate("mtampilan")); ib("settings", "Pengaturan MedPro", () => h.plugin.openSettings());
		ib("eye-off", "Sembunyikan sidebar", () => h.setSideOff(true));
	}
	/** Gagang pengubah lebar (tarik, atau panah kiri/kanan; klik ganda = lebar bawaan). */
	private grip() {
		const h = this.hub, g = this.el.createDiv({ cls: "mpu-nav-grip", attr: { role: "separator", "aria-orientation": "vertical", "aria-label": "Ubah lebar sidebar", tabindex: "0" } });
		const u = ui(h.plugin), put = (w: number) => { u.navW = Math.max(200, Math.min(340, Math.round(w))); document.body.style.setProperty("--mp-nav-w", u.navW + "px"); };
		g.onpointerdown = (e) => { e.preventDefault(); g.setPointerCapture(e.pointerId); const x0 = e.clientX, w0 = this.el.offsetWidth; g.addClass("is-on"); g.onpointermove = (m) => put(w0 + m.clientX - x0); g.onpointerup = () => { g.onpointermove = null; g.onpointerup = null; g.removeClass("is-on"); h.plugin.requestSave(); }; };
		g.ondblclick = () => { put(236); h.plugin.requestSave(); }; g.onkeydown = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); put(u.navW + (e.key === "ArrowRight" ? 8 : -8)); h.plugin.requestSave(); } };
	}
}
