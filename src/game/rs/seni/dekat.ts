/**
 * Tampilan dekat untuk pemeriksaan, tetap karakter 9.1: wajah chibi yang diperbesar, jari bulat pendek, warna datar, garis tebal.
 * Tanda klinis (pupil, konjungtiva, mukosa, faring, tonsil, sekret, membran) tetap mengikuti data skenario. Koordinat titik kerja tidak berubah.
 */
import { berbatas, campur, el, kapsul, kotak, Lukis } from "./raster";
import { TINTA } from "./palet";
import { warnaKulit, warnaRambutRupa, type Rupa } from "./wajah";
import { Kuas, nada } from "./chibi";

const RONA = "#f39aa8", KASUR = "#8fd0c0";
/** Rambut poni di tepi atas gambar supaya pasien tetap dikenali. */
function poniAtas(K: Kuas, r: Rupa, w: number, y: number) { const h = warnaRambutRupa(r), g = r.gaya; if (g === "botak") return; if (g === "hijab") { K.bidang(`M-10,-20L${w + 10},-20L${w + 10},${y + 34}C${w - 20},${y - 2} ${w * 0.7},${y - 8} ${w / 2},${y - 8}C${w * 0.3},${y - 8} 20,${y - 2} -10,${y + 34}Z`, h, { b: 4, s: 0 }); return; } K.bidang(g === "panjang" ? `M-10,-20L${w + 10},-20L${w + 10},${y + 26}C${w - 14},${y + 4} ${w * 0.7},${y - 6} ${w / 2},${y - 22}C${w * 0.3},${y - 6} 14,${y + 4} -10,${y + 26}Z` : `M-10,-20L${w + 10},-20L${w + 10},${y + 10}C${w - 10},${y - 8} ${w * 0.84},${y - 14} ${w * 0.74},${y - 14}C${w * 0.58},${y - 6} ${w * 0.4},${y + 4} -10,${y + 6}Z`, h, { b: 4, s: 0, gelap: -0.2 }); }

