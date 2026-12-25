/**
 * MedPro 7.0 — pustaka latihan dari paket `medpro-rehab.bin`.
 * Isi: 708 latihan RepDB (ilustrasi pose awal/puncak, instruksi asli bahasa Inggris) + 477 latihan metadata MoveKit
 * (CC BY 4.0, tanpa media). Paket diunduh sekali dari GitHub Release lalu dipakai luring.
 * Atribusi wajib: "Exercise data by RepDB (repdb.co)" dan "Exercise data by MoveKit, licensed under CC BY 4.0".
 */
import { gunzipSync, strFromU8 } from "fflate";
import type MedProPlugin from "../main";
import { downloadPack, importPack, readPack } from "../packs";

export const REHAB_FILE = "medpro-rehab.bin";
export const ATTR_REPDB = "Exercise data by RepDB (repdb.co)";
export const ATTR_MOVEKIT = "Exercise data by MoveKit, licensed under CC BY 4.0";
type Ref = [number, number];
export interface LibEx {
	id: string; n: string; src: "repdb" | "mk";
	cat: string; force?: string; mech?: string; diff: string; eq: string[]; body?: string;
	pm: string[]; sm: string[]; goals: string[]; tags: string[]; uni: boolean; bw: boolean; met?: number; vg?: string;
	ds?: string; ins?: string[]; tips?: string[]; im?: { s?: Ref; p?: Ref; m?: Ref }; al?: string[]; mp?: string[]; url?: string;
	grp: string[]; eg: string; key: string;
}
export interface Lib { ex: LibEx[]; by: Map<string, LibEx>; mus: Record<string, Ref>; eq: Record<string, Ref>; blob: Uint8Array; gen: string }

