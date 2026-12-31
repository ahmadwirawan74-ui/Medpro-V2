/**
 * Surgical Skills Lab — perekam dan pemutar ulang. Yang disimpan hanya masukan pengguna per langkah simulasi (1/60 detik), dibulatkan sebelum dipakai,
 * jadi menjalankan ulang masukan yang sama di dunia yang sama menghasilkan gerak yang sama persis. Titik simpan dipakai untuk urungkan, lompat, dan coba lagi.
 */
import { deflateSync, inflateSync } from "fflate";
import { Dunia, masukanAwal, type Kejadian, type Masukan, type Opsi } from "./dunia";

const KM = 50, KR = 400, KOL = 9;
const b16 = (v: number) => Math.max(-32767, Math.min(32767, Math.round(v)));
/** Bulatkan masukan ke ketelitian rekaman (0,02 mm; 0,0025 radian). Dunia hanya menerima masukan yang sudah dibulatkan. */
export const kemas = (m: Masukan): number[] => [b16(m.x * KM), b16(m.y * KM), (m.tekan ? 1 : 0) | (m.tekan2 ? 2 : 0) | (m.x2 !== undefined ? 4 : 0), b16(m.putar * KR), b16(m.miring * KR), b16(m.gulung * KR), b16(m.tinggi * KM), b16((m.x2 ?? 0) * KM), b16((m.y2 ?? 0) * KM)];
export const urai = (a: ArrayLike<number>, i: number, aksi?: string): Masukan => { const k = i * KOL, f = a[k + 2], m: Masukan = { x: a[k] / KM, y: a[k + 1] / KM, tekan: !!(f & 1), putar: a[k + 3] / KR, miring: a[k + 4] / KR, gulung: a[k + 5] / KR, tinggi: a[k + 6] / KM }; if (f & 4) { m.x2 = a[k + 7] / KM; m.y2 = a[k + 8] / KM; m.tekan2 = !!(f & 2); } if (aksi) m.aksi = aksi; return m; };

export interface Rekaman { v: 1; o: Opsi; /** id teknik dan jumlah jahitan rencana */ tek: string; maks: number; n: number; d: string; a: [number, string][] }
export interface TitikS { i: number; s: unknown; /** keterangan langkah untuk tombol Urungkan; kosong untuk titik otomatis */ k: string; x?: unknown }

export class Perekam {
	private A = new Int16Array(KOL * 3600); n = 0; aksi = new Map<number, string>(); titik: TitikS[] = [];
	/** Catat satu langkah dan kembalikan masukan yang sudah dibulatkan. */
	catat(m: Masukan): Masukan { if ((this.n + 1) * KOL > this.A.length) { const b = new Int16Array(this.A.length * 2); b.set(this.A); this.A = b; } this.A.set(kemas(m), this.n * KOL); if (m.aksi) this.aksi.set(this.n, m.aksi); const o = urai(this.A, this.n, m.aksi); this.n++; return o; }
	/** Panjang lintasan alat (mm); lompatan karena jari diangkat tidak dihitung. */
	lintasan(): number { let l = 0; for (let i = 1; i < this.n; i++) { const a = (i - 1) * KOL, b = i * KOL, q = Math.hypot(this.A[b] - this.A[a], this.A[b + 1] - this.A[a + 1]) / KM; if (q < 6) l += q; } return l; }
	di(i: number): Masukan { return i < 0 || i >= this.n ? masukanAwal() : urai(this.A, i, this.aksi.get(i)); }
	simpanTitik(d: Dunia, k: string, x?: unknown) { const T = this.titik, a = T[T.length - 1]; if (a && a.i === this.n) { if (k) a.k = k; if (x !== undefined) a.x = x; return; } T.push({ i: this.n, s: d.simpan(), k, x }); /* titik otomatis yang lama dijarangkan supaya memori tetap kecil */ if (T.length > 150) { const S = T.filter((t, i) => t.k || i % 2 === 0 || i > T.length - 30); this.titik = S; } }
	/** Buang semua langkah sesudah i. */
	potong(i: number) { this.n = Math.min(this.n, i); for (const k of [...this.aksi.keys()]) if (k >= this.n) this.aksi.delete(k); this.titik = this.titik.filter((t) => t.i <= this.n); }
	/** Titik bernama terakhir yang berada sebelum keadaan sekarang. */
	sebelum(jarak = 24): TitikS | null { for (let i = this.titik.length - 1; i >= 0; i--) { const t = this.titik[i]; if (t.k && t.i < this.n - jarak) return t; } return null; }
	dekat(i: number): TitikS | null { let b: TitikS | null = null; for (const t of this.titik) if (t.i <= i && (!b || t.i >= b.i)) b = t; return b; }
	jadi(o: Opsi, tek: string, maks: number): Rekaman { return { v: 1, o: JSON.parse(JSON.stringify(o)) as Opsi, tek, maks, n: this.n, d: padat(this.A, this.n), a: [...this.aksi].filter(([k]) => k < this.n) }; }
	static dari(r: Rekaman): Perekam { const p = new Perekam(); p.A = new Int16Array(Math.max(KOL * 60, r.n * KOL)); p.A.set(longgar(r.d, r.n)); p.n = r.n; p.aksi = new Map(r.a); return p; }
}

