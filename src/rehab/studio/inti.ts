/**
 * MedPro 9.3.0 — Sports Medicine & Rehabilitation Studio: penyimpanan, tipe, dan navigasi bersama.
 * Dua ruang terpisah: `p` (latihan pribadi pemilik MedPro) dan `k` (rehabilitasi klinis, selalu per pasien lewat `pid`).
 * Data lama `rehab7` tidak diubah bentuknya; hanya ditambah kolom opsional.
 */
import type { HubView } from "../../hub-view";
import { store } from "../../kit";
import { pageState } from "../../shell/state";

export type Teknik = "" | "superset" | "sirkuit" | "dropset" | "interval";
export interface ItemR { x: string; d: string; rest?: number; tempo?: string; kg?: number; tek?: Teknik; grup?: string; bagian?: "pemanasan" | "utama" | "pendinginan"; cat?: string }
export interface SetL { t: number; kg?: number; rep?: number; dtk?: number; rpe?: number; rir?: number; jn?: "biasa" | "pemanasan" | "drop"; sisi?: 0 | 1; rest?: number }
export interface LatihL { x: string; d: string; set: SetL[]; tempo?: string; lewati?: boolean }
export interface SesiL { id: string; t0: number; t1: number; judul: string; src: string; ref?: string; lat: LatihL[]; rpe?: number; p0?: number; p1?: number; menit: number; cat?: string; pid?: string; hep?: string; rencana?: string }
export interface Rencana { id: string; tgl: string; judul: string; jenis: "latihan" | "istirahat" | "lari"; item: ItemR[]; menit?: number; sesi?: string; ingat?: string; ulang?: string; ev?: string }
export interface Rutin9 { id: string; t: string; item: ItemR[]; upd: number; asal?: string }
export interface Siaga { t: number; tidur: number; mutu: number; lelah: number; nyeri: number; stres: number; motiv: number; hr?: number; keluh: string[]; cat?: string }
export interface UkurTubuh { t: number; bb?: number; tb?: number; lemak?: number; otot?: number; l: Record<string, number>; foto?: string[]; cat?: string }
export interface Rute { id: string; t0: number; jenis: "lari" | "jalan" | "sepeda"; judul: string; src: "gps" | "gpx" | "manual"; jarak: number; dur: number; naik?: number; pts?: string; cat?: string; rpe?: number }
export interface Draf { t: number; o: OpsiSesi; i: number; set: number; lat: LatihL[]; t0: number; p0: number; jeda: number; pid?: string }
export interface OpsiSesi { title: string; items: ItemR[]; src: string; ref?: string; ph?: number; pid?: string; hep?: string; rencana?: string }
export interface ProfilAlat { id: string; t: string; ic: string; alat: string[] }
export interface Koleksi { id: string; t: string; x: string[] }
export interface Saring { id: string; t: string; f: Record<string, unknown> }
export interface AsetUser { x: string; t: number; path: string; asal: string; lis: string; status: "draf" | "ditinjau" }

