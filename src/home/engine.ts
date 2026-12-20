/**
 * MedPro 8 — mesin beranda: kisi 12 kolom dengan tinggi menyesuaikan isi (susun rapat), mode sunting
 * (seret, ubah lebar, sembunyikan, tambah, preset). Tata letak disimpan per mode kerja (Belajar/Klinis) dan per bentuk
 * layar di penyimpanan yang sama dengan 7.0 ("home7"), jadi susunan lama pengguna tetap terbaca.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { med } from "../medis";
import { homeMode, setHomeMode, type WorkMode } from "../shell/mode";
import { dsDrawer, dsToast } from "../ui/ds";
import { btn, empty, ib, icon, seg } from "../ui/kit8";
import { ALIAS, HOME_PRESETS, presetItems } from "./presets";

export type Size = "s" | "m" | "l" | "xl";
export interface Ctx { hub: HubView; mode: WorkMode; clinic: boolean; narrow: boolean }
export interface Widget { id: string; t: string; icon: string; desc: string; color?: string; modes?: WorkMode[]; size: Size; sizes?: Size[]; /** selalu selebar layar di HP */ full?: boolean; render: (host: HTMLElement, ctx: Ctx) => void }
export interface Stat { icon: string; label: string; value: string | Promise<string>; go: () => void; color?: string }
type Item = { id: string; s: Size };
interface HomeStore { v: number; lay: Record<string, Item[]>; st: { wall: string; dens: string; rad: string; nick: string; chips: boolean } }
const SIZES: Size[] = ["s", "m", "l", "xl"];
const SZ: Record<Size, [string, string]> = { s: ["¼", "Seperempat"], m: ["⅓", "Sepertiga"], l: ["½", "Setengah"], xl: ["1", "Penuh"] };
let reopen = 0; // buka lagi mode sunting setelah halaman digambar ulang (preset, atur ulang, ganti mode)
export const homeStore = (h: HubView) => store<HomeStore>(h, "home7", () => ({ v: 1, lay: {}, st: { wall: "polos", dens: "ringkas", rad: "bulat", nick: "", chips: true } }));
const form = (h: HubView) => (h.contentEl.hasClass("mp-narrow") ? "hp" : "lebar");

/** Pasang preset beranda pada bentuk layar ini (dipakai galeri preset & Pusat tampilan). */
export function applyHomePreset(h: HubView, id: string) {
	const p = HOME_PRESETS.find((x) => x.id === id); if (!p) return;
	homeStore(h).lay[p.mode + ":" + form(h)] = presetItems(p, form(h) === "hp").map(([i, s]) => ({ id: i, s })); h.plugin.requestSave();
}