/** Selisih per kolom, bilangan bertanda dijadikan panjang-variabel, lalu dipadatkan. Sekitar 5–12 KB per menit latihan. */
function padat(A: Int16Array, n: number): string { const O: number[] = []; for (let c = 0; c < KOL; c++) { let l = 0, nol = 0; for (let i = 0; i < n; i++) { const v = A[i * KOL + c], d = v - l; l = v; if (!d) { nol++; continue; } if (nol) { O.push(0); vr(O, nol); nol = 0; } vr(O, d < 0 ? -d * 2 : d * 2 + 1); } if (nol) { O.push(0); vr(O, nol); } O.push(0, 0); } return ke64(deflateSync(new Uint8Array(O), { level: 9 })); }
function longgar(s: string, n: number): Int16Array { const B = inflateSync(dari64(s)), A = new Int16Array(n * KOL); let p = 0; const bc = () => { let v = 0, g = 1, b = 0; do { b = B[p++]; v += (b & 127) * g; g *= 128; } while (b & 128); return v; }; for (let c = 0; c < KOL; c++) { let l = 0, i = 0; for (;;) { const z = bc(); if (!z) { const k = bc(); if (!k) break; for (let q = 0; q < k && i < n; q++) A[i++ * KOL + c] = l; continue; } l += z & 1 ? (z - 1) / 2 : -z / 2; if (i < n) A[i++ * KOL + c] = l; } } return A; }
const vr = (O: number[], v: number) => { while (v > 127) { O.push((v & 127) | 128); v = Math.floor(v / 128); } O.push(v); };
const ke64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const dari64 = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

/** Selesaikan pergantian alat yang sedang berjalan supaya keadaan yang disimpan selalu utuh. Langkahnya ikut direkam, jadi putar ulangnya tetap sama. */
export function tuntaskan(d: Dunia, rek: Perekam, m: Masukan, maks = 480) { for (let i = 0; d.beralih && i < maks; i++) d.langkah(rek.catat({ ...m, tekan: false, aksi: undefined })); }
/** Keadaan dunia sebagai teks pendek, untuk latihan yang dihentikan sementara. Larik angka disimpan utuh supaya lanjutannya sama persis. */
export function bekukan(d: Dunia): string { const t = JSON.stringify({ s: d.simpan(), e: d.kejadian }, (_k, v: unknown) => (v instanceof Float32Array ? { $f: ke64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) } : v)); return ke64(deflateSync(new TextEncoder().encode(t), { level: 6 })); }
export function cairkan(d: Dunia, s: string) { const q = JSON.parse(new TextDecoder().decode(inflateSync(dari64(s))), (_k, v: unknown) => { const f = (v as { $f?: string } | null)?.$f; return typeof f === "string" ? new Float32Array(dari64(f).slice().buffer) : v; }) as { s: unknown; e: Kejadian[] }; d.kejadian.length = 0; d.kejadian.push(...q.e); d.pulih(q.s); }

/** Pemutar: dunia yang dijalankan dari rekaman, bisa maju, mundur, dan melompat. */
export class Pemutar {
	d: Dunia; i = 0; private kerja = 0;
	constructor(readonly p: Perekam, readonly o: Opsi) { this.d = new Dunia(JSON.parse(JSON.stringify(o)) as Opsi); if (!p.titik.length || p.titik[0].i > 0) p.titik.unshift({ i: 0, s: this.d.simpan(), k: "" }); }
	get n() { return this.p.n; }
	/** Maju satu langkah. */
	maju(): boolean { if (this.i >= this.p.n) return false; this.d.langkah(this.p.di(this.i++)); if (this.i % 180 === 0 && !this.d.beralih && !this.p.titik.some((t) => Math.abs(t.i - this.i) < 60)) { this.p.titik.push({ i: this.i, s: this.d.simpan(), k: "" }); this.p.titik.sort((a, b) => a.i - b.i); } return true; }
	/** Lompat ke langkah i. Mengembalikan true bila sudah sampai; bila belum, panggil lagi (dibatasi `batas` langkah per panggilan). */
	ke(i: number, batas = 1e9): boolean { const tj = Math.max(0, Math.min(this.p.n, Math.round(i))), t = this.p.dekat(tj); if (t && (tj < this.i || t.i > this.i)) { this.d.pulih(t.s); this.i = t.i; } let k = 0; while (this.i < tj && k++ < batas) this.maju(); this.kerja = tj - this.i; return this.kerja <= 0; }
}
