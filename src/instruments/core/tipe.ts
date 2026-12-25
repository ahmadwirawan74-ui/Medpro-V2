/** Alat Pemeriksaan — bentuk data dan kontrak antara kerangka pemeriksaan dan tiap alat. */
import type { HubView, Page } from "../../hub-view";
import type { Jj } from "../engines/motorik";
export type Kat = "mata" | "saraf" | "kognitif" | "ortopedi" | "rehab" | "radiologi" | "jantung" | "napas" | "tht" | "obstetri" | "luka" | "monitor";
export type Butuh = "layar" | "sentuh" | "kamera" | "mikrofon" | "sensor" | "gambar" | "suara";
/** Status pemakaian. "valid" hanya dipakai bila ada bukti validasi untuk implementasi ini; saat ini tidak ada alat yang memakainya. */
export type Status = "bantu" | "kalibrasi" | "eksperimen" | "latihan" | "valid";
export const STATUS: Record<Status, { t: string; tone: "blue" | "amber" | "violet" | "slate" | "green"; d: string }> = {
	bantu: { t: "Alat bantu ukur", tone: "blue", d: "Menghitung dari masukan pemeriksa. Belum divalidasi secara klinis pada perangkat ini." },
	kalibrasi: { t: "Perlu kalibrasi", tone: "amber", d: "Ukuran hanya berlaku setelah layar, sensor, atau gambar dikalibrasi." },
	eksperimen: { t: "Eksperimental", tone: "violet", d: "Metode masih diuji. Jangan dipakai sebagai dasar tunggal keputusan klinis." },
	latihan: { t: "Mode latihan", tone: "slate", d: "Untuk latihan, bukan pemeriksaan terstandar." },
	valid: { t: "Tervalidasi", tone: "green", d: "Bukti validasi tersedia." },
};
export type Mutu = { m: "baik" | "cukup" | "kurang"; s: string[] };
export interface Nilai { k: string; l: string; v: number | string | null; u?: string; d?: number; utama?: boolean; ket?: string }
/** Jejak kejadian asli pemeriksaan, dasar untuk putar ulang. Koordinat piksel CSS bidang gambar berukuran w × h. */
export interface Jejak { w: number; h: number; ppm?: number; G: { s?: string; p: number[] }[]; K: { t: number; l: string; x?: number; y?: number; j?: "ok" | "salah" | "info" }[]; /** goresan yang dihapus pasien, pada waktu t */ H?: { t: number; i: number }[] }
export type Opsi = Record<string, string | number | boolean>;
export interface Rekaman { id: string; t: number; alat: string; ver: string; pid?: string; opsi: Opsi; N: Nilai[]; mutu: Mutu; kal: string; dev: string; input: string; oleh?: string; cat?: string; tinjau?: number; cppt?: number; J?: Jejak; /** rincian per alat untuk grafik */ d?: unknown; /** jalur berkas gambar di vault, hanya bila disetujui */ foto?: string; demo?: boolean; paket?: string }
export interface Hasil { N: Nilai[]; mutu: Mutu; J?: Jejak; d?: unknown; input?: string }
/** Perintah dari papan tik, remote dokter, atau tombol layar. */
export type Perintah = "lanjut" | "mundur" | "benar" | "salah" | "mata" | "sulit" | "mudah" | "jeda" | "selesai" | "jawab";
export interface Ktx {
	hub: HubView; a: Alat; /** bidang pemeriksaan */ el: HTMLElement; /** baris kendali pemeriksa */ kendali: HTMLElement; o: Opsi; pid?: string;
	/** piksel CSS per milimeter; bila `kalib` salah, nilainya hanya perkiraan dan tidak boleh dipakai untuk satuan fisik */ ppm: number; kalib: boolean;
	pasien: () => boolean; selesai: (h: Hasil) => void; batal: (pesan?: string) => void; status: (t: string) => void; lepas: (f: () => void) => void; /** gambar atau data contoh dipakai: hasil otomatis berlabel DEMO */ demo: () => void;
}
export interface Jalan { perintah?: (c: Perintah, isi?: string) => boolean; jeda?: (on: boolean) => void; akhiri: () => void }
export interface Alat {
	id: string; t: string; d: string; kat: Kat; juga?: Kat[]; kw: string; butuh: Butuh[]; st: Status; ver: string;
	/** kalibrasi yang dipakai; `wajib` = tanpa itu pemeriksaan tidak bisa dimulai */ kal?: { j: "layar" | "sensor" | "derau" | "gambar"; wajib?: boolean; tanpa: string };
	/** keterangan bila perangkat keras tidak ada */ manual?: string;
	tujuan: string; siap: string[]; ins: string[]; param: [string, string][]; batas: string[]; ref: string[];
	/** pilihan protokol; panggil ubah() setelah mengubah o */ opsi?: (h: HTMLElement, o: Opsi, ubah: () => void, k: { hub: HubView; pid?: string }) => void; awal: Opsi;
	mulai?: (k: Ktx) => Jalan; /** grafik dan rincian hasil */ rinci?: (h: HTMLElement, r: Rekaman, hub: HubView) => void;
	/** latar bidang untuk putar ulang (target, garis acuan) */ latar?: (g: CanvasRenderingContext2D, r: Rekaman, s: number) => void;
	/** kalimat untuk CPPT; bila tidak ada, disusun dari N */ kalimat?: (r: Rekaman) => string; /** tindakan lintas modul setelah disimpan */ lanjut?: (h: HTMLElement, r: Rekaman, hub: HubView) => void;
	/** nilai yang boleh dibandingkan dan opsi yang harus sama */ sama?: string[];
	/** tampilkan pilihan label DEMO */ sesiDemo?: boolean; /** dapat dijeda sesuai protokolnya */ jeda?: boolean; /** remote dokter */ remote?: Perintah[]; /** alat yang memakai halaman MedPro lain */ buka?: Page; bukaTab?: string; lama?: (h: HTMLElement, hub: HubView) => void; layar?: boolean;
}
export type { HubView, Jj, Page };
export const titikJ = (g: Jj[]): number[] => g.flatMap((p) => [Math.round(p[0]), Math.round(p[1] * 10) / 10, Math.round(p[2] * 10) / 10]);
export const jejakG = (p: number[]): Jj[] => { const o: Jj[] = []; for (let i = 0; i + 2 < p.length; i += 3) o.push([p[i], p[i + 1], p[i + 2]]); return o; };
