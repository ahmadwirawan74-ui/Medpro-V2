/**
 * MedPro 7.0 — Beranda yang bisa diatur.
 * Kisi widget bergaya "bento" (tinggi otomatis, susun rapat), mode sunting: seret untuk memindah,
 * ubah ukuran (kecil/sedang/besar/penuh), sembunyikan, tambah dari galeri, preset per peran,
 * dan gaya beranda (latar sapaan, kerapatan, sudut, nama panggilan).
 * Tata letak disimpan per mode (Belajar/Klinis) dan per bentuk layar (HP / layar lebar) di data plugin.
 */
import { Notice, normalizePath, setIcon } from "obsidian";
import type { HubView, Page } from "../../hub-view";
import { store } from "../../kit";
import { med } from "../../medis";
import { dsDrawer } from "../ds";
import { logoSvg } from "../logo";

export type Size = "s" | "m" | "l" | "xl";
export type Mode = "learn" | "clinic";
export interface Ctx { hub: HubView; mode: Mode; clinic: boolean }
export interface Widget {
	id: string;
	t: string;
	icon: string;
	desc: string;
	/** Mode yang paling cocok (hanya penanda di galeri; semua widget tetap bisa ditambahkan). */
	modes?: Mode[];
	size: Size;
	sizes?: Size[];
	/** Selalu selebar layar di HP. */
	full?: boolean;
	render: (host: HTMLElement, ctx: Ctx) => void;
}
export interface Chip { icon: string; label: string; value: string | Promise<string>; go?: () => void; tone?: string }
export interface Preset { id: string; t: string; icon: string; desc: string; mode: Mode; items: [string, Size][] }
type Item = { id: string; s: Size };
interface Style { wall: string; dens: "lega" | "ringkas"; rad: "bulat" | "tegas"; nick: string; chips: boolean }
interface HomeStore { v: number; lay: Record<string, Item[]>; st: Style }

const SIZES: Size[] = ["s", "m", "l", "xl"];
/** Setelah preset/atur ulang/ganti mode saat menyunting, buka lagi mode sunting pada render berikutnya. */
let reopenEdit = 0;
const SIZE_NAME: Record<Size, string> = { s: "Kecil", m: "Sedang", l: "Besar", xl: "Penuh" };
const SIZE_SHORT: Record<Size, string> = { s: "S", m: "M", l: "L", xl: "XL" };
export const WALLS: [string, string, string][] = [
	["aurora", "Aurora", "linear-gradient(135deg,#4f46e5,#7c3aed 55%,#db2777)"],
	["samudra", "Samudra", "linear-gradient(135deg,#0369a1,#0891b2 55%,#14b8a6)"],
	["senja", "Senja", "linear-gradient(135deg,#ea580c,#f43f5e 55%,#a21caf)"],
	["hutan", "Hutan", "linear-gradient(135deg,#047857,#10b981 55%,#84cc16)"],
	["grafit", "Grafit", "linear-gradient(135deg,#0f172a,#334155 60%,#475569)"],
	["polos", "Polos", "var(--ds-surface, #fff)"],
];
const home = (h: HubView) => store<HomeStore>(h, "home7", () => ({ v: 1, lay: {}, st: { wall: "aurora", dens: "lega", rad: "bulat", nick: "", chips: true } }));
export const homeMode = (h: HubView): Mode => {
	try { return h.app.loadLocalStorage("medpro-6-space") === "clinic" ? "clinic" : "learn"; } catch { return "learn"; }
};
const formKey = (h: HubView) => (h.contentEl.hasClass("mp-narrow") ? "hp" : "lebar");
const icon = (e: HTMLElement, n: string) => setIcon(e.createSpan({ cls: "m7-ic", attr: { "aria-hidden": "true" } }), n);
function btn(parent: HTMLElement, cls: string, label: string, on: () => void, glyph = "", showText = true): HTMLButtonElement {
	const b = parent.createEl("button", { cls: "m7-btn " + cls, attr: { type: "button", "aria-label": label, title: label } });
	if (glyph) icon(b, glyph);
	if (showText) b.createSpan({ text: label });
	b.onclick = (e) => { e.stopPropagation(); on(); };
	return b;
}

