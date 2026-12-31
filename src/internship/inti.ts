/**
 * MedPro 11 — data inti modul Internsip: peserta, wahana, stase, kegiatan, target, dan catatan pendamping.
 * Logbook tetap satu: `med.x.logbook.entries` milik modul Logbook, hanya diberi bidang tambahan. UKM lama (`med.x.intern.ukm`) dibaca dan diperkaya di tempatnya.
 * Tidak ada identitas pasien di sini. Hubungan ke pasien hanya lewat `src` (id sumber lokal).
 */
import type { HubView } from "../hub-view";
import { logbook, type LogEntry } from "../f-logbook";
import { ints, type Code } from "../internsip";
import { hariIni } from "../kal/mesin";
import { awalMinggu, lama, mnt, sah, selisih, tambah, tambahBulan, type Tgl } from "../kal/waktu";
import { store, uid } from "../kit";
import { siar } from "../padu/peristiwa";
import { BATAS0, type BatasJam, type StSumber } from "./pedoman";
export type JSt = "rs" | "pkm";
export type StL = "draf" | "tercatat" | "siap" | "diajukan" | "revisi" | "direvisi" | "verif" | "belum" | "tuntas";
export interface Rv { t: number; s: StL; c?: string; oleh?: string }
/** Butir logbook dengan bidang internsip. Semua tambahannya opsional, versi lama mengabaikannya. */
export interface EL extends LogEntry { code?: Code; src?: string; sl?: StL; jk?: JKeg; wid?: string; sid?: string; unit?: string; usia?: Usia; sx?: "L" | "P"; peran?: string; komp?: string[]; hasil?: string; fbk?: string; rv?: Rv[]; ut?: number; bukti?: string; beda?: string[]; epa?: string; tl?: string; jam?: number }
export type JKeg = "kasus" | "tindakan" | "ukm" | "presentasi" | "laporan" | "belajar" | "proyek" | "lain";
export type Usia = "bayi" | "anak" | "remaja" | "dewasa" | "lansia";
export const USIA: [Usia, string][] = [["bayi", "Bayi (< 1 tahun)"], ["anak", "Anak (1 sampai 11 tahun)"], ["remaja", "Remaja (12 sampai 17 tahun)"], ["dewasa", "Dewasa (18 sampai 59 tahun)"], ["lansia", "Lansia (60 tahun ke atas)"]];
export const usiaDari = (th: number | null | undefined): Usia | undefined => (th === null || th === undefined || !Number.isFinite(th) || th < 0 ? undefined : th < 1 ? "bayi" : th < 12 ? "anak" : th < 18 ? "remaja" : th < 60 ? "dewasa" : "lansia");
export interface Profil { n: string; gelar: string; univ: string; lulus: string; angk: string; no: string; str?: string; sip?: string; pend?: string }
export interface Wahana { id: string; j: JSt; n: string; al?: string; kab?: string; prov?: string; lat?: number; lon?: number; pend?: string; tlp?: string; unit?: string[]; jam?: string; ruang?: number; diag?: string; alat?: string; amb?: string; rujuk?: string; wil?: string; prog?: string[]; cat?: string; ut?: number }
export interface Stase { id: string; j: JSt; t: string; unit?: string; wid?: string; a: Tgl; z: Tgl; pend?: string; usai?: number; cat?: string }
export type Hit = { k: "kasus" | "tindakan" | "ukm" | "ukmjenis" | "laporan" | "presentasi" | "proyek" | "manual"; code?: Code; q?: string; v?: number };
export interface Target { id: string; t: string; n: number; sat: string; j: "resmi" | "pribadi"; st: StSumber; src?: string; per: JSt | ""; hit: Hit; cat?: string; tuntas?: number }
export interface Hadir { id: string; d: Tgl; st: "hadir" | "izin" | "sakit" | "cuti" | "ganti" | "libur"; a?: string; z?: string; ist?: number; wid?: string; unit?: string; cat?: string; bukti?: string; ganti?: Tgl }
export interface Feedback { id: string; d: Tgl; pend: string; keg?: string; kuat?: string; baik?: string; tgt?: string; aksi?: string; ulang?: Tgl; st: "baru" | "jalan" | "selesai"; komp?: string[]; ev?: string }
export interface Refleksi { id: string; w: Tgl; q: string[]; ut: number }
export interface DokV { id: string; k: string; t: string; path?: string; d?: Tgl; exp?: Tgl; tag?: string[]; st: "ada" | "proses" | "belum"; cat?: string; ver?: { t: number; path?: string; cat?: string }[]; ut?: number }
export interface Ori { id: string; t: string; j?: JSt; st?: "ya" | "tidak"; d?: Tgl; pj?: string; cat?: string; dok?: string }
export interface Kontak { id: string; n: string; role: string; unit?: string; tlp?: string; wid?: string; fav?: boolean; jadwal?: string; cat?: string }
export interface Uang { id: string; d: Tgl; m: "masuk" | "keluar"; k: string; n: number; cat?: string }
export interface Sehat { id: string; d: Tgl; tidur?: number; lelah?: number; mood?: number; stres?: number; cat?: string }
export interface Tim { id: string; t: string; pj?: string; d?: Tgl; st: "belum" | "jalan" | "selesai"; proyek?: string; cat?: string }
export interface Museum { id: string; t: string; d: Tgl; jns: string; dx?: string; dz?: string; pel: string; tny?: string; disk?: string; komp?: string[]; ev?: string; ut?: number }
/** Bagian besar (denah, proyek, wilayah, dan seterusnya) punya tipe di berkasnya masing-masing. */
export interface Toko {
	v: 1; siap: number; mulai: number; p: Profil; urut: "rs-pkm" | "pkm-rs" | "sesuai"; wah: Wahana[]; st: Stase[]; tgt: Target[]; batas: BatasJam; aturLokal: { id: string; t: string; v: string }[]; tinjauAturan?: number;
	ori: Ori[]; hadir: Hadir[]; fb: Feedback[]; rf: Refleksi[]; dok: DokV[]; kontak: Kontak[]; uang: Uang[]; angg: Record<string, number>; sehat: Sehat[]; tim: Tim[]; museum: Museum[];
	kit: Record<string, string[]>; selesai: Record<string, { ok?: number; cat?: string }>; lencana: Record<string, { t: number; ev?: string }>; momen: string[]; arsip?: number; aksi?: string[]; widget?: boolean; tolak: string[]; laci: Record<string, { t: number; d: unknown }>; x: Record<string, unknown[]>; o: Record<string, unknown>;
}
export const AWAL = (): Toko => ({ v: 1, siap: 0, mulai: 0, p: { n: "", gelar: "dr.", univ: "", lulus: "", angk: "", no: "" }, urut: "rs-pkm", wah: [], st: [], tgt: [], batas: { ...BATAS0 }, aturLokal: [], ori: [], hadir: [], fb: [], rf: [], dok: [], kontak: [], uang: [], angg: {}, sehat: [], tim: [], museum: [], kit: {}, selesai: {}, lencana: {}, momen: [], tolak: [], laci: {}, x: {}, o: {} });
export const toko = (h: HubView): Toko => { const T = store<Toko>(h, "internsip", AWAL), A = AWAL() as unknown as Record<string, unknown>, R = T as unknown as Record<string, unknown>; for (const k in A) if (R[k] === undefined) R[k] = A[k]; for (const k in BATAS0) if ((T.batas as unknown as Record<string, unknown>)[k] === undefined) (T.batas as unknown as Record<string, unknown>)[k] = (BATAS0 as unknown as Record<string, unknown>)[k]; return T; };
/** Daftar milik satu bagian, disimpan sebagai daftar ber-id supaya sinkron antarperangkat menggabungkannya per butir. */
export const daftarX = <T extends { id: string }>(h: HubView, k: string): T[] => (toko(h).x[k] ??= []) as T[];
export const sv = (h: HubView) => h.plugin.requestSave();
export const idn = uid;
/** Mode arsip: seluruh catatan hanya dibaca. */
export const terarsip = (h: HubView) => !!toko(h).arsip;
export const kini = (h: HubView): Tgl => hariIni(h.plugin);

