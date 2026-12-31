/** Surgical Skills Lab — tantangan harian dan mingguan. Ditentukan tanggal, jadi sama di semua perangkat dan bisa dibaca widget tanpa memuat mesin 3D. */
import { benihTeks } from "./inti/angka";
import { kodeSkenario, skenarioAcak, type Bentuk, type Skenario } from "./inti/luka";
import type { TeknikId } from "./inti/teknik";
import { TANTANGAN, type Tantangan } from "./mode";

export const pekan = (t = Date.now()) => { const d = new Date(t), a = new Date(d.getFullYear(), 0, 1); return `${d.getFullYear()}-${String(Math.ceil(((+d - +a) / 864e5 + a.getDay() + 1) / 7)).padStart(2, "0")}`; };
export const hariIni = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** Tantangan harian: luka, teknik, dan benang ditentukan tanggal, jadi sama di semua perangkat. */
export function harian(hari = hariIni()): { sk: Skenario; tek: TeknikId; benang: string; maks: number; sulit: number; kode: string } { const b = benihTeks(`medpro-jahit-${hari}`), sulit = 1 + (b % 5), sk = skenarioAcak(b, sulit), P: Record<Bentuk, TeknikId[]> = { lurus: ["putus", "jelujur", "matrasv", "matrash", "silang"], lengkung: ["putus", "jelujur", "sub", "matrasv"], zigzag: ["putus"], takberaturan: ["putus"], v: ["sudut"], l: ["sudut"], bulat: ["keliling"], ganda: ["putus"] }, L = P[sk.bentuk], tek = L[(b >>> 7) % L.length], bn = ["nilon", "polipropilen", "nilon", "poliglekapron"][(b >>> 11) % 4]; if (tek === "sub") sk.celah = 2.2; if (tek === "sudut") sk.pjg = 44; if (tek === "keliling") sk.pjg = 16; return { sk, tek, benang: tek === "sub" ? "poliglekapron" : bn, maks: 9, sulit, kode: kodeSkenario(sk) }; }
export const tantanganPekan = (): { t: Tantangan; id: string } => { const id = pekan(); return { t: TANTANGAN[benihTeks(`pekan-${id}`) % TANTANGAN.length], id }; };
