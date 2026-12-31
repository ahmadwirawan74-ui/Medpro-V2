/** Radiologi — menyusun dan memulai setiap jenis latihan (R02–R24) dari satu mesin sesi yang sama. */
import { acakBenih, antrean, gRL, isoKini, simpanRL, tertukar } from "../rl/inti";
import { kecil, dsToast, type HubView } from "../rl/dasar";
import { diseaseById } from "../med-dis";
import type { AsalRL } from "../rl/buka";
import { KASUS_R, kasusBaruCt, kasusR, kasusSiap, siapR, type KasusR } from "./kasus";
import { NORMAL, temuan } from "./temuan";
import { pilihKasus, saring, sesiBaru, tugasSah, type ButirR, type JTugas, type Saring, type SesiR } from "./tugas";
import { VIGNET } from "./vignet";
import { kegR } from "./pintu";

export interface Kegiatan { id: string; t: string; d: string; g: string; c: string; j?: JTugas; menu: "atlas" | "latihan" | "jaga" | "tinjauan"; /** kasus yang bisa dipakai */ bisa: (k: KasusR) => boolean }
const sah = (j: JTugas) => (k: KasusR) => tugasSah(k).includes(j);
/** Semua kegiatan yang memakai butir tunggal; kegiatan lain (peta, jaga, OSCE, teman, harian, …) punya pintunya sendiri di halaman. */
const KG = (id: string, bisa: (k: KasusR) => boolean, j?: JTugas): Kegiatan => { const [, t, d, g, c] = kegR(id); return { id, t, d, g, c, j, menu: "latihan", bisa }; };
export const KEG: Kegiatan[] = [
	KG("R02", sah("ada"), "ada"), KG("R03", sah("lokasi"), "lokasi"), KG("R04", sah("iris"), "iris"), KG("R05", sah("batas"), "batas"), KG("R07", (k) => k.bukti !== "teknis" && k.bukti !== "diskusi" && !k.waktu),
	KG("R08", sah("ubah"), "ubah"), KG("R09", sah("struktur"), "struktur"), KG("R10", sah("tampilan"), "tampilan"), KG("R12", (k) => k.bukti === "teknis" || (k.mod === "XR" && k.asal === "asli" && k.bukti !== "diskusi"), "mutu"),
	KG("R13", sah("lapor"), "lapor"), KG("R14", sah("koreksi"), "koreksi"), KG("R24", sah("ajar"), "ajar"),
];
/** Pasangan yang kerap tertukar dan bisa dilatih dengan citra yang ada. */
export const DUEL: [string, string][] = [["edh", "sdh"], ["efusi", "konsol"], ["ich", "edh"], ["massa", "nodul"], ["sah", "ivh"], ["pntx", "emfi"], ["kardio", "efusi"], ["bline", "aline"], ["infark", "sdhk"], ["edema", "konsol"]];
export const sudahKerja = (h: HubView): Map<string, number> => { const M = new Map<string, number>(); for (const u of gRL(h).U) if (u.m === "rad") { const k = u.o.split("#")[0]; M.set(k, (M.get(k) ?? 0) + 1); } return M; };
const bn = () => Math.floor(Math.random() * 1e9);
const but = (k: KasusR, j: JTugas, o: Partial<ButirR> = {}): ButirR => ({ k: k.id, j, b: bn(), ...o });
export function buka(h: HubView, S: SesiR) { const G = gRL(h); if (!S.B.length) { dsToast(h.contentEl, "Belum ada kasus yang cocok. Pasang paket citra atau longgarkan saringan.", { kind: "warning" }); return; } G.S.rad = S; simpanRL(h); LIHAT.sesi = true; h.scrollTopNext = true; if (h.page === "mradio") h.renderPage(); else h.navigate("mradio"); }
/** Dipakai halaman untuk tahu bahwa sesi harus langsung ditampilkan. */
export const LIHAT = { sesi: false };

