/**
 * MedPro 11 — pasien di modul Internsip. Rekam pasien tetap satu, milik ruang kerja klinis; di sini hanya dibaca.
 * Layar bersama menampilkan kode, bukan nama. Nama hanya muncul bila diminta, lalu tersembunyi lagi sendiri.
 */
import type { HubView } from "../hub-view";
import { alur, terbuka, type Susul } from "../alur/inti";
import { bs, ruangBed } from "../bed";
import { activeIgd, isToday, ks, type Ews, type Visit } from "../klinik";
import { cppt, type CpptNote, type CpptPatient } from "../med-cppt";
import { jaga, type JagaTask } from "../med-jaga";
import { losDays } from "../cppt-plus";
import { kelaminP, umurP } from "../padu/pasien";
import { ewsP, setVital, type SetV } from "../padu/vital";
import { btn } from "../ui/kit8";
const AB = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Kode tetap per pasien, dihitung dari id lokalnya; sama di semua perangkat yang disinkronkan dan tidak bisa dibalik menjadi nama. */
export const kodeP = (pid: string): string => { let n = 2166136261; for (let i = 0; i < pid.length; i++) { n ^= pid.charCodeAt(i); n = Math.imul(n, 16777619) >>> 0; } n = (n ^ (n >>> 15)) >>> 0; return "P-" + AB[n % 32] + AB[(n >>> 5) % 32] + AB[(n >>> 10) % 32] + AB[(n >>> 15) % 32]; };
const L0 = { t: 0 };
export const namaTampil = () => !!L0.t && Date.now() - L0.t < 3e5;
export const tutupNama = () => { L0.t = 0; };
export const sebutP = (p: { id: string; name: string }) => (namaTampil() ? p.name : kodeP(p.id));
/** Nama ditampilkan paling lama lima menit, supaya layar yang ditinggal tidak memperlihatkan daftar pasien. */
export const saklarNama = (w: HTMLElement, ulang: () => void) => btn(w, namaTampil() ? "Sembunyikan nama" : "Tampilkan nama", namaTampil() ? "eye-off" : "eye", () => { L0.t = namaTampil() ? 0 : Date.now(); ulang(); }, "", { sm: true, title: "Nama tersembunyi lagi setelah lima menit" });
export const subP = (p: CpptPatient) => [umurP(p), kelaminP(p).toLowerCase()].filter(Boolean).join(", ");
export const tempatP = (p: CpptPatient) => (p.room ? `${p.room}${p.bed ? `, bed ${p.bed}` : ""}` : "Tanpa ruang");
export const pasienP = (h: HubView, pid?: string) => (pid ? cppt(h).patients.find((p) => p.id === pid) : undefined);
export const dirawat = (h: HubView): CpptPatient[] => { const igd = new Set(activeIgd(h).map((v) => v.pid)); return cppt(h).patients.filter((p) => !p.done && p.room && !igd.has(p.id)); };
/** Pilihan pasien pada formulir memakai nama dan tempat, karena salah pilih pasien lebih berbahaya daripada nama yang terlihat di laci sendiri. */
export const pilihanP = (h: HubView): [string, string][] => { const igd = new Set(activeIgd(h).map((v) => v.pid)); return cppt(h).patients.filter((p) => !p.done).sort((a, b) => Number(igd.has(b.id)) - Number(igd.has(a.id)) || (a.room || "~").localeCompare(b.room || "~", "id")).map((p) => [p.id, `${p.name}, ${igd.has(p.id) ? "IGD" : tempatP(p).toLowerCase()}`]); };
export interface StatP { p: CpptPatient; hari: number; tugas: JagaTask[]; baru: Susul[]; tunggu: Susul[]; catatan?: CpptNote; visite: boolean; pulang: string; iso: string; ews: Ews | null; set?: SetV; lalu?: SetV; dx: string }
export function statP(h: HubView, p: CpptPatient): StatP { const N = cppt(h).notes.filter((n) => n.pid === p.id).sort((a, b) => b.t - a.t), S = alur(h).susul.filter((s) => s.pid === p.id && terbuka(s)), [a, b] = setVital(h, p.id, 2), B = bs(h); return { p, hari: losDays(p), tugas: jaga(h.plugin).tasks.filter((t) => t.pid === p.id && !t.done && !t.arc && t.st !== "batal"), baru: S.filter((s) => s.st === "hasil"), tunggu: S.filter((s) => ["diminta", "dikirim", "parsial"].includes(s.st)), catatan: N[0], visite: !!N[0] && isToday(N[0].t), pulang: B.plan[p.id] ?? "", iso: B.iso[p.id] ?? "", ews: ewsP(h, p.id, a), set: a, lalu: b, dx: N.find((n) => n.dx.length)?.dx[0]?.name ?? ks(h).visits.filter((v) => v.pid === p.id).sort((x, y) => y.t - x.t).find((v) => v.dx.length)?.dx[0]?.name ?? "" }; }
export const igdAktif = (h: HubView): Visit[] => activeIgd(h).sort((a, b) => (a.tri ?? 9) - (b.tri ?? 9) || a.t - b.t);
export const ruangan = ruangBed;
