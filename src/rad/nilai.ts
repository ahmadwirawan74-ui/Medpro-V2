/** Radiologi — penilaian spasial. Semua koordinat dalam piksel citra; tidak pernah dipanggil sebelum jawaban dikunci. */
import type { Acuan, Seri, Studi } from "./studi";

export interface NilaiTitik { benar: boolean; /** jarak ke area terdekat, piksel citra; 0 = di dalam */ jarak: number; toleransi: number; mengapa: string; iris?: boolean }
const kotakKe = (x: number, y: number, [a, b, w, h]: [number, number, number, number]) => Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - h));
/** Ketukan dinilai terhadap kotak atau mask dengan toleransi 2,5% sisi citra. */
export function nilaiTitik(s: Seri, i: number, x: number, y: number, A: Acuan[]): NilaiTitik {
	const tol = Math.max(s.w, s.h) * .025; let d = Infinity, iris = false; for (const a of A) { if (a.seri && a.seri !== s.id) continue; if (a.kotak) { iris = true; for (const q of a.kotak) d = Math.min(d, kotakKe(x, y, q)); } const m = a.mask?.(i); if (m) { iris = true; d = Math.min(d, jarakMask(m, s.w, s.h, x, y, tol * 6)); } }
	const j = Number.isFinite(d) ? d : Infinity, benar = j <= tol; return { benar, jarak: j, toleransi: tol, iris, mengapa: !iris ? "Irisan ini tidak memuat temuan. Kunci ada pada irisan lain." : j === 0 ? "Tepat di dalam area acuan." : benar ? "Di tepi area acuan, masih dalam toleransi 2,5% lebar citra." : "Di luar area acuan." };
}
export function jarakMask(m: Uint8Array, w: number, h: number, x: number, y: number, maks: number): number { const X = Math.round(x), Y = Math.round(y); if (X >= 0 && Y >= 0 && X < w && Y < h && m[Y * w + X]) return 0; let d = Infinity; const R = Math.ceil(maks); for (let b = Math.max(0, Y - R); b <= Math.min(h - 1, Y + R); b++) for (let a = Math.max(0, X - R); a <= Math.min(w - 1, X + R); a++) if (m[b * w + a]) { const q = (a - x) ** 2 + (b - y) ** 2; if (q < d) d = q; } return Math.sqrt(d); }

// ---------------------------------------------------------------- arsiran
/** Isi poligon (aturan genap-ganjil) ke mask. */
export function isiPoligon(L: number[][], w: number, h: number): Uint8Array { const O = new Uint8Array(w * h); for (const P of L) { const n = P.length / 2; if (n < 3) continue; let y0 = h, y1 = 0; for (let i = 1; i < P.length; i += 2) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); } for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, Math.ceil(y1)); y++) { const X: number[] = [], c = y + .5; for (let i = 0; i < n; i++) { const ax = P[i * 2], ay = P[i * 2 + 1], j = (i + 1) % n, bx = P[j * 2], by = P[j * 2 + 1]; if ((ay <= c && by > c) || (by <= c && ay > c)) X.push(ax + ((c - ay) / (by - ay)) * (bx - ax)); } X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let x = Math.max(0, Math.round(X[q])); x < Math.min(w, Math.round(X[q + 1])); x++) O[y * w + x] = 1; } } return O; }
export interface NilaiBatas { /** tidak dinilai bila acuan atau arsiran kosong */ dinilai: boolean; dice: number; iou: number; lewat: number; lebih: number; mengapa: string; luasMu: number; luasAcuan: number }
/** Tumpang tindih arsiran dengan acuan. Dua mask kosong tidak pernah menjadi nilai sempurna. */
export function nilaiBatas(a: Uint8Array, b: Uint8Array | null): NilaiBatas { let A = 0, B = 0, I = 0; if (a) for (let i = 0; i < a.length; i++) { A += a[i]; if (b && b[i]) { B++; if (a[i]) I++; } } const kosong = !A || !B; return { dinilai: !kosong, dice: kosong ? 0 : (2 * I) / (A + B), iou: kosong ? 0 : I / (A + B - I), lewat: B ? (B - I) / B : 0, lebih: A ? (A - I) / A : 0, luasMu: A, luasAcuan: B, mengapa: !B ? "Irisan ini tidak punya area acuan, jadi arsiran tidak dinilai." : !A ? "Belum ada arsiran untuk dibandingkan." : "Dice = dua kali luas yang sama dibagi jumlah kedua luas. 1 berarti berimpit penuh." }; }
/** Mask acuan yang ukurannya tidak sama dengan serinya ditolak. */
export const selaras = (st: Studi, a: Acuan): boolean => { const s = st.seri.find((x) => !a.seri || x.id === a.seri); if (!s || !a.mask) return true; for (const i of a.pos ?? []) { const m = a.mask(i); if (m) return m.length === s.w * s.h; } return true; };
export interface NilaiIris { tepat: number; salah: number; positif: number; benar: boolean }
/** Semua irisan positif diterima; benar bila sedikitnya satu tepat dan tidak lebih dari sepertiga tanda meleset. */
export function nilaiIris(pilih: number[], pos: number[]): NilaiIris { const S = new Set(pos), t = pilih.filter((i) => S.has(i)).length; return { tepat: t, salah: pilih.length - t, positif: pos.length, benar: t > 0 && (pilih.length - t) * 3 <= pilih.length }; }
export const pusatMask = (m: Uint8Array, w: number): [number, number] => { let x = 0, y = 0, n = 0; for (let i = 0; i < m.length; i++) if (m[i]) { x += i % w; y += Math.floor(i / w); n++; } return n ? [x / n, y / n] : [0, 0]; };
/** Irisan dengan area acuan terbesar. */
export function irisTerbesar(a: Acuan): number { let b = a.pos?.[0] ?? 0, q = -1; for (const i of a.pos ?? []) { const m = a.mask?.(i); if (!m) continue; let c = 0; for (let k = 0; k < m.length; k += 3) c += m[k]; if (c > q) { q = c; b = i; } } return b; }
/** Letak kasar dari titik pada foto toraks standar (kiri gambar = kanan pasien). */
export const letakToraks = (x: number, y: number): string => `${x < 512 ? "kanan" : "kiri"} ${y < 380 ? "atas" : y < 600 ? "tengah" : "bawah"}`;
