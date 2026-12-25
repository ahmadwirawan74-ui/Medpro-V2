/** Pintu masuk Pixel Hospital: daftar skenario dan pembuka konsultasi. */
import { NYERI_PERUT, SESAK } from "./skenario/cuplikan";
import { NASOFARINGITIS } from "./skenario/nasofaringitis";
import type { Skenario } from "./tipe";
import { Konsultasi, type OpsiKonsultasi } from "./ui/konsultasi";
import { pasangUlang } from "./ui/debrief";

export const SKENARIO: Skenario[] = [NASOFARINGITIS, NYERI_PERUT, SESAK];
export const skenarioById = (id: string) => SKENARIO.find((s) => s.id === id);
let aktif: Konsultasi | null = null;
/** Hanya satu konsultasi yang boleh terbuka. */
export function bukaKonsultasi(o: OpsiKonsultasi): Konsultasi { aktif?.tutup(false); const K = new Konsultasi({ ...o, tutup: (s, e) => { if (aktif === K) aktif = null; o.tutup?.(s, e); } }); aktif = K; return K; }
export const konsultasiAktif = () => aktif;
pasangUlang((K) => { const o = K.o, set = K.set; K.o.tutup = undefined; K.o.simpan?.(null); const s = K.o.simpan; K.o.simpan = undefined; K.tutup(false); aktif = null; bukaKonsultasi({ ...o, simpan: s, simpanan: undefined, setelan: set, tab: "bicara" }); });
export type { OpsiKonsultasi, Konsultasi };