/** Campuran seimbang: temuan dan kasus tanpa temuan, tugas berganti-ganti sesuai bukti. */
export function campur(h: HubView, n: number, S: Saring = {}, o: { j?: JTugas[]; normal?: number } = {}): ButirR[] {
	const L = saring(S).filter((k) => k.bukti !== "diskusi" && k.bukti !== "teknis" && !k.waktu), A = acakBenih(bn()), N = L.filter((k) => NORMAL.has(k.tem[0])), P = L.filter((k) => !NORMAL.has(k.tem[0])), nn = Math.min(N.length, o.normal ?? Math.round(n * .2)), S9 = sudahKerja(h), K = A.kocok([...pilihKasus(P, n - nn, S9, bn()), ...pilihKasus(N, nn, S9, bn())]);
	return K.map((k, i) => { const T = tugasSah(k), J = (o.j ?? ["tafsir", "tafsir", "lokasi", "ada"]).filter((j) => T.includes(j)); return but(k, J.length ? J[i % J.length] : "tafsir"); });
}
export const tigaMenit = (h: HubView, S: Saring = {}) => buka(h, sesiBaru("cepat", "Latihan 3 menit", campur(h, 4, S)));
export const jaga = (h: HubView, n = 5) => { const V = acakBenih(bn()).kocok(VIGNET.filter((v) => { const k = kasusR(v.k); return k && siapR(k); })).slice(0, n); buka(h, sesiBaru("jaga", "Jaga IGD", V.map((v) => but(kasusR(v.k)!, "tafsir", { vg: v.id })), { buta: true })); };
export const ujian = (h: HubView, n = 10, waktu = 90) => buka(h, sesiBaru("ujian", "Ujian buta", campur(h, n, {}, { j: ["tafsir", "tafsir", "ada", "lokasi"], normal: 2 }), { buta: true, waktu }));
export function kegiatan(h: HubView, K: Kegiatan, S: Saring = {}, n = 5) {
	if (K.id === "R07") { duel(h); return; } const L = saring(S).filter(K.bisa); let B: ButirR[];
	if (K.j === "struktur") { B = []; const A = acakBenih(bn()); for (const k of A.kocok(L).slice(0, 3)) for (const s of A.kocok(["Hati", "Aorta", "Limpa", "Ginjal kanan", "Vena kava inferior", "Korpus vertebra", "Lambung", "Kandung empedu", "Otot psoas"]).slice(0, 2)) B.push(but(k, "struktur", { tg: s })); }
	else if (K.id === "R12") { const T = L.filter((k) => k.bukti === "teknis"), Y = L.filter((k) => k.bukti !== "teknis"), S9 = sudahKerja(h); B = acakBenih(bn()).kocok([...pilihKasus(T, 3, S9, bn()), ...pilihKasus(Y, 2, S9, bn())]).map((k) => but(k, "mutu")); }
	else if (K.j === "ada") { const S9 = sudahKerja(h), T = L.filter((k) => k.bukti === "teknis"), N = L.filter((k) => NORMAL.has(k.tem[0])), P = L.filter((k) => !NORMAL.has(k.tem[0]) && k.bukti !== "teknis"); B = acakBenih(bn()).kocok([...pilihKasus(P, 3, S9, bn()), ...pilihKasus(N, 2, S9, bn()), ...pilihKasus(T, 1, S9, bn())]).map((k) => but(k, "ada")); }
	else B = pilihKasus(L, K.j === "lapor" || K.j === "ajar" ? 2 : n, sudahKerja(h), bn()).map((k) => but(k, K.j!)); buka(h, sesiBaru(K.id, K.t, B, { waktu: K.j === "lapor" && gRL(h).atur.waktu ? 60 : undefined }));
}
export function duel(h: HubView, P?: [string, string]) { const ada = DUEL.filter(([a, b]) => [a, b].every((t) => kasusSiap().some((k) => k.tem[0] === t))), T = tertukar(h, (x) => { try { temuan(x); return true; } catch { return false; } }).map((x) => [x.a, x.b] as [string, string]).find(([a, b]) => ada.some((d) => d.includes(a) && d.includes(b))), p = P ?? T ?? acakBenih(bn()).ambil(ada.length ? ada : DUEL), S9 = sudahKerja(h), K = p.flatMap((t) => { const L = saring({ tem: [t] }).filter((k) => !k.waktu && k.bukti !== "teknis"), X = pilihKasus(L, 3, S9, bn()); while (X.length < 2 && ["edh", "sdh", "sdhk", "sah", "ich", "infark"].includes(t)) X.push(kasusBaruCt(bn() % 1000000, [t])); return X; }); buka(h, sesiBaru("R07", `Duel: ${temuan(p[0]).t} dan ${kecil(temuan(p[1]).t)}`, acakBenih(bn()).kocok(K).map((k) => but(k, "tafsir", { op: [...p] })))); }
/** Belajar dari halaman penyakit: topiknya memang sudah diketahui, jadi yang dilatih ciri, letak, dan pembeda. */
export function latihPenyakit(h: HubView, dz: string, asal?: AsalRL): boolean {
	const nama = diseaseById(dz)?.name ?? "", L = kasusSiap().filter((k) => k.bukti !== "teknis" && k.bukti !== "diskusi" && temuan(k.tem[0]).dz.some(([d, j]) => d === dz && (j === "diagnosis" || j === "temuan"))); if (!L.length) return false; const S9 = sudahKerja(h), UM: Record<string, number> = { XR: 0, CT: 1, MRI: 2, US: 3 }, W = L.filter((k) => !k.waktu), u0 = Math.min(...W.map((k) => UM[k.mod] ?? 9)), Lz = W.filter((k) => (UM[k.mod] ?? 9) === u0), Ln = W.filter((k) => (UM[k.mod] ?? 9) !== u0), X0 = pilihKasus(Lz, Ln.length ? 2 : 3, S9, bn()), X = [...X0, ...pilihKasus(Ln, 3 - X0.length, S9, bn())], B: ButirR[] = []; X.forEach((k, i) => { const T = tugasSah(k), J: JTugas[] = i === 0 ? ["tafsir"] : i === 1 ? ["lokasi", "iris", "tafsir"] : ["tampilan", "koreksi", "tafsir"]; B.push(but(k, J.find((j) => T.includes(j)) ?? "tafsir")); }); const lain = temuan(X[0]?.tem[0] ?? L[0].tem[0]).ddx.filter((t) => !NORMAL.has(t)), P = saring({ tem: lain }).filter((k) => k.bukti !== "teknis" && !k.waktu); if (P.length) B.push(but(pilihKasus(P, 1, S9, bn())[0], "tafsir")); const U = L.find((k) => k.waktu); if (U) B.push(but(U, "ubah"));
	buka(h, sesiBaru("topik", `Citra: ${nama}`, B, { dz, asal: asal ?? { p: "medpenyakit", t: "Kembali ke materi", dz } })); return true;
}
/** Tantangan akhir bab: kasus baru, pembanding, dan satu soal keterbatasan. */
export function akhirBab(h: HubView, tem: string[], judul: string, dz?: string) { const S9 = sudahKerja(h), L = saring({ tem }).filter((k) => !k.waktu), dd = [...new Set(tem.flatMap((t) => temuan(t).ddx))].filter((t) => !tem.includes(t)), P = saring({ tem: dd }).filter((k) => !k.waktu && k.bukti !== "teknis"), T = kasusSiap().filter((k) => k.bukti === "teknis"), X = pilihKasus(L, 3, S9, bn()), B = [...X.map((k, i) => but(k, i === 1 && tugasSah(k).includes("lokasi") ? "lokasi" : i === 2 && tugasSah(k).includes("lapor") ? "konsulen" : "tafsir")), ...pilihKasus(P, 2, S9, bn()).map((k) => but(k, "tafsir"))]; if (L[0]?.mod === "XR" && T.length) B.push(but(pilihKasus(T, 1, S9, bn())[0], "mutu")); buka(h, sesiBaru("R20", `Akhir bab: ${judul}`, acakBenih(bn()).kocok(B), { dz, asal: dz ? { p: "medpenyakit", t: "Kembali ke materi", dz } : undefined })); }
/** Sesi anonim dari dua atau tiga penyakit (diagnosis banding). */
export function bandingPenyakit(h: HubView, dz: string[], asal?: AsalRL): boolean { const S9 = sudahKerja(h), T = dz.map((d) => [...new Set(kasusSiap().filter((k) => temuan(k.tem[0]).dz.some(([x, j]) => x === d && (j === "diagnosis" || j === "temuan"))).map((k) => k.tem[0]))][0]).filter(Boolean); if (new Set(T).size < 2) return false; const op = [...new Set(T)], K = op.flatMap((t) => pilihKasus(saring({ tem: [t] }).filter((k) => !k.waktu), 2, S9, bn())); buka(h, sesiBaru("ddx", "Diagnosis banding", acakBenih(bn()).kocok(K).map((k) => but(k, "tafsir", { op })), { asal })); return true; }

