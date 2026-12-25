/**
 * Gerak klinis tambahan 9.3.0 dan langkah aktivitas harian. Tubuh dari paket GitHub apa adanya; urutan geraknya disusun MedPro.
 * Status peninjauan medis: BELUM ditinjau klinisi.
 */
import { arahTangan, type AlatS, type Kontak, type ResepGerak, type Sudut, type Tahap } from "./susun";
import { DUDUK, E, kakiRata, kepal, KURSI, MEJA, PAHA, RD, telapakMeja } from "./pose";
import type { V3 } from "./paket";

const kk = (x: number, z: number): Kontak => kakiRata(x, z), J4 = ["Index", "Middle", "Ring", "Little"];
/** Jari kiri: sudut tekuk pangkal, tengah, dan ujung. */
const jari = (s: "left" | "right", a: number, b: number, c: number, ibu = 0): Sudut => { const o: Sudut = {}, m = s === "left" ? 1 : -1; for (const j of J4) { o[`${s}${j}1`] = [-a, 0, 0]; o[`${s}${j}2`] = [-b, 0, 0]; o[`${s}${j}3`] = [-c, 0, 0]; } o[`${s}ThumbBase`] = [-10 * ibu, -16 * ibu * m, -24 * ibu * m]; o[`${s}Thumb1`] = [-10 * ibu, -18 * ibu * m, -32 * ibu * m]; return o; };
/** Bangkit dari kursi: kaki ditarik ke belakang, badan condong, berdiri, lalu duduk terkendali. */
export function dudukBerdiri(): ResepGerak {
	const Z = .215, kaki = [kk(.13, Z), kk(-.13, Z)], ln = (a: number, b: number): Sudut => ({ bothUpperArm: [a, 0, 9], bothForearm: [b, 0, 0] }), S = (p: number, sp: number, a: number, b: number): Sudut => ({ pelvis: [p, 0, 0], spine: [sp, 0, 0], chest: [sp * .7, 0, 0], neck: [-p * .3, 0, 0], head: [-p * .22, 0, 0], ...ln(a, b) });
	return { id: "rx-sit-stand", judul: "Duduk–berdiri dari kursi", awal: { ...DUDUK, ...S(0, 0, -14, -52) }, akar: RD, alat: [KURSI], kontak: kaki, kam: [62, 8], otot: [["quadriceps", "glutes"], ["hamstrings", "spinalErectors", "soleus"]],
		tahap: [{ id: "condong", dt: .8, akar: [0, -.345, .06], s: S(36, 8, -46, -34), kontak: kaki }, { id: "angkat", dt: .7, akar: [0, -.235, .175], s: S(41, 8, -58, -22), kontak: kaki }, { id: "berdiri", dt: .9, akar: [0, -.006, .245], s: S(0, 0, -6, -10), kontak: kaki }, { id: "tahan", dt: .6, akar: [0, -.006, .245], s: S(0, 0, -6, -10), kontak: kaki }, { id: "turun", dt: 1.2, akar: [0, -.225, .150], s: S(40, 8, -56, -22), kontak: kaki }, { id: "duduk", dt: .7, akar: [0, -.343, .04], s: S(22, 5, -34, -40), kontak: kaki }, { id: "tegak", dt: .6, kontak: kaki }] };
}
function fleksorIso(): ResepGerak {
	const ki = (n: number): Kontak => ({ e: "leftPalm", ke: [.13, .775, .435], putar: arahTangan("left", [0, n, 1], [0, 1, -n]), kutub: [1, -.6, -.6] }), ka = (y: number): Kontak => ({ e: "rightPalm", ke: [.10, y, .455], putar: arahTangan("right", [.95, 0, .3], [0, -1, 0]), kutub: [-1, -.1, -.5] });
	return { id: "rx-wrist-flex-iso", judul: "Isometrik fleksor pergelangan", awal: { ...DUDUK, neck: [12, 0, 0], ...jari("left", 12, 18, 10, .3) }, akar: RD, alat: [KURSI, MEJA(.68)], kontak: [ki(0), ka(.805)], kam: [30, 28], kotak: [-.16, .66, .20, .34, 1.02, .66], otot: [["forearms"], []], sisi: [["forearms"], [[0, 0, 1.01]]],
		tahap: [{ id: "tekan", dt: 1, kontak: [ki(.07), ka(.807)] }, { id: "tahan", dt: 3, kontak: [ki(.07), ka(.807)] }, { id: "lepas", dt: 1 }] };
}
function ibuJariIso(): ResepGerak {
	const ki: Kontak = { e: "leftPalm", ke: [.05, .795, .425], putar: arahTangan("left", [-.05, 0, 1], [-1, 0, 0]), kutub: [1, -.5, -.7] }, ka = (y: number): Kontak => ({ e: "rightPalm", ke: [-.045, y, .455], putar: arahTangan("right", [.95, -.22, .05], [-.15, -1, 0]), kutub: [-1, .25, -.4] }), ib = (a: number): Sudut => ({ leftThumbBase: [-10 - a, 8, 4], leftThumb1: [0, 0, 0], leftThumb2: [0, 0, 0] });
	return { id: "rx-thumb-iso", judul: "Isometrik ibu jari", awal: { ...DUDUK, neck: [13, 0, 0], ...jari("left", 10, 12, 8), ...ib(0), ...jari("right", 6, 10, 6) }, akar: RD, alat: [KURSI, MEJA(.72)], kontak: [ki, ka(.893)], kam: [66, 20], kotak: [-.20, .70, .28, .20, .98, .62], otot: [["forearms"], []], sisi: [["forearms"], [[0, 0, 1.01]]],
		tahap: [{ id: "tekan", dt: .8, s: ib(9), kontak: [ki, ka(.895)] }, { id: "tahan", dt: 3, s: ib(9), kontak: [ki, ka(.895)] }, { id: "lepas", dt: .8 }] };
}
/** Lima posisi luncur tendon: lurus, kait, kepal, meja, kepal lurus. */
function luncurTendon(): ResepGerak {
	const l: Kontak = { e: "leftPalm", ke: [.20, 1.06, .36], putar: arahTangan("left", [0, 1, .04], [-.35, 0, 1]), kutub: [.6, -1, .5] }, P: [string, Sudut][] = [["lurus", jari("left", 0, 0, 0, .1)], ["kait", jari("left", 0, 88, 62, .1)], ["lurus", jari("left", 0, 0, 0, .1)], ["kepal", jari("left", 80, 92, 58, .9)], ["lurus", jari("left", 0, 0, 0, .1)], ["meja", jari("left", 82, 0, 0, .1)], ["kepal-lurus", jari("left", 82, 90, 4, .1)]];
	return { id: "rx-tendon-glide", judul: "Luncur tendon jari", awal: { ...DUDUK, neck: [4, 14, 0], ...P[0][1] }, akar: RD, alat: [KURSI, MEJA(.70)], kontak: [l, PAHA[1]], kam: [-14, 6], kotak: [.06, .92, .22, .36, 1.30, .50], otot: [["forearms"], []], sisi: [["forearms"], [[0, 0, 1.01]]], tahap: [...P.flatMap(([id, s], i): Tahap[] => (i ? [{ id, dt: 1, s }, { id: "tahan", dt: .8, s }] : [{ id: "tahan", dt: .6, s }])), { id: "lurus", dt: 1 }] };
}
/** Stabilisasi pandangan: sasaran diam, kepala menoleh kecil dan cepat. */
function tatap(): ResepGerak {
	const T: Tahap[] = []; for (let i = 0; i < 4; i++) T.push({ id: "toleh-kiri", dt: .5, s: { neck: [0, 9, 0], head: [0, 13, 0] } }, { id: "toleh-kanan", dt: .5, s: { neck: [0, -9, 0], head: [0, -13, 0] } }); T.push({ id: "tengah", dt: .5 });
	return { id: "rx-gaze", judul: "Stabilisasi pandangan", awal: { ...DUDUK }, akar: RD, alat: [KURSI, { k: "mp-papan", p: [0, 0, .98] }], kontak: PAHA, kam: [116, 9], otot: [["upperTrapezius"], ["spinalErectors"]], tahap: T };
}
function dorongKursi(): ResepGerak {
	const t = (s: "left" | "right"): Kontak => ({ e: s + "Palm", ke: [(s === "left" ? 1 : -1) * .285, .676, .075], putar: arahTangan(s, [0, -.12, 1], [0, -1, -.1]), kutub: [s === "left" ? 1 : -1, .2, -1] }), k = [kk(.13, .30), kk(-.13, .30), t("left"), t("right")], b: Sudut = { bothClavicle: [0, 0, 8], pelvis: [6, 0, 0] }, a: Sudut = { bothClavicle: [0, 0, -5], pelvis: [9, 0, 0], neck: [-5, 0, 0] };
	return { id: "rx-kursi-dorong", judul: "Angkat badan dari kursi (push-up duduk)", awal: { ...DUDUK, ...b }, akar: RD, alat: [{ k: "mp-kursi-lengan", p: [0, 0, .041] }], kontak: k, kam: [48, 11], otot: [["triceps", "lats"], ["pectorals", "trapezius", "anteriorDeltoids"]], tahap: [{ id: "dorong", dt: 1.1, akar: [0, -.245, .03], s: a, kontak: k }, { id: "tahan", dt: 1.6, akar: [0, -.245, .03], s: a, kontak: k }, { id: "turun", dt: 1.8, kontak: k }] };
}
function tengkurap(): ResepGerak {
	const s: Sudut = { pelvis: [90, 0, 0], neck: [-6, 34, 0], head: [-4, 34, 0], bothThigh: [2, 0, 3], bothShin: [0, 0, 0], bothFoot: [62, 0, 0], bothUpperArm: [3, 0, 7], bothForearm: [-3, 0, 0], bothHand: [0, 60, 0] };
	return { id: "rx-tengkurap", judul: "Berbaring tengkurap", awal: s, akar: [0, -.755, 0], alat: [], kam: [62, 16], otot: [[], ["hipFlexors"]], napas: [[0, 0], [.004, .010], [0, 0], [0, 0]], tahap: [{ id: "tarik-napas", dt: 2 }, { id: "embuskan", dt: 3 }, { id: "tahan", dt: .6 }] };
}
function jalanDuduk(): ResepGerak {
	const n = (s: "left" | "right"): Sudut => ({ [s + "Thigh"]: [-101, s === "left" ? 4.84 : -4.84, s === "left" ? 4.9 : -4.9], [s + "Shin"]: [96, 0, 0], [s + "Foot"]: [-4, 0, 0], pelvis: [-2, 0, 0] });
	return { id: "rx-march-duduk", judul: "Jalan di tempat sambil duduk", awal: { ...DUDUK }, akar: RD, alat: [KURSI], kam: [50, 10], otot: [["hipFlexors"], ["quadriceps", "abdominals"]], tahap: [{ id: "angkat-kiri", dt: .7, s: n("left") }, { id: "turunkan", dt: .7 }, { id: "angkat-kanan", dt: .7, s: n("right") }, { id: "turunkan", dt: .7 }] };
}
function lutLurus(): ResepGerak {
	const s: Sudut = { leftThigh: [-83, 4.84, 4.9], leftShin: [6, 0, 0], leftFoot: [-14, -6, -5] }; return { id: "rx-lutut-duduk", judul: "Luruskan lutut sambil duduk", awal: { ...DUDUK }, akar: RD, alat: [KURSI], kontak: PAHA.map((k) => ({ ...k, ke: [k.ke[0], k.ke[1] + .006, .30] as V3 })), kam: [64, 9], otot: [["quadriceps"], ["hipFlexors"]], sisi: [["quadriceps", "hipFlexors"], [[0, 0, 1.01]]], tahap: [{ id: "luruskan", dt: 1.1, s }, { id: "tahan", dt: 1.6, s }, { id: "turun", dt: 1.7 }] };
}
/** Tempat tidur: badan memanjang sepanjang sumbu z, kepala di −z, tepi tidur di sisi kiri badan (+x). */
export const KASUR: AlatS = { id: "kasur", k: "mp-kasur", p: [-.14, 0, -.02] }, TK = .47;
const LURUS: Sudut = { pelvis: [-90, 0, 0], neck: [8, 0, 0], bothThigh: [-4, 0, 3], bothShin: [4, 0, 0], bothFoot: [10, 0, 0], bothUpperArm: [-2, 0, 10], bothForearm: [-8, 0, 0] };
export const BARING: Record<string, { s: Sudut; akar: V3; kontak?: Kontak[] }> = {
	lurus: { s: LURUS, akar: [0, -.745 + TK, 0] }, tekuk: { s: { ...LURUS, bothThigh: [-46, 0, 2], bothShin: [92, 0, 0], bothFoot: [34, 0, 0] }, akar: [0, -.742 + TK, 0] },
	miring: { s: { pelvis: [-90, 0, -88], neck: [4, 0, 8], bothThigh: [-58, 0, 0], bothShin: [80, 0, 0], bothFoot: [4, 0, 0], leftUpperArm: [-84, 0, -4], leftForearm: [-96, 0, 0], rightUpperArm: [-52, 0, -10], rightForearm: [-58, 0, 0] }, akar: [.04, -.712 + TK, 0] },
	dorong: { s: { pelvis: [-87.6, 48, -86.9], spine: [0, 0, 9], chest: [0, 0, 9], neck: [0, 0, 10], bothThigh: [-74, 0, 0], bothShin: [84, 0, 0], bothFoot: [0, 0, 0] }, akar: [.09, -.700 + TK, 0], kontak: [{ e: "leftPalm", ke: [.14, TK + .022, -.50], putar: arahTangan("left", [1, 0, -.2], [0, -1, 0]), kutub: [-.4, .2, -1] }, { e: "rightPalm", ke: [.27, TK + .022, -.30], putar: arahTangan("right", [1, 0, -.35], [0, -1, 0]), kutub: [.3, 1, .4] }] },
	duduk: { s: { ...DUDUK, pelvis: [0, 90, 0], bothUpperArm: [10, 0, 14], bothForearm: [-14, 0, 0] }, akar: [.105, -.311, 0], kontak: [{ e: "leftPalm", ke: [.16, TK + .022, -.30], putar: arahTangan("left", [1, 0, -.25], [0, -1, 0]), kutub: [-.6, .2, -1] }, { e: "rightPalm", ke: [.16, TK + .022, .30], putar: arahTangan("right", [1, 0, .25], [0, -1, 0]), kutub: [-.6, .2, 1] }] },
};
function miringDuduk(): ResepGerak {
	const B = BARING, t = (id: string, dt: number, n: string): Tahap => ({ id, dt, s: B[n].s, akar: B[n].akar, kontak: B[n].kontak ?? [] });
	return { sekali: true, id: "rx-miring-duduk", judul: "Miring lalu duduk di tepi tempat tidur", awal: B.lurus.s, akar: B.lurus.akar, alat: [KASUR], kam: [44, 20], otot: [["obliques"], ["triceps", "abdominals"]], tahap: [t("tekuk-lutut", 1.1, "tekuk"), t("jeda", .4, "tekuk"), t("miring", 1.3, "miring"), t("jeda", .5, "miring"), t("dorong", 1.4, "dorong"), t("duduk", 1.3, "duduk"), t("tahan", 1.6, "duduk")] };
}
export const RESEP_2: Record<string, () => ResepGerak> = { "sit-stand": dudukBerdiri, "wrist-flex-iso": fleksorIso, "thumb-iso": ibuJariIso, "tendon-glide": luncurTendon, gaze: tatap, "kursi-dorong": dorongKursi, tengkurap, "march-duduk": jalanDuduk, "lutut-duduk": lutLurus, "miring-duduk": miringDuduk };
void telapakMeja; void kepal; void E;
