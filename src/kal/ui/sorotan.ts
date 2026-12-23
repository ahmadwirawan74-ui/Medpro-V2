/** Pratinjau saat disorot (desktop). Satu elemen dipakai ulang dan dibersihkan saat halaman ditutup. */
import { katOf } from "../data";
import { ikKej, warnaKej, type Kej } from "../mesin";
import { bacaAturan } from "../ulang";
import { aturanEv } from "../../agenda";
import { durT, tglP } from "../waktu";
import { akar, jamK, namaSt, setC, type Ctx } from "./dasar";
import { ik } from "./ikon";
let el: HTMLElement | null = null, t = 0; export const tutupSorot = () => { window.clearTimeout(t); el?.remove(); el = null; };
export function pratinjau(c: Ctx, h: HTMLElement, k: Kej) {
	if (c.hp) return; h.addEventListener("pointerenter", (e) => { if (e.pointerType === "touch") return; window.clearTimeout(t); t = window.setTimeout(() => { if (!h.isConnected || akar(c).querySelector(".mp-kal-menu, .is-tarik")) return; tutupSorot(); const r = akar(c), w = (el = r.createDiv({ cls: "mp-kal-sr", attr: { role: "tooltip" } })); setC(w, warnaKej(c.p, k)); const a = w.createDiv("a"); ik(a, ikKej(c.p, k), 18); a.createSpan({ text: k.t }); w.createDiv({ cls: "b", text: `${tglP(k.d)} · ${jamK(k)}${k.hari || k.src === "tk" ? "" : ` · ${durT((k.e - k.s) / 6e4)}`}` }); const L = [katOf(c.p, k.cat).n, k.loc, k.ev?.rekan?.length ? `Rekan: ${k.ev.rekan.join(", ")}` : "", k.seri && k.ev ? bacaAturan(aturanEv(k.ev)!, k.ev.date) : "", k.st ? namaSt[k.st] : "", k.ev?.chk?.length ? `Checklist ${k.ev.chk.filter((x) => x.d).length}/${k.ev.chk.length}` : ""].filter(Boolean); w.createDiv({ cls: "c", text: L.join(" · ") }); if (k.ev?.note) w.createDiv({ cls: "d", text: k.ev.note.slice(0, 140) }); const R = r.getBoundingClientRect(), b = h.getBoundingClientRect(); let x = b.right - R.left + 8; if (x + w.offsetWidth > R.width - 8) x = b.left - R.left - w.offsetWidth - 8; w.style.left = Math.max(8, x) + "px"; w.style.top = Math.max(8, Math.min(b.top - R.top, R.height - w.offsetHeight - 8)) + "px"; }, 420); });
	for (const e of ["pointerleave", "pointerdown", "wheel"]) h.addEventListener(e, tutupSorot, { passive: true });
}
