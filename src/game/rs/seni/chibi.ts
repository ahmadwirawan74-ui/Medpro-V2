/**
 * Karakter chibi Pixel Clinic 9.1 dalam ukuran besar. Bentuk, letak mata, rona pipi, model rambut, dan warna mengikuti sprite dunia
 * (src/game/engine/04b_char5.js), hanya digambar lebih halus supaya bisa dipakai sebagai potret dan pasien di ruang periksa.
 * Satuan gambar = satu piksel sprite dunia; titik (0,0) = tengah kedua mata. Baris sprite ke-R ada di y = R − 9,5.
 */
import { berbatas, campur, el, kapsul, kotak, type Lukis } from "./raster";
import type { Mimik } from "./wajah";

/** satu satuan gambar pada potret skala 1 */ const PX = 6;
export const GELAP = "#2a1c24";
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (c: number[]) => "#" + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
/** Terangkan (+) atau gelapkan (−) warna, rumus yang sama dengan mesin game. */
export const nada = (c: string, a: number): string => hex(rgb(c).map((x) => (a >= 0 ? x + (255 - x) * a : x * (1 + a))));
const garisDari = (c: string) => campur(GELAP, nada(c, -0.62), 0.45);

export interface Pakaian { atas: string; bawah: string; sepatu: string; panjang?: boolean; jas?: string; dalam?: string; dasi?: string; kupu?: string; tepi?: string; steto?: boolean; ritsleting?: string; leherV?: boolean; titik?: string; motif?: string; kerah?: string; rok?: boolean; tudung?: boolean; garis?: string; kancing?: boolean }
export interface Tokoh { kulit: string; rambut: string; gaya: string; baju: Pakaian; anak?: boolean; tua?: boolean; kacamata?: boolean; kumis?: boolean; jenggot?: boolean; topi?: string; gemuk?: number }

/** Kuas dengan satuan sprite: isi datar bergaris tepi, bayangan di kanan-bawah, sorotan di kiri-atas. */
export class Kuas {
	/** `tebal` = tebal garis tepi dalam satuan gambar (0,34 = sepertiga piksel sprite) */
	constructor(readonly L: Lukis, public x: number, public y: number, readonly U: number, readonly tebal = 0.34, public miring = 0) { this.pakai(); }
	pakai() { this.L.pindah(this.x, this.y, this.U, this.U, this.miring); return this; }
	/** pindah titik asal (satuan sprite) untuk satu blok gambar */
	geser(dx: number, dy: number, f: () => void, miring = 0) { const a = this.x, b = this.y, m = this.miring, c = Math.cos(m), s = Math.sin(m); this.x += (dx * c - dy * s) * this.U; this.y += (dx * s + dy * c) * this.U; this.miring += miring; this.pakai(); f(); this.x = a; this.y = b; this.miring = m; this.pakai(); }
	garis(p: string, w: string, t = this.tebal) { const lebar = Math.max(t, 1.1 / this.U); this.L.isi(berbatas((c) => { c.lineWidth = lebar; c.lineJoin = "round"; c.lineCap = "round"; c.strokeStyle = "#fff"; c.stroke(new Path2D(p)); }, p, lebar / 2), w); return this; }
	isi(p: string, w: string, potong?: string) { this.L.isi(p, w, { potong }); return this; }
	/** bidang utama: garis tepi lalu isi, bayangan sisi kanan-bawah, sorotan kiri-atas */
	bidang(p: string, w: string, o: { garis?: string | false; b?: number; s?: number; tepi?: number; arah?: [number, number]; terang?: number; gelap?: number } = {}) {
		if (o.garis !== false) this.garis(p, o.garis ?? garisDari(w), (o.tepi ?? this.tebal) * 2); this.isi(p, w); const [ax, ay] = o.arah ?? [1, 0.75], b = o.b ?? 0.7, s = o.s ?? 0.36;
		if (b > 0) this.sabit(p, nada(w, o.gelap ?? -0.15), -ax * b, -ay * b); if (s > 0) this.sabit(p, nada(w, o.terang ?? 0.16), ax * s, ay * s); return this;
	}
	/** sisa bidang setelah dikurangi bidang yang sama yang digeser: bulan sabit bayangan atau sorotan */
	sabit(p: string, w: string, dx: number, dy: number) { this.L.isi(berbatas((c) => { const P = new Path2D(p); c.fill(P); c.save(); c.globalCompositeOperation = "destination-out"; c.translate(dx, dy); c.fill(P); c.restore(); }, p), w); return this; }
	/** pola titik atau wajik di dalam satu bidang, digambar sekali jalan */
	pola(p: string, w: string, P: [number, number][], r: number, wajik = false) { this.L.isi(berbatas((c) => { for (const [x, y] of P) { if (wajik) { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); } else { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } } }, p), w, { potong: p }); return this; }
}

