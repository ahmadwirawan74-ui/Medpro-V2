/**
 * Penyusun gerak: menyusun animasi baru untuk TUBUH YANG SAMA dari paket GitHub, dipakai untuk latihan klinis yang tidak ada di sana.
 * Sudut sendi ditulis seperti pada Exercise Markup Language (derajat, sumbu tetap X→Y→Z; "both…" mencerminkan sisi kanan).
 * Penyelesaian kontak dua ruas (tangan/kaki tetap di tempatnya) diturunkan dari penyelesai rujukan EML (MIT, © 2026 Agrim).
 */
import { paketGerak, type AlatKlip, type Klip, type PaketGerak, type Peran, type Sambungan, type Saluran, type V3 } from "./paket";
import { campur, kali, kurang, majukan, pjg, qBalik, qKali, qLurus, qPutar, qSatuan, qSudut, satuan, silang, tambah, titik, type Q4 } from "./hitung";

export type Sudut = Record<string, V3>;
export interface Kontak { e: string; ke: V3; putar?: Q4; kutub?: V3 }
export interface AlatS { k: string; p?: V3; q?: V3; ikut?: string; id?: string }
export interface Tahap { id: string; dt: number; s?: Sudut; akar?: V3; kontak?: Kontak[]; alat?: Record<string, { p?: V3; q?: V3 }>; otot?: [string[], string[]] }
export interface ResepGerak {
	id: string; judul: string; awal: Sudut; akar?: V3; genggam?: ("left" | "right")[]; kontak?: Kontak[]; alat?: AlatS[]; sambung?: [string, string, V3, string, V3][];
	tahap: Tahap[]; otot: [string[], string[]]; kam: [number, number]; kotak?: number[]; /** Selesai di pose lain (tidak berputar mulus); pemutar menahan pose akhir sejenak. */ sekali?: boolean; sisi?: [string[], [number, number, number][]];
	/** Pengembangan perut dan dada (m) di awal lalu di akhir tiap tahap. */
	napas?: [number, number][];
}
const lengkap = (s: Sudut): Sudut => { const o: Sudut = {}; for (const k of Object.keys(s).sort((a, b) => Number(!a.startsWith("both")) - Number(!b.startsWith("both")))) { const v = s[k]; if (k.startsWith("both")) { const n = k.slice(4); o["left" + n] = [...v]; o["right" + n] = [v[0], -v[1], -v[2]]; } else o[k] = [...v]; } return o; };
export function selaras(a: V3, b: V3): Q4 {
	const u = satuan(a), v = satuan(b), d = Math.max(-1, Math.min(1, titik(u, v)));
	if (d < -1 + 1e-9) { const s = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].sort((p, q) => Math.abs(titik(p as V3, u)) - Math.abs(titik(q as V3, u)))[0] as V3; const w = satuan(silang(u, s)); return [w[0], w[1], w[2], 0]; }
	const c = silang(u, v); return qSatuan([c[0], c[1], c[2], 1 + d]);
}
function tegak(s: V3, ingin: V3): V3 { let o = kurang(ingin, kali(s, titik(s, ingin))); if (pjg(o) < 1e-9) { const c = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]).sort((p, q) => Math.abs(titik(p, s)) - Math.abs(titik(q, s)))[0]; o = kurang(c, kali(s, titik(s, c))); } return satuan(o); }

