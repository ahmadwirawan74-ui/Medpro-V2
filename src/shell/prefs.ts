/**
 * MedPro — preferensi tampilan (halaman Pusat tampilan): ukuran & jenis huruf, kepadatan, gerak,
 * lebar sidebar, navigasi bawah, pintasan, kontras, privasi, mode hemat. Disimpan di settings.ui (ikut data plugin);
 * ukuran huruf & kepadatan dipisah untuk layar lebar dan HP. Nilai bawaan = tampilan 5.13 apa adanya: variabel CSS
 * hanya dipasang bila pengguna mengubahnya. Warna aksen & bentuk sudut mengikuti 5.13 (pilihan 7.x disimpan di `lama`).
 */
import type MedProPlugin from "../main";
import type { Page } from "../hub-view";
import { siar } from "../padu/peristiwa";
import { applyBodyTheme, clearBodyTheme, isDarkNow, normTheme, themeAttr } from "../theme";

export type Dens = "compact" | "balanced" | "comfy";
export type BnavId = Page | "@cari" | "@aksi" | "@menu" | "@klinis" | "@referensi" | "@alat" | "@belajar" | "@sehat" | "@kerja";
export type KeyId = "palet" | "cari" | "kembali" | "maju" | "tabBaru" | "tabTutup" | "tabPulih" | "tabKanan" | "tabKiri" | "beranda" | "pasien" | "fokus" | "sidebar" | "privasi" | "panel";
export interface UiPrefs {
	v: number; fz: number; fzHp: number; font: "inter" | "sistem" | "obsidian"; dens: Dens; densHp: Dens; navW: number;
	anim: "penuh" | "halus" | "mati"; toolbar: "lengkap" | "ringkas"; hc: boolean; privacy: boolean; hemat: boolean; tabs: "otomatis" | "selalu" | "mati";
	/** Slot navigasi bawah HP pilihan pengguna; kosong = susunan bawaan (Beranda, Klinis, Cari, Referensi, Lainnya). */ bottom: BnavId[]; keys: Partial<Record<KeyId, string>>; preset: string;
	/** 11.0: tombol satu tangan di HP; kosong berarti mati. */ raih: "" | "kanan" | "kiri";
	/** Setelan 7.x–8.x sebelum dipindahkan ke tampilan 5.13 (bisa dipulihkan). */ lama?: Record<string, unknown>;
}
export const DEF_KEYS: Record<KeyId, string> = { palet: "Mod+K", cari: "/", kembali: "Alt+ArrowLeft", maju: "Alt+ArrowRight", tabBaru: "Alt+T", tabTutup: "Alt+W", tabPulih: "Alt+Shift+T", tabKanan: "Alt+]", tabKiri: "Alt+[", beranda: "Alt+H", pasien: "Alt+P", fokus: "Alt+F", sidebar: "Alt+B", privasi: "Alt+Shift+P", panel: "Alt+S" };
export const KEY_LABEL: Record<KeyId, string> = { palet: "Pencarian & perintah", cari: "Cari cepat", kembali: "Kembali", maju: "Maju", tabBaru: "Tab baru", tabTutup: "Tutup tab", tabPulih: "Pulihkan tab yang ditutup", tabKanan: "Tab berikutnya", tabKiri: "Tab sebelumnya", beranda: "Ke Beranda", pasien: "Pasien aktif", fokus: "Mulai / jeda fokus", sidebar: "Ciutkan sidebar", privasi: "Mode privasi", panel: "Panel cepat" };
const DEF: UiPrefs = { v: 2, fz: 1, fzHp: 1, font: "inter", dens: "balanced", densHp: "balanced", navW: 252, anim: "penuh", toolbar: "lengkap", hc: false, privacy: false, hemat: false, tabs: "otomatis", bottom: [], keys: {}, preset: "", raih: "" };
export const defPrefs = (): UiPrefs => ({ ...DEF, bottom: [], keys: {} });

