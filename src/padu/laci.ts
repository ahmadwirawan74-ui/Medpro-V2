/**
 * MedPro 10.1 — isian yang belum disimpan melekat pada pasiennya. Saat pasien aktif berganti, isian halaman klinis milik pasien lama disimpan ke lacinya
 * dan isian pasien baru dipasang kembali (atau dikosongkan). Dengan begitu berat, jawaban skrining, dan daftar obat pasien A tidak pernah tampil pada pasien B.
 * Yang disebut di sini hanya bagian yang berisi data pasien; favorit, riwayat, dan pilihan tampilan tidak disentuh.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { med } from "../medis";
import { sidik } from "../alur/sidik";
import { semuaIngatan, semuaIsian } from "../shell/state";
type Obj = Record<string, unknown>;
/** Jalur di dalam `med` → bidang yang milik pasien. "*" berarti seluruhnya. */
export const LACI: Record<string, "*" | string> = {
	inter: "*", "x.aki": "*", "x.cairan": "*", "x.cairan26": "*", "x.catchup": "*", "x.consent": "*", "x.enteral": "*", "x.hemato": "*", "x.insulin": "*", "x.kateter": "*", "x.neobili22": "*", "x.neocair": "*", "x.tdm": "*", "x.tpt": "*", "x.tropis": "*", "x.ottawa": "*", "x.refscore": "*", "x.rxcheck": "*", "x.icu": "*", "x.gizi": "*", "x.kspr": "*", "x.neurodx": "*", "x.cx37hb": "*", "x.oxGfr": "*", "x.infus": "*",
	"x.gizi38": "w h age sex act goal tw conds style pt exA exM", "x.resep_studio": "racik racikB", "x.hargaresep": "lines racik nRacik",
	"x.anestesi": "w ageY sex hb0 hbT fastH epi", "x.antikoag": "crcl risk drug", "x.abx": "crcl", "x.asesmen": "pid ans nrs loc autoFor pick", "x.ddx": "pos neg skip age sex preg onset cc ruled cmp work vid q", "x.dosis": "drug name w mode dose freq maxDose days form mg ml when pn pTarget pFreq pItems", "x.geriatri": "b amt fall tug pid", "x.giziklinis": "w h age sex act stress", "x.jadwalobat": "meds pid pname phone ctrl extra", "x.jiwa": "srq phq gad risk pid", "x.kartuobat": "name meds pid", "x.obsdose": "w mgRate mgG oksMu", "x.opioid": "dose from to red", "x.oxGH": "g bil alb inr asc enc ids useCG", "x.oxIns": "f mode tdd", "x.oxTaper": "start floor step pct days date name", "x.oxConv": "from dose", "x.steroid": "*", "x.skorsel": "meld", "x.resus": "wNeo wPeds agePeds", "x.puyer26": "items freq days target when", "x.racik": "cur", "x.klinik": "skr anc kb bw", "x.konv_sediaan": "*",
	"x.ctElektrolit": "nilai", "x.ctLab": "nilai opt", "x.f9_klinis.nyeri": "alat v jw lok jalar N tind kapan catat a b pid", "x.f9_klinis.organ": "*", "x.f9_klinis.poli": "ob kon al rek", "x.f9_klinis.hamil": "*", "x.f9_klinis.nalar": "*", "x.f9_klinis.komando": "*", "x.f9_klinis.bacalab": "*", "x.f9_konten.rencanamenu": "hari ffq kk pr", "x.f9_belajar.rakitlesi": "l lk ds kl lm",
	"x.keluarga": "*", "x.bgtv": "*", "x.dzWs": "*", "x.gdmt": "*", "x.proc": "chk", "x.kb": "cond", "x.obs": "anc", "x.imun27": "child age", "x.alat": "amsler hear pid",
};
interface Isi { t: number; d: Record<string, unknown> }
const laci = (h: HubView): Record<string, Isi> => store<{ L: Record<string, Isi> }>(h, "laci101", () => ({ L: {} })).L;
const salin = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
const induk = (akar: Obj, jalur: string): [Obj, string] | null => { const K = jalur.split("."), z = K.pop()!; let o: unknown = akar; for (const k of K) { if (!o || typeof o !== "object") return null; o = (o as Obj)[k]; } return o && typeof o === "object" ? [o as Obj, z] : null; };
const KOSONG = "-", MAKS = 60;
const NALAR = "x.f9_klinis.nalar";
/** Isian yang berupa catatan, bukan sekadar angka hitungan: tidak pernah dibuang saat laci diringkas, dan tidak hilang saat dua catatan pasien digabung. */
const CATATAN = ["x.f9_klinis.hamil", "x.f9_konten.rencanamenu", "x.keluarga", "x.jadwalobat", "x.kartuobat", "x.consent", "x.dzWs", "x.gizi38"];

