/** Alat Pemeriksaan — statistik dasar. Semua fungsi murni; masukan kosong menghasilkan NaN, bukan angka tebakan. */
export type P2 = [number, number];
export const jml = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const rerata = (a: number[]) => (a.length ? jml(a) / a.length : NaN);
/** Simpangan baku sampel (n − 1). */
export const sd = (a: number[]) => { if (a.length < 2) return NaN; const m = rerata(a); return Math.sqrt(jml(a.map((x) => (x - m) ** 2)) / (a.length - 1)); };
/** Koefisien variasi dalam persen. */
export const kv = (a: number[]) => { const m = rerata(a), s = sd(a); return m ? (s / Math.abs(m)) * 100 : NaN; };
export const persentil = (a: number[], q: number) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.min(s.length - 1, l + 1)] - s[l]) * (i - l); };
export const median = (a: number[]) => persentil(a, .5);
export const rms = (a: number[]) => (a.length ? Math.sqrt(jml(a.map((x) => x * x)) / a.length) : NaN);
export const selang = (t: number[]) => t.slice(1).map((x, i) => x - t[i]);
/** Kemiringan garis kuadrat terkecil y terhadap x. */
export const lereng = (x: number[], y: number[]) => { const n = Math.min(x.length, y.length); if (n < 2) return NaN; const mx = rerata(x.slice(0, n)), my = rerata(y.slice(0, n)); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; } return b ? a / b : NaN; };
export const jepit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Pembangkit acak berbenih (mulberry32): benih disimpan bersama hasil supaya susunan soal bisa diulang persis. */
export function acak(benih: number): () => number { let a = benih >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const benihBaru = () => (Math.floor(Math.random() * 0xffffffff) || 1) >>> 0;
export function kocok<T>(a: T[], r: () => number): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export const bulat = (x: number, d = 1) => { const k = 10 ** d; return Math.round(x * k) / k; };
