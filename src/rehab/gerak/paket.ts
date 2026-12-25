/**
 * MedPro 9.3.0 — paket gerak 3D: tubuh manusia, alat, dan 728 animasi latihan.
 *
 * Tubuh, alat, dan gerakannya dipakai apa adanya dari proyek GitHub (hanya dipadatkan):
 *   • Exercise Markup Language & 3D Human Exercise Model — © 2026 Agrim, lisensi MIT
 *     https://github.com/agrim/exercise-markup-language · https://github.com/agrim/3d-human-exercise-model
 *   • Permukaan tubuh turunan MakeHuman / MPFB (MakeHuman Community) — CC0 1.0
 * Teks lisensi lengkap: assets/LICENSE-gerak3d.md. Paket ditanam di plugin, jadi selalu tersedia tanpa internet.
 */
import { gunzipSync, strFromU8 } from "fflate";
import DATA from "../../../assets/gerak3d.bin?gzb64";
import { b64ToU8 } from "../../geo/lib";

export const ATTR_GERAK = "Model & animasi 3D: Exercise Markup Language / 3D Human Exercise Model © 2026 Agrim (MIT); tubuh dari MakeHuman Community (CC0)";
export type V3 = [number, number, number];
export type Peran = [number[], number[]];
/** Saluran berkunci: waktu 0..1 dan nilai berurutan (4 angka untuk rotasi, 3 untuk posisi). */
export interface Saluran { n: number; t: ArrayLike<number>; v: ArrayLike<number>; st: number; sv: number }
export interface AlatKlip { k: string; j: number; p: Saluran; q: Saluran }
export interface Sambungan { jenis: string; a: [number, ...V3]; b: [number, ...V3] }
export interface FaseKlip { id: string; t: number; m?: Peran }
export interface Klip {
	id: string; judul: string; d: number; kam: [number, number]; otot: Peran; fase: FaseKlip[]; kotak: number[]; puncak: number; besar: number;
	akar: Saluran; sendi: [number, Saluran][]; alat: AlatKlip[]; sambung: Sambungan[];
	/** Sisi yang sedang bekerja: kelompok otot + selang [0 kiri | 1 kanan, mulai, selesai] dalam 0..1. */
	sisi?: [number[], [number, number, number][]]; jalan?: V3; sekali?: boolean;
	/** Latihan yang geraknya disusun MedPro dengan tubuh yang sama (tidak ada di sumber). */
	medpro?: boolean;
	/** Latihan menahan: pose dibekukan pada bagian ini (0..1) dari animasi aslinya. */
	beku?: number;
	/** Gerak napas: pengembangan perut dan dada (m) pada detik t. */
	napas?: (t: number) => [number, number];
}
export interface Sendi { nama: string; induk: number; p: V3 }
export interface JenisAlat { c: string; v: [string, number, number, number, number, number, number, number, number, number, string][] }
export interface PaketGerak {
	sendi: Sendi[]; ix: Record<string, number>; kelompok: string[]; pergelangan: [number, number]; tanda: Record<string, V3>; genggam: Record<string, Record<string, number[]>>;
	nv: number; ni: number; verteks: Uint8Array; indeks: Uint16Array; alat: Record<string, JenisAlat>; klip: Map<string, Klip>; mk: Record<string, string>; nama: Record<string, string>;
}
type SalMentah = [number, number, number];
interface KlipMentah { id: string; t: string; d: number; c: [number, number]; m: Peran; f: [string, number, Peran?][]; b: number[]; p: number; g: number; r: SalMentah; q: [number, ...SalMentah][]; e?: { k: string; j?: number; p: SalMentah; q: SalMentah }[]; l?: [string, [number, ...V3], [number, ...V3]][]; s?: [number[], [number, number, number][]]; v?: V3; o?: 1 }
interface MetaMentah { joints: [string, number, number, number, number][]; groups: string[]; wrist: [number, number]; land: Record<string, V3>; hand: Record<string, Record<string, number[]>>; mesh: { nv: number; ni: number; v: number; i: number }; alat: Record<string, JenisAlat>; klip: KlipMentah[]; mk: Record<string, string>; nama: Record<string, string> }

