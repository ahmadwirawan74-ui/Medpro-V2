/** Anatomy Lab — struktur dan materi yang menyebut namanya. Datanya dihitung oleh tools/anat-lab/kaitan.mjs dari isi materi; tidak ada kaitan yang ditulis tangan. */
import { KAITAN } from "./kaitan-data";
interface K { dz: string[]; kuat: Set<string>; pf: string[] }
let M: Map<string, K> | null = null, Z: Map<string, string[]> | null = null;
const peta = () => { if (M) return M; M = new Map(); for (const x of KAITAN.split("|")) { const [b, d, p] = x.split("="), D = d ? d.split(",") : []; M.set(b, { dz: D.map((y) => y.replace("*", "")), kuat: new Set(D.filter((y) => y.endsWith("*")).map((y) => y.slice(0, -1))), pf: p ? p.split(",") : [] }); } return M; };
/** Materi penyakit dan pemeriksaan fisik yang menuliskan nama struktur ini, yang paling banyak membahasnya lebih dulu. */
export const materiStruktur = (base: string): { dz: string[]; pf: string[] } => peta().get(base) ?? { dz: [], pf: [] };
/** Kebalikannya: struktur yang dibahas di judul, definisi, atau patofisiologi satu penyakit. */
export function strukturPenyakit(id: string): string[] { if (!Z) { Z = new Map(); for (const [b, k] of peta()) for (const d of k.kuat) (Z.get(d) ?? Z.set(d, []).get(d)!).push(b); } return Z.get(id) ?? []; }
