/** MedPro 9 — pelukis kulit (fitur 24): peta tinggi dan warna dihitung per piksel lalu disinari, sehingga papul menonjol, ulkus cekung, dan sisik menangkap cahaya. Semua gambar dibuat program, bukan foto pasien. */
export type Morf = "makula" | "papul" | "plak" | "nodul" | "vesikel" | "bula" | "pustul" | "urtika" | "petekie" | "komedo" | "kista" | "erosi" | "ulkus" | "fisura" | "ekskoriasi" | "likenifikasi" | "atrofi" | "sikatriks";
export type Warna = "eritema" | "keunguan" | "hiper" | "hipo" | "depig" | "hitam" | "kuning" | "kulit";
export type Muka = "halus" | "skuama" | "tebal" | "madu" | "krhitam" | "verukosa" | "delle" | "basah";
export type Susun = "soliter" | "kelompok" | "diskret" | "linear" | "anular" | "polisiklik" | "target" | "konfluens" | "dermatomal" | "folikular" | "serpiginosa" | "satelit";
export interface Lesi { m: Morf; w: Warna; mm: number; bt: "tegas" | "difus"; tp: "rata" | "aktif" | "acak"; mu: Muka[]; su: Susun; tn: number; bn?: number }
/** Enam warna kulit dari paling terang sampai paling gelap. */
export const TON: [number, number, number][] = [[243, 212, 193], [232, 192, 164], [212, 164, 127], [176, 123, 86], [127, 82, 55], [80, 51, 37]];

const hs = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hl = (t: number) => t * t * (3 - 2 * t), lem = (a: number, b: number, x: number) => hl(Math.max(0, Math.min(1, (x - a) / (b - a))));
const drau = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y), u = hl(x - X), v = hl(y - Y), a = hs(X, Y, s), b = hs(X + 1, Y, s), c = hs(X, Y + 1, s), d = hs(X + 1, Y + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, y: number, s: number, o = 4) => { let a = .5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * drau(x, y, s + i * 17); n += a; x *= 2.03; y *= 2.03; a *= .5; } return r / n; };
/** Derau sel: jarak ke titik terdekat dan kedua (untuk garis kulit, sisik, dan permukaan verukosa). */
const SEL = { a: 0, b: 0, id: 0 }; const sel = (x: number, y: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = X + i, cy = Y + j, h1 = hs(cx, cy, s), dx = cx + h1 - x, dy = cy + hs(cx, cy, s + 7) - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = h1; } else if (d < b) b = d; } SEL.a = Math.sqrt(a); SEL.b = Math.sqrt(b); SEL.id = id; return SEL; };