/** Benda sederhana untuk latihan klinis, dibuat dari bentuk dasar yang sama dengan alat di paket. Letak = titik tengah di lantai/benda. */
const kaki4 = (w: number, d: number, h: number, t = .04): JenisAlat["v"] => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ["box", t, h, t, (a * w) / 2, h / 2, (b * d) / 2, 0, 0, 0, "steel"]) as JenisAlat["v"];
const BENDA: Record<string, JenisAlat> = {
	"mp-papan": { c: "support", v: [["box", .26, .26, .015, 0, 1.22, .01, 0, 0, 0, "kain"], ["ball", .055, .055, .012, 0, 1.22, -.002, 0, 0, 0, "warna"], ["rod", 1.10, .02, .02, 0, .55, .025, 0, 0, 90, "steel"], ["box", .30, .02, .22, 0, .01, .02, 0, 0, 0, "steel"]] },
	"mp-kursi-lengan": { c: "support", v: [["box", .47, .06, .42, 0, .41, 0, 0, 0, 0, "pad"], ["box", .47, .44, .04, 0, .72, -.21, 0, 0, 0, "pad"], ...kaki4(.44, .36, .4), ...([-1, 1].flatMap((x) => [["box", .05, .035, .40, x * .285, .655, -.01, 0, 0, 0, "pad"], ["box", .035, .64, .035, x * .285, .32, .15, 0, 0, 0, "steel"], ["box", .035, .64, .035, x * .285, .32, -.17, 0, 0, 0, "steel"]]) as JenisAlat["v"])] },
	"mp-kasur": { c: "support", v: [["box", .96, .16, 2.05, 0, .39, 0, 0, 0, 0, "pad"], ["box", .98, .10, 2.08, 0, .26, 0, 0, 0, 0, "steel"], ...kaki4(.88, 1.95, .22, .06), ["box", .52, .07, .34, 0, .49, -.80, 0, 0, 0, "kain"]] },
	"mp-walker": { c: "support", v: [...([-1, 1].flatMap((x) => [["rod", .86, .026, .026, x * .27, .43, .20, 0, 0, 90, "steel"], ["rod", .86, .026, .026, x * .27, .43, -.20, 0, 0, 90, "steel"], ["rod", .42, .032, .032, x * .27, .86, 0, 0, 90, 0, "kain"], ["rod", .40, .022, .022, x * .27, .45, 0, 0, 90, 0, "steel"]]) as JenisAlat["v"]), ["rod", .54, .024, .024, 0, .62, .20, 0, 0, 0, "steel"], ["rod", .54, .024, .024, 0, .84, .20, 0, 0, 0, "steel"]] },
	"mp-tongkat": { c: "support", v: [["rod", .86, .024, .024, 0, .43, 0, 0, 0, 90, "steel"], ["rod", .13, .032, .032, 0, .865, .02, 0, 90, 0, "kain"]] },
	"mp-tangga": { c: "support", v: ([0, 1, 2, 3].map((i) => ["box", .95, .17 * (i + 1), .28, 0, .085 * (i + 1), .28 * i, 0, 0, 0, "pad"]) as JenisAlat["v"]).concat([["rod", 1.35, .036, .036, .50, 1.17, .42, 0, -59, 90, "steel"], ["rod", .88, .026, .026, .50, .44, -.10, 0, 0, 90, "steel"], ["rod", .82, .026, .026, .50, 1.07, .92, 0, 0, 90, "steel"]] as JenisAlat["v"]) },
	"mp-sajadah": { c: "attachment", v: [["box", .68, .008, 1.16, 0, .004, 0, 0, 0, 0, "kain"]] },
	"mp-tas": { c: "free-weight", v: [["box", .26, .26, .12, 0, -.20, 0, 0, 0, 0, "kain"], ["rod", .13, .016, .016, -.05, -.02, 0, 0, 0, 70, "kain"], ["rod", .13, .016, .016, .05, -.02, 0, 0, 0, -70, "kain"]] },
	"mp-kardus": { c: "free-weight", v: [["box", .36, .24, .28, 0, 0, 0, 0, 0, 0, "kain"]] },
	"mp-piring": { c: "attachment", v: [["rod", .02, .22, .22, 0, 0, 0, 0, 0, 90, "kain"]] },
	"mp-kloset": { c: "support", v: [["box", .40, .06, .46, 0, .41, .03, 0, 0, 0, "kain"], ["box", .30, .38, .34, 0, .19, .02, 0, 0, 0, "pad"], ["box", .42, .40, .16, 0, .62, -.27, 0, 0, 0, "pad"]] },
	"mp-laptop": { c: "attachment", v: [["box", .33, .015, .22, 0, .008, 0, 0, 0, 0, "steel"], ["box", .33, .21, .012, 0, .115, .125, 14, 0, 0, "steel"], ["box", .30, .18, .004, 0, .115, .117, 14, 0, 0, "warna"]] },
	"mp-kain": { c: "attachment", v: [["box", .30, .34, .02, 0, -.15, 0, 0, 0, 0, "warna"]] },
	"mp-meja": { c: "support", v: [["box", 1.1, .035, .6, 0, .7025, 0, 0, 0, 0, "pad"], ...([[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]].map(([x, z]) => ["box", .04, .685, .04, x, .3425, z, 0, 0, 0, "steel"]) as JenisAlat["v"])] },
	"mp-handuk": { c: "attachment", v: [["box", .22, .012, .3, 0, 0, 0, 0, 0, 0, "kain"]] },
	"mp-gulung": { c: "support", v: [["rod", .34, .1, .1, 0, 0, 0, 0, 0, 0, "kain"]] },
	"mp-gulung-kecil": { c: "support", v: [["rod", .16, .045, .045, 0, 0, 0, 0, 0, 0, "kain"]] },
	"mp-bola": { c: "free-weight", v: [["ball", .066, .066, .066, 0, 0, 0, 0, 0, 0, "warna"]] },
	"mp-gelas": { c: "attachment", v: [["rod", .11, .07, .07, 0, 0, 0, 0, 0, 90, "warna"]] },
	"mp-botol": { c: "free-weight", v: [["rod", .2, .06, .06, 0, 0, 0, 0, 0, 0, "warna"]] },
	"mp-tiang": { c: "support", v: [["box", .09, 2.05, .14, 0, 1.025, 0, 0, 0, 0, "pad"]] },
	"mp-genggam": { c: "attachment", v: [["rod", .11, .02, .02, 0, 0, .018, 0, 0, 0, "warna"], ["rod", .11, .02, .02, 0, 0, -.022, 0, 0, 0, "warna"], ["ball", .03, .03, .03, .06, 0, -.002, 0, 0, 0, "steel"]] },
};

