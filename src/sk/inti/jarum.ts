/**
 * Surgical Skills Lab — jarum lengkung sebagai busur kaku. Sikapnya ditentukan pusat busur, arah ke ujung, dan arah maju ujung.
 * Titik di badan jarum memakai jarak busur dari ujung, jadi gerak memutar pada pusatnya tidak menggeser jaringan yang sudah ditembus.
 */
import { D2R, dot, kurang, qBasis, qPutar, satuan, silang, tambah, type Q4, type V3 } from "./angka";

export interface JenisJarum { id: string; t: string; /** panjang busur (mm) */ L: number; /** sudut busur (derajat) */ sudut: number; /** jari-jari kawat */ r: number; ujung: "potongbalik" | "potong" | "bulat" | "tumpul"; k: string }
/** Ukuran latihan. Bentuk ujung mengikuti Campbell-Walsh-Wein ed. 13 dan Oxford Handbook of Ophthalmology ed. 3; bukan daftar produk. */
export const JARUM: JenisJarum[] = [
	{ id: "h26", t: "1/2 lingkaran, 26 mm", L: 26, sudut: 180, r: .42, ujung: "potongbalik", k: "Cukup panjang untuk sekali jalan pada gigitan 5 mm" },
	{ id: "h32", t: "1/2 lingkaran, 32 mm", L: 32, sudut: 180, r: .46, ujung: "potongbalik", k: "Untuk gigitan lebar, misalnya matras vertikal" },
	{ id: "h20", t: "1/2 lingkaran, 20 mm", L: 20, sudut: 180, r: .36, ujung: "potongbalik", k: "Gigitan pendek; luka lebar perlu dua tahap" },
	{ id: "h13", t: "1/2 lingkaran, 13 mm", L: 13, sudut: 180, r: .3, ujung: "potongbalik", k: "Lengkung kecil untuk jahitan di dalam dermis" },
	{ id: "t24", t: "3/8 lingkaran, 24 mm", L: 24, sudut: 135, r: .4, ujung: "potongbalik", k: "Lintasan lebih datar dan dangkal" },
	{ id: "t19", t: "3/8 lingkaran, 19 mm", L: 19, sudut: 135, r: .36, ujung: "potong", k: "Untuk kulit halus; ambil jarum di tengah luka" },
	{ id: "b26", t: "1/2 lingkaran, 26 mm, ujung bulat", L: 26, sudut: 180, r: .4, ujung: "bulat", k: "Meregangkan jaringan, lebih sukar menembus kulit" },
];
/** Jenis ujung jarum untuk lab material. Isinya diparafrasakan dari bab benang dan jarum pada kedua buku; latih = jarum simulator dengan ujung yang sama. */
export interface UjungD { id: JenisJarum["ujung"]; t: string; en: string; d: string; irisan: string; sifat: string[]; pakai: string[]; hati: string[]; ruj: string[]; latih?: string }
export const UJUNG: UjungD[] = [
	{ id: "bulat", t: "Ujung bulat", en: "Taper point", d: "Badan bulat yang mengecil sampai runcing.", irisan: "Bulat, tanpa sisi tajam", sifat: ["Meregangkan jaringan, lalu jaringan menutup lagi di sekeliling benang", "Trauma jaringannya kecil"], pakai: ["Pembuluh darah, mukosa, dan jaringan halus"], hati: ["Lebih sukar menembus kulit dan jaringan parut"], ruj: ["CWW:223"], latih: "b26" },
	{ id: "tumpul", t: "Ujung tumpul", en: "Blunt point", d: "Badan bulat dengan ujung yang tidak runcing.", irisan: "Bulat, ujungnya membulat", sifat: ["Perlu dorongan lebih besar untuk menembus", "Mengurangi risiko tertusuk bagi petugas dan pasien"], pakai: ["Jaringan yang tidak padat, misalnya lemak di bawah kulit"], hati: ["Tidak cocok untuk jaringan padat"], ruj: ["CWW:223"] },
	{ id: "potong", t: "Ujung potong", en: "Conventional cutting", d: "Penampang segitiga, sisi tajamnya di lengkung dalam.", irisan: "Segitiga, sudut tajam menghadap ke dalam lengkung", sifat: ["Mudah melewati jaringan padat dan parut", "Trauma jaringannya lebih besar daripada ujung bulat"], pakai: ["Kulit"], hati: ["Memotong searah tarikan, jadi tepi bisa tersayat bila jarum ditarik ke atas"], ruj: ["CWW:223"], latih: "t19" },
	{ id: "potongbalik", t: "Ujung potong balik", en: "Reverse cutting", d: "Penampang segitiga, sisi tajamnya di lengkung luar.", irisan: "Segitiga, sudut tajam menghadap ke luar lengkung", sifat: ["Mencegah jaringan tersayat tanpa sengaja saat jarum ditarik", "Lubangnya sedikit lebih besar daripada ujung potong biasa"], pakai: ["Jahitan penopang pada penutupan dinding perut yang sulit", "Kulit latihan di simulator ini"], hati: ["Tetap ikuti lengkungnya; menarik lurus melebarkan lubang"], ruj: ["CWW:223"], latih: "h26" },
];
/** Lengkung jarum yang bisa dibandingkan di penampil 3D. */
export const LENGKUNG: [number, string, string][] = [[135, "3/8", "Lintasannya lebih datar; perlu ruang lebih lebar untuk memutar"], [180, "1/2", "Lengkung yang paling banyak dipakai di simulator ini"], [225, "5/8", "Untuk ruang yang dalam dan sempit, misalnya dasar panggul"]];
export const jenisJarum = (id: string) => JARUM.find((x) => x.id === id) ?? JARUM[0];