// ---------------------------------------------------------------- klinis
export interface TitikNyeri { v: V[]; nrs: number; sifat: string[]; jalar?: string }
type V = [number, number, number];
export interface RekNyeri { id: string; t: number; tubuh: string; area: { k: string; s: "ki" | "ka" | "tg"; nrs: number; sifat: string[] }[]; jalar: { dari: string; ke: string }[]; cat?: string; pemicu?: string; pereda?: string; p24?: [number, number, number] }
export interface RekUkur { id: string; t: number; jn: "rom" | "mmt" | "gaya"; k: string; s: "ki" | "ka"; v: number; u: string; pasif?: boolean; src: string; cat?: string }
export interface RekTes { id: string; t: number; k: string; v: number; txt: string; src?: string }
export interface TujuanP { id: string; t: string; ukur: string; awal: string; target: string; tgl: string; st: "berjalan" | "tercapai" | "ditinjau"; /** keadaan terakhir, ditulis seperti keadaan awal */ kini?: string }
/** Rujukan berkas video di vault (disimpan hanya setelah disetujui). */
export interface VidR { id: string; t: number; path: string; jn: string }
export interface FaseP { id: string; t: string; tujuan: string[]; kriteria: { t: string; ok?: boolean; tgl?: number; nilai?: string }[]; mundur: string[]; item: ItemR[]; st: "belum" | "aktif" | "selesai"; mulai?: number; akhir?: number; setuju?: { t: number; oleh: string; cat?: string } }
export interface ProgP { id: string; asal: string; judul: string; versi: number; mulai: number; fase: FaseP[]; cat?: string }
export interface Hep { id: string; t: number; judul: string; item: ItemR[]; frek: number; hari: number; pesan: string; kode: string; log: { tgl: string; ok: string[]; nyeri?: number; sulit?: string; cat?: string }[] }
export interface Kontrol { id: string; tgl: string; t: string; st: "rencana" | "hadir" | "batal" }
export interface Lapor { id: string; t: number; judul: string; isi: string; dikirim?: number }
export interface HasilGame { id: string; t: number; g: string; skor: number; durasi: number; d: Record<string, number>; pid?: string }
export interface PasienR { pid: string; nama: string; dx: string; sisi: "" | "kanan" | "kiri" | "bilateral"; mulai: number; aktif: boolean; bahaya: string; pantang: string; prog?: ProgP; arsip: ProgP[]; tujuan: TujuanP[]; nyeri: RekNyeri[]; ukur: RekUkur[]; tes: RekTes[]; hep: Hep[]; sesi: SesiL[]; kontrol: Kontrol[]; lapor: Lapor[]; adl: { t: number; v: Record<string, number>; cat?: string }[]; rts?: Record<string, unknown>; keluhBaru?: { t: number; x: string }[]; gait: Record<string, unknown>[]; postur: Record<string, unknown>[]; /** hasil permainan rehab milik pasien ini (tidak bercampur dengan p.game) */ game?: HasilGame[]; /** sesi latihan pasien yang belum selesai */ draf?: Draf; /** hasil analisis gerak video */ gerak?: Record<string, unknown>[]; video?: VidR[] }
export interface Protokol { id: string; t: string; dx: string; st: "draf" | "tinjau" | "disetujui"; fase: { id: string; t: string; tujuan: string; kriteria: string; mundur: string; item: ItemR[] }[]; bahaya: string; ref: string[]; upd: number; oleh?: string; riwayat: { v: number; t: number; oleh: string; cat: string; isi: string }[] }

export interface R9 {
	v: number; mode: "p" | "k"; fav: string[]; akhir: { x: string; t: number }[]; cari: string[]; saring: Saring[]; koleksi: Koleksi[]; tampil: "gambar" | "padat" | "daftar"; profil: ProfilAlat[]; aktifProfil: string; aset: AsetUser[];
	p: { rutin: Rutin9[]; sesi: SesiL[]; rencana: Rencana[]; siaga: Siaga[]; tubuh: UkurTubuh[]; lari: Rute[]; game: HasilGame[]; draf: Draf | null; pr: Record<string, { kg?: number; rep?: number; e1?: number; vol?: number; t: number }>; privRadius: number; gizi: { tujuan: string; aktif: number }; sim: { id: string; t: number; skor: number; maks: number }[]; pegal: { g: string; t: number; v: number }[]; sex: "l" | "p"; usia: number; video?: VidR[] };
	k: { pasien: PasienR[]; proto: Protokol[]; aktif: string; oleh: string };
	izin: { foto: boolean; video: boolean }; tubuhOpsi: { label: boolean };
}
const PROFIL: ProfilAlat[] = [
	{ id: "tanpa", t: "Tanpa alat", ic: "person-standing", alat: ["none"] }, { id: "rumah", t: "Rumah", ic: "house", alat: ["none", "kursi", "dinding", "matras", "botol", "handuk", "tangga"] }, { id: "kos", t: "Kos", ic: "bed-single", alat: ["none", "dinding", "matras", "botol", "handuk"] },
	{ id: "gym", t: "Gym", ic: "dumbbell", alat: ["none", "db", "bb", "kb", "band", "kabel", "mesin", "bangku", "palang", "bola", "roller", "kardio", "matras"] }, { id: "klinik", t: "Klinik", ic: "stethoscope", alat: ["none", "band", "kursi", "dinding", "matras", "bola", "db", "handuk", "tangga"] },
	{ id: "rs", t: "Rumah sakit", ic: "hospital", alat: ["none", "kursi", "dinding", "matras", "handuk", "band"] }, { id: "jalan", t: "Perjalanan", ic: "plane", alat: ["none", "band", "handuk", "botol"] },
];
const awal9 = (): R9 => ({ v: 1, mode: "p", fav: [], akhir: [], cari: [], saring: [], koleksi: [], tampil: "gambar", profil: PROFIL.map((p) => ({ ...p, alat: [...p.alat] })), aktifProfil: "", aset: [],
	p: { rutin: [], sesi: [], rencana: [], siaga: [], tubuh: [], lari: [], game: [], draf: null, pr: {}, privRadius: 200, gizi: { tujuan: "jaga", aktif: 1.4 }, sim: [], pegal: [], sex: "l", usia: 35 }, k: { pasien: [], proto: [], aktif: "", oleh: "" }, izin: { foto: false, video: false }, tubuhOpsi: { label: false } });
