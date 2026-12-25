/** Alat Pemeriksaan — optotipe, sudut pandang, kontras, tangga adaptif, kisi lapang pandang, dan kecepatan baca. */
import { jepit, kocok, median, rerata, type P2 } from "./stat";
const R = Math.PI / 180;
/** Panjang (mm) yang menempati `der` derajat bila dilihat tegak lurus pada jarak `mm`. */
export const mmSudut = (der: number, mm: number) => 2 * mm * Math.tan((der / 2) * R);
/** Letak (mm dari titik fiksasi) untuk eksentrisitas `der` pada layar datar. */
export const mmEksen = (der: number, mm: number) => mm * Math.tan(der * R);
export const derEksen = (mmLayar: number, mm: number) => Math.atan(mmLayar / mm) / R;
/** Tinggi optotipe (mm) untuk logMAR pada jarak d meter: 5 menit busur pada logMAR 0. */
export const optoMmLog = (lm: number, d: number) => d * 1000 * Math.tan((5 / 60) * R) * 10 ** lm;
/** Penyebut Snellen meter 6/x dari logMAR. */
export const snellen6 = (lm: number) => 6 * 10 ** lm;
export const LOGMAR = [1, .9, .8, .7, .6, .5, .4, .3, .2, .1, 0, -.1];
/** Visus dari jumlah benar per tingkat: tingkat terkecil yang lulus ambang; `huruf` memakai kredit per huruf (0,1 ÷ n). */
export function visus(T: { lm: number; ok: number; n: number }[], lulus = .6): { baris: number | null; huruf: number | null } {
	const L = T.filter((x) => x.n > 0).sort((a, b) => b.lm - a.lm); let baris: number | null = null; for (const x of L) { if (x.ok / x.n + 1e-9 >= lulus) baris = x.lm; else break; } if (!L.length || baris === null) return { baris: null, huruf: null };
	const awal = L[0]; let h = awal.lm + .1; for (const x of L) h -= (.1 * x.ok) / x.n; return { baris, huruf: Math.round(h * 100) / 100 };
}
// ---------------------------------------------------------------- kontras
/** Luminans relatif sRGB (0–1) dari nilai 0–255. Berlaku hanya bila layar memang mengikuti kurva sRGB. */
export const lumSrgb = (v: number) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
export const srgbLum = (l: number) => { const x = jepit(l, 0, 1); return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055); };
/** Kontras Weber huruf gelap di atas latar terang: (latar − huruf) ÷ latar. */
export const weber = (hrf: number, ltr: number) => (ltr > 0 ? (ltr - hrf) / ltr : NaN);
/** Kontras Michelson untuk kisi. */
export const michelson = (a: number, b: number) => (a + b > 0 ? Math.abs(a - b) / (a + b) : NaN);
/** Kontras dari sensitivitas log: 10^(−log CS). */
export const kontrasDari = (logCS: number) => 10 ** -logCS;
/** Kontras nyata yang tercapai setelah pembulatan ke 8 bit; di bawah satu tingkat abu-abu layar tidak bisa menampilkannya. */
export function kontras8(c: number, latar = 255): { v: number; nyata: number; bisa: boolean } { const L = lumSrgb(latar), v = Math.round(srgbLum(L * (1 - c))); return { v, nyata: weber(lumSrgb(v), L), bisa: v < latar }; }
/** Tangga 1-naik-2-turun (Levitt 1971): menuju tingkat 70,7% benar. Ambang = rerata titik balik setelah dua yang pertama. */
export class Tangga {
	x: number; langkah: number; L: { x: number; ok: boolean }[] = []; balik: number[] = []; private ok2 = 0; private arah = 0;
	constructor(awal: number, private o: { langkah: number; min: number; langkahMin: number; maks: number; nBalik?: number; nMaks?: number }) { this.x = awal; this.langkah = o.langkah; }
	/** Semakin besar x semakin sulit. */
	jawab(ok: boolean) { this.L.push({ x: this.x, ok }); let g = 0; if (ok) { if (++this.ok2 >= 2) { this.ok2 = 0; g = 1; } } else { this.ok2 = 0; g = -1; } if (!g) return; if (this.arah && g !== this.arah) { this.balik.push(this.x); this.langkah = Math.max(this.o.langkahMin, this.langkah / 2); } this.arah = g; this.x = jepit(Math.round((this.x + g * this.langkah) * 1e4) / 1e4, this.o.min, this.o.maks); }
	selesai() { return this.balik.length >= (this.o.nBalik ?? 6) || this.L.length >= (this.o.nMaks ?? 40); }
	ambang() { const b = this.balik.length > 3 ? this.balik.slice(2) : this.balik; return b.length >= 2 ? rerata(b) : NaN; }
	mentok() { const a = this.L.slice(-4); return a.length === 4 && a.every((q) => q.x === this.o.maks && q.ok); }
}
// ---------------------------------------------------------------- lapang pandang
export interface Ttk { x: number; y: number; id: string }
/** Kisi berjarak `sp` derajat, digeser setengah jarak dari sumbu, hanya titik yang benar-benar muat di layar. */
export function kisi(sp: number, maks: number, lebarMm: number, tinggiMm: number, jarakMm: number, tepiMm: number): Ttk[] {
	const O: Ttk[] = [], n = Math.floor(maks / sp) + 1; for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const x = (i + .5) * sp, y = (j + .5) * sp; if (Math.hypot(x, y) > maks + 1e-6) continue; if (Math.abs(mmEksen(x, jarakMm)) + tepiMm > lebarMm / 2 || Math.abs(mmEksen(y, jarakMm)) + tepiMm > tinggiMm / 2) continue; O.push({ x, y, id: `${x}|${y}` }); } return O;
}
/** Letak kira-kira bintik buta: 15° temporal, 1,5° di bawah mendatar. */
export const bintikButa = (mata: "od" | "os"): P2 => [mata === "od" ? 15 : -15, 1.5];
export interface Uji { id: string; t: "titik" | "kosong" | "buta"; x: number; y: number }
/** Urutan acak: tiap titik sekali, disisipi kira-kira satu uji kosong per 10 titik dan satu uji bintik buta per 12 titik. */
export function urutLapang(T: Ttk[], buta: P2 | null, r: () => number): Uji[] { const U: Uji[] = T.map((q) => ({ id: q.id, t: "titik", x: q.x, y: q.y })); for (let i = 0; i < Math.max(2, Math.round(T.length / 10)); i++) U.push({ id: `k${i}`, t: "kosong", x: 0, y: 0 }); if (buta) for (let i = 0; i < Math.max(2, Math.round(T.length / 12)); i++) U.push({ id: `b${i}`, t: "buta", x: buta[0], y: buta[1] }); return kocok(U, r); }
// ---------------------------------------------------------------- baca
export const kata = (s: string) => s.trim().split(/\s+/).filter(Boolean);
export const wpm = (benar: number, ms: number) => (ms > 0 && benar >= 0 ? benar / (ms / 60000) : NaN);
/** Kecepatan tertinggi = rerata dua terbaik; ukuran kritis = ukuran terkecil dengan kecepatan ≥ 80% kecepatan tertinggi, berurutan dari yang besar. */
export function ringkasBaca(L: { lm: number; wpm: number }[]): { maks: number; kritis: number | null; med: number } { const v = L.filter((x) => isFinite(x.wpm)); if (!v.length) return { maks: NaN, kritis: null, med: NaN }; const s = v.map((x) => x.wpm).sort((a, b) => b - a), maks = rerata(s.slice(0, Math.min(2, s.length))); let k: number | null = null; for (const x of [...v].sort((a, b) => b.lm - a.lm)) { if (x.wpm >= .8 * maks) k = x.lm; else if (k !== null) break; } return { maks, kritis: k, med: median(s) }; }
