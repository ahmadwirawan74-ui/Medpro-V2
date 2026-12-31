/**
 * MedPro 5.2 — Design System "Klinis": komponen UI yang dapat dipakai ulang.
 * Gaya ada di css/99zz2-pro-components.css (kelas mp-ds-*). Komponen kit lama (src/kit.ts: card, tabs, btn, …)
 * tetap dipakai halaman lama dan ikut bergaya baru lewat token; berkas ini menambah komponen yang belum ada:
 * tombol dengan state memuat, kartu interaktif, cincin progres, kerangka memuat, toast dalam aplikasi,
 * dialog konfirmasi, drawer/bottom sheet, popover/menu, tab ber-ARIA, pagination, akordeon, sorot hasil cari.
 */
import { pasangIkon as setIcon } from "./ikon-aman";
import { luncur } from "./gerak";

export type DsTone = "" | "blue" | "teal" | "green" | "amber" | "red" | "violet" | "slate";
type Variant = "" | "primary" | "ghost" | "soft" | "danger";

/** Tombol. Bila `on` mengembalikan Promise, tombol otomatis menampilkan state memuat & menolak klik ganda. */
export function dsBtn(parent: HTMLElement, label: string, o: { icon?: string; variant?: Variant; size?: "sm" | "lg"; block?: boolean; title?: string; cls?: string; on?: (e: MouseEvent) => unknown } = {}): HTMLButtonElement {
	const b = parent.createEl("button", { cls: ["mp-ds-btn", o.variant ? "is-" + o.variant : "", o.size ? "is-" + o.size : "", o.block ? "is-block" : "", o.cls ?? ""].filter(Boolean).join(" ") });
	if (o.icon) setIcon(b.createSpan({ cls: "mp-ds-btn-ic", attr: { "aria-hidden": "true" } }), o.icon);
	if (label) b.createSpan({ text: label });
	if (o.title) b.setAttr("title", o.title);
	if (!label && o.title) b.setAttr("aria-label", o.title);
	if (o.on) b.onclick = (e) => {
		if (b.getAttr("aria-busy") === "true") return;
		const r = o.on!(e);
		if (r && typeof (r as Promise<unknown>).then === "function") {
			b.setAttr("aria-busy", "true");
			void (r as Promise<unknown>).then(() => flash(b, "is-success"), () => flash(b, "is-error")).finally(() => b.removeAttribute("aria-busy"));
		}
	};
	return b;
}
function flash(b: HTMLElement, cls: string) { b.addClass(cls); window.setTimeout(() => b.removeClass(cls), 1100); }

/** Tombol ikon dengan label aksesibel (+ tooltip CSS opsional). */
export function dsIconBtn(parent: HTMLElement, icon: string, label: string, on: (e: MouseEvent) => void, o: { size?: "sm"; on?: boolean; tip?: boolean; cls?: string } = {}): HTMLButtonElement {
	const b = parent.createEl("button", { cls: ["mp-ds-ibtn", o.size ? "is-" + o.size : "", o.on ? "is-on" : "", o.cls ?? ""].filter(Boolean).join(" "), attr: { "aria-label": label, type: "button" } });
	if (o.tip) b.setAttr("data-ds-tip", label); else b.setAttr("title", label);
	setIcon(b, icon);
	b.onclick = (e) => { e.stopPropagation(); on(e); };
	return b;
}

/** Kartu. Mengembalikan badan kartu. `on` menjadikannya kartu interaktif (dapat difokus & ditekan Enter). */
export function dsCard(parent: HTMLElement, o: { title?: string; sub?: string; icon?: string; tone?: DsTone; cls?: string; right?: (h: HTMLElement) => void; on?: () => void } = {}): HTMLElement {
	const c = parent.createDiv(["mp-ds-card", o.tone ? "is-" + o.tone : "", o.cls ?? ""].filter(Boolean).join(" "));
	if (o.on) { c.addClass("is-interactive"); c.setAttr("role", "button"); c.setAttr("tabindex", "0"); c.onclick = () => o.on!(); c.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); o.on!(); } }; }
	if (o.title) {
		const h = c.createDiv("mp-ds-card-h");
		if (o.icon) setIcon(h.createSpan({ cls: "mp-ds-card-ic", attr: { "aria-hidden": "true" } }), o.icon);
		const t = h.createDiv("mp-ds-card-tw");
		t.createDiv({ cls: "mp-ds-card-t", text: o.title });
		if (o.sub) t.createDiv({ cls: "mp-ds-card-sub", text: o.sub });
		if (o.right) o.right(h.createDiv("mp-ds-card-r"));
	}
	return c.createDiv("mp-ds-card-b");
}

