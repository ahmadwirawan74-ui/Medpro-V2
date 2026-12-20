/** 7.7 · Pencarian penyakit toleran salah ketik (murni, tanpa DOM; diuji di scripts/test-penyakit.mjs). */

/** Jarak edit Damerau (OSA) dengan batas: mengembalikan max+1 bila melewati batas. */
export function editDist(a: string, b: string, max: number): number {
	if (Math.abs(a.length - b.length) > max) return max + 1; if (a === b) return 0;
	const n = a.length, m = b.length; let p2: number[] = [], p = Array.from({ length: m + 1 }, (_, j) => j);
	for (let i = 1; i <= n; i++) {
		const c = [i]; let lo = i;
		for (let j = 1; j <= m; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1; let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
			c[j] = v; if (v < lo) lo = v;
		}
		if (lo > max) return max + 1; p2 = p; p = c;
	}
	return p[m];
}
/** Batas salah ketik menurut panjang kata kueri. */
export const tol = (w: string) => (w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0);
/** Skor kecocokan kabur: setiap kata kueri (≥3 huruf) harus mirip dengan awal salah satu kata kunci. 0 = tidak cocok. */
export function fuzzyScore(key: string, q: string): number {
	const ws = q.split(" ").filter((w) => w.length >= 3); if (!ws.length) return 0; const K = key.split(" ").filter(Boolean); let s = 0;
	for (const w of ws) {
		const t = tol(w); let best = t + 1;
		for (const k of K) { if (k.includes(w)) { best = 0; break; } for (let L = Math.max(1, w.length - 1); L <= Math.min(k.length, w.length + 1); L++) { const d = editDist(w, k.slice(0, L), t); if (d < best) best = d; if (!best) break; } if (!best) break; }
		if (best > t) return 0; s += t + 1 - best;
	}
	return s;
}
