/** Kategori, jenis dinas, lapisan, dan penyimpanan kalender. Acara tetap di med.x.agenda.events supaya data lama, sinkron, dan widget lama tetap berjalan. */
import { isoDay } from "../kit";
import type MedProPlugin from "../main";
import { agenda, type Ev, type Habit, type Kind } from "../agenda";
import { jaga, type JagaTask } from "../med-jaga";
import { med } from "../medis";
import { zonaAlat, zonaSah } from "./waktu";
import type { Grup, Tukar, Versi } from "./roster";

export type Kel = "kerja" | "belajar" | "istirahat" | "pribadi" | "olahraga" | "jalan" | "lain";
export interface Kat { id: string; n: string; c: string; ik: string; lay: string; kel: Kel; kind: Kind; rem: number[]; sem?: boolean; milik?: boolean }
const K = (id: string, n: string, c: string, ik: string, lay: string, kel: Kel, kind: Kind, rem: number[] = [30]): Kat => ({ id, n, c, ik, lay, kel, kind, rem });
export const KAT0: Kat[] = [
	K("igd", "IGD", "#e5484d", "igd", "kerja", "kerja", "jaga", [60]), K("ranap", "Rawat inap", "#2f6fed", "ranap", "kerja", "kerja", "jaga", [60]), K("poli", "Poliklinik", "#0f9f94", "poli", "kerja", "kerja", "jaga"), K("ok", "Kamar operasi", "#7c4ddb", "ok", "kerja", "kerja", "jaga", [60]),
	K("icu", "ICU, NICU, PICU", "#c2410c", "icu", "kerja", "kerja", "jaga", [60]), K("puskesmas", "Puskesmas", "#10995b", "puskesmas", "kerja", "kerja", "posyandu"), K("praktik", "Praktik", "#0e87b8", "praktik", "kerja", "kerja", "jaga"), K("visite", "Visite", "#2b95dd", "visite", "kerja", "kerja", "jaga"), K("dinas", "Dinas lain", "#4b63d8", "dinas", "kerja", "kerja", "jaga", [60]),
	K("internship", "Internship dan stase", "#5457e0", "stase", "internship", "kerja", "stase", []), K("rapat", "Rapat", "#dd6b16", "rapat", "kerja", "kerja", "pribadi"), K("admin", "Administrasi", "#7a6a58", "admin", "kerja", "kerja", "pribadi"),
	K("belajar", "Belajar", "#9448d6", "belajar", "belajar", "belajar", "belajar", [10]), K("ujian", "Ujian", "#db2c66", "ujian", "belajar", "belajar", "ujian", [10080, 1440]), K("seminar", "Kuliah dan seminar", "#c98a04", "seminar", "belajar", "belajar", "kuliah"), K("penelitian", "Penelitian", "#0798ae", "penelitian", "belajar", "belajar", "belajar"),
	K("olahraga", "Olahraga", "#65a30d", "olahraga", "pribadi", "olahraga", "pribadi", [15]), K("istirahat", "Istirahat", "#8b83d6", "istirahat", "pribadi", "istirahat", "pribadi", []), K("ibadah", "Ibadah", "#0b8a6a", "ibadah", "pribadi", "pribadi", "pribadi", [10]), K("pribadi", "Pribadi", "#d9488f", "pribadi", "pribadi", "pribadi", "pribadi"), K("jalan", "Perjalanan", "#64748b", "jalan", "pribadi", "jalan", "pribadi"),
	K("libur", "Libur dan cuti", "#4aa26b", "libur", "kerja", "istirahat", "pribadi", []), K("pasca", "Pascajaga", "#7f8aa3", "pasca", "kerja", "istirahat", "pribadi", []),
	K("imunisasi", "Imunisasi", "#15803d", "imunisasi", "kerja", "kerja", "imunisasi"), K("kontrol", "Kontrol pasien", "#c0317f", "kontrol", "klinis", "kerja", "kontrol"), K("tugas", "Tugas", "#0ea5e9", "tugas", "tugas", "lain", "tugas"), K("konsulen", "Konsulen jaga", "#64748b", "konsulen", "konsulen", "lain", "konsulen"),
];
export const LAPIS: [string, string, string][] = [["kerja", "Kerja", "#2f6fed"], ["internship", "Internship", "#5457e0"], ["belajar", "Belajar", "#9448d6"], ["pribadi", "Pribadi", "#d9488f"], ["tugas", "Tugas", "#0ea5e9"], ["klinis", "Kontrol pasien", "#c0317f"], ["konsulen", "Konsulen jaga", "#64748b"]];
/** acara lama: jenis → kategori */
export const KIND_KAT: Record<Kind, string> = { jaga: "dinas", kuliah: "seminar", stase: "internship", ujian: "ujian", pribadi: "pribadi", belajar: "belajar", kontrol: "kontrol", tugas: "tugas", posyandu: "puskesmas", imunisasi: "imunisasi", konsulen: "konsulen" };
/** nama unit pada shift lama → kategori */
export const tebakUnit = (s: string) => (/\bigd|ugd|gawat/i.test(s) ? "igd" : /\b(nicu|picu|icu|hcu|iccu)\b/i.test(s) ? "icu" : /\bok\b|operasi|bedah sentral/i.test(s) ? "ok" : /poli|rawat jalan/i.test(s) ? "poli" : /puskesmas|pkm|posyandu|pustu/i.test(s) ? "puskesmas" : /rawat inap|ranap|bangsal|ruang/i.test(s) ? "ranap" : /praktik|klinik/i.test(s) ? "praktik" : /visite/i.test(s) ? "visite" : "dinas");

