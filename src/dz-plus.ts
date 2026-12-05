export interface KT { t: string; h: string[]; r: string[][]; n?: string }
export interface DzPlus { lab?: [string[], string[]]; rf?: string[]; ktrl?: string[]; cegah?: string[]; prog?: string; pop?: { a?: string; h?: string; m?: string; l?: string }; hy?: string[]; mn?: string; /** terapi pendahuluan / tindakan awal sebelum rujuk (tingkat 3A/3B/2/1) */ pre?: string[]; /** rujuk ke (spesialis/fasilitas) */ ke?: string }
import type { AN } from "./dz-kb";
type Tone = "red" | "amber" | "green" | "blue";
/** Alur ringkas tingkat 4: pertanyaan kunci setelah tanda bahaya disingkirkan. */
export interface A4T { t: string; q: string; o: [string, string | AN, Tone?, string[]?][]; red?: string[] }
