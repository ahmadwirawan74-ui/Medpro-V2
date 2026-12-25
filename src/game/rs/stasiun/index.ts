import type { Lingkup } from "../panggung";
import type { IdStasiun } from "../tipe";
import { buatBadan } from "./badan";
import type { Dasar } from "./dasar";
import { buatKepala } from "./kepala";
import { Monitor } from "./monitor";
import { buatVital } from "./vital";

const B = { ...buatVital, ...buatKepala, ...buatBadan, monitor: Monitor } as Record<string, new (L: Lingkup) => Dasar>;
export const buatStasiun = (id: IdStasiun, L: Lingkup): Dasar => new B[id](L);
export { HIDUP } from "./vital";
export { lupakanGambar } from "./dasar";
