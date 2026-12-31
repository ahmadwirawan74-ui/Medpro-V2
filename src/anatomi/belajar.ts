/** Anatomy Lab — bagian Belajar dan Klinis: pelajaran baru (perlekatan otot, penanda tulang, topik) dan rumah bagi mode atlas yang sudah ada. */
import { aid } from "../aid/index";
import { ilmu, objects, penanda, type AObj, type Penanda } from "../anat3d-store";
import { TOPICS } from "../anat3d-content";
import { findMotion, mainkanGerak } from "../anat3/info58";
import { btn, icon } from "../ui/kit8";
import { gbr } from "../ui/gbr";
import { isoDay } from "../kit";
import { ISI, type KonLab } from "./halaman";
import { bukaTopik } from "./jelajah";
import { arahPenanda, lipat, pasangPenanda } from "./kartu";
import { lekatOtot, tampilLekat, WARNA_I, WARNA_O } from "./lekatan";
import { daftarLama, hentikanLama, masukLama, modeAktif } from "./mode-lama";
import { konAwal } from "./kuis-inti";
import { mulai } from "./latihan";
import { KASUS } from "./detektif";
import { acakTetap, butirDari, objekDari } from "./soal";
import { REGIO, diRegio, sistemDari } from "./sistem";
import { gbrS, namaK, namaU, tik } from "./tampil";

const SUMBER: Record<string, string> = { U: "UBERON", W: "Wikipedia", Z: "atlas Z-Anatomy" };
let PEL: "" | "lekat" | "tanda" | "materi" = "", OT = "", REG = "", CARI = "", TL = "";
const kanan = (b: string) => objekDari(b).find((o) => o.side !== "l") ?? objekDari(b)[0];
/** Daftar yang bisa disaring menurut regio dan nama. */
function saring(k: KonLab, h: HTMLElement, L: { b: string; o: AObj; s?: string }[], buka: (b: string) => void) {
	const R = REGIO.filter((r) => L.some((x) => diRegio(x.o, r.id))), w = h.createEl("select", { cls: "dropdown", attr: { "aria-label": "Regio" } }); w.createEl("option", { text: "Semua regio", value: "" }); for (const r of R) w.createEl("option", { text: r.n, value: r.id }); w.value = R.some((r) => r.id === REG) ? REG : ""; const i = h.createEl("input", { type: "search", cls: "sr", attr: { placeholder: "Saring nama", "aria-label": "Saring nama" } }); i.value = CARI; const l = h.createDiv("mp-al-ds"), g = () => { l.empty(); const c = CARI.toLowerCase(), A = L.filter((x) => (!w.value || diRegio(x.o, w.value)) && (!c || `${namaU(x.b)} ${namaK(x.b)} ${aid(x.b)?.aw ?? ""}`.toLowerCase().includes(c))).sort((a, b) => namaU(a.b).localeCompare(namaU(b.b), "id")); for (const x of A) { const b = l.createEl("button", { attr: { type: "button" } }); b.createSpan({ text: namaU(x.b) }); if (x.s) b.createSpan({ cls: "s", text: x.s }); b.onclick = () => buka(x.b); } if (!A.length) l.createDiv({ cls: "kt", text: "Tidak ada yang cocok." }); }; w.onchange = () => { REG = w.value; g(); }; i.oninput = () => { CARI = i.value; g(); }; g(); 
}
const kepala = (h: HTMLElement, n: string, k2: string, kembali?: () => void) => { const a = h.createDiv("mp-al-ph"); if (kembali) tik(a, "arrow-left", "Kembali ke daftar", kembali); const j = a.createDiv(); j.createEl("h3", { text: n }); if (k2) j.createDiv({ cls: "kt", text: k2 }); return a; };