// ================================================================= kepala
const MUKA = "M-6,-1.4C-6,-5 -4.4,-6.6 0,-6.6C4.4,-6.6 6,-5 6,-1.4L6,1C6,3.4 4.8,4.7 2.4,4.7L-2.4,4.7C-4.8,4.7 -6,3.4 -6,1Z";
const PONI: Record<string, string> = {
	// tepi bawah poni dari pelipis kanan ke pelipis kiri
	pendek: "L6.1,-0.7C5.9,-2.4 5.6,-3.6 4.6,-4.3C3.4,-4.5 2,-4.1 0.8,-3.4C-0.8,-2.5 -3,-2.3 -5.2,-2.4C-5.8,-1.8 -6,-1.2 -6.1,-0.7L-7,-0.5",
	panjang: "L6,1C6,-1 5.4,-2.6 3.6,-3.4C2.2,-4 1,-4.6 0,-5.4C-1,-4.6 -2.2,-4 -3.6,-3.4C-5.4,-2.6 -6,-1 -6,1L-7,1",
	jabrik: "L6.2,-0.8L5.4,-2.6L4.4,-1.6L3,-3L1.8,-1.7L0.2,-3.2L-1.6,-1.6L-3,-3L-4.6,-1.6L-5.6,-2.8L-6.2,-0.8L-7,-0.6",
	kuncir: "L6.1,-0.8C6,-2.4 5.6,-3.6 4.4,-4.4C3,-4.3 1.6,-3.8 0.2,-3C-1.6,-2.2 -3.6,-1.9 -5.4,-2.1C-5.9,-1.5 -6,-1 -6.1,-0.5L-7,-0.3",
	poni: "L6,3.4C6.1,0.6 6,-1 5.6,-2.2L-5.6,-2.2C-6,-1 -6.1,0.6 -6,3.4L-7.2,3.6",
	cepol: "L6.1,-1.2C5.9,-3 5,-4.4 3,-5C1,-5.4 -1,-5.4 -3,-5C-5,-4.4 -5.9,-3 -6.1,-1.2L-7,-1",
	cepak: "L6.1,-1.4L5.6,-3.6C4,-4.6 -4,-4.6 -5.6,-3.6L-6.1,-1.4L-6.8,-1.4",
	ikal: "L6.4,1.6C5.6,0.6 6.4,-0.8 5.4,-1.8C4.4,-1.4 3.8,-3 2.6,-2.4C1.6,-3.2 0.6,-2.2 -0.4,-2.8C-1.6,-2.2 -2.6,-3.1 -3.6,-2.2C-4.6,-2.6 -5.4,-1.6 -5.6,-0.6C-6.4,0.2 -5.8,1 -6.4,1.8L-7.6,2",
};
const TUDUNG = (x: number, a = -8.7) => `M${-x},-0.6C${-x - 0.4},-6.4 ${-x + 2.4},${a} 0,${a}C${x - 2.4},${a} ${x + 0.4},-6.4 ${x},-0.6`;
const jalurRambut = (g: string): string => g === "ikal" ? "M-7.6,2C-9,1 -8.4,-0.8 -7.8,-1.6C-9,-2.6 -8.4,-4.6 -7.2,-5C-7.4,-7 -5.6,-8 -4.2,-7.6C-3.4,-9.2 -1.2,-9.4 0,-8.6C1.2,-9.4 3.4,-9.2 4.2,-7.6C5.6,-8 7.4,-7 7.2,-5C8.4,-4.6 9,-2.6 7.8,-1.6C8.4,-0.8 9,1 7.6,2" + PONI.ikal + "Z" : (g === "poni" ? TUDUNG(7.2).replace("M-7.2,-0.6", "M-7.2,3.6").replace("7.2,-0.6", "7.2,3.6") : g === "jabrik" ? "M-7,-0.6C-7.4,-3 -7.2,-5 -6.4,-6.2L-6.6,-8.2L-4.4,-7.6L-3.2,-9.6L-1.2,-8.2L0.6,-9.9L2.2,-8.2L4.4,-9.4L5,-7.4L7,-7.6L6.6,-5.4C7.2,-4 7.2,-2 7,-0.6" : g === "cepak" ? TUDUNG(6.8, -7.8) : TUDUNG(7)) + (PONI[g] ?? PONI.pendek) + "Z";
const JILBAB = "M-7.1,-1.6C-7.6,-6.6 -4.6,-8.8 0,-8.8C4.6,-8.8 7.6,-6.6 7.1,-1.6L7,2.4C7,4 6.8,5 6.9,6.4C5,9 2.4,9.8 0,9.8C-2.4,9.8 -5,9 -6.9,6.4C-6.8,5 -7,4 -7,2.4Z", BUKAAN = "M-5.2,-1C-5.2,-4.2 -3.4,-5 0,-5C3.4,-5 5.2,-4.2 5.2,-1L5.1,0.8C5,3.2 3.4,4.3 0,4.3C-3.4,4.3 -5,3.2 -5.1,0.8Z";
const gayaDari = (g: string) => (g === "bob" ? "poni" : g === "sanggul" ? "cepol" : g);

