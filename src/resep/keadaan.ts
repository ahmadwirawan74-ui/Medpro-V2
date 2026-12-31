/** Resep Studio — keadaan bersama: draf klinis dan draf latihan dipisah, pengaturan lembar, templat, dan alat kecil. */
import type { HubView } from "../hub-view";
import { store, uid } from "../kit";
import type { Drug } from "../med-data";
import { blocksOf, ctxOf, hashCode, newDraft, rxPlain, rxs, safety, sv, type Block, type Ctx, type Draft, type LO, type PLine, type W } from "../rx-pro";
import { catat } from "../rx/alat";
import { touch } from "../rx/drafts";

export type GayaLembar = "klasik" | "modern" | "minimal" | "institusi";
export interface Kertas { gaya: GayaLembar; ukuran: "a5" | "a4" | "f4" | "khusus"; lb: number; tg: number; tepi: number; huruf: number; zoom: number; awam: boolean }
export interface Kop { nama: string; unit: string; alamat: string; telp: string; logo: string; warna: string }
export interface Versi { t: number; lines: PLine[] }
export interface Templat { id: string; nama: string; map: string; tag: string[]; bintang?: boolean; pakai: number; t: number; dx: string; dxId: string; lines: PLine[]; pgOpt?: Draft["pgOpt"]; ver: Versi[]; pribadi: boolean; catatan?: string }
export interface SignaFav { id: string; nama: string; freq: number; iv?: number; meal: PLine["meal"]; hs?: boolean; prn?: string; mk?: number; note?: string }
export interface Bahan { k: string; d?: string; nama: string; prep: number; kuat: number; target: number; catatan?: string }
export interface Racik { id: string; jenis: "puyer" | "kapsul" | "cair"; nama: string; n: number; takar: number; vol: number; bahan: Bahan[]; pengisi: boolean; freq: number; hari: number; prn?: string; meal: PLine["meal"]; bb: string; umur: string; t: number }
export interface Keadaan { v: number; kanan: "lembar" | "aman" | "jadwal" | "pio"; lebar: 0 | 1 | 2; hp: "editor" | "lembar" | "aman" | "jadwal"; kertas: Kertas; kop: Kop; buka: string; bagian: "dosis" | "signa" | "jumlah"; ptBuka: boolean; tpl: Templat[]; signa: SignaFav[]; pakaiObat: Record<string, number>; akhir: string[]; racik: Racik; racikLog: { t: number; j: string }[]; racikB?: Racik | null; pioBesar: boolean; pioLansia: boolean; pioTeks: Record<string, string>; map: string[] }
export const racikBaru = (jenis: Racik["jenis"] = "puyer"): Racik => ({ id: uid(), jenis, nama: "", n: 10, takar: 5, vol: 60, bahan: [], pengisi: true, freq: 3, hari: 3, meal: "sesudah", bb: "", umur: "", t: Date.now() });
export const ks = (hub: HubView): Keadaan => {
	const s = store<Keadaan>(hub, "resep_studio", () => ({ v: 1, kanan: "lembar", lebar: 1, hp: "editor", kertas: { gaya: "klasik", ukuran: "a5", lb: 148, tg: 210, tepi: 12, huruf: 11, zoom: 1, awam: false }, kop: { nama: "", unit: "", alamat: "", telp: "", logo: "", warna: "#1d4fd7" }, buka: "", bagian: "dosis", ptBuka: false, tpl: [], signa: [], pakaiObat: {}, akhir: [], racik: racikBaru(), racikLog: [], pioBesar: false, pioLansia: false, pioTeks: {}, map: [] }));
	if (!["klasik", "modern", "minimal", "institusi"].includes(s.kertas.gaya)) s.kertas.gaya = "klasik"; // berkas data dari versi lain
	return s;
};
/** Draf latihan: laci sendiri, tidak pernah masuk riwayat, pasien, CPPT, atau statistik resep klinis. */
export interface Latihan { draft: Draft; kasus: string; langkah: number; mulai: number; mode: string; hasil: { t: number; kasus: string; mode: string; ok: number; n: number; detik: number }[]; salah: { t: number; kasus: string; butir: string; benar: string }[]; petunjuk: number }
export const lt = (hub: HubView) => store<Latihan>(hub, "resep_latihan", () => ({ draft: newDraft(), kasus: "", langkah: 0, mulai: 0, mode: "", hasil: [], salah: [], petunjuk: 0 }));

/** Satu lembar kerja: `sim` memakai draf latihan, selain itu draf klinis yang sama dengan tampilan Klasik. */
export interface Lapak { hub: HubView; sim: boolean; dr: Draft; /** simpan & hitung ulang hasil tanpa menggambar ulang editor (saat mengetik) */ hidup: () => void; /** simpan & gambar ulang lembar kerja, posisi gulir dipertahankan */ gambar: () => void }
export const drafDari = (hub: HubView, sim: boolean) => (sim ? lt(hub).draft : rxs(hub).draft);
export function simpanLapak(L: Pick<Lapak, "hub" | "sim">, ketik = false) { if (!L.sim) { catat(L.hub, ketik); touch(L.hub); } sv(L.hub); }

export interface Hasil { c: Ctx; blocks: Block[]; los: LO[]; W: W[] }
export function hitung(L: Pick<Lapak, "hub" | "dr" | "gambar">): Hasil { const c = ctxOf(L.hub, L.dr), { blocks, los } = blocksOf(L.hub, c); return { c, blocks, los, W: los.length ? safety(L.hub, c, los, L.gambar) : [] }; }
export const obat = (c: Ctx, id?: string): Drug | undefined => (id ? c.D.find((x) => x.id === id) : undefined);
/** Sidik isi resep: berubah bila pasien, obat, atau signa berubah. */
export const sidik = (hub: HubView, h: Hasil) => hashCode(rxPlain(hub, h.c, h.blocks));
/** Resep berstatus "ditinjau" hanya selama isinya persis sama dengan saat pengguna menandainya. */
export const ditinjau = (hub: HubView, h: Hasil) => !!h.c.dr.sah && h.los.length > 0 && h.c.dr.sah.h === sidik(hub, h);
export const pakai = (hub: HubView, id: string) => { const s = ks(hub); s.pakaiObat[id] = (s.pakaiObat[id] ?? 0) + 1; s.akhir = [id, ...s.akhir.filter((x) => x !== id)].slice(0, 12); };
/** Kelasnya dipasang layar utama dari ukuran yang sudah diketahui; mengukur sendiri di sini memaksa tata letak seluruh halaman. */
export const sempit = (hub: HubView) => hub.contentEl.hasClass("mp-narrow");
