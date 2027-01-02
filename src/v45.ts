/**
 * MedPro 4.5 — Peningkatan interaktif global, dipasang setelah setiap halaman dirender:
 *  • animasi masuk berjenjang (hanya saat pindah halaman, bukan saat isian berubah)
 *  • angka hasil hitung beranimasi (count-up) saat nilainya berubah
 *  • bilah progres baca + tombol kembali ke atas + daftar "Lompat ke" untuk halaman panjang
 *  • Draf aktif melayang: resep, ronde, racikan salep, puyer — lanjutkan dari halaman mana pun
 *  • riwayat halaman untuk kartu "Lanjutkan pekerjaan" di Beranda
 */
import { setIcon } from "obsidian";
import { sudahDisimpan } from "./rx/sidik";
import { applyBanner } from "./ui/banner";
import type { HubView } from "./hub-view";
import { med } from "./medis";
import { angkaBaru } from "./ui/angka-baru";
import { PAGES } from "./hub-view";
import { isoDay } from "./kit";
import { cpptDraftInfo, cpptResumeDraft } from "./med-cppt";
import { enhanceReading } from "./reader";
import type { Berdaftar } from "./ui/bab";

type X = Record<string, unknown>;
const xs = (hub: HubView): X => (((med(hub.plugin) as unknown as X).x ??= {}) as X);
interface V45 { hide: string[]; seen?: string }
const vs = (hub: HubView): V45 => { const x = xs(hub); const v = (x.v45 ??= { hide: [] }) as V45; v.hide ??= []; return v; };
const NO_JUMP = new Set(["med", "medresep", "mronde", "mpusat", "mbinder", "mlayar", "mkios", "mantrean", "mrehab", "minternsip", "mkonsul", "mrujuk"]);

// ------------------------------------------------------------------ draf aktif (dibaca langsung dari penyimpanan modul)
export interface Draft { k: string; ic: string; t: string; s: string; page: string; go?: () => void; hide?: boolean }
export function activeDrafts(hub: HubView): Draft[] {
	const x = xs(hub); const out: Draft[] = [];
	const rx = x.rxpro as { draft?: { lines?: { name?: string }[]; pt?: { name?: string } } } | undefined;
	const n = sudahDisimpan(rx?.draft) ? 0 : rx?.draft?.lines?.length ?? 0;
	if (n) out.push({ k: "rx", ic: "📝", t: `Resep · ${n} obat`, s: rx?.draft?.pt?.name || (rx?.draft?.lines ?? []).slice(0, 2).map((l) => l.name ?? "").join(", "), page: "medresep" });
	const cd = cpptDraftInfo(hub);
	if (cd) { const m = Math.max(1, Math.round((Date.now() - cd.t) / 60000)); out.push({ k: "cppt", ic: "🗒️", t: `SOAP · ${cd.name}`, s: `draf otomatis · ${m < 60 ? m + " mnt" : Math.round(m / 60) + " jam"} lalu`, page: "medcppt", go: () => cpptResumeDraft(hub), hide: cd.editing }); }
	const rd = x.ronde as { day?: string; order?: string[]; d?: Record<string, { done?: number }> } | undefined;
	if (rd?.day === isoDay() && rd.order?.length) { const done = rd.order.filter((id) => rd.d?.[id]?.done).length; if (done && done < rd.order.length) out.push({ k: "ronde", ic: "🚶", t: `Ronde · ${done}/${rd.order.length}`, s: "lanjutkan visite", page: "mronde" }); }
	const rk = x.racik as { cur?: { items?: unknown[]; form?: string } } | undefined;
	const rn = rk?.cur?.items?.length ?? 0;
	if (rn) out.push({ k: "racik", ic: "🫙", t: `Racikan · ${rn} bahan`, s: rk?.cur?.form ?? "", page: "mracik" });
	const pu = x.puyer26 as { items?: { name?: string }[] } | undefined;
	const pn = pu?.items?.length ?? 0;
	if (pn) out.push({ k: "puyer", ic: "🧪", t: `Puyer · ${pn} obat`, s: (pu?.items ?? []).slice(0, 2).map((i) => i.name ?? "").join(", "), page: "mdosis" });
	return out;
}