/** Judul bagian dengan tautan aksi opsional di kanan. */
export function dsSection(parent: HTMLElement, title: string, o: { sub?: string; action?: { label: string; on: () => void }; id?: string } = {}): HTMLElement {
	const s = parent.createDiv("mp-ds-sec");
	const l = s.createDiv("mp-ds-sec-l");
	l.createEl("h2", { cls: "mp-ds-sec-t", text: title, attr: o.id ? { id: o.id } : {} });
	if (o.sub) l.createDiv({ cls: "mp-ds-sec-s", text: o.sub });
	if (o.action) { const a = s.createEl("button", { cls: "mp-ds-link", text: o.action.label }); a.onclick = o.action.on; }
	return s;
}

export function dsBadge(parent: HTMLElement, text: string, tone: DsTone = "", dot = false): HTMLElement {
	return parent.createSpan({ cls: ["mp-ds-badge", tone ? "is-" + tone : "", dot ? "is-dot" : ""].filter(Boolean).join(" "), text });
}

/** Bilah progres 0..1 dengan label ARIA. */
export function dsProgress(parent: HTMLElement, frac: number, label: string, tone: DsTone = ""): HTMLElement {
	const p = Math.max(0, Math.min(1, frac || 0));
	const w = parent.createDiv({ cls: "mp-ds-progress" + (tone ? " is-" + tone : ""), attr: { role: "progressbar", "aria-label": label, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(p * 100)) } });
	w.createDiv("mp-ds-progress-f").style.width = `${p * 100}%`;
	return w;
}

/** Cincin progres (conic) dengan nilai & label di tengah. */
export function dsRing(parent: HTMLElement, frac: number, value: string, label = "", o: { size?: number; color?: string; width?: number } = {}): HTMLElement {
	const p = Math.max(0, Math.min(1, frac || 0));
	const r = parent.createDiv({ cls: "mp-ds-ring", attr: { role: "img", "aria-label": `${label ? label + ": " : ""}${value}` } });
	r.style.setProperty("--p", String(p));
	if (o.size) r.style.setProperty("--sz", o.size + "px");
	if (o.width) r.style.setProperty("--tw", o.width + "px");
	if (o.color) r.style.setProperty("--ring", o.color);
	const v = r.createDiv({ cls: "mp-ds-ring-v", text: value });
	if (label) v.createSpan({ cls: "mp-ds-ring-l", text: label });
	return r;
}

/** Status kosong dengan ikon, judul, keterangan, dan aksi opsional. */
export function dsEmpty(parent: HTMLElement, icon: string, title: string, sub = "", action?: { label: string; icon?: string; on: () => void }): HTMLElement {
	const e = parent.createDiv("mp-ds-empty");
	setIcon(e.createDiv({ cls: "mp-ds-empty-ic", attr: { "aria-hidden": "true" } }), icon);
	e.createDiv({ cls: "mp-ds-empty-t", text: title });
	if (sub) e.createDiv({ cls: "mp-ds-empty-s", text: sub });
	if (action) dsBtn(e, action.label, { icon: action.icon, variant: "soft", size: "sm", on: action.on });
	return e;
}

/** Kerangka memuat. */
export function dsSkeleton(parent: HTMLElement, kind: "line" | "title" | "card" = "line", n = 1): HTMLElement {
	const w = parent.createDiv({ cls: "mp-ds-skelw", attr: { "aria-busy": "true", "aria-label": "Memuat…" } });
	for (let i = 0; i < n; i++) { const s = w.createDiv("mp-ds-skel is-" + kind); if (kind === "line") s.style.width = `${70 + ((i * 37) % 30)}%`; }
	return w;
}

