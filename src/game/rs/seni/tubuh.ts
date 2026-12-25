/**
 * Tubuh pasien untuk pemeriksaan, bergaya karakter 9.1: bulat, warna datar, garis tepi tebal. Koordinat torso memakai kisi 400×452 yang
 * sama dengan Studio Stetoskop MedPro (src/f9/data/bunyi.ts), jadi titik auskultasi, sumber bunyi, dan gambar selalu di tempat yang sama.
 * Pasien selalu memakai baju atau kain periksa; area sensitif tidak digambar.
 */
import { campur, el, kapsul, kotak, Lukis } from "./raster";
import { garisLuar, kepalaCepat, MIMIK, POTRET_U, tanganWajah, tokoh, warnaKulit, warnaRambutRupa, BAJU_PERIKSA, type Mimik, type Rupa } from "./wajah";
import { hiasDada, jalurBadan, kepalaBelakang, Kuas, leher, lengan, nada, type Tokoh } from "./chibi";

export const TORSO_W = 400, TORSO_H = 452;
export interface OpsiTorso { /** fase napas 0–1 */ napas?: number; /** garis tulang untuk belajar */ rangka?: boolean; /** pakaian dibuka seperlunya: "tutup" = baju periksa utuh */ buka?: boolean; pucat?: boolean; /** ruam contoh: [x, y, r][] relatif 0–1 */ ruam?: [number, number, number][]; kembung?: number }
const kulit = (r: Rupa, p?: boolean) => (p ? campur(warnaKulit(r), "#d9d2e4", 0.42) : warnaKulit(r)), KAIN_P = BAJU_PERIKSA.atas, KAIN_G = "#8fbdd4", SELIMUT = "#8fd0c0";

