/**
 * MedPro 10.1 — katalog semua yang bisa dibuka: halaman, fitur di dalam halaman, kalkulator, alat periksa, alat bagian klinis, dan widget.
 * Disusun dari daftar aslinya masing-masing saat pertama kali dibutuhkan, jadi tidak ada daftar kedua yang harus dijaga.
 * Dipakai Semua Fitur, pencarian, favorit, dan alat kontekstual.
 */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { openBagian } from "../bagian";
import { allTools } from "../bagian-data";
import { bukaFitur } from "../f9/galeri";
import { FITUR } from "../f9/katalog";
import { ALATS, bukaLuar } from "../instruments/core/daftar";
import { bukaAlatIP, KATN } from "../instruments/ui/umum";
import { NAMA_LAYAR, UTAMA_NO } from "../internship/nama";
import { KALK, KCAT } from "../kalk/def";
import { openKalk } from "../kalk/ruang";
import { allDrugs } from "../medis";
import { openDrug } from "../medis";
import { openDisease } from "../medis3";
import { diseaseById } from "../med-dis";
import { store } from "../kit";
import { reg } from "../widgets/core/daftar";
import { siapWidget } from "../widgets/semua";
import { letakLama } from "./asal";
import type { Ref } from "./koleksi";
import { modulDari, namaMenu } from "./modul";
import { KATALOG, KEL, ciri } from "../il/katalog";
import { bukaAlatId, bukaSim } from "../il/pintu";
import { CARI_SK } from "../sk/kait";
import { bukaRefSk } from "../sk/pintu";
import { SIMU } from "../il/simulator";
import { REG, TEMUAN } from "../rad/temuan";
import { KEG_R, bukaKegR, bukaTemuanId } from "../rad/pintu";
import { KELOMPOK, lokasiDari } from "./peta";