/** Toast di dalam MedPro (pojok kanan bawah PC, di atas navigasi bawah HP). */
export function dsToast(root: HTMLElement, text: string, o: { kind?: "success" | "error" | "info" | "warning"; action?: { label: string; on: () => void }; ms?: number } = {}) {
	let host = root.querySelector<HTMLElement>(":scope > .mp-ds-toasts");
	if (!host) host = root.createDiv({ cls: "mp-ds-toasts", attr: { "aria-live": "polite", role: "status" } });
	const kind = o.kind ?? "info";
	const t = host.createDiv("mp-ds-toast is-" + kind);
	setIcon(t.createSpan({ cls: "mp-ds-toast-ic", attr: { "aria-hidden": "true" } }), kind === "success" ? "check" : kind === "error" ? "x" : kind === "warning" ? "triangle-alert" : "info");
	t.createDiv({ cls: "mp-ds-toast-t", text });
	const close = () => { t.addClass("is-leaving"); window.setTimeout(() => { t.remove(); if (host && !host.childElementCount) host.remove(); }, 200); };
	if (o.action) { const a = t.createEl("button", { cls: "mp-ds-toast-a", text: o.action.label }); a.onclick = () => { o.action!.on(); close(); }; }
	window.setTimeout(close, o.ms ?? 3200);
}
/** Hapus satu butir dari daftar dan beri tombol Urungkan. Untuk daftar yang menghapus tanpa bertanya lebih dulu. */
export function dsBuang<T>(root: HTMLElement, daftar: () => T[], tulis: (L: T[]) => void, x: T, nama: string, ubah: () => void) {
	const L = daftar(), i = L.indexOf(x); if (i < 0) return; tulis(L.filter((y) => y !== x)); ubah();
	dsToast(root, `${nama} dihapus`, { ms: 9000, action: { label: "Urungkan", on: () => { const K = [...daftar()]; if (!K.includes(x)) K.splice(Math.min(i, K.length), 0, x); tulis(K); ubah(); } } });
}