// ------------------------------------------------------------------ stase dan waktu
export const NAMA_J: Record<JSt, string> = { rs: "Rumah sakit", pkm: "Puskesmas" };
export const urutS = (L: Stase[]) => [...L].sort((a, b) => a.a.localeCompare(b.a) || a.z.localeCompare(b.z));
export const staseAktif = (L: Stase[], d: Tgl): Stase | undefined => urutS(L).filter((s) => s.a <= d && s.z >= d && !s.usai).pop() ?? urutS(L).filter((s) => s.a <= d && s.z >= d).pop();
export interface Jalan { a: Tgl; z: Tgl; total: number; ke: number; sisa: number; pekan: number; persen: number; st: "belum" | "jalan" | "lewat" }
/** Hari dihitung menurut kalender, hari pertama adalah hari ke-1. Program yang belum mulai atau sudah lewat tidak dipaksa masuk 0–100. */
export function perjalanan(L: Stase[], d: Tgl): Jalan | null {
	const S = L.filter((s) => sah(s.a) && sah(s.z) && s.z >= s.a); if (!S.length) return null; const a = S.reduce((x, s) => (s.a < x ? s.a : x), S[0].a), z = S.reduce((x, s) => (s.z > x ? s.z : x), S[0].z), total = selisih(a, z) + 1, ke = selisih(a, d) + 1;
	return { a, z, total, ke: Math.max(0, Math.min(total, ke)), sisa: Math.max(0, Math.min(total, selisih(d, z))), pekan: ke < 1 ? 0 : Math.ceil(Math.min(ke, total) / 7), persen: Math.max(0, Math.min(1, ke / total)), st: ke < 1 ? "belum" : d > z ? "lewat" : "jalan" };
}
export const progresS = (s: Stase, d: Tgl) => { const t = selisih(s.a, s.z) + 1; return Math.max(0, Math.min(1, (selisih(s.a, d) + 1) / t)); };
/** Stase bertumpuk pada jenis yang sama atau ada celah di antaranya. */
export function periksaStase(L: Stase[]): string[] { const S = urutS(L), O: string[] = []; for (const s of S) if (!sah(s.a) || !sah(s.z) || s.z < s.a) O.push(`${s.t}: tanggal selesai mendahului tanggal mulai.`); for (let i = 1; i < S.length; i++) { const p = S[i - 1], n = S[i]; if (n.a <= p.z && p.j !== n.j) O.push(`${p.t} dan ${n.t} bertumpuk mulai ${n.a}.`); else if (selisih(p.z, n.a) > 1) O.push(`Ada ${selisih(p.z, n.a) - 1} hari kosong antara ${p.t} dan ${n.t}.`); } return O; }
/** Susun stase awal dari pola penempatan: dua blok berurutan, tanggalnya bisa diubah satu per satu. */
export function susunStase(mulai: Tgl, bulan: [number, number], urut: "rs-pkm" | "pkm-rs", w: { rs?: string; pkm?: string }): Stase[] { const J: JSt[] = urut === "rs-pkm" ? ["rs", "pkm"] : ["pkm", "rs"], O: Stase[] = []; let a = mulai; for (const j of J) { const b = bulan[j === "rs" ? 0 : 1]; if (b <= 0) continue; const z = tambah(tambahBulan(a, b), -1); O.push({ id: uid(), j, t: NAMA_J[j], wid: w[j], a, z }); a = tambah(z, 1); } return O; }
export const namaS = (s?: Stase) => s?.unit || s?.t || "";
export const wahanaDi = (T: Toko, s?: Stase) => T.wah.find((w) => w.id === s?.wid) ?? (s ? T.wah.find((w) => w.j === s.j) : undefined);