export interface HomeOpts { widgets: Widget[]; defaults: Record<Mode, [string, Size][]>; presets: Preset[]; chips: (ctx: Ctx) => Chip[]; notices?: (host: HTMLElement) => void }

export function renderHome7(h: HubView, el: HTMLElement, o: HomeOpts) {
	const S = home(h);
	const mode = homeMode(h), clinic = mode === "clinic";
	const ctx: Ctx = { hub: h, mode, clinic };
	const key = mode + ":" + formKey(h);
	const reg = new Map(o.widgets.map((w) => [w.id, w]));
	const valid = (it: Item) => reg.has(it.id) && SIZES.includes(it.s);
	const fromDefaults = () => o.defaults[mode].filter(([id]) => reg.has(id)).map(([id, s]) => ({ id, s }));
	let items: Item[] = (S.lay[key] ?? []).filter(valid);
	if (!S.lay[key]) items = fromDefaults();
	const persist = () => { S.lay[key] = items.map((i) => ({ ...i })); h.plugin.requestSave(); };

	el.addClass("m7-home");
	el.toggleClass("m6-clinical", clinic);
	applyStyle(el, S.st);

	// ------------------------------------------------------------ sapaan
	const hero = el.createEl("section", { cls: "m7-hero", attr: { "aria-label": "Sapaan dan ringkasan hari ini" } });
	const deco = hero.createDiv({ cls: "m7-hero-deco", attr: { "aria-hidden": "true" } });
	deco.appendChild(logoSvg(220));
	const main = hero.createDiv("m7-hero-main");
	const now = new Date(), hr = now.getHours();
	const salam = hr < 11 ? "Selamat pagi" : hr < 15 ? "Selamat siang" : hr < 18 ? "Selamat sore" : "Selamat malam";
	main.createDiv({ cls: "m7-kicker", text: salam + " · " + now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	const raw = (S.st.nick || med(h.plugin).doc?.name || "").trim().replace(/^dr\.?\s+/i, "").split(/\s+/)[0];
	main.createEl("h1", { cls: "m7-hello", text: "Halo, " + (raw ? (S.st.nick ? raw : "dr. " + raw) : "Dokter") + "!" });
	main.createDiv({ cls: "m7-sub", text: clinic ? "Ruang kerja klinis — pasien, obat dan kegawatdaruratan dalam satu layar." : "Ruang belajar — ulangan, target harian dan materi pilihan Anda." });
	const chipRow = main.createDiv({ cls: "m7-chips", attr: { role: "list" } });
	if (S.st.chips) for (const c of o.chips(ctx)) chip(chipRow, c);
	const side = hero.createDiv("m7-hero-side");
	const modes = side.createDiv({ cls: "m7-modes", attr: { role: "group", "aria-label": "Ruang kerja" } });
	for (const [m, label, glyph] of [["learn", "Belajar", "graduation-cap"], ["clinic", "Klinis", "stethoscope"]] as const) {
		const b = btn(modes, "m7-mode", label, () => {
			if (m === mode) return;
			h.app.saveLocalStorage("medpro-6-space", m);
			if (grid.hasClass("is-edit")) reopenEdit = Date.now() + 2500;
			h.renderPage();
			h.bodyEl.querySelector<HTMLButtonElement>(".m7-mode[aria-pressed=true]")?.focus({ preventScroll: true });
		}, glyph);
		b.setAttr("aria-pressed", String(m === mode));
	}
	const editBtn = btn(side, "m7-edit-btn", "Sesuaikan beranda", () => setEdit(!grid.hasClass("is-edit")), "sliders-horizontal");

	if (o.notices) { const n = el.createDiv("m7-notices"); o.notices(n); if (!n.childElementCount) n.remove(); }

	// ------------------------------------------------------------ bilah sunting
	const bar = el.createDiv({ cls: "m7-editbar", attr: { role: "toolbar", "aria-label": "Sunting beranda" } });
	const barT = bar.createDiv("m7-editbar-t");
	icon(barT, "layout-dashboard");
	const barLbl = barT.createSpan();
	const barTxt = () => barLbl.setText(`Mode sunting · ${clinic ? "Klinis" : "Belajar"} · ${formKey(h) === "hp" ? "tata letak HP" : "tata letak layar lebar"} · ${items.length} widget`);
	const barA = bar.createDiv("m7-editbar-a");
	btn(barA, "is-soft", "Tambah widget", () => gallery(), "plus");
	btn(barA, "is-soft", "Preset", () => presets(), "layout-template");
	btn(barA, "is-soft", "Gaya", () => styleDrawer(), "palette");
	btn(barA, "is-ghost", "Atur ulang", () => { items = fromDefaults(); persist(); reopenEdit = Date.now() + 2500; h.renderPage(); }, "rotate-ccw");
	btn(barA, "is-primary", "Selesai", () => setEdit(false), "check");

	// ------------------------------------------------------------ kisi widget
	const grid = el.createDiv({ cls: "m6-work m7-grid", attr: { "aria-label": "Widget beranda" } });
	const cells = new Map<string, HTMLElement>();
	const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => schedule()) : null;
	let raf = 0;
	const schedule = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; layout(); }); };
	function layout() {
		if (!grid.isConnected) { ro?.disconnect(); return; }
		const cs = getComputedStyle(grid);
		const gap = parseFloat(cs.rowGap) || 16, row = parseFloat(cs.gridAutoRows) || 8;
		if (cs.display !== "grid") return;
		for (const c of Array.from(grid.children) as HTMLElement[]) {
			const b = c.querySelector<HTMLElement>(":scope > .m7-body");
			if (!b) continue;
			const hgt = b.getBoundingClientRect().height + (c.querySelector<HTMLElement>(":scope > .m7-tools")?.offsetHeight ?? 0);
			c.style.gridRowEnd = "span " + Math.max(1, Math.ceil((hgt + gap) / (row + gap)));
		}
	}
	function cell(it: Item, at?: HTMLElement | null) {
		const w = reg.get(it.id)!;
		const c = grid.createDiv({ cls: `m7-w is-${it.s}` + (w.full ? " is-full" : ""), attr: { "data-w": it.id } });
		if (at) grid.insertBefore(c, at);
		cells.set(it.id, c);
		tools(c, it, w);
		const body = c.createDiv("m7-body");
		try { w.render(body, ctx); } catch (e) { console.error("MedPro widget", it.id, e); body.empty(); body.createDiv({ cls: "m7-err", text: "Widget gagal dimuat." }); }
		const empty = () => c.toggleClass("is-empty", !body.childElementCount);
		empty();
		new MutationObserver(empty).observe(body, { childList: true });
		ro?.observe(body);
		return c;
	}
	function tools(c: HTMLElement, it: Item, w: Widget) {
		const t = c.createDiv({ cls: "m7-tools", attr: { role: "group", "aria-label": "Atur widget " + w.t } });
		const handle = t.createEl("button", { cls: "m7-handle", attr: { type: "button", "aria-label": `Seret untuk memindah ${w.t} (atau tekan panah)`, title: "Seret untuk memindah" } });
		icon(handle, "grip-vertical");
		const name = t.createDiv("m7-tools-t");
		icon(name, w.icon);
		name.createSpan({ text: w.t });
		const right = t.createDiv("m7-tools-a");
		btn(right, "is-ico", "Geser lebih awal", () => shift(it.id, -1), "chevron-left", false);
		btn(right, "is-ico", "Geser lebih akhir", () => shift(it.id, 1), "chevron-right", false);
		const allowed = w.sizes ?? SIZES;
		const sz = btn(right, "is-size", "Ukuran: " + SIZE_NAME[it.s], () => {
			const cur = items.find((x) => x.id === it.id)!;
			const next = allowed[(allowed.indexOf(cur.s) + 1) % allowed.length] ?? cur.s;
			cur.s = next;
			c.removeClass("is-s", "is-m", "is-l", "is-xl"); c.addClass("is-" + next);
			sz.setText(SIZE_SHORT[next]); sz.setAttr("aria-label", "Ukuran: " + SIZE_NAME[next]); sz.title = "Ukuran: " + SIZE_NAME[next];
			persist(); schedule();
		}, "", false);
		sz.setText(SIZE_SHORT[it.s]);
		btn(right, "is-ico is-hide", "Sembunyikan " + w.t, () => {
			items = items.filter((x) => x.id !== it.id);
			cells.delete(it.id); c.remove(); persist(); barTxt(); schedule();
			new Notice(`${w.t} disembunyikan — tambahkan lagi lewat “Tambah widget”.`);
		}, "eye-off", false);
		handle.onkeydown = (e) => {
			if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); shift(it.id, -1); handle.focus(); }
			if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); shift(it.id, 1); handle.focus(); }
		};
		handle.onpointerdown = (e) => drag(e, c, handle);
	}
	function syncOrder() {
		const order = (Array.from(grid.children) as HTMLElement[]).map((c) => c.dataset.w).filter(Boolean) as string[];
		items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
		persist(); schedule();
	}
	function shift(id: string, d: number) {
		const c = cells.get(id); if (!c) return;
		const sib = d < 0 ? c.previousElementSibling : c.nextElementSibling?.nextElementSibling ?? null;
		if (d < 0 && !sib) return;
		if (d > 0 && !c.nextElementSibling) return;
		grid.insertBefore(c, sib);
		syncOrder();
		c.scrollIntoView({ block: "nearest", behavior: "smooth" });
	}
	function drag(e: PointerEvent, c: HTMLElement, handle: HTMLElement) {
		if (e.button !== 0 && e.pointerType === "mouse") return;
		e.preventDefault();
		c.addClass("is-drag"); grid.addClass("is-dragging");
		const scroller = (grid.closest(".mp-main") as HTMLElement | null) ?? (grid.closest(".mp-body") as HTMLElement | null);
		let vy = 0, loop = 0, lastX = e.clientX, lastY = e.clientY;
		const step = () => { if (vy && scroller) { scroller.scrollTop += vy; hit(lastX, lastY); } loop = requestAnimationFrame(step); };
		loop = requestAnimationFrame(step);
		const hit = (x: number, y: number) => {
			const target = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>(".m7-w");
			if (!target || target === c || target.parentElement !== grid) return;
			const kids = Array.from(grid.children);
			grid.insertBefore(c, kids.indexOf(c) < kids.indexOf(target) ? target.nextElementSibling : target);
			layout();
		};
		const move = (ev: PointerEvent) => {
			lastX = ev.clientX; lastY = ev.clientY;
			const r = scroller?.getBoundingClientRect();
			vy = r ? (ev.clientY < r.top + 70 ? -14 : ev.clientY > r.bottom - 70 ? 14 : 0) : 0;
			hit(ev.clientX, ev.clientY);
		};
		// Dengarkan di window: memindah sel di DOM melepas pointer capture dari pegangan.
		const up = () => {
			cancelAnimationFrame(loop);
			window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", up, true);
			c.removeClass("is-drag"); grid.removeClass("is-dragging");
			syncOrder();
			handle.focus({ preventScroll: true });
		};
		window.addEventListener("pointermove", move, true);
		window.addEventListener("pointerup", up, true);
		window.addEventListener("pointercancel", up, true);
	}
	function setEdit(on: boolean) {
		grid.toggleClass("is-edit", on); el.toggleClass("m7-editing", on);
		editBtn.setAttr("aria-pressed", String(on));
		editBtn.querySelector("span:last-child")?.setText(on ? "Selesai menyunting" : "Sesuaikan beranda");
		for (const b of Array.from(grid.querySelectorAll<HTMLElement>(":scope > .m7-w > .m7-body"))) (b as HTMLElement & { inert: boolean }).inert = on;
		barTxt();
		schedule();
		if (on) bar.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
	}
	for (const it of items) cell(it);
	schedule();
	window.setTimeout(schedule, 400);
	window.setTimeout(schedule, 1500);
	if (Date.now() < reopenEdit) { reopenEdit = 0; setEdit(true); }

	// ------------------------------------------------------------ laci: galeri, preset, gaya
	function gallery() {
		dsDrawer(h.contentEl, "Tambah widget", (body) => {
			body.addClass("m7-gal");
			body.createDiv({ cls: "m7-note", text: "Pilih widget untuk ditambahkan ke beranda " + (clinic ? "Klinis" : "Belajar") + ". Atur ukuran dan urutannya setelah ditambahkan." });
			const list = body.createDiv("m7-gal-list");
			const draw = () => {
				list.empty();
				const free = o.widgets.filter((w) => !items.some((i) => i.id === w.id));
				if (!free.length) { list.createDiv({ cls: "m7-note", text: "Semua widget sudah tampil di beranda." }); return; }
				for (const w of free.sort((a, b) => Number(!(a.modes ?? ["learn", "clinic"]).includes(mode)) - Number(!(b.modes ?? ["learn", "clinic"]).includes(mode)))) {
					const r = list.createDiv("m7-gal-it");
					const ic = r.createDiv("m7-gal-ic"); setIcon(ic, w.icon);
					const t = r.createDiv("m7-gal-t");
					t.createDiv({ cls: "m7-gal-n", text: w.t });
					t.createDiv({ cls: "m7-gal-d", text: w.desc });
					if (w.modes && !w.modes.includes(mode)) t.createDiv({ cls: "m7-gal-m", text: "Paling cocok di mode " + (w.modes[0] === "clinic" ? "Klinis" : "Belajar") });
					btn(r, "is-primary is-sm", "Tambah", () => {
						const it: Item = { id: w.id, s: w.size };
						items.push(it); persist(); const c = cell(it);
						if (grid.hasClass("is-edit")) { const b = c.querySelector(".m7-body") as (HTMLElement & { inert: boolean }) | null; if (b) b.inert = true; }
						barTxt(); schedule(); draw();
						list.querySelector<HTMLButtonElement>("button")?.focus();
						new Notice(w.t + " ditambahkan ke beranda");
					}, "plus");
				}
			};
			draw();
		});
	}
	function presets() {
		dsDrawer(h.contentEl, "Preset beranda", (body, close) => {
			body.addClass("m7-gal");
			body.createDiv({ cls: "m7-note", text: "Preset mengganti susunan widget pada mode dan bentuk layar ini. Anda tetap bisa menyesuaikannya lagi." });
			const list = body.createDiv("m7-pre-list");
			for (const p of o.presets) {
				const b = list.createEl("button", { cls: "m7-pre" + (p.mode !== mode ? " is-other" : ""), attr: { type: "button" } });
				const ic = b.createDiv("m7-pre-ic"); setIcon(ic, p.icon);
				const t = b.createDiv("m7-pre-t");
				t.createDiv({ cls: "m7-pre-n", text: p.t });
				t.createDiv({ cls: "m7-pre-d", text: p.desc });
				const mini = t.createDiv({ cls: "m7-pre-mini", attr: { "aria-hidden": "true" } });
				for (const [id, s] of p.items.slice(0, 9)) mini.createSpan({ cls: "is-" + s, attr: { title: reg.get(id)?.t ?? id } });
				b.onclick = () => {
					if (p.mode !== mode) h.app.saveLocalStorage("medpro-6-space", p.mode);
					S.lay[p.mode + ":" + formKey(h)] = p.items.filter(([id]) => reg.has(id)).map(([id, s]) => ({ id, s }));
					h.plugin.requestSave(); close(); reopenEdit = Date.now() + 2500; h.renderPage();
					new Notice("Preset “" + p.t + "” dipasang");
				};
			}
		});
	}
	function styleDrawer() {
		dsDrawer(h.contentEl, "Gaya beranda", (body) => {
			body.addClass("m7-gal m7-style");
			body.createDiv({ cls: "m7-lbl", text: "Latar sapaan" });
			const sw = body.createDiv({ cls: "m7-swatches", attr: { role: "radiogroup", "aria-label": "Latar sapaan" } });
			for (const [id, label, bg] of WALLS) {
				const b = sw.createEl("button", { cls: "m7-sw", attr: { type: "button", role: "radio", "aria-checked": String(S.st.wall === id), "aria-label": label, title: label } });
				b.createSpan({ cls: "m7-sw-c" }).style.background = bg;
				b.createSpan({ text: label });
				b.onclick = () => { S.st.wall = id; h.plugin.requestSave(); applyStyle(el, S.st); sw.querySelectorAll(".m7-sw").forEach((x) => x.setAttr("aria-checked", String(x === b))); };
			}
			const seg = (title: string, opts: [string, string][], get: () => string, set: (v: string) => void) => {
				body.createDiv({ cls: "m7-lbl", text: title });
				const r = body.createDiv({ cls: "m7-seg", attr: { role: "radiogroup", "aria-label": title } });
				for (const [v, l] of opts) {
					const b = r.createEl("button", { cls: "m7-seg-b", text: l, attr: { type: "button", role: "radio", "aria-checked": String(get() === v) } });
					b.onclick = () => { set(v); h.plugin.requestSave(); applyStyle(el, S.st); schedule(); r.querySelectorAll("button").forEach((x) => x.setAttr("aria-checked", String(x === b))); };
				}
			};
			seg("Kerapatan", [["lega", "Lega"], ["ringkas", "Ringkas"]], () => S.st.dens, (v) => (S.st.dens = v as Style["dens"]));
			seg("Sudut kartu", [["bulat", "Bulat"], ["tegas", "Tegas"]], () => S.st.rad, (v) => (S.st.rad = v as Style["rad"]));
			seg("Ringkasan angka di sapaan", [["1", "Tampilkan"], ["0", "Sembunyikan"]], () => (S.st.chips ? "1" : "0"), (v) => { S.st.chips = v === "1"; chipRow.empty(); if (S.st.chips) for (const c of o.chips(ctx)) chip(chipRow, c); });
			body.createDiv({ cls: "m7-lbl", text: "Nama panggilan di sapaan" });
			const inp = body.createEl("input", { cls: "m7-input", type: "text", attr: { placeholder: "Contoh: Wira (kosongkan untuk memakai nama profil)", maxlength: "40", "aria-label": "Nama panggilan" } });
			inp.value = S.st.nick;
			inp.onchange = () => { S.st.nick = inp.value.trim(); h.plugin.requestSave(); };
			body.createDiv({ cls: "m7-note", text: "Tata letak disimpan terpisah untuk mode Belajar/Klinis serta untuk HP dan layar lebar, lalu ikut tersinkron bersama data plugin." });
		});
	}
}

