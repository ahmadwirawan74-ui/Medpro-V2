/**
 * Penyusun jadwal dinas kelompok. Murni, tanpa antarmuka. Syarat wajib tidak pernah dilanggar diam-diam:
 * slot yang tidak bisa diisi dibiarkan kosong beserta alasannya. Tidak ada aturan jam kerja bawaan; semua batas diisi pengguna (0 = tidak dipakai).
 */
import { hariKe, keEp, noHari, tambah, type Tgl } from "./waktu";

export interface Anggota { id: string; n: string; kode?: string; komp?: string[]; cuti?: { a: Tgl; z: Tgl; t?: string }[]; /** hari dalam minggu yang tidak bisa */ takHari?: number[]; tak?: Tgl[]; /** id giliran yang tidak bisa sama sekali */ takGil?: string[]; suka?: string[]; hindar?: string[]; maksJam?: number; maksMalam?: number; saya?: boolean }
export interface GilG { id: string; k: string; n: string; unit: string; m0: number; dur: number; c: string; malam?: boolean; /** kebutuhan orang per hari, Minggu..Sabtu */ butuh: number[]; butuhLibur?: number; komp?: string; ist?: number }
export interface AturanR { istMin: number; satuSehari: boolean; maksTurut: number; maksMinggu: number; maksPeriode: number; pascaHari: number; malamTurut: number }
export interface Grup { id: string; n: string; ang: Anggota[]; gil: GilG[]; at: AturanR; a: Tgl; z: Tgl; libur: Tgl[]; /** "tanggal|giliran" → id anggota */ jad: Record<string, string[]>; /** kunci: "tanggal|giliran|anggota", "o|anggota", "t|tanggal" */ kunci: string[]; ut?: number; benih?: number; tz?: string; cat?: string }
export interface Versi { id: string; g: string; t: number; n: string; jad: Record<string, string[]> }
export interface Tukar { id: string; g: string; t: number; dari: string; dA: Tgl; gA: string; ke: string; dB?: Tgl; gB?: string; alasan: string; cat: string; st: "draf" | "diajukan" | "menunggu" | "disetujui" | "ditolak" | "batal"; log: { t: number; st: string; o?: string }[]; pakai?: boolean }
export const AT0: AturanR = { istMin: 0, satuSehari: true, maksTurut: 0, maksMinggu: 0, maksPeriode: 0, pascaHari: 0, malamTurut: 0 };

interface Slot { i: number; d: Tgl; n: number; g: GilG; s: number; e: number; libur: boolean }
export type Sebab = "cuti" | "tidak tersedia" | "tidak bisa giliran ini" | "kompetensi" | "bertabrakan" | "sudah dinas hari itu" | "istirahat kurang" | "pascajaga" | "batas hari berturut-turut" | "batas malam berturut-turut" | "batas jam mingguan" | "batas jam periode" | "batas jaga malam" | "orang dikunci";
export const kunciJad = (d: Tgl, g: string) => `${d}|${g}`;
export const hariG = (g: Grup): Tgl[] => { const L: Tgl[] = []; for (let d = g.a; d <= g.z && L.length < 400; d = tambah(d, 1)) L.push(d); return L; };
export const butuh = (g: Grup, x: GilG, d: Tgl) => (g.libur.includes(d) && x.butuhLibur !== undefined ? x.butuhLibur : x.butuh[hariKe(d)] ?? 0);
const mg = (d: Tgl) => Math.floor((noHari(d) + 3) / 7);
const akhirPk = (g: Grup, d: Tgl) => { const w = hariKe(d); return w === 0 || w === 6 || g.libur.includes(d); };

