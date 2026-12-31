/** Alat Medis — pintu ke semua pembuat model. Dimuat hanya saat model 3D diperlukan. */
import { BEDAH } from "./model-bedah";
import { NAPAS } from "./model-napas";
import { PERANGKAT } from "./model-alat";
import { PERIKSA } from "./model-periksa";
import { UMUM } from "./model-umum";
import { MODEL_ID } from "./katalog";
import type { Model3, Pembuat } from "./bentuk";
const SEMUA: Record<string, Pembuat> = { ...BEDAH, ...PERIKSA, ...NAPAS, ...UMUM, ...PERANGKAT };
export const adaModel = (id: string) => (id === "gips" ? false : !!SEMUA[MODEL_ID[id] ?? id]);
export const buatModel = (id: string): Model3 => { const f = SEMUA[MODEL_ID[id] ?? id]; if (!f) throw new Error("Model 3D belum tersedia"); return f(); };
