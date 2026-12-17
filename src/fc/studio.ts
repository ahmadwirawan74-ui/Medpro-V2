/**
 * MedPro 5.13 — halaman "Studio Flashcard": belajar hari ini, dek pilihan sendiri (materi apa saja, berurutan/acak),
 * statistik, sinkron & cadangan antarperangkat, pengaturan FSRS & pengingat.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { pageHead } from "../kit";
import { dsBtn, dsCard, dsConfirm, dsEmpty, dsSection, dsTabs } from "../ui/ds";
import { rnLoad } from "../rn/store";
import { ioSection, type UserIo } from "../rn/io";
import { DECK_COLORS, DECK_ICONS, deckDelete, deckSave, decksLoad, deckUid, onDecks } from "./decks";
import { ivlLabel } from "./fsrs";
import { buildQueue, countOf } from "./queue";
import { askNotifyPermission, icsExport } from "./remind";
import { openReview } from "./review";
import { CATALOG, itemsByIds, mdFiles, resolveSel, rnTree, scheduledItems, selLabel } from "./sources";
import { bagMastery, forecastBars, heatmap, mastery, summary } from "./stats";
import { allFlags, devices, fcFlush, fcInit, fcSaveSettings, fcSet, listBackups, listLocalData, looksReset, onFc, restoreBackup, restoreLocalData, saveLog, setFlag, snapshot, streak, todayCounts } from "./store";
import type { Deck, FcItem, Order, QOpt, Scope, Sel } from "./types";

const C = "#7c3aed";
type Tab = "hari" | "dek" | "buat" | "stat" | "sinkron" | "atur";
const S: { tab: Tab; draft: Deck | null; pick: string; q: string } = { tab: "hari", draft: null, pick: "dz", q: "" };
const fmt = (n: number) => n.toLocaleString("id-ID");
const ORDER_L: Record<Order, string> = { urut: "Berurutan", acak: "Acak", due: "Jatuh tempo dulu" };
const SCOPE_L: Record<Scope, string> = { jadwal: "Sesuai jadwal FSRS", semua: "Semua kartu (dari awal)", baru: "Hanya kartu baru", lupa: "Yang sering lupa" };
const qOf = (d: Pick<Deck, "order" | "scope" | "newMax" | "revMax">, practice = false): QOpt => ({ order: d.order, scope: d.scope, newMax: d.newMax || fcSet().newPerDay, revMax: d.revMax || fcSet().revPerDay, practice });

/** Buka Studio pada tab tertentu (dari pengingat/menu lain). */
export function openStudio(hub: HubView, tab: Tab = "hari") { S.tab = tab; hub.navigate("mflash"); }
/** Mulai belajar dari pilihan materi apa pun (dipakai halaman penyakit, obat, pemfis, RemNote…). */
export async function studySel(hub: HubView, sel: Sel[], title: string, o: Partial<QOpt> & { icon?: string; ioOne?: boolean } = {}) {
	const items = await resolveSel(hub, sel, { ioOne: o.ioOne });
	if (!items.length) { new Notice("Belum ada kartu untuk materi ini."); return; }
	await openReview(hub, { title, icon: o.icon ?? "🗂️", color: C, items, q: { order: o.order ?? fcSet().order, scope: o.scope ?? "jadwal", newMax: o.newMax ?? fcSet().newPerDay, revMax: o.revMax ?? fcSet().revPerDay, practice: o.practice } });
}
/** Ulang semua yang jatuh tempo dari semua sumber. */
export async function studyDue(hub: HubView) {
	await fcInit(hub.plugin);
	const items = await scheduledItems(hub);
	await openReview(hub, { title: "Ulangan hari ini", icon: "🔥", color: C, items, q: { order: "due", scope: "jadwal", newMax: 0, revMax: fcSet().revPerDay }, backLabel: "Kembali ke Studio" });
}

export function renderStudio(hub: HubView, el: HTMLElement) {
	const w = window as unknown as { __mpFcTab?: Tab }; if (w.__mpFcTab) { S.tab = w.__mpFcTab; w.__mpFcTab = undefined; }
	pageHead(el, { icon: "layers", title: "Studio Flashcard", sub: "Pilih materi apa saja · berurutan atau acak · FSRS mengatur kapan kartu muncul lagi (menit → jam → hari → bulan) · tersinkron di semua perangkat", color: C });
	const body = el.createDiv("mp-fc-studio");
	const host = body.createDiv(); host.createDiv({ cls: "mp-small mp-muted", text: "Memuat jadwal…" });
	void (async () => {
		await fcInit(hub.plugin);
		host.empty();
		dsTabs(host, [{ id: "hari", label: "Hari ini", icon: "flame" }, { id: "dek", label: "Dek", icon: "layers" }, { id: "buat", label: S.draft?.upd ? "Ubah dek" : "Buat dek", icon: "plus" }, { id: "stat", label: "Statistik", icon: "bar-chart-3" }, { id: "sinkron", label: "Sinkron & cadangan", icon: "refresh-cw" }, { id: "atur", label: "Pengaturan", icon: "settings" }], S.tab, (t) => { S.tab = t as Tab; hub.renderPage(); }, "Studio Flashcard");
		const pane = host.createDiv("mp-fc-pane");
		if (S.tab === "hari") today(hub, pane);
		else if (S.tab === "dek") deckList(hub, pane);
		else if (S.tab === "buat") builder(hub, pane);
		else if (S.tab === "stat") stats(hub, pane);
		else if (S.tab === "sinkron") sync(hub, pane);
		else settings(hub, pane);
		// segarkan bila perangkat lain mengirim perubahan
		const off1 = onFc(() => { if (S.tab === "sinkron" || S.tab === "hari") { /* angka diperbarui saat halaman dirender ulang */ } });
		const off2 = onDecks(() => { if (hub.page === "mflash" && (S.tab === "dek" || S.tab === "hari")) hub.renderPage(); });
		const mo = new MutationObserver(() => { if (!el.isConnected) { off1(); off2(); mo.disconnect(); } }); mo.observe(document.body, { childList: true, subtree: true });
	})();
}

