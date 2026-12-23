/**
 * MedPro 8 — Pusat Alat klinis: satu pintu untuk 14 alat. Pencarian, kelompok, saringan sistem organ, pasien aktif,
 * timer yang sedang berjalan, riwayat perhitungan, perhitungan cepat, dan daftar rujukan.
 */
import type { HubView, Page } from "../hub-view";
import { openKalk } from "../kalk/ruang";
import { kalkSearch } from "../kalk/def";
import { tgl } from "../kit";
import { copyText } from "../medis";
import { modColor } from "../shell/modul";
import { pageState } from "../shell/state";
import { dsConfirm, dsPopover, dsMenuItem } from "../ui/ds";
import { ikonHalaman } from "../ui/art2";
import { btn, empty, ib, icon, search, seg, status, tag, type Tone } from "../ui/kit8";
import { ALAT, AG, alatById, type Alat, type AlatG } from "./alat";
import { waktuPendek } from "./grafik";
import { ctxPop } from "../smart";
import { identitas, namaP, pasienAktif, umum, type Riw } from "./simpan";
import { keadaan, jenisT } from "./inti-timer";
import { dengarTimer, timerAktif } from "./timer";
import { REFST_T, refSt, RUJUK, TINJAU } from "./rujukan";
import { ctHead } from "./ui";
import { bukaAlat } from "./dwi";
import { saatLepas } from "../ui/lepas";

const SISTEM: [string, string][] = [["umum", "Umum"], ["jantung", "Jantung & pembuluh"], ["paru", "Paru"], ["ginjal", "Ginjal & elektrolit"], ["saraf", "Saraf"], ["darah", "Darah"], ["hati", "Hati"], ["endokrin", "Endokrin"], ["anak", "Anak"], ["kulit", "Kulit"]];
const J = { q: "", g: "" as AlatG | "", sys: "" };
pageState("mklinis", { get: () => ({ q: J.q, g: J.g }), set: (s) => Object.assign(J, (s as object) ?? {}), title: () => undefined });
/** Alat unggulan: dipakai saat belum ada riwayat pemakaian. */
const UNGGULAN: Page[] = ["mencer", "mbalans", "mtimer", "mlapor"];

