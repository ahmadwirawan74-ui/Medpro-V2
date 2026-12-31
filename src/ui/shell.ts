/**
 * MedPro 5.2 — bagian shell baru: navigasi utama (sidebar & rail), kolom cari di bilah atas,
 * pusat notifikasi, dan menu profil (tema terang/gelap, ukuran huruf, kontras, layar penuh, pengaturan).
 * Semua isi notifikasi berasal dari data yang sudah ada (pasien CPPT, tugas jaga, kartu ulang, fokus).
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { dsDrawer, dsEmpty, dsMenuItem, dsPopover } from "./ds";
import { attention } from "../smart";
import { dueCount } from "../arena";
import { mmss, onPomo, pomo, remaining } from "../pomo";
import { isDarkNow, normTheme, type MedProTheme } from "../theme";
import { med } from "../medis";
import { art } from "./art";
import { profileOf } from "../nav-profile";
import { actsFor, tampilActs, togglePomo } from "../shell/actions";
import { setHomeMode } from "../shell/mode";
import { keyOf, keyText, ui } from "../shell/prefs";
import { lokasiDari } from "../padu/peta";
import { saatLepas } from "./lepas";

/** Modul utama (urutan sidebar & rail). Label singkat menggantikan label panjang PAGES bila diisi. */
export const PRIMARY: [Page, string][] = [
	["med", "Beranda"], ["medpenyakit", "Penyakit"], ["medobat", "Obat & farmakologi"], ["medresep", "Resep"],
	["medpf", "Pemeriksaan fisik"], ["mdosis", "Kalkulator dosis"], ["medtools", "Kalkulator klinis"], ["medinter", "Interaksi obat"],
	["mgadar", "Kartu darurat"], ["medtox", "Antidot"], ["mlatihan", "Kuis & latihan"], ["mrak", "Catatan saya"], ["mflash", "Studio Flashcard"], ["mremnote", "Catatan RemNote"], ["mfavorit", "Favorit"],
	["mklinis", "Alat klinis"], ["mrehab", "Rehab & olahraga"], ["mnalar", "Asisten klinis"], ["mstudio", "Studio & simulator"],
];
/** Kerja harian (di bawah modul utama). */
export const DAILY: [Page, string][] = [["magenda", "Kalender"], ["mpomodoro", "Fokus"], ["medcppt", "Rawat & CPPT"], ["mpasien", "Pasien"]];
/** Nama di menu, bilah atas, dan pencarian: nama pendek dari peta navigasi, lalu nama lama. */
export const navLabel = (pg: Page) => lokasiDari(pg)?.b.t && lokasiDari(pg)!.b.p === pg ? lokasiDari(pg)!.b.t! : PRIMARY.find((x) => x[0] === pg)?.[1] ?? DAILY.find((x) => x[0] === pg)?.[1] ?? PAGES[pg]?.label ?? pg;

const themeOf = (hub: HubView): MedProTheme => normTheme(hub.plugin.data.settings.theme);

// ---------------------------------------------------------------- kolom cari bilah atas
/** PC: kolom cari lebar dengan petunjuk Ctrl K. HP: tombol ikon. */
export function topSearch(hub: HubView, host: HTMLElement, narrow: boolean, open: () => void) {
	if (narrow) {
		const bw = ui(hub.plugin).bottom; if (!bw.length || bw.includes("@cari")) return; // 10.1: Cari sudah ada di tengah navigasi bawah
		const b = host.createEl("button", { cls: "mp-menu-btn mp-top-sbtn", attr: { "aria-label": "Cari (Ctrl K)", title: "Cari semua materi" } });
		setIcon(b, "search"); b.onclick = open; return;
	}
	const b = host.createEl("button", { cls: "mp-top-search", attr: { "aria-label": "Cari penyakit, obat, kalkulator, atau menu (Ctrl K)", type: "button" } });
	setIcon(b.createSpan({ cls: "mp-top-search-ic", attr: { "aria-hidden": "true" } }), "search");
	b.createSpan({ cls: "mp-top-search-t", text: "Cari penyakit, obat, kalkulator…" });
	const k = b.createSpan("mp-top-search-k"); for (const x of keyText(keyOf(hub.plugin, "palet"))) k.createEl("kbd", { text: x });
	b.onclick = open;
}