// ================================================================ HARI INI
function today(hub: HubView, el: HTMLElement) {
	const r = looksReset(hub.plugin);
	if (r) { const c = dsCard(el, { title: "Progres tampak berkurang", sub: `Tercatat ${r.was} kartu berjadwal, sekarang ${r.now}. Bisa karena sinkron belum selesai — atau data tereset. Cek cadangan harian.`, icon: "alert-triangle", tone: "amber" }); dsBtn(c, "Buka cadangan & pemulihan", { icon: "life-buoy", variant: "primary", size: "sm", on: () => { S.tab = "sinkron"; hub.renderPage(); } }); }
	const sm = summary(fcSet().leech); const tc = todayCounts(); const due = sm.due + sm.dueNow;
	const hero = el.createDiv("mp-fc-hero");
	const ring = hero.createDiv({ cls: "mp-fc-hring", attr: { role: "img", "aria-label": due ? `${due} kartu jatuh tempo` : "Semua beres" } });
	ring.style.setProperty("--p", String(Math.round((due ? Math.min(1, tc.rev / Math.max(1, tc.rev + due)) : 1) * 100)));
	ring.createDiv({ cls: "mp-fc-hring-v", text: due ? fmt(due) : "✓" }); ring.createDiv({ cls: "mp-fc-hring-l", text: due ? "jatuh tempo" : "beres" });
	const ht = hero.createDiv("mp-fc-hero-t");
	ht.createDiv({ cls: "mp-fc-hero-h", text: due ? `${due} kartu menunggu diulang` : tc.rev ? "Semua kartu hari ini sudah diulang 🎉" : "Belum ada kartu jatuh tempo" });
	ht.createDiv({ cls: "mp-fc-hero-s", text: `Hari ini ${tc.rev} ulangan · ${tc.fresh} kartu baru · ${Math.round(tc.secs / 60)} menit · 🔥 ${streak()} hari beruntun` });
	const chips = ht.createDiv("mp-fc-hero-chips");
	const chip = (t: string, cls: string) => chips.createSpan({ cls: "mp-fc-chip " + cls, text: t });
	chip(`📘 ${sm.learn} belajar`, "is-learn"); chip(`🔁 ${sm.due} ulangan`, "is-rev"); chip(`🌱 ${sm.young} muda`, "is-young"); chip(`🌳 ${sm.mature} matang`, "is-mature");
	if (sm.retention) chip(`🎯 ingatan ±${Math.round(sm.retention * 100)}%`, "is-ret");
	const ha = ht.createDiv("mp-fc-hero-act");
	dsBtn(ha, due ? `Mulai belajar (${due})` : "Ulang semua yang terjadwal", { icon: "play", variant: "primary", size: "lg", on: () => studyDue(hub) });
	if (sm.leech) dsBtn(ha, `Sering lupa (${sm.leech})`, { icon: "bandage", size: "sm", on: () => studySel(hub, [{ k: "leech" }], "Kartu sering lupa", { icon: "🩹", scope: "semua", order: "due" }) });
	if (sm.star) dsBtn(ha, `Berbintang (${sm.star})`, { icon: "star", size: "sm", on: () => studySel(hub, [{ k: "star" }], "Kartu berbintang", { icon: "⭐", scope: "semua", order: "urut" }) });
	// dek
	dsSection(el, "Dek-mu", { sub: "Kartu baru datang dari dek; ulangan dari semua dek digabung di \"Mulai belajar\"", action: { label: "+ Dek baru", on: () => { S.draft = null; S.tab = "buat"; hub.renderPage(); } } });
	const dg = el.createDiv("mp-fc-decks"); dg.createDiv({ cls: "mp-small mp-muted", text: "Memuat dek…" });
	void (async () => {
		const ds = await decksLoad(hub.plugin); dg.empty();
		if (!ds.length) { starters(hub, dg); return; }
		for (const d of ds.slice(0, 6)) deckCard(hub, dg, d);
		if (ds.length > 6) { const b = dg.createEl("button", { cls: "mp-ds-link", text: `Lihat semua ${ds.length} dek →` }); b.onclick = () => { S.tab = "dek"; hub.renderPage(); }; }
	})();
	// prakiraan
	dsSection(el, "7 hari ke depan");
	forecastBars(dsCard(el, { cls: "mp-fc-mini" }), 14);
	const s = fcSet(); el.createDiv({ cls: "mp-small mp-muted mp-fc-note", text: s.remind.on ? `⏰ Pengingat harian pukul ${s.remind.time}${s.remind.sys ? " (notifikasi sistem)" : ""}. Ubah di tab Pengaturan.` : "⏰ Pengingat mati — nyalakan di tab Pengaturan." });
}
function starters(hub: HubView, el: HTMLElement) {
	const T: { icon: string; name: string; color: string; sel: Sel[]; sub: string; order?: Order }[] = [
		{ icon: "📒", name: "Catatan RemNote-ku", color: "#7c3aed", sel: [{ k: "rnall" }], sub: "Semua kartu RemNote, urut sesuai catatan", order: "urut" },
		{ icon: "📝", name: "Flashcard Obsidian", color: "#0891b2", sel: [{ k: "mdall" }], sub: "Catatan bertag #flashcards di vault-mu", order: "urut" },
		{ icon: "💊", name: "Obat esensial", color: "#059669", sel: [{ k: "obatcat", id: "antibiotik" }, { k: "obatcat", id: "analgesik" }], sub: "Indikasi, dosis, kontraindikasi, efek samping" },
		{ icon: "🩻", name: "Pemeriksaan fisik OSCE", color: "#d97706", sel: [{ k: "pfg", id: "umum" }, { k: "pfg", id: "kardio" }], sub: "Langkah, hasil normal, arti temuan", order: "urut" },
		{ icon: "🖼️", name: "Image occlusion-ku", color: "#db2777", sel: [{ k: "ioall" }], sub: "Gambar buatanmu sendiri" },
	];
	const box = el.createDiv("mp-fc-starters");
	box.createDiv({ cls: "mp-small mp-muted", text: "Belum ada dek. Mulai dari salah satu ini, atau buat dek sendiri dari materi apa saja:" });
	const g = box.createDiv("mp-fc-decks");
	for (const t of T) {
		const c = g.createEl("button", { cls: "mp-fc-deck is-starter", attr: { type: "button" } }); c.style.setProperty("--dc", t.color);
		c.createDiv({ cls: "mp-fc-deck-ic", text: t.icon }); const tt = c.createDiv("mp-fc-deck-t"); tt.createDiv({ cls: "mp-fc-deck-n", text: t.name }); tt.createDiv({ cls: "mp-fc-deck-s", text: t.sub });
		c.onclick = async () => { const d: Deck = { id: deckUid(), name: t.name, icon: t.icon, color: t.color, sel: t.sel, order: t.order ?? "due", scope: "jadwal", upd: 0, made: Date.now() }; await deckSave(hub.plugin, d); new Notice(`Dek "${t.name}" dibuat.`); hub.renderPage(); };
	}
}
function deckCard(hub: HubView, el: HTMLElement, d: Deck) {
	const c = el.createDiv("mp-fc-deck"); c.style.setProperty("--dc", d.color);
	c.createDiv({ cls: "mp-fc-deck-ic", text: d.icon });
	const tt = c.createDiv("mp-fc-deck-t");
	tt.createDiv({ cls: "mp-fc-deck-n", text: d.name });
	const sub = tt.createDiv({ cls: "mp-fc-deck-s", text: `${d.sel.length} materi · ${ORDER_L[d.order]} · menghitung…` });
	const nums = c.createDiv("mp-fc-deck-nums");
	const act = c.createDiv("mp-fc-deck-act");
	const play = dsBtn(act, "Belajar", { icon: "play", variant: "primary", size: "sm", on: () => runDeck(hub, d) });
	const more = act.createEl("button", { cls: "mp-fc-deck-more", attr: { type: "button", "aria-label": "Pilihan dek" } }); setIcon(more, "more-vertical");
	more.onclick = (e) => {
		e.stopPropagation(); c.querySelector(".mp-fc-menu")?.remove(); const m = c.createDiv("mp-fc-menu");
		const it = (ic: string, t: string, f: () => void) => { const b = m.createEl("button", { cls: "mp-fc-mi", attr: { type: "button" } }); b.createSpan({ text: ic }); b.createSpan({ text: t }); b.onclick = () => { m.remove(); f(); }; };
		it("▶️", "Latihan semua kartu berurutan", () => void runDeck(hub, d, { scope: "semua", order: "urut", practice: true }));
		it("🔀", "Latihan acak (tidak mengubah jadwal)", () => void runDeck(hub, d, { scope: "semua", order: "acak", practice: true }));
		it("🌱", "Hanya kartu baru", () => void runDeck(hub, d, { scope: "baru", order: "urut" }));
		it("✏️", "Ubah dek", () => { S.draft = JSON.parse(JSON.stringify(d)) as Deck; S.tab = "buat"; hub.renderPage(); });
		it("🗑️", "Hapus dek", async () => { if (!window.confirm(`Hapus dek "${d.name}"? Jadwal kartunya tetap disimpan.`)) return; await deckDelete(hub.plugin, d.id); hub.renderPage(); });
		const off = (ev: PointerEvent) => { if (!m.contains(ev.target as Node)) { m.remove(); document.removeEventListener("pointerdown", off, true); } }; window.setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
	};
	void (async () => {
		const items = await resolveSel(hub, d.sel, { ioOne: d.ioOne });
		const k = countOf(items); const ms = mastery(items.map((x) => x.id));
		sub.setText(`${fmt(items.length)} kartu · ${ORDER_L[d.order]} · ${SCOPE_L[d.scope]} · dikuasai ${ms.pct}%`);
		const n = (v: number, l: string, cls: string) => { const x = nums.createDiv("mp-fc-deck-num " + cls); x.createDiv({ text: fmt(v) }); x.createDiv({ cls: "mp-fc-deck-nl", text: l }); };
		n(Math.min(k.fresh, d.newMax || fcSet().newPerDay), "baru", "is-new"); n(k.learn, "belajar", "is-learn"); n(k.review, "ulang", "is-rev");
		if (!k.learn && !k.review && !k.fresh) play.querySelector("span:last-child")?.setText("Latihan");
		const bar = c.createDiv("mp-fc-deck-bar"); bar.createDiv().style.width = `${ms.pct}%`;
	})();
}
async function runDeck(hub: HubView, d: Deck, over: Partial<QOpt> = {}) {
	const items = await resolveSel(hub, d.sel, { ioOne: d.ioOne });
	if (!items.length) { new Notice("Dek ini belum punya kartu — cek materinya (mis. catatan RemNote belum diimpor)."); return; }
	const q = { ...qOf(d), ...over };
	let queue = buildQueue(items, q);
	// batas kartu baru harian tercapai tetapi dek masih punya kartu baru → tawarkan tambahan
	if (!queue.length && !over.scope) {
		const k = countOf(items); const lim = fcSet().newPerDay;
		if (k.fresh && todayCounts().fresh >= lim) {
			const ok = await dsConfirm(hub.contentEl, { title: "Batas kartu baru tercapai", message: `Hari ini kamu sudah mempelajari ${todayCounts().fresh} kartu baru (batas ${lim}). Tambah 10 kartu baru lagi dari dek "${d.name}"? Terlalu banyak kartu baru sekaligus membuat ulangan besok menumpuk.`, confirm: "Tambah 10 kartu", cancel: "Latihan bebas saja", icon: "layers" });
			if (ok) { queue = buildQueue(items, { ...q, scope: "baru", newMax: 10 }); if (queue.length) { await openReview(hub, { title: d.name, icon: d.icon, color: d.color, items, q: { ...q, scope: "baru", newMax: 10 }, queue, backLabel: "Kembali ke Studio", onDone: () => { if (hub.page === "mflash") hub.renderPage(); } }); return; } }
		}
	}
	if (!queue.length && !over.scope) { await openReview(hub, { title: d.name, icon: d.icon, color: d.color, items, q: { ...q, scope: "semua", order: d.order === "due" ? "urut" : d.order, practice: true }, sub: "Tidak ada yang jatuh tempo / batas kartu baru tercapai — latihan bebas (jadwal tidak berubah)", backLabel: "Kembali ke Studio" }); return; }
	await openReview(hub, { title: d.name, icon: d.icon, color: d.color, items, q, queue, backLabel: "Kembali ke Studio", onDone: () => { if (hub.page === "mflash") hub.renderPage(); } });
}

