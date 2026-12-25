/** Pose dasar dan alat sederhana untuk menyusun gerak klinis (tubuh paket GitHub, tidak diubah). */
import { qSudut, type Q4 } from "./hitung";
import type { V3 } from "./paket";
import { arahTangan, type AlatS, type Kontak, type Sudut } from "./susun";

export const E = (x: number, y = 0, z = 0): Q4 => qSudut([x, y, z]);
export const DUDUK: Sudut = { bothThigh: [-75.01, 4.84, 4.9], bothShin: [86.65, -1.15, .58], bothFoot: [-11.21, -6.23, -5.02] }, RD: V3 = [0, -.34113, .018], KURSI: AlatS = { id: "kursi", k: "training-chair", p: [0, 0, .041] };
export const TELENTANG: Sudut = { pelvis: [-90, 0, 0], neck: [5, 0, 0], bothThigh: [-7, 0, 3], bothShin: [4, 0, 0], bothFoot: [8, 0, 0], bothUpperArm: [-2, 0, 9], bothForearm: [-6, 0, 0] }, RT: V3 = [0, -.745, 0];
export const TEKUK: Sudut = { pelvis: [-88, 0, 0], bothThigh: [-44, 0, 0], bothShin: [96, 0, 0], bothFoot: [37, 0, 0], bothUpperArm: [1, 0, 7], bothForearm: [8, 0, 0] }, RK: V3 = [0, -.737, 0];
export const KANAN_TEKUK: Sudut = { rightThigh: [-46, 0, 0], rightShin: [92, 0, 0], rightFoot: [36, 0, 0] };
export const SELONJOR: Sudut = { pelvis: [-10, 0, 0], neck: [9, 0, 0], bothThigh: [-83.4, 0, 5], bothShin: [8, 0, 0], bothFoot: [-4, 0, 0], bothUpperArm: [20, 0, -4], bothForearm: [-3, 0, 0], bothHand: [89, 0, 0] }, RS: V3 = [0, -.807, 0];
export const JARI = ["Index", "Middle", "Ring", "Little"]; export const kepal = (sisi: "left" | "right", k: number): Sudut => { const o: Sudut = {}, m = sisi === "left" ? 1 : -1; for (const j of JARI) { o[`${sisi}${j}1`] = [-62 * k, 0, 0]; o[`${sisi}${j}2`] = [-78 * k, 0, 0]; o[`${sisi}${j}3`] = [-38 * k, 0, 0]; } o[`${sisi}ThumbBase`] = [-10 * k, -16 * k * m, -24 * k * m]; o[`${sisi}Thumb1`] = [-10 * k, -18 * k * m, -32 * k * m]; o[`${sisi}Thumb2`] = [-6 * k, -20 * k * m, -26 * k * m]; return o; };
export const MEJA = (z = .66, x = 0): AlatS => ({ id: "meja", k: "mp-meja", p: [x, 0, z] }), PAHA: Kontak[] = [{ e: "leftPalm", ke: [.13, .60, .37], putar: arahTangan("left", [-.12, -.12, 1], [0, -1, -.1]), kutub: [1, -.3, -.6] }, { e: "rightPalm", ke: [-.13, .60, .37], putar: arahTangan("right", [.12, -.12, 1], [0, -1, -.1]), kutub: [-1, -.3, -.6] }];
export const telapakMeja = (s: "left" | "right", jari: V3 = [0, 0, 1]) => arahTangan(s, jari, [0, -1, 0]);
export const kakiRata = (x: number, z: number): Kontak => ({ e: x > 0 ? "leftHeel" : "rightHeel", ke: [x, .004, z], putar: E(0, x > 0 ? 7 : -7, 0) });
export const REL: AlatS = { id: "rel", k: "support-rail", p: [0, 1.0, .46] }, PEGANG: Kontak[] = [{ e: "leftPalm", ke: [.2, 1.045, .45], putar: arahTangan("left", [0, -.15, 1], [0, -1, -.1]), kutub: [.7, -1, -.5] }, { e: "rightPalm", ke: [-.2, 1.045, .45], putar: arahTangan("right", [0, -.15, 1], [0, -1, -.1]), kutub: [-.7, -1, -.5] }];

