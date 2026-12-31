/** Surgical Skills Lab — luka latihan. Bentuk dibuat dari parameter dan benih, jadi skenario yang sama bisa dimainkan ulang persis. Bukan model luka klinis. */
import { acak, D2R, jepit, satuan2, type V2 } from "./angka";

export type Bentuk = "lurus" | "lengkung" | "zigzag" | "takberaturan" | "v" | "l" | "bulat" | "ganda";
export type Bahan = "silikon" | "kulit" | "lunak" | "elastis";
export interface Garis { /** garis tengah luka, milimeter */ k: V2[]; /** lingkaran tertutup: bagian tengahnya hilang */ tutup: boolean; /** celah terlebar */ g: number; /** titik yang bersudut */ sudut: number[]; /** panjang */ L: number }
export interface Skenario { bentuk: Bentuk; benih: number; /** panjang (mm) */ pjg: number; /** celah (mm) */ celah: number; /** arah (derajat) */ arah: number; bahan: Bahan; /** tepi: 0 rata, 1 bergerigi */ tepi: number; lokasi: string }

export const BENTUK: Record<Bentuk, { t: string; k: string }> = {
	lurus: { t: "Lurus", k: "Dasar untuk semua teknik" }, lengkung: { t: "Melengkung", k: "Arah gigitan ikut berputar" }, zigzag: { t: "Zigzag", k: "Tiap ruas punya arah sendiri" }, takberaturan: { t: "Tidak beraturan", k: "Tepi berkelok, mulai dari titik yang pasti cocok" },
	v: { t: "Bentuk V", k: "Ujung lipatan ditahan jahitan sudut" }, l: { t: "Bentuk L", k: "Sudut dijahit lebih dulu" }, bulat: { t: "Melingkar", k: "Jahitan keliling mengecilkan lubang" }, ganda: { t: "Beberapa luka", k: "Tentukan urutannya sendiri" },
};
export const BAHAN: Record<Bahan, { t: string; k: string; /** lentur saat ditarik, lentur dasar, tahanan tusuk (mm lekuk), gesek */ m: [number, number, number, number] }> = {
	silikon: { t: "Bantalan silikon", k: "Kenyal dan cepat kembali ke bentuk awal", m: [6, 200, 1, .5] }, kulit: { t: "Kulit virtual", k: "Lebih lentur, tepi sedikit membuka", m: [8, 260, 1.25, .42] }, lunak: { t: "Jaringan lunak ilustratif", k: "Mudah terseret, perlu gerak halus", m: [14, 380, .7, .3] }, elastis: { t: "Bahan sangat elastis", k: "Menarik balik lebih kuat, simpul pertama mudah longgar", m: [4, 130, 1.1, .48] },
};
/** Lokasi hanya untuk latar latihan; tidak mengubah anjuran klinis. */
export const LOKASI = ["Lengan bawah", "Punggung tangan", "Tungkai bawah", "Punggung", "Dahi", "Bahu"];

const panjangG = (k: V2[], tutup: boolean) => { let s = 0; for (let i = 1; i < k.length + (tutup ? 1 : 0); i++) { const a = k[i - 1], b = k[i % k.length]; s += Math.hypot(a[0] - b[0], a[1] - b[1]); } return s; };
const garis = (k: V2[], g: number, sudut: number[] = [], tutup = false): Garis => ({ k, tutup, g, sudut, L: panjangG(k, tutup) });
/** Lengkung halus melalui titik kendali. */
function licin(P: V2[], n: number): V2[] { const O: V2[] = [], m = P.length - 1; for (let i = 0; i <= n; i++) { const u = (i / n) * m, j = Math.min(m - 1, Math.floor(u)), t = u - j, p = (q: number) => P[jepit(q, 0, m)], [a, b, c, d] = [p(j - 1), p(j), p(j + 1), p(j + 2)], f = (x: 0 | 1) => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t); O.push([f(0), f(1)]); } return O; }
const lurus = (a: V2, b: V2, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as V2);