/**
 * Otot yang dibetulkan. Audit otomatis menemukan animasi sumber yang mewarnai otot keliru, misalnya rotasi luar bahu ditandai deltoid samping
 * dan angkat lutut di kursi kapten ditandai trisep. Dibetulkan menurut otot di pustaka RepDB/MoveKit dan fungsi ototnya. "utama | pembantu"; gerakannya tidak diubah.
 */
export const OTOT_BETUL: [string, string][] = [
	["band-external-rotation cable-external-rotation", "rotatorCuff | posteriorDeltoids"], ["band-internal-rotation-endurance-test", "rotatorCuff | pectorals lats"],
	["banded-clamshell band-hip-abduction bodyweight-hip-abduction", "hipAbductors | glutes"], ["cable-hip-abduction standing-cable-hip-abduction fire-hydrants", "hipAbductors | glutes abdominals obliques"], ["banded-monster-walk", "hipAbductors glutes | quadriceps"],
	["band-overhead-press cable-overhead-press seated-barbell-military-press smith-machine-seated-overhead-press smith-machine-single-arm-shoulder-press-seated-side-on", "anteriorDeltoids lateralDeltoids | triceps trapezius"], ["suspension-inverted-shoulder-press", "anteriorDeltoids lateralDeltoids | triceps trapezius abdominals"], ["pike-push-up", "anteriorDeltoids lateralDeltoids | triceps upperPectorals serratusAnterior"],
	["barbell-front-raise cable-front-raise kettlebell-front-raise plate-front-raise", "anteriorDeltoids | lateralDeltoids upperPectorals"], ["lateral-raise-to-front-raise", "lateralDeltoids anteriorDeltoids | trapezius"], ["landmine-press single-arm-landmine-press", "anteriorDeltoids upperPectorals | triceps serratusAnterior abdominals obliques"], ["push-jerk", "anteriorDeltoids quadriceps | lateralDeltoids triceps glutes abdominals"],
	["captains-chair-knee-raise dip-bar-knee-raise", "abdominals hipFlexors | obliques"], ["weighted-parallel-bar-straight-leg-raise l-sit-hold-parallel-bars", "abdominals hipFlexors | obliques quadriceps triceps"], ["lying-straight-leg-raise", "abdominals hipFlexors | obliques quadriceps"], ["suspension-high-plank", "abdominals obliques | serratusAnterior anteriorDeltoids"], ["side-plank-lateral-raise", "obliques lateralDeltoids | abdominals hipAbductors"],
	["barbell-rear-delt-row", "posteriorDeltoids | rhomboids trapezius lats biceps"], ["dumbbell-laying-reverse-fly", "posteriorDeltoids | rhomboids trapezius"], ["cross-body-hammer-curl dumbbell-hammer-preacher-curl reverse-grip-barbell-curl", "brachialis forearms | biceps"], ["diamond-push-ups", "triceps pectorals | anteriorDeltoids abdominals"], ["towel-hang", "forearms | lats biceps"],
	["half-kneeling-hip-flexor-rock", "hipFlexors | quadriceps"], ["leg-swings-front-to-back", "hipFlexors glutes | hamstrings quadriceps"], ["worlds-greatest-stretch", "hipFlexors hamstrings | glutes adductors"], ["knee-to-wall-ankle-dorsiflexion-test", "gastrocnemius soleus | tibialisAnterior"], ["barbell-spinal-jefferson-curl bodyweight-spinal-jefferson-curl dumbbell-spinal-jefferson-curl kettlebell-spinal-jefferson-curl", "spinalErectors hamstrings | glutes"],
];
export function betulkanOtot(klip: Map<string, Klip>, kelompok: string[]): number { let n = 0; for (const [ids, o] of OTOT_BETUL) { const [u, b] = o.split("|").map((x) => x.trim().split(" ").filter(Boolean).map((g) => kelompok.indexOf(g))); for (const id of ids.split(" ")) { const k = klip.get("mk-" + id); if (k && ![...u, ...b].includes(-1)) { k.otot = [u, b]; n++; } } } return n; }

