/**
 * Resep Studio — perhitungan murni (tanpa DOM, tanpa database) supaya bisa diuji: npm run test:studio
 *
 * Aturan yang dijaga di sini:
 *  - dosis pasien TIDAK pernah dibulatkan diam-diam; yang dibulatkan hanya jumlah satuan/kemasan, dan selalu diberi tahu;
 *  - per pemberian, per hari, dan per kg selalu dibedakan;
 *  - bila data kurang, hasilnya `null` beserta alasannya, bukan angka perkiraan.
 */
export interface Langkah { t: string; f: string; s: string; h: string }
export const EPS = 1e-9;
/** Angka Indonesia, maksimal `d` desimal, tanpa nol sisa. */
export const ang = (x: number, d = 2): string => (isFinite(x) ? (Math.round(x * 10 ** d) / 10 ** d).toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");
/** Baca angka yang diketik: "2,5" "2.5" "1/2" "½". Kosong, huruf, negatif, atau nol menjadi NaN (bukan 0). */
export function bacaAngka(s: string): number {
	const t = String(s ?? "").trim().replace(/\s+/g, ""); if (!t) return NaN; const P: Record<string, number> = { "½": .5, "¼": .25, "¾": .75 };
	const m = t.match(/^(\d*)([½¼¾])$/); if (m) return (m[1] ? +m[1] : 0) + P[m[2]];
	const f = t.match(/^(\d+)\/(\d+)$/); if (f) return +f[2] > 0 && +f[1] > 0 ? +f[1] / +f[2] : NaN;
	const u = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t.replace(",", "."); if (!/^\d+(\.\d+)?$/.test(u)) return NaN; const n = +u; return n > 0 ? n : NaN;
}

// ---------------------------------------------------------------- satuan massa
export type Massa = "mcg" | "mg" | "g";
const KE_MG: Record<Massa, number> = { mcg: .001, mg: 1, g: 1000 };
export const ubahMassa = (x: number, a: Massa, b: Massa) => (x * KE_MG[a]) / KE_MG[b];
/** "120 mg/5 mL" → 24 mg/mL. */
export const kadar = (mg: number, per: number): number => (mg > 0 && per > 0 ? mg / per : NaN);

// ---------------------------------------------------------------- jumlah obat
export interface Butuh { per: number; hari: number; total: number; bulat: number; sisa: number; kemas?: number; langkah: Langkah[]; ingat: string[] }
export interface ButuhIn { /** jumlah satuan per pemberian (tablet, mL, sachet, tetes …) */ per: number; /** kali per hari */ freq: number; hari: number; sat: string; /** isi satu kemasan dalam satuan yang sama */ isi?: number; kemasan?: string; /** satuan tidak bisa dibagi: total dibulatkan ke atas */ utuh?: boolean }
/** Kebutuhan obat = per pemberian × kali per hari × hari. Yang dibulatkan ke atas hanya jumlah yang diserahkan. */
export function butuhObat(x: ButuhIn): Butuh | { galat: string } {
	if (!(x.per > 0)) return { galat: "Jumlah per pemberian belum ada." }; if (!(x.freq > 0)) return { galat: "Frekuensi belum ada. Obat bila perlu tidak dihitung otomatis; tulis jumlahnya sendiri." }; if (!(x.hari > 0)) return { galat: "Lama pemakaian belum ada." };
	const hari = x.per * x.freq, kali = Math.ceil(x.freq * x.hari - EPS), total = x.per * kali, bulat = x.utuh ? Math.ceil(total - EPS) : total, L: Langkah[] = [], W: string[] = [];
	L.push({ t: "Kali pemberian", f: "kali per hari × lama", s: `${ang(x.freq)} × ${ang(x.hari)} hari`, h: `${kali} kali` });
	L.push({ t: "Total", f: "per pemberian × kali pemberian", s: `${ang(x.per, 3)} ${x.sat} × ${kali}`, h: `${ang(total, 3)} ${x.sat}` });
	if (Math.abs(kali - x.freq * x.hari) > .001) W.push(`${ang(x.freq)} × ${ang(x.hari)} = ${ang(x.freq * x.hari)} kali, dibulatkan ke atas menjadi ${kali} kali pemberian.`);
	if (x.utuh && bulat - total > .001) W.push(`Jumlah yang diserahkan dibulatkan dari ${ang(total, 3)} menjadi ${bulat} ${x.sat}. Dosis pasien tidak berubah.`);
	let kemas: number | undefined, sisa = bulat - total;
	if (x.isi && x.isi > 0) { kemas = Math.ceil(total / x.isi - EPS); sisa = kemas * x.isi - total; L.push({ t: "Kemasan", f: "total ÷ isi kemasan, dibulatkan ke atas", s: `${ang(total, 3)} ÷ ${ang(x.isi)} ${x.sat}`, h: `${kemas} ${x.kemasan ?? "kemasan"}` }); if (sisa > .001) W.push(`Sisa ${ang(sisa, 2)} ${x.sat} karena kemasan dibulatkan ke atas.`); }
	return { per: x.per, hari, total, bulat, sisa, kemas, langkah: L, ingat: W };
}

// ---------------------------------------------------------------- dosis per berat badan
export type Dasar = "kg/dosis" | "kg/hari" | "dosis" | "hari" | "m2/dosis" | "m2/hari";
export interface HasilDosis { per: number; hari: number; langkah: Langkah[]; dibatasi: string[] }
/** Dosis per pemberian & per hari dari dasar perhitungan yang disebut jelas. `maks`/`maksHari` dalam satuan yang sama. */
export function hitungDosis(o: { nilai: number; dasar: Dasar; freq: number; bb?: number; lpt?: number; maks?: number; maksHari?: number; sat?: string }): HasilDosis | { galat: string } {
	const s = o.sat ?? "mg", L: Langkah[] = [], C: string[] = []; if (!(o.nilai > 0)) return { galat: "Nilai dosis referensi belum ada." }; if (!(o.freq > 0)) return { galat: "Frekuensi belum ada." };
	const kg = o.dasar.startsWith("kg"), m2 = o.dasar.startsWith("m2"), ph = o.dasar.endsWith("hari"); if (kg && !(o.bb && o.bb > 0)) return { galat: "Berat badan wajib diisi untuk dosis per kg." }; if (m2 && !(o.lpt && o.lpt > 0)) return { galat: "Luas permukaan tubuh wajib diisi untuk dosis per m²." };
	const k = kg ? o.bb! : m2 ? o.lpt! : 1, v = o.nilai * k; if (kg || m2) L.push({ t: ph ? "Dosis per hari" : "Dosis per pemberian", f: `${s}/${o.dasar} × ${kg ? "berat badan" : "luas permukaan"}`, s: `${ang(o.nilai, 3)} × ${ang(k, 2)} ${kg ? "kg" : "m²"}`, h: `${ang(v, 2)} ${s}` });
	let per = ph ? v / o.freq : v, hari = ph ? v : v * o.freq;
	if (ph) L.push({ t: "Dosis per pemberian", f: "dosis per hari ÷ kali per hari", s: `${ang(v, 2)} ÷ ${ang(o.freq)}`, h: `${ang(per, 2)} ${s}` }); else L.push({ t: "Dosis per hari", f: "dosis per pemberian × kali per hari", s: `${ang(per, 2)} × ${ang(o.freq)}`, h: `${ang(hari, 2)} ${s}` });
	if (o.maks && per > o.maks + EPS) { C.push(`Dibatasi maksimum ${ang(o.maks)} ${s} per pemberian (hitungan ${ang(per, 2)} ${s}).`); per = o.maks; hari = per * o.freq; }
	if (o.maksHari && hari > o.maksHari + EPS) { C.push(`Dibatasi maksimum ${ang(o.maksHari)} ${s} per hari (hitungan ${ang(hari, 2)} ${s}).`); hari = o.maksHari; per = hari / o.freq; }
	return { per, hari, langkah: L, dibatasi: C };
}
/** Curiga salah koma: dosis ≥ 5× batas atas atau ≤ 1/5 batas bawah rentang referensi. */
export function salahKoma(dosis: number, lo: number, hi: number): string | null {
	if (!(dosis > 0) || !(lo > 0) || !(hi > 0)) return null; const r = dosis / hi, q = lo / dosis;
	if (r >= 5) return `${ang(r, 1)}× di atas batas atas rentang referensi. Periksa letak koma dan satuannya.`; if (q >= 5) return `${ang(q, 1)}× di bawah batas bawah rentang referensi. Periksa letak koma dan satuannya.`; return null;
}

// ---------------------------------------------------------------- racikan
export interface BahanIn { nama: string; /** mg zat aktif per unit (bungkus/kapsul) atau per takaran */ target: number; /** mg zat aktif per tablet/kapsul sumber */ kuat?: number }
export interface BahanOut { nama: string; target: number; total: number; ambil: number | null; utuh: number; pecah: number; langkah: Langkah[]; ingat: string[] }
/** Racikan terbagi (puyer/kapsul): total zat = target × n; jumlah sumber = total ÷ kekuatan. Tidak ada pembulatan tersembunyi. */
export function racikBagi(B: BahanIn[], n: number, unit = "bungkus"): { item: BahanOut[]; galat: string[] } {
	const G: string[] = []; if (!(n > 0) || Math.abs(n - Math.round(n)) > EPS) G.push(`Jumlah ${unit} harus bilangan bulat lebih dari 0.`); if (!B.length) G.push("Belum ada bahan.");
	const item = B.map((b): BahanOut => {
		const L: Langkah[] = [], W: string[] = []; if (!(b.target > 0)) return { nama: b.nama, target: NaN, total: NaN, ambil: null, utuh: 0, pecah: 0, langkah: [], ingat: [`Target per ${unit} belum diisi.`] };
		const total = b.target * n; L.push({ t: "Total zat aktif", f: `target per ${unit} × jumlah ${unit}`, s: `${ang(b.target, 3)} mg × ${n}`, h: `${ang(total, 2)} mg` });
		if (!(b.kuat && b.kuat > 0)) { W.push("Kekuatan sediaan sumber belum diketahui, jumlah sumber tidak dapat dihitung."); return { nama: b.nama, target: b.target, total, ambil: null, utuh: 0, pecah: 0, langkah: L, ingat: W }; }
		const a = total / b.kuat, w = Math.floor(a + EPS), p = a - w < 1e-6 ? 0 : a - w; L.push({ t: "Sediaan sumber", f: "total zat aktif ÷ kekuatan sumber", s: `${ang(total, 2)} mg ÷ ${ang(b.kuat, 3)} mg`, h: `${ang(a, 3)} tablet` });
		if (p > 0 && ![.5, .25, .75].some((x) => Math.abs(p - x) < .005)) W.push(`${ang(a, 3)} tablet tidak bisa diambil dengan membelah. Ubah jumlah ${unit}, kekuatan sumber, atau timbang serbuknya.`); else if (p > 0) W.push(`Perlu ${ang(p, 2)} bagian tablet. Pastikan tablet ini boleh dibelah.`);
		return { nama: b.nama, target: b.target, total, ambil: a, utuh: w, pecah: p, langkah: L, ingat: W };
	});
	return { item, galat: G };
}
/** Jumlah unit terdekat yang membuat semua sumber menjadi kelipatan ½ tablet (hanya saran). */
export function saranUnit(B: BahanIn[], n: number, min = 1, maks = 60): number[] {
	const ok = (k: number) => B.every((b) => { if (!(b.kuat && b.kuat > 0) || !(b.target > 0)) return false; const a = (b.target * k) / b.kuat; return Math.abs(a * 2 - Math.round(a * 2)) < 1e-6; }), R: number[] = [];
	for (let k = min; k <= maks; k++) if (k !== n && ok(k)) R.push(k); return R.sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || a - b).slice(0, 4);
}
/** Racikan cair: tiap bahan dinyatakan mg per takaran; total = mg/takaran × (volume ÷ takaran). */
export function racikCair(B: BahanIn[], takaran: number, volume: number): { item: BahanOut[]; dosis: number; galat: string[] } {
	const G: string[] = []; if (!(takaran > 0)) G.push("Volume per takaran belum diisi."); if (!(volume > 0)) G.push("Volume akhir belum diisi."); const d = volume / takaran;
	if (!G.length && Math.abs(d - Math.round(d)) > 1e-6) G.push(`Volume akhir ${ang(volume)} mL bukan kelipatan takaran ${ang(takaran)} mL.`);
	const r = racikBagi(B, Math.max(1, Math.round(d) || 1), "takaran"); return { item: r.item, dosis: Math.round(d) || 0, galat: [...G, ...r.galat] };
}