// ------------------------------------------------------------------ logbook
export const NAMA_SL: Record<StL, [string, string, string]> = { draf: ["Draf", "slate", "file-pen-line"], tercatat: ["Tercatat", "blue", "check"], siap: ["Siap ditinjau", "blue", "eye"], diajukan: ["Menunggu verifikasi", "amber", "send"], revisi: ["Perlu revisi", "red", "undo-2"], direvisi: ["Sudah direvisi", "amber", "refresh-cw"], verif: ["Terverifikasi", "green", "badge-check"], belum: ["Belum tuntas", "red", "circle-alert"], tuntas: ["Tuntas", "green", "award"] };
export const slOf = (e: EL): StL => e.sl ?? "tercatat";
export const sudahV = (e: EL) => { const s = slOf(e); return s === "verif" || s === "tuntas"; };
export const menunggu = (e: EL) => { const s = slOf(e); return s === "diajukan" || s === "direvisi"; };
export const jkOf = (e: EL): JKeg => e.jk ?? e.kind;
export const NAMA_JK: Record<JKeg, [string, string]> = { kasus: ["Kasus", "clipboard-list"], tindakan: ["Tindakan", "syringe"], ukm: ["Kegiatan masyarakat", "users"], presentasi: ["Presentasi", "presentation"], laporan: ["Laporan kasus", "file-text"], belajar: ["Belajar", "graduation-cap"], proyek: ["Mini project", "puzzle"], lain: ["Kegiatan lain", "circle-dot"] };
/** Butir logbook yang termasuk masa internsip. Tanpa stase yang bertanggal, semuanya dihitung. */
export function butirL(h: HubView, o: { draf?: boolean } = {}): EL[] { const T = toko(h), J = perjalanan(T.st, kini(h)), L = logbook(h).entries as EL[]; return L.filter((e) => (o.draf !== false || slOf(e) !== "draf") && (!J || (e.date >= J.a && e.date <= J.z))); }
export const semuaL = (h: HubView) => logbook(h).entries as EL[];
/** Ubah status selalu meninggalkan jejak waktu dan catatan. */
export function ubahSt(h: HubView, e: EL, s: StL, c = "", oleh = "") { (e.rv ??= []).push({ t: Date.now(), s, ...(c ? { c } : {}), ...(oleh ? { oleh } : {}) }); e.sl = s; e.ut = Date.now(); sv(h); }
export function tambahL(h: HubView, x: Partial<EL> & { title: string }): EL { const T = toko(h), d = x.date ?? kini(h), s = staseAktif(T.st, d), e: EL = { id: uid(), date: d, kind: x.jk === "tindakan" || x.kind === "tindakan" ? "tindakan" : "kasus", stase: s?.t ?? logbook(h).cur ?? "", level: "sup", t: Date.now(), sl: "draf", sid: s?.id, wid: wahanaDi(T, s)?.id, place: wahanaDi(T, s)?.n, ...x }; e.rv = [{ t: Date.now(), s: slOf(e) }]; e.ut = Date.now(); (logbook(h).entries as EL[]).unshift(e); sv(h); siar("document:saved", { pid: "", vid: "", id: "log:" + e.id, st: "draf" }); return e; }

