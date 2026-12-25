/** Paket gambar ruang kerja: lapisan dirender dengan Blender dari perabot KayKit (CC0) dan benda medis buatan sendiri. */
import RB from "../../../assets/widgets/ruang.bin?b64";
type P2 = [number, number]; export interface MetaR { w: number; h: number; skala: number; sinEL: number; gorden: Record<"ka" | "ki", number[]>; tanam: number[]; hias: number[]; titik: { layar: P2[]; papan: P2[]; kalender: P2[]; monitor: P2[]; jam: P2[]; jendela: P2[]; botol: P2[]; rBotol: number; kopi: P2; rKopi: number; bohlam: P2; pot: P2 }; poli: Record<string, number[][]>; isi: Record<string, [number, number]> }
let M: MetaR | null = null, D: Uint8Array | null = null, o0 = 0, pakai = 0; const U = new Map<string, string>();
export function ruang(): MetaR { if (M) return M; const s = atob(RB), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const n = new DataView(b.buffer).getUint32(4, true); M = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))) as MetaR; D = b; o0 = 8 + n; return M; }
export const gambarR = (n: string): string => { const m = ruang(), a = U.get(n); if (a) return a; const q = m.isi[n]; if (!q) return ""; const u = URL.createObjectURL(new Blob([D!.slice(o0 + q[0], o0 + q[0] + q[1])], { type: "image/webp" })); U.set(n, u); return u; };
/** Alamat gambar dilepas setelah tidak ada widget yang memakainya. */
export const pinjam = () => { pakai++; let ok = true; return () => { if (!ok) return; ok = false; if (--pakai <= 0) { pakai = 0; const L = [...U.values()]; U.clear(); window.setTimeout(() => { if (!pakai) for (const u of L) URL.revokeObjectURL(u); }, 3000); } }; };
/** Matriks SVG yang memetakan kotak W×H ke jajar genjang pada gambar. */
export const petak4 = (q: P2[], W: number, H: number) => `matrix(${(q[1][0] - q[0][0]) / W} ${(q[1][1] - q[0][1]) / W} ${(q[3][0] - q[0][0]) / H} ${(q[3][1] - q[0][1]) / H} ${q[0][0]} ${q[0][1]})`;
