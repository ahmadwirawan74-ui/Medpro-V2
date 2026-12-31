/**
 * MedPro 10.1 — ruang kerja satu pasien: satu kepala, enam tab, dan setiap bagian memakai mesin yang sudah ada di modulnya masing-masing.
 * Bagian hanya digambar saat dibuka. Tab dan bagian yang terbuka diingat per pasien.
 */
import type { HubView } from "../hub-view";
import { nsAktif, nsPasien } from "../internship/pintu";
import { alur, bukaKasus, perluTinjau, terbuka } from "../alur/inti";
import { copy, store } from "../kit";
import type { CpptPatient } from "../med-cppt";
import { cpptEditPatient, cpptOpenPatient } from "../med-cppt";
import { igdOpen } from "../igd";
import { ps, summaryText } from "../pasien";
import { ui } from "../shell/prefs";
import { dsMenuItem, dsToast } from "../ui/ds";
import { btn, ib } from "../ui/kit8";
import { aksiPasien, menuKecil } from "./aksi";
import { alergiTeks, avatarP, isiAlergi, kepingNilai, pilihPasienPop, rmP, segarkan } from "./bilah";
import { pitaDampak } from "./dampak";
import { drafTerbuka } from "./lanjut";
import { ikutPasien, kelaminP, lanjutPasien, lepasPasien, pakaiPasien, statusRawat, umurP } from "./pasien";
import { tabAsesmen } from "./ruang-ases";
import { tabDokumen } from "./dokumen";
import { tabKembang } from "./ruang-kembang";
import { tabNunjang } from "./ruang-nunjang";
import { tabRingkas } from "./ruang-ring";
import { tabTerapi } from "./ruang-terapi";
import { ik } from "./ubin";
export type TabR = "ring" | "ases" | "nunjang" | "terapi" | "kembang" | "dok";
export const TAB_R: [TabR, string, string][] = [["ring", "Ringkasan", "layout-dashboard"], ["ases", "Asesmen", "clipboard-check"], ["nunjang", "Penunjang", "flask-conical"], ["terapi", "Terapi", "pill"], ["kembang", "Perkembangan", "trending-up"], ["dok", "Dokumen", "files"]];
/** Nama tab profil sebelum 10.1. */
const LAMA: Record<string, TabR> = { waktu: "kembang", skor: "ases", obat: "terapi" };
interface R101 { tab: Record<string, TabR>; buka: Record<string, boolean> }
const rs = (h: HubView) => store<R101>(h, "ruang101", () => ({ tab: {}, buka: {} }));
/** Bagian yang diminta dari luar ("lab", "resep", atau id dokumen); dibuka dan digulirkan sekali. */
const TUJU = { sub: "" };
export const tujuan = () => TUJU.sub;
/** Buka ruang satu pasien langsung ke tab dan bagian tertentu. */
export function keRuang(h: HubView, pid: string, tab: TabR = "ring", sub = "") { pakaiPasien(h, pid, { diam: true }); const s = ps(h); s.pid = pid; s.tab = tab; TUJU.sub = sub; h.scrollTopNext = !sub; h.plugin.requestSave(); if (h.page === "mpasien") h.renderPage(); else h.navigate("mpasien"); }
export interface Kon { h: HubView; p: CpptPatient; pid: string; el: HTMLElement; /** gambar ulang tab ini saja; posisi gulir dan bagian yang terbuka dipertahankan */ ulang: () => void; ke: (t: TabR, sub?: string) => void; lebar: boolean }

