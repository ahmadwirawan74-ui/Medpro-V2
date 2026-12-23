/** Aturan pengulangan. Murni. Hanya menghasilkan tanggal di rentang yang diminta, tidak pernah seluruh rangkaian. */
import { dariNo, hariDlmBulan, hariKe, noHari, p2, tambah, type Tgl } from "./waktu";

export interface Aturan {
	/** d hari, w minggu, m bulan, y tahun, p pola siklus */
	f: "d" | "w" | "m" | "y" | "p"; n: number;
	/** hari dalam minggu (0 = Minggu) untuk f = w */ wd?: number[];
	/** minggu ke- (1…5, −1 terakhir) dan hari, untuk f = m */ pos?: [number, number];
	/** siklus hari: 1 = ada, 0 = tidak, untuk f = p */ pola?: number[];
	/** tanggal akhir (termasuk) */ sd?: Tgl; /** jumlah kejadian */ c?: number;
	/** tanggal 29–31 di bulan yang lebih pendek: hari terakhir (bawaan) atau dilewati */ pdk?: "akhir" | "lewati";
	/** lewati tanggal yang ada jaga malam */ kec?: "malam";
}
const BATAS = 5000;
const tglPos = (y: number, m: number, k: number, wd: number): number => { const nd = hariDlmBulan(y, m), w1 = hariKe(`${String(y).padStart(4, "0")}-${p2(m)}-01`); if (k > 0) { const t = 1 + ((wd - w1 + 7) % 7) + (k - 1) * 7; return t <= nd ? t : 0; } const wl = hariKe(`${String(y).padStart(4, "0")}-${p2(m)}-${p2(nd)}`); return nd - ((wl - wd + 7) % 7); };

/** Tanggal kejadian di [dari, sampai]. `ex` = tanggal yang dikecualikan (tetap dihitung dalam `c`). */
export function kembang(mulai: Tgl, a: Aturan, dari: Tgl, sampai: Tgl, ex?: string[]): Tgl[] {
	const out: Tgl[] = [], akhir = a.sd && a.sd < sampai ? a.sd : sampai; if (akhir < mulai || akhir < dari) return out;
	const X = ex?.length ? new Set(ex) : null, n = Math.max(1, Math.floor(a.n) || 1), s0 = noHari(mulai), A = noHari(dari), Z = noHari(akhir);
	const ada = (d: Tgl) => { if (d >= dari && d <= akhir && !X?.has(d)) out.push(d); };
	if (a.f === "d") {
		let k = Math.max(0, Math.ceil((A - s0) / n)); const kz = Math.min(Math.floor((Z - s0) / n), a.c ? a.c - 1 : Infinity);
		for (let g = 0; k <= kz && g < BATAS; k++, g++) ada(dariNo(s0 + k * n)); return out;
	}
	if (a.f === "p") {
		const P = a.pola?.length ? a.pola : [1], L = P.length, isi = P.filter(Boolean).length; if (!isi) return out;
		let i = Math.max(0, A - s0), c = Math.floor(i / L) * isi; for (let q = 0; q < i % L; q++) if (P[q]) c++;
		for (let g = 0; s0 + i <= Z && g < BATAS; i++, g++) if (P[i % L]) { c++; if (a.c && c > a.c) break; ada(dariNo(s0 + i)); } return out;
	}
	if (a.f === "w") {
		const W = [...new Set(a.wd?.length ? a.wd : [hariKe(mulai)])].map((w) => (w + 6) % 7).sort((x, y) => x - y), sen = s0 - ((hariKe(mulai) + 6) % 7), lewat = W.filter((w) => sen + w < s0).length;
		let k = Math.max(0, Math.floor((A - sen) / 7 / n)); 
		for (let g = 0; g < BATAS; k++, g++) { const b = sen + k * n * 7; if (b > Z) break; for (let i = 0; i < W.length; i++) { const h = b + W[i]; if (h < s0) continue; if (a.c && k * W.length + i - lewat >= a.c) return out; if (h > Z) return out; ada(dariNo(h)); } }
		return out;
	}
	// bulan & tahun
	const y0 = +mulai.slice(0, 4), m0 = +mulai.slice(5, 7), t0 = +mulai.slice(8, 10), langkah = a.f === "y" ? 12 * n : n, buat = (k: number): Tgl | null => { const t = y0 * 12 + m0 - 1 + k * langkah, y = Math.floor(t / 12), m = (t % 12) + 1; let h: number; if (a.pos) h = tglPos(y, m, a.pos[0], a.pos[1]); else { const nd = hariDlmBulan(y, m); h = t0 <= nd ? t0 : a.pdk === "lewati" ? 0 : nd; } if (!h) return null; const d = `${String(y).padStart(4, "0")}-${p2(m)}-${p2(h)}`; return d < mulai ? null : d; };
	// tanpa jumlah: langsung lompat ke bulan yang diminta; dengan jumlah: hitung dari awal agar urutannya benar
	const dt = (+dari.slice(0, 4) - y0) * 12 + +dari.slice(5, 7) - m0; let k = a.c ? 0 : Math.max(0, Math.floor(dt / langkah)), c = 0;
	for (let g = 0; g < BATAS; k++, g++) { const t = y0 * 12 + m0 - 1 + k * langkah; if (`${String(Math.floor(t / 12)).padStart(4, "0")}-${p2((t % 12) + 1)}` > akhir.slice(0, 7)) break; const d = buat(k); if (!d) continue; c++; if (a.c && c > a.c) break; if (d > akhir) break; ada(d); }
	return out;
}
/** Kejadian terakhir sebuah rangkaian yang berujung, atau null bila tanpa akhir. */
export const terakhir = (mulai: Tgl, a: Aturan): Tgl | null => { if (!a.sd && !a.c) return null; const L = kembang(mulai, a, mulai, a.sd ?? tambah(mulai, 366 * 60)); return L[L.length - 1] ?? mulai; };
/** Banyaknya kejadian sebelum sebuah tanggal (untuk memecah rangkaian yang memakai jumlah). */
export const sebelum = (mulai: Tgl, a: Aturan, d: Tgl) => (d <= mulai ? 0 : kembang(mulai, { ...a, sd: undefined }, mulai, tambah(d, -1)).length);

