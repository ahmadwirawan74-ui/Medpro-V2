/**
 * Pemuat MedPro: potongan kecil yang dibaca Obsidian lebih dulu.
 * Tiap modul baru dijalankan saat pertama kali dipakai, dan teks satu kelompok baru dikembangkan saat salah satu modulnya diperlukan.
 * KEPING, LETAK, SESUDAH, dan MASUK diisi oleh scripts/rakit/rakit.mjs.
 */
import { inflateSync } from "fflate";
/* global KEPING, LETAK, SESUDAH, MASUK */
const C = [], F = [], P = Object.defineProperty, punya = Object.prototype.hasOwnProperty;
/** z(n): cara mengambil modul n. Dipanggil di tempat pemakaian, bukan saat modul pemakainya dimuat. */
const z = (n) => () => { const m = C[n]; return m !== undefined ? m.exports : jalan(n); };
const salin = (ke, dari, kecuali) => { if ((dari && typeof dari === "object") || typeof dari === "function") for (const k of Object.getOwnPropertyNames(dari)) if (!punya.call(ke, k) && k !== kecuali) { const d = Object.getOwnPropertyDescriptor(dari, k); P(ke, k, { get: () => dari[k], enumerable: !d || d.enumerable }); } return ke; };
const ekspor = (o, semua) => { for (const k in semua) P(o, k, { get: semua[k], enumerable: true }); };
const keCjs = (m) => (punya.call(m, "__esModule") ? m : P(m, "__esModule", { value: true }));
const keEsm = (m, simpul) => { const t = m != null ? Object.create(Object.getPrototypeOf(m)) : {}; return salin(simpul || !m || !m.__esModule ? P(t, "default", { value: m, enumerable: true }) : t, m); };
const ulang = (t, m, u) => { salin(t, m, "default"); if (u) salin(u, m, "default"); };
const bidang = (o, k, v) => { k = typeof k !== "symbol" ? k + "" : k; if (k in o) P(o, k, { enumerable: true, configurable: true, writable: true, value: v }); else o[k] = v; return v; };
const biner = (s) => { const b = atob(s), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u; };
/** Kebalikan teks13 di rakit.mjs: dua huruf menjadi 13 bit. */
const NILAI = new Uint8Array(127); for (let i = 33, v = 0; i < 127; i++) if (i !== 34 && i !== 47 && i !== 92) NILAI[i] = v++;
const baca = (s) => { const n = s.length, u = new Uint8Array((n * 13) >> 4); let v = 0, k = 0, j = 0; for (let i = 0; i < n; i += 2) { v |= (NILAI[s.charCodeAt(i)] + NILAI[s.charCodeAt(i + 1)] * 91) << k; k += 13; u[j++] = v; v >>>= 8; k -= 8; if (k > 7) { u[j++] = v; v >>>= 8; k -= 8; } } return u; };
function muat(g) {
	const isi = KEPING[g]; if (!isi) throw new Error("MedPro: bagian " + g + " tidak ada di main.js. Pasang ulang plugin.");
	const T = (0, eval)(new TextDecoder("latin1").decode(inflateSync(baca(isi))) + "\n//# sourceURL=medpro-" + g + ".js")(z, require, P, ekspor, keCjs, keEsm, ulang, bidang, biner);
	KEPING[g] = ""; for (const k in T) F[k] = T[k];
}
function jalan(n) {
	if (!F[n]) muat(LETAK[n]); const f = F[n], m = (C[n] = { exports: {} });
	try { f(m, m.exports); } catch (e) { C[n] = undefined; throw e; }
	F[n] = 0; const s = SESUDAH[n]; if (s) for (const q of s) z(q)(); return m.exports;
}
module.exports = z(MASUK)();
