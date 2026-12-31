/** data.json diganti dari luar (Obsidian Sync, iCloud, Syncthing) selagi MedPro terbuka. Isi baru digabung butir demi butir; yang tidak ada di berkas luar tidak dianggap terhapus. */
import type MedProPlugin from "../main"; import { hashOf } from "../replica"; import { applyAll, pecah } from "../vaultsync"; import { periksaDraf } from "./draf"; import { gabungKlinis, gabungLab, kenali, kunciR, naikkanVersi, type KonflikR, type Luar } from "./perangkat";
type Obj = Record<string, unknown>; const js = (v: unknown) => JSON.stringify(v ?? null), LEWAT = /^g\|[a-z]\|med\.(?:pt|x\.(?:vv10|dev|konf10|cpDrafs?|cpBuang|drafK|vsync|team|tabhub|dosishub|pomo\.run))(\||\.|$)/;
export interface HasilLuar extends Luar { umum: number; draf: number; game: boolean }
export function terapkanLuar(p: MedProPlugin, raw: Obj, dasar: string | null, gameTerbuka: boolean): HasilLuar {
	const mR = (raw.med ?? {}) as Obj, xR = (mR.x ?? {}) as Obj, dB = (dasar ? JSON.parse(dasar) : {}) as Obj, H: HasilLuar = { ...gabungKlinis(p, raw), umum: 0, draf: 0, game: false }, X = ((p.data.med as unknown as Obj).x ??= {}) as Obj;
	// draf: versi berkas dipasang dulu, lalu dibandingkan dengan salinan perangkat ini
	const D0 = (X.cpDrafs ?? {}) as Obj, D1 = (xR.cpDrafs ?? {}) as Obj; X.cpDrafs = { ...D0, ...D1 }; X.cpBuang = { ...((xR.cpBuang ?? {}) as Obj), ...((X.cpBuang ?? {}) as Obj) }; { const K = [...((X.drafK ?? []) as { id: string }[])]; for (const q of (xR.drafK ?? []) as { id: string }[]) if (!K.some((z) => z.id === q.id)) K.push(q); if (K.length) X.drafK = K; } const d = periksaDraf(p); H.draf = d.bentrok; if (d.pulih || d.bentrok) H.simpan = true;
	{ const K = (X.konf10 ?? []) as KonflikR[]; for (const q of (xR.konf10 ?? []) as KonflikR[]) { const i = K.findIndex((z) => z.id === q.id); if (i < 0) K.push(q); else if (q.st === "selesai" && K[i].st !== "selesai") K[i] = q; } if (K.length) X.konf10 = K; } X.dev = { ...((xR.dev ?? {}) as Obj), ...((X.dev ?? {}) as Obj) };
	// selebihnya: tiga arah terhadap isi terakhir yang dikenal perangkat ini
	const L = pecah(p.data.med), R = pecah(mR), B = pecah(dB.med ?? {}); for (const [k, r] of R) { if (LEWAT.test(k) || kunciR(k)) continue; const j = k.split("|")[1]; if (j === "o" || j === "m") continue; const l = L.get(k), b = B.get(k); if (l !== undefined && hashOf(l) === hashOf(r)) continue; if (j === "b") { if (l === undefined) { applyAll(p, k, r); H.umum++; continue; } const lv = (l as { v: Obj }).v, bv = (b as { v: Obj } | undefined)?.v ?? {}, rv = (r as { v: Obj }).v, w = jalan(p, k.split("|")[2]); if (!w) continue; for (const q of Object.keys(rv)) { if (js(lv[q]) === js(rv[q])) continue; if (lv[q] === undefined || js(lv[q]) === js(bv[q])) { w[q] = rv[q]; H.umum++; } else H.simpan = true; } if (Object.keys(lv).some((q) => rv[q] === undefined)) H.simpan = true; continue; }
		if (l === undefined) { if (b === undefined) { applyAll(p, k, r); H.umum++; } else H.simpan = true; continue; } if (b !== undefined && hashOf(l) === hashOf(b)) { applyAll(p, k, r); H.umum++; } else { if (k.startsWith("g|r|med.x.labs.labs|")) applyAll(p, k, gabungLab(l, r)); H.simpan = true; } } for (const k of L.keys()) if (!R.has(k) && !LEWAT.test(k) && !kunciR(k) && !/^g\|[om]\|/.test(k)) { H.simpan = true; break; }
	{ const s = p.data.settings as unknown as Obj, r = (raw.settings ?? {}) as Obj, b = (dB.settings ?? {}) as Obj; for (const q of Object.keys(r)) if (js(s[q]) !== js(r[q])) { if (s[q] === undefined || js(s[q]) === js(b[q])) { s[q] = r[q]; H.umum++; } else H.simpan = true; } } if (typeof raw.xp === "number" && raw.xp !== p.data.xp) { if (raw.xp > (p.data.xp ?? 0)) p.data.xp = raw.xp; else H.simpan = true; }
	// progres game: hanya diambil bila game tertutup dan perangkat ini belum memainkannya sejak berkas terakhir; bila keduanya maju, versi lain disimpan terpisah
	if (raw.game && js(raw.game) !== js(p.data.game)) { const q = p.data as unknown as Obj; if (!p.data.game || (!gameTerbuka && js(p.data.game) === js(dB.game))) { p.data.game = raw.game; H.game = true; } else { if (js(raw.game) !== js(dB.game)) q.gameLain = { t: Date.now(), game: raw.game }; H.simpan = true; } }
	kenali(p); return H;
}
function jalan(p: MedProPlugin, jalur: string): Obj | null { let c: unknown = p.data; for (const k of jalur.split(".")) { if (!c || typeof c !== "object") return null; c = (c as Obj)[k]; } return c && typeof c === "object" ? (c as Obj) : null; }
/** Sidik satu teks panjang, dibaca seluruhnya supaya satu huruf yang berbeda tetap dikenali. */
export function sidikTeks(s: string): string { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; } return `${s.length}:${(a >>> 0).toString(36)}:${(b >>> 0).toString(36)}`; }
/**
 * Simpanan MedPro sendiri di sesi ini. Obsidian mencatat waktu simpanan secara terpisah dari berkasnya, jadi dua simpanan yang berdekatan bisa membuat
 * simpanan sendiri terbaca sebagai perubahan dari luar. Isi yang sama persis dengan salah satu simpanan terakhir tidak digabungkan lagi.
 */