/** Rambut di belakang badan dan kepala. */
export function kepalaBelakang(K: Kuas, T: Tokoh, m: Mimik) {
	const g = gayaDari(T.gaya), h = T.rambut; K.geser(m.dx / PX, m.dy / PX, () => {
		if (g === "panjang") K.bidang("M-6.8,-3C-7.8,2 -7.4,6 -6.4,8.6C-3,9.8 3,9.8 6.4,8.6C7.4,6 7.8,2 6.8,-3Z", nada(h, -0.24), { s: 0 });
		if (g === "poni") K.bidang("M-6.8,-3C-7.4,1 -7.2,3 -6.6,4.4L6.6,4.4C7.2,3 7.4,1 6.8,-3Z", nada(h, -0.24), { s: 0 });
		if (g === "kuncir") { K.bidang("M5.6,-6.4C8.6,-7.4 9.8,-4.6 9.4,-1.4C9.2,1 8.6,3 7.4,4C7.4,1.6 7,-0.4 6.4,-2.2Z", h, { b: 0.8 }); K.garis("M7.6,-4.8C8.4,-3 8.4,-1 8,1", nada(h, 0.24), 0.36); }
		if (g === "cepol") { K.bidang(el(0, -8.6, 2.6, 1.9), h); K.garis("M-1.4,-9.4C-0.6,-10 0.6,-10 1.2,-9.6", nada(h, 0.28), 0.4); }
	});
}