// ------------------------------------------------------------------ angka beranimasi
const lastVal = new Map<string, string>();
/** Hanya format Indonesia: 12 · 0,5 · 1.300 · 1.300,5 (bukan 7.40 yang memakai titik desimal). */
const NUM = /^\s*-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*$/;
const parseId = (s: string) => parseFloat(s.replace(/\./g, "").replace(",", "."));
function valueNode(el: HTMLElement): Text | undefined {
	const sp = [...el.children].find((c) => !c.hasClass("mp-k-res-u") && NUM.test(c.textContent ?? "")) as HTMLElement | undefined;
	const n = sp ? sp.firstChild : [...el.childNodes].find((x) => x.nodeType === 3 && NUM.test(x.textContent ?? ""));
	return n && n.nodeType === 3 ? (n as Text) : undefined;
}
function countUp(page: HTMLElement, pid: string) {
	const els = page.querySelectorAll<HTMLElement>(".mp-k-res-v");
	els.forEach((el, i) => {
		const lab = (el.parentElement?.querySelector(".mp-k-res-l")?.textContent ?? "").trim();
		const key = `${pid}|${lab}|${i}`;
		const tn = valueNode(el);
		const now = (tn?.textContent ?? el.textContent ?? "").trim();
		const prev = lastVal.get(key);
		lastVal.set(key, now);
		if (!tn || prev === now) return;
		const to = parseId(now); if (!isFinite(to)) return;
		const from = prev && NUM.test(prev) ? parseId(prev) : 0;
		if (Math.abs(to - from) < 1e-9) return;
		/* 11.0: angkanya langsung benar sejak awal; yang bergerak hanya tampilannya. Hitungan dan dosis tidak pernah lewat angka lain yang bisa terbaca keliru */
		angkaBaru(el, to > from);
	});
}
// ------------------------------------------------------------------ 5.9.1: gambar ulang tanpa berkedip
/** Selesaikan seketika animasi/transisi CSS yang berhingga (animasi masuk: muncul dari transparan, naik, membesar)
 *  di dalam `el`. Dipakai saat bagian yang SAMA digambar ulang — bukan saat pindah halaman — agar isinya tidak
 *  hilang-muncul (opacity 0 → 1) setiap kali. Animasi tanpa akhir (pemutar, denyut) dibiarkan berjalan. */
export function settleAnimations(el: Element, onlyTransitions = false) {
	if (typeof (el as Element & { getAnimations?: unknown }).getAnimations !== "function") return;
	try {
		for (const a of el.getAnimations({ subtree: true })) {
			if (onlyTransitions && !(typeof CSSTransition !== "undefined" && a instanceof CSSTransition)) continue;
			const it = a.effect?.getTiming().iterations;
			if (it === Infinity || a.playState === "finished") continue;
			a.finish();
		}
	} catch { /* peramban lama: biarkan */ }
}
/** Tanda bentuk elemen (tag + kelas tanpa status) untuk mengenali elemen yang dibuat ulang di tempat yang sama. */
const shapeOf = (e: Element) => e.tagName + "." + [...e.classList].filter((c) => !c.startsWith("is-") && c !== "mp-v3-in" && c !== "mp-enter").sort().join(".");

