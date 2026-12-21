/**
 * MedPro 7.4 — susunan bawaan & preset dashboard. Id preset lama (7.0–7.3) dipertahankan agar pilihan pengguna tetap dikenali.
 * Format: "id:ukuran" dipisah spasi; tumpukan ditulis "stk(a+b+c):ukuran". hp = urutan khusus HP (ukuran diambil dari items).
 */
import type { WorkMode } from "../shell/mode";
import type { Item, Size } from "./engine";
const tok = (p: string): Item => {
	const m = /^stk\(([^)]+)\)(?::(\w+))?$/.exec(p); if (m) return { id: "stk-" + m[1].replace(/\+/g, "-"), s: (m[2] as Size) || "m", k: m[1].split("+"), i: 0 };
	const [id, s] = p.split(":"); return { id, s: (s as Size) || "m" };
};
const L = (x: string): Item[] => x.trim().split(/\s+/).map(tok);
export interface HomePreset { id: string; t: string; icon: string; desc: string; mode: WorkMode; def?: boolean; items: string; hp?: string; hidden?: boolean }
export const HOME_PRESETS: HomePreset[] = [
	// 8.0 Classic Reborn — susunan pratinjau tiga desain (disembunyikan dari galeri sampai desain dipilih)
	{ id: "cr-a", t: "Classic 5.13", icon: "rumah", mode: "learn", hidden: true, desc: "Susunan asli 5.13: akses cepat 10 ikon, fokus, lanjutkan, agenda, dan peta kesehatan Indonesia.", items: "quick:xl pomodoro:m lanjut:m today:m map:xl review:m dzhari:m tip:m", hp: "quick pomodoro lanjut review today dzhari map tip" },
	{ id: "cr-b", t: "Classic Reborn", icon: "rumah", mode: "learn", hidden: true, desc: "Ringkas dan padat: akses cepat, lanjutkan, kartu jatuh tempo, target, fokus, agenda, penyakit & obat hari ini, kasus, peta.", items: "quick:w7 lanjut:w5 review:s target:s pomob:s kalender:s dzhari:m obathari:m kasus:m map:l tubuh:l", hp: "quick lanjut review target pomob dzhari obathari kasus kalender map tubuh" },
	{ id: "cr-c", t: "Classic Reborn Plus", icon: "rumah", mode: "learn", hidden: true, desc: "Jelajah tubuh bergambar sebagai pusat, akses cepat, lanjutkan, fokus, progres, kasus, mutiara klinis, obat, atlas, dan peta.", items: "tubuh:w5 quick:w7 lanjut:m pomob:m progres:m kasus:m pearl:m obatb:m atlas:l map:l", hp: "tubuh quick lanjut pomob progres kasus pearl obatb atlas map" },
	{ id: "belajar", t: "Belajar harian", icon: "toga", def: true, mode: "learn", desc: "Agenda, lanjutkan materi, fokus, kasus harian, ulangan, dan peta progres.", items: "quick:xl today:m lanjut:m pomodoro:m dzhari:m kasus:m review:m atlas:l insight:l tip:m obathari:m xp:m heat:l rehab:s jaga:s map:l quote:l note:m catatan:m baru:m game:xl", hp: "quick lanjut today pomodoro review kasus dzhari xp tip insight atlas note map game" },
	{ id: "warna", t: "Colorful Clinical", icon: "palette", mode: "learn", desc: "Tampilan B: jelajah tubuh, akses cepat berikon ubin, pomodoro, progres hari ini, agenda bulanan, kasus, clinical pearl, lanjutkan, dan obat hari ini.", items: "tubuh:w5 quick:w7 pomob:m progres:s kalender:m kasus:m pearl:m lanjut:m obatb:m", hp: "tubuh quick pomob progres kalender kasus pearl lanjut obatb" },
	{ id: "classic", t: "MedPro Classic+", icon: "layout-grid", mode: "learn", desc: "Sapaan ringkas, pencarian, akses cepat, fokus, target harian, peta Indonesia, EKG, dan tumpukan materi harian.", items: "sapa:m cari:m pomodoro:m quick:xl atlas:m lanjut:m target:m map:l review:s stk(obathari+dzhari+tip):s heat:l ekg:s today:s kasus:m note:m game:m", hp: "sapa cari quick pomodoro target lanjut review atlas stk(obathari+dzhari+tip) kasus map heat game" },
	{ id: "mhs", t: "Mahasiswa kedokteran", icon: "toga", mode: "learn", desc: "Organ, flashcard, fokus, target, mini kuis, radar per sistem, penyakit hari ini, dan catatan.", items: "sapa:m cari:m pomodoro:m atlas:m review:m target:m soal:l insight:l dzhari:m note:m prestasi:m", hp: "sapa cari pomodoro target review soal atlas dzhari insight note prestasi" },
	{ id: "ukmppd", t: "UKMPPD intensif", icon: "kuis", mode: "learn", desc: "Hitung mundur ujian, flashcard, mini kuis, target, radar, peta aktivitas, fokus, dan EKG.", items: "ujian:m review:m pomodoro:m soal:l target:m ekg:s insight:l heat:l kasus:m xp:m quick:xl", hp: "ujian review target pomodoro soal ekg insight heat kasus quick" },
	{ id: "rehab", t: "Rehab & kebugaran", icon: "rehab", mode: "learn", desc: "Program latihan, menit aktif, dan waktu fokus.", items: "rehab:m pomodoro:m today:m heat:l note:l quick:xl tip:m xp:m", hp: "rehab pomodoro today quick note tip" },
	{ id: "minimal", t: "Minimalis", icon: "tampilan", mode: "learn", desc: "Pencarian, akses cepat, lanjutkan, fokus, dan catatan.", items: "cari:l pomodoro:l quick:xl lanjut:m review:m note:m", hp: "cari quick lanjut pomodoro note" },
	{ id: "koas", t: "Koas di bangsal", icon: "stetoskop", def: true, mode: "clinic", desc: "Ringkasan klinis, pasien aktif, tugas, jadwal, kalkulator, dan obat.", items: "clinic:xl pasien:l tugas:s jaga:s quick:xl today:m calc:m drug:m lanjut:m dzhari:m note:m pinned:m baru:m tip:m map:l quote:l atlas:l rehab:m", hp: "clinic pasien quick tugas today calc jaga drug note lanjut tip" },
	{ id: "intern", t: "Internship", icon: "rs", mode: "clinic", desc: "Jadwal jaga, pasien, kalkulator, timer klinis, alat klinis, dan catatan.", items: "jaga:m pasien:l cttimer:m calc:m ctalat:m quick:xl note:m tugas:s cari:m", hp: "jaga pasien cttimer calc quick ctalat note tugas" },
	{ id: "igd", t: "Jaga IGD", icon: "sirene", mode: "clinic", desc: "Papan klinis, pintasan gawat darurat, timer, kalkulator, dan obat di depan.", items: "clinic:xl darurat:xl pasien:l cttimer:m calc:s tugas:s drug:m jaga:m note:m quick:xl", hp: "darurat clinic pasien cttimer tugas calc drug jaga note" },
	{ id: "fktp", t: "Puskesmas / FKTP", icon: "rs", mode: "clinic", desc: "Pasien, obat, penyakit tersering, peta kesehatan, dan agenda.", items: "clinic:xl quick:xl pasien:m today:m drug:m disease:m calc:m obathari:m map:l quote:l note:m tip:m jaga:m", hp: "clinic quick pasien today drug disease calc note map" },
];
/** Id widget lama yang digabung ke widget lain. */
export const ALIAS: Record<string, string> = { pulse: "clinic" };
export const STACK_LABEL = (names: string[]) => (names.length ? `Tumpukan: ${names.join(" · ")}` : "Tumpukan");
export function presetItems(p: HomePreset, hp: boolean): Item[] {
	const all = L(p.items); if (!hp || !p.hp) return all;
	return L(p.hp).map((x) => { const f = all.find((y) => y.id === x.id); return f ? { ...f, ...(f.k ? { k: [...f.k] } : {}) } : { ...x, s: "m" as Size }; });
}