export type JenisE = "halaman" | "fitur" | "kalkulator" | "periksa" | "medis" | "citra" | "bagian" | "widget";
export const NAMA_JE: Record<JenisE, [string, string]> = { halaman: ["Halaman", "layout-grid"], fitur: ["Fitur dalam halaman", "sparkles"], kalkulator: ["Kalkulator", "calculator"], periksa: ["Alat pemeriksaan", "scan-search"], medis: ["Alat medis 3D", "briefcase-medical"], citra: ["Temuan radiologi", "scan"], bagian: ["Alat bagian klinis", "stethoscope"], widget: ["Widget Beranda", "layout-dashboard"] };
export interface Entri { r: Ref; j: JenisE; t: string; s: string; /** kata kunci tambahan */ k: string; c: string; ic: string; /** gambar berwarna halaman */ hal?: Page; gb?: string; /** potret alat medis */ alat?: string; /** nama lain yang setara: Inggris, sinonim, singkatan */ al?: string[]; kel: string; jejak: string; lama: string; urut: number; buka: (hub: HubView) => void }
let KAT: Entri[] | null = null;
const jejak = (p: string, sisa = ""): [string, string] => { const l = lokasiDari(p); return l ? [l.k.id, `${l.k.t} › ${l.s.t}${sisa ? ` › ${sisa}` : ""}`] : ["kerja", sisa]; };
export function katalog(hub: HubView): Entri[] {
	if (KAT) return KAT; const out: Entri[] = [], u0 = new Map<string, number>(); let u = 0; for (const k of KELOMPOK) for (const s of k.sub) for (const b of [...s.isi, ...(s.lain ?? []).flatMap((x) => x[1])]) if (!b.pintas) u0.set(b.p, u++);
	const urut = (p: string) => u0.get(p) ?? 999;
	for (const p of Object.keys(PAGES) as Page[]) { const m = PAGES[p]!, [kel, j] = jejak(p), a = modulDari(p)?.pindah; out.push({ r: `hal:${p}`, j: "halaman", t: namaMenu(p), s: m.desc, k: `${m.label} ${modulDari(p)?.kunci ?? ""}`, c: m.color, ic: m.icon, hal: p, kel, jejak: a ? `${j} › di ${namaMenu(a.ke)}` : j, lama: letakLama(p), urut: urut(p) * 100, buka: (h) => h.navigate(p) }); }
	for (const f of FITUR) { const [kel, j] = jejak(f.pg, namaMenu(f.pg)); out.push({ r: `fitur:9-${f.n}` as Ref, j: "fitur", t: f.t, s: f.d, k: f.cara, c: PAGES[f.pg]?.color ?? "#2563eb", ic: PAGES[f.pg]?.icon ?? "sparkles", gb: f.i, kel, jejak: j, lama: `Studio & simulator, dan ${letakLama(f.pg)}`, urut: urut(f.pg) * 100 + f.n / 10 + 1, buka: (h) => bukaFitur(h, f) }); }
	const [kk, kj] = jejak("medtools", "Kalkulator klinis"); KALK.forEach((k, i) => out.push({ r: `kalk:${k.id}`, j: "kalkulator", t: k.t, s: k.s, k: `${k.alt ?? ""} ${KCAT.find((c) => c[0] === k.cat)?.[1] ?? ""}`, c: PAGES.medtools!.color, ic: "calculator", kel: kk, jejak: kj, lama: `${letakLama("medtools")} › Kalkulator klinis`, urut: urut("medtools") * 100 + i / 10 + 1, buka: (h) => openKalk(h, k.id) }));
	const [ak, aj] = jejak("malat"); ALATS.forEach((a, i) => out.push({ r: `alat:${a.id}`, j: "periksa", t: a.t, s: a.d, k: `${a.kw} ${KATN[a.kat]?.t ?? ""}`, c: KATN[a.kat]?.c ?? "#0e7490", ic: "scan-search", kel: ak, jejak: `${aj} › ${KATN[a.kat]?.t ?? "Alat"}`, lama: `${letakLama("malat")} › Alat pemeriksaan`, urut: urut("malat") * 100 + i / 10 + 1, buka: (h) => (a.buka ? bukaLuar(h, a) : bukaAlatIP(h, a.id)) }));
	const [mk, mj] = jejak("malatmedis"), um = urut("malatmedis") * 100; KATALOG.forEach((a, i) => out.push({ r: `medis:${a.id}`, j: "medis", t: a.n, s: a.f, k: `${a.en} ${a.a.join(" ")} ${KEL[a.kel][0]} ${a.bag.map((b) => ciri(a.id, b)[0]).join(" ")}`, c: KEL[a.kel][2], ic: "briefcase-medical", alat: a.id, al: [a.en, ...a.a], kel: mk, jejak: `${mj} › ${KEL[a.kel][0]}`, lama: `${letakLama("malatmedis")} › Atlas`, urut: um + i / 10 + 1, buka: (h) => bukaAlatId(h, a.id) }));
	SIMU.forEach((x, i) => out.push({ r: `fitur:sim-${x.id}` as Ref, j: "fitur", t: x.t, s: x.d, k: `simulator simulasi alat medis latihan${x.id === "keliru" ? " sering tertukar" : ""}`, c: x.c, ic: "sparkles", gb: x.g, kel: mk, jejak: `${mj} › Simulator`, lama: `${letakLama("malatmedis")} › Simulator`, urut: um + 20 + i / 10, buka: (h) => (x.hal ? h.navigate(x.hal) : bukaSim(h, x.id)) }));
	const [jk, jj] = jejak("mbedahlab"), uj = urut("mbedahlab") * 100, JS: Record<string, [string, string, string]> = { t: ["Teknik", "suture jahit luka teknik jahitan", "skjahit"], s: ["Simpul", "simpul ikatan knot tie", "sksimpul"], b: ["Benang", "benang suture material", "skbenang"] }; CARI_SK.forEach(([r, t, al, d], i) => { const [n, k, g] = JS[r[0]]; out.push({ r: `fitur:sk-${r.replace(":", "-")}` as Ref, j: "fitur", t, s: d, k: `${k} ${al}`, c: "#0f8f83", ic: "scissors", gb: g, al: [al], kel: jk, jejak: `${jj} › ${n}`, lama: `${letakLama("mbedahlab")} › ${n}`, urut: uj + 1 + i / 10, buka: (h) => bukaRefSk(h, r) }); });
	const [rk, rj] = jejak("mradio"), ur = urut("mradio") * 100, MD: Record<string, [string, string]> = { XR: ["Foto polos", "foto rontgen"], CT: ["CT", "ct scan"], MRI: ["MRI", "mri"], US: ["USG", "usg ultrasonografi"] }, WL: Record<string, string> = { thx: "toraks thorax paru", abd: "abdomen", kpl: "kranium", eks: "ekstremitas" }; TEMUAN.forEach((t, i) => { const w = REG[t.reg]?.[0] ?? ""; out.push({ r: `citra:${t.id}`, j: "citra", t: t.t, s: t.ciri, k: `${t.id} ${t.en} ${t.mod.flatMap((m) => (MD[m]?.[1] ?? m).split(" ").map((x) => `${x} ${w}`)).join(" ")} ${WL[t.reg] ?? ""} radiologi citra ${t.dz.map(([d]) => diseaseById(d)?.name ?? "").join(" ")}`, c: "#2563eb", ic: "scan", al: [t.en, t.id], kel: rk, jejak: `${rj} › Atlas, ${t.mod.map((m) => MD[m]?.[0] ?? m).join(" dan ")} ${w.toLowerCase()}`, lama: `${letakLama("mradio")} › Atlas`, urut: ur + i / 10 + 1, buka: (h) => bukaTemuanId(h, t.id) }); });
	KEG_R.forEach(([id, t, d, g, c], i) => out.push({ r: `fitur:rad-${id}` as Ref, j: "fitur", t, s: d, k: `radiologi latihan citra rontgen ct mri usg kuis${id === "R07" ? " sering tertukar mirip pembeda banding edh sdh" : ""}`, c, ic: "sparkles", gb: g, kel: rk, jejak: `${rj} › Latihan`, lama: `${letakLama("mradio")} › Latihan`, urut: ur + 20 + i / 10, buka: (h) => bukaKegR(h, id) }));
	const [bk, bj] = jejak("mbagian", "Bagian klinis"); allTools().forEach(({ b, t }, i) => out.push({ r: `fitur:bg-${b.id}-${t.id}` as Ref, j: "bagian", t: t.t, s: t.d, k: `${t.kw} ${b.name}`, c: b.c, ic: "stethoscope", kel: bk, jejak: `${bj} › ${b.name}`, lama: `${letakLama("mbagian")} › Bagian klinis › ${b.name}`, urut: urut("mbagian") * 100 + i / 10 + 1, buka: (h) => openBagian(h, b.id, t.id) }));
	const [nk, nj] = jejak("minternsip", "Internsip"), NT: Record<string, string> = { ringkas: "Ringkasan", rs: "Rumah Sakit", pkm: "Puskesmas", log: "Logbook", agenda: "Agenda", proyek: "Proyek", admin: "Administrasi" }; let nn = 0; const ns = (t: string, v: string, tt: string, d: string, ic: string) => out.push({ r: `fitur:ns-${t}-${v || "utama"}` as Ref, j: "fitur", t: tt, s: d, k: "internsip pidi internship koas", c: "#4f46e5", ic, kel: nk, jejak: `${nj} › ${NT[t]}`, lama: `${letakLama("minternsip")} › Internsip`, urut: urut("minternsip") * 100 + nn++ / 10 + 1, buka: (h) => void import("../internship/layar").then((m) => m.keLayar(h, t, v)) });
	for (const t of Object.keys(NAMA_LAYAR) as (keyof typeof NAMA_LAYAR)[]) { const u0 = UTAMA_NO[t]; if (u0) ns(t, "", u0[0], u0[1], "layout-dashboard"); for (const [v, tt, d, ic] of NAMA_LAYAR[t]) ns(t, v, tt, d, ic); }
	try { siapWidget(hub); let i = 0; for (const w of reg().values()) out.push({ r: `fitur:w-${w.id}` as Ref, j: "widget", t: w.t, s: w.ket, k: "widget beranda", c: w.warna, ic: w.ig, kel: "beranda", jejak: "Beranda › Galeri widget", lama: "Beranda › Tambah widget", urut: 1e6 + i++, buka: (h) => void import("../widgets/halaman").then((m) => m.bukaGaleriKini(h)) }); } catch (e) { console.error("MedPro: daftar widget", e); }
	return (KAT = out);
}
let PETA: Map<string, Entri> | null = null;
export const entriDari = (hub: HubView, r: Ref): Entri | undefined => (PETA ??= new Map(katalog(hub).map((e) => [e.r as string, e]))).get(r);

