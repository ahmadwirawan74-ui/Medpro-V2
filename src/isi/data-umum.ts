/** Isian pengetahuan klinis umum yang tidak diambil dari satu halaman buku, jadi sengaja tanpa rujukan halaman. Diterapkan setelah isi dari buku. */
import type { Isian } from "./tipe";
import U from "./data/umum.json";
export const UMUM = (U as unknown as [Isian[0], string, string, Isian[3]][]).map(([o, i, f, u]): Isian => [o, i, f, u, []]);
