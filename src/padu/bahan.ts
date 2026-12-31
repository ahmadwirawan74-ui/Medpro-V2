/**
 * MedPro 10.1 — satu rangkaian pemeriksaan untuk banyak dokumen. Bahan dikumpulkan dari yang sudah tercatat: asisten klinis (anamnesis, temuan),
 * pemeriksaan fisik per bagian, tanda vital dan lab dari alur kasus, hasil yang ditunggu, dan diagnosis. Setiap butir membawa statusnya sendiri.
 */
import type { HubView } from "../hub-view";
import { alur, terbuka, VITAL } from "../alur/inti";
import { KELUHAN, UMUM } from "../f9/data/anamnesis";
import { ringkasAnam } from "../f9/anam";
import { kasus, labelTemu, temuan, type Kasus } from "../f9/kasus";
import { ks, type Visit } from "../klinik";
import { cppt, noAllergy } from "../med-cppt";
import { DISEASES } from "../med-dis";
import { fisikTeks, semuaSistem } from "./fisik";
import type { Dx } from "./pilihdx";
import { patientAge } from "../f-common";
import { setVital } from "./vital";
import { faktaP, konteks, kunjunganKini, nilaiP, pidAktif, teksNilai, usang } from "./pasien";
export type StB = "ada" | "disangkal" | "normal" | "tanya" | "periksa" | "tersedia" | "nilai";
export const NAMA_SB: Record<StB, string> = { ada: "Ada", disangkal: "Disangkal", normal: "Diperiksa, normal", tanya: "Belum ditanyakan", periksa: "Belum diperiksa", tersedia: "Belum tersedia", nilai: "Tidak dapat dinilai" };
export const TONE_SB: Record<StB, "green" | "blue" | "amber" | "slate"> = { ada: "blue", disangkal: "green", normal: "green", tanya: "amber", periksa: "amber", tersedia: "slate", nilai: "slate" };
export type GrupB = "Anamnesis" | "Tanda vital" | "Pemeriksaan fisik" | "Penunjang" | "Penilaian";
export interface ButirB { id: string; g: GrupB; n: string; st: StB; v?: string; t?: number; src: string; /** acuan angka di alur kasus */ f?: string; wajib?: boolean }
/** Kasus kerja milik pasien ini. Laci per pasien memastikan isinya tidak tertukar; `null` bila pasiennya bukan yang aktif. */
export const kasusP = (h: HubView, pid: string): Kasus | null => (pidAktif(h) === pid ? kasus(h) : null);
/** Kunjungan IGD atau poli yang sedang berjalan. Keluhan, S, O, tindakan, dan diagnosisnya ikut menjadi bahan dokumen. */
export const kunjunganV = (h: HubView, pid: string): Visit | undefined => { const k = kunjunganKini(h, pid); return k?.id.startsWith("v:") ? ks(h).visits.find((x) => "v:" + x.id === k.id) : undefined; };
/**
 * Umur, jenis kelamin, kehamilan, dan tanda vital kasus kerja mengikuti rekam pasien, jadi tidak perlu diketik dua kali.
 * Yang sudah diubah sendiri di kasus ini tidak ditimpa sampai ada pemeriksaan yang lebih baru.
 */
