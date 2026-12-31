/** MedPro — Surgical Skills Lab: latihan menjahit 3D, teknik, simpul, benang, kemajuan, serta atlas instrumen dan meja persiapan yang sudah ada. */
import { renderSk, type TabSk } from "../sk/halaman";
import { kepala, tabs, type HubView } from "./dasar";
import { setTab, tabOf } from "./galeri";
import { tabAlat } from "./alatlas"; import { tabMeja } from "./meja";
const SK: TabSk[] = ["jahit", "teknik", "simpul", "benang", "maju"];
export function renderBedahlab(hub: HubView, el0: HTMLElement) { const el = el0.createDiv("mp-9-tumpuk"), t = tabOf(hub, "mbedahlab", "jahit"); kepala(hub, el, "mbedahlab", { tab: t }); tabs(el, [{ id: "jahit", label: "Latihan", icon: "spline" }, { id: "teknik", label: "Teknik", icon: "layout-grid" }, { id: "simpul", label: "Simpul", icon: "infinity" }, { id: "benang", label: "Benang", icon: "package" }, { id: "maju", label: "Kemajuan", icon: "chart-line" }, { id: "alat", label: "Instrumen", icon: "scissors" }, { id: "meja", label: "Persiapan", icon: "briefcase-medical" }], t, (v) => { setTab(hub, "mbedahlab", v); hub.renderPage(); }); if (t === "alat") tabAlat(hub, el); else if (t === "meja") tabMeja(hub, el); else renderSk(hub, el, SK.includes(t as TabSk) ? (t as TabSk) : "jahit"); }
