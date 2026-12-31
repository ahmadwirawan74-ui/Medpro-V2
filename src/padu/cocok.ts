/**
 * MedPro 11.0 — mencocokkan nama diagnosis tulisan tangan dengan materi penyakit. Dicocokkan per kata utuh: "bronkitis akut" tidak boleh berakhir di
 * "laringotrakeobronkitis akut" beserta kode ICD-nya. Bila tidak ada yang cocok hasilnya kosong, dan kode ICD dibiarkan diisi pengguna.
 */
import type { Disease } from "../med-dis";
import { DISEASES } from "../med-dis";

const rapi = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Bagian nama yang berdiri sendiri: di luar kurung, di dalam kurung, dan tiap pilihan yang dipisah garis miring atau koma. */
const bagian = (s: string): string[] => [...new Set([s.replace(/\([^)]*\)/g, " "), ...[...s.matchAll(/\(([^)]*)\)/g)].map((m) => m[1])].flatMap((x) => [x, ...x.split(/[/,;]| atau /)]).map(rapi).filter((x) => x.length > 1))];
let IDX: { d: Disease; b: string[] }[] | null = null; const INGAT = new Map<string, Disease | undefined>();
export function cocokDz(nama: string): Disease | undefined {
	const k = rapi(nama); if (!k) return undefined; if (INGAT.has(k)) return INGAT.get(k); IDX ??= DISEASES.map((d) => ({ d, b: bagian(d.name) }));
	const Q = [rapi(nama.replace(/\([^)]*\)/g, " ")), ...bagian(nama)].filter((x, i, a) => x && a.indexOf(x) === i), pendek = (L: { d: Disease }[]) => L.sort((a, b) => a.d.name.length - b.d.name.length)[0]?.d; let r: Disease | undefined;
	for (const q of Q) if ((r = pendek(IDX.filter((x) => x.b.includes(q))))) break;
	if (!r) for (const q of Q) if (q.length >= 5 && (r = pendek(IDX.filter((x) => x.b.some((y) => ` ${y} `.startsWith(` ${q} `)))))) break;
	if (!r) for (const q of Q) if (q.length >= 6 && q.includes(" ") && (r = pendek(IDX.filter((x) => x.b.some((y) => ` ${y} `.includes(` ${q} `)))))) break;
	INGAT.set(k, r); return r;
}