// ---------------------------------------------------------------- perilaku bersama dialog, drawer, dan lembar bawah
/** Fokus berputar di dalam panel selama terbuka, lalu kembali ke tombol pemicunya. */
export function jagaFokus(d: HTMLElement): () => void {
	const back = d.ownerDocument.activeElement as HTMLElement | null;
	d.addEventListener("keydown", (e) => {
		if (e.key !== "Tab") return; const F = Array.from(d.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")).filter((x) => !x.hasAttribute("disabled") && x.getClientRects().length > 0); if (!F.length) return;
		const cur = d.ownerDocument.activeElement, a = F[0], z = F[F.length - 1]; if (e.shiftKey && (cur === a || !d.contains(cur))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && (cur === z || !d.contains(cur))) { e.preventDefault(); a.focus(); }
	});
	return () => { const cur = d.ownerDocument.activeElement; if (back?.isConnected && !back.matches("input, textarea, select") && (!cur || cur === d.ownerDocument.body || d.contains(cur))) back.focus({ preventScroll: true }); };
}
/** Tutup dengan gerak singkat; langsung hilang bila gerak dimatikan. */
function tutupHalus(root: HTMLElement, ...els: HTMLElement[]) {
	const diam = root.hasClass("mp-no-motion") || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
	for (const x of els) { if (diam) { x.remove(); continue; } x.addClass("is-tutup"); x.setAttr("aria-hidden", "true"); window.setTimeout(() => x.remove(), 170); }
}
/** HP: lembar bawah dapat ditarik turun dari kepalanya untuk ditutup. */
function tarikTutup(d: HTMLElement, h: HTMLElement, close: () => void) {
	let y0 = 0, dy = 0, on = false; const lepas = () => { if (!on) return; on = false; d.removeClass("is-tarik"); if (dy > 90) close(); else d.style.transform = ""; };
	h.addEventListener("touchstart", (e) => { if (e.touches.length !== 1 || (e.target as HTMLElement).closest("button")) return; on = true; dy = 0; y0 = e.touches[0].clientY; d.addClass("is-tarik"); }, { passive: true });
	h.addEventListener("touchmove", (e) => { if (!on) return; dy = Math.max(0, e.touches[0].clientY - y0); d.style.transform = `translateY(${dy}px)`; }, { passive: true });
	h.addEventListener("touchend", lepas, { passive: true }); h.addEventListener("touchcancel", lepas, { passive: true });
}

/** Dialog konfirmasi di dalam MedPro. Resolve true bila dikonfirmasi. */
export function dsConfirm(root: HTMLElement, o: { title: string; message: string; confirm?: string; cancel?: string; danger?: boolean; icon?: string }): Promise<boolean> {
	return new Promise((res) => {
		const scrim = root.createDiv("mp-ds-scrim");
		const d = root.createDiv({ cls: "mp-ds-dialog" + (o.danger ? " is-danger" : ""), attr: { role: "alertdialog", "aria-modal": "true", "aria-labelledby": "mp-ds-dlg-t" } });
		setIcon(d.createDiv({ cls: "mp-ds-dialog-ic", attr: { "aria-hidden": "true" } }), o.icon ?? (o.danger ? "triangle-alert" : "circle-help"));
		d.createEl("h2", { cls: "mp-ds-dialog-t", text: o.title, attr: { id: "mp-ds-dlg-t" } });
		if (o.message) d.createDiv({ cls: "mp-ds-dialog-m", text: o.message });
		const a = d.createDiv("mp-ds-dialog-a"), fokus = jagaFokus(d);
		const done = (v: boolean) => { tutupHalus(root, scrim, d); root.removeEventListener("keydown", key, true); fokus(); res(v); };
		const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(false); } };
		root.addEventListener("keydown", key, true);
		const batal = dsBtn(a, o.cancel ?? "Batal", { variant: "ghost", on: () => done(false) });
		const ok = dsBtn(a, o.confirm ?? "Ya, lanjutkan", { variant: o.danger ? "danger" : "primary", on: () => done(true) });
		scrim.onclick = () => done(false);
		window.setTimeout(() => (o.danger ? batal : ok).focus(), 30); // tindakan berbahaya: Enter tidak langsung menjalankannya
	});
}

