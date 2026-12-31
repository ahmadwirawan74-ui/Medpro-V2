/**
 * Anatomy Lab — bantuan pencarian di luar nama struktur: penanda bernama pada tulang dan organ, nama kumpulan otot yang di model
 * hanya ada sebagai bagian-bagiannya, dan keterangan jujur bila yang dicari memang belum punya bentuk 3D.
 */
import { isFemale, latinOf, objects, penanda, type AObj, type Penanda } from "../anat3d-store";
import { angka, canon, intiKata, search3, stem, type Hit } from "../anat3/search";

/** Nama kumpulan: isinya semata daftar anggotanya, bukan keterangan baru. */
const KUMPULAN: [string[], string, string[]][] = [
	[["quadriceps", "quadriceps femoris", "kuadriseps", "kuadrisep", "kuadriceps"], "M. quadriceps femoris", ["Rectus femoris muscle", "Vastus lateralis muscle", "Vastus medialis muscle", "Vastus intermedius muscle"]],
	[["triceps surae", "trisep surae", "triseps surae"], "M. triceps surae", ["Medial head of gastrocnemius", "Lateral head of gastrocnemius", "Soleus muscle"]],
	[["abduktor pinggul", "abductor pinggul", "hip abductor", "hip abductors"], "Otot abduktor sendi panggul", ["Gluteus medius muscle", "Gluteus minimus muscle", "Tensor fasciae latae"]],
];
const SAMA: [string[], string][] = [[["manset rotator", "rotator kuff"], "rotator cuff"], [["circle of willis", "willis", "sirkulus arteriosus"], "sirkulus willisi"], [["sias", "asis"], "spina iliaca anterior superior"], [["siai", "aiis"], "spina iliaca anterior inferior"], [["sips", "psis"], "spina iliaca posterior superior"], [["sipi", "piis"], "spina iliaca posterior inferior"]];
/** Sudah dicari di keempat paket model dan tidak ada. Daftar lengkapnya di docs/anatomy-lab/STRUKTUR-BELUM-ADA.md. */
export const BELUM: [string[], string][] = [
	[["nervus frenikus", "nervus phrenicus", "phrenic nerve", "saraf frenikus"], "N. phrenicus"], [["nervus laringeus rekurens", "nervus laryngeus recurrens", "nervus laringeus rekuren", "recurrent laryngeal nerve", "laringeus rekurens"], "N. laryngeus recurrens"], [["nervus laringeus superior", "nervus laryngeus superior", "superior laryngeal nerve"], "N. laryngeus superior"],
	[["pleksus servikalis", "plexus cervicalis", "cervical plexus"], "Plexus cervicalis"], [["substansia nigra", "substantia nigra"], "Substantia nigra"], [["nukleus subtalamikus", "nucleus subthalamicus", "subthalamic nucleus"], "Nucleus subthalamicus"], [["ganglion stelatum", "ganglion stellatum", "stellate ganglion"], "Ganglion stellatum"],
	[["duktus torasikus", "ductus thoracicus", "thoracic duct"], "Ductus thoracicus"], [["sisterna kili", "cisterna chyli"], "Cisterna chyli"], [["sekum", "caecum", "cecum"], "Caecum"], [["ileum", "usus penyerapan"], "Ileum"], [["rektum", "rectum"], "Rectum"], [["kanalis analis", "canalis analis", "anal canal", "anus"], "Canalis analis"],
	[["duktus sistikus", "ductus cysticus", "cystic duct"], "Ductus cysticus"], [["duktus hepatikus", "ductus hepaticus", "ductus hepaticus communis", "hepatic duct"], "Ductus hepaticus"], [["perikardium", "pericardium"], "Pericardium"], [["pita suara", "plika vokalis", "plica vocalis", "vocal cord", "vocal fold"], "Plica vocalis"],
	[["kanal semisirkular", "kanalis semisirkularis", "canalis semicircularis", "semicircular canal"], "Canales semicirculares"], [["sinus maksilaris", "sinus maxillaris", "maxillary sinus"], "Sinus maxillaris"], [["mesenterium", "mesentery"], "Mesenterium"], [["skrotum", "scrotum"], "Scrotum"], [["klitoris", "clitoris"], "Clitoris"],
];
/** Hanya ada pada salah satu model. */
const KHUSUS: [string[], string, "f" | "m", string][] = [
	[["uterus", "rahim"], "Uterus (rahim)", "f", "uterus"], [["ovarium", "indung telur", "ovary"], "Ovarium (indung telur)", "f", "ovarium"], [["tuba falopi", "tuba uterina", "tuba falopii", "fallopian tube", "saluran telur"], "Tuba uterina", "f", "tuba uterina"], [["serviks uteri", "serviks", "cervix uteri", "leher rahim"], "Cervix uteri", "f", "cervix uteri"], [["vagina"], "Vagina", "f", "vagina"], [["plasenta", "placenta"], "Placenta", "f", "placenta"],
	[["prostat", "prostata", "prostate"], "Prostata", "m", "prostata"], [["testis", "buah zakar"], "Testis", "m", "testis"], [["epididimis", "epididymis"], "Epididymis", "m", "epididymis"], [["penis"], "Penis", "m", "penis"],
];
const siap = (L: string[]) => L.map((x) => canon(angka(x)));
const cocok = (q: string, L: string[]) => siap(L).includes(q);

