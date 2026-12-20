/** MedPro 8 — susunan bawaan & preset beranda. Id preset sama dengan 7.0 agar pilihan pengguna tetap dikenali. */
import type { WorkMode } from "../shell/mode";
import type { Size } from "./engine";
const L = (x: string) => x.split(" ").map((p) => p.split(":") as [string, Size]);
export interface HomePreset { id: string; t: string; icon: string; desc: string; mode: WorkMode; def?: boolean; items: [string, Size][]; hp?: string }
export const HOME_PRESETS: HomePreset[] = [
	{ id: "belajar", t: "Belajar harian", icon: "toga", def: true, mode: "learn", desc: "Agenda, lanjutkan materi, fokus, kasus harian, ulangan, dan peta progres.", items: L("quick:xl today:m lanjut:m pomodoro:m dzhari:m kasus:m review:m atlas:l insight:l tip:m obathari:m xp:m heat:l rehab:s jaga:s map:l quote:l note:m catatan:m baru:m game:xl"), hp: "quick lanjut today pomodoro review kasus dzhari xp tip insight atlas note map game" },
	{ id: "ukmppd", t: "UKMPPD intensif", icon: "kuis", mode: "learn", desc: "Ulangan, rencana belajar, progres per sistem, dan waktu fokus di depan.", items: L("review:m agenda:m pomodoro:m insight:l heat:l kasus:m xp:m dzhari:m quick:xl disease:m tip:m note:m"), hp: "review agenda pomodoro insight kasus xp dzhari quick tip" },
	{ id: "koas", t: "Koas di bangsal", icon: "stetoskop", def: true, mode: "clinic", desc: "Ringkasan klinis, pasien aktif, tugas, jadwal, kalkulator, dan obat.", items: L("clinic:xl pasien:l tugas:s jaga:s quick:xl today:m calc:m drug:m lanjut:m dzhari:m note:m pinned:m baru:m tip:m map:l quote:l atlas:l rehab:m"), hp: "clinic pasien quick tugas today calc jaga drug note lanjut tip" },
	{ id: "igd", t: "Jaga IGD", icon: "sirene", mode: "clinic", desc: "Papan klinis, pintasan gawat darurat, kalkulator, dan obat di depan.", items: L("clinic:xl darurat:xl pasien:l calc:s tugas:s drug:m jaga:m note:m quick:xl"), hp: "darurat clinic pasien tugas calc drug jaga note" },
	{ id: "fktp", t: "Puskesmas / FKTP", icon: "rs", mode: "clinic", desc: "Pasien, obat, penyakit tersering, dan peta kesehatan.", items: L("clinic:xl quick:xl pasien:m today:m drug:m disease:m calc:m obathari:m map:l quote:l note:m tip:m jaga:m"), hp: "clinic quick pasien today drug disease calc note map" },
	{ id: "rehab", t: "Rehab & kebugaran", icon: "rehab", mode: "learn", desc: "Program latihan, menit aktif, dan waktu fokus.", items: L("rehab:m pomodoro:m today:m heat:l note:l quick:xl tip:m xp:m"), hp: "rehab pomodoro today quick note tip" },
	{ id: "minimal", t: "Minimalis", icon: "tampilan", mode: "learn", desc: "Hanya pintasan, lanjutkan, ulangan, dan catatan.", items: L("quick:xl lanjut:m review:m note:m"), hp: "quick lanjut review note" },
];
/** Id widget 7.0 yang digabung ke widget lain. */
export const ALIAS: Record<string, string> = { pulse: "clinic" };
export const presetItems = (p: HomePreset, hp: boolean): [string, Size][] => (hp && p.hp ? p.hp.split(" ").map((id) => [id, p.items.find(([x]) => x === id)?.[1] ?? "m"]) : p.items);
