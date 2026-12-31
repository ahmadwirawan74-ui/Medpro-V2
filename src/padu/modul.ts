/**
 * MedPro 10.1 — registri modul: satu catatan per halaman, disusun dari PAGES (nama, ikon, keterangan), PAGE_KEYS (kata kunci), dan peta navigasi (letak).
 * Yang ditulis tangan di sini hanya yang tidak bisa disimpulkan: izin perangkat, data yang dipakai, dan modul terkait.
 */
import type { Page } from "../hub-view";
import { PAGES, PAGE_KEYS } from "../hub-view";
import { ALIAS, butirSub, HAL_PASIEN, KELOMPOK, lokasiDari } from "./peta";
export type Izin = "kamera" | "mikrofon" | "lokasi" | "sensor gerak" | "suara" | "internet" | "paket aset";
export type DataP = "pasien" | "CPPT" | "laboratorium" | "resep" | "obat" | "penyakit" | "latihan" | "kartu" | "kalender" | "kunjungan" | "pribadi" | "peta" | "anatomi" | "pemeriksaan" | "tugas" | "pengaturan";
export type Mampu = "pasien" | "tanpa pasien" | "hitung" | "catat" | "cetak" | "simulasi" | "materi" | "luring";
export interface Modul { id: Page; nama: string; kategori: string; bagian: string; rute: string; ikon: string; warna: string; ket: string; kunci: string; mampu: Mampu[]; terkait: Page[]; izin: Izin[]; data: DataP[]; platform: ("desktop" | "hp")[]; pindah?: { ke: Page; tab: string } }

const daftar = <T extends string>(o: Partial<Record<T, string>>): Map<string, T[]> => { const M = new Map<string, T[]>(); for (const [k, v] of Object.entries(o) as [T, string][]) for (const p of v.split(" ")) M.set(p, [...(M.get(p) ?? []), k]); return M; };
/** Izin yang diminta perangkat. "internet" hanya untuk isi tambahan: tanpa jaringan halamannya tetap terbuka. */
const IZIN = daftar<Izin>({ kamera: "malat malatmedis mrehab mqr", mikrofon: "malat malatmedis msuara mlisan", "lokasi": "mrehab mgeo", "sensor gerak": "malat", suara: "mauskultasi malatmedis mpomodoro", internet: "mgeo msinkron mrme med medpenyakit", "paket aset": "medanat mradio malatmedis mlukabakar mdermatom mneuro melektroda mrehab mpocus mfraktur" });
const DATA = daftar<DataP>({
	CPPT: "medcppt medjaga mpasien mlapor msurat mronde mbed mdasbor masesmen msuara mrme mqr mkonsul", laboratorium: "mlabtren mpolalab mpasien mhemo melektrolit", resep: "medresep mpasien mharga mjadwalwa", obat: "medobat medclass mmerek medresep medinter mcekresep mdosis mobataman mencer mantibiotik medquiz mgerus mharga mracik",
	penyakit: "medpenyakit mddx mnalar mbagian mpato mtanda mkeluhan mskd micd mlatihan mkasus mvpasien msemesta mlisan mpetapikir", latihan: "mrehab molahraga", kartu: "mflash mremnote moklusi mistana mcerdas mlatihan", kalender: "magenda mpomodoro minternsip mskp", kunjungan: "migd mpoli mantrean mkomando mkronis", pribadi: "mrehab mgiziklinis mlogbook mkarier mskp mlevel mtidur mrak",
	peta: "mgeo mgeopenyakit mgeofaskes mgeoepid mgeoling mgeobanding mendemis", anatomi: "medanat mdermatom mneuro melektroda mlukabakar", pemeriksaan: "malat mkaliper mpfneuro mnyeri mtrauma mluka", tugas: "medjaga magenda mtimer mronde", pengaturan: "mtampilan msetmenu msinkron mmodul mkop",
});
const HITUNG = new Set("medtools mdosis mencer melektrolit mhemo mbalans mpedgawat mkonversi msteroid mo2 mbandskor mracik mpompa mventilator mtransfusi mcairan37 mpediatri mobstetri mneonat mnefro mendo mkoreksi mgiziklinis mpaliatif mlukabakar mtriase mpolalab medemerg mobataman".split(" "));
const CETAK = new Set("medcppt medresep msurat mleaflet mkartusaku mvisum mkematian mlogbook mlapor mbalans mtrauma mgiziklinis mprotokol mkarier minternsip mrme msekolah mposyandu".split(" "));
let R: Map<string, Modul> | null = null;
export function registri(): Map<string, Modul> {
	if (R) return R; R = new Map(); const sim = new Set(KELOMPOK.find((k) => k.id === "belajar")!.sub.filter((s) => s.id === "simulasi" || s.id === "gim").flatMap((s) => butirSub(s).filter((b) => !b.pintas).map((b) => b.p as string)));
	for (const [p, v] of Object.entries(PAGES) as [Page, NonNullable<(typeof PAGES)[Page]>][]) {
		const l = lokasiDari(p), pas = HAL_PASIEN.has(p), mampu: Mampu[] = [], D = DATA.get(p) ?? [];
		if (pas) mampu.push("pasien"); if (pas && (l?.k.id === "alat" || HITUNG.has(p))) mampu.push("tanpa pasien"); if (HITUNG.has(p)) mampu.push("hitung"); if (CETAK.has(p)) mampu.push("cetak"); if (sim.has(p)) mampu.push("simulasi"); if (l?.k.id === "referensi") mampu.push("materi"); if (!["mgeo"].includes(p)) mampu.push("luring");
		R.set(p, { id: p, nama: v.label, kategori: l?.k.t ?? "", bagian: l?.s.t ?? "", rute: `medpro-all-in-one:open-${p}`, ikon: v.icon, warna: v.color, ket: v.desc, kunci: PAGE_KEYS[p] ?? "", mampu, terkait: l ? butirSub(l.s).filter((b) => b.p !== p && PAGES[b.p]).map((b) => b.p).slice(0, 6) : [], izin: IZIN.get(p) ?? [], data: [...new Set([...(pas ? (["pasien"] as DataP[]) : []), ...D])], platform: ["desktop", "hp"], pindah: ALIAS[p] });
	} return R;
}
export const modulDari = (p: string): Modul | undefined => registri().get(p);
/** Nama yang dipakai di menu: nama pendek dari peta bila ada. */
export const namaMenu = (p: Page): string => lokasiDari(p)?.b.t ?? PAGES[p]?.label ?? p;