export class Jarum {
	readonly R: number; readonly L: number; C: V3 = [0, 0, 0]; /** pusat ke ujung */ e1: V3 = [1, 0, 0]; /** arah maju ujung */ e2: V3 = [0, 1, 0];
	constructor(readonly j: JenisJarum) { this.L = j.L; this.R = j.L / (j.sudut * D2R); }
	/** Titik di badan jarum, u milimeter di belakang ujung (sepanjang busur). */
	titik(u: number, o: V3 = [0, 0, 0]): V3 { const a = -u / this.R, c = Math.cos(a) * this.R, s = Math.sin(a) * this.R, { C, e1, e2 } = this; o[0] = C[0] + e1[0] * c + e2[0] * s; o[1] = C[1] + e1[1] * c + e2[1] * s; o[2] = C[2] + e1[2] * c + e2[2] * s; return o; }
	/** Arah maju di titik u. */
	singgung(u: number): V3 { const a = -u / this.R, c = Math.cos(a), s = Math.sin(a), { e1, e2 } = this; return [e2[0] * c - e1[0] * s, e2[1] * c - e1[1] * s, e2[2] * c - e1[2] * s]; }
	/** Arah dari pusat busur ke titik u. */
	jari(u: number): V3 { const a = -u / this.R, c = Math.cos(a), s = Math.sin(a), { e1, e2 } = this; return [e1[0] * c + e2[0] * s, e1[1] * c + e2[1] * s, e1[2] * c + e2[2] * s]; }
	get ujung(): V3 { return this.titik(0); }
	get pangkal(): V3 { return this.titik(this.L); }
	/** Tegak lurus bidang jarum. */
	get n(): V3 { return silang(this.e1, this.e2); }
	letak(C: V3, e1: V3, e2: V3) { this.C = [...C]; this.e1 = satuan(e1); const d = dot(e2, this.e1); this.e2 = satuan([e2[0] - this.e1[0] * d, e2[1] - this.e1[1] * d, e2[2] - this.e1[2] * d], [0, 1, 0]); }
	/** Sikap busur umum: E titik masuk, D arah jalan, Z arah dari lintasan ke pusat busur, beta kemiringan masuk terhadap D, th sudut ujung (0 = titik terjauh dari pusat). */
	busur(E: V3, D: V3, Z: V3, beta: number, th: number) { const R = this.R, sb = Math.sin(beta) * R, cb = Math.cos(beta) * R, s = Math.sin(th), c = Math.cos(th); this.letak([E[0] + D[0] * sb + Z[0] * cb, E[1] + D[1] * sb + Z[1] * cb, E[2] + D[2] * sb + Z[2] * cb], [D[0] * s - Z[0] * c, D[1] * s - Z[1] * c, D[2] * s - Z[2] * c], [D[0] * c + Z[0] * s, D[1] * c + Z[1] * s, D[2] * c + Z[2] * s]); }
	salin(b: Jarum) { this.C = [...b.C]; this.e1 = [...b.e1]; this.e2 = [...b.e2]; }
	/** Antara dua sikap; dipakai untuk membagi gerak satu bingkai menjadi sublangkah. */
	campur(a: Jarum, b: Jarum, t: number) { const m = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; /* pusat dipulihkan dari ujung supaya ujung bergerak mulus */ const e1 = satuan(m(a.e1, b.e1)), e2 = m(a.e2, b.e2), T = m(a.titik(0), b.titik(0)); this.letak([0, 0, 0], e1, e2); this.C = [T[0] - this.e1[0] * this.R, T[1] - this.e1[1] * this.R, T[2] - this.e1[2] * this.R]; }
	/** Geser seluruh jarum. */
	pindah(d: V3) { this.C = tambah(this.C, d); }
	/** Letakkan jarum sehingga titik u berada di G dengan arah maju t dan pusat ke arah k. */
	pasang(u: number, G: V3, t: V3, k: V3) { const T = satuan(t), q = dot(k, T), K = satuan([k[0] - T[0] * q, k[1] - T[1] * q, k[2] - T[2] * q], [0, 0, 1]), a = u / this.R, c = Math.cos(a), s = Math.sin(a), jr: V3 = [-K[0], -K[1], -K[2]]; /* jr = pusat → titik u; putar maju sebesar a untuk ke ujung */ const e1: V3 = [jr[0] * c + T[0] * s, jr[1] * c + T[1] * s, jr[2] * c + T[2] * s], e2: V3 = [T[0] * c - jr[0] * s, T[1] * c - jr[1] * s, T[2] * c - jr[2] * s]; this.letak([G[0] + K[0] * this.R, G[1] + K[1] * this.R, G[2] + K[2] * this.R], e1, e2); }
	/** Titik badan jarum terdekat dari p. */
	dekat(p: V3): { u: number; d: number } { let b = { u: 0, d: 1e9 }; for (let u = 0; u <= this.L; u += .5) { const q = this.titik(u, T9), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d < b.d) b = { u, d }; } return b; }
}
const T9: V3 = [0, 0, 0];