// ---------------------------------------------------------------- konversi sediaan cair
/** Massa ↔ volume pada kadar tertentu. */
export const keVolume = (mg: number, mgMl: number) => (mg > 0 && mgMl > 0 ? mg / mgMl : NaN);
export const keMassa = (ml: number, mgMl: number) => (ml > 0 && mgMl > 0 ? ml * mgMl : NaN);

// ---------------------------------------------------------------- spuit oral
export interface Spuit { kap: number; besar: number; kecil: number }
/** Skala umum spuit: 1 mL (0,01), 3 mL (0,1), 5 mL (0,2), 10 mL (0,2), 20 mL (1). */
export const SPUIT: Spuit[] = [{ kap: 1, besar: .1, kecil: .01 }, { kap: 3, besar: .5, kecil: .1 }, { kap: 5, besar: 1, kecil: .2 }, { kap: 10, besar: 1, kecil: .2 }, { kap: 20, besar: 5, kecil: 1 }];
/** Spuit terkecil yang memuat volume dalam satu isapan. */
export const pilihSpuit = (ml: number): Spuit | null => SPUIT.find((s) => ml <= s.kap + EPS) ?? null;
/** Garis skala terdekat dan selisihnya (hanya ketelitian alat; dosis tidak diubah). */
export function keSkala(ml: number, s: Spuit): { garis: number; selisih: number; persen: number } { const g = Math.round(ml / s.kecil) * s.kecil, x = Math.round(g * 1000) / 1000; return { garis: x, selisih: x - ml, persen: ml > 0 ? ((x - ml) / ml) * 100 : 0 }; }

