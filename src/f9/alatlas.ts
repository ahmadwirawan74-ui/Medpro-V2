/**
 * MedPro 9 — tab Atlas instrumen di Studio prosedur. Sejak 12.0 isinya memakai katalog Alat Medis yang sama: satu alat, satu id, satu keterangan.
 * Bintang lama dipindahkan oleh rl/migrasi.ts; riwayat tebak alat tetap ada di catatan belajar.
 */
import { KATALOG, PASANG, cariAlat, namaAlat, type AlatM } from "../il/katalog";
import { gbrAlat } from "../il/gambar";
import { bukaAlatId, latihAlat } from "../il/pintu";
import { favRL } from "../rl/inti";
import { migrasiRL } from "../rl/migrasi";
import { pasangBalik } from "../rl/buka";
import { kecil } from "../rl/dasar";
import { btn, chip, empty, search, type HubView } from "./dasar";
export const pasangSvg = (h: HTMLElement, s: string) => { h.innerHTML = s; return h.firstElementChild as SVGSVGElement; };
const U = { k: "minor" as "" | "fav" | "minor" | "obgin" | "umum" | "igd", q: "" };
export function tabAlat(hub: HubView, el: HTMLElement) {
	migrasiRL(hub); const bl = "Kembali ke Skills Lab", pergi = (f: () => void) => { hub.pushHist(); f(); pasangBalik(hub, bl, "mbedahlab", () => hub.back()); }; search(el, "Cari nama atau fungsi, mis. pemegang jarum", U.q, (q) => { U.q = q; isi(); });
	const c = el.createDiv("mp-9-chips is-gulir"), L = (k: typeof U.k): AlatM[] => (k === "fav" ? KATALOG.filter((x) => favRL(hub, `alat:${x.id}`)) : k ? KATALOG.filter((x) => x.kel === k) : KATALOG); for (const [k, t] of [["minor", "Bedah minor"], ["igd", "Jalan napas dan IGD"], ["umum", "Tindakan umum"], ["obgin", "Obstetri"], ["", "Semua alat"], ["fav", "Favorit"]] as const) chip(c, `${t} ${L(k).length}`, U.k === k, () => { U.k = k; hub.renderPage(); }, k === "fav" ? { ikon: "star" } : undefined);
	const w = el.createDiv("mp-rl-rd"), b = w.createDiv("b"), g = b.createDiv("al"); const isi = () => { g.empty(); const M = U.q ? cariAlat(U.q, L(U.k).length ? L(U.k) : KATALOG) : L(U.k); if (!M.length) { empty(g, "search-x", "Tidak ada alat yang cocok", "Ganti kata atau kelompoknya."); return; } for (const x of M) { const t = g.createEl("button", { attr: { type: "button" } }); gbrAlat(t, x.id, "kc"); t.createSpan({ text: x.n }); t.onclick = () => pergi(() => bukaAlatId(hub, x.id)); } }; isi();
	const r = b.createDiv("r"), P = PASANG.filter((p) => L(U.k).some((x) => x.id === p.a) && L(U.k).some((x) => x.id === p.b)).slice(0, 4); r.createSpan({ cls: "t", text: "Model 3D, latihan, dan simulatornya ada di Alat Medis." }); if (P.length) btn(r, "Latih kelompok ini", "play", () => pergi(() => latihAlat(hub, L(U.k).filter((x) => x.tiga).sort(() => Math.random() - .5).slice(0, 6).map((x) => x.id), "Instrumen", { p: "mbedahlab", t: bl })), "primary", { sm: true });
	if (P.length) { const d = b.createDiv("mp-9-chips"); for (const p of P) chip(d, `${namaAlat(p.a)} atau ${kecil(namaAlat(p.b))}?`, false, () => pergi(() => bukaAlatId(hub, p.a, { cmp: [p.b] }))); }
}
