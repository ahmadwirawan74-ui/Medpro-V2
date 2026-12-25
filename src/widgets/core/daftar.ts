/** Registri widget. Tiap berkas widget mendaftarkan dirinya lewat semua.ts. */
import type { Widget10 } from "./tipe";
const R = new Map<string, Widget10>();
export const daftarkan = (...L: Widget10[]) => { for (const w of L) R.set(w.id, w); };
export const reg = (): Map<string, Widget10> => R;