/* ------------------------------------------------------------------ ditulis sebelum pasien dipilih */
/**
 * Banyak alat dipakai dulu, baru pasiennya dipilih: menjawab kuesioner atau mengetik surat, lalu memilih nama untuk mencatatnya ke CPPT.
 * Yang ditulis di halaman itu dalam satu jam terakhir tanpa pasien ikut ke pasien yang dipilih dari halaman itu juga. Yang ditulis di halaman lain, yang lebih lama,
 * dan yang hanya nilai awal halaman tetap di laci tanpa pasien.
 */
let HAL = ""; /* FOTO: isi saat halaman terakhir digambar; MULA: isi saat halaman yang sekarang dibuka */ const FOTO = new Map<string, string>(), MULA = new Map<string, string>(), UBAH = new Map<string, { t: number; hal: string }>(), SEJAM = 36e5, MEM = new Map<string, Map<string, unknown>>();
const petik = (v: Obj, bidang: string): Obj => { const a: Obj = {}; for (const f of bidang.split(" ")) if (v[f] !== undefined) a[f] = v[f]; return a; };
function potret(h: HubView): Map<string, string> {
	const akar = med(h.plugin) as unknown as Obj, M = new Map<string, string>();
	for (const [jalur, bidang] of Object.entries(LACI)) { const p = induk(akar, jalur), v = p?.[0][p[1]]; M.set(jalur, v === undefined || v === null ? "" : bidang === "*" ? JSON.stringify(v) : JSON.stringify(petik(v as Obj, bidang))); }
	for (const [id, s] of semuaIsian()) { try { const v = s.get(); M.set("@" + id, v === undefined || v === null ? "" : JSON.stringify(v)); } catch { /* formulir belum siap */ } }
	for (const [id, s] of semuaIngatan()) { try { const v = s.get(); M.set("#" + id, v === undefined || v === null ? "" : s.sidik ? s.sidik() : JSON.stringify(v)); } catch { /* belum siap */ } } return M;
}
/** Dipanggil tiap halaman selesai digambar: membedakan yang diketik pengguna dari nilai awal yang diisi halaman. */
function pantau(h: HubView) { for (const [k, s] of potret(h)) { const l = FOTO.get(k); if (l === s) continue; if (l !== undefined && (l !== "" || /^[@#]/.test(k))) UBAH.set(k, { t: Date.now(), hal: HAL }); FOTO.set(k, s); } if (HAL !== h.page) MULA.clear(); for (const [k, s] of FOTO) if (!MULA.has(k)) MULA.set(k, s); HAL = h.page; }
function baruDitulis(h: HubView): string[] { const T = Date.now(), O: string[] = []; for (const [k, s] of potret(h)) { if (!s || s === "{}" || s === "[]") continue; const l = FOTO.get(k), u = UBAH.get(k); if ((HAL === h.page && l !== undefined && l !== s && (l !== "" || /^[@#]/.test(k))) || (u && u.hal === h.page && T - u.t < SEJAM)) O.push(k); } return O; }
/** Isian yang baru ditulis di halaman ini untuk `dari` saat pengguna memilih pasien lain lewat pemilih di halaman itu. Tersimpan pada `dari`; bisa dipindahkan bila ternyata untuk `ke`. */
let TADI: { dari: string; ke: string; k: string[]; mula: Map<string, string> } | null = null;
export const tertinggal = (dari: string, ke: string): number => (TADI && TADI.dari === dari && TADI.ke === ke ? TADI.k.length : 0);
export function pindahkanIsian(h: HubView): void {
	const P = TADI; TADI = null; if (!P) return; const L = laci(h), q = L[P.dari]?.d, akar = med(h.plugin) as unknown as Obj, urai = (k: string) => { const s = P.mula.get(k); return s ? (JSON.parse(s) as unknown) : undefined; }; if (!q) return;
	for (const k of P.k) {
		if (k[0] === "@") { const s = semuaIsian().get(k.slice(1)); if (s && k in q) { s.set(salin(q[k])); const m = urai(k); if (m === undefined) delete q[k]; else q[k] = m; } continue; } if (k[0] === "#") { const s = semuaIngatan().get(k.slice(1)), m = MEM.get(P.dari); if (s && m?.has(k)) { s.set(m.get(k)); m.delete(k); } continue; }
		const p = induk(akar, k), b = LACI[k]; if (!p || !(k in q)) continue; const [o, z] = p, a = salin(q[k]) as Obj, m = urai(k) as Obj | undefined; if (b === "*") o[z] = a; else { const w = (o[z] ??= {}) as Obj; for (const f of b.split(" ")) { if (f in a) w[f] = a[f]; else delete w[f]; } } const w = o[z] as Obj; if (w && typeof w === "object") for (const f of ["pid", "autoFor"]) if (f in w) w[f] = P.ke; if (m === undefined) delete q[k]; else q[k] = m;
	} h.plugin.requestSave();
}
/** Yang terakhir ikut ke pasien, beserta isian lama pasien itu, supaya bisa dibatalkan. */
let BAWA: { pid: string; k: string[]; asal: Record<string, unknown> } | null = null;
export const bawaanTerakhir = (pid: string): number => (BAWA?.pid === pid ? BAWA.k.length : 0);
/** Batalkan: isian yang tadi ikut dikembalikan ke laci tanpa pasien, dan isian pasien ini dipasang seperti semula. */
export function batalBawa(h: HubView) {
	const B = BAWA; BAWA = null; if (!B) return; const akar = med(h.plugin) as unknown as Obj, L = laci(h), q = (L[KOSONG] ??= { t: Date.now(), d: {} }).d;
	for (const k of B.k) { const a = B.asal[k]; if (k[0] === "@") { const s = semuaIsian().get(k.slice(1)); if (s) { q[k] = salin(s.get()); s.set(a === undefined ? undefined : salin(a)); } continue; } if (k[0] === "#") { const s = semuaIngatan().get(k.slice(1)); if (s) { const m = MEM.get("") ?? new Map<string, unknown>(); m.set(k, s.get()); MEM.set("", m); s.set(a); } continue; }
		const p = induk(akar, k), b = LACI[k]; if (!p) continue; const [o, z] = p, v = o[z]; if (b === "*") { q[k] = salin(v); if (a === undefined) { if (Array.isArray(v)) o[z] = []; else delete o[z]; } else o[z] = salin(a); continue; } const w = (v ?? {}) as Obj, A = (a ?? {}) as Obj; q[k] = salin(petik(w, b)); for (const f of b.split(" ")) { if (f in A) w[f] = salin(A[f]); else delete w[f]; } } h.plugin.requestSave();
}
/** Simpan isian `dari`, lalu pasang isian `ke`. Pid kosong berarti isian tanpa pasien. `bawa`: pasien dipilih langsung oleh pengguna, jadi yang baru ditulis di halaman ini memang untuknya. */
export function tukarLaci(h: HubView, dari: string, ke: string, bawa = false): void {
	if (dari === ke) return; const akar = med(h.plugin) as unknown as Obj, L = laci(h), lama: Record<string, unknown> = {}, baru = L[ke || KOSONG]?.d ?? {}, mb = MEM.get(ke) ?? new Map<string, unknown>(), ada = (v: unknown) => v !== undefined && !["{}", "[]", "null"].includes(JSON.stringify(v) ?? "null");
	/* catatan milik pasien ini tidak ditimpa: yang baru ditulis tetap di laci tanpa pasien dan ditawarkan di halamannya */
	const tulis = bawa ? baruDitulis(h) : []; TADI = dari && ke && tulis.length ? { dari, ke, k: tulis.filter((k) => k !== NALAR && !CATATAN.includes(k)), mula: new Map(MULA) } : null;
	const ikut = new Set(dari ? [] : tulis.filter((k) => !((k === NALAR ? adaIsi(baru[k] as KasusL) : CATATAN.includes(k) && ada(baru[k]))))); BAWA = ikut.size && ke ? { pid: ke, k: [...ikut], asal: Object.fromEntries([...ikut].map((k) => [k, k[0] === "#" ? mb.get(k) : baru[k]]).filter((x) => x[1] !== undefined)) } : null; FOTO.clear(); UBAH.clear(); MULA.clear();
	const ml = new Map<string, unknown>(); for (const [id, s] of semuaIngatan()) { const k = "#" + id; if (ikut.has(k)) continue; try { const v = s.get(); if (v !== undefined && v !== null) ml.set(k, v); s.set(mb.get(k)); } catch (e) { console.error("MedPro: ingatan pasien", id, e); } } MEM.set(dari, ml); MEM.delete(ke);
	for (const [jalur, bidang] of Object.entries(LACI)) {
		const p = induk(akar, jalur); if (!p) continue; const [o, k] = p, v = o[k]; /* isian yang ikut sekarang milik pasien ini; halaman yang mencatat pid-nya tidak menganggapnya sisa pasien lain */ if (ikut.has(jalur)) { const q = v as Obj | undefined; if (q && typeof q === "object") for (const f of ["pid", "autoFor"]) if (f in q) q[f] = ke; continue; }
		if (bidang === "*") { if (v !== undefined && !(Array.isArray(v) && !v.length)) lama[jalur] = salin(v); if (jalur in baru) o[k] = salin(baru[jalur]); else if (Array.isArray(v)) o[k] = []; else delete o[k]; continue; }
		if (!v || typeof v !== "object") { if (jalur in baru) o[k] = salin(baru[jalur]); continue; }
		const q = v as Obj, a: Obj = {}, b = (baru[jalur] ?? {}) as Obj; for (const f of bidang.split(" ")) { if (q[f] !== undefined) a[f] = salin(q[f]); if (f in b) q[f] = salin(b[f]); else delete q[f]; } if (Object.keys(a).length) lama[jalur] = a;
	}
	for (const [id, s] of semuaIsian()) { if (ikut.has("@" + id)) continue; try { const v = s.get(), k = "@" + id; if (v !== undefined && v !== null) lama[k] = salin(v); s.set(k in baru ? salin(baru[k]) : undefined); } catch (e) { console.error("MedPro: isian pasien", id, e); } }
	L[dari || KOSONG] = { t: Date.now(), d: lama }; bersihLaci(h);
}
interface KasusL { cc?: string; kel?: string; temu?: Record<string, string>; fis?: Record<string, unknown>; j?: Record<string, Record<string, string>>; kerja?: string; pf?: string; rpd?: string; faktor?: string; dx?: unknown[]; /** sidik isi saat terakhir disimpan menjadi CPPT */ jadi?: string; ub?: number; ubs?: string }
const adaIsi = (k?: KasusL) => !!k && !!(k.cc || k.kel || k.kerja || k.pf || k.rpd || k.faktor || Object.keys(k.temu ?? {}).length || Object.keys(k.fis ?? {}).length);
/** Laci lama diringkas supaya berkas data tidak terus membesar. Anamnesis, pemeriksaan fisik, catatan di atas, dan surat yang belum selesai tidak pernah dibuang di sini. */
export function bersihLaci(h: HubView) { const L = laci(h), K = Object.keys(L).filter((x) => x !== KOSONG && !x.startsWith("+")); if (K.length <= MAKS) return; for (const x of K.sort((a, b) => L[a].t - L[b].t).slice(0, K.length - MAKS)) { const d = L[x].d, s: Record<string, unknown> = {}; if (adaIsi(d[NALAR] as KasusL)) s[NALAR] = d[NALAR]; for (const k of Object.keys(d)) if (k.startsWith("@") || CATATAN.includes(k)) s[k] = d[k]; if (Object.keys(s).length) L[x].d = s; else delete L[x]; } }
const sidikK = (k: KasusL) => sidik(JSON.stringify([k.cc, k.kel, k.temu, k.fis, k.kel ? k.j?.[k.kel] : 0, k.kerja, k.pf, k.rpd, k.faktor, (k.dx ?? []).length]));
/** Dipanggil saat CPPT disimpan: asesmen dengan isi yang sama tidak lagi disebut "belum jadi catatan". */
export function tandaiAsesmen(h: HubView) { const p = induk(med(h.plugin) as unknown as Obj, NALAR), k = p?.[0][p[1]] as KasusL | undefined; if (k && adaIsi(k)) k.jadi = sidikK(k); }
/** Asesmen yang sudah berisi dan belum menjadi catatan, milik siapa pun: yang tersimpan di laci dan yang sedang terbuka. Dipakai daftar "lanjutkan". */
export function laciAsesmen(h: HubView): { pid: string; t: number; cc: string; n: number }[] { const L = laci(h), akar = med(h.plugin) as unknown as Obj, p = induk(akar, NALAR), kini = p?.[0][p[1]] as (KasusL & { ub?: number }) | undefined, aktif = (akar.pt as { pid?: string; setAt?: number } | undefined), a = aktif?.setAt ? aktif.pid ?? "" : "", out: { pid: string; t: number; cc: string; n: number }[] = [], sus = (pid: string, k: KasusL, t: number) => { const s = sidikK(k); if (k.jadi === s) return; if (k.ubs !== s) { k.ubs = s; k.ub = t; } out.push({ pid, t: k.ub ?? t, cc: k.cc ?? "", n: Object.keys(k.temu ?? {}).length + Object.keys(k.fis ?? {}).length }); }; if (a && adaIsi(kini)) sus(a, kini!, Date.now()); for (const x of Object.keys(L)) { if (x === KOSONG || x === a) continue; const k = L[x].d[NALAR] as KasusL | undefined; if (adaIsi(k)) sus(x, k!, L[x].t); } return out; }
/** Formulir yang hanya ada di memori (surat yang sedang ditulis) dicatat berkala, jadi tidak hilang bila Obsidian ditutup. */
export function rekamIsian(h: HubView, pid: string) { const L = laci(h), q = (L[pid || KOSONG] ??= { t: Date.now(), d: {} }); for (const [id, s] of semuaIsian()) { try { const v = s.get(), k = "@" + id; if (v === undefined || v === null) delete q.d[k]; else q.d[k] = salin(v); } catch { /* formulir belum siap */ } } }
/** Pasang lagi satu formulir yang tersimpan, sekali sesudah MedPro dibuka. Yang sedang diisi tidak ditimpa. */
function pasangSatu(h: HubView, pid: string, id: string): boolean { const d = laci(h)[pid || KOSONG]?.d, k = "@" + id, s = semuaIsian().get(id); if (!d || !s || !(k in d)) return false; try { if (s.get() !== undefined) return false; s.set(salin(d[k])); const f = JSON.stringify(s.get() ?? null); FOTO.set(k, f); MULA.set(k, f); return true; } catch { return false; } }
const SUDAH = new Set<string>();
/** Menjaga formulir di memori (surat yang sedang ditulis): dicatat tiap beberapa detik bila berubah, dan dipasang lagi saat halamannya pertama kali dibuka sesudah Obsidian dimulai ulang. */
export function jagaIsian(h: HubView, pid: () => string): () => void {
	let sidik = ""; const baca = () => JSON.stringify([...semuaIsian()].map(([id, s]) => { try { return [id, s.get() ?? null]; } catch { return [id, null]; } })), rekam = () => { if (!semuaIsian().size) return; const s = baca(); if (s === sidik) return; const isi = [...semuaIsian().values()].some((x) => { try { return x.get() !== undefined; } catch { return false; } }); if (isi || sidik) rekamIsian(h, pid()); sidik = s; };
	const pasang = () => { let ada = false; for (const id of semuaIsian().keys()) if (!SUDAH.has(id)) { SUDAH.add(id); if (pasangSatu(h, pid(), id)) ada = true; } if (ada) { sidik = baca(); h.renderPage(); } }, off = h.onRender(() => { pantau(h); if ([...semuaIsian().keys()].some((id) => !SUDAH.has(id))) window.setTimeout(pasang, 0); }), t = window.setInterval(rekam, 6000), sembunyi = () => { if (document.hidden) rekam(); }; document.addEventListener("visibilitychange", sembunyi);
	return () => { rekam(); off(); window.clearInterval(t); document.removeEventListener("visibilitychange", sembunyi); };
}
export const hapusLaci = (h: HubView, pid: string) => { const L = laci(h); delete L[pid]; for (const k of Object.keys(L)) if (k.startsWith(`+${pid}:`)) delete L[k]; MEM.delete(pid); if (BAWA?.pid === pid) BAWA = null; };
/** Dua catatan pasien digabung: isian yang belum ada pada pasien yang dipertahankan ikut pindah. Bila keduanya punya catatan yang sama jenisnya, yang satu disimpan terpisah ("+pasien:asal") dan ditawarkan di halaman pasien itu. */
export const pindahLaci = (h: HubView, dari: string, ke: string) => {
	const L = laci(h), a = L[dari], ma = MEM.get(dari); if (ma && !MEM.has(ke)) MEM.set(ke, ma); MEM.delete(dari); for (const k of Object.keys(L)) if (k.startsWith(`+${dari}:`)) { L[`+${ke}:${k.slice(dari.length + 2)}`] = L[k]; delete L[k]; } if (!a) return; if (!L[ke]) L[ke] = { t: a.t, d: {} }; const b = L[ke].d, sisa: Record<string, unknown> = {};
	for (const k of Object.keys(a.d)) { if (!(k in b)) b[k] = a.d[k]; else if ((CATATAN.includes(k) || k === NALAR) && JSON.stringify(b[k]) !== JSON.stringify(a.d[k])) sisa[k] = a.d[k]; } if (Object.keys(sisa).length) L[`+${ke}:${dari}`] = { t: a.t, d: sisa }; delete L[dari];
};
/** Isian halaman yang sama yang tersimpan di tempat lain: milik pasien lain, ditulis tanpa pasien ("-"), atau sisa catatan yang digabung ke pasien ini. `kini` adalah pasien yang sedang terbuka. */
export const isianLain = (h: HubView, jalur: string, kini: string): { kunci: string; t: number; d: unknown }[] => { const L = laci(h); return Object.keys(L).filter((k) => k !== (kini || KOSONG) && (k[0] !== "+" || (!!kini && k.startsWith(`+${kini}:`))) && jalur in L[k].d).map((k) => ({ kunci: k, t: L[k].t, d: L[k].d[jalur] })).sort((a, b) => b.t - a.t); };
/** Tukar isian yang sedang terbuka dengan yang tersimpan di `kunci`. Tidak ada yang dibuang. */
export function ambilLain(h: HubView, jalur: string, kunci: string): void { const p = induk(med(h.plugin) as unknown as Obj, jalur), q = laci(h)[kunci]; if (!p || !q || !(jalur in q.d)) return; const [o, k] = p, b = LACI[jalur], ini = o[k] as Obj | undefined, itu = salin(q.d[jalur]) as Obj; if (b === "*") { o[k] = itu; if (ini === undefined) delete q.d[jalur]; else q.d[jalur] = salin(ini); return; } const a: Obj = {}, tuju = (ini ?? (o[k] = {})) as Obj; for (const f of (b ?? "").split(" ")) { if (tuju[f] !== undefined) a[f] = salin(tuju[f]); if (f in itu) tuju[f] = itu[f]; else delete tuju[f]; } q.d[jalur] = a; }
/** Untuk pemeriksaan: pasien mana saja yang punya isian tersimpan. */
export const isiLaci = (h: HubView): string[] => Object.keys(laci(h));
