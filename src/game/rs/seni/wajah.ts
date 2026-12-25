/** Rupa pasien, raut wajah, dan potret dada-ke-atas. Gambarnya memakai karakter Pixel Clinic 9.1 (lihat chibi.ts). */
import { el, kapsul, Lukis } from "./raster";
import { KAIN, KULIT_DASAR } from "./palet";
import { GELAP, hiasDada, jalurBadan, kepalaBelakang, kepalaDepan, Kuas, leher, nada, type Pakaian, type Tokoh } from "./chibi";

export type Baju = "kaus" | "kemeja" | "jaket" | "gamis" | "daster" | "jas" | "scrub" | "periksa" | "batik";
export interface Rupa {
	sex: "L" | "P"; umur: number; /** nama warna kulit atau "#rrggbb" */ kulit: string; gaya: "kuncir" | "bob" | "panjang" | "pendek" | "cepak" | "ikal" | "botak" | "sanggul" | "hijab" | "jabrik"; /** nama warna rambut atau "#rrggbb" */ rambut: string; hijab?: string;
	baju: Baju; warna: string; warna2?: string; kacamata?: boolean; kumis?: boolean; jenggot?: boolean; gemuk?: number; topi?: string; /** pakaian rinci dari Lemari Pakaian; menggantikan `baju` dan `warna` */ pakaian?: Pakaian;
}
export type Mulut = "diam" | "senyum" | "sedih" | "a" | "e" | "o" | "meringis" | "batuk" | "aaa" | "lidah" | "tarik";
export type Tangan = "" | "tisu" | "tisuhidung" | "mulut" | "dada" | "dahi" | "pelipis" | "leher";
export interface Mimik {
	/** 0 tertutup – 1 terbuka */ mata: number; /** −1 lirik kiri layar … 1 kanan */ lx: number; ly: number; /** naik alis (px) */ alis: number; /** cemas: ujung dalam alis naik */ cemas: number; mulut: Mulut;
	/** geser kepala (px pada skala 1) */ dx: number; dy: number; tangan: Tangan; /** 0–2 */ merahHidung: number; pipi: number; pucat: boolean; keringat: number; /** 0–1 naik bahu saat menarik napas */ napas: number; masker: boolean; berkaca: boolean;
	/** satu sisi wajah turun (kelumpuhan): −1 kiri layar, 1 kanan layar */ asim: number; /** diameter pupil relatif, kiri layar dan kanan layar */ pupil: [number, number];
}
export const MIMIK: Mimik = { mata: 1, lx: 0, ly: 0, alis: 0, cemas: 0, mulut: "diam", dx: 0, dy: 0, tangan: "", merahHidung: 0, pipi: 0, pucat: false, keringat: 0, napas: 0, masker: false, berkaca: false, asim: 0, pupil: [1, 1] };