// ---------------------------------------------------------------- jadwal
/** Jam pemberian untuk interval tetap, dimulai dari jam pertama. */
export function jamInterval(mulai: string, iv: number): string[] { const [h, m] = mulai.split(":").map(Number); if (!(iv > 0) || !isFinite(h)) return []; const n = Math.max(1, Math.round(24 / iv)), R: string[] = []; for (let i = 0; i < n; i++) { const t = (((h * 60 + (m || 0) + i * iv * 60) % 1440) + 1440) % 1440; R.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.round(t % 60)).padStart(2, "0")}`); } return R.sort(); }
/** Umur dari tanggal lahir (ISO). null bila tanggal tidak sah atau di masa depan. */
export function umurDari(dob: string, now = new Date()): { th: number; bl: number; hr: number; teks: string } | null {
	const m = dob.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null; const b = new Date(+m[1], +m[2] - 1, +m[3]); if (b.getMonth() !== +m[2] - 1 || b > now || now.getFullYear() - b.getFullYear() > 125) return null;
	let th = now.getFullYear() - b.getFullYear(), bl = now.getMonth() - b.getMonth(), hr = now.getDate() - b.getDate(); if (hr < 0) { bl--; hr += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); } if (bl < 0) { th--; bl += 12; }
	return { th, bl, hr, teks: th >= 2 ? `${th} tahun${th < 18 && bl ? ` ${bl} bulan` : ""}` : th * 12 + bl > 0 ? `${th * 12 + bl} bulan` : `${hr} hari` };
}
