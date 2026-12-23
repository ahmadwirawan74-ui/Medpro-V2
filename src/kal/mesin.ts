/** Mesin kalender: menyatukan acara, shift lama, tugas, kontrol, dan sumber otomatis menjadi kejadian bertanggal; plus ubah, urungkan, dan rangkaian. */
import type MedProPlugin from "../main";
import { agenda, aturanEv, occurrences, uid, type Ev, type Habit, type StKeg } from "../agenda";
import type { JagaTask } from "../med-jaga";
import { holidayOf } from "../kal46";
import { acara, kal, katOf, KIND_KAT, shifts, tebakUnit, tugas, zona, type Kat, type Kel, type Shift } from "./data";
import { kembang, sebelum, type Aturan } from "./ulang";
import { awalMinggu, dariEp, hariKe, jamS, keEp, lama, mnt, selisih, tambah, tambahBulan, type Tgl } from "./waktu";

/** satu kejadian. s/e = epoch. d/m = tanggal & menit mulai di zona tampilan; dz/mz = selesai */
export interface Kej { key: string; t: string; s: number; e: number; d: Tgl; m: number; dz: Tgl; mz: number; hari: boolean; cat: string; kel: Kel; src: "ev" | "sh" | "tk" | "auto"; ev?: Ev; sh?: Shift; tk?: JagaTask; /** tanggal asli pada rangkaian */ asli: Tgl; seri: boolean; st?: StKeg; loc?: string; unit?: string; gil?: string; rem: number[]; lock?: boolean; pin?: boolean; pid?: string; sub?: string }
export const dinas = (k: Kej) => k.kel === "kerja" && (k.src === "sh" || !!k.ev?.kode || (k.ev?.kind === "jaga" && !["visite", "poli", "praktik"].includes(k.cat)));
export const malam = (k: Kej) => !k.hari && dinas(k) && k.dz > k.d && (k.m >= 1080 || k.e - k.s >= 20 * 36e5) && k.mz > 0;
export const selesai = (k: Kej) => k.st === "selesai";