// ================================================================= mata
export interface ODekatMata { /** arah pandang −1..1 */ lx: number; ly: number; /** diameter pupil relatif [kiri layar, kanan layar] */ pupil: [number, number]; buka: number; /** kelopak bawah ditarik (melihat konjungtiva) */ tarik: 0 | 1 | -1; konjungtiva: "normal" | "pucat" | "merah"; sklera: "putih" | "ikterik"; sinar?: { x: number; y: number } | null }
export const MATA0: ODekatMata = { lx: 0, ly: 0, pupil: [1, 1], buka: 1, tarik: 0, konjungtiva: "normal", sklera: "putih" };
export const MATA_W = 300, MATA_H = 170, MATA_X = [82, 218] as const, MATA_Y = 88;
export function dekatMata(r: Rupa, o: ODekatMata): Lukis {
	const L = new Lukis(MATA_W, MATA_H), K = new Kuas(L, 0, 0, 1, 2.2), S = warnaKulit(r), D = nada(S, -0.13); K.isi(kotak(-4, -4, 308, 178), S); K.isi("M300,-4L300,174L286,174C296,120 296,60 284,-4Z", D);
	const sk = o.sklera === "ikterik" ? "#f7df8a" : "#fffefa", kj = o.konjungtiva === "pucat" ? "#f8dfd2" : o.konjungtiva === "merah" ? "#e2574f" : "#f0918c", alis = r.gaya === "hijab" ? "#4a3a33" : nada(warnaRambutRupa(r), -0.1);
	K.garis("M142,128C146,134 154,134 158,128", D, 5); for (const x of [40, 260]) K.isi(el(x, 146, 27, 14), campur(RONA, S, 0.18));
	for (const s of [-1, 1] as const) {
		const cx = MATA_X[s < 0 ? 0 : 1], X = (x: number) => cx + s * x, tarik = o.tarik === s, bola = `M${X(-31)},${MATA_Y + 2}C${X(-31)},${MATA_Y - 34} ${X(-16)},${MATA_Y - 42} ${cx},${MATA_Y - 42}C${X(18)},${MATA_Y - 42} ${X(34)},${MATA_Y - 32} ${X(34)},${MATA_Y + 2}C${X(34)},${MATA_Y + 28} ${X(20)},${MATA_Y + 38} ${cx},${MATA_Y + 38}C${X(-18)},${MATA_Y + 38} ${X(-31)},${MATA_Y + 28} ${X(-31)},${MATA_Y + 2}Z`;
		K.garis(`M${X(-26)},34C${X(-8)},24 ${X(16)},24 ${X(34)},34`, alis, 9);
		if (o.buka < 0.12) { K.garis(`M${X(-34)},${MATA_Y + 10}C${X(-16)},${MATA_Y + 26} ${X(18)},${MATA_Y + 26} ${X(36)},${MATA_Y + 8}`, TINTA, 7); continue; }
		if (tarik) { const p = `M${X(-32)},${MATA_Y + 18}C${X(-28)},${MATA_Y + 58} ${X(28)},${MATA_Y + 58} ${X(34)},${MATA_Y + 18}Z`; K.bidang(p, kj, { b: 0, s: 0, garis: nada(S, -0.4) }); K.garis(`M${X(-22)},${MATA_Y + 44}C${X(-8)},${MATA_Y + 51} ${X(12)},${MATA_Y + 51} ${X(25)},${MATA_Y + 43}`, nada(kj, 0.35), 3); for (const [a, b] of [[-14, 40], [0, 43], [14, 41]]) K.garis(`M${X(a)},${MATA_Y + b}L${X(a + 5)},${MATA_Y + b + 6}`, nada(kj, -0.16), 2); }
		K.garis(bola, TINTA, 4); K.isi(bola, sk); K.isi(`M${X(-36)},${MATA_Y - 46}L${X(38)},${MATA_Y - 46}L${X(38)},${MATA_Y - 26}C${X(12)},${MATA_Y - 34} ${X(-12)},${MATA_Y - 34} ${X(-36)},${MATA_Y - 24}Z`, nada(sk, -0.12), bola); K.isi(el(X(-29), MATA_Y + 8, 6, 7), kj, bola);
		if (o.konjungtiva === "merah") for (const [a, b, c, d] of [[-29, -4, -18, -8], [-28, 14, -17, 16], [32, -2, 23, 4], [30, 14, 22, 18], [-22, 27, -14, 22]]) K.garis(`M${X(a)},${MATA_Y + b}L${X(c)},${MATA_Y + d}`, "#e8665e", 2);
		const ix = cx + o.lx * 11, iy = MATA_Y - 1 + o.ly * 10, pp = 11 * o.pupil[s < 0 ? 0 : 1]; K.isi(el(ix, iy, 25.5, 27.5), "#2c1712", bola); K.isi(el(ix, iy, 23, 25), "#6b3d22", bola); K.isi(el(ix, iy + 9, 19, 14), "#94592f", bola); K.isi(el(ix, iy + 14, 12, 7), "#b87a45", bola); K.isi(el(ix, iy, pp + 1.6), "#4a2816", bola); K.isi(el(ix, iy, pp), "#140b10", bola);
		K.isi(el(ix - 9, iy - 12, 6.6, 7.6), "#ffffff", bola); K.isi(el(ix + 9, iy + 11, 3.2, 3.4), "#ffffff", bola); if (o.sinar && Math.abs(o.sinar.x - ix) < 40) K.isi(el(ix + 1, iy - 3, 4.4), "#fff6c8", bola);
		if (o.buka < 0.9) { K.isi(`M${X(-40)},${MATA_Y - 52}L${X(42)},${MATA_Y - 52}L${X(42)},${MATA_Y - 8}L${X(-40)},${MATA_Y - 8}Z`, S); K.garis(`M${X(-34)},${MATA_Y - 8}L${X(36)},${MATA_Y - 8}`, TINTA, 7); } else { K.garis(`M${X(-33)},${MATA_Y - 12}C${X(-28)},${MATA_Y - 38} ${X(-12)},${MATA_Y - 44} ${cx},${MATA_Y - 44}C${X(18)},${MATA_Y - 44} ${X(33)},${MATA_Y - 34} ${X(37)},${MATA_Y - 14}`, TINTA, 8); if (r.sex === "P") for (const [a, b, c, d] of [[34, -20, 43, -27], [28, -32, 36, -41]]) K.garis(`M${X(a)},${MATA_Y + b}L${X(c)},${MATA_Y + d}`, TINTA, 4); }
		if (!tarik && r.umur >= 58) K.garis(`M${X(-20)},${MATA_Y + 50}C${X(-6)},${MATA_Y + 56} ${X(10)},${MATA_Y + 56} ${X(24)},${MATA_Y + 49}`, D, 3);
	}
	poniAtas(K, r, 300, 16); return L;
}

