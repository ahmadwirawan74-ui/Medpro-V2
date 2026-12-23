/**
 * MedPro 3.6 — Kit halaman materi (penyakit, pemeriksaan fisik, obat):
 * menu "Lainnya", bilah progres membaca, tab belajar berurutan dengan tanda "sudah dibaca", dan navigasi bagian berikutnya.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { store, save } from "./kit";
import { saatLepas } from "./ui/lepas";

/** Tombol "⋯ Lainnya" berisi aksi sekunder dalam menu tarik-turun. */
export function moreMenu(parent: HTMLElement, items: { icon: string; label: string; on: () => void; cls?: string }[]) {
	const wrap = parent.createDiv("mp-mx-more");
	const b = wrap.createEl("button", { cls: "mp-mx-ibtn mp-mx-more-btn", attr: { "aria-label": "Lainnya", title: "Lainnya", "aria-haspopup": "menu" } });
	setIcon(b.createSpan(), "more-horizontal");
	b.createSpan({ cls: "mp-mx-ibtn-l", text: "Lainnya" });
	const menu = wrap.createDiv({ cls: "mp-mx-menu", attr: { role: "menu" } });
	for (const it of items) {
		const mi = menu.createEl("button", { cls: "mp-mx-mi " + (it.cls ?? ""), attr: { role: "menuitem" } });
		setIcon(mi.createSpan("mp-mx-mi-ic"), it.icon);
		mi.createSpan({ text: it.label });
		mi.onclick = (e) => { e.stopPropagation(); wrap.removeClass("is-open"); it.on(); };
	}
	const close = (e: MouseEvent) => { if (!wrap.contains(e.target as Node)) { wrap.removeClass("is-open"); document.removeEventListener("click", close, true); } };
	b.onclick = (e) => {
		e.stopPropagation();
		const open = !wrap.hasClass("is-open");
		wrap.toggleClass("is-open", open);
		if (open) document.addEventListener("click", close, true);
	};
	return wrap;
}

/** Bilah tipis di bagian atas yang menunjukkan seberapa jauh halaman sudah dibaca. */
export function readBar(top: HTMLElement) {
	const bar = top.createDiv("mp-mx-readbar");
	const fill = bar.createDiv();
	const sc = top.closest(".mp-main") as HTMLElement | null;
	if (!sc) return;
	const on = () => {
		if (!bar.isConnected) { sc.removeEventListener("scroll", on); return; }
		const max = sc.scrollHeight - sc.clientHeight;
		fill.style.width = `${max > 0 ? Math.min(100, (sc.scrollTop / max) * 100) : 0}%`;
	};
	sc.addEventListener("scroll", on, { passive: true }); saatLepas(bar, () => sc.removeEventListener("scroll", on));
	window.setTimeout(on, 50);
}

/** Posisi gulir tiap tab selama sesi: kembali ke tab = kembali ke tempat terakhir dibaca. */
const TAB_POS = new Map<string, number>();
/** Usap horizontal di layar sentuh. Diabaikan bila dimulai di elemen yang bisa digulir ke samping, isian, kanvas, atau saat memilih teks. */
export function usap(el: HTMLElement, on: (dir: 1 | -1) => void) {
	let x0 = 0, y0 = 0, t0 = 0, ok = false;
	el.addEventListener("touchstart", (e) => {
		ok = e.touches.length === 1; if (!ok) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); if (x0 < 24 || x0 > window.innerWidth - 24) { ok = false; return; } // tepi layar milik gestur Android
		for (let n = e.target as HTMLElement | null; n && n !== el; n = n.parentElement) { if (/^(INPUT|TEXTAREA|SELECT|CANVAS|IFRAME)$/.test(n.tagName) || n.hasAttribute("data-noswipe") || (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX))) { ok = false; return; } }
	}, { passive: true });
	el.addEventListener("touchend", (e) => { if (!ok || !e.changedTouches.length) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Date.now() - t0 > 600 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2.2 || !window.getSelection()?.isCollapsed) return; on(dx < 0 ? 1 : -1); }, { passive: true });
}

interface Seen { seen: Record<string, string[]> }
const seenStore = (hub: HubView) => store<Seen>(hub, "mxSeen", () => ({ seen: {} }));
export function seenOf(hub: HubView, key: string) { return seenStore(hub).seen[key] ?? []; }

/**
 * Tab belajar: pil yang bisa digeser, tanda ✓ untuk bagian yang sudah dibuka, progres "x/N bagian",
 * dan bilah "bagian sebelumnya / berikutnya" di bawah isi agar materi bisa dipelajari berurutan.
 * `extra` = tab opsional setelah tab utama (tidak ikut hitungan progres). Warna tab aktif = warna organ/golongan halaman, seperti 5.13.
 */