// ---------------------------------------------------------------- singgahan & indeks
let REV = 1; const CACHE = new Map<string, { r: string; L: Kej[] }>();
interface Idx { r: string; bulan: Map<string, Ev[]>; ulang: Ev[]; panjang: Ev[] } let IDX: Idx | null = null;
/** Panggil setelah data berubah. */
export const segar = () => { REV++; };
export const revisi = () => REV;
const cap = (p: MedProPlugin) => { const e = acara(p), s = shifts(p), t = tugas(p); return `${REV}|${e.length}|${s.length}|${t.length}|${zona(p)}`; };
function indeks(p: MedProPlugin): Idx {
	const r = cap(p); if (IDX?.r === r) return IDX; const bulan = new Map<string, Ev[]>(), ulang: Ev[] = [], panjang: Ev[] = [];
	for (const e of acara(p)) { if (aturanEv(e)) ulang.push(e); else if (e.end && e.end > e.date) panjang.push(e); else { const b = e.date.slice(0, 7), L = bulan.get(b); if (L) L.push(e); else bulan.set(b, [e]); } }
	return (IDX = { r, bulan, ulang, panjang });
}
export const lamaEv = (e: Ev) => { const a = mnt(e.start); if (!isFinite(a)) return 1440; if (e.dur) return e.dur; const b = mnt(e.stop); return isFinite(b) ? lama(a, b) : 60; };
const stEv = (e: Ev, d: Tgl, seri: boolean) => e.st?.[seri ? d : ""];
function dariEv(p: MedProPlugin, e: Ev, d: Tgl, seri: boolean, z: string): Kej {
	const cat = e.cat ?? (e.kind === "jaga" ? tebakUnit(`${e.title} ${e.place ?? ""}`) : KIND_KAT[e.kind] ?? "pribadi"), kt = katOf(p, cat), dasar = { key: `ev:${e.id}:${d}`, t: e.title, cat: kt.id, kel: kt.kel, src: "ev" as const, ev: e, asli: d, seri, st: stEv(e, d, seri), loc: e.place, unit: e.unit, gil: e.kode, rem: e.remind ?? [], lock: e.lock, pin: e.pin };
	const a = mnt(e.start);
	if (!isFinite(a)) { const dz = !seri && e.end && e.end > e.date ? e.end : seri && e.dur && e.dur > 1440 ? tambah(d, Math.ceil(e.dur / 1440) - 1) : d; return { ...dasar, s: keEp(d, 0, z), e: keEp(tambah(dz, 1), 0, z), d, m: 0, dz, mz: 1440, hari: true }; }
	const s = keEp(d, a, e.tz || z), x = s + lamaEv(e) * 6e4, A = dariEp(s, z), B = dariEp(x, z); if (B.m === 0 && B.d > A.d) { B.d = tambah(B.d, -1); B.m = 1440; } return { ...dasar, s, e: x, d: A.d, m: A.m, dz: B.d, mz: B.m, hari: false };
}
function dariSh(p: MedProPlugin, h: Shift, z: string): Kej | null {
	const a = mnt(h.start), b = mnt(h.end); if (!isFinite(a)) return null; const cat = h.cat ?? tebakUnit(`${h.place} ${h.type}`), kt = katOf(p, cat), s = keEp(h.date, a, z), e = s + (isFinite(b) ? lama(a, b) : 420) * 6e4, B = dariEp(e, z); if (B.m === 0 && B.d > h.date) { B.d = tambah(B.d, -1); B.m = 1440; }
	return { key: `sh:${h.id}`, t: `${kt.id === "dinas" ? "Jaga" : kt.n} ${h.type}`.trim(), s, e, d: h.date, m: a, dz: B.d, mz: B.m, hari: false, cat: kt.id, kel: "kerja", src: "sh", sh: h, asli: h.date, seri: false, loc: h.place || undefined, unit: kt.n, gil: h.type, rem: [], st: h.st as StKeg | undefined, lock: h.lock };
}
/** Semua kejadian yang menyentuh [dari, sampai] (tanggal, termasuk), termasuk yang mulai kemarin dan berlanjut lewat tengah malam. */
export function kejadian(p: MedProPlugin, dari: Tgl, sampai: Tgl): Kej[] {
	const r = cap(p), ck = dari + sampai, c = CACHE.get(ck); if (c?.r === r) { CACHE.delete(ck); CACHE.set(ck, c); return c.L; }
	const z = zona(p), I = indeks(p), out: Kej[] = [], A = tambah(dari, -8), Z = tambah(sampai, 1), masuk = (k: Kej | null) => { if (k && k.dz >= dari && k.d <= sampai) out.push(k); };
	for (let b = A.slice(0, 7); b <= Z.slice(0, 7); b = tambahBulan(b + "-01", 1).slice(0, 7)) for (const e of I.bulan.get(b) ?? []) if (e.date >= A && e.date <= Z) masuk(dariEv(p, e, e.date, false, z));
	for (const e of I.panjang) if (e.date <= Z && e.end! >= A) masuk(dariEv(p, e, e.date, false, z));
	for (const h of shifts(p)) if (h.date >= A && h.date <= sampai) masuk(dariSh(p, h, z));
	let M: Set<string> | null = null; const bukan: [Ev, Tgl][] = [];
	for (const e of I.ulang) { const a = aturanEv(e)!; for (const d of kembang(e.date, a, A, Z, e.ex)) if (a.kec === "malam") bukan.push([e, d]); else masuk(dariEv(p, e, d, true, z)); }
	if (bukan.length) { M = new Set(out.filter(malam).map((k) => k.d)); for (const [e, d] of bukan) if (!M.has(d)) masuk(dariEv(p, e, d, true, z)); }
	for (const t of tugas(p)) { if (!t.due || t.arc) continue; const x = dariEp(t.due, z), semua = t.hari; const k: Kej = { key: `tk:${t.id}`, t: t.text, s: t.due, e: t.due + 9e5, d: x.d, m: semua ? 0 : x.m, dz: x.d, mz: semua ? 1440 : Math.min(1440, x.m + 15), hari: !!semua, cat: "tugas", kel: "lain", src: "tk", tk: t, asli: x.d, seri: false, st: t.done ? "selesai" : undefined, rem: [], pid: t.pid }; masuk(k); }
	// kontrol pasien, konsulen, Posyandu, BIAS: tetap dari mesin agenda lama
	for (const o of occurrences(p, dari, sampai, true)) { if (o.ev || o.key.startsWith("sh:") || o.taskId) continue; const cat = o.kind === "posyandu" ? "puskesmas" : KIND_KAT[o.kind], kt = katOf(p, cat), a = o.allDay ? 0 : mnt(o.start), L = o.allDay ? 1440 : isFinite(mnt(o.stop)) ? lama(a, mnt(o.stop)) : 60, s = keEp(o.date, a, z), B = dariEp(s + L * 6e4, z); if (o.allDay || (B.m === 0 && B.d > o.date)) { B.d = tambah(B.d, -1); B.m = 1440; } out.push({ key: o.key, t: o.title, s, e: s + L * 6e4, d: o.date, m: a, dz: B.d, mz: B.m, hari: o.allDay, cat: kt.id, kel: o.kind === "kontrol" ? "kerja" : "lain", src: "auto", asli: o.date, seri: false, rem: [], pid: o.pid, sub: o.sub }); }
	out.sort((a, b) => Number(b.hari) - Number(a.hari) || a.s - b.s || b.e - a.e || a.t.localeCompare(b.t));
	CACHE.set(ck, { r, L: out }); if (CACHE.size > 24) CACHE.delete(CACHE.keys().next().value!); return out;
}
/** Kejadian yang lapisan & kategorinya sedang ditampilkan. */
export function tampil(p: MedProPlugin, dari: Tgl, sampai: Tgl): Kej[] { const k = kal(p), T = new Set(k.tutup), F = k.fokus?.length ? new Set(k.fokus) : null; return kejadian(p, dari, sampai).filter((x) => { const kt = katOf(p, x.cat); if (F) return F.has(x.cat); return !T.has(kt.lay) && !T.has("k:" + kt.id); }); }
/** Bagian sebuah kejadian pada satu tanggal, dalam menit. Satu kejadian tetap satu; ini hanya potongannya untuk digambar. */
export const potong = (k: Kej, d: Tgl): { a: number; z: number; awal: boolean; akhir: boolean } | null => (d < k.d || d > k.dz ? null : { a: d === k.d ? k.m : 0, z: d === k.dz ? k.mz : 1440, awal: d === k.d, akhir: d === k.dz });
export const jatuh = (k: Kej, d: Tgl) => k.d <= d && k.dz >= d;
/** hari libur nasional, cuti bersama, dan libur buatan sendiri */
export const liburOf = (p: MedProPlugin, d: Tgl): { name: string; short: string; cuti: boolean; sendiri?: boolean } | null => { const s = kal(p).liburK.find((x) => x.d === d); if (s) return { name: s.t, short: s.t, cuti: false, sendiri: true }; return kal(p).set.libur ? holidayOf(d) : null; };