/** Wadah dialog tanpa perlu meneruskan `hub`: panel MedPro yang sedang dipakai (atau elemen layar penuh di dalamnya). */
function akarDialog(): HTMLElement | null {
	const doc = activeDocument ?? document, fs = doc.fullscreenElement as HTMLElement | null; if (fs?.closest(".mp")) return fs;
	return (doc.activeElement as HTMLElement | null)?.closest<HTMLElement>(".view-content.mp") ?? doc.querySelector<HTMLElement>(".workspace-leaf.mod-active .view-content.mp") ?? Array.from(doc.querySelectorAll<HTMLElement>(".view-content.mp")).find((x) => x.offsetParent) ?? null;
}
const KATA: [RegExp, string][] = [[/^Hapus/, "Hapus"], [/^Kosongkan/, "Kosongkan"], [/^Pindahkan/, "Gabungkan"], [/^Hentikan/, "Hentikan"], [/^Mulai ulang/, "Mulai ulang"], [/^Ganti/, "Ganti"], [/^Tambahkan/, "Tambahkan"], [/^Kembalikan/, "Kembalikan"], [/^Pulihkan/, "Pulihkan"], [/^Catat/, "Catat"], [/[Kk]irim/, "Kirim"]];
/** Pengganti window.prompt (tidak didukung Electron/Obsidian): dialog isian 5.13. null = dibatalkan. */
export const tanyaTeks = (judul: string, nilai = "", ya = "Simpan"): Promise<string | null> => { const root = akarDialog(); return root ? dsPrompt(root, { title: judul, value: nilai, confirm: ya }) : Promise.resolve(null); };
/** Pengganti window.confirm dengan dialog 5.13: kalimat pertama jadi judul, tombol memakai kata kerjanya. */
export function tanya(pesan: string, ya?: string): Promise<boolean> {
	const root = akarDialog(); if (!root) return Promise.resolve(window.confirm(pesan));
	const t = pesan.trim(), k = t.indexOf("?"), satu = k > 0 && !t.slice(0, k).includes("\n"), judul = satu ? t.slice(0, k + 1) : t.split("\n")[0].replace(/[:.]$/, ""), sisa = t.slice(satu ? k + 1 : t.split("\n")[0].length).trim();
	return dsConfirm(root, { title: judul, message: sisa, confirm: ya ?? KATA.find(([r]) => r.test(t))?.[1] ?? "Lanjutkan", danger: /^(Hapus|Kosongkan|Pindahkan|Hentikan|Kembalikan SEMUA)|\bhapus\b/i.test(t) });
}
/** Dialog isian singkat (pengganti window.prompt yang tidak tersedia di Obsidian). null = batal. */
export function dsPrompt(root: HTMLElement, o: { title: string; label?: string; value?: string; ph?: string; area?: boolean; confirm?: string }): Promise<string | null> {
	return new Promise((res) => {
		const back = document.activeElement as HTMLElement | null, scrim = root.createDiv("mp-ds-scrim"), d = root.createDiv({ cls: "mp-ds-dialog is-prompt", attr: { role: "dialog", "aria-modal": "true", "aria-label": o.title } });
		d.createEl("h2", { cls: "mp-ds-dialog-t", text: o.title }); if (o.label) d.createDiv({ cls: "mp-ds-dialog-m", text: o.label });
		const i = o.area ? d.createEl("textarea", { cls: "mp-ds-input", attr: { rows: "3", placeholder: o.ph ?? "", "aria-label": o.title } }) : d.createEl("input", { type: "text", cls: "mp-ds-input", attr: { placeholder: o.ph ?? "", "aria-label": o.title } }); i.value = o.value ?? "";
		jagaFokus(d); const done = (v: string | null) => { tutupHalus(root, scrim, d); root.removeEventListener("keydown", key, true); back?.focus?.({ preventScroll: true }); res(v); };
		const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(null); } else if (e.key === "Enter" && (!o.area || e.ctrlKey || e.metaKey) && e.target === i) { e.preventDefault(); done(i.value); } };
		root.addEventListener("keydown", key, true); const a = d.createDiv("mp-ds-dialog-a"); dsBtn(a, "Batal", { variant: "ghost", on: () => done(null) }); dsBtn(a, o.confirm ?? "Simpan", { variant: "primary", on: () => done(i.value) }); scrim.onclick = () => done(null); window.setTimeout(() => { i.focus(); i.select(); }, 30);
	});
}

const BUKA = new Set<() => void>();
/** Tutup drawer & popover yang masih terbuka (dipanggil saat berpindah halaman). */
export function tutupPanel() { for (const f of [...BUKA]) f(); }
/** Drawer kanan (PC) / bottom sheet (HP). Mengembalikan fungsi tutup. */
export function dsDrawer(root: HTMLElement, title: string, build: (body: HTMLElement, close: () => void) => void): () => void {
	root.querySelectorAll(":scope > .mp-ds-drawer, :scope > .mp-ds-scrim.is-drawer").forEach((x) => x.remove());
	const scrim = root.createDiv("mp-ds-scrim is-drawer");
	const d = root.createDiv({ cls: "mp-ds-drawer", attr: { role: "dialog", "aria-modal": "true", "aria-label": title } });
	const h = d.createDiv("mp-ds-drawer-h");
	h.createDiv({ cls: "mp-ds-drawer-t", text: title });
	const fokus = jagaFokus(d);
	const close = () => { BUKA.delete(close); tutupHalus(root, scrim, d); root.removeEventListener("keydown", key, true); fokus(); }; BUKA.add(close);
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
	root.addEventListener("keydown", key, true);
	const x = dsIconBtn(h, "x", "Tutup", close);
	// isian yang sudah diketik tidak hilang karena salah ketuk di luar panel: ketukan pertama hanya mengingatkan
	let isian = false, ingat = false; d.addEventListener("input", (e) => { if ((e.target as HTMLElement).matches("textarea, input:not([type=search], [type=checkbox], [type=radio], [data-nosave])")) isian = true; });
	scrim.onclick = () => { if (isian && !ingat) { ingat = true; dsToast(root, "Isian di panel ini belum disimpan. Ketuk di luar sekali lagi untuk menutup.", { kind: "warning" }); return; } close(); };
	if (root.hasClass("mp-narrow")) tarikTutup(d, h, close);
	build(d.createDiv("mp-ds-drawer-b"), close);
	window.setTimeout(() => { if (d.isConnected && !d.contains(d.ownerDocument.activeElement)) x.focus({ preventScroll: true }); }, 40);
	return close;
}