/** Pantau perubahan isi halaman (hasil hitung yang digambar ulang sebagian) untuk menganimasikan angka. */
function watchResults(hub: HubView, main: HTMLElement) {
	let raf = 0;
	const mo = new MutationObserver((ms) => {
		// 5.9.1: elemen yang dihapus lalu dibuat lagi dengan bentuk sama (kartu/catatan/hasil yang digambar ulang saat
		// mengetik atau memilih) tidak memutar ulang animasi masuknya — elemen yang benar-benar baru tetap beranimasi.
		let gone: Set<string> | null = null;
		for (const m of ms) m.removedNodes.forEach((n) => { if (n.nodeType === 1) (gone ??= new Set()).add(shapeOf(n as Element)); });
		if (gone) for (const m of ms) m.addedNodes.forEach((n) => { if (n.nodeType === 1 && (n as Element).isConnected && gone!.has(shapeOf(n as Element))) settleAnimations(n as Element); });
		const own = ms.every((m) => { const t = (m.target.nodeType === 3 ? m.target.parentElement : m.target) as HTMLElement | null; return !!t?.closest?.(".mp-v3-prog"); });
		if (own || raf) return;
		raf = window.requestAnimationFrame(() => { raf = 0; const pg = main.querySelector<HTMLElement>(":scope > .mp-page"); if (pg) try { countUp(pg, hub.page as string); } catch (e) { console.error(e); } });
	});
	mo.observe(main, { childList: true, subtree: true, characterData: true });
}

