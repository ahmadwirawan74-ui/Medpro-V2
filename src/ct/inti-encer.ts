/** MedPro 8 — inti pengenceran obat IV (fungsi murni): satuan dosis, laju pompa dua arah, dan pemeriksaan keselamatan. */
import { konversi } from "./angka";
import { encerkan, spuit, type Encer } from "./rumus";

export interface Satuan { m: string; kg: boolean; per?: "menit" | "jam" | "hari" }
export const urai = (u: string): Satuan => { const p = u.split("/"); return { m: p[0], kg: p.includes("kg"), per: p.includes("menit") ? "menit" : p.includes("jam") ? "jam" : p.includes("hari") ? "hari" : undefined }; };
export const PERJAM = { menit: 60, jam: 1, hari: 1 / 24 } as const;
/** Satuan dosis yang dapat dipakai untuk obat bersatuan u. Antarjenis (mg ↔ IU, mEq ↔ mg) tidak pernah dikonversi. */
export function satuanDosis(u: string, kontinu: boolean): string[] { const M = ["g", "mg", "mcg", "ng"].includes(u) ? ["mg", "mcg", "g", "ng"] : [u]; return kontinu ? [...M.filter((m) => m !== "ng").flatMap((m) => (m === "g" ? ["g/jam"] : [`${m}/kg/menit`, `${m}/menit`, `${m}/kg/jam`, `${m}/jam`])), "mL/jam"] : M.flatMap((m) => (m === "ng" || m === "g" ? [m] : [m, `${m}/kg`])); }
export type Galat = { galat: string };
export const galat = (x: unknown): x is Galat => !!x && typeof x === "object" && "galat" in (x as object);
/** Dosis → jumlah obat dalam satuan wadah (u). Untuk dosis per waktu hasilnya per jam. */
export function keJumlah(d: number, du: string, u: string, bb?: number): number | Galat { const s = urai(du); if (s.kg && !(bb && bb > 0)) return { galat: "Berat badan wajib diisi untuk dosis per kg" }; const k = konversi(1, s.m, u); if (k === null) return { galat: `${s.m} tidak dapat diubah ke ${u} tanpa faktor khusus obat` }; return d * k * (s.kg ? bb! : 1) * (s.per ? PERJAM[s.per] : 1); }
/** Laju pompa (mL/jam) dari dosis per waktu. kons = u per mL. */
export function lajuPompa(d: number, du: string, u: string, kons: number, bb?: number): number | Galat { if (du === "mL/jam") return d; if (!(kons > 0)) return { galat: "Konsentrasi belum dapat dihitung" }; const j = keJumlah(d, du, u, bb); return galat(j) ? j : j / kons; }
/** Kebalikannya: dosis dari laju pompa yang sedang berjalan. */
export function dosisPompa(ml: number, du: string, u: string, kons: number, bb?: number): number | Galat { if (du === "mL/jam") return ml; const satu = keJumlah(1, du, u, bb); return galat(satu) ? satu : (ml * kons) / satu; }
export const tetes = (mlJam: number, faktor: number) => (mlJam * faktor) / 60;

