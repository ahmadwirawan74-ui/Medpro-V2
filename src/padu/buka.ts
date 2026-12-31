/** MedPro 10.1 — membuka satu butir peta navigasi, sampai ke bagian yang tepat di dalam halamannya. Semua pintasan memakai pelaksana yang sudah ada. */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { setTab } from "../f9/galeri";
import { setHubTab } from "../tab-hub";
import type { Butir } from "./peta";
import { PUSAT_LAMA } from "./peta";
import { openPusat } from "../pusat";

/** `jenis:bagian` pada peta diterjemahkan di sini. Bagian yang tidak dikenal tetap membuka halamannya. */
export function bukaBagian(hub: HubView, p: Page, ke = ""): void {
	const [j, b] = ke.split(":");
	switch (j) {
		case "": break;
		case "rawat": case "gizi": case "igd": case "poli": case "intern": case "dosis": case "resus": setHubTab(hub, j, b); break;
		case "nalar": setTab(hub, "mnalar", b); break;
		case "cerdas": setTab(hub, "mcerdas", b); break;
		case "obataman": setTab(hub, "mobataman", b); break;
		case "rehab": void import("../rehab/studio/inti").then((m) => m.pergi9(hub, { b: b as never })); return;
		case "kalk": void import("../kalk/ruang").then((m) => { if (b === "cairan") { void import("../f-kalk").then((k) => { k.setKalkTab(hub, "cairan"); hub.navigate("medtools"); }); } else m.openKalk(hub, b); }); return;
		case "periksa": void import("../instruments/ui/umum").then((m) => { Object.assign(m.N, { v: "beranda", id: "", q: "", mode: "semua", kat: b }); hub.navigate("malat"); }); return;
		case "dz": void import("../dz/keadaan").then((m) => m.openDiseaseSys(hub, b)); return;
		case "bagian": void import("../bagian").then((m) => m.openBagian(hub, b)); return;
		case "hari": case "tugas": case "jadwal": case "jaga": void import("../kal/ui/aksi").then((m) => m.aksi(hub, j)); return;
	}
	if (hub.page === p) { hub.scrollTopNext = true; hub.renderPage(); } else hub.navigate(p);
}
/** Buka satu hasil alat pemeriksaan yang tersimpan. */
export const bukaHasilAlat = (hub: HubView, alat: string, id: string): void => void import("../instruments/ui/umum").then((m) => { Object.assign(m.N, { v: "riwayat", id: alat, r: id, r2: "" }); hub.navigate("malat"); });
export const bukaButir = (hub: HubView, b: Butir): void => bukaBagian(hub, b.p, b.ke);
/** Kelompok atau salah satu bagiannya; nomor pusat lama tetap dikenali. */
export function bukaKelompok(hub: HubView, id: string, sub = ""): void { const l = PUSAT_LAMA[id]; if (l && !["belajar"].includes(id)) { openPusat(hub, l[0], l[1]); return; } openPusat(hub, id, sub); }
export const namaButir = (b: Butir): string => b.t ?? PAGES[b.p]?.label ?? b.p;
export const ikonButir = (b: Butir): string => b.ic ?? PAGES[b.p]?.icon ?? "layout-grid";
