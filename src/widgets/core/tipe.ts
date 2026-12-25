/** Jenis data Widget Studio 10.0. */
import type { HubView, Page } from "../../hub-view";
export type Bentuk = "desktop" | "tablet" | "hp";
/** Jumlah kolom kisi: layar besar 12, menengah 8, ponsel 4. */
export const KOLOM: Record<Bentuk, number> = { desktop: 12, tablet: 8, hp: 4 };
export type Uk = "1x1" | "2x1" | "2x2" | "4x1" | "4x2" | "4x3" | "4x4" | "6x2" | "6x3" | "6x4" | "8x4";
/** kolom, baris, nama */
export const UK: Record<Uk, [number, number, string]> = { "1x1": [1, 1, "Mini"], "2x1": [2, 1, "Ringkas"], "2x2": [2, 2, "Standar"], "4x1": [4, 1, "Pita"], "4x2": [4, 2, "Lebar"], "4x3": [4, 3, "Besar"], "4x4": [4, 4, "Tinggi"], "6x2": [6, 2, "Melebar"], "6x3": [6, 3, "Lapang"], "6x4": [6, 4, "Panggung"], "8x4": [8, 4, "Panorama"] };
export const SEMUA_UK = Object.keys(UK) as Uk[];
export type Kat = "pribadi" | "cuaca" | "klinis" | "produktif" | "pendidikan" | "kebugaran" | "geografi" | "interaktif";
export const KAT: [Kat, string, string][] = [["pribadi", "Pribadi", "circle-user-round"], ["cuaca", "Cuaca & lingkungan", "cloud-sun"], ["klinis", "Klinis", "stethoscope"], ["produktif", "Produktivitas", "list-checks"], ["pendidikan", "Pendidikan medis", "graduation-cap"], ["kebugaran", "Kesehatan & kebugaran", "heart-pulse"], ["geografi", "Geografi", "map"], ["interaktif", "Interaktif", "sparkles"]];
/** Isi pilihan pengaturan satu widget. */
export interface OpsiDef { k: string; t: string; jenis: "pilih" | "saklar" | "angka" | "teks" | "banyak"; isi?: [string, string][]; awal: unknown; min?: number; maks?: number; ket?: string }
export type Opsi = Record<string, unknown>;
/** Asal dan umur data yang sedang tampil. */
export interface Sumber { n: string; url?: string; t: number; k: "daring" | "luring" | "tersimpan" | "lama" | "galat" | "lokal"; j?: "aktual" | "prakiraan" | "model" | "historis" | "hitungan"; pesan?: string }
export interface Putar { /** terus: tetap berputar walau kartunya tidak disorot, untuk putaran yang diminta pengguna */ jalan(terus?: boolean | (() => boolean)): void; henti(): void }
export interface Pegangan { segarkan?: (paksa?: boolean) => void; tampak?: (v: boolean) => void; lepas?: () => void; /** ukuran berubah tanpa perlu dibuat ulang; kembalikan false bila perlu */ ubah?: (w: number, h: number) => boolean }
export interface Konteks {
	hub: HubView; id: string; el: HTMLElement; /** tempat tombol kecil di kepala widget; null bila widget polos */ aksi: HTMLElement; judul: (t: string) => void;
	w: number; h: number; uk: Uk; bentuk: Bentuk; pratinjau: boolean; gelap: () => boolean;
	o: Opsi; atur: (p: Opsi, ulang?: boolean) => void; privat: () => boolean; hadir: () => boolean;
	/** laju animasi: 0 diam, 1 hemat, 2 penuh */ gerak: () => 0 | 1 | 2; fps: () => number; dpr: () => number; partikel: () => number;
	/** dipanggil dengan ukuran badan widget dalam piksel, sekarang dan setiap berubah */ ukur: (f: (w: number, h: number) => void) => void; detik: (f: (t: number) => void) => void; menit: (f: (t: number) => void) => void; putar: (f: (dt: number, t: number) => void, fps?: number) => Putar;
	sumber: (s: Sumber | null) => void; dengar: <K extends keyof WindowEventMap>(t: EventTarget, e: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => void; lepas: (f: () => void) => void; ulang: () => void; hidup: () => boolean;
}
export interface Widget10 {
	id: string; t: string; /** judul pendek di kartu */ jd?: string; ket: string; /** nama gambar di ui/art2 */ ik: string; /** ikon garis cadangan */ ig: string; kat: Kat; warna: string; uk: Uk[]; awal: Uk;
	/** nomor pada daftar 50 widget */ no?: number; utama?: boolean; /** tanpa kepala; gambar memenuhi kartu */ polos?: boolean;
	/** memuat data pasien atau data klinis: disamarkan saat privasi aktif, tidak boleh ditumpuk */ peka?: boolean; genting?: boolean; ganda?: boolean; /** nama sumber daring */ daring?: string; izin?: string[]; /** selang segar bawaan, menit */ segar?: number;
	opsi?: OpsiDef[]; /** pilihan jenis grafik */ grafik?: [string, string][]; buka?: Page | ((h: HubView, o: Opsi) => void); /** tindakan khusus di menu widget: ikon, tulisan, perintah */ menu?: (h: HubView, segar: () => void) => [string, string, () => void][]; lama?: boolean;
	/** 0–1: seberapa perlu widget ini dilihat sekarang; dipakai tumpukan untuk memilih kartu */ penting?: (h: HubView) => number;
	render: (k: Konteks) => Pegangan | void;
}
/** Satu widget pada kisi. */
export interface Butir { i: string; w: string; x: number; y: number; u: Uk; kunci?: 1; semat?: 1; umpet?: 1; o?: Opsi; /** tumpukan */ k?: { w: string; o?: Opsi }[]; a?: number; /** detik antar kartu; -1 = pilih yang paling relevan */ putar?: number; /** kartu yang tampil dipaku, tidak berganti sendiri */ paku?: 1 }
export type Tata = Partial<Record<Bentuk, Butir[]>>;
export const ukNyata = (u: Uk, kol: number): [number, number] => { const [w, h] = UK[u] ?? UK["2x2"]; return [Math.min(kol, w), h]; };
