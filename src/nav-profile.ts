/**
 * MedPro 2.5 — penataan menu agar ringkas: profil kerja (menu inti), sembunyikan menu, "sering dipakai" otomatis.
 * Prinsip: tidak ada fitur yang dihapus — yang jarang dipakai disimpan rapi, yang dibutuhkan selalu di depan.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { NAV, PAGES } from "./hub-view";
import { card, note, pageHead } from "./kit";

export interface Profile { id: string; emoji: string; label: string; desc: string; core: Page[] }
export const PROFILES: Profile[] = [
	{ id: "fktp", emoji: "🏥", label: "Dokter puskesmas/klinik", desc: "Pasien rawat jalan, resep, surat, BPJS/RME, kesmas", core: ["medcppt", "medresep", "medpenyakit", "medobat", "micd", "msurat", "mkeluhan", "mdosis", "medtools", "mrme", "mmtbs", "mposyandu"] },
	{ id: "igd", emoji: "🚑", label: "Dokter jaga IGD/bangsal", desc: "Kegawatdaruratan, skor, infus, antidot, catatan jaga", core: ["mdarurat", "mtriase", "medemerg", "medtox", "medcppt", "medjaga", "medtools", "mdosis", "medekg", "medlab", "mqr", "mtransfusi"] },
	{ id: "koas", emoji: "🎓", label: "Mahasiswa/koas/internsip", desc: "Belajar penyakit, PF/OSCE, patofisiologi, kasus, kuis", core: ["medpenyakit", "mpato", "mtanda", "medpf", "mkasus", "mskd", "medanat", "mprosedur", "mauskultasi", "medquiz", "mlogbook", "medobat"] },
	{ id: "spesialis", emoji: "🩺", label: "Semua fitur (tanpa penyaringan)", desc: "Tampilkan seluruh menu seperti sebelumnya", core: ["medpenyakit", "medobat", "medcppt", "medresep", "mdarurat", "mdosis", "medlab", "micd"] },
];
interface NavPrefs { profile?: string; hidden?: Page[]; usage?: Partial<Record<Page, number>>; compact?: boolean }
export function prefs(hub: HubView): Required<NavPrefs> {
	const d = hub.plugin.data as { navPrefs?: NavPrefs };
	d.navPrefs ??= {}; const p = d.navPrefs;
	p.hidden ??= []; p.usage ??= {}; p.compact ??= true; p.profile ??= "";
	p.hidden = p.hidden.filter((x) => PAGES[x]);
	return p as Required<NavPrefs>;
}
export const profileOf = (hub: HubView) => PROFILES.find((x) => x.id === prefs(hub).profile);
export const corePages = (hub: HubView): Page[] => (profileOf(hub) ?? PROFILES[3]).core.filter((x) => PAGES[x] && !isHidden(hub, x));
export const isHidden = (hub: HubView, pg: Page) => prefs(hub).hidden.includes(pg);
export function bumpUsage(hub: HubView, pg: Page) { if (pg === "med") return; const u = prefs(hub).usage; u[pg] = (u[pg] ?? 0) + 1; }
export function topUsed(hub: HubView, n: number, exclude: Page[] = []): Page[] {
	const u = prefs(hub).usage;
	return (Object.keys(u) as Page[]).filter((p) => PAGES[p] && !exclude.includes(p) && !isHidden(hub, p) && (u[p] ?? 0) >= 2).sort((a, b) => (u[b] ?? 0) - (u[a] ?? 0)).slice(0, n);
}
export function setProfile(hub: HubView, id: string) { prefs(hub).profile = id; hub.plugin.requestSave(); }

/** Kartu pilih profil (muncul sekali di beranda sampai dipilih). */
export function profilePicker(hub: HubView, el: HTMLElement, onDone: () => void) {
	const k = el.createDiv("mp-np-pick");
	k.createDiv({ cls: "mp-np-pick-t", text: "👋 Biar tidak bingung: Anda paling sering bekerja sebagai apa?" });
	k.createDiv({ cls: "mp-np-pick-s", text: "MedPro akan menaruh 12 menu yang paling Anda butuhkan di depan. Fitur lain tetap ada di kategori & pencarian. Bisa diubah kapan saja." });
	const g = k.createDiv("mp-np-grid");
	for (const p of PROFILES) {
		const b = g.createEl("button", { cls: "mp-np-opt" });
		b.createDiv({ cls: "mp-np-emo", text: p.emoji });
		b.createDiv({ cls: "mp-np-lab", text: p.label });
		b.createDiv({ cls: "mp-np-desc", text: p.desc });
		b.onclick = () => { setProfile(hub, p.id); onDone(); };
	}
}