// ================================================================ DEK
function deckList(hub: HubView, el: HTMLElement) {
	const top = el.createDiv("mp-rn-prow");
	dsBtn(top, "Dek baru", { icon: "plus", variant: "primary", size: "sm", on: () => { S.draft = null; S.tab = "buat"; hub.renderPage(); } });
	const g = el.createDiv("mp-fc-decks is-all"); g.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => { const ds = await decksLoad(hub.plugin); g.empty(); if (!ds.length) { starters(hub, g); return; } for (const d of ds) deckCard(hub, g, d); })();
	dsSection(el, "Image occlusion buatanmu");
	ioSection(hub, el.createDiv(), (its: UserIo[], title: string) => void studySel(hub, its.map((x) => ({ k: "io" as const, id: x.id })), title, { icon: "🖼️", scope: "semua", order: "urut" }));
}

// ================================================================ BUAT / UBAH DEK
function builder(hub: HubView, el: HTMLElement) {
	const d: Deck = (S.draft ??= { id: deckUid(), name: "", icon: "🗂️", color: DECK_COLORS[0], sel: [], order: "urut", scope: "jadwal", upd: 0, made: Date.now() });
	const head = dsCard(el, { cls: "mp-fc-bhead" });
	const r1 = head.createDiv("mp-fc-brow");
	const icb = r1.createEl("button", { cls: "mp-fc-bic", text: d.icon, attr: { type: "button", "aria-label": "Pilih ikon" } }); icb.style.setProperty("--dc", d.color);
	icb.onclick = () => { const i = DECK_ICONS.indexOf(d.icon); d.icon = DECK_ICONS[(i + 1) % DECK_ICONS.length]; icb.setText(d.icon); };
	const nm = r1.createEl("input", { cls: "mp-rn-in mp-fc-bname", attr: { type: "text", placeholder: "Nama dek (mis. Kardiologi minggu ini)", "aria-label": "Nama dek" } }); nm.value = d.name; nm.oninput = () => { d.name = nm.value; };
	const cols = head.createDiv("mp-fc-cols");
	for (const c of DECK_COLORS) { const b = cols.createEl("button", { cls: "mp-fc-col" + (c === d.color ? " is-on" : ""), attr: { type: "button", "aria-label": `Warna ${c}` } }); b.style.background = c; b.onclick = () => { d.color = c; icb.style.setProperty("--dc", c); cols.querySelectorAll(".mp-fc-col").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); }; }
	// terpilih
	dsSection(el, "Materi terpilih", { sub: "Campur bebas: penyakit, bagian, obat, pemeriksaan fisik, catatan RemNote, catatan Obsidian, gambar" });
	const chosen = el.createDiv("mp-fc-chosen");
	const est = el.createDiv("mp-fc-est");
	let estT = 0;
	const drawChosen = () => {
		chosen.empty();
		if (!d.sel.length) chosen.createDiv({ cls: "mp-small mp-muted", text: "Belum ada — pilih dari daftar di bawah." });
		d.sel.forEach((s, i) => { const ch = chosen.createDiv("mp-fc-sel"); ch.createSpan({ text: selLabel(s) }); const x = ch.createEl("button", { text: "×", attr: { type: "button", "aria-label": "Hapus" } }); x.onclick = () => { d.sel.splice(i, 1); drawChosen(); drawPick(); }; });
		window.clearTimeout(estT); est.setText(d.sel.length ? "Menghitung kartu…" : "");
		if (d.sel.length) estT = window.setTimeout(async () => { const items = await resolveSel(hub, d.sel, { ioOne: d.ioOne }); const k = countOf(items); est.setText(`${fmt(items.length)} kartu · ${fmt(k.fresh)} baru · ${fmt(k.learn + k.review)} jatuh tempo · ${fmt(k.later)} terjadwal nanti`); }, 250);
	};
	const has = (s: Sel) => d.sel.some((x) => JSON.stringify(x) === JSON.stringify(s));
	const toggle = (s: Sel) => { if (has(s)) d.sel = d.sel.filter((x) => JSON.stringify(x) !== JSON.stringify(s)); else d.sel.push(s); drawChosen(); drawPick(); };
	// pemilih
	dsSection(el, "Pilih materi");
	const pickTabs = el.createDiv();
	const search = el.createEl("input", { cls: "mp-rn-in", attr: { type: "search", placeholder: "Cari…", "aria-label": "Cari materi" } }); search.value = S.q;
	const list = el.createDiv("mp-fc-plist");
	const row = (label: string, sub: string, s: Sel, color?: string) => {
		const b = list.createEl("button", { cls: "mp-fc-pi" + (has(s) ? " is-on" : ""), attr: { type: "button", "aria-pressed": String(has(s)) } });
		if (color) b.style.setProperty("--dc", color);
		b.createSpan({ cls: "mp-fc-pck", text: has(s) ? "✓" : "+" });
		const t = b.createDiv("mp-grow"); t.createDiv({ cls: "mp-fc-pt", text: label }); if (sub) t.createDiv({ cls: "mp-fc-ps", text: sub });
		b.onclick = () => toggle(s);
	};
	const drawPick = () => {
		pickTabs.empty(); list.empty();
		dsTabs(pickTabs, [{ id: "dz", label: "Penyakit" }, { id: "bag", label: "Bagian" }, { id: "obat", label: "Obat" }, { id: "pf", label: "Pemfis" }, { id: "rn", label: "RemNote" }, { id: "md", label: "Obsidian" }, { id: "io", label: "Gambar" }, { id: "khusus", label: "Khusus" }], S.pick, (t) => { S.pick = t; S.q = ""; search.value = ""; drawPick(); }, "Sumber materi");
		const q = search.value; S.q = q;
		search.style.display = ["dz", "obat", "pf", "rn", "md"].includes(S.pick) ? "" : "none";
		if (S.pick === "dz") for (const x of CATALOG.dz(q)) row(x.name, `SKDI ${x.lvl}${x.en ? ` · ${x.en}` : ""}`, { k: "dz", id: x.id });
		else if (S.pick === "bag") for (const b of CATALOG.bagian()) row(b.name, `${b.n} penyakit + catatan RemNote spesialisasi ini`, { k: "bag", id: b.id }, b.c);
		else if (S.pick === "obat") { if (!q) for (const c of CATALOG.obatCat()) row(`${c.icon} ${c.name}`, `${c.n} obat — semua sekaligus`, { k: "obatcat", id: c.id }, c.color); for (const x of CATALOG.obat(q).slice(0, q ? 80 : 30)) row(`💊 ${x.name}`, x.cls, { k: "obat", id: x.id }); }
		else if (S.pick === "pf") { if (!q) for (const g of CATALOG.pfg()) row(`${g.icon} ${g.name}`, `${g.n} materi — semua sekaligus`, { k: "pfg", id: g.id }); for (const x of CATALOG.pf(q).slice(0, q ? 80 : 30)) row(`🩻 ${x.name}`, x.goal.slice(0, 90), { k: "pf", id: x.id }); }
		else if (S.pick === "rn") {
			list.createDiv({ cls: "mp-small mp-muted", text: "Memuat catatan…" });
			void (async () => {
				const pk = await rnLoad(hub); list.empty();
				if (!pk) { dsEmpty(list, "book-marked", "Belum ada catatan RemNote", "Impor ekspor RemNote dulu di halaman Catatan RemNote.", { label: "Buka Catatan RemNote", on: () => hub.navigate("mremnote") }); return; }
				row("📒 Semua catatan RemNote", `${fmt(pk.cards.length)} kartu`, { k: "rnall" });
				const s = q.trim().toLowerCase();
				for (const t of rnTree(pk).filter((x) => !s || x.t.toLowerCase().includes(s)).slice(0, 150)) row(`${"  ".repeat(t.depth)}${t.depth ? "↳ " : ""}${t.t}`, `${fmt(t.cards)} kartu${t.kids ? ` · ${t.kids} subjudul` : ""}`, { k: "rn", r: t.rid, t: t.t });
			})();
		} else if (S.pick === "md") {
			list.createDiv({ cls: "mp-small mp-muted", text: "Mencari catatan bertag #flashcards…" });
			void (async () => {
				const fs = await mdFiles(hub, true); list.empty();
				if (!fs.length) { dsEmpty(list, "file-text", "Belum ada catatan flashcard", `Catatan dengan tag #${fcSet().mdTag} (format Flashcard Hafalan: "Tanya :: Jawab", cloze {{…}}, baris "?") akan muncul di sini.`); return; }
				row("📝 Semua flashcard Obsidian", `${fmt(fs.reduce((a, f) => a + f.cards.length, 0))} kartu dari ${fs.length} catatan`, { k: "mdall" });
				const s = q.trim().toLowerCase();
				for (const f of fs.filter((x) => !s || x.path.toLowerCase().includes(s))) row(`📝 ${f.name}`, `${f.cards.length} kartu${f.topic ? ` · #${fcSet().mdTag}/${f.topic}` : ""} · ${f.path}`, { k: "md", path: f.path });
			})();
		} else if (S.pick === "io") {
			list.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
			void (async () => {
				const { ioLoad, groupsOf } = await import("../rn/io"); const m = await ioLoad(hub.plugin); list.empty();
				row("🖼️ Semua image occlusion buatanmu", `${[...m.values()].reduce((a, x) => a + groupsOf(x).length, 0)} kartu`, { k: "ioall" });
				for (const it of m.values()) row(`🖼️ ${it.t}`, `${groupsOf(it).length} kartu${it.seq ? " · berurutan" : ""}`, { k: "io", id: it.id });
				const io = list.createDiv("mp-fc-ioopt"); const l = io.createEl("label", { cls: "mp-rn-opt" }); const cb = l.createEl("input", { attr: { type: "checkbox" } }); cb.checked = !!d.ioOne; l.appendText(" Hanya tutup label yang ditanyakan (label lain terlihat)"); cb.onchange = () => { d.ioOne = cb.checked; };
			})();
		} else {
			row("🩹 Kartu sering lupa", `Kartu yang lupa ≥ ${fcSet().leech} kali (semua sumber)`, { k: "leech" });
			row("⭐ Kartu berbintang", "Kartu yang kamu tandai bintang saat mengulang", { k: "star" });
		}
		if (!list.childElementCount) list.createDiv({ cls: "mp-small mp-muted", text: "Tidak ada yang cocok." });
	};
	let st = 0; search.oninput = () => { window.clearTimeout(st); st = window.setTimeout(drawPick, 160); };
	// opsi
	dsSection(el, "Cara belajar");
	const oc = dsCard(el, { cls: "mp-fc-opts" });
	const seg = <T extends string>(label: string, cur: T, opts: [T, string, string][], on: (v: T) => void) => {
		const g = oc.createDiv("mp-fc-seg-g"); g.createDiv({ cls: "mp-fc-seg-l", text: label });
		const s = g.createDiv({ cls: "mp-fc-seg", attr: { role: "radiogroup", "aria-label": label } });
		for (const [v, t, sub] of opts) { const b = s.createEl("button", { cls: "mp-fc-segb" + (v === cur ? " is-on" : ""), attr: { type: "button", role: "radio", "aria-checked": String(v === cur), title: sub } }); b.createSpan({ text: t }); b.createSpan({ cls: "mp-fc-segs", text: sub }); b.onclick = () => { on(v); s.querySelectorAll(".mp-fc-segb").forEach((x) => { x.removeClass("is-on"); x.setAttr("aria-checked", "false"); }); b.addClass("is-on"); b.setAttr("aria-checked", "true"); drawChosen(); }; }
	};
	seg("Urutan kartu", d.order, [["urut", "Berurutan", "sesuai urutan materi"], ["acak", "Acak", "diacak tiap sesi"], ["due", "Jatuh tempo dulu", "paling mudah lupa duluan"]], (v) => (d.order = v));
	seg("Kartu yang muncul", d.scope, [["jadwal", "Jadwal FSRS", "jatuh tempo + baru"], ["semua", "Semua kartu", "dari awal sampai akhir"], ["baru", "Hanya baru", "belum pernah diulang"]], (v) => (d.scope = v));
	const lim = oc.createDiv("mp-fc-seg-g"); lim.createDiv({ cls: "mp-fc-seg-l", text: "Kartu baru per sesi" });
	const ls = lim.createEl("select", { cls: "dropdown" }); for (const v of [0, 5, 10, 15, 20, 30, 50, 100]) ls.createEl("option", { text: v ? String(v) : `ikut pengaturan (${fcSet().newPerDay})`, attr: { value: String(v) } }); ls.value = String(d.newMax ?? 0); ls.onchange = () => { d.newMax = Number(ls.value) || undefined; };
	// simpan
	const sv = el.createDiv("mp-fc-bsave");
	dsBtn(sv, "Simpan dek", { icon: "save", variant: "primary", on: async () => { if (!d.sel.length) { new Notice("Pilih minimal satu materi."); return; } if (!d.name.trim()) d.name = d.sel.slice(0, 2).map(selLabel).join(" + ").slice(0, 60); await deckSave(hub.plugin, d); new Notice(`💾 Dek "${d.name}" disimpan — ikut tersinkron ke perangkat lain.`); S.draft = null; S.tab = "hari"; hub.renderPage(); } });
	dsBtn(sv, "Mulai tanpa menyimpan", { icon: "play", on: async () => { if (!d.sel.length) { new Notice("Pilih minimal satu materi."); return; } await runDeck(hub, { ...d, name: d.name || "Sesi cepat" }); } });
	if (S.draft && d.upd) dsBtn(sv, "Batal", { variant: "ghost", on: () => { S.draft = null; S.tab = "dek"; hub.renderPage(); } });
	drawChosen(); drawPick();
}

