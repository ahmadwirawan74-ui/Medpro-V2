/** Pusat referensi: semua sumber yang benar-benar tercatat di materi, dikelompokkan. Tidak menambah tahun, DOI, atau halaman yang tidak ada di data. */
import { SUMBER_91 } from "../dz-plus-r";
import { SUMBER_S } from "../dz-plus-s";
import { DISEASES, type Disease } from "../med-dis";
import { DRUGS } from "../med-data";
import { openDisease } from "../medis3";
import { openDrug } from "../medis";
import { laporSalah } from "../ct/ui";
import { RUJUK } from "../ct/rujukan";
import { btn, chip, copy, empty, gudang, ib, icon, judul, kepala, note, search, seg, simpan, status, tag, type HubView } from "../f9/dasar";
import { BATAS_LABEL, LABEL, sitasiLabel, tautLabel } from "./label";
import { BATAS_OBAT, SUMBER_OBAT } from "./kilat";
import { gambarBentuk, bentukDari } from "./bentuk";

/** Urutan menentukan: pola pertama yang cocok dipakai. */
const ORG: [string, string, RegExp][] = [
	["kemenkes", "Kemenkes, PNPK, PPK", /kemenkes|kementerian kesehatan|pnpk|permenkes|kepmenkes|\bkmk\b|\bppk\b|kepkonsil|\bkki\b|skdi|fornas|bpom|buku saku/i], ["profesi", "Perhimpunan Indonesia", /idai|perdoski|papdi|perki\b|pogi|perdossi|perhati|perkeni|\bpdpi\b|\biaui\b|\bpgi\b|pdskji|perdami|perosi|\bika\b|konsensus/i],
	["who", "WHO dan CDC", /\bwho\b|\bcdc\b|unaids|unicef/i], ["pedoman", "Pedoman internasional", /guideline|\besc\b|\baha\b|\bacc\b|\bada\b|kdigo|\bgina\b|\bgold\b|\bnice\b|idsa|\beau\b|\baua\b|acog|\besmo\b|nccn|\baan\b|\baao\b|easl|aasld|\bacg\b|\baga\b|eular|\bacr\b|atls|rcog|\bbts\b|\bats\b|esvs|surviving sepsis|consensus|criteria|statement|recommendation|committee|classification|report/i],
	["buku", "Buku ajar", /textbook|harrison|nelson|cmdt|macleod|williams|schwartz|robbins|ed\.|edition|principles|huppert|fitzpatrick|bates|kanski|cummings|oxford|\bilmu\b|buku ajar|notes/i], ["jurnal", "Jurnal dan lainnya", /./],
];
export interface Sumber { k: string; org: string; th: string; d: Disease[]; bab: Set<string> }
let T: Sumber[] | null = null;
/** "CMDT 2026 — Constipation" dan "CMDT 2026 (Ocular trauma)" adalah bab dari sumber yang sama. */
export const pecahSumber = (s: string): [string, string] => { const a = s.split(/\s+[—–]\s+/); if (a.length > 1 && /(19|20)\d\d|\bed\.?\b|edition/i.test(a[0])) return [a[0].trim(), a.slice(1).join(" — ").trim()]; const m = /^(.*?(?:(?:19|20)\d\d|ed\.))\s*\(([^)]*[a-z]{4}[^)]*)\)$/i.exec(s); return m ? [m[1].trim(), m[2].trim()] : [s.trim(), ""]; };
export function sumberSemua(): Sumber[] {
	if (T) return T; const M = new Map<string, Sumber>(); for (const d of DISEASES) for (const s of new Set(d.src)) { const [k, bab] = pecahSumber(s), y = k.toLowerCase(); let x = M.get(y); if (!x) M.set(y, x = { k, org: ORG.find((o) => o[2].test(k))![0], th: /(19|20)\d\d/.exec(k.replace(/^.*?(\d{4})$/, "$1"))?.[0] ?? /(19|20)\d\d/.exec(k)?.[0] ?? "", d: [], bab: new Set() }); if (!x.d.includes(d)) x.d.push(d); if (bab) x.bab.add(bab); }
	return (T = [...M.values()].sort((a, b) => b.d.length - a.d.length || a.k.localeCompare(b.k)));
}
/** Penyakit yang rujukannya hanya daftar kompetensi, bukan sumber isi. */
export const rujukanTipis = () => DISEASES.filter((d) => !d.src.some((s) => !/^(skdi|kepkonsil)/i.test(s)));
const DIBACA = new Map([...Object.values(SUMBER_91), ...Object.values(SUMBER_S)].map((x) => [pecahSumber(x.t)[0].toLowerCase(), x.url]));
type Tab = "materi" | "label" | "rumus" | "celah"; interface P { tab: Tab; tanda: string[] } const gd = (hub: HubView) => gudang<P>(hub, "pref", "rujukan", () => ({ tab: "materi", tanda: [] })); const U = { q: "", o: "", b: "", n: 60, tanda: false };
const URUT = Object.keys(RUJUK);
export function renderRujukan(hub: HubView, el0: HTMLElement) {
	const el = el0.createDiv("mp-9-tumpuk mp-rs-ruj"), S = gd(hub), ul = () => hub.renderPage(), L = sumberSemua(); kepala(hub, el, "mrujukan", { sub: `${L.length} sumber materi, ${LABEL.length} label obat, ${URUT.length} rujukan rumus` });
	seg(el, [["materi", "Materi"], ["label", "Label obat"], ["rumus", "Rumus"], ["celah", "Celah"]], S.tab, (v) => { S.tab = v as Tab; U.q = ""; simpan(hub); ul(); }, "Jenis rujukan");
	const cocok = (s: string) => U.q.toLowerCase().split(/\s+/).every((w) => s.toLowerCase().includes(w)), tandai = (h: HTMLElement, k: string) => { const on = S.tanda.includes(k), b = ib(h, "bookmark", on ? "Lepas tanda" : "Tandai sumber", () => { S.tanda = on ? S.tanda.filter((x) => x !== k) : [...S.tanda, k]; simpan(hub); ul(); }); b.toggleClass("is-on", on); b.setAttribute("aria-pressed", String(on)); };
	if (S.tab === "materi") {
		search(el, "Cari pedoman, buku, atau penyakit", U.q, (q) => { U.q = q; U.n = 60; gambar(); }); const c = el.createDiv("mp-9-chips is-gulir"); chip(c, "Semua", !U.o && !U.tanda, () => { U.o = ""; U.tanda = false; ul(); }); if (S.tanda.length) chip(c, `Ditandai ${S.tanda.length}`, U.tanda, () => { U.tanda = !U.tanda; ul(); }, { ikon: "bookmark" }); for (const [id, t] of ORG) chip(c, `${t} ${L.filter((x) => x.org === id).length}`, U.o === id, () => { U.o = U.o === id ? "" : id; ul(); });
		const W = el.createDiv("ls"); const gambar = () => { W.empty(); const R = L.filter((x) => (!U.o || x.org === U.o) && (!U.tanda || S.tanda.includes(x.k)) && (!U.q || cocok(x.k + " " + x.d.map((d) => d.name).join(" ")))); if (!R.length) { empty(W, "search-x", "Tidak ada sumber yang cocok", "Coba nama organisasi, tahun, atau nama penyakit."); return; }
			for (const x of R.slice(0, U.n)) { const r = W.createDiv("r" + (U.b === x.k ? " is-buka" : "")), h = r.createDiv("a"), b = h.createEl("button", { cls: "j", attr: { type: "button", "aria-expanded": String(U.b === x.k) } }); b.createEl("b", { text: x.k }); b.createSpan({ text: `${x.d.length} penyakit${x.bab.size ? `, ${x.bab.size} bab` : ""}` }); b.onclick = () => { U.b = U.b === x.k ? "" : x.k; gambar(); }; if (!x.th) tag(h, "Tanpa tahun", { tone: "amber" }); tandai(h, x.k);
				if (U.b !== x.k) continue; const d = r.createDiv("i"); const u = DIBACA.get(x.k.toLowerCase()); status(d, u ? "blue" : "amber", u ? "Dibaca langsung 23 Desember 2026, belum ditelaah klinisi" : "Belum dicocokkan ulang dengan dokumen aslinya"); if (x.bab.size) d.createEl("p", { text: `Bab: ${[...x.bab].slice(0, 12).join("; ")}${x.bab.size > 12 ? `; dan ${x.bab.size - 12} lainnya` : ""}` }); const g = d.createDiv("mp-9-chips"); for (const y of x.d.slice(0, 24)) chip(g, y.name, false, () => openDisease(hub, y.id)); if (x.d.length > 24) d.createSpan({ cls: "mp-9-ket", text: `dan ${x.d.length - 24} penyakit lain` });
				const f = d.createDiv("mp-9-baris"); if (u) btn(f, "Buka sumber", "external-link", () => window.open(u), "soft", { sm: true }); btn(f, "Salin", "copy", () => void copy(x.k, "Nama sumber disalin"), "soft", { sm: true }); btn(f, "Laporkan keliru", "flag", () => laporSalah(hub, "rujukan", x.k), "ghost", { sm: true }); }
			if (R.length > U.n) btn(W, `Tampilkan ${Math.min(60, R.length - U.n)} lagi`, "chevron-down", () => { U.n += 60; gambar(); }, "ghost"); }; gambar();
		note(el, "Format Vancouver tidak dibuat untuk sumber ini karena penulis, penerbit, dan nomor halamannya belum tersimpan.", "blue");
	} else if (S.tab === "label") {
		note(el, BATAS_LABEL, "amber"); const W = el.createDiv("ls"); for (const x of LABEL) { const d = DRUGS.find((y) => y.id === x.id); const r = W.createDiv("r"), h = r.createDiv("a"); if (d) gambarBentuk(h, bentukDari(d.preps[0], d.name), 32); const b = h.createEl("button", { cls: "j", attr: { type: "button" } }); b.createEl("b", { text: d?.name ?? x.en }); b.createSpan({ text: x.rev ? `Label berlaku ${x.rev.split("-").reverse().join("-")}` : "Tanggal label tidak terbaca" }); b.onclick = () => d && openDrug(hub, d.id); ib(h, "external-link", "Buka label", () => window.open(tautLabel(x))); ib(h, "copy", "Salin sitasi", () => void copy(sitasiLabel(x), "Sitasi disalin")); }
	} else if (S.tab === "rumus") {
		search(el, "Cari rujukan rumus", U.q, (q) => { U.q = q; gambar(); }); const W = el.createDiv("ls"); const gambar = () => { W.empty(); const K = URUT.filter((k) => !U.q || cocok(RUJUK[k].c)); if (!K.length) empty(W, "search-x", "Tidak ada rujukan yang cocok", ""); for (const k of K) { const x = RUJUK[k], r = W.createDiv("r"), h = r.createDiv("a"), j = h.createDiv("j"); j.createEl("b", { text: x.c }); j.createSpan({ text: x.st === "isi" ? `Isi diperiksa${x.tj ? ` ${x.tj}` : ""}` : x.st === "bib" ? "Data terbitan diperiksa, isi belum" : "Belum diperiksa" }); if (x.url) ib(h, "external-link", "Buka sumber", () => window.open(x.url)); ib(h, "copy", "Salin sitasi", () => void copy(`${x.c}${x.doi ? ` doi:${x.doi}` : ""}${x.url ? ` ${x.url}` : ""}`, "Sitasi disalin")); } }; gambar();
	} else {
		const tipis = rujukanTipis(), th = L.filter((x) => !x.th), g = el.createDiv("kt"), k = (ic: string, n: number, t: string) => { const x = g.createDiv(); icon(x, ic, 18); x.createEl("b", { text: n.toLocaleString("id-ID") }); x.createSpan({ text: t }); };
		k("book-x", tipis.length, "penyakit hanya merujuk daftar kompetensi"); k("calendar-x", th.length, "sumber tanpa tahun"); k("pill", DRUGS.length - LABEL.length, "obat belum punya data label"); k("ruler", DRUGS.reduce((a, d) => a + d.regs.length, 0), "regimen dosis tanpa sitasi sendiri");
		judul(el, "Obat"); el.createEl("p", { cls: "mp-9-ket", text: `${SUMBER_OBAT} ${BATAS_OBAT}` }); if (tipis.length) { judul(el, "Penyakit yang perlu sumber isi"); const c = el.createDiv("mp-9-chips"); for (const d of tipis.slice(0, 80)) chip(c, d.name, false, () => openDisease(hub, d.id)); if (tipis.length > 80) el.createEl("p", { cls: "mp-9-ket", text: `dan ${tipis.length - 80} lainnya` }); }
	}
}