// ---------------------------------------------------------------- notifikasi
export interface Notif { lvl: 1 | 2 | 3; icon: string; t: string; s?: string; go: () => void }
/** Kumpulkan hal yang perlu ditindaklanjuti dari data yang ada. */
export function notifications(hub: HubView): Notif[] {
	const out: Notif[] = [];
	try { for (const a of attention(hub)) out.push({ lvl: (a.lvl >= 3 ? 3 : a.lvl >= 2 ? 2 : 1) as 1 | 2 | 3, icon: a.lvl >= 3 ? "siren" : a.lvl >= 2 ? "triangle-alert" : "calendar-clock", t: a.t, s: a.s, go: a.go }); } catch { /* data belum ada */ }
	try { const n = hub.plugin.openTasks(); if (n) out.push({ lvl: 1, icon: "list-checks", t: `${n} tugas jaga belum selesai`, s: "Buka daftar tugas jaga", go: () => hub.navigate("medjaga") }); } catch { /* */ }
	try { const b = hub.badge("medcppt"); if (b) out.push({ lvl: 1, icon: "clipboard-list", t: `${b} pasien aktif di CPPT`, s: "Lanjutkan visite & catatan perkembangan", go: () => hub.navigate("medcppt") }); } catch { /* */ }
	try { const b = hub.badge("migd"); if (b) out.push({ lvl: 2, icon: "siren", t: `${b} pasien IGD belum disposisi`, go: () => hub.navigate("migd") }); } catch { /* */ }
	try { const b = hub.badge("mpoli"); if (b) out.push({ lvl: 1, icon: "users", t: `${b} pasien menunggu di poli`, go: () => hub.navigate("mpoli") }); } catch { /* */ }
	try {
		const due = (["penyakit", "obat", "pf", "prosedur"] as const).reduce((a, d) => a + dueCount(hub, d), 0);
		if (due) out.push({ lvl: 1, icon: "layers", t: `${due} kartu ulang siap diulang`, s: "Pengulangan berjarak — 5 menit cukup", go: () => hub.navigate("mlatihan") });
	} catch { /* */ }
	return out.sort((a, b) => b.lvl - a.lvl);
}
/** Lonceng notifikasi di bilah atas (dengan jumlah). */
export function bellButton(hub: HubView, host: HTMLElement) {
	const L = notifications(hub);
	const b = host.createEl("button", { cls: "mp-menu-btn mp-top-bell" + (L.length ? " ada-n" : ""), attr: { "aria-label": L.length ? `Notifikasi (${L.length})` : "Notifikasi", title: "Notifikasi", "aria-haspopup": "dialog", "aria-expanded": "false" } });
	setIcon(b, L.length ? "bell-dot" : "bell");
	if (L.length) b.createSpan({ cls: "mp-top-bell-n" + (L.some((x) => x.lvl === 3) ? " is-crit" : ""), text: L.length > 9 ? "9+" : String(L.length) });
	b.onclick = (e) => { e.stopPropagation(); openNotifications(hub, b); };
}
export function openNotifications(hub: HubView, anchor: HTMLElement) {
	dsPopover(hub.contentEl, anchor, (pop, close) => {
		const h = pop.createDiv("mp-ds-pop-h"); h.createSpan({ cls: "mp-ds-pop-ht", text: "Notifikasi" });
		const L = notifications(hub);
		h.createSpan({ cls: "mp-ds-badge" + (L.length ? " is-blue" : ""), text: L.length ? `${L.length} perlu perhatian` : "Semua beres" });
		const r = pomo(hub.plugin).run;
		if (r && !r.waiting) dsMenuItem(pop, { icon: "timer", label: r.left !== undefined ? "Sesi fokus dijeda" : "Sesi fokus berjalan", sub: `Sisa ${mmss(remaining(r))}`, on: () => { close(); hub.navigate("mpomodoro"); } });
		if (!L.length) { dsEmpty(pop, "bell-off", "Tidak ada notifikasi", "Pasien kritis, lab perlu tindak lanjut, tugas jaga, dan kartu ulang yang jatuh tempo akan muncul di sini."); return; }
		const list = pop.createDiv({ cls: "mp-notif-list", attr: { role: "list" } });
		for (const n of L.slice(0, 12)) {
			const it = dsMenuItem(list, { icon: n.icon, label: n.t, sub: n.s, on: () => { close(); n.go(); } });
			it.addClasses(["mp-notif", "is-l" + n.lvl]); it.setAttr("role", "listitem");
		}
		if (L.length > 12) pop.createDiv({ cls: "mp-ds-pop-lab", text: `+${L.length - 12} lainnya` });
	}, "mp-notif-pop");
}

