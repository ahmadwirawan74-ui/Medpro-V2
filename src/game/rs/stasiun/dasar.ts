/** Alat bantu bersama untuk semua stasiun pemeriksaan. */
import type { Lingkup, Sasaran, Stasiun } from "../panggung";
import { teks } from "../seni/latar";
import { lupakanBadan, duduk, type OpsiDuduk } from "../seni/tubuh";
import type { Mimik, Rupa } from "../seni/wajah";
import type { IdAlat } from "../seni/alat";

const C = new Map<string, HTMLCanvasElement>();
/** Simpan gambar mahal per kunci; yang lama dibuang supaya memori tidak menumpuk. */
export function ingat(k: string, f: () => HTMLCanvasElement): HTMLCanvasElement { let c = C.get(k); if (c) { C.delete(k); C.set(k, c); return c; } c = f(); C.set(k, c); if (C.size > 140) C.delete(C.keys().next().value!); return c; }
export const lupakanGambar = () => { C.clear(); lupakanBadan(); };
export const q = (x: number, s: number) => Math.round(x * s) / s;
export const kunciRupa = (r: Rupa) => JSON.stringify(r);
/** Pasien duduk, `k` = skala. Wajah berada di (88, 84)·k pada gambar. */
export function pasienDuduk(r: Rupa, m: Mimik, o: OpsiDuduk = {}, sk = 1): HTMLCanvasElement { const M = { ...m, mata: q(m.mata, 3), lx: q(m.lx, 2), ly: q(m.ly, 2), alis: q(m.alis, 1), cemas: q(m.cemas, 2), napas: 0, dx: Math.round(m.dx), dy: Math.round(m.dy) }, n = q(m.napas, 3), k = `duduk${sk}${kunciRupa(r)}${JSON.stringify(M)}${n}${JSON.stringify(o)}`; return ingat(k, () => duduk(r, M, sk, { ...o, napas: n }).jadi()); }
/** Cincin kemajuan bergaya piksel. */
export function cincin(g: CanvasRenderingContext2D, x: number, y: number, r: number, f: number, w = "#ffe27a", b = "#1c2b33") { g.lineWidth = 4; g.strokeStyle = b; g.beginPath(); g.arc(Math.round(x), Math.round(y), r, 0, 7); g.stroke(); if (f > 0) { g.lineWidth = 2; g.strokeStyle = w; g.beginPath(); g.arc(Math.round(x), Math.round(y), r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, f) * Math.PI * 2); g.stroke(); } }
/** Penanda titik: kosong, sedang, sudah. */
export function tanda(g: CanvasRenderingContext2D, x: number, y: number, s: "kosong" | "sudah" | "aktif", t = 0) { const X = Math.round(x), Y = Math.round(y), r = s === "aktif" ? 5 + Math.round(Math.sin(t * 6)) : 4; g.fillStyle = "#1c1016"; g.fillRect(X - r, Y - 1, r * 2 + 1, 3); g.fillRect(X - 1, Y - r, 3, r * 2 + 1); g.fillStyle = s === "sudah" ? "#5fd08a" : s === "aktif" ? "#ffe27a" : "#ffffff"; g.fillRect(X - r + 1, Y, r * 2 - 1, 1); g.fillRect(X, Y - r + 1, 1, r * 2 - 1); if (s === "sudah") { g.fillRect(X - 1, Y - 1, 3, 3); } }
/** Gelapkan panggung kecuali lingkaran cahaya senter; tepinya bertingkat seperti piksel. */
export function gelap(g: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, r: number, a: number) { for (const [k, al] of [[1, a * 0.45], [0.78, a * 0.55]] as const) { g.fillStyle = `rgba(9,10,24,${al})`; g.beginPath(); g.rect(0, 0, w, h); const R = r * k, X = Math.round(x), Y = Math.round(y); if (R > 1) { g.moveTo(X + R, Y); for (let i = 0; i <= 28; i++) { const t = (-i / 28) * Math.PI * 2; g.lineTo(X + Math.round(Math.cos(t) * R), Y + Math.round(Math.sin(t) * R)); } } g.fill("evenodd"); } }
/** Gelembung ucapan pendek di dalam panggung. */
export function gelembung(g: CanvasRenderingContext2D, s: string, x: number, y: number, maks = 130) { const K = s.split(" "), B: string[] = [""]; g.font = '8px "MedPro Piksel", monospace'; for (const w of K) { const c = B[B.length - 1] ? B[B.length - 1] + " " + w : w; if (g.measureText(c).width > maks - 14) B.push(w); else B[B.length - 1] = c; } const w = Math.max(...B.map((b) => g.measureText(b).width)) + 14, h = B.length * 11 + 9, X = Math.round(Math.max(2, Math.min(318 - w, x))), Y = Math.round(Math.max(2, y - h)); g.fillStyle = "#1c1016"; g.fillRect(X + 1, Y, w - 2, h); g.fillRect(X, Y + 1, w, h - 2); g.fillStyle = "#fffaf0"; g.fillRect(X + 2, Y + 1, w - 4, h - 2); g.fillRect(X + 1, Y + 2, w - 2, h - 4); g.fillStyle = "#1c1016"; g.fillRect(X + 12, Y + h, 7, 1); g.fillRect(X + 13, Y + h + 1, 5, 1); g.fillRect(X + 14, Y + h + 2, 3, 2); g.fillStyle = "#fffaf0"; g.fillRect(X + 13, Y + h - 1, 5, 2); B.forEach((b, i) => teks(g, b, X + 7, Y + 11 + i * 11, "#2a1a16")); }

export abstract class Dasar implements Stasiun {
	w = 320; h = 240; alat: IdAlat[] = []; awal: IdAlat | null = null; alatSendiri = false; petunjuk = ""; protected t = 0; protected ucap = ""; protected ucapHabis = 0;
	constructor(protected L: Lingkup) {}
	gambar(g: CanvasRenderingContext2D, dt: number, _t: number) { this.t += dt; g.clearRect(0, 0, this.w, this.h); this.maju(dt); this.lukis(g, dt); if (this.ucap && this.t < this.ucapHabis) gelembung(g, this.ucap, 12, 58, 150); }
	protected maju(_dt: number) {} protected abstract lukis(g: CanvasRenderingContext2D, dt: number): void;
	/** Pasien bicara singkat di panggung. */
	protected kata(s: string, m?: Parameters<Lingkup["kata"]>[1], dur = 3) { this.ucap = s; this.ucapHabis = this.t + dur; this.L.kata(s, m); }
	get r() { return this.L.e.sk.pasien.rupa; } get ttv() { return this.L.e.sk.ttv; } get p() { return this.L.p; }
	protected sudah(a: string) { return this.L.e.k.aksi.has(a); }
	turun(_x: number, _y: number) {} gerak(_x: number, _y: number) {} naik(_x: number, _y: number) {} ganti(_a: IdAlat | null) {} sasaran(): Sasaran[] { return []; } kendali(_el: HTMLElement) {} tutup() {}
}