const RONA = "#f39aa8", BIBIRC = "#a8485a";
function mata(K: Kuas, T: Tokoh, m: Mimik, s: -1 | 1, D: string) {
	const lemah = m.asim === s, bu = Math.max(0, Math.min(1, m.mata - (lemah ? 0.3 : 0))), X = s * 3 + m.lx * 0.42, Y = m.ly * 0.3; if (bu < 0.22) { K.garis(`M${s * 3 - 1.15},0.5C${s * 3 - 0.5},1.1 ${s * 3 + 0.5},1.1 ${s * 3 + 1.15},0.5`, "#2b2233", 0.5); return; }
	const e = kotak(X - 1.1, Y - 1.6, 2.2, 3.2, 1), t = -1.75 + (1 - bu) * 2.2; K.isi(e, "#2b2233"); K.isi(kotak(X - 1.1, Y + 0.5, 2.2, 1.2, 0.8), "#4a4880", e); K.isi(el(X, Y + 1.5, 0.7, 0.45), "#7b7cc0", e); K.isi(el(X - 0.35, Y - 0.72, 0.48, 0.58), "#ffffff"); K.isi(el(X + 0.42, Y + 0.72, 0.24, 0.26), "#e8ecff");
	if (m.berkaca) K.isi(el(X, Y + 1.2, 0.62, 0.22), "#aeb4e6", e);
	if (bu < 0.8) { K.isi(`M${s * 3 - 1.7},-2.6L${s * 3 + 1.7},-2.6L${s * 3 + 1.7},${t}L${s * 3 - 1.7},${t}Z`, T.kulit); K.garis(`M${s * 3 - 1.2},${t}L${s * 3 + 1.2},${t}`, "#2b2233", 0.36); }
	if (T.tua || m.mata < 0.6) K.garis(`M${s * 3 - 0.9},2.35C${s * 3 - 0.3},2.6 ${s * 3 + 0.3},2.6 ${s * 3 + 0.9},2.35`, D, 0.28);
}
function alis(K: Kuas, T: Tokoh, m: Mimik, s: -1 | 1) {
	const g = gayaDari(T.gaya), w = g === "hijab" || T.anak ? campur("#4a3a33", T.kulit, 0.1) : campur(nada(T.rambut, -0.15), T.kulit, 0.12), y = -3 - (m.asim === s ? 0 : m.alis * 0.5), c = m.cemas * 0.42, dalam = s * 2.1, luar = s * 4; K.garis(`M${dalam},${y - c}L${luar},${y + c * 0.75}`, w, 0.62);
}
function mulut(K: Kuas, m: Mimik) {
	const a = m.asim * 0.4, G = (p: string, t = 0.46) => K.garis(p, BIBIRC, t), buka = (rx: number, ry: number, y = 3.1) => { const p = el(a, y, rx, ry); K.garis(p, "#7a2f40", 0.42); K.isi(p, "#6b2233"); K.isi(el(a, y + ry * 0.62, rx * 0.72, ry * 0.5), "#e2788a", p); };
	switch (m.mulut) {
		case "senyum": G(`M-1.3,2.7C-0.7,3.6 0.7,3.6 1.3,2.7`); break; case "sedih": G(`M-1,3.35C-0.5,2.75 0.5,2.75 1,3.35`); break; case "a": buka(0.95, 0.8); break; case "e": buka(1.15, 0.5); break; case "o": buka(0.6, 0.72); break; case "batuk": buka(1.1, 1); break; case "aaa": buka(1.5, 1.5, 3.05); break;
		case "meringis": { const p = kotak(-1.4 + a, 2.6, 2.8, 1.05, 0.4); K.garis(p, "#7a2f40", 0.4); K.isi(p, "#fffaf2"); K.garis(`M${-1.3 + a},3.12L${1.3 + a},3.12`, "#c9a7a0", 0.2); for (const x of [-0.7, 0, 0.7]) K.garis(`M${x + a},2.7L${x + a},3.55`, "#c9a7a0", 0.18); break; }
		case "lidah": buka(1, 0.7, 2.9); K.bidang(`M${-0.7 + a},3L${0.7 + a},3L${0.65 + a},4.1C${0.4 + a},4.6 ${-0.4 + a},4.6 ${-0.65 + a},4.1Z`, "#e98595", { b: 0.2, s: 0 }); break;
		case "tarik": G(`M-1.2,3C-0.4,3.1 0.8,3.2 1.5,2.5`); break; default: K.isi(kotak(-0.95 + a, 2.75, 1.9, 0.62, 0.3), BIBIRC); K.isi(kotak(-0.5 + a, 3.02, 1, 0.3, 0.15), "#cf7484");
	}
	if (m.asim) K.garis(`M${m.asim * 1.4},3L${m.asim * 1.7},3.5`, BIBIRC, 0.34);
}
/** Wajah, telinga, rambut depan, jilbab, kacamata, masker, dan topi. */
export type BagianKepala = "dasar" | "raut" | "rambut" | "atas";
/** `hanya` memilih satu lapisan: dasar (kulit, telinga, jilbab), raut (mata dan mulut), rambut (poni), atau atas (alis, kacamata, masker, keringat, topi). */
export function kepalaDepan(K: Kuas, T: Tokoh, m: Mimik, hanya?: BagianKepala) {
	const ada = (b: BagianKepala) => !hanya || hanya === b;
	const g = gayaDari(T.gaya), S = m.pucat ? campur(T.kulit, "#d9d2e4", 0.42) : m.pipi > 0.6 ? campur(T.kulit, "#ff9a8a", 0.12) : T.kulit, D = nada(S, -0.15), h = T.rambut, hD = nada(h, -0.24), hH = nada(h, 0.3), t: Tokoh = { ...T, kulit: S };
	K.geser(m.dx / PX, m.dy / PX, () => {
		if (!ada("dasar")) { /* lapisan ini sudah ada */ } else if (g === "hijab") { K.bidang(JILBAB, h, { b: 1 }); K.garis("M-5.9,6.6C-3,8.3 1.4,8.5 5.4,6.8", hD, 0.4); K.garis("M-4.6,5.4C-2,6.8 1.6,6.9 4.4,5.6", hD, 0.34); K.bidang(BUKAAN, S, { garis: nada(h, -0.4), b: 0.6, s: 0.2 }); K.garis("M-4.6,-3.6C-3.4,-4.8 3.4,-4.8 4.6,-3.6", nada(h, -0.34), 0.5); K.garis("M-4.8,-6.6C-3.6,-7.7 -2,-8 -0.6,-8", hH, 0.55); }
		else {
			for (const s of [-1, 1] as const) { K.bidang(el(s * 6.35, 0.1, 1, 1.35), s > 0 ? D : S, { b: 0.3, s: 0 }); K.isi(el(s * 6.4, 0.3, 0.42, 0.7), nada(S, -0.24)); }
			K.bidang(MUKA, S, { b: 0.85, s: 0.3 }); if (g === "botak") { K.garis("M-3.4,-5.4C-2.4,-6 -1.4,-6.1 -0.6,-6.1", nada(S, 0.3), 0.6); for (const s of [-1, 1]) K.bidang(`M${s * 5.7},-3.8C${s * 7.5},-4 ${s * 7.6},-1.4 ${s * 6.6},-0.6L${s * 5.9},-0.9Z`, s > 0 ? hD : h, { b: 0, s: 0 }); }
		}
		// rona pipi, hidung, mata, alis, mulut
		const rona = m.pipi > 0.6 ? "#ff7d7f" : RONA; if (!m.pucat && ada("dasar")) for (const s of [-1, 1]) K.isi(el(s * 4.1, 2, m.pipi > 0.6 ? 1.35 : 1.1, m.pipi > 0.6 ? 0.85 : 0.6), campur(rona, S, m.pipi > 0.6 ? 0.1 : 0.22));
		if (ada("dasar")) { if (m.merahHidung > 0) K.isi(el(0, 1.35, 1.05, 0.62), campur("#ea6a6e", S, Math.max(0.1, 0.55 - m.merahHidung * 0.3))); K.garis("M-0.35,1.55L0.35,1.55", campur(D, "#c0605a", m.merahHidung > 0 ? 0.5 : 0), 0.34); }
		if (ada("raut")) {
		mata(K, t, m, -1, D); mata(K, t, m, 1, D); if (!m.masker) mulut(K, m); if (T.tua) for (const s of [-1, 1]) K.garis(`M${s * 2.2},2.4C${s * 2.7},2.9 ${s * 2.7},3.3 ${s * 2.5},3.7`, D, 0.26);
		if (T.jenggot) { K.bidang("M-6,0.6C-5.2,2 -4,2.6 -2.4,2.3C-1.2,1.9 1.2,1.9 2.4,2.3C4,2.6 5.2,2 6,0.6C6,4.6 4,6.4 0,6.4C-4,6.4 -6,4.6 -6,0.6Z", h, { b: 0.7 }); K.isi(kotak(-0.95, 3.1, 1.9, 0.7, 0.3), BIBIRC); } else if (T.kumis) K.bidang("M-2.3,2.6C-1.6,1.7 -0.5,1.7 0,2C0.5,1.7 1.6,1.7 2.3,2.6C1.4,2.7 -1.4,2.7 -2.3,2.6Z", h, { b: 0, s: 0 });
		}
		// rambut depan
		if (ada("rambut") && g !== "hijab" && g !== "botak") {
			const w = g === "cepak" ? campur(h, S, 0.22) : h, p = jalurRambut(g); K.bidang(p, w, { b: 0.7, s: 0, gelap: -0.2 }); K.garis("M-5,-6C-4,-7.2 -2.6,-7.7 -0.8,-7.8", nada(w, 0.3), g === "cepak" ? 0.4 : 0.8); if (g !== "cepak") K.isi(el(0.5, -7.7, 0.45, 0.4), nada(w, 0.36));
			if (g === "pendek" || g === "kuncir") { K.garis("M3.4,-6.2C2,-5.2 0,-4 -2,-3.2", nada(w, -0.24), 0.34); K.garis("M0.6,-6C-1,-4.8 -2.8,-3.6 -4.4,-3.1", nada(w, -0.18), 0.3); } if (g === "panjang") { K.garis("M0,-8.2L0,-5.6", nada(w, -0.3), 0.34); for (const s of [-1, 1]) { K.bidang(`M${s * 5.6},-3C${s * 7.5},-1 ${s * 7.6},4 ${s * 7},8.4C${s * 6.2},8.8 ${s * 5.4},8.4 ${s * 5},7.6C${s * 5.8},4 ${s * 6},0 ${s * 5.6},-3Z`, s > 0 ? nada(w, -0.1) : w, { b: 0.3, s: 0 }); K.garis(`M${s * 6.5},-1C${s * 6.8},2 ${s * 6.7},5 ${s * 6.3},7`, s > 0 ? hD : hH, 0.3); } }
			if (g === "poni") for (const x of [-3.6, -0.4, 2.8]) K.garis(`M${x},-4.4L${x + 0.1},-2.6`, nada(w, -0.24), 0.32); if (g === "ikal") for (const [x, y] of [[-5.4, -4], [-3, -6.4], [0, -5.4], [3, -6.6], [5.2, -4.2], [-1.6, -7.6], [1.6, -3.9], [-3.4, -3.8]]) K.garis(`M${x - 0.8},${y + 0.3}C${x - 0.6},${y - 0.7} ${x + 0.6},${y - 0.7} ${x + 0.8},${y + 0.2}`, nada(w, -0.26), 0.36); if (g === "cepol") K.garis("M-4.6,-4.6C-3,-6 3,-6 4.6,-4.6", nada(w, -0.24), 0.34); if (g === "cepak") for (const x of [-4, -2, 0, 2, 4]) K.garis(`M${x},-6L${x},-5.2`, nada(w, -0.2), 0.34); if (g === "kuncir") { K.bidang(el(6.5, -5.6, 0.95, 1), "#e5484d", { b: 0.3, s: 0.2 }); }
		}
		if (!ada("atas")) return;
		alis(K, t, m, -1); alis(K, t, m, 1);
		if (T.kacamata) { for (const s of [-1, 1]) { const p = kotak(s * 3 - 1.95, -2.1, 3.9, 4, 1.5); K.garis(p, "#5a4030", 0.44); K.garis(`M${s * 3 + 0.5},0.9L${s * 3 + 1.2},0.2`, "#e4f4ff", 0.3); } K.garis("M-1.05,-0.6L1.05,-0.6", "#5a4030", 0.44); }
		if (m.masker) { const p = "M-5.2,1.2C-3,0.3 3,0.3 5.2,1.2C5.6,3.6 4,5.2 0,5.3C-4,5.2 -5.6,3.6 -5.2,1.2Z"; for (const s of [-1, 1]) K.garis(`M${s * 5},1.4L${s * 6.4},0.2`, "#f4f8fc", 0.36); K.bidang(p, "#bfe3f7", { b: 0.6 }); for (const y of [2.2, 3.2, 4.1]) K.garis(`M-4,${y}C-2,${y + 0.3} 2,${y + 0.3} 4,${y}`, "#93c8e6", 0.24); }
		if (m.keringat > 0.2) for (const [x, y, q] of [[5.1, -3.4, 0.3], [-5.3, -2.2, 0.6], [4.6, -0.8, 0.85]]) if (m.keringat >= q - 0.1) { K.bidang(`M${x},${y - 0.9}C${x + 0.9},${y + 0.2} ${x + 0.6},${y + 0.9} ${x},${y + 0.9}C${x - 0.6},${y + 0.9} ${x - 0.9},${y + 0.2} ${x},${y - 0.9}Z`, "#9fd8ff", { b: 0, s: 0.2, tepi: 0.16, garis: "#4f8fc0" }); }
		if (T.topi) topi(K, T.topi);
	});
}
function topi(K: Kuas, t: string) {
	const palang = (y: number) => { K.isi(kotak(-1.4, y - 0.45, 2.8, 0.9, 0), "#e5484d"); K.isi(kotak(-0.45, y - 1.4, 0.9, 2.8, 0), "#e5484d"); };
	if (t === "headmirror") { K.garis("M-7,-5C-4,-6 4,-6 7,-5", "#6c7682", 0.8); K.bidang(el(0, -5.8, 1.9, 1.9), "#dfe7ef", { b: 0.5 }); K.isi(el(-0.4, -6.2, 0.6, 0.5), "#ffffff"); return; }
	const p = t === "nursecap" ? "M-5,-6.4L-4.2,-9.2C-2,-9.8 2,-9.8 4.2,-9.2L5,-6.4C2,-7 -2,-7 -5,-6.4Z" : "M-7.2,-4.6C-7.4,-8 -4.6,-9.5 0,-9.5C4.6,-9.5 7.4,-8 7.2,-4.6C4,-5.6 -4,-5.6 -7.2,-4.6Z"; K.bidang(p, t === "surgcap" ? "#4fb3c8" : "#f4f6f8"); if (t === "surgcap") for (const [x, y] of [[-4.6, -6.6], [-2, -7.8], [0.6, -6.8], [3, -7.9], [5, -6.2]]) K.isi(el(x, y, 0.45, 0.45), "#ffffff"); else palang(t === "nursecap" ? -8 : -7.4);
}