export function uraiGerak(b: Uint8Array): PaketGerak {
	if (strFromU8(b.subarray(0, 4)) !== "MPG3" || b[4] !== 1) throw new Error("Paket gerak 3D tidak dikenal");
	const n = b[8] | (b[9] << 8) | (b[10] << 16) | (b[11] << 24), m = JSON.parse(strFromU8(b.subarray(12, 12 + n))) as MetaMentah;
	const biner = b.slice(12 + n).buffer, u16 = (o: number, k: number) => new Uint16Array(biner, o, k), i16 = (o: number, k: number) => new Int16Array(biner, o, k);
	const sal = (s: SalMentah, c: number, sv: number): Saluran => ({ n: s[0], t: u16(s[1], s[0]), v: i16(s[2], s[0] * c), st: 1 / 65535, sv });
	const Q = (s: SalMentah) => sal(s, 4, 1 / 32767), P = (s: SalMentah) => sal(s, 3, 1e-4);
	const kolom = new Uint8Array(biner, m.mesh.v, m.mesh.nv * 24), verteks = new Uint8Array(m.mesh.nv * 24);
	for (let k = 0; k < 24; k++) for (let i = 0, a = k * m.mesh.nv, z = k; i < m.mesh.nv; i++, a++, z += 24) verteks[z] = kolom[a];
	const beda = u16(m.mesh.i, m.mesh.ni), indeks = new Uint16Array(m.mesh.ni);
	for (let i = 0, a = 0; i < m.mesh.ni; i++) indeks[i] = a = (a + beda[i]) & 65535;
	const klip = new Map<string, Klip>();
	for (const c of m.klip) klip.set(c.id, {
		id: c.id, judul: c.t, d: c.d, kam: c.c, otot: c.m, fase: c.f.map((f) => ({ id: f[0], t: f[1], m: f[2] })), kotak: c.b, puncak: c.p, besar: c.g, akar: P(c.r), sendi: c.q.map((q) => [q[0], Q([q[1], q[2], q[3]])]),
		alat: (c.e ?? []).map((e) => ({ k: e.k, j: e.j ?? -1, p: P(e.p), q: Q(e.q) })), sambung: (c.l ?? []).map((l) => ({ jenis: l[0], a: l[1], b: l[2] })), sisi: c.s, jalan: c.v, sekali: !!c.o,
	});
	betulkanOtot(klip, m.groups);
	return { sendi: m.joints.map((j) => ({ nama: j[0], induk: j[1], p: [j[2], j[3], j[4]] })), ix: Object.fromEntries(m.joints.map((j, i) => [j[0], i])), kelompok: m.groups, pergelangan: m.wrist, tanda: m.land, genggam: m.hand, nv: m.mesh.nv, ni: m.mesh.ni, verteks, indeks, alat: { ...m.alat, ...BENDA }, klip, mk: m.mk, nama: m.nama };
}

