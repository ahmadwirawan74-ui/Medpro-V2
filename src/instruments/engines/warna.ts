/**
 * Alat Pemeriksaan — warna: ruang CIELUV, sumbu kebingungan kerucut, dan penilaian susunan warna.
 * Semua bahan dibuat sendiri dari rumus. Nilai hanya bermakna bila layar mengikuti sRGB dan tidak memakai penyaring warna.
 */
import { lumSrgb, srgbLum } from "./mata";
import type { P2 } from "./stat";
export type T3 = [number, number, number];
const M: T3[] = [[.4124564, .3575761, .1804375], [.2126729, .7151522, .072175], [.0193339, .119192, .9503041]];
const IM: T3[] = [[3.2404542, -1.5371385, -.4985314], [-.969266, 1.8760108, .041556], [.0556434, -.2040259, 1.0572252]];
const kali = (m: T3[], v: T3): T3 => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as T3;
export const linRgb = (c: T3): T3 => c.map(lumSrgb) as T3; export const keRgb = (l: T3): T3 => l.map((x) => Math.round(srgbLum(x))) as T3;
export const dalamGamut = (l: T3) => l.every((x) => x >= -1e-6 && x <= 1 + 1e-6);
export const css = (c: T3) => `rgb(${c.join(",")})`;
const Wn: T3 = [.95047, 1, 1.08883], un = (4 * Wn[0]) / (Wn[0] + 15 * Wn[1] + 3 * Wn[2]), vn = (9 * Wn[1]) / (Wn[0] + 15 * Wn[1] + 3 * Wn[2]);
export function luv(c: T3): T3 { const [X, Y, Z] = kali(M, linRgb(c)), L = Y > .008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y, d = X + 15 * Y + 3 * Z; if (!d) return [0, 0, 0]; return [L, 13 * L * ((4 * X) / d - un), 13 * L * ((9 * Y) / d - vn)]; }
export function dariLuv([L, u, v]: T3): T3 { if (L <= 0) return [0, 0, 0]; const Y = L > 8 ? ((L + 16) / 116) ** 3 : L / 903.3, a = u / (13 * L) + un, b = v / (13 * L) + vn, X = (Y * 9 * a) / (4 * b), Z = (Y * (12 - 3 * a - 20 * b)) / (4 * b); return kali(IM, [X, Y, Z]); }
export const beda = (a: T3, b: T3) => { const p = luv(a), q = luv(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
/** Warna dengan terang L, kroma C, dan sudut hue h (derajat) di CIELUV; kroma diperkecil sampai masuk gamut sRGB. */
export function lch(L: number, C: number, h: number): { c: T3; C: number } { let k = C; for (;;) { const l = dariLuv([L, k * Math.cos((h * Math.PI) / 180), k * Math.sin((h * Math.PI) / 180)]); if (dalamGamut(l) || k <= 0) return { c: keRgb(l.map((x) => Math.max(0, Math.min(1, x))) as T3), C: k }; k -= 1; } }
// ---------------------------------------------------------------- sumbu kebingungan
/** Linear sRGB → LMS (matriks Hunt–Pointer–Estévez dinormalkan ke D65, dikalikan matriks sRGB). */
const HPE: T3[] = [[.4002, .7076, -.0808], [-.2263, 1.1653, .0457], [0, 0, .9182]];
const mm = (a: T3[], b: T3[]): T3[] => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]) as T3);
export function inv(m: T3[]): T3[] { const [[a, b, c], [d, e, f], [g, h, i]] = m, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); return [[(e * i - f * h) / D, (c * h - b * i) / D, (b * f - c * e) / D], [(f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D], [(d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D]]; }
const RL = mm(HPE, M), LR = inv(RL);
export const lms = (c: T3): T3 => kali(RL, linRgb(c));
export type Sumbu = "protan" | "deutan" | "tritan";
/** Warna yang berbeda dari `dasar` hanya pada satu jenis kerucut: penyandang dikromasi sumbu itu (menurut model) tidak bisa membedakannya. */
export function geserKerucut(dasar: T3, s: Sumbu, d: number): { c: T3; ok: boolean } { const v = lms(dasar), i = s === "protan" ? 0 : s === "deutan" ? 1 : 2; v[i] *= 1 + d; const l = kali(LR, v); return { c: keRgb(l.map((x) => Math.max(0, Math.min(1, x))) as T3), ok: dalamGamut(l) }; }
/** Geseran terbesar yang masih di dalam gamut layar. */
export function geserMaks(dasar: T3, s: Sumbu, arah: 1 | -1): number { let k = 0; for (let d = .01; d <= 1.5; d += .01) { if (!geserKerucut(dasar, s, arah * d).ok) break; k = d; } return k * arah; }
// ---------------------------------------------------------------- susunan warna
export interface SkorSusun { sudut: number; mayor: number; minor: number; tes: number; S: number; C: number; salah: number }
function momen(P: P2[]): { sudut: number; mayor: number; minor: number } { let a = 0, b = 0, c = 0; for (let i = 1; i < P.length; i++) { const u = P[i][0] - P[i - 1][0], v = P[i][1] - P[i - 1][1]; a += u * u; b += v * v; c += u * v; } const n = P.length - 1; let t = a === b ? Math.PI / 4 : Math.atan2(2 * c, a - b) / 2; const f = (q: number) => a * Math.sin(q) ** 2 + b * Math.cos(q) ** 2 - 2 * c * Math.sin(q) * Math.cos(q); let i0 = f(t), i1 = f(t + Math.PI / 2); if (i0 > i1) { [i0, i1] = [i1, i0]; t += Math.PI / 2; } let der = (t * 180) / Math.PI; while (der > 90) der -= 180; while (der <= -90) der += 180; return { sudut: der, mayor: Math.sqrt(Math.max(0, i1) / n), minor: Math.sqrt(Math.max(0, i0) / n) }; }
/**
 * Metode momen inersia vektor beda warna (Vingrys & King-Smith 1988) diterapkan pada koordinat u*, v* keping buatan sendiri.
 * C = radius mayor dibagi radius mayor susunan sempurna; S = mayor ÷ minor. Batas normal D-15 tidak berlaku untuk keping ini.
 */
export function skorSusun(K: T3[], urut: number[]): SkorSusun { const P = K.map((c) => { const q = luv(c); return [q[1], q[2]] as P2; }), a = momen(urut.map((i) => P[i])), s = momen(P.map((x) => x)); let salah = 0; for (let i = 1; i < urut.length; i++) if (Math.abs(urut[i] - urut[i - 1]) !== 1) salah++; return { ...a, tes: Math.hypot(a.mayor, a.minor), S: a.minor ? a.mayor / a.minor : NaN, C: s.mayor ? a.mayor / s.mayor : NaN, salah }; }
/** Enam belas keping berterang dan berkroma sama, mengelilingi lingkaran hue tetapi tidak menutup penuh (seperti uji susun pada umumnya). */
export const KEPING: T3[] = Array.from({ length: 16 }, (_, i) => lch(66, 34, 250 - i * 20).c);