export function renderHome(h: HubView, el: HTMLElement, o: { widgets: Widget[]; stats: (c: Ctx) => Stat[]; notices: (host: HTMLElement, c: Ctx) => void }) {
	const S = homeStore(h), mode = homeMode(h), narrow = form(h) === "hp", ctx: Ctx = { hub: h, mode, clinic: mode === "clinic", narrow };
	const key = mode + ":" + form(h), reg = new Map(o.widgets.map((w) => [w.id, w]));
	const base = () => presetItems(HOME_PRESETS.find((p) => p.mode === mode && p.def)!, narrow).map(([id, s]) => ({ id, s }));
	let items: Item[] = []; const seen = new Set<string>();
	for (const it of S.lay[key] ?? base()) { const id = ALIAS[it.id] ?? it.id; if (reg.has(id) && SIZES.includes(it.s) && !seen.has(id)) { seen.add(id); items.push({ id, s: it.s }); } }
	const persist = () => { S.lay[key] = items.map((i) => ({ ...i })); h.plugin.requestSave(); };
	el.addClass("mph");

	// ------------------------------------------------------------ sapaan satu baris
	const top = el.createDiv("mph-top"), hi = top.createDiv("mph-hi"), now = new Date(), hr = now.getHours();
	const raw = (S.st.nick || med(h.plugin).doc?.name || "").trim().replace(/^dr\.?\s+/i, "").split(/[\s,]+/)[0];
	hi.createEl("h1", { text: `${hr < 11 ? "Selamat pagi" : hr < 15 ? "Selamat siang" : hr < 18 ? "Selamat sore" : "Selamat malam"}${raw ? ", " + (S.st.nick ? raw : "dr. " + raw) : ""}` });
	hi.createDiv({ cls: "mph-date", text: now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	if (S.st.chips) {
		const r = top.createDiv({ cls: "mph-stats", attr: { role: "list" } });
		for (const c of o.stats(ctx)) {
			const b = r.createEl("button", { cls: "mph-stat", attr: { type: "button", role: "listitem" } }); if (c.color) b.style.setProperty("--mp-mod", c.color); icon(b, c.icon, 17);
			const v = b.createSpan({ cls: "mph-stat-v", text: typeof c.value === "string" ? c.value : "…" }); b.createSpan({ cls: "mph-stat-l", text: c.label }); b.onclick = c.go; if (typeof c.value !== "string") void c.value.then((x) => v.setText(x)).catch(() => v.setText("–"));
		}
	}
	const act = top.createDiv("mph-act");
	if (narrow) seg(act, [["learn", "Belajar", "toga"], ["clinic", "Klinis", "stetoskop"]] as const, mode, (v) => { setHomeMode(h, v); h.renderPage(); }, "Mode kerja");
	const edit = ib(act, "sliders-horizontal", "Atur beranda", () => setEdit(!grid.hasClass("is-edit")), { on: false });
	const nt = el.createDiv("mph-notices"); o.notices(nt, ctx); if (!nt.childElementCount) nt.remove();

	// ------------------------------------------------------------ bilah sunting
	const bar = el.createDiv({ cls: "mph-bar", attr: { role: "toolbar", "aria-label": "Atur beranda" } }); const lbl = bar.createSpan("mph-bar-t"); const A = bar.createDiv("mph-bar-a");
	const barTxt = () => lbl.setText(`${ctx.clinic ? "Klinis" : "Belajar"}, ${narrow ? "tata letak HP" : "layar lebar"}: ${items.length} widget`);
	btn(A, "Tambah widget", "plus", () => gallery(), "soft", { sm: true }); btn(A, "Preset", "layout-template", () => presets(), "", { sm: true });
	btn(A, "Atur ulang", "rotate-ccw", () => { const prev = items; items = base(); persist(); reopen = Date.now() + 2500; h.renderPage(); dsToast(h.contentEl, "Beranda kembali ke susunan awal", { action: { label: "Urungkan", on: () => { S.lay[key] = prev; h.plugin.requestSave(); h.renderPage(); } } }); }, "ghost", { sm: true });
	btn(A, "Selesai", "check", () => setEdit(false), "primary", { sm: true });

	// ------------------------------------------------------------ kisi
	const grid = el.createDiv({ cls: "mph-grid", attr: { "aria-label": "Widget beranda" } }), cells = new Map<string, HTMLElement>();
	let raf = 0; const ro = new ResizeObserver(() => sched()); const sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; layout(); }); };
	const layout = () => {
		if (!grid.isConnected) { ro.disconnect(); return; } const cs = getComputedStyle(grid), gap = parseFloat(cs.columnGap) || 12, ROW = 4;
		const H = (Array.from(grid.children) as HTMLElement[]).map((c) => { const b = c.querySelector<HTMLElement>(":scope > .mph-b"); return [c, (b?.offsetHeight ?? 0) + (c.querySelector<HTMLElement>(":scope > .mph-tools")?.offsetHeight ?? 0)] as const; });
		for (const [c, hh] of H) c.style.gridRowEnd = "span " + Math.max(1, Math.ceil((hh + gap) / ROW));
	};
	function cell(it: Item) {
		const w = reg.get(it.id)!, c = grid.createDiv({ cls: `mph-w is-${it.s}` + (w.full ? " is-full" : ""), attr: { "data-w": it.id } }); if (w.color) c.style.setProperty("--mp-mod", w.color); cells.set(it.id, c); tools(c, it, w);
		const b = c.createDiv("mph-b"); try { w.render(b, ctx); } catch (e) { console.error("MedPro widget", it.id, e); b.empty(); empty(b, "triangle-alert", `${w.t} gagal dimuat`, String((e as Error).message ?? e).slice(0, 120)); }
		const chk = () => c.toggleClass("is-empty", !b.childElementCount); chk(); new MutationObserver(chk).observe(b, { childList: true }); ro.observe(b); return c;
	}
	function tools(c: HTMLElement, it: Item, w: Widget) {
		const t = c.createDiv({ cls: "mph-tools", attr: { role: "group", "aria-label": "Atur " + w.t } });
		const g = t.createEl("button", { cls: "mph-grip", attr: { type: "button", "aria-label": `Seret untuk memindah ${w.t}, atau tekan tombol panah`, title: "Seret untuk memindah" } }); icon(g, "grip-vertical"); t.createSpan({ cls: "mph-tools-t", text: w.t });
		const ok = w.sizes ?? SIZES; if (!narrow && ok.length > 1) { const z = t.createDiv({ cls: "mph-sz", attr: { role: "radiogroup", "aria-label": "Lebar" } }); for (const s of ok) { const b = z.createEl("button", { cls: s === it.s ? "is-on" : "", text: SZ[s][0], attr: { type: "button", role: "radio", "aria-checked": String(s === it.s), "aria-label": SZ[s][1], title: SZ[s][1] } }); b.onclick = () => { const cur = items.find((x) => x.id === it.id)!; c.removeClass("is-" + cur.s); cur.s = s; c.addClass("is-" + s); z.querySelectorAll("button").forEach((x) => { x.toggleClass("is-on", x === b); x.setAttr("aria-checked", String(x === b)); }); persist(); sched(); }; } }
		ib(t, "eye-off", "Sembunyikan " + w.t, () => { const i = items.findIndex((x) => x.id === it.id); const gone = items.splice(i, 1)[0]; cells.delete(it.id); c.remove(); persist(); barTxt(); sched(); dsToast(h.contentEl, w.t + " disembunyikan", { action: { label: "Urungkan", on: () => { items.splice(i, 0, gone); persist(); reopen = Date.now() + 2500; h.renderPage(); } } }); });
		g.onkeydown = (e) => { const d = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0; if (!d) return; e.preventDefault(); const sib = d < 0 ? c.previousElementSibling : c.nextElementSibling; if (!sib) return; grid.insertBefore(d < 0 ? c : sib, d < 0 ? sib : c); sync(); g.focus(); c.scrollIntoView({ block: "nearest" }); };
		g.onpointerdown = (e) => drag(e, c, g);
	}
	const sync = () => { const ord = (Array.from(grid.children) as HTMLElement[]).map((c) => c.dataset.w); items.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)); persist(); sched(); };
	function drag(e: PointerEvent, c: HTMLElement, g: HTMLElement) {
		if (e.button !== 0 && e.pointerType === "mouse") return; e.preventDefault(); c.addClass("is-drag"); grid.addClass("is-dragging");
		const sc = grid.closest<HTMLElement>(".mp-main"); let vy = 0, loop = 0, x0 = e.clientX, y0 = e.clientY;
		const hit = () => { const t = (document.elementFromPoint(x0, y0) as HTMLElement | null)?.closest<HTMLElement>(".mph-w"); if (!t || t === c || t.parentElement !== grid) return; const k = Array.from(grid.children); grid.insertBefore(c, k.indexOf(c) < k.indexOf(t) ? t.nextElementSibling : t); layout(); };
		const step = () => { if (vy && sc) { sc.scrollTop += vy; hit(); } loop = requestAnimationFrame(step); }; loop = requestAnimationFrame(step);
		const move = (ev: PointerEvent) => { x0 = ev.clientX; y0 = ev.clientY; const r = sc?.getBoundingClientRect(); vy = r ? (y0 < r.top + 64 ? -12 : y0 > r.bottom - 64 ? 12 : 0) : 0; hit(); };
		// didengarkan di window: memindah sel di DOM melepas pointer capture dari pegangan
		const up = () => { cancelAnimationFrame(loop); window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", up, true); c.removeClass("is-drag"); grid.removeClass("is-dragging"); sync(); g.focus({ preventScroll: true }); };
		window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
	}
	function setEdit(on: boolean) {
		grid.toggleClass("is-edit", on); el.toggleClass("is-editing", on); edit.setAttr("aria-pressed", String(on)); for (const c of cells.values()) (c.querySelector(":scope > .mph-b") as HTMLElement & { inert: boolean }).inert = on; barTxt(); sched(); if (on) A.querySelector("button")?.focus({ preventScroll: true });
	}
	for (const it of items) cell(it); layout(); sched(); if (!items.length) empty(grid, "layout-grid", "Beranda kosong", "Tambahkan widget yang Anda perlukan.", { label: "Tambah widget", icon: "plus", on: () => gallery() });
	if (Date.now() < reopen) { reopen = 0; setEdit(true); }

	// ------------------------------------------------------------ galeri & preset
	function gallery() {
		dsDrawer(h.contentEl, "Tambah widget", (b) => {
			const L = b.createDiv("mph-gal"); const draw = () => {
				L.empty(); const free = o.widgets.filter((w) => !items.some((i) => i.id === w.id)).sort((a, c) => Number(!!a.modes && !a.modes.includes(mode)) - Number(!!c.modes && !c.modes.includes(mode)));
				if (!free.length) { empty(L, "circle-check", "Semua widget sudah tampil"); return; }
				for (const w of free) { const r = L.createDiv("mph-gal-i"); if (w.color) r.style.setProperty("--mp-mod", w.color); icon(r, w.icon, 20); const t = r.createDiv("mph-gal-t"); t.createDiv({ text: w.t }); t.createDiv({ cls: "mph-gal-d", text: w.desc }); btn(r, "Tambah", "", () => { const it: Item = { id: w.id, s: w.size }; items.push(it); persist(); if (items.length === 1) { h.renderPage(); return; } const c = cell(it); if (grid.hasClass("is-edit")) (c.querySelector(".mph-b") as HTMLElement & { inert: boolean }).inert = true; barTxt(); sched(); draw(); }, "soft", { sm: true }); }
			}; draw();
		});
	}
	function presets() {
		dsDrawer(h.contentEl, "Preset beranda", (b, close) => {
			b.createDiv({ cls: "mpu-hint", text: "Preset mengganti susunan widget untuk mode dan bentuk layar ini. Setelah itu tetap bisa disesuaikan." }); const L = b.createDiv("mph-gal");
			for (const p of HOME_PRESETS) { const x = L.createEl("button", { cls: "mph-pre", attr: { type: "button" } }); icon(x, p.icon, 20); const t = x.createDiv("mph-gal-t"); t.createDiv({ text: `${p.t}${p.mode !== mode ? ` (${p.mode === "clinic" ? "Klinis" : "Belajar"})` : ""}` }); t.createDiv({ cls: "mph-gal-d", text: p.desc }); const m = t.createDiv({ cls: "mph-mini", attr: { "aria-hidden": "true" } }); for (const [, s] of p.items.slice(0, 10)) m.createSpan({ cls: "is-" + s }); x.onclick = () => { if (p.mode !== mode) setHomeMode(h, p.mode); applyHomePreset(h, p.id); close(); reopen = Date.now() + 2500; h.renderPage(); dsToast(h.contentEl, `Preset “${p.t}” dipasang`, { kind: "success" }); }; }
			const n = b.createDiv("mph-nick"); n.createEl("label", { text: "Nama panggilan di sapaan", attr: { for: "mph-nick" } }); const i = n.createEl("input", { type: "text", attr: { id: "mph-nick", placeholder: "Kosongkan untuk memakai nama profil", maxlength: "40" } }); i.value = S.st.nick; i.onchange = () => { S.st.nick = i.value.trim(); h.plugin.requestSave(); };
			const c = n.createEl("label", { cls: "mph-chk" }); const k = c.createEl("input", { type: "checkbox" }); k.checked = S.st.chips; c.createSpan({ text: "Tampilkan ringkasan angka di samping sapaan" }); k.onchange = () => { S.st.chips = k.checked; h.plugin.requestSave(); };
		});
	}
}
