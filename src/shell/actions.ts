/**
 * MedPro 8 — aksi cepat (tombol +, lembar aksi HP, dan palet perintah). Semua aksi memanggil fitur yang sudah ada.
 * Aksi yang cocok dengan halaman yang sedang dibuka & mode kerja ditaruh di depan.
 */
import { Platform } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { nsAktif, nsCatat } from "../internship/pintu";
import { cpptNewNote, cpptNewPatient } from "../med-cppt";
import { studyDue } from "../fc/studio";
import { isRunning, pause, pomo, resume, startPhase } from "../pomo";
import { PT } from "../smart";
import { isDarkNow } from "../theme";
import { homeMode, setHomeMode } from "./mode";
import { modColor, modIcon } from "./modul";
import { fokusBaca } from "../ui/fokus";
import { keyOf, keyText, ui, type KeyId } from "./prefs";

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
		...(nsAktif(hub) ? [A("nscatat", "Catat kegiatan internsip", "Kasus, tindakan, UKM, refleksi, dan lainnya", "minternsip", () => nsCatat(hub), { on: ["minternsip", "mlogbook", "migd", "mpoli"] })] : []),
		{ id: "ekspor", t: "Bagikan atau simpan halaman ini", s: "Salin, catatan, atau PDF; identitas pasien disamarkan", ic: "share-2", c: "#0891b2", go: () => void import("../padu/ekspor").then((m) => m.bukaEkspor(hub)) },
		A("tugasb", "Tambah tugas", "Daftar tugas pribadi", "magenda", () => aksiKal(hub, "tugas")),
	];
}
/** Urut: cocok halaman → cocok mode → sisanya. */
export function actsFor(hub: HubView, n = 8): Act[] {
	const m = homeMode(hub), w = (a: Act) => (a.on?.includes(hub.page) ? 0 : a.mode === m ? 1 : 2);
	/* 11.0: “Bagikan atau simpan” selalu ada di ujung daftar, di halaman mana pun */
	const L = acts(hub), eks = L.filter((a) => a.id === "ekspor" && hub.page !== "med"), lain = L.filter((a) => a.id !== "ekspor").map((a, i) => ({ a, i })).sort((x, y) => w(x.a) - w(y.a) || x.i - y.i).map((x) => x.a);
	return [...lain.slice(0, n - eks.length), ...eks];
}
export function togglePomo(hub: HubView) { const p = hub.plugin, s = pomo(p); if (!s.run) startPhase(p, "focus"); else if (isRunning(s)) pause(p); else resume(p); hub.syncTop(); }
/** Baris kecil di bawah aksi cepat: cara menata layar, supaya tidak hanya bisa ditemukan lewat palet. */
export function tampilActs(hub: HubView): { t: string; s: string; ic: string; go: () => void }[] {
	const hp = Platform.isMobile || hub.contentEl.hasClass("mp-narrow"), S = sysActs(hub), ambil = (id: string, t: string) => { const a = S.find((x) => x.id === id); return a ? [{ t, s: `${a.t}${a.k ? ` (${keyText(keyOf(hub.plugin, a.k as KeyId)).join(" ")})` : ""}`, ic: a.ic, go: a.go }] : []; };
	return [...ambil("samping", "Di samping"), ...(hp ? [] : ambil("tab", "Tab baru")), ...ambil("panel", "Panel cepat"), { t: "Mode fokus", s: "Sembunyikan menu dan bilah atas", ic: "maximize", go: () => fokusBaca(hub) }, ...(hp ? ambil("penuh", "Layar penuh") : [])];
}
/** Perintah tampilan & jendela. */
export function sysActs(hub: HubView): Act[] {
	const P = hub.plugin, dark = isDarkNow(P.data.settings.theme), u = ui(P), m = homeMode(hub);
	const L: Act[] = [
		{ id: "tab", t: "Tab baru", s: "Buka Beranda di tab baru", ic: "plus", k: "tabBaru", go: () => hub.newTab() },
		{ id: "dup", t: "Gandakan tab ini", s: "Halaman & materi yang sama", ic: "copy", go: () => hub.tabs.duplicate(hub.tabs.cur) },
		{ id: "pulih", t: "Pulihkan tab yang ditutup", s: "Tab terakhir yang ditutup", ic: "undo-2", k: "tabPulih", go: () => void hub.tabs.restore() },
		{ id: "panel", t: "Panel cepat", s: "Kalkulator, obat, atau alat tanpa meninggalkan halaman", ic: "panel-right", k: "panel", go: () => hub.panel() },
		...(Platform.isMobile || hub.contentEl.hasClass("mp-narrow") ? [] : [{ id: "samping", t: "Buka halaman ini di samping", s: "Dua tampilan MedPro berdampingan, pasiennya sama", ic: "columns-2", go: () => void hub.bukaSamping(hub.page) }]),
		{ id: "tema", t: dark ? "Mode terang" : "Mode gelap", s: "Ganti tampilan MedPro", ic: dark ? "sun" : "moon", go: () => P.applyTheme(dark ? "pro-light" : "pro-dark") },
		{ id: "mode", t: m === "learn" ? "Pindah ke mode Klinis" : "Pindah ke mode Belajar", s: "Urutan menu, beranda & aksi cepat", ic: m === "learn" ? "stetoskop" : "toga", go: () => setHomeMode(hub, m === "learn" ? "clinic" : "learn") },
		{ id: "privasi", t: u.privacy ? "Matikan mode privasi" : "Mode privasi", s: "Samarkan identitas pasien", ic: u.privacy ? "eye" : "eye-off", k: "privasi", go: () => hub.togglePrivacy() },
		{ id: "penuh", t: hub.fullMode ? "Keluar layar penuh" : "Layar penuh", s: "Sembunyikan bilah Obsidian", ic: hub.fullMode ? "minimize-2" : "maximize-2", go: () => hub.setFull(!hub.fullMode) },
		{ id: "tampilan", t: "Pusat tampilan", s: "Tema, huruf, kepadatan, pintasan, preset", ic: "palette", go: () => hub.navigate("mtampilan") },
		{ id: "atur", t: "Pengaturan MedPro", s: "Identitas dokter, data, lisensi", ic: "settings", go: () => P.openSettings() },
	];
	return L.filter((a) => a.id !== "pulih" || hub.tabs.canRestore);
}