// ---------------------------------------------------------------- origo dan insersio
const semuaOtot = () => [...new Set(objects().filter((o) => o.sys === "4" && !o.defHidden).map((o) => o.base))].filter((b) => lekatOtot(b).length);
function lekat(k: KonLab, h: HTMLElement) {
	const L = semuaOtot(); if (!OT) { kepala(h, "Origo dan insersio", `${L.length} otot yang daerah perlekatannya tersedia pada model.`); saring(k, h, L.map((b) => ({ b, o: kanan(b)! })), (b) => { OT = b; k.gambarKanan(); tampil(k, b); }); return; }
	const o = kanan(OT)!, a = aid(OT) ?? {}, c = ilmu(OT)?.cek ?? {}, U = L.filter((b) => (!REG || diRegio(kanan(b)!, REG))).sort((x, y) => namaU(x).localeCompare(namaU(y), "id")), i = U.indexOf(OT), ke = (d: number) => { const b = U[(i + d + U.length) % U.length]; if (b) { OT = b; k.gambarKanan(); tampil(k, b); } }; kepala(h, namaU(OT), namaK(OT), () => { OT = ""; k.P.semua(); k.P.arahReg(); k.gambarKanan(); });
	const kt = h.createDiv("mp-al-kt"); kt.style.setProperty("--w", "#c2413a"); const g = kt.createDiv("mp-al-leg"); for (const [w, t] of [[WARNA_O, "Origo"], [WARNA_I, "Insersio"]]) { const q = g.createSpan(); q.createEl("i").style.background = w; q.createSpan({ text: t }); } const d = kt.createDiv("dt"); for (const [q, n] of [["o", "Origo"], ["i", "Insersio"], ["v", "Persarafan"], ["a", "Aksi"]] as ["o" | "i" | "v" | "a", string][]) if (a[q]) { const r = d.createDiv("b"); r.createDiv({ cls: "l", text: n }); const v = r.createDiv("v"); v.createSpan({ text: a[q]! }); if (c[q]) { const z = v.createSpan("ck"); icon(z, "badge-check", 13); z.createSpan({ text: [...c[q]].map((x) => SUMBER[x] ?? x).join(", ") }); } } const A = kt.createDiv("ak"); btn(A, "Sebelumnya", "chevron-left", () => ke(-1), "", { sm: true }); btn(A, "Berikutnya", "chevron-right", () => ke(1), "primary", { sm: true }); const mv = findMotion(o); if (mv) btn(A, `Gerakkan: ${mv.label}`, "play", () => { k.P.bersihSementara(); k.P.semua(); k.P.toast(`Menyiapkan gerak ${mv.label}`); mainkanGerak(k.P.ctx(), o, () => { if (OT) tampil(k, OT); }); }, "", { sm: true }); if (butirDari(OT)) btn(A, "Latih regionya", "target", () => k.latih(U.filter((b) => butirDari(b)).slice(0, 30), "Otot pada pelajaran ini"), "ghost", { sm: true }); kt.createDiv({ cls: "kt", text: "Daerahnya dari Z-Anatomy untuk sisi kanan. Tanda centang berarti keterangannya cocok dengan sumber kedua." });
}
function tampil(k: KonLab, b: string) { const o = kanan(b); if (!o) return; k.P.bersihSementara(); k.P.sementara = tampilLekat(k.P, o); }

// ---------------------------------------------------------------- penanda tulang dan organ
function perInduk(): Map<string, Penanda[]> { const M = new Map<string, Penanda[]>(); for (const t of penanda()) { const b = t.induk.replace(/\.[lr]$/, ""); if (objekDari(b).length && t.la) (M.get(b) ?? M.set(b, []).get(b)!).push(t); } return M; }
function tanda(k: KonLab, h: HTMLElement) {
	const M = perInduk(); if (!TL) { kepala(h, "Penanda tulang dan organ", `${penanda().length} foramen, prosesus, fossa, dan permukaan pada ${M.size} struktur.`); saring(k, h, [...M].map(([b, L]) => ({ b, o: kanan(b)!, s: String(L.length) })), (b) => { TL = b; k.gambarKanan(); pasangPenanda(k, kanan(b)!, M.get(b)!); }); return; }
	const L = M.get(TL) ?? [], o = kanan(TL)!; kepala(h, namaU(TL), `${L.length} penanda`, () => { TL = ""; k.P.semua(); k.P.arahReg(); k.gambarKanan(); }); const l = h.createDiv("mp-al-ds"); for (const t of [...L].sort((a, b) => a.la.localeCompare(b.la))) { const b = l.createEl("button", { attr: { type: "button" } }), q = b.createSpan("t2"); q.createSpan({ text: t.la }); q.createEl("small", { text: t.n }); b.onclick = () => { l.querySelectorAll(".is-on").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); arahPenanda(k, o, t); }; } const A = h.createDiv("mp-al-kt").createDiv("ak"), ids = L.map((t) => "#" + t.n).filter((x) => butirDari(x)); if (ids.length > 1) btn(A, "Latih penanda ini", "target", () => k.latih(ids, `Penanda ${namaU(TL).toLowerCase()}`), "primary", { sm: true });
}
const materi = (k: KonLab, h: HTMLElement) => { kepala(h, "Materi per topik", `${TOPICS.length} topik dengan fungsi, kaitan klinis, penyakit, dan cara memeriksanya.`); const G = new Map<string, typeof TOPICS>(); for (const t of TOPICS) (G.get(t.topicName) ?? G.set(t.topicName, []).get(t.topicName)!).push(t); for (const [n, L] of G) lipat(h, n, (b) => { const l = b.createDiv("mp-al-ds"); for (const t of L) { const q = l.createEl("button", { attr: { type: "button" } }); q.createSpan({ text: t.name }); q.onclick = () => bukaTopik(k, t.id); } }, false, String(L.length)); };

