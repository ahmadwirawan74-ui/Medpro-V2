/** MedPro 10.1 — tanda vital satu pasien dari semua sumber (CPPT, IGD, poli, dan yang dicatat langsung), untuk ringkasan, skor, dan grafik. */
import type { HubView } from "../hub-view";
import { berlaku, type Fakta } from "../alur/inti";
import { news2, pews, type Ews, type KVit } from "../klinik";
import { faktaP, nilaiP } from "./pasien";
import { cppt } from "../med-cppt";
import { patientAge } from "../f-common";
export const TTV = ["td", "n", "rr", "s", "spo2", "gcs"] as const;
const angka = (v: string) => { const m = /E\s*(\d)\s*V\s*(\d|T)\s*M\s*(\d)/i.exec(v); if (m) return +m[1] + (m[2] === "T" ? 1 : +m[2]) + +m[3]; const n = parseFloat(v.replace(",", ".")); return Number.isFinite(n) ? n : undefined; };
/** Satu pemeriksaan tanda vital: semua angka dari waktu dan sumber yang sama. Skor klinis tidak boleh mencampur angka dari waktu berbeda. */
export interface SetV { t: number; src: string; F: Partial<Record<string, Fakta>>; k: KVit }
export function setVital(h: HubView, pid: string, n = 1): SetV[] {
	const G = new Map<string, SetV>(); for (const f of berlaku(faktaP(h, pid))) { if (!["td", "n", "rr", "s", "spo2", "gcs", "nyeri", "gds"].includes(f.k)) continue; const k = f.src.j === "manual" ? `m:${Math.floor(f.at / 6e5)}` : `${f.src.j}:${f.src.id ?? ""}:${f.at}`; let g = G.get(k); if (!g) G.set(k, (g = { t: f.at, src: f.src.t, F: {}, k: { t: f.at } })); if (g.F[f.k]) continue; g.F[f.k] = f; g.t = Math.max(g.t, f.at); const a = angka(f.v); if (f.k === "td") g.k.td = f.v; else if (a !== undefined) (g.k as unknown as Record<string, number>)[f.k] = a; }
	return [...G.values()].filter((g) => TTV.some((k) => g.F[k])).sort((a, b) => b.t - a.t).slice(0, n);
}
export const usiaTh = (h: HubView, pid: string): number | null => { const p = cppt(h).patients.find((x) => x.id === pid), a = p ? patientAge(p) : null; return a ? a.y : null; };
/** Skor peringatan dini yang sesuai umur: PEWS di bawah 16 tahun, NEWS2 mulai 16 tahun. Tanpa umur, tidak dihitung. */
export function ewsP(h: HubView, pid: string, s = setVital(h, pid)[0]): Ews | null { const u = usiaTh(h, pid); if (!s || u === null) return null; const n = [s.k.rr, s.k.n, s.k.spo2, s.k.td, s.k.s].filter((x) => x !== undefined && x !== "").length; return n < 3 ? null : u < 16 ? pews(s.k, u) : news2(s.k); }

export interface TitikG { t: number; v: number; f: Fakta }
/** Deret satu nilai menurut waktu. Tekanan darah dipecah menjadi sistolik (`td`) dan diastolik (`td2`). */
export function deret(h: HubView, pid: string, k: string, maks = 40): TitikG[] { const d = k === "td2" ? "td" : k; return berlaku(faktaP(h, pid)).filter((f) => f.k === d).map((f) => ({ t: f.at, f, v: k === "td" ? parseFloat(f.v) : k === "td2" ? parseFloat(f.v.split("/")[1] ?? "") : angka(f.v) ?? NaN })).filter((x) => Number.isFinite(x.v)).sort((a, b) => a.t - b.t).slice(-maks); }
/** Batas rujukan dewasa untuk pita pada grafik. Pada anak tidak ditampilkan karena batasnya berbeda menurut umur. */
export const PITA: Record<string, [number, number]> = { td: [90, 140], n: [60, 100], rr: [12, 20], s: [36, 37.5], spo2: [95, 100], nyeri: [0, 3], gds: [70, 200] };
/** Angka yang dipakai skor: berat dan kreatinin mengikuti pilihan dokter di ruang pasien. */
export const angkaP = (h: HubView, pid: string, k: string): { v: number; t: number } | null => { const x = nilaiP(h, pid, k); return x && x.f.a !== undefined ? { v: x.f.a, t: x.f.at } : null; };
