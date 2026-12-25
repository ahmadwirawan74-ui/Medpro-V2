/** Alat Pemeriksaan — kalibrasi per perangkat. Ukuran layar memakai simpanan "alat" yang sudah ada sejak 1.3 supaya kalibrasi lama tetap berlaku. */
import { store, type HubView } from "../../f9/dasar";
import { kunciDev, S, simpanS, type Profil } from "./simpan";
export const PPM_CSS = 96 / 25.4;
/** Kartu ID-1 (KTP, SIM, ATM). */
export const KARTU = { w: 85.6, h: 53.98 };
const kal = (hub: HubView) => store<{ cal: Record<string, number> }>(hub, "alat", () => ({ cal: {}, amsler: { od: [], os: [] }, hear: {}, pid: "" }) as never).cal;
/** Kalibrasi berlaku pada zoom peramban/Obsidian saat dibuat: devicePixelRatio ikut berubah ketika zoom berubah, sehingga kuncinya ikut berubah. */
export const terkalibrasi = (hub: HubView) => kal(hub)[kunciDev()] > 0;
export const ppm = (hub: HubView) => kal(hub)[kunciDev()] ?? PPM_CSS;
export const profil = (hub: HubView): Profil => (S(hub).prof[kunciDev()] ??= { w: window.screen.width, h: window.screen.height, dpr: window.devicePixelRatio });
export function simpanPpm(hub: HubView, v: number, cara: string) { kal(hub)[kunciDev()] = v; Object.assign(profil(hub), { ppm: v, t: Date.now(), cara }); simpanS(hub); }
export function hapusPpm(hub: HubView) { delete kal(hub)[kunciDev()]; const p = profil(hub); delete p.ppm; delete p.t; delete p.cara; simpanS(hub); }
/** Ada kalibrasi untuk layar yang sama tetapi skala atau zoomnya berbeda, atau layar diputar: minta kalibrasi ulang. */
export function perluUlang(hub: HubView): string | null { if (terkalibrasi(hub)) return null; const k = Object.keys(kal(hub)), w = window.screen.width, h = window.screen.height; if (k.some((x) => x.startsWith(`${h}x${w}@`))) return "Orientasi layar berubah sejak kalibrasi terakhir"; if (k.some((x) => x.startsWith(`${w}x${h}@`))) return "Skala tampilan atau zoom berubah sejak kalibrasi terakhir"; return k.length ? "Resolusi layar ini belum pernah dikalibrasi" : null; }
export const semuaKal = (hub: HubView) => Object.entries(kal(hub));
/** Kerapatan mustahil (di bawah 2 atau di atas 15 px CSS/mm) ditolak: hampir pasti salah geser. */
export const ppmSah = (v: number) => isFinite(v) && v >= 2 && v <= 15;
/** Pengali zoom tampilan MedPro (ukuran teks) pada sebuah elemen: ukuran fisik harus dibagi angka ini. */
export const zoomEl = (el: HTMLElement) => { const w = el.offsetWidth; const r = w ? el.getBoundingClientRect().width / w : 1; return r > .4 && r < 3 ? r : 1; };
