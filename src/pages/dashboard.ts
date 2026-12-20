/**
 * MedPro 8 — Beranda: susunan widget yang bisa diatur (src/home). Halaman ini hanya merangkai: daftar widget, angka
 * ringkas di samping sapaan, dan pemberitahuan satu baris (perlu perhatian, versi baru, pilih peran, impor data lama).
 */
import { arenaStreak, arenaToday } from "../arena";
import { fcInit, fcSet } from "../fc/store";
import { summary } from "../fc/stats";
import { studyDue } from "../fc/studio";
import { gameHomeCard } from "../game/launcher";
import { geoDashCard } from "../geo/widget";
import { renderHome, type Ctx, type Stat, type Widget } from "../home/engine";
import * as W from "../home/widgets";
import * as CT from "../ct/widget";
import type { HubView } from "../hub-view";
import { disclaimer } from "../medis";
import { focusMinBetween, pomo } from "../pomo";
import { modColor } from "../shell/modul";
import { UI_PRESETS, ui } from "../shell/prefs";
import { attention } from "../smart";
import { whatsNewCard, whatsNewSeen } from "../v45";
import { dsDrawer } from "../ui/ds";
import { btn, ib, icon } from "../ui/kit8";

const safe = (f: () => void) => { try { f(); } catch (e) { console.error("MedPro beranda", e); } };
const WIDGETS = (hub: HubView): Widget[] => [
	{ id: "today", t: "Agenda hari ini", icon: "kalender", color: modColor("magenda"), desc: "Strip minggu, jadwal, tugas jatuh tempo, pasien kontrol, dan kebiasaan.", size: "m", sizes: ["m", "l"], render: W.wToday },
	{ id: "lanjut", t: "Lanjutkan", icon: "buku", color: modColor("medpenyakit"), desc: "Draf yang belum selesai dan materi yang terakhir dibaca.", size: "m", sizes: ["m", "l"], render: W.wResume },
	{ id: "pomodoro", t: "Fokus", icon: "fokus", color: modColor("mpomodoro"), desc: "Pomodoro ringkas: mulai, jeda, dan durasi.", size: "m", sizes: ["m", "l"], render: W.wPomo },
	{ id: "quick", t: "Akses cepat", icon: "layout-grid", desc: "Kisi ikon modul pilihan Anda (hingga 12).", size: "xl", sizes: ["l", "xl"], full: true, render: W.wQuick },
	{ id: "clinic", t: "Status klinik", icon: "stetoskop", color: modColor("medcppt"), desc: "Pasien dirawat, IGD, timer, antrean poli, kontrol, dan tugas jaga.", modes: ["clinic"], size: "xl", sizes: ["l", "xl"], full: true, render: W.wClinic },
	{ id: "darurat", t: "Gawat darurat", icon: "sirene", color: modColor("migd"), desc: "Pintasan Code Blue, resusitasi, algoritme, triase, dan dosis darurat.", modes: ["clinic"], size: "xl", sizes: ["l", "xl"], full: true, render: W.wEmergency },
	{ id: "pasien", t: "Pasien aktif", icon: "pasien", color: modColor("medcppt"), desc: "Daftar pasien diurutkan menurut NEWS2, dengan tombol tulis SOAP.", modes: ["clinic"], size: "l", sizes: ["m", "l", "xl"], render: W.wPatients },
	{ id: "tugas", t: "Tugas klinis", icon: "kuis", color: modColor("medjaga"), desc: "Tugas jaga yang belum selesai; tambah dan centang langsung.", modes: ["clinic"], size: "s", sizes: ["s", "m", "l"], full: true, render: W.wTasks },
	{ id: "jaga", t: "Jadwal jaga", icon: "fokus", color: modColor("mkontak"), desc: "Giliran berikutnya, strip 14 hari, dan konsulen yang sedang jaga.", size: "s", sizes: ["s", "m"], full: true, render: W.wShift },
	{ id: "dzhari", t: "Penyakit hari ini", icon: "virus", color: modColor("medpenyakit"), desc: "Satu penyakit SKDI 3–4 setiap hari.", size: "m", sizes: ["m", "l"], render: W.wDisease },
	{ id: "obathari", t: "Obat hari ini", icon: "obat", color: modColor("medobat"), desc: "Satu obat setiap hari: indikasi dan hal yang perlu diperhatikan.", size: "m", sizes: ["m", "l"], render: W.wDrug },
	{ id: "kasus", t: "Kasus klinis hari ini", icon: "kuis", color: modColor("mkasus"), desc: "Skenario singkat dengan pertanyaan dan pembahasan.", size: "m", sizes: ["m", "l"], render: W.wCase },
	{ id: "tip", t: "Mutiara klinis", icon: "lightbulb", color: "#d97706", desc: "Mutiara klinis, tips farmakoterapi, tips pemeriksaan, dan kutipan harian.", size: "m", sizes: ["m", "l"], render: W.wTip },
	{ id: "review", t: "Ulangan flashcard", icon: "kartu", color: modColor("mflash"), desc: "Kartu jatuh tempo, prakiraan 7 hari, dan retensi.", size: "m", sizes: ["m", "l"], render: W.wReview },
	{ id: "xp", t: "Latihan minggu ini", icon: "statistik", color: modColor("mlatihan"), desc: "XP harian, target, jenjang, dan hari beruntun.", modes: ["learn"], size: "m", sizes: ["s", "m"], render: W.wXp },
	{ id: "agenda", t: "Rencana belajar", icon: "toga", color: modColor("mlatihan"), desc: "Empat langkah belajar hari ini yang disusun dari data Anda.", modes: ["learn"], size: "m", sizes: ["s", "m"], render: W.wPlan },
	{ id: "insight", t: "Progres per sistem", icon: "statistik", color: modColor("medpenyakit"), desc: "Radar penguasaan 12 sistem, XP, dan waktu fokus.", modes: ["learn"], size: "l", sizes: ["l", "xl"], full: true, render: W.wInsight },
	{ id: "heat", t: "Peta aktivitas belajar", icon: "kalender", color: modColor("mlatihan"), desc: "Kalender panas 26 minggu dari kuis, fokus, dan flashcard.", modes: ["learn"], size: "l", sizes: ["l", "xl"], full: true, render: W.wHeat },
	{ id: "atlas", t: "Jelajah organ", icon: "tubuh", color: modColor("medanat"), desc: "Ilustrasi organ dengan materi dan alat terkait.", size: "l", sizes: ["l", "xl"], full: true, render: W.wAtlas },
	{ id: "map", t: "Peta kesehatan Indonesia", icon: "peta", color: modColor("mgeo"), desc: "Peta interaktif data resmi Kemenkes per provinsi.", size: "l", sizes: ["l", "xl"], full: true, render: (b) => geoDashCard(hub, b) },
	{ id: "rehab", t: "Rehab & olahraga", icon: "rehab", color: modColor("mrehab"), desc: "Menit aktif minggu ini dan sesi program berikutnya.", size: "s", sizes: ["s", "m"], full: true, render: W.wRehab },
	{ id: "ctalat", t: "Alat klinis", icon: "kotakalat", color: modColor("mklinis"), desc: "Pintasan 14 alat klinis: favorit, yang disematkan, dan yang sering dipakai.", size: "m", sizes: ["s", "m", "l"], full: true, render: CT.wAlat },
	{ id: "cttimer", t: "Timer klinis", icon: "jamklinis", color: modColor("mtimer"), desc: "Timer evaluasi ulang yang sedang berjalan dan yang terlambat.", modes: ["clinic"], size: "m", sizes: ["s", "m", "l"], render: CT.wTimer },
	{ id: "ctbalans", t: "Monitoring cairan", icon: "balans", color: modColor("mbalans"), desc: "Balans cairan 24 jam dan produksi urine pasien yang dipantau.", modes: ["clinic"], size: "m", sizes: ["s", "m", "l"], render: CT.wBalans },
	{ id: "calc", t: "Kalkulator cepat", icon: "kalkulator", color: modColor("medtools"), desc: "Enam hitungan klinis yang paling sering dipakai.", modes: ["clinic"], size: "m", sizes: ["s", "m", "l"], full: true, render: W.wCalc },
	{ id: "drug", t: "Obat favorit", icon: "obat", color: modColor("medobat"), desc: "Obat favorit dan yang terakhir dibuka.", modes: ["clinic"], size: "m", sizes: ["m", "l"], render: W.wDrugs },
	{ id: "disease", t: "Penyakit tersering", icon: "virus", color: modColor("medpenyakit"), desc: "Penyakit yang sering ditemui di layanan primer.", size: "m", sizes: ["m", "l"], render: W.wCommon },
	{ id: "quote", t: "Cari dari gejala", icon: "pasien", color: modColor("mddx"), desc: "Ketik gejala, dapatkan peringkat diagnosis banding.", size: "l", sizes: ["m", "l", "xl"], full: true, render: W.wSymptom },
	{ id: "pinned", t: "Tersemat", icon: "bintang", color: modColor("mfavorit"), desc: "Semua favorit: modul, penyakit, dan obat.", size: "m", sizes: ["s", "m", "l"], full: true, render: W.wPinned },
	{ id: "baru", t: "Terakhir dibuka", icon: "history", desc: "Modul dan obat yang baru saja dibuka.", size: "m", sizes: ["s", "m"], full: true, render: W.wRecent },
	{ id: "note", t: "Catatan cepat", icon: "pencil", desc: "Tulis pengingat; tersimpan otomatis dan bisa dipindah ke vault.", size: "m", sizes: ["s", "m", "l"], full: true, render: W.wNote },
	{ id: "catatan", t: "Catatan terbaru", icon: "buku", color: modColor("mrak"), desc: "Catatan Obsidian yang baru diubah.", size: "m", sizes: ["s", "m"], full: true, render: W.wNotes },
	{ id: "spaces", t: "Ruang kerja", icon: "layout-grid", desc: "Dua belas kelompok modul beserta jumlah alatnya.", size: "xl", sizes: ["l", "xl"], full: true, render: W.wSpaces },
	{ id: "game", t: "Pixel Clinic", icon: "gim", color: modColor("mgame"), desc: "Progres gim simulasi klinik dan kasus hari ini.", size: "xl", sizes: ["m", "l", "xl"], full: true, render: (b) => gameHomeCard(hub, b) },
];

