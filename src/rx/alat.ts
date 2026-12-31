/**
 * Alat penulis resep (6.x–8.x) yang menempel pada tata letak asli: urungkan/ulangi, beberapa draf, pintasan papan ketik,
 * seret untuk mengurutkan, pemeriksaan kelengkapan, dan penahan sebelum ekspor bila masih ada masalah serius.
 */
import { setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { iconBtn } from "../kit";
import { cppt } from "../med-cppt";
import { rxs, sv, toNum, type Ctx, type Draft, type LO, type PLine, type W } from "../rx-pro";
import { dsBtn, dsConfirm, dsDrawer, dsMenuItem, dsPopover, dsToast } from "../ui/ds";
import { ago, completeness, duplicate, initials, parked, remove, resume, touch } from "./drafts";
import { openRxTraining } from "./latihan";


// ---------------------------------------------------------------- urungkan / ulangi (per sesi)
interface H { u: string[]; r: string[]; cur: string; t: number }
const UNDO = new WeakMap<HubView, H>(), hist = (h: HubView) => { let x = UNDO.get(h); if (!x) UNDO.set(h, (x = { u: [], r: [], cur: "", t: 0 })); return x; };
export const resetUndo = (hub: HubView) => { const h = hist(hub); h.u.length = 0; h.r.length = 0; h.cur = JSON.stringify(rxs(hub).draft); };
/** Catat perubahan draf. `ketik` = perubahan saat mengetik: digabung menjadi satu langkah selama jedanya < 1,2 detik. */
export function catat(hub: HubView, ketik = false) {
	const h = hist(hub), j = JSON.stringify(rxs(hub).draft), now = Date.now(); if (!h.cur) { h.cur = j; return; } if (h.cur === j) return;
	if (!(ketik && now - h.t < 1200 && h.u.length)) { h.u.push(h.cur); if (h.u.length > 60) h.u.shift(); } h.r.length = 0; h.cur = j; h.t = ketik ? now : 0;
}
export function jalan(hub: HubView, back: boolean, rer: () => void) { const h = hist(hub), from = back ? h.u : h.r, to = back ? h.r : h.u; if (!from.length) return; to.push(h.cur || JSON.stringify(rxs(hub).draft)); h.cur = from.pop()!; h.t = 0; rxs(hub).draft = JSON.parse(h.cur) as Draft; sv(hub); rer(); }
/** Hapus dengan tombol "Urungkan" di pemberitahuan. */
export function hapusBaris(hub: HubView, nama: string, f: () => void, rer: () => void) { catat(hub); f(); sv(hub); rer(); dsToast(hub.contentEl, `${nama || "Baris"} dihapus`, { action: { label: "Urungkan", on: () => jalan(hub, true, () => hub.renderPage()) } }); }

// ---------------------------------------------------------------- kepala halaman
export function alatResep(hub: HubView, act: HTMLElement, rer: () => void) {
	const h = hist(hub), b = (ic: string, l: string, on: () => void, dis = false) => { const x = iconBtn(act, ic, l, on); x.disabled = dis; return x; };
	b("undo-2", "Urungkan (Ctrl Z)", () => jalan(hub, true, rer), !h.u.length); b("redo-2", "Ulangi (Ctrl Shift Z)", () => jalan(hub, false, rer), !h.r.length);
	const n = parked(hub).length, d = b("files", n ? `Draf resep lain (${n})` : "Draf resep", () => draftsPop(hub, d, rer)); d.addClass("mp-rx-draf"); if (n) d.createSpan({ cls: "mp-rx-n", text: String(n) });
	const m = b("ellipsis", "Alat lain", () => dsPopover(hub.contentEl, m, (p, close) => { const it = (ic: string, l: string, s: string, f: () => void) => dsMenuItem(p, { icon: ic, label: l, sub: s, on: () => { close(); f(); } }); it("graduation-cap", "Latihan resep", "data fiktif: tulis & baca signa, jumlah obat", () => openRxTraining(hub)); it("receipt", "Perkiraan harga resep", "tabel harga yang bisa disunting", () => hub.navigate("mharga")); it("keyboard", "Pintasan papan ketik", "untuk laptop", () => rxKeys(hub)); }));
}
/** Alt + P/S/I/J/B: lompat ke kertas, pemeriksaan, matriks interaksi, jadwal minum, atau Fornas & biaya di kolom samping. */
const PANEL: Record<string, RegExp | string> = { KeyP: ".mp-rx4-paperw", KeyS: ".mp-rx4-safe", KeyI: /Matriks interaksi/, KeyJ: /Jadwal minum/, KeyB: /Fornas/ };
function bukaPanel(el: HTMLElement, code: string) {
	const p = PANEL[code]; let x: HTMLElement | null | undefined;
	if (typeof p === "string") x = el.querySelector<HTMLElement>(p); else { const d = Array.from(el.querySelectorAll<HTMLDetailsElement>("details.mp-rx4-cost")).find((y) => p.test(y.querySelector("summary")?.textContent ?? "")); if (d) d.open = true; x = d; }
	if (!x) { dsToast(el, "Tambahkan obat dulu", { kind: "info" }); return; }
	if (code === "KeyS" && x.querySelector(".mp-rx4-safec")?.textContent === "▼") { x.click(); x = el.querySelector<HTMLElement>(".mp-rx4-safe"); }
	x?.scrollIntoView({ block: "center", behavior: "smooth" }); (x?.querySelector<HTMLElement>("summary") ?? x)?.focus();
}
/** Pintasan khusus halaman Resep; hanya aktif saat fokus ada di halaman ini. */
export function tombolResep(hub: HubView, el: HTMLElement, rer: () => void) {
	el.onkeydown = (e) => {
		const isi = (e.target as HTMLElement).matches?.("input, textarea, select"), mod = e.ctrlKey || e.metaKey, q = (s: string) => el.querySelector<HTMLElement>(s);
		if (mod && e.key.toLowerCase() === "z" && !isi) { e.preventDefault(); jalan(hub, !e.shiftKey, rer); }
		else if (mod && e.key === "Enter") { e.preventDefault(); q(".mp-rx4-act.is-pri")?.click(); }
		else if (!isi && e.key === "?") { e.preventDefault(); rxKeys(hub); }
		else if (e.altKey && !mod && !e.shiftKey) { if (e.code === "KeyF") { e.preventDefault(); q(".mp-rx4-add .mp-rxp-pick input")?.focus(); } else if (e.code === "KeyQ") { e.preventDefault(); const i = q(".mp-rxq input"); if (i) i.focus(); else Array.from(el.querySelectorAll<HTMLElement>(".mp-rx4-addbt")).find((x) => x.textContent?.includes("Ketik satu baris"))?.click(); } else if (e.code === "KeyD") { e.preventDefault(); q(".mp-rx-draf")?.click(); } else if (PANEL[e.code]) { e.preventDefault(); bukaPanel(el, e.code); } }
	};
}
function rxKeys(hub: HubView) {
	dsDrawer(hub.contentEl, "Pintasan papan ketik Resep", (b) => {
		b.createDiv({ cls: "mp-small mp-muted", text: "Aktif hanya saat halaman Resep sedang difokus. Semua fungsi tetap bisa dipakai dengan sentuhan atau tetikus." });
		const tb = b.createEl("table", { cls: "mp-k-table mp-rxkeys" }).createEl("tbody");
		for (const [k, d] of [["Alt + F", "Cari obat"], ["Alt + Q", "Ketik obat satu baris"], ["Ctrl + Z", "Urungkan perubahan"], ["Ctrl + Shift + Z", "Ulangi perubahan"], ["Ctrl + Enter", "Ekspor PDF resep"], ["Alt + P", "Kertas resep"], ["Alt + S", "Pemeriksaan keamanan"], ["Alt + I", "Matriks interaksi"], ["Alt + J", "Jadwal minum"], ["Alt + B", "Fornas & biaya"], ["Alt + D", "Daftar draf resep"], ["Alt + ↑ / ↓ pada baris obat", "Pindahkan urutan"], ["Enter pada baris obat", "Buka / tutup rincian"], ["?", "Tampilkan daftar ini"]] as const) { const r = tb.createEl("tr"); r.createEl("td").createEl("kbd", { text: k }); r.createEl("td", { text: d }); }
	});
}
/** Draf resep: lanjutkan, gandakan, hapus. Hanya inisial pasien yang ditampilkan. */
function draftsPop(hub: HubView, anchor: HTMLElement, rer: () => void) {
	dsPopover(hub.contentEl, anchor, (b, close) => {
		const P = parked(hub), cur = rxs(hub).draft, status = (h: HTMLElement, d: Draft) => { const c = completeness(d); h.createDiv({ cls: "k " + (c.ok ? "is-ok" : "is-miss"), text: c.ok ? "Lengkap" : `Belum: ${c.miss.join(", ")}` }); };
		b.createDiv({ cls: "mp-kol-h", text: "Draf resep" }); const now = b.createDiv("mp-rxdr is-cur"); now.createDiv({ cls: "t", text: `Sedang dikerjakan · ${initials(cur.pt.name) || "tanpa nama pasien"}` }); now.createDiv({ cls: "s", text: `${cur.lines.length} obat · ${cur.dx || "tanpa diagnosis"}` }); status(now, cur);
		if (!P.length) { b.createDiv({ cls: "mp-small mp-muted", text: "Belum ada draf lain. Menekan “Resep baru” menyimpan resep yang sedang dikerjakan ke sini." }); return; }
		for (const x of P) {
			const r = b.createDiv("mp-rxdr"); r.createDiv({ cls: "t", text: `${initials(x.d.pt.name) || "Tanpa nama pasien"}${x.d.pt.age ? " · " + x.d.pt.age : ""}` }); r.createDiv({ cls: "s", text: `${x.d.lines.length} obat · ${x.d.dx || "tanpa diagnosis"} · ${ago(x.at)}` }); status(r, x.d);
			const a = r.createDiv("a"); dsBtn(a, "Lanjutkan", { icon: "play", variant: "soft", size: "sm", on: () => { close(); resume(hub, x.id); resetUndo(hub); touch(hub); sv(hub); rer(); dsToast(hub.contentEl, "Draf dilanjutkan; draf sebelumnya tetap tersimpan", { kind: "info" }); } });
			dsBtn(a, "Gandakan", { icon: "copy", variant: "ghost", size: "sm", on: async () => { close(); if (await dsConfirm(hub.contentEl, { title: "Gandakan draf?", message: "Salinan dibuat lengkap dengan data pasiennya. Periksa ulang sebelum dipakai untuk pasien lain.", confirm: "Gandakan" })) { duplicate(hub, x.id); sv(hub); rer(); } } });
			dsBtn(a, "Hapus", { icon: "trash-2", variant: "ghost", size: "sm", on: async () => { close(); if (await dsConfirm(hub.contentEl, { title: "Hapus draf ini?", message: "Draf yang dihapus tidak bisa dikembalikan. Resep yang sudah diekspor tetap ada di Riwayat.", confirm: "Hapus", danger: true })) { remove(hub, x.id); sv(hub); rer(); } } });
		}
	}, "mp-rxdr-pop");
}

// ---------------------------------------------------------------- kelengkapan & penahan ekspor
export function belumDiisi(dr: Draft, c: Ctx, los: LO[]): string[] {
	const p = dr.pt, M: string[] = []; if (!p.name.trim()) M.push("Nama pasien"); if (!p.age.trim()) M.push("Umur"); if (c.type === "anak" && !(toNum(p.w) > 0)) M.push("Berat badan anak (masih perkiraan)"); if (!dr.dx) M.push("Diagnosis"); if (!p.allergy.trim()) M.push("Status alergi");
	if (los.some((o) => !o.l.name.trim())) M.push("Nama obat manual"); if (los.some((o) => o.narko || o.psiko) && !p.addr.trim()) M.push("Alamat pasien (narkotika/psikotropika)"); return M;
}
const SUDAH = new Set<string>();
/** Tahan ekspor/salin bila ada masalah serius atau nama obat kosong; pengguna tetap boleh melanjutkan. */
export async function jaga(hub: HubView, W: W[], los: LO[], M: string[], f: () => void | Promise<void>) {
	const red = W.filter((w) => w.lvl === "red"), kosong = los.some((o) => !o.l.name.trim()), kr = M.filter((x) => /alergi|^Umur|Berat badan/.test(x)), kunci = `${kr.join()}|${los.map((o) => o.l.k).join()}`;
	// 10.1: data yang menentukan keamanan ditanyakan sekali untuk resep yang sama, tidak dilewati diam-diam
	if (!red.length && !kosong && kr.length && !SUDAH.has(kunci)) { if (!(await dsConfirm(hub.contentEl, { title: "Data pasien belum lengkap", message: `Belum diisi: ${kr.join(", ")}.\n\nPemeriksaan yang memerlukannya tidak dapat dinilai.`, confirm: "Tetap lanjutkan", cancel: "Lengkapi dulu" }))) return; SUDAH.add(kunci); }
	if (red.length || kosong) { const ok = await dsConfirm(hub.contentEl, { title: red.length ? `Masih ada ${red.length} masalah serius` : "Resep belum lengkap", message: `${red.length ? red.slice(0, 3).map((w) => `${w.cat}: ${w.t}`).join("\n") : `Belum diisi: ${M.join(", ")}`}\n\nTetap lanjutkan?`, confirm: "Tetap lanjutkan", cancel: "Periksa lagi", danger: true }); if (!ok) return; }
	await f();
}
/** Kategori pemeriksaan keamanan dan statusnya. Yang datanya belum diisi ditulis "belum dievaluasi", bukan dianggap aman. */
const KATEGORI: [string, string[]][] = [["Alergi", ["Alergi"]], ["Interaksi", ["Interaksi", "QT memanjang", "Herbal & makanan", "Makanan"]], ["Duplikasi", ["Duplikasi"]], ["Dosis & usia", ["Dosis", "Usia", "BB", "Lansia (Beers)", "Pasien"]], ["Ginjal & hati", ["Ginjal", "Hati"]], ["Hamil & menyusui", ["Kehamilan", "Menyusui"]], ["Sediaan & aturan resep", ["Sediaan", "Puyer", "Narkotika", "Psikotropika", "Obat-obat tertentu", "Iter", "LASA", "High-alert", "Antibiotik", "Fornas", "Stok"]]];
export function statusKategori(h: HTMLElement, W: W[], dr: Draft) {
	const p = dr.pt, k = h.createDiv({ cls: "mp-rxk", attr: { role: "list", "aria-label": "Status pemeriksaan keamanan" } });
	for (const [t, cs] of KATEGORI) {
		const L = W.filter((w) => cs.some((x) => w.cat === x || w.cat.startsWith(x + " ·"))), lv = L.some((w) => w.lvl === "red") ? "red" : L.some((w) => w.lvl === "amber") ? "amber" : L.length ? "blue" : "";
		const belum = L.length ? "" : t === "Ginjal & hati" ? (!p.egfr && !p.scr ? "belum dievaluasi: fungsi ginjal belum diisi" : "") : t === "Dosis & usia" ? (!p.age ? "belum dievaluasi: umur belum diisi" : !p.w ? "sebagian: BB belum diisi" : "") : t === "Alergi" ? (!p.allergy ? "belum dievaluasi: riwayat alergi belum diisi" : "") : "";
		const r = k.createDiv({ cls: "mp-rxk-r is-" + (lv || (belum ? "slate" : "green")), attr: { role: "listitem" } }), ic = r.createSpan("i"); setIcon(ic, lv === "red" ? "octagon-alert" : lv === "amber" ? "triangle-alert" : lv ? "info" : belum ? "circle-help" : "circle-check");
		r.createSpan({ cls: "t", text: t }); r.createSpan({ cls: "s", text: L.length ? `${L.length} temuan` : belum || "tidak ditemukan pada data tersedia" });
	}
	h.createDiv({ cls: "mp-rxk-n", text: "Memakai database MedPro. “Tidak ada temuan” bukan jaminan aman; keputusan tetap pada dokter." });
}
/** Asal data pasien di resep: rekam pasien (dengan tanggal) atau diisi manual. */
export function sumberPasien(hub: HubView, h: HTMLElement, dr: Draft) {
	const p = dr.pt; if (!p.name && !dr.pid) return; const cp = dr.pid ? cppt(hub).patients.find((q) => q.id === dr.pid) : undefined, last = cp ? cppt(hub).notes.filter((q) => q.pid === cp.id).reduce((a, q) => Math.max(a, q.t), 0) : 0;
	h.createDiv({ cls: "mp-rx4-src", text: cp ? `Dari rekam pasien${last ? ` · catatan terakhir ${ago(last)}` : ""}. Berat badan, ginjal, dan kehamilan tetap diperiksa di sini.` : "Diisi manual, belum terhubung ke rekam pasien." });
}

// ---------------------------------------------------------------- urutan baris: seret nomornya, atau Alt+↑/↓
export function tandaBaris(hub: HubView, box: HTMLElement, card: HTMLElement, grip: HTMLElement, head: HTMLElement, l: PLine, dr: Draft, rer: () => void) {
	card.dataset.k = l.k; if (dr.lines.length < 2) return; grip.addClass("is-grip"); grip.setAttr("title", "Seret untuk mengurutkan"); setIcon(grip.createSpan({ cls: "mp-rx4-grip", attr: { "aria-hidden": "true" } }), "grip-vertical");
	head.addEventListener("keydown", (e) => { if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return; e.preventDefault(); e.stopPropagation(); const i = dr.lines.indexOf(l), j = i + (e.key === "ArrowUp" ? -1 : 1); if (j < 0 || j >= dr.lines.length) return; dr.lines.splice(i, 1); dr.lines.splice(j, 0, l); sv(hub); rer(); hub.mainEl.querySelector<HTMLElement>(`[data-k="${l.k}"] .mp-rx4-lh`)?.focus(); });
	grip.onclick = (e) => e.stopPropagation();
	grip.onpointerdown = (ev) => {
		if (ev.button !== 0 && ev.pointerType === "mouse") return; ev.preventDefault(); card.addClass("is-drag");
		const mv = (e: PointerEvent) => { const t = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>(".mp-rx4-line"); if (!t || t === card || t.parentElement !== box) return; const b = t.getBoundingClientRect(); box.insertBefore(card, e.clientY < b.top + b.height / 2 ? t : t.nextSibling); };
		const up = () => { window.removeEventListener("pointermove", mv, true); window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", up, true); card.removeClass("is-drag"); const o = Array.from(box.querySelectorAll<HTMLElement>(".mp-rx4-line")).map((x) => x.dataset.k); if (o.join() !== dr.lines.map((x) => x.k).join()) { dr.lines.sort((a, b) => o.indexOf(a.k) - o.indexOf(b.k)); sv(hub); rer(); } };
		window.addEventListener("pointermove", mv, true); window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
	};
}