export function renderRuang(h: HubView, el: HTMLElement, p: CpptPatient) {
	const s = ps(h), pid = p.id; ikutPasien(h, pid); bukaKasus(h, pid); const R = rs(h); let tab = (TAB_R.some((t) => t[0] === s.tab) ? s.tab : LAMA[s.tab] ?? R.tab[pid] ?? "ring") as TabR; s.tab = tab; R.tab[pid] = tab;
	el.addClass("mp-pd", "mp-pd-rg"); const kp = el.createDiv(), pt = el.createDiv(), nv = el.createDiv({ cls: "mp-pd-rt", attr: { role: "tablist", "aria-label": "Bagian ruang pasien" } }), isi = el.createDiv({ cls: "mp-pd-ri", attr: { role: "tabpanel" } });
	const pita = () => { pt.empty(); pitaDampak(h, pt, pid, () => { pita(); gambar(); }); };
	const K: Kon = { h, p, pid, el: isi, lebar: !h.contentEl.hasClass("mp-narrow"), ulang: () => { const y = h.mainEl.scrollTop; isi.style.minHeight = `${isi.offsetHeight}px`; kepala(h, kp, p, () => K.ulang()); pita(); tabs(); gambar(); h.mainEl.scrollTop = y; isi.style.minHeight = ""; }, ke: (t, sub = "") => { TUJU.sub = sub; pindah(t); } };
	const pindah = (t: TabR) => { tab = t; s.tab = t; R.tab[pid] = t; h.plugin.requestSave(); tabs(); gambar(); const a = nv.getBoundingClientRect().top - h.mainEl.getBoundingClientRect().top; if (a <= 60 && !TUJU.sub) h.mainEl.scrollTop += Math.min(0, isi.getBoundingClientRect().top - h.mainEl.getBoundingClientRect().top - 120); };
	const tabs = () => { nv.empty(); const S = alur(h).susul.filter((x) => x.pid === pid && terbuka(x)), n: Partial<Record<TabR, number>> = { nunjang: S.filter(perluTinjau).length, dok: drafTerbuka(h, pid).filter((d) => d.id.startsWith("dok:")).length }; for (const [id, t, ic] of TAB_R) { const b = nv.createEl("button", { cls: tab === id ? "is-on" : "", attr: { type: "button", role: "tab", "aria-selected": String(tab === id), tabindex: tab === id ? "0" : "-1" } }); ik(b, ic); b.createSpan({ text: t }); if (n[id]) b.createSpan({ cls: "n" + (id === "nunjang" ? " is-red" : ""), text: String(n[id]), attr: { "aria-label": id === "nunjang" ? `${n[id]} hasil belum ditinjau` : `${n[id]} draf` } }); b.onclick = () => { if (tab !== id) pindah(id); }; } const o = nv.querySelector<HTMLElement>(".is-on"); if (o) nv.scrollLeft = o.offsetLeft - (nv.clientWidth - o.offsetWidth) / 2; };
	nv.onkeydown = (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const i = TAB_R.findIndex((t) => t[0] === tab); pindah(TAB_R[(i + d + TAB_R.length) % TAB_R.length][0]); nv.querySelector<HTMLElement>(".is-on")?.focus(); };
	const gambar = () => { isi.empty(); ({ ring: tabRingkas, ases: tabAsesmen, nunjang: tabNunjang, terapi: tabTerapi, kembang: tabKembang, dok: tabDokumen })[tab](K); if (TUJU.sub) { const q = TUJU.sub; TUJU.sub = ""; window.setTimeout(() => { const e = isi.querySelector<HTMLElement>(`[data-sek="${CSS.escape(q)}"]`); if (e) { const y = e.getBoundingClientRect().top - h.mainEl.getBoundingClientRect().top + h.mainEl.scrollTop - 128; h.mainEl.scrollTo({ top: Math.max(0, y) }); e.querySelector<HTMLElement>("input:not([type=checkbox]), select, textarea")?.focus({ preventScroll: true }); } }, 60); } };
	kepala(h, kp, p, () => K.ulang()); pita(); tabs(); gambar();
}
function kepala(h: HubView, w: HTMLElement, p: CpptPatient, ulang: () => void) {
	w.empty(); w.className = "mp-pd-rh"; const st = statusRawat(h, p), al = alergiTeks(p), pr = ui(h.plugin).privacy, hp = h.contentEl.hasClass("mp-narrow"), a0 = w.createDiv("at"), bk = a0.createEl("button", { cls: "bk", attr: { type: "button", "aria-label": "Semua pasien", title: "Semua pasien" } }); ik(bk, "arrow-left"); if (!hp) bk.createSpan({ text: "Semua pasien" }); bk.onclick = () => { ps(h).pid = ""; h.plugin.requestSave(); h.scrollTopNext = true; h.renderPage(); };
	const id = a0.createDiv("id"); avatarP(id, p, "is-bs"); const t = id.createDiv("t"), n = t.createDiv("nm"); n.createEl("h1", { cls: "mp-id", text: p.name || "Tanpa nama" }); n.createSpan({ cls: `st is-${st.tone}`, text: st.t }); t.createDiv({ cls: "s mp-id-s", text: [umurP(p), kelaminP(p).toLowerCase() || "jenis kelamin belum diisi", p.rm ? (pr ? "RM ••••" : rmP(p)) : "", p.dpjp ? `DPJP ${p.dpjp}` : "", p.ctrl ? `kontrol ${new Date(p.ctrl + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` : ""].filter(Boolean).join(", ") });
	const a = a0.createDiv("a"), keluar = () => { ps(h).pid = ""; lepasPasien(h, true); segarkan(h); dsToast(h.contentEl, "Keluar dari konteks pasien. Drafnya tetap tersimpan.", { kind: "info", action: { label: "Lanjutkan lagi", on: () => { lanjutPasien(h); ps(h).pid = p.id; segarkan(h); } } }); }, samar = () => { h.togglePrivacy(); segarkan(h); }, g: HTMLElement = hp ? ib(a, "users", "Ganti pasien", () => pilihPasienPop(h, g, { usai: (x) => { ps(h).pid = x; segarkan(h); } })) : btn(a, "Ganti", "users", () => pilihPasienPop(h, g, { usai: (x) => { ps(h).pid = x; segarkan(h); } }), "", { sm: true, title: "Ganti pasien" });
	if (!hp) { ib(a, pr ? "eye" : "eye-off", pr ? "Tampilkan nama pasien" : "Samarkan nama pasien", samar, { on: pr }); ib(a, "log-out", "Keluar dari pasien ini", keluar); }
	ib(a, "ellipsis", "Pilihan pasien", (e) => menuKecil(h, e.currentTarget as HTMLElement, "Pasien ini", (q, tutup) => { const it = (ic: string, l: string, f: () => void, sub?: string) => dsMenuItem(q, { icon: ic, label: l, sub, on: () => { tutup(); f(); } }); it("pencil", "Ubah identitas", () => cpptEditPatient(h, p.id), "Nama, tanggal lahir, ruangan, DPJP, jadwal kontrol"); it("copy", "Salin ringkasan pasien", () => copy(summaryText(h, p), "Ringkasan pasien disalin")); it("clipboard-list", "Buka halaman CPPT", () => cpptOpenPatient(h, p.id), "PDF, QR, foto klinis, dan arsip"); if (nsAktif(h)) it("notebook-pen", "Catat ke logbook internsip", () => nsPasien(h, p.id), "Diagnosis dan tindakan, tanpa identitas pasien"); it("siren", "Bawa ke IGD", () => igdOpen(h, { add: true, cc: "" }), "Membuka kunjungan IGD baru"); if (hp) { it(pr ? "eye" : "eye-off", pr ? "Tampilkan nama pasien" : "Samarkan nama pasien", samar); it("log-out", "Keluar dari pasien ini", keluar, "Alat kembali kosong, draf tetap tersimpan"); } }));
	const b = w.createDiv("bw"), v = b.createDiv({ cls: "nl", attr: { "aria-label": "Alergi dan ukuran tubuh" } }), l = v.createEl("button", { cls: `al is-${al.tone}`, attr: { type: "button", title: al.tone === "slate" ? "Isi riwayat alergi pasien" : al.t } }); ik(l, al.tone === "red" ? "triangle-alert" : al.tone === "green" ? "check" : "circle-help"); l.createSpan({ text: al.t }); l.onclick = () => void isiAlergi(h, p, ulang); for (const k of ["bb", "tb"]) kepingNilai(h, v, p.id, k, ulang);
	const r = b.createDiv({ cls: "qa", attr: { role: "group", "aria-label": "Aksi cepat pasien" } }); for (const q of aksiPasien(h, p.id)) { const c = r.createEl("button", { attr: { type: "button", title: q.s } }); ik(c, "plus"); c.createSpan({ text: q.t }); c.onclick = () => q.go(c); }
}
/* ------------------------------------------------------------------ potongan yang dipakai semua tab */
export interface SekO { ic: string; s?: string; n?: string; tone?: "red" | "amber" | "green" | "blue" | "slate"; kanan?: (h: HTMLElement) => void; /** terbuka sejak awal */ buka?: boolean; /** tidak bisa dilipat */ tetap?: boolean; cls?: string }
/** Satu bagian berjudul yang bisa dilipat. Isinya baru digambar saat dibuka pertama kali. */
export function sek(K: Kon, el: HTMLElement, id: string, judul: string, o: SekO, isi: (w: HTMLElement) => void): HTMLElement {
	const R = rs(K.h), kunci = `${ps(K.h).tab}.${id}`, on = o.tetap || TUJU.sub === id || (R.buka[kunci] ?? o.buka ?? false), w = el.createEl("section", { cls: "mp-pd-sk" + (on ? " is-buka" : "") + (o.cls ? " " + o.cls : ""), attr: { "data-sek": id } }), hd = w.createDiv("hd"), b = hd.createEl(o.tetap ? "div" : "button", { cls: "jd", attr: o.tetap ? {} : { type: "button", "aria-expanded": String(on) } }); ik(b, o.ic, "ic"); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: judul }); const sb = t.createSpan({ cls: "s", text: o.s ?? "" }); if (!o.s) sb.remove(); if (o.n) b.createSpan({ cls: "ct" + (o.tone ? " is-" + o.tone : ""), text: o.n }); if (o.kanan) { const r = hd.createDiv("r"); o.kanan(r); if (r.childElementCount > 1) hd.addClass("is-dua"); if (!r.childElementCount) r.remove(); } if (!o.tetap) ik(b, "chevron-down", "ch");
	const bd = w.createDiv("bd"); let siap = false; const isikan = () => { if (siap) return; siap = true; isi(bd); }; if (on) isikan(); if (!o.tetap) b.onclick = () => { const v = !w.hasClass("is-buka"); w.toggleClass("is-buka", v); b.setAttr("aria-expanded", String(v)); R.buka[kunci] = v; K.h.plugin.requestSave(); if (v) isikan(); }; return w;
}
/** Baris daftar: ikon, judul, keterangan, dan satu tindakan. */
export function baris(h: HTMLElement, o: { ic: string; t: string; s?: string; tone?: string; st?: string; aksi?: [string, () => void]; on?: () => void; id?: boolean }): HTMLElement { const r = h.createDiv("mp-pd-br" + (o.tone ? " is-" + o.tone : "")); ik(r, o.ic, "ic"); const t = r.createEl(o.on ? "button" : "div", { cls: "t", attr: o.on ? { type: "button" } : {} }); t.createSpan({ cls: "n", text: o.t }); if (o.s) t.createSpan({ cls: "s", text: o.s }); if (o.on) t.onclick = o.on; if (o.st) r.createSpan({ cls: "st", text: o.st }); if (o.aksi) btn(r, o.aksi[0], "", o.aksi[1], "", { sm: true }); return r; }
export const kosongT = (h: HTMLElement, t: string, a?: [string, string, () => void]) => { const w = h.createDiv("mp-pd-ks0"); w.createSpan({ text: t }); if (a) btn(w, a[0], a[1], a[2], "soft", { sm: true }); return w; };
export const wktR = (t: number) => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? `hari ini ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : d.toLocaleString("id-ID", { day: "numeric", month: "short", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" as const }), hour: "2-digit", minute: "2-digit" }); };
/** Pintasan ke halaman yang sudah ada, dalam konteks pasien ini. */
export function pintas(K: Kon, h: HTMLElement, L: [string, string, () => void][], judul = "Alat terkait") { const w = h.createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": judul } }); w.createSpan({ cls: "l", text: judul }); for (const [t, ic, on] of L) { const b = w.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); ik(b, ic); b.createSpan({ text: t }); b.onclick = on; } return w; }
