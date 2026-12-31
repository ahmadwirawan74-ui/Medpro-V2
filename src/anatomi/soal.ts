/**
 * Anatomy Lab — kumpulan butir latihan dari struktur yang benar-benar ada pada model.
 * Satu butir = satu nama (pasangan kiri dan kanan digabung), atau satu penanda bernama pada tulang atau organ.
 */
import { aid } from "../aid/index";
import { NAME_ID } from "../anat3d-names";
import { cleanEn, ilmu, latinOf, nameOf, objects, penanda, type AObj } from "../anat3d-store";
import { HAIR_RE } from "../anat3d-look";
import { akar, Kosakata, urai, type Kunci } from "./jawab";
import { regioO, sistemDari, type Sis } from "./sistem";

export interface Butir { id: string; j: "obj" | "tanda"; base: string; /** nama tampil */ n: string; la: string; en: string; aw: string; sis: Sis; reg: string[]; os: AObj[]; t: 1 | 2 | 3; /** penanda: letak dan struktur induknya */ p?: [number, number, number]; induk?: string }
const bersih = (s: string) => s.replace(/^\s*\((.*)\)\s*$/, (x, y: string) => (/[()]/.test(y) ? x : y)).replace(/\s+/g, " ").trim();
/** Nama yang tidak layak ditanyakan: gabungan, bernomor internal, atau hanya bagian teknis model. */
const TOLAK = /^(?:Skin|Hairs?|Common plantar digital branches|Free taenia|Mesocolic taenia|Omental taenia)|\/\/|mucosa of stomach|spinal ganglion|sulci$|'$|\d{2,}/i;
let SUMBER: AObj[] | null = null, B: Butir[] = [], PETA = new Map<string, Butir>(), KS = new Kosakata(), NAMA = new Map<string, number>(), KUNCI = new Map<string, Kunci[]>(), PERBASE = new Map<string, AObj[]>();
const kunci1 = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function siap() {
	const O = objects(); if (SUMBER === O) return; SUMBER = O; B = []; PETA = new Map(); KS = new Kosakata(); NAMA = new Map(); KUNCI = new Map(); PERBASE = new Map();
	for (const o of O) { const a = PERBASE.get(o.base); if (a) a.push(o); else PERBASE.set(o.base, [o]); }
		for (const [b, os] of PERBASE) { const a = aid(b), la = bersih(latinOf(b) || a?.la || ""), en = bersih(cleanEn(b)); KS.tambah(la); KS.tambah(en); if (a?.id) KS.tambah(a.id); if (NAME_ID[b]) KS.tambah(NAME_ID[b]); if (!HAIR_RE.test(b) && !TOLAK.test(b)) catatNama(new Set([la, en, a?.id ?? "", NAME_ID[b] ?? "", a?.la ?? ""].flatMap((x) => (x ? bentuk(x).map((y) => y.v) : [])).concat((a?.aw ?? "").split(",")).map(kunci1)));
		const o = os[0]; if (o.defHidden || HAIR_RE.test(b) || TOLAK.test(b) || !(la || a?.id)) continue; const r = Math.max(...os.map((x) => x.r)); if (r < 0.0035) continue; const i = ilmu(b), t: 1 | 2 | 3 = i?.uberon && (r > 0.032 || (r > 0.018 && !!a?.aw)) ? 1 : r > 0.013 || i?.uberon ? 2 : 3;
		B.push({ id: b, j: "obj", base: b, n: nameOf(b), la, en, aw: a?.aw ?? "", sis: sistemDari(o), reg: regioO(o), os, t }); }
	for (const p of penanda()) { const ib = p.induk.replace(/\.[lr]$/, ""), os = PERBASE.get(ib) ?? []; if (!p.la || !os.length || /^\[|\/\//.test(p.n)) continue; const la = bersih(p.la), en = bersih(p.n); KS.tambah(la); KS.tambah(en); catatNama(new Set([kunci1(la), kunci1(en)])); const o = os[0]; B.push({ id: "#" + p.n, j: "tanda", base: "#" + p.n, n: la, la, en, aw: "", sis: sistemDari(o), reg: regioO(o), os: [], t: p.ub ? 2 : 3, p: p.p, induk: p.induk }); }
	for (const b of B) PETA.set(b.id, b);
}
export const butir = (): Butir[] => (siap(), B);
export const butirDari = (id: string): Butir | undefined => (siap(), PETA.get(id));
export const kosakata = (): Kosakata => (siap(), KS);
export const objekDari = (base: string): AObj[] => (siap(), PERBASE.get(base) ?? []);
/** Bentuk-bentuk dari satu nama tertulis. "M. rhomboideus (major/minor)" menjadi tiga bentuk; "Nervus fasialis (VII)" menjadi dua. */
export function bentuk(n: string): { v: string; dalam?: boolean }[] {
	const O: { v: string; dalam?: boolean }[] = [], tambah = (v: string, dalam = false) => { const x = v.replace(/\s+/g, " ").trim(); if (x && !O.some((y) => y.v === x)) O.push(dalam ? { v: x, dalam } : { v: x }); };
	const pecah = (t: string): string[] => { const m = /(\S+)\s*\/\s*(\S+)/.exec(t); if (!m) return [t]; const kata = t.slice(m.index).split(/\s+(?!\/)(?<!\/\s)/)[0], alt = kata.split("/").map((x) => x.trim()).filter(Boolean); return alt.flatMap((x) => pecah(t.slice(0, m.index) + x + t.slice(m.index + kata.length))); };
	const m = /^(.*?)\s*\(([^)]*)\)\s*(.*)$/.exec(n); if (!m) { for (const x of pecah(n)) tambah(x); return O; } const luar = `${m[1]} ${m[3]}`, isi = m[2].split(/\s*(?:\/|;|,)\s*/).filter(Boolean); for (const x of pecah(luar)) tambah(x); for (const y of isi) for (const x of pecah(luar)) tambah(`${x} ${y}`); if (isi.length > 1 && !/[\/;]/.test(m[2])) tambah(`${luar} ${m[2]}`); if (isi.length === 1 && !/^[IVX\d+\s]+$/i.test(isi[0])) tambah(isi[0], true); return O;
}
const catatNama = (L: Set<string>) => { for (const k of L) if (k) NAMA.set(k, (NAMA.get(k) ?? 0) + 1); };
/**
 * Nama yang boleh dijawab untuk satu butir. Nama Latin dan Inggris dari sumber selalu berlaku. Bentuk dari kamus Indonesia hanya dipakai bila
 * kata penentunya (arah, ukuran, nomor, sisi) tidak bertentangan dan tidak hilang; yang dipakai beberapa struktur ditandai "ramai" dan tidak diterima.
 */
export function kunciNama(b: Butir): Kunci[] {
	const ada = KUNCI.get(b.id); if (ada) return ada; const K: Kunci[] = [], punya = new Set<string>(), masuk = (k: Kunci) => { const x = k.nama.toLowerCase(); if (!punya.has(x)) { punya.add(x); K.push(k); } };
	const utama = [b.la, b.en].filter(Boolean), U = utama.map(urai), boleh = new Set(U.flatMap((u) => [...u.k.keys()])), nomor = new Set(U.flatMap((u) => u.no)), bagian = new Set(U.flatMap((u) => [...u.b])), sisi = U.find((u) => u.sisi)?.sisi ?? "", wajib = U.length ? [...U[0].k.keys()].filter((k) => U.every((u) => u.k.has(k))) : [], wajibNo = U.length ? U[0].no.filter((x) => U.every((u) => u.no.includes(x))) : [];
	const cocok = (v: string): "ya" | "kurang" | "tolak" => { const u = urai(v); if (!u.i.length && !u.j.size && !u.b.size && !(u.k.size && u.no.length)) return "tolak"; if (sisi && u.sisi && u.sisi !== sisi) return "tolak"; if (U.length && ([...u.k.keys()].some((k) => !boleh.has(k)) || [...u.b].some((k) => !bagian.has(k)))) return "tolak"; if (u.no.some((x) => !nomor.has(x)) && U.length) return "tolak"; return wajib.some((k) => !u.k.has(k)) || wajibNo.some((x) => !u.no.includes(x)) || (sisi && !u.sisi) ? "kurang" : "ya"; };
	for (const n of utama) masuk({ nama: n }); for (const n of utama) for (const x of bentuk(n)) if (x.v !== n && cocok(x.v) === "ya") masuk(x.dalam ? { nama: x.v, umum: true } : { nama: x.v });
	/* penanda ditunjuk pada tulangnya, jadi nama tulangnya boleh tidak disebut selama sisanya masih khas */
	if (b.j === "tanda" && b.induk) { const ib = b.induk.replace(/\.[lr]$/, ""), I = new Set([latinOf(ib), cleanEn(ib)].flatMap((x) => { const u = urai(x); return [...u.i, ...u.k.keys()].map(akar); })); for (const n of utama) { const W = n.split(" ").filter((w) => { const u = urai(w); return !([...u.i, ...u.k.keys()].some((q) => I.has(akar(q))) || (u.j.has("os") && !u.i.length)); }), v = W.join(" ").replace(/\s+of$/, "").trim(), u = urai(v); if (v !== n && u.i.length + u.k.size && u.i.length + u.k.size + u.b.size > 1) masuk({ nama: v }); } }
	const banyak = (v: string) => (NAMA.get(kunci1(v)) ?? 0) > 1;
	if (b.j === "obj") {
		const a = aid(b.base); for (const [n, ketat] of [[NAME_ID[b.base] ?? "", false], [a?.id ?? "", false], [a?.la ?? "", true]] as [string, boolean][]) if (n) {
			const isi = /\(([^)]*)\)/.exec(n)?.[1] ?? "", ui = isi ? urai(isi) : null, penentu = !!ui && ([...ui.k.keys()].some((k) => !/^(?:servikal|torakal|lumbal|sakral)$/.test(k)) || ui.b.size > 0), luar = n.replace(/\s*\([^)]*\)\s*/, " ").trim();
			for (const x of bentuk(n)) { const c = ketat || n.includes("/") ? cocok(x.v) : "ya"; if (c === "tolak" || (c === "kurang" && x.dalam)) continue; masuk(c === "kurang" || banyak(x.v) || (penentu && x.v === luar) ? { nama: x.v, ramai: true } : x.dalam ? { nama: x.v, umum: true } : { nama: x.v }); }
		}
	}
	for (const x of b.aw.split(",").map((y) => y.trim())) if (x.length > 3) masuk(banyak(x) ? { nama: x, ramai: true } : { nama: x, umum: true }); KUNCI.set(b.id, K); return K;
}
export interface Saring { sis: Sis[]; reg: string[]; t: number; tanda?: boolean; hanyaTanda?: boolean }
export function pilih(f: Saring): Butir[] { siap(); const S = new Set(f.sis), R = new Set(f.reg); return B.filter((b) => (!S.size || S.has(b.sis)) && (!R.size || b.reg.some((r) => R.has(r))) && b.t <= f.t && (b.j === "obj" ? !f.hanyaTanda : f.tanda !== false)); }
export function acak<T>(a: readonly T[], r: () => number = Math.random): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/** Pengecoh yang masuk akal: sistem dan regio yang sama, ukuran mirip, dan yang pernah tertukar lebih dulu. */
export function pengecoh(b: Butir, n: number, tertukar: string[] = [], dari: Butir[] = butir(), r: () => number = Math.random): Butir[] {
	const nama = new Set([b.n.toLowerCase()]), O: Butir[] = [], ambil = (L: Butir[]) => { for (const x of L) { if (O.length >= n) return; if (x.id === b.id || nama.has(x.n.toLowerCase())) continue; nama.add(x.n.toLowerCase()); O.push(x); } }, R = new Set(b.reg);
	ambil(tertukar.map((i) => PETA.get(i)).filter((x): x is Butir => !!x)); const dekat = dari.filter((x) => x.sis === b.sis && x.j === b.j && (b.induk ? x.induk === b.induk : x.reg.some((q) => R.has(q)))); ambil(acak(dekat, r)); ambil(acak(dari.filter((x) => x.sis === b.sis && x.j === b.j), r)); ambil(acak(dari, r)); return O;
}
export { acakTetap } from "./acak";