function rangkaDepan(K: Kuas) {
	const c = "#fff6dc", w = 2.6, G = (p: string) => { K.garis(p, "#a8765c", w + 2.6); K.garis(p, c, w); };
	for (const s of [-1, 1]) { const X = (x: number) => 200 + s * x; G(`M${X(8)},70C${X(50)},62 ${X(112)},74 ${X(142)},80`); for (let i = 1; i <= 7; i++) { const y0 = 78 + i * 22, l = 60 + i * 13; G(`M${X(12)},${y0}Q${X(l * 0.66)},${y0 - 6 + i * 2} ${X(Math.min(136, l + 8))},${y0 + 16 + i * 3}`); } G(`M${X(12)},238C${X(40)},262 ${X(78)},296 ${X(116)},312`); }
	G("M190,78L190,236L200,250L210,236L210,78");
}
function rangkaBelakang(K: Kuas) {
	const c = "#fff6dc", w = 2.6, G = (p: string) => { K.garis(p, "#a8765c", w + 2.6); K.garis(p, c, w); };
	for (let y = 30; y < 440; y += 17) G(`M194,${y}L200,${y + 4}L206,${y}`);
	for (const s of [-1, 1]) { const X = (x: number) => 200 + s * x; G(`M${X(34)},92C${X(72)},84 ${X(100)},80 ${X(124)},78`); G(`M${X(34)},92C${X(38)},140 ${X(46)},180 ${X(58)},206C${X(80)},170 ${X(98)},120 ${X(104)},88`); for (let i = 0; i < 4; i++) G(`M${X(10)},${214 + i * 24}Q${X(60)},${206 + i * 27} ${X(128)},${236 + i * 24}`); }
}
/** Torso tampak depan atau belakang pada skala k (k = 0,6 → 240×271 piksel). */
export function torso(r: Rupa, sisi: "d" | "b", k: number, o: OpsiTorso = {}): Lukis {
	const L = new Lukis(TORSO_W * k, TORSO_H * k), n = o.napas ?? 0, S = kulit(r, o.pucat), D = nada(S, -0.13), DD = nada(S, -0.26), T = tokoh(r), g = T.gaya, gm = (r.gemuk ?? 0) * 6, w = (r.sex === "L" ? 0 : 6) - n * 3 - gm, K = new Kuas(L, 0, -n * 2.4 * k, k, 2.1 / k), X = (s: number, x: number) => 200 + s * x;
	const BADAN = `M156,20C140,42 104,52 ${76 + w},66C${50 + w},80 ${48 + w},124 ${54 + w},176C${60 + w},232 ${74 + w},292 ${70 + w},352L${66 + w},480L${334 - w},480L${330 - w},352C${326 - w},292 ${340 - w},232 ${346 - w},176C${352 - w},124 ${350 - w},80 ${324 - w},66C296,52 260,42 244,20Z`;
	if (g === "panjang" || g === "bob" || g === "kuncir") if (sisi === "d") K.bidang(g === "panjang" ? "M92,-30C70,40 74,90 96,120L304,120C326,90 330,40 308,-30Z" : "M100,-30C88,10 92,30 110,42L290,42C308,30 312,10 300,-30Z", nada(T.rambut, -0.2), { b: 0, s: 0 });
	for (const s of [-1, 1]) K.bidang(`M${X(s, 130 - w)},84C${X(s, 186 - w)},92 ${X(s, 204 - w)},130 ${X(s, 206 - w)},186L${X(s, 206 - w)},352C${X(s, 196)},364 ${X(s, 168)},364 ${X(s, 158)},352L${X(s, 146 - w)},190Z`, s > 0 ? nada(S, -0.06) : S, { b: 12, s: 6 });
	K.bidang(BADAN, S, { b: 16, s: 7 }); K.isi("M160,-20L240,-20L246,26C238,56 162,56 154,26Z", D); K.garis("M155,24C166,50 234,50 245,24", DD, 3.4);
	if (sisi === "d") {
		for (const s of [-1, 1]) K.garis(`M${X(s, 20)},76C${X(s, 56)},66 ${X(s, 92)},70 ${X(s, 118)},80`, D, 6); K.garis("M192,78C196,84 204,84 208,78", DD, 4); for (const s of [-1, 1]) K.garis(`M${X(s, 24)},262C${X(s, 50)},284 ${X(s, 84)},304 ${X(s, 108)},312`, D, 5);
		if (r.sex === "L") { K.garis("M200,112L200,196", D, 4); for (const s of [-1, 1]) K.isi(el(X(s, 82), 178, 7, 6), nada(campur(S, "#b8645a", 0.35), 0)); } K.isi(el(200, 408, 7, 9), DD); K.garis("M190,398C196,394 204,394 210,398", D, 4); if (o.kembung) K.sabit("M112,300C150,276 250,276 288,300C306,350 300,430 270,470L130,470C100,430 94,350 112,300Z", nada(S, 0.1), 10, 12);
	} else {
		for (let y = 58; y < 440; y += 22) K.garis(`M200,${y}L200,${y + 10}`, D, 5); for (const s of [-1, 1]) { K.garis(`M${X(s, 40)},98C${X(s, 40)},142 ${X(s, 48)},180 ${X(s, 62)},202C${X(s, 78)},186 ${X(s, 94)},152 ${X(s, 102)},116`, D, 6); K.garis(`M${X(s, 22)},300C${X(s, 30)},340 ${X(s, 30)},384 ${X(s, 24)},430`, D, 4); }
	}
	for (const [x, y, q] of o.ruam ?? []) { const m = campur("#e8605f", S, 0.32); K.isi(el(x * 400, y * 452, q * 400, q * 380), m, BADAN); for (const [a, b, z] of [[-0.4, -0.3, 0.3], [0.45, 0.1, 0.36], [-0.1, 0.5, 0.26]]) K.isi(el((x + a * q) * 400, (y + b * q) * 452, z * q * 400), nada(m, -0.12), BADAN); }
	if (o.rangka) (sisi === "d" ? rangkaDepan : rangkaBelakang)(K);
	const kain = (p: string) => { K.bidang(p, KAIN_P, { b: 8, s: 4 }); }, titik = (p: string, y0: number, y1: number) => { const P: [number, number][] = []; for (let y = y0, i = 0; y < y1; y += 22, i++) for (let x = 40 + (i % 2) * 15; x < 370; x += 30) P.push([x, y]); K.pola(p, KAIN_G, P, 4); };
	if (!o.buka || r.sex === "P") {
		if (sisi === "d") { const p = o.buka ? "M60,142C100,170 300,170 340,142C350,186 342,250 330,302C326,352 330,400 334,446L66,446C70,400 74,352 70,302C58,250 50,186 60,142Z" : "M92,50C104,120 150,160 200,160C250,160 296,120 308,50L344,80C350,160 346,240 336,330L64,330C54,240 50,160 56,80Z"; if (o.buka) for (const s of [-1, 1]) K.bidang(`M${X(s, 96)},56L${X(s, 112)},54L${X(s, 104)},154L${X(s, 84)},154Z`, KAIN_P, { b: 0, s: 0 }); kain(p); titik(p, o.buka ? 172 : 110, o.buka ? 440 : 330); }
		else { for (const s of [-1, 1]) { const p = `M${X(s, 86)},54C${X(s, 96)},100 ${X(s, 100)},160 ${X(s, 100)},220C${X(s, 100)},300 ${X(s, 94)},380 ${X(s, 96)},480L${X(s, 136 - w)},480L${X(s, 132 - w)},352C${X(s, 128 - w)},292 ${X(s, 142 - w)},232 ${X(s, 148 - w)},176C${X(s, 152 - w)},124 ${X(s, 150 - w)},86 ${X(s, 124 - w)},66Z`; kain(p); titik(p, 90, 440); }
			for (const y of [66, 252]) { K.garis(`M${y > 100 ? 104 : 116},${y}L200,${y + 6}L${y > 100 ? 296 : 284},${y}`, KAIN_G, 6); for (const s of [-1, 1]) K.bidang(`M200,${y + 6}C${X(s, 12)},${y - 10} ${X(s, 30)},${y - 8} ${X(s, 30)},${y + 6}C${X(s, 30)},${y + 20} ${X(s, 12)},${y + 20} 200,${y + 6}Z`, KAIN_P, { b: 0, s: 0 }); K.garis(`M196,${y + 8}L188,${y + 34}M204,${y + 8}L212,${y + 34}`, KAIN_G, 5); } }
	}
	K.bidang("M30,432C110,446 290,446 370,432L376,500L24,500Z", SELIMUT, { b: 0, s: 5 });
	// dagu, atau tengkuk dari belakang
	if (sisi === "d") { if (g === "hijab") K.bidang("M84,-40C84,14 120,44 200,46C280,44 316,14 316,-40Z", T.rambut, { b: 8, s: 0 }); K.bidang(g === "hijab" ? "M116,-40C118,2 150,20 200,20C250,20 282,2 284,-40Z" : "M92,-40C94,6 132,24 164,24L236,24C268,24 306,6 308,-40Z", S, { b: 10, s: 0 }); K.garis("M190,-6C196,0 204,0 210,-6", "#a8485a", 5); }
	else if (g !== "botak") K.bidang(g === "hijab" ? "M70,-40C64,30 100,70 200,72C300,70 336,30 330,-40Z" : g === "panjang" ? "M76,-40C66,50 72,120 92,150C160,166 240,166 308,150C328,120 334,50 324,-40Z" : g === "bob" ? "M84,-40C78,10 82,34 98,44L302,44C318,34 322,10 316,-40Z" : "M92,-40C96,4 128,22 200,24C272,22 304,4 308,-40Z", T.rambut, { b: 10, s: 0 }); if (sisi === "b" && g === "kuncir") { K.bidang("M178,-40C170,40 178,96 200,120C222,96 230,40 222,-40Z", T.rambut, { b: 9, s: 0 }); K.garis("M196,-20C192,30 194,70 200,96", nada(T.rambut, 0.24), 5); }
	return L;
}