// ================================================================= mulut dan tenggorokan
export interface ODekatMulut { /** 0 tertutup – 1 terbuka penuh */ buka: number; /** pasien berkata "aaa": langit-langit naik */ aaa: number; /** lidah ditekan spatel 0–1 */ tekan: number; spatel?: { x: number; y: number } | null; faring: "normal" | "merah" | "merahberat"; tonsil: [number, number]; eksudat: boolean; uvula?: number; lendir?: boolean; petekie?: boolean }
export const MULUT_W = 260, MULUT_H = 240;
export function dekatMulut(r: Rupa, o: ODekatMulut): Lukis {
	const L = new Lukis(MULUT_W, MULUT_H), K = new Kuas(L, 0, 0, 1, 2.2), S = warnaKulit(r), D = nada(S, -0.13), q = Math.max(0, o.buka), X = (x: number) => 130 + x, F = o.faring === "normal" ? "#ee9d98" : o.faring === "merah" ? "#e25b52" : "#c92f33", RG = "#f2a7a2";
	K.isi(kotak(-4, -4, 268, 248), S); K.isi("M260,-4L260,244L240,244C254,170 254,70 238,-4Z", D);
	// mata di sudut atas: terpejam saat mulut terbuka lebar, melirik senter saat tertutup
	for (const s of [-1, 1]) { const x = X(s * 92), y = 24; if (q > 0.4) K.garis(`M${x - 24},${y + 8}C${x - 10},${y - 10} ${x + 10},${y - 10} ${x + 24},${y + 8}`, TINTA, 6); else { const p = kotak(x - 20, y - 46, 40, 74, 18); K.isi(p, "#2b2233"); K.isi(el(x, y + 20, 17, 13), "#4a4880", p); K.isi(el(x, y + 24, 11, 6), "#7b7cc0", p); K.isi(el(x + 7, y + 4, 5, 6), "#ffffff", p); } K.isi(el(x, 62, 27, 14), campur(RONA, S, 0.18)); }
	K.garis(`M${X(-9)},34C${X(-4)},40 ${X(4)},40 ${X(9)},34`, D, 5); K.garis(`M${X(-46)},228C${X(-18)},238 ${X(18)},238 ${X(46)},228`, D, 5);
	if (q < 0.2) { K.garis(`M${X(-22)},112C${X(-10)},121 ${X(10)},121 ${X(22)},112`, "#a8485a", 7); return L; }
	const cy = 118, ry = 82 * q, rx = 60 + 12 * (1 - q), M = `M${X(-rx)},${cy - ry * 0.1}C${X(-rx)},${cy - ry * 0.86} ${X(-rx * 0.6)},${cy - ry} ${X(0)},${cy - ry}C${X(rx * 0.6)},${cy - ry} ${X(rx)},${cy - ry * 0.86} ${X(rx)},${cy - ry * 0.1}C${X(rx)},${cy + ry * 0.72} ${X(rx * 0.56)},${cy + ry} ${X(0)},${cy + ry}C${X(-rx * 0.56)},${cy + ry} ${X(-rx)},${cy + ry * 0.72} ${X(-rx)},${cy - ry * 0.1}Z`;
	K.garis(M, "#a8485a", 13); K.garis(M, "#7a2f40", 5); K.isi(M, "#7d2a38");
	// dinding belakang tenggorok
	const naik = o.aaa * 8 - 12, FR = el(130, cy - 8, 42, 50); K.isi(FR, F, M); K.isi(`M88,${cy - 62}L172,${cy - 62}L172,${cy - 30 - naik * 0.6}C150,${cy - 40 - naik * 0.6} 110,${cy - 40 - naik * 0.6} 88,${cy - 30 - naik * 0.6}Z`, nada(F, -0.16), M);
	if (o.faring !== "normal") for (const [a, b, c, d] of [[-24, -22, -18, 2], [-8, -26, -9, -6], [12, -24, 14, 0], [25, -16, 21, 8]]) K.garis(`M${X(a)},${cy + b}Q${X((a + c) / 2 + 4)},${cy + (b + d) / 2} ${X(c)},${cy + d}`, nada(F, -0.22), 2.4); else for (const [a, b] of [[-14, -10], [10, -16], [2, 6]]) K.isi(el(X(a), cy + b, 3, 2.4), nada(F, 0.28), M);
	if (o.lendir) K.bidang(`M${X(-7)},${cy - 40}C${X(-1)},${cy - 24} ${X(0)},${cy - 8} ${X(-4)},${cy + 10}C${X(-12)},${cy + 8} ${X(-13)},${cy - 20} ${X(-14)},${cy - 36}Z`, "#e6e0b8", { b: 0, s: 2, garis: "#b5ab78", tepi: 1 });
	// pilar dan tonsil
	for (const s of [-1, 1] as const) { const Y = (x: number) => 130 + s * x, g = o.tonsil[s < 0 ? 0 : 1], T = o.faring === "merahberat" ? "#d8413f" : o.faring === "merah" ? "#e8716a" : "#f08f8c"; K.isi(`M${Y(70)},${cy - 90}L${Y(44)},${cy - 58 - naik}C${Y(38)},${cy - 24} ${Y(38)},${cy + 20} ${Y(46)},${cy + 60}L${Y(70)},${cy + 60}Z`, RG, M); if (g > 0) { const w = 9 + g * 6.4, x = 48 - g * 3.4, p = el(Y(x), cy + 4, w, 16 + g * 3.6); K.L.isi(berbatas((c) => { c.lineWidth = 3.4; c.strokeStyle = "#fff"; c.stroke(new Path2D(p)); }, p, 3), nada(T, -0.4), { potong: M }); K.isi(p, T, M); K.isi(el(Y(x + 2), cy - 3 - g, w * 0.42, 5), nada(T, 0.24), M); if (o.eksudat) for (const [a, b, z] of [[-4, -6, 4.4], [3, 3, 5], [-3, 11, 3.8]]) { K.isi(el(Y(x + a), cy + 4 + b, z + 1, z), "#c9b878", M); K.isi(el(Y(x + a), cy + 3.4 + b, z, z * 0.84), "#fbf2c6", M); } else for (const [a, b] of [[-3, -4], [4, 5]]) K.isi(el(Y(x + a), cy + 4 + b, 1.8, 2.4), nada(T, -0.3), M); }
		K.garis(`M${Y(45)},${cy - 58 - naik}C${Y(36)},${cy - 26} ${Y(36)},${cy + 16} ${Y(43)},${cy + 48}`, nada(RG, -0.26), 4); }
	// langit-langit lunak dan uvula
	const ys = cy - 46 - naik, u = (o.uvula ?? 0) * 14; K.isi(`M60,20L200,20L200,${ys + 4}C176,${ys - 20} 146,${ys - 12} 139,${ys}L121,${ys}C114,${ys - 12} 84,${ys - 20} 60,${ys + 4}Z`, RG, M); K.garis(`M70,${ys - 4}C90,${ys - 17} 114,${ys - 11} 121,${ys}M139,${ys}C146,${ys - 11} 170,${ys - 17} 190,${ys - 4}`, nada(RG, -0.26), 3); { const p = `M121,${ys - 4}C120,${ys + 12} ${122 + u},${ys + 26} ${130 + u},${ys + 27}C${138 + u},${ys + 26} 140,${ys + 12} 139,${ys - 4}Z`; K.garis(p, nada(RG, -0.36), 4); K.isi(p, nada(RG, 0.06), M); K.isi(el(127 + u * 0.7, ys + 12, 2.6, 6), nada(RG, 0.4), M); } if (o.petekie) for (const [x, y] of [[-34, -16], [-20, -10], [22, -11], [36, -18], [10, -16], [-8, -18]]) K.isi(el(X(x), ys + y, 2.4), "#a31727", M);
	// lidah: tanpa spatel menutupi sebagian besar faring
	const ly = cy + 16 - (1 - o.tekan) * 26 - (1 - o.aaa) * 6 + o.tekan * 10; { const p = `M${X(-50)},${cy + 110}C${X(-56)},${ly + 24} ${X(-36)},${ly} ${X(-10)},${ly + 2}C${X(-4)},${ly + 5} ${X(4)},${ly + 5} ${X(10)},${ly + 2}C${X(36)},${ly} ${X(56)},${ly + 24} ${X(50)},${cy + 110}Z`; K.L.isi(berbatas((c) => { c.lineWidth = 4; c.strokeStyle = "#fff"; c.stroke(new Path2D(p)); }, p, 4), "#9c3a4c", { potong: M }); K.isi(p, "#f08a98", M); K.isi(`M${X(30)},${ly + 8}C${X(48)},${ly + 24} ${X(46)},${cy + 70} ${X(40)},${cy + 110}L${X(60)},${cy + 110}L${X(60)},${ly}Z`, "#dc7284", M); K.garis(`M130,${ly + 12}L130,${cy + ry * 0.78}`, "#cf6478", 4); K.isi(el(X(-24), ly + 16, 9, 6), "#ffb4bc", M); }
	if (o.tekan > 0.1) K.isi(el(130, ly + 16, 26, 11), "#cf6478", M);
	// gigi: dua pita putih membulat
	{ const t = cy - ry, p = `M${X(-50)},${t - 20}L${X(50)},${t - 20}L${X(46)},${t + 15 + 4 * q}C${X(24)},${t + 11} ${X(-24)},${t + 11} ${X(-46)},${t + 15 + 4 * q}Z`; K.isi(p, "#fffdf4", M); K.garis(`M${X(-46)},${t + 16 + 4 * q}C${X(-24)},${t + 12} ${X(24)},${t + 12} ${X(46)},${t + 16 + 4 * q}`, "#d8c9bd", 2); for (const x of [-26, -9, 9, 26]) K.L.isi(berbatas((c) => { c.lineWidth = 1.6; c.strokeStyle = "#fff"; c.stroke(new Path2D(`M${X(x)},${t}L${X(x)},${t + 13}`)); }, `M${X(x)},${t}L${X(x)},${t + 13}`, 2), "#d8c9bd", { potong: M }); const b = cy + ry; K.isi(`M${X(-40)},${b + 10}L${X(40)},${b + 10}L${X(34)},${b - 12}C${X(16)},${b - 7} ${X(-16)},${b - 7} ${X(-34)},${b - 12}Z`, "#f7f1e2", M); K.garis(`M${X(-34)},${b - 13}C${X(-16)},${b - 8} ${X(16)},${b - 8} ${X(34)},${b - 13}`, "#cdbcae", 2); }
	K.garis(M, "#a8485a", 1.2);
	K.L.isi(berbatas((c) => { c.lineWidth = 11; c.strokeStyle = "#fff"; c.stroke(new Path2D(M)); c.save(); c.globalCompositeOperation = "destination-out"; c.fill(new Path2D(M)); c.restore(); }, M, 10), "#cf6a78"); K.L.isi(berbatas((c) => { c.lineWidth = 15; c.strokeStyle = "#fff"; c.stroke(new Path2D(M)); c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 10.6; c.stroke(new Path2D(M)); c.fill(new Path2D(M)); c.restore(); }, M, 14), "#7a2f40");
	return L;
}