/** Popover yang menempel di bawah tombol pemicu (rata kanan), atau di atasnya bila ruang di bawah tidak cukup; tertutup saat klik di luar atau Esc. */
export function dsPopover(root: HTMLElement, anchor: HTMLElement, build: (pop: HTMLElement, close: () => void) => void, cls = ""): () => void {
	const prev = root.querySelector<HTMLElement>(":scope > .mp-ds-pop");
	const same = prev?.dataset.anchor === anchor.dataset.popId && !!anchor.dataset.popId;
	prev?.remove();
	if (same) return () => undefined;
	if (!anchor.dataset.popId) anchor.dataset.popId = Math.random().toString(36).slice(2, 8);
	const pop = root.createDiv({ cls: "mp-ds-pop " + cls, attr: { role: "dialog" } });
	pop.dataset.anchor = anchor.dataset.popId;
	const place = () => {
		const a = anchor.getBoundingClientRect(), r = root.getBoundingClientRect();
		const top = a.bottom - r.top + 8;
		const right = Math.max(8, r.right - a.right);
		pop.style.top = top + "px"; pop.style.right = right + "px"; pop.style.left = "";
		// jangan sampai keluar dari sisi kiri layar bila tombolnya ada di kiri
		/* tombol di paruh kiri: menunya rata kiri dengan tombolnya */ if (a.left - r.left < r.width * .45 && a.left - r.left + pop.offsetWidth + 8 < r.width) { pop.style.right = "auto"; pop.style.left = Math.max(8, a.left - r.left) + "px"; }
		if (pop.offsetLeft < 8) { pop.style.right = "auto"; pop.style.left = Math.max(8, Math.min(a.left - r.left, r.width - pop.offsetWidth - 8)) + "px"; }
		/* tombol di bagian bawah layar: menunya dibuka ke atas */ const bawah = r.bottom - a.bottom - 24, atas = a.top - r.top - 16; pop.style.overflowY = "auto"; pop.style.maxHeight = ""; const H = pop.scrollHeight + 2, naik = H > bawah && atas > bawah;
		pop.style.maxHeight = Math.max(200, naik ? atas : bawah) + "px"; if (naik) pop.style.top = Math.max(8, a.top - r.top - 8 - Math.min(H, Math.max(200, atas))) + "px";
	};
	const close = () => { BUKA.delete(close); pop.remove(); document.removeEventListener("pointerdown", off, true); root.removeEventListener("keydown", key, true); anchor.setAttr("aria-expanded", "false"); };
	const off = (e: Event) => { if (!pop.contains(e.target as Node) && !anchor.contains(e.target as Node)) close(); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); anchor.focus(); } };
	BUKA.add(close); build(pop, close);
	place();
	anchor.setAttr("aria-expanded", "true");
	window.setTimeout(() => { document.addEventListener("pointerdown", off, true); root.addEventListener("keydown", key, true); }, 0);
	return close;
}

/** Butir menu di dalam popover. */
export function dsMenuItem(parent: HTMLElement, o: { icon?: string; label: string; sub?: string; right?: string; on: () => void; active?: boolean; danger?: boolean }): HTMLButtonElement {
	const b = parent.createEl("button", { cls: "mp-ds-mi" + (o.active ? " is-on" : "") + (o.danger ? " is-danger" : ""), attr: { type: "button" } });
	if (o.icon) setIcon(b.createSpan({ cls: "mp-ds-mi-ic", attr: { "aria-hidden": "true" } }), o.icon);
	const t = b.createSpan("mp-ds-mi-t"); t.createSpan({ text: o.label }); if (o.sub) t.createSpan({ cls: "mp-ds-mi-s", text: o.sub });
	if (o.right) b.createSpan({ cls: "mp-ds-mi-r", text: o.right });
	b.onclick = (e) => { e.stopPropagation(); o.on(); };
	return b;
}

