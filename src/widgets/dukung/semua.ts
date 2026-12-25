import type { Widget10 } from "../core/tipe"; import { EDUKASI } from "./edukasi"; import { KEBUGARAN } from "./kebugaran"; import { KERJA } from "./kerja"; import { KLINIK } from "./klinik"; import { LINGKUNGAN } from "./lingkungan";
export const DUKUNG: Widget10[] = [...LINGKUNGAN, ...KLINIK, ...KEBUGARAN, ...EDUKASI, ...KERJA];
