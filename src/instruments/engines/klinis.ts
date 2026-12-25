/** Alat Pemeriksaan — hitungan ketuk (napas, nadi, tetesan), kontraksi, goyangan tubuh, sudut perangkat, dan EKG. */
import { jepit, kv, lereng, median, rerata, rms, sd, selang, type P2 } from "./stat";
/** Laju per menit dari ketukan. `hitung` = jumlah kejadian selama jendela pengamatan; `selang` = 60 ÷ median jarak antarketukan. */
export function laju(T: number[], amat: number) { const s = selang(T), m = median(s), kon = s.length ? s.map((x) => Math.abs(x - m) / m * 100) : []; return { n: T.length, hitung: amat > 0 ? (T.length / amat) * 60000 : NaN, selang: m > 0 ? 60000 / m : NaN, med: m, sd: sd(s), kv: kv(s), kon: kon.length ? Math.max(...kon) : NaN, s }; }
/** Perkiraan sementara dari `k` selang terakhir. */
export const lajuJalan = (T: number[], k = 4) => { const s = selang(T).slice(-k); return s.length >= 2 ? 60000 / median(s) : NaN; };
/** Mutu pengamatan: lama pengamatan dan keteraturan ketukan. Tidak menilai normal atau tidaknya laju. */
export function mutuHitung(amat: number, minimal: number, r: ReturnType<typeof laju>): { m: "baik" | "cukup" | "kurang"; s: string[] } { const s: string[] = []; let k = 0; if (amat + 250 < minimal) { s.push(`Pengamatan ${Math.round(amat / 1000)} detik, protokol ${Math.round(minimal / 1000)} detik`); k = 2; } if (r.n < 4) { s.push("Kurang dari 4 ketukan"); k = 2; } if (isFinite(r.kv) && r.kv > 25) { s.push(`Jarak antarketukan berubah-ubah (variasi ${Math.round(r.kv)}%): irama memang tidak teratur, atau ada ketukan terlewat`); k = Math.max(k, 1); } if (isFinite(r.selang) && isFinite(r.hitung) && Math.abs(r.selang - r.hitung) / r.hitung > .15) { s.push("Hasil hitung penuh dan hasil median selang berbeda lebih dari 15%"); k = Math.max(k, 1); } return { m: k === 2 ? "kurang" : k ? "cukup" : "baik", s: s.length ? s : ["Pengamatan penuh dan ketukan teratur"] }; }
// ---------------------------------------------------------------- infus
/** mL/jam = tetes/menit × 60 ÷ faktor tetes. */
export const mlJam = (tpm: number, ft: number) => (ft > 0 ? (tpm * 60) / ft : NaN);
export const tetesDari = (ml: number, ft: number) => (ml * ft) / 60;
export const selisih = (ukur: number, target: number) => ({ d: ukur - target, p: target ? ((ukur - target) / target) * 100 : NaN });
/**
 * Pendeteksi kandidat tetesan dari deret energi perubahan bingkai di satu kotak.
 * Ambang bergerak = median + k × MAD jendela terakhir; masa tolak mencegah satu tetes dihitung dua kali.
 */