export interface HasilCari { /** struktur yang namanya sendiri cocok */ pas: Hit[]; tanda: Penanda[]; lain: Hit[]; /** nama kumpulan bila yang dicari adalah kumpulan */ kumpulan?: string; belum?: string; model?: { n: string; j: "f" | "m" } }
const benda = (b: string): AObj | undefined => { const L = objects().filter((o) => o.base === b); return L.find((o) => o.side !== "l") ?? L[0]; };

/** Penanda bernama (foramen, prosesus, fossa, permukaan) yang semua katanya cocok, terbaik lebih dulu. */
let TK: { t: Penanda; w: string[][] }[] | null = null, TK0: unknown = null;
export function cariPenanda(q: string, batas = 5): Penanda[] {
	const P = penanda(); if (TK0 !== P) { TK0 = P; const ada = new Set(objects().map((o) => o.base)); TK = P.filter((t) => t.la && ada.has(t.induk.replace(/\.[lr]$/, "")) && !/^\[|\/\//.test(t.n)).map((t) => ({ t, w: [t.la, t.n].map((x) => canon(angka(x)).split(" ").filter(Boolean)) })); }
	const W = canon(angka(q)).split(" ").filter(Boolean); if (!W.length || W.join("").length < 3) return []; const out: { t: Penanda; s: number }[] = [], ada = new Set<string>();
	for (const { t, w } of TK!) { let s = 0; for (const n of w) { if (!W.every((x) => n.some((y) => y === x || (x.length > 3 && y.startsWith(x)) || (x.length > 5 && stem(y) === stem(x))))) continue; s = Math.max(s, 50 - 6 * (n.length - W.length) + (n[0] === W[0] ? 4 : 0) + (n.length === W.length ? 10 : 0)); } if (s > 0) out.push({ t, s }); }
	out.sort((a, b) => b.s - a.s || a.t.la.length - b.t.la.length); const L: Penanda[] = []; for (const { t } of out) { const k = t.la + "|" + t.induk.replace(/\.[lr]$/, ""); if (ada.has(k)) continue; ada.add(k); L.push(t); if (L.length >= batas) break; } return L;
}
export function cariSemua(q0: string, batas = 16): HasilCari {
	const asal = q0.trim().replace(/[.]/g, " "), k0 = canon(angka(asal)).replace(/^n /, "nervus ").replace(/^(m|mm|otot|muskulus) /, ""), k1 = intiKata(k0); let q = q0;
	for (const [L, g] of SAMA) if (cocok(k0, L)) q = g;
	const km = KUMPULAN.find(([L]) => cocok(k0, L) || cocok(k1, L)); if (km) { const pas = km[2].map(benda).filter((o): o is AObj => !!o).map((o) => ({ base: o.base, o, name: o.base, score: 100, pas: true })); if (pas.length) return { pas, tanda: [], lain: [], kumpulan: km[1] }; }
	const H = search3(q, batas), tanda = cariPenanda(q), pas = H.filter((h) => h.pas), lain = H.filter((h) => !h.pas), r: HasilCari = { pas, tanda, lain };
	const nama = new Set(H.filter((h) => h.group === undefined).map((h) => canon(latinOf(h.o.base) || h.name))); r.tanda = tanda.filter((t) => !nama.has(canon(t.la))).slice(0, pas.length ? 3 : 5);
	const bl = BELUM.find(([L]) => cocok(k0, L)); if (bl) { r.belum = bl[1]; r.lain = []; } const kh = KHUSUS.find(([L, , j]) => j !== (isFemale() ? "f" : "m") && cocok(k0, L)); if (kh) r.model = { n: kh[1], j: kh[2] }; return r;
}
/** Dipakai pengujian: setiap nama di daftar benar-benar ada, dan setiap yang disebut belum ada memang tidak ada. */
export const DAFTAR_BANTU = { KUMPULAN, SAMA, BELUM, KHUSUS };