// ================================================================ STATISTIK
function stats(hub: HubView, el: HTMLElement) {
	const sm = summary(fcSet().leech);
	const tiles = el.createDiv("mp-fc-tiles");
	const t = (v: string, l: string, ic: string) => { const x = tiles.createDiv("mp-fc-tile"); x.createDiv({ cls: "mp-fc-tile-ic", text: ic }); x.createDiv({ cls: "mp-fc-tile-v", text: v }); x.createDiv({ cls: "mp-fc-tile-l", text: l }); };
	t(fmt(sm.total), "kartu berjadwal", "🗂️"); t(`${Math.round(sm.retention * 100)}%`, "perkiraan ingatan sekarang", "🎯"); t(fmt(sm.mature), "matang (≥ 21 hari)", "🌳"); t(`${streak()} hr`, "beruntun", "🔥");
	dsSection(el, "Kalender belajar", { sub: "Gabungan semua perangkat" }); heatmap(dsCard(el, {}), 26);
	dsSection(el, "Prakiraan jatuh tempo"); forecastBars(dsCard(el, {}), 30);
	dsSection(el, "Penguasaan per spesialisasi", { sub: "Dari kartu penyakit MedPro yang sudah diulang — kekuatan ingatan × kematangan" });
	const mc = dsCard(el, { cls: "mp-fc-mast" });
	const bm = bagMastery().sort((a, b) => b.pct - a.pct || b.seen - a.seen);
	if (!bm.some((x) => x.seen)) mc.createDiv({ cls: "mp-small mp-muted", text: "Belum ada kartu penyakit yang diulang. Mulai dari tab Kuis & kartu di halaman penyakit, atau buat dek per bagian." });
	for (const b of bm) { const r = mc.createDiv("mp-fc-mrow"); r.createSpan({ cls: "mp-fc-mname", text: b.name }); const tr = r.createDiv("mp-fc-mtrack"); const f = tr.createDiv(); f.style.width = `${b.pct}%`; f.style.background = b.c; r.createSpan({ cls: "mp-fc-mpct", text: b.seen ? `${b.pct}% · ${b.seen}/${b.dz} penyakit` : "—" }); }
	dsSection(el, "Kartu paling sering lupa");
	const lc = dsCard(el, {}); lc.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => {
		const { allCards } = await import("./store");
		const rows = [...allCards()].filter(([, r]) => r[5] >= 2).sort((a, b) => b[1][5] - a[1][5]).slice(0, 15);
		const items = await itemsByIds(hub, new Set(rows.map(([id]) => id))); const by = new Map(items.map((x) => [x.id, x])); lc.empty();
		if (!rows.length) { lc.createDiv({ cls: "mp-small mp-muted", text: "Belum ada — bagus! 🎉" }); return; }
		for (const [id, r] of rows) { const it = by.get(id); if (!it) continue; const row = lc.createDiv("mp-fc-lrow"); const tt = row.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: it.say?.()[0]?.slice(0, 110) || it.grp }); tt.createDiv({ cls: "mp-small mp-muted", text: `${it.ctx ?? it.grp} · lupa ${r[5]}×` }); if (it.open) dsBtn(row, "Buka", { size: "sm", on: () => it.open!() }); }
		dsBtn(lc, "Latih semua kartu sering lupa", { icon: "play", variant: "primary", size: "sm", on: () => studySel(hub, [{ k: "leech" }], "Kartu sering lupa", { icon: "🩹", scope: "semua", order: "due" }) });
	})();
}

