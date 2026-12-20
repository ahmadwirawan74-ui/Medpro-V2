/** MedPro 8 — mode kerja Belajar/Klinis: mengatur urutan menu, beranda & aksi cepat. Disimpan per perangkat. */
import type { HubView } from "../hub-view";
export type WorkMode = "learn" | "clinic";
const KEY = "medpro-6-space"; // kunci lama dipertahankan agar pilihan pengguna tidak hilang
export const homeMode = (h: HubView): WorkMode => { try { return h.app.loadLocalStorage(KEY) === "clinic" ? "clinic" : "learn"; } catch { return "learn"; } };
export function setHomeMode(h: HubView, m: WorkMode) { try { h.app.saveLocalStorage(KEY, m); } catch { /* */ } h.modeChanged(); }