// ---------------------------------------------------------------- ubah dengan urungkan
type Toko = "ev" | "sh" | "td" | "hb"; type Butir = Ev | Shift | JagaTask | Habit; interface Langkah { k: Toko; id: string; a: string | null; z: string | null }
interface Aksi { n: string; L: Langkah[] } const URUNG: Aksi[] = [], ULANGI: Aksi[] = [];
const toko = (p: MedProPlugin, k: Toko): { id: string }[] => (k === "ev" ? acara(p) : k === "sh" ? shifts(p) : k === "td" ? tugas(p) : agenda(p).habits);
export class Ubah {
	private L: Langkah[] = []; private M = new Map<string, number>();
	constructor(private p: MedProPlugin, private n: string) { }
	private peta(k: Toko) { return toko(this.p, k); }
	private catat(k: Toko, id: string, a: string | null, z: string | null) { const q = k + id, i = this.M.get(q); if (i !== undefined) this.L[i].z = z; else { this.M.set(q, this.L.length); this.L.push({ k, id, a, z }); } }
	simpan(k: Toko, x: Butir) { const T = this.peta(k), i = T.findIndex((y) => y.id === x.id), a = i >= 0 ? JSON.stringify(T[i]) : null, w = Date.now(); if (k !== "hb" && k !== "sh") { (x as Ev).ct ??= w; (x as Ev).ut = w; } if (i >= 0) T[i] = x; else T.push(x); this.catat(k, x.id, a, JSON.stringify(x)); return this; }
	hapus(k: Toko, id: string) { const T = this.peta(k), i = T.findIndex((y) => y.id === id); if (i < 0) return this; const a = JSON.stringify(T[i]); T.splice(i, 1); this.catat(k, id, a, null); const S = kal(this.p).sampah; S.unshift({ id: uid(), k, t: Date.now(), d: JSON.parse(a) }); if (S.length > 200) S.length = 200; return this; }
	/** kembalikan jumlah butir yang berubah */
	selesai(): number { const L = this.L.filter((x) => x.a !== x.z); if (L.length) { URUNG.push({ n: this.n, L }); if (URUNG.length > 60) URUNG.shift(); ULANGI.length = 0; } segar(); for (const x of L) if (x.k === "ev") lupaIngat(this.p, x.id); this.p.requestSave(); return L.length; }
}
const lupaIngat = (p: MedProPlugin, id: string) => { const N = agenda(p).notified; for (const k of Object.keys(N)) if (k.startsWith(`ev:${id}:`)) delete N[k]; };
function pasang(p: MedProPlugin, x: Langkah, v: string | null) { const T = toko(p, x.k), i = T.findIndex((y) => y.id === x.id); if (v === null) { if (i >= 0) T.splice(i, 1); } else if (i >= 0) T[i] = JSON.parse(v); else T.push(JSON.parse(v)); }
export const bisaUrung = () => URUNG[URUNG.length - 1]?.n, bisaUlangi = () => ULANGI[ULANGI.length - 1]?.n;
export function urungkan(p: MedProPlugin): string | null { const a = URUNG.pop(); if (!a) return null; for (const x of [...a.L].reverse()) { pasang(p, x, x.a); if (x.z === null) { const S = kal(p).sampah, i = S.findIndex((s) => (s.d as { id: string }).id === x.id); if (i >= 0) S.splice(i, 1); } } ULANGI.push(a); segar(); p.requestSave(); return a.n; }
export function ulangi(p: MedProPlugin): string | null { const a = ULANGI.pop(); if (!a) return null; for (const x of a.L) pasang(p, x, x.z); URUNG.push(a); segar(); p.requestSave(); return a.n; }
export function pulihkan(p: MedProPlugin, sid: string): boolean { const S = kal(p).sampah, i = S.findIndex((x) => x.id === sid); if (i < 0) return false; const x = S[i], u = new Ubah(p, "pulihkan dari sampah"); u.simpan(x.k, x.d as Butir); u.selesai(); S.splice(i, 1); p.requestSave(); return true; }