// ================================================================ SINKRON & CADANGAN
function sync(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const info = dsCard(el, { title: "Tersambung di semua perangkat", sub: "Progres, dek, image occlusion, tautan & pengaturan disimpan sebagai catatan di folder MedPro/Kartu. Selama HP dan laptop memakai vault yang sama (Obsidian Sync, iCloud, Google Drive, Syncthing…), semuanya ikut. Tiap perangkat menulis berkasnya sendiri lalu digabung — jadi tidak saling menimpa.", icon: "smartphone" });
	const dv = info.createDiv("mp-fc-devs");
	for (const d of devices()) { const r = dv.createDiv("mp-fc-dev" + (d.me ? " is-me" : "")); r.createSpan({ cls: "mp-fc-dev-ic", text: /iPhone|Android|HP/.test(d.name) ? "📱" : "💻" }); const tt = r.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: `${d.name}${d.me ? " (perangkat ini)" : ""}` }); tt.createDiv({ cls: "mp-small mp-muted", text: `${fmt(d.cards)} kartu · terakhir simpan ${d.upd ? new Date(d.upd).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—"}` }); }
	const row = info.createDiv("mp-rn-prow");
	dsBtn(row, "Simpan sekarang", { icon: "save", size: "sm", on: async () => { await fcFlush("simpan manual"); new Notice("💾 Progres flashcard disimpan."); hub.renderPage(); } });
	dsBtn(row, "Buat cadangan sekarang", { icon: "archive", size: "sm", on: async () => { const f = await snapshot("manual"); new Notice(f ? `🗄️ Cadangan dibuat: ${f}` : "Gagal membuat cadangan."); hub.renderPage(); } });
	// log simpan
	dsSection(el, "Log penyimpanan", { sub: "Setiap simpan tercatat — bila jumlah kartu tiba-tiba turun, kamu bisa tahu kapan dan di perangkat mana" });
	const lg = dsCard(el, { cls: "mp-fc-log" });
	const L = saveLog().slice(0, 40);
	if (!L.length) lg.createDiv({ cls: "mp-small mp-muted", text: "Belum ada catatan simpan." });
	// penurunan dihitung per perangkat (berkas tiap perangkat berdiri sendiri)
	const lastBy = new Map<string, number>();
	for (const x of [...L].reverse()) { const prev = lastBy.get(x.dev) ?? -1; (x as { drop?: boolean }).drop = prev > 20 && x.cards < prev * 0.6; lastBy.set(x.dev, x.cards); }
	for (const x of L) { const r = lg.createDiv("mp-fc-logr" + ((x as { drop?: boolean }).drop ? " is-drop" : "")); r.createSpan({ cls: "mp-fc-logt", text: new Date(x.t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) }); r.createSpan({ cls: "mp-fc-logd", text: x.name }); r.createSpan({ cls: "mp-fc-logn", text: `${fmt(x.cards)} kartu · ${x.rev} ulangan hari itu` }); r.createSpan({ cls: "mp-fc-logw", text: (x as { drop?: boolean }).drop ? `⚠️ turun — ${x.why}` : x.why }); }
	// cadangan
	dsSection(el, "Cadangan & pemulihan", { sub: "Cadangan harian otomatis (14 hari per perangkat) + sebelum impor/pemulihan. Pulihkan = gabungkan; progres sekarang tidak dihapus." });
	const bc = dsCard(el, {}); bc.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => {
		const bs = await listBackups(); bc.empty();
		if (!bs.length) { bc.createDiv({ cls: "mp-small mp-muted", text: "Belum ada cadangan — dibuat otomatis setelah ulangan pertama hari ini." }); }
		for (const b of bs.slice(0, 30)) { const r = bc.createDiv("mp-fc-bak"); const tt = r.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: `${b.day} · ${b.why || "harian"}` }); tt.createDiv({ cls: "mp-small mp-muted", text: `${fmt(b.cards)} kartu berjadwal · ${fmt(b.reviews)} ulangan tercatat · perangkat ${b.dev}` }); dsBtn(r, "Pulihkan", { icon: "rotate-ccw", size: "sm", on: async () => { if (!window.confirm(`Pulihkan dari cadangan ${b.day}? Kartu yang hilang/lebih lama akan diisi dari cadangan; progres yang lebih baru tetap dipakai. Cadangan keadaan sekarang dibuat dulu.`)) return; const r2 = await restoreBackup(b.path); new Notice(r2 ? `✅ Dipulihkan: ${r2.cards} kartu diperbarui dari cadangan.` : "Gagal membaca cadangan."); hub.renderPage(); } }); }
	})();
	dsSection(el, "Cadangan data MedPro lainnya", { sub: "Pasien, catatan jaga, pengaturan (data.json) — dicadangkan harian di perangkat ini saja (berisi data pasien, sengaja tidak disinkron)" });
	const lc = dsCard(el, {}); lc.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => {
		const xs = await listLocalData(p); lc.empty();
		if (!xs.length) lc.createDiv({ cls: "mp-small mp-muted", text: "Belum ada — dibuat otomatis sekali sehari." });
		for (const x of xs) { const r = lc.createDiv("mp-fc-bak"); const tt = r.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: x.day }); tt.createDiv({ cls: "mp-small mp-muted", text: `${Math.round(x.size / 1024)} KB` }); dsBtn(r, "Pulihkan", { icon: "rotate-ccw", size: "sm", on: async () => { if (!window.confirm(`Kembalikan SEMUA data MedPro (pasien, catatan, pengaturan) ke keadaan ${x.day}? Data sekarang dicadangkan dulu. Obsidian perlu dimuat ulang setelahnya.`)) return; const ok = await restoreLocalData(p, x.path); new Notice(ok ? "✅ Data dipulihkan. Muat ulang Obsidian (Ctrl/⌘+R) agar semua halaman memakai data ini." : "Gagal memulihkan."); } }); }
	})();
}

