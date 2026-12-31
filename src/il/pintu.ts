/** Pintu masuk Alat Medis dari modul lain. Ringan: halaman dan model 3D baru dimuat saat dibuka. */
import type { HubView } from "../rl/dasar";
import { alat, namaAlat } from "./katalog";
import type { AsalRL } from "../rl/buka";
/** Id yang dipakai modul lain → id katalog. */
const LAIN: Record<string, string> = { ivcath: "abocath", laringoskop: "laring", infusset: "infus", kateter: "foley" };
export const idAlat = (id: string) => LAIN[id] ?? id;
export const bukaAlatId = (h: HubView, id: string, o: { cmp?: string[]; b?: string } = {}) => void import("./halaman").then((m) => m.bukaAlat(h, idAlat(id), o));
export const namaAlatId = (id: string): string => (alat(idAlat(id)) ? namaAlat(idAlat(id)) : "");
/** Latihan singkat untuk sekumpulan alat, dengan jalan pulang ke materi asal. */
export const latihAlat = (h: HubView, ids: string[], judul: string, asal?: AsalRL) => void import("./halaman").then((m) => m.latihAlat(h, ids.map(idAlat), judul, asal));
export const bukaSim = (h: HubView, id: string) => void import("./halaman").then((m) => m.bukaSim(h, id));
/** Simulator baki langsung pada satu set tindakan. */
export const bukaSetBaki = (h: HubView, set: string) => void import("./sim-baki").then((m) => { m.pilihSetB(h, set); bukaSim(h, "baki"); });
export const bukaSaku = (h: HubView) => void import("./saku").then((m) => m.laciSaku(h));