/* ---------- pemakaian: dasar "sering dipakai" dan "terakhir dibuka" untuk yang bukan halaman ---------- */
interface Pakai { n: Record<string, number>; akhir: { r: Ref; t: number }[] }
const pk = (hub: HubView): Pakai => store<Pakai>(hub, "pakai101", () => ({ n: {}, akhir: [] }));
export function catatPakai(hub: HubView, r: Ref) { const P = pk(hub); P.n[r] = (P.n[r] ?? 0) + 1; P.akhir = [{ r, t: Date.now() }, ...P.akhir.filter((x) => x.r !== r)].slice(0, 24); hub.plugin.requestSave(); }
export const kaliPakai = (hub: HubView, r: Ref): number => (pk(hub).n[r] ?? 0) + (r.startsWith("hal:") ? ((hub.plugin.data as { navPrefs?: { usage?: Record<string, number> } }).navPrefs?.usage?.[r.slice(4)] ?? 0) : 0);
export const terakhirPakai = (hub: HubView): { r: Ref; t: number }[] => pk(hub).akhir;
export function bukaEntri(hub: HubView, e: Entri) { if (e.j !== "halaman") catatPakai(hub, e.r); e.buka(hub); }

/** Nama, keterangan, dan cara membuka satu acuan favorit, apa pun jenisnya. */
export interface Isi { t: string; s: string; ic: string; c: string; hal?: Page; buka: () => void }
export function dariRef(hub: HubView, r: Ref): Isi | undefined {
	const i = r.indexOf(":"), j = r.slice(0, i), id = r.slice(i + 1);
	if (j === "dz") { const d = diseaseById(id); return d ? { t: d.name, s: "Penyakit", ic: "stethoscope", c: "#2563eb", buka: () => openDisease(hub, id) } : undefined; }
	if (j === "obat") { const d = allDrugs(hub.plugin).find((x) => x.id === id); return d ? { t: d.name, s: d.cls, ic: "pill", c: "#7c3aed", buka: () => openDrug(hub, id) } : undefined; }
	const e = entriDari(hub, r); return e ? { t: e.t, s: e.j === "halaman" ? e.jejak : `${NAMA_JE[e.j][0]}, ${e.jejak}`, ic: e.ic, c: e.c, hal: e.hal, buka: () => bukaEntri(hub, e) } : undefined;
}
