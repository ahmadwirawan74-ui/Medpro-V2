/**
 * MedPro 5.2 — daftar tema & cara memasangnya (atribut data-mp-theme + kelas body untuk modal/portal).
 * "pro" = design system Klinis yang ikut terang/gelap Obsidian; "pro-light"/"pro-dark" = paksa terang/gelap.
 * 5.4: tema lama (Biru Kaca, Modern gelap/terang, Klasik) dihapus agar plugin lebih ringan —
 *      pilihan lama yang tersimpan otomatis dipetakan ke tema Klinis terdekat (lihat normTheme).
 */
export type MedProTheme = "pro" | "pro-light" | "pro-dark";
export const DEFAULT_THEME: MedProTheme = "pro";
export const THEME_OPTIONS: [MedProTheme, string][] = [
	["pro", "Otomatis (ikut Obsidian)"],
	["pro-light", "Terang"],
	["pro-dark", "Gelap"],
];
/** Kelas body yang pernah dipakai (termasuk tema lama) — dibersihkan setiap kali tema dipasang. */
const BODY_CLASSES = ["mp-theme-modern-dark", "mp-theme-modern-light", "mp-theme-glass", "mp-theme-pro", "mp-theme-pro-dark", "mp-theme-pro-auto"];
/** 5.4: nilai tema apa pun (termasuk tema lama dari data lama) → tema Klinis. Gelap tetap gelap, terang tetap terang. */
export function normTheme(t: unknown): MedProTheme {
	if (t === "pro" || t === "pro-light" || t === "pro-dark") return t;
	if (t === "glass" || t === "modern-dark") return "pro-dark";
	if (t === "modern-light") return "pro-light";
	return DEFAULT_THEME;
}
/** Atribut root & kelas body untuk satu tema. */
export function themeAttr(th: unknown): { attr: MedProTheme; body: string[] } {
	const t = normTheme(th);
	return { attr: t, body: ["mp-theme-pro", ...(t === "pro-dark" ? ["mp-theme-pro-dark"] : t === "pro" ? ["mp-theme-pro-auto"] : [])] };
}
export function applyBodyTheme(th: unknown) {
	document.body.removeClass(...BODY_CLASSES);
	const r = themeAttr(th); if (r.body.length) document.body.addClass(...r.body);
}
/** Mode gelap yang sedang tampil (untuk ikon matahari/bulan). */
export function isDarkNow(th: unknown): boolean {
	const t = normTheme(th);
	if (t === "pro-dark") return true;
	if (t === "pro-light") return false;
	return document.body.hasClass("theme-dark");
}
