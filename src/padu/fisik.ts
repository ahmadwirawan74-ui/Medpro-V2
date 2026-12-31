/**
 * MedPro 10.1 — pemeriksaan fisik per bagian dengan status yang tegas: normal hanya bila dokter menekannya, ada kelainan, tidak dapat dinilai, atau belum diperiksa.
 * Susunan bagian dan kalimat temuannya memakai daftar pemeriksaan fisik CPPT yang sudah ada (PFS di src/f-pfcppt.ts).
 */
import type { HubView } from "../hub-view";
import { saya } from "../alur/inti";
import { PFS, type PfSys } from "../f-pfcppt";
import { kasus, type Kasus } from "../f9/kasus";
import { btn, seg, status } from "../ui/kit8";
import { ik } from "./ubin";
export type SF = "n" | "a" | "x"; type Fis = Kasus["fis"][string];
const kunci = (s: PfSys, k: string) => `${s.id}.${k}`;
export const fisikDari = (k: Kasus): Kasus["fis"] => (k.fis ??= {});
export function setFisik(h: HubView, k: Kasus, s: PfSys, bag: string, st: SF | "", v?: string) { const F = fisikDari(k), q = kunci(s, bag); if (!st) delete F[q]; else F[q] = { s: st, v: st === "a" ? v?.trim() || undefined : undefined, t: Date.now(), o: saya(h) || undefined }; h.plugin.requestSave(); }
export interface RingkasS { s: PfSys; n: number; /** bagian yang sudah punya status */ isi: number; kelainan: string[]; tdk: string[]; normal: string[]; belum: string[]; t: number }
/** Keadaan satu sistem: apa yang sudah diperiksa, kelainannya, dan yang belum disentuh. */
export function ringkasSistem(k: Kasus, s: PfSys): RingkasS { const F = fisikDari(k), r: RingkasS = { s, n: s.items.length, isi: 0, kelainan: [], tdk: [], normal: [], belum: [], t: 0 }; for (const [q, n, nm] of s.items) { const x = F[kunci(s, q)]; if (!x) { r.belum.push(n); continue; } r.isi++; r.t = Math.max(r.t, x.t); if (x.s === "n") r.normal.push(`${n} ${nm}`); else if (x.s === "x") r.tdk.push(n); else r.kelainan.push(x.v ? `${n} ${x.v}` : `${n} ada kelainan`); } return r; }
export const semuaSistem = (k: Kasus): RingkasS[] => PFS.map((s) => ringkasSistem(k, s));
/** Kalimat O dari yang benar-benar diperiksa. `belum` menambah baris jujur tentang yang belum diperiksa. */
export function fisikTeks(k: Kasus, belum = true): string { const L = semuaSistem(k), P = L.filter((r) => r.isi), O = P.map((r) => `${r.s.t}: ${[...r.kelainan, ...r.normal, ...r.tdk.map((n) => `${n} tidak dapat dinilai`)].join("; ")}${r.belum.length ? `; ${r.belum.join(", ").toLowerCase()} belum diperiksa` : ""}.`); const b = L.filter((r) => !r.isi).map((r) => r.s.t); if (belum && P.length && b.length) O.push(`Belum diperiksa: ${b.join(", ")}.`); return O.join("\n"); }
let BUKA = "";
/** Isian pemeriksaan fisik. Tidak ada tombol "normal semua sistem": tiap sistem dinyatakan sendiri. */
export function isianFisik(h: HubView, w: HTMLElement, ubah: () => void) {
	const k = kasus(h), box = w.createDiv("mp-pd-fs"), gambar = () => {
		box.empty(); for (const r of semuaSistem(k)) {
			const s = r.s, on = BUKA === s.id, c = box.createDiv("sy" + (on ? " is-buka" : "")), b = c.createEl("button", { cls: "h", attr: { type: "button", "aria-expanded": String(on) } }); b.createSpan({ cls: "n", text: s.t }); const st = b.createSpan("s"); if (!r.isi) st.setText("Belum diperiksa"); else if (r.kelainan.length) { st.addClass("is-a"); st.setText(r.kelainan.join("; ")); } else st.setText(r.isi === r.n ? (r.tdk.length === r.n ? "Tidak dapat dinilai" : r.tdk.length ? "Normal, sebagian tidak dapat dinilai" : "Diperiksa, normal") : `${r.isi} dari ${r.n} bagian diperiksa`); ik(b, "chevron-down", "ch"); b.onclick = () => { BUKA = on ? "" : s.id; gambar(); };
			if (!on) continue; const d = c.createDiv("d"); for (const [q, n, nm] of s.items) {
				const x: Fis | undefined = fisikDari(k)[kunci(s, q)], g = d.createDiv("bg"), l = g.createDiv("l"); l.createEl("b", { text: n }); l.createSpan({ text: x?.s === "n" ? nm : `Normal: ${nm}` }); seg(g, [["n", "Normal"], ["a", "Kelainan"], ["x", "Tidak dapat dinilai"]] as const, (x?.s ?? "") as SF, (v) => { setFisik(h, k, s, q, x?.s === v && v !== "a" ? "" : v, x?.v); gambar(); ubah(); }, n);
				if (x?.s === "a") { const e = g.createDiv("ab"); for (const [lb, kt] of s.abn.filter((a) => a[2] === q)) { const p = e.createEl("button", { cls: "mp-pd-cp" + ((x.v ?? "").includes(kt) ? " is-on" : ""), attr: { type: "button" } }); p.createSpan({ text: lb }); p.onclick = () => { const v = x.v ?? "", ada = v.includes(kt); setFisik(h, k, s, q, "a", ada ? v.replace(kt, "").replace(/^[,\s]+|[,\s]+$/g, "").replace(/,\s*,/g, ",") : v ? `${v}, ${kt}` : kt); gambar(); ubah(); }; } const i = e.createEl("input", { type: "text", attr: { placeholder: "Tulis temuannya", "aria-label": `Temuan ${n}` } }); i.value = x.v ?? ""; i.onchange = () => { setFisik(h, k, s, q, "a", i.value); ubah(); }; }
				if (x) { const z = g.createEl("button", { cls: "hp", text: "Hapus status", attr: { type: "button" } }); z.onclick = () => { setFisik(h, k, s, q, ""); gambar(); ubah(); }; }
			}
			const a = d.createDiv("ak"); if (r.belum.length) btn(a, r.isi ? `Nyatakan sisanya normal` : `${s.t} normal semua`, "check", () => { for (const [q] of s.items) if (!fisikDari(k)[kunci(s, q)]) setFisik(h, k, s, q, "n"); gambar(); ubah(); }, "soft", { sm: true, title: "Hanya bagian yang belum diberi status" }); if (r.isi) btn(a, "Kosongkan sistem ini", "eraser", () => { for (const [q] of s.items) setFisik(h, k, s, q, ""); gambar(); ubah(); }, "ghost", { sm: true });
		}
	}; gambar(); status(w, "slate", "Bagian yang tidak diberi status ditulis belum diperiksa, tidak pernah dianggap normal."); return box;
}
