/**
 * MedPro 10.1 — satu konteks pasien untuk seluruh modul.
 * Sumber datanya tetap yang sudah ada: identitas dan catatan di CPPT, kunjungan IGD/poli, lab, dan fakta di alur kasus (src/alur/inti.ts).
 * Berkas ini hanya menentukan pasien mana yang sedang dikerjakan, kunjungan yang mana, dan nilai ukur mana yang dipakai hitungan,
 * lengkap dengan satuan, waktu, sumber, dan status konfirmasinya. Tidak ada salinan data pasien di sini.
 */
import type { HubView } from "../hub-view";
import { berlaku, fakta, koreksi, kunjungan, nilai, pasienK, saya, tambahFakta, terkini, type Fakta, type Kunj } from "../alur/inti";
import { losDays } from "../cppt-plus";
import { patientAge } from "../f-common";
import { store } from "../kit";
import { ks } from "../klinik";
import { cppt, type CpptPatient } from "../med-cppt";
import type { Patient } from "../med-engine";
import { selaraskanPid, sedangPeriksa } from "../shell/state";
import { estW, PT } from "../smart";
import { tutupPanel } from "../ui/ds";
import { parkAndNew, parked, resume } from "../rx/drafts";
import { rxs } from "../rx-pro";
import { gabungDampak, hapusDampak } from "./dampak";
import { hapusLaci, pindahLaci, jagaIsian, tukarLaci } from "./laci";
import { dengar, siar } from "./peristiwa";

export interface Pilihan { id: string; t: number }
export interface Konteks { v: 1; vid: string; /** pasien yang dijeda selagi alat dipakai tanpa pasien */ tunda: string; pilih: Record<string, Record<string, Pilihan>>; yakin: Record<string, { t: number; oleh: string }>; tanda: Record<string, { preg?: boolean; lact?: boolean }>; akhir: string[] }
export const konteks = (h: HubView): Konteks => store<Konteks>(h, "konteks101", () => ({ v: 1, vid: "", tunda: "", pilih: {}, yakin: {}, tanda: {}, akhir: [] }));
/** Pasien yang sedang dikerjakan. Satu-satunya penunjuk adalah pasien aktif yang sudah dipakai kalkulator sejak 4.1. */
export const pidAktif = (h: HubView): string => { const p = PT(h); return p.setAt && p.pid && pasienK(h, p.pid) ? p.pid : ""; };
export const pasienKini = (h: HubView): CpptPatient | undefined => { const id = pidAktif(h); return id ? pasienK(h, id) : undefined; };

/* ------------------------------------------------------------------ fakta dengan ingatan singkat */
const FK = new Map<string, { rev: number; t: number; F: Fakta[] }>();
/** Fakta satu pasien. Disusun ulang hanya bila ada yang disimpan sejak terakhir dibaca. */
export function faktaP(h: HubView, pid: string): Fakta[] { const rev = h.plugin.rev; if (rev === undefined) return fakta(h, pid); const c = FK.get(pid); if (c && c.rev === rev && Date.now() - c.t < 3e4) return c.F; const F = fakta(h, pid); FK.set(pid, { rev, t: Date.now(), F }); if (FK.size > 12) FK.delete(FK.keys().next().value as string); return F; }
export const lupakanFakta = () => FK.clear();

