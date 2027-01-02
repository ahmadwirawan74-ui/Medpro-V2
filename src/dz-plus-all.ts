/**
 * MedPro 5.1 — gabungan seluruh materi pendalaman penyakit (PLUS_A…PLUS_Q) dalam modul murni tanpa ketergantungan
 * antarmuka, sehingga bisa dipakai oleh generator kuis, materi lengkap, dan skrip validasi data.
 */
import type { DzPlus } from "./dz-plus";
import { PLUS_A } from "./dz-plus-a";
import { PLUS_B } from "./dz-plus-b";
import { PLUS_C } from "./dz-plus-c";
import { PLUS_D } from "./dz-plus-d";
import { PLUS_E } from "./dz-plus-e";
import { PLUS_F } from "./dz-plus-f";
import { PLUS_G } from "./dz-plus-g";
import { PLUS_H } from "./dz-plus-h";
import { PLUS_I } from "./dz-plus-i";
import { PLUS_J } from "./dz-plus-j";
import { PLUS_K } from "./dz-plus-k";
import { PLUS_L } from "./dz-plus-l";
import { PLUS_M } from "./dz-plus-m";
import { PLUS_N } from "./dz-plus-n";
import { PLUS_O } from "./dz-plus-o";
import { PLUS_P } from "./dz-plus-p";
import { PLUS_Q } from "./dz-plus-q";
import { ISI_R, PLUS_R } from "./dz-plus-r";
import { ISI_S } from "./dz-plus-s";
import { BARU_T, ISI_T } from "./dz-plus-t";
import { PLUS_BARU } from "./isi/baru";

export const PLUS: Record<string, DzPlus> = { ...PLUS_A, ...PLUS_B, ...PLUS_C, ...PLUS_D, ...PLUS_E, ...PLUS_F, ...PLUS_G, ...PLUS_H, ...PLUS_I, ...PLUS_J, ...PLUS_K, ...PLUS_L, ...PLUS_M, ...PLUS_N, ...PLUS_O, ...PLUS_P, ...PLUS_Q, ...PLUS_R, ...PLUS_BARU };
// 9.1: hanya bagian yang kosong; isi lama selalu didahulukan
for (const [id, x] of [...Object.entries(ISI_R), ...Object.entries(ISI_S)]) PLUS[id] = { ...x, ...PLUS[id] };
for (const [id, x] of ISI_T) {
	const p = PLUS[id]; if (!p) continue;
	if (x.ktrl && !p.ktrl?.length) { p.ktrl = x.ktrl; BARU_T.add(id + ":ktrl"); }
	if (x.cegah && !p.cegah?.length) { p.cegah = x.cegah; BARU_T.add(id + ":cegah"); }
	if (x.pop) { const lama = p.pop ?? {}, baru = Object.keys(x.pop).filter((k) => !lama[k as keyof typeof lama]); if (baru.length) { p.pop = { ...x.pop, ...lama }; BARU_T.add(id + ":pop"); } }
}