// ------------------------------------------------------------------ label Indonesia
export const CAT: Record<string, string> = { strength: "Kekuatan", stretching: "Peregangan & mobilitas", cardio: "Kardio", olympic: "Angkat olimpik", plyometrics: "Pliometrik" };
export const DIFF: Record<string, string> = { beginner: "Pemula", intermediate: "Menengah", advanced: "Lanjut" };
export const FORCE: Record<string, string> = { push: "Dorong", pull: "Tarik", static: "Statis", dynamic: "Dinamis" };
export const MECH: Record<string, string> = { compound: "Majemuk (banyak sendi)", isolation: "Isolasi (satu sendi)" };
export const BODY: Record<string, string> = { upper_legs: "Tungkai atas", back: "Punggung", core: "Inti/perut", shoulders: "Bahu", upper_arms: "Lengan atas", chest: "Dada", full_body: "Seluruh tubuh", lower_legs: "Tungkai bawah", lower_arms: "Lengan bawah" };
export const GOAL: Record<string, string> = { hypertrophy: "Hipertrofi", strength: "Kekuatan", endurance: "Daya tahan", mobility: "Mobilitas", power: "Daya ledak", rehabilitation: "Rehabilitasi", core: "Inti" };
export const SAFE: Record<string, string> = { knee_safe: "Aman untuk lutut", lower_back_safe: "Aman untuk punggung bawah", shoulder_safe: "Aman untuk bahu", no_axial_load: "Tanpa beban aksial" };
export const PATTERN: Record<string, string> = { Push: "Dorong", Pull: "Tarik", Squat: "Squat", Hinge: "Engsel panggul", Lunge: "Lunge", Carry: "Membawa beban", Core: "Inti", Rotation: "Rotasi", Isolation: "Isolasi", Mobility: "Mobilitas", Stretch: "Peregangan", Cardio: "Kardio", Plyometric: "Pliometrik", "Hip Abduction": "Abduksi panggul" };
export const MUS: Record<string, string> = {
	gluteus_maximus: "Gluteus maksimus (bokong)", hamstrings: "Hamstring (paha belakang)", anterior_deltoid: "Deltoid depan", quadriceps: "Kuadrisep (paha depan)",
	triceps_brachii: "Trisep", erector_spinae: "Erektor spina (punggung bawah)", trapezius: "Trapezius", rectus_abdominis: "Rektus abdominis (perut)", obliques: "Oblikus (perut samping)",
	pectoralis_major: "Pektoralis mayor (dada)", biceps_brachii: "Bisep", gluteus_medius: "Gluteus medius (bokong samping)", latissimus_dorsi: "Latissimus dorsi", hip_flexors: "Fleksor panggul",
	rhomboids: "Rhomboid", posterior_deltoid: "Deltoid belakang", forearm_flexors: "Fleksor lengan bawah", gastrocnemius: "Gastroknemius (betis)", serratus_anterior: "Serratus anterior",
	transverse_abdominis: "Transversus abdominis (perut dalam)", lateral_deltoid: "Deltoid samping", adductors: "Aduktor (paha dalam)", brachialis: "Brakialis", soleus: "Soleus (betis dalam)",
	brachioradialis: "Brakioradialis", abductors: "Abduktor panggul", quadratus_lumborum: "Kuadratus lumborum", forearm_extensors: "Ekstensor lengan bawah", tibialis_anterior: "Tibialis anterior (tulang kering)",
	infraspinatus_teres_minor: "Infraspinatus & teres minor", forearms: "Lengan bawah", supraspinatus: "Supraspinatus",
	// MoveKit
	glutes: "Gluteus (bokong)", calves: "Betis", chest: "Dada", back: "Punggung", shoulders: "Bahu", biceps: "Bisep", triceps: "Trisep", core: "Inti/perut", lower_back: "Punggung bawah", neck: "Leher", tibialis: "Tibialis (tulang kering)",
};
/** Kelompok otot untuk filter (ikon = gambar otot RepDB). */
export const GROUPS: { id: string; t: string; img: string; m: string[] }[] = [
	{ id: "dada", t: "Dada", img: "pectoralis_major", m: ["pectoralis_major", "serratus_anterior", "chest"] },
	{ id: "bahu", t: "Bahu", img: "lateral_deltoid", m: ["anterior_deltoid", "lateral_deltoid", "posterior_deltoid", "supraspinatus", "infraspinatus_teres_minor", "shoulders"] },
	{ id: "punggung", t: "Punggung atas", img: "latissimus_dorsi", m: ["latissimus_dorsi", "rhomboids", "trapezius", "back"] },
	{ id: "pbawah", t: "Punggung bawah", img: "erector_spinae", m: ["erector_spinae", "quadratus_lumborum", "lower_back"] },
	{ id: "lengan", t: "Lengan", img: "biceps_brachii", m: ["biceps_brachii", "triceps_brachii", "brachialis", "brachioradialis", "forearm_flexors", "forearm_extensors", "forearms", "biceps", "triceps"] },
	{ id: "inti", t: "Inti/perut", img: "rectus_abdominis", m: ["rectus_abdominis", "obliques", "transverse_abdominis", "core"] },
	{ id: "bokong", t: "Bokong & panggul", img: "gluteus_maximus", m: ["gluteus_maximus", "gluteus_medius", "hip_flexors", "abductors", "glutes"] },
	{ id: "pdepan", t: "Paha depan", img: "quadriceps", m: ["quadriceps"] },
	{ id: "pbelakang", t: "Paha belakang", img: "hamstrings", m: ["hamstrings"] },
	{ id: "pdalam", t: "Paha dalam", img: "adductors", m: ["adductors"] },
	{ id: "betis", t: "Betis & tulang kering", img: "gastrocnemius", m: ["gastrocnemius", "soleus", "tibialis_anterior", "calves", "tibialis"] },
	{ id: "leher", t: "Leher", img: "trapezius", m: ["neck"] },
];
export const EQ_GROUPS: [string, string][] = [["none", "Tanpa alat"], ["db", "Dumbel"], ["bb", "Barbel & pelat"], ["kb", "Kettlebell"], ["band", "Band/pita"], ["mesin", "Kabel & mesin"], ["bola", "Bola & alat keseimbangan"], ["rumah", "Kursi, dinding & benda rumah"], ["rig", "Bangku, palang & kotak"], ["kardio", "Alat kardio"]];
const EQ_NAME: Record<string, string> = { none: "Tanpa alat", bodyweight: "Berat badan", dumbbell: "Dumbel", barbell: "Barbel", kettlebell: "Kettlebell", cable: "Kabel", cable_machine: "Mesin kabel", pull_up_bar: "Palang pull-up", ez_bar: "EZ bar", resistance_band: "Pita resistensi", band: "Band", loop_band: "Loop band", smith_machine: "Smith machine", flat_bench: "Bangku", bench: "Bangku", suspension_trainer: "Suspension trainer", suspension_straps: "Tali suspensi", rings: "Gelang senam", bosu_ball: "Bosu", stability_ball: "Bola stabilitas", medicine_ball: "Bola medis", leg_press: "Mesin leg press", dip_station: "Dip station", dip_bars: "Palang dip", plates: "Pelat beban", weight_plate: "Pelat beban", treadmill: "Treadmill", bicycle: "Sepeda", air_bike: "Air bike", elliptical: "Elliptical", sled: "Sled", battle_rope: "Battle rope", battle_ropes: "Battle rope", plyo_box: "Kotak plyo", box: "Kotak", chair: "Kursi", wall: "Dinding", towel: "Handuk", foam_roller: "Foam roller", dowel: "Tongkat", backpack: "Ransel", pole: "Tiang", slider: "Slider", landmine: "Landmine", squat_rack: "Rak squat", wrist_roller: "Wrist roller", trap_bar: "Trap bar", ab_wheel: "Roda perut", machine: "Mesin" };
export const eqName = (s: string) => EQ_NAME[s] ?? (s.endsWith("_machine") ? "Mesin " + s.replace(/_machine$/, "").replace(/_/g, " ") : s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()));
function eqGroup(list: string[]): string {
	const s = list.join(" ");
	if (!list.length || /^(none|bodyweight)$/.test(s)) return "none";
	if (/dumbbell/.test(s)) return "db";
	if (/barbell|ez_bar|plate|trap_bar|landmine|squat_rack/.test(s)) return "bb";
	if (/kettlebell/.test(s)) return "kb";
	if (/band/.test(s)) return "band";
	if (/treadmill|bicycle|bike|elliptical|rowing|ski|stair|sled|battle/.test(s)) return "kardio";
	if (/cable|machine|leg_press|smith|hack|leg_curl|leg_extension/.test(s)) return "mesin";
	if (/ball|bosu/.test(s)) return "bola";
	if (/chair|wall|towel|backpack|dowel|foam|slider/.test(s)) return "rumah";
	return "rig";
}
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const groupsOf = (ms: string[]) => GROUPS.filter((g) => g.m.some((m) => ms.includes(m))).map((g) => g.id);

