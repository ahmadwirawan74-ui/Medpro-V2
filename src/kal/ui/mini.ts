/** Kalender kecil: navigasi, pemilih tanggal, dan widget. */
import { icon } from "../../ui/kit8";
import { hariIni, jatuh, liburOf, tampil, warnaKej } from "../mesin";
import { awalMinggu, blnP, hariKe, HR, tambah, tambahBulan, tglP, type Tgl } from "../waktu";
import { setC, type Ctx } from "./dasar";
export function mini(c: Ctx, h: HTMLElement, o: { d: Tgl; sorot?: [Tgl, Tgl]; pilih?: Set<Tgl>; klik: (d: Tgl) => void; bulan?: (d: Tgl) => void; titik?: boolean }) {
	let b = o.d.slice(0, 7) + "-01"; const w = h.createDiv("mp-kal-mini");
	const gb = () => {
		w.empty(); const k = w.createDiv("k"), nv = (i: string, l: string, n: number) => { const x = k.createEl("button", { attr: { type: "button", "aria-label": l } }); icon(x, i, 15); x.onclick = (e) => { e.stopPropagation(); b = tambahBulan(b, n); gb(); o.bulan?.(b); }; }; k.createSpan({ cls: "t", text: blnP(b) }); nv("chevron-left", "Bulan sebelumnya", -1); nv("chevron-right", "Bulan berikutnya", 1);
		const g = w.createDiv("g"), a = awalMinggu(b, c.k.set.fw), t = hariIni(c.p), K = o.titik === false ? [] : tampil(c.p, a, tambah(a, 41)).filter((x) => x.src !== "auto"); for (let i = 0; i < 7; i++) g.createSpan({ cls: "h", text: HR[(i + c.k.set.fw) % 7].slice(0, 1) });
		const n = tambah(a, 35).slice(0, 7) === b.slice(0, 7) ? 42 : tambah(a, 28).slice(0, 7) === b.slice(0, 7) ? 35 : 28;
		for (let i = 0; i < n; i++) { const d = tambah(a, i), lb = liburOf(c.p, d), x = g.createEl("button", { cls: ["d", d.slice(0, 7) !== b.slice(0, 7) ? "is-luar" : "", d === t ? "is-kini" : "", lb || hariKe(d) === 0 ? "is-lb" : "", o.sorot && d >= o.sorot[0] && d <= o.sorot[1] ? "is-sorot" : "", o.pilih?.has(d) || (!o.pilih && !o.sorot && d === o.d) ? "is-on" : ""].filter(Boolean).join(" "), attr: { type: "button", "aria-label": tglP(d, { th: true }) + (lb ? `, ${lb.name}` : ""), ...(lb ? { title: lb.name } : {}) } }); x.createSpan({ text: String(+d.slice(8, 10)) }); const T = K.filter((q) => jatuh(q, d)); if (T.length) { const s = x.createSpan("t"); for (const q of [...new Set(T.map((v) => warnaKej(c.p, v)))].slice(0, 3)) setC(s.createSpan(), q); } x.onclick = (e) => { e.stopPropagation(); o.klik(d); if (o.pilih) x.toggleClass("is-on", o.pilih.has(d)); }; }
	}; gb(); return { ke: (d: Tgl) => { b = d.slice(0, 7) + "-01"; gb(); } };
}
