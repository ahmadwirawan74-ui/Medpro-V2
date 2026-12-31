/**
 * MedPro 10.1 — halaman satu kelompok. Bagian atasnya hidup (data yang benar-benar ada), di bawahnya semua fitur menurut bagiannya.
 * Tidak ada fitur baru di sini: setiap ubin membuka pelaksana yang sudah ada.
 */
import type { HubView } from "../hub-view";
import { PAGES } from "../hub-view";
import { DISEASES } from "../med-dis";
import { allDrugs, med, openDrug } from "../medis";
import { openDisease } from "../medis3";
import { store } from "../kit";
import { kalkById } from "../kalk/def";
import { openKalk } from "../kalk/ruang";
import { openPusat } from "../pusat";
import { btn, ib, seg } from "../ui/kit8";
import { klinis } from "../widgets/layanan/klinis";
import { bukaSusul } from "../alur/ui";
import { setHubTab } from "../tab-hub";
import { kartuKonteks, pilihPasienPop } from "./bilah";
import { bukaBagian, namaButir } from "./buka";
import { konteks, lanjutPasien, lepasPasien, pasienKini } from "./pasien";
import { butirSub, type Butir, type Kel } from "./peta";
import { KEBUTUHAN, ORGAN, spesialisasi, type Baris } from "./susunan";
import { ik, kisi, ubin, ubinButir } from "./ubin";

interface KS { susun: "jenis" | "organ" | "bidang" | "butuh" }
const ks = (hub: HubView) => store<KS>(hub, "kelompok101", () => ({ susun: "jenis" }));
export function renderKelompok(hub: HubView, el: HTMLElement, k: Kel, sub = "") {
	el.addClass("mp-pd", "mp-pd-kel"); el.style.setProperty("--k", k.c);
	const h = el.createDiv("mp-pd-kh"); const g = h.createDiv({ cls: "gb", attr: { "aria-hidden": "true" } }); ik(g, k.ic, "ic"); const t = h.createDiv("t"); t.createEl("h1", { text: k.t }); t.createEl("p", { text: k.d });
	const a = h.createDiv("a"), sr = a.createDiv("sr"); ik(sr, "search"); const q = sr.createEl("input", { type: "search", attr: { placeholder: `Cari di ${k.t}`, "aria-label": `Cari di ${k.t}`, enterkeyhint: "search" } }); if (hub.contentEl.hasClass("mp-narrow")) ib(a, "layout-grid", "Semua fitur", () => openPusat(hub, "")); else btn(a, "Semua fitur", "layout-grid", () => openPusat(hub, ""), "", { sm: true });
	const hidup = el.createDiv("mp-pd-hd"); try { HIDUP[k.id]?.(hub, hidup); } catch (e) { console.error("MedPro: ringkasan kelompok", e); } if (!hidup.childElementCount) hidup.remove();
	const isi = el.createDiv("mp-pd-is"), seksi = (id: string, judul: string, ket: string, ic: string, L: Butir[], lain: [string, Butir[]][] = []) => { const s = isi.createEl("section", { cls: "mp-pd-sx", attr: { "data-sub": id, "aria-label": judul } }), hh = s.createDiv("sh"); ik(hh, ic, "ic"); hh.createEl("h2", { text: judul }); if (ket) hh.createEl("p", { text: ket }); const w = kisi(s); for (const b of L) ubinButir(hub, w, b); for (const [n, M] of lain) { s.createEl("h3", { text: n }); const x = kisi(s); for (const b of M) ubinButir(hub, x, b); } return s; };
	const S = ks(hub), gambar = () => {
		isi.empty(); const cari = q.value.trim().toLowerCase(); if (cari) { const W = cari.split(/\s+/), L = k.sub.flatMap(butirSub).filter((b, i, A) => A.findIndex((x) => x.p === b.p && x.ke === b.ke) === i && W.every((w) => `${namaButir(b)} ${PAGES[b.p]?.label ?? ""} ${PAGES[b.p]?.desc ?? ""}`.toLowerCase().includes(w))); if (!L.length) { const e = isi.createDiv("mp-pd-ko"); ik(e, "search-x", "ic"); e.createEl("b", { text: `Tidak ada di ${k.t}` }); e.createEl("p", { text: "Cari di seluruh MedPro, termasuk penyakit, obat, dan kalkulator." }); btn(e, "Cari di semua tempat", "search", () => hub.palette(q.value), "primary", { sm: true }); return; } seksi("cari", `${L.length} hasil`, "", "search", L); return; }
		if (k.id === "referensi") { const sg = isi.createDiv("mp-pd-sg"); seg(sg, [["jenis", "Jenis materi", "layers"], ["organ", "Sistem organ", "heart-pulse"], ["bidang", "Spesialisasi", "stethoscope"], ["butuh", "Kebutuhan klinis", "target"]] as const, S.susun, (v) => { S.susun = v; hub.plugin.requestSave(); gambar(); }, "Susun referensi menurut"); if (S.susun !== "jenis") { const L: Baris[] = S.susun === "organ" ? ORGAN : S.susun === "butuh" ? KEBUTUHAN : spesialisasi(); for (const b of L) seksi(b.t, b.t, "", b.ic, b.isi); return; } }
		if (k.sub.length > 1) { const nv = isi.createEl("nav", { cls: "mp-pd-lo", attr: { "aria-label": `Bagian ${k.t}` } }); for (const s of k.sub) { const b = nv.createEl("button", { attr: { type: "button" } }); ik(b, s.ic); b.createSpan({ text: s.t }); b.onclick = () => lompat(hub, isi, s.id); } }
		for (const s of k.sub) seksi(s.id, s.t, s.d, s.ic, s.isi, s.lain); if (k.id === "kerja") aplikasi(hub, isi.querySelector<HTMLElement>('[data-sub="aplikasi"]'));
	}; let w = 0; q.oninput = () => { window.clearTimeout(w); w = window.setTimeout(gambar, 90); }; q.onkeydown = (e) => { if (e.key === "Enter") { const f = isi.querySelector<HTMLElement>(".mp-pd-ub .u"); if (f && q.value.trim()) f.click(); } else if (e.key === "Escape" && q.value) { e.stopPropagation(); q.value = ""; gambar(); } };
	gambar(); if (sub) window.setTimeout(() => lompat(hub, isi, sub, true), 60);
}
function lompat(hub: HubView, isi: HTMLElement, id: string, cepat = false) { const s = isi.querySelector<HTMLElement>(`[data-sub="${id}"]`), m = hub.mainEl; if (!s || !m) return; const atas = (hub.topEl?.offsetHeight ?? 0) + 10; m.scrollTo({ top: s.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - atas, behavior: cepat ? "instant" as ScrollBehavior : "smooth" }); s.addClass("is-tj"); window.setTimeout(() => s.removeClass("is-tj"), 1200); }

