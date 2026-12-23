/**
 * MedPro 8 — aksi cepat (tombol +, lembar aksi HP, dan palet perintah). Semua aksi memanggil fitur yang sudah ada.
 * Aksi yang cocok dengan halaman yang sedang dibuka & mode kerja ditaruh di depan.
 */
import type { HubView, Page } from "../hub-view";
import { cpptNewNote, cpptNewPatient } from "../med-cppt";
import { studyDue } from "../fc/studio";
import { isRunning, pause, pomo, resume, startPhase } from "../pomo";
import { PT } from "../smart";
import { isDarkNow } from "../theme";
import { homeMode, setHomeMode } from "./mode";
import { modColor, modIcon } from "./modul";
import { ui } from "./prefs";

export interface Act { id: string; t: string; s: string; ic: string; c?: string; k?: string; go: () => void; on?: Page[]; mode?: "learn" | "clinic" }
const aksiKal = (hub: HubView, a: string) => void import("../kal/ui/aksi").then((q) => q.aksi(hub, a));
export function acts(hub: HubView): Act[] {
	const P = hub.plugin, to = (p: Page) => () => hub.navigate(p), run = pomo(P).run, pid = PT(hub).pid ?? "";
	const A = (id: string, t: string, s: string, pg: Page, go: () => void, o: Partial<Act> = {}): Act => ({ id, t, s, ic: modIcon(pg), c: modColor(pg), go, ...o });
	return [
		A("rx", "Tulis resep", "Buka lembar resep", "medresep", to("medresep"), { on: ["medobat", "medpenyakit", "mpasien", "mpoli"], mode: "clinic" }),
		A("soap", "Catat SOAP / CPPT", PT(hub).name ? `Untuk ${PT(hub).name}` : "Pilih pasien lalu tulis", "medcppt", () => (pid ? cpptNewNote(hub, pid) : hub.navigate("medcppt")), { on: ["mpasien", "mronde", "mbed", "medlab"], mode: "clinic" }),
		A("pasien", "Pasien baru", "Tambah ke daftar rawat", "mpasien", () => cpptNewPatient(hub), { on: ["medcppt", "migd", "mbed"], mode: "clinic" }),
		A("biru", "Code Blue", "Pencatat waktu & algoritme", "mdarurat", to("mdarurat"), { on: ["migd", "mgadar", "mresus"], mode: "clinic" }),
		A("dosis", "Hitung dosis", "Per berat badan, puyer, racikan", "mdosis", to("mdosis"), { on: ["medobat", "medresep", "mpediatri"], mode: "clinic" }),
		A("ulang", "Ulang kartu jatuh tempo", "Semua dek, jadwal FSRS", "mflash", () => void studyDue(hub), { on: ["medpenyakit", "mremnote", "mlatihan"], mode: "learn" }),
		A("fokus", run ? (isRunning(pomo(P)) ? "Jeda sesi fokus" : "Lanjutkan sesi fokus") : "Mulai sesi fokus", run ? "Timer sedang aktif" : `${pomo(P).focus} menit`, "mpomodoro", () => togglePomo(hub), { mode: "learn" }),
		A("kuis", "Latihan soal", "Kuis kilat, benar/salah, kasus", "mlatihan", to("mlatihan"), { on: ["medpenyakit", "medpf"], mode: "learn" }),
		A("ddx", "Diagnosis banding", "Dari gejala & temuan", "mddx", to("mddx"), { on: ["medpenyakit", "mkeluhan"] }),
		A("acara", "Tambah jadwal", "Tulis dengan bahasa sehari-hari", "magenda", () => aksiKal(hub, "jadwal")),
		A("harini", "Jadwal hari ini", "Kegiatan, tugas, dan waktu kosong", "magenda", () => aksiKal(hub, "hari")),
		A("jagaber", "Jaga berikutnya", "Giliran terdekat di kalender", "magenda", () => aksiKal(hub, "jaga")),
		A("kosongw", "Cari waktu kosong", "Celah di sela dinas", "magenda", () => aksiKal(hub, "kosong")),
		A("tugasb", "Tambah tugas", "Daftar tugas pribadi", "magenda", () => aksiKal(hub, "tugas")),
	];
}
/** Urut: cocok halaman → cocok mode → sisanya. */
export function actsFor(hub: HubView, n = 8): Act[] {
	const m = homeMode(hub), w = (a: Act) => (a.on?.includes(hub.page) ? 0 : a.mode === m ? 1 : 2);
	return acts(hub).map((a, i) => ({ a, i })).sort((x, y) => w(x.a) - w(y.a) || x.i - y.i).slice(0, n).map((x) => x.a);
}
export function togglePomo(hub: HubView) { const p = hub.plugin, s = pomo(p); if (!s.run) startPhase(p, "focus"); else if (isRunning(s)) pause(p); else resume(p); hub.syncTop(); }
/** Perintah tampilan & jendela (hanya di palet). */
export function sysActs(hub: HubView): Act[] {
	const P = hub.plugin, dark = isDarkNow(P.data.settings.theme), u = ui(P), m = homeMode(hub);
	const L: Act[] = [
		{ id: "tab", t: "Tab baru", s: "Buka Beranda di tab baru", ic: "plus", k: "tabBaru", go: () => hub.newTab() },
		{ id: "dup", t: "Gandakan tab ini", s: "Halaman & materi yang sama", ic: "copy", go: () => hub.tabs.duplicate(hub.tabs.cur) },
		{ id: "pulih", t: "Pulihkan tab yang ditutup", s: "Tab terakhir yang ditutup", ic: "undo-2", k: "tabPulih", go: () => void hub.tabs.restore() },
		{ id: "tema", t: dark ? "Mode terang" : "Mode gelap", s: "Ganti tampilan MedPro", ic: dark ? "sun" : "moon", go: () => P.applyTheme(dark ? "pro-light" : "pro-dark") },
		{ id: "mode", t: m === "learn" ? "Pindah ke mode Klinis" : "Pindah ke mode Belajar", s: "Urutan menu, beranda & aksi cepat", ic: m === "learn" ? "stetoskop" : "toga", go: () => setHomeMode(hub, m === "learn" ? "clinic" : "learn") },
		{ id: "privasi", t: u.privacy ? "Matikan mode privasi" : "Mode privasi", s: "Samarkan identitas pasien", ic: u.privacy ? "eye" : "eye-off", k: "privasi", go: () => hub.togglePrivacy() },
		{ id: "penuh", t: hub.fullMode ? "Keluar layar penuh" : "Layar penuh", s: "Sembunyikan bilah Obsidian", ic: hub.fullMode ? "minimize-2" : "maximize-2", go: () => hub.setFull(!hub.fullMode) },
		{ id: "tampilan", t: "Pusat tampilan", s: "Tema, huruf, kepadatan, pintasan, preset", ic: "palette", go: () => hub.navigate("mtampilan") },
		{ id: "atur", t: "Pengaturan MedPro", s: "Identitas dokter, data, lisensi", ic: "settings", go: () => P.openSettings() },
	];
	return L.filter((a) => a.id !== "pulih" || hub.tabs.canRestore);
}
