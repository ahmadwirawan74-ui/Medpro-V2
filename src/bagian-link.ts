/** MedPro 4.7 — tautan kecil dari alat Bagian ke halaman lain (tanpa impor melingkar). */
import type { HubView } from "./hub-view";
import { store } from "./kit";

/** Buka kalkulator skor klinis pada skor tertentu (grace, timi, chads, hasbled, qsofa, sofa, gbs, pesi, nihss, meld). */
export function openSkor(hub: HubView, id: string) {
	const st = store<{ id: string; meld: { b: number; i: number; c: number; na: number; hd: boolean } }>(hub, "skorsel", () => ({ id: "grace", meld: { b: 2, i: 1.5, c: 1.2, na: 133, hd: false } }));
	st.id = id; hub.plugin.requestSave(); hub.navigate("mskor");
}