// ================================================================= hidung
export interface ODekatHidung { mukosa: "normal" | "merah" | "pucat"; konka: number; sekret: "tidak" | "bening" | "keruh" | "hijau"; tetes: number; angkat: number; septum?: number }
export const HIDUNG_W = 240, HIDUNG_H = 190;
export function dekatHidung(r: Rupa, o: ODekatHidung): Lukis {
	const L = new Lukis(HIDUNG_W, HIDUNG_H), K = new Kuas(L, 0, 0, 1, 2.2), S = warnaKulit(r), D = nada(S, -0.13), M = o.mukosa === "merah" ? "#e0534c" : o.mukosa === "pucat" ? "#c3b1c9" : "#ef9a95", sk = o.sekret === "hijau" ? "#c3d06a" : o.sekret === "keruh" ? "#efe2ac" : "#d6eefa", a = o.angkat * 10, X = (s: number, x: number) => 120 + s * x;
	K.isi(kotak(-4, -4, 248, 198), S); K.isi("M240,-4L240,194L224,194C236,130 236,60 222,-4Z", D);
	for (const s of [-1, 1]) { const x = X(s, 92), p = kotak(x - 20, -50, 40, 78, 18); K.isi(p, "#2b2233"); K.isi(el(x, 14, 17, 14), "#4a4880", p); K.isi(el(x, 19, 11, 6), "#7b7cc0", p); K.isi(el(x - s * 7, -2, 5, 6), "#ffffff", p); K.isi(el(X(s, 96), 74, 26, 15), campur(RONA, S, 0.18)); }
	const H = `M120,24C150,24 164,52 178,76C196,86 202,118 186,134C172,146 156,142 148,${142 - a * 0.6}C136,${152 - a} 104,${152 - a} 92,${142 - a * 0.6}C84,142 68,146 54,134C38,118 44,86 62,76C76,52 90,24 120,24Z`; K.isi(H, nada(S, 0.05)); K.sabit(H, D, -8, -7); K.garis("M54,134C38,118 44,86 62,78", nada(S, -0.34), 3.4); K.garis("M186,134C202,118 196,86 178,78", nada(S, -0.34), 3.4); K.garis(`M92,${142 - a * 0.6}C104,${152 - a} 136,${152 - a} 148,${142 - a * 0.6}`, nada(S, -0.34), 3.4);
	if (o.mukosa === "merah") { K.isi(el(120, 100 - a * 0.5, 26, 17), campur("#ea6a6e", S, 0.4), H); for (const s of [-1, 1]) K.isi(el(X(s, 62), 142, 12, 7), campur("#ea6a6e", S, 0.45)); } K.isi(el(106, 64 - a * 0.4, 11, 13), nada(S, 0.3), H);
	for (const s of [-1, 1] as const) {
		const lb = `M${X(s, 11)},${118 - a}C${X(s, 12)},${94 - a} ${X(s, 50)},${92 - a} ${X(s, 55)},${116 - a}C${X(s, 56)},${138 - a} ${X(s, 16)},${142 - a} ${X(s, 11)},${118 - a}Z`; K.garis(lb, nada(S, -0.42), 4.4); K.isi(lb, "#4a1a24"); K.isi(`M${X(s, 6)},${86 - a}L${X(s, 19 + (o.septum ?? 0) * 7 * s)},${88 - a}C${X(s, 21 + (o.septum ?? 0) * 7 * s)},${112 - a} ${X(s, 20)},${128 - a} ${X(s, 15)},${146 - a}L${X(s, 4)},${146 - a}Z`, nada(M, -0.08), lb); { const p = `M${X(s, 64)},${84 - a}C${X(s, 40 - o.konka * 8)},${92 - a} ${X(s, 31 - o.konka * 9)},${108 - a} ${X(s, 36 - o.konka * 8)},${122 - a}C${X(s, 42 - o.konka * 4)},${134 - a} ${X(s, 56)},${138 - a} ${X(s, 66)},${132 - a}Z`; K.isi(p, M, lb); K.isi(el(X(s, 45 - o.konka * 6), 107 - a, 4, 6), nada(M, 0.4), lb); }
		if (o.sekret !== "tidak") { K.isi(`M${X(s, 14)},${122 - a}C${X(s, 24)},${113 - a} ${X(s, 42)},${115 - a} ${X(s, 52)},${122 - a}L${X(s, 46)},${142 - a}L${X(s, 18)},${142 - a}Z`, sk, lb); K.garis(`M${X(s, 18)},${121 - a}C${X(s, 26)},${115 - a} ${X(s, 40)},${116 - a} ${X(s, 48)},${121 - a}`, nada(sk, 0.6), 2.4); if (s < 0 && o.tetes > 0) K.bidang(`M${X(s, 32)},${128 - a}C${X(s, 38)},${138 - a + o.tetes * 12} ${X(s, 40)},${144 - a + o.tetes * 20} ${X(s, 32)},${148 - a + o.tetes * 22}C${X(s, 24)},${144 - a + o.tetes * 20} ${X(s, 26)},${138 - a + o.tetes * 12} ${X(s, 32)},${128 - a}Z`, sk, { b: 0, s: 2, garis: nada(sk, -0.4), tepi: 1.2 }); }
	}
	K.garis("M96,176C106,184 134,184 144,176", "#a8485a", 6); return L;
}