const LENGKAP = new WeakSet<object>();
/** Data modul ini. Kunci baru di dalam p, k, izin, dan tubuhOpsi diisi nilai bawaan sekali saja; isi yang sudah ada tidak disentuh. */
export function S9(h: HubView): R9 { const v = store<R9>(h, "rehab9", awal9); if (!LENGKAP.has(v)) { const d = awal9() as unknown as Record<string, Record<string, unknown>>, w = v as unknown as Record<string, Record<string, unknown>>; for (const k of ["p", "k", "izin", "tubuhOpsi"]) for (const q in d[k]) if (w[k][q] === undefined) w[k][q] = d[k][q]; LENGKAP.add(v); } return v; }
export const simpan9 = (h: HubView) => h.plugin.requestSave();
export const pasienR = (h: HubView, pid: string) => S9(h).k.pasien.find((p) => p.pid === pid);
export const DAY = 864e5;
export const hariIni = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const dariTgl = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };
export const awalMinggu = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
export const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

// ---------------------------------------------------------------- navigasi dalam halaman
export type Bag = "ringkas" | "pustaka" | "latih" | "olahraga" | "rehab" | "pasien" | "gerak" | "pulih" | "tes" | "analitik";
export interface Nav9 { b: Bag; s: string; a: string }
export const N9: Nav9 = { b: "ringkas", s: "", a: "" };
pageState("mrehab", { get: () => ({ ...N9 }), set: (s) => Object.assign(N9, (s as object) ?? {}), title: () => undefined });
export function pergi9(h: HubView, n: Partial<Nav9>) { if (n.b && n.b !== N9.b && n.s === undefined) N9.s = ""; if ((n.b || n.s !== undefined) && n.a === undefined) N9.a = ""; Object.assign(N9, n); if (h.page === "mrehab") { h.renderPage(); h.contentEl.querySelector(".mp-main")?.scrollTo({ top: 0 }); } else h.navigate("mrehab"); }
export const gelap = (el?: HTMLElement): boolean => { const e = el?.closest<HTMLElement>(".mp") ?? document.querySelector<HTMLElement>(".mp"); const c = e ? getComputedStyle(e).getPropertyValue("--ds-surface").trim() || getComputedStyle(e).backgroundColor : ""; const m = /^#([0-9a-f]{6})/i.exec(c), r = m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : (c.match(/[\d.]+/g) ?? ["255", "255", "255"]).slice(0, 3).map(Number); return r[0] * .3 + r[1] * .59 + r[2] * .11 < 110; };
/** Perkiraan 1RM Epley (1985) untuk 1–12 repetisi: kg × (1 + rep/30). */
export const e1rm = (kg: number, rep: number) => (rep === 1 ? kg : rep > 0 && rep <= 12 ? kg * (1 + rep / 30) : NaN);
export const volume = (l: LatihL) => l.set.filter((s) => s.jn !== "pemanasan").reduce((a, s) => a + (s.kg ?? 0) * (s.rep ?? 0), 0);