// ================================================================ PENGATURAN
function settings(hub: HubView, el: HTMLElement) {
	const s = fcSet();
	const card = (t: string, sub?: string) => dsCard(el, { title: t, sub, cls: "mp-fc-set" });
	const rowEl = (host: HTMLElement, label: string, sub = "") => { const r = host.createDiv("mp-fc-srow"); const tt = r.createDiv("mp-grow"); tt.createDiv({ cls: "mp-fc-sl", text: label }); if (sub) tt.createDiv({ cls: "mp-small mp-muted", text: sub }); return r; };
	const save = (x: Parameters<typeof fcSaveSettings>[0]) => void fcSaveSettings(x);
	// FSRS
	const f = card("Jadwal FSRS", "Algoritma pengulangan berjarak modern: memperkirakan kapan kamu akan lupa, lalu memunculkan kartu tepat sebelum itu.");
	const rr = rowEl(f, "Target ingatan", "Makin tinggi = kartu lebih sering muncul. 90% cocok untuk sebagian besar orang.");
	const rv = rr.createSpan({ cls: "mp-fc-sv", text: `${Math.round(s.p.retention * 100)}%` });
	const rs = rr.createEl("input", { attr: { type: "range", min: "80", max: "97", step: "1", "aria-label": "Target ingatan" } }); rs.value = String(Math.round(s.p.retention * 100));
	rs.oninput = () => rv.setText(`${rs.value}%`); rs.onchange = () => save({ p: { ...fcSet().p, retention: Number(rs.value) / 100 } });
	const stepIn = (label: string, sub: string, val: number[], on: (v: number[]) => void) => { const r = rowEl(f, label, sub); const i = r.createEl("input", { cls: "mp-rn-in is-sm", attr: { type: "text", "aria-label": label } }); i.value = val.map(fmtStep).join(" "); i.onchange = () => { const v = parseSteps(i.value); if (!v) { new Notice("Format: 10m 1h 1d (m = menit, h atau j = jam, d = hari)"); i.value = val.map(fmtStep).join(" "); return; } on(v); }; };
	stepIn("Langkah belajar", "Untuk kartu baru, mis. \"10m 1h\" = muncul lagi 10 menit lalu 1 jam sebelum lulus ke hitungan hari", s.p.learn, (v) => save({ p: { ...fcSet().p, learn: v } }));
	stepIn("Langkah belajar ulang", "Saat lupa kartu lama (Lagi)", s.p.relearn, (v) => save({ p: { ...fcSet().p, relearn: v } }));
	const mx = rowEl(f, "Selang maksimum", "Batas terlama kartu tidak muncul"); const ms = mx.createEl("select", { cls: "dropdown" }); for (const [v, t] of [[180, "6 bulan"], [365, "1 tahun"], [730, "2 tahun"], [1825, "5 tahun"], [36500, "tanpa batas"]] as [number, string][]) ms.createEl("option", { text: t, attr: { value: String(v) } }); ms.value = String(s.p.maxIvl); ms.onchange = () => save({ p: { ...fcSet().p, maxIvl: Number(ms.value) } });
	const ex = f.createDiv("mp-fc-sex"); ex.createSpan({ text: "Contoh kartu baru: " }); ex.createSpan({ cls: "mp-strong", text: `Lagi ${ivlLabel(s.p.learn[0] * 60e3)} · Bisa ${ivlLabel((s.p.learn[1] ?? s.p.learn[0]) * 60e3)} · lalu hari → minggu → bulan` });
	// harian
	const h = card("Batas harian");
	const sel = (host: HTMLElement, label: string, sub: string, opts: number[], cur: number, on: (v: number) => void) => { const r = rowEl(host, label, sub); const x = r.createEl("select", { cls: "dropdown" }); for (const v of opts) x.createEl("option", { text: String(v), attr: { value: String(v) } }); x.value = String(cur); x.onchange = () => on(Number(x.value)); };
	sel(h, "Kartu baru per hari", "Gabungan semua dek & perangkat", [0, 5, 10, 15, 20, 30, 50, 100], s.newPerDay, (v) => save({ newPerDay: v }));
	sel(h, "Ulangan maksimum per sesi", "", [50, 100, 200, 500, 9999], s.revPerDay, (v) => save({ revPerDay: v }));
	sel(h, "\"Sering lupa\" bila lupa ≥", "Kartu ditandai 🩹 dan masuk dek Sering lupa", [3, 4, 5, 6, 8], s.leech, (v) => save({ leech: v }));
	// pengalaman
	const u = card("Tampilan & suara");
	const tog = (host: HTMLElement, label: string, sub: string, on: boolean, f2: (v: boolean) => void) => { const r = rowEl(host, label, sub); const l = r.createEl("label", { cls: "mp-fc-switch" }); const c = l.createEl("input", { attr: { type: "checkbox", "aria-label": label } }); c.checked = on; l.createSpan(); c.onchange = () => f2(c.checked); return c; };
	tog(u, "Geser kartu di HP", "Setelah dibalik: geser kiri = Lagi, kanan = Bisa", s.swipe, (v) => save({ swipe: v }));
	tog(u, "Bacakan kartu otomatis", "Suara perangkat (bahasa Indonesia bila tersedia)", s.tts, (v) => save({ tts: v }));
	const tg = rowEl(u, "Tag flashcard Obsidian", "Catatan bertag ini dibaca sebagai kartu (format Flashcard Hafalan)"); const ti = tg.createEl("input", { cls: "mp-rn-in is-sm", attr: { type: "text", "aria-label": "Tag" } }); ti.value = s.mdTag; ti.onchange = () => save({ mdTag: ti.value.replace(/^#/, "").trim() || "flashcards" });
	// pengingat
	const r = card("Pengingat", "Agar tidak lupa mengulang — muncul saat Obsidian terbuka");
	tog(r, "Pengingat harian", "Pemberitahuan saat ada kartu jatuh tempo", s.remind.on, (v) => save({ remind: { ...fcSet().remind, on: v } }));
	const tr = rowEl(r, "Jam pengingat", ""); const tt = tr.createEl("input", { cls: "mp-rn-in is-sm", attr: { type: "time", "aria-label": "Jam pengingat" } }); tt.value = s.remind.time; tt.onchange = () => save({ remind: { ...fcSet().remind, time: tt.value || "19:00" } });
	tog(r, "Notifikasi sistem (desktop)", "Muncul walau Obsidian di belakang jendela lain", s.remind.sys, async (v) => { if (v && !(await askNotifyPermission())) new Notice("Izin notifikasi ditolak oleh sistem."); save({ remind: { ...fcSet().remind, sys: v } }); });
	const ir = rowEl(r, "Pengingat di kalender HP", "Unduh berkas .ics berisi pengingat harian berulang, lalu buka/impor di Google Calendar atau Kalender — tetap berbunyi walau Obsidian tertutup.");
	dsBtn(ir, "Buat .ics", { icon: "calendar-plus", size: "sm", on: async () => { const path = await icsExport(hub.plugin); new Notice(path ? `📅 Disimpan: ${path}` : "Gagal membuat berkas."); } });
	// tangguhkan
	const sp = card("Kartu ditangguhkan");
	const susp = [...allFlags()].filter(([, x]) => x[2] === 1);
	sp.createDiv({ cls: "mp-small mp-muted", text: susp.length ? `${susp.length} kartu ditangguhkan (tidak muncul saat belajar).` : "Tidak ada kartu yang ditangguhkan." });
	if (susp.length) dsBtn(sp, "Aktifkan semua lagi", { icon: "play", size: "sm", on: () => { for (const [id] of susp) setFlag(id, undefined, false); new Notice("Semua kartu aktif lagi."); hub.renderPage(); } });
}
const fmtStep = (m: number) => (m % 1440 === 0 ? `${m / 1440}d` : m % 60 === 0 ? `${m / 60}h` : `${m}m`);
function parseSteps(s: string): number[] | null {
	const out: number[] = [];
	for (const t of s.trim().split(/[\s,]+/).filter(Boolean)) { const m = /^(\d+(?:[.,]\d+)?)\s*(m|mnt|menit|h|j|jam|d|hr|hari)?$/i.exec(t); if (!m) return null; const v = parseFloat(m[1].replace(",", ".")); const u = (m[2] ?? "m").toLowerCase(); out.push(Math.round(u.startsWith("m") ? v : u === "h" || u.startsWith("j") ? v * 60 : v * 1440)); }
	return out.length ? out : null;
}
export type { FcItem };