// ------------------------------------------------------------------ muat paket
let LIB: Lib | null = null;
let busy: Promise<Lib | null> | null = null;
export const libCached = () => LIB;
export function checkPack(b: Uint8Array): string | null {
	if (b.length < 16 || strFromU8(b.subarray(0, 4)) !== "MPRH") return "bukan paket MedPro Rehab";
	if (b[4] !== 1) return "versi paket tidak dikenal";
	return null;
}
function parse(b: Uint8Array): Lib {
	const n = b[8] | (b[9] << 8) | (b[10] << 16) | (b[11] << 24);
	const js = JSON.parse(strFromU8(gunzipSync(b.subarray(12, 12 + n)))) as { gen: string; ex: Record<string, unknown>[]; mk: Record<string, unknown>[]; mus: Record<string, Ref>; eq: Record<string, Ref> };
	const blob = b.subarray(12 + n);
	const ex: LibEx[] = [];
	for (const r of js.ex as unknown as { id: string; n: string; c: string; f: string; k: string; d: string; e: string; b: string; pm: string[]; sm: string[]; g: string[]; t: string[]; u: number; w: number; met?: number; vg?: string; ds?: string; in?: string[]; tp?: string[]; im: { s?: Ref; p?: Ref; m?: Ref } }[]) {
		const eq = r.e ? [r.e] : ["none"];
		const e: LibEx = { id: r.id, n: r.n, src: "repdb", cat: r.c, force: r.f, mech: r.k, diff: r.d, eq, body: r.b, pm: r.pm, sm: r.sm, goals: r.g, tags: r.t, uni: !!r.u, bw: !!r.w, met: r.met, vg: r.vg, ds: r.ds, ins: r.in, tips: r.tp, im: r.im, grp: groupsOf([...r.pm, ...r.sm]), eg: eqGroup(eq), key: "" };
		ex.push(e);
	}
	for (const r of js.mk as unknown as { id: string; n: string; al: string[]; pm: string[]; sm: string[]; eq: string[]; mp: string[]; d: string; met?: number; k?: string; f?: string; u: number; url: string }[]) {
		const pm = r.pm.map(norm), sm = r.sm.map(norm), eq = r.eq.length ? r.eq.map(norm) : ["none"];
		const pat = r.mp.join(" ");
		const cat = /Stretch|Mobility/.test(pat) ? "stretching" : /Cardio/.test(pat) ? "cardio" : /Plyometric/.test(pat) ? "plyometrics" : "strength";
		ex.push({ id: r.id, n: r.n, src: "mk", cat, force: r.f, mech: r.k, diff: r.d, eq, pm, sm, goals: /Mobility|Stretch/.test(pat) ? ["mobility"] : [], tags: [], uni: !!r.u, bw: eq[0] === "none" || eq[0] === "bodyweight", met: r.met, al: r.al, mp: r.mp, url: r.url, grp: groupsOf([...pm, ...sm]), eg: eqGroup(eq), key: "" });
	}
	for (const e of ex) {
		const words = [e.n, ...(e.al ?? []), CAT[e.cat], DIFF[e.diff], ...e.eq.map(eqName), ...[...e.pm, ...e.sm].map((m) => MUS[m] ?? m), ...e.grp.map((g) => GROUPS.find((x) => x.id === g)?.t ?? ""), ...e.goals.map((g) => GOAL[g] ?? g), ...(e.mp ?? []).map((p) => PATTERN[p] ?? p), e.body ? BODY[e.body] : "", e.vg ?? ""];
		const f = fold(words.join(" "));
		e.key = f + " " + fold(e.n).replace(/ /g, "");
	}
	return { ex, by: new Map(ex.map((e) => [e.id, e])), mus: js.mus, eq: js.eq, blob, gen: js.gen };
}
/** Pasang paket yang sudah dibaca (dipakai audit gambar saat build dan pengujian). */
export const pasangLib = (b: Uint8Array): Lib => (LIB = parse(b));
/** Muat pustaka: dari folder plugin → (uji) URL → unduh dari GitHub Release. */
export function loadLib(p: MedProPlugin, onStatus?: (t: string) => void, allowDownload = true): Promise<Lib | null> {
	if (LIB) return Promise.resolve(LIB);
	if (busy) return busy;
	busy = (async () => {
		let b = await readPack(p, REHAB_FILE);
		const testUrl = (window as unknown as { __MP_REHAB_URL?: string }).__MP_REHAB_URL;
		if ((!b || checkPack(b)) && testUrl) { try { b = new Uint8Array(await (await fetch(testUrl)).arrayBuffer()); } catch { b = null; } }
		if ((!b || checkPack(b)) && allowDownload) b = await downloadPack(p, REHAB_FILE, "Pustaka latihan (±8 MB)", checkPack, onStatus);
		if (!b || checkPack(b)) return null;
		try { LIB = parse(b); } catch (e) { console.error("MedPro rehab pack", e); onStatus?.("Paket pustaka latihan rusak — unduh ulang."); return null; }
		return LIB;
	})();
	void busy.finally(() => { busy = null; });
	return busy;
}
export function importLib(p: MedProPlugin, done: (ok: boolean) => void) {
	importPack(p, REHAB_FILE, checkPack, (b) => { try { LIB = parse(b); done(true); } catch { done(false); } });
}