/** Halaman "Atur menu". */
export function renderMenuSettings(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const P = prefs(hub);
	pageHead(el, { icon: "sliders-horizontal", title: "Atur menu", sub: "Pilih profil kerja dan sembunyikan menu yang tidak Anda pakai agar MedPro ringkas", color: "#475569" });
	const c1 = card(el, { title: "Profil kerja", icon: "user-round", sub: "Menentukan 12 menu inti di beranda & menu samping" });
	const g = c1.createDiv("mp-np-grid");
	for (const p of PROFILES) {
		const b = g.createEl("button", { cls: "mp-np-opt" + (P.profile === p.id ? " is-on" : "") });
		b.createDiv({ cls: "mp-np-emo", text: p.emoji }); b.createDiv({ cls: "mp-np-lab", text: p.label }); b.createDiv({ cls: "mp-np-desc", text: p.desc });
		b.onclick = () => { setProfile(hub, p.id); hub.refreshNav(); hub.renderPage(); };
	}
	const c2 = card(el, { title: "Tampilan menu samping", icon: "panel-left" });
	const tg = c2.createEl("label", { cls: "mp-np-tg" });
	const cb = tg.createEl("input", { type: "checkbox" }); cb.checked = P.compact;
	tg.createSpan({ text: " Mode ringkas — hanya tampilkan Menu inti, Favorit & Sering dipakai; kategori lengkap di balik tombol \"Semua kategori\"" });
	cb.onchange = () => { P.compact = cb.checked; hub.plugin.requestSave(); hub.refreshNav(); };
	const c3 = card(el, { title: `Sembunyikan menu (${P.hidden.length} disembunyikan)`, icon: "eye-off", sub: "Menu tersembunyi tidak muncul di beranda/menu, tetapi tetap bisa dicari" });
	for (const [grp, pages] of NAV) {
		if (!grp) continue;
		c3.createDiv({ cls: "mp-np-gh", text: grp });
		const w = c3.createDiv("mp-np-hide");
		for (const pg of pages) {
			const mt = PAGES[pg]; if (!mt || pg === "msetmenu") continue;
			const on = !P.hidden.includes(pg);
			const b = w.createEl("button", { cls: "mp-np-chip" + (on ? " is-on" : "") });
			setIcon(b.createSpan("mp-np-chip-ic"), on ? "eye" : "eye-off"); b.createSpan({ text: mt.label });
			b.onclick = () => { const i = P.hidden.indexOf(pg); if (i >= 0) P.hidden.splice(i, 1); else P.hidden.push(pg); hub.plugin.requestSave(); hub.refreshNav(); hub.renderPage(); };
		}
	}
	const r = el.createDiv("mp-k-row");
	const rs = r.createEl("button", { text: "Tampilkan semua menu lagi" }); rs.onclick = () => { P.hidden = []; hub.plugin.requestSave(); hub.refreshNav(); hub.renderPage(); };
	const ru = r.createEl("button", { text: "Reset 'sering dipakai'" }); ru.onclick = () => { P.usage = {}; hub.plugin.requestSave(); hub.renderPage(); };
	note(el, "Tips: ketik apa saja di kotak pencarian beranda (penyakit, obat, nama menu, keluhan) — cara tercepat menemukan fitur tanpa menghafal letaknya. Tekan Ctrl K di mana saja.", "blue");
}
