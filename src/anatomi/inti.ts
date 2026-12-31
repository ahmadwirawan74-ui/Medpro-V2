/**
 * Anatomy Lab — penyimpanan dan penguasaan.
 * Semua kemajuan ada di data plugin (med.x.anatomi), jadi ikut cadangan dan sinkron vault. Catatan lama per perangkat (localStorage 5.8),
 * daftar yang pernah dibuka (anatSeen), dan skor terbaik (anatBest) dibaca sekali lalu digabung; aslinya tidak dihapus.
 */
import type { HubView } from "../hub-view";
import { isoDay, store } from "../kit";
import { allMastery } from "../anat3/mastery58";

export type Tingkat = "baru" | "lemah" | "belajar" | "ulang" | "kuasa" | "mahir";
export const TINGKAT: { id: Tingkat; n: string; p: string; c: string; ic: string; kode: number }[] = [
	{ id: "baru", n: "Belum pernah", p: "Belum pernah ditanyakan", c: "#9aa3af", ic: "circle-dashed", kode: 5 }, { id: "lemah", n: "Sering salah", p: "Akurasinya di bawah separuh, atau terakhir salah dua kali", c: "#e5484d", ic: "circle-x", kode: 6 },
	{ id: "belajar", n: "Dipelajari", p: "Sudah pernah benar, belum cukup sering", c: "#f28c28", ic: "circle-dot", kode: 7 }, { id: "ulang", n: "Diulang", p: "Benar pada dua sesi berbeda", c: "#c99a06", ic: "refresh-cw", kode: 8 },
	{ id: "kuasa", n: "Dikuasai", p: "Benar pada tiga sesi berbeda dengan jeda seminggu", c: "#2fa968", ic: "circle-check", kode: 9 }, { id: "mahir", n: "Mahir", p: "Bertahan lebih dari sebulan, cepat, tanpa bantuan", c: "#8b5cf6", ic: "star", kode: 10 },
];
export const infoT = (t: Tingkat) => TINGKAT.find((x) => x.id === t)!;
/** Catatan satu struktur: percobaan, benar, bantuan, hari berbeda yang benar, jawaban terakhir, rata-rata ms, jeda ulang, tertukar dengan apa. */
export interface Kuasa { n: number; b: number; h: number; s: string[]; l: 0 | 1; ms: number; iv: number; ez: number; due: number; t: number; y?: number; k?: Record<string, number>; r?: number }
export interface Sesi { t: number; m: string; n: number; b: number; ms: number; dur: number; sk?: number; f?: string; salah?: string[] }
export interface Toko {
	v: 1; k: Record<string, Kuasa>; ses: Sesi[]; hr: Record<string, [number, number, number]>; pb: Record<string, number>; harian: { d: string; b: number; n: number; ms: number } | null; /** jawaban benar tiap hari pada tantangan harian */ riwH?: Record<string, number>; bos: { w: string; lapis: number; menang: number } | null; lencana: Record<string, number>;
	fav: string[]; cat: Record<string, string>; buka: { b: string; t: number }[]; atur: { bhs: "semua" | "la" | "id" | "en"; sisi: boolean; bunyi: boolean; yakin: boolean; tenang: boolean; mutu: string; kartu: boolean; target: number }; akhir: { m?: string; sis?: string[]; reg?: string[] }; pindah: number;
}
const AWAL = (): Toko => ({ v: 1, k: {}, ses: [], hr: {}, pb: {}, harian: null, bos: null, lencana: {}, fav: [], cat: {}, buka: [], atur: { bhs: "semua", sisi: false, bunyi: true, yakin: false, tenang: false, mutu: "auto", kartu: false, target: 20 }, akhir: {}, pindah: 0 });
export function toko(h: HubView): Toko {
	const T = store<Toko>(h, "anatomi", AWAL), A = AWAL() as unknown as Record<string, unknown>, R = T as unknown as Record<string, unknown>; for (const k in A) if (R[k] === undefined) R[k] = A[k]; for (const k in A.atur as object) if ((T.atur as unknown as Record<string, unknown>)[k] === undefined) (T.atur as unknown as Record<string, unknown>)[k] = (A.atur as Record<string, unknown>)[k];
	if (!T.pindah) { T.pindah = Date.now(); gabungLama(T, allMastery(), (h.plugin.data.med as unknown as { anatBest?: Record<string, number> }).anatBest ?? {}); } return T;
}
export const simpan = (h: HubView) => h.plugin.requestSave();
/** Masukkan catatan versi lama. Fungsi murni supaya bisa diuji; hanya mengisi struktur yang belum ada catatannya. */
export function gabungLama(T: Toko, L: Record<string, { n: number; ok: number; ease: number; iv: number; due: number; last: number }>, best: Record<string, number>): number {
	let n = 0; for (const [b, x] of Object.entries(L)) { if (T.k[b] || !(x?.n > 0)) continue; const d = isoDay(new Date(x.last || Date.now())); T.k[b] = { n: x.n, b: x.ok, h: 0, s: x.ok ? [d] : [], l: x.iv > 0 ? 1 : 0, ms: 0, iv: x.iv, ez: x.ease || 2.5, due: x.due || 0, t: x.last || 0 }; n++; }
	for (const [k, v] of Object.entries(best)) { const q = "lama:" + k; if (T.pb[q] === undefined) T.pb[q] = v; } return n;
}
export const HARI = 864e5;
/** Tingkat penguasaan. Satu jawaban benar tidak pernah cukup: perlu beberapa percobaan pada hari yang berbeda dan bertahan setelah jeda. */
export function tingkat(k: Kuasa | undefined): Tingkat {
	if (!k || !k.n) return "baru"; const a = k.b / k.n, salah = k.n - k.b; if ((k.n >= 2 && a < 0.5) || (!k.l && salah >= 2)) return "lemah"; if (!k.b) return "lemah";
	const hint = k.h / k.n; if (k.n >= 4 && a >= 0.8 && k.s.length >= 3 && k.iv >= 7 && k.l) return k.iv >= 30 && k.s.length >= 4 && hint < 0.1 && (!k.ms || k.ms < 9000) ? "mahir" : "kuasa"; return k.n >= 2 && a >= 0.65 && k.s.length >= 2 && k.l ? "ulang" : "belajar";
}
/** Perkiraan masih ingat (0 sampai 1), turun menurut jeda ulangnya. */
export const ingat = (k: Kuasa, kini = Date.now()): number => (k.t ? Math.exp(-((kini - k.t) / HARI) / Math.max(1, k.iv * 1.6 + 1)) : 0);
export interface Jawaban { benar: boolean; /** lama menjawab; kosong bila tidak diukur */ ms?: number; bantuan?: number; yakin?: 1 | 2 | 3; tertukar?: string; umum?: boolean }
/** Catat satu jawaban dan jadwalkan ulangannya (kaidah SM-2 dengan kualitas dari ketepatan, bantuan, dan kecepatan). */
export function catatK(T: Toko, id: string, j: Jawaban, kini = Date.now()): Kuasa {
	const k = (T.k[id] ??= { n: 0, b: 0, h: 0, s: [], l: 0, ms: 0, iv: 0, ez: 2.5, due: 0, t: 0 }), d = isoDay(new Date(kini)), baruHari = isoDay(new Date(k.t || 0)) !== d; k.n++; if (j.bantuan) k.h++; const ms = j.ms === undefined ? 0 : Math.max(200, Math.min(6e4, j.ms)); if (ms) k.ms = k.ms ? Math.round(k.ms * 0.7 + ms * 0.3) : Math.round(ms);
	const q = !j.benar ? 1 : j.bantuan || j.umum ? 3 : ms > 15000 ? 4 : 5; k.ez = Math.max(1.3, k.ez + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
	if (j.benar) { k.b++; k.l = 1; if (!k.s.includes(d)) { k.s.push(d); if (k.s.length > 8) k.s.shift(); } /* menjawab lagi pada hari yang sama tidak memperpanjang jeda */ if (baruHari || !k.iv) k.iv = !k.iv ? 1 : k.iv === 1 ? 3 : Math.min(240, Math.round(k.iv * k.ez * (q === 3 ? 0.7 : 1))); k.due = kini + k.iv * HARI; }
	else { k.l = 0; k.iv = 0; k.due = kini + 10 * 60000; if (j.tertukar) { k.k ??= {}; k.k[j.tertukar] = (k.k[j.tertukar] ?? 0) + 1; } } if (j.yakin) k.y = k.y ? k.y * 0.7 + j.yakin * 0.3 : j.yakin; k.t = kini; const H = (T.hr[d] ??= [0, 0, 0]); H[0]++; if (j.benar) H[1]++; H[2] += Math.round(ms); return k;
}
export function catatSesi(T: Toko, s: Sesi) { T.ses.unshift(s); if (T.ses.length > 400) T.ses.length = 400; const K = Object.keys(T.hr); if (K.length > 420) for (const d of K.sort().slice(0, K.length - 400)) delete T.hr[d]; }
/** Hari berturut-turut yang ada latihannya. Hari ini yang belum berlatih tidak memutus rangkaian sampai harinya selesai. */
export function beruntun(T: Toko, kini = Date.now()): { kini: number; terpanjang: number } {
	const ada = (t: number) => !!T.hr[isoDay(new Date(t))]?.[0]; let n = 0, t = kini; if (!ada(t)) t -= HARI; while (ada(t)) { n++; t -= HARI; }
	const D = Object.keys(T.hr).filter((d) => T.hr[d][0]).sort(); let mx = 0, r = 0, l = 0; for (const d of D) { const x = new Date(d + "T12:00").getTime(); r = l && Math.round((x - l) / HARI) === 1 ? r + 1 : 1; l = x; if (r > mx) mx = r; } return { kini: n, terpanjang: Math.max(mx, n) };
}
export interface Ringkas { diuji: number; per: Record<Tingkat, number>; jatuh: number; jawab: number; benar: number; akurasi: number }
export function ringkas(T: Toko, ids: string[], kini = Date.now()): Ringkas {
	const per: Record<Tingkat, number> = { baru: 0, lemah: 0, belajar: 0, ulang: 0, kuasa: 0, mahir: 0 }; let j = 0, n = 0, b = 0, u = 0; for (const id of ids) { const k = T.k[id]; per[tingkat(k)]++; if (k?.n) { u++; n += k.n; b += k.b; if (k.due <= kini) j++; } } return { diuji: u, per, jatuh: j, jawab: n, benar: b, akurasi: n ? b / n : 0 };
}
/** Urutan yang paling perlu dilatih: sering salah dan baru saja salah lebih dulu, lalu yang jatuh tempo dan mulai terlupa. */
export function lemah(T: Toko, ids: Iterable<string>, kini = Date.now()): { id: string; w: number }[] {
	const O: { id: string; w: number }[] = []; for (const id of ids) { const k = T.k[id]; if (!k?.n) continue; const a = k.b / k.n, t = tingkat(k), w = (1 - a) * 2.4 + (k.l ? 0 : 1.2) + (k.due <= kini ? 0.7 : 0) + (1 - ingat(k, kini)) * 0.8 + (k.h / k.n) * 0.5 - (t === "kuasa" ? 0.8 : t === "mahir" ? 1.6 : 0); if (w > 0.75 || t === "lemah") O.push({ id, w }); } return O.sort((x, y) => y.w - x.w);
}
export const minggu = (kini = Date.now()): string => { const d = new Date(kini); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoDay(d); };
/** Susunan soal adaptif: sekitar 40% yang lemah atau jatuh tempo, sisanya yang belum pernah dan yang jarang ditanyakan. */
export function adaptif<B extends { id: string }>(T: Toko, K: B[], n: number, r: () => number = Math.random, kini = Date.now()): B[] {
	const L = new Map(lemah(T, K.map((b) => b.id), kini).map((x) => [x.id, x.w])), aduk = (a: B[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }, perlu = K.filter((b) => L.has(b.id)).sort((x, y) => L.get(y.id)! - L.get(x.id)!), baru = aduk(K.filter((b) => !T.k[b.id]?.n)), lain = aduk(K.filter((b) => T.k[b.id]?.n && !L.has(b.id))).sort((x, y) => T.k[x.id].t - T.k[y.id].t);
	const a = perlu.slice(0, Math.round(n * .4)), b = baru.slice(0, n - a.length), O = [...a, ...b]; for (const x of [...lain, ...perlu.slice(a.length), ...baru.slice(b.length)]) if (O.length < Math.min(n, K.length) && !O.includes(x)) O.push(x); return aduk(O);
}
