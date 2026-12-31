/** Pintu ke komponen MedPro yang sudah ada, supaya modul baru tidak menulis ulang apa pun. */
import { isoDay } from "../kit";
export { catatJawab, gudang, keFlashcard, simpanTeks, simpanBiner, dariDataUrl, layarPenuh, tombolPenuh, putar, kurangGerak, geseran, chip, titik, Jejak, type HubView, type Page } from "../f9/dasar";
export { btn, ib, icon, tag, status, pane, seg, search, empty, ring, bars, radar, svg, type Tone } from "../ui/kit8";
export { dsConfirm, dsDrawer, dsMenuItem, dsPopover, dsPrompt, dsToast } from "../ui/ds";
export { gbr } from "../ui/gbr";
export { saatLepas } from "../ui/lepas";
export { tgl, clamp, esc } from "../kit";
export const isoHari = (t: number) => isoDay(new Date(t));
/** Gulir hanya daftarnya sampai butir terpilih terlihat. scrollIntoView ikut menggulir halaman, jadi tidak dipakai. */
export const gulirKe = (L: HTMLElement, sel = ".is-on", tengah = true) => { const b = L.querySelector<HTMLElement>(sel); if (!b) return; const r = b.getBoundingClientRect(), q = L.getBoundingClientRect(), y = r.top - q.top + L.scrollTop; if (!tengah && r.top >= q.top && r.bottom <= q.bottom) return; L.scrollTop = Math.max(0, y - (tengah ? (q.height - r.height) / 2 : 12)); };
/** Nama di tengah kalimat: hanya huruf pertama yang dikecilkan. Singkatan (EKG, TB, CPAP) dan nama yang diawali nama orang tetap. */
export const kecil = (s: string | undefined): string => (!s ? "" : /^(?:[A-Z]{2,}|[A-Z]\d|[A-Z]-|(?:Doppler|Bell|Stevens|Guillain|Kawasaki|Addison|Alzheimer|Parkinson|Marfan|Down|Turner|Crohn|Hirschsprung|Wilms|Meniere|Cushing|Graves|Hashimoto|Hodgkin|Kaposi|Paget|Raynaud|Reiter|Wernicke|Tourette|Asperger)\b)/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