// ================================================================= telinga luar
export const TELINGA_W = 200, TELINGA_H = 200;
export function dekatTelinga(r: Rupa, tarik: number): Lukis {
	const L = new Lukis(TELINGA_W, TELINGA_H), K = new Kuas(L, 0, 0, 1, 2.4), S = warnaKulit(r), D = nada(S, -0.13), DD = nada(S, -0.26), h = warnaRambutRupa(r), t = tarik * 7; K.isi(kotak(-4, -4, 208, 208), S); K.isi("M-4,150C30,170 50,186 60,204L-4,204Z", D); K.isi(el(18, 132, 22, 13), campur(RONA, S, 0.2));
	if (r.gaya === "hijab") K.bidang("M210,-10L150,-10C158,40 172,80 176,120C178,160 170,190 160,210L210,210Z", h, { b: 0, s: 6 }); else if (r.gaya !== "botak") { K.bidang("M210,-10L36,-10C44,20 70,30 104,20C140,10 168,34 172,78C174,120 172,160 184,210L210,210Z", h, { b: 0, s: 0 }); K.garis("M60,2C100,4 150,0 180,40", nada(h, 0.24), 7); K.garis("M186,80C188,120 188,150 194,190", nada(h, -0.24), 5); }
	const k2 = new Kuas(L, t * 0.7, -t, 1, 2.4), TL = "M72,112C54,74 66,26 114,22C160,20 178,62 164,100C156,124 142,134 134,152C128,174 100,178 92,158C88,142 78,128 72,112Z"; k2.bidang(TL, S, { b: 9, s: 5 }); k2.garis("M90,86C88,58 104,42 122,44C146,48 150,74 142,96C136,112 126,120 122,134", DD, 6); k2.isi("M100,98C96,78 110,66 122,74C132,84 126,106 114,120C104,130 96,118 100,98Z", D, TL); k2.garis("M102,84C108,70 122,72 126,84", DD, 4);
	k2.isi(el(98, 110 - t * 0.2, 10 + tarik * 2, 11 + tarik * 2.4), "#4a1a24"); k2.isi(el(100, 112 - t * 0.2, 6 + tarik * 1.6, 7 + tarik * 2), "#2a0d14"); k2.bidang("M72,96C84,92 91,100 90,112C89,121 80,124 74,119C70,112 70,102 72,96Z", S, { b: 3, s: 2 }); k2.isi(el(112, 158, 8, 6), nada(S, 0.24), TL); return L;
}
// ================================================================= lengan untuk tensi
export interface OLengan { /** letak bawah manset di atas lipat siku (cm); null = belum dipasang */ manset: number | null; ukuran: "anak" | "dewasakecil" | "dewasa" | "besar"; /** 0–1 kembung */ kembung: number; /** letak kepala stetoskop */ stet?: { x: number; y: number } | null; denyut?: number }
export const LENGAN_W = 330, LENGAN_H = 170; /** titik arteri brakialis di fosa kubiti */ export const BRAKIALIS = { x: 158, y: 92 };
/** posisi x lipat siku dan skala piksel per cm */ export const SIKU_X = 150, PX_CM = 6.4;
export function lengan(r: Rupa, o: OLengan): Lukis {
	const L = new Lukis(LENGAN_W, LENGAN_H), K = new Kuas(L, 0, 0, 1, 1.8), S = warnaKulit(r), D = nada(S, -0.13), DD = nada(S, -0.28), g = 1 + (r.gemuk ?? 0) * 0.14, a = 32 * g, b = 26 * g; K.bidang(kotak(-10, 126, 360, 60, 4), "#b98a5a", { b: 0, s: 3 }); K.bidang(kotak(16, 106, 306, 28, 12), KASUR, { b: 5, s: 3 });
	const A = `M-20,${92 - a}C40,${90 - a} 100,${92 - a * 0.9} 146,${92 - b}C190,${88 - b} 236,${92 - b * 0.8} 268,${92 - 19}L268,${92 + 19}C236,${92 + b * 0.84} 190,${92 + b} 146,${92 + b}C100,${92 + a * 0.94} 40,${92 + a} -20,${92 + a}Z`; for (let i = 3; i >= 0; i--) K.bidang(kapsul(292, 80 + i * 8.4, 6.2, 318 - (i === 3 ? 7 : i === 0 ? 3 : 0), 78 + i * 9.6, 5.6), S, { b: 2, s: 1.2 }); K.bidang(A, S, { b: 9, s: 5 }); K.bidang("M260,76C270,68 290,66 300,76C306,86 306,100 300,110C290,118 270,116 260,108C254,98 254,86 260,76Z", S, { b: 6, s: 3 }); K.bidang(kapsul(276, 78, 7, 294, 62, 6), S, { b: 2, s: 1.4 }); K.garis("M272,90C280,96 288,96 296,92", D, 3);
	K.garis("M144,74C152,84 152,100 144,112", DD, 4); K.garis("M156,80C160,88 160,96 156,104", D, 3); K.garis("M176,98C206,96 232,97 254,95", campur(S, "#6f9fd0", 0.34), 3); K.isi(el(60, 74, 34, 6), nada(S, 0.16), A);
	if (o.manset !== null) { const lb = { anak: 9, dewasakecil: 12, dewasa: 14, besar: 16 }[o.ukuran] * PX_CM * 0.92, x1 = SIKU_X - o.manset * PX_CM, x0 = x1 - lb, k = o.kembung * 5, M = "#3f62a8"; K.garis(`M${x1 - 12},${92 + b + 6}C${x1 - 6},146 ${x1 + 4},158 ${x1 + 26},174`, "#2c3448", 8); K.garis(`M${x1 - 26},${92 + a}C${x1 - 24},150 ${x1 - 14},160 ${x1 - 2},176`, "#2c3448", 8); K.garis(`M${x1 - 12},${92 + b + 6}C${x1 - 6},146 ${x1 + 4},158 ${x1 + 26},174`, "#5b6680", 3); K.bidang(`M${x0 + 5},${92 - a - 6 - k}C${x0 + lb * 0.3},${91 - a - 8 - k} ${x0 + lb * 0.7},${91 - a - 6 - k} ${x1 - 5},${92 - b - 8 - k * 0.8}C${x1},${92 - b - 8 - k * 0.8} ${x1},${92 - b} ${x1},92C${x1},${92 + b} ${x1},${92 + b + 8 + k * 0.8} ${x1 - 5},${92 + b + 8 + k * 0.8}C${x0 + lb * 0.7},${93 + a + 6 + k} ${x0 + lb * 0.3},${93 + a + 8 + k} ${x0 + 5},${92 + a + 6 + k}C${x0},${92 + a + 6 + k} ${x0},${92 + a} ${x0},92C${x0},${92 - a} ${x0},${92 - a - 6 - k} ${x0 + 5},${92 - a - 6 - k}Z`, M, { b: 8, s: 5 }); K.bidang(kotak(x0 + lb * 0.28, 78 - k, lb * 0.44, 18, 4), "#f4f6f8", { b: 2, s: 0 }); K.isi(kotak(x0 + lb * 0.36, 85 - k, lb * 0.28, 4, 1), "#e5484d"); }
	if (o.denyut) K.isi(el(BRAKIALIS.x, BRAKIALIS.y, 6 + o.denyut * 3, 5 + o.denyut * 2), nada(S, 0.2), A);
	L.tepi(TINTA); return L;
}