/** Navigasi bawah bawaan 7.x (termasuk milik preset peran) — bukan pilihan pribadi, jadi kembali ke susunan 5.13. */
const OLD_BOTTOM = new Set(["med,@cari,@aksi,mfavorit,@menu", "med,medpenyakit,@aksi,mflash,@menu", "med,mpasien,@aksi,medpenyakit,@menu", "med,mpasien,@aksi,medobat,@menu", "med,mpoli,@aksi,medresep,@menu", "mgadar,migd,@aksi,mdosis,@menu", "med,mlatihan,@aksi,mflash,@menu", "med,@cari,mfavorit,@menu", "med,@cari,@aksi,mpasien,@menu"]);
/** 7.x/8.x → 5.13: nilai BAWAAN lama dipindahkan ke nilai 5.13; pilihan pribadi (huruf, kepadatan, navigasi, pintasan) tetap dipakai. Nilai lama disimpan di `lama`. */
function toClassic(u: UiPrefs) {
	const o = u as unknown as Record<string, unknown>;
	u.lama = { accent: o.accent, rad: o.rad, dens: o.dens, densHp: o.densHp, navW: o.navW, bottom: o.bottom, cr: o.cr, v: o.v };
	if (u.dens === "compact") u.dens = "balanced";
	if (u.densHp === "comfy") u.densHp = "balanced";
	if (u.navW === 236) u.navW = 252;
	if (Array.isArray(u.bottom) && OLD_BOTTOM.has(u.bottom.join())) u.bottom = [];
	delete o.cr; delete o.accent; delete o.rad; u.v = 2;
}
export function ui(p: MedProPlugin): UiPrefs {
	const s = p.data.settings as { ui?: Partial<UiPrefs> };
	if (!s.ui) {
		const u = defPrefs();
		// pilihan lama per perangkat (ukuran huruf, kontras, animasi) ikut dipindahkan sekali
		try {
			const ls = (k: string) => p.app.loadLocalStorage(k) as unknown;
			const z = ls("medpro-a11y-size"); if (z === "big") u.fz = u.fzHp = 1.12; if (z === "xl") u.fz = u.fzHp = 1.25;
			if (ls("medpro-a11y-hc")) u.hc = true;
			if (ls("medpro-motion") === "off") u.anim = "mati";
		} catch { /* penyimpanan lokal tidak tersedia */ }
		s.ui = u;
	}
	const u = s.ui as UiPrefs;
	if ((u.v ?? 1) < 2) { toClassic(u); p.requestSave?.(); }
	for (const k in DEF) if ((u as unknown as Record<string, unknown>)[k] === undefined) (u as unknown as Record<string, unknown>)[k] = (defPrefs() as unknown as Record<string, unknown>)[k];
	if (!Array.isArray(u.bottom)) u.bottom = [];
	return u;
}
const D_VAL: Record<Dens, number> = { compact: .84, balanced: 1, comfy: 1.16 };
const FONT = { inter: "", sistem: "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif", obsidian: "var(--font-interface-theme, system-ui), system-ui, sans-serif" } as const;
const SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as Record<string, number>;
/** Variabel untuk satu setelan (kosong = nilai asli 5.13). */
export function prefVars(u: UiPrefs, narrow: boolean): Record<string, string> {
	const v: Record<string, string> = {}, fz = narrow ? u.fzHp : u.fz, d = D_VAL[narrow ? u.densHp : u.dens];
	v["--mp-fz"] = fz !== 1 ? String(fz) : ""; v["--mp-d"] = d !== 1 ? String(d) : "";
	for (const k in SP) v["--ds-s" + k] = d !== 1 ? `${Math.round(SP[k] * d)}px` : "";
	v["--ds-nav-w"] = u.navW !== DEF.navW ? `${Math.max(200, Math.min(340, u.navW))}px` : ""; v["--ds-font"] = FONT[u.font];
	for (const [k, t] of [["1", 120], ["2", 180], ["3", 260]] as const) v["--ds-t" + k] = u.anim === "halus" ? `${Math.round(t * .6)}ms` : "";
	return v;
}
export const zoomOf = (u: UiPrefs, narrow: boolean) => (narrow ? u.fzHp : u.fz);
let SIDIK = "";
/** Pasang preferensi ke semua tampilan MedPro yang terbuka, tanpa memuat ulang halaman. */
export function applyPrefs(p: MedProPlugin, roots: HTMLElement[]) {
	const u = ui(p), b = document.body, th = normTheme(p.data.settings.theme);
	applyBodyTheme(th); b.addClass("mp-ui"); b.toggleClass("mp-hc", u.hc); const q = JSON.stringify([u, th]); if (SIDIK && q !== SIDIK) siar("preferences:changed", { k: "tampilan" }); SIDIK = q;
	for (const r of roots) {
		const narrow = r.hasClass("mp-narrow"), V = prefVars(u, narrow);
		for (const k in V) { const l = r.style.getPropertyValue(k); if (V[k]) { if (l !== V[k]) r.style.setProperty(k, V[k]); } else if (l) r.style.removeProperty(k); }
		if (r.dataset.mpTheme !== themeAttr(th).attr) r.dataset.mpTheme = themeAttr(th).attr; r.removeClass("mp-glass");
		r.toggleClass("mp-amoled", th === "pro-amoled"); r.toggleClass("is-dark", isDarkNow(th));
		r.toggleClass("mp-fzoom", zoomOf(u, narrow) !== 1);
		r.toggleClass("mp-dens-compact", (narrow ? u.densHp : u.dens) === "compact"); r.toggleClass("mp-dens-comfy", (narrow ? u.densHp : u.dens) === "comfy");
		r.toggleClass("mp-a11y-hc", u.hc); r.toggleClass("mp-no-motion", u.anim === "mati"); r.toggleClass("mp-privacy", u.privacy); r.toggleClass("mp-hemat", u.hemat); r.toggleClass("mp-bar-ringkas", u.toolbar === "ringkas");
	}
}
/** Bersihkan semua jejak di body saat plugin dimatikan. */
export function clearPrefs() { clearBodyTheme(); document.body.removeClass("mp-ui", "mp-hc"); }