/** jenis giliran kerja; jam bisa diubah pengguna */
export interface Giliran { id: string; k: string; n: string; m0: number; dur: number; ik: string; c: string; j: "pagi" | "siang" | "sore" | "malam" | "penuh" | "oncall" | "libur" | "pasca" | "cuti"; ist?: number; unit?: string; tempat?: string; cek?: string[] }
const G = (id: string, k: string, n: string, m0: number, dur: number, ik: string, c: string, j: Giliran["j"], ist = 0): Giliran => ({ id, k, n, m0, dur, ik, c, j, ist });
export const GIL0: Giliran[] = [G("pagi", "P", "Pagi", 420, 420, "g-pagi", "#e08a00", "pagi", 30), G("siang", "S", "Siang", 840, 420, "g-siang", "#dd5f12", "siang", 30), G("sore", "SR", "Sore", 960, 300, "g-sore", "#c2417a", "sore"), G("malam", "M", "Malam", 1260, 600, "g-malam", "#4a4fd0", "malam", 30), G("penuh", "24", "24 jam", 480, 1440, "g-penuh", "#c0262e", "penuh", 60), G("oncall", "OC", "On call", 480, 1440, "g-oncall", "#0c8599", "oncall"), G("libur", "L", "Libur", 0, 1440, "g-libur", "#4aa26b", "libur"), G("pasca", "PJ", "Pascajaga", 0, 1440, "g-pasca", "#7f8aa3", "pasca"), G("cuti", "C", "Cuti", 0, 1440, "g-cuti", "#0f9f94", "cuti")];

