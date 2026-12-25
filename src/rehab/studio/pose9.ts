/**
 * Deteksi pose di perangkat (MediaPipe Pose, Apache-2.0) dari paket opsional `medpro-pose.bin`. Tidak ada gambar yang dikirim ke mana pun.
 * Di sini juga: penghalus, sudut sendi proyeksi 2D, dan penghitung repetisi dari sudut (bukan dari gerakan kamera).
 */
import { gunzipSync, strFromU8 } from "fflate";
import type { HubView } from "../../hub-view";
import { downloadPack, importPack, readPack } from "../../packs";
export const POSE_FILE = "medpro-pose.bin", POSE_LIS = "MediaPipe Pose © Google, Apache-2.0";
export interface Lm { x: number; y: number; z: number; v: number }
export function cekPose(b: Uint8Array): string | null { if (b.length < 1000 || strFromU8(b.subarray(0, 4)) !== "MPPS") return "bukan paket deteksi pose MedPro"; if (b[4] !== 1) return "versi paket tidak dikenal"; try { const n = b[8] | (b[9] << 8) | (b[10] << 16) | (b[11] << 24), h = JSON.parse(strFromU8(b.subarray(12, 12 + n))) as Kep, a = h.berkas[h.berkas.length - 1]; return 12 + n + a.o + a.l === b.length ? null : "paket tidak utuh, unduh ulang"; } catch { return "paket rusak"; } }
interface Kep { versi: string; berkas: { n: string; o: number; l: number; u: number }[] }
interface PoseJs { setOptions(o: Record<string, unknown>): void; onResults(f: (r: { poseLandmarks?: { x: number; y: number; z: number; visibility?: number }[] }) => void): void; send(i: { image: CanvasImageSource }): Promise<void>; reset(): void; close(): Promise<void>; initialize(): Promise<void> }
const JENIS: Record<string, string> = { js: "text/javascript", wasm: "application/wasm" };
/** Obsidian desktop menyediakan `process` milik Node, sehingga pemuat Emscripten mengira berkasnya harus dibaca lewat fs dan gagal pada alamat blob. Pemeriksaan itu dimatikan saat dimuat; isi paket tidak diubah. */
const CEK_NODE = [/typeof process\s*={2,3}\s*["']object["']\s*&&\s*typeof process\.versions\s*={2,3}\s*["']object["']\s*&&\s*typeof process\.versions\.node\s*={2,3}\s*["']string["']/g];
export const tanpaNode = (js: string): string => CEK_NODE.reduce((t, r) => t.replace(r, "false"), js);
let URLS: Map<string, string> | null = null, sedang: Promise<Map<string, string> | null> | null = null;
async function berkas(h: HubView, st?: (t: string) => void, unduh = true): Promise<Map<string, string> | null> {
	if (URLS) return URLS; return (sedang ??= (async () => { const uji = (window as unknown as { __MP_POSE_URL?: string }).__MP_POSE_URL; let b = await readPack(h.plugin, POSE_FILE); if ((!b || cekPose(b)) && uji) b = new Uint8Array(await (await fetch(uji)).arrayBuffer()); if ((!b || cekPose(b)) && unduh) b = await downloadPack(h.plugin, POSE_FILE, "Deteksi pose (±13 MB)", cekPose, st); if (!b || cekPose(b)) return null; const n = b[8] | (b[9] << 8) | (b[10] << 16) | (b[11] << 24), k = JSON.parse(strFromU8(b.subarray(12, 12 + n))) as Kep, m = new Map<string, string>(); for (const f of k.berkas) { const d = gunzipSync(b.subarray(12 + n + f.o, 12 + n + f.o + f.l)); if (d.length !== f.u) throw new Error("berkas pose rusak: " + f.n); m.set(f.n, URL.createObjectURL(new Blob([(/\.js$/.test(f.n) ? tanpaNode(strFromU8(d)) : d) as BlobPart], { type: JENIS[f.n.split(".").pop() ?? ""] ?? "application/octet-stream" }))); } return (URLS = m); })().finally(() => { sedang = null; }));
}
export const adaPose = async (h: HubView): Promise<boolean> => { if (URLS) return true; const b = await readPack(h.plugin, POSE_FILE); return !!b && !cekPose(b) || !!(window as unknown as { __MP_POSE_URL?: string }).__MP_POSE_URL; };
export const imporPose = (h: HubView, done: () => void) => importPack(h.plugin, POSE_FILE, cekPose, () => { URLS = null; done(); });
export class MesinPose {
	private hasil: Lm[] | null = null; private tutupi = false; private sibuk = false; private constructor(private p: PoseJs) { p.onResults((r) => { this.hasil = r.poseLandmarks ? r.poseLandmarks.map((l) => ({ x: l.x, y: l.y, z: l.z, v: l.visibility ?? 0 })) : null; }); }
	static async buka(h: HubView, o: { teliti?: boolean; diam?: boolean; st?: (t: string) => void } = {}): Promise<MesinPose | null> {
		const U = await berkas(h, o.st); if (!U) return null; const W = window as unknown as { Pose?: new (c: { locateFile: (f: string) => string }) => PoseJs }; if (!W.Pose) await new Promise<void>((ok, no) => { const s = document.createElement("script"); s.src = U.get("pose.js")!; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error("mesin pose tidak bisa dimuat")); }; document.head.appendChild(s); }); if (!W.Pose) throw new Error("mesin pose tidak bisa dimuat"); o.st?.("Menyiapkan mesin pose…"); const p = new W.Pose({ locateFile: (f) => U.get(f) ?? (/simd|wasm_bin/.test(f) ? U.get(f.replace("pose_solution_wasm_bin", "pose_solution_simd_wasm_bin")) : undefined) ?? f }); p.setOptions({ modelComplexity: o.teliti ? 1 : 0, smoothLandmarks: !o.diam, staticImageMode: !!o.diam, enableSegmentation: false, minDetectionConfidence: .6, minTrackingConfidence: .6 }); const m = new MesinPose(p); await p.initialize(); return m;
	}
	/** Titik tubuh pada satu bingkai; null bila orang tidak terdeteksi atau mesin masih bekerja. */
	async deteksi(s: CanvasImageSource): Promise<Lm[] | null> { if (this.tutupi || this.sibuk) return null; this.sibuk = true; try { this.hasil = null; await this.p.send({ image: s }); return this.hasil; } finally { this.sibuk = false; } }
	ulang() { if (!this.tutupi) this.p.reset(); }
	tutup() { if (this.tutupi) return; this.tutupi = true; void this.p.close().catch(() => undefined); }
}