export function renderDashboard(hub: HubView, el: HTMLElement) {
	el.addClass("mp-page-home");
	renderHome(hub, el, { widgets: WIDGETS(hub), stats: (c) => stats(hub, c), notices: (n) => { safe(() => attentionStrip(hub, n)); safe(() => importStrip(hub, n)); safe(() => newsStrip(hub, n)); safe(() => roleStrip(hub, n)); } });
	disclaimer(el);
}
function stats(hub: HubView, c: Ctx): Stat[] {
	const b = (p: "medcppt" | "mpoli" | "migd") => hub.badge(p) || "0";
	if (c.clinic) return [{ icon: "pasien", label: "dirawat", value: b("medcppt"), color: modColor("medcppt"), go: () => hub.navigate("medcppt") }, { icon: "ambulans", label: "di IGD", value: b("migd"), color: modColor("migd"), go: () => hub.navigate("migd") }, { icon: "rs", label: "tunggu poli", value: b("mpoli"), color: modColor("mpoli"), go: () => hub.navigate("mpoli") }];
	const x = arenaToday(hub), d = new Date(); d.setHours(0, 0, 0, 0);
	return [
		{ icon: "statistik", label: "XP", value: `${x.xp}/${x.goal}`, color: modColor("mlatihan"), go: () => hub.navigate("mlatihan") },
		{ icon: "flame", label: c.narrow ? "beruntun" : "hari beruntun", value: String(arenaStreak(hub)), color: "#ea580c", go: () => hub.navigate("mlatihan") },
		{ icon: "kartu", label: c.narrow ? "kartu" : "kartu jatuh tempo", value: fcInit(hub.plugin).then(() => { const s = summary(fcSet().leech); return String(s.due + s.dueNow); }), color: modColor("mflash"), go: () => void studyDue(hub) },
		{ icon: "fokus", label: "menit fokus", value: String(Math.round(focusMinBetween(pomo(hub.plugin), d.getTime(), Date.now()))), color: modColor("mpomodoro"), go: () => hub.navigate("mpomodoro") },
	];
}

