/** MedPro 10.1 — jembatan kecil ke aksi yang sudah ada, supaya modul padu tidak saling mengimpor lewat palet. */
import type { HubView } from "../hub-view";
import { togglePomo } from "../shell/actions";
export const sakelarPomo = (hub: HubView) => { togglePomo(hub); hub.renderPage(); };
