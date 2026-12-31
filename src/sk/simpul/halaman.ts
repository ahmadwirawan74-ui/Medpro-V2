/** Surgical Skills Lab — tab Simpul: enam simpul dengan gambar hasil mesin, penjelasan, dan pintu ke ruang simpul. */
import { btn, dsDrawer, ib, tag, type HubView } from "../../rl/dasar";
import { gSk, simpanLatihan, simpanSk } from "../data";
import { pasangGambar } from "../gambar";
import { MATERIAL } from "../inti/material";
import { RUJ, teksRuj } from "../inti/rujukan";
import { jadiKartu, kartuSimpul } from "../ekspor";
import { cekLencana } from "../lencana";
import type { LatihL } from "../mode";
import type { ModeS } from "./nilai";
import { SIMPUL, simpulD, type SimpulD } from "./gerak";
import { RuangSimpul } from "./ruang";

/** Buka ruang simpul. Latihan jenjang lulus dari hasil latihan bebas, bukan dari menonton contoh. */
export function bukaSimpul(h: HubView, id: string, latih?: LatihL, mode: ModeS = "demo", kembali?: () => void) {
	const g = gSk(h); return new RuangSimpul(h, { id, mode, atur: g.atur, keluar: () => { if (kembali) kembali(); else h.renderPage(); }, usai: (x) => {
		const q = (g.simpul[x.id] ??= { n: 0, b: 0 }), S = simpulD(x.id); q.n++; if (x.mode === "bebas") { q.b = Math.max(q.b, x.n.total); const r = (g.simpul.__runtun ??= { n: 0, b: 0 }); if (x.id !== "nenek") { r.n = x.n.benar && x.id === "persegi" ? r.n + 1 : x.id === "persegi" ? 0 : r.n; r.b = Math.max(r.b, r.n); } if (latih && x.id === latih.o.s && x.n.total >= latih.lulus) g.L[latih.id] = Math.max(g.L[latih.id] ?? 0, x.n.total); }
		const lm = [...x.n.butir].sort((a, b) => a.n * a.b - b.n * b.b).find((b) => b.n < .85), c = simpanLatihan(h, { tek: `s:${x.id}`, m: "simpul", sub: `simpul-${x.mode}`, t: x.t, n: x.n.total, waktu: x.waktu, judul: S.t, lulus: 70, lemah: lm ? { t: lm.t, ukur: lm.ukur, saran: lm.saran } : null, u: x.c.urung, j: x.lilitan.length }); simpanSk(h); return { ...c, lencana: cekLencana(h) };
	} });
}
function jelas(h: HubView, S: SimpulD) { dsDrawer(h.contentEl, S.t, (b, tutup) => { b.addClass("mp-sk-at"); const im = b.createDiv("gd"); pasangGambar(im, `s-${S.id}`, `${S.t} pada papan latihan`); b.createEl("p", { cls: "cr", text: S.d }); const bl = (t: string, L: string[], num = false) => { const d = b.createDiv("b"); d.createEl("h4", { text: t }); const u = d.createEl(num ? "ol" : "ul"); for (const x of L) u.createEl("li", { text: x }); }; bl("Langkah", S.langkah, true); bl("Dipakai untuk", [S.kapan]); bl("Kesalahan yang sering terjadi", S.salah); const r = b.createDiv("b rj"); r.createEl("h4", { text: "Rujukan" }); for (const k of S.ruj) { const q = RUJ[k.split(":")[0]], p = r.createEl("p", { text: teksRuj(k) }); if (q?.u) p.createEl("a", { text: " Buka sumber", attr: { href: q.u, target: "_blank", rel: "noopener" } }); } const f = b.createDiv("fk"); btn(f, "Lihat contoh 3D", "play", () => { tutup(); bukaSimpul(h, S.id); }, "primary"); btn(f, "Latihan terpandu", "hand", () => { tutup(); bukaSimpul(h, S.id, undefined, "pandu"); }); btn(f, "Buat kartu hafalan", "layers", () => jadiKartu(h, kartuSimpul(S))); }); }
export function tabSimpul(h: HubView, el: HTMLElement) {
	const g = gSk(h), w = el.createDiv("sgp"); for (const S of SIMPUL) { const q = g.simpul[S.id], c = w.createDiv("c"), im = c.createEl("button", { cls: "im", attr: { type: "button", "aria-label": `Contoh ${S.t} dalam 3D` } }); pasangGambar(im, `s-${S.id}`); im.addEventListener("click", () => bukaSimpul(h, S.id)); const is = c.createDiv("is"), k = is.createDiv("kp"), t = k.createDiv(); t.createEl("b", { text: S.t }); t.createSpan({ text: S.en }); if (q?.b) tag(k, `Terbaik ${q.b}`, { tone: q.b >= 70 ? "green" : "amber" }); else ib(k, "info", `Penjelasan ${S.t}`, () => jelas(h, S)); is.createEl("p", { text: S.d }); const f = is.createDiv("fk"); btn(f, "Contoh", "", () => bukaSimpul(h, S.id)); btn(f, "Terpandu", "", () => bukaSimpul(h, S.id, undefined, "pandu")); btn(f, "Bebas", "", () => bukaSimpul(h, S.id, undefined, "bebas"), "primary"); if (q?.b) { const l = is.createEl("button", { cls: "ln", text: "Penjelasan dan rujukan", attr: { type: "button" } }); l.addEventListener("click", () => jelas(h, S)); } }
	const s = el.createDiv("gm"); s.createEl("h3", { text: "Benang menentukan jumlah lilitan" }); const tb = s.createDiv("tbl"), r0 = tb.createDiv("r is-j"); for (const x of ["Benang", "Susunan", "Sifat simpulnya"]) r0.createSpan({ text: x }); for (const M of MATERIAL.filter((x) => x.id !== "baja").sort((a, b) => a.sim.cengkeram - b.sim.cengkeram)) { const r = tb.createDiv("r"), n = r.createSpan(); const i = n.createEl("i"); i.style.setProperty("--w", M.warna); n.appendText(M.t); r.createSpan({ text: M.susun === "mono" ? "Satu helai" : "Dianyam" }); r.createSpan({ text: M.simpul }); } s.createEl("p", { cls: "ket", text: `Urut dari yang simpulnya paling mudah longgar di simulator. ${teksRuj("KEN")} ${teksRuj("CWW:226")}` });
}