/* ---------- bagian atas yang hidup ---------- */
interface Angka { v: string; l: string; s?: string; ic: string; tone?: "red" | "amber" | "green" | "blue"; on: () => void }
function angka(h: HTMLElement, L: Angka[]) { const g = h.createDiv("mp-pd-ak"); for (const x of L) { const b = g.createEl("button", { cls: x.tone ? "is-" + x.tone : "", attr: { type: "button" } }); ik(b, x.ic, "ic"); const t = b.createSpan("x"); t.createEl("b", { text: x.v }); t.createSpan({ text: x.l }); if (x.s) t.createEl("small", { text: x.s }); b.onclick = x.on; } return g; }
const HIDUP: Partial<Record<Kel["id"], (hub: HubView, h: HTMLElement) => void>> = {
	klinis(hub, h) {
		kartuKonteks(hub, h); const K = klinis(hub), catat = (() => { const d = new Date().toDateString(), N = new Set((med(hub.plugin) as unknown as { cppt?: { notes?: { pid: string; t: number }[] } }).cppt?.notes?.filter((n) => new Date(n.t).toDateString() === d).map((n) => n.pid)); return K.pasien - [...N].filter((id) => (med(hub.plugin) as unknown as { cppt?: { patients?: { id: string; done?: boolean }[] } }).cppt?.patients?.some((p) => p.id === id && !p.done)).length; })();
		angka(h, [{ v: String(K.pasien), l: "pasien dirawat", s: catat > 0 ? `${catat} belum dicatat hari ini` : K.pasien ? "semua sudah dicatat hari ini" : "belum ada", ic: "bed-double", tone: catat > 0 ? "amber" : undefined, on: () => bukaBagian(hub, "medcppt", "rawat:visite") }, { v: String(K.igd), l: "di IGD", ic: "siren", tone: K.igd ? "red" : undefined, on: () => bukaBagian(hub, "migd", "igd:papan") }, { v: String(K.tinjau.length), l: "hasil perlu ditinjau", s: K.susul.length ? `${K.susul.length} masih ditunggu` : undefined, ic: "test-tube", tone: K.tinjau.length ? "amber" : undefined, on: () => bukaSusul(hub, "", () => hub.renderPage()) }, { v: String(K.tugas.length), l: "tugas terbuka", s: K.lewat.length ? `${K.lewat.length} lewat waktu` : undefined, ic: "list-checks", tone: K.lewat.length ? "red" : undefined, on: () => { setHubTab(hub, "rawat", "tugas"); hub.navigate("medcppt"); } }]);
	},
	referensi(hub, h) {
		const m = med(hub.plugin), D = (m.disRecent ?? []).map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is (typeof DISEASES)[number] => !!d).slice(0, 5), A = allDrugs(hub.plugin), O = m.recent.map((id) => A.find((d) => d.id === id)).filter((d): d is (typeof A)[number] => !!d).slice(0, 4);
		const c = h.createEl("button", { cls: "mp-pd-cb", attr: { type: "button" } }); ik(c, "search"); c.createSpan({ text: "Cari penyakit, obat, gejala, kode ICD, atau nilai lab" }); c.onclick = () => hub.palette(); if (!D.length && !O.length) return; const r = h.createDiv("mp-pd-tr"); r.createSpan({ cls: "l", text: "Terakhir dibaca" }); const kp = (t: string, ic: string, on: () => void) => { const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); ik(b, ic); b.createSpan({ text: t }); b.onclick = on; }; for (const d of D) kp(d.name, "stethoscope", () => openDisease(hub, d.id)); for (const d of O) kp(d.name, "pill", () => openDrug(hub, d.id));
	},
	alat(hub, h) {
		const p = pasienKini(hub), td = konteks(hub).tunda, w = h.createDiv("mp-pd-am"), t = w.createDiv("t"); t.createEl("b", { text: p ? "Memakai data pasien" : "Tanpa pasien" }); t.createEl("p", { text: p ? "Isian diisi dari catatan pasien ini. Asal tiap angka tampil di halaman alatnya, dan hasil baru disimpan setelah Anda menyetujuinya." : "Alat dibuka kosong dan hasilnya tidak masuk ke rekam mana pun." });
		seg(w, [["cepat", "Tanpa pasien", "zap"], ["pasien", "Data pasien", "contact"]] as const, p ? "pasien" : "cepat", (v) => { if (v === "cepat") { lepasPasien(hub, true); hub.syncTop(); hub.renderPage(); } else if (td && lanjutPasien(hub)) { hub.syncTop(); hub.renderPage(); } else pilihPasienPop(hub, w); }, "Cara memakai alat"); if (p) kartuKonteks(hub, h, { ringkas: true });
		const F = store<{ fav: string[]; rec: string[] }>(hub, "kalk8", () => ({ fav: ["ginjal", "imt", "tetes", "gcs"], rec: [] })), L = [...new Set([...F.rec.slice(0, 4), ...F.fav])].map((id) => kalkById(id)).filter((x): x is NonNullable<typeof x> => !!x).slice(0, 8); if (L.length) { const r = h.createDiv("mp-pd-tr"); r.createSpan({ cls: "l", text: "Kalkulator Anda" }); for (const x of L) { const b = r.createEl("button", { cls: "mp-pd-kp", attr: { type: "button" } }); ik(b, "calculator"); b.createSpan({ text: x.t }); b.onclick = () => openKalk(hub, x.id); } }
	},
	belajar(hub, h) { void import("./hidup").then((m) => m.hidupBelajar(hub, h, angka)); h.createDiv("mp-pd-mt"); },
	sehat(hub, h) { void import("./hidup").then((m) => m.hidupSehat(hub, h, angka)); h.createDiv("mp-pd-mt"); },
	kerja(hub, h) { void import("./hidup").then((m) => m.hidupKerja(hub, h, angka)); h.createDiv("mp-pd-mt"); },
};
export type BuatAngka = typeof angka;
/** Yang bukan halaman: pengaturan Obsidian, galeri widget, lisensi, tentang. */
function aplikasi(hub: HubView, s: HTMLElement | null) {
	if (!s) return; const P = hub.plugin, w = s.querySelector<HTMLElement>(".mp-pd-ks") ?? kisi(s), u = (t: string, d: string, ic: string, on: () => void) => ubin(hub, w, { t, s: d, ic, c: "#475569", on });
	u("Pengaturan MedPro", "Identitas dokter, data, dan pilihan umum", "settings", () => P.openSettings()); u("Galeri widget", "Tambah dan susun widget Beranda", "layout-dashboard", () => void import("../widgets/halaman").then((m) => m.bukaGaleriKini(hub))); u("Akun dan lisensi", "Status akun, paket, dan perangkat", "badge-check", () => P.openSettings()); u("Tentang MedPro", `Versi ${P.manifest.version}, sumber isi, dan batasannya`, "info", () => void import("./tentang").then((m) => m.bukaTentang(hub)));
}
