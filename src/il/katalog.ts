/**
 * Alat Medis — katalog tunggal. Satu alat satu id; teks alat lama diambil dari atlas MedPro 9 supaya tidak ada dua keterangan untuk benda yang sama.
 * Berkas ini tidak memuat pustaka 3D, jadi aman dipakai pencarian, halaman penyakit, dan dasbor.
 */
import { ALAT } from "../f9/data/alat";
import { BARU, CIRI, LAMA } from "./data/teks";
import SIAP from "./data/siap.json";

export type KelA = "pf" | "igd" | "minor" | "umum" | "obgin" | "orto" | "diag";
export const KEL: Record<KelA, [string, string, string]> = { pf: ["Pemeriksaan fisik", "stetoskop", "#0d9488"], igd: ["IGD dan resusitasi", "igd", "#e5484d"], minor: ["Bedah minor", "gunting", "#ea7317"], umum: ["Tindakan umum", "infus", "#2563eb"], obgin: ["Obstetri dan ginekologi", "bumil", "#db2777"], orto: ["Ortopedi dan rehabilitasi", "tulang", "#2f9e5b"], diag: ["Diagnostik dan perangkat", "simulator", "#7c3aed"] };
export interface AlatM {
	id: string; n: string; en: string; a: string[]; kel: KelA; /** fungsi, ciri, cara pakai, kesalahan umum */ f: string; c: string; u: string; k: string; /** alat yang sering tertukar dan cara membedakannya */ b?: [string, string];
	pf: string[]; proc: string[]; dz: string[]; anat?: string; hal?: string; ruj: string[]; /** ciri yang ada pada model 3D */ bag: string[]; /** komponen yang bisa dilepas */ unit: string[]; gerak: boolean; dalam: boolean; /** punya model 3D */ tiga: boolean; /** punya gambar vektor lama */ dua: boolean; /** kumpulan alat, bukan satu benda */ set?: string[];
}
interface Siap { b: string[]; r: string[]; ge: string[]; d: boolean }
const S = SIAP as Record<string, Siap>, pisah = (s: string | undefined, p = ",") => (s ? s.split(p).map((x) => x.trim()).filter(Boolean) : []);
/** id katalog → id model bila berbeda. */
export const MODEL_ID: Record<string, string> = { gipsbalut: "gips" };
const mk = (id: string, x: Omit<AlatM, "id" | "bag" | "unit" | "gerak" | "dalam" | "tiga" | "dua">): AlatM => { const m = id === "gips" ? undefined : S[MODEL_ID[id] ?? id], dua = ALAT.some((y) => y.id === id); return { id, ...x, bag: m?.b ?? [], unit: m?.r ?? [], gerak: !!m?.ge.length, dalam: !!m?.d, tiga: !!m, dua }; };
const lama = LAMA.split("\n").map((l) => { const [id, kel, en, k, pf, proc, dz, anat, hal, ruj] = l.split("|"), y = ALAT.find((q) => q.id === id)!; return mk(id, { n: y.n, en, a: y.a, kel: kel as KelA, f: y.f, c: y.c, u: y.u, k, b: y.b, pf: pisah(pf), proc: pisah(proc), dz: pisah(dz), anat: anat || undefined, hal: hal || undefined, ruj: pisah(ruj) }); });
const baru = BARU.split("\n").map((l) => { const [id, kel, n, en, a, f, c, u, k, b, pf, proc, dz, anat, hal, ruj] = l.split("|"), i = b.indexOf(":"); return mk(id, { n, en, a: pisah(a, ";"), kel: kel as KelA, f, c, u, k, b: i > 0 ? [b.slice(0, i), b.slice(i + 1)] : undefined, pf: pisah(pf), proc: pisah(proc), dz: pisah(dz), anat: anat || undefined, hal: hal || undefined, ruj: pisah(ruj), ...(id === "partusset" ? { set: ["kelly", "kocher", "talipusat", "episio", "klemtali", "bengkok", "spuit"] } : {}) }); });
const URUT: KelA[] = ["pf", "igd", "minor", "umum", "obgin", "orto", "diag"];
export const KATALOG: AlatM[] = [...lama, ...baru].sort((a, b) => URUT.indexOf(a.kel) - URUT.indexOf(b.kel) || Number(b.tiga) - Number(a.tiga)); const M = new Map(KATALOG.map((x) => [x.id, x]));
export const alat = (id: string): AlatM | undefined => M.get(id);
export const namaAlat = (id: string) => M.get(id)?.n ?? id;
/** Nama dan fungsi satu ciri pada alat tertentu. */
export const ciri = (id: string, c: string): [string, string] => CIRI[`${id}.${c}`] ?? CIRI[c] ?? [c, ""];
export const TIGA = KATALOG.filter((x) => x.tiga);
const nrm = (s: string) => s.toLowerCase().replace(/[-\s/().,]+/g, " ").trim();
/** Jawaban ketik diterima bila sama dengan nama, nama Inggris, atau sinonim yang sudah dipetakan. */
export const cocokNama = (x: AlatM, s: string): boolean => { const q = nrm(s); return !!q && [x.n, x.en, ...x.a].some((y) => { const z = nrm(y); return z === q || z.replace(/^(klem|gunting|pinset|spekulum|retraktor|pipa|mesin|kanul|sungkup) /, "") === q; }); };
/** Pencarian: nama, alias, fungsi, bagian, dan tindakan. Hasil nama didahulukan. */
export function cariAlat(q: string, L = KATALOG): AlatM[] { const W = nrm(q).split(" ").filter(Boolean); if (!W.length) return L; return L.map((x) => { const A = nrm(`${x.n} ${x.en} ${x.a.join(" ")}`), B = nrm(`${x.f} ${x.c} ${x.u} ${x.bag.map((b) => ciri(x.id, b)[0]).join(" ")} ${KEL[x.kel][0]} ${x.proc.join(" ")}`); let s = 0; for (const w of W) { if (A.split(" ").some((y) => y.startsWith(w))) s += 4; else if (A.includes(w)) s += 2; else if (B.includes(w)) s += 1; else return { x, s: -1 }; } return { x, s: s + (nrm(x.n).startsWith(W[0]) ? 2 : 0) }; }).filter((y) => y.s > 0).sort((a, b) => b.s - a.s).map((y) => y.x); }
export const alatPenyakit = (dz: string) => KATALOG.filter((x) => x.dz.includes(dz)); export const alatPf = (pf: string) => KATALOG.filter((x) => x.pf.includes(pf)); export const alatTindakan = (p: string) => KATALOG.filter((x) => x.proc.includes(p));
/** Pasangan yang mirip: dari keterangan pembeda, dua arah. */
export const PASANG: { a: string; b: string; t: string }[] = (() => { const O: { a: string; b: string; t: string }[] = []; for (const x of KATALOG) if (x.b && M.has(x.b[0]) && !O.some((p) => p.a === x.b![0] && p.b === x.id)) O.push({ a: x.id, b: x.b[0], t: x.b[1] }); return O; })();
export const mirip = (id: string): string[] => [...new Set([...PASANG.filter((p) => p.a === id).map((p) => p.b), ...PASANG.filter((p) => p.b === id).map((p) => p.a)])];