// ================================================================= badan
/** Bentuk badan tampak depan dari leher sampai pinggang (y 5,4 → 11,6). */
const lebarBadan = (T: Tokoh) => 5 + (T.gemuk ?? 0) * 0.5 + (T.anak ? -0.8 : 0);
export function jalurBadan(T: Tokoh, y1 = 11.6): string { const w = lebarBadan(T); return `M-1.6,5.2C-3.6,5.4 ${-w + 0.2},5.7 ${-w},7.2L${-w},${y1 - 0.4}C${-w},${y1} ${-w + 0.3},${y1 + 0.2} ${-w + 0.8},${y1 + 0.2}L${w - 0.8},${y1 + 0.2}C${w - 0.3},${y1 + 0.2} ${w},${y1} ${w},${y1 - 0.4}L${w},7.2C${w - 0.2},5.7 3.6,5.4 1.6,5.2Z`; }
/** Rincian pakaian di dada: kerah, dasi, jas, motif, dan stetoskop. */
export function hiasDada(K: Kuas, T: Tokoh, y1: number) {
	const B = T.baju, w = lebarBadan(T), S = T.kulit, badan = jalurBadan(T, y1), g = nada(B.atas, -0.22);
	const kisi = (dy: number, sx: number, dx: number) => { const P: [number, number][] = []; for (let y = 6.6, i = 0; y < y1; y += dy, i++) for (let x = -5 + (i % 2) * sx; x <= 5; x += dx) P.push([x, y]); return P; }; if (B.motif) K.pola(badan, B.motif, kisi(1.05, 1, 2), 0.42, true); if (B.titik) K.pola(badan, B.titik, kisi(1.3, 1.2, 2.4), 0.36); if (B.garis) for (const y of [7.6, 9.4, 11.2]) if (y < y1) K.isi(kotak(-w, y, w * 2, 0.8, 0), B.garis, badan);
	if (B.jas) {
		const d = B.dalam ?? "#ffffff"; K.isi(`M-2.3,5L2.3,5L0.7,${y1 + 0.2}L-0.7,${y1 + 0.2}Z`, d, badan); K.isi(`M-1.2,5L1.2,5L0,6.5Z`, nada(S, -0.12)); if (B.dasi) K.bidang(`M-0.6,6.3L0.6,6.3L0.4,7.1L0.85,${Math.min(y1, 10.2)}L0,${Math.min(y1 + 0.2, 11)}L-0.85,${Math.min(y1, 10.2)}L-0.4,7.1Z`, B.dasi, { b: 0.3, s: 0, tepi: 0.12 }); if (B.kupu) { K.bidang("M0,6.6L-1.5,5.9L-1.5,7.3Z", B.kupu, { b: 0, s: 0, tepi: 0.12 }); K.bidang("M0,6.6L1.5,5.9L1.5,7.3Z", B.kupu, { b: 0, s: 0, tepi: 0.12 }); } if (B.ritsleting) K.garis(`M-1,6.4L-0.7,${y1}`, B.ritsleting, 0.3);
		for (const s of [-1, 1]) { K.bidang(`M${s * 1.5},4.9L${s * 3.3},5.4L${s * 3.2},7.4L${s * 2.4},8L${s * 1.1},${Math.min(y1, 10.4)}L${s * 0.8},${Math.min(y1, 10.4)}C${s * 1.6},8 ${s * 1.7},6.4 ${s * 1.5},4.9Z`, B.tepi ?? nada(B.jas, 0.1), { b: 0, s: 0, garis: nada(B.jas, -0.3), tepi: 0.14 }); }
		if (B.steto) { K.garis(`M-2.5,5.4C-3.2,7 -3.2,8 -2.6,8.8`, "#4d5566", 0.5); K.garis(`M2.5,5.4C3.4,6.6 3.4,7.4 2.8,8.2`, "#4d5566", 0.5); K.bidang(el(2.7, 8.9, 0.8, 0.8), "#c9ced8", { b: 0.2, tepi: 0.14 }); } K.garis(`M0.2,${Math.min(y1, 10.4)}L0.2,${y1}`, nada(B.jas, -0.3), 0.26); if (y1 > 10) K.isi(kotak(2.6, 10.1, 1.7, 0.35, 0), nada(B.jas, -0.22), badan);
	} else if (B.leherV) { K.isi("M-1.7,5L1.7,5L0,7.6Z", S); K.garis("M-1.8,5L0,7.7L1.8,5", g, 0.4); if (y1 > 9) { K.garis("M1.9,8.4L3.7,8.4L3.7,9.9L1.9,9.9Z", g, 0.24); K.isi(kotak(2.3, 7.7, 1, 0.5, 0), "#ffffff"); } }
	else if (B.kerah) { K.isi("M-1.4,5L1.4,5L0,6.6Z", nada(S, -0.12)); for (const s of [-1, 1]) K.bidang(`M${s * 0.2},6.6L${s * 1.5},4.9L${s * 2.7},5.4L${s * 1.9},7.2Z`, B.kerah, { b: 0, s: 0, tepi: 0.12 }); K.garis(`M0,6.8L0,${y1}`, g, 0.28); if (B.kancing !== false) for (const y of [7.8, 9.4, 11]) if (y < y1) K.isi(el(0.45, y, 0.2, 0.2), nada(B.atas, 0.5)); }
	else { K.isi("M-1.9,5C-1.4,6.6 1.4,6.6 1.9,5Z", nada(S, -0.12)); K.garis("M-2,5.1C-1.5,6.8 1.5,6.8 2,5.1", g, 0.5); if (B.tudung) { K.bidang("M-3.2,5C-3.6,6.8 -1.2,7.6 0,7.7C1.2,7.6 3.6,6.8 3.2,5L2.1,5C1.8,6.4 -1.8,6.4 -2.1,5Z", nada(B.atas, -0.1), { b: 0, s: 0, tepi: 0.16 }); for (const s of [-1, 1]) K.garis(`M${s * 1.1},7.4L${s * 1.1},9`, "#ffffff", 0.36); } }
	if (B.rok && y1 > 11) K.garis(`M${-w + 0.4},${y1 - 0.8}L${w - 0.4},${y1 - 0.8}`, g, 0.4);
}
/** Potongan leher di bawah dagu. */
export const leher = (K: Kuas, T: Tokoh, S: string) => { if (gayaDari(T.gaya) !== "hijab") K.bidang("M-1.5,3.6L1.5,3.6L1.7,5.8C1,6.6 -1,6.6 -1.7,5.8Z", nada(S, -0.13), { b: 0, s: 0 }); };
/** Lengan bulat pendek: bahu → siku → tangan, dengan lengan baju. */
export function lengan(K: Kuas, T: Tokoh, S: string, P: [number, number, number, number, number, number], s: -1 | 1, o: { baju?: string; tangan?: boolean } = {}) {
	const [ax, ay, bx, by, cx, cy] = P, w = o.baju ?? T.baju.atas, pj = T.baju.panjang, r = T.anak ? 1 : 1.18, g = s > 0 ? -0.1 : 0; K.bidang(kapsul(bx, by, r * 0.92, cx, cy, r * 0.86), pj ? nada(w, g) : nada(S, g), { b: 0.4, s: 0.2 }); K.bidang(kapsul(ax, ay, r * 1.08, bx, by, r), nada(w, g), { b: 0.4, s: 0.2 }); if (o.tangan !== false) K.bidang(el(cx, cy, r * 1.02, r * 0.98), nada(S, g), { b: 0.35, s: 0.2 });
}
