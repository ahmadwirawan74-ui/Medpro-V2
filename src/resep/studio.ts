/**
 * Resep Studio — kerangka halaman: kepala ringkas, satu baris bagian, lembar kerja (editor + satu panel hasil), dan versi HP.
 * Memakai draf, mesin, riwayat, dan pemeriksaan yang sama dengan tampilan Klasik 5.13; berpindah gaya tidak mengubah isi resep.
 */
import type { HubView } from "../hub-view";
import { allDrugs } from "../medis";
import { catat, jalan, resetUndo, tombolResep } from "../rx/alat";
import { isEmptyDraft, parkAndNew, parked } from "../rx/drafts";
import { favTab, fillFromActive, newLine, rxs, statTab, stockTab, histTab, sv, type PLine } from "../rx-pro";
import { quickBar } from "../rx/studio";
import { uid } from "../kit";
import { dsMenuItem, dsPopover, dsDrawer, dsToast } from "../ui/ds";
import { btn, ib, icon, seg, svg } from "../ui/kit8";
import { saatLepas } from "../ui/lepas";
import { jumlahW, NAMA_W, panelAman, periksaResep } from "./aman";
import { kasusAktif, halamanLatih, panelNilai } from "./belajar";
import { pemilih } from "./cari";
import { panelJadwal } from "./jadwal";
import { kartuObat } from "./kartu";
import { kop, panelLembar } from "./kertas";
import { halamanMulai } from "./mulai";
import { barisDx, bukaIsian, panelPasien } from "./pasien";
import { panelPio } from "./pio";
import { halamanRacik } from "./racik";
import { halamanTemplat, simpanTemplat } from "./templat";
import { drafDari, hitung, ks, pakai, sempit, simpanLapak, type Hasil, type Keadaan, type Lapak } from "./keadaan";

const TAB: [string, string, string][] = [["mulai", "Mulai", "house"], ["tulis", "Tulis", "pen-line"], ["racik", "Racikan", "flask-round"], ["templat", "Templat", "library"], ["latih", "Latihan", "graduation-cap"], ["riwayat", "Riwayat", "history"]];
const LAIN: [string, string, string][] = [["penyakit", "Per penyakit", "stethoscope"], ["fav", "Favorit lama", "star"], ["stok", "Stok obat", "package"], ["stat", "Statistik resep", "chart-column"]];

/** Ikon kertas resep buatan sendiri. */
export function ikonResep(h: HTMLElement, sz = 40) { const s = svg("svg", { viewBox: "0 0 48 48", width: sz, height: sz, "aria-hidden": "true", class: "mp-rs-ik" }, h); s.innerHTML = '<rect x="2" y="2" width="44" height="44" rx="13" fill="#2457e6"/><path d="M13 9h17l7 7v21a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z" fill="#fff"/><path d="M30 9l7 7h-5a2 2 0 0 1-2-2z" fill="#b9ccff"/><path d="M15.500 28V16h4.200a3.300 3.300 0 0 1 0 6.600h-4.200m4 0 7.500 9.400m-.2-6.400-5.200 6.400" fill="none" stroke="#2457e6" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/><g><rect x="27" y="30" width="16" height="9" rx="4.500" fill="#ff7a45"/><path d="M35 30h3.500a4.500 4.500 0 0 1 0 9H35z" fill="#ffd9c7"/></g>'; return s; }

