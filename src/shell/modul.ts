/**
 * MedPro — identitas modul. Sumber tunggal warna, ikon, dan nama halaman adalah PAGES (src/hub-view.ts, nilai asli 5.13);
 * kelompok menu adalah PUSAT (src/pusat.ts) dan NAV_SECTIONS (src/ui/sidenav.ts). Berkas ini hanya jalan pintasnya
 * untuk modul 7.x supaya warna & ikon fitur baru selalu sama dengan sidebar, Pusat kerja, dan bilah atas.
 */
import type { Page } from "../hub-view";
import { PAGES } from "../hub-view";

/** Palet kategori 5.13 (nilai yang sudah dipakai PAGES & PUSAT). */
export const MOD = {
	blue: "#2563eb", indigo: "#4f46e5", emerald: "#059669", teal: "#0d9488", violet: "#7c3aed", cyan: "#0891b2", amber: "#f59e0b", slateblue: "#6366f1",
	rose: "#e11d48", red: "#dc2626", sky: "#0284c7", pink: "#db2777", purple: "#8b5cf6", lime: "#65a30d", turq: "#0f766e", orange: "#ea580c", green: "#16a34a", slate: "#475569",
} as const;
export type Hue = keyof typeof MOD;
export const modIcon = (pg: Page) => PAGES[pg]?.icon ?? "layout-grid";
export const modColor = (pg: Page): string => PAGES[pg]?.color ?? "#1f5fd6";
export const modName = (pg: Page): string => PAGES[pg]?.label ?? pg;
/** Halaman tempat elemen ini berada (dari kelas mp-page-*). */
export const pageIdOf = (el: HTMLElement): Page | undefined => /mp-page-(m\w+)/.exec(el.closest<HTMLElement>("[class*='mp-page-m']")?.className ?? "")?.[1] as Page | undefined;
