/** Radiologi — pembanding: tirai bila dua seri benar-benar seruang, selain itu dua panel berlabel (R06). */
import { ib, icon, seg, type HubView } from "../rl/dasar";
import { Penampil } from "./penampil";
import type { Studi } from "./studi";
export interface SisiB { st: Studi; t: string; s?: string; i?: number; seri?: number; acuan?: boolean }
/** Dua panel berdampingan (PC) atau bergantian (HP). Pasien atau studi berbeda selalu diberi label. */
export function duaPanel(h: HubView, el: HTMLElement, a: SisiB, b: SisiB, o: { tinggi?: string; acuan?: boolean } = {}) {
	const w = el.createDiv("mp-rdl-b"); let ac = o.acuan ?? false, V: Penampil[] = []; if (o.tinggi) w.style.setProperty("--tb", o.tinggi); const at = w.createDiv("bt"), gd = w.createDiv("gd"), kini = { v: "a" as "a" | "b" }; const hp = seg(at, [["a", a.t], ["b", b.t]], "a", (v) => { kini.v = v as "a"; gd.dataset.k = v; }, "Citra yang ditampilkan", "hp"); void hp; const bt = ib(at, "eye", "Tampilkan acuan pada kedua citra", () => { ac = !ac; bt.classList.toggle("is-on", ac); V.forEach((v, i) => v.setAcuan(ac ? [a, b][i].st.acuan : undefined, true)); }, { text: "Acuan" }); if (![a, b].some((x) => x.st.acuan.length)) bt.remove(); gd.dataset.k = "a";
	const samaI = a.st.seri[0].ruang && a.st.seri[0].ruang === b.st.seri[0].ruang; V = [a, b].map((x, n) => { const d = gd.createDiv("s"); d.dataset.n = n ? "b" : "a"; const v = new Penampil(h, d, { st: x.st, mini: true, judul: x.t, pd: { s: x.seri ?? 0, ...(x.i !== undefined ? { i: x.i } : {}) }, acuan: ac ? x.st.acuan : undefined, kunci: true, irisUbah: (i) => { if (samaI) V[1 - n]?.irisan(i, true); } }); if (x.s) d.createEl("p", { text: x.s }); return v; });
	return { V, acuan: (on: boolean) => { if (on !== ac) bt.click(); } };
}
/** Tirai geser untuk dua waktu atau dua sekuens dalam ruang yang sama. */
export function tirai(h: HubView, el: HTMLElement, st: Studi, a: number, b: number, o: { i?: number; acuan?: boolean } = {}) { const w = el.createDiv("mp-rdl-b is-tirai"), d = w.createDiv("s"), k = d.createDiv("lb"); k.createSpan({ text: st.seri[a].t }); k.createSpan({ text: st.seri[b].t }); const V = new Penampil(h, d, { st, pd: { s: a, ...(o.i !== undefined ? { i: o.i } : {}) }, tirai: b, acuan: o.acuan ? st.acuan : undefined, kunci: true }); V.pasangTirai(); icon(k, "move-horizontal", 14); return V; }