/* ------------------------------------------------------------------ kunjungan */
export function kunjunganKini(h: HubView, pid: string): Kunj | undefined {
	const L = kunjungan(h, pid), p = pasienK(h, pid); if (!p) return undefined; const v = L.filter((x) => x.id.startsWith("v:")), V = new Map(ks(h).visits.map((x) => ["v:" + x.id, x]));
	const pilih = L.find((x) => x.id === konteks(h).vid); if (pilih && !pilih.z) return pilih;
	return v.find((x) => { const q = V.get(x.id); return q && !q.dispo && (q.unit === "igd" || (q.status !== "selesai" && Date.now() - q.t < 864e5)); }) ?? (p.room && !p.done ? L.find((x) => x.id === "r:" + pid) : undefined) ?? v[0] ?? L[0];
}
/** Keluhan utama yang ditulis petugas pada kunjungan yang sedang berjalan. */
export const keluhanKunj = (h: HubView, pid: string): string => { const id = kunjunganKini(h, pid)?.id; return id?.startsWith("v:") ? ks(h).visits.find((x) => "v:" + x.id === id)?.cc?.trim() ?? "" : ""; };
/** Kalimat singkat status perawatan: "IGD, menit ke-40", "Melati 2, bed 5, hari ke-3", atau "Pulang". */
export function statusRawat(h: HubView, p: CpptPatient): { t: string; tone: "red" | "blue" | "green" | "slate" } {
	const k = kunjunganKini(h, p.id), v = k?.id.startsWith("v:") ? ks(h).visits.find((x) => "v:" + x.id === k.id) : undefined, lama = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 60 ? `${m} menit` : m < 2880 ? `${Math.floor(m / 60)} jam` : `${Math.floor(m / 1440)} hari`; };
	if (v && !v.dispo && v.unit === "igd") return { t: `IGD ${lama(v.t)}${v.tri ? `, triase ${v.tri}` : ""}`, tone: "red" };
	if (v && !v.dispo && v.status !== "selesai" && Date.now() - v.t < 864e5) return { t: v.status === "tunggu" ? "Poli, menunggu" : "Poli, diperiksa", tone: "green" };
	if (!p.done && p.room) return { t: `${p.room}${p.bed ? `, bed ${p.bed}` : ""}, hari ke-${losDays(p)}`, tone: "blue" };
	return { t: p.done ? "Pulang" : "Terdaftar", tone: "slate" };
}
export const umurP = (p: CpptPatient): string => { const a = patientAge(p); return a ? (a.y >= 2 ? `${a.y} tahun` : a.m >= 1 ? `${a.m} bulan` : "kurang dari 1 bulan") : p.age || "umur belum diisi"; };
export const bulanP = (p: CpptPatient): number | null => patientAge(p)?.m ?? null;
export const kelaminP = (p: CpptPatient): string => (p.sex === "L" ? "Laki-laki" : p.sex === "P" ? "Perempuan" : "");

