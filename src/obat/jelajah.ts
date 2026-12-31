/** MedPro 10.1 — penjelajah obat: susunan bagian monografi, ikhtisar, pemeriksaan untuk pasien aktif, dan golongan, merek, serta penyakit terkait. Semua dari database obat MedPro yang sama. */
import type { HubView } from "../hub-view";
import { lactCat, pregCat, PCAT } from "../f-preg";
import { allergyHits } from "../med-cppt";
import type { Drug } from "../med-data";
import { ixOf, regText } from "../med-engine";
import { allDrugs } from "../medis";
import { classOfDrug, openClass } from "../medis2";
import { openDisease } from "../medis3";
import { MEREK } from "../obat-merek";
import { patientFlags, usesOf } from "../obat54";
import { PT } from "../smart";
import { alergiTeks, avatarP, kepingNilai, pilihPasienPop, segarkan } from "../padu/bilah";
import { pasienKini, umurP } from "../padu/pasien";
import { gbr } from "../ui/gbr";
import { btn } from "../ui/kit8";
import { ikhtisarKartu, type Grup } from "../ui/jangkar";
import { alatObat } from "../il/kait";
import { sisipObat } from "../rl/sisip";
export const GRUP_OBAT: Grup[] = [{ id: "dosis", t: "Dosis", b: ["dosis"] }, { id: "aman", t: "Keamanan", b: ["aman"] }, { id: "ix", t: "Interaksi", b: ["ix"] }, { id: "farm", t: "Monografi dan farmakologi", b: ["ring", "farm"] }, { id: "klinis", t: "Pemakaian klinis", b: ["klinis"] }, { id: "edu", t: "Edukasi", b: ["edu"] }, { id: "latih", t: "Latihan dan catatan", b: ["latih", "note"] }];
export const IKON_OBAT: Record<string, string> = { ring: "clipboard", farm: "flask", klinis: "stethoscope", dosis: "dosis", aman: "shield", ix: "interaction", edu: "pesan", latih: "kuis", note: "catatan" };
const NADA: Record<string, [string, string]> = { bad: ["", "red"], warn: ["", "amber"], info: ["", "blue"], ok: ["", "green"] };
/** Pemeriksaan obat terhadap pasien aktif. Data yang belum tercatat ditulis sebagai belum ada, bukan dianggap aman. */
/** Gambar untuk satu peringatan, menurut isinya. */
const gbPeringatan = (t: string): string => (/alergi/i.test(t) ? "imun" : /ginjal|eGFR|kreatinin/i.test(t) ? "ginjal" : /menyusui/i.test(t) ? "bayi" : /hamil/i.test(t) ? "bumil" : /interaksi/i.test(t) ? "interaction" : /\bhati\b(?!-)|hepat|child/i.test(t) ? "hati" : /lansia|beers/i.test(t) ? "lansia" : /anak|usia|bulan/i.test(t) ? "anak" : /berat|kg/i.test(t) ? "timbangan" : /dosis|regimen/i.test(t) ? "dosis" : "shield");
export interface AksiObat { hitung: () => void; resep: () => void }
/** Alur kerja obat: enam langkah bergambar dengan keadaannya, lalu peringatan untuk pasien aktif. */
export function cekPasien(h: HubView, el: HTMLElement, d: Drug, ke: (id: string) => void, o: AksiObat) {
	const w = el.createDiv("mp-jo-ps"), hd = w.createDiv("hd"), P = pasienKini(h), p = PT(h), set = !!p.setAt, F = set ? patientFlags(h, d) : [];
	if (P) avatarP(hd, P); else gbr(hd, "user", 34); const t = hd.createDiv("t"); t.createEl("b", { text: set ? `Alur kerja obat untuk ${P?.name || p.name || (p.type === "anak" ? "pasien anak" : "pasien dewasa")}`: "Alur kerja obat", cls: set ? "mp-id" : "" }); t.createSpan({ text: !set ? "Dosis dan peringatan masih umum. Pilih pasien agar usia, berat, alergi, ginjal, dan kehamilannya ikut diperiksa." : P ? umurP(P) : "Data diisi tanpa rekam pasien" });
	const g = btn(hd, set ? "Ganti" : "Pilih pasien", "users", () => pilihPasienPop(h, g), "", { sm: true }), kena = P ? allergyHits(P.allergy, [d]).length > 0 : false, aman = F.filter((f) => !/^Interaksi/.test(f.t)), ix = F.find((f) => /^Interaksi/.test(f.t)), semuaIx = ixOf(d, allDrugs(h.plugin)), besar = semuaIx.filter((x) => x.rule.sev === "kontra" || x.rule.sev === "mayor").length, reg = set ? d.regs.filter((r) => r.who === p.type && r.kind !== "text") : [], nada = kena || aman.some((f) => f.tone === "bad") ? "red" : aman.some((f) => f.tone === "warn") ? "amber" : "";
	const A = w.createDiv({ cls: "al", attr: { role: "group", "aria-label": "Alur kerja obat" } }), k = (ic: string, n: string, s: string, tone: string, fn: () => void) => { const b = A.createEl("button", { cls: tone ? "is-" + tone : "", attr: { type: "button" } }); gbr(b.createSpan("ic"), ic, 32); const x = b.createSpan("x"); x.createSpan({ cls: "n", text: n }); x.createSpan({ cls: "s", text: s }); b.onclick = fn; };
	k("target", "Indikasi", `${d.ind.length} indikasi, ${usesOf(d).length} penyakit`, "", () => ke("klinis"));
	k("farmasi", "Dosis", reg.length ? "Hitung untuk pasien ini" : `${d.regs.length} regimen`, "", () => (reg.length ? o.hitung() : ke("dosis")));
	k("shield", "Keamanan", set ? (kena ? "Riwayat alergi" : aman.some((f) => f.tone === "bad") ? "Ada yang perlu dihindari" : aman.some((f) => f.tone === "warn") ? "Ada yang perlu diperhatikan" : "Lihat peringatan") : `${d.ci.length} kontraindikasi`, nada, () => ke("aman"));
	k("interaction", "Interaksi", ix ? ix.t.replace(/^Interaksi:?\s*/, "") || "Ada interaksi" : besar ? `${besar} berat tercatat` : semuaIx.length ? `${semuaIx.length} tercatat` : "Tidak ada yang tercatat", ix ? (ix.tone === "bad" ? "red" : "amber") : "", () => ke("ix"));
	k("rx", "Resep", "Tambahkan ke resep", "", o.resep); k("pesan", "Edukasi", "Waktu minum dan pesan", "", () => ke("edu")); if (!set) return;
	const L: { nada: string; t: string; ke?: string }[] = []; if (P) { const a = alergiTeks(P); if (kena) L.push({ nada: "bad", t: `Riwayat alergi pasien: ${P.allergy}. Obat ini termasuk yang perlu dihindari.`, ke: "aman" }); else if (a.tone === "slate") L.push({ nada: "warn", t: "Alergi belum ditanyakan pada pasien ini.", ke: "aman" }); else if (a.tone === "red") L.push({ nada: "info", t: `Riwayat alergi pasien: ${P.allergy}. Tidak ada kecocokan dengan obat ini di database.`, ke: "aman" }); }
	for (const f of F) L.push({ nada: f.tone, t: f.t, ke: /^Interaksi/.test(f.t) ? "ix" : /regimen|Usia/.test(f.t) ? "dosis" : "aman" }); const u = w.createEl("ul"); for (const x of L) { const li = u.createEl("li", { cls: "is-" + NADA[x.nada][1] }); gbr(li, gbPeringatan(x.t), 24); li.createDiv({ cls: "x", text: x.t }); if (x.ke) { const b = li.createEl("button", { text: "Lihat", attr: { type: "button", "aria-label": `Lihat bagian terkait: ${x.t}` } }); b.onclick = () => ke(x.ke!); } } if (!L.length) { const li = u.createEl("li", { cls: "is-slate" }); gbr(li, "shield", 24); li.createDiv({ cls: "x", text: "Tidak ada peringatan dari data yang tercatat. Ini bukan jaminan aman: periksa juga bagian Keamanan." }); }
	const a = w.createDiv("a"); if (P) for (const q of ["bb", "lab:cr"]) kepingNilai(h, a, P.id, q, () => segarkan(h)); if (reg.length) { const b = a.createEl("button", { cls: "ht", attr: { type: "button" } }); gbr(b, "dosis", 21); b.createSpan({ text: "Hitung dosis pasien ini" }); b.onclick = o.hitung; }
}
export function ikhtisarObat(h: HubView, el: HTMLElement, d: Drug, ke: (id: string) => void) {
	const rg = (who: string) => d.regs.filter((r) => r.who === who).map((r) => `${r.label}: ${regText(r)}${r.route ? ` (${r.route})` : ""}`), pc = pregCat(d), lc = lactCat(d);
	ikhtisarKartu(h, el, [{ t: "Indikasi", ic: "target", L: d.ind, ke: "klinis" }, { t: "Kontraindikasi", ic: "igd", L: d.ci, ke: "aman", nada: "red" }, { t: "Dosis dewasa", ic: "user", L: rg("dewasa").length ? rg("dewasa") : ["Tidak ada regimen dewasa di database."], ke: "dosis" }, { t: "Dosis anak", ic: "anak", L: rg("anak").length ? rg("anak") : ["Tidak ada regimen anak di database."], ke: "dosis" }, { t: "Hamil dan menyusui", ic: "bumil", L: [`Hamil: ${PCAT[pc]?.l ?? pc}. ${d.preg}`, `Menyusui: ${lc === "aman" ? "umumnya aman" : lc === "hati" ? "hati-hati" : "hindari"}. ${d.lact}`], ke: "aman", nada: pc === "kontra" ? "red" : undefined }, { t: "Cara pakai dan pemantauan", ic: "jamklinis", L: [d.how, d.monitor ?? ""], ke: "ring" }], ke);
}
export function terkaitObat(h: HubView, el: HTMLElement, d: Drug, ke: (id: string) => void) {
	const G = classOfDrug(d), M = MEREK[d.id] ?? [], U = usesOf(d); if (!G && !M.length && !U.length && !alatObat(d.id).length) return; const w = el.createDiv("mp-jz-tk mp-pd"); sisipObat(h, w, d.id); const brs = (t: string) => { const r = w.createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": t } }); r.createSpan({ cls: "l", text: t }); return r; }, kp = (r: HTMLElement, ic: string, t: string, fn: () => void, sm = false) => { const b = r.createEl("button", { cls: "mp-pd-kp" + (sm ? " is-sm" : ""), attr: { type: "button" } }); if (ic) gbr(b, ic, 20); b.createSpan({ text: t }); b.onclick = fn; };
	if (U.length) { const r = brs("Dipakai pada"); for (const x of [...U].sort((a, b) => b.rx.length - a.rx.length).slice(0, 5)) kp(r, "stethoscope", x.x.name, () => openDisease(h, x.x.id)); if (U.length > 5) kp(r, "", `Lihat semua (${U.length})`, () => ke("klinis"), true); }
	if (G || M.length) { const r = brs(G ? "Golongan dan merek" : "Nama dagang"); if (G) kp(r, "farmasi", G.name, () => openClass(h, G.id)); if (M.length) { r.createSpan({ cls: "mk", text: M.slice(0, 6).join(", ") + (M.length > 6 ? `, dan ${M.length - 6} lainnya` : "") }); kp(r, "", "Cari nama dagang", () => h.navigate("mmerek"), true); } }
}