export const RUJ_A: Record<string, { t: string; u: string }> = {
	stet: { t: "Pavlosky dkk. Validasi stetoskop cetak 3D desain terbuka. PLoS One 2018.", u: "https://doi.org/10.1371/journal.pone.0193087" }, das: { t: "Difficult Airway Society. Panduan intubasi sulit tak terduga pada dewasa, 2015.", u: "https://doi.org/10.1093/bja/aev371" }, erc25: { t: "European Resuscitation Council. Bantuan hidup lanjut dewasa, 2025.", u: "https://doi.org/10.1016/j.resuscitation.2025.110769" }, aha25: { t: "American Heart Association. Bantuan hidup lanjut dewasa, 2025.", u: "https://doi.org/10.1161/CIR.0000000000001376" },
	spiro: { t: "ATS dan ERS. Standardisasi spirometri, pembaruan 2019.", u: "https://doi.org/10.1164/rccm.201908-1590ST" }, iwgdf: { t: "IWGDF. Panduan penyakit kaki terkait diabetes, 2023.", u: "https://doi.org/10.1002/dmrr.3657" }, cauti: { t: "HICPAC. Pencegahan infeksi saluran kemih terkait kateter, 2009.", u: "https://doi.org/10.1086/651091" }, ssi: { t: "WHO. Rekomendasi praoperasi pencegahan infeksi daerah operasi, 2016.", u: "https://doi.org/10.1016/S1473-3099(16)30398-X" }, ins: { t: "Infusion Nurses Society. Standar terapi infus, edisi 9, 2024.", u: "https://doi.org/10.1097/NAN.0000000000000532" }, rsi: { t: "Gawande dkk. Faktor risiko alat dan kasa tertinggal. N Engl J Med 2003.", u: "https://doi.org/10.1056/NEJMsa021721" }, sscl: { t: "Haynes dkk. Surgical Safety Checklist. N Engl J Med 2009.", u: "https://doi.org/10.1056/NEJMsa0810119" },
	lus: { t: "Volpicelli dkk. Rekomendasi internasional USG paru, 2012.", u: "https://doi.org/10.1007/s00134-012-2513-4" }, avb: { t: "RCOG. Assisted Vaginal Birth, 2020.", u: "https://doi.org/10.1111/1471-0528.16092" }, ekg: { t: "AHA, ACC, HRS. Standardisasi elektrokardiogram, 2007.", u: "https://doi.org/10.1161/CIRCULATIONAHA.106.180200" }, oksi: { t: "Jubran. Pulse oximetry. Crit Care 2015.", u: "https://doi.org/10.1186/s13054-015-0984-8" }, sarko: { t: "EWGSOP2. Definisi dan diagnosis sarkopenia, 2018.", u: "https://doi.org/10.1093/ageing/afy169" }, neb: { t: "Terapi inhalasi: yang perlu diketahui spesialis paru. Eur Respir J 2011.", u: "https://doi.org/10.1183/09031936.00166410" }, td: { t: "AHA. Pengukuran tekanan darah pada manusia, 2019.", u: "https://doi.org/10.1161/HYP.0000000000000087" }, bts: { t: "British Thoracic Society. Pemakaian oksigen pada dewasa, 2017.", u: "https://doi.org/10.1136/thoraxjnl-2016-209729" }, defib: { t: "Cakulev dkk. Cardioversion: past, present, and future. Circulation 2009.", u: "https://doi.org/10.1161/CIRCULATIONAHA.109.865535" },
};
export const STATUS_TEKS = (x: AlatM): [string, "green" | "amber"] => (x.ruj.length ? ["Bersumber, belum ditinjau ahli", "green"] : ["Draf, keterangan umum", "amber"]);
