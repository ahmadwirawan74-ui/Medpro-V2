/** MedPro 9 — kisi kalender bulan bersama (29, 30, 38). */
import { ib } from "./dasar";
export interface Acara { t: string; c?: string; kosong?: boolean }
export const isoTgl = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const ymKini = () => isoTgl(new Date()).slice(0, 7);
export const namaBulan = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
export const geserBulan = (ym: string, n: number) => { const d = new Date(`${ym}-01T00:00:00`); d.setMonth(d.getMonth() + n); return isoTgl(d).slice(0, 7); };
export function kalBulan(h: HTMLElement, ym: string, ambil: (iso: string) => Acara[], o: { pilih: string; hari: (iso: string) => void; bulan: (ym: string) => void }) {
	const w = h.createDiv("mp-9-kal"), a = w.createDiv("h"); ib(a, "chevron-left", "Bulan sebelumnya", () => o.bulan(geserBulan(ym, -1))); a.createEl("b", { text: namaBulan(ym) }); ib(a, "chevron-right", "Bulan berikutnya", () => o.bulan(geserBulan(ym, 1)));
	const g = w.createDiv("g"); for (const d of ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]) g.createSpan({ cls: "d", text: d }); const d0 = new Date(`${ym}-01T00:00:00`), lead = (d0.getDay() + 6) % 7, n = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), kini = isoTgl(new Date()); for (let i = 0; i < lead; i++) g.createSpan("x");
	for (let i = 1; i <= n; i++) { const iso = `${ym}-${String(i).padStart(2, "0")}`, L = ambil(iso), b = g.createEl("button", { cls: `t${iso === kini ? " is-kini" : ""}${iso === o.pilih ? " is-on" : ""}${L.length ? " is-isi" : ""}`, attr: { type: "button", "aria-pressed": String(iso === o.pilih), "aria-label": `${i} ${namaBulan(ym)}${L.length ? `, ${L.length} kegiatan` : ""}` } }); b.createSpan({ cls: "n", text: String(i) }); const p = b.createSpan("p"); for (const x of L.slice(0, 3)) { const s = p.createSpan({ cls: x.kosong ? "is-kosong" : "", text: x.t }); if (x.c) s.style.setProperty("--c", x.c); } if (L.length > 3) p.createSpan({ cls: "l", text: `+${L.length - 3}` }); b.onclick = () => o.hari(iso); }
	return w;
}