export function buatLuka(s: Skenario): Garis[] {
	const r = acak(s.benih), L = s.pjg, h = L / 2, th = s.arah * D2R, c = Math.cos(th), n = Math.sin(th), put = (p: V2): V2 => [p[0] * c - p[1] * n, p[0] * n + p[1] * c], G = s.celah;
	/** Tepi bergerigi: simpangan kecil yang sama untuk kedua sisi, jadi tepinya tetap berpasangan. */
	const kasar = (k: V2[], sudut: number[]) => { if (!s.tepi) return k; const f1 = r() * 6, f2 = r() * 6; return k.map((p, i) => { if (!i || i === k.length - 1 || sudut.includes(i)) return p; const a = k[i - 1], b = k[i + 1], t = satuan2([b[0] - a[0], b[1] - a[1]]), u = i / k.length, w = s.tepi * (Math.sin(u * 19 + f1) * .55 + Math.sin(u * 41 + f2) * .35); return [p[0] - t[1] * w, p[1] + t[0] * w] as V2; }); };
	let O: Garis[] = [];
	if (s.bentuk === "lurus") O = [garis(lurus([-h, 0], [h, 0], 40), G)];
	else if (s.bentuk === "lengkung") { const b = L * (.16 + r() * .08), t = r() < .5 ? -1 : 1; O = [garis(licin([[-h, -b * .5 * t], [-h * .5, b * .28 * t], [0, b * .5 * t], [h * .5, b * .28 * t], [h, -b * .5 * t]], 44), G)]; }
	else if (s.bentuk === "zigzag") { const m = 3 + Math.floor(r() * 2), a = 4 + r() * 2.5, P: V2[] = Array.from({ length: m + 1 }, (_, i) => [-h + (L * i) / m, i % 2 ? a : -a] as V2), K: V2[] = [P[0]], S: number[] = []; for (let i = 0; i < m; i++) { K.push(...lurus(P[i], P[i + 1], 12).slice(1)); if (i < m - 1) S.push(K.length - 1); } O = [garis(K, G, S)]; }
	else if (s.bentuk === "takberaturan") { const m = 6, P: V2[] = Array.from({ length: m + 1 }, (_, i) => [-h + (L * i) / m, i && i < m ? (r() - .5) * 11 : (r() - .5) * 4] as V2); O = [garis(licin(P, 46), G)]; }
	else if (s.bentuk === "v") { const q = (52 + r() * 16) * D2R, a = L * .52, K = [...lurus([-Math.sin(q / 2) * a, Math.cos(q / 2) * a * .5], [0, -Math.cos(q / 2) * a * .5], 20), ...lurus([0, -Math.cos(q / 2) * a * .5], [Math.sin(q / 2) * a, Math.cos(q / 2) * a * .5], 20).slice(1)]; O = [garis(K, G, [20])]; }
	else if (s.bentuk === "l") { const a = L * .55, b = L * .45; O = [garis([...lurus([-a * .62, -b * .42], [a * .38, -b * .42], 20), ...lurus([a * .38, -b * .42], [a * .38, b * .58], 18).slice(1)], G, [20])]; }
	else if (s.bentuk === "bulat") { const j = L / 2, e = 1 + (r() - .5) * .16, m = 40; O = [garis(Array.from({ length: m }, (_, i) => { const q = (i / m) * Math.PI * 2; return [Math.cos(q) * j * e, (Math.sin(q) * j) / e] as V2; }), 0, [], true)]; }
	else { const p = L * .42; O = [garis(lurus([-p - 7, 11], [-7 + p * .1, 14], 18), G), garis(lurus([2, -4], [2 + p, -1], 18), G * .9), garis(lurus([-p * .8, -15], [-p * .1, -18], 14), G * .8)]; }
	return O.map((x) => garis(kasar(x.k, x.sudut).map(put), x.g, x.sudut, x.tutup));
}

