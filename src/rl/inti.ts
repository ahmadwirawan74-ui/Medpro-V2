/**
 * MedPro 12 — inti bersama Alat Medis dan Radiologi: satu tempat simpan, satu catatan percobaan, satu jadwal ulang.
 *
 * Semua data ada di laci belajar (`med.x.f9_belajar.rl`) dan terpisah dari data pasien. Setiap tugas punya id percobaan unik: membuka ulang hasil, berpindah
 * modul, atau kembali dari game tidak pernah mencatat, menjadwalkan, atau memberi XP dua kali. Mengulang dengan sengaja = percobaan baru.
 */
import { FS_DEFAULT, newCard, schedule, type FsCard, type Rating } from "../fc/fsrs";
import { catatJawab, gudang, isoHari, type HubView } from "./dasar";

export type ModulRL = "rad" | "alat";
/** Keyakinan sebelum kunci dibuka: 0 rendah, 1 sedang, 2 tinggi. */
export type Yakin = 0 | 1 | 2;
export interface Upaya {
	id: string; /** sesi */ s: string; m: ModulRL; /** jenis tugas atau keterampilan (nama, bagian, fungsi, penerapan, tafsir, lokasi, …) */ j: string;
	/** kunci benda belajar: id kasus atau id alat */ o: string; /** yang dipilih */ p?: string; /** jawaban acuan */ k?: string;
	/** hasil 0..1; undefined = tidak dinilai (tidak ada kunci sah) */ n?: number; b?: 0 | 1; y?: Yakin; /** petunjuk yang dibuka */ h?: number; /** ms */ w: number; t: number;
	/** ujian buta, topik diketahui, atau pengulangan */ c?: "buta" | "topik" | "ulang"; /** asal citra: sintetis dihitung terpisah */ a?: "asli" | "semi" | "sintetis" | "impor";
}
export interface Riwayat { id: string; m: ModulRL; t: number; j: string; judul: string; n: number; b: number; dinilai: number; w: number; dz?: string; salah: string[] }
export interface KartuRL { id: string; m: ModulRL; t: number; /** id kasus/alat */ o: string; q: string; a: string; /** posisi citra atau sudut model */ ps?: unknown; dz?: string; tem?: string }
export interface GudangRL {
	v: number; U: Upaya[]; J: Record<string, FsCard>; R: Riwayat[]; K: KartuRL[];
	/** pasangan yang tertukar: "a|b" (dijawab b padahal a) */ X: Record<string, { n: number; t: number; y: number }>;
	/** sesi yang sedang berjalan, satu per modul */ S: Partial<Record<ModulRL, unknown>>;
	fav: string[]; saku: string[]; /** catatan pendek per benda dan jalur catatan Markdown */ C: Record<string, { t?: string; md?: string }>;
	atur: { bunyi: boolean; gerak: boolean; waktu: boolean; hd: boolean; [k: string]: unknown }; /** penanda migrasi yang sudah dijalankan */ mig: Record<string, number>;
	/** susunan milik pengguna: baki, tas, posisi rumah sakit, kalibrasi layar */ milik: Record<string, unknown>;
}
export const gRL = (h: HubView): GudangRL => gudang<GudangRL>(h, "belajar", "rl", () => ({ v: 1, U: [], J: {}, R: [], K: [], X: {}, S: {}, fav: [], saku: [], C: {}, atur: { bunyi: true, gerak: true, waktu: false, hd: false }, mig: {}, milik: {} }));
export const simpanRL = (h: HubView) => h.plugin.requestSave();
export const idUpaya = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const kunciJ = (m: ModulRL, j: string, o: string) => `${m}:${j}:${o}`;

/** Peringkat FSRS dari hasil. Salah saat yakin diulang paling awal. */
export const peringkat = (benar: boolean, y: Yakin | undefined, bantuan: number): Rating => (!benar ? 1 : bantuan > 0 || y === 0 ? 2 : y === 2 ? 4 : 3);
export interface HasilCatat { baru: boolean; xp: number; perbaikan: boolean; studiBaru: boolean }
/**
 * Catat satu percobaan. Aman dipanggil berulang dengan id yang sama: panggilan kedua tidak mengubah apa pun.
 * XP: menemukan bukti pada kasus baru, memperbaiki kesalahan lama, dan mengenali keterbatasan. Jawaban yang sama pada hari yang sama tidak memberi XP lagi.
 */
export function catat(h: HubView, u: Upaya, o: { modul: string; topik: string; soal: string; jawab?: string; kunci?: string; bahas?: string; dz?: string; sys?: string; jadwal?: boolean }): HasilCatat {
	const G = gRL(h); if (G.U.some((x) => x.id === u.id)) return { baru: false, xp: 0, perbaikan: false, studiBaru: false };
	const lama = G.U.filter((x) => x.m === u.m && x.o === u.o && x.j === u.j), akhir = lama[lama.length - 1], hari = isoHari(u.t), sudah = lama.some((x) => x.b === 1 && isoHari(x.t) === hari);
	G.U.push(u); if (G.U.length > 6000) G.U.splice(0, G.U.length - 6000); if (u.b === undefined) { simpanRL(h); return { baru: true, xp: 0, perbaikan: false, studiBaru: !lama.length }; }
	const benar = u.b === 1, perbaikan = benar && akhir?.b === 0, xp = !benar || sudah ? 0 : perbaikan ? 6 : (u.h ?? 0) > 0 ? 3 : lama.length ? 4 : 8;
	if (o.jadwal !== false) { const k = kunciJ(u.m, u.j, u.o); G.J[k] = schedule(FS_DEFAULT, G.J[k] ?? newCard(), peringkat(benar, u.y, u.h ?? 0), u.t, k).card; }
	if (!benar && u.k && u.p && u.k !== u.p) { const k = `${u.k}|${u.p}`, x = (G.X[k] ??= { n: 0, t: 0, y: 0 }); x.n++; x.t = u.t; if (u.y === 2) x.y++; }
	catatJawab(h, { modul: o.modul, topik: o.topik, sys: o.sys, dz: o.dz, benar, soal: o.soal, jawab: o.jawab, kunci: o.kunci, bahas: o.bahas, yakin: u.y === undefined ? undefined : ((u.y + 1) as 1 | 2 | 3), detik: Math.round(u.w / 1000), xp });
	simpanRL(h); return { baru: true, xp, perbaikan, studiBaru: !lama.length };
}
export function catatRiwayat(h: HubView, r: Riwayat) { const G = gRL(h); if (G.R.some((x) => x.id === r.id)) return; G.R.unshift(r); if (G.R.length > 300) G.R.length = 300; simpanRL(h); }