interface El { x: number; y: number; r: number; s: number; f?: number }
/** Lebar pandang (mm) supaya seluruh susunan terlihat. */
export function pandang(l: Lesi): number { const r = l.mm; if (l.m === "petekie") return 46; const k: Record<Susun, number> = { soliter: 1.9, kelompok: 6, diskret: 9, linear: 11, anular: 1.6, polisiklik: 1.9, target: 1.7, konfluens: 5.2, dermatomal: 15, folikular: 8.5, serpiginosa: 1.8, satelit: 1.8 }; const b = r * (["anular", "polisiklik", "target", "serpiginosa", "satelit"].includes(l.su) ? k[l.su] : k[l.su]); return Math.max(l.m === "fisura" || l.m === "ekskoriasi" ? 38 : 18, Math.min(230, b)); }
function letak(l: Lesi, F: number): El[] {
	const R = l.mm / 2, bn = l.bn ?? 5, E: El[] = [], h = (i: number, k: number) => hs(i, k, bn), pas = (x: number, y: number, r: number, jr: number) => E.every((e) => Math.hypot(e.x - x, e.y - y) > (e.r + r) * jr);
	const sebar = (n: number, lbx: number, lby: number, jr: number, vr = .35) => { for (let i = 0, c = 0; c < n && i < n * 26; i++) { const x = (h(i, 1) - .5) * lbx, y = (h(i, 2) - .5) * lby, r = R * (1 - vr + h(i, 3) * vr * 2); if (pas(x, y, r, jr)) { E.push({ x, y, r, s: i + 1, f: h(i, 4) }); c++; } } };
	if (l.m === "petekie") { sebar(l.su === "soliter" ? 14 : 46, F * .96, F * .96, 1.35, .5); return E; }
	switch (l.su) {
		case "kelompok": { for (let i = 0, c = 0; c < 11 && i < 400; i++) { const a = h(i, 1) * 6.283, q = Math.pow(h(i, 2), .6) * R * 4.4, r = R * (.62 + h(i, 3) * .6); if (pas(Math.cos(a) * q, Math.sin(a) * q * .85, r, .93)) { E.push({ x: Math.cos(a) * q, y: Math.sin(a) * q * .85, r, s: i + 1, f: h(i, 4) }); c++; } } break; }
		case "diskret": sebar(17, F * .98, F * .98, 1.5); break;
		case "folikular": for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = (j + 2) * 5 + i + 3; if (h(k, 9) < .84) E.push({ x: (i + (j & 1) * .5 + (h(k, 1) - .5) * .5) * R * 3.7, y: (j + (h(k, 2) - .5) * .5) * R * 3.7, r: R * (.6 + h(k, 3) * .6), s: k, f: h(k, 4) }); } break;
		case "linear": for (let i = -4; i <= 4; i++) E.push({ x: i * R * 2.25, y: (h(i + 9, 2) - .5) * R * .9 + i * R * .5, r: R * (.75 + h(i + 9, 3) * .45), s: i + 9, f: h(i + 9, 4) }); break;
		case "konfluens": for (let i = 0; i < 26; i++) { const q = Math.pow(h(i, 2), .7) * R * 4.3, a = h(i, 1) * 6.283; E.push({ x: Math.cos(a) * q, y: Math.sin(a) * q, r: R * (.55 + h(i, 3) * .75), s: i + 1, f: h(i, 4) }); } break;
		case "dermatomal": for (let k = 0; k < 5; k++) { const cx = (k - 2) * R * 6.2, cy = (k - 2) * R * 1.5 + (h(k, 8) - .5) * R * 3; for (let i = 0, c = 0; c < 7 && i < 160; i++) { const a = h(i + k * 200, 1) * 6.283, q = Math.pow(h(i + k * 200, 2), .6) * R * 3.1, r = R * (.6 + h(i + k * 200, 3) * .55); if (pas(cx + Math.cos(a) * q, cy + Math.sin(a) * q, r, .95)) { E.push({ x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q, r, s: i + k * 200, f: h(i, 4) }); c++; } } } break;
		case "satelit": { E.push({ x: 0, y: 0, r: R, s: 1, f: .5 }); for (let i = 0; i < 15; i++) { const a = h(i, 1) * 6.283, q = R * (1.14 + h(i, 2) * .34); E.push({ x: Math.cos(a) * q, y: Math.sin(a) * q, r: R * (.035 + h(i, 3) * .055), s: i + 2, f: .5 }); } break; }
		default: E.push({ x: 0, y: 0, r: R, s: 1, f: .5 });
	}
	return E;
}
const HB = [.13, .95, .8], ML = [.5, .82, 1.05];
/** Lukis kulit dengan lesinya ke kanvas persegi berukuran N piksel. */
export function lukisKulit(cv: HTMLCanvasElement, l: Lesi, N: number, F = pandang(l)): void {
	cv.width = cv.height = N; const g = cv.getContext("2d")!, I = g.createImageData(N, N), D = I.data, n = N * N, H = new Float32Array(n), A = new Float32Array(n * 3), G = new Float32Array(n), px = F / N, R = l.mm / 2, bn = l.bn ?? 5, E = letak(l, F), cincin = ["anular", "polisiklik", "serpiginosa"].includes(l.su), T = TON[l.tn] ?? TON[2], gelap = l.tn / 5;
	const MU = new Set(l.mu), garis = l.m === "fisura" || l.m === "ekskoriasi", CR: [number, number, number][] = l.su === "polisiklik" ? [[-R * .5, -R * .18, R * .56], [R * .42, -R * .32, R * .5], [R * .12, R * .42, R * .6]] : [[0, 0, R]], wd = l.su === "serpiginosa" ? R * .17 : R * .24;
	const SP: [number, number][] = l.su === "serpiginosa" ? Array.from({ length: 44 }, (_, i) => { const u = (i / 43 - .5) * 2; return [u * R, Math.sin(u * 4.1) * R * .34 + Math.sin(u * 9 + 1) * R * .07] as [number, number]; }) : [];
	const L: { x: number; y: number; a: number; p: number; w: number; s: number }[] = []; if (garis) for (let i = 0; i < (l.m === "fisura" ? 5 : 7); i++) L.push({ x: (hs(i, 1, bn) - .5) * F * .55, y: (hs(i, 2, bn) - .5) * F * .5, a: l.m === "fisura" ? .25 + (hs(i, 3, bn) - .5) * .9 : -.75 + (hs(i, 3, bn) - .5) * .5, p: l.mm * (.35 + hs(i, 4, bn) * .5), w: l.m === "fisura" ? .55 + hs(i, 5, bn) * .5 : .5 + hs(i, 5, bn) * .7, s: i });
	const rapat = F > 95 ? 1.7 : F > 55 ? 1.05 : .66, ampK = .026 * rapat + .004, lunak = l.bt === "tegas" ? Math.max(.22, px * 1.2) : Math.max(1.1, R * .42), tepiA = l.tp === "acak" ? .42 : l.bt === "tegas" ? .15 : .2;
	for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
		const k = j * N + i, x = (i - N / 2) * px, y = (j - N / 2) * px, wx = x + (drau(x * .32 + 40, y * .32, 3) - .5) * 1.4, wy = y + (drau(x * .32, y * .32 + 40, 5) - .5) * 1.4;
		// Garis kulit normal dan pori.
		const c1 = sel(wx / rapat, wy / (rapat * .8), 11), g1 = Math.min(1, (c1.b - c1.a) * 2.6); let h = ampK * g1, gls = .16, r = T[0], q = T[1], b = T[2]; const bel = fbm(x * .055 + 9, y * .055, 21, 3) - .5, bt2 = fbm(x * .4, y * .4, 29, 3) - .5; r *= 1 + bel * .1 + bt2 * .05; q *= 1 + bel * .15 + bt2 * .07; b *= 1 + bel * .17 + bt2 * .07; const seri = (1 - g1) * .035; r *= 1 - seri; q *= 1 - seri * 1.3; b *= 1 - seri * 1.4;
		// Jarak bertanda ke lesi (mm, negatif di dalam).
		let sd = 1e9, e0 = E[0]; const nz = (fbm(x / Math.max(1.4, R * .72) + bn, y / Math.max(1.4, R * .72), 41, 4) - .5) * 2.3;
		if (garis) { let m = 1e9; for (const s of L) { const ca = Math.cos(s.a), sa = Math.sin(s.a), u = (x - s.x) * ca + (y - s.y) * sa, v = -(x - s.x) * sa + (y - s.y) * ca + (drau(u * .5 + s.s * 9, s.s, 61) - .5) * (l.m === "fisura" ? 2.6 : .9), pj = Math.abs(u) / s.p, w = s.w * Math.max(0, 1 - pj * pj) * (l.m === "fisura" ? .62 : .8), d = Math.abs(v) - w + (pj > 1 ? (pj - 1) * s.p : 0); if (d < m) m = d; } sd = m; }
		else if (cincin) { if (l.su === "serpiginosa") { let m9 = 1e9; for (const [a, c] of SP) { const d9 = (x - a) ** 2 + (y - c) ** 2; if (d9 < m9) m9 = d9; } sd = Math.sqrt(m9) - wd * .42; } else { let m = 1e9; for (const [cx, cy, cr] of CR) { const d = Math.hypot(x - cx, y - cy) - cr; if (d < m) m = d; } sd = m; } }
		else for (const e of E) { const d = Math.hypot(x - e.x, y - e.y) - e.r; if (d < sd) { sd = d; e0 = e; } }
		sd += nz * tepiA * (garis ? .5 : cincin ? R * .3 : e0.r) * (l.m === "vesikel" || l.m === "bula" || l.m === "pustul" || l.m === "papul" || l.m === "petekie" || l.m === "komedo" ? .35 : 1);
		const Re = garis ? 1.2 : cincin ? wd : e0.r, dal = -sd; let m = lem(-lunak * .5, lunak * .5, dal), warnaK = 1, tgh = m;
		// Cincin: tepi aktif, bagian tengah menyembuh.
		if (cincin && l.su !== "serpiginosa") { const z = Math.max(0, 1 - Math.abs(dal - wd * .55) / (wd * .75)); tgh = m * lem(0, .55, z); warnaK = .34 + .66 * lem(0, .5, z); if (dal > wd * 1.4) tgh *= .12; } else if (l.tp === "aktif") { const z = Math.max(0, 1 - Math.abs(dal - Re * .12) / (Re * .16)); tgh = m * (.45 + .55 * z); warnaK = .55 + .45 * z; }
		const rl = garis ? 0 : Math.max(0, 1 + sd / Re); // 0 pusat, 1 tepi
		let tgt = 1; if (l.su === "target") { const z = Math.hypot(x, y) / R; tgt = z < .34 ? 1.15 : z < .66 ? .22 : z < 1 ? .8 : 1; }
		// ---- tinggi menurut bentuk
		const kub = (p: number) => Math.sqrt(Math.max(0, 1 - Math.min(1, rl) ** p));
		switch (l.m) {
			case "papul": h = h * (1 - m * .55) + m * Re * .42 * kub(2.2) * (cincin ? .3 : 1) * (1 + nz * .06); gls += m * .1; break;
			case "plak": h = h * (1 - m * .3) + Math.min(1.1, .3 + R * .035) * tgh * lem(-.2, Math.min(3.4, Re * .42), dal) * (.86 + .28 * fbm(x * .3, y * .3, 77, 3)); gls += m * .04; break;
			case "nodul": { const z = Math.max(0, 1 - Math.hypot(x - e0.x, y - e0.y) / (e0.r * 1.5)); h += e0.r * .5 * hl(z) + 0; gls += m * .1; break; }
			case "kista": { const z = Math.max(0, 1 - Math.hypot(x - e0.x, y - e0.y) / (e0.r * 1.25)); h += e0.r * .62 * hl(Math.min(1, z * 1.15)); gls += m * .14; break; }
			case "sikatriks": h = h * (1 - m * .92) + m * Math.min(3.4, R * .24) * lem(0, Re * .34, dal) * (1 + .1 * nz); gls += m * .34; break;
			case "vesikel": case "bula": case "pustul": h = h * (1 - m * .92) + m * Re * (l.m === "bula" ? .4 : .5) * kub(2.8); gls += m * (l.m === "pustul" ? .5 : 1.05); break;
			case "urtika": { const z = lem(0, Math.min(3.4, Re * .4), dal); h = h * (1 - z * .3) + z * Math.min(1.6, .6 + R * .035); gls += z * .05; break; }
			case "komedo": { h = h * (1 - m * .9) + m * Re * .22 * kub(2); gls += m * .08; break; }
			case "erosi": h = h * (1 - m) - m * .32 + m * .05 * fbm(x * 1.7, y * 1.7, 71, 2); gls += m * .55; break;
			case "ulkus": { const dl = lem(0, Math.max(.9, Re * .2), dal), rim = Math.max(0, 1 - Math.abs(sd - .5) / 1.9); h = h * (1 - dl) - dl * Math.min(3.2, 1 + R * .12) + rim * .75 + dl * .55 * (fbm(x * .9, y * .9, 73, 3) - .4); gls += dl * .5; break; }
			case "fisura": { h -= lem(0, .5, dal) * 1.1; const pj = Math.max(0, 1 - Math.max(0, sd) / 3.4); h += pj * .14 * g1; break; }
			case "ekskoriasi": h -= lem(0, .45, dal) * .22; gls += m * .3; break;
			case "likenifikasi": { const c2 = sel(wx / 1.9, wy / 1.5, 83), z = Math.min(1, (c2.b - c2.a) * 2.1); h = h * (1 - m) + m * (.5 + .52 * z); const s2 = (1 - z) * .32 * m; r *= 1 - s2 * .8; q *= 1 - s2; b *= 1 - s2; break; }
			case "atrofi": { const kr = fbm(x * .42 + y * .3, y * 1.9 - x * .2, 91, 3), z = lem(-.5, Re * .5, dal); h = h * (1 - z * .85) - z * .22 + z * .2 * kr; gls += z * .55; r *= 1 + z * .02; q *= 1 - z * .06; b *= 1 - z * .03; break; }
			default: break;
		}
		// ---- warna
		const ws = m * warnaK * tgt, hb = (z: number) => { r *= Math.exp(-HB[0] * z * (1 + gelap * .9)); q *= Math.exp(-HB[1] * z * (1 - gelap * .4)); b *= Math.exp(-HB[2] * z * (1 - gelap * .45)); if (gelap < .7) r = r + (232 - r) * z * .15 * (1 - gelap); }, camp = (R9: number, G9: number, B9: number, a: number) => { r += (R9 - r) * a; q += (G9 - q) * a; b += (B9 - b) * a; }, bc = .84 + .32 * fbm(x * .8, y * .8, 101, 3);
		if (l.m === "petekie") { const u = e0.f ?? .5; camp(gelap > .5 ? 74 : 142, gelap > .5 ? 18 : 24, gelap > .5 ? 34 : 48, m * (.5 + u * .42)); }
		else switch (l.m === "vesikel" || l.m === "bula" || l.m === "pustul" ? "kulit" : l.w) { case "eritema": hb(.62 * ws * bc); break; case "keunguan": hb(.5 * ws * bc); r *= 1 - .2 * ws; b *= 1 + .12 * ws; break; case "hiper": { const z = .52 * ws * bc; r *= Math.exp(-ML[0] * z); q *= Math.exp(-ML[1] * z); b *= Math.exp(-ML[2] * z); break; } case "hipo": camp(T[0] + (250 - T[0]) * (.32 + gelap * .16), T[1] + (228 - T[1]) * (.34 + gelap * .16), T[2] + (206 - T[2]) * (.34 + gelap * .16), ws * .86 * bc); break; case "depig": camp(250, 236, 226, ws * .93); break; case "hitam": camp(46, 34, 34, ws * .86 * bc); break; case "kuning": camp(222, 176, 92, ws * .6 * bc); break; default: break; }
		if (l.m === "urtika") { const z = lem(Re * .25, Re * .95, dal); camp(250, 224, 212, z * .5 * (1 - gelap * .55)); hb(Math.max(0, 1 - Math.abs(sd - Re * .1) / (Re * .55)) * .3 * (1 - m * .2)); }
		if (l.m === "vesikel" || l.m === "bula") { camp(250, 230, 200, m * .42 * (1 - gelap * .5)); const hr = l.w === "kulit" ? .12 : .52; hb(sd > 0 ? Math.max(0, 1 - sd / (Re * 1.1)) * hr : hr * .3); const z = m * lem(.55, 1, rl); r *= 1 - z * .05; q *= 1 - z * .12; b *= 1 - z * .12; }
		if (l.m === "pustul") { const z = lem(1.02, .35, rl) * m; camp(243, 226, 150, z * .9); hb(Math.max(0, 1 - Math.max(0, sd) / (Re * .9)) * (sd > -Re * .25 ? .52 : 0)); }
		if (l.m === "erosi" || l.m === "ulkus") { const dl = lem(0, .5, dal); camp(gelap > .5 ? 176 : 206, gelap > .5 ? 62 : 70, gelap > .5 ? 66 : 74, dl * .86); if (l.m === "ulkus") { const f = fbm(x * .42 + 5, y * .42, 111, 3); camp(228, 206, 138, dl * lem(.5, .7, f) * .8); camp(120, 24, 34, dl * lem(.46, .26, f) * .5); } }
		if (l.m === "fisura") { const dl = lem(-.05, .35, dal); camp(122, 26, 30, dl * .88); hb(Math.max(0, 1 - Math.max(0, sd) / 2.6) * .26); } if (l.m === "ekskoriasi") { camp(152, 32, 34, m * .78); hb(Math.max(0, 1 - Math.max(0, sd) / 1.5) * .28); if (fbm(x * 1.6, y * 1.6, 117, 2) > .55) { camp(92, 34, 24, m * .75); h += m * .2; } }
		if (l.m === "komedo") { const z = lem(.62, .4, rl) * m; if ((e0.f ?? .5) > .38) camp(38, 30, 28, z * .94); else camp(250, 238, 214, m * .55); } if (l.m === "sikatriks") { camp(226, 158, 150, m * .4 * (1 - gelap * .7)); } if (l.m === "nodul" && l.w === "eritema") hb(.12 * m);
		// ---- permukaan
		if (!garis && l.m !== "petekie") {
			const mk = Math.max(0, Math.min(1, tgh * 1.1));
			if (MU.has("skuama")) { const c2 = sel(wx / 1.25, wy / .95, 131), z = lem(.42, .68, fbm(x * .75, y * .75, 133, 3)) * mk * lem(.02, .2, c2.b - c2.a); camp(246, 240, 234, z * .58); h += z * (.03 + .05 * c2.id); gls += z * .14; }
			if (MU.has("tebal")) { const c2 = sel(wx / 3.3 + nz * .1, wy / 2.3, 141), tp = .3 + .7 * lem(.0, .3, c2.b - c2.a), z = lem(.3, .52, fbm(x * .3, y * .3, 143, 4)) * mk * tp; camp(240, 236, 231, z * (.62 + .34 * c2.id)); h += z * (.07 + .15 * c2.id) * (.6 + .8 * c2.a); gls += z * .3; }
			if (MU.has("madu")) { const f = fbm(x * .62, y * .62, 151, 4), z = lem(.4, .54, f) * mk; camp(214 - 60 * f, 158 - 52 * f, 74 - 26 * f, z * .86); h += z * (.12 + .62 * f); gls += z * .7; }
			if (MU.has("krhitam")) { const f = fbm(x * .5, y * .5, 157, 4), z = lem(.38, .52, f) * mk; camp(58, 32, 27, z * .93); h += z * (.14 + .55 * f); gls += z * .26; }
			if (MU.has("verukosa")) { const s = Math.max(.7, Re * .24), c2 = sel(x / s, y / s, 163); h += mk * s * .85 * (1 - Math.min(1, c2.a * 1.5)); camp(232, 208, 176, mk * .26); if (c2.id > .82 && c2.a < .22) camp(54, 24, 24, mk * .8); }
			if (MU.has("delle")) { const z = lem(.34, .06, rl) * m; h -= z * Re * .2; camp(252, 238, 224, m * .34 * (1 - z * .4)); r *= 1 - z * .07; q *= 1 - z * .12; b *= 1 - z * .12; gls += m * .5; }
			if (MU.has("basah")) { gls += mk * .65; h += mk * .05 * fbm(x * 2, y * 2, 167, 2); hb(.1 * mk); }
		}
		H[k] = h; A[k * 3] = r; A[k * 3 + 1] = q; A[k * 3 + 2] = b; G[k] = gls;
	}
	// Penyinaran dari kiri atas, kilap, dan bayangan cekungan.
	const lx = -.52, ly = -.6, lz = .61, hx = lx / 1.8, hy = ly / 1.8, hz = (lz + 1) / 1.8, hl9 = Math.hypot(hx, hy, hz), kn = .82 / px;
	for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
		const k = j * N + i, xa = H[j * N + Math.max(0, i - 1)], xb = H[j * N + Math.min(N - 1, i + 1)], ya = H[Math.max(0, j - 1) * N + i], yb = H[Math.min(N - 1, j + 1) * N + i], nx = -(xb - xa) * .5 * kn, ny = -(yb - ya) * .5 * kn, q = 1 / Math.sqrt(nx * nx + ny * ny + 1), df = (nx * lx + ny * ly + lz) * q, lb = 5, bl = (H[j * N + Math.max(0, i - lb)] + H[j * N + Math.min(N - 1, i + lb)] + H[Math.max(0, j - lb) * N + i] + H[Math.min(N - 1, j + lb) * N + i]) / 4 - H[k], ao = 1 - Math.max(0, Math.min(.42, bl * .34)), sp = Math.pow(Math.max(0, ((nx * hx + ny * hy + hz) * q) / hl9), 46) * G[k];
		const vg = 1 - .13 * ((i / N - .5) ** 2 + (j / N - .5) ** 2) * 2, s = (.47 + .87 * Math.max(0, df) + .05 * (1 - q)) * ao * vg, o = k * 4; D[o] = Math.min(255, A[k * 3] * s + 255 * sp * .8); D[o + 1] = Math.min(255, A[k * 3 + 1] * s + 255 * sp * .8); D[o + 2] = Math.min(255, A[k * 3 + 2] * s + 255 * sp * .82); D[o + 3] = 255;
	}
	g.putImageData(I, 0, 0);
}