/** Perlu perhatian: satu baris yang bisa dibuka. Warna selalu disertai ikon & teks. */
function attentionStrip(hub: HubView, host: HTMLElement) {
	const L = attention(hub); if (!L.length) return; const top = L[0].lvl, s = host.createDiv({ cls: "mph-att is-l" + top, attr: { role: "region", "aria-label": "Perlu perhatian" } });
	const h = s.createDiv("mph-att-h"); icon(h, top >= 3 ? "octagon-alert" : "triangle-alert", 16); h.createSpan({ text: `${L.length} perlu perhatian` }); const r = s.createDiv("mph-att-l"); let open = false;
	const draw = () => { r.empty(); for (const a of open ? L : L.slice(0, 3)) { const b = r.createEl("button", { cls: "mph-att-i is-l" + a.lvl, attr: { type: "button", title: a.s } }); icon(b, a.lvl >= 3 ? "octagon-alert" : a.lvl === 2 ? "triangle-alert" : "info", 13); b.createSpan({ cls: "t mpu-id", text: a.t }); if (a.s) b.createSpan({ cls: "s", text: a.s }); b.onclick = a.go; } if (L.length > 3) { const m = r.createEl("button", { cls: "mph-att-m", text: open ? "Ringkas" : `+${L.length - 3} lagi`, attr: { type: "button", "aria-expanded": String(open) } }); m.onclick = () => { open = !open; draw(); }; } }; draw();
}
function strip(host: HTMLElement, ic: string, title: string, text: string): HTMLElement { const s = host.createDiv({ cls: "mph-note1", attr: { role: "status" } }); icon(s, ic, 17); const t = s.createDiv("t"); t.createSpan({ cls: "b", text: title }); t.createSpan({ text }); return s.createDiv("a"); }
function newsStrip(hub: HubView, host: HTMLElement) {
	if (whatsNewSeen(hub)) return; const a = strip(host, "tampilan", `MedPro ${hub.plugin.manifest.version}`, "Antarmuka baru: ruang kerja tiga panel, tab internal, palet Ctrl K, dan Pusat tampilan."); const done = () => { whatsNewSeen(hub, true); a.parentElement?.remove(); };
	btn(a, "Lihat perubahan", "", () => dsDrawer(hub.contentEl, "Apa yang baru", (b, close) => whatsNewCard(hub, b, () => { close(); done(); })), "soft", { sm: true }); ib(a, "x", "Tutup pengumuman", done, { cls: "is-sm" });
}
function roleStrip(hub: HubView, host: HTMLElement) {
	const u = ui(hub.plugin), D = hub.plugin.data as { roleAsk?: boolean }; if (u.preset || D.roleAsk || !whatsNewSeen(hub)) return; const a = strip(host, "toga", "Sesuaikan dengan peran Anda", `${UI_PRESETS.slice(0, 5).map((x) => x.t).join(", ")}, dan lainnya.`);
	btn(a, "Pilih preset", "", () => hub.navigate("mtampilan"), "soft", { sm: true }); ib(a, "x", "Jangan tampilkan lagi", () => { D.roleAsk = true; hub.plugin.requestSave(); a.parentElement?.remove(); }, { cls: "is-sm" });
}
function importStrip(hub: HubView, host: HTMLElement) {
	const p = hub.plugin; if (p.data.importAsked) return; const slot = host.createDiv("mph-slot");
	void p.flashcardHasMed().then((has) => { if (!has || !slot.isConnected) { slot.remove(); return; } const a = strip(slot, "sinkron", "Data Medis lama ditemukan", "Pasien CPPT, favorit, dan catatan dari Flashcard Hafalan bisa diimpor."); btn(a, "Impor", "", () => void p.importFromFlashcard(true), "primary", { sm: true }); btn(a, "Nanti", "", () => { p.data.importAsked = true; p.requestSave(); slot.remove(); }, "ghost", { sm: true }); });
}
