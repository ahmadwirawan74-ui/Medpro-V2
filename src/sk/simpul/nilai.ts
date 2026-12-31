/** Surgical Skills Lab — penilaian simpul berbasis aturan: susunan lilitan dibaca dari tali, bukan dari urutan tombol. */
import type { SimpulD } from "./gerak";
import { namaSimpul, type LilitS } from "./tali";

export type ModeS = "demo" | "pandu" | "bebas";
export interface CatatS { salahPegang: number; keluarJalur: number; contoh: number; urung: number; kosong: number; waktu: number }
export interface ButirS { id: string; t: string; n: number; b: number; ukur: string; saran: string }
export interface NilaiS { total: number; nama: string; benar: boolean; butir: ButirS[]; sebab: string }
const jepit = (v: number) => Math.max(0, Math.min(1, v)), k = (n: number, t: string) => `${n} ${t}`;
export function nilaiSimpul(S: SimpulD, L: LilitS[], m: ModeS, c: CatatS): NilaiS {
	const nama = namaSimpul(L), nenek = S.id === "nenek", cocok = S.L.length ? S.L.filter((q, i) => L[i]?.n === q.n).length / S.L.length : 0, pas = L.slice(1).map((q, i) => (nenek ? q.a === L[i].a : q.a !== L[i].a)), arah = L.length < 2 ? 0 : pas.filter(Boolean).length / pas.length, benar = nama === S.hasil && cocok === 1, rata = L.length ? L.reduce((a, q) => a + q.r, 0) / L.length : 0, searah = pas.findIndex((q) => !q);
	const B: ButirS[] = m === "pandu" ? [
		{ id: "jalur", t: "Mengikuti jalur", b: 40, n: jepit(1 - c.keluarJalur * .12), ukur: c.keluarJalur ? `keluar jalur ${c.keluarJalur} kali` : "selalu di jalur", saran: "Gerakkan pelan mengikuti panah, terutama saat ujung masuk ke lubang." },
		{ id: "pegang", t: "Untai yang benar", b: 20, n: jepit(1 - c.salahPegang * .25), ukur: c.salahPegang ? k(c.salahPegang, "kali salah pegang") : "selalu tepat", saran: "Lihat warna ujung yang berlingkar kuning sebelum memegang." },
		{ id: "urung", t: "Tanpa mengulang langkah", b: 15, n: jepit(1 - c.urung * .2), ukur: c.urung ? k(c.urung, "langkah diulang") : "tidak ada", saran: "Baca arahannya dulu, lalu gerakkan sampai tahapnya selesai." },
		{ id: "mandiri", t: "Tanpa melihat contoh", b: 25, n: jepit(1 - c.contoh * .25), ukur: c.contoh ? `contoh diputar ${c.contoh} kali` : "tanpa contoh", saran: "Coba selesaikan satu lilitan penuh dari ingatan, lalu lanjut ke latihan bebas." },
	] : [
		{ id: "bentuk", t: "Bentuk simpul", b: 35, n: cocok, ukur: nama, saran: S.L[0].n > 1 && L[0]?.n === 1 ? "Lilitan pertama harus masuk lubang dua kali." : L.length < S.L.length ? "Lilitannya belum lengkap." : "Bandingkan jumlah lilitanmu dengan contoh." },
		{ id: "arah", t: "Arah bergantian", b: 25, n: arah, ukur: L.length < 2 ? "belum ada lilitan kedua" : pas.every(Boolean) ? (nenek ? "searah, sesuai contoh" : "selalu berlawanan") : `lilitan ${searah + 2} searah dengan lilitan ${searah + 1}`, saran: "Ujung yang sama harus lewat depan lagi dari sisi seberangnya. Kalau lewat belakang, hasilnya simpul nenek." },
		{ id: "imbang", t: "Tarikan seimbang", b: 20, n: jepit(rata), ukur: `${Math.round(rata * 100)}%`, saran: "Tarik kedua ujung bersamaan dan mendatar. Tarikan satu sisi membuat simpul mudah meluncur." },
		{ id: "kosong", t: "Tiap tarikan berisi lilitan", b: 10, n: jepit(1 - c.kosong * .34), ukur: c.kosong ? `${c.kosong} tarikan tanpa lilitan` : "semua berisi", saran: "Pastikan ujungnya sudah masuk ke lubang sebelum ditarik; bersilang saja belum menjadi lilitan." },
		{ id: "mandiri", t: "Mandiri", b: 10, n: jepit(1 - c.contoh * .35 - c.urung * .12), ukur: c.contoh || c.urung ? [c.contoh ? `contoh ${c.contoh} kali` : "", c.urung ? `urung ${c.urung} kali` : ""].filter(Boolean).join(", ") : "tanpa bantuan", saran: "Ulangi sampai bisa tanpa contoh dan tanpa mengurungkan." },
	];
	const jm = B.reduce((a, q) => a + q.b, 0); let total = Math.round((B.reduce((a, q) => a + q.n * q.b, 0) / jm) * 100); if (m === "bebas" && !benar) total = Math.min(total, 59); if (!L.length) total = 0;
	const sebab = !L.length ? "Belum ada lilitan yang terkunci." : benar ? S.id === "nenek" ? "Ini simpul yang harus dihindari: kedua lilitannya searah sehingga mudah tergelincir." : "Susunan lilitannya sesuai." : nama === "simpul nenek" ? "Lilitan kedua searah dengan yang pertama, jadi terbentuk simpul nenek." : nama === "satu lilitan" || nama === "lilitan ganda" ? "Satu lilitan saja belum mengunci. Tambahkan lilitan dengan arah berlawanan." : `Yang terbentuk ${nama}, sedangkan latihan ini meminta ${S.hasil}.`;
	return { total, nama, benar, butir: B, sebab };
}