export function renderStudio(hub: HubView, el: HTMLElement, daftarPenyakit: (h: HTMLElement) => void) {
	const s = rxs(hub), ulang = () => { sv(hub); hub.renderPage(); }, ke = (t: string) => { s.tab = t; ulang(); }; el.addClass("mp-rs"); const tab = [...TAB, ...LAIN].some((t) => t[0] === s.tab) ? s.tab : "tulis"; s.tab = tab;
	const hd = el.createDiv("mp-rs-hd"); ikonResep(hd, 42); const t = hd.createDiv("t"); t.createEl("h2", { text: "Resep" }); const st = t.createDiv("s"); const kosong = isEmptyDraft(s.draft); st.setText(kosong ? "Belum ada resep yang sedang ditulis" : `Draf berisi ${s.draft.lines.length} obat, tersimpan otomatis`);
	const a = hd.createDiv("a"); seg(a, [["klasik", "Klasik"], ["studio", "Studio"]], "studio", (v) => { s.gaya = v as "klasik" | "studio"; s.pilihGaya = true; if (["mulai", "racik", "templat", "latih"].includes(s.tab)) s.tab = "tulis"; ulang(); }, "Tampilan halaman resep"); const dn = parked(hub).length, m = ib(a, "ellipsis", "Pengaturan resep", () => dsPopover(hub.contentEl, m, (p, close) => { const it = (ic: string, l: string, f: () => void, sub?: string) => dsMenuItem(p, { icon: ic, label: l, sub, on: () => { close(); f(); } }); it("building-2", "Kop dokter dan fasilitas", () => { const L: Lapak = { hub, sim: false, dr: s.draft, hidup: () => sv(hub), gambar: ulang }; kop(L); }); it("files", dn ? `Draf lain (${dn})` : "Draf lain", () => ke("mulai")); it("bookmark-plus", "Simpan sebagai templat", () => void simpanTemplat(hub, s.draft)); for (const [id, l, ic] of LAIN) it(ic, l, () => ke(id)); it("shield-check", "Cek resep pintar", () => hub.navigate("mcekresep")); it("receipt", "Perkiraan harga", () => hub.navigate("mharga")); }));
	const nb = btn(a, "Resep baru", "file-plus-2", () => { const ada = parkAndNew(hub); resetUndo(hub); ks(hub).buka = ""; ks(hub).ptBuka = true; s.tab = "tulis"; ulang(); if (ada) dsToast(hub.contentEl, "Resep sebelumnya disimpan sebagai draf", { kind: "success" }); }, "primary", { sm: true }); nb.addClass("nb"); nb.setAttr("aria-label", "Resep baru");
	const nv = el.createDiv({ cls: "mp-rs-nv", attr: { role: "tablist", "aria-label": "Bagian resep" } }), T = LAIN.some((x) => x[0] === tab) ? [...TAB, LAIN.find((x) => x[0] === tab)!] : TAB; for (const [id, l, ic] of T) { const b = nv.createEl("button", { cls: tab === id ? "is-on" : "", attr: { type: "button", role: "tab", "aria-selected": String(tab === id) } }); icon(b, ic, 17); b.createSpan({ text: l }); const n = id === "tulis" ? s.draft.lines.length : id === "templat" ? ks(hub).tpl.length : id === "racik" ? ks(hub).racik.bahan.length : 0; if (n) b.createSpan({ cls: "n", text: String(n) }); b.onclick = () => { if (id !== tab) ke(id); }; } window.setTimeout(() => { const o = nv.querySelector<HTMLElement>(".is-on"); if (o) nv.scrollLeft = o.offsetLeft - 40; }, 0);
	const isi = el.createDiv("mp-rs-isi"); const lokal = (f: (h: HTMLElement, ul: () => void) => void) => { const ul = () => { const y = hub.mainEl.scrollTop; isi.style.minHeight = `${isi.offsetHeight}px`; isi.empty(); f(isi.createDiv(), ul); hub.mainEl.scrollTop = y; isi.style.minHeight = ""; }; f(isi.createDiv(), ul); };
	if (tab === "mulai") lokal((h, ul) => halamanMulai(hub, h, ul)); else if (tab === "racik") lokal((h, ul) => halamanRacik(hub, h, ul)); else if (tab === "templat") lokal((h, ul) => halamanTemplat(hub, h, ul)); else if (tab === "latih") lokal((h, ul) => halamanLatih(hub, h, ul, (x) => lapak(hub, x, true, ul))); else if (tab === "riwayat") histTab(hub, isi); else if (tab === "penyakit") daftarPenyakit(isi); else if (tab === "fav") favTab(hub, isi); else if (tab === "stok") stockTab(hub, isi); else if (tab === "stat") statTab(hub, isi); else { if (fillFromActive(hub, s.draft)) sv(hub); lapak(hub, isi, false, ulang); }
}

