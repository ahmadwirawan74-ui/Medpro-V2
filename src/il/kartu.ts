/** Alat Medis — sisi depan kartu 3D (F16): model bisa diputar sebelum jawaban dibuka. Jadwalnya milik Studio Flashcard. */
import type { HubView } from "../rl/dasar";
import type { KartuRL } from "../rl/inti";
import { gbrAlat } from "./gambar";
import { alat } from "./katalog";
export function gambarKartu(_h: HubView, c: HTMLCanvasElement, k: KartuRL, buka: boolean) {
	const x = alat(k.o), p = (k.ps ?? {}) as { az?: number; el?: number }; if (!x?.tiga) { const g = c.parentElement; c.remove(); if (g) gbrAlat(g, k.o, "besar"); return; }
	void import("./panggung").then((m) => { if (!c.isConnected) return; const S = { az: (p.az ?? 24), el: Math.max(6, p.el ?? 22) }; let raf = 0; const lukis = () => { raf = 0; if (!c.isConnected) return; if (!m.lukisAlat(c, k.o, { az: S.az, el: S.el, w: 360, h: 270 })) { const g = c.parentElement; c.remove(); if (g) gbrAlat(g, k.o, "besar"); } }; lukis(); c.addClass("is-ada", "is-putar"); c.setAttr("aria-label", buka ? x.n : "Alat pada kartu, geser untuk memutar"); let q: [number, number] | null = null; c.onpointerdown = (e) => { q = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); e.stopPropagation(); }; c.onpointermove = (e) => { if (!q) return; S.az -= (e.clientX - q[0]) * .6; S.el = Math.max(-80, Math.min(85, S.el + (e.clientY - q[1]) * .5)); q = [e.clientX, e.clientY]; if (!raf) raf = requestAnimationFrame(lukis); }; c.onpointerup = c.onpointercancel = () => { q = null; }; c.onclick = (e) => e.stopPropagation(); });
}