// ================================================================ alat genggam
/** Sikap alat: p titik kerja (tengah rahang), q orientasi dengan +X dari engsel ke ujung, buka 0..1. */
export interface Sikap { p: V3; q: Q4; buka: number }
/** Needle holder menjepit jarum di titik u. `arah` arah gagang yang disukai (ke tangan operator), `naik` kemiringan gagang. */
export function sikapPegang(J: Jarum, u: number, arah: V3, naik: number): Sikap {
	const G = J.titik(u), t = J.singgung(u), N = J.n, s = dot(N, arah) >= 0 ? 1 : -1, h = satuan([N[0] * s * Math.cos(naik), N[1] * s * Math.cos(naik), N[2] * s * Math.cos(naik) + Math.sin(naik)]), X: V3 = [-h[0], -h[1], -h[2]], q = dot(t, X); let Z = satuan([t[0] - X[0] * q, t[1] - X[1] * q, t[2] - X[2] * q]); if (Z[2] < 0) Z = [-Z[0], -Z[1], -Z[2]]; const Y = silang(Z, X); return { p: G, q: qBasis(X, Y, Z), buka: .06 };
}
/** Sikap alat bebas: ujung di p, gagang ke arah mendatar `az` (radian) dan naik `naik`, diputar `gulung` pada sumbunya. */
export function sikapBebas(p: V3, az: number, naik: number, gulung = 0, buka = .3): Sikap { const X: V3 = [-Math.cos(az) * Math.cos(naik), -Math.sin(az) * Math.cos(naik), -Math.sin(naik)], Y0 = satuan(silang([0, 0, 1], X), [0, 1, 0]), Z0 = silang(X, Y0), c = Math.cos(gulung), s = Math.sin(gulung), Y: V3 = [Y0[0] * c + Z0[0] * s, Y0[1] * c + Z0[1] * s, Y0[2] * c + Z0[2] * s], Z = silang(X, Y); return { p: [...p], q: qBasis(X, Y, Z), buka }; }
export const sumbuX = (s: Sikap): V3 => qPutar(s.q, [1, 0, 0]);
export const beda = (a: V3, b: V3) => kurang(a, b);