// ------------------------------------------------------------------ titik dan sudut
export const LMN: Record<string, number> = { hidung: 0, telingaKi: 7, telingaKa: 8, bahuKi: 11, bahuKa: 12, sikuKi: 13, sikuKa: 14, tanganKi: 15, tanganKa: 16, panggulKi: 23, panggulKa: 24, lututKi: 25, lututKa: 26, kakiKi: 27, kakiKa: 28, tumitKi: 29, tumitKa: 30, jariKi: 31, jariKa: 32 };
export const TULANG9: [string, string][] = [["bahuKi", "bahuKa"], ["bahuKi", "sikuKi"], ["sikuKi", "tanganKi"], ["bahuKa", "sikuKa"], ["sikuKa", "tanganKa"], ["bahuKi", "panggulKi"], ["bahuKa", "panggulKa"], ["panggulKi", "panggulKa"], ["panggulKi", "lututKi"], ["lututKi", "kakiKi"], ["panggulKa", "lututKa"], ["lututKa", "kakiKa"], ["kakiKi", "tumitKi"], ["tumitKi", "jariKi"], ["kakiKi", "jariKi"], ["kakiKa", "tumitKa"], ["tumitKa", "jariKa"], ["kakiKa", "jariKa"]];
export type Xy = [number, number];
/** Sudut di titik b antara ba dan bc (0–180°) pada bidang gambar. */
export const sudut3 = (a: Xy, b: Xy, c: Xy): number => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], d = Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]); return d < 1e-9 ? NaN : (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / d))) * 180) / Math.PI; };
export type Sendi9 = "lutut" | "panggul" | "siku" | "bahu" | "kaki";
/** Sudut klinis: 0° = lurus; lutut/siku/panggul menekuk positif; bahu = angkat lengan dari badan; kaki = dorsofleksi positif terhadap 90°. */
export function sudutSendi(s: Sendi9, sisi: "Ki" | "Ka", L: Lm[], w: number, h: number, min = .5): number { const P = (n: string): Xy => { const l = L[LMN[n + sisi]]; return [l.x * w, l.y * h]; }, ok = (...n: string[]) => n.every((x) => L[LMN[x + sisi]].v >= min); if (s === "lutut") return ok("panggul", "lutut", "kaki") ? 180 - sudut3(P("panggul"), P("lutut"), P("kaki")) : NaN; if (s === "panggul") return ok("bahu", "panggul", "lutut") ? 180 - sudut3(P("bahu"), P("panggul"), P("lutut")) : NaN; if (s === "siku") return ok("bahu", "siku", "tangan") ? 180 - sudut3(P("bahu"), P("siku"), P("tangan")) : NaN; if (s === "bahu") return ok("panggul", "bahu", "siku") ? sudut3(P("panggul"), P("bahu"), P("siku")) : NaN; return ok("lutut", "kaki", "jari") ? 90 - sudut3(P("lutut"), P("kaki"), P("jari")) : NaN; }
/** Rata-rata keterlihatan titik yang dipakai sendi ini. */
export const mutuSendi = (s: Sendi9, sisi: "Ki" | "Ka", L: Lm[]) => { const N = { lutut: ["panggul", "lutut", "kaki"], panggul: ["bahu", "panggul", "lutut"], siku: ["bahu", "siku", "tangan"], bahu: ["panggul", "bahu", "siku"], kaki: ["lutut", "kaki", "jari"] }[s]; return Math.min(...N.map((n) => L[LMN[n + sisi]].v)); };
/** Penghalus median 5 lalu rata-rata bergerak kecil; nilai kosong (NaN) dibiarkan kosong. */
export function haluskan(Y: number[], n = 2): number[] { const med = Y.map((v, i) => { if (!isFinite(v)) return NaN; const a = Y.slice(Math.max(0, i - n), i + n + 1).filter(isFinite).sort((x, y) => x - y); return a[a.length >> 1]; }); return med.map((v, i) => { if (!isFinite(v)) return NaN; const a = med.slice(Math.max(0, i - 1), i + 2).filter(isFinite); return a.reduce((x, y) => x + y, 0) / a.length; }); }
export interface Rep9 { i0: number; ip: number; i1: number; min: number; maks: number; naik: number; turun: number }
/** Repetisi dari satu deret sudut: ambang mengikuti rentang gerak orangnya, dengan rentang minimal per gerakan. Jeda data panjang memutus hitungan. */
export function hitungRep(T: number[], Y0: number[], o: { rom: number; dtkMin?: number }): Rep9[] {
	const Y = haluskan(Y0), A = Y.filter(isFinite).sort((a, b) => a - b); if (A.length < 8) return []; const lo = A[Math.floor(A.length * .06)], hi = A[Math.floor(A.length * .94)], r = hi - lo; if (r < o.rom) return []; const atas = lo + r * .62, bawah = lo + r * .30, ambang = Math.max(2.5, r * .04), R: Rep9[] = []; let st = 0, s0 = 0, i0 = 0, ip = 0, kos = 0;
	for (let i = 0; i < Y.length; i++) { const y = Y[i]; if (!isFinite(y)) { if (kos === 0) kos = T[i]; if (T[i] - kos > .8) st = 0; continue; } kos = 0; if (st === 0) { if (y <= bawah) { st = 1; s0 = i0 = i; } } else if (st === 1) { if (y >= atas) { st = 2; ip = i; let m = Infinity; for (let j = s0; j <= i; j++) if (Y[j] < m) m = Y[j]; for (i0 = i; i0 > s0 && !(Y[i0] <= m + ambang); i0--); } } else { if (y > Y[ip]) ip = i; if (y <= bawah) { if (T[i] - T[i0] >= (o.dtkMin ?? .5)) { let j = i; while (j + 1 < Y.length && isFinite(Y[j + 1]) && Y[j + 1] < Y[j] - .3) j++; R.push({ i0, ip, i1: j, min: Math.min(Y[i0], Y[j]), maks: Y[ip], naik: T[ip] - T[i0], turun: T[j] - T[ip] }); } st = 1; s0 = i0 = i; } } } return R;
}