/** Perut dilihat dari atas, pasien telentang: kisi 320×300 untuk peta kuadran. */
export function perut(r: Rupa, k: number, o: OpsiTorso & { tekan?: { x: number; y: number; d: number } } = {}): Lukis {
	const L = new Lukis(320 * k, 300 * k), S = kulit(r, o.pucat), D = nada(S, -0.13), DD = nada(S, -0.26), n = o.napas ?? 0, kb = 1 + (o.kembung ?? 0) * 0.08 + n * 0.012 + (r.gemuk ?? 0) * 0.04, K0 = new Kuas(L, 0, 0, k, 2.1 / k); K0.isi(kotak(-6, -6, 332, 312), "#e9f1f4"); for (let y = 10; y < 300; y += 26) K0.garis(`M0,${y}L320,${y}`, "#d9e6ec", 3);
	const K = new Kuas(L, 160 * k * (1 - kb), 0, k, 2.1 / k); (K as { U: number }).U = k; L.pindah(160 * k * (1 - kb), 0, k * kb, k); const B = "M36,-20C32,40 44,84 52,126C58,166 44,214 34,320L286,320C276,214 262,166 268,126C276,84 288,40 284,-20Z"; K.bidang(B, S, { b: 14, s: 6 });
	for (const s of [-1, 1]) K.garis(`M${160 + s * 10},22C${160 + s * 38},44 ${160 + s * 68},64 ${160 + s * 92},78`, D, 5); K.garis("M160,46L160,126", D, 4); K.isi(el(160, 162, 6.4, 8.4), DD); K.garis("M150,152C156,148 164,148 170,152", D, 4); if (o.kembung) K.sabit("M80,120C96,70 224,70 240,120C254,180 240,240 200,256L120,256C80,240 66,180 80,120Z", nada(S, 0.12), 12, 14);
	for (const [x, y, q] of o.ruam ?? []) K.isi(el(x * 320, y * 300, q * 320), campur("#e8605f", S, 0.32), B);
	if (o.tekan) { const t = o.tekan, d = Math.min(1, t.d), x = t.x * 320, y = t.y * 300; K.isi(el(x, y, 22 + d * 10, 17 + d * 7), D, B); K.isi(el(x + 1, y + 2, 14 + d * 7, 10 + d * 5), nada(S, -0.13 - d * 0.1), B); }
	K0.pakai(); K0.bidang("M-10,-20L330,-20L330,14C280,32 214,10 160,16C106,10 40,32 -10,14Z", KAIN_P, { b: 5, s: 0 }); for (let x = 8; x < 320; x += 26) K0.isi(el(x, 4, 3.4, 3.4), KAIN_G); K0.bidang("M-10,250C50,234 110,252 160,248C210,252 270,234 330,250L330,330L-10,330Z", SELIMUT, { b: 0, s: 7 });
	return L;
}

