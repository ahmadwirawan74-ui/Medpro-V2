/** Panduan pemeriksaan fisik baru dari buku, dan tabel kekuatan tanda klinis (sensitivitas, spesifisitas, LR) beserta halaman sumbernya. */
import type { PfMat } from "../med-pf-skdi"; import type { PfDeep } from "../pf51/types";
import P from "./data/pf-baru.json"; import A from "./data/akurasi.json";
const L = P as unknown as [PfMat, PfDeep][];
export const PFM_BARU: PfMat[] = L.map((x) => x[0]), PFD_BARU: Record<string, PfDeep> = Object.fromEntries(L.map((x) => [x[0].id, x[1]]));
/** [tanda, untuk menemukan, sensitivitas, spesifisitas, LR+, LR−, halaman Mechanisms of Clinical Signs] */
export type Akurat = [tanda: string, untuk: string, sens: string, spes: string, lrp: string, lrn: string, hlm: number];
export const AKURASI = A as unknown as Record<string, Akurat[]>;
/** LR+ paling sedikit menentukan artinya: ≥ 10 sangat mendukung, 5–10 cukup, 2–5 sedikit, di bawahnya hampir tidak mengubah dugaan. */
export function kuat(lrp: string): "kuat" | "cukup" | "lemah" | "" { const n = parseFloat(lrp.replace(/[>\s]/g, "").replace(",", ".")); return !isFinite(n) ? "" : n >= 10 ? "kuat" : n >= 5 ? "cukup" : "lemah"; }
