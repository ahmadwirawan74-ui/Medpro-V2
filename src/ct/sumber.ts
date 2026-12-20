/** MedPro 8 — penyedia ringkasan antarmodul: tiap modul mendaftarkan cara meringkas data pasien miliknya, dipakai laporan klinis & ronde. */
import type { HubView } from "../hub-view";
export interface Ringkas { t: string; /** kapan datanya diambil */ pada: number }
export const PENYEDIA = new Map<string, (hub: HubView, pid: string) => Ringkas | null>();