// ---------------------------------------------------------------- profil & tampilan
const ROLE: Record<string, string> = { koas: "Calon dokter", fktp: "Dokter umum · FKTP", igd: "Dokter jaga IGD", spesialis: "Pengguna MedPro" };
/** Avatar maskot dokter (gaya Ceria). */
export function avatar(hub: HubView, host: HTMLElement, lg = false): HTMLElement {
	
	const av = host.createSpan({ cls: "mp-top-av has-art" + (lg ? " is-lg" : "") });
	av.appendChild(art("doctor"));
	return av;
}
export function avatarButton(hub: HubView, host: HTMLElement, narrow: boolean) {
	const name = med(hub.plugin).doc?.name?.trim();
	const b = host.createEl("button", { cls: "mp-top-me", attr: { "aria-label": "Profil, tema & pengaturan", title: "Profil, tema & pengaturan", "aria-haspopup": "dialog", "aria-expanded": "false" } });
	const card = b.createSpan("mp-top-mecard");
	avatar(hub, card);
	if (!narrow) {
		const t = card.createSpan("mp-top-met");
		t.createSpan({ cls: "mp-top-men", text: name ? (name.toLowerCase().startsWith("dr") ? name : `dr. ${name}`) : "Profil saya" });
		t.createSpan({ cls: "mp-top-mes", text: ROLE[profileOf(hub)?.id ?? ""] ?? "Pengguna MedPro" });
		setIcon(card.createSpan({ cls: "mp-top-mechev", attr: { "aria-hidden": "true" } }), "chevron-down");
	}
	b.onclick = (e) => { e.stopPropagation(); openProfileMenu(hub, b, narrow); };
}
export function openProfileMenu(hub: HubView, anchor: HTMLElement, narrow: boolean) {
	dsPopover(hub.contentEl, anchor, (pop, close) => {
		const doc = med(hub.plugin).doc; const name = doc?.name?.trim();
		const me = pop.createEl("button", { cls: "mp-pf-me" });
		avatar(hub, me, true);
		const mt = me.createSpan("mp-pf-met");
		mt.createSpan({ cls: "mp-pf-n", text: name ? (name.toLowerCase().startsWith("dr") ? name : `dr. ${name}`) : "Profil saya" });
		mt.createSpan({ cls: "mp-pf-s", text: "Identitas dokter, sinkron & lisensi" });
		me.onclick = () => { close(); hub.plugin.openSettings(); };
		pop.createDiv("mp-ds-pop-sep");
		// tema
		const th = themeOf(hub);
		pop.createDiv({ cls: "mp-ds-pop-lab", text: "Tampilan" });
		const seg = pop.createDiv({ cls: "mp-ds-seg", attr: { role: "radiogroup", "aria-label": "Mode tampilan" } });
		for (const [id, label, icon] of [["pro", "Otomatis", "monitor"], ["pro-light", "Terang", "sun"], ["pro-dark", "Gelap", "moon"]] as [MedProTheme, string, string][]) {
			const on = th === id || (id === "pro-dark" && th === "pro-amoled");
			const x = seg.createEl("button", { cls: "mp-ds-seg-b" + (on ? " is-on" : ""), attr: { role: "radio", "aria-checked": String(on), type: "button" } });
			setIcon(x.createSpan({ attr: { "aria-hidden": "true" } }), icon); x.createSpan({ text: label });
			x.onclick = () => { hub.plugin.applyTheme(id); close(); hub.renderPage(); };
		}
		// ukuran huruf
		pop.createDiv({ cls: "mp-ds-pop-lab", text: "Ukuran huruf" });
		const u = ui(hub.plugin), zk = narrow ? "fzHp" : "fz", put = () => { hub.plugin.requestSave(); hub.applyA11y(); };
		const s2 = pop.createDiv({ cls: "mp-ds-seg", attr: { role: "radiogroup", "aria-label": "Ukuran huruf" } });
		for (const [k, l] of [[1, "Normal"], [1.12, "Besar"], [1.25, "Sangat besar"]] as const) {
			const on = Math.abs(u[zk] - k) < .05;
			const x = s2.createEl("button", { cls: "mp-ds-seg-b" + (on ? " is-on" : ""), text: l, attr: { role: "radio", "aria-checked": String(on), type: "button" } });
			x.onclick = () => { u[zk] = k; put(); close(); openProfileMenu(hub, anchor, narrow); };
		}
		// mode kerja (7.x): susunan beranda & aksi cepat
		pop.createDiv({ cls: "mp-ds-pop-lab", text: "Mode kerja" });
		const s3 = pop.createDiv({ cls: "mp-ds-seg", attr: { role: "radiogroup", "aria-label": "Mode kerja" } });
		for (const [k, l, ic] of [["learn", "Belajar", "graduation-cap"], ["clinic", "Klinis", "stethoscope"]] as const) {
			const on = hub.mode === k; const x = s3.createEl("button", { cls: "mp-ds-seg-b" + (on ? " is-on" : ""), attr: { role: "radio", "aria-checked": String(on), type: "button" } });
			setIcon(x.createSpan({ attr: { "aria-hidden": "true" } }), ic); x.createSpan({ text: l }); x.onclick = () => { if (!on) setHomeMode(hub, k); close(); };
		}
		dsMenuItem(pop, { icon: "contrast", label: "Kontras tinggi", right: u.hc ? "Aktif" : "Mati", active: u.hc, on: () => { u.hc = !u.hc; put(); close(); } });
		const mo = u.anim !== "mati";
		dsMenuItem(pop, { icon: "sparkles", label: "Animasi", sub: "Kartu muncul bertahap, maskot bergerak", right: mo ? "Aktif" : "Mati", active: mo, on: () => { u.anim = mo ? "mati" : "penuh"; put(); close(); } });
		dsMenuItem(pop, { icon: u.privacy ? "eye" : "eye-off", label: "Mode privasi", sub: "Samarkan nama & No. RM pasien", right: u.privacy ? "Aktif" : "Mati", active: u.privacy, on: () => { hub.togglePrivacy(); close(); } });
		dsMenuItem(pop, { icon: hub.fullMode ? "minimize-2" : "maximize-2", label: hub.fullMode ? "Keluar layar penuh" : "Layar penuh", sub: "Sembunyikan bilah Obsidian saat MedPro aktif", active: hub.fullMode, on: () => { close(); hub.setFull(!hub.fullMode); } });
		pop.createDiv("mp-ds-pop-sep");
		if (narrow && hub.page !== "med") dsMenuItem(pop, { icon: "star", label: hub.isFav(hub.page) ? "Hapus halaman ini dari favorit" : "Tambahkan halaman ini ke favorit", active: hub.isFav(hub.page), on: () => { close(); hub.toggleFav(hub.page); hub.renderPage(); } });
		dsMenuItem(pop, { icon: "star", label: "Favorit saya", sub: "Penyakit, obat & alat tersimpan", on: () => { close(); hub.navigate("mfavorit"); } });
		dsMenuItem(pop, { icon: "sliders-horizontal", label: "Atur menu & profil kerja", on: () => { close(); hub.navigate("msetmenu"); } });
		dsMenuItem(pop, { icon: "palette", label: "Pusat tampilan", sub: "Huruf, kepadatan, navigasi, pintasan", on: () => { close(); hub.navigate("mtampilan"); } });
		dsMenuItem(pop, { icon: "settings", label: "Pengaturan MedPro", on: () => { close(); hub.plugin.openSettings(); } });
	}, "mp-pf-pop");
}
/** Ikon matahari/bulan sesuai mode yang tampil (untuk tombol cepat). */
export const modeIcon = (hub: HubView) => (isDarkNow(themeOf(hub)) ? "moon" : "sun");

