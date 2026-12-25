/**
 * MedPro — satu tampilan (Klinis 5.13) dengan mode terang, gelap, dan ikut Obsidian.
 * "pro" = ikut terang/gelap Obsidian; "pro-light"/"pro-dark" = paksa terang/gelap; "pro-amoled" = mode gelap 5.13
 * dengan latar hitam pekat untuk layar OLED. Nilai lama (Biru Kaca, Modern, Klasik, dan gaya 6.x–8.x) dipetakan ke
 * mode terdekat supaya pilihan pengguna lama tetap aman.
 */
export type MedProTheme = "pro" | "pro-light" | "pro-dark" | "pro-amoled";
/** Pilihan untuk pengaturan & menu profil. */
export const THEME_OPTIONS: [MedProTheme, string][] = [
	["pro", "Otomatis (ikut Obsidian)"],
	["pro-light", "Terang"],
	["pro-dark", "Gelap"],
	["pro-amoled", "Gelap pekat (AMOLED)"],
];
export const DEFAULT_THEME: MedProTheme = "pro";
/** Kelas body yang pernah dipakai (termasuk tema lama) — dibersihkan setiap kali tema dipasang. */
const BODY_CLASSES = ["mp-theme-modern-dark", "mp-theme-modern-light", "mp-theme-glass", "mp-theme-pro", "mp-theme-pro-dark", "mp-theme-pro-auto", "mp-dark", "mp-amoled"];
/** Nilai tema apa pun (termasuk tema lama dari data lama) → mode sekarang. Gelap tetap gelap, terang tetap terang. */
export function normTheme(t: unknown): MedProTheme {
	if (t === "pro" || t === "pro-light" || t === "pro-dark" || t === "pro-amoled") return t;
	if (t === "glass" || t === "modern-dark") return "pro-dark";
	if (t === "modern-light") return "pro-light";
	return DEFAULT_THEME;
}
/** Atribut root & kelas body untuk satu mode. */
export function themeAttr(th: unknown): { attr: "pro" | "pro-light" | "pro-dark"; body: string[] } {
	const t = normTheme(th), attr = t === "pro-amoled" ? "pro-dark" : t;
	return { attr, body: ["mp-theme-pro", ...(attr === "pro-dark" ? ["mp-theme-pro-dark"] : attr === "pro" ? ["mp-theme-pro-auto"] : [])] };
}
/** Mode gelap yang sedang tampil (untuk ikon matahari/bulan). */
export function isDarkNow(th: unknown): boolean {
	const t = normTheme(th);
	if (t === "pro-dark" || t === "pro-amoled") return true;
	if (t === "pro") return document.body.hasClass("theme-dark");
	return false;
}
/** Kelas body: dipakai modal & lapisan di luar tab MedPro. Tidak mengubah tampilan Obsidian. */
export function applyBodyTheme(th: unknown) {
	// 10.0.1: hanya yang berbeda yang diubah. Melepas lalu memasang kelas yang sama pada body membuat gaya seluruh jendela Obsidian dihitung ulang.
	const mau = new Set(themeAttr(th).body); if (isDarkNow(th)) mau.add("mp-dark"); if (normTheme(th) === "pro-amoled") mau.add("mp-amoled");
	for (const k of new Set([...BODY_CLASSES, ...mau])) if (document.body.classList.contains(k) !== mau.has(k)) document.body.classList.toggle(k, mau.has(k));
}
export function clearBodyTheme() { document.body.removeClass(...BODY_CLASSES); }