// ---------------------------------------------------------------- acara: buat, geser, rangkaian
export type Cakup = "ini" | "lanjut" | "semua";
const salin = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Isi waktu acara dari tanggal, menit mulai, dan lama. `tz` disimpan supaya saatnya tidak berubah bila zona tampilan diganti. */
export function isiWaktu(e: Ev, d: Tgl, m: number | null, dur: number, z: string) { e.date = d; if (m === null) { delete e.start; delete e.stop; delete e.dur; delete e.tz; const n = Math.max(1, Math.round(dur / 1440)); if (aturanEv(e)) { if (n > 1) e.dur = n * 1440; } else if (n > 1) e.end = tambah(d, n - 1); else delete e.end; return e; } e.start = jamS(m); e.dur = dur; e.stop = jamS(m + dur); e.tz = z; if (!aturanEv(e)) delete e.end; return e; }
export const evBaru = (p: MedProPlugin, d: Tgl, m: number | null, dur: number, cat = "pribadi", t = ""): Ev => { const k = katOf(p, cat); return isiWaktu({ id: uid(), title: t, kind: k.kind, cat: k.id, date: d, remind: [...k.rem], ct: Date.now() }, d, m, dur, zona(p)); };
/** Terapkan perubahan pada satu kejadian, kejadian ini dan berikutnya, atau seluruh rangkaian. `f` menerima salinan acara yang tanggalnya sudah tanggal kejadian itu. */
export function ubahEv(u: Ubah, e: Ev, asli: Tgl, c: Cakup, f: (x: Ev) => void): Ev {
	const a = aturanEv(e); if (!a) { const x = salin(e); f(x); u.simpan("ev", x); return x; }
	if (c === "semua") { const x = salin(e); x.date = asli; f(x); const g = selisih(asli, x.date); x.date = tambah(e.date, g); if (g) { x.ex = x.ex?.map((d) => tambah(d, g)); if (x.st) x.st = Object.fromEntries(Object.entries(x.st).map(([d, s]) => [tambah(d, g), s])); if (x.rule?.f === "w" && x.rule.wd) x.rule = { ...x.rule, wd: x.rule.wd.map((w) => (((w + g) % 7) + 7) % 7) }; if (x.rule?.sd && x.rule.sd === a.sd) x.rule.sd = tambah(x.rule.sd, g); } u.simpan("ev", x); return x; }
	const x = salin(e); x.id = uid(); x.rid = e.rid ?? e.id; x.rtgl = asli; x.date = asli; delete x.ex; const st = e.st?.[asli]; delete x.st; x.ct = Date.now(); const lama0 = salin(e);
	if (c === "ini") { delete x.rule; delete x.repeat; delete x.end; if (st) x.st = { "": st }; f(x); lama0.ex = [...new Set([...(lama0.ex ?? []), asli])]; u.simpan("ev", lama0); u.simpan("ev", x); return x; }
	const sisa: Aturan = { ...a }; if (a.c) sisa.c = Math.max(1, a.c - sebelum(e.date, a, asli)); x.rule = sisa; x.ex = e.ex?.filter((d) => d >= asli); if (e.st) { const s = Object.entries(e.st).filter(([d]) => d >= asli); if (s.length) x.st = Object.fromEntries(s); } f(x);
	const g = selisih(asli, x.date); if (g && x.rule?.f === "w" && x.rule.wd) x.rule.wd = x.rule.wd.map((w) => (((w + g) % 7) + 7) % 7); if (g && x.ex) x.ex = x.ex.map((d) => tambah(d, g));
	if (asli <= e.date) { x.id = e.id; delete x.rid; delete x.rtgl; u.simpan("ev", x); return x; }
	lama0.rule = { ...a, sd: tambah(asli, -1) }; delete lama0.rule.c; delete lama0.repeat; delete lama0.end; if (lama0.st) lama0.st = Object.fromEntries(Object.entries(lama0.st).filter(([d]) => d < asli)); lama0.ex = lama0.ex?.filter((d) => d < asli); u.simpan("ev", lama0); u.simpan("ev", x); return x;
}
export function hapusEv(u: Ubah, e: Ev, asli: Tgl, c: Cakup) {
	const a = aturanEv(e); if (!a || c === "semua") { u.hapus("ev", e.id); return; } const x = salin(e);
	if (c === "ini") x.ex = [...new Set([...(x.ex ?? []), asli])]; else { if (asli <= e.date) { u.hapus("ev", e.id); return; } x.rule = { ...a, sd: tambah(asli, -1) }; delete x.rule.c; delete x.repeat; delete x.end; } u.simpan("ev", x);
}
/** Pindah atau ubah lama. m = null: sepanjang hari. */
export function geserKej(u: Ubah, p: MedProPlugin, k: Kej, d: Tgl, m: number | null, dur: number, c: Cakup = "ini"): boolean {
	if (k.lock) return false; const z = zona(p);
	if (k.src === "ev" && k.ev) { ubahEv(u, k.ev, k.asli, c, (x) => { const g = selisih(k.d, d); if (m === null && k.hari && !k.seri && k.ev!.end) { x.date = tambah(x.date, g); x.end = tambah(k.ev!.end, g); return; } if (m !== null && k.ev!.tz && k.ev!.tz !== z) { const w = dariEp(keEp(d, m, z), k.ev!.tz); isiWaktu(x, w.d, w.m, dur, k.ev!.tz); } else isiWaktu(x, d, m, dur, z); }); return true; }
	if (k.src === "sh" && k.sh && m !== null) { u.simpan("sh", { ...k.sh, date: d, start: jamS(m), end: jamS(m + dur) }); return true; }
	if (k.src === "tk" && k.tk) { const w = m ?? 0; u.simpan("td", { ...k.tk, due: keEp(d, w, z), hari: m === null || undefined, notified: false }); return true; }
	return false;
}
export function tandai(u: Ubah, k: Kej, s: StKeg | undefined) {
	if (k.ev) { const x = salin(k.ev), q = k.seri ? k.asli : ""; x.st = { ...(x.st ?? {}) }; if (s) x.st[q] = s; else delete x.st[q]; if (!Object.keys(x.st).length) delete x.st; u.simpan("ev", x); }
	else if (k.sh) { const x = { ...k.sh }; if (s) x.st = s; else delete x.st; u.simpan("sh", x); }
	else if (k.tk) u.simpan("td", { ...k.tk, done: s === "selesai", st: s === "selesai" ? "selesai" : "belum", doneAt: s === "selesai" ? Date.now() : undefined });
}

// ---------------------------------------------------------------- jumlah & rentang
/** menit unik: bagian yang tumpang tindih hanya dihitung sekali */
export function unik(L: { s: number; e: number }[], a = -Infinity, z = Infinity): number { const I = L.map((x) => [Math.max(x.s, a), Math.min(x.e, z)]).filter(([s, e]) => e > s).sort((x, y) => x[0] - y[0]); let t = 0, c = -Infinity; for (const [s, e] of I) { if (e <= c) continue; t += e - Math.max(s, c); c = e; } return t / 6e4; }
export const minggu = (p: MedProPlugin, d: Tgl) => awalMinggu(d, kal(p).set.fw);
export const akhirPekan = (d: Tgl) => { const w = hariKe(d); return w === 0 || w === 6; };
export const hariIni = (p: MedProPlugin) => dariEp(Date.now(), zona(p)).d;
export const kini = (p: MedProPlugin) => dariEp(Date.now(), zona(p));
export const warnaKej = (p: MedProPlugin, k: Kej) => k.ev?.color ?? katOf(p, k.cat).c;
export const ikKej = (p: MedProPlugin, k: Kej) => k.ev?.icon ?? katOf(p, k.cat).ik;
export type { Kat };