/** Tab ber-ARIA dengan navigasi panah kiri/kanan. */
export function dsTabs(parent: HTMLElement, items: { id: string; label: string; icon?: string; n?: number }[], cur: string, on: (id: string) => void, label = "Bagian"): HTMLElement {
	const row = parent.createDiv({ cls: "mp-ds-tabs", attr: { role: "tablist", "aria-label": label } });
	const btns: HTMLButtonElement[] = [];
	items.forEach((it, i) => {
		const sel = it.id === cur;
		const b = row.createEl("button", { cls: "mp-ds-tab" + (sel ? " is-on" : ""), attr: { role: "tab", "aria-selected": String(sel), tabindex: sel ? "0" : "-1", type: "button" } });
		if (it.icon) setIcon(b.createSpan({ cls: "mp-ds-tab-ic", attr: { "aria-hidden": "true" } }), it.icon);
		b.createSpan({ text: it.label });
		if (it.n) b.createSpan({ cls: "mp-ds-tab-n", text: String(it.n) });
		b.onclick = () => { if (!sel) on(it.id); };
		b.onkeydown = (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.focus(); n.click(); };
		btns.push(b);
	});
	luncur(row); return row;
}

/** Pagination sederhana (1-based). */
export function dsPager(parent: HTMLElement, page: number, pages: number, on: (p: number) => void): HTMLElement | null {
	if (pages <= 1) return null;
	const w = parent.createDiv({ cls: "mp-ds-pager", attr: { role: "navigation", "aria-label": "Halaman" } });
	const b = (label: string, p: number, o: { on?: boolean; dis?: boolean; icon?: string; aria?: string } = {}) => {
		const x = w.createEl("button", { cls: "mp-ds-pager-b" + (o.on ? " is-on" : ""), attr: { "aria-label": o.aria ?? `Halaman ${p}`, type: "button" } });
		if (o.icon) setIcon(x, o.icon); else x.setText(label);
		if (o.on) x.setAttr("aria-current", "page");
		x.disabled = !!o.dis; x.onclick = () => on(p);
	};
	b("", page - 1, { dis: page <= 1, icon: "chevron-left", aria: "Sebelumnya" });
	const show = new Set([1, pages, page - 1, page, page + 1].filter((x) => x >= 1 && x <= pages));
	let last = 0;
	for (const p of [...show].sort((x, y) => x - y)) { if (p - last > 1) w.createSpan({ cls: "mp-ds-pager-i", text: "…" }); b(String(p), p, { on: p === page }); last = p; }
	b("", page + 1, { dis: page >= pages, icon: "chevron-right", aria: "Berikutnya" });
	return w;
}

/** Akordeon (details/summary) bergaya design system. */
export function dsAccordion(parent: HTMLElement, title: string, build: (body: HTMLElement) => void, open = false): HTMLDetailsElement {
	const d = parent.createEl("details", { cls: "mp-ds-acc" });
	d.open = open;
	d.createEl("summary", { text: title });
	let built = false;
	const body = d.createDiv("mp-ds-acc-b");
	const ensure = () => { if (!built) { built = true; build(body); } };
	if (open) ensure();
	d.addEventListener("toggle", () => { if (d.open) ensure(); });
	return d;
}

/** Isi teks dengan bagian yang cocok dengan kata kunci disorot <mark> (aman: tanpa innerHTML). */
export function dsHighlight(el: HTMLElement, text: string, query: string) {
	el.empty();
	const words = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	if (!words.length) { el.setText(text); return; }
	const re = new RegExp(`(${words.join("|")})`, "gi");
	let last = 0;
	for (const m of text.matchAll(re)) {
		const i = m.index ?? 0;
		if (i > last) el.appendText(text.slice(last, i));
		el.createEl("mark", { text: m[0] });
		last = i + m[0].length;
	}
	if (last < text.length) el.appendText(text.slice(last));
}