export interface OpsiDuduk extends OpsiTorso { baju?: "biasa" | "periksa"; /** tangan: istirahat di paha, menopang ke depan (tripod), memegang perut/dada, terangkat */ tangan?: "paha" | "tripod" | "perut" | "dada" | "angkat"; angkat?: [number, number]; latar?: boolean }
/** Letak pasien duduk pada kanvas 176×262: wajah di (88, 84), satu piksel sprite = 9 piksel. */
export const DUDUK_W = 176, DUDUK_H = 262, DUDUK_X = 88, DUDUK_Y = 84, DUDUK_U = 9;
const SIMPAN = new Map<string, Lukis>();
/** Kosongkan simpanan badan pasien duduk. */
export const lupakanBadan = () => SIMPAN.clear();
function tungkaiDuduk(K: Kuas, T: Tokoh) {
	const B = T.baju, S = T.kulit, kaki = B.rok || B === BAJU_PERIKSA ? S : B.bawah, paha = B === BAJU_PERIKSA ? SELIMUT : B.rok ? B.atas : B.bawah, q = T.anak ? 0.8 : 1;
	for (const s of [-1, 1]) { const g = s > 0 ? -0.08 : 0; K.bidang(`M${s * 0.9 * q},13.6L${s * 3.9 * q},13.6L${s * 3.7 * q},16.8L${s * 1.1 * q},16.8Z`, nada(kaki, g), { b: 0.4, s: 0 }); K.bidang(`M${s * 0.7 * q},16.6C${s * 0.9},15.9 ${s * 3.4 * q},15.9 ${s * 4.1 * q},16.9C${s * 4.4 * q},17.9 ${s * 4.1 * q},18.4 ${s * 3.4 * q},18.4L${s * 1.1 * q},18.4C${s * 0.6 * q},18.4 ${s * 0.5 * q},17.6 ${s * 0.7 * q},16.6Z`, B === BAJU_PERIKSA ? nada(S, g) : B.sepatu, { b: 0.5, s: 0.3 }); }
	for (const s of [-1, 1]) K.bidang(`M${s * 0.05},11.2L${s * 4.9 * q},11C${s * 5.4 * q},12 ${s * 5.2 * q},13.6 ${s * 4.4 * q},14.3C${s * 3.2 * q},14.9 ${s * 1.2 * q},14.8 ${s * 0.15},14.2Z`, nada(paha, s > 0 ? -0.07 : 0), { b: 0.5, s: 0.35 });
}
/** Pasien duduk di tepi ranjang, seluruh badan. k = 1 → 176×262 piksel. */
export function duduk(r: Rupa, mm: Partial<Mimik> = {}, k = 1, o: OpsiDuduk = {}): Lukis {
	const m0 = { ...MIMIK, ...mm }, tr = o.tangan === "tripod", m: Mimik = { ...m0, dy: m0.dy + (tr ? 5 : 0) }, n = o.napas ?? m.napas, per = o.baju !== "biasa", T0 = tokoh(r, per ? BAJU_PERIKSA : undefined), T: Tokoh = m.pucat ? { ...T0, kulit: kulit(r, true) } : T0, U = DUDUK_U * k, S = T.kulit, w = T.baju.jas ?? T.baju.atas, naik = -n * 0.26;
	const kunci = JSON.stringify([r, k, o, n, m.pucat, m.dx, m.dy, !!m.tangan]), ada = SIMPAN.get(kunci), L = ada ? ada.salin() : new Lukis(DUDUK_W * k, DUDUK_H * k), K = new Kuas(L, DUDUK_X * k, DUDUK_Y * k, U);
	if (!ada) {
		if (o.latar !== false) { for (const s of [-1, 1]) K.bidang(kotak(s * 8 - 0.5, 13, 1, 9), "#aab4c4", { b: 0.3, s: 0 }); K.bidang(kotak(-9.4, 11.6, 18.8, 2.5, 0.7), "#7fcab8", { b: 0.5, s: 0.4 }); K.bidang(kotak(-9, 13.9, 18, 0.9, 0.2), "#c9d2dd", { b: 0.25, s: 0 }); }
		kepalaBelakang(K, T, m); tungkaiDuduk(K, T); K.geser(0, naik, () => { leher(K, T, S); K.bidang(jalurBadan(T, 11.8), w, { b: 0.9, s: 0.36 }); hiasDada(K, T, 11.8); });
		if (SIMPAN.size > 20) SIMPAN.delete(SIMPAN.keys().next().value as string); SIMPAN.set(kunci, L.salin());
	}
	const q = T.anak ? 0.8 : 1, A = (s: -1 | 1): [number, number, number, number, number, number] => { const bx = s * 5 * q, a = o.angkat?.[s < 0 ? 0 : 1] ?? 1; if (tr) return [bx, 7, s * 6.6 * q, 9.6, s * 4.4 * q, 13]; if (o.tangan === "perut") return [bx, 7, s * 6.6 * q, 9.6, s * 1.2, s < 0 ? 10.4 : 9.7]; if (o.tangan === "dada" && s < 0) return [bx, 7, s * 6.7 * q, 9.4, -0.9, 8]; if (o.tangan === "angkat") return [bx, 7, s * (6.6 + a * 1.1) * q, 9.4 - a * 2.6, s * (7.4 + a * 1.5) * q, 12.2 - a * 7]; return [bx, 7, s * 6.5 * q, 9.7, s * 3.5 * q, 12.2]; };
	K.geser(0, naik, () => { lengan(K, T, S, A(1), 1, { baju: w }); if (!m.tangan) lengan(K, T, S, A(-1), -1, { baju: w }); }); kepalaCepat(K, T, m, "duduk" + JSON.stringify(r)); if (m.tangan) tanganWajah(K, T, { ...m, dx: (m.dx * DUDUK_U) / DUDUK_U, dy: m.dy }); void POTRET_U; void warnaRambutRupa; void kapsul; garisLuar(L, U); return L;
}
