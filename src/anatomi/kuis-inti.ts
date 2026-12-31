/** Anatomy Lab — dua belas mode latihan, pengaturannya, dan penyusunan soalnya. Tidak ada tampilan di sini, jadi semuanya bisa diuji. */
import { aid } from "../aid/index";
import { ilmu} from "../anat3d-store";
import { adaptif, type Toko } from "./inti";
import type { Sisi } from "./jawab";
import { KASUS, RUJUKAN, type Kasus } from "./detektif";
import { lekatTulang } from "./lekatan";
import { acak, butir, butirDari, pengecoh, pilih, type Butir } from "./soal";
import { type Sis } from "./sistem";
import { namaU } from "./tampil";

export type IdMode = "nama" | "temukan" | "kilat" | "bertahan" | "label" | "puzel" | "hilang" | "buta" | "relasi" | "ujian" | "osce" | "detektif";
export interface InfoMode { id: IdMode; n: string; en: string; d: string; g: string; c: string; atur: ("isi" | "sulit" | "jumlah" | "waktu" | "stase" | "cara" | "tanda" | "pandang" | "puzel")[] }
export const MODE12: InfoMode[] = [
	{ id: "nama", n: "Sebutkan namanya", en: "Name It", d: "Satu struktur disorot, Anda menuliskan namanya.", g: "tulis", c: "#2f6fed", atur: ["isi", "sulit", "jumlah", "cara", "tanda"] },
	{ id: "temukan", n: "Temukan strukturnya", en: "Find It", d: "Namanya disebut, Anda mencarinya di model.", g: "cari", c: "#0e9f7a", atur: ["isi", "sulit", "jumlah", "tanda"] },
	{ id: "kilat", n: "Adu cepat", en: "Speed", d: "Jawab sebanyak mungkin sebelum waktunya habis.", g: "stopwatch", c: "#d9730d", atur: ["isi", "sulit", "waktu"] },
	{ id: "bertahan", n: "Bertahan", en: "Survival", d: "Tiga nyawa, soalnya makin sulit.", g: "jantung", c: "#e5484d", atur: ["isi", "cara"] },
	{ id: "label", n: "Pasang label", en: "Drag and Label", d: "Seret nama ke tempatnya pada model.", g: "label", c: "#7c5cfc", atur: ["pandang"] },
	{ id: "puzel", n: "Susun kembali", en: "Puzzle", d: "Kembalikan potongan tubuh ke letak asalnya.", g: "puzzle", c: "#d6336c", atur: ["puzel"] },
	{ id: "hilang", n: "Apa yang hilang", en: "Missing Structure", d: "Satu struktur dilepas dari model, tebak yang mana.", g: "kotak", c: "#0891b2", atur: ["pandang", "jumlah"] },
	{ id: "buta", n: "Tanpa bantuan", en: "Blind", d: "Model satu warna, tanpa label, petunjuk, atau pilihan.", g: "bulan", c: "#475569", atur: ["isi", "sulit", "jumlah", "tanda"] },
	{ id: "relasi", n: "Hubungan antarstruktur", en: "Relations", d: "Letak tetangga, persarafan, dan perlekatan.", g: "peta", c: "#2f9e44", atur: ["isi", "jumlah"] },
	{ id: "ujian", n: "Ujian akhir", en: "Final Examination", d: "Waktu terbatas, pembahasan di akhir, nilai tersimpan.", g: "checklist", c: "#1d4ed8", atur: ["isi", "sulit", "jumlah", "waktu", "tanda"] },
	{ id: "osce", n: "Spotter OSCE", en: "OSCE Spotter", d: "Stase berpindah sendiri saat waktunya habis.", g: "osce", c: "#b45309", atur: ["isi", "sulit", "jumlah", "stase"] },
	{ id: "detektif", n: "Detektif klinis", en: "Clinical Detective", d: "Baca kasusnya, tentukan struktur yang terlibat.", g: "igd", c: "#9333ea", atur: ["jumlah"] },
];
export const infoM = (id: IdMode) => MODE12.find((x) => x.id === id)!;
export interface Kon { mode: IdMode; sis: Sis[]; reg: string[]; t: 1 | 2 | 3; n: number; waktu: number; stase: number; cara: "ketik" | "pilih"; tanda: boolean; wajibSisi: boolean; pandang: string; puzel: string; ids?: string[]; judul?: string; jenis?: "harian" | "bos" | "lemah"; benih?: string }
export const konAwal = (m: IdMode): Kon => ({ mode: m, sis: m === "relasi" ? ["otot"] : ["otot", "rangka"], reg: [], t: 1, n: m === "ujian" ? 20 : m === "detektif" ? 8 : 10, waktu: m === "ujian" ? 600 : 60, stase: 45, cara: m === "nama" || m === "bertahan" ? "ketik" : "pilih", tanda: false, wajibSisi: false, pandang: "wajah", puzel: "karpal" });
export interface Opsi { t: string; s?: string; benar: boolean; b?: string }
export interface Soal { b: Butir | null; sisi: Sisi; tanya: string; ket?: string; cara: "ketik" | "pilih" | "tunjuk"; opsi?: Opsi[]; kunci: string; bahas?: string; ruj?: string[]; /** struktur yang disorot saat ditanya dan setelah dijawab */ sorot?: string[]; buka?: string[]; jenis?: "nama" | "arah" | "saraf" | "lekat" | "kasus" | "hilang" }
export const namaB = (b: Butir): string => (b.j === "tanda" ? b.la || b.en : namaU(b.base));
export const lainB = (b: Butir): string => { const u = namaB(b).toLowerCase(); return [b.la, b.n.includes("/") ? "" : b.n, b.en].filter((x, i, a) => x && x.toLowerCase() !== u && a.indexOf(x) === i).slice(0, 2).join(" · "); };
/** Keterangan singkat setelah menjawab, hanya dari data yang ada. */
export function infoB(b: Butir): string { if (b.j === "tanda") return `Penanda pada ${namaU(b.induk!.replace(/\.[lr]$/, "")).toLowerCase()}.`; const a = aid(b.base); if (!a) return ""; if (a.d) { const k = a.d.split(/(?<=\.)\s/); return k[0].length < 70 && k[1] ? `${k[0]} ${k[1]}` : k[0]; } if (a.o || a.i) return [a.o && `Origo: ${a.o}`, a.i && `insersio: ${a.i}`, a.v && `persarafan: ${a.v}`].filter(Boolean).join("; ") + "."; return a.k ?? a.a ?? ""; }
const opsiNama = (b: Butir, T: Toko, dari: Butir[], r: () => number): Opsi[] => acak([{ t: namaB(b), s: lainB(b).split(" · ")[0], benar: true, b: b.id }, ...pengecoh(b, 3, Object.entries(T.k[b.id]?.k ?? {}).sort((x, y) => y[1] - x[1]).map((x) => x[0]), dari, r).map((x) => ({ t: namaB(x), s: lainB(x).split(" · ")[0], benar: false, b: x.id }))], r);
export const soalNama = (b: Butir, cara: "ketik" | "pilih", T: Toko, dari: Butir[], r: () => number, sisi: Sisi = "r"): Soal => ({ b, sisi: b.j === "obj" && b.os.some((o) => o.side) ? sisi : "", tanya: b.j === "tanda" ? "Apa nama bagian yang ditunjuk pin?" : "Apa nama struktur yang disorot?", cara, opsi: cara === "pilih" ? opsiNama(b, T, dari, r) : undefined, kunci: namaB(b), sorot: [b.id], jenis: "nama" });
export const soalTunjuk = (b: Butir): Soal => ({ b, sisi: "", tanya: namaB(b), ket: lainB(b).split(" · ")[0], cara: "tunjuk", kunci: namaB(b), jenis: "nama" });
const ARAH: Record<string, string> = { m: "medial", l: "lateral", s: "superior", i: "inferior", a: "anterior", p: "posterior" }, LAWAN: Record<string, string> = { m: "l", l: "m", s: "i", i: "s", a: "p", p: "a" };
/** Letak tetangga dihitung dari model. Pengecohnya tetangga di sisi berlawanan dan struktur serumpun yang tidak bersebelahan. */
export function soalArah(b: Butir, r: () => number): Soal | null {
	const N = ilmu(b.base)?.tetangga ?? [], ada = N.filter((x) => x.arah && x.porsi >= 6 && butirDari(x.base)); if (!ada.length) return null; const x = ada[Math.floor(r() * Math.min(3, ada.length))], semua = new Set(N.map((y) => y.base)), B = butirDari(x.base)!, nm = new Set([namaB(B), namaB(b)]), salah: Butir[] = [];
	for (const y of [...N.filter((q) => q.arah === LAWAN[x.arah]).map((q) => butirDari(q.base)), ...acak(butir().filter((q) => q.j === "obj" && q.sis === B.sis && q.reg.some((g) => b.reg.includes(g)) && !semua.has(q.base)), r), ...acak(butir().filter((q) => q.j === "obj" && q.sis === B.sis && !semua.has(q.base)), r)]) if (y && salah.length < 3 && !nm.has(namaB(y)) && y.base !== b.base) { nm.add(namaB(y)); salah.push(y); } if (salah.length < 3) return null;
	return { b, sisi: "", tanya: `Struktur mana yang terletak di sebelah ${ARAH[x.arah]} ${namaB(b)}?`, cara: "pilih", opsi: acak([{ t: namaB(B), benar: true, b: B.id }, ...salah.map((y) => ({ t: namaB(y), benar: false, b: y.id }))], r), kunci: namaB(B), sorot: [b.id], buka: [B.id], bahas: `${namaB(B)} bersebelahan langsung di sisi ${ARAH[x.arah]}. Letaknya dihitung dari jarak permukaan pada model.`, jenis: "arah" };
}
const sarafUtama = (v: string): string => { const m = /\bN(?:n)?\.\s*[A-Za-z]+(?:\s[a-z]+)*/.exec(v.replace(/\(.*?\)/g, "")); return m ? m[0].replace(/\s+(?:dan|serta|cabang|ramus|dari|untuk|melalui|lewat|bagian)\b.*$/, "").trim() : ""; };
/** Persarafan hanya ditanyakan bila keterangannya cocok dengan sumber kedua. */
export function soalSaraf(b: Butir, r: () => number): Soal | null { const v = aid(b.base)?.v, u = ilmu(b.base)?.cek.v; if (!v || !u) return null; const n = sarafUtama(v); if (!n) return null; const p = new Set<string>(); for (const x of acak(butir().filter((q) => q.sis === "otot"), r)) { const y = aid(x.base)?.v ?? "", m = sarafUtama(y); if (m && m !== n && !v.toLowerCase().includes(m.toLowerCase().replace(/^nn?\.\s*/, "").split(" ")[0])) p.add(m); if (p.size >= 3) break; } if (p.size < 3) return null; return { b, sisi: "r", tanya: `Saraf mana yang mempersarafi ${namaB(b)}?`, cara: "pilih", opsi: acak([{ t: n, benar: true }, ...[...p].map((t) => ({ t, benar: false }))], r), kunci: n, sorot: [b.id], bahas: `Persarafan: ${v}. Cocok dengan ${[...u].map((c) => ({ U: "UBERON", W: "Wikipedia" })[c] ?? c).join(" dan ")}.`, jenis: "saraf" }; }
/** Otot yang melekat pada satu tulang, dari daerah perlekatan yang juga cocok dengan keterangan tertulisnya. */
export function soalLekat(tulang: string, r: () => number): Soal | null {
	const B = butirDari(tulang), L = lekatTulang(tulang).filter((l) => { const c = ilmu(l.otot)?.cek; return butirDari(l.otot) && (l.k === "o" ? c?.o : c?.i); }); if (!B || !L.length) return null; const l = L[Math.floor(r() * L.length)], semua = new Set(lekatTulang(tulang).map((x) => x.otot)), M = butirDari(l.otot)!, kata = namaU(tulang).toLowerCase().split(" ").pop()!.slice(0, 6), salah: Butir[] = [], nm = new Set([namaB(M)]);
	for (const y of [...acak(butir().filter((q) => q.sis === "otot" && q.reg.some((g) => M.reg.includes(g))), r), ...acak(butir().filter((q) => q.sis === "otot"), r)]) { const a = aid(y.base); if (salah.length >= 3) break; if (semua.has(y.base) || nm.has(namaB(y)) || !(a?.o || a?.i) || `${a?.o ?? ""} ${a?.i ?? ""}`.toLowerCase().includes(kata)) continue; nm.add(namaB(y)); salah.push(y); } if (salah.length < 3) return null; return { b: M, sisi: "r", tanya: `Otot mana yang ${l.k === "o" ? "berorigo" : "berinsersio"} pada ${namaU(tulang)}?`, cara: "pilih", opsi: acak([{ t: namaB(M), benar: true, b: M.id }, ...salah.map((y) => ({ t: namaB(y), benar: false, b: y.id }))], r), kunci: namaB(M), sorot: [tulang], buka: [M.id], bahas: `${l.k === "o" ? `Origo: ${aid(l.otot)?.o ?? ""}` : `Insersio: ${aid(l.otot)?.i ?? ""}`}.`, jenis: "lekat" };
}
export function soalKasus(c: Kasus, r: () => number): Soal { const B = butirDari(c.a[0]); return { b: B ?? null, sisi: "r", tanya: c.t, ket: c.q, cara: "pilih", opsi: acak([{ t: namaU(c.a[0]), benar: true, b: c.a[0] }, ...c.p.map((x) => ({ t: namaU(x), benar: false, b: x }))], r), kunci: namaU(c.a[0]), buka: c.a, bahas: c.b, ruj: RUJUKAN[c.r], jenis: "kasus" }; }
/** Kumpulan butir sesuai pengaturan. */
export function kumpulan(c: Kon): Butir[] { if (c.ids?.length) return c.ids.map(butirDari).filter((x): x is Butir => !!x); return pilih({ sis: c.sis, reg: c.reg, t: c.mode === "bertahan" ? 3 : c.t, tanda: c.tanda }); }
/** Susun seluruh soal satu sesi. Mode tanpa batas (kilat, bertahan) memakai antrean panjang yang tidak berulang. */
export function susun(c: Kon, T: Toko, r: () => number = Math.random, kini = Date.now()): Soal[] {
	const K = kumpulan(c), n = c.mode === "kilat" ? Math.min(200, K.length) : c.mode === "bertahan" ? Math.min(300, K.length) : c.n; if (c.mode === "detektif") { const L = c.ids?.length ? KASUS.filter((k) => c.ids!.includes(k.id)) : acak(KASUS, r); return L.slice(0, n).map((k) => soalKasus(k, r)); }
	if (c.mode === "relasi") { const O: Soal[] = [], pakai = new Set<string>(); for (const b of acak(K.filter((x) => x.j === "obj"), r)) { if (O.length >= n) break; const L = [b.sis === "otot" ? soalSaraf(b, r) : null, b.sis === "rangka" ? soalLekat(b.base, r) : null, soalArah(b, r)].filter((x): x is Soal => !!x); if (!L.length) continue; const s = L[Math.floor(r() * L.length)]; if (pakai.has(s.tanya)) continue; pakai.add(s.tanya); O.push(s); } return O; }
	const urut = c.jenis === "harian" || c.mode === "ujian" || c.mode === "osce" ? acak(K, r) : c.mode === "bertahan" ? [1, 2, 3].flatMap((t) => acak(K.filter((x) => x.t === t), r).slice(0, t === 1 ? 8 : t === 2 ? 14 : 999)) : adaptif(T, K, n, r, kini);
	const S = urut.slice(0, n).map((b) => { const sisi: Sisi = r() < .5 ? "l" : "r", s = c.wajibSisi ? sisi : "r"; if (c.mode === "temukan") return soalTunjuk(b); if (c.mode === "osce") { const q = r() < .4 ? soalSaraf(b, r) : null; return q ?? soalNama(b, "ketik", T, K, r, s); } return soalNama(b, c.mode === "buta" || c.mode === "ujian" ? "ketik" : c.mode === "kilat" ? "pilih" : c.cara, T, K.length > 8 ? K : butir(), r, s); }); return S;
}
/** Struktur dengan nama jawaban yang salah, bila tulisannya memang nama struktur lain. */
export function kenali(teks: string): Butir | null { const c = teks.trim().toLowerCase().replace(/\s+/g, " "); if (c.length < 4) return null; return butir().find((b) => [b.la, b.en, b.n, namaB(b)].some((x) => x && x.toLowerCase() === c)) ?? null; }
