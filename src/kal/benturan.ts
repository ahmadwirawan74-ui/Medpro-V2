/** Benturan jadwal dan waktu kosong. Murni: menerima kejadian, tidak mengubah apa pun. */
import type { Kej } from "./mesin";
import { dariEp, durT, jamT, keEp, tambah, tglP, type Tgl } from "./waktu";

export type JenisB = "tumpuk" | "dua-shift" | "istirahat" | "cuti" | "belajar-dinas" | "beruntun" | "pindah";
export interface Benturan { j: JenisB; a: Kej; b?: Kej; t: string; berat: boolean }
export interface BatasB { istJaga: number; buffer: number; maxTurut: number }
export const NAMA_B: Record<JenisB, string> = { tumpuk: "Bertumpuk", "dua-shift": "Dua dinas bersamaan", istirahat: "Istirahat antardinas kurang", cuti: "Jadwal saat cuti atau libur", "belajar-dinas": "Belajar saat dinas", beruntun: "Dinas berturut-turut", pindah: "Waktu pindah lokasi kurang" };
const batal = (k: Kej) => k.st === "batal" || k.st === "lewat", dn = (k: Kej) => k.kel === "kerja" && (k.src === "sh" || k.ev?.kind === "jaga"), jam = (k: Kej, z: string) => { const a = dariEp(k.s, z), b = dariEp(k.e, z); return `${jamT(a.m)}–${jamT(b.m)}${b.d > a.d ? " (+1)" : ""}`; };
/** hal yang tidak memakan waktu: tugas, konsulen, kontrol, sepanjang hari */
const isi = (k: Kej) => !k.hari && k.src !== "tk" && k.src !== "auto" && !batal(k);
export function benturan(L: Kej[], z: string, o: BatasB = { istJaga: 0, buffer: 0, maxTurut: 0 }): Benturan[] {
	const out: Benturan[] = [], T = L.filter(isi).sort((a, b) => a.s - b.s); let aktif: Kej[] = [];
	for (const k of T) { aktif = aktif.filter((x) => x.e > k.s); for (const x of aktif) { const dd = dn(x) && dn(k), bl = (x.kel === "belajar" && dn(k)) || (k.kel === "belajar" && dn(x)); out.push({ j: dd ? "dua-shift" : bl ? "belajar-dinas" : "tumpuk", a: x, b: k, berat: dd, t: `“${x.t}” ${jam(x, z)} bertemu “${k.t}” ${jam(k, z)} selama ${durT((Math.min(x.e, k.e) - k.s) / 6e4)}.` }); } aktif.push(k); }
	const cuti = L.filter((k) => k.hari && k.cat === "libur" && k.src === "ev" && !batal(k)); for (const c of cuti) for (const k of T) if (k.s < c.e && k.e > c.s && k.kel === "kerja") out.push({ j: "cuti", a: c, b: k, berat: true, t: `“${k.t}” ${jam(k, z)} jatuh pada “${c.t}”.` });
	const S = T.filter(dn); if (o.istJaga > 0) for (let i = 1; i < S.length; i++) { const g = (S[i].s - S[i - 1].e) / 6e4; if (g >= 0 && g < o.istJaga * 60) out.push({ j: "istirahat", a: S[i - 1], b: S[i], berat: false, t: `Jeda ${durT(g)} antara “${S[i - 1].t}” dan “${S[i].t}”. Batas Anda ${o.istJaga} jam.` }); }
	if (o.maxTurut > 0) { const H = [...new Set(S.map((k) => k.d))].sort(); let n = 1; for (let i = 1; i < H.length; i++) { n = H[i] === tambah(H[i - 1], 1) ? n + 1 : 1; if (n === o.maxTurut + 1) out.push({ j: "beruntun", a: S.find((k) => k.d === H[i])!, berat: false, t: `Hari dinas ke-${n} berturut-turut pada ${tglP(H[i])}. Batas Anda ${o.maxTurut} hari.` }); } }
	if (o.buffer > 0) for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], g = (b.s - a.e) / 6e4; if (a.loc && b.loc && a.loc.trim().toLowerCase() !== b.loc.trim().toLowerCase() && g >= 0 && g < o.buffer) out.push({ j: "pindah", a, b, berat: false, t: `Hanya ${durT(g)} untuk pindah dari ${a.loc} ke ${b.loc}. Batas Anda ${o.buffer} menit.` }); }
	return out;
}
export interface Celah { d: Tgl; a: number; z: number; s: number; e: number; alasan: string; nilai: number }
export interface CariO { dari: Tgl; sampai: Tgl; dur: number; bolehA: number; bolehZ: number; lindung: { t: string; a: number; z: number }[]; buffer: number; kini: number; z: string; hindarPasca?: boolean; mau?: "pagi" | "siang" | "malam" | ""; maks?: number }
/** Celah kosong yang cukup panjang di jam yang diizinkan. Celah berarti "tidak ada jadwal tercatat", bukan "pasti bebas". */
export function celah(L: Kej[], o: CariO): Celah[] {
	const B = L.filter(isi).map((k) => [k.s - o.buffer * 6e4, k.e + o.buffer * 6e4, k] as [number, number, Kej]).sort((a, b) => a[0] - b[0]), out: Celah[] = [];
	for (let d = o.dari; d <= o.sampai; d = tambah(d, 1)) {
		const A = keEp(d, 0, o.z), W: [number, number][] = o.bolehA < o.bolehZ ? [[o.bolehA, o.bolehZ]] : [[0, o.bolehZ], [o.bolehA, 1440]], P: [number, number][] = o.lindung.flatMap((l) => (l.a < l.z ? [[l.a, l.z]] : [[0, l.z], [l.a, 1440]]) as [number, number][]);
		const libur = L.some((k) => k.hari && k.cat === "libur" && k.d <= d && k.dz >= d), pasca = L.find((k) => dn(k) && k.d === tambah(d, -1) && k.dz === d && k.mz > 180);
		if (o.hindarPasca && pasca) continue;
		for (const [w0, w1] of W) {
			const X = [...B.map(([s, e]) => [(s - A) / 6e4, (e - A) / 6e4] as [number, number]), ...P].filter(([s, e]) => e > w0 && s < w1).sort((x, y) => x[0] - y[0]); let c = Math.max(w0, d === dariEp(o.kini, o.z).d ? Math.ceil((o.kini - A) / 6e4 / 15) * 15 : A < o.kini - 864e5 ? w1 : w0);
			const catat = (a: number, z: number) => { if (z - a < o.dur) return; const k = z - a, pas = Math.max(0, 1 - Math.abs(k - o.dur) / 480), bagian = a < 660 ? "pagi" : a < 1020 ? "siang" : "malam"; const sebelum = B.filter((b) => b[1] <= A + a * 6e4 + 1).pop()?.[2], sesudah = B.find((b) => b[0] >= A + z * 6e4 - 1)?.[2], al = [`Kosong ${durT(k)}`]; if (sebelum && A + a * 6e4 - sebelum.e < 2 * 36e5) al.push(`setelah ${sebelum.t}`); if (sesudah && sesudah.s - (A + z * 6e4) < 2 * 36e5) al.push(`sebelum ${sesudah.t}`); if (libur) al.push("hari libur Anda"); if (pasca) al.push("hari setelah jaga malam"); out.push({ d, a, z, s: A + a * 6e4, e: A + (a + o.dur) * 6e4, alasan: al.join(", "), nilai: pas + (o.mau && bagian === o.mau ? 1.5 : 0) - (pasca ? .8 : 0) - (libur ? .3 : 0) }); };
			for (const [s, e] of X) { if (s > c) catat(c, Math.min(s, w1)); c = Math.max(c, e); if (c >= w1) break; } if (c < w1) catat(c, w1);
		}
	}
	return out.sort((x, y) => y.nilai - x.nilai || x.s - y.s).slice(0, o.maks ?? 8);
}
