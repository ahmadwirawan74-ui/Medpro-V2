/**
 * MedPro 8 — preferensi tampilan (Pusat tampilan): tema, aksen, ukuran & jenis huruf, kepadatan, sudut, gerak,
 * lebar sidebar, navigasi bawah, pintasan, kontras, privasi, mode hemat. Disimpan di settings.ui (ikut data plugin),
 * kepadatan & ukuran huruf dipisah untuk layar lebar dan HP. Dipasang sebagai variabel CSS + kelas, tanpa memuat ulang.
 */
import type MedProPlugin from "../main";
import type { Page } from "../hub-view";
import { applyBodyTheme, normTheme } from "../theme";

export type Dens = "compact" | "balanced" | "comfy";
/** 8.0 Classic Reborn — varian tampilan yang sedang dipratinjau ("" = tampilan 7.7 saat ini). */
export type CrVariant = "" | "a" | "b" | "c";
export const CR_VARIANTS: CrVariant[] = ["a", "b", "c"];
export type BnavId = Page | "@cari" | "@aksi" | "@menu";
export type KeyId = "palet" | "cari" | "kembali" | "maju" | "tabBaru" | "tabTutup" | "tabPulih" | "tabKanan" | "tabKiri" | "beranda" | "pasien" | "fokus" | "sidebar" | "privasi";
export interface UiPrefs {
	v: 1; accent: string; fz: number; fzHp: number; font: "inter" | "sistem" | "obsidian"; dens: Dens; densHp: Dens; navW: number; rad: "tegas" | "normal" | "lembut";
	anim: "penuh" | "halus" | "mati"; toolbar: "lengkap" | "ringkas"; hc: boolean; privacy: boolean; hemat: boolean; tabs: "otomatis" | "selalu" | "mati"; bottom: BnavId[]; cr?: CrVariant; keys: Partial<Record<KeyId, string>>; preset: string;
}
export const ACCENTS: [string, string][] = [["#2563eb", "Biru"], ["#4f46e5", "Nila"], ["#0f766e", "Teal"], ["#04805a", "Zamrud"], ["#7c3aed", "Ungu"], ["#be185d", "Merah muda"], ["#c2410c", "Jingga"], ["#334155", "Grafit"]];
export const DEF_BOTTOM: BnavId[] = ["med", "@cari", "@aksi", "mfavorit", "@menu"];
export const DEF_KEYS: Record<KeyId, string> = { palet: "Mod+K", cari: "/", kembali: "Alt+ArrowLeft", maju: "Alt+ArrowRight", tabBaru: "Alt+T", tabTutup: "Alt+W", tabPulih: "Alt+Shift+T", tabKanan: "Alt+]", tabKiri: "Alt+[", beranda: "Alt+H", pasien: "Alt+P", fokus: "Alt+F", sidebar: "Alt+B", privasi: "Alt+Shift+P" };
export const KEY_LABEL: Record<KeyId, string> = { palet: "Palet perintah & pencarian", cari: "Cari cepat", kembali: "Kembali", maju: "Maju", tabBaru: "Tab baru", tabTutup: "Tutup tab", tabPulih: "Pulihkan tab yang ditutup", tabKanan: "Tab berikutnya", tabKiri: "Tab sebelumnya", beranda: "Ke Beranda", pasien: "Pasien aktif", fokus: "Mulai / jeda fokus", sidebar: "Ciutkan sidebar", privasi: "Mode privasi" };
const DEF: UiPrefs = { v: 1, accent: "#2563eb", fz: 1, fzHp: 1, font: "inter", dens: "compact", densHp: "comfy", navW: 236, rad: "normal", anim: "penuh", toolbar: "lengkap", hc: false, privacy: false, hemat: false, tabs: "otomatis", bottom: DEF_BOTTOM, keys: {}, preset: "" };
export const defPrefs = (): UiPrefs => ({ ...DEF, bottom: [...DEF_BOTTOM], keys: {} });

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
	const u = s.ui as UiPrefs; for (const k in DEF) if ((u as unknown as Record<string, unknown>)[k] === undefined) (u as unknown as Record<string, unknown>)[k] = (defPrefs() as unknown as Record<string, unknown>)[k];
	if (!Array.isArray(u.bottom) || !u.bottom.length) u.bottom = [...DEF_BOTTOM];
	return u;
}
const D_VAL: Record<Dens, string> = { compact: ".86", balanced: "1", comfy: "1.16" };
const R_VAL = { tegas: ".45", normal: "1", lembut: "1.4" } as const;
const A_VAL = { penuh: "1", halus: ".6", mati: "0" } as const;
const FONT = { inter: "", sistem: "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif", obsidian: "var(--font-interface-theme, system-ui), system-ui, sans-serif" } as const;
const VARS = ["--mp-fz", "--mp-d", "--mp-rz", "--mp-mz", "--mp-acc", "--mp-font", "--mp-nav-w"];
/** Pasang preferensi ke body (variabel) dan semua tampilan MedPro yang terbuka (kelas). */
export function applyPrefs(p: MedProPlugin, roots: HTMLElement[]) {
	const u = ui(p), b = document.body, narrow = roots.some((r) => r.hasClass("mp-narrow"));
	b.addClass("mp-ui"); applyBodyTheme(normTheme(p.data.settings.theme)); b.toggleClass("mp-hc", u.hc);
	const set = (k: string, v: string) => { if (v) b.style.setProperty(k, v); else b.style.removeProperty(k); };
	set("--mp-fz", String(narrow ? u.fzHp : u.fz)); set("--mp-d", D_VAL[narrow ? u.densHp : u.dens]); set("--mp-rz", R_VAL[u.rad]); set("--mp-mz", A_VAL[u.anim]);
	set("--mp-acc", u.accent === DEF.accent ? "" : u.accent); set("--mp-font", FONT[u.font]); set("--mp-nav-w", `${Math.max(200, Math.min(340, u.navW))}px`);
	for (const r of roots) {
		r.toggleClass("mp-no-motion", u.anim === "mati"); r.toggleClass("mp-privacy", u.privacy); r.toggleClass("mp-hemat", u.hemat); r.toggleClass("mp-bar-ringkas", u.toolbar === "ringkas");
		r.toggleClass("is-dark", b.hasClass("mp-dark"));
		// 8.0 Classic Reborn: kelas varian (pratinjau sampai desain dipilih)
		r.toggleClass("mp-cr", !!u.cr); for (const v of CR_VARIANTS) r.toggleClass("mp-cr-" + v, u.cr === v);
	}
}
/** Bersihkan semua jejak di body saat plugin dimatikan. */
export function clearPrefs() { const b = document.body; b.removeClass("mp-ui", "mp-dark", "mp-amoled", "mp-hc"); for (const v of VARS) b.style.removeProperty(v); }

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
	{ id: "mahasiswa", t: "Mahasiswa kedokteran", d: "Materi, flashcard dan kuis di depan; teks sedikit lebih besar.", icon: "toga", mode: "learn", home: "belajar", set: { dens: "balanced", fz: 1.04, bottom: ["med", "medpenyakit", "@aksi", "mflash", "@menu"] }, fav: ["medpenyakit", "medpf", "medanat", "mflash", "mlatihan"] },
	{ id: "koas", t: "Koas", d: "Bangsal dan belajar seimbang: pasien, follow-up, obat, kartu.", icon: "stetoskop", mode: "clinic", home: "koas", set: { dens: "compact", bottom: ["med", "mpasien", "@aksi", "medpenyakit", "@menu"] }, fav: ["medcppt", "medpenyakit", "medobat", "medpf", "mlogbook"] },
	{ id: "internsip", t: "Internsip", d: "Portofolio, rujuk atau tuntas, poli dan IGD.", icon: "dokumen", mode: "clinic", home: "fktp", set: { dens: "compact", bottom: ["med", "mpasien", "@aksi", "medobat", "@menu"] }, fav: ["minternsip", "mrujuk", "mpoli", "migd", "medresep"] },
	{ id: "umum", t: "Dokter umum", d: "Poli dan FKTP: pasien, resep, surat, ICD-10.", icon: "rs", mode: "clinic", home: "fktp", set: { dens: "compact", bottom: ["med", "mpoli", "@aksi", "medresep", "@menu"] }, fav: ["mpoli", "medresep", "medobat", "micd", "msurat"] },
	{ id: "igd", t: "Dokter IGD", d: "Kegawatan satu ketukan, kontras tegas, gerak minimal.", icon: "sirene", mode: "clinic", home: "igd", set: { dens: "balanced", anim: "halus", bottom: ["mgadar", "migd", "@aksi", "mdosis", "@menu"] }, fav: ["mgadar", "migd", "mdarurat", "mresus", "mdosis"] },
	{ id: "ujian", t: "Persiapan ujian", d: "Kuis, ulangan jatuh tempo, statistik dan fokus.", icon: "kuis", mode: "learn", home: "ukmppd", set: { dens: "balanced", bottom: ["med", "mlatihan", "@aksi", "mflash", "@menu"] }, fav: ["mlatihan", "mflash", "medpenyakit", "mkasus", "mpomodoro"] },
	{ id: "minimal", t: "Minimalis", d: "Hanya yang perlu: bilah ringkas, tanpa animasi.", icon: "tampilan", mode: "learn", home: "minimal", set: { dens: "compact", toolbar: "ringkas", anim: "halus", tabs: "mati", bottom: ["med", "@cari", "mfavorit", "@menu"] }, fav: [] },
	{ id: "mahir", t: "Pengguna mahir", d: "Paling padat: tab selalu tampil, sudut tegas, serba keyboard.", icon: "kalkulator", mode: "clinic", home: "koas", set: { dens: "compact", fz: .96, tabs: "selalu", rad: "tegas", bottom: ["med", "@cari", "@aksi", "mpasien", "@menu"] }, fav: ["medpenyakit", "medobat", "medresep", "medtools", "medcppt"] },
];