// ---------------------------------------------------------------- tinjauan
export interface JejakR { pd?: ButirR["pd"]; td?: ButirR["td"]; pilih?: string; ciri?: string; y?: 0 | 1 | 2; t: number; b: number; tg?: string }
export const jejakSalah = (h: HubView) => Object.entries((gRL(h).milik.jejak ?? {}) as Record<string, JejakR>).map(([k, v]) => { const [id, j] = k.split("|"); return { id, j: j as JTugas, ...v }; }).filter((x) => kasusR(x.id)).sort((a, b) => Number(b.y === 2) - Number(a.y === 2) || b.t - a.t);
/** Putar ulang: kembali ke irisan dan tanda saat keliru, jawabannya disembunyikan. `yakin` hanya yang salah saat yakin. */
export function putarUlang(h: HubView, yakin = false, n = 5) { const L = jejakSalah(h).filter((x) => (!yakin || x.y === 2) && siapR(kasusR(x.id)!)).slice(0, n); buka(h, sesiBaru(yakin ? "R22" : "R21", yakin ? "Yakin tapi keliru" : "Putar ulang kesalahan", L.map((x) => ({ k: x.id, j: x.j, b: x.b, tg: x.tg, lama: { pd: x.pd, td: x.td, pilih: x.pilih, ciri: x.ciri, y: x.y } })))); }
/** Tinjauan hari ini: urutan prioritas ditambah satu kasus yang belum pernah dilihat. */
export function tinjauHariIni(h: HubView, n = 6) { const Q = antrean(h, "rad").map((q) => ({ q, k: kasusR(q.o.split("#")[0]) })).filter((x) => x.k && siapR(x.k)).slice(0, n), S9 = sudahKerja(h), baru = kasusSiap().filter((k) => !S9.has(k.id) && k.bukti !== "teknis" && k.bukti !== "diskusi" && !k.waktu), B = Q.map(({ q, k }) => but(k!, q.j as JTugas, { tg: q.o.split("#")[1] })); if (baru.length) B.push(but(pilihKasus(baru, 1, S9, bn())[0], "tafsir")); buka(h, sesiBaru("tinjau", "Tinjauan hari ini", B)); }
export interface Harian { d: string; k: string; s?: string }
/** Satu kasus per hari dari kasus yang bisa dibuka di perangkat ini. */
export function harian(h: HubView): Harian | null { const G = gRL(h), d = isoKini(), x = G.milik.harian as Harian | undefined; if (x?.d === d && kasusR(x.k)) return x; const S9 = sudahKerja(h), L = kasusSiap().filter((k) => k.bukti !== "teknis" && k.bukti !== "diskusi" && !k.waktu && !NORMAL.has(k.tem[0])), B = L.filter((k) => !S9.has(k.id)), A = acakBenih("harian" + d); if (!L.length) return null; const y = { d, k: A.ambil(B.length ? B : L).id }; G.milik.harian = y; return y; }
export function mulaiHarian(h: HubView) { const x = harian(h); if (!x) return; const G = gRL(h), S = sesiBaru("harian", "Kasus misteri hari ini", [but(kasusR(x.k)!, "tafsir")]); x.s = S.id; G.milik.harian = x; buka(h, S); }
export function teman(h: HubView, a: string, b: string, n = 3) { const A = acakBenih(bn()), T = A.kocok([...new Set(kasusSiap().filter((k) => k.bukti !== "teknis" && k.bukti !== "diskusi" && !k.waktu).map((k) => k.tem[0]))].filter((t) => saring({ tem: [t] }).filter((k) => !k.waktu).length >= 2)).slice(0, n), B: ButirR[] = []; for (const t of T) { const K = A.kocok(saring({ tem: [t] }).filter((k) => !k.waktu)).slice(0, 2); B.push(but(K[0], "tafsir", { pm: 1 }), but(K[1], "tafsir", { pm: 2 })); } B.sort((p, q) => p.pm! - q.pm!); buka(h, sesiBaru("teman", "Tantangan teman", B, { buta: true, pm: [a || "Pemain 1", b || "Pemain 2"] })); }
export const rekonstruksi = (h: HubView, id?: string) => { const V = VIGNET.filter((v) => { const k = kasusR(v.k); return k && siapR(k); }), L = id ? V.filter((v) => v.id === id) : acakBenih(bn()).kocok(V).slice(0, 1); buka(h, sesiBaru("R11", "Rekonstruksi kasus", L.map((v) => but(kasusR(v.k)!, "bertahap", { vg: v.id })))); };
export const konsulen = (h: HubView, S: Saring = {}) => { const L = saring(S).filter((k) => sah("konsulen")(k) && !NORMAL.has(k.tem[0]) && (temuan(k.tem[0]).tanya?.length ?? 0) > 0); buka(h, sesiBaru("R15", "Konsulen bertanya", pilihKasus(L, 2, sudahKerja(h), bn()).map((k) => but(k, "konsulen")))); };
export const semuaTemuanSiap = () => [...new Set(kasusSiap().map((k) => k.tem[0]))]; export const jumlahKasus = () => KASUS_R.length;