// ================================================================= pergelangan (nadi radialis)
export const NADI_W = 300, NADI_H = 190; export const RADIALIS = { x: 128, y: 74 };
export function pergelangan(r: Rupa, denyut: number): Lukis {
	const L = new Lukis(NADI_W, NADI_H), K = new Kuas(L, 0, 0, 1, 2), S = warnaKulit(r), D = nada(S, -0.13), DD = nada(S, -0.28); 
	for (let i = 3; i >= 0; i--) K.bidang(kapsul(238, 60 + i * 23, 13, 286 - (i === 3 ? 12 : i === 0 ? 5 : 0), 54 + i * 27, 11.6), S, { b: 4, s: 2.6 }); K.bidang(kapsul(170, 52, 14, 214, 20, 12), S, { b: 4, s: 2.6 });
	const A = "M-20,54C40,56 84,62 124,62C146,48 184,38 222,42C246,46 256,62 256,94C256,126 244,146 218,150C184,152 148,146 126,132C84,134 40,138 -20,140Z"; K.bidang(A, S, { b: 9, s: 5 }); K.garis("M122,66C128,84 128,112 122,130", DD, 4); K.garis("M134,64C139,84 139,112 133,132", D, 3.4); K.garis("M176,58C200,72 200,116 178,142", D, 4.6); K.garis("M206,56C220,72 234,78 252,78", D, 4.6); K.garis("M204,90C222,100 236,104 252,104", D, 4.6); K.isi(el(166, 82, 13, 20), nada(S, 0.16), A); K.garis("M20,96L112,98", D, 3); K.garis("M24,78C60,76 90,76 112,74", campur(S, "#6f9fd0", 0.3), 3);
	K.isi(el(RADIALIS.x - 14, RADIALIS.y, 13 + denyut * 4, 4 + denyut * 2.4), nada(S, 0.12 + denyut * 0.14), A); L.tepi(TINTA); return L;
}

