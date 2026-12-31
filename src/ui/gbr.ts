/** Ikon SVG berwarna MedPro untuk judul bagian, aksi cepat, dan pintasan. Nama yang tidak punya gambar berwarna memakai ikon garis. */
import { ikon } from "./art2";
import { icon } from "./kit8";
import { ikon12 } from "./ikon12";
export function gbr(h: HTMLElement, n: string, u = 24, cls = ""): HTMLElement { const k = `mp-gbr${cls ? " " + cls : ""}`, e = ikon(n, k) ?? ikon12(n, k) ?? icon(h, n, Math.round(u * .82)); if (e.hasClass("mp-gbr")) { e.style.width = e.style.height = `${u}px`; h.appendChild(e); } else if (cls) e.addClass(...cls.split(" ")); return e; }