const PANEL: [Keadaan["kanan"], string, string][] = [["lembar", "Lembar", "scroll-text"], ["aman", "Keamanan", "shield-check"], ["jadwal", "Jadwal", "clock"], ["pio", "Pasien", "heart-handshake"]];
let DRAF_TERAKHIR: unknown = null;
/** Buka Studio di bagian tertentu, memakai draf yang sama. Dipakai dari tampilan Klasik. */
export function keStudio(hub: HubView, tab: string, panel?: "aman" | "jadwal" | "lembar") {
	const s = rxs(hub), S = ks(hub); s.gaya = "studio"; s.pilihGaya = true; s.tab = tab; DRAF_TERAKHIR = drafDari(hub, false); S.hp = panel ?? "editor"; if (panel) { S.kanan = panel; if (!S.lebar) S.lebar = 1; } hub.plugin.requestSave(); hub.renderPage();
}
/** Jalan pintas di tampilan Klasik menuju bagian yang hanya ada di Studio. */
export function pintasStudio(hub: HubView, el: HTMLElement) {
	const w = el.createDiv({ cls: "mp-rs-pt9", attr: { role: "group", "aria-label": "Alat resep lainnya" } }), k = (ic: string, t: string, tab: string, p?: "aman" | "jadwal") => { const b = w.createEl("button", { attr: { type: "button" } }); icon(b, ic, 16); b.createSpan({ text: t }); b.onclick = () => keStudio(hub, tab, p); }, ada = rxs(hub).draft.lines.length > 0;
	k("flask-conical", "Racikan", "racik"); if (ada) { k("shield-check", "Pemeriksaan keamanan", "tulis", "aman"); k("clock", "Jadwal minum", "tulis", "jadwal"); } k("library", "Templat", "templat"); k("graduation-cap", "Latihan", "latih");
}
/** Lembar kerja: editor di kiri, satu panel hasil di kanan. Di HP: satu kolom dengan pemilih di bawah. */
export function lapak(hub: HubView, el: HTMLElement, sim: boolean, luar: () => void) {
	const kini = drafDari(hub, sim); if (kini !== DRAF_TERAKHIR) { ks(hub).hp = "editor"; DRAF_TERAKHIR = kini; } // resep lain selalu dibuka dari bagian Tulis
	const S = ks(hub), root = el.createDiv("mp-rs-lp"); let H: Hasil, ed: HTMLElement, pn: HTMLElement, bw: HTMLElement; const L: Lapak = { hub, sim, dr: drafDari(hub, sim), hidup: () => { simpanLapak(L, true); hasil(); }, gambar: () => { L.dr = drafDari(hub, sim); simpanLapak(L); susun(); } };
	const keBaris = (k: string) => { S.buka = k; S.hp = "editor"; susun(); window.setTimeout(() => root.querySelector<HTMLElement>(`[data-k="${k}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 40); }, tambah = (l: PLine) => { L.dr.lines.push(l); S.buka = l.k; S.bagian = "dosis"; if (l.d) pakai(hub, l.d); S.hp = "editor"; L.gambar(); window.setTimeout(() => root.querySelector<HTMLElement>(`[data-k="${l.k}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60); };
	const pilihObat = (h: HTMLElement, o: { auto?: boolean; tutup?: () => void; tinggi?: string } = {}) => pemilih(h, hub, { auto: o.auto, tinggi: o.tinggi, sudah: (id) => L.dr.lines.some((l) => l.d === id), on: (d, i) => { o.tutup?.(); const c = hitung(L).c; tambah(newLine(d, c, i)); } });
	const laci = () => dsDrawer(hub.contentEl, "Tambah obat", (b, close) => { pilihObat(b, { auto: true, tutup: close, tinggi: "none" }); });
	const susun = () => {
		const y = hub.mainEl.scrollTop, hp = sempit(hub); root.style.minHeight = `${root.offsetHeight}px`; root.empty(); H = hitung(L); root.toggleClass("is-hp", hp); root.dataset.lebar = String(S.lebar); root.dataset.hp = S.hp;
		if (hp) bw = root.createDiv({ cls: "bw", attr: { role: "tablist", "aria-label": "Bagian lembar kerja" } }); ed = root.createDiv("ed"); editor(ed, hp); pn = root.createDiv("pn2"); hasil(); root.style.minHeight = ""; hub.mainEl.scrollTop = y;
	};
	const editor = (h: HTMLElement, hp: boolean) => {
		const dr = L.dr, P = periksaResep(L, H); panelPasien(h, L, H); barisDx(h, L);
		const jd = h.createDiv("jo"), x = jd.createDiv("mp-grow"); x.createEl("h3", { text: "Obat" }); if (!sim) { const u = ib(jd, "undo-2", "Urungkan", () => jalan(hub, true, () => { L.dr = drafDari(hub, sim); susun(); })); void u; ib(jd, "redo-2", "Ulangi", () => jalan(hub, false, () => { L.dr = drafDari(hub, sim); susun(); })); } const m = btn(jd, "Cara lain", "plus", () => dsPopover(hub.contentEl, m, (p, close) => { const it = (ic: string, l: string, s: string, f: () => void) => dsMenuItem(p, { icon: ic, label: l, sub: s, on: () => { close(); f(); } }); if (!sim) { it("flask-round", "Racikan", "puyer, kapsul, oral cair", () => { rxs(hub).tab = "racik"; luar(); }); it("flask-conical", "Racikan kulit", "salep, krim, bedak", () => { rxs(hub).rkBack = true; hub.navigate("mracik"); }); it("zap", "Ketik satu baris", "amoksisilin 500 mg 3x1 5 hari", () => dsDrawer(hub.contentEl, "Ketik satu baris", (b, cl) => quickBar(b, hub, L.dr, H.c, (l) => { cl(); tambah(l); }))); } it("pencil", "Obat manual", "di luar database", () => tambah({ k: uid(), name: "", prep: -1, dose: 1, unit: "x", freq: 3, days: 3, meal: "sesudah", form: "tab", sk: "tab", auto: false })); }), "ghost", { sm: true });
		if (dr.pgNext) delete dr.pgNext; const box = h.createDiv("ls"); dr.lines.forEach((l, i) => { const o = H.los.find((z) => z.l === l); if (o) kartuObat(box, L, H, o, i, { P, terbuka: S.buka === l.k, bagian: S.bagian, buka: (k, b) => { S.buka = k; if (b) S.bagian = b; else if (k) S.bagian = "dosis"; sv(hub); susun(); } }); });
		if (hp) { const b = btn(h, dr.lines.length ? "Tambah obat" : "Cari dan tambah obat", "search", laci, dr.lines.length ? "soft" : "primary", { cls: "tb0" }); void b; } else { const c = h.createDiv("cr0" + (dr.lines.length ? " is-lanjut" : "")); pilihObat(c, { tinggi: dr.lines.length ? "270px" : "420px" }); }
		if (dr.lines.length) opsi(h);
	};
	const opsi = (h: HTMLElement) => { const dr = L.dr, d = h.createEl("details", { cls: "op" }); d.open = !!(dr.note || dr.cito || dr.pim || dr.iter); const s = d.createEl("summary"); icon(s, "settings-2", 16); s.createSpan({ text: "Catatan dan tanda resep" }); const r = d.createDiv("mp-9-chips"), tg = (t: string, on: boolean, f: () => void) => { const b = r.createEl("button", { cls: "mp-9-chip" + (on ? " is-on" : ""), text: t, attr: { type: "button", "aria-pressed": String(on) } }); b.onclick = () => { f(); L.gambar(); }; }; tg("CITO, segera", !!dr.cito, () => (dr.cito = !dr.cito)); tg("P.I.M., berbahaya bila ditunda", !!dr.pim, () => (dr.pim = !dr.pim)); for (const n of [1, 2, 3]) tg(`Iter ${n}×`, dr.iter === n, () => (dr.iter = dr.iter === n ? 0 : n)); const g = [...new Set(dr.lines.map((l) => l.pg).filter((x): x is string => !!x))]; for (const x of g) { const o = dr.pgOpt?.[x] ?? {}; tg(`Racikan ${x}: ${o.caps ? "kapsul" : "puyer"}`, true, () => { dr.pgOpt = { ...(dr.pgOpt ?? {}), [x]: { ...o, caps: !o.caps } }; }); } const l = d.createEl("label", { cls: "mp-rs-f" }); l.createSpan({ text: "Catatan di lembar resep" }); const i = l.createEl("input", { type: "text", attr: { placeholder: "misalnya kontrol 3 hari bila tidak membaik" } }); i.value = dr.note; i.oninput = () => { dr.note = i.value; L.hidup(); }; };
	const hasil = () => {
		H = hitung(L); const P = periksaResep(L, H), j = jumlahW(P), hp = root.hasClass("is-hp"), v = hp ? (S.hp === "editor" ? "" : S.hp) : S.kanan; pn.empty();
		if (hp) { bw.empty(); for (const [id, l, ic] of [["editor", "Tulis", "pen-line"], ["lembar", "Lembar", "scroll-text"], ["aman", "Keamanan", "shield-check"], ["jadwal", "Jadwal", "clock"]] as [Keadaan["hp"], string, string][]) { const b = bw.createEl("button", { cls: S.hp === id ? "is-on" : "", attr: { type: "button", role: "tab", "aria-selected": String(S.hp === id) } }); icon(b, ic, 18); b.createSpan({ text: l }); if (id === "aman" && H.los.length && (j.merah || j.amber)) b.createSpan({ cls: "n is-" + (j.merah ? "merah" : "amber"), text: String(j.merah || j.amber) }); b.onclick = () => { if (S.hp === id) return; POS[S.hp] = hub.mainEl.scrollTop; S.hp = id; root.dataset.hp = id; sv(hub); hasil(); hub.mainEl.scrollTop = POS[id] ?? 0; }; } }
		else { const t = pn.createDiv("pt0"); const n = t.createDiv({ cls: "nv0", attr: { role: "tablist" } }); for (const [id, l, ic] of PANEL) { const b = n.createEl("button", { cls: S.kanan === id ? "is-on" : "", attr: { type: "button", role: "tab", "aria-selected": String(S.kanan === id), title: l } }); icon(b, ic, 16); b.createSpan({ text: l }); if (id === "aman" && H.los.length && (j.merah || j.amber)) b.createSpan({ cls: "n is-" + (j.merah ? "merah" : "amber"), text: String(j.merah || j.amber) }); b.onclick = () => { S.kanan = id; sv(hub); hasil(); }; } const lb = (ic: string, l: string, d: number) => { const b = ib(t, ic, l, () => { S.lebar = Math.max(0, Math.min(2, S.lebar + d)) as 0 | 1 | 2; root.dataset.lebar = String(S.lebar); sv(hub); hasil(); }); b.disabled = d < 0 ? S.lebar === 0 : S.lebar === 2; }; lb("panel-right-close", S.lebar === 1 ? "Sembunyikan panel" : "Perkecil panel", -1); lb("panel-right-open", "Perlebar panel", 1); }
		if (!v || (!hp && S.lebar === 0)) { if (!hp && S.lebar === 0 && H.los.length) ringkas(pn, j); return; } const b = pn.createDiv("pb0");
		if (sim) { const n = b.createDiv(); panelNilai(n, L, H, luar); } if (v === "lembar") panelLembar(b.createDiv(), L, H); else if (v === "aman") { if (H.los.length) panelAman(b.createDiv(), L, P, { keIsi: (x) => bukaIsian(L, x), keBaris }); else b.createDiv({ cls: "mp-9-kos", text: "Tambahkan obat untuk memulai pemeriksaan." }); } else if (v === "jadwal") { panelJadwal(b.createDiv(), L, H); if (hp && H.los.length) panelPio(b.createDiv(), L, H); } else panelPio(b.createDiv(), L, H);
	};
	const ringkas = (h: HTMLElement, j: ReturnType<typeof jumlahW>) => { const r = h.createDiv("rg0"); r.createSpan({ text: `${H.blocks.length} R/` }); r.createSpan({ cls: j.merah ? "is-merah" : j.amber ? "is-amber" : "", text: j.merah ? `${j.merah} ${NAMA_W.merah.toLowerCase()}` : j.amber ? `${j.amber} ${NAMA_W.amber.toLowerCase()}` : "tidak ada temuan" }); };
	susun(); if (!sim) { catat(hub); const main = hub.mainEl.querySelector<HTMLElement>(".mp-page") ?? el; tombolResep(hub, main, () => { L.dr = drafDari(hub, sim); susun(); }); const f = (e: KeyboardEvent) => { if (e.altKey && e.code === "KeyF" && root.isConnected) { const i = root.querySelector<HTMLElement>(".cr0 input"); if (i) { e.preventDefault(); e.stopPropagation(); i.focus(); } else laci(); } }; root.addEventListener("keydown", f, true); }
	let lb = hub.contentEl.clientWidth; const ro = new ResizeObserver(() => { const w = hub.contentEl.clientWidth; if (Math.abs(w - lb) < 24 || !root.isConnected) return; const a = lb < 760, b = w < 760; lb = w; if (a !== b) susun(); }); ro.observe(hub.contentEl); saatLepas(root, () => ro.disconnect());
}
const POS: Record<string, number> = {}; export { allDrugs, kasusAktif };