/** Pose yang bisa digeser dengan kontak. */
export class Tubuh {
	q: Q4[] = []; p: V3[] = []; constructor(readonly P: PaketGerak, public lokal: Q4[], public akar: V3) { this.segar(); }
	segar() { const r = majukan(this.P, this.lokal, this.akar); this.q = r.q; this.p = r.p; }
	private soket(n: string): [number, V3] { const m = /^(left|right)(Palm|Grip|Heel|Ball)$/.exec(n); if (!m) { const i = this.P.ix[n]; if (i === undefined) throw new Error("soket " + n); return [i, [0, 0, 0]]; } const j = this.P.ix[m[1] + ({ Palm: "Hand", Grip: "Hand", Heel: "Foot", Ball: "Toe" } as Record<string, string>)[m[2]]]; return [j, kurang(this.P.tanda[n], this.P.sendi[j].p)]; }
	titik(n: string): V3 { const [i, o] = this.soket(n); return tambah(this.p[i], qPutar(this.q[i], o)); }
	private arah(i: number, t: Q4) { const b = this.P.sendi[i].induk; this.lokal[i] = qSatuan(b < 0 ? t : qKali(qBalik(this.q[b]), t)); }
	private of(i: number): V3 { const s = this.P.sendi[i]; return s.induk < 0 ? s.p : kurang(s.p, this.P.sendi[s.induk].p); }
	private bidik(i: number, anak: number, d: V3) { this.arah(i, qKali(selaras(qPutar(this.q[i], this.of(anak)), d), this.q[i])); this.segar(); }
	/** Arah siku/lutut dan putaran tangan/kaki sebelum diarahkan; dipakai sebagai ujung perpindahan dari/ke anggota gerak yang bebas. */
	alami(e: string): { kut?: V3; putar: Q4 } { const P = this.P, [js] = this.soket(e), sisi = P.sendi[js].nama.startsWith("left") ? "left" : "right", tg = /Hand/.test(P.sendi[js].nama), U = P.ix[sisi + (tg ? "UpperArm" : "Thigh")], T = P.ix[sisi + (tg ? "Forearm" : "Shin")], E = P.ix[sisi + (tg ? "Hand" : "Foot")], l = kurang(this.p[E], this.p[U]); if (pjg(l) < 1e-9) return { putar: this.q[E] }; const ls = satuan(l), m = kurang(this.p[T], this.p[U]), r = kurang(m, kali(ls, titik(m, ls))); return { kut: pjg(r) > .004 ? satuan(r) : undefined, putar: this.q[E] }; }
	/** Letakkan soket (telapak/genggaman/tumit/bola kaki) pada titik dunia; mengembalikan sisa jarak (m). */
	jangkau(k: Kontak): number {
		const P = this.P, [js] = this.soket(k.e), sisi = P.sendi[js].nama.startsWith("left") ? "left" : "right", tangan = /Hand/.test(P.sendi[js].nama), U = P.ix[sisi + (tangan ? "UpperArm" : "Thigh")], T = P.ix[sisi + (tangan ? "Forearm" : "Shin")], E = P.ix[sisi + (tangan ? "Hand" : "Foot")];
		const of = qPutar(qBalik(this.q[E]), kurang(this.titik(k.e), this.p[E])), qe = k.putar ?? this.q[E], tuj = kurang(k.ke, qPutar(qe, of)); let sinar = kurang(tuj, this.p[U]); const L = pjg(sinar); if (L < 1e-9) sinar = kurang(this.p[E], this.p[U]);
		const s = satuan(sinar), a = pjg(this.of(T)), b = pjg(this.of(E)), d = Math.max(Math.abs(a - b), Math.min(a + b, L), 1e-9), sj = (a * a - b * b + d * d) / (2 * d), rd = Math.sqrt(Math.max(0, a * a - sj * sj)); let kut = k.kutub;
		if (!kut) { const lama = kurang(this.p[E], this.p[U]); if (pjg(lama) > 1e-9) { const ls = satuan(lama), m = kurang(this.p[T], this.p[U]), rj = kurang(m, kali(ls, titik(m, ls))); if (pjg(rj) > .004) kut = qPutar(selaras(ls, s), rj); } kut ??= tangan ? qPutar(this.q[P.ix.chest], [sisi === "left" ? 1 : -1, -.5, -.5]) : qPutar(this.q[P.ix.pelvis], [0, 0, 1]); }
		const tg = tambah(kali(s, sj), kali(tegak(s, kut), rd)), uj = kurang(kali(s, d), tg); if (tangan) this.engsel(U, T, E, tg, uj, qe, kut); else { this.bidik(U, T, tg); this.bidik(T, E, uj); this.arah(E, qe); this.segar(); }
		return pjg(kurang(k.ke, this.titik(k.e)));
	}
	/** Siku hanya menekuk ke depan; sisa putaran tangan dibagi ke puntiran lengan bawah. */
	private engsel(U: number, T: number, E: number, mv: V3, ev: V3, qe: Q4, kut: V3) {
		const a = satuan(this.of(T)), b = satuan(this.of(E)), u = satuan(mv), v = satuan(ev), c = a[1] * b[1] + a[2] * b[2], s = a[2] * b[1] - a[1] * b[2], sd = Math.atan2(s, c) - Math.acos(Math.max(-1, Math.min(1, (titik(u, v) - a[0] * b[0]) / Math.hypot(c, s)))), fl: Q4 = [Math.sin(sd / 2), 0, 0, Math.cos(sd / 2)];
		let bh = selaras(a, u); const kira = qPutar(bh, qPutar(fl, b)), lt = kurang(kira, kali(u, titik(u, kira))); let mau = kurang(v, kali(u, titik(u, v))); if (pjg(mau) < 1e-6) mau = kali(tegak(u, kut), -1);
		if (pjg(mau) >= 1e-6 && pjg(lt) >= 1e-6) { const w = Math.atan2(titik(u, silang(lt, mau)), titik(lt, mau)); bh = qKali([u[0] * Math.sin(w / 2), u[1] * Math.sin(w / 2), u[2] * Math.sin(w / 2), Math.cos(w / 2)], bh); }
		let lb = qKali(bh, fl); lb = qKali(selaras(qPutar(lb, b), v), lb); let rel = qKali(qBalik(lb), qe); if (rel[3] < 0) rel = [-rel[0], -rel[1], -rel[2], -rel[3]];
		const kiri = this.P.sendi[E].nama.startsWith("left") ? 1 : -1; let mnt = kiri * 360 / Math.PI * Math.atan2(titik([rel[0], rel[1], rel[2]], b), rel[3]); mnt = ((mnt + 110) % 360 + 360) % 360 - 110; const rl = kiri * Math.max(-20, Math.min(165, mnt)) * Math.PI / 180;
		lb = qKali(lb, [b[0] * Math.sin(rl / 2), b[1] * Math.sin(rl / 2), b[2] * Math.sin(rl / 2), Math.cos(rl / 2)]); this.arah(U, bh); this.lokal[T] = qSatuan(qKali(qBalik(bh), lb)); this.lokal[E] = qSatuan(qKali(qBalik(lb), qe)); this.segar();
	}
}
/** Arah tangan dari dua vektor dunia: ke mana jari menunjuk dan ke mana telapak menghadap. */
export function arahTangan(sisi: "left" | "right", jari: V3, telapak: V3): Q4 {
	const f = satuan(jari), n = satuan(kurang(telapak, kali(f, titik(f, telapak)))), y = kali(f, -1), x = silang(y, n); void sisi; // tangan istirahat: jari -Y, telapak +Z
	const m = [x, y, n], t = m[0][0] + m[1][1] + m[2][2]; let q: Q4; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; q = [s / 4, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s]; } else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; q = [(m[1][0] + m[0][1]) / s, s / 4, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s]; } else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; q = [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, s / 4, (m[0][1] - m[1][0]) / s]; } return qSatuan(q);
}
const FPS = 24, halus = (u: number) => u * u * (3 - 2 * u);
/** Ubah resep gerak menjadi klip siap putar. `sisa` = jarak kontak terburuk (m), dipakai uji otomatis. */
export function susunKlip(r: ResepGerak): { klip: Klip; sisa: number; buruk: string } {
	const P = paketGerak(), awal = lengkap(r.awal), n0 = r.akar ?? [0, 0, 0], ids = (r.alat ?? []).map((a, i) => a.id ?? String(i)); let sisa = 0, buruk = "";
	type Titik = { s: Sudut; akar: V3; kontak: Kontak[]; alat: { p: V3; q: V3 }[] }; const A0 = (r.alat ?? []).map((a) => ({ p: a.p ?? [0, 0, 0] as V3, q: a.q ?? [0, 0, 0] as V3 }));
	const T: Titik[] = [{ s: awal, akar: n0, kontak: r.kontak ?? [], alat: A0 }]; for (const t of r.tahap) T.push({ s: { ...awal, ...lengkap(t.s ?? {}) }, akar: t.akar ?? n0, kontak: t.kontak ?? r.kontak ?? [], alat: A0.map((a, i) => ({ p: t.alat?.[ids[i]]?.p ?? a.p, q: t.alat?.[ids[i]]?.q ?? a.q })) });
	const wkt: number[] = [], lok: Q4[][] = [], akr: V3[] = [], alt: { p: V3; q: Q4 }[][] = []; let t0 = 0; const fase: Klip["fase"] = [], ng = new Set<number>();
	const kel = (o: [string[], string[]]): Peran => [o[0].map((g) => P.kelompok.indexOf(g)), o[1].map((g) => P.kelompok.indexOf(g))];
	r.tahap.forEach((th, i) => {
		const a = T[i], b = T[i + 1], n = Math.max(2, Math.round(th.dt * FPS)); fase.push({ id: th.id, t: t0, m: th.otot ? kel(th.otot) : undefined });
		for (let f = i ? 1 : 0; f <= n; f++) {
			const u = halus(f / n), lokal: Q4[] = P.sendi.map((s) => { const x = a.s[s.nama] ?? [0, 0, 0], y = b.s[s.nama] ?? [0, 0, 0]; return qSudut(campur(x, y, u)); });
			for (const g of r.genggam ?? []) for (const [j, q] of Object.entries(P.genggam[g])) lokal[+j] = qSatuan(q as Q4);
			const B = new Tubuh(P, lokal, campur(a.akar, b.akar, u)); const nama = new Set([...a.kontak, ...b.kontak].map((k) => k.e));
			for (const e of nama) { const x = a.kontak.find((k) => k.e === e), y = b.kontak.find((k) => k.e === e), bebas = () => B.titik(e), al = B.alami(e), px = x?.ke ?? bebas(), py = y?.ke ?? bebas(), qx = x?.putar ?? al.putar, qy = y?.putar ?? al.putar, kx = x ? x.kutub && satuan(x.kutub) : al.kut, ky = y ? y.kutub && satuan(y.kutub) : al.kut; { const j = B.jangkau({ e, ke: campur(px, py, u), putar: x?.putar || y?.putar ? qLurus(qx, qy, u) : undefined, kutub: kx && ky ? campur(kx, ky, u) : ky ?? kx }); if (j > sisa) { sisa = j; buruk = e; } } }
			wkt.push(t0 + th.dt * f / n); lok.push(B.lokal); akr.push(B.akar); alt.push((r.alat ?? []).map((_, k) => ({ p: campur(a.alat[k].p, b.alat[k].p, u), q: qSudut(campur(a.alat[k].q, b.alat[k].q, u)) })));
		}
		t0 += th.dt;
	});
	const d = t0, wn = wkt.map((w) => w / d), sal = (c: number, isi: (i: number) => ArrayLike<number>): Saluran => { const v = new Float32Array(wkt.length * c); for (let i = 0; i < wkt.length; i++) v.set(isi(i) as number[], i * c); let diam = true; for (let i = c; i < v.length && diam; i++) if (Math.abs(v[i] - v[i % c]) > 2e-5) diam = false; return { n: diam ? 1 : wkt.length, t: wn, v, st: 1, sv: 1 }; };
	const sendi: Klip["sendi"] = []; P.sendi.forEach((_, j) => { for (let i = 1; i < lok.length; i++) { const p = lok[i - 1][j], q = lok[i][j]; if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0) lok[i][j] = [-q[0], -q[1], -q[2], -q[3]]; } if (lok.some((l) => Math.abs(l[j][3]) < .9999999)) { sendi.push([j, sal(4, (i) => lok[i][j])]); ng.add(j); } });
	const alat: AlatKlip[] = (r.alat ?? []).map((a, k) => ({ k: a.k, j: a.ikut ? P.ix[a.ikut] : -1, p: sal(3, (i) => alt[i][k].p), q: sal(4, (i) => alt[i][k].q) }));
	const sambung: Sambungan[] = (r.sambung ?? []).map(([jenis, x, ox, y, oy]) => ({ jenis, a: [ids.indexOf(x), ...ox], b: [ids.indexOf(y), ...oy] }));
	const pos = lok.map((l, i) => majukan(P, l, akr[i]).p); let puncak = 0, besar = 0, jm = -1; pos.forEach((p, i) => { let s = 0; p.forEach((v, j) => { const e = pjg(kurang(v, pos[0][j])); s += e * e; besar = Math.max(besar, e); }); if (s > jm) { jm = s; puncak = wkt[i]; } });
	const lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9]; for (const p of pos) p.forEach((v, j) => { const m = /head/.test(P.sendi[j].nama) ? .17 : /chest|pelvis|spine/.test(P.sendi[j].nama) ? .14 : .07; for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], v[e] - m); hi[e] = Math.max(hi[e], v[e] + m); } }); lo[1] = Math.min(lo[1], -.02);
	const klip: Klip = { id: r.id, judul: r.judul, d, kam: r.kam, otot: kel(r.otot), fase, kotak: r.kotak ?? [...lo, ...hi], puncak, besar, akar: sal(3, (i) => akr[i]), sendi, alat, sambung, medpro: true, sekali: r.sekali };
	if (r.napas) { const N = r.napas, akhir = r.tahap.reduce<number[]>((a, t) => [...a, (a[a.length - 1] ?? 0) + t.dt], []); klip.napas = (t) => { let i = 0; while (i < akhir.length - 1 && t > akhir[i]) i++; const a = i ? akhir[i - 1] : 0, u = halus(Math.min(1, Math.max(0, (t - a) / (akhir[i] - a)))); return [N[i][0] + (N[i + 1][0] - N[i][0]) * u, N[i][1] + (N[i + 1][1] - N[i][1]) * u]; }; }
	if (r.sisi) klip.sisi = [r.sisi[0].map((g) => P.kelompok.indexOf(g)), r.sisi[1]]; return { klip, sisa, buruk };
}
