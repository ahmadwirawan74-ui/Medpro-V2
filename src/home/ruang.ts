/**
 * "Ruang kerja saya" — bagian opsional di beranda 5.13: widget yang dipilih sendiri dalam kisi 12 kolom.
 * Kosong secara bawaan, jadi beranda tetap persis seperti aslinya sampai pengguna menambahkan sesuatu.
 * Mode sunting: seret (atau panah), ubah lebar, tumpuk, sembunyikan, tambah dari galeri, urungkan/ulangi, kunci, ekspor/impor.
 * Disimpan per mode kerja & bentuk layar di penyimpanan yang sama dengan 7.x ("home7"); susunan lama tidak dihapus dan bisa dipasang lagi.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { homeMode, setHomeMode, type WorkMode } from "../shell/mode";
import { dsDrawer, dsToast } from "../ui/ds";
import { btn, empty, ib, icon } from "../ui/kit8";
import { tile } from "../ui/ikon";
import { ALIAS, HOME_PRESETS, presetItems, STACK_LABEL } from "./presets";
import { saatLepas } from "../ui/lepas";

export type Size = "xs" | "s" | "m" | "w5" | "l" | "w7" | "xl";
export type Cat = "esensial" | "belajar" | "klinis" | "referensi" | "interaktif" | "produktif" | "statistik" | "hiburan";
export const CATS: [Cat, string][] = [["esensial", "Esensial"], ["belajar", "Belajar"], ["klinis", "Klinis"], ["referensi", "Referensi medis"], ["interaktif", "Interaktif"], ["produktif", "Produktivitas"], ["statistik", "Statistik"], ["hiburan", "Hiburan"]];
export interface Ctx { hub: HubView; mode: WorkMode; clinic: boolean; narrow: boolean }
export interface Widget {
	id: string; t: string; icon: string; desc: string; color?: string; modes?: WorkMode[]; size: Size; sizes?: Size[];
	/** selalu selebar layar di HP */ full?: boolean;
	/** kategori galeri, ikon ubin, data yang dibutuhkan, widget baru 7.4 */ cat?: Cat; tile?: string; need?: string; baru?: boolean;
	/** peringatan klinis: tidak boleh disembunyikan di dalam tumpukan */ alert?: boolean;
	render: (host: HTMLElement, ctx: Ctx) => void;
}
/** Satu sel beranda. k = isi tumpukan (≥ 2 widget), i = kartu yang tampil. */
export type Item = { id: string; s: Size; k?: string[]; i?: number };
interface MyPreset { id: string; t: string; mode: WorkMode; items: Item[]; hp?: Item[] }
interface HomeStore {
	v: number; /** 1 = penyimpanan dibuat sejak 7.4 (pengguna baru) */ nu?: number; /** susunan beranda 7.x (disimpan apa adanya) */ lay: Record<string, Item[]>; mine?: MyPreset[];
	/** ruang kerja per mode:bentuk layar, bagian beranda yang disembunyikan */ rk?: Record<string, Item[]>; hide?: string[];
	st: { wall: string; dens: string; rad: string; nick: string; chips: boolean; lock?: boolean; skin?: string; rot?: number; tgt?: Record<string, number> };
}
const SIZES: Size[] = ["xs", "s", "m", "w5", "l", "w7", "xl"];
const SZ: Record<Size, [string, string]> = { xs: ["⅙", "Seperenam"], s: ["¼", "Seperempat"], m: ["⅓", "Sepertiga"], w5: ["5/12", "Lima perdua belas"], l: ["½", "Setengah"], w7: ["7/12", "Tujuh perdua belas"], xl: ["1", "Penuh"] };
/** salinan susunan saat mode sunting dibuka, per kunci layout; bertahan saat halaman digambar ulang selama sesi sunting (untuk tombol Batal) */
const SNAP = new Map<string, Item[]>();
let reopen = 0; // buka lagi mode sunting setelah halaman digambar ulang (preset, atur ulang, ganti mode)
const HIST = new Map<string, { u: Item[][]; r: Item[][] }>(); // urungkan/ulangi per kunci tata letak (sesi ini)
export const homeStore = (h: HubView) => store<HomeStore>(h, "home7", () => ({ v: 1, nu: 1, lay: {}, st: { wall: "polos", dens: "ringkas", rad: "bulat", nick: "", chips: true } }));
/** Bentuk layar dari lebar wadah Obsidian (bukan viewport): HP < 640 px (kelas mp-narrow), tablet < 1100 px. */
export const formOf = (h: HubView): "hp" | "tab" | "lebar" => (h.contentEl.hasClass("mp-narrow") ? "hp" : (h.lebar || 1200) < 1100 ? "tab" : "lebar");
const clone = (L: Item[]): Item[] => L.map((x) => ({ ...x, ...(x.k ? { k: [...x.k] } : {}) }));
let stkN = 0; const stkId = () => `stk${Date.now().toString(36)}${(stkN++).toString(36)}`;