function chip(row: HTMLElement, c: Chip) {
	const b = row.createEl(c.go ? "button" : "div", { cls: "m7-chip" + (c.tone ? " is-" + c.tone : ""), attr: { role: "listitem" } });
	if (c.go) { b.setAttr("type", "button"); b.onclick = c.go; }
	icon(b, c.icon);
	const v = b.createSpan({ cls: "m7-chip-v", text: typeof c.value === "string" ? c.value : "…" });
	b.createSpan({ cls: "m7-chip-l", text: c.label });
	if (typeof c.value !== "string") void c.value.then((x) => v.setText(x)).catch(() => v.setText("–"));
}

function applyStyle(el: HTMLElement, st: Style) {
	for (const [id] of WALLS) el.removeClass("m7-wall-" + id);
	el.addClass("m7-wall-" + (WALLS.some(([w]) => w === st.wall) ? st.wall : "aurora"));
	el.toggleClass("m7-dense", st.dens === "ringkas");
	el.toggleClass("m7-sharp", st.rad === "tegas");
}

/** Widget catatan cepat: tersimpan otomatis di data plugin; bisa dipindah ke catatan Obsidian. */
export function noteWidget(h: HubView, host: HTMLElement) {
	const s = store(h, "home7note", () => ({ txt: "", upd: 0 }));
	const card = host.createDiv("m7-card m7-note-card");
	const head = card.createDiv("m7-card-h");
	icon(head, "sticky-note");
	head.createSpan({ cls: "m7-card-t", text: "Catatan cepat" });
	const st = head.createSpan({ cls: "m7-card-s", text: s.upd ? "Tersimpan" : "" });
	const ta = card.createEl("textarea", { cls: "m7-note-ta", attr: { rows: "5", placeholder: "Tulis pengingat, daftar tugas jaga, atau ide belajar…", "aria-label": "Catatan cepat" } });
	ta.value = s.txt;
	let t = 0;
	ta.oninput = () => { st.setText("Menyimpan…"); window.clearTimeout(t); t = window.setTimeout(() => { s.txt = ta.value; s.upd = Date.now(); h.plugin.requestSave(); st.setText("Tersimpan"); }, 500); };
	const row = card.createDiv("m7-card-a");
	btn(row, "is-soft is-sm", "Simpan ke catatan", async () => {
		const txt = ta.value.trim(); if (!txt) { new Notice("Catatan masih kosong"); return; }
		const dir = normalizePath((h.plugin.data.settings.noteFolder || "MedPro") + "/Catatan");
		const path = normalizePath(dir + "/Catatan cepat.md");
		const v = h.plugin.app.vault;
		try {
			if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir).catch(() => undefined);
			const line = `\n## ${new Date().toLocaleString("id-ID")}\n${txt}\n`;
			const f = v.getAbstractFileByPath(path);
			if (f && "extension" in f) await v.append(f as never, line); else await v.create(path, "# Catatan cepat MedPro\n" + line);
			new Notice("Disimpan ke " + path);
		} catch (e) { new Notice("Gagal menyimpan: " + (e as Error).message); }
	}, "file-down");
	btn(row, "is-ghost is-sm", "Bersihkan", () => { ta.value = ""; s.txt = ""; s.upd = Date.now(); h.plugin.requestSave(); st.setText("Tersimpan"); }, "eraser");
}

/** Kartu pembungkus sederhana dengan judul untuk widget baru. */
export function wCard(host: HTMLElement, o: { title: string; icon: string; sub?: string; go?: { label: string; on: () => void } }): HTMLElement {
	const card = host.createDiv("m7-card");
	const head = card.createDiv("m7-card-h");
	icon(head, o.icon);
	head.createSpan({ cls: "m7-card-t", text: o.title });
	if (o.sub) head.createSpan({ cls: "m7-card-s", text: o.sub });
	if (o.go) { const g = btn(head, "is-ghost is-sm m7-card-go", o.go.label, o.go.on, "arrow-up-right", false); g.title = o.go.label; }
	return card.createDiv("m7-card-b");
}

export const goTo = (h: HubView, p: Page) => () => h.navigate(p);
