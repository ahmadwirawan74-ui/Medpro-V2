/** MedPro 9 — Lab tindakan: jahit (41), instrumen (42), meja alat (45). */
import { kepala, tabs, type HubView } from "./dasar";
import { setTab, tabOf } from "./galeri";
import { tabAlat } from "./alatlas"; import { tabJahit } from "./jahit"; import { tabMeja } from "./meja";
export function renderBedahlab(hub: HubView, el0: HTMLElement) { const el = el0.createDiv("mp-9-tumpuk"), t = tabOf(hub, "mbedahlab", "jahit"); kepala(hub, el, "mbedahlab", { tab: t }); tabs(el, [{ id: "jahit", label: "Jahit luka", icon: "spline" }, { id: "alat", label: "Instrumen", icon: "scissors" }, { id: "meja", label: "Persiapan tindakan", icon: "briefcase-medical" }], t, (v) => { setTab(hub, "mbedahlab", v); hub.renderPage(); }); (t === "alat" ? tabAlat : t === "meja" ? tabMeja : tabJahit)(hub, el); }
