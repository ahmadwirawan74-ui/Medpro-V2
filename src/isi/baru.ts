/** Penyakit dan obat baru yang disusun dari buku: satu berkas untuk materi dasar, pendalaman, dan tambahannya. Sumber tiap baris ada di data/dz.json dan data/obat.json. */
import type { Disease } from "../med-dis"; import type { Drug } from "../med-data"; import type { DzDeep } from "../dz51/types"; import type { DzPlus } from "../dz-plus";
import P from "./data/penyakit-baru.json"; import O from "./data/obat-baru.json";
const L = P as unknown as [Disease, DzDeep, DzPlus][];
export const DZ_BARU: Disease[] = L.map((x) => x[0]), DALAM_BARU: Record<string, DzDeep> = Object.fromEntries(L.map((x) => [x[0].id, x[1]])), PLUS_BARU: Record<string, DzPlus> = Object.fromEntries(L.map((x) => [x[0].id, x[2]])), OBAT_BARU = O as unknown as Drug[];