export function selaraskanKasus(h: HubView, k: Kasus) { const pid = pidAktif(h), p = pid ? cppt(h).patients.find((x) => x.id === pid) : undefined; if (!p) return; const K = k as Kasus & { slr?: number }, a = patientAge(p); k.pid = pid; if (a) { k.usia = a.y < 1 ? "bayi" : a.y < 18 ? "anak" : a.y >= 60 ? "lansia" : "dewasa"; k.ttv.usia = a.y; } if (p.sex === "L" || p.sex === "P") k.jk = p.sex; if (konteks(h).tanda[pid]?.preg) k.hamil = true; const s = setVital(h, pid)[0]; if (s && s.t > (K.slr ?? 0)) { K.slr = s.t; for (const q of ["td", "n", "rr", "s", "spo2", "gcs"] as const) { const v = s.k[q]; if (v !== undefined && v !== "") (k.ttv as Record<string, unknown>)[q] = v; } } }
export const adaAsesmen = (k: Kasus | null): boolean => !!k && !!(k.cc || k.kel || Object.keys(k.temu).length || Object.keys(k.fis ?? {}).length || k.kerja || k.pf || k.rpd || k.faktor);
const RIW: [string, string][] = [["obat", "Obat yang sudah diminum"], ["obatrutin", "Obat rutin"], ["rpd", "Riwayat penyakit"], ["keluarga", "Riwayat keluarga"]];
export function bahan(h: HubView, pid: string): ButirB[] {
	const p = cppt(h).patients.find((x) => x.id === pid), k = kasusP(h, pid), out: ButirB[] = []; if (!p) return out; const K = k && KELUHAN.find((x) => x.id === k.kel), J = K ? k!.j[K.id] ?? {} : {}, add = (b: ButirB) => out.push(b), v0 = kunjunganKini(h, pid);
	const V = kunjunganV(h, pid); add(k?.cc || V?.cc ? { id: "cc", g: "Anamnesis", n: "Keluhan utama", st: "ada", v: k?.cc || V?.cc, src: k?.cc ? "Asisten klinis" : V?.unit === "igd" ? "Kunjungan IGD" : "Kunjungan poli", wajib: true } : { id: "cc", g: "Anamnesis", n: "Keluhan utama", st: "tanya", src: "", wajib: true });
	if (K) for (const q of K.L) { const a = J[q.id], n = q.q.replace(/\?.*$/, "").trim(); if (a) add({ id: "q:" + q.id, g: "Anamnesis", n, st: q.tp === "y" ? (a === "Ya" ? "ada" : a === "Tidak" ? "disangkal" : "nilai") : /^(tidak tahu|belum tahu)$/i.test(a) ? "nilai" : "ada", v: q.tp === "y" ? undefined : a, src: "Asisten anamnesis" }); else if (q.wajib && !q.jika) add({ id: "q:" + q.id, g: "Anamnesis", n, st: "tanya", src: "", wajib: true }); }
	if (k) for (const [s, st] of [["ada", "ada"], ["tidak", "disangkal"], ["tahu", "nilai"], ["belum", "periksa"]] as const) for (const id of temuan(k, s)) if (!K?.L.some((q) => q.sym === id && J[q.id])) add({ id: "t:" + id, g: "Anamnesis", n: labelTemu(k, id), st, src: "Papan temuan" });
	const al = p.allergy?.trim() ?? ""; add({ id: "alergi", g: "Anamnesis", n: "Riwayat alergi", st: !al ? "tanya" : noAllergy(al) ? "disangkal" : "ada", v: al && !noAllergy(al) ? al : undefined, src: al ? "Identitas pasien" : "", f: al ? `id:${pid}:alergi` : undefined, wajib: true });
	for (const [id, n] of RIW) { const a = J[id] ?? (id === "rpd" ? k?.rpd : ""), q = UMUM.find((x) => x.id === id); add({ id, g: "Anamnesis", n, st: !a ? "tanya" : /^tidak ada$/i.test(a) ? "disangkal" : "ada", v: a && !/^tidak ada$/i.test(a) ? a : undefined, src: a ? "Asisten anamnesis" : "", wajib: q?.wajib }); }
	for (const [id, n] of VITAL) { if (!["td", "n", "rr", "s", "spo2", "gcs", "bb"].includes(id)) continue; const x = nilaiP(h, pid, id), lama = x ? usang(h, pid, x.f) : ""; add(x && !lama ? { id: "v:" + id, g: "Tanda vital", n, st: "ada", v: teksNilai(x.f), t: x.f.at, src: x.f.src.t, f: x.f.id, wajib: id !== "bb" && id !== "gcs" } : { id: "v:" + id, g: "Tanda vital", n, st: "periksa", v: x ? `terakhir ${teksNilai(x.f)}, ${lama.toLowerCase()}` : undefined, t: x?.f.at, src: x ? x.f.src.t : "", wajib: id !== "bb" && id !== "gcs" }); }
	if (k) for (const r of semuaSistem(k)) add({ id: "f:" + r.s.id, g: "Pemeriksaan fisik", n: r.s.t, st: !r.isi ? "periksa" : r.kelainan.length ? "ada" : r.tdk.length === r.n ? "nilai" : "normal", v: r.kelainan.join("; ") || undefined, t: r.t || undefined, src: r.isi ? "Pemeriksaan fisik" : "", wajib: r.s.id === "ku" }); if (V?.o?.trim()) add({ id: "vo", g: "Pemeriksaan fisik", n: V.unit === "igd" ? "Catatan IGD" : "Catatan poli", st: "ada", v: V.o.trim(), t: V.t, src: V.unit === "igd" ? "Kunjungan IGD" : "Kunjungan poli" }); if (V?.procs?.length) add({ id: "tdk", g: "Penunjang", n: "Tindakan", st: "ada", v: V.procs.map((q) => q.name).join("; "), t: V.procs[V.procs.length - 1].t, src: "Kunjungan IGD" }); if (k?.pf) add({ id: "pf", g: "Pemeriksaan fisik", n: "Catatan pemeriksaan", st: "ada", v: k.pf, src: "Asisten klinis" });
	const L = faktaP(h, pid).filter((f) => f.k.startsWith("lab:")), t0 = L[0]?.at; for (const f of L.filter((x) => x.at === t0).slice(0, 14)) add({ id: "l:" + f.k, g: "Penunjang", n: f.n, st: "ada", v: teksNilai(f), t: f.at, src: f.src.t, f: f.id }); for (const s of alur(h).susul) if (s.pid === pid) { const r = s.hasil[s.hasil.length - 1]; if (terbuka(s) || (r && v0 && r.ada > v0.t)) add({ id: "s:" + s.id, g: "Penunjang", n: s.t, st: r ? "ada" : "tersedia", v: r ? `${r.v}${r.j === "parsial" ? " (sementara)" : ""}` : undefined, t: r?.at ?? s.minta, src: r ? "Hasil susulan" : "Masih ditunggu" }); } if (!L.length && !out.some((b) => b.g === "Penunjang")) add({ id: "lab", g: "Penunjang", n: "Laboratorium", st: "tersedia", src: "" });
	const dx = dxKerja(h, pid); add(dx.length ? { id: "dx", g: "Penilaian", n: "Diagnosis kerja", st: "ada", v: dx.map((d) => d.name + (d.icd ? ` (${d.icd})` : "")).join("; "), src: k?.kerja ? "Papan diagnosis" : "Catatan CPPT", wajib: true } : { id: "dx", g: "Penilaian", n: "Diagnosis kerja", st: "tersedia", src: "", wajib: true }); return out;
}
/** Diagnosis yang dinyatakan dokter: papan diagnosis lebih dulu, lalu catatan atau kunjungan terakhir. Tidak pernah disimpulkan sendiri. */
export function dxKerja(h: HubView, pid: string): Dx[] { const k = kasusP(h, pid); if (k?.dx?.length) { if (!k.kerja || k.dx.some((d) => d.name === k.kerja)) return k.dx; return [cariNama(k.kerja), ...k.dx]; } const n = cppt(h).notes.filter((x) => x.pid === pid && x.dx?.length).sort((a, b) => b.t - a.t)[0]?.dx ?? [], v = kunjunganV(h, pid)?.dx ?? [], L = v.length ? v : n; return k?.kerja && !L.some((d) => d.name === k.kerja) ? [cariNama(k.kerja), ...L] : L; }
const cariNama = (n: string): Dx => { const d = DISEASES.find((x) => x.name === n); return { name: n, icd: d?.icd ?? "", id: d?.id }; };
/** Diagnosis kerja dari ruang pasien. Diagnosis pada catatan CPPT yang sudah tersimpan tidak berubah; kunjungan IGD atau poli yang masih berjalan ikut diperbarui. */
export function setDx(h: HubView, pid: string, L: Dx[]) { const k = kasusP(h, pid) ?? kasus(h), v = kunjunganV(h, pid); k.dx = L.map((d) => ({ name: d.name, icd: d.icd, ...(d.id ? { id: d.id } : {}) })); k.kerja = L[0]?.name ?? ""; if (v && !v.dispo) v.dx = L.map((d) => ({ name: d.name, icd: d.icd, id: d.id ?? "" })); h.plugin.requestSave(); }
/** Kalimat S dari yang benar-benar ditanyakan. */
export function subjektif(h: HubView, pid: string): string { const k = kasusP(h, pid), p = cppt(h).patients.find((x) => x.id === pid), V = kunjunganV(h, pid), vs = V?.s?.trim() || (V?.cc ? `Keluhan utama: ${V.cc}.` : ""); if (!k || !adaAsesmen(k)) return vs; const A = ringkasAnam(k), ada = temuan(k, "ada").map((x) => labelTemu(k, x).toLowerCase()), tdk = temuan(k, "tidak").map((x) => labelTemu(k, x).toLowerCase()), al = p?.allergy?.trim() ?? ""; return [k.cc ? `Keluhan utama: ${k.cc}.` : "", V?.s?.trim(), [k.onset && `Onset ${k.onset.toLowerCase()}`, k.durasi && `durasi ${k.durasi}`].filter(Boolean).join(", "), ...(A.length ? A : [ada.length && `Ditemukan: ${ada.join(", ")}.`, tdk.length && `Disangkal: ${tdk.join(", ")}.`]), k.faktor && `Faktor risiko: ${k.faktor}.`, !A.length && k.rpd && `Riwayat penyakit: ${k.rpd}.`, (k.cc || A.length) && !A.some((x) => /^Alergi/.test(x)) && (!al ? "Riwayat alergi belum ditanyakan." : noAllergy(al) ? "Alergi disangkal." : `Alergi: ${al}.`)].filter(Boolean).join("\n"); }
export const objektif = (h: HubView, pid: string): string => { const k = kasusP(h, pid), V = kunjunganV(h, pid); return [k ? fisikTeks(k) : "", k?.pf, V?.o?.trim()].filter(Boolean).join("\n"); };
/** Berapa butir wajib yang belum berstatus, untuk checklist kelengkapan. */
export const kurangB = (L: ButirB[]): ButirB[] => L.filter((b) => b.wajib && (b.st === "tanya" || b.st === "periksa" || (b.id === "dx" && b.st === "tersedia")));