export interface Hitung { id: string; t: string; d: string; dari?: string; c?: string; pin?: boolean }
export interface Rotasi { id: string; t: string; a: string; z: string; c: string; tempat?: string; pj?: string; target?: string; prog?: number; induk?: string; cat?: string }
export interface Templat { id: string; t: string; jenis: "hari" | "minggu"; it: { h: number; m0: number; dur: number; t: string; cat: string; allDay?: boolean }[] }
export interface Setelan {
	/** desain halaman */ des: "a" | "b"; view: string; fw: 0 | 1; tz: string; gran: number; zoom: number; hijri: boolean; hijriKor: number; sehat: boolean; libur: boolean;
	/** batas pribadi; 0 = tidak diperiksa */ istJaga: number; buffer: number; maxTurut: number; maxMinggu: number;
	/** jam yang dilindungi saat mencari waktu kosong */ lindung: { t: string; a: number; z: number }[]; bolehA: number; bolehZ: number;
	/** jam tenang pengingat */ tenang: boolean; tenangA: number; tenangZ: number; bunyi: boolean; tgtIst: number; tgtPri: number; nama: boolean;
}
export interface Sampah { id: string; k: "ev" | "sh" | "td" | "hb"; t: number; d: unknown }
export interface Snap { id: string; t: number; n: string; ev: Ev[]; sh: Shift[] }
export interface Shift { id: string; date: string; start: string; end: string; place: string; type: string; note: string; rekan?: string[]; cat?: string; ist?: number; act?: { s: number; e: number }[]; lock?: boolean; st?: string }
export interface HabitX extends Habit { cat?: string; tgt?: number; sat?: string; minggu?: number; ik?: string; c?: string; lewat?: Record<string, number>; mod?: string }
export interface Kal {
	v: 1; kat: (Partial<Kat> & { id: string })[]; urut?: string[]; tutup: string[]; set: Setelan; gil: Giliran[]; hit: Hitung[]; rot: Rotasi[]; tpl: Templat[]; sampah: Sampah[]; snap: Snap[]; filt: { id: string; t: string; q: string }[]; cari: string[]; liburK: { d: string; t: string }[];
	grup: Grup[]; versi: Versi[]; tukar: Tukar[]; saya?: Record<string, string>; ingat: { k: string; t: number; j: string; s: string; st: "muncul" | "tunda" | "tutup" | "selesai" | "terlewat"; at?: number }[]; tunda: Record<string, number>; hariN: Record<string, string>; ulasan: Record<string, string>; fokus?: string[]; panel?: boolean; intern?: { a: string; z: string; t: string; tempat?: string; log?: number }; bljr?: { id: string; t: string; dibuat: number }[];
}
const SET0: Setelan = { des: "a", view: "bulan", fw: 1, tz: "", gran: 30, zoom: 1, hijri: false, hijriKor: 0, sehat: true, libur: true, istJaga: 0, buffer: 0, maxTurut: 0, maxMinggu: 0, lindung: [{ t: "Tidur", a: 1320, z: 300 }], bolehA: 360, bolehZ: 1320, tenang: false, tenangA: 1320, tenangZ: 300, bunyi: true, tgtIst: 0, tgtPri: 0, nama: false };
export function kal(p: MedProPlugin): Kal {
	const m = med(p) as unknown as { x?: Record<string, unknown> }, x = (m.x ??= {}), k = (x.kal ??= {}) as Kal;
	k.v = 1; k.kat ??= []; k.tutup ??= ["konsulen"]; k.set = Object.assign(k.set ?? ({} as Setelan), { ...SET0, ...(k.set ?? {}) }); k.gil ??= GIL0.map((g) => ({ ...g })); k.hit ??= []; k.rot ??= []; k.tpl ??= []; k.sampah ??= []; k.snap ??= []; k.filt ??= []; k.cari ??= []; k.liburK ??= []; k.grup ??= []; k.versi ??= []; k.tukar ??= []; k.ingat ??= []; k.tunda ??= {}; k.hariN ??= {}; k.ulasan ??= {};
	return k;
}
export const zona = (p: MedProPlugin) => { const z = kal(p).set.tz; return z && zonaSah(z) ? z : zonaAlat(); };
let KC: { s: string; L: Kat[]; M: Map<string, Kat> } | null = null;
export function kats(p: MedProPlugin): Kat[] {
	const k = kal(p), s = JSON.stringify(k.kat) + (k.urut ?? []).join(); if (KC?.s === s) return KC.L;
	const M = new Map(KAT0.map((x) => [x.id, { ...x }])); for (const u of k.kat) { const d = M.get(u.id); M.set(u.id, { ...(d ?? { ...K(u.id, "Kategori", "#64748b", "bintang", "pribadi", "lain", "pribadi"), milik: true }), ...u } as Kat); }
	const U = k.urut ?? [], L = [...M.values()].sort((a, b) => { const i = U.indexOf(a.id), j = U.indexOf(b.id); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); }); KC = { s, L, M }; return L;
}
export const katOf = (p: MedProPlugin, id?: string): Kat => { kats(p); return KC!.M.get(id ?? "") ?? KC!.M.get("pribadi")!; };
/** kategori yang bisa dipilih saat menulis acara */
export const katPilih = (p: MedProPlugin) => kats(p).filter((k) => !["kontrol", "tugas", "konsulen"].includes(k.id) && !k.sem);
export const shifts = (p: MedProPlugin): Shift[] => { const x = (med(p) as unknown as { x?: Record<string, unknown> }).x ?? {}, k = (x.kontak ??= { contacts: [], shifts: [], remind: 60, month: isoDay().slice(0, 7) }) as { shifts?: Shift[] }; return (k.shifts ??= []); };
export const acara = (p: MedProPlugin) => agenda(p).events;
export const tugas = (p: MedProPlugin): JagaTask[] => jaga(p).tasks;