export class Simpanan {
	private L: [number, string][] = []; private n = 0; private akhir = 0;
	mulai(isi: string): number { this.L.push([++this.n, sidikTeks(isi)]); if (this.L.length > 24) this.L.shift(); return this.n; }
	/** Benar bila belum ada simpanan yang lebih baru yang sudah selesai. */
	usai(n: number): boolean { if (n <= this.akhir) return false; this.akhir = n; return true; }
	/** "kini" = simpanan terakhir, "lama" = simpanan sebelumnya yang kembali ke berkas saat tidak ada penulisan berjalan, "jalan" = sedang ditulis lagi. */
	kenal(isi: string): "" | "kini" | "lama" | "jalan" { if (!this.L.length) return ""; const h = sidikTeks(isi); for (let i = this.L.length - 1; i >= 0; i--) if (this.L[i][1] === h) return this.L[i][0] === this.n ? "kini" : this.n === this.akhir ? "lama" : "jalan"; return ""; }
}
/**
 * data.json berubah di luar catatan Obsidian. Pembandingnya diambil sebelum membaca: bila MedPro menyimpan lagi selama pembacaan, isi yang dibaca lebih lama
 * daripada simpanan terbaru dan tidak boleh mengembalikannya. Hasil kosong berarti tidak ada yang perlu dilakukan.
 */
export async function dariLuar(p: MedProPlugin, S: Simpanan, o: { baca: () => Promise<Obj | null>; dasar: () => string | null; pasang: (s: string) => void; game: () => boolean }): Promise<HasilLuar | null> {
	const d0 = o.dasar(), raw = await o.baca(); if (!raw || typeof raw !== "object" || !raw.med) return null; const isi = JSON.stringify(raw), punya = S.kenal(isi); if (punya) { if (punya === "lama") p.requestSave(); return null; }
	naikkanVersi(p); const h = terapkanLuar(p, raw, d0, o.game()); if (o.dasar() === d0) o.pasang(isi); else h.simpan = true; /* berkasnya sudah tertimpa simpanan baru, jadi gabungannya ditulis lagi */ return h;
}