/** Mesin pemeriksa: menyimpan penugasan dan menjawab mengapa seseorang tidak bisa mengisi sebuah slot. */
export class Papan {
	S: Slot[] = []; isi: number[][]; orang: number[][]; g: Grup; M: Anggota[]; private ix = new Map<string, number>(); private cutiS: Set<number>[];
	constructor(g: Grup, z = "UTC") {
		this.g = g; this.M = g.ang;
		for (const d of hariG(g)) for (const x of g.gil) { const s = keEp(d, x.m0, z); const i = this.S.length; this.ix.set(kunciJad(d, x.id), i); this.S.push({ i, d, n: noHari(d), g: x, s, e: s + x.dur * 6e4, libur: akhirPk(g, d) }); }
		this.isi = this.S.map(() => []); this.orang = this.M.map(() => []);
		this.cutiS = this.M.map((m) => { const s = new Set<number>(); for (const c of m.cuti ?? []) for (let n = noHari(c.a); n <= noHari(c.z); n++) s.add(n); return s; });
	}
	slot(d: Tgl, gid: string) { return this.ix.get(kunciJad(d, gid)); }
	pasang(m: number, s: number) { this.isi[s].push(m); this.orang[m].push(s); }
	lepas(m: number, s: number) { const a = this.isi[s].indexOf(m); if (a >= 0) this.isi[s].splice(a, 1); const b = this.orang[m].indexOf(s); if (b >= 0) this.orang[m].splice(b, 1); }
	/** null = boleh. `kecuali` = slot yang dianggap tidak ada (untuk menilai pertukaran). */
	tolak(m: number, si: number, kecuali = -1): Sebab | null {
		const a = this.M[m], x = this.S[si], at = this.g.at; if (this.cutiS[m].has(x.n)) return "cuti"; if (x.e > x.s && x.g.malam && this.cutiS[m].has(x.n + 1) && x.g.m0 + x.g.dur > 1440 + 60) return "cuti";
		if (a.tak?.includes(x.d) || a.takHari?.includes(hariKe(x.d))) return "tidak tersedia"; if (a.takGil?.includes(x.g.id)) return "tidak bisa giliran ini"; if (x.g.komp && !a.komp?.includes(x.g.komp)) return "kompetensi";
		let jm = x.g.dur, jp = x.g.dur, nm = x.g.malam ? 1 : 0; const w = mg(x.d), H = new Set<number>(), N = new Set<number>();
		for (const q of this.orang[m]) {
			if (q === kecuali || q === si) { if (q === si) return "bertabrakan"; continue; } const y = this.S[q]; if (y.s < x.e && y.e > x.s) return "bertabrakan"; if (at.satuSehari && y.n === x.n) return "sudah dinas hari itu";
			const jeda = (y.s >= x.e ? y.s - x.e : x.s - y.e) / 36e5; if (at.istMin && jeda < at.istMin) return "istirahat kurang";
			if (at.pascaHari) { if (y.g.malam && x.n > y.n && x.n - y.n <= at.pascaHari && !x.g.malam) return "pascajaga"; if (x.g.malam && y.n > x.n && y.n - x.n <= at.pascaHari && !y.g.malam) return "pascajaga"; }
			H.add(y.n); if (y.g.malam) { N.add(y.n); nm++; } jp += y.g.dur; if (mg(y.d) === w) jm += y.g.dur;
		}
		if (at.maksTurut) { let c = 1; for (let n = x.n - 1; H.has(n); n--) c++; for (let n = x.n + 1; H.has(n); n++) c++; if (c > at.maksTurut) return "batas hari berturut-turut"; }
		if (at.malamTurut && x.g.malam) { let c = 1; for (let n = x.n - 1; N.has(n); n--) c++; for (let n = x.n + 1; N.has(n); n++) c++; if (c > at.malamTurut) return "batas malam berturut-turut"; }
		if (at.maksMinggu && jm > at.maksMinggu * 60) return "batas jam mingguan"; const mp = a.maksJam || at.maksPeriode; if (mp && jp > mp * 60) return "batas jam periode"; if (a.maksMalam !== undefined && a.maksMalam >= 0 && nm > a.maksMalam) return "batas jaga malam"; return null;
	}
	muat(jad: Record<string, string[]>) { const I = new Map(this.M.map((m, i) => [m.id, i])); for (const [k, L] of Object.entries(jad)) { const s = this.ix.get(k); if (s === undefined) continue; for (const id of L) { const m = I.get(id); if (m !== undefined && !this.isi[s].includes(m)) this.pasang(m, s); } } return this; }
	keluar(): Record<string, string[]> { const o: Record<string, string[]> = {}; this.S.forEach((s, i) => { if (this.isi[i].length) o[kunciJad(s.d, s.g.id)] = this.isi[i].map((m) => this.M[m].id); }); return o; }
}
export interface Rekap { id: string; n: string; shift: number; jam: number; malam: number; pekan: number; unit: Record<string, number>; gil: Record<string, number>; turut: number; jedaMin: number | null; libur: number; cuti: number; pasca: number }
export function rekap(g: Grup, jad = g.jad): Rekap[] {
	const P = new Papan(g).muat(jad), H = hariG(g); return P.M.map((m, i) => { const L = P.orang[i].map((s) => P.S[s]).sort((a, b) => a.s - b.s), u: Record<string, number> = {}, gl: Record<string, number> = {}, D = new Set(L.map((x) => x.n)), N = new Set(L.filter((x) => x.g.malam).map((x) => x.n)); let t = 0, c = 0, j: number | null = null; for (const n of [...D].sort((a, b) => a - b)) { c = D.has(n - 1) ? c + 1 : 1; t = Math.max(t, c); } for (let q = 1; q < L.length; q++) { const x = (L[q].s - L[q - 1].e) / 36e5; if (j === null || x < j) j = x; } for (const x of L) { u[x.g.unit] = (u[x.g.unit] ?? 0) + 1; gl[x.g.id] = (gl[x.g.id] ?? 0) + 1; }
		let lb = 0, ct = 0, ps = 0; for (const d of H) { const n = noHari(d); if (D.has(n)) continue; if ((m.cuti ?? []).some((q) => q.a <= d && q.z >= d)) ct++; else if (N.has(n - 1)) ps++; else lb++; }
		return { id: m.id, n: m.n, shift: L.length, jam: L.reduce((a, x) => a + x.g.dur, 0) / 60, malam: N.size, pekan: L.filter((x) => x.libur).length, unit: u, gil: gl, turut: t, jedaMin: j, libur: lb, cuti: ct, pasca: ps }; });
}
export interface Langgar { d: Tgl; g: GilG; m?: Anggota; t: string; j: "kosong" | "lebih" | Sebab }
/** Pemeriksa mandiri: membaca jadwal apa adanya (termasuk suntingan tangan) dan menyebut semua syarat yang tidak terpenuhi. */
export function periksa(g: Grup, jad = g.jad): Langgar[] {
	const P = new Papan(g).muat(jad), out: Langgar[] = [];
	P.S.forEach((s, i) => { const b = butuh(g, s.g, s.d), n = P.isi[i].length; if (n < b) out.push({ d: s.d, g: s.g, j: "kosong", t: `Kurang ${b - n} orang` }); else if (n > b) out.push({ d: s.d, g: s.g, j: "lebih", t: `Lebih ${n - b} orang dari kebutuhan` }); for (const m of [...P.isi[i]]) { P.lepas(m, i); const r = P.tolak(m, i); P.pasang(m, i); if (r) out.push({ d: s.d, g: s.g, m: g.ang[m], j: r, t: `${g.ang[m].n}: ${r}` }); } }); return out;
}
/** siapa yang bisa mengisi, dan alasan yang lain tidak bisa */
export function kandidat(g: Grup, d: Tgl, gid: string, jad = g.jad, tanpa?: string): { m: Anggota; r: Sebab | null; jam: number }[] { const P = new Papan(g).muat(jad), s = P.slot(d, gid); if (s === undefined) return []; return g.ang.map((m, i) => { const ada = P.isi[s].includes(i); if (ada) P.lepas(i, s); const r = P.tolak(i, s); if (ada) P.pasang(i, s); return { m, r, jam: P.orang[i].reduce((a, q) => a + P.S[q].g.dur, 0) / 60 }; }).filter((x) => x.m.id !== tanpa).sort((a, b) => Number(!!a.r) - Number(!!b.r) || a.jam - b.jam); }