// ================================================================= jari (oksimeter)
export const JARI_W = 300, JARI_H = 190; /** ujung tiap jari: jempol, telunjuk, tengah, manis, kelingking */
export const UJUNG: [number, number][] = [[118, 34], [226, 42], [246, 78], [236, 114], [206, 146]];
export function tanganJari(r: Rupa, oks: number | null, layar?: (L: Lukis, x: number, y: number) => void): Lukis {
	const L = new Lukis(JARI_W, JARI_H), K = new Kuas(L, 0, 0, 1, 2), S = warnaKulit(r), D = nada(S, -0.13);
	const P: [number, number, number][] = [[84, 66, 14], [140, 64, 13], [148, 86, 13.6], [144, 110, 13], [132, 130, 11.6]], kuku = (x: number, y: number, t: number) => { L.simpan(); L.pindah(x, y, 1, 1, t); L.isi(el(1.4, 0, 8, 6.4), nada(S, -0.24)); L.isi(el(1.4, 0, 6.8, 5.2), "#fbd9cf"); L.isi(el(-0.6, -1.6, 3, 1.6), "#fff3ee"); L.pulih(); };
	for (const i of [4, 3, 2, 1, 0]) { const [x, y] = UJUNG[i], [a, b, q] = P[i]; K.bidang(kapsul(a, b, q, x, y, q - 1.4), S, { b: 4, s: 2.4 }); const mx = a + (x - a) * 0.5, my = b + (y - b) * 0.5; K.garis(`M${mx - 1},${my - 6}L${mx + 1},${my + 6}`, D, 3); kuku(x, y, Math.atan2(y - b, x - a)); } const A = "M-20,72C20,72 50,66 76,56C108,44 144,46 156,60C166,92 160,134 144,146C112,158 76,154 50,144C28,138 4,138 -20,138Z"; K.bidang(A, S, { b: 9, s: 5 }); for (const [x, y] of [[138, 70], [146, 92], [142, 114]]) K.garis(`M${x - 6},${y}C${x},${y + 3} ${x + 4},${y + 2} ${x + 8},${y - 1}`, D, 3);
	if (oks !== null) { const [x, y] = UJUNG[oks], [a, b] = P[oks], t = Math.atan2(y - b, x - a); K.garis(`M${x + Math.cos(t) * 20},${y + Math.sin(t) * 20}C${x + 44},${y + 36} 280,150 306,184`, "#2c3448", 6); K.garis(`M${x + Math.cos(t) * 20},${y + Math.sin(t) * 20}C${x + 44},${y + 36} 280,150 306,184`, "#5b6680", 2); K.geser(x, y, () => { K.bidang(kotak(-28, -19, 50, 38, 10), "#f4f6f8", { b: 4, s: 0 }); K.isi(kotak(-26, 10, 46, 8, 4), "#5a8fd8"); K.bidang(kotak(-19, -12, 31, 19, 4), "#0f2c46", { b: 0, s: 0, tepi: 1 }); K.garis("M-15,-3L-9,-3L-6,-8L-2,3L1,-3L8,-3", "#5fe0a0", 2); }, t); layar?.(L, x, y); }
	L.tepi(TINTA); return L;
}