// ---------------------------------------------------------------- jadwal dan prioritas
export interface Antre { k: string; m: ModulRL; j: string; o: string; p: number; sebab: string; jatuh: boolean }
/** Urutan tinjauan: salah-yakin, salah-ragu, benar-ragu, lalu yang jatuh tempo. */
export function antrean(h: HubView, m: ModulRL, kini = Date.now()): Antre[] {
	const G = gRL(h), A = new Map<string, Upaya>(); for (const u of G.U) if (u.m === m && u.b !== undefined) A.set(kunciJ(m, u.j, u.o), u); const L: Antre[] = [];
	for (const [k, u] of A) { const c = G.J[k], due = !!c && c.due <= kini, p = u.b === 0 ? (u.y === 2 ? 0 : 1) : u.y === 0 || (u.h ?? 0) > 0 ? 2 : due ? 3 : 9; if (p === 9 && !due) continue; L.push({ k, m, j: u.j, o: u.o, p, jatuh: due, sebab: p === 0 ? "Salah saat yakin" : p === 1 ? "Terakhir salah" : p === 2 ? ((u.h ?? 0) > 0 ? "Benar dengan petunjuk" : "Benar tetapi ragu") : "Waktunya diulang" }); }
	return L.sort((a, b) => a.p - b.p || (G.J[a.k]?.due ?? 0) - (G.J[b.k]?.due ?? 0));
}
export const jatuhTempo = (h: HubView, m?: ModulRL, kini = Date.now()): number => Object.entries(gRL(h).J).filter(([k, c]) => (!m || k.startsWith(m + ":")) && c.due <= kini).length;
/** Pasangan yang paling sering tertukar pada satu modul. */
export const tertukar = (h: HubView, saring: (a: string) => boolean = () => true) => Object.entries(gRL(h).X).map(([k, x]) => { const [a, b] = k.split("|"); return { a, b, ...x }; }).filter((x) => saring(x.a) && saring(x.b)).sort((p, q) => q.y - p.y || q.n - p.n);

export interface Kuasa { n: number; b: number; mandiri: number; due?: number; tingkat: 0 | 1 | 2 | 3 }
/** Tingkat penguasaan dari percobaan nyata: 0 belum, 1 pernah, 2 berhasil dengan bantuan, 3 berhasil mandiri minimal dua kali. */
export function kuasa(h: HubView, m: ModulRL, o: string, j?: string): Kuasa {
	const G = gRL(h), L = G.U.filter((u) => u.m === m && u.o === o && u.b !== undefined && (!j || u.j === j)), b = L.filter((u) => u.b === 1), md = b.filter((u) => !(u.h ?? 0)); const due = Object.entries(G.J).filter(([k]) => (j ? k === kunciJ(m, j, o) : k.startsWith(`${m}:`) && k.endsWith(`:${o}`))).map(([, c]) => c.due).sort((x, y) => x - y)[0];
	return { n: L.length, b: b.length, mandiri: md.length, due, tingkat: !L.length ? 0 : !b.length ? 1 : md.length >= 2 && L[L.length - 1].b === 1 ? 3 : md.length ? 2 : 1 };
}
export const NAMA_TK = ["Belum dilatih", "Mulai dikenal", "Berhasil", "Dikuasai"] as const;

// ---------------------------------------------------------------- kartu, favorit, catatan
export function tambahKartu(h: HubView, k: Omit<KartuRL, "id" | "t">): boolean { const G = gRL(h), id = `${k.m}-${k.o}-${sidik(k.q)}`; if (G.K.some((x) => x.id === id)) return false; G.K.unshift({ ...k, id, t: Date.now() }); simpanRL(h); return true; }
export function sidik(s: string): string { let a = 5381; for (let i = 0; i < s.length; i++) a = ((a * 33) ^ s.charCodeAt(i)) >>> 0; return a.toString(36); }
export const favRL = (h: HubView, r: string) => gRL(h).fav.includes(r);
export function ubahFavRL(h: HubView, r: string): boolean { const G = gRL(h), i = G.fav.indexOf(r); if (i >= 0) G.fav.splice(i, 1); else G.fav.unshift(r); simpanRL(h); return i < 0; }

// ---------------------------------------------------------------- acak yang bisa diulang
export function acakBenih(benih: string | number) { let s = typeof benih === "number" ? benih >>> 0 : parseInt(sidik(benih), 36) >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { r, n: (a: number) => Math.floor(r() * a), antara: (a: number, b: number) => a + r() * (b - a), ambil: <T>(L: readonly T[]): T => L[Math.floor(r() * L.length)], kocok: <T>(L: readonly T[]): T[] => { const A = [...L]; for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; } }; }
export const isoKini = () => isoHari(Date.now());
export type Acak = ReturnType<typeof acakBenih>;
