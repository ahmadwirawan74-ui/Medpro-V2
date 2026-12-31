/**
 * Surgical Skills Lab — pemandu: menghasilkan masukan ideal langkah demi langkah untuk satu rencana jahitan. Dipakai sebagai instruktur bayangan,
 * demonstrasi, dan uji otomatis. Pemandu tidak menggerakkan benda secara langsung; ia "memainkan" dunia lewat penunjuk seperti pengguna.
 */
import { jepit, satuan2, type V2, type V3 } from "./angka";
import { masukanAwal, type Dunia, type Masukan } from "./dunia";
import { padaGaris } from "./luka";
import type { Gigit, LangkahR, Rencana } from "./teknik";

export type LangkahP = "tuju" | "tusuk" | "pindah" | "ambil" | "cabut" | "tarik" | "ikat" | "lilit" | "ekor" | "kencang" | "potong" | "selesai";

export class Pemandu {
	m: Masukan = masukanAwal(); langkah: LangkahP = "tuju"; /** indeks langkah rencana */ i = 0; k = 0; private tn = 0; P: V2 = [20, -18]; private arah: V2 = [0, -1]; laju = 1; private a0 = 0; private putaran = 0; private tahan = 0; private kirim = 0; gagal = "";
	constructor(readonly d: Dunia, readonly R: Rencana, mulai = 0) { this.P = [d.nh.p[0], d.nh.p[1]]; this.m.x = this.P[0]; this.m.y = this.P[1]; this.i = mulai; this.masuk(); }
	get kini(): LangkahR | null { return this.R.langkah[this.i] ?? null; }
	private masuk() { const l = this.kini; this.ganti(!l ? "selesai" : l.a === "gigit" ? "tuju" : l.a === "ikat" ? "ikat" : "potong"); }
	private lanjut() { this.i++; this.masuk(); }
	private ke(p: V2, laju: number): boolean { const dx = p[0] - this.P[0], dy = p[1] - this.P[1], l = Math.hypot(dx, dy), k = (laju * this.laju) / 60; if (l <= k) { this.P = [...p]; return true; } this.P = [this.P[0] + (dx / l) * k, this.P[1] + (dy / l) * k]; return false; }
	private ganti(l: LangkahP) { this.langkah = l; this.tn = 0; this.tahan = 0; this.kirim = 0; }
	/** Tempat penunjuk untuk memulai gigitan. */
	static mulai(d: Dunia, G: Gigit): V3 { if (G.g === "tegak") return d.titikJarak(G.w, G.s, G.v); const q = padaGaris(d.luka[G.w], G.s), s = G.sisi ?? 1; return [q.p[0] - q.t[1] * s * .35, q.p[1] + q.t[0] * s * .35, -2]; }
	/** Arah gerak penunjuk saat jarum berjalan. */
	static arah(d: Dunia, G: Gigit): V2 { const q = padaGaris(d.luka[G.w], G.s); if (G.g === "datar") return [q.t[0] * (G.maju ?? 1), q.t[1] * (G.maju ?? 1)]; if (G.g === "naik" || G.g === "turun" || G.g === "luar") { const s = G.sisi ?? 1; return [-q.t[1] * s, q.t[0] * s]; } const a = d.titikJarak(G.w, G.s, G.v), b = G.v2 ? d.titikJarak(G.w, G.s2, G.v2) : ([q.p[0], q.p[1], 0] as V3); return satuan2([b[0] - a[0], b[1] - a[1]], [0, -1]); }
	/** Perintah yang menyiapkan dunia untuk satu gigitan rencana. */
	static aksiGaya(d: Dunia, G: Gigit): string { const u = Pemandu.arah(d, G); let ch = ""; if (G.g === "tegak" && !G.tepian && G.v2) { const a = d.titikJarak(G.w, G.s, G.v), b = d.titikJarak(G.w, G.s2, G.v2); ch = Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(2); } return `gaya:${G.g}:${G.tepian ?? 0}:${G.lebar ?? 8}:${G.sisi ?? 0}:${G.maju ?? 1}:${G.g === "tegak" && !G.tepian ? Math.atan2(u[1], u[0]).toFixed(3) : ""}:${ch}`; }
	/** Arah menarik benang sesudah jarum keluar. */
	static tarikan(d: Dunia, G: Gigit): V2 { const g = d.luka[G.w], q = padaGaris(g, G.s2), n: V2 = [-q.t[1], q.t[0]], o = d.o.tangan; if (G.kait) return satuan2([-q.t[0] * .8 + n[0] * .62, -q.t[1] * .8 + n[1] * .62]); const sv = G.v2 ? Math.sign(G.v2) : (G.sisi ?? -1); if (G.g === "datar") return satuan2([q.t[0] * .8 + n[0] * sv * .3, q.t[1] * .8 + n[1] * sv * .3]); if (G.tepian) return satuan2([n[0] * sv + q.t[0] * .5, n[1] * sv + q.t[1] * .5]); return satuan2([n[0] * sv * .85 + .4 * o, n[1] * sv * .85 - .1]); }
	/** Masukan untuk langkah berikutnya. */
	maju(): Masukan {
		const d = this.d, m = this.m, l = this.kini; m.aksi = undefined; this.tn++; if (!l || this.langkah === "selesai") { m.tekan = false; return m; } if (d.beralih && this.langkah !== "lilit") { m.x = this.P[0]; m.y = this.P[1]; return m; } if (this.tn > 60 * 25) { this.gagal = `${this.langkah} ${this.i}`; this.langkah = "selesai"; return m; }
		const G = l.a === "gigit" ? l.g : null;
		switch (this.langkah) {
			case "tuju": { m.tekan = false; if (!this.kirim && G) { this.kirim = 1; m.aksi = Pemandu.aksiGaya(d, G); break; } if (d.fase === "tarik") { if (this.kirim < 2) { this.kirim = 2; m.aksi = "gigit"; } break; } if (d.fase !== "siap" || !G) break; const p = Pemandu.mulai(d, G); if (this.ke([p[0], p[1]], 62)) { if (++this.tahan > 14) { m.tekan = true; this.ganti("tusuk"); this.arah = Pemandu.arah(d, G); } } break; }
			case "tusuk": { if (d.buntu && this.tn > 20) { if (++this.tahan > 10) { m.tekan = false; this.ganti("pindah"); break; } } if (d.fase === "tusuk" && (d.sal || G!.g !== "tegak" || this.tn > 30)) this.P = [this.P[0] + (this.arah[0] * 15 * this.laju) / 60, this.P[1] + (this.arah[1] * 15 * this.laju) / 60]; const c = d.sal, kl = c?.keluar ? d.tampak : G!.henti && c?.udara ? (d.tampak > 1.4 ? 9 : d.tampak * .5) : 0; if (kl > 3.4 || (kl > 1 && this.tn > 60 * 4) || this.tn > 60 * 8) { m.tekan = false; this.ganti("ambil"); if (!kl) this.gagal = `tembus ${this.i}`; } break; }
			case "pindah": { /* rahang mentok sebelum ujung keluar: lepas, lalu pegang jarum lebih ke belakang */ m.tekan = false; if (!this.kirim) { this.kirim = 1; m.aksi = "lepas"; break; } if (d.fase === "tusuk" && this.kirim > 1) { m.tekan = true; this.ganti("tusuk"); break; } if (d.fase !== "lepas" || d.beralih) break; const p = d.jr.titik(d.jr.L * .85); if (this.ke([p[0], p[1]], 60) && this.tn > 24) { m.tekan = true; this.kirim = 2; } break; }
			case "ambil": { m.tekan = false; const p = d.jr.titik(Math.min(1.6, d.tampak * .5)); if (this.ke([p[0], p[1]], 70) && this.tn > 14) { m.tekan = true; this.ganti("cabut"); } break; }
			case "cabut": { if (d.fase === "tarik") { this.ganti("tarik"); break; } if (d.fase === "cabut") { m.tekan = true; this.P = [this.P[0] + (this.arah[0] * 26 * this.laju) / 60, this.P[1] + (this.arah[1] * 26 * this.laju) / 60]; } else if (this.tn > 90) this.ganti("ambil"); break; }
			case "tarik": { if (!this.kirim) { this.kirim = 1; m.aksi = `sisa:${G?.sisa ?? 0}`; } m.tekan = true; const c = d.aktif[d.aktif.length - 1]; if (!c || !G) { this.gagal = "benang lepas"; this.langkah = "selesai"; break; } const h = d.posLubang(c, true), ar = Pemandu.tarikan(d, G), tj: V2 = [jepit(h[0] + ar[0] * 60, -62, 62), jepit(h[1] + ar[1] * 60, -50, 50)], ada = this.ke(tj, 58); if ((ada && this.tn > 40) || (!d.pangkal && d.pjgEkor <= d.o.remEkor + .8 && d.aktif.length < 2)) { if (++this.tahan > 16) { m.tekan = false; this.lanjut(); } } break; }
			case "ikat": { m.tekan = false; if (this.tn > 5 && !this.kirim) { this.kirim = 1; m.aksi = "ikat"; } if (d.fase === "lilit" && this.tn > 34) { this.ganti("lilit"); this.k = d.simpul?.L.length ?? 0; } break; }
			case "lilit": { if (d.fase !== "lilit" || d.beralih || l.a !== "ikat") break; const c = d.pusatLilit, n = l.lilit[this.k], a = this.k % 2 && !l.searah ? -1 : 1, L = d.tL; if (this.tn < 12 || !m.tekan) { this.a0 = Math.atan2(L[1] - c[1], L[0] - c[0]); this.P = [c[0] + Math.cos(this.a0) * 18, c[1] + Math.sin(this.a0) * 18]; this.putaran = 0; m.tekan = this.tn >= 12; break; } this.putaran += (Math.PI * 2 * .95 * this.laju) / 60; const b = this.a0 + a * this.putaran; this.P = [c[0] + Math.cos(b) * 18, c[1] + Math.sin(b) * 18]; if (Math.abs(d.W) >= n - .04) { m.tekan = false; this.ganti("ekor"); } break; }
			case "ekor": { m.tekan = false; const e = d.ujungEkor; if (this.ke([e[0], e[1]], 62) && this.tn > 14) { m.tekan = true; this.ganti("kencang"); } break; }
			case "kencang": { if (l.a !== "ikat") break; if (d.fase !== "kencang") { m.tekan = false; if (d.fase === "lilit" && this.tn > 60) this.ganti("lilit"); break; } if (!d.aktif.length) { this.gagal = "benang lepas"; this.ganti("selesai"); break; } const c = d.pusatLilit, sg = this.k % 2 ? 1 : -1, sb = d.arahSimpul; if (!m.tekan) { m.tekan = true; this.P = [d.nh.p[0], d.nh.p[1]]; break; } const uu = satuan2([sb[0] * sg + .25 * d.o.tangan * Math.abs(sb[1]), sb[1] * sg]); const jd = d.simpul?.L.length === this.k + 1; /* lilitan pengunci cukup rapat ke lilitan sebelumnya; menarik lebih jauh hanya menambah tegangan pada tepi luka */ const cukup = jd && this.k > 0 && d.tarik > this.R.teg * 1.12; if ((!jd || (this.tn < 50 && !cukup) || (!this.k && d.tarik < this.R.teg)) && this.tn < 60 * 9) { const r = jd && this.k ? d.simpul!.a - d.sR + 5 : 62; this.ke([c[0] + uu[0] * r, c[1] + uu[1] * r], this.tn < 40 ? 48 : 28); } else if (++this.tahan > 10) { m.tekan = false; this.k++; if (this.k >= l.lilit.length) this.lanjut(); else this.ganti("lilit"); } break; }
			case "potong": { m.tekan = false; if (l.a !== "potong") break; if (this.tn > 16 && !this.kirim && d.fase === "lilit") { this.kirim = 1; m.aksi = l.ekor ? "potongEkor" : "potong"; } if (d.fase === "potong" && this.tn > 50) { const u = satuan2(d.arahUjung), K = d.K; if (this.ke([K[0] + u[0] * l.l, K[1] + u[1] * l.l], 44) && this.tn > 74) { m.tekan = true; this.lanjut(); } } break; }
		}
		m.x = this.P[0]; m.y = this.P[1]; return m;
	}
}
