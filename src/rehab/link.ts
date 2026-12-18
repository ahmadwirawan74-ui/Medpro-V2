/** MedPro 7.0 — tautan ringan ke Rehab & Olahraga (tanpa impor berat agar tidak membentuk siklus modul). */
import type { HubView } from "../hub-view";
export const REHAB_LINK = { pending: "" };
/** Buka program rehab tertentu dari halaman lain (mis. halaman penyakit). */
export function openRehabFromLink(h: HubView, id: string) {
	REHAB_LINK.pending = id;
	if (h.page === "mrehab") h.renderPage(); else h.navigate("mrehab");
}