// ------------------------------------------------------------------ bantuan gulir: progres, ke atas, lompat ke
interface Aids { main: HTMLElement; top: HTMLButtonElement; menu: HTMLButtonElement; sheet: HTMLElement; heads: HTMLElement[] }
const AIDS = new WeakMap<HubView, Aids>();
function aidsOf(hub: HubView): Aids | null {
	const main = hub.mainEl; if (!main) return null;
	const root = (main.closest(".mp") as HTMLElement | null) ?? main.parentElement!;
	let a = AIDS.get(hub);
	if (!a || a.main !== main || !a.top.isConnected) {
		root.querySelectorAll(":scope > .mp-v3-totop, :scope > .mp-v3-jumpb, :scope > .mp-v3-sheet").forEach((e) => e.remove());
		const tb = root.createEl("button", { cls: "mp-v3-totop", attr: { "aria-label": "Kembali ke atas" } }); setIcon(tb, "arrow-up");
		const mb = root.createEl("button", { cls: "mp-v3-jumpb", attr: { "aria-label": "Lompat ke bagian" } }); setIcon(mb, "list");
		const sheet = root.createDiv("mp-v3-sheet");
		const aa: Aids = { main, top: tb, menu: mb, sheet, heads: [] };
		a = aa; AIDS.set(hub, aa);
		tb.onclick = () => main.scrollTo({ top: 0, behavior: "smooth" });
		mb.onclick = () => { const w = hub.mainEl.querySelector<Berdaftar>(".mp-ml-berdaftar"); if (w?.mpDaftar && w.offsetParent) { w.mpDaftar(); return; } const open = !sheet.hasClass("is-open"); sheet.toggleClass("is-open", open); if (open) drawSheet(hub, aa); };
		watchResults(hub, main);
		let raf = 0;
		main.addEventListener("scroll", () => { if (raf) return; raf = window.requestAnimationFrame(() => { raf = 0; onScroll(hub, aa); }); }, { passive: true });
	}
	// 5.9.1: setelah halaman digambar ulang & posisi gulir dipulihkan, progres/sorotan langsung disetel (tanpa
	// bilah progres "tumbuh" dari 0 setiap kali halaman digambar ulang)
	if (!RENDER_HOOKED.has(hub)) { RENDER_HOOKED.add(hub); let rf = 0; /* semuanya membaca tata letak, jadi menunggu bingkai berikutnya: tetap sebelum gambar tampil, tetapi tata letaknya cukup dihitung sekali */ hub.onRender(() => { window.cancelAnimationFrame(rf); rf = window.requestAnimationFrame(() => { const x = AIDS.get(hub); if (!x || x.main !== hub.mainEl) return; onScroll(hub, x); const jb = hub.mainEl.querySelector(".mp-v3-jump"); if (jb) settleAnimations(jb, true); tampakkanPilihan(hub.mainEl); }); }); }
	// bilah progres hidup di topbar, yang dibuat ulang setiap render
	const top = main.querySelector<HTMLElement>(":scope > .mp-topbar");
	if (top && !top.querySelector(".mp-v3-prog")) top.createDiv("mp-v3-prog").createDiv("is-init");
	return a;
}
const RENDER_HOOKED = new WeakSet<HubView>();
/** MedPro 9: baris pilihan yang bergeser mendatar selalu memperlihatkan pilihan yang sedang aktif. */
function tampakkanPilihan(main: HTMLElement) { for (const h of main.querySelectorAll<HTMLElement>(".mp-9-chips.is-gulir, .mp-9-ekp .ls, .mp-ekg-tabs, .mp-9-nk, [data-gulir]")) { if (h.scrollWidth <= h.clientWidth + 2) continue; const a = h.querySelector<HTMLElement>(".is-on"); if (a) h.scrollLeft = a.offsetLeft - h.offsetLeft - (h.clientWidth - a.offsetWidth) / 2; } }
function onScroll(hub: HubView, a: Aids) {
	const main = hub.mainEl; const max = main.scrollHeight - main.clientHeight;
	const long = max > main.clientHeight * 1.2;
	const bar = main.querySelector<HTMLElement>(":scope > .mp-topbar .mp-v3-prog > div");
	if (bar) {
		const w = long ? `${Math.min(100, (main.scrollTop / Math.max(1, max)) * 100)}%` : "0%";
		if (bar.style.width !== w) bar.style.width = w;
		if (bar.hasClass("is-init")) { void bar.offsetWidth; window.requestAnimationFrame(() => bar.removeClass("is-init")); }
	}
	const show = main.scrollTop > main.clientHeight * 1.3;
	const tg = (el: HTMLElement, c: string, on: boolean) => { if (el.hasClass(c) !== on) el.toggleClass(c, on); };
	tg(a.top, "is-on", show);
	if (a.menu.dataset.n && !main.querySelector(".mp-ml-berdaftar")) delete a.menu.dataset.n;
	tg(a.menu, "is-on", show && a.heads.length >= 4);
	if (!show) tg(a.sheet, "is-open", false);
	// sorot chip "Lompat ke" yang aktif
	const jb = hub.mainEl.querySelector(".mp-v3-jump"); if (!jb || !a.heads.length) return;
	const y = main.getBoundingClientRect().top + 130;
	let cur = 0; a.heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= y) cur = i; });
	jb.querySelectorAll<HTMLElement>(".mp-v3-jc").forEach((c, i) => tg(c, "is-on", i === cur));
}
function goTo(hub: HubView, h: HTMLElement) {
	const main = hub.mainEl;
	const off = [...main.querySelectorAll<HTMLElement>(".mp-topbar, .mp-k-tabs, .mp-mx-study, .mp-dz-dtop, .mp-jz-nav, .mp-pd-rt")].filter((e) => getComputedStyle(e).position === "sticky").reduce((s, e) => s + e.offsetHeight, 0);
	const y = h.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop - off - 10;
	main.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
	const card = h.closest<HTMLElement>(".mp-k-card, .mp-md-card, section");
	if (card) { card.removeClass("is-fold"); card.addClass("mp-v3-flash"); window.setTimeout(() => card.removeClass("mp-v3-flash"), 1200); }
}
function headsOf(page: HTMLElement): HTMLElement[] {
	const calon = [...page.querySelectorAll<HTMLElement>(".mp-k-card-t, .mp-pz-sec, .mp-md-sec-t, .mp-md-card-t, .mp-rd-st, h2, h3")]
		.filter((e) => !e.closest(".mp-k-head, .mp-th-head, .mp-flow, .mp-v3-jump, .mp-mx-hero, .mp-dzh-hero, [role=dialog], .mp-k-res") && (e.textContent ?? "").trim().length > 1);
	if (calon.length < 4) return []; // terlalu sedikit untuk "Lompat ke": tidak perlu membaca tata letak
	const cand = calon.filter((e) => e.offsetParent !== null);
	// hanya judul tingkat atas (bukan judul di dalam kartu yang ada di dalam kartu lain)
	return cand.filter((e) => !cand.some((o) => o !== e && o.closest(".mp-k-card, .mp-md-card") && e.closest(".mp-k-card, .mp-md-card") !== o.closest(".mp-k-card, .mp-md-card") && o.closest(".mp-k-card, .mp-md-card")!.contains(e))).slice(0, 18);
}
function jumpNav(hub: HubView, page: HTMLElement, pid: string, a: Aids) {
	a.heads = [];
	if (NO_JUMP.has(pid) || page.hasClass("mp-9") || page.querySelector(".mp-9, .mp-jz-nav")) return; // halaman interaktif MedPro 9 punya navigasinya sendiri
	// 5.9.1: bilah "Lompat ke" dipasang SEKETIKA saat halaman digambar. Dulu dipasang 60 ms kemudian, sehingga
	// setiap kali halaman digambar ulang (mengubah isian, memilih tab, sinkron) isinya meloncat ±45 px naik lalu
	// turun lagi — terlihat seperti berkedip. Percobaan kedua tetap ada untuk isi yang dimuat menyusul.
	if (placeJump(hub, page, a)) return;
	window.setTimeout(() => { if (page.isConnected && !page.querySelector(".mp-v3-jump")) { placeJump(hub, page, a); onScroll(hub, a); } }, 60);
}
function placeJump(hub: HubView, page: HTMLElement, a: Aids): boolean {
	if (!page.isConnected) return false;
	const main = hub.mainEl;
	const hs = headsOf(page);
	if (hs.length < 4 || main.scrollHeight < main.clientHeight * 2.4) return false;
	a.heads = hs;
	page.querySelector(".mp-v3-jump")?.remove();
	// letakkan setelah bilah tab (isi yang dilompati milik tab aktif), kalau tidak ada: setelah kepala halaman
	const anchor = page.querySelector<HTMLElement>(".mp-th > .mp-th-tabs")
		?? page.querySelector<HTMLElement>(":scope > .mp-k-tabs, :scope > .mp-k > .mp-k-tabs")
		?? page.querySelector<HTMLElement>(":scope > .mp-k-head, :scope > .mp-th-head, :scope > .mp-k > .mp-k-head, :scope > .mp-dzh");
	const bar = document.createElement("div"); bar.className = "mp-v3-jump";
	bar.createSpan({ cls: "mp-v3-jl", text: "Lompat ke" });
	hs.forEach((h) => { const t = (h.textContent ?? "").trim().replace(/\s+/g, " "); const c = bar.createEl("button", { cls: "mp-v3-jc", text: t.length > 28 ? t.slice(0, 27) + "…" : t }); c.onclick = () => goTo(hub, h); });
	const first = page.firstElementChild as HTMLElement | null;
	const firstOk = !!first && !first.hasClass("mp-demo-cta") && first.offsetHeight < main.clientHeight * 0.6;
	if (anchor && anchor.parentElement) anchor.insertAdjacentElement("afterend", bar);
	else if (firstOk) first!.insertAdjacentElement("afterend", bar);
	else page.prepend(bar);
	// saat pindah halaman: ikut animasi masuk berjenjang seperti blok di sekitarnya
	if (bar.parentElement === page && (bar.previousElementSibling ?? bar.nextElementSibling)?.hasClass("mp-v3-in")) { bar.style.setProperty("--i", String(Math.min(13, [...page.children].indexOf(bar)))); bar.addClass("mp-v3-in"); }
	return true;
}
function drawSheet(hub: HubView, a: Aids) {
	a.sheet.empty();
	const h = a.sheet.createDiv("mp-v3-sh"); h.createSpan({ text: "Lompat ke bagian" }); const x = h.createEl("button", { text: "✕", attr: { "aria-label": "Tutup" } }); x.onclick = () => a.sheet.removeClass("is-open");
	const l = a.sheet.createDiv("mp-v3-sl");
	a.heads.forEach((hd, i) => { const b = l.createEl("button", { cls: "mp-v3-si" }); b.createSpan({ cls: "mp-v3-sn", text: String(i + 1) }); b.createSpan({ text: (hd.textContent ?? "").trim() }); b.onclick = () => { a.sheet.removeClass("is-open"); goTo(hub, hd); }; });
}

