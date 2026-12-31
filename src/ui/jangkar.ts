/**
 * MedPro 10.1 — halaman materi bersambung dengan navigasi jangkar, dipakai bersama oleh Penyakit, Obat, dan Pemeriksaan fisik.
 * Bagian yang dulu berupa tab bertumpuk tetap ada dan digambar oleh fungsi yang sama; sekarang tersusun berurutan dan baru digambar saat dibuka.
 * Kemajuan baca memakai catatan yang sama dengan versi sebelumnya (kunci "dz:", "drug:", "pf:").
 */
import type { HubView } from "../hub-view";
import { save, store } from "../kit";
import { gbr } from "./gbr";
import { icon } from "./kit8";
import { saatLepas } from "./lepas";
export interface Bag { id: string; t: string; ic: string; s?: string; n?: number }
export interface Grup { id: string; t: string; b: string[] }
/** Keadaan halaman: bagian terakhir, bagian yang terbuka (untuk tombol kembali), dan penanda "dibuka lewat tautan ke satu bagian". */
export interface KeadaanJ { tab: string; buka?: string[]; ke?: boolean }
export interface OpsiJ { kunci: string; warna: string; bag: Bag[]; grup: Grup[]; /** bagian yang dihitung sebagai kemajuan baca */ hitung: string[]; K: KeadaanJ; bawaan: string; render: (b: HTMLElement, id: string) => void; maju?: (n: number, t: number) => void; cls?: string }
const BUKA = { kunci: "", set: new Set<string>() };
const seen = (h: HubView) => store<{ seen: Record<string, string[]> }>(h, "mxSeen", () => ({ seen: {} }));
export interface Jangkar { go: (id: string, gulir: boolean) => void; ulang: (id: string) => void }
export function jangkar(h: HubView, el: HTMLElement, o: OpsiJ): Jangkar {
	const { K } = o, S = seen(h), baca = new Set(S.seen[o.kunci] ?? []), B = new Map(o.bag.map((b) => [b.id, b])), gulirKe = !!K.ke; K.ke = false; if (!B.has(K.tab)) K.tab = o.bawaan;
	if (K.buka) { BUKA.kunci = o.kunci; BUKA.set = new Set(K.buka); } else if (BUKA.kunci !== o.kunci) { BUKA.kunci = o.kunci; BUKA.set = new Set([K.tab]); } BUKA.set.add(K.tab);
	const nav = el.createDiv({ cls: "mp-jz-nav", attr: { role: "navigation", "aria-label": "Bagian materi" } }), ls = nav.createDiv("ls"), pr = nav.createSpan("pr"), w = el.createDiv("mp-jz-w"), J = new Map<string, HTMLButtonElement>(), E = new Map<string, HTMLElement>(), siap = new Set<string>(), G = o.grup.map((g) => ({ ...g, b: g.b.filter((x) => B.has(x)) })).filter((g) => g.b.length); w.style.setProperty("--c", o.warna); nav.style.setProperty("--c", o.warna);
	const hitung = () => { const n = o.hitung.filter((x) => baca.has(x)).length; pr.setText(n >= o.hitung.length ? "Semua bagian dibaca" : `${n} dari ${o.hitung.length} dibaca`); o.maju?.(n, o.hitung.length); for (const [id, e] of E) e.toggleClass("is-baca", baca.has(id)); };
	const gambar = (id: string) => { const b = E.get(id)?.querySelector<HTMLElement>(":scope > .mp-dz-body"); if (!b) return; b.empty(); try { o.render(b, id); } catch (x) { console.error(x); b.empty(); b.createEl("p", { cls: "mp-small mp-muted", text: "Bagian ini tidak bisa ditampilkan." }); } };
	const isi = (id: string) => { if (!siap.has(id)) { siap.add(id); gambar(id); } if (!baca.has(id)) { baca.add(id); S.seen[o.kunci] = [...baca]; save(h); } };
	const alih = (id: string, on: boolean) => { const e = E.get(id); if (!e) return; e.toggleClass("is-buka", on); e.querySelector("button")!.setAttribute("aria-expanded", String(on)); if (on) { BUKA.set.add(id); K.tab = id; isi(id); } else BUKA.set.delete(id); K.buka = [...BUKA.set]; hitung(); };
	const atas = () => 56 + nav.offsetHeight + 10, keBagian = (e: HTMLElement) => { const m = h.mainEl, y = m.scrollTop + e.getBoundingClientRect().top - m.getBoundingClientRect().top - atas(); m.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); };
	for (const g of G) {
		const s = w.createEl("section", { cls: "mp-jz-g", attr: { "data-g": g.id, "aria-label": g.t } }); if (g.b.length > 1 && B.get(g.b[0])!.t !== g.t) s.createEl("h3", { text: g.t });
		for (const id of g.b) {
			const x = B.get(id)!, e = s.createDiv({ cls: "mp-jz-b", attr: { "data-b": id } }), b = e.createEl("button", { cls: "hd", attr: { type: "button", "aria-expanded": "false" } }); gbr(b.createSpan("ic"), x.ic || "dokumen", 30); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: x.t }); if (x.s) t.createSpan({ cls: "s", text: x.s }); if (x.n) b.createSpan({ cls: "ct", text: String(x.n) }); icon(b.createSpan({ cls: "ok", attr: { title: "Sudah dibaca" } }), "check", 14); icon(b, "chevron-down", 17).addClass("ch"); e.createDiv("mp-dz-body" + (o.cls ? " " + o.cls : "")); E.set(id, e);
			b.onclick = () => { const on = !e.hasClass("is-buka"); alih(id, on); if (!on) { const y = e.getBoundingClientRect().top - h.mainEl.getBoundingClientRect().top; if (y < 60) h.mainEl.scrollTop += y - 118; } };
		}
		const j = ls.createEl("button", { attr: { type: "button", "data-j": g.id } }); gbr(j, B.get(g.b[0])!.ic || "dokumen", 19); j.createSpan({ text: g.t }); J.set(g.id, j); j.onclick = () => { if (!g.b.some((x) => BUKA.set.has(x))) alih(g.b[0], true); keBagian(s); };
	}
	const go = (id: string, gulir: boolean) => { if (!E.has(id)) return; alih(id, true); if (gulir) window.requestAnimationFrame(() => { const e = E.get(id); /* [data-tuju]: satu bab di dalamnya sedang dituju, jadi gulir ke judul bagian tidak dilakukan */ if (e?.isConnected && !e.querySelector("[data-tuju]")) keBagian(e); }); };
	for (const id of [...BUKA.set]) if (E.has(id)) alih(id, true); else BUKA.set.delete(id); hitung();
	// jangkar yang menyala mengikuti bagian yang sedang dibaca
	let r = 0, kini = ""; const m = h.mainEl, lihat = () => { r = 0; if (!w.isConnected) return; const y0 = m.getBoundingClientRect().top + atas() + 30; let id = G[0].id; for (const s of Array.from(w.children) as HTMLElement[]) if (s.dataset.g && s.getBoundingClientRect().top <= y0) id = s.dataset.g; if (id === kini) return; J.get(kini)?.removeClass("is-on"); kini = id; const j = J.get(id); if (!j) return; j.addClass("is-on"); ls.scrollLeft = j.offsetLeft - ls.clientWidth / 2 + j.offsetWidth / 2; }, gulir = () => { if (!r) r = window.requestAnimationFrame(lihat); };
	m.addEventListener("scroll", gulir, { passive: true }); saatLepas(w, () => { m.removeEventListener("scroll", gulir); if (r) window.cancelAnimationFrame(r); }); lihat(); if (gulirKe) { const t = K.tab; window.setTimeout(() => go(t, true), 90); }
	return { go, ulang: (id) => { if (siap.has(id)) gambar(id); } };
}
export interface ButirIk { t: string; ic: string; L: string[]; ke?: string; ket?: string; nada?: "red" | "amber" }
/** Ikhtisar: butir pertama dari materi yang sama, dengan jalan ke bagian lengkapnya. Tidak ada kalimat baru yang disusun di sini. */
export function ikhtisarKartu(h: HubView, el: HTMLElement, L: ButirIk[], ke: (id: string) => void, o: { awal?: string; akhir?: string } = {}): HTMLElement {
	const w = el.createDiv("mp-jz-ik"), mx = h.contentEl.hasClass("mp-narrow") ? 2 : 3; if (o.awal) w.createEl("section", { cls: "df" }).createEl("p", { text: o.awal });
	for (const x of L) { const A = x.L.filter((y) => y?.trim()); if (!A.length) continue; const b = w.createEl("section", { cls: x.nada ? "is-" + x.nada : "" }), hd = b.createDiv("h"); gbr(hd, x.ic, 24); hd.createEl("h4", { text: x.t }); if (x.ket) hd.createEl("small", { text: x.ket }); const u = b.createEl("ul"); A.forEach((y, i) => { const li = u.createEl("li", { text: y }); if (i >= mx) li.addClass("is-lagi"); }); if (A.length === 1) u.addClass("is-satu"); const a = b.createDiv("a"); if (A.length > mx) { const q = a.createEl("button", { text: `${A.length - mx} butir lagi`, attr: { type: "button" } }); q.onclick = () => { b.addClass("is-semua"); q.remove(); }; } if (x.ke) { const l = a.createEl("button", { text: "Selengkapnya", attr: { type: "button", "aria-label": `Selengkapnya: ${x.t}` } }); l.onclick = () => ke(x.ke!); } if (!a.childElementCount) a.remove(); }
	if (o.akhir) w.createEl("small", { cls: "sr", text: o.akhir }); return w;
}
/** Deret aksi cepat di bawah judul materi. */
export function aksiCepat(h: HubView, el: HTMLElement, L: [string, string, string, () => void, boolean?][]) { const w = el.createDiv({ cls: "mp-jz-qa" + (h.contentEl.hasClass("mp-narrow") ? " is-gulir" : ""), attr: { role: "group", "aria-label": "Aksi cepat" } }); for (const [ic, t, ket, fn, utama] of L) { const b = w.createEl("button", { cls: utama ? "is-pri" : "", attr: { type: "button", title: ket } }); gbr(b, ic, 21); b.createSpan({ text: t }); b.onclick = fn; } return w; }
