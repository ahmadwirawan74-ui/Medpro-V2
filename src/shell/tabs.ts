/**
 * MedPro — tab internal seperti peramban: buka, sematkan, gandakan, tutup, pulihkan, seret urutan, pindah lewat keyboard.
 * Tiap tab punya wadah gulir sendiri (.mp-main). Isi tab ringan dibiarkan hidup (disembunyikan) sehingga isian formulir dan
 * posisi gulir tidak hilang; modul berat (3D, peta, game) dilepas saat ditinggalkan dan digambar ulang saat kembali.
 */
import { Menu, setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { modColor, modIcon, modName } from "./modul";
import { HAL_PASIEN } from "../padu/peta";
import { ui } from "./prefs";
import { readState, titleOf, writeState } from "./state";

export interface Hist { page: Page; st?: unknown; y: number }
export interface HTab { id: string; page: Page; pin?: boolean; st?: unknown; y: number; t?: string; back: Hist[]; fwd: Hist[]; pane: HTMLElement; alive: boolean; dirty: boolean; touched: boolean; seen: number }
const HEAVY = /^(medanat|mlukabakar|mdermatom|mneuro|melektroda|mgeo|mgame|mpocus|mvisum|mauskultasi|mlayar|mvertigo|mkios)/;
const KEY = "medpro-tabs";
let seq = 0;

export class TabSet {
	list: HTab[] = [];
	cur!: HTab;
	private closed: { page: Page; st?: unknown; pin?: boolean }[] = [];
	private strip: HTMLElement;
	constructor(private hub: HubView, private host: HTMLElement, private hook: (pane: HTMLElement) => void) { this.strip = host.createDiv("mp-wtabs is-off"); }

	private make(page: Page, o: Partial<HTab> = {}): HTab {
		const pane = this.host.createDiv({ cls: "mp-main", attr: { role: "tabpanel", tabindex: "-1" } }); pane.hidden = true;
		const t: HTab = { id: "t" + ++seq, page, y: 0, back: [], fwd: [], alive: false, dirty: false, touched: false, seen: 0, ...o, pane };
		pane.addEventListener("input", () => { t.touched = true; }, { capture: true, passive: true });
		this.hook(pane); return t;
	}
	/** Pulihkan susunan tab terakhir di perangkat ini. */
	init(first: Page) {
		type Sv = { l: { p: Page; s?: unknown; n?: boolean; t?: string }[]; a: number };
		const saved = ((): Sv | null => { try { return this.hub.app.loadLocalStorage(KEY) as Sv | null; } catch { return null; } })();
		const ok = saved && Array.isArray(saved.l) ? saved.l.filter((x) => x && PAGES[x.p]).slice(0, 12) : [];
		this.list = ok.length && ui(this.hub.plugin).tabs !== "mati" ? ok.map((x) => this.make(x.p, { st: x.s, pin: x.n, t: x.t })) : [this.make(first)];
		const a = this.list[Math.max(0, Math.min(this.list.length - 1, saved?.a ?? 0))];
		this.cur = this.list.find((t) => t.page === first) ?? a; if (this.cur.page !== first) this.cur = a;
		writeState(this.cur.page, this.cur.st);
		this.show();
	}
	private show() { for (const t of this.list) t.pane.hidden = t !== this.cur; this.cur.seen = Date.now(); }
	save() { try { this.hub.app.saveLocalStorage(KEY, { l: this.list.map((t) => ({ p: t.page, s: t === this.cur ? readState(t.page) : t.st, n: t.pin || undefined, t: t.t })), a: this.list.indexOf(this.cur) }); } catch { /* */ } }
	/** Simpan keadaan tab aktif sebelum ditinggalkan. */
	stash() { const c = this.cur; c.st = readState(c.page); c.y = c.pane.scrollTop; }
	/** Tab tak aktif ditandai perlu disegarkan saat data berubah (kecuali sedang diisi pengguna). */
	markDirty() { for (const t of this.list) if (t !== this.cur) t.dirty = true; }

	/** 10.1: pasien aktif berganti. Halaman klinis di tab lain dilepas supaya tidak ada formulir pasien sebelumnya yang masih terbuka di latar. */
	gantiPasien(pid: string) { for (const t of this.list) { if (!HAL_PASIEN.has(t.page)) continue; const s = t.st as { pid?: string } | undefined; if (s && typeof s === "object" && "pid" in s) s.pid = pid; if (t === this.cur) continue; t.pane.empty(); t.alive = false; t.touched = false; t.dirty = true; } }

	open(page: Page, o: { st?: unknown; focus?: boolean; after?: HTab } = {}): HTab {
		const t = this.make(page, { st: o.st }); const at = this.list.indexOf(o.after ?? this.cur); this.list.splice(at + 1, 0, t);
		if (o.focus !== false) this.activate(t); else { this.draw(); this.save(); }
		return t;
	}
	activate(t: HTab) {
		if (t === this.cur) return;
		this.stash(); const prev = this.cur; this.cur = t; this.hub.leaving(prev);
		if (HEAVY.test(prev.page) || ui(this.hub.plugin).hemat) { prev.pane.empty(); prev.alive = false; }
		const keep = ui(this.hub.plugin).hemat ? 1 : 5;
		for (const x of this.list.filter((y) => y.alive && y !== t).sort((a, b) => b.seen - a.seen).slice(keep)) if (!x.touched) { x.pane.empty(); x.alive = false; }
		writeState(t.page, t.st); this.show();
		const fresh = !t.alive || (t.dirty && !t.touched);
		t.dirty = false; this.hub.entered(fresh, t.y);
		this.save();
	}
	close(t: HTab) {
		if (t === this.cur) this.stash();
		this.closed.unshift({ page: t.page, st: t.st, pin: t.pin }); this.closed.length = Math.min(this.closed.length, 12);
		if (this.list.length === 1) { this.hub.navigate("med"); return; }
		const i = this.list.indexOf(t); this.list.splice(i, 1);
		if (t === this.cur) { const n = this.list[Math.min(i, this.list.length - 1)]; this.cur = n; this.hub.leaving(t); writeState(n.page, n.st); this.show(); const fresh = !n.alive || (n.dirty && !n.touched); n.dirty = false; this.hub.entered(fresh, n.y); }
		t.pane.empty(); t.pane.remove(); this.draw(); this.save();
	}
	closeOthers(t: HTab) { for (const x of this.list.filter((y) => y !== t && !y.pin)) this.close(x); if (this.cur !== t) this.activate(t); }
	restore() { const c = this.closed.shift(); if (!c) return false; const t = this.open(c.page, { st: c.st }); t.pin = c.pin; this.draw(); this.save(); return true; }
	get canRestore() { return this.closed.length > 0; }
	duplicate(t: HTab) { this.open(t.page, { st: t === this.cur ? readState(t.page) : t.st, after: t }); }
	pin(t: HTab) { t.pin = !t.pin; const p = this.list.filter((x) => x.pin), r = this.list.filter((x) => !x.pin); this.list = [...p, ...r]; this.draw(); this.save(); }
	step(d: number) { if (this.list.length < 2) return; const i = this.list.indexOf(this.cur); this.activate(this.list[(i + d + this.list.length) % this.list.length]); }
	nth(n: number) { const t = n >= 9 ? this.list[this.list.length - 1] : this.list[n - 1]; if (t) this.activate(t); }
	label(t: HTab) { return t.t || modName(t.page); }

	menu(t: HTab, e: MouseEvent) {
		const m = new Menu();
		const add = (title: string, icon: string, on: () => void, dis = false) => m.addItem((i) => i.setTitle(title).setIcon(icon).setDisabled(dis).onClick(on));
		add(t.pin ? "Lepas sematan" : "Sematkan tab", t.pin ? "pin-off" : "pin", () => this.pin(t));
		add("Gandakan tab", "copy", () => this.duplicate(t));
		m.addSeparator();
		add("Tutup tab", "x", () => this.close(t), this.list.length < 2);
		add("Tutup tab lain", "copy-x", () => this.closeOthers(t), this.list.length < 2);
		add("Pulihkan tab yang ditutup", "undo-2", () => this.restore(), !this.canRestore);
		m.showAtMouseEvent(e);
	}
	/** Bilah tab. Mode otomatis: baru tampil bila ada ≥ 2 tab, supaya layar tetap lega. */
	draw() {
		const el = this.strip; el.empty();
		const mode = ui(this.hub.plugin).tabs, narrow = this.hub.contentEl.hasClass("mp-narrow");
		const on = !narrow && mode !== "mati" && (mode === "selalu" || this.list.length > 1);
		el.toggleClass("is-off", !on); if (!on) return;
		const row = el.createDiv({ cls: "mp-wtabs-row", attr: { role: "tablist", "aria-label": "Tab MedPro" } });
		for (const t of this.list) {
			const sel = t === this.cur; if (sel) t.t = titleOf(this.hub, t.page);
			const b = row.createDiv({ cls: "mp-wtab" + (sel ? " is-on" : "") + (t.pin ? " is-pin" : ""), attr: { role: "tab", "aria-selected": String(sel), tabindex: sel ? "0" : "-1", title: this.label(t), draggable: "true" } });
			b.style.setProperty("--c", modColor(t.page));
			setIcon(b.createSpan({ cls: "mp-wtab-ic", attr: { "aria-hidden": "true" } }), modIcon(t.page));
			if (!t.pin) {
				b.createSpan({ cls: "mp-wtab-t", text: this.label(t) });
				const x = b.createEl("button", { cls: "mp-wtab-x", attr: { type: "button", "aria-label": `Tutup ${this.label(t)}`, tabindex: "-1" } }); setIcon(x, "x"); x.onclick = (e) => { e.stopPropagation(); this.close(t); };
			}
			b.onclick = () => this.activate(t); b.onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); this.close(t); } };
			b.oncontextmenu = (e) => { e.preventDefault(); this.menu(t, e); };
			b.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.activate(t); } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); this.step(e.key === "ArrowRight" ? 1 : -1); el.querySelector<HTMLElement>(".mp-wtab.is-on")?.focus(); } else if (e.key === "Delete") this.close(t); };
			b.ondragstart = (e) => { e.dataTransfer?.setData("text/plain", t.id); if (e.dataTransfer) e.dataTransfer.effectAllowed = "move"; b.addClass("is-drag"); };
			b.ondragend = () => b.removeClass("is-drag");
			b.ondragover = (e) => { e.preventDefault(); b.addClass("is-over"); }; b.ondragleave = () => b.removeClass("is-over");
			b.ondrop = (e) => { e.preventDefault(); const id = e.dataTransfer?.getData("text/plain"); const s = this.list.find((x) => x.id === id); if (!s || s === t) { b.removeClass("is-over"); return; } this.list.splice(this.list.indexOf(s), 1); this.list.splice(this.list.indexOf(t), 0, s); this.draw(); this.save(); };
		}
		const add = el.createEl("button", { cls: "mp-menu-btn mp-wtab-add", attr: { type: "button", "aria-label": "Tab baru", title: "Tab baru" } }); setIcon(add, "plus"); add.onclick = () => this.hub.newTab();
		el.querySelector<HTMLElement>(".mp-wtab.is-on")?.scrollIntoView({ block: "nearest", inline: "nearest" });
	}
}
