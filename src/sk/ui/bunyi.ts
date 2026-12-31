/** Surgical Skills Lab — bunyi dan getar umpan balik. Semua bunyi dibuat aplikasi, pendek, dan bisa dimatikan. */
import { konteks } from "../../il/suara";

export type BunyiId = "jepit" | "lepas" | "tembus" | "gunting" | "kunci" | "salah" | "selesai" | "tarik";
let derau: AudioBuffer | null = null; const AT = { bunyi: true, getar: true };
export const aturUmpan = (o: Partial<typeof AT>) => Object.assign(AT, o);
const D = (c: AudioContext) => { if (derau) return derau; derau = c.createBuffer(1, c.sampleRate * .4, c.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return derau; };
function desis(c: AudioContext, t: number, l: number, f: number, q: number, v: number, f2 = f) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = D(c); b.type = "bandpass"; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + l); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + l); s.connect(b); b.connect(g); g.connect(c.destination); s.start(t); s.stop(t + l + .02); }
function nada(c: AudioContext, t: number, l: number, f: number, v: number, j: OscillatorType = "sine", f2 = f) { const o = c.createOscillator(), g = c.createGain(); o.type = j; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + l); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + l); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + l + .02); }
const R: Record<BunyiId, (c: AudioContext, t: number) => void> = {
	jepit: (c, t) => { for (let i = 0; i < 2; i++) { desis(c, t + i * .035, .018, 3800, 3, .16); nada(c, t + i * .035, .02, 2400, .03, "square"); } }, lepas: (c, t) => { desis(c, t, .022, 2900, 3, .12); nada(c, t, .03, 1500, .025, "triangle", 1100); },
	tembus: (c, t) => { nada(c, t, .06, 190, .16, "sine", 90); desis(c, t, .03, 900, 1.2, .08); }, gunting: (c, t) => { desis(c, t, .07, 5200, 1.6, .16, 2600); nada(c, t + .06, .03, 3100, .05, "square"); }, kunci: (c, t) => { nada(c, t, .05, 420, .07, "triangle", 330); desis(c, t, .04, 1500, 1.5, .06); },
	salah: (c, t) => nada(c, t, .16, 240, .08, "triangle", 170), selesai: (c, t) => { [523, 659, 784].forEach((f, i) => nada(c, t + i * .09, .22, f, .06)); }, tarik: (c, t) => desis(c, t, .12, 1900, .8, .025, 1300),
};
const GETAR: Partial<Record<BunyiId, number | number[]>> = { jepit: 12, tembus: 22, gunting: [10, 30, 10], kunci: 14, salah: [30, 40, 30], selesai: [12, 40, 12, 40, 24] };
export function umpan(id: BunyiId) { if (AT.bunyi) { const c = konteks(); if (c) try { R[id](c, c.currentTime + .005); } catch { /* perangkat tanpa suara */ } } const g = GETAR[id]; if (AT.getar && g) try { navigator.vibrate?.(g); } catch { /* tanpa getar */ } }
