/** Alat Medis — ukuran asli (F07): hanya dimensi yang mengikuti definisi atau standar tertulis. Sisanya dinyatakan belum diverifikasi. */
import { gRL, simpanRL } from "../rl/inti";
import type { HubView } from "../rl/dasar";
export interface Ukur { /** yang dijamin */ t: string; mm: number; /** sumber definisi */ d: string; /** ciri pada model yang memuat ukuran ini */ b: string; /** jari-jari atau diameter dalam */ dalam?: boolean }
export const UKUR: Record<string, Ukur> = {
	foley: { t: "Diameter luar 16 Fr", mm: 16 / 3, d: "Skala French: 1 Fr = 1/3 mm", b: "pipa" }, ngt: { t: "Diameter luar 16 Fr", mm: 16 / 3, d: "Skala French: 1 Fr = 1/3 mm", b: "pipa" }, selangdada: { t: "Diameter luar 32 Fr", mm: 32 / 3, d: "Skala French: 1 Fr = 1/3 mm", b: "selang" }, ett: { t: "Diameter dalam nomor 7,5", mm: 7.5, d: "Nomor ETT menyatakan diameter dalam dalam milimeter", b: "pipa", dalam: true }, hegar: { t: "Diameter nomor 10", mm: 10, d: "Nomor Hegar menyatakan diameter dalam milimeter", b: "dilatator" }, jarumlp: { t: "Diameter luar 20G", mm: .9, d: "Ukuran nominal jarum 20G menurut ISO 9626", b: "jarum" },
};
/** Kartu identitas dan kartu bank berukuran ID-1 menurut ISO/IEC 7810: 85,60 x 53,98 mm. */
export const KARTU_MM = [85.6, 53.98] as const;
export interface Kalib { /** piksel CSS per milimeter */ p: number; dpr: number; w: number; t: number }
export const kalib = (h: HubView): Kalib | null => { const k = gRL(h).milik.layar as Kalib | undefined; return k && k.p > 1 && Math.abs(k.dpr - (window.devicePixelRatio || 1)) < .01 && Math.abs(k.w - screen.width) < 2 ? k : null; };
export const simpanKalib = (h: HubView, p: number) => { gRL(h).milik.layar = { p, dpr: window.devicePixelRatio || 1, w: screen.width, t: Date.now() } satisfies Kalib; simpanRL(h); };
/** Ketidakpastian: satu piksel pada tiap tepi kartu saat dicocokkan, ditambah pembulatan piksel saat mengukur. */
export const ragu = (p: number, mm: number): number => { const pr = 2 / (KARTU_MM[0] * p); return mm * pr + 1 / p; };
