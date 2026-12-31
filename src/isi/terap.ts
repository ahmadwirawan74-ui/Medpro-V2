/** Memasukkan isi dari buku ke database yang baru selesai dimuat. Database aslinya di kode tidak ditulis ulang. */
import type { Isian, JObj, Op } from "./tipe";
const js = (x: unknown) => JSON.stringify(x), sama = (a: unknown, b: unknown) => js(a) === js(b);
/** Objek pencari cocok bila semua kunci yang disebutnya sama, jadi satu regimen dosis bisa ditunjuk lewat label, rute, dan kelompok usianya. */
const kena = (x: unknown, c: unknown) => (c && typeof c === "object" && !Array.isArray(c) ? !!x && typeof x === "object" && Object.entries(c).every(([k, v]) => sama((x as Record<string, unknown>)[k], v)) : sama(x, c));
const gabung = (x: unknown, v: unknown) => (x && v && typeof x === "object" && typeof v === "object" && !Array.isArray(x) && !Array.isArray(v) ? { ...x, ...v } : v);
/** Hasil satu perubahan, atau null bila bagian yang dicari tidak ada. */
export function jalankan(awal: unknown, u: Op): { v: unknown } | null {
	if (u.op === "isi") return { v: u.v };
	if (u.op === "tambah") { if (awal !== undefined && awal !== null && !Array.isArray(awal)) return typeof awal === "string" ? { v: [awal, ...u.v].join(" ").trim() } : null; const L = (awal as unknown[] | undefined) ?? []; return { v: [...L, ...u.v.filter((x) => !L.some((y) => sama(x, y)))] }; }
	if (typeof awal === "string") { const c = String(u.cari); return awal.includes(c) ? { v: awal.replace(c, () => String(u.v)) } : null; } if (!Array.isArray(awal)) return null;
	const L = [...(awal as unknown[])]; let i = L.findIndex((x) => kena(x, u.cari)); if (i >= 0) { L[i] = gabung(L[i], u.v); return { v: L }; } if (typeof u.cari !== "string") return null; const c = u.cari; i = L.findIndex((x) => typeof x === "string" && x.includes(c)); if (i < 0) return null; L[i] = (L[i] as string).replace(c, () => String(u.v)); return { v: L };
}
/** Bidang bersarang ditulis dengan garis miring: "sections/Kekuatan otot/abn". Bagian yang bertanda judul dicari lewat judulnya. */
function wadah(o: Record<string, unknown>, f: string): [Record<string, unknown>, string] | null { const P = f.split("/"); let x: unknown = o; for (const k of P.slice(0, -1)) { x = Array.isArray(x) ? x.find((y: { title?: string; id?: string }) => y.title === k || y.id === k) : (x as Record<string, unknown> | undefined)?.[k]; if (!x) return null; } return [x as Record<string, unknown>, P[P.length - 1]]; }
export const GAGAL: string[] = [];
export function terapkan(L: readonly Isian[], o: JObj, cari: (id: string) => object | undefined) { for (const [j, oid, f, u] of L) { if (j !== o) continue; const b = cari(oid) as Record<string, unknown> | undefined, w = b && wadah(b, f), h = w && jalankan(w[0][w[1]], u); if (h && w) w[0][w[1]] = h.v; else GAGAL.push(`${o}:${oid}:${f}`); } }
