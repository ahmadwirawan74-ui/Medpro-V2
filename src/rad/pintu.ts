/**
 * Radiologi — pintu masuk dari modul lain. Ringan: tidak memuat penampil, kasus, atau paket citra sampai benar-benar dibuka.
 * Nama dan keterangan kegiatan hanya ditulis di sini; halaman Latihan dan pencarian membaca daftar yang sama.
 */
import { kecil, type HubView } from "../rl/dasar";
import type { AsalRL } from "../rl/buka";
import { NORMAL, TEMUAN, type JRel, type Temuan } from "./temuan";
/** id, nama, keterangan, gambar, warna */
export const KEG_R: [string, string, string, string, string][] = [
	["cepat", "Latihan 3 menit", "Empat citra, tugas berganti-ganti", "stopwatch", "#0e9f6e"], ["R02", "Normal atau ada temuan?", "Ada, tidak ada, atau tidak bisa dinilai", "adatiada", "#0e9f6e"], ["R03", "Detektif lokasi", "Ketuk area yang dicurigai", "lokasi", "#e5484d"], ["R04", "Berburu irisan", "Tandai irisan yang memuat temuan", "irisan", "#7c3aed"], ["R05", "Gambar batas", "Arsir lalu bandingkan dengan acuan", "batas", "#d97706"],
	["R07", "Duel diagnosis", "Dua pola yang sering tertukar", "duelcitra", "#2563eb"], ["R08", "Apa yang berubah?", "Pasien yang sama, dua waktu", "berubah", "#0891b2"], ["R09", "Anatomi tersembunyi", "Ketuk struktur yang disebut", "anatomi", "#db2777"], ["R10", "Pilih tampilan", "Jendela CT atau sekuens MRI", "jendela", "#4f46e5"], ["R12", "Hentikan tebakan", "Citra yang tidak layak dinilai", "shield", "#64748b"],
	["R13", "Laporan 60 detik", "Teknik, temuan, kesan, batas", "laporan60", "#0d9488"], ["R14", "Koreksi laporan", "Cari satu pernyataan keliru", "koreksi", "#b45309"], ["R24", "Ajarkan kembali", "Jelaskan dalam tiga kalimat", "toga", "#9333ea"], ["R15", "Konsulen bertanya", "Pertanyaan lanjutan dari temuan Anda", "konsulen", "#be185d"],
	["R16", "Jaga IGD", "Lima kasus tanpa petunjuk diagnosis", "igd", "#e5484d"], ["R11", "Rekonstruksi kasus", "Data dibuka bertahap, dugaan boleh direvisi", "puzzle", "#0d9488"], ["ujian", "Ujian buta", "Sepuluh citra, 90 detik tiap soal", "stopwatch", "#e5484d"], ["R21", "Putar ulang kesalahan", "Kembali ke irisan saat Anda keliru", "ulang", "#7c3aed"],
];
export const kegR = (id: string) => KEG_R.find((x) => x[0] === id)!;
/** Mulai satu kegiatan dari pencarian, dasbor, atau game. */
export const bukaKegR = (h: HubView, id: string) => void import("./mulai").then(async (m) => { const { siapkanPaket } = await import("./paket"); await siapkanPaket(h); if (id === "cepat") m.tigaMenit(h); else if (id === "R16") m.jaga(h); else if (id === "R11") m.rekonstruksi(h); else if (id === "ujian") m.ujian(h); else if (id === "R15") m.konsulen(h); else if (id === "R21") { if (m.jejakSalah(h).length) m.putarUlang(h); else void import("./halaman").then((q) => q.bukaMenu(h, "tinjauan")); } else { const k = m.KEG.find((x) => x.id === id); if (k) m.kegiatan(h, k); } });
export const bukaTemuanId = (h: HubView, t: string, k?: string) => void import("./halaman").then((m) => m.bukaTemuan(h, t, k));
export const bukaMenuR = (h: HubView, m: "atlas" | "latihan" | "jaga" | "tinjauan", s?: { mod?: string; reg?: string }) => void import("./halaman").then((q) => q.bukaMenu(h, m, s));
export const bukaPenyakitR = (h: HubView) => void import("./halaman").then((q) => q.laciPenyakit(h));
/** Mulai latihan citra untuk satu penyakit. Bila paketnya belum ada, Atlas dibuka. */
export const latihR = (h: HubView, dz: string, asal?: AsalRL) => void Promise.all([import("./mulai"), import("./paket")]).then(async ([m, p]) => { await p.siapkanPaket(h); if (m.latihPenyakit(h, dz, asal)) return; h.navigate("mradio"); /* kasusnya ada, hanya paketnya yang belum terpasang */ const [{ kasusPenyakit }, { namaDz }] = await Promise.all([import("./kasus"), import("../rl/buka")]), n = kasusPenyakit(dz).length; if (n) void import("./paket-ui").then((q) => window.setTimeout(() => q.laciPaket(h, () => h.renderPage(), `${n} kasus untuk ${kecil(namaDz(dz))} ada di paket yang belum terpasang.`), 350)); });
const U: Record<JRel, number> = { diagnosis: 0, temuan: 1, ddx: 2, konteks: 3 };
/** Temuan yang berhubungan langsung dengan satu penyakit, tanpa memuat kasusnya. */
export const temuanDz = (dz: string, rel: JRel[] = ["diagnosis", "temuan"]): { t: Temuan; j: JRel }[] => TEMUAN.flatMap((t) => t.dz.filter(([d, j]) => d === dz && rel.includes(j)).map(([, j]) => ({ t, j }))).sort((a, b) => U[a.j] - U[b.j]);
/** Temuan yang memakai satu pemeriksaan fisik, satu alat, atau satu struktur anatomi. */
export const temuanPf = (pf: string) => TEMUAN.filter((t) => t.pf?.includes(pf)).sort((x, y) => +NORMAL.has(x.id) - +NORMAL.has(y.id)); export const temuanAlat = (a: string) => TEMUAN.filter((t) => t.alat?.includes(a));
export const temuanAnat = (nama: string) => { const q = nama.toLowerCase(); return TEMUAN.filter((t) => t.anat?.some((a) => { const x = a.toLowerCase(); return x === q || q.includes(x) || x.includes(q); })); };
/** Lukis contoh citra satu temuan ke kanvas kecil. Citra asli didahulukan. Hasilnya `false` bila paketnya belum terpasang. */
export async function potretTemuan(h: HubView, c: HTMLCanvasElement, tem: string, mod?: string, sisi = c.width || 200): Promise<boolean> { const [k, p, n] = await Promise.all([import("./kasus"), import("./paket"), import("./penampil")]); await p.siapkanPaket(h); const L = k.kasusSiap().filter((x) => x.tem[0] === tem && (!mod || x.mod === mod) && x.bukti !== "teknis"), x = L.find((q) => q.asal === "asli") ?? L[0]; if (!x) return false; try { const s = await x.buka(), a = s.acuan[0]; n.gambarKecil(c, s, { sisi, i: a?.pos?.length && s.seri[0].n > 1 ? a.pos[Math.floor(a.pos.length / 2)] : undefined }); return true; } catch { return false; } }