const H = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], KE = ["", "pertama", "kedua", "ketiga", "keempat", "kelima"];
export function bacaAturan(a: Aturan, mulai: Tgl): string {
	const n = Math.max(1, a.n || 1); let t = "";
	if (a.f === "d") t = n === 1 ? "setiap hari" : `setiap ${n} hari`;
	else if (a.f === "p") t = `pola ${a.pola?.length ?? 0} hari (${(a.pola ?? []).map((x) => (x ? "●" : "○")).join("")})`;
	else if (a.f === "w") { const W = [...(a.wd?.length ? a.wd : [hariKe(mulai)])].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7)), s = W.join(); t = s === "1,2,3,4,5" ? "setiap hari kerja" : s === "6,0" ? "setiap akhir pekan" : s === "1,2,3,4,5,6" ? "setiap Senin sampai Sabtu" : W.length === 7 ? "setiap hari" : `setiap ${W.map((w) => H[w]).join(", ")}`; if (n > 1) t = `${t.replace("setiap ", "")} tiap ${n} minggu`; }
	else { const per = a.f === "y" ? (n === 1 ? "setiap tahun" : `setiap ${n} tahun`) : n === 1 ? "setiap bulan" : `setiap ${n} bulan`; t = a.pos ? `${H[a.pos[1]]} ${a.pos[0] < 0 ? "terakhir" : KE[a.pos[0]]} ${per}` : `tanggal ${+mulai.slice(8, 10)}${a.f === "y" ? " " + ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][+mulai.slice(5, 7) - 1] : ""} ${per}`; if (!a.pos && +mulai.slice(8, 10) > 28) t += a.pdk === "lewati" ? ", bulan pendek dilewati" : ", bulan pendek memakai hari terakhir"; }
	if (a.kec === "malam") t += ", kecuali malam jaga"; if (a.sd) t += `, sampai ${+a.sd.slice(8, 10)}/${+a.sd.slice(5, 7)}/${a.sd.slice(0, 4)}`; if (a.c) t += `, ${a.c} kali`;
	return t;
}
