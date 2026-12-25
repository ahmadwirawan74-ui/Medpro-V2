/** Warna aksen kartu. `--c` untuk bentuk dan garis, `--cp` untuk isi di balik tulisan putih: aksen yang sama, digelapkan secukupnya sampai kontrasnya 4,6 banding 1. */
const SIMPAN = new Map<string, string>();
const terang = (r: number, g: number, b: number) => { const f = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
export function padat(c: string): string {
	const s = SIMPAN.get(c); if (s) return s; const m = /^#([0-9a-f]{6})$/i.exec(c.trim()); let h = `color-mix(in srgb, ${c} 78%, #000)`;
	if (m) { const n = parseInt(m[1], 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255]; for (let k = 1; k > .3; k -= .02) { const q = [r, g, b].map((v) => Math.round(v * k)); if (1.05 / (terang(q[0], q[1], q[2]) + .05) >= 4.6) { h = "#" + q.map((v) => v.toString(16).padStart(2, "0")).join(""); break; } } }
	SIMPAN.set(c, h); return h;
}
export const pasangWarna = (e: HTMLElement, c: string) => { e.style.setProperty("--c", c); e.style.setProperty("--cp", padat(c)); };
