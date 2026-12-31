/** MedPro 11 — sumber bahan presentasi dari laporan kasus, mini project, dan penyuluhan. Dipisah supaya modul presentasi tidak saling memanggil dengan ketiganya. */
import type { HubView } from "../hub-view";
import { daftarX } from "./inti";
import { sajianKasus, type KasusL } from "./kasus";
import { sajianPromo, type Promo } from "./promosi";
import { sajianProyek, type Proyek } from "./proyek";
import type { SalE } from "./sajian";
export const bahanSajian = (h: HubView): { src: string; t: string; s: string; buat: () => SalE[] }[] => [...daftarX<KasusL>(h, "kasus").map((k) => ({ src: "kasus:" + k.id, t: k.judul || "Laporan kasus", s: "Laporan kasus", buat: () => sajianKasus(h, k) })), ...daftarX<Proyek>(h, "proyek").map((p) => ({ src: "proyek:" + p.id, t: p.t || "Mini project", s: "Mini project", buat: () => sajianProyek(h, p) })), ...daftarX<Promo>(h, "promo").map((p) => ({ src: "promosi:" + p.id, t: p.t, s: "Penyuluhan", buat: () => sajianPromo(h, p) }))];