const RAMBUT_DASAR: Record<string, string> = { hitam: "#2a2230", cokelat: "#5a3826", uban: "#d8d8e0", kelabu: "#8f8d98" };
const heks = (n: string | undefined, m: Record<string, string>, d: string) => (n && /^#/.test(n) ? n : (n && m[n]) || d);
export const warnaKulit = (r: Rupa): string => heks(r.kulit, KULIT_DASAR, KULIT_DASAR.sawo);
export const warnaRambutRupa = (r: Rupa): string => (r.gaya === "hijab" ? warnaKain(r.hijab ?? "toska") : heks(r.rambut, RAMBUT_DASAR, RAMBUT_DASAR.hitam));
export const warnaKain = (n: string): string => (/^#/.test(n) ? n : (KAIN[n] ?? KAIN.biru)[3]);
export const BAJU_PERIKSA: Pakaian = { atas: "#bcdcec", bawah: "#bcdcec", sepatu: "#ffffff", titik: "#8fbdd4" };
function pakaian(r: Rupa): Pakaian {
	if (r.pakaian) return r.pakaian; const w = warnaKain(r.warna), b = "#3f5a8c", s = "#f2f2f2";
	switch (r.baju) {
		case "kemeja": return { atas: w, bawah: "#3b3f52", sepatu: "#3a2a2a", kerah: nada(w, -0.12) }; case "jaket": return { atas: w, bawah: b, sepatu: s, panjang: true, tudung: true }; case "gamis": return { atas: w, bawah: w, sepatu: "#5a3a2a", panjang: true, rok: true };
		case "daster": return { atas: w, bawah: w, sepatu: "#d96b8a", titik: nada(w, 0.5), rok: true }; case "jas": return { atas: "#f7f7f3", jas: "#f7f7f3", bawah: "#4b5164", sepatu: "#2e2a33", panjang: true, dalam: "#a9d3f5", dasi: "#3d5fae", steto: true };
		case "scrub": return { atas: w, bawah: w, sepatu: s, leherV: true }; case "periksa": return BAJU_PERIKSA; case "batik": return { atas: "#8a4b2a", bawah: "#2f3242", sepatu: "#3a2a2a", panjang: true, motif: "#e7c07a", kerah: "#6e3a20", kancing: false }; default: return { atas: w, bawah: b, sepatu: s };
	}
}
/** Rupa skenario → tokoh chibi. `baju` menggantikan pakaian, misalnya baju periksa. */
export const tokoh = (r: Rupa, baju?: Pakaian): Tokoh => ({ kulit: warnaKulit(r), rambut: warnaRambutRupa(r), gaya: r.gaya, baju: baju ?? pakaian(r), anak: r.umur < 12, tua: r.umur >= 58, kacamata: r.kacamata, kumis: r.kumis, jenggot: r.jenggot, topi: r.topi, gemuk: r.gemuk });

export const POTRET_W = 120, POTRET_H = 128;
/** titik tengah antara kedua mata pada potret, dan besar satu piksel sprite dunia */ export const POTRET_CX = 60, POTRET_CY = 61, POTRET_U = 6;
/** Tangan pasien di depan wajah: menutup batuk, memegang tisu, memegang bagian yang sakit. */
export function tanganWajah(K: Kuas, T: Tokoh, m: Mimik) {
	if (!m.tangan) return; const S = T.kulit, w = T.baju.panjang ? (T.baju.jas ?? T.baju.atas) : S, t: Record<Exclude<Tangan, "">, [number, number]> = { tisu: [-1.6, 3.2], tisuhidung: [-0.8, 2.6], mulut: [-0.6, 3.9], dada: [-1.4, 8.6], dahi: [-3, -3.6], pelipis: [-5.2, -1.4], leher: [-2.2, 5.6] }, [hx, hy] = t[m.tangan], x = hx + m.dx / POTRET_U, y = hy + m.dy / POTRET_U;
	K.bidang(kapsul(-7.2, 11.6, 1.5, x - 0.9, y + 1.2, 1.25), w, { b: 0.5, s: 0.25 });
	if (m.tangan === "tisu" || m.tangan === "tisuhidung") K.bidang(`M${x - 2.6},${y - 0.6}C${x - 2.6},${y - 2.2} ${x - 1.2},${y - 2} ${x - 0.6},${y - 1.7}C${x + 0.2},${y - 2.6} ${x + 1.6},${y - 2.4} ${x + 1.9},${y - 1.4}C${x + 3.3},${y - 1.2} ${x + 3.2},${y + 0.6} ${x + 2.3},${y + 1}C${x + 1},${y + 1.8} ${x - 1.8},${y + 1.6} ${x - 2.6},${y - 0.6}Z`, "#fdfdfb", { b: 0.45, s: 0, garis: "#9aa6b8", gelap: -0.1 });
	K.bidang(el(x, y + 0.9, 1.75, 1.4), S, { b: 0.45, s: 0.25 }); for (const i of [-0.7, 0.1, 0.9]) K.garis(`M${x + i},${y + 0.1}L${x + i + 0.05},${y + 1}`, nada(S, -0.26), 0.24);
}
/** Badan dada-ke-atas untuk potret. */
export function badanPotret(K: Kuas, T: Tokoh, y1 = 13) {
	const w = T.baju.jas ?? T.baju.atas; leher(K, T, T.kulit); K.bidang(jalurBadan(T, y1), w, { b: 0.9 }); hiasDada(K, T, y1); const q = T.anak ? 0.8 : 0;
	for (const s of [-1, 1] as const) { const p = `M${s * (4.6 - q)},6.3C${s * (6.4 - q)},6.5 ${s * (6.9 - q)},8 ${s * (6.9 - q)},9.6L${s * (6.9 - q)},${y1 + 0.4}L${s * (5 - q)},${y1 + 0.4}L${s * (4.9 - q)},8.4Z`; K.bidang(p, nada(w, s > 0 ? -0.1 : 0), { b: 0.4, s: 0.2 }); if (!T.baju.panjang) { K.isi(`M${s * 8},10.8L${s * (4.95 - q)},10.8L${s * (4.95 - q)},${y1 + 1}L${s * 8},${y1 + 1}Z`, nada(T.kulit, s > 0 ? -0.1 : 0), p); K.garis(`M${s * (5 - q)},10.8L${s * (6.9 - q)},10.8`, nada(w, -0.3), 0.3); } if (T.baju.tepi) K.garis(`M${s * (5 - q)},11.6L${s * (6.9 - q)},11.6`, T.baju.tepi, 0.4); }
}
/** Garis luar tebal seperti sprite dunia, menyesuaikan ukuran gambar. */
export const garisLuar = (L: Lukis, U: number) => { for (let i = 0, n = Math.max(1, Math.round(U * 0.26)); i < n; i++) L.tepi(GELAP); };

const CACHE = new Map<string, HTMLCanvasElement>(), DASAR = new Map<string, Lukis>(), batasi = (m: Map<string, unknown>, n: number) => { while (m.size > n) m.delete(m.keys().next().value as string); };
export function hapusCacheWajah() { CACHE.clear(); DASAR.clear(); LAPIS.clear(); }
const kunci = (r: Rupa) => JSON.stringify(r);
const LAPIS = new Map<string, Uint32Array>();
/** Kepala tampak depan. Kulit dan rambut disimpan sebagai lapisan, jadi gerak mata, alis, dan mulut tidak menggambarnya ulang. */
export function kepalaCepat(K: Kuas, T: Tokoh, m: Mimik, nama: string) {
	const lapis = (b: "dasar" | "rambut") => {
		const id = `${b}|${nama}|${K.L.w}|${K.x},${K.y},${K.U}|${m.dx},${m.dy}|${m.pucat},${m.pipi},${m.merahHidung}`; let P = LAPIS.get(id);
		if (!P) { const L = new Lukis(K.L.w, K.L.h); kepalaDepan(new Kuas(L, K.x, K.y, K.U, K.tebal, K.miring), T, m, b); P = L.px.some(Boolean) ? L.px : new Uint32Array(0); LAPIS.set(id, P); batasi(LAPIS, 18); }
		K.L.timpa(P);
	};
	lapis("dasar"); kepalaDepan(K, T, m, "raut"); lapis("rambut"); kepalaDepan(K, T, m, "atas");
}
export function potret(r: Rupa, mm: Partial<Mimik> = {}, k = 1): HTMLCanvasElement {
	const m = { ...MIMIK, ...mm }, q = (x: number, s = 4) => Math.round(x * s) / s; m.mata = q(m.mata, 5); m.napas = q(m.napas, 3); m.dx = Math.round(m.dx * k) / k; m.dy = Math.round(m.dy * k) / k; m.lx = q(m.lx, 2); m.ly = q(m.ly, 2); m.alis = q(m.alis, 2); m.cemas = q(m.cemas);
	const rk = kunci(r) + "|" + k, id = rk + JSON.stringify(m), c = CACHE.get(id); if (c) { CACHE.delete(id); CACHE.set(id, c); return c; }
	const T = tokoh(r), U = POTRET_U * k, naik = m.napas * 0.24, dk = `${rk}|${m.dx},${m.dy},${m.napas}`; let D = DASAR.get(dk); if (!D) { D = new Lukis(POTRET_W * k, POTRET_H * k); const K = new Kuas(D, POTRET_CX * k, POTRET_CY * k, U); kepalaBelakang(K, T, m); K.geser(0, -naik, () => badanPotret(K, T, 13.6)); DASAR.set(dk, D); batasi(DASAR, 14); }
	const L = D.salin(), K = new Kuas(L, POTRET_CX * k, POTRET_CY * k, U); kepalaCepat(K, T, m, rk); tanganWajah(K, T, m); garisLuar(L, U); const h = L.jadi(); CACHE.set(id, h); batasi(CACHE, 120); return h;
}
