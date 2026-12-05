/**
 * MedPro 3.6 — Kit halaman materi (penyakit, pemeriksaan fisik, obat):
 * menu "Lainnya", bilah progres membaca, tab belajar berurutan dengan tanda "sudah dibaca", dan navigasi bagian berikutnya.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { store, save } from "./kit";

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
	sc.addEventListener("scroll", on, { passive: true });
	window.setTimeout(on, 50);
}

interface Seen { seen: Record<string, string[]> }
const seenStore = (hub: HubView) => store<Seen>(hub, "mxSeen", () => ({ seen: {} }));
export function seenOf(hub: HubView, key: string) { return seenStore(hub).seen[key] ?? []; }

/**
 * Tab belajar: pil yang bisa digeser, tanda ✓ untuk bagian yang sudah dibuka, progres "x/N bagian",
 * dan bilah "bagian sebelumnya / berikutnya" di bawah isi agar materi bisa dipelajari berurutan.
 */
export function studyTabs(hub: HubView, el: HTMLElement, o: {
	key: string; color: string; tabs: [string, string, string][]; cur: string; set: (id: string) => void;
	counts?: Record<string, number>; render: (body: HTMLElement, id: string) => void; bodyCls?: string; onProgress?: (n: number, total: number) => void;
}) {
	const st = seenStore(hub);
	const seen = new Set(st.seen[o.key] ?? []);
	const wrap = el.createDiv("mp-mx-study");
	wrap.style.setProperty("--c", o.color);
	const tabs = wrap.createDiv("mp-dz-tabs mp-mx-tabs mp-mx-ptabs");
	const prog = wrap.createDiv("mp-mx-sprog");
	const body = el.createDiv("mp-dz-body " + (o.bodyCls ?? ""));
	const foot = el.createDiv("mp-mx-secnav");
	let cur = o.tabs.some((t) => t[0] === o.cur) ? o.cur : o.tabs[0][0];
	const btns: Record<string, HTMLButtonElement> = {};
	for (const [id, label, ic] of o.tabs) {
		const b = tabs.createEl("button", { cls: "mp-dz-tab" });
		b.createSpan({ cls: "mp-mx-tab-ic", text: ic });
		b.createSpan({ text: label });
		if (o.counts?.[id]) b.createSpan({ cls: "mp-mx-chip-n", text: String(o.counts[id]) });
		b.createSpan({ cls: "mp-mx-tab-ok", text: "✓" });
		b.onclick = () => go(id, true);
		btns[id] = b;
	}
	const paint = () => {
		for (const [id] of o.tabs) { btns[id].toggleClass("is-on", id === cur); btns[id].toggleClass("is-seen", seen.has(id)); }
		const n = o.tabs.filter((t) => seen.has(t[0])).length;
		prog.empty();
		const bar = prog.createDiv("mp-mx-sprog-bar"); bar.createDiv().style.width = `${(n / o.tabs.length) * 100}%`;
		prog.createSpan({ cls: "mp-mx-sprog-t", text: n >= o.tabs.length ? "✓ Semua bagian sudah dibaca" : `${n}/${o.tabs.length} bagian dibaca` });
		o.onProgress?.(n, o.tabs.length);
	};
	const go = (id: string, scroll: boolean) => {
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
		const bt = btns[id]; window.requestAnimationFrame(() => { tabs.scrollTo({ left: bt.offsetLeft - tabs.clientWidth / 2 + bt.offsetWidth / 2, behavior: scroll ? "smooth" : "auto" }); });
		if (scroll) { const sc = el.closest(".mp-main") as HTMLElement | null; if (sc) { const tb = parseFloat(getComputedStyle(wrap).top) || 110; const y = sc.scrollTop + wrap.getBoundingClientRect().top - sc.getBoundingClientRect().top - tb; if (Math.abs(sc.scrollTop - y) > 8) sc.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); } }
	};
	go(cur, false);
	return { body, go };
}