export function studyTabs(hub: HubView, el: HTMLElement, o: {
	key: string; color: string; tabs: [string, string, string][]; extra?: [string, string, string][]; cur: string; set: (id: string) => void;
	counts?: Record<string, number>; render: (body: HTMLElement, id: string) => void; bodyCls?: string; onProgress?: (n: number, total: number) => void;
}) {
	const st = seenStore(hub);
	const seen = new Set(st.seen[o.key] ?? []);
	const wrap = el.createDiv("mp-mx-study");
	wrap.style.setProperty("--c", o.color);
	const tabs = wrap.createDiv({ cls: "mp-dz-tabs mp-mx-tabs mp-mx-ptabs", attr: { role: "tablist", "aria-label": "Bagian materi" } }), all = [...o.tabs, ...(o.extra ?? [])], ind = tabs.createSpan({ cls: "mp-tab-ind", attr: { "aria-hidden": "true" } });
	const prog = wrap.createDiv("mp-mx-sprog");
	const body = el.createDiv("mp-dz-body " + (o.bodyCls ?? ""));
	const foot = el.createDiv("mp-mx-secnav");
	let cur = all.some((t) => t[0] === o.cur) ? o.cur : o.tabs[0][0];
	const btns: Record<string, HTMLButtonElement> = {};
	for (const [id, label, ic] of all) {
		if (o.extra?.[0]?.[0] === id) tabs.createSpan({ cls: "mp-mx-tabsep", attr: { "aria-hidden": "true" } });
		const b = tabs.createEl("button", { cls: "mp-dz-tab", attr: { type: "button", role: "tab" } });
		b.createSpan({ cls: "mp-mx-tab-ic", text: ic });
		b.createSpan({ text: label });
		if (o.counts?.[id]) b.createSpan({ cls: "mp-mx-chip-n", text: String(o.counts[id]) });
		b.createSpan({ cls: "mp-mx-tab-ok", text: "✓" });
		b.onclick = () => go(id, true);
		btns[id] = b;
	}
	const paint = () => {
		for (const [id] of all) { const on = id === cur; btns[id].toggleClass("is-on", on); btns[id].toggleClass("is-seen", seen.has(id)); btns[id].setAttr("aria-selected", String(on)); btns[id].tabIndex = on ? 0 : -1; }
		const n = o.tabs.filter((t) => seen.has(t[0])).length;
		prog.empty();
		const bar = prog.createDiv("mp-mx-sprog-bar"); bar.createDiv().style.width = `${(n / o.tabs.length) * 100}%`;
		prog.createSpan({ cls: "mp-mx-sprog-t", text: n >= o.tabs.length ? "✓ Semua bagian sudah dibaca" : `${n}/${o.tabs.length} bagian dibaca` });
		o.onProgress?.(n, o.tabs.length);
	};
	const geser = () => { const b = btns[cur]; ind.style.width = `${b.offsetWidth}px`; ind.style.height = `${b.offsetHeight}px`; ind.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`; };
	const main = () => el.closest(".mp-main") as HTMLElement | null, posKey = (id: string) => `${o.key}:${id}`;
	const go = (id: string, scroll: boolean) => {
		const m0 = main(); if (m0 && scroll && id !== cur) TAB_POS.set(posKey(cur), m0.scrollTop);
		cur = id; o.set(id);
		if (!seen.has(id)) { seen.add(id); st.seen[o.key] = [...seen]; save(hub); }
		body.empty();
		o.render(body, id);
		foot.empty();
		const ix = o.tabs.findIndex((t) => t[0] === id);
		const pv = o.tabs[ix - 1], nx = o.tabs[ix + 1];
		for (const [t, lbl, cls] of [[pv, "← Bagian sebelumnya", "is-prev"], [nx, "Bagian berikutnya →", "is-next"]] as const) {
			if (!t) { foot.createDiv(); continue; }
			const b = foot.createEl("button", { cls: "mp-mx-pn " + cls });
			b.createDiv({ cls: "mp-small mp-muted", text: lbl });
			b.createDiv({ cls: "mp-strong", text: `${t[2]} ${t[1]}` });
			b.onclick = () => go(t[0], true);
		}
		paint();
		const bt = btns[id]; window.requestAnimationFrame(() => { tabs.scrollTo({ left: bt.offsetLeft - tabs.clientWidth / 2 + bt.offsetWidth / 2, behavior: scroll ? "smooth" : "auto" }); geser(); });
		if (scroll) { const sc = el.closest(".mp-main") as HTMLElement | null; if (sc) { const tb = parseFloat(getComputedStyle(wrap).top) || 110; const y = Math.max(TAB_POS.get(posKey(id)) ?? 0, sc.scrollTop + wrap.getBoundingClientRect().top - sc.getBoundingClientRect().top - tb); if (Math.abs(sc.scrollTop - y) > 8) sc.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); } }
	};
	// papan ketik: ←/→ antar tab; layar sentuh: usap kiri/kanan di isi (bukan di area yang bisa digeser sendiri)
	const step = (d: number) => { const i = all.findIndex((t) => t[0] === cur), n = all[i + d]; if (n) { go(n[0], true); return n[0]; } return ""; };
	tabs.onkeydown = (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const n = step(d); if (n) btns[n].focus(); };
	usap(body, (d) => { step(d); });
	go(cur, false); const ro = new ResizeObserver(() => { if (!tabs.isConnected) ro.disconnect(); else geser(); }); ro.observe(tabs);
	return { body, go };
}