// ------------------------------------------------------------------ kegiatan masyarakat (memakai catatan UKM yang sudah ada)
export interface Ukm { id: string; date: Tgl; code: string; title: string; place: string; n: number; sum: string; j?: string; jam?: string; st?: "rencana" | "selesai" | "batal"; sas?: string; nSas?: number; tuj?: string; latar?: string; met?: string; media?: string; hambat?: string; eval?: string; rtl?: string; peran?: string; pend?: string; pos?: string; dok?: string[]; pre?: number; post?: number; ev?: string; wid?: string; ut?: number }
export const UKM_J: [string, string, string, string][] = [["P", "Promosi kesehatan", "megaphone", "#15915b"], ["L", "Kesehatan lingkungan", "leaf", "#4d7c0f"], ["K", "Kesehatan ibu, anak, dan KB", "baby", "#c0317f"], ["G", "Gizi masyarakat", "salad", "#b45309"], ["S", "Pencegahan dan pengendalian penyakit", "shield", "#0f766e"], ["D", "Upaya pengobatan dasar", "pill", "#2563eb"], ["U", "Kesehatan sekolah", "school", "#4f46e5"], ["A", "Kesehatan lansia", "accessibility", "#7c3aed"], ["O", "Kesehatan kerja dan olahraga", "hard-hat", "#a16207"], ["R", "Kesehatan keluarga", "house", "#0e7490"], ["X", "Program lain", "circle-dot", "#64748b"]];
export const ukm = (h: HubView): Ukm[] => ints(h).ukm as Ukm[];
export const stU = (u: Ukm) => u.st ?? "selesai";

