/** Simpanan Beranda 10: susunan per preset dan bentuk layar, sematan, preset sendiri, dan setelan umum. Kunci "beranda10"; susunan 7.x–9.x ("home7") hanya dibaca, tidak diubah. */
import type { HubView } from "../../hub-view";
import { store } from "../../kit";
import { homeMode, setHomeMode } from "../../shell/mode";
import type { Item } from "../../home/ruang";
import type { Perf } from "./kinerja";
import { alih, rapat, sah, susun, type Kotak } from "./tata";
import { KOLOM, UK, ukNyata, type Bentuk, type Butir, type Opsi, type Tata, type Uk, type Widget10 } from "./tipe";
import { PRESET, presetDari } from "../rupa/preset";

export interface Milik { id: string; t: string; ik: string; asal?: string }
export interface Toko10 {
	v: 1; aktif: string; tata: Record<string, Tata>; semat: Partial<Record<Bentuk, Butir[]>>; milik: Milik[]; fav: string[]; baru: Record<string, number>; klasik: boolean;
	perf: Perf | "auto"; privat: boolean; hadir: boolean; /** isi klinis kabur sampai kartunya disorot atau disentuh */ kabur?: boolean; ganti: { on: boolean; jaga: boolean; fokus: boolean; olah: boolean; waktu: boolean; tahan: number }; migrasi: number; kenal: boolean; o: Record<string, Opsi>; /** susunan bawaan yang dipakai: "lama" untuk yang sudah memakai 10.0 sebelum susunan ringkas ada */ rasa?: "lama" | "ringkas"; /** usul susunan ringkas sudah dijawab */ usul?: number;
}
const AWAL = (): Toko10 => ({ v: 1, aktif: "utama", tata: {}, semat: {}, milik: [], fav: [], baru: {}, klasik: false, perf: "auto", privat: true, hadir: false, ganti: { on: false, jaga: true, fokus: true, olah: true, waktu: false, tahan: 0 }, migrasi: 0, kenal: false, o: {} });
export const toko = (h: HubView): Toko10 => { const T = store<Toko10>(h, "beranda10", AWAL); T.tata ??= {}; T.ganti = { ...AWAL().ganti, ...T.ganti }; if (!T.migrasi) { migrasi(h, T); T.rasa = "ringkas"; } else if (!T.rasa) T.rasa = "lama"; return T; };
export const simpan = (h: HubView) => h.plugin.requestSave();
let nomor = 0; export const idBaru = () => Date.now().toString(36) + (nomor++).toString(36) + Math.random().toString(36).slice(2, 5);
export const salinB = (L: Butir[]): Butir[] => JSON.parse(JSON.stringify(L)) as Butir[];
export const kotakDari = (b: Butir, kol: number): Kotak => { const [w, h] = ukNyata(b.u, kol); return { id: b.i, x: b.x, y: b.y, w, h, diam: !!b.kunci || !!b.semat }; };
export const terap = (L: Butir[], K: Kotak[]): Butir[] => { const P = new Map(K.map((k) => [k.id, k])); return L.map((b) => { const k = P.get(b.i); return k ? { ...b, x: k.x, y: k.y } : b; }); };

