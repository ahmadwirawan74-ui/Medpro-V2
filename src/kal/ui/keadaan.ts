/** Keadaan sementara halaman kalender (tidak disimpan). */
import type { Giliran } from "../data";
import type { Tgl } from "../waktu";
export const S: { d: Tgl; pilih: Set<Tgl>; kuas: { g: Giliran; unit?: string } | null; q: string; penuh: boolean; sub: Record<string, string>; arah: number; lipat: boolean } = { d: "", pilih: new Set(), kuas: null, q: "", penuh: false, sub: {}, arah: 0, lipat: false };