// ---------------------------------------------------------------- pintasan
const isMac = () => /mac/i.test(navigator.platform ?? "");
export const keyOf = (p: MedProPlugin, id: KeyId) => ui(p).keys[id] ?? DEF_KEYS[id];
/** "Mod+K" → "Ctrl K" / "⌘ K" untuk ditampilkan. */
export function keyText(k: string): string[] {
	return k.split("+").map((x) => (x === "Mod" ? (isMac() ? "⌘" : "Ctrl") : x === "Alt" ? (isMac() ? "⌥" : "Alt") : x === "ArrowLeft" ? "←" : x === "ArrowRight" ? "→" : x === "ArrowUp" ? "↑" : x === "ArrowDown" ? "↓" : x));
}
/** Nama baku dari peristiwa keyboard, mis. "Mod+Shift+P". Huruf memakai e.code supaya Alt di macOS tetap terbaca. */
export function keyFrom(e: KeyboardEvent): string {
	const m: string[] = []; if (e.ctrlKey || e.metaKey) m.push("Mod"); if (e.altKey) m.push("Alt");
	let k = e.key; const c = /^Key([A-Z])$/.exec(e.code ?? ""); const d = /^Digit(\d)$/.exec(e.code ?? "");
	if (c && (e.altKey || e.ctrlKey || e.metaKey)) k = c[1]; else if (d && e.altKey) k = d[1]; else if (e.code === "BracketLeft" && e.altKey) k = "["; else if (e.code === "BracketRight" && e.altKey) k = "]"; else if (k.length === 1) k = k.toUpperCase();
	if (e.shiftKey && (k.length > 1 || /[A-Z0-9]/.test(k))) m.push("Shift");
	return [...m, k].join("+");
}

// ---------------------------------------------------------------- preset peran
export interface UiPreset { id: string; t: string; d: string; icon: string; mode: "learn" | "clinic"; home: string; set: Partial<UiPrefs>; fav: Page[] }
export const UI_PRESETS: UiPreset[] = [
	{ id: "mahasiswa", t: "Mahasiswa kedokteran", d: "Materi, flashcard dan kuis di depan; teks sedikit lebih besar.", icon: "toga", mode: "learn", home: "belajar", set: { dens: "balanced", fz: 1.04, bottom: ["med", "medpenyakit", "@cari", "mflash", "@menu"] }, fav: ["medpenyakit", "medpf", "medanat", "mflash", "mlatihan"] },
	{ id: "koas", t: "Koas", d: "Bangsal dan belajar seimbang: pasien, follow-up, obat, kartu.", icon: "stetoskop", mode: "clinic", home: "koas", set: { dens: "balanced", bottom: ["med", "mpasien", "@aksi", "medpenyakit", "@menu"] }, fav: ["medcppt", "medpenyakit", "medobat", "medpf", "mlogbook"] },
	{ id: "internsip", t: "Internsip", d: "Portofolio, rujuk atau tuntas, poli dan IGD.", icon: "dokumen", mode: "clinic", home: "fktp", set: { dens: "balanced", bottom: ["med", "mpasien", "@aksi", "medobat", "@menu"] }, fav: ["minternsip", "mrujuk", "mpoli", "migd", "medresep"] },
	{ id: "umum", t: "Dokter umum", d: "Poli dan FKTP: pasien, resep, surat, ICD-10.", icon: "rs", mode: "clinic", home: "fktp", set: { dens: "balanced", bottom: ["med", "mpoli", "@aksi", "medresep", "@menu"] }, fav: ["mpoli", "medresep", "medobat", "micd", "msurat"] },
	{ id: "igd", t: "Dokter IGD", d: "Kegawatan satu ketukan, kontras tegas, gerak minimal.", icon: "sirene", mode: "clinic", home: "igd", set: { dens: "balanced", anim: "halus", bottom: ["mgadar", "migd", "@aksi", "mdosis", "@menu"] }, fav: ["mgadar", "migd", "mdarurat", "mresus", "mdosis"] },
	{ id: "ujian", t: "Persiapan ujian", d: "Kuis, ulangan jatuh tempo, statistik dan fokus.", icon: "kuis", mode: "learn", home: "ukmppd", set: { dens: "balanced", bottom: ["med", "mlatihan", "@aksi", "mflash", "@menu"] }, fav: ["mlatihan", "mflash", "medpenyakit", "mkasus", "mpomodoro"] },
	{ id: "minimal", t: "Minimalis", d: "Hanya yang perlu: bilah ringkas, tanpa animasi.", icon: "tampilan", mode: "learn", home: "minimal", set: { dens: "balanced", toolbar: "ringkas", anim: "halus", tabs: "mati", bottom: ["med", "@cari", "mfavorit", "@menu"] }, fav: [] },
	{ id: "mahir", t: "Pengguna mahir", d: "Paling padat: tab selalu tampil, serba keyboard.", icon: "kalkulator", mode: "clinic", home: "koas", set: { dens: "compact", fz: .96, tabs: "selalu", bottom: ["med", "@cari", "@aksi", "mpasien", "@menu"] }, fav: ["medpenyakit", "medobat", "medresep", "medtools", "medcppt"] },
];