/** Bersihkan susunan dari luar (impor, versi lama, berkas rusak): hanya widget yang dikenal, ukuran sah, tanpa tumpang tindih. */
export function bersih(raw: unknown, reg: Map<string, Widget10>, kol: number): Butir[] {
	if (!Array.isArray(raw)) return []; const out: Butir[] = [], pakai = new Set<string>(), id = new Set<string>();
	for (const r of raw as Partial<Butir>[]) {
		if (!r || typeof r !== "object" || typeof r.w !== "string") continue; const k = Array.isArray(r.k) ? r.k.filter((q) => q && typeof q.w === "string" && reg.has(q.w) && !reg.get(q.w)!.genting).slice(0, 8) : undefined; let w = r.w; if (w === "tumpuk") { if (!k?.length) continue; if (k.length === 1) { w = k[0].w; } } const d = reg.get(w); if (w !== "tumpuk" && !d) continue; if (w !== "tumpuk" && !d!.ganda && pakai.has(w)) continue; pakai.add(w);
		let i = typeof r.i === "string" && r.i && !id.has(r.i) ? r.i : idBaru(); while (id.has(i)) i = idBaru(); id.add(i); const u: Uk = r.u && UK[r.u] && (w === "tumpuk" || d!.uk.includes(r.u)) ? r.u : w === "tumpuk" ? "4x3" : d!.awal; const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(400, Math.round(v))) : 0);
		out.push({ i, w, x: num(r.x), y: num(r.y), u, ...(r.kunci ? { kunci: 1 as const } : {}), ...(r.semat ? { semat: 1 as const } : {}), ...(r.umpet ? { umpet: 1 as const } : {}), ...(r.o && typeof r.o === "object" ? { o: r.o } : k?.length === 1 && k[0].o ? { o: k[0].o } : {}), ...(w === "tumpuk" ? { k, a: Math.max(0, Math.min(k!.length - 1, num(r.a))), ...(r.putar ? { putar: r.putar === -1 ? -1 : num(r.putar) } : {}), ...(r.paku ? { paku: 1 as const } : {}) } : {}) });
	}
	return rapikan(out, kol);
}
/** Rapatkan yang tampak; yang disembunyikan tidak memakan tempat. */
export function rapikan(L: Butir[], kol: number): Butir[] { const T = L.filter((b) => !b.umpet); const K = rapat(T.map((b) => kotakDari(b, kol)), kol); return terap(L, K); }
/** Susunan yang berlaku untuk satu preset dan bentuk layar. Bentuk yang belum pernah diatur diturunkan dari bawaan. */
export function tataKini(h: HubView, preset: string, bentuk: Bentuk, reg: Map<string, Widget10>): Butir[] {
	const T = toko(h), kol = KOLOM[bentuk], S = T.tata[preset]?.[bentuk]; if (S) return bersih(S, reg, kol);
	const bawaan = PRESET.find((p) => p.id === preset); if (bawaan) return bersih(presetDari(bawaan, bentuk, T.rasa === "lama"), reg, kol);
	const lain = T.tata[preset]?.desktop ?? T.tata[preset]?.tablet ?? T.tata[preset]?.hp; if (!lain) return []; const L = bersih(lain, reg, 12); return terap(L, alih(L.filter((b) => !b.umpet).map((b) => ({ ...kotakDari(b, kol) })), kol));
}
export function simpanTata(h: HubView, preset: string, bentuk: Bentuk, L: Butir[]) { const T = toko(h); (T.tata[preset] ??= {})[bentuk] = salinB(L); simpan(h); }
export const gabungSemat = (h: HubView, L: Butir[], bentuk: Bentuk, reg: Map<string, Widget10>): Butir[] => { const kol = KOLOM[bentuk], S = bersih(toko(h).semat[bentuk] ?? [], reg, kol).map((b) => ({ ...b, semat: 1 as const })), ada = new Set(S.filter((b) => !reg.get(b.w)?.ganda).map((b) => b.w)); return rapikan([...S, ...L.filter((b) => !ada.has(b.w) || b.w === "tumpuk")], kol); };