// ------------------------------------------------------------------ target
export interface Capai { n: number; cat: number; ver: number; draf: number; sisa: number; f: number }
const cocokT = (e: EL, x: Hit): boolean => { const j = jkOf(e); if (x.k === "kasus") return j === "kasus" && (!x.code || e.code === x.code); if (x.k === "tindakan") return j === "tindakan" && (!x.q || new RegExp(x.q, "i").test(e.title)); if (x.k === "ukm" || x.k === "ukmjenis") return j === "ukm"; return j === x.k; };
/** Tercatat dan terverifikasi selalu dipisah; draf tidak ikut dihitung sebagai capaian. */
export function capai(t: Target, L: EL[], S: Stase[]): Capai {
	if (t.hit.k === "manual") { const v = t.hit.v ?? 0; return { n: t.n, cat: v, ver: 0, draf: 0, sisa: Math.max(0, t.n - v), f: t.n ? Math.min(1, v / t.n) : 0 }; } const id = new Map(S.map((s) => [s.id, s.j])), M = L.filter((e) => cocokT(e, t.hit) && (!t.per || (e.sid ? id.get(e.sid) === t.per : t.per === "pkm" ? /puskesmas|pkm/i.test(`${e.stase} ${e.place ?? ""}`) : !/puskesmas|pkm/i.test(`${e.stase} ${e.place ?? ""}`)))), jml = (X: EL[]) => (t.hit.k === "ukmjenis" ? new Set(X.map((e) => e.unit || e.title)).size : X.length), cat = jml(M.filter((e) => slOf(e) !== "draf")), ver = jml(M.filter(sudahV));
	return { n: t.n, cat, ver, draf: jml(M.filter((e) => slOf(e) === "draf")), sisa: Math.max(0, t.n - ver), f: t.n ? Math.min(1, ver / t.n) : 0 };
}
/** Perkiraan hanya dari laju pencatatan pengguna sendiri. Tanpa data yang cukup hasilnya null. */
export function perkiraan(t: Target, c: Capai, a: Tgl, d: Tgl, z: Tgl): { mingguan: number; perlu: number; selesai: Tgl | null } | null { const hr = selisih(a, d) + 1, sisaHr = selisih(d, z); if (hr < 14 || !t.n) return null; const laju = c.cat / hr, kur = Math.max(0, t.n - c.cat); return { mingguan: laju * 7, perlu: sisaHr > 0 ? (kur / sisaHr) * 7 : kur, selesai: !kur ? d : laju > 0 && kur / laju < 1000 ? tambah(d, Math.ceil(kur / laju)) : null }; }

