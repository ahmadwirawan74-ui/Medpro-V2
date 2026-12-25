/** Mengumpulkan semua widget ke registri. */
import type { HubView } from "../hub-view";
import { daftarkan, reg } from "./core/daftar";
import { widgetLama } from "./lama";
import { UTAMA } from "./utama/semua";
import { DUKUNG } from "./dukung/semua";
export function siapWidget(h: HubView) { if (reg().size) return; daftarkan(...UTAMA, ...DUKUNG, ...widgetLama(h)); }