// ================================================================= lutut (refleks patela)
export const LUTUT_W = 260, LUTUT_H = 220; export const PATELA = { x: 128, y: 88 };
export function lutut(r: Rupa, ayun: number): Lukis {
	const L = new Lukis(LUTUT_W, LUTUT_H), K = new Kuas(L, 0, 0, 1, 2), S = warnaKulit(r), D = nada(S, -0.13), DD = nada(S, -0.28); K.bidang(kotak(-10, 82, 112, 26, 8), KASUR, { b: 4, s: 3 }); K.bidang(kotak(-10, 106, 104, 9, 2), "#c9d2dd", { b: 2, s: 0 });
	K.geser(112, 80, () => { K.bidang("M-8,98C-12,112 -10,130 0,132L40,132C54,130 50,112 34,108L22,96Z", S, { b: 5, s: 3 }); K.garis("M34,118C38,120 42,122 46,121", D, 3); K.bidang("M-18,0C-18,40 -12,80 -10,112L20,112C24,82 28,42 26,-2Z", S, { b: 6, s: 4 }); }, -ayun * 0.42);
	K.bidang("M-20,42C30,38 80,42 112,48C136,54 146,74 138,92C130,106 112,106 96,104C60,102 24,104 -20,104Z", S, { b: 8, s: 5 }); K.isi(el(120, 66, 13, 11), nada(S, 0.18)); K.garis("M104,58C116,54 128,58 132,72", D, 4); K.bidang("M-20,30C24,24 62,28 88,38C96,58 94,86 88,106C52,108 20,110 -20,110Z", "#8fbde0", { b: 6, s: 4 }); K.garis("M88,42C94,60 92,86 87,102", nada("#8fbde0", -0.3), 3); K.garis(`M${PATELA.x - 5},${PATELA.y}L${PATELA.x + 5},${PATELA.y}M${PATELA.x},${PATELA.y - 5}L${PATELA.x},${PATELA.y + 5}`, DD, 2.4); L.tepi(TINTA); return L;
}