/** Bersihkan daftar item: id dikenal, ukuran sah, tanpa ganda, tumpukan ≥ 2 widget tanpa peringatan klinis. */
export function cleanItems(raw: unknown, reg: Map<string, Widget>): Item[] {
	const out: Item[] = [], seen = new Set<string>(); if (!Array.isArray(raw)) return out;
	for (const r of raw as Item[]) {
		if (!r || typeof r !== "object") continue; const s = SIZES.includes(r.s) ? r.s : "m";
		if (Array.isArray(r.k)) {
			const k = r.k.map((x) => ALIAS[x] ?? x).filter((x) => typeof x === "string" && reg.has(x) && !reg.get(x)!.alert && !seen.has(x));
			k.forEach((x) => seen.add(x));
			if (k.length >= 2) out.push({ id: typeof r.id === "string" && r.id.startsWith("stk") ? r.id : stkId(), s, k, i: Math.min(Math.max(0, r.i ?? 0), k.length - 1) });
			else if (k.length === 1) out.push({ id: k[0], s });
			continue;
		}
		const id = ALIAS[r.id] ?? r.id; if (typeof id === "string" && reg.has(id) && !seen.has(id)) { seen.add(id); out.push({ id, s }); }
	}
	return out;
}

/** Pasang preset widget pada bentuk layar ini (dipakai galeri & Pusat tampilan). */
export function applyHomePreset(h: HubView, id: string) {
	const p = HOME_PRESETS.find((x) => x.id === id); if (!p) return;
	(homeStore(h).rk ??= {})[p.mode + ":" + formOf(h)] = presetItems(p, formOf(h) === "hp"); h.plugin.requestSave();
}