/** Titik terdekat pada garis luka: jarak bertanda (positif di kiri arah garis), panjang dari ujung, titik, dan arah singgung. */
export interface Dekat { d: number; s: number; p: V2; t: V2; i: number; u: number }
export function dekatGaris(g: Garis, x: number, y: number): Dekat {
	const K = g.k, m = K.length - (g.tutup ? 0 : 1); let b: Dekat = { d: 1e9, s: 0, p: [0, 0], t: [1, 0], i: 0, u: 0 }, B = 1e9, S = 0;
	for (let i = 0; i < m; i++) { const a = K[i], c = K[(i + 1) % K.length], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1e-9, u = jepit(((x - a[0]) * dx + (y - a[1]) * dy) / (l * l), 0, 1), px = a[0] + dx * u, py = a[1] + dy * u, q = Math.hypot(x - px, y - py); if (q < B - 1e-9) { B = q; const k = dx * (y - a[1]) - dy * (x - a[0]); b = { d: k >= 0 ? q : -q, s: S + l * u, p: [px, py], t: [dx / l, dy / l], i, u }; } S += l; }
	return b;
}
/** Titik dan arah pada jarak s dari ujung awal. */
export function padaGaris(g: Garis, s: number): { p: V2; t: V2 } { const K = g.k, m = K.length - (g.tutup ? 0 : 1); let S = 0; const z = g.tutup ? ((s % g.L) + g.L) % g.L : jepit(s, 0, g.L); for (let i = 0; i < m; i++) { const a = K[i], c = K[(i + 1) % K.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (S + l >= z || i === m - 1) { const u = l ? jepit((z - S) / l, 0, 1) : 0; return { p: [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u], t: satuan2([c[0] - a[0], c[1] - a[1]]) }; } S += l; } return { p: K[0], t: [1, 0] }; }
/** Celah di sepanjang luka: nol di ujung, terlebar di tengah. */
export const celahDi = (g: Garis, s: number) => (g.tutup ? 0 : g.g * Math.sqrt(Math.max(0, 1 - (2 * s / g.L - 1) ** 2)));

/** Kode pendek supaya skenario bisa dibagikan dan dimainkan ulang. */
const KB: Bentuk[] = ["lurus", "lengkung", "zigzag", "takberaturan", "v", "l", "bulat", "ganda"], KH: Bahan[] = ["silikon", "kulit", "lunak", "elastis"];
export const kodeSkenario = (s: Skenario) => `${KB.indexOf(s.bentuk)}${KH.indexOf(s.bahan)}${Math.round(s.pjg).toString(36).padStart(2, "0")}${Math.round(s.celah * 4).toString(36).padStart(2, "0")}${Math.round((s.arah + 90) / 5).toString(36).padStart(2, "0")}${Math.round(s.tepi * 9)}${Math.max(0, LOKASI.indexOf(s.lokasi))}${s.benih.toString(36)}`.toUpperCase();
export function dariKode(k: string): Skenario | null { const q = k.trim().toLowerCase(); if (!/^[0-7][0-3][0-9a-z]{6}[0-9][0-5][0-9a-z]{1,7}$/.test(q)) return null; const n = (a: number, b: number) => parseInt(q.slice(a, b), 36), pj = n(2, 4), c = n(4, 6) / 4, a = n(6, 8) * 5 - 90, bn = parseInt(q.slice(10), 36); if (pj < 12 || pj > 60 || c > 10 || Math.abs(a) > 90 || bn > 4294967295) return null; return { bentuk: KB[+q[0]], bahan: KH[+q[1]], pjg: pj, celah: c, arah: a, tepi: +q[8] / 9, lokasi: LOKASI[+q[9]], benih: bn }; }
/** Skenario acak menurut tingkat kesulitan 1 sampai 5. */
export function skenarioAcak(benih: number, sulit: number): Skenario { const r = acak(benih ^ 0x5bd1e995), P: Bentuk[][] = [["lurus"], ["lurus", "lengkung"], ["lengkung", "zigzag", "takberaturan"], ["takberaturan", "zigzag", "v", "l"], ["v", "l", "bulat", "ganda", "takberaturan"]], q = jepit(Math.round(sulit), 1, 5), B = P[q - 1], b = B[Math.floor(r() * B.length)], H: Bahan[] = q < 2 ? ["silikon"] : q < 4 ? ["silikon", "kulit"] : ["kulit", "lunak", "elastis"]; return { bentuk: b, benih: benih >>> 0, pjg: b === "bulat" ? 13 + Math.round(r() * 5) : 26 + Math.round(r() * (6 + q * 3)), celah: 2.5 + Math.round(r() * q * 2) / 4 + q * .25, arah: q < 2 ? 0 : Math.round(((r() - .5) * q * 26) / 5) * 5, bahan: H[Math.floor(r() * H.length)], tepi: q < 3 ? 0 : Math.round(r() * 5) / 9, lokasi: LOKASI[Math.floor(r() * LOKASI.length)] }; }
