/**
 * MedPro 9 — model EKG 12 sadapan (fitur 46). Satu vektor jantung (X ke kiri pasien, Y ke bawah, Z ke belakang) dihitung dari gelombang
 * depolarisasi dan repolarisasi, lalu diproyeksikan ke 12 sadapan dengan matriks Dower. Semua sinyal sintetis untuk pendidikan.
 */
export type V3 = [number, number, number];
export const SAD = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"] as const;
export type Sad = (typeof SAD)[number];
/** Matriks Dower (X, Y, Z → sadapan). Invers semunya cocok dengan matriks invers Dower yang diterbitkan Edenbrandt & Pahlm 1988. */
export const DOWER: Record<"I" | "II" | "V1" | "V2" | "V3" | "V4" | "V5" | "V6", V3> = { I: [.632, -.235, .059], II: [.235, 1.066, -.132], V1: [-.515, .157, -.917], V2: [.044, .164, -1.387], V3: [.882, .098, -1.277], V4: [1.213, .127, -.601], V5: [1.125, .127, -.086], V6: [.831, .076, .23] };
const kali = (m: V3, v: V3) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2];
/** Arah tiap sadapan sebagai vektor, termasuk sadapan ekstremitas turunan. */
export const ARAH: Record<Sad, V3> = (() => { const I = DOWER.I, II = DOWER.II, k = (f: (i: number) => number): V3 => [f(0), f(1), f(2)]; return { ...DOWER, III: k((i) => II[i] - I[i]), aVR: k((i) => -(I[i] + II[i]) / 2), aVL: k((i) => I[i] - II[i] / 2), aVF: k((i) => II[i] - I[i] / 2) } as Record<Sad, V3>; })();
export const nilai = (s: Sad, v: V3) => kali(ARAH[s], v);

/** Satu gelombang Gauss: t = letak (0–1 dalam jendelanya), a dan b = lebar kiri dan kanan, v = vektor puncak (mV). */
export interface Gel { t: number; a: number; b?: number; v: V3 }
export interface Bentuk {
	/** detik */ pr: number; pd: number; qrs: number; /** QT pada RR 1 detik */ qtc: number;
	P: Gel[]; Q: Gel[]; T: Gel[]; /** vektor segmen ST dan bentuknya */ st?: V3; sts?: "datar" | "cekung" | "cembung" | "sendok"; /** segmen PR */ prs?: V3; U?: V3; paku?: boolean; /** kali tinggi P */ pk?: number;
}
export const NORMAL: Bentuk = {
	pr: .16, pd: .1, qrs: .09, qtc: .4,
	P: [{ t: .36, a: .17, v: [.035, .085, -.045] }, { t: .64, a: .17, v: [.07, .04, .042] }],
	Q: [{ t: .13, a: .075, v: [-.13, -.02, -.17] }, { t: .3, a: .085, v: [.25, .35, -.45] }, { t: .45, a: .105, v: [1, .7, .28] }, { t: .67, a: .11, v: [-.1, -.2, .58] }],
	T: [{ t: 0, a: .055, b: .034, v: [.3, .22, -.16] }],
};
export type Jd = "n" | "v" | "vt" | "esc" | "abr";
export interface Dn { /** awal QRS (detik) */ t: number; j: Jd; /** awal P milik denyut ini */ p?: number; rr: number; pr: number; qt: number }
export type Iram = "sinus" | "aritmia" | "af" | "flutter" | "svt" | "vt" | "vf" | "pvc" | "bigemini" | "av1" | "wenckebach" | "mobitz" | "av3" | "pacu" | "pac" | "junction" | "torsade";
export interface Kjt { /** daerah cedera */ d?: "anterior" | "inferior" | "lateral" | "posterior" | "menyeluruh"; /** hambatan */ b?: "lbb" | "rbb" | "av" | "av1" | "laf" | "lpf"; aks?: boolean; hip?: "lv" | "rv" | "ra" | "la"; fokus?: "rv" | "lv" | "atr" | "junction" }