/** Bagian-bagian halaman yang sedang terbuka — dipakai pencarian cepat (Ctrl K) untuk lompat langsung. */
export function pageSections(hub: HubView): { t: string; go: () => void }[] {
	const page = hub.mainEl?.querySelector<HTMLElement>(":scope > .mp-page"); if (!page) return [];
	const a = AIDS.get(hub);
	const hs = a?.heads.length ? a.heads.filter((h) => h.isConnected) : headsOf(page);
	return hs.map((h) => ({ t: (h.textContent ?? "").trim().replace(/\s+/g, " "), go: () => goTo(hub, h) })).filter((x) => x.t.length > 1);
}

// ------------------------------------------------------------------ draf melayang
function draftDock(hub: HubView, pid: string, nav: boolean) {
	const main = hub.mainEl; if (!main) return;
	const root = (main.closest(".mp") as HTMLElement | null) ?? main.parentElement!;
	const old = root.querySelector<HTMLElement>(".mp-v3-drafts");
	if (pid === "med" || pid === "mpasien") { old?.remove(); return; } // Beranda punya kartu Lanjutkan, ruang pasien punya daftar Perlu ditindak
	const v = vs(hub);
	const ds = activeDrafts(hub).filter((d) => !(d.hide ?? d.page === pid) && !v.hide.includes(`${d.k}:${isoDay()}`));
	if (!ds.length) { old?.remove(); return; }
	// sejajarkan dengan kolom isi (bukan menutupi sidebar di layar lebar)
	const off = main.getBoundingClientRect().left - root.getBoundingClientRect().left;
	// 5.9.1: isi sama → biarkan apa adanya (dulu dibuat ulang & meluncur masuk lagi setiap kali halaman digambar)
	const sig = JSON.stringify([ds.map((d) => [d.k, d.t, d.s]), Math.round(off)]);
	if (old && old.dataset.sig === sig) return;
	old?.remove();
	// 10.1: satu pil yang tenang; lebih dari satu pekerjaan dibuka sebagai daftar
	const w = root.createDiv("mp-v3-drafts is-satu" + (old && !nav ? " is-still" : "")); w.dataset.sig = sig; if (off > 0) w.style.left = `${Math.round(off) + 14}px`; const d = ds[0], satu = ds.length === 1, b = w.createDiv("mp-v3-dp"), go = b.createEl("button", { cls: "mp-v3-dpg", attr: { type: "button" } });
	setIcon(go.createSpan({ cls: "mp-v3-dpi", attr: { "aria-hidden": "true" } }), satu ? "file-pen-line" : "list-checks"); const t = go.createDiv(); t.createDiv({ cls: "mp-v3-dpt", text: satu ? `Lanjutkan ${d.t.replace(" \u00b7 ", ", ")}` : `${ds.length} pekerjaan belum selesai` }); t.createDiv({ cls: "mp-v3-dps", text: satu ? d.s : ds.map((x) => x.t.split(" \u00b7 ")[0].toLowerCase()).join(", ") }); go.onclick = () => { if (satu) (d.go ?? (() => hub.navigate(d.page as Parameters<HubView["navigate"]>[0])))(); else void import("./padu/kerja").then((m) => m.bukaKerja(hub, "draf")); };
	const x = b.createEl("button", { cls: "mp-v3-dpx", attr: { type: "button", "aria-label": "Sembunyikan sampai besok", title: "Sembunyikan sampai besok" } }); setIcon(x, "x"); x.onclick = () => { v.hide = [...v.hide.filter((y) => y.endsWith(isoDay())), ...ds.map((y) => `${y.k}:${isoDay()}`)]; hub.plugin.requestSave(); w.remove(); };
}

