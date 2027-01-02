/** Tulisan sumber untuk isi yang berasal dari buku. */
import { icon } from "../ui/kit8";
import { saatLepas } from "../ui/lepas";
import B from "./data/buku.json"; import ADA from "./data/ada.json";
import type { Isian, JObj, Letak } from "./tipe";
const BK = B as unknown as Record<string, [judul: string, ed: string, th: number, pendek: string]>; export const punyaDalaman = (id: string) => (ADA as string[]).includes(id);
/** "Harrison's Guide to Inpatient Medicine (2027), hlm. 146" */
export const teksSumber = ([b, h]: Letak) => { const k = BK[b]; return `${k ? `${k[0]}${k[2] ? ` (${k[2]})` : ""}` : b}, hlm. ${h}`; };
const ruas = (L: number[]) => { const R: [number, number][] = []; for (const h of [...new Set(L)].sort((a, b) => a - b)) { const z = R[R.length - 1]; if (z && h <= z[1] + 1) z[1] = h; else R.push([h, h]); } return R.map(([a, z]) => (a === z ? String(a) : `${a}–${z}`)).join(", "); };
const cocok = (o: "dz" | "obat" | "pf", j: JObj) => (o === "dz" ? j === "dz" || j === "dalam" || j === "plus" : o === "pf" ? j === "pf" || j === "pfm" || j === "pfd" : j === o);
/** Daftar buku yang dipakai pada satu materi, satu baris per buku. */
export function sumberBuku(L: readonly Isian[], o: "dz" | "obat" | "pf", id: string): string[] { const M = new Map<string, number[]>(); for (const [j, oid, , , s] of L) if (oid === id && cocok(o, j)) for (const [b, h] of s) M.set(b, [...(M.get(b) ?? []), h]); return [...M].map(([b, h]) => { const k = BK[b]; return `${k?.[0] ?? b}${k?.[1] ? `, edisi ${k[1]}` : ""}${k?.[2] ? ` (${k[2]})` : ""}, hlm. ${ruas(h)}`; }); }
const norm = (s: string) => s.replace(/[\s\u00a0]+/g, " ").replace(/\s*↗\s*/g, " ").trim().toLowerCase(), kata = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(kata) : v && typeof v === "object" ? Object.values(v).flatMap(kata) : []);
/** Tuliskan sumbernya di ujung setiap baris yang berasal dari buku, termasuk baris yang baru digambar saat bagian lain dibuka. */
export function tandaiSumber(root: HTMLElement, L: readonly Isian[], o: "dz" | "obat" | "pf", id: string) {
	const T = L.filter(([j, oid]) => oid === id && cocok(o, j)).flatMap(([, , , u, s]) => kata(u.v).map(norm).filter((n) => n.length > 14).map((n) => ({ n, s }))); if (!T.length) return; const SEL = "li, p, td, dd, .mp-md-p, .mp-md-rchip, .mp-ml-pearl"; let jam = 0;
	const pasang = () => { jam = 0; if (!root.isConnected) return; for (const x of root.querySelectorAll<HTMLElement>(SEL)) { if (x.dataset.bk || x.closest(".mp-dlm")) continue; const t = norm(x.textContent ?? ""); if (t.length < 15) continue; const m = T.find((q) => t.includes(q.n)); if (!m || [...x.querySelectorAll<HTMLElement>(SEL)].some((y) => norm(y.textContent ?? "").includes(m.n))) continue; x.dataset.bk = "1"; if (x.tagName === "TD" && x.nextElementSibling?.tagName === "TD" && T.some((q) => q.s === m.s && norm(x.nextElementSibling?.textContent ?? "").includes(q.n))) continue; const [b, h] = m.s[0]; x.append(" ", createEl("small", { cls: "mp-bk-s", text: `${BK[b]?.[3] ?? b} hlm. ${h}`, attr: { title: m.s.map(teksSumber).join("\n") } })); } };
	const mo = new MutationObserver(() => { if (!jam) jam = window.setTimeout(pasang, 90); }); mo.observe(root, { childList: true, subtree: true }); window.setTimeout(pasang, 60); saatLepas(root, () => { mo.disconnect(); window.clearTimeout(jam); });
}
/** Daftar buku sumber di tab Sumber. */
export function daftarSumber(el: HTMLElement, L: string[]) { if (!L.length) return; const w = el.createDiv("mp-bk-d"); w.createEl("h4", { text: "Buku yang dipakai" }); for (const t of L) { const r = w.createDiv(); icon(r, "book-open", 14); r.createSpan({ text: t }); } }