const ev = 1 / Math.sqrt(2 * Math.PI); void ev;
const gs = (x: number, c: number, a: number, b = a) => { const s = x < c ? a : b, z = (x - c) / s; return z * z > 24 ? 0 : Math.exp(-.5 * z * z); }, lem = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tambah = (o: V3, v: V3, k: number) => { o[0] += v[0] * k; o[1] += v[1] * k; o[2] += v[2] * k; };
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** Bentuk denyut ventrikel ektopik, takikardia ventrikel, dan escape. */
const VENTRIKEL: Record<"v" | "vt" | "esc", Bentuk> = {
	v: { ...NORMAL, P: [], qrs: .155, qtc: .45, Q: [{ t: .32, a: .15, v: [.7, -.75, .75] }, { t: .64, a: .15, v: [.95, -.5, 1.05] }], T: [{ t: 0, a: .075, b: .045, v: [-.45, .3, -.5] }], st: [-.14, .1, -.16], sts: "cembung" },
	vt: { ...NORMAL, P: [], qrs: .165, qtc: .4, Q: [{ t: .34, a: .16, v: [-.65, -.8, -1] }, { t: .66, a: .17, v: [-.35, -1.05, -.45] }], T: [{ t: 0, a: .07, b: .05, v: [.4, .5, .3] }], st: [.12, .15, .1] },
	esc: { ...NORMAL, P: [], qrs: .16, qtc: .46, Q: [{ t: .32, a: .15, v: [.6, .35, .7] }, { t: .64, a: .16, v: [.95, .3, .95] }], T: [{ t: 0, a: .075, b: .045, v: [-.35, -.1, -.45] }], st: [-.1, -.03, -.18], sts: "cembung" },
};
export interface Rek { b: Bentuk; ir: Iram; hr: number; D: Dn[]; P: { t: number; ek?: boolean; blok?: boolean }[]; dur: number; ampF: number; balik?: boolean; derau: number }
export const FS = 500;
/** Susun urutan denyut selama `dur` detik. */
export function susun(b: Bentuk, ir: Iram, hr: number, dur = 10, derau = 0, balik = false): Rek {
	const R = rng(Math.round(hr * 13 + ir.length * 577 + 11)), D: Dn[] = [], P: Rek["P"] = [], rr = 60 / hr, qt = (r: number, q = b.qtc) => Math.max(b.qrs + .11, q * Math.sqrt(Math.max(.28, Math.min(1.5, r)))), dn = (t: number, r: number, j: Jd = "n", p?: number, pr = b.pr) => { D.push({ t, j, p, rr: r, pr, qt: j === "n" || j === "abr" ? qt(r) : qt(r, VENTRIKEL[j].qtc) }); }, mulai = .36;
	if (ir === "sinus" || ir === "av1") for (let t = mulai - rr; t < dur + 1; t += rr) { P.push({ t: t - b.pr }); dn(t, rr, "n", t - b.pr); }
	else if (ir === "aritmia") for (let t = mulai - rr, i = 0; t < dur + 1; i++) { const r = rr * (1 + .2 * Math.sin((t * 2 * Math.PI) / 4.2)); P.push({ t: t - b.pr }); dn(t, r, "n", t - b.pr); t += r; }
	else if (ir === "af") for (let t = mulai - rr; t < dur + 1;) { const r = Math.max(.34, rr * (.62 + R() * .8)); dn(t, r); t += r; }
	else if (ir === "flutter") for (let t = mulai - rr; t < dur + 1; t += rr) dn(t, rr);
	else if (ir === "svt") for (let t = mulai - rr; t < dur + 1; t += rr) dn(t, rr);
	else if (ir === "junction") for (let t = mulai - rr; t < dur + 1; t += rr) { P.push({ t: t + b.qrs + .02, ek: true }); dn(t, rr); }
	else if (ir === "vt" || ir === "torsade") for (let t = mulai - rr; t < dur + 1; t += rr) dn(t, rr, "vt");
	else if (ir === "pvc" || ir === "bigemini" || ir === "pac") { let t = mulai - rr, i = 0; const tiap = ir === "bigemini" ? 2 : 4; while (t < dur + 1) { const ekt = i % tiap === tiap - 1; if (ekt && ir === "pac") { P.push({ t: t - b.pr, ek: true }); dn(t, rr * 1.12, "n", t - b.pr); t += rr * 1.12; } else if (ekt) { P.push({ t: t + rr * .4 - b.pr, blok: true }); dn(t, rr * 1.4, "v"); t += rr * 1.4; } else { P.push({ t: t - b.pr }); const dp = i % tiap === tiap - 2 ? rr * (ir === "pac" ? .66 : .6) : rr; dn(t, dp, "n", t - b.pr); t += dp; } i++; } }
	else if (ir === "wenckebach") { const pp = rr * .78, K = [0, .09, .14]; let i = 0; for (let t = mulai - b.pr - pp * 4; t < dur + 1; t += pp, i++) { const k = i % 4; if (k === 3) P.push({ t, blok: true }); else { const pr = b.pr + K[k]; P.push({ t }); dn(t + pr, k === 2 ? pp * 2 - K[2] : pp + (K[k + 1] - K[k]), "n", t, pr); } } }
	else if (ir === "mobitz") { const pp = rr * .72; let i = 0; for (let t = mulai - b.pr - pp * 3; t < dur + 1; t += pp, i++) { if (i % 3 === 2) P.push({ t, blok: true }); else { P.push({ t }); dn(t + b.pr, i % 3 ? pp * 2 : pp, "n", t); } } }
	else if (ir === "av3") { for (let t = .1; t < dur + 1; t += .74) P.push({ t, blok: true }); for (let t = mulai - rr; t < dur + 1; t += rr) dn(t, rr, "esc"); }
	else if (ir === "pacu") for (let t = mulai - rr; t < dur + 1; t += rr) dn(t, rr, "abr");
	return { b, ir, hr, D, P, dur, ampF: 1, balik, derau };
}
/** Vektor satu denyut pada waktu x (detik) dari awal QRS. */
export function vDenyut(b: Bentuk, x: number, qt: number, o: V3) {
	if (x > -.06 && x < b.qrs * 1.35) for (const q of b.Q) tambah(o, q.v, gs(x / b.qrs, q.t, q.a, q.b)); if (b.paku && Math.abs(x + .008) < .003) tambah(o, [.25, .8, -.5], 1);
	const T0 = b.T[0], pk = qt - 2.6 * (T0.b ?? T0.a); if (b.st && x > b.qrs * .8) { const u = Math.max(0, Math.min(1, (x - b.qrs) / Math.max(.03, pk - b.qrs))), s = b.sts, bt = s === "sendok" ? Math.sin(Math.PI * Math.min(1, u * .92 + .08)) : s === "cembung" ? 1 + .35 * Math.sin(Math.PI * u) : s === "cekung" ? 1 - .3 * Math.sin(Math.PI * u) : 1; tambah(o, b.st, bt * lem(b.qrs * .82, b.qrs * 1.08, x) * (1 - lem(pk - .02, qt, x))); }
	for (const t of b.T) tambah(o, t.v, gs(x, pk + t.t, t.a, t.b)); if (b.U) tambah(o, b.U, gs(x, qt + .075, .034, .04));
}
const vP = (b: Bentuk, x: number, ek: boolean | undefined, o: V3) => { if (x < -.04 || x > b.pd * 1.5) return; for (const p of b.P) { const k = gs(x / b.pd, p.t, p.a, p.b) * (b.pk ?? 1); tambah(o, ek ? [p.v[0] * .4, -p.v[1] * .9, p.v[2] * .6] : p.v, k); } };
/** Vektor jantung lengkap pada waktu t. */
export function vektor(r: Rek, t: number): V3 {
	const o: V3 = [0, 0, 0], { b } = r;
	if (r.ir === "vf") { const e = 1 + .35 * Math.sin(t * 1.7) + .2 * Math.sin(t * 2.9 + 1); tambah(o, [.3, .42, .25], e * (Math.sin(t * 29 + 1.4 * Math.sin(t * 2.3)) * .6 + Math.sin(t * 41 + 2 * Math.sin(t * 1.1)) * .4)); tambah(o, [-.25, .2, .35], e * Math.sin(t * 34 + 1.9 * Math.sin(t * 1.9)) * .6); return o; }
	if (r.ir === "torsade") { const a = t * 1.55, bs = 60 / r.hr, u = ((t % bs) / bs) * 2 * Math.PI, e = .55 + .55 * Math.abs(Math.sin(a)); tambah(o, [.75 * Math.cos(a), 1.05 * Math.sin(a + .3), .7 * Math.sin(a + 1.2)], e * (Math.sin(u) + .22 * Math.sin(2 * u + .6))); return o; }
	for (const d of r.D) { const x = t - d.t; if (x < -.07 || x > d.qt + .24) continue; vDenyut(d.j === "n" || d.j === "abr" ? b : VENTRIKEL[d.j], x, d.qt, o); if (b.prs && d.p !== undefined && t > d.p + b.pd * .8 && x < 0) tambah(o, b.prs, lem(d.p + b.pd * .8, d.p + b.pd * 1.15, t)); }
	if (r.ir === "af") { const e = r.ampF; tambah(o, [.012, .03, -.03], e * (Math.sin(t * 38 + 2 * Math.sin(t * 3)) + .7 * Math.sin(t * 53 + 1) + .5 * Math.sin(t * 27 + 1.8 * Math.sin(t * 1.7)))); }
	else if (r.ir === "flutter") { const f = ((t - .1) * 5) % 1, u = f < 0 ? f + 1 : f, g = u < .72 ? u / .72 : (1 - u) / .28; tambah(o, [.02, -.2, -.09], (g - .5) * 1.2); }
	else for (const p of r.P) vP(b, t - p.t, p.ek, o);
	return o;
}
export interface Sinyal { r: Rek; n: number; v: Record<Sad, Float32Array>; vk: Float32Array }
/** Hitung kedua belas sadapan. */
export function hitung(r: Rek, fs = FS): Sinyal {
	const n = Math.round(r.dur * fs) + 1, v = {} as Record<Sad, Float32Array>, vk = new Float32Array(n * 3), R = rng(4321); for (const s of SAD) v[s] = new Float32Array(n);
	for (let i = 0; i < n; i++) { const t = i / fs, q = vektor(r, t); vk.set(q, i * 3); for (const s of SAD) { const s2: Sad = r.balik ? ({ II: "III", III: "II", aVR: "aVL", aVL: "aVR" } as Partial<Record<Sad, Sad>>)[s] ?? s : s; v[s][i] = nilai(s2, q) * (r.balik && s === "I" ? -1 : 1) + (r.derau ? r.derau * ((R() - .5) * .07 + .05 * Math.sin(2 * Math.PI * .28 * t + s.length) + .02 * Math.sin(2 * Math.PI * 50 * t)) : 0); } }
	return { r, n, v, vk };
}
/** Sumbu QRS (derajat) dari luas bersih sadapan I dan aVF; NaN bila tidak dapat ditentukan. */
export function sumbuQrs(b: Bentuk): number { let i = 0, f = 0; for (let k = 0; k <= 120; k++) { const o: V3 = [0, 0, 0], x = (k / 120) * b.qrs * 1.1; for (const q of b.Q) tambah(o, q.v, gs(x / b.qrs, q.t, q.a, q.b)); i += nilai("I", o); f += nilai("aVF", o); } return Math.round((Math.atan2((2 * f) / Math.sqrt(3), i) * 180) / Math.PI); }
/** Tinggi titik J (mV) per sadapan terhadap garis dasar. */
export const titikJ = (b: Bentuk, s: Sad) => (b.st ? nilai(s, b.st) : 0);
export const bentukDenyut = (r: Rek, d: Dn): Bentuk => (d.j === "n" || d.j === "abr" ? r.b : VENTRIKEL[d.j]);

/** Batas bagian gelombang satu denyut (detik, relatif awal QRS). */
export type Bag = "P" | "PR" | "QRS" | "ST" | "T" | "QT";
export function batas(r: Rek, d: Dn): Partial<Record<Bag, [number, number]>> {
	const b = bentukDenyut(r, d), T0 = b.T[0], tm = Math.max(b.qrs + .015, d.qt - 2.6 * (T0.b ?? T0.a) - 2.3 * T0.a), o: Partial<Record<Bag, [number, number]>> = { QRS: [0, b.qrs], ST: [b.qrs, tm], T: [tm, d.qt], QT: [0, d.qt] }; if (d.p !== undefined && b.P.length) { o.P = [d.p - d.t, d.p - d.t + b.pd]; o.PR = [d.p - d.t, 0]; } return o;
}