export function kiriBelajar(k: KonLab, h: HTMLElement) {
	h.createDiv({ cls: "mp-al-j", text: "Pelajaran" }); const l = h.createDiv("mp-al-md"), P: [typeof PEL, string, string, string][] = [["lekat", "Origo dan insersio", "Daerah perlekatan otot pada tulangnya", "otot"], ["tanda", "Penanda tulang", "Foramen, prosesus, dan fossa", "tulang"], ["materi", "Materi per topik", `${TOPICS.length} topik bacaan`, "bukubiru"]]; for (const [id, n, d, g] of P) { const b = l.createEl("button", { cls: PEL === id && !modeAktif() ? "is-on" : "", attr: { type: "button" } }); gbr(b, g, 28); const t = b.createSpan("t"); t.createEl("b", { text: n }); t.createSpan({ text: d }); b.onclick = () => { hentikanLama(k); k.P.semua(); PEL = id; OT = TL = CARI = ""; k.segar(); k.gambarKiri(); if (k.hp) k.isiKanan((x) => kananBelajar(k, x)); else k.gambarKanan(); }; } daftarLama(k, h, "belajar");
}
export function kananBelajar(k: KonLab, h: HTMLElement) { if (PEL === "lekat") { lekat(k, h); return; } if (PEL === "tanda") { tanda(k, h); return; } if (PEL === "materi") { materi(k, h); return; } const a = h.createDiv("mp-al-aw"); a.createEl("h3", { text: "Pilih pelajaran di sebelah kiri" }); a.createDiv({ cls: "kt", text: "Setiap pelajaran berjalan pada model yang sama. Anda bisa memutar, memperbesar, dan mengupas kapan saja." }); const T = k.T.buka.map((x) => objekDari(x.b)[0]).filter(Boolean).slice(0, 5); if (T.length) { a.createDiv({ cls: "mp-al-j", text: "Terakhir dibuka" }); const l = a.createDiv("mp-al-ds"); for (const o of T) { const b = l.createEl("button", { attr: { type: "button" } }); gbrS(b, sistemDari(o), 18); b.createSpan({ text: namaU(o.base) }); b.onclick = () => { k.buka("jelajah"); k.P.pilih(o, { fokus: true }); }; } } }

// ---------------------------------------------------------------- klinis
export function kiriKlinis(k: KonLab, h: HTMLElement) { h.createDiv({ cls: "mp-al-j", text: "Kasus" }); const l = h.createDiv("mp-al-md"), b = l.createEl("button", { attr: { type: "button" } }); gbr(b, "igd", 28); const t = b.createSpan("t"); t.createEl("b", { text: "Detektif klinis" }); t.createSpan({ text: `${KASUS.length} kasus dengan pembahasan dan rujukan` }); b.onclick = () => { k.buka("latihan"); mulai(k, konAwal("detektif")); }; daftarLama(k, h, "klinis"); }
export function kananKlinis(k: KonLab, h: HTMLElement) { const a = h.createDiv("mp-al-aw"), c = KASUS[Math.floor(acakTetap("kasus" + isoDay())() * KASUS.length)]; a.createEl("h3", { text: "Kasus hari ini" }); a.createDiv({ cls: "ks", text: c.q }); a.createEl("b", { text: c.t }); btn(a, "Jawab kasus ini", "play", () => { k.buka("latihan"); mulai(k, { ...konAwal("detektif"), ids: [c.id], n: 1, judul: "Kasus hari ini" }); }, "primary", { sm: true }); a.createDiv({ cls: "kt", text: "Kasus di Anatomy Lab hanya untuk belajar hubungan anatomi dengan keluhan, bukan untuk menentukan diagnosis pasien." }); }
ISI.set("belajar", { kiri: kiriBelajar, kanan: kananBelajar, masuk: masukLama, keluar: (k) => { hentikanLama(k); PEL = ""; OT = TL = ""; }, pilih: (k, o) => { if (o && !modeAktif()) { if (PEL === "lekat" && lekatOtot(o.base).length) { OT = o.base; k.gambarKanan(); tampil(k, o.base); } else k.P.toast(namaU(o.base)); } } });
ISI.set("klinis", { kiri: kiriKlinis, kanan: kananKlinis, masuk: masukLama, keluar: (k) => hentikanLama(k), pilih: (k, o) => { if (o && !modeAktif()) k.P.toast(namaU(o.base)); } });