// ------------------------------------------------------------------ titik masuk
const LAST_PID = new WeakMap<HubView, string>();
export function enhancePage(hub: HubView, page: HTMLElement) {
	const pid = hub.page as string;
	// 5.9.1: per tampilan — dengan dua tab MedPro, variabel bersama membuat animasi masuk diputar ulang tiap gambar ulang
	const nav = pid !== LAST_PID.get(hub); LAST_PID.set(hub, pid);
	const meta = PAGES[pid as keyof typeof PAGES]; if (meta) page.style.setProperty("--pc", meta.color);
	if (nav) {
		// animasi masuk berjenjang untuk blok tingkat atas
		// tulis dulu untuk semua, baca gaya sekali setelah halaman selesai digambar (dulu tulis-baca bergantian = gaya seluruh halaman dihitung berulang).
		// Mikrotugas berjalan sebelum bingkai pertama tampil, jadi elemen lengket tidak sempat ikut beranimasi.
		const L = [...page.children].slice(0, 14) as HTMLElement[]; L.forEach((e, i) => { e.style.setProperty("--i", String(i)); e.addClass("mp-v3-in"); });
		queueMicrotask(() => { for (const e of L) if (e.isConnected && getComputedStyle(e).position === "sticky") { e.style.removeProperty("--i"); e.removeClass("mp-v3-in"); } });
	}
	try { countUp(page, pid); } catch (e) { console.error(e); }
	try { draftDock(hub, pid, nav); } catch (e) { console.error(e); }
	try { enhanceReading(hub, page); } catch (e) { console.error(e); }
	try { applyBanner(hub, page); } catch (e) { console.error(e); }
	// terakhir, karena membaca tata letak: semua perubahan isi halaman di atas sudah selesai sehingga dihitung sekali saja
	const a = aidsOf(hub);
	if (a) { a.sheet.removeClass("is-open"); jumpNav(hub, page, pid, a); }
}

