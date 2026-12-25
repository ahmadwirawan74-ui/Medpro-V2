/** Aturan pergantian preset otomatis. Semuanya terbuka: tiap usulan membawa sebabnya dan waktu mulai pemicunya. */
import type { HubView } from "../../hub-view";
import { dinas, kejadian, hariIni } from "../../kal/mesin";
import { tambah } from "../../kal/waktu";
import { pomo } from "../../pomo";
import { S9 } from "../../rehab/studio/inti";
import type { Toko10 } from "./toko";
export interface Sebab { id: string; sebab: string; /** saat pemicu mulai; dipakai supaya satu pemicu hanya memindahkan sekali */ t: number }
/** Jaga yang sedang berlangsung menurut jadwal, termasuk yang mulai kemarin malam. */
export function jagaKini(h: HubView, t = Date.now()) { const p = h.plugin, d = hariIni(p); return kejadian(p, tambah(d, -1), d).filter((k) => dinas(k) && !k.hari && k.st !== "batal" && k.st !== "lewat" && k.s <= t && k.e > t).sort((a, b) => b.s - a.s)[0]; }
export function sebabGanti(h: HubView, o: Toko10["ganti"], t = Date.now()): Sebab | null {
	const r = pomo(h.plugin).run; if (o.fokus && r && !r.waiting && r.left === undefined && r.phase === "focus") return { id: "belajar", sebab: "sesi fokus berjalan", t: r.started };
	if (o.olah) { const x = S9(h).p.draf as { t0?: number } | null; if (x?.t0 && t - x.t0 < 4 * 36e5) return { id: "kebugaran", sebab: "sesi latihan berjalan", t: x.t0 }; }
	if (o.jaga) { const k = jagaKini(h, t); if (k) return { id: k.cat === "igd" || /\b(igd|ugd)\b|gawat darurat/i.test(`${k.t} ${k.loc ?? ""}`) ? "igd" : "klinis", sebab: "jaga sedang berlangsung", t: k.s }; }
	if (o.waktu) { const d = new Date(t), j = d.getHours(), b = (x: number) => { const y = new Date(d); y.setHours(x, 0, 0, 0); return y.getTime(); }; if (j >= 5 && j < 10) return { id: "utama", sebab: "pagi hari", t: b(5) }; if (j >= 18 && j < 22) return { id: "belajar", sebab: "malam hari", t: b(18) }; if (j >= 22 || j < 5) return { id: "pribadi", sebab: "menjelang istirahat", t: j >= 22 ? b(22) : b(22) - 864e5 }; }
	return null;
}