// ------------------------------------------------------------------ gambar
const urls = new Map<string, string>();
function refUrl(lib: Lib, ref: Ref | undefined, kind = "image/webp"): string | null {
	if (!ref) return null;
	const k = ref[0] + ":" + ref[1];
	let u = urls.get(k);
	if (!u) { u = URL.createObjectURL(new Blob([lib.blob.slice(ref[0], ref[0] + ref[1])], { type: kind })); urls.set(k, u); }
	return u;
}
/** URL gambar latihan: pose awal (s), puncak (p) atau tunggal (m). */
export function exImg(lib: Lib, e: LibEx | undefined, which: "s" | "p" | "first" = "first"): string | null {
	if (!e?.im) return null;
	if (which === "first") return refUrl(lib, e.im.m ?? e.im.s ?? e.im.p);
	return refUrl(lib, e.im[which]);
}
export const musImg = (lib: Lib, slug: string) => refUrl(lib, lib.mus[slug]);
export const eqImg = (lib: Lib, slug: string) => refUrl(lib, lib.eq[slug]);

// ------------------------------------------------------------------ pencarian
export interface LibQuery { q: string; cat: string; grp: string; eg: string; diff: string; safe: string; src: string; rehab: boolean }
export function search(lib: Lib, f: LibQuery): LibEx[] {
	const toks = fold(f.q).split(" ").filter(Boolean);
	const out = lib.ex.filter((e) =>
		(!f.cat || (f.cat === "stretching" ? e.cat === "stretching" || e.goals.includes("mobility") : e.cat === f.cat)) &&
		(!f.grp || e.grp.includes(f.grp)) && (!f.eg || e.eg === f.eg) && (!f.diff || e.diff === f.diff) &&
		(!f.safe || e.tags.includes(f.safe)) && (!f.src || e.src === f.src) &&
		(!f.rehab || e.goals.includes("rehabilitation") || e.goals.includes("mobility") || e.tags.includes("rehab") || e.tags.includes("warm_up") || (e.diff === "beginner" && e.bw)) &&
		toks.every((t) => e.key.includes(t)));
	const q = fold(f.q);
	return out.sort((a, b) => score(b, q) - score(a, q) || Number(b.src === "repdb") - Number(a.src === "repdb") || a.n.localeCompare(b.n));
}
function score(e: LibEx, q: string): number {
	if (!q) return 0;
	const n = fold(e.n);
	return n === q ? 3 : n.startsWith(q) ? 2 : n.includes(q) ? 1 : 0;
}
/** kkal per menit = MET × 3,5 × BB(kg) / 200 */
export const kcalPerMin = (met: number, kg: number) => (met * 3.5 * kg) / 200;