// ---------------------------------------------------------------- aksi cepat & fokus ringkas (7.x, dengan komponen 5.13)
/** Menu aksi cepat (tombol + di bilah atas laptop). */
export function quickMenu(hub: HubView, anchor: HTMLElement) {
	dsPopover(hub.contentEl, anchor, (pop, close) => {
		pop.createDiv({ cls: "mp-ds-pop-lab", text: "Aksi cepat" });
		for (const a of actsFor(hub, 9)) { const it = dsMenuItem(pop, { icon: a.ic, label: a.t, sub: a.s, on: () => { close(); a.go(); } }); if (a.c) it.style.setProperty("--c", a.c); it.addClass("mp-qact"); }
		barisTampil(hub, pop, close);
	}, "mp-qact-pop");
}
/** Lembar aksi cepat di HP. */
export function openActions(hub: HubView) {
	dsDrawer(hub.contentEl, "Aksi cepat", (b, close) => {
		for (const a of actsFor(hub, 10)) { const it = dsMenuItem(b, { icon: a.ic, label: a.t, sub: a.s, on: () => { close(); a.go(); } }); if (a.c) it.style.setProperty("--c", a.c); it.addClass("mp-qact"); }
		barisTampil(hub, b, close);
	});
}
/** Tampilan berdampingan, tab, panel cepat, dan mode fokus: satu baris tombol kecil di bawah aksi cepat. */
function barisTampil(hub: HubView, host: HTMLElement, close: () => void) {
	const w = host.createDiv({ cls: "mp-qact-t", attr: { role: "group", "aria-label": "Tata layar" } });
	for (const a of tampilActs(hub)) { const b = w.createEl("button", { attr: { type: "button", title: a.s } }); setIcon(b.createSpan({ attr: { "aria-hidden": "true" } }), a.ic); b.createSpan({ text: a.t }); b.onclick = () => { close(); a.go(); }; }
}
/** Timer fokus ringkas: hanya tampil selama sesi berjalan. Ketuk = jeda/lanjut, klik kanan = halaman Fokus. */
export function pomoMini(hub: HubView, host: HTMLElement, narrow: boolean) {
	if (narrow && !pomo(hub.plugin).run) return; // HP: hanya selama sesi fokus berjalan
	const b = host.createEl("button", { cls: "mp-top-pm" + (narrow ? " is-hp" : ""), attr: { type: "button" } });
	const draw = () => {
		const r = pomo(hub.plugin).run; b.toggleClass("is-off", !r); if (!r) { b.empty(); return; }
		const paused = r.left !== undefined || !!r.waiting, left = r.waiting ? r.total : remaining(r);
		b.toggleClass("is-pause", paused); b.toggleClass("is-rest", r.phase !== "focus"); b.style.setProperty("--p", String(Math.max(0, Math.min(1, 1 - left / r.total))));
		const tx = b.querySelector(".mp-top-pmt"); if (tx) { tx.textContent = r.waiting ? "Siap" : mmss(left); return; }
		b.empty(); b.createSpan("mp-top-pmr"); b.createSpan({ cls: "mp-top-pmt", text: r.waiting ? "Siap" : mmss(left) });
		b.setAttr("aria-label", "Timer fokus — ketuk untuk jeda atau lanjut"); b.title = "Ketuk: jeda/lanjut · klik kanan: buka halaman Fokus";
	};
	draw(); const off = onPomo(() => { if (!b.isConnected) { off(); return; } draw(); }); saatLepas(b, off);
	b.onclick = () => (narrow ? hub.navigate("mpomodoro") : togglePomo(hub)); b.oncontextmenu = (e) => { e.preventDefault(); hub.navigate("mpomodoro"); };
}