let PAKET: PaketGerak | null = null;
/** Paket dibuka saat pertama kali dipakai (±60 ms), bukan ketika plugin dimuat. */
export function paketGerak(): PaketGerak { return PAKET ??= uraiGerak(gunzipSync(b64ToU8(DATA))); }
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Nama berbeda tetapi gerak dan alatnya sama. Dipasangkan satu per satu setelah gambar RepDB dan animasinya dilihat berdampingan, bukan ditebak dari kemiripan nama. */
export const SAMA: Record<string, string> = {
	"assisted-dips": "assisted-dip", "assisted-pull-ups": "assisted-pull-up", "band-assisted-pull-ups": "mk-band-assisted-pull-up", "band-shoulder-external-rotation": "mk-band-external-rotation", "banded-pallof-press": "mk-pallof-press", "barbell-preacher-curl": "preacher-curl", "bent-over-db-row": "mk-dumbbell-neutral-grip-bent-over-row", "cable-fly": "cable-chest-fly", "cable-overhead-tricep-extension": "mk-cable-rope-overhead-tricep-extension",
	"close-grip-push-ups": "mk-diamond-push-ups", "db-fly": "dumbbell-chest-fly", "double-db-kickstand-deadlift": "mk-kickstand-dumbbell-romanian-deadlift", "double-kettlebell-bicep-curl": "mk-kettlebell-curl", "double-kettlebell-push-press": "mk-kettlebell-push-press", "face-pull": "face-pull", "incline-bench-press": "incline-bench-press", "kettlebell-farmers-walk": "mk-kettlebell-farmers-carry", "kettlebell-floor-press": "mk-kettlebell-floor-press", "kettlebell-turkish-get-ups": "mk-kettlebell-turkish-get-up",
	"leg-swing-front-to-back": "mk-leg-swings-front-to-back", "lying-leg-raise": "mk-lying-straight-leg-raise", "machine-calf-raise": "standing-calf-raise", "machine-seated-crunch": "mk-machine-crunch", "machine-triceps-extension": "mk-machine-tricep-extension", "neutral-grip-pull-ups": "mk-neutral-grip-pull-up", "one-arm-kettlebell-row": "mk-kettlebell-single-arm-row", "paused-bench-press": "bench-press", "paused-incline-bench-press": "incline-bench-press", "paused-ohp": "overhead-press", "pause-deadlift": "deadlift", "pause-pull-up": "pull-up", "negative-pull-ups": "pull-up",
	"rear-delt-fly": "bent-over-rear-delt-fly", "dumbbell-reverse-fly": "bent-over-rear-delt-fly", "rings-inverted-row": "mk-suspension-inverted-row", "trx-chest-press": "mk-suspension-chest-press", "trx-face-pull": "mk-suspension-face-pull", "trx-hamstring-curl": "mk-suspension-hamstring-curl", "trx-side-plank": "mk-suspension-side-plank", "trx-row": "mk-suspension-row", "trx-squat": "mk-suspension-squat", "trx-plank": "mk-suspension-high-plank", "trx-pistol-squat": "mk-suspension-assisted-single-leg-squat", "rowing-machine": "mk-rowing-machine-steady-state", cycling: "mk-cycling-warmup", "stationary-bike": "mk-cycling-warmup", running: "mk-running-intervals", walking: "mk-hiking", "chin-tuck-hold": "mk-seated-chin-tuck-neck-retraction", "neck-side-stretch": "mk-seated-lateral-neck-flexion-hold", "banded-standing-row": "band-row",
	"seated-dumbbell-lateral-raise": "mk-dumbbell-seated-lateral-raises", "seated-smith-machine-shoulder-press": "mk-smith-machine-seated-overhead-press", "side-lunge": "lateral-lunge", "single-arm-dumbbell-bench-press": "mk-single-arm-dumbbell-bench-press", "single-arm-hammer-curl": "mk-dumbbell-standing-single-arm-hammer-curl", "single-arm-tricep-pushdown": "mk-cable-single-arm-rope-pushdown", "single-leg-lying-leg-curl": "mk-cable-single-leg-laying-leg-curl", "sit-ups": "mk-sit-up", "smith-machine-bulgarian-split": "mk-smith-machine-bulgarian-split-squat", "smith-machine-shrug": "mk-smith-machine-standing-shrugs", "step-ups": "mk-step-up", "stiff-leg-deadlift": "mk-barbell-stiff-leg-deadlifts", "t-bar-row": "mk-landmine-t-bar-rows", "thread-the-needle-flow": "mk-thread-the-needle", "tricep-pushdown": "bar-triceps-pushdown", "wrist-curl": "mk-dumbbell-wrist-curl",
};
/** Namanya cocok dengan satu animasi, tetapi alat di pustakanya berbeda; dipakai animasi yang alatnya sama (temuan audit otomatis). */
export const ALAT_SAMA: Record<string, string> = { "box-squat": "mk-bodyweight-box-squat", "bulgarian-split-squat": "mk-dumbbell-bulgarian-split-squat", "decline-bench-press": "mk-dumbbell-decline-bench-press", "floor-press": "mk-barbell-floor-press", "pause-squat": "squat", "reverse-lunge": "mk-dumbbell-reverse-lunge", "suitcase-carry": "mk-kettlebell-suitcase-carry" };
/** Latihan menahan: pose puncak dari animasi yang sama, dibekukan. */
export const TAHAN: Record<string, string> = { "bird-dog-hold": "bird-dog", "dead-bug-hold": "dead-bug", "glute-bridge-hold": "glute-bridge", "single-leg-glute-bridge-hold": "single-leg-glute-bridge", "single-leg-hip-thrust-hold": "mk-single-leg-hip-thrust", "squat-hold": "bodyweight-squat", "barbell-isometric-squat-hold": "squat", "barbell-zercher-squat-hold": "mk-zercher-squat", "triceps-dip-hold-bench": "mk-bench-dips", "kneeling-hip-flexor-stretch": "mk-half-kneeling-hip-flexor-rock" };
/** Beda kecil antara animasi dan latihan yang perlu diketahui pengguna. */
export const CAT_KLIP: Record<string, string> = { "pause-squat": "Animasi tidak memperlihatkan jeda. Berhenti 2–3 detik di posisi bawah.", "sumo-squat": "Animasi memakai dumbel. Pada latihan ini barbel diletakkan di punggung atas; lebar kaki dan geraknya sama.", "barbell-preacher-curl": "Animasi memakai palang EZ. Geraknya sama dengan barbel lurus.", "paused-bench-press": "Animasi tidak memperlihatkan jeda. Tahan 1–2 detik di posisi bawah.", "paused-incline-bench-press": "Animasi tidak memperlihatkan jeda. Tahan 1–2 detik di posisi bawah.", "paused-ohp": "Animasi tidak memperlihatkan jeda. Tahan 1–2 detik di posisi bawah.", "pause-deadlift": "Animasi tidak memperlihatkan jeda. Tahan 1–2 detik sesaat setelah beban terangkat.", "pause-pull-up": "Animasi tidak memperlihatkan jeda. Tahan 1–2 detik di posisi atas.", "negative-pull-ups": "Animasi memperlihatkan gerak penuh. Pada latihan ini hanya fase turunnya yang dikerjakan, pelan 3–5 detik.", "rings-inverted-row": "Animasi memakai tali suspensi, geraknya sama dengan gelang.", cycling: "Animasi memakai sepeda sederhana.", "bodyweight-calf-raise": "Animasi memakai pegangan. Latihan ini boleh dikerjakan tanpa pegangan bila seimbang.", "calf-raise-hold": "Animasi memakai pegangan. Latihan ini boleh dikerjakan tanpa pegangan bila seimbang.", "standing-calf-stretch": "Animasi memperlihatkan versi dengan tangan bertumpu di dinding.", "chin-tuck-hold": "Animasi memperlihatkan versi duduk. Gerak lehernya sama." };
const BEKU = new Map<string, Klip>();
const bekukan = (k: Klip): Klip => { let b = BEKU.get(k.id); if (!b) BEKU.set(k.id, (b = { ...k, id: k.id + "~tahan", d: 4, beku: k.d ? k.puncak / k.d : 0, fase: [], puncak: 0, sisi: undefined, jalan: undefined, napas: (t) => [.004 * (1 - Math.cos((t / 4) * 2 * Math.PI)), .003 * (1 - Math.cos((t / 4) * 2 * Math.PI))] })); return b; };
/** Animasi untuk satu latihan pustaka: ID MoveKit yang sama, nama/alias yang persis sama (RepDB), atau pasangan yang sudah diperiksa. Tidak pernah ditebak dari kemiripan. */
export function klipPustaka(id: string, nama: string, alias: string[] = []): Klip | null {
	const P = paketGerak();
	if (id.startsWith("mk-")) return P.klip.get(P.mk[id.slice(3)] ?? id) ?? null; if (ALAT_SAMA[id]) return P.klip.get(ALAT_SAMA[id]) ?? null;
	for (const n of [nama, ...alias]) { const k = P.nama[norm(n)]; if (k) return P.klip.get(k) ?? null; }
	if (SAMA[id]) return P.klip.get(SAMA[id]) ?? null; const t = TAHAN[id] && P.klip.get(TAHAN[id]); return t ? bekukan(t) : null;
}
