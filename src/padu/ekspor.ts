/**
 * MedPro 11.0 — bagikan atau simpan halaman yang sedang dibuka: hasil hitungan, seluruh isi, atau teks yang dipilih.
 * Isi diambil dari yang tampil di layar, jadi sama dengan yang dilihat pengguna. Identitas pasien disamarkan secara bawaan.
 */
import { Notice } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { copy, isoDay, pdfBuild, pdfSave, type PdfBlock } from "../kit";
import { cppt } from "../med-cppt";
import { harvest, namaKolom } from "../smart";
import { dsDrawer, dsToast } from "../ui/ds";
import { btn, seg } from "../ui/kit8";
import { inisial } from "../ct/simpan";
import { pasienKini } from "./pasien";
import { HAL_PASIEN } from "./peta";

export type Blok = { j: "h"; n: 2 | 3; t: string } | { j: "p"; t: string } | { j: "li"; t: string } | { j: "tb"; h: string[]; r: string[][] };
const rapi = (s: string) => s.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, " ").trim();
const LEWAT = "nav, script, style, svg, canvas, audio, video, select, textarea, .mp-topbar, .mp-pd-kx, .mp-flow, .mp-pd-lain, .mp-pd-prs, .mp-wtabs, [role=tablist], [aria-hidden=true], .mp-k-hint, .mp-demo-cta";
/** Isi halaman yang tampak, berurutan. Tombol dan menu tidak ikut; pilihan yang sedang dipakai dan isian angka ikut. */
export function uraiHalaman(page: HTMLElement): Blok[] {
	const B: Blok[] = [], tulis = (b: Blok) => { const l = B[B.length - 1]; if (l && JSON.stringify(l) === JSON.stringify(b)) return; B.push(b); }, tampak = (e: HTMLElement) => !!e.offsetParent || getComputedStyle(e).position === "fixed", balok = (e: Element) => { const d = getComputedStyle(e).display; return !d.startsWith("inline") && d !== "contents"; };
	const telusur = (e: HTMLElement) => {
		if (!tampak(e) || e.matches(LEWAT)) return;
		if (/^H[1-6]$/.test(e.tagName) || e.matches(".mp-k-card-t, .mp-9-jd9, .mp-ref-h")) { const t = rapi(e.innerText); if (t) tulis({ j: "h", n: /^H[12]$/.test(e.tagName) ? 2 : 3, t }); return; }
		if (e.tagName === "TABLE") { const R = [...(e as HTMLTableElement).rows].map((r) => [...r.cells].map((c) => rapi(c.innerText))); if (R.length) { const kepala = !!(e as HTMLTableElement).tHead || [...(e as HTMLTableElement).rows[0].cells].every((c) => c.tagName === "TH"); tulis({ j: "tb", h: kepala ? R[0] : [], r: kepala ? R.slice(1) : R }); } return; }
		if (e.matches(".mp-k-res")) { const l = rapi(e.querySelector<HTMLElement>(".mp-k-res-l")?.innerText ?? ""), v = rapi(e.querySelector<HTMLElement>(".mp-k-res-v")?.innerText ?? ""), s = rapi(e.querySelector<HTMLElement>(".mp-k-res-s")?.innerText ?? ""); if (l && v) tulis({ j: "li", t: `${l}: ${v}${s ? ` (${s})` : ""}` }); return; }
		if (e.matches("input")) { const i = e as HTMLInputElement; if (["checkbox", "radio"].includes(i.type)) { if (i.checked) { const t = rapi(i.closest("label")?.innerText ?? i.getAttribute("aria-label") ?? ""); if (t) tulis({ j: "li", t: `[x] ${t}` }); } return; } if (!i.value.trim()) return; const n = namaKolom(i); if (n.t) tulis({ j: "li", t: `${n.t}: ${i.value.trim()}${n.u ? ` ${n.u}` : ""}` }); return; }
		if (e.matches("button, [role=button], a")) { const on = e.getAttribute("aria-pressed") === "true" || e.getAttribute("aria-checked") === "true" || e.hasClass("is-on"); if (on && !e.matches("[role=tab]")) { const t = rapi(e.innerText); if (t && t.length < 120) tulis({ j: "li", t: `Dipilih: ${t}` }); } return; }
		const A = [...e.children].filter((c): c is HTMLElement => c instanceof HTMLElement), dalam = A.some((c) => balok(c) || c.matches("input, table, button")); if (dalam) { for (const n of e.childNodes) { if (n.nodeType === Node.TEXT_NODE) { const t = rapi(n.nodeValue ?? ""); if (t) tulis({ j: "p", t }); } else if (n instanceof HTMLElement) telusur(n); } return; }
		const t = rapi(e.innerText); if (!t) return; tulis(e.tagName === "LI" ? { j: "li", t } : { j: "p", t });
	}; telusur(page); return B;
}
const kabur = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Nama, nomor RM, tanggal lahir, dan alamat semua pasien yang tersimpan diganti. Yang tidak dikenali tetap perlu diperiksa pengguna. */
export function samarkan(h: HubView, t: string): string { let s = t; for (const p of cppt(h).patients) { if (p.name && p.name.trim().length > 2) s = s.replace(new RegExp(kabur(p.name.trim()), "gi"), inisial(p.name)); for (const x of [p.rm, p.addr, p.dob, p.dob ? new Date(p.dob).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : ""]) if (x && String(x).trim().length > 3) s = s.replace(new RegExp(kabur(String(x).trim()), "gi"), "…"); } return s; }
export const keMd = (B: Blok[]): string => { const O: string[] = []; for (const b of B) { const l = O[O.length - 1] ?? ""; if (b.j === "h") O.push("", `${"#".repeat(b.n)} ${b.t}`, ""); else if (b.j === "li") O.push(`- ${b.t}`); else if (b.j === "p") { if (l.startsWith("- ")) O.push(""); O.push(b.t, ""); } else { const s = (x: string) => x.replaceAll("|", "\\|") || " ", k = Math.max(b.h.length, ...b.r.map((r) => r.length)), isi = (r: string[]) => `| ${Array.from({ length: k }, (_, i) => s(r[i] ?? "")).join(" | ")} |`; O.push("", isi(b.h), `|${"---|".repeat(k)}`, ...b.r.map(isi), ""); } } return O.join("\n").replace(/\n{3,}/g, "\n\n").trim(); };
const kePdf = (B: Blok[]): PdfBlock[] => { const O: PdfBlock[] = []; let L: string[] = []; const tuang = () => { if (L.length) O.push({ list: L }); L = []; }; for (const b of B) { if (b.j === "li") { L.push(b.t); continue; } tuang(); if (b.j === "h") O.push(b.n === 2 ? { h: b.t } : { h2: b.t }); else if (b.j === "p") O.push({ p: b.t }); else O.push({ table: { head: b.h.length ? b.h : b.r[0]?.map(() => "") ?? [], rows: b.r } }); } tuang(); return O; };