/** Penanda pengumuman yang sudah dibaca (ganti nilainya bila isi kartu di bawah diperbarui). */
const NEWS = "12.3.0";
/** Kartu sekali-tampil di Beranda: apa yang baru dan cara memakainya. */
/** 5.3: sudah melihat pengumuman versi ini? (`set` = tandai sudah dilihat) */
export function whatsNewSeen(hub: HubView, set = false): boolean {
	const v = vs(hub);
	if (set) { v.seen = NEWS; hub.plugin.requestSave(); }
	return v.seen === NEWS;
}
export function whatsNewCard(hub: HubView, el: HTMLElement, onDone?: () => void) {
	if (whatsNewSeen(hub) && !onDone) return;
	const c = el.createDiv("mp-v3-new"), kenal11 = vs(hub).seen === "11.0.0"; // sudah membaca pengumuman 11: menu dan ruang pasien tidak perlu diterangkan lagi
	const h = c.createDiv("mp-v3-nh"); h.createSpan({ cls: "mp-v3-nb", text: "BARU" }); h.createSpan({ cls: "mp-v3-nt", text: "MedPro 12.3: Materi lebih lengkap" });
	const g = c.createDiv("mp-v3-ng");
	const it = (ic: string, t: string, d: string) => { const x = g.createDiv("mp-v3-ni"); setIcon(x.createSpan({ cls: "mp-v3-nic", attr: { "aria-hidden": "true" } }), ic); const tt = x.createDiv(); tt.createDiv({ cls: "mp-v3-nit", text: t }); tt.createDiv({ cls: "mp-v3-nid", text: d }); };
	it("book-open", "55 penyakit dan 41 obat baru", "Antara lain sepsis neonatorum, gigitan ular, keracunan parasetamol, HELLP, klozapin, lamotrigin, dan dabigatran. Obat barunya ikut dalam pemeriksaan interaksi, ginjal, hati, dan kehamilan.");
	it("message-circle-question", "Anamnesis beserta maknanya", "Semua 870 penyakit kini punya arti jawaban pasien, patofisiologi bertahap, dan arti hasil penunjang. Bila diambil dari buku, halamannya tertulis di ujung baris.");
	it("stethoscope", "11 pemeriksaan baru dan kekuatan tanda", "Survei ABCDE, Dix-Hallpike dan HINTS, strok cepat, dan kaki diabetes. Tab Temuan kini memuat sensitivitas, spesifisitas, dan LR untuk 77 tanda.");
	it("pill", "186 templat resep dan catatan obat", "Semua 397 obat punya catatan ginjal, hati, edukasi, dan tips. Cocokkan dosis dengan pasien dan pedoman setempat sebelum dipakai.");
	it("library", "40 bab pendalaman", "Nyeri dada, sesak, sinkop, membaca EKG dan foto toraks, sampai koreksi elektrolit, lengkap dengan kartu, soal, dan kasus.");
	it("hand", "Simulator jahit 3D", "Jarum, benang, dan jaringannya bergerak dan dimainkan sendiri, dari menusuk sampai memotong benang. Ada di Belajar, Simulasi klinis, Surgical Skills Lab.");
	it("route", "Alur belajar di setiap penyakit", "Dari halaman penyakit langsung ke citra, alat medis, anatomi, diagnosis banding, dan stasiun OSCE, lalu kembali ke posisi baca semula.");
	it("scan", "Radiologi interaktif", "Baca citranya dulu, kunci jawaban, baru lihat acuannya. Ada tandai lokasi, berburu irisan, gambar batas, duel dua diagnosis, dan jaga IGD.");
	it("briefcase-medical", "Alat medis 3D", "124 alat yang bisa diputar, dipotong, dirakit, dan dibandingkan, ditambah simulator baki, monitor, defibrilator, dan suara jantung.");
	it("repeat", "Kesalahan menjadi latihan", "Yang salah saat yakin diulang lebih dulu. Hasil dengan petunjuk dihitung terpisah dari hasil mandiri.");
	it("package-open", "Paket citra dipilih sendiri", "28 kasus sudah ada di plugin. Dua paket tambahan 5,0 dan 5,7 MB hanya diunduh bila Anda memasangnya. Citra milik sendiri juga bisa diimpor.");
	if (!kenal11) { it("panel-left", "Menu menjadi tujuh kelompok", "Tidak ada halaman yang hilang. Cari apa saja dengan Ctrl K, atau buka Semua fitur."); it("contact", "Pilih pasien sekali", "Resep, kalkulator, lab, SBAR, dan CPPT mengikuti pasien yang sama. Isian tiap pasien disimpan terpisah."); }
	it("archive-restore", "Data lama tetap utuh", "Salinannya dibuat otomatis sebelum pembaruan dan bisa dikembalikan dari halaman Sinkron. Bintang instrumen dan skor radiologi lama ikut dipindah.");
	it("info", "Status isi", "Semua untuk belajar, bukan untuk membaca citra pasien. Materi disusun dari rujukan yang tercantum dan belum ditinjau dokter atau radiolog per butir.");
	const row = c.createDiv("mp-v3-nrow");
	const ph = row.createEl("button", { cls: "mp-v3-ngo", text: "Buka Semua fitur" });
	const ok = row.createEl("button", { cls: "mp-v3-nok", text: "Mengerti" });
	const done = () => { whatsNewSeen(hub, true); c.addClass("is-out"); window.setTimeout(() => c.remove(), 260); onDone?.(); };
	ph.onclick = () => { done(); void import("./pusat").then((m) => m.openPusat(hub)); };
	ok.onclick = done;
}
