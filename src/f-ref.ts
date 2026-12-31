/**
 * MedPro 2.2 — Mesin bersama untuk modul referensi klinis:
 *  • md(): materi ringkas berformat mirip Markdown → kartu, tabel, daftar, langkah, peringatan.
 *  • scoreCalc(): kalkulator skor berpoin (pilihan/ya-tidak) dengan pita interpretasi.
 *  • tree(): pohon keputusan bercabang (pertanyaan → pilihan → hasil).
 *  • refPage(): halaman bertab dengan pageHead standar.
 */
import type { HubView } from "./hub-view";
import { tandaBawaan, alertBox, btn, bullets, card, note, pageHead, result, steps, store, table, tabs, toN, Tone } from "./kit";
import { play } from "./sound";

/**
 * Sintaks: "## Judul" (opsional "## Judul {red}") membuka kartu · "- " butir · "1. " langkah (tambahkan " :: keterangan")
 * · "| a | b |" tabel (baris pertama = kepala) · "> " catatan · "!! " peringatan merah · "! " peringatan kuning
 * · "+ " kotak hijau · baris lain = paragraf.
 */
export function md(el: HTMLElement, src: string) {
	let host: HTMLElement = el; let list: string[] = []; let st: { t: string; d?: string }[] = []; let tb: string[][] = [];
	const flush = () => {
		if (list.length) { bullets(host, list); list = []; }
		if (st.length) { steps(host, st); st = []; }
		if (tb.length) { table(host, tb[0], tb.slice(1)); tb = []; }
	};
	for (const raw of src.split("\n")) {
		const l = raw.trim(); if (!l) { flush(); continue; }
		if (l.startsWith("## ")) { flush(); const m = /^## (.+?)(?: \{(\w+)\})?$/.exec(l)!; host = card(el, { title: m[1], tone: (m[2] ?? "") as Tone }); continue; }
		if (l.startsWith("- ")) { if (st.length || tb.length) flush(); list.push(l.slice(2)); continue; }
		const sm = /^\d+\. (.+)$/.exec(l); if (sm) { if (list.length || tb.length) flush(); const [t, d] = sm[1].split(" :: "); st.push({ t, d }); continue; }
		if (l.startsWith("|")) { if (list.length || st.length) flush(); const cells = l.replace(/^\||\|$/g, "").split("|").map((x) => x.trim()); if (!cells.every((c) => /^-+$/.test(c))) tb.push(cells); continue; }
		flush();
		if (l.startsWith("!! ")) alertBox(host, "red", l.slice(3).split(" :: ")[0], l.split(" :: ")[1] ?? []);
		else if (l.startsWith("! ")) alertBox(host, "amber", l.slice(2).split(" :: ")[0], l.split(" :: ")[1] ?? []);
		else if (l.startsWith("+ ")) alertBox(host, "green", l.slice(2).split(" :: ")[0], l.split(" :: ")[1] ?? []);
		else if (l.startsWith("> ")) note(host, l.slice(2), "slate");
		else host.createEl("p", { cls: "mp-ref-p", text: l });
	}
	flush();
}

// ------------------------------------------------------------------ skor berpoin
/** Item: [label, pilihan [teks, poin][]] — bila pilihan berupa angka tunggal, item = ya/tidak dengan poin itu. */
export type SItem = [string, [string, number][] | number];
export interface Score { id: string; t: string; sub?: string; items: SItem[]; bands: [number, string, Tone, string?][]; src?: string; note?: string }
export function scoreCalc(hub: HubView, el: HTMLElement, S: Score) {
	const st = store<Record<string, number[]>>(hub, "refscore", () => ({}));
	const sel = (st[S.id] ??= S.items.map(() => 0));
	const c = card(el, { title: S.t, icon: "calculator", sub: S.sub });
	const out = el.createDiv();
	const total = () => S.items.reduce((a, it, i) => a + (typeof it[1] === "number" ? (sel[i] ? it[1] : 0) : it[1][sel[i]]?.[1] ?? 0), 0);
	const draw = () => {
		out.empty(); const t = Math.round(total() * 10) / 10;
		const band = [...S.bands].reverse().find((b) => t >= b[0]) ?? S.bands[0];
		result(out, { label: S.t, value: String(t), unit: "poin", sub: band[1], tone: band[2], big: true });
		if (band[3]) alertBox(out, band[2] === "red" ? "red" : band[2] === "amber" ? "amber" : "blue", "Tindak lanjut", band[3]);
		if (S.note) note(out, S.note, "slate");
		if (S.src) out.createDiv({ cls: "mp-k-muted", text: "Rujukan: " + S.src });
	};
	S.items.forEach((it, i) => {
		const row = c.createDiv("mp-ref-it"); row.createDiv({ cls: "mp-ref-il", text: it[0] });
		const ch = row.createDiv("mp-k-chips");
		const opts: [string, number][] = typeof it[1] === "number" ? [["Tidak", 0], [`Ya (+${it[1]})`, it[1]]] : it[1];
		opts.forEach((o, k) => { const b = ch.createEl("button", { cls: "mp-k-chip" + (sel[i] === k ? " is-on" : ""), text: typeof it[1] === "number" ? o[0] : `${o[0]}${o[1] ? ` (${o[1] > 0 ? "+" : ""}${o[1]})` : ""}` }); b.onclick = () => { sel[i] = k; ch.querySelectorAll("button").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); hub.plugin.requestSave(); draw(); }; });
	});
	btn(c.createDiv("mp-k-row"), "Reset", "rotate-ccw", () => { st[S.id] = S.items.map(() => 0); hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	draw();
}

// ------------------------------------------------------------------ pohon keputusan
export interface TNode { q?: string; d?: string; o?: [string, string][]; r?: string; tone?: Tone; tx?: string[] }
export function tree(el: HTMLElement, nodes: Record<string, TNode>, start = "start") {
	const path: string[] = [start];
	const box = el.createDiv("mp-ref-tree");
	const draw = () => {
		box.empty();
		const crumbs = box.createDiv("mp-ref-crumb");
		path.forEach((id, i) => { const n = nodes[id]; if (i < path.length - 1) { const b = crumbs.createEl("button", { cls: "mp-k-chip", text: `${i + 1}. ${(n.q ?? n.r ?? "").slice(0, 34)}…` }); b.onclick = () => { path.splice(i + 1); draw(); }; } });
		const n = nodes[path[path.length - 1]];
		if (n.r) { alertBox(box, n.tone ?? "blue", n.r, n.tx ?? []); if (n.d) note(box, n.d, "slate"); }
		else { box.createDiv({ cls: "mp-ref-q", text: n.q ?? "" }); if (n.d) box.createDiv({ cls: "mp-k-muted", text: n.d }); const ch = box.createDiv("mp-ref-opts"); for (const [label, to] of n.o ?? []) { const b = ch.createEl("button", { cls: "mp-ref-opt", text: label }); b.onclick = () => { play("click"); path.push(to); draw(); }; } }
		if (path.length > 1) { const r = box.createEl("button", { cls: "mp-k-chip", text: "↺ Mulai ulang" }); r.onclick = () => { path.splice(1); draw(); }; }
	};
	draw();
}

// ------------------------------------------------------------------ halaman bertab
export type TabBody = string | ((hub: HubView, el: HTMLElement) => void);
export interface RefCfg { /** tombol di kepala halaman */ act?: (h: HTMLElement) => void; key: string; icon: string; title: string; sub: string; color: string; tabs: [string, string, string, TabBody][]; foot?: string }
export function refPage(hub: HubView, el: HTMLElement, C: RefCfg) {
	const st = store<Record<string, string>>(hub, "reftab", () => ({}));
	el.addClass("mp-k");
	const act = pageHead(el, { icon: C.icon, title: C.title, sub: C.sub, color: C.color }); C.act?.(act);
	const cur = C.tabs.find((t) => t[0] === st[C.key]) ? st[C.key] : C.tabs[0][0];
	if (C.tabs.length > 1) tabs(el, C.tabs.map(([id, label, icon]) => ({ id, label, icon })), cur, (id) => { st[C.key] = id; hub.plugin.requestSave(); hub.renderPage(); });
	const body = C.tabs.find((t) => t[0] === cur)![3];
	const host = el.createDiv("mp-ref");
	if (typeof body === "string") md(host, body); else body(hub, host);
	if (C.foot) note(el, C.foot, "amber");
}
/** Angka dari input kecil. */
export function numIn(host: HTMLElement, label: string, val: number, on: (v: number) => void, unit = "", w = "120px") {
	const f = host.createDiv("mp-k-field"); f.style.setProperty("--w", w); const lb = f.createEl("label", { cls: "mp-k-label", text: label }), sentuh = tandaBawaan(lb, label, val, unit);
	const b = f.createDiv("mp-k-inbox"); const i = b.createEl("input", { cls: "mp-k-in", attr: { inputmode: "decimal" } }); i.value = typeof val === "number" && isFinite(val) ? String(val).replace(".", ",") : "";
	if (unit) b.createSpan({ cls: "mp-k-unit", text: unit });
	i.oninput = () => { sentuh(); on(toN(i.value)); };
	return i;
}