/* ------------------------------------------------------------------ nilai yang dipakai */
export const NAMA_K: Record<string, [string, string]> = { bb: ["Berat badan", "kg"], tb: ["Tinggi badan", "cm"], td: ["Tekanan darah", "mmHg"], n: ["Nadi", "x/mnt"], rr: ["Napas", "x/mnt"], s: ["Suhu", "°C"], spo2: ["SpO₂", "%"], gcs: ["GCS", ""], nyeri: ["Nyeri", "/10"], gds: ["Gula darah sewaktu", "mg/dL"], "lab:cr": ["Kreatinin", "mg/dL"], "lab:hb": ["Hemoglobin", "g/dL"], "lab:na": ["Natrium", "mEq/L"], "lab:k": ["Kalium", "mEq/L"], "lab:lak": ["Laktat", "mmol/L"], "lab:alb": ["Albumin", "g/dL"], "lab:gds": ["Gula darah", "mg/dL"] };
export const PENDEK_K: Record<string, string> = { bb: "BB", tb: "TB", td: "TD", n: "Nadi", rr: "RR", s: "Suhu", spo2: "SpO₂", gcs: "GCS", nyeri: "Nyeri", gds: "GDS", "lab:cr": "Kreatinin", "lab:hb": "Hb", "lab:na": "Na", "lab:k": "K", "lab:lak": "Laktat", "lab:alb": "Albumin", "lab:gds": "GDS" };
/** Ukuran tubuh berubah pelan; tanda vital dan lab cepat. Batas ini hanya memunculkan penanda, bukan melarang pemakaian. */
const LAMA_JAM: Record<string, number> = { bb: 24 * 30, tb: 24 * 180 };
export interface NilaiP { k: string; f: Fakta; L: Fakta[]; /** dipilih sendiri oleh pengguna, bukan yang terbaru */ dipilih: boolean; /** ada pengukuran yang lebih baru daripada yang dipakai */ baru?: Fakta; lama: string; yakin?: { t: number; oleh: string } }
/** Nilai yang dipakai hitungan untuk satu pasien. Yang terbaru, kecuali pengguna memilih pengukuran lain. */
export function nilaiP(h: HubView, pid: string, k: string): NilaiP | null {
	const K = konteks(h), F = faktaP(h, pid), L = berlaku(F).filter((f) => f.k === k).sort((a, b) => b.at - a.at || b.ada - a.ada); if (!L.length) return null;
	const s = K.pilih[pid]?.[k], q = s ? terkini(F, s.id) : undefined, f = q && L.includes(q) ? q : L[0]; return { k, f, L, dipilih: f !== L[0], baru: f !== L[0] ? L[0] : undefined, lama: usang(h, pid, f), yakin: K.yakin[f.id] };
}
/** Alasan sebuah nilai perlu dilihat lagi sebelum dipakai; kosong bila tidak ada. */
export function usang(h: HubView, pid: string, f: Fakta): string { if (f.k === "alergi") return ""; const v = kunjunganKini(h, pid), j = (Date.now() - f.at) / 36e5, b = LAMA_JAM[f.k] ?? 24; if (v && f.at < v.t - 12 * 36e5) return "Dari kunjungan sebelumnya"; return j > b ? `Diukur ${lamaTeks(f.at)}` : ""; }
export const lamaTeks = (t: number): string => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "baru saja" : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.floor(m / 60)} jam lalu` : `${Math.floor(m / 1440)} hari lalu`; };
export const sumberTeks = (f: Fakta): string => `${f.src.t}${f.oleh ? `, ${f.oleh}` : ""}`;
export { nilai as teksNilai };

/** Pakai satu pengukuran tertentu untuk pasien ini. Kosongkan `id` untuk kembali ke yang terbaru. */
export function pilihNilai(h: HubView, pid: string, k: string, id: string) { const P = (konteks(h).pilih[pid] ??= {}); if (id) P[k] = { id, t: Date.now() }; else delete P[k]; h.plugin.requestSave(); terapkan(h, pid); siar("observation:recorded", { pid, vid: kunjunganKini(h, pid)?.id ?? "", k, id }); }
/** Pengguna menyatakan sudah memeriksa nilai ini. Hanya dicatat bila diminta, tidak pernah otomatis. */
export function yakinkan(h: HubView, id: string, on = true) { const Y = konteks(h).yakin; if (on) Y[id] = { t: Date.now(), oleh: saya(h) }; else delete Y[id]; h.plugin.requestSave(); }
export function catatNilai(h: HubView, pid: string, k: string, v: string, o: { at?: number; vid?: string; n?: string; u?: string } = {}): Fakta { const d = NAMA_K[k], f = tambahFakta(h, { pid, k, v, vid: o.vid ?? kunjunganKini(h, pid)?.id, at: o.at, n: o.n ?? d?.[0], u: o.u ?? d?.[1], src: { j: "manual", t: "Dicatat di ruang pasien" } }); lupakanFakta(); const P = konteks(h).pilih[pid]; if (P) delete P[k]; terapkan(h, pid); siar("observation:recorded", { pid, vid: f.vid, k, id: f.id }); return f; }
/** Koreksi selalu membuat catatan baru; nilai lama dan sumbernya tidak berubah. */
export function koreksiNilai(h: HubView, f: Fakta, v: string, alasan: string): Fakta | string { const r = koreksi(h, f.id, v, alasan); if (typeof r === "string") return r; lupakanFakta(); terapkan(h, f.pid); siar("observation:corrected", { pid: f.pid, vid: f.vid, k: f.k, id: r.id, lama: f.id }); return r; }

/* ------------------------------------------------------------------ pasien aktif */
/** Data hitung untuk satu pasien. Yang tidak ada di catatannya dikosongkan atau ditandai anggapan, supaya angka pasien sebelumnya tidak terbawa. */
export function ptDari(h: HubView, c: CpptPatient): Partial<Patient> & { usiaKosong?: boolean } {
	const m = bulanP(c), anak = m !== null && m < 216, bb = nilaiP(h, c.id, "bb")?.f.a, tb = nilaiP(h, c.id, "tb")?.f.a, cr = nilaiP(h, c.id, "lab:cr")?.f.a, t = konteks(h).tanda[c.id] ?? {}, ada = bb !== undefined && bb > 0;
	return { name: c.name, pid: c.id, sex: c.sex === "P" ? "P" : "L", type: anak ? "anak" : "dewasa", ageY: m === null ? 30 : Math.floor(m / 12), ageM: anak ? m! % 12 : 0, usiaKosong: m === null ? true : undefined, w: ada ? bb! : anak ? Math.round(estW(m!) * 10) / 10 : 60, wAuto: !ada, h: tb ?? 0, scr: cr ?? 0, preg: !!t.preg, lact: !!t.lact };
}
/** Perbarui data hitung bila pasien ini yang sedang aktif. */
export function terapkan(h: HubView, pid: string) { const p = PT(h), c = pasienK(h, pid); if (!c || p.pid !== pid || !p.setAt) return; const b = ptDari(h, c), beda = (["w", "h", "scr", "ageY", "ageM", "sex", "type", "name"] as const).some((k) => p[k] !== b[k]); Object.assign(p, b); if (beda) { p.setAt = Date.now(); h.syncTop(); } h.plugin.requestSave(); }
/** Tampilan yang terakhir mengganti pasien. Tampilan MedPro lain yang terbuka berdampingan digambar ulang saat itu juga, supaya isiannya tidak masuk ke pasien yang baru. */
let PELAKU: HubView | null = null;
/**
 * Pindah ke pasien lain, dari halaman mana pun. Panel yang terbuka ditutup dan penunjuk pasien di setiap modul ikut pindah,
 * jadi tidak ada formulir, panel, atau hitungan yang masih memegang pasien sebelumnya. Draf tetap tersimpan pada pasiennya masing-masing.
 */
export function pakaiPasien(h: HubView, pid: string, o: { vid?: string; diam?: boolean; /** resep yang sedang ditulis tanpa pasien memang untuk pasien ini */ bawaResep?: boolean; /** false bila pasien berganti karena halaman yang dibuka, bukan dipilih pengguna: isian tanpa pasien tidak ikut */ bawa?: boolean } = {}): boolean {
	PELAKU = h; const c = pasienK(h, pid), K = konteks(h), dari = pidAktif(h), p = PT(h); if (!c) return false; const sama = dari === pid; if (sama && (!o.vid || o.vid === K.vid)) { terapkan(h, pid); return false; }
	if (!sama) { tutupPanel(); tukarLaci(h, dari, pid, o.bawa !== false); pindahResep(h, dari, pid, !!o.bawaResep); } delete p.setAt; Object.assign(p, ptDari(h, c), { setAt: Date.now() }); K.tunda = ""; K.vid = o.vid ?? ""; K.vid = kunjunganKini(h, pid)?.id ?? ""; K.akhir = [pid, ...K.akhir.filter((x) => x !== pid && pasienK(h, x))].slice(0, 8); if (!sama) selaraskanPid(h, pid); h.plugin.requestSave();
	if (sama) siar("encounter:changed", { pid, vid: K.vid }); else { siar("patient:changed", { pid, vid: K.vid, dari }); if (!o.diam) h.kabarPasien(pid, dari); } return !sama;
}
/**
 * Halaman yang sedang memperlihatkan satu pasien (IGD, poli, ronde, CPPT) menjadikannya pasien aktif, sehingga bilah atas, resep, dan alat
 * selalu mengikuti pasien yang terlihat di layar.
 */
export function ikutPasien(h: HubView, pid: string, vid = "") { if (sedangPeriksa.v || !pid || (pidAktif(h) === pid && (!vid || konteks(h).vid === vid))) return; if (pakaiPasien(h, pid, { vid: vid || undefined, bawa: false })) h.syncTop(); }
/** Draf resep tetap milik pasiennya: yang sedang ditulis diparkir, lalu draf pasien tujuan dibuka bila ada. */
function pindahResep(h: HubView, dari: string, ke: string, bawa = false) {
	const s = rxs(h), d = s.draft; if (bawa && !dari && !d.pid) return; if (d.pid === ke && ke) return; parkAndNew(h);
	const q = parked(h).find((x) => (ke ? x.d.pid === ke : !x.d.pid) && Date.now() - x.at < 7 * 864e5); if (q) resume(h, q.id);
}
/** Keluar dari konteks pasien: alat kembali kosong. `jeda` menyimpan pasiennya supaya bisa dilanjutkan. */
export function lepasPasien(h: HubView, jeda = false) { PELAKU = h; const p = PT(h), dari = pidAktif(h), K = konteks(h); if (!p.setAt) return; delete p.name; delete p.pid; delete p.setAt; Object.assign(p, { type: "dewasa", ageY: 30, ageM: 0, w: 60, wAuto: true, h: 0, scr: 0, preg: false, lact: false }); K.tunda = jeda ? dari : ""; K.vid = ""; tutupPanel(); if (dari) { tukarLaci(h, dari, ""); pindahResep(h, dari, ""); } selaraskanPid(h, ""); h.plugin.requestSave(); if (dari) siar("patient:changed", { pid: "", vid: "", dari }); }
/** Lanjutkan pasien yang dijeda. */
export function lanjutPasien(h: HubView): boolean { const t = konteks(h).tunda; return !!t && pakaiPasien(h, t, { diam: true, bawa: false }); }
/** Hamil dan menyusui melekat pada pasiennya, tidak ikut ke pasien berikutnya. */
export function tandaiHamil(h: HubView, o: { preg?: boolean; lact?: boolean }) { const id = pidAktif(h); if (id) { konteks(h).tanda[id] = { preg: !!o.preg, lact: !!o.lact }; h.plugin.requestSave(); } }
/** Pasien yang terakhir dikerjakan, lalu yang masih dirawat. */
export function daftarCepat(h: HubView, n = 8): CpptPatient[] { const K = konteks(h).akhir, L = cppt(h).patients, a = K.map((id) => L.find((p) => p.id === id)).filter((p): p is CpptPatient => !!p); return [...a, ...L.filter((p) => !p.done && !K.includes(p.id)).sort((x, y) => (x.room || "~").localeCompare(y.room || "~") || x.name.localeCompare(y.name))].slice(0, n); }

/* ------------------------------------------------------------------ hapus dan gabung */
export function hapusKonteks(h: HubView, pid: string) { const K = konteks(h); delete K.pilih[pid]; delete K.tanda[pid]; K.akhir = K.akhir.filter((x) => x !== pid); if (K.tunda === pid) K.tunda = ""; if (PT(h).pid === pid) lepasPasien(h); /* sesudah dilepas, karena melepas menyimpan isiannya ke laci */ hapusLaci(h, pid); hapusDampak(h, pid); lupakanFakta(); }
export function gabungKonteks(h: HubView, dari: string, ke: string) { const K = konteks(h); if (K.pilih[dari]) { K.pilih[ke] = { ...K.pilih[dari], ...K.pilih[ke] }; delete K.pilih[dari]; } if (K.tanda[dari]) { K.tanda[ke] ??= K.tanda[dari]; delete K.tanda[dari]; } K.akhir = [...new Set(K.akhir.map((x) => (x === dari ? ke : x)))]; pindahLaci(h, dari, ke); gabungDampak(h, dari, ke); if (PT(h).pid === dari) { PT(h).pid = undefined; pakaiPasien(h, ke, { diam: true }); } lupakanFakta(); }
/** Dua catatan alat untuk orang yang sama: daftar digabung, isian tunggal memakai yang sudah ada pada pasien yang dipertahankan. */
const satukan = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => { for (const k in b) a[k] = Array.isArray(a[k]) && Array.isArray(b[k]) ? [...(a[k] as unknown[]), ...(b[k] as unknown[])] : a[k] ?? b[k]; return a; };
/**
 * Dua data ganda digabung: resep, kunjungan, tugas, foto, timer, dan catatan alat klinis ikut pindah ke pasien yang dipertahankan.
 * Sebelum 10.1 hanya CPPT, lab, alat periksa, dan alur kasus yang ikut; sisanya tertinggal tanpa pasien.
 */
export function gabungRekam(h: HubView, dari: string, ke: string) {
	const x = ((h.plugin.data.med as unknown as { x?: Record<string, unknown> }).x ??= {}), T = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {}), pid = (L: unknown, k = "pid") => { if (Array.isArray(L)) for (const r of L as Record<string, unknown>[]) if (r && r[k] === dari) r[k] = ke; };
	const s = rxs(h); pid(s.hist); if (s.draft.pid === dari) s.draft.pid = ke; for (const q of parked(h)) if (q.d.pid === dari) q.d.pid = ke; pid(ks(h).visits); pid((h.plugin.data.med as unknown as { jaga?: { tasks?: unknown } }).jaga?.tasks); pid(T(x.foto).items); pid(T(x.ctTimer).L, "patientId"); for (const k of ["ctEkg", "ctLuka", "ctNeuro", "ctLapor"]) pid(T(x[k]).L); pid(T(x.ctUmum).riw); pid(T(x.asesmen).hist); pid(T(T(x.rehab9).k).pasien); pid(T(x.kronis).pts); pid(T(x.obs).partos);
	for (const [k, f] of [["ctBalans", "p"], ["ctHemo", "p"], ["ctPed", "p"], ["ctTf", "p"], ["ctNeuro", "p"], ["ctLuka", "p"], ["ctLapor", "p"], ["organfx", "by"]] as const) { const m = T(T(x[k])[f]); if (m[dari]) { m[ke] = m[ke] ? satukan(T(m[ke]), T(m[dari])) : m[dari]; delete m[dari]; } } for (const k of ["nyeri", "trauma"]) { const g = T(T(x.f9_klinis)[k]), m = T(g[k === "nyeri" ? "L" : "M"]); if (m[dari]) { m[ke] = Array.isArray(m[dari]) && Array.isArray(m[ke]) ? [...(m[ke] as unknown[]), ...(m[dari] as unknown[])] : m[ke] ?? m[dari]; delete m[dari]; } }
}
/** Nilai baru dari modul lain (CPPT disimpan, lab masuk) langsung dipakai data hitung bila pasiennya sama. */
export const jagaKonteks = (h: HubView): (() => void) => { const L = [dengar("observation:recorded", (v) => { lupakanFakta(); terapkan(h, v.pid); }), dengar("laboratory:updated", (v) => { lupakanFakta(); terapkan(h, v.pid); }), jagaIsian(h, () => pidAktif(h)), dengar("patient:changed", (v) => { if (!PELAKU || PELAKU === h || Object.getPrototypeOf(PELAKU) === h || !h.contentEl?.isConnected || !h.tabs) return; h.tabs.gantiPasien(v.pid); h.syncTop(); h.refreshNav(); if (h.page !== "medanat") h.renderPage(); })]; return () => { for (const f of L) f(); }; };
