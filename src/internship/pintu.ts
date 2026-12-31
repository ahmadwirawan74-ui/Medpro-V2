/** MedPro 11 — pintu kecil ke Internsip untuk modul lain. Hanya membaca apakah program sedang berjalan; modulnya baru dimuat saat dipakai. */
import type { HubView } from "../hub-view";
import { btn } from "../ui/kit8";
interface Tanda { siap?: number; arsip?: unknown; st?: unknown[] }
/** Benar bila internsip sudah disiapkan dan belum diarsipkan. Tombolnya tidak muncul untuk pengguna yang tidak memakainya. */
export const nsAktif = (h: HubView): boolean => { const n = (h.plugin.data.med as unknown as { x?: { internsip?: Tanda } } | undefined)?.x?.internsip; return !!n && !n.arsip && (!!n.siap || !!n.st?.length); };
export const nsBuka = (h: HubView, t: string, v = "", id = "") => void import("./layar").then((m) => m.keLayar(h, t, v, id));
/** Diagnosis dan tindakan satu pasien menjadi draf logbook, tanpa identitas. */
export const nsPasien = (h: HubView, pid: string) => void import("./rs").then((m) => m.catatPasien(h, pid));
export const nsCatat = (h: HubView) => void import("./ringkas").then((m) => m.tambahCepat(h));
/** Baris tautan pendek di halaman klinis. */
export function nsBaris(h: HubView, el: HTMLElement, L: [string, string, string, string][]) { if (!nsAktif(h)) return; const w = el.createDiv("mp-ns-luar"); w.createSpan({ text: "Internsip" }); for (const [l, ic, t, v] of L) btn(w, l, ic, () => (t === "+" ? nsCatat(h) : nsBuka(h, t, v)), "", { sm: true }); }