const acak = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export interface Hasil { jad: Record<string, string[]>; kosong: { d: Tgl; g: GilG; n: number; sebab: [string, string[]][] }[]; biaya: number; langkah: number; total: number; terisi: number; benih: number }
/**
 * Susun jadwal. Tahap: pasang yang dikunci → isi slot tersulit lebih dulu → rantai geser untuk slot kosong → pemerataan (annealing).
 * `simpan`: true = mulai dari jadwal sekarang dan hanya meratakan / mengisi yang kosong.
 */
export async function susun(g: Grup, o: { benih?: number; simpan?: boolean; langkah?: number; maju?: (f: number) => void; batal?: () => boolean } = {}): Promise<Hasil> {
	const benih = o.benih ?? Math.floor(Math.random() * 1e9), R = acak(benih), P = new Papan(g), nM = g.ang.length, K = new Set(g.kunci), I = new Map(g.ang.map((m, i) => [m.id, i])), napas = () => new Promise<void>((r) => setTimeout(r, 0));
	const orangK = new Set(g.ang.map((m, i) => (K.has("o|" + m.id) ? i : -1)).filter((i) => i >= 0)), tglK = new Set(g.kunci.filter((k) => k.startsWith("t|")).map((k) => k.slice(2)));
	const tetap = new Set<string>(), tk = (m: number, s: number) => `${m}:${s}`;
	for (const [k, L] of Object.entries(g.jad)) { const [d, gid] = k.split("|"), s = P.slot(d, gid); if (s === undefined) continue; for (const id of L) { const m = I.get(id); if (m === undefined) continue; const kn = K.has(`${k}|${id}`) || orangK.has(m) || tglK.has(d); if (kn || (o.simpan && P.isi[s].length < butuh(g, P.S[s].g, d) && !P.tolak(m, s))) { P.pasang(m, s); if (kn) tetap.add(tk(m, s)); } } }
	const bt = P.S.map((s) => butuh(g, s.g, s.d)), bebas = (s: number) => !tglK.has(P.S[s].d), total = bt.reduce((a, b) => a + b, 0), boleh = (m: number, s: number, x = -1) => !orangK.has(m) && bebas(s) && !P.tolak(m, s, x);
	// pencacah untuk biaya pemerataan
	const jam = new Float64Array(nM), sh = new Float64Array(nM), ml = new Float64Array(nM), pk = new Float64Array(nM), U = [...new Set(g.gil.map((x) => x.unit))], uI = P.S.map((s) => U.indexOf(s.g.unit)), un = Array.from({ length: nM }, () => new Float64Array(U.length)), pr = new Float64Array(nM);
	const pref = (m: number, s: number) => { const a = g.ang[m], q = P.S[s].g.id; return (a.suka?.includes(q) ? -1 : 0) + (a.hindar?.includes(q) ? 2 : 0); };
	const kr = (m: number, s: number, t: number) => { const x = P.S[s]; jam[m] += (t * x.g.dur) / 60; sh[m] += t; if (x.g.malam) ml[m] += t; if (x.libur) pk[m] += t; un[m][uI[s]] += t; pr[m] += t * pref(m, s); };
	const tambahM = (m: number, s: number) => { P.pasang(m, s); kr(m, s, 1); }, lepasM = (m: number, s: number) => { P.lepas(m, s); kr(m, s, -1); };
	P.isi.forEach((L, s) => L.forEach((m) => kr(m, s, 1)));
	// anggota dengan cuti lebih panjang mendapat porsi yang lebih kecil
	const nH = hariG(g).length, por = g.ang.map((m) => { let t = 0; for (const d of hariG(g)) if ((m.cuti ?? []).some((c) => c.a <= d && c.z >= d) || m.tak?.includes(d) || m.takHari?.includes(hariKe(d))) t++; return Math.max(.15, (nH - t) / nH); });
	const by = (m: number) => { const p = por[m]; let u = 0; for (let k = 0; k < U.length; k++) u += un[m][k] ** 2; return (jam[m] ** 2 / 64) / p + (sh[m] ** 2 * .6) / p + (ml[m] ** 2 * 2.2) / p + (pk[m] ** 2 * 1.6) / p + (u * .5) / p + pr[m] * 3; };
	const kosongS = () => P.S.filter((s) => bebas(s.i) && P.isi[s.i].length < bt[s.i]).map((s) => s.i);
	// 1. tersulit lebih dulu: kandidat paling sedikit
	let U0 = kosongS(), g0 = 0; const gagal = new Set<number>();
	while (U0.length) { let bs = -1, bc = 1e9, bk: number[] = []; const lihat = U0.length > 60 ? Array.from({ length: 60 }, () => U0[Math.floor(R() * U0.length)]) : U0; for (const s of lihat) { const c: number[] = []; for (let m = 0; m < nM; m++) if (boleh(m, s)) c.push(m); const v = c.length - (P.S[s].g.malam ? 1.5 : 0) + R() * .5; if (v < bc) { bc = v; bs = s; bk = c; } } if (!bk.length) gagal.add(bs); else { let bm = bk[0], bb = 1e18; for (const m of bk) { const a = by(m); kr(m, bs, 1); const d = by(m) - a + R() * 2; kr(m, bs, -1); if (d < bb) { bb = d; bm = m; } } tambahM(bm, bs); } U0 = kosongS().filter((s) => !gagal.has(s)); if (++g0 % 24 === 0) { o.maju?.(.3 * (1 - U0.length / Math.max(1, total))); await napas(); if (o.batal?.()) break; } }
	// 2. rantai geser: pindahkan satu tugas orang lain agar slot kosong terisi
	const rantai = (s: number, dlm: number): boolean => { const U1 = g.ang.map((_, i) => i).sort(() => R() - .5); for (const m of U1) if (boleh(m, s)) { tambahM(m, s); return true; } if (!dlm) return false; for (const m of U1) { if (orangK.has(m)) continue; for (const q of [...P.orang[m]].sort(() => R() - .5)) { if (Math.abs(P.S[q].n - P.S[s].n) > 8 || tetap.has(tk(m, q)) || !bebas(q) || q === s) continue; if (P.tolak(m, s, q)) continue; lepasM(m, q); tambahM(m, s); if (rantai(q, dlm - 1)) return true; lepasM(m, s); tambahM(m, q); } } return false; };
	for (let u = 0; u < 3; u++) { const L = kosongS(); if (!L.length) break; for (const s of L) while (P.isi[s].length < bt[s] && rantai(s, u ? 2 : 1)); o.maju?.(.3 + .1 * (u + 1)); await napas(); if (o.batal?.()) break; }
	// 3. pemerataan: ganti orang atau tukar dua tugas
	const N = o.langkah ?? Math.min(60000, 9000 + total * 90), terpakai = P.S.map((s) => s.i).filter((s) => bebas(s)); let lk = 0, T = 14;
	for (; lk < N && terpakai.length; lk++) {
		if (lk % 1500 === 0) { o.maju?.(.6 + (.4 * lk) / N); await napas(); if (o.batal?.()) break; } T = 14 * (1 - lk / N) ** 2 + .02;
		const s = terpakai[Math.floor(R() * terpakai.length)], L = P.isi[s]; if (!L.length) continue; const m = L[Math.floor(R() * L.length)]; if (tetap.has(tk(m, s)) || orangK.has(m)) continue; const k = Math.floor(R() * nM); if (k === m || orangK.has(k)) continue;
		if (R() < .55) { if (P.isi[s].includes(k) || P.tolak(k, s)) continue; const a = by(m) + by(k); lepasM(m, s); tambahM(k, s); const d = by(m) + by(k) - a; if (d > 0 && R() >= Math.exp(-d / T)) { lepasM(k, s); tambahM(m, s); } }
		else { const Q = P.orang[k]; if (!Q.length) continue; const q = Q[Math.floor(R() * Q.length)]; if (q === s || tetap.has(tk(k, q)) || !bebas(q) || P.isi[s].includes(k) || P.isi[q].includes(m)) continue; if (P.tolak(m, q, s) || P.tolak(k, s, q)) continue; const a = by(m) + by(k); lepasM(m, s); lepasM(k, q); tambahM(m, q); tambahM(k, s); const d = by(m) + by(k) - a; if (d > 0 && R() >= Math.exp(-d / T)) { lepasM(m, q); lepasM(k, s); tambahM(m, s); tambahM(k, q); } }
	}
	for (const s of kosongS()) while (P.isi[s].length < bt[s] && rantai(s, 2)); o.maju?.(1);
	const kosong: Hasil["kosong"] = []; for (const s of P.S) { const n = bt[s.i] - P.isi[s.i].length; if (n <= 0) continue; const B = new Map<string, string[]>(); for (let m = 0; m < nM; m++) { if (P.isi[s.i].includes(m)) continue; const r = orangK.has(m) ? "orang dikunci" : P.tolak(m, s.i) ?? (tglK.has(s.d) ? "tanggal dikunci" : "bisa, isi dengan tangan"); B.set(r, [...(B.get(r) ?? []), g.ang[m].n]); } kosong.push({ d: s.d, g: s.g, n, sebab: [...B].sort((a, b) => b[1].length - a[1].length) }); }
	return { jad: P.keluar(), kosong, biaya: g.ang.reduce((a, _, i) => a + by(i), 0), langkah: lk, total, terisi: total - kosong.reduce((a, x) => a + x.n, 0), benih };
}
/** perbedaan dua jadwal */
export function beda(a: Record<string, string[]>, b: Record<string, string[]>): { k: string; keluar: string[]; masuk: string[] }[] { const out: { k: string; keluar: string[]; masuk: string[] }[] = []; for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) { const A = a[k] ?? [], B = b[k] ?? [], x = A.filter((i) => !B.includes(i)), y = B.filter((i) => !A.includes(i)); if (x.length || y.length) out.push({ k, keluar: x, masuk: y }); } return out; }
/** Jadwal setelah pertukaran. Tanpa dB/gB berarti `ke` menggantikan `dari`. */
export function setelahTukar(jad: Record<string, string[]>, t: Pick<Tukar, "dari" | "dA" | "gA" | "ke" | "dB" | "gB">): Record<string, string[]> { const J: Record<string, string[]> = Object.fromEntries(Object.entries(jad).map(([k, v]) => [k, [...v]])), ganti = (k: string, x: string, y: string) => { const L = J[k] ?? []; J[k] = L.map((i) => (i === x ? y : i)); }; ganti(kunciJad(t.dA, t.gA), t.dari, t.ke); if (t.dB && t.gB) ganti(kunciJad(t.dB, t.gB), t.ke, t.dari); return J; }
export function nilaiTukar(g: Grup, t: Pick<Tukar, "dari" | "dA" | "gA" | "ke" | "dB" | "gB">): { baru: Langgar[]; jam: { m: Anggota; a: number; z: number; ma: number; mz: number }[]; jad: Record<string, string[]> } { const J = setelahTukar(g.jad, t), kn = (x: Langgar) => `${x.d}|${x.g.id}|${x.m?.id}|${x.j}`, L0 = new Set(periksa(g).map(kn)), A = rekap(g), B = rekap(g, J); return { jad: J, baru: periksa(g, J).filter((x) => !L0.has(kn(x)) && x.j !== "lebih"), jam: [t.dari, t.ke].map((id) => { const m = g.ang.find((x) => x.id === id)!, a = A.find((x) => x.id === id)!, b = B.find((x) => x.id === id)!; return { m, a: a.jam, z: b.jam, ma: a.malam, mz: b.malam }; }) }; }
