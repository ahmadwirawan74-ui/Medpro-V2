/**
 * MedPro 5.2 — daftar tema & cara memasangnya (atribut data-mp-theme + kelas body untuk modal/portal).
 * "pro" = design system Klinis 5.2 yang ikut terang/gelap Obsidian; "pro-light"/"pro-dark" = paksa terang/gelap.
 * Tema lama tetap bisa dipilih: Biru Kaca, Modern gelap/terang, Klasik.
 */
export type MedProTheme = "pro" | "pro-light" | "pro-dark" | "classic" | "modern-dark" | "modern-light" | "glass";
export const DEFAULT_THEME: MedProTheme = "pro";
export const THEME_OPTIONS: [MedProTheme, string, boolean][] = [
	["pro", "Otomatis (ikut Obsidian)", true],
	["pro-light", "Terang", true],
	["pro-dark", "Gelap", true],
	["glass", "Biru Kaca (tema lama)", false],
	["modern-dark", "Modern — gelap (tema lama)", false],
	["modern-light", "Modern — terang (tema lama)", false],
	["classic", "Klasik (tema lama)", false],
];
const BODY_CLASSES = ["mp-theme-modern-dark", "mp-theme-modern-light", "mp-theme-glass", "mp-theme-pro", "mp-theme-pro-dark", "mp-theme-pro-auto"];
export const isPro = (t: MedProTheme | undefined) => !t || t === "pro" || t === "pro-light" || t === "pro-dark";
/** Atribut root & kelas body untuk satu tema. */
export function themeAttr(th: MedProTheme): { attr: string; glass: boolean; body: string[] } {
	if (isPro(th)) return { attr: th, glass: false, body: ["mp-theme-pro", ...(th === "pro-dark" ? ["mp-theme-pro-dark"] : th === "pro" ? ["mp-theme-pro-auto"] : [])] };
	const attr = th === "glass" ? "modern-dark" : th; // Biru Kaca = turunan Modern gelap + lapisan kaca
	return { attr, glass: th === "glass", body: th === "classic" ? [] : ["mp-theme-" + attr, ...(th === "glass" ? ["mp-theme-glass"] : [])] };
}
export function applyBodyTheme(th: MedProTheme) {
	document.body.removeClass(...BODY_CLASSES);
	const r = themeAttr(th); if (r.body.length) document.body.addClass(...r.body);
}
/** Mode gelap yang sedang tampil (untuk ikon matahari/bulan). */
export function isDarkNow(th: MedProTheme): boolean {
	if (th === "pro-dark" || th === "modern-dark" || th === "glass") return true;
	if (th === "pro-light" || th === "modern-light") return false;
	return document.body.hasClass("theme-dark");
}
