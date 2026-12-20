/**
 * MedPro — daftar tema & cara memasangnya.
 * "pro" = ikut terang/gelap Obsidian; "pro-light"/"pro-dark" = paksa; "pro-amoled" = gelap dengan latar hitam pekat (8.0).
 * Nilai lama (Biru Kaca, Modern, Klasik) tetap dipetakan ke tema terdekat supaya data lama aman.
 */
export type MedProTheme = "pro" | "pro-light" | "pro-dark" | "pro-amoled";
export const DEFAULT_THEME: MedProTheme = "pro";
export const THEME_OPTIONS: [MedProTheme, string][] = [
	["pro", "Otomatis (ikut Obsidian)"],
	["pro-light", "Terang"],
	["pro-dark", "Gelap"],
	["pro-amoled", "AMOLED (hitam pekat)"],
];
/** Nilai tema apa pun (termasuk tema lama dari data lama) → tema sekarang. Gelap tetap gelap, terang tetap terang. */
export function normTheme(t: unknown): MedProTheme {
	if (t === "pro" || t === "pro-light" || t === "pro-dark" || t === "pro-amoled") return t;
	if (t === "glass" || t === "modern-dark") return "pro-dark";
	if (t === "modern-light") return "pro-light";
	return DEFAULT_THEME;
}
/** Mode gelap yang sedang tampil. */
export function isDarkNow(th: unknown): boolean {
	const t = normTheme(th);
	if (t === "pro-dark" || t === "pro-amoled") return true;
	if (t === "pro-light") return false;
	return document.body.hasClass("theme-dark");
}
/** Kelas body: dipakai token CSS untuk modal & lapisan di luar tab MedPro. Tidak mengubah tampilan Obsidian. */
export function applyBodyTheme(th: unknown) {
	const b = document.body, dark = isDarkNow(th);
	b.toggleClass("mp-dark", dark); b.toggleClass("mp-amoled", normTheme(th) === "pro-amoled");
}
/** Atribut tema untuk tab Pixel Clinic (game memakai gaya sendiri yang hanya mengenal otomatis/terang/gelap). */
export function themeAttr(th: unknown): { attr: "pro" | "pro-light" | "pro-dark" } { const t = normTheme(th); return { attr: t === "pro-amoled" ? "pro-dark" : t }; }
