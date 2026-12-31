/** MedPro 9 — kasus kerja Asisten klinis: satu keadaan bersama untuk papan diagnosis banding, peta gejala, anamnesis, tanda bahaya, dan langkah berikutnya. */
import { SYMS, index, nrmK, symL } from "../f-ddx";
import type { Disease } from "../med-dis";
import type { Ttv } from "./data/bahaya";
import { gudang, simpan, uid, type HubView } from "./dasar";
import type { Pandang } from "./tubuh";
export type St = "ada" | "tidak" | "tahu" | "belum";
export const LAJUR: [St, string, string, string][] = [["ada", "Ada", "check", "#16a34a"], ["tidak", "Tidak ada", "x", "#e5484d"], ["tahu", "Tidak diketahui", "circle-help", "#b45309"], ["belum", "Belum diperiksa", "clock-3", "#64748b"]];
export type St4 = "ya" | "tidak" | "belum" | "tdk";
export interface Jalar { a: string; b: string; pa: { x: number; y: number }; pb: { x: number; y: number }; pv: Pandang }
export interface Kasus {
	id: string; t: number; cc: string; usia: "" | "bayi" | "anak" | "dewasa" | "lansia"; jk: "" | "L" | "P"; hamil: boolean; onset: string; durasi: string; faktor: string; rpd: string; pf: string; pj: string; ttv: Ttv; pid?: string;
	temu: Record<string, St>; khusus: { id: string; l: string }[]; cmp: string[]; buang: string[]; kerja: string; /** 10.1: semua diagnosis kerja, yang pertama utama; `kerja` selalu sama dengan yang pertama */ dx?: { name: string; icd: string; id?: string }[];
	lok: string[]; jalar: Jalar[]; dalam: string; nyeri: Record<string, string>;
	kel: string; j: Record<string, Record<string, string>>; mode: "p" | "d"; lewat: Record<string, string[]>;
	bh: Record<string, St4>; bhk: string; langkah: number; alg: string; jejak: string[]; tdk: string[];
	/** 10.1: pemeriksaan fisik per bagian (src/padu/fisik.ts). Yang tidak ada di sini berarti belum diperiksa, bukan normal. */ fis: Record<string, { s: "n" | "a" | "x"; v?: string; t: number; o?: string }>; /** terakhir diubah */ ub?: number;
}
const baru = (): Kasus => ({ id: uid(), t: Date.now(), cc: "", usia: "dewasa", jk: "", hamil: false, onset: "", durasi: "", faktor: "", rpd: "", pf: "", pj: "", ttv: {}, temu: {}, khusus: [], cmp: [], buang: [], kerja: "", lok: [], jalar: [], dalam: "", nyeri: {}, kel: "", j: {}, mode: "p", lewat: {}, bh: {}, bhk: "A", langkah: 0, alg: "", jejak: [], tdk: [], fis: {} });
export const kasus = (hub: HubView) => gudang<Kasus>(hub, "klinis", "nalar", baru);
export function mulaiBaru(hub: HubView) { const k = kasus(hub) as unknown as Record<string, unknown>, n = baru() as unknown as Record<string, unknown>; for (const x of Object.keys(k)) if (!(x in n)) delete k[x]; Object.assign(k, n); delete k.pid; simpan(hub); }
export const usiaAngka: Record<string, number> = { bayi: .5, anak: 7, dewasa: 40, lansia: 70 };
export const labelTemu = (k: Kasus, id: string) => k.khusus.find((x) => x.id === id)?.l ?? symL(id);
export const temuan = (k: Kasus, s: St) => Object.keys(k.temu).filter((x) => k.temu[x] === s);
export function setTemu(hub: HubView, k: Kasus, id: string, s: St | null) { if (s) k.temu[id] = s; else { delete k.temu[id]; k.khusus = k.khusus.filter((x) => x.id !== id); } simpan(hub); }
/** Pola pencarian sebuah temuan: dari daftar gejala, atau kata-kata temuan buatan sendiri. */
export function polaTemu(k: Kasus, id: string): RegExp | null { const s = SYMS.find((x) => x.id === id); if (s) return s.re; const c = k.khusus.find((x) => x.id === id); if (!c) return null; const w = nrmK(c.l).split(/[^a-z0-9]+/).filter((x) => x.length >= 4).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); return w.length ? new RegExp(w.join("|")) : null; }
/** Kalimat pada materi penyakit yang memuat temuan (alasan yang bisa diperiksa pengguna). */
export function kalimat(d: Disease, re: RegExp | null): { t: string; dari: string } | null { if (!re) return null; const B: [string, string[]][] = [["Gambaran klinis", d.klinis ?? []], ["Pemeriksaan fisik", d.pf ?? []], ["Tipe & bentuk khusus", d.sub ?? []], ["Definisi", [d.def]]]; for (const [n, L] of B) for (const t of L) if (re.test(nrmK(t))) return { t: t.length > 260 ? t.slice(0, 257) + "…" : t, dari: n }; return null; }
export const gejalaDz = (id: string) => index().find((x) => x.d.id === id)?.set ?? new Set<string>();
/** Ringkasan kasus sebagai teks SOAP. Hanya memuat yang diisi pengguna. */
export function soap(k: Kasus, anam: string[]): { s: string; o: string; a: string; p: string } {
	const ada = temuan(k, "ada").map((x) => labelTemu(k, x)), tdk = temuan(k, "tidak").map((x) => labelTemu(k, x).toLowerCase()), v = k.ttv;
	const S = [k.cc && `Keluhan utama: ${k.cc}`, [k.onset && `onset ${k.onset.toLowerCase()}`, k.durasi && `durasi ${k.durasi}`].filter(Boolean).join(", "), ada.length && `Ditemukan: ${ada.join(", ")}`, tdk.length && `Tidak ada: ${tdk.join(", ")}`, ...anam, k.faktor && `Faktor risiko: ${k.faktor}`, k.rpd && `Riwayat penyakit: ${k.rpd}`].filter(Boolean) as string[];
	const O = [[v.td && `TD ${v.td} mmHg`, v.n && `nadi ${v.n}/menit`, v.rr && `napas ${v.rr}/menit`, v.s && `suhu ${String(v.s).replace(".", ",")} °C`, v.spo2 && `SpO₂ ${v.spo2}%`, v.gcs && `GCS ${v.gcs}`].filter(Boolean).join(", "), k.pf, k.pj && `Penunjang: ${k.pj}`].filter(Boolean) as string[];
	return { s: S.join("\n"), o: O.join("\n"), a: k.kerja ? `Diagnosis kerja: ${k.kerja}` : "", p: "" };
}
