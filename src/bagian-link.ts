/** MedPro 8 — tautan kecil dari alat Bagian ke kalkulator (tanpa impor melingkar). */
import type { HubView } from "./hub-view";
import { openKalk } from "./kalk/ruang";

/** Buka skor klinis tertentu (grace, timi, chads, hasbled, qsofa, sofa, gbs, pesi, nihss, meld). */
export const openSkor = (hub: HubView, id: string) => openKalk(hub, id === "meld" ? "meld" : "s-" + id);