// ------------------------------------------------------------------ jam kerja
export interface JamH { d: Tgl; m: number; malam: boolean; igd: boolean; pkm: boolean; src: string }
/** Menit kerja bersih satu kehadiran. Pulang lebih awal dari jam masuk berarti melewati tengah malam. */
export const menitH = (x: Pick<Hadir, "a" | "z" | "ist" | "st">): number => { if (x.st !== "hadir" && x.st !== "ganti") return 0; const a = mnt(x.a), z = mnt(x.z); if (!Number.isFinite(a) || !Number.isFinite(z)) return 0; return Math.max(0, lama(a, z) - (x.ist ?? 0)); };
export const malamH = (x: Pick<Hadir, "a" | "z" | "st">): boolean => { const a = mnt(x.a), z = mnt(x.z); return (x.st === "hadir" || x.st === "ganti") && Number.isFinite(a) && Number.isFinite(z) && z <= a && a >= 1080; };
export interface Langgar { d: Tgl; k: "hari" | "minggu" | "empat" | "pasca" | "malam2" | "malampkm" | "ganda"; t: string; berat: boolean }
/** Periksa jam terhadap batas yang berlaku. `L` boleh berasal dari rencana jaga atau dari kehadiran. */
export function periksaJam(L: JamH[], b: BatasJam): Langgar[] {
	const O: Langgar[] = [], H = new Map<Tgl, JamH[]>(); for (const x of L) H.set(x.d, [...(H.get(x.d) ?? []), x]); const D = [...H.keys()].sort(); if (!D.length) return O; const jam = (m: number) => `${(Math.round((m / 60) * 10) / 10).toLocaleString("id-ID")} jam`, jml = (a: Tgl, z: Tgl) => D.filter((d) => d >= a && d <= z).reduce((s, d) => s + H.get(d)!.reduce((q, x) => q + x.m, 0), 0);
	for (const d of D) { const X = H.get(d)!, m = X.reduce((s, x) => s + x.m, 0); if (b.hari && m > b.hari * 60 && !X.some((x) => x.igd || x.malam)) O.push({ d, k: "hari", t: `${jam(m)} dalam sehari, lebih dari ${b.hari} jam`, berat: false }); if (X.some((x) => x.malam && x.pkm)) O.push({ d, k: "malampkm", t: "Jaga malam di puskesmas; peserta tidak diwajibkan jaga malam di puskesmas", berat: false }); if (b.pascaMalam && X.some((x) => x.malam) && H.has(tambah(d, 1)) && H.get(tambah(d, 1))!.some((x) => !x.malam)) O.push({ d: tambah(d, 1), k: "pasca", t: "Bertugas lagi pada hari sesudah jaga malam; seharusnya libur pada hari itu", berat: true }); else if (b.pascaMalam && X.some((x) => x.malam) && H.get(tambah(d, 1))?.some((x) => x.malam)) O.push({ d: tambah(d, 1), k: "malam2", t: "Jaga malam lagi pada hari sesudah jaga malam; pedoman menyebut hari itu libur", berat: false }); }
	const igd = (a: Tgl, z: Tgl) => D.some((d) => d >= a && d <= z && H.get(d)!.some((x) => x.igd)); for (let w = awalMinggu(D[0], 1); w <= D[D.length - 1]; w = tambah(w, 7)) { const z = tambah(w, 6), m = jml(w, z); if (b.minggu && m > b.minggu * 60 && !igd(w, z)) O.push({ d: w, k: "minggu", t: `${jam(m)} dalam seminggu, lebih dari ${b.minggu} jam`, berat: true }); }
	let akhir = ""; for (const d of D) { const a = tambah(d, -27), m = jml(a, d); if (b.empat && m > b.empat * 60) { if (!akhir || selisih(akhir, d) > 6) O.push({ d, k: "empat", t: `${jam(m)} dalam empat minggu sampai tanggal ini, lebih dari ${b.empat} jam`, berat: true }); akhir = d; } } return O.sort((x, y) => x.d.localeCompare(y.d));
}
export const jumlahJam = (L: JamH[], a: Tgl, z: Tgl) => L.filter((x) => x.d >= a && x.d <= z).reduce((s, x) => s + x.m, 0);