// ------------------------------------------------------------------ pindahan dari 7.x–9.x
const UKL: Record<string, Uk> = { xs: "2x2", s: "4x2", m: "4x3", w5: "4x4", l: "6x3", w7: "6x4", xl: "6x4" };
/** Susunan "Ruang kerja saya" lama menjadi preset tersendiri. Data asalnya tidak disentuh. */
export function dariLama(rk: Record<string, Item[]> | undefined): { t: string; tata: Tata }[] {
	const out: { t: string; tata: Tata }[] = []; if (!rk) return out; for (const [m, t] of [["learn", "Belajar 9.x"], ["clinic", "Klinis 9.x"]] as const) { const T: Tata = {}; for (const [f, b] of [["lebar", "desktop"], ["tab", "tablet"], ["hp", "hp"]] as const) { const L = rk[`${m}:${f}`]; if (!Array.isArray(L) || !L.length) continue; const B: Butir[] = L.filter((x) => x && typeof x === "object").map((x) => (x.k ? { i: idBaru(), w: "tumpuk", x: 0, y: 0, u: UKL[x.s] ?? "4x3", k: x.k.map((w) => ({ w: "lama:" + w })), a: x.i ?? 0 } : { i: idBaru(), w: "lama:" + x.id, x: 0, y: 0, u: UKL[x.s] ?? "4x3" })); const kol = KOLOM[b]; T[b] = terap(B, susun(B.map((q) => { const [w, h] = ukNyata(q.u, kol); return { id: q.i, w, h }; }), kol)); } if (Object.keys(T).length) out.push({ t, tata: T }); } return out;
}
function migrasi(h: HubView, T: Toko10) { T.migrasi = 1; try { const x = (h.plugin.data as { med?: { x?: { home7?: { rk?: Record<string, Item[]> } } } }).med?.x?.home7; for (const p of dariLama(x?.rk)) { const id = "lama" + (p.t.startsWith("Belajar") ? "belajar" : "klinis"); if (T.milik.some((m) => m.id === id)) continue; T.milik.push({ id, t: p.t, ik: "kotak", asal: "9" }); T.tata[id] = p.tata; } if (homeMode(h) === "clinic") T.aktif = "klinis"; } catch (e) { console.error("MedPro beranda", e); } }
/** Ganti preset; mode kerja Belajar/Klinis lama ikut disesuaikan supaya menu tetap sejalan. */
export function pilihPreset(h: HubView, id: string) { const T = toko(h); T.aktif = id; T.ganti.tahan = Date.now(); simpan(h); const m = PRESET.find((p) => p.id === id)?.mode; if (m && homeMode(h) !== m) setHomeMode(h, m); }
export const semuaPreset = (h: HubView): { id: string; t: string; ik: string; milik: boolean; asal?: string }[] => [...PRESET.map((p) => ({ id: p.id, t: p.t, ik: p.ik, milik: false })), ...toko(h).milik.map((m) => ({ ...m, milik: true }))];

// ------------------------------------------------------------------ ekspor dan impor
export function ekspor(h: HubView, reg: Map<string, Widget10>, preset: string): string { const T = toko(h), P = semuaPreset(h).find((p) => p.id === preset); const tata: Tata = {}; for (const b of ["desktop", "tablet", "hp"] as Bentuk[]) tata[b] = tataKini(h, preset, b, reg).map((x) => { const q = salinB([x])[0]; if (q.o) delete q.o._pribadi; return q; }); void T; return JSON.stringify({ app: "medpro", jenis: "beranda10", v: 1, nama: P?.t ?? preset, tata }, null, "\t"); }
export function bacaImpor(teks: string, reg: Map<string, Widget10>): { nama: string; tata: Tata; lewat: number } | string {
	let j: { app?: string; jenis?: string; kind?: string; nama?: string; tata?: Tata; items?: Item[]; mode?: string; form?: string }; try { j = JSON.parse(teks); } catch { return "Berkas ini bukan JSON yang utuh."; } if (!j || typeof j !== "object") return "Isi berkas tidak dikenali.";
	if (j.kind === "beranda" && Array.isArray(j.items)) { const L = dariLama({ [`${j.mode === "clinic" ? "clinic" : "learn"}:${j.form ?? "lebar"}`]: j.items }); if (!L.length) return "Susunan lama ini kosong."; return { nama: L[0].t, tata: L[0].tata, lewat: 0 }; }
	if (j.jenis !== "beranda10" || !j.tata || typeof j.tata !== "object") return "Berkas ini bukan susunan Beranda MedPro."; const tata: Tata = {}; let lewat = 0; for (const b of ["desktop", "tablet", "hp"] as Bentuk[]) { const L = j.tata[b]; if (!Array.isArray(L)) continue; const B = bersih(L, reg, KOLOM[b]); lewat += L.length - B.length; if (B.length) tata[b] = B; } if (!Object.keys(tata).length) return "Tidak ada widget yang dikenal di berkas ini."; return { nama: typeof j.nama === "string" ? j.nama.slice(0, 40) : "Impor", tata, lewat };
}
export { sah };