/** Gambar ruang kerja. `buka(true)` = langsung ke galeri (tombol "Sesuaikan beranda"). */
export function renderRuang(h: HubView, el: HTMLElement, widgets: Widget[]): { buka: () => void; jumlah: number } {
	const o = { widgets }, S = homeStore(h), mode = homeMode(h), form = formOf(h), narrow = form === "hp", ctx: Ctx = { hub: h, mode, clinic: mode === "clinic", narrow };
	const key = mode + ":" + form, reg = new Map(o.widgets.map((w) => [w.id, w])), RK = (S.rk ??= {});
	let items: Item[] = cleanItems(RK[key] ?? (form === "tab" ? RK[mode + ":lebar"] : undefined) ?? [], reg);
	const hist = HIST.get(key) ?? { u: [], r: [] }; HIST.set(key, hist);
	const persist = () => { RK[key] = clone(items); h.plugin.requestSave(); };
	/** Perubahan yang bisa diurungkan. */
	const change = (f: () => void) => { hist.u.push(clone(items)); if (hist.u.length > 40) hist.u.shift(); hist.r = []; f(); persist(); undoBtns(); };
	const restore = (L: Item[]) => { items = clone(L); persist(); reopen = Date.now() + 2500; h.renderPage(); };
	el.addClass("mp-ruang"); const used = (id: string) => items.some((i) => i.id === id || i.k?.includes(id)), kosong = () => el.toggleClass("is-kosong", !items.length && !el.hasClass("is-editing"));
	const top = el.createDiv("mp-ds-sec mp-ruang-h"), tl = top.createDiv("mp-ds-sec-l"); tl.createEl("h2", { cls: "mp-ds-sec-t", text: "Ruang kerja saya" });
	const act = top.createDiv("mp-ruang-a"), edit = ib(act, S.st.lock ? "lock" : "sliders-horizontal", S.st.lock ? "Susunan terkunci" : "Atur widget", () => setEdit(!grid.hasClass("is-edit")), { on: false });

	// ------------------------------------------------------------ bilah sunting
	const bar = el.createDiv({ cls: "mp-hw-bar", attr: { role: "toolbar", "aria-label": "Atur ruang kerja" } }); const lbl = bar.createSpan("mp-hw-bar-t"); const A = bar.createDiv("mp-hw-bar-a");
	const barTxt = () => lbl.setText(`${ctx.clinic ? "Klinis" : "Belajar"} · ${narrow ? "HP" : form === "tab" ? "tablet" : "layar lebar"} · ${items.length} widget`);
	btn(A, "Tambah widget", "plus", () => gallery(), "soft", { sm: true }); btn(A, "Preset & lainnya", "layout-template", () => presets(), "", { sm: true });
	const un = ib(A, "undo-2", "Urungkan (Ctrl+Z)", () => undo()), re = ib(A, "redo-2", "Ulangi (Ctrl+Y)", () => redo());
	function undoBtns() { un.disabled = !hist.u.length; re.disabled = !hist.r.length; }
	btn(A, "Batal", "x", () => { const s0 = SNAP.get(key); SNAP.delete(key); if (s0 && JSON.stringify(s0) !== JSON.stringify(items)) { hist.u.push(clone(items)); hist.r = []; items = clone(s0); persist(); h.renderPage(); dsToast(h.contentEl, "Perubahan dibatalkan", { action: { label: "Urungkan", on: () => { const p = hist.u.pop(); if (p) { items = clone(p); persist(); h.renderPage(); } } } }); } else setEdit(false); }, "ghost", { sm: true });
	btn(A, "Simpan", "check", () => { SNAP.delete(key); setEdit(false); kosong(); dsToast(h.contentEl, "Ruang kerja disimpan", { kind: "success" }); }, "primary", { sm: true });
	function undo() { const p = hist.u.pop(); if (!p) return; hist.r.push(clone(items)); restore(p); }
	function redo() { const p = hist.r.pop(); if (!p) return; hist.u.push(clone(items)); restore(p); }

	// ------------------------------------------------------------ kisi
	const grid = el.createDiv({ cls: "mp-hw-grid", attr: { "aria-label": "Widget dashboard" } }), cells = new Map<string, HTMLElement>();
	let raf = 0; const ro = new ResizeObserver(() => sched()); const sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; layout(); }); };
	const timers = new Set<number>(); const io = new IntersectionObserver((es) => { for (const e of es) (e.target as HTMLElement).toggleClass("is-vis", e.isIntersecting); });
	const cleanup = () => { ro.disconnect(); io.disconnect(); for (const t of timers) window.clearInterval(t); timers.clear(); window.removeEventListener("keydown", keys, true); };
	const layout = () => {
		if (!grid.isConnected) { cleanup(); return; } const cs = getComputedStyle(grid), gap = parseFloat(cs.columnGap) || 12, ROW = 4;
		// penempatan berbaris: urutan widget mengikuti susunan pengguna (kiri→kanan, lalu baris berikutnya) sehingga drag & drop dapat diprediksi;
		// tiap widget naik setinggi mungkin di kolom-kolomnya (pola "skyline"), jadi tidak ada celah besar di bawah widget pendek pada baris sebelumnya.
		const cells = Array.from(grid.children) as HTMLElement[]; for (const c of cells) c.style.gridColumn = c.style.gridRow = "";
		const info = cells.map((c) => { let hh = 0; for (const k of Array.from(c.children) as HTMLElement[]) if (!k.hasClass("mp-hw-tools") || grid.hasClass("is-edit")) hh += k.offsetHeight; const gs = getComputedStyle(c); const m = /span\s+(\d+)/.exec(gs.gridColumnStart + " " + gs.gridColumnEnd); return { c, span: Math.min(12, Math.max(1, m ? +m[1] : 12)), rows: Math.max(1, Math.ceil((hh + gap) / ROW)) }; });
		const sky = new Array<number>(12).fill(0), TOL = 8; let cur = 0;
		const topAt = (s0: number, n: number) => Math.max(...sky.slice(s0, s0 + n));
		for (const x of info) {
			// kandidat 1: lanjut dari posisi baris berjalan (urutan baca); kandidat 2: celah tertinggi yang muat (pola bento, mis. di samping widget tinggi)
			if (cur + x.span > 12) cur = 0; let s0 = cur, top = topAt(cur, x.span);
			for (let s = 0; s + x.span <= 12; s++) { const t = topAt(s, x.span); if (t + TOL < top) { top = t; s0 = s; } }
			x.c.style.gridColumn = `${s0 + 1} / span ${x.span}`; x.c.style.gridRow = `${top + 1} / span ${x.rows}`; for (let i = s0; i < s0 + x.span; i++) sky[i] = top + x.rows;
			cur = (s0 + x.span) % 12;
		}
	};
	const renderInto = (b: HTMLElement, w: Widget) => { b.empty(); try { w.render(b, ctx); } catch (e) { console.error("MedPro widget", w.id, e); b.empty(); empty(b, "triangle-alert", `${w.t} gagal dimuat`, String((e as Error).message ?? e).slice(0, 120)); } };
	function cell(it: Item) {
		if (it.k) return stackCell(it);
		const w = reg.get(it.id)!, c = grid.createDiv({ cls: `mp-hw-w is-${it.s}` + (w.full ? " is-full" : ""), attr: { "data-w": it.id } }); if (w.color) c.style.setProperty("--mp-mod", w.color); cells.set(it.id, c); tools(c, it, w.t);
		const b = c.createDiv("mp-hw-b"); renderInto(b, w);
		const chk = () => c.toggleClass("is-empty", !b.childElementCount); chk(); new MutationObserver(chk).observe(b, { childList: true }); ro.observe(b); io.observe(c); return c;
	}
	/** Tumpukan: satu posisi, beberapa widget; geser/tombol/titik; hanya kartu yang tampil yang digambar. */
	function stackCell(it: Item) {
		const ws = it.k!.map((id) => reg.get(id)!), c = grid.createDiv({ cls: `mp-hw-w mp-hw-stk is-${it.s}`, attr: { "data-w": it.id, role: "region", "aria-roledescription": "tumpukan widget" } }); cells.set(it.id, c);
		tools(c, it, STACK_LABEL(ws.map((w) => w.t)));
		const hd = c.createDiv("mp-hw-stk-h"), prev = ib(hd, "chevron-left", "Widget sebelumnya", () => show(cur - 1), { cls: "is-sm" }), dots = hd.createDiv({ cls: "mp-hw-stk-dots", attr: { role: "tablist" } }), next = ib(hd, "chevron-right", "Widget berikutnya", () => show(cur + 1), { cls: "is-sm" });
		const b = c.createDiv("mp-hw-b"); let cur = it.i ?? 0;
		const ds = ws.map((w, i) => { const d = dots.createEl("button", { cls: "mp-hw-stk-dot", attr: { type: "button", role: "tab", "aria-label": w.t, title: w.t } }); d.onclick = () => show(i); return d; });
		function show(i: number, user = true) {
			cur = (i + ws.length) % ws.length; const w = ws[cur]; if (w.color) c.style.setProperty("--mp-mod", w.color);
			ds.forEach((d, j) => { d.toggleClass("is-on", j === cur); d.setAttr("aria-selected", String(j === cur)); });
			b.addClass("is-swap"); renderInto(b, w); window.setTimeout(() => b.removeClass("is-swap"), 160);
			const live = items.find((x) => x.id === it.id); if (live && user) { live.i = cur; persist(); } sched();
		}
		prev.toggleClass("is-hide", ws.length < 2); next.toggleClass("is-hide", ws.length < 2);
		// geser horizontal (sentuh); tidak mengganggu gulir vertikal
		let x0 = 0, y0 = 0, tid = -1;
		b.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; x0 = e.clientX; y0 = e.clientY; tid = e.pointerId; }, { passive: true });
		b.addEventListener("pointerup", (e) => { if (e.pointerId !== tid) return; tid = -1; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) > 56 && Math.abs(dy) < 40 && !grid.hasClass("is-edit")) show(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
		c.addEventListener("keydown", (e) => { if ((e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) return; if (e.key === "ArrowRight" && e.altKey) show(cur + 1); if (e.key === "ArrowLeft" && e.altKey) show(cur - 1); });
		// rotasi otomatis opsional: berhenti saat disentuh, difokus, diketik, atau tidak terlihat
		const rot = S.st.rot ?? 0;
		if (rot > 0 && ws.length > 1) { const t = window.setInterval(() => { if (!c.isConnected) { window.clearInterval(t); return; } if (grid.hasClass("is-edit") || !c.hasClass("is-vis") || c.matches(":hover, :focus-within") || document.hidden) return; show(cur + 1, false); }, rot * 1000); timers.add(t); }
		show(cur, false); ro.observe(b); io.observe(c); return c;
	}
	function tools(c: HTMLElement, it: Item, title: string) {
		const t = c.createDiv({ cls: "mp-hw-tools", attr: { role: "group", "aria-label": "Atur " + title } });
		const g = t.createEl("button", { cls: "mp-hw-grip", attr: { type: "button", "aria-label": `Seret untuk memindah ${title}, atau tekan tombol panah`, title: "Seret untuk memindah" } }); icon(g, "grip-vertical"); t.createSpan({ cls: "mp-hw-tools-t", text: title });
		const ok = it.k ? SIZES.filter((s) => s !== "xs") : reg.get(it.id)?.sizes ?? SIZES;
		if (!narrow && ok.length > 1) { const z = t.createDiv({ cls: "mp-hw-sz", attr: { role: "radiogroup", "aria-label": "Lebar" } }); for (const s of ok) { const b = z.createEl("button", { cls: s === it.s ? "is-on" : "", text: SZ[s][0], attr: { type: "button", role: "radio", "aria-checked": String(s === it.s), "aria-label": SZ[s][1], title: SZ[s][1] } }); b.onclick = () => { const cur = items.find((x) => x.id === it.id)!; change(() => { c.removeClass("is-" + cur.s); cur.s = s; c.addClass("is-" + s); }); z.querySelectorAll("button").forEach((x) => { x.toggleClass("is-on", x === b); x.setAttr("aria-checked", String(x === b)); }); sched(); }; } }
		if (it.k) ib(t, "ungroup", "Pisahkan tumpukan", () => { const i = items.findIndex((x) => x.id === it.id); change(() => { items.splice(i, 1, ...it.k!.map((id) => ({ id, s: reg.get(id)?.size ?? it.s }))); }); restore(items); });
		else if (!reg.get(it.id)?.alert) ib(t, "layers", "Tumpuk dengan widget berikutnya", () => stackWithNext(it.id));
		ib(t, "eye-off", "Sembunyikan " + title, () => { const i = items.findIndex((x) => x.id === it.id); change(() => { items.splice(i, 1); }); cells.delete(it.id); c.remove(); barTxt(); kosong(); sched(); dsToast(h.contentEl, title + " disembunyikan", { action: { label: "Urungkan", on: () => undo() } }); });
		g.onkeydown = (e) => { const d = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0; if (!d) return; e.preventDefault(); const sib = d < 0 ? c.previousElementSibling : c.nextElementSibling; if (!sib) return; grid.insertBefore(d < 0 ? c : sib, d < 0 ? sib : c); sync(); g.focus(); c.scrollIntoView({ block: "nearest" }); };
		g.onpointerdown = (e) => drag(e, c, g);
	}
	function stackWithNext(id: string) {
		const i = items.findIndex((x) => x.id === id), nx = items.slice(i + 1).find((x) => !reg.get(x.id)?.alert || x.k);
		if (i < 0 || !nx) { dsToast(h.contentEl, "Tidak ada widget berikutnya yang bisa ditumpuk", { kind: "info" }); return; }
		change(() => { const me = items[i]; if (nx.k) { nx.k.unshift(me.id); nx.i = 0; } else { const j = items.indexOf(nx); items[j] = { id: stkId(), s: nx.s === "xs" ? "s" : nx.s, k: [me.id, nx.id], i: 0 }; } items.splice(i, 1); });
		restore(items); dsToast(h.contentEl, "Widget ditumpuk. Geser atau pakai tombol ‹ › untuk berpindah.", { action: { label: "Urungkan", on: () => undo() } });
	}
	const sync = () => { const ord = (Array.from(grid.children) as HTMLElement[]).map((c) => c.dataset.w); const before = clone(items); items.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)); if (JSON.stringify(before) !== JSON.stringify(items)) { hist.u.push(before); hist.r = []; undoBtns(); } persist(); sched(); };
	function drag(e: PointerEvent, c: HTMLElement, g: HTMLElement) {
		if (e.button !== 0 && e.pointerType === "mouse") return; e.preventDefault(); c.addClass("is-drag"); grid.addClass("is-dragging");
		const sc = grid.closest<HTMLElement>(".mp-main"); let vy = 0, loop = 0, x0 = e.clientX, y0 = e.clientY;
		const hit = () => { const t = (document.elementFromPoint(x0, y0) as HTMLElement | null)?.closest<HTMLElement>(".mp-hw-w"); if (!t || t === c || t.parentElement !== grid) return; const k = Array.from(grid.children); grid.insertBefore(c, k.indexOf(c) < k.indexOf(t) ? t.nextElementSibling : t); layout(); };
		const step = () => { if (vy && sc) { sc.scrollTop += vy; hit(); } loop = requestAnimationFrame(step); }; loop = requestAnimationFrame(step);
		const move = (ev: PointerEvent) => { x0 = ev.clientX; y0 = ev.clientY; const r = sc?.getBoundingClientRect(); vy = r ? (y0 < r.top + 64 ? -12 : y0 > r.bottom - 64 ? 12 : 0) : 0; hit(); };
		// didengarkan di window: memindah sel di DOM melepas pointer capture dari pegangan
		const up = () => { cancelAnimationFrame(loop); window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", up, true); c.removeClass("is-drag"); grid.removeClass("is-dragging"); sync(); g.focus({ preventScroll: true }); };
		window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
	}
	function keys(e: KeyboardEvent) {
		if (!grid.isConnected) { cleanup(); return; } if (!grid.hasClass("is-edit") || (e.target as HTMLElement).closest("input,textarea,select,[role=dialog]") || h.contentEl.querySelector(".mp-ds-drawer") || document.querySelector(".modal-container")) return; // laci/dialog menangani tombolnya sendiri
		const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); } else if ((e.ctrlKey || e.metaKey) && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); } else if (k === "escape") { e.preventDefault(); setEdit(false); }
	}
	window.addEventListener("keydown", keys, true); saatLepas(grid, cleanup);
	let fromReopen = false;
	function setEdit(on: boolean) {
		if (on && S.st.lock) { dsToast(h.contentEl, "Susunan ruang kerja terkunci", { action: { label: "Buka kunci", on: () => { S.st.lock = false; h.plugin.requestSave(); h.renderPage(); } } }); return; }
		if (on && !grid.hasClass("is-edit") && !(SNAP.has(key) && fromReopen)) SNAP.set(key, clone(items)); if (!on) SNAP.delete(key);
		grid.toggleClass("is-edit", on); el.toggleClass("is-editing", on); kosong(); edit.setAttr("aria-pressed", String(on));
		for (const c of cells.values()) { const b = c.querySelector(":scope > .mp-hw-b") as HTMLElement | null; if (b) { if (on) b.setAttr("inert", ""); else b.removeAttribute("inert"); } }
		barTxt(); undoBtns(); sched(); if (on) A.querySelector("button")?.focus({ preventScroll: true });
	}
	// tekan lama (sentuh) untuk masuk mode sunting; tombol "Sesuaikan dashboard" tetap ada untuk yang tidak memakai gestur
	let lp = 0, lx = 0, ly = 0;
	grid.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" || grid.hasClass("is-edit")) return; lx = e.clientX; ly = e.clientY; lp = window.setTimeout(() => { lp = 0; setEdit(true); navigator.vibrate?.(12); }, 560); }, { passive: true });
	const lpStop = (e: PointerEvent) => { if (lp && (e.type !== "pointermove" || Math.hypot(e.clientX - lx, e.clientY - ly) > 10)) { window.clearTimeout(lp); lp = 0; } };
	for (const ev of ["pointerup", "pointercancel", "pointermove"] as const) grid.addEventListener(ev, lpStop, { passive: true });

	for (const it of items) cell(it); layout(); sched(); kosong();
	if (Date.now() < reopen) { reopen = 0; fromReopen = true; setEdit(true); fromReopen = false; }

	// ------------------------------------------------------------ galeri widget
	function addWidget(w: Widget, s: Size) { const it: Item = { id: w.id, s }; change(() => items.push(it)); kosong(); const c = cell(it); if (grid.hasClass("is-edit")) c.querySelector(":scope > .mp-hw-b")?.setAttr("inert", ""); barTxt(); sched(); c.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
	function gallery() {
		dsDrawer(h.contentEl, "Galeri widget", (b) => {
			const top = b.createDiv("mp-hw-gal-top"); const q = top.createEl("input", { type: "search", attr: { placeholder: "Cari widget…", "aria-label": "Cari widget" } });
			let cat = "semua", sz: Size | "" = "";
			const cats = top.createDiv({ cls: "mp-hw-gal-cats", attr: { role: "tablist", "aria-label": "Kategori" } });
			const CAT_ALL: [string, string][] = [["semua", "Semua"], ["saran", "Rekomendasi"], ["baru", "Baru"], ["dipakai", "Sudah dipakai"], ...CATS];
			for (const [id, t] of CAT_ALL) { const x = cats.createEl("button", { cls: "mp-hw-gal-cat" + (id === cat ? " is-on" : ""), text: t, attr: { type: "button", role: "tab" } }); x.onclick = () => { cat = id; cats.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === x)); draw(); }; }
			const szr = top.createDiv({ cls: "mp-hw-gal-sz", attr: { role: "radiogroup", "aria-label": "Ukuran" } }); szr.createSpan({ cls: "mp-k-hint", text: "Ukuran" });
			for (const s of ["", ...SIZES] as (Size | "")[]) { const x = szr.createEl("button", { cls: s === sz ? "is-on" : "", text: s ? SZ[s][0] : "Semua", attr: { type: "button", title: s ? SZ[s][1] : "Semua ukuran" } }); x.onclick = () => { sz = s; szr.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === x)); draw(); }; }
			const L = b.createDiv("mp-hw-gal"); let t = 0; q.oninput = () => { window.clearTimeout(t); t = window.setTimeout(draw, 120); };
			function draw() {
				L.empty(); const s = q.value.trim().toLowerCase();
				const list = o.widgets.filter((w) => {
					if (s && !(w.t + " " + w.desc).toLowerCase().includes(s)) return false; if (sz && !(w.sizes ?? [w.size]).includes(sz)) return false;
					if (cat === "dipakai") return used(w.id); if (used(w.id)) return !!s; // saat mencari, widget yang sudah terpasang tetap muncul (dengan tombol Sembunyikan)
					if (cat === "saran") return !w.modes || w.modes.includes(mode); if (cat === "baru") return !!w.baru; if (cat !== "semua") return w.cat === cat; return true;
				}).sort((a, c) => Number(!!a.modes && !a.modes.includes(mode)) - Number(!!c.modes && !c.modes.includes(mode)));
				if (!list.length) { empty(L, cat === "dipakai" ? "layout-grid" : "circle-check", cat === "dipakai" ? "Belum ada widget yang cocok" : "Tidak ada widget yang cocok", s ? "Coba kata lain." : ""); return; }
				for (const w of list) {
					const r = L.createDiv("mp-hw-gal-i"); if (w.color) r.style.setProperty("--mp-mod", w.color);
					if (!w.tile || !tile(r.createDiv("mp-hw-gal-ic"), w.tile, 40)) icon(r.createDiv("mp-hw-gal-ic"), w.icon, 22);
					const tx = r.createDiv("mp-hw-gal-t"); const nm = tx.createDiv("mp-hw-gal-n"); nm.createSpan({ text: w.t }); if (used(w.id)) nm.createSpan({ cls: "mp-hw-gal-mode", text: "Terpasang" }); if (w.baru) nm.createSpan({ cls: "mp-hw-gal-new", text: "Baru" }); if (w.modes?.length === 1) nm.createSpan({ cls: "mp-hw-gal-mode", text: w.modes[0] === "clinic" ? "Klinis" : "Belajar" });
					tx.createDiv({ cls: "mp-hw-gal-d", text: w.desc }); if (w.need) tx.createDiv({ cls: "mp-hw-gal-need", text: "Data: " + w.need });
					const pv = r.createDiv("mp-hw-gal-pv"); const ac = r.createDiv("mp-hw-gal-a");
					if (used(w.id)) { btn(ac, "Sembunyikan", "eye-off", () => { change(() => { items = items.filter((x) => x.id !== w.id).map((x) => (x.k ? { ...x, k: x.k.filter((y) => y !== w.id) } : x)); items = cleanItems(items, reg); }); restore(items); }, "ghost", { sm: true }); continue; }
					const ok = w.sizes ?? [w.size]; let pick = sz && ok.includes(sz) ? sz : w.size;
					if (ok.length > 1 && !narrow) { const zz = ac.createDiv({ cls: "mp-hw-sz", attr: { role: "radiogroup", "aria-label": "Ukuran " + w.t } }); for (const s2 of ok) { const x = zz.createEl("button", { cls: s2 === pick ? "is-on" : "", text: SZ[s2][0], attr: { type: "button", title: SZ[s2][1] } }); x.onclick = () => { pick = s2; zz.querySelectorAll("button").forEach((y) => y.toggleClass("is-on", y === x)); }; } }
					btn(ac, "Pratinjau", "eye", () => { if (pv.hasClass("is-on")) { pv.empty(); pv.removeClass("is-on"); return; } pv.addClass("is-on"); const box = pv.createDiv({ cls: "mp-hw-gal-box", attr: { inert: "" } }); renderInto(box, w); }, "ghost", { sm: true });
					btn(ac, "Tambahkan", "plus", () => { addWidget(w, pick); draw(); dsToast(h.contentEl, `${w.t} ditambahkan`, { kind: "success", action: { label: "Urungkan", on: () => undo() } }); }, "soft", { sm: true });
				}
			}
			draw(); window.setTimeout(() => q.focus(), 60);
		});
	}
	// ------------------------------------------------------------ preset, preset milik sendiri, ekspor/impor, personalisasi
	function presets() {
		dsDrawer(h.contentEl, "Preset ruang kerja", (b, close) => {
			b.createDiv({ cls: "mp-k-hint", text: `Preset mengisi “Ruang kerja saya” untuk mode ${ctx.clinic ? "Klinis" : "Belajar"} di ${narrow ? "HP" : form === "tab" ? "tablet" : "layar lebar"} saja. Bisa diurungkan.` });
			const L = b.createDiv("mp-hw-gal");
			const apply = (t: string, f: () => void) => { change(f); close(); reopen = Date.now() + 2500; h.renderPage(); dsToast(h.contentEl, `Preset “${t}” dipasang`, { kind: "success", action: { label: "Urungkan", on: () => { const p = hist.u.pop(); if (p) { hist.r.push(clone(items)); restore(p); } } } }); };
			const lama = cleanItems(S.lay[key] ?? [], reg); if (lama.length) { const x = L.createEl("button", { cls: "mp-hw-pre", attr: { type: "button" } }); icon(x, "history", 20); const t = x.createDiv("mp-hw-gal-t"); t.createDiv({ text: "Susunan saya dari versi 7.x–8.0" }); t.createDiv({ cls: "mp-hw-gal-d", text: `${lama.length} widget yang pernah Anda atur` }); x.onclick = () => apply("versi sebelumnya", () => { items = lama; }); }
			for (const p of HOME_PRESETS) { const x = L.createEl("button", { cls: "mp-hw-pre", attr: { type: "button" } }); icon(x, p.icon, 20); const t = x.createDiv("mp-hw-gal-t"); t.createDiv({ text: `${p.t}${p.mode !== mode ? ` (${p.mode === "clinic" ? "Klinis" : "Belajar"})` : ""}` }); t.createDiv({ cls: "mp-hw-gal-d", text: p.desc }); const m = t.createDiv({ cls: "mp-hw-mini", attr: { "aria-hidden": "true" } }); for (const it of presetItems(p, false).slice(0, 12)) m.createSpan({ cls: "is-" + it.s + (it.k ? " is-stk" : "") }); x.onclick = () => { if (p.mode !== mode) { setHomeMode(h, p.mode); applyHomePreset(h, p.id); close(); h.renderPage(); return; } apply(p.t, () => { items = cleanItems(presetItems(p, narrow), reg); }); }; }
			// preset milik sendiri
			const mine = (S.mine ??= []); const M = b.createDiv("mp-hw-mine"); M.createDiv({ cls: "mp-hw-sec-t", text: "Preset saya" });
			const drawMine = () => {
				M.querySelectorAll(".mp-hw-mine-i, .mp-k-hint").forEach((x) => x.remove());
				if (!mine.length) M.createDiv({ cls: "mp-k-hint", text: "Belum ada. Simpan susunan saat ini sebagai preset agar bisa dipasang lagi kapan saja." });
				for (const p of mine) {
					const r = M.createDiv("mp-hw-mine-i"); icon(r, "layout-template", 18); const n = r.createEl("input", { type: "text", value: p.t, attr: { "aria-label": "Nama preset", maxlength: "40" } }); n.onchange = () => { p.t = n.value.trim() || p.t; h.plugin.requestSave(); };
					r.createSpan({ cls: "mp-k-hint", text: `${p.mode === "clinic" ? "Klinis" : "Belajar"} · ${p.items.length} widget` });
					btn(r, "Pasang", "check", () => { if (p.mode !== mode) setHomeMode(h, p.mode); apply(p.t, () => { items = cleanItems(narrow && p.hp ? p.hp : p.items, reg); }); }, "soft", { sm: true });
					ib(r, "copy", "Gandakan", () => { mine.push({ ...p, id: "my" + Date.now().toString(36), t: p.t + " (salinan)", items: clone(p.items) }); h.plugin.requestSave(); drawMine(); });
					ib(r, "trash-2", "Hapus preset", () => { const i = mine.indexOf(p); mine.splice(i, 1); h.plugin.requestSave(); drawMine(); dsToast(h.contentEl, "Preset dihapus", { action: { label: "Urungkan", on: () => { mine.splice(i, 0, p); h.plugin.requestSave(); } } }); });
				}
			};
			drawMine();
			btn(M, "Simpan susunan ini sebagai preset", "save", () => { mine.push({ id: "my" + Date.now().toString(36), t: `Preset ${mine.length + 1}`, mode, items: clone(items), ...(narrow ? { hp: clone(items) } : {}) }); h.plugin.requestSave(); drawMine(); }, "", { sm: true });
			// ekspor / impor
			const X = b.createDiv("mp-hw-xp"); X.createDiv({ cls: "mp-hw-sec-t", text: "Ekspor & impor susunan" });
			const ta = X.createEl("textarea", { attr: { rows: "3", "aria-label": "Teks susunan dashboard", placeholder: "Tempel teks susunan di sini untuk mengimpor" } }); const xr = X.createDiv("mp-acts");
			btn(xr, "Ekspor", "upload", () => { ta.value = JSON.stringify({ app: "medpro", kind: "beranda", v: 1, mode, form, items }); ta.select(); void navigator.clipboard?.writeText(ta.value).then(() => dsToast(h.contentEl, "Teks susunan disalin", { kind: "success" }), () => undefined); }, "", { sm: true });
			btn(xr, "Impor", "download", () => { let j: { kind?: string; items?: unknown } | null = null; try { j = JSON.parse(ta.value); } catch { /* */ } const L2 = j && j.kind === "beranda" ? cleanItems(j.items, reg) : []; if (!L2.length) { dsToast(h.contentEl, "Teks susunan tidak dikenali", { kind: "error" }); return; } apply("impor", () => { items = L2; }); }, "", { sm: true });
			const P = b.createDiv("mp-hw-nick"); P.createDiv({ cls: "mp-hw-sec-t", text: "Lainnya" });
			P.createEl("label", { text: "Nama panggilan di sapaan", attr: { for: "mp-hw-nama" } }); const nm = P.createEl("input", { type: "text", cls: "mp-ds-input", attr: { id: "mp-hw-nama", placeholder: "Kosongkan untuk memakai nama profil", maxlength: "40" } }); nm.value = S.st.nick ?? ""; nm.onchange = () => { S.st.nick = nm.value.trim(); h.plugin.requestSave(); if (h.page === "med") { reopen = 0; h.renderPage(); } };
			const chk = (t: string, v: boolean, on: (x: boolean) => void) => { const c = P.createEl("label", { cls: "mp-hw-chk" }); const k = c.createEl("input", { type: "checkbox" }); k.checked = v; c.createSpan({ text: t }); k.onchange = () => { on(k.checked); h.plugin.requestSave(); }; };
			chk("Kunci susunan (cegah perubahan tak sengaja)", !!S.st.lock, (x) => { S.st.lock = x; if (x) { close(); setEdit(false); h.renderPage(); } });
			P.createEl("label", { text: "Rotasi otomatis tumpukan widget", attr: { for: "mp-hw-rot" } }); const sel = P.createEl("select", { cls: "mp-ds-input", attr: { id: "mp-hw-rot" } });
			for (const [v, t2] of [[0, "Mati"], [8, "Setiap 8 detik"], [15, "Setiap 15 detik"], [30, "Setiap 30 detik"]] as const) sel.createEl("option", { value: String(v), text: t2 }); sel.value = String(S.st.rot ?? 0); sel.onchange = () => { S.st.rot = +sel.value; h.plugin.requestSave(); };
			P.createDiv({ cls: "mp-k-hint", text: "Rotasi berhenti saat widget disentuh, difokus, sedang diisi, atau tidak terlihat." });
		});
	}
	return { buka: () => { setEdit(true); if (!S.st.lock) gallery(); }, jumlah: items.length };
}