export function renderKlinis(hub: HubView, el: HTMLElement) {
	const m = el.createDiv("mct is-pusat"); ctHead(hub, m, "mklinis", { sub: "14 alat klinis: obat & cairan, gawat darurat, diagnostik, dokumentasi" });
	const u = umum(hub), p = pasienAktif(hub), bar = m.createDiv("mp-ak-cari"); search(bar, "Cari alat, mis. pengenceran, balans, kaliper, laporan", J.q, (q) => { J.q = q; gambar(); }, { cls: "is-besar" });
	const fl = m.createDiv("mp-ak-bar"); seg(fl, [["", "Semua"], ...AG.map(([g, t]) => [g, t] as [string, string])], J.g, (v) => { J.g = v as AlatG | ""; gambar(); }, "Kelompok"); const ss = fl.createEl("select", { cls: "mp-ak-sel", attr: { "aria-label": "Saring sistem organ" } }); ss.createEl("option", { value: "", text: "Semua sistem organ" }); for (const [v, t] of SISTEM) ss.createEl("option", { value: v, text: t }); ss.value = J.sys; ss.onchange = () => { J.sys = ss.value; gambar(); };
	const ctx = m.createDiv("mp-ak-ctx"); if (p) { const c = ctx.createDiv("p"); icon(c, "pasien", 17); const t = c.createDiv("t"); t.createDiv({ cls: "n mp-id", text: namaP(hub, p) }); t.createDiv({ cls: "s", text: identitas(p) }); if (p.allergy) tag(c, `Alergi ${p.allergy}`, { tone: "red" }); btn(c, "Ganti", "", () => ctxPop(hub), "ghost", { sm: true }); } else { const c = ctx.createDiv("p is-kosong"); icon(c, "pasien", 17); c.createDiv({ cls: "t", text: "Belum ada pasien aktif. Alat tetap dapat dipakai; hasil tanpa pasien tidak dapat disimpan ke CPPT." }); btn(c, "Pilih pasien", "pasien", () => ctxPop(hub), "", { sm: true }); }
	timerStrip(hub, ctx); const isi = m.createDiv();
	const gambar = () => { isi.empty(); const q = J.q.trim().toLowerCase(), W = q.split(/\s+/).filter(Boolean), cocok = (a: Alat) => W.every((w) => `${a.t} ${a.s} ${a.kw}`.toLowerCase().includes(w)); const L = ALAT.filter((a) => (!J.g || a.g === J.g) && (!J.sys || a.sys.includes(J.sys)) && cocok(a));
		if (q) { const K = kalkSearch(q).slice(0, 6); if (K.length) { const sc = isi.createEl("section", { cls: "mp-ak-sec" }); sc.createDiv("mp-ak-sec-h").createEl("h2", { text: "Kalkulator klinis" }); const g = sc.createDiv("mp-ak-kalkg"); for (const k of K) { const b = g.createEl("button", { cls: "k", attr: { type: "button" } }); icon(b, k.ic || "kalkulator", 16); const t = b.createDiv("t"); t.createDiv({ cls: "n", text: k.t }); t.createDiv({ cls: "s", text: k.s }); b.onclick = () => openKalk(hub, k.id); } } }
		if (!L.length) { empty(isi, "kotakalat", "Tidak ada alat yang cocok", "Coba kata lain, atau hapus saringan kelompok dan sistem organ."); return; }
		if (!q && !J.g && !J.sys) { const fav = u.fav.map((x) => alatById(x)).filter((x): x is Alat => !!x); if (fav.length) blok(hub, isi, "Favorit", fav, u); const sering = [...ALAT].filter((a) => (u.n[a.id] ?? 0) > 0).sort((a, b) => (u.n[b.id] ?? 0) - (u.n[a.id] ?? 0)).slice(0, 4); if (sering.length) blok(hub, isi, "Sering dipakai", sering, u); const akhir = u.akhir.map((x) => alatById(x)).filter((x): x is Alat => !!x).slice(0, 4); if (akhir.length) blok(hub, isi, "Terakhir dibuka", akhir, u); if (!sering.length && !akhir.length) blok(hub, isi, "Mulai dari sini", UNGGULAN.map((x) => alatById(x)!).filter(Boolean), u);
			for (const [g, t] of AG) blok(hub, isi, t, ALAT.filter((a) => a.g === g), u); }
		else blok(hub, isi, `${L.length} alat`, L, u);
		riwayat(hub, isi, u); rujukan(isi);
	}; gambar();
}
function blok(hub: HubView, h: HTMLElement, judul: string, L: Alat[], u: ReturnType<typeof umum>) {
	if (!L.length) return; const sc = h.createEl("section", { cls: "mp-ak-sec" }); sc.createDiv("mp-ak-sec-h").createEl("h2", { text: judul }); const g = sc.createDiv("mp-ak-alatg");
	for (const a of L) { const c = g.createDiv({ cls: "a", attr: { "data-page": a.id } }), b = c.createEl("button", { cls: "o", attr: { type: "button" } }); b.style.setProperty("--mp-mod", modColor(a.id)); b.createSpan("ic is-art").appendChild(ikonHalaman(a.id)); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: a.t }); t.createSpan({ cls: "s", text: a.s }); if (a.edu) tag(t, "simulasi pendidikan", { tone: "violet" }); b.onclick = () => bukaAlat(hub, a.id); const on = u.fav.includes(a.id); ib(c, "star", on ? `Lepas ${a.t} dari favorit` : `Jadikan ${a.t} favorit`, () => { u.fav = on ? u.fav.filter((x) => x !== a.id) : [...u.fav, a.id]; hub.plugin.requestSave(); hub.renderPage(); }, { on, cls: "is-sm is-star" }); if ((u.n[a.id] ?? 0) > 0) c.createDiv({ cls: "n", text: `${u.n[a.id]}×` }); }
}
/** Timer aktif, diperbarui tanpa menggambar ulang seluruh halaman. */
function timerStrip(hub: HubView, h: HTMLElement) {
	const w = h.createDiv("mp-ak-timerstrip"); const gambar = () => { if (!w.isConnected) { off(); return; } w.empty(); const kini = Date.now(), A = timerAktif(hub).filter((t) => t.status === "jalan").sort((a, b) => (a.dueAt ?? 9e15) - (b.dueAt ?? 9e15)); if (!A.length) { w.createDiv({ cls: "mp-k-hint", text: "Tidak ada timer klinis berjalan." }); btn(w, "Buka Timer klinis", "jamklinis", () => hub.navigate("mtimer"), "ghost", { sm: true }); return; }
		const lambat = A.filter((t) => keadaan(t, kini) === "terlambat").length; const hd = w.createDiv("h"); icon(hd, "jamklinis", 16); hd.createSpan({ text: `${A.length} timer berjalan` }); if (lambat) status(hd, "red", `${lambat} terlambat`); btn(hd, "Buka", "arrow-right", () => hub.navigate("mtimer"), "ghost", { sm: true });
		for (const t of A.slice(0, 4)) { const r = w.createDiv("r is-" + keadaan(t, kini)); icon(r, jenisT(t.jenis).ic, 14); r.createSpan({ cls: "n", text: t.title }); if (t.dueAt) r.createSpan({ cls: "s", text: waktuPendek(t.dueAt) }); } }; const off = dengarTimer(gambar); gambar(); const id = window.setInterval(() => { if (!w.isConnected) { window.clearInterval(id); off(); return; } if (!document.hidden) gambar(); }, 3e4); saatLepas(w, () => { window.clearInterval(id); off(); });
}
function riwayat(hub: HubView, h: HTMLElement, u: ReturnType<typeof umum>) {
	const sc = h.createEl("section", { cls: "mp-ak-sec" }), hd = sc.createDiv("mp-ak-sec-h"); hd.createEl("h2", { text: "Riwayat perhitungan" }); hd.createSpan({ cls: "mp-k-hint", text: String(u.riw.length) }); if (u.riw.length) btn(hd, "Kosongkan", "trash-2", async () => { if (!(await dsConfirm(hub.contentEl, { title: "Kosongkan riwayat perhitungan?", message: `${u.riw.length} hasil tersimpan akan dihapus. Catatan yang sudah masuk CPPT tidak terpengaruh.`, confirm: "Hapus", danger: true }))) return; u.riw = []; hub.plugin.requestSave(); hub.renderPage(); }, "ghost", { sm: true });
	if (!u.riw.length) { sc.createDiv({ cls: "mp-k-hint", text: "Hasil yang Anda salin atau simpan dari alat klinis akan muncul di sini." }); return; }
	const box = sc.createDiv("mp-ak-riw"); for (const r of u.riw.slice(0, 12)) { const row = box.createDiv("r"), t = row.createDiv("t"); t.createDiv({ cls: "n", text: r.judul }); t.createDiv({ cls: "s", text: `${waktuPendek(r.t)}${r.pid ? "" : ", tanpa pasien"}` }); row.createDiv({ cls: "v", text: r.teks.split("\n")[0].slice(0, 110) }); const a = row.createDiv("a"); ib(a, "copy", "Salin", () => void copyText(r.teks, "Hasil disalin"), { cls: "is-sm" }); ib(a, "arrow-up-right", `Buka ${r.alat}`, () => (r.kalk ? openKalk(hub, r.kalk) : bukaAlat(hub, r.alat)), { cls: "is-sm" }); ib(a, "ellipsis", "Lainnya", (e) => dsPopover(hub.contentEl, e.currentTarget as HTMLElement, (b, close) => { dsMenuItem(b, { icon: "trash-2", label: "Hapus dari riwayat", danger: true, on: () => { close(); u.riw = u.riw.filter((x: Riw) => x.id !== r.id); hub.plugin.requestSave(); hub.renderPage(); } }); }), { cls: "is-sm" }); }
}
function rujukan(h: HTMLElement) {
	const sc = h.createEl("section", { cls: "mp-ak-sec" }), hd = sc.createDiv("mp-ak-sec-h"); hd.createEl("h2", { text: "Sumber rujukan" }); hd.createSpan({ cls: "mp-k-hint", text: `ditinjau ${TINJAU}` }); const ids = Object.keys(RUJUK), isi = ids.filter((i) => RUJUK[i].st === "isi").length, bib = ids.filter((i) => RUJUK[i].st === "bib").length, belum = ids.length - isi - bib;
	const g = sc.createDiv("mp-ak-st"); status(g, "green", `${isi} rujukan isinya diperiksa`); status(g, "blue", `${bib} diperiksa sebagian`); status(g, "amber", `${belum} belum diverifikasi`);
	const d = sc.createEl("details", { cls: "mp-ak-det" }); d.createEl("summary").createSpan({ text: "Daftar rujukan" }); const o = d.createEl("ol", { cls: "mp-ak-ref" });
	for (const id of ids.sort((a, b) => RUJUK[a].c.localeCompare(RUJUK[b].c))) { const r = RUJUK[id], li = o.createEl("li"); if (r.url) li.createEl("a", { text: r.c, href: r.url, attr: { target: "_blank", rel: "noopener" } }); else li.appendText(r.c); li.appendText(" "); const st = refSt([id]); const tone: Tone = st === "isi" ? "green" : st === "bib" ? "blue" : "amber"; tag(li, REFST_T[st], { tone }); if (r.n) li.createDiv({ cls: "mp-k-hint", text: r.n }); }
	sc.createDiv({ cls: "mp-k-hint", text: `Status rujukan ditinjau terakhir ${tgl(new Date(TINJAU))}. Yang belum diverifikasi juga tercantum di MEDICAL-REVIEW-CHECKLIST.md pada paket rilis.` });
}
