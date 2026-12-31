/**
 * MedPro 5.13 Enhanced — satu pintu ikon.
 *  · Ikon garis (Lucide) = ikon tombol, isian, dan tab, sama seperti 5.13.
 *  · Ikon berwarna = keluarga "chubby" 5.13 (src/ui/art.ts) yang diperluas di src/ui/art2.ts untuk semua modul & organ.
 * Nama ikon lama dari 7.x–8.x (mis. "stetoskop", "paru") tetap dikenali supaya data & modul baru tidak kehilangan ikonnya.
 */
import { ikon } from "./art2";
import { pasangIkon } from "./ikon-aman";

/** Nama ikon 7.x → Lucide. */
export const LINE: Record<string, string> = {
	vial: "test-tubes", balans: "droplets", ion: "atom", ventilator: "wind", sirkulasi: "heart-pulse", kantong: "droplet", anakgawat: "baby", jamklinis: "alarm-clock", kaliper: "ruler", refleks: "hammer", polalab: "scan-line", plester: "bandage", operan: "repeat", kotakalat: "briefcase-medical",
	jantung: "heart", paru: "wind", otak: "brain", ginjal: "bean", hati: "leaf", lambung: "circle-dot", tulang: "bone", mata: "eye", telinga: "ear", kulit: "hand", rahim: "venus", bayi: "baby", gigi: "smile", darah: "droplet", tiroid: "gauge", tubuh: "person-standing", jiwa: "brain-circuit", termometer: "thermometer", respirasi: "wind", usus: "waves", saraf: "zap", bumil: "baby", pesan: "message-circle",
	obat: "pill", stetoskop: "stethoscope", ekg: "activity", mikroskop: "microscope", radiologi: "scan", dna: "dna", ambulans: "ambulance", infus: "droplets", suntik: "syringe", resep: "file-text", bedah: "scissors", rehab: "dumbbell", lab: "flask-conical", kalkulator: "calculator", sirene: "siren", racun: "skull", interaksi: "zap",
	bed: "bed-double", pasien: "user", virus: "biohazard", bakteri: "bug", imun: "shield-plus", kanker: "ribbon", gizi: "salad", rumah: "home", rs: "hospital", dokumen: "file-text", kalender: "calendar-days", fokus: "timer", kartu: "layers", kuis: "list-checks", statistik: "bar-chart-3", buku: "book-open", toga: "graduation-cap", peta: "map", komunitas: "users", gim: "gamepad-2", bintang: "star", tampilan: "palette", sinkron: "cloud",
};
export const lineName = (n: string) => LINE[n] ?? n;
/** Ikon garis 5.13. */
export function lineIcon(h: HTMLElement, name: string, size = 0): HTMLElement { const s = h.createSpan({ cls: "mp-li", attr: { "aria-hidden": "true" } }); pasangIkon(s, lineName(name)); if (size) s.style.setProperty("--sz", size + "px"); return s; }
/** Sistem organ SKDI → nama ikon. */
export const SYS_ICON: Record<string, string> = { saraf: "otak", psikiatri: "jiwa", indra: "mata", mata: "mata", tht: "telinga", respirasi: "paru", kardio: "jantung", gi: "lambung", ginjal: "ginjal", reproduksi: "rahim", endokrin: "tiroid", hemato: "darah", muskulo: "tulang", kulit: "kulit", forensik: "dokumen", umum: "stetoskop", anak: "bayi", abdomen: "lambung", lain: "virus", infeksi: "bakteri" };
/** Ikon berwarna keluarga 5.13 untuk sebuah nama; null bila tidak ada. */
export const warna = (name: string): HTMLElement | null => ikon(name);
/** Pasang ikon berwarna; bila nama tidak dikenal dipakai ikon garis. */
export function tile(host: HTMLElement, name: string, size = 40): HTMLElement { const e = warna(name); if (!e) return lineIcon(host, name, Math.round(size * .6)); e.addClass("mp-ub"); e.style.setProperty("--sz", size + "px"); host.appendChild(e); return e; }