export interface Masuk { m: "bolus" | "intermiten" | "kontinu"; u: string; isi: number; volStok: number; /** jumlah obat yang dimasukkan */ d: number; du: string; bb?: number; volAkhir: number; cara: "ganti" | "tambah"; mnt?: number; /** kontinu */ r?: number; ru?: string }
export interface Keluar extends Encer { /** mL/jam */ laju?: number; /** menit sampai habis */ lama?: number; /** satuan u per menit */ perMenit?: number; sp: ReturnType<typeof spuit> }
export function hitungEncer(x: Masuk): Keluar | Galat {
	if (!(x.isi > 0) || !(x.volStok > 0)) return { galat: "Isi dan volume wadah harus lebih dari 0" }; const j = keJumlah(x.d, x.du, x.u, x.bb); if (galat(j)) return j; if (!(j > 0)) return { galat: "Dosis harus lebih dari 0" }; if (!(x.volAkhir > 0)) return { galat: "Volume akhir harus lebih dari 0" };
	const e = encerkan(j, x.isi, x.volStok, x.volAkhir, x.cara); if (e.volPelarut < -1e-9) return { galat: `Volume obat (${Math.round(e.volAmbil * 100) / 100} mL) melebihi volume akhir. Perbesar volume akhir atau pakai sediaan lebih pekat` }; const k: Keluar = { ...e, sp: spuit(e.volAmbil) };
	if (x.m === "kontinu") { if (x.r !== undefined && x.ru) { const l = lajuPompa(x.r, x.ru, x.u, e.kons, x.bb); if (galat(l)) return l; if (l > 0) { k.laju = l; k.lama = (e.volAkhir / l) * 60; k.perMenit = (l * e.kons) / 60; } } } else if (x.mnt && x.mnt > 0) { k.laju = e.volAkhir / (x.mnt / 60); k.lama = x.mnt; k.perMenit = j / x.mnt; } return k;
}
export interface Batas { kMaks?: number; kMin?: number; kN?: string; rMaks?: [number, "menit" | "jam"]; mntMin?: number; mntMaks?: number; lazim?: [number, number, string]; pel?: Record<string, string | undefined>; pelN?: string }
export type Pesan = { t: "bahaya" | "hati" | "info"; s: string };
/** Bandingkan hasil dengan batas obat. Tidak mengubah angka apa pun; hanya memberi tahu. */
export function periksaEncer(x: Masuk, k: Keluar, b: Batas, pelarut: string, f: (n: number) => string): Pesan[] {
	const P: Pesan[] = [], E = 1e-9, st = b.pel?.[pelarut]; if (st === "tidak") P.push({ t: "bahaya", s: `${pelarut} tidak boleh dipakai untuk obat ini. ${b.pelN ?? ""}`.trim() }); else if (st === "syarat") P.push({ t: "hati", s: `${pelarut}: ${b.pelN ?? "hanya dengan syarat tertentu"}` }); else if (b.pel && !st) P.push({ t: "hati", s: `Belum ada data untuk ${pelarut}. Yang tercatat: ${Object.entries(b.pel).filter(([, v]) => v === "ya").map(([n]) => n).join(", ")}` });
	if (b.kMaks && k.kons > b.kMaks + E) P.push({ t: "bahaya", s: `Konsentrasi ${f(k.kons)} ${x.u}/mL di atas batas (${b.kN ?? `≤ ${f(b.kMaks)} ${x.u}/mL`}). Volume akhir paling sedikit ${f(k.obat / b.kMaks)} mL` }); if (b.kMin && k.kons < b.kMin - E) P.push({ t: "bahaya", s: `Konsentrasi ${f(k.kons)} ${x.u}/mL terlalu encer (${b.kN ?? `≥ ${f(b.kMin)} ${x.u}/mL`}). Volume akhir paling banyak ${f(k.obat / b.kMin)} mL` });
	if (b.rMaks && k.perMenit !== undefined) { const r = b.rMaks[1] === "menit" ? k.perMenit : k.perMenit * 60; if (r > b.rMaks[0] + E) P.push({ t: "bahaya", s: `Laju ${f(r)} ${x.u}/${b.rMaks[1]} melebihi ${f(b.rMaks[0])} ${x.u}/${b.rMaks[1]}. Durasi paling singkat ${f(Math.ceil(k.obat / b.rMaks[0] / (b.rMaks[1] === "jam" ? 1 / 60 : 1)))} menit` }); } if (b.mntMin && x.m === "intermiten" && x.mnt && x.mnt < b.mntMin) P.push({ t: "bahaya", s: `Durasi ${f(x.mnt)} menit lebih singkat dari ${f(b.mntMin)} menit` }); if (b.mntMaks && x.mnt && x.mnt > b.mntMaks) P.push({ t: "hati", s: `Durasi melebihi ${f(b.mntMaks)} menit` });
	if (x.m === "kontinu" && b.lazim && x.r !== undefined && x.ru === b.lazim[2] && (x.r < b.lazim[0] - E || x.r > b.lazim[1] + E)) P.push({ t: "hati", s: `Dosis ${f(x.r)} ${x.ru} di luar rentang lazim ${f(b.lazim[0])}–${f(b.lazim[1])}. Periksa angka dan satuannya` });
	if (k.volAmbil < .1) P.push({ t: "hati", s: `Volume ambil ${f(k.volAmbil)} mL terlalu kecil untuk diukur akurat. Pertimbangkan pengenceran bertingkat` }); if (k.wadah > 10) P.push({ t: "hati", s: `Perlu ${k.wadah} wadah. Periksa kembali dosis dan satuannya` }); const beda = Math.abs(k.sp.baca - k.volAmbil / k.sp.n); if (k.volAmbil / k.sp.n > 0 && beda / (k.volAmbil / k.sp.n) > .001) P.push({ t: "info", s: `Volume persis ${f(k.volAmbil / k.sp.n)} mL; garis terdekat pada spuit ${k.sp.uk} mL adalah ${f(k.sp.baca)} mL (selisih ${f((beda / (k.volAmbil / k.sp.n)) * 100)}%)` }); if (k.lama && x.m === "kontinu" && k.lama < 60) P.push({ t: "hati", s: `Habis dalam ${f(k.lama)} menit. Siapkan pengganti atau pakai konsentrasi lebih pekat` }); return P;
}
