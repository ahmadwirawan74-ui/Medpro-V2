/** MedPro 9 — lembar dokumen bersama: satu daftar blok dipakai untuk pratinjau kertas, PDF, Markdown, dan cetak. Tidak pernah menambahkan tanda tangan atau stempel. */
import { Platform } from "obsidian";
import { docName } from "../f-common";
import { lh, syncLetterhead } from "../letterhead";
import { setLetterhead } from "../med-pdf";
import { med } from "../medis";
import { cppt } from "../med-cppt";
import { dsToast, pdfBuild, pdfSave, simpanTeks, type HubView, type PdfBlock } from "./dasar";

export type Kertas = "a4" | "a5" | "f4";
export const KERTAS: Record<Kertas, [string, number, number]> = { a4: ["A4 (210 × 297 mm)", 210, 297], a5: ["A5 (148 × 210 mm)", 148, 210], f4: ["F4 (215 × 330 mm)", 215, 330] };
/** Blok PDF + kunci isian (k) supaya bagian yang boleh disunting langsung di lembar diketahui. */
export type Blok = PdfBlock & { k?: string; K?: (string | undefined)[] };
export interface Lembar { judul: string; nomor?: string; blok: Blok[]; kaki?: string; kertas: Kertas; kop: boolean; draf: boolean }
export interface KopL { nama: string; baris: string[]; logo: string; logo2: string; warna: string; tengah: boolean }
export function kopL(hub: HubView): KopL { const L = lh(hub.plugin), h = cppt(hub).header, d = med(hub.plugin).doc; return L.on && L.name ? { nama: L.name, baris: [L.sub, [L.addr, L.phone && `Telp. ${L.phone}`, L.email].filter(Boolean).join(" · ")].filter(Boolean), logo: L.logoL, logo2: L.logoR, warna: L.color, tengah: L.align === "center" } : { nama: h.faskes || d?.addr || "", baris: [h.faskes ? h.addr : "", d?.phone ? `Telp. ${d.phone}` : "", h.unit].filter(Boolean), logo: "", logo2: "", warna: "#0f172a", tengah: false }; }
const isi = (h: HTMLElement, tag: "p" | "span" | "td", t: string, k?: string, sunting?: (k: string, v: string) => void) => {
	const e = h.createEl(tag); e.setText(t || (k ? "" : "-")); if (k && sunting) { e.addClass("ed"); e.contentEditable = "plaintext-only"; if (e.contentEditable !== "plaintext-only") e.contentEditable = "true"; e.setAttr("role", "textbox"); e.setAttr("aria-label", "Sunting langsung"); if (!t) e.setAttr("data-ph", "Ketuk untuk mengisi"); e.addEventListener("blur", () => { const v = e.innerText.replace(/\u00a0/g, " ").trim(); if (v !== t) sunting(k, v); }); e.addEventListener("paste", (ev) => { ev.preventDefault(); document.execCommand("insertText", false, (ev as ClipboardEvent).clipboardData?.getData("text/plain") ?? ""); }); } return e;
};
/** Lembar kertas skala nyata (selalu putih, juga pada tema gelap). */
export function lukisLembar(hub: HubView, host: HTMLElement, L: Lembar, sunting?: (k: string, v: string) => void) {
	const [, w, t] = KERTAS[L.kertas], b = host.createDiv("mp-9-lb"), s = b.createDiv("s"); s.style.setProperty("--mm", `calc(100cqw / ${w})`); s.style.minHeight = `calc(var(--mm) * ${t})`; s.style.setProperty("--tg", String(t)); if (L.draf) s.createDiv({ cls: "dr", text: "DRAF", attr: { "aria-hidden": "true" } });
	if (L.kop) { const K = kopL(hub), k = s.createDiv("kp" + (K.tengah ? " is-tengah" : "")); if (K.logo) k.createEl("img", { attr: { src: K.logo, alt: "Logo" } }); const d = k.createDiv(); const n = d.createEl("b", { text: K.nama || "Nama fasilitas" }); n.style.color = K.warna; if (!K.nama) n.addClass("ks"); for (const x of K.baris) d.createDiv({ text: x }); if (K.logo2) k.createEl("img", { attr: { src: K.logo2, alt: "Logo" } }); }
	if (L.nomor) s.createDiv({ cls: "no", text: `No. ${L.nomor}` }); s.createEl("h2", { text: L.judul });
	for (const x of L.blok) {
		if ("h" in x) s.createEl("h3", { text: x.h }); else if ("h2" in x) s.createEl("h4", { text: x.h2 });
		else if ("p" in x) { const p = isi(s, "p", x.p, x.k, sunting); if (x.style) p.addClass(x.style); if (x.size) p.style.fontSize = `calc(var(--mm) * ${(x.size * .3528).toFixed(2)})`; }
		else if ("kv" in x) { const d = s.createDiv("kv"); x.kv.forEach(([a, v], i) => { d.createEl("b", { text: a }); isi(d, "span", v, x.K?.[i], sunting); }); }
		else if ("list" in x) { const u = s.createEl("ul"); for (const i of x.list) u.createEl("li", { text: i }); }
		else if ("check" in x) { const u = s.createDiv("ck"); for (const [a, on] of x.check) { const r = u.createDiv(on ? "is-on" : ""); r.createEl("i"); r.createSpan({ text: a }); } }
		else if ("table" in x) { const T = s.createEl("table"), h = T.createEl("thead").createEl("tr"); const tw = x.table.widths?.reduce((a, c) => a + c, 0); x.table.head.forEach((c, i) => { const e = h.createEl("th", { text: c }); if (tw) e.style.width = `${(x.table.widths![i] / tw) * 100}%`; }); const tb = T.createEl("tbody"); for (const r of x.table.rows) { const tr = tb.createEl("tr"); for (const c of r) tr.createEl("td", { text: c || "-" }); } }
		else if ("img" in x) { const im = s.createEl("img", { cls: "gb", attr: { src: x.img, alt: "" } }); im.style.width = `calc(var(--mm) * ${x.iw})`; }
		else if ("space" in x) s.createDiv().style.height = `calc(var(--mm) * ${x.space})`;
		else if ("page" in x) s.createDiv("pg");
		else if ("sign" in x) { const g = s.createDiv("tt"); g.createDiv({ text: `${x.sign.city ? x.sign.city + ", " : ""}${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` }); g.createDiv("r"); g.createEl("b", { text: x.sign.name || "(……………………………)" }); if (x.sign.sub) g.createDiv({ text: x.sign.sub }); }
	}
	return s;
}
const polos = (B: Blok[]): PdfBlock[] => B.map((b) => { const c = { ...b } as Record<string, unknown>; delete c.k; delete c.K; return c as unknown as PdfBlock; });
/** PDF tanpa tanda tangan/stempel otomatis; label DRAF dicetak menyilang di tiap halaman sampai pemeriksa menyelesaikannya. */
export function pdfLembar(hub: HubView, L: Lembar) {
	const h = lh(hub.plugin), K = kopL(hub), d = med(hub.plugin).doc; if (h.on && L.kop) setLetterhead({ ...h, useTtd: false, useStamp: false, docName: docName(hub), sip: d?.sip ?? "" }); else setLetterhead(null);
	try {
		const c = pdfBuild({ title: L.judul, format: L.kertas, blocks: polos(L.blok), kop: L.kop ? { title: h.on ? "" : K.nama, lines: h.on ? [] : K.baris, right: L.nomor ? `No. ${L.nomor}` : undefined } : undefined, footer: L.kaki ?? L.judul });
		if (L.draf) { const n = c.doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { c.doc.setPage(i); c.doc.setTextColor(226, 230, 238); c.doc.setFont("helvetica", "bold"); c.doc.setFontSize(L.kertas === "a5" ? 76 : 108); c.doc.text("DRAF", c.W / 2, c.H / 2 + 16, { align: "center", angle: 38 }); c.doc.setTextColor(0); } } return c;
	} finally { syncLetterhead(hub.plugin); }
}
export const simpanPdf = (hub: HubView, L: Lembar, folder: string, nama: string) => pdfSave(hub, pdfLembar(hub, L), folder, nama);
export function mdLembar(L: Lembar): string {
	const O: string[] = [L.draf ? "> **DRAF** — belum diperiksa oleh pihak yang berwenang.\n" : "", `# ${L.judul}`, L.nomor ? `No. ${L.nomor}` : "", ""];
	for (const x of L.blok) { if ("h" in x) O.push(`## ${x.h}`, ""); else if ("h2" in x) O.push(`### ${x.h2}`, ""); else if ("p" in x) O.push(x.p || "-", ""); else if ("kv" in x) O.push(...x.kv.map(([a, b]) => `- **${a}:** ${(b || "-").replace(/\n/g, "; ")}`), ""); else if ("list" in x) O.push(...x.list.map((a) => `- ${a}`), ""); else if ("check" in x) O.push(...x.check.map(([a, on]) => `- [${on ? "x" : " "}] ${a}`), ""); else if ("table" in x) O.push(`| ${x.table.head.join(" | ")} |`, `|${x.table.head.map(() => "---").join("|")}|`, ...x.table.rows.map((r) => `| ${r.map((c) => (c || "-").replace(/\|/g, "/").replace(/\n/g, " ")).join(" | ")} |`), ""); else if ("sign" in x) O.push(`${x.sign.city ? x.sign.city + ", " : ""}${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`, "", x.sign.name || "(……………)", x.sign.sub ?? "", ""); }
	return O.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
export const teksLembar = (L: Lembar) => mdLembar(L).replace(/^> \*\*DRAF\*\*/m, "DRAF").replace(/^#+ /gm, "").replace(/\*\*/g, "").replace(/^\|---.*\|$\n/gm, "");
export const simpanMd = (hub: HubView, L: Lembar, folder: string, nama: string) => simpanTeks(hub, folder, nama, "md", mdLembar(L));
/** Cetak: di komputer lewat dialog cetak sistem, di ponsel menjadi PDF yang dapat dicetak dari pembaca PDF. */
export async function cetakLembar(hub: HubView, L: Lembar, folder: string, nama: string) {
	if (Platform.isMobile) { await simpanPdf(hub, L, folder, nama); dsToast(hub.contentEl, "PDF siap. Cetak dari pembaca PDF di perangkat ini.", { kind: "info" }); return; }
	const u = pdfLembar(hub, L).doc.output("bloburl") as unknown as string, f = document.body.createEl("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0"; f.src = String(u); f.onload = () => window.setTimeout(() => { try { f.contentWindow?.focus(); f.contentWindow?.print(); } catch { void simpanPdf(hub, L, folder, nama); } }, 250); window.setTimeout(() => f.remove(), 180000);
}