export class PencariTetes { private E: number[] = []; private akhir = -1e9; private naik = false; private puncak = { e: 0, t: 0 }; constructor(private o: { k?: number; tolak?: number; min?: number } = {}) {}
	masuk(t: number, e: number): { t: number; kuat: number } | null { const W = this.E.slice(-90), m = median(W), mad = median(W.map((x) => Math.abs(x - m))) || 1e-6, amb = Math.max(this.o.min ?? 1.2, m + (this.o.k ?? 6) * mad * 1.4826); let h: { t: number; kuat: number } | null = null; if (W.length >= 20) { if (e > amb) { if (!this.naik || e > this.puncak.e) this.puncak = { e, t }; this.naik = true; } else if (this.naik) { this.naik = false; if (this.puncak.t - this.akhir >= (this.o.tolak ?? 180)) { this.akhir = this.puncak.t; h = { t: this.puncak.t, kuat: jepit(this.puncak.e / amb, 1, 9) }; } } } if (!this.naik || W.length < 20) this.E.push(e); if (this.E.length > 240) this.E.splice(0, 120); return h; }
}
// ---------------------------------------------------------------- kontraksi
export interface His { a: number; z?: number; kuat?: string }
export function skorHis(L0: His[], kini: number) { const L = L0.filter((x) => x.z && x.z > x.a).sort((p, q) => p.a - q.a), dur = L.map((x) => (x.z as number) - x.a), aw = selang(L.map((x) => x.a)), jd = L.slice(1).map((x, i) => x.a - (L[i].z as number)), w0 = kini - 6e5, dlm = L0.filter((x) => x.a > w0 && x.a <= kini).length, mulai = L0.length ? Math.min(...L0.map((x) => x.a)) : kini; return { n: L.length, dur: rerata(dur), durMaks: dur.length ? Math.max(...dur) : NaN, selang: rerata(aw), jeda: rerata(jd), per10: dlm, penuh: kini - mulai >= 6e5, durL: dur, awL: aw, jdL: jd }; }
/** Kesalahan pencatatan: tumpang tindih, durasi nol, atau durasi yang tidak masuk akal sebagai satu kontraksi. */
export function periksaHis(L: His[]): string[] { const o: string[] = [], s = [...L].sort((a, b) => a.a - b.a); s.forEach((x, i) => { if (x.z !== undefined && x.z <= x.a) o.push(`Kontraksi ${i + 1}: waktu selesai tidak setelah waktu mulai`); if (x.z && x.z - x.a > 3e5) o.push(`Kontraksi ${i + 1}: lebih dari 5 menit, periksa pencatatannya`); if (i && s[i - 1].z && x.a < (s[i - 1].z as number)) o.push(`Kontraksi ${i} dan ${i + 1} tumpang tindih`); }); return o; }
// ---------------------------------------------------------------- goyangan
export interface Gerak3 { t: number; x: number; y: number; z: number }
/** Bagi percepatan menjadi vertikal (sejajar gravitasi rerata) dan dua sumbu mendatar. ML mengikuti sumbu x perangkat, AP tegak lurus keduanya. Satuan m/s². */
export function goyang(D: Gerak3[]) {
	const n = D.length; if (n < 20) return null; const g = [rerata(D.map((d) => d.x)), rerata(D.map((d) => d.y)), rerata(D.map((d) => d.z))], G = Math.hypot(...g); if (G < 1) return null; const v = g.map((x) => x / G);
	let ml = [1 - v[0] * v[0], -v[0] * v[1], -v[0] * v[2]]; const l = Math.hypot(...ml); if (l < .2) return null; ml = ml.map((x) => x / l); const ap = [v[1] * ml[2] - v[2] * ml[1], v[2] * ml[0] - v[0] * ml[2], v[0] * ml[1] - v[1] * ml[0]];
	const P: P2[] = D.map((d) => [d.x * ml[0] + d.y * ml[1] + d.z * ml[2], d.x * ap[0] + d.y * ap[1] + d.z * ap[2]]), mx = rerata(P.map((p) => p[0])), my = rerata(P.map((p) => p[1])), X = P.map((p) => p[0] - mx), Y = P.map((p) => p[1] - my), dt = selang(D.map((d) => d.t)), dur = D[n - 1].t - D[0].t;
	const Z = D.map((d) => Math.hypot(d.x, d.y, d.z) - G), art = Z.filter((z) => Math.abs(z) > 3).length, celah = dt.filter((x) => x > 100).length;
	let pj = 0; for (let i = 1; i < n; i++) pj += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); return { ml: rms(X), ap: rms(Y), tot: rms(X.map((x, i) => Math.hypot(x, Y[i]))), rentML: Math.max(...X) - Math.min(...X), rentAP: Math.max(...Y) - Math.min(...Y), hz: dur > 0 ? ((n - 1) / dur) * 1000 : NaN, jalur: dur > 0 ? pj / (dur / 1000) : NaN, artefak: art, celah, dur, X, Y, T: D.map((d) => d.t - D[0].t), G };
}
/** Kemiringan perangkat dari vektor gravitasi: putaran di bidang layar terhadap tepi panjang/pendek (skoliometer, waterpas). */
export const miringLayar = (x: number, y: number) => (Math.atan2(x, y) * 180) / Math.PI;
/** Sudut antara dua arah gravitasi (goniometer relatif): 0–180. */
export function sudutGravitasi(a: [number, number, number], b: [number, number, number]) { const n = Math.hypot(...a) * Math.hypot(...b); return n ? (Math.acos(jepit((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / n, -1, 1)) * 180) / Math.PI : NaN; }
export const selisihSudut = (a: number, b: number) => { let d = a - b; while (d > 180) d -= 360; while (d <= -180) d += 360; return d; };
/** Stabil bila rentang bacaan `ms` terakhir tidak lebih dari `der` derajat. */
export function stabil(H: { t: number; v: number }[], ms = 700, der = .8) { if (!H.length) return { ok: false, r: NaN }; const t = H[H.length - 1].t, W = H.filter((x) => t - x.t <= ms).map((x) => x.v), r = Math.max(...W) - Math.min(...W); return { ok: W.length >= 5 && t - H[0].t >= ms && r <= der, r }; }
// ---------------------------------------------------------------- EKG
export const msDari = (px: number, ppmX: number, mmDetik: number) => (ppmX > 0 && mmDetik > 0 ? (Math.abs(px) / ppmX / mmDetik) * 1000 : NaN);
export const mvDari = (px: number, ppmY: number, mmMv: number) => (ppmY > 0 && mmMv > 0 ? px / ppmY / mmMv : NaN);
export const snapKisi = (v: number, asal: number, langkah: number) => (langkah > 0 ? asal + Math.round((v - asal) / langkah) * langkah : v);
export const tren = (x: number[], y: number[]) => lereng(x, y);