export function bukaEkspor(h: HubView) {
	const page = h.bodyEl.querySelector<HTMLElement>(".mp-page"); if (!page) return; const pilihan = window.getSelection()?.toString().trim() ?? "", hasil = harvest(h), semua = uraiHalaman(page), nama = PAGES[h.page as Page]?.label ?? "Halaman", pas = pasienKini(h), adaPas = HAL_PASIEN.has(h.page) || (!!pas && page.innerText.includes(pas.name));
	dsDrawer(h.contentEl, "Bagikan atau simpan", (b) => {
		b.addClass("mp-pd-eks"); let j: "hasil" | "semua" | "pilih" = pilihan ? "pilih" : hasil ? "hasil" : "semua", sam = true; const O: ["hasil" | "semua" | "pilih", string][] = [...(pilihan ? [["pilih", "Teks yang dipilih"] as ["pilih", string]] : []), ...(hasil ? [["hasil", "Hasil hitungan"] as ["hasil", string]] : []), ["semua", "Seluruh halaman"]];
		const at = b.createDiv(), cek = b.createDiv(), pr = b.createEl("pre", { cls: "pr", attr: { tabindex: "0", "aria-label": "Pratinjau" } }), ak = b.createDiv("mp-acts"), blok = (): Blok[] => (j === "semua" ? semua : (j === "hasil" ? hasil : pilihan).split("\n").filter((x) => x.trim()).map((x) => (x.startsWith("- ") ? { j: "li", t: x.slice(2) } : { j: "p", t: x.trim() })));
		const saring = (B: Blok[]): Blok[] => (sam && adaPas ? (JSON.parse(samarkan(h, JSON.stringify(B))) as Blok[]) : B), kaki = () => `Dari MedPro ${h.plugin.manifest.version}, halaman ${nama}, ${new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}.`, teks = () => `${keMd([{ j: "h", n: 2, t: nama }, ...saring(blok())])}\n\n${kaki()}`;
		const gambar = () => { at.empty(); if (O.length > 1) seg(at, O, j, (v) => { j = v; gambar(); }, "Yang diambil"); cek.empty(); if (adaPas) { const l = cek.createEl("label", { cls: "s" }), i = l.createEl("input", { type: "checkbox" }); i.checked = sam; i.onchange = () => { sam = i.checked; gambar(); }; l.createSpan({ text: "Samarkan identitas pasien" }); cek.createEl("p", { cls: sam ? "k" : "k is-awas", text: sam ? "Nama, nomor RM, tanggal lahir, dan alamat pasien yang tersimpan diganti. Periksa lagi teks bebasnya." : "Isi ini memuat identitas pasien. Bagikan hanya kepada yang berwenang." }); } const t = teks(); pr.setText(t.length > 6000 ? `${t.slice(0, 6000)}\n…` : t); };
		gambar(); const nmf = () => `${nama} ${isoDay()}`.replace(/[^\p{L}\p{N} ._-]/gu, " ").replace(/\s+/g, " ").trim();
		btn(ak, "Salin", "copy", () => void copy(teks()), "primary"); btn(ak, "Simpan ke vault", "file-plus-2", () => void (async () => { const v = h.app.vault, dir = h.plugin.data.settings.noteFolder || "MedPro"; try { if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir); let p = `${dir}/${nmf()}.md`; for (let n = 2; v.getAbstractFileByPath(p); n++) p = `${dir}/${nmf()} ${n}.md`; await v.create(p, teks()); dsToast(h.contentEl, `Disimpan di ${p}`, { kind: "success" }); } catch (e) { new Notice(`Gagal menyimpan: ${(e as Error).message}`); } })(), "soft");
		btn(ak, "PDF", "file-down", () => void pdfSave(h, pdfBuild({ title: nama, blocks: kePdf(saring(blok())), footer: kaki() }), "Ekspor", nmf()), "soft"); const nav = navigator as Navigator & { share?: (o: { title: string; text: string }) => Promise<void> }; if (nav.share) btn(ak, "Bagikan", "share-2", () => void nav.share!({ title: nama, text: teks() }).catch(() => undefined), "soft");
	});
}
