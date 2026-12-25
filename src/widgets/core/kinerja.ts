/** Mode performa Beranda: laju bingkai, kerapatan kanvas, partikel, dan selang segar. */
import { Platform } from "obsidian";
import type { HubView } from "../../hub-view";
import { ui } from "../../shell/prefs";
export type Perf = "tinggi" | "seimbang" | "hemat" | "tenang" | "ringan";
export interface Setelan { fps: number; dpr: number; partikel: number; gerak: 0 | 1 | 2; segar: number; gl: boolean; serentak: number }
export const PERF: Record<Perf, [string, string, Setelan]> = {
	tinggi: ["Kualitas tinggi", "60 bingkai per detik dan gambar paling tajam", { fps: 60, dpr: 2, partikel: 1, gerak: 2, segar: 1, gl: true, serentak: 8 }],
	seimbang: ["Seimbang", "Halus, tetapi tidak boros", { fps: 30, dpr: 1.5, partikel: .6, gerak: 2, segar: 1, gl: true, serentak: 6 }],
	hemat: ["Hemat baterai", "Animasi pelan dan data disegarkan lebih jarang", { fps: 12, dpr: 1.25, partikel: .3, gerak: 1, segar: 2, gl: true, serentak: 4 }],
	tenang: ["Gerak minimal", "Tanpa animasi berulang", { fps: 1, dpr: 1.5, partikel: 0, gerak: 0, segar: 1, gl: true, serentak: 6 }],
	ringan: ["Perangkat ringan", "Model 3D dan peta baru dimuat setelah diketuk", { fps: 10, dpr: 1, partikel: .2, gerak: 1, segar: 2, gl: false, serentak: 3 }],
};
/** Baterai 20% ke bawah dan tidak sedang diisi: mode otomatis pindah ke Hemat baterai. Tidak semua perangkat memberi tahu baterainya. */
type Bat = { level: number; charging: boolean; addEventListener(j: string, f: () => void): void }; let BAT: { level: number; charging: boolean } | null = null, diminta = false; const BL = new Set<() => void>(), lemah = () => !!BAT && !BAT.charging && BAT.level <= .2; export const saatBaterai = (f: () => void): (() => void) => { BL.add(f); return () => { BL.delete(f); }; };
const baterai = () => { if (diminta) return; diminta = true; const n = navigator as unknown as { getBattery?: () => Promise<Bat> }; if (!n.getBattery) return; void n.getBattery().then((b) => { const s = () => { const a = lemah(); BAT = { level: b.level, charging: b.charging }; if (a !== lemah()) for (const g of [...BL]) g(); }; s(); b.addEventListener("levelchange", s); b.addEventListener("chargingchange", s); }).catch(() => undefined); };
const tenang = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Pilihan otomatis dari setelan gerak perangkat, mode hemat MedPro, baterai, memori, dan jenis perangkat. */
export function perfOtomatis(h: HubView): Perf { const u = ui(h.plugin); if (tenang() || u.anim === "mati") return "tenang"; if (u.hemat) return "ringan"; baterai(); if (lemah()) return "hemat"; const n = navigator as { deviceMemory?: number; hardwareConcurrency?: number }; if (Platform.isMobile && ((n.deviceMemory ?? 4) <= 2 || (n.hardwareConcurrency ?? 8) <= 4)) return "ringan"; return "seimbang"; }
export const perfKini = (h: HubView, p: Perf | "auto"): { id: Perf; s: Setelan } => { const id = p === "auto" ? perfOtomatis(h) : p, s = PERF[id][2]; return { id, s: tenang() && s.gerak ? { ...s, gerak: 0, fps: 1, partikel: 0 } : s }; };
