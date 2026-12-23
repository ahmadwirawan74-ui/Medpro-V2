/** Mode fokus membaca: menu, bilah atas, dan navigasi bawah disembunyikan sampai pengguna keluar (tombol, Esc, atau pindah halaman). */
import type { HubView } from "../hub-view";
import { dsBtn } from "./ds";

export function fokusBaca(hub: HubView) {
	const root = hub.contentEl; if (root.hasClass("mp-fokus")) { keluarFokus(hub); return; }
	root.addClass("mp-fokus"); const b = dsBtn(root, "Keluar mode fokus", { icon: "minimize-2", size: "sm", cls: "mp-fokus-x", on: () => keluarFokus(hub) }); b.type = "button";
	const key = (e: KeyboardEvent) => { if (!root.hasClass("mp-fokus")) { document.removeEventListener("keydown", key, true); return; } if (e.key === "Escape" && !root.querySelector(".mp-ds-drawer, .mp-ds-dialog, .mp-ds-pop")) { e.preventDefault(); e.stopPropagation(); document.removeEventListener("keydown", key, true); keluarFokus(hub); } };
	document.addEventListener("keydown", key, true);
}
export function keluarFokus(hub: HubView) { hub.contentEl.removeClass("mp-fokus"); hub.contentEl.querySelector(".mp-fokus-x")?.remove(); }
