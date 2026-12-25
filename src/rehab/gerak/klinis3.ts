/**
 * Gerak klinis bagian ketiga: latihan rehab yang gambarnya sudah ada (RepDB) tetapi animasinya tidak ditemukan di repositori GitHub mana pun.
 * Tubuh dari paket GitHub apa adanya; hanya urutan geraknya yang disusun MedPro. Status peninjauan medis: BELUM ditinjau klinisi.
 */
import { arahTangan, type AlatS, type Kontak, type ResepGerak, type Sudut, type Tahap } from "./susun";
import { DUDUK, E, kakiRata, kepal, KURSI, PAHA, PEGANG, RD, REL, RK, TEKUK, TELENTANG } from "./pose";
import type { V3 } from "./paket";

const T = (s: "left" | "right", ke: V3, jari: V3, tapak: V3, kutub: V3): Kontak => ({ e: s + "Palm", ke, putar: arahTangan(s, jari, tapak), kutub }), KIRI = (g: string[]): ResepGerak["sisi"] => [g, [[0, 0, 1.01]]];
/** Jinjit dua kaki; tinggi & lama tahan berbeda untuk versi isometrik. */
const jinjit = (a: number): Kontak[] => [{ e: "leftBall", ke: [.10, .006, .10], putar: E(a, 5) }, { e: "rightBall", ke: [-.10, .006, .10], putar: E(a, -5) }, ...PEGANG];
const J = (id: string, dt: number, a: number, y: number, z: number): Tahap => ({ id, dt, akar: [0, y, z], s: { bothToe: [-a, 0, 0] }, kontak: jinjit(a) });
const angkatTumit = (id: string, judul: string, tahap: Tahap[]): ResepGerak => ({ id, judul, awal: {}, akar: [0, -.004, 0], kontak: jinjit(0), alat: [REL], kam: [64, 9], otot: [["gastrocnemius", "soleus"], ["footStabilizers"]], tahap });
/** Badan condong lurus dari pergelangan kaki; kaki di depan dinding. */
function dorongDinding(): ResepGerak {
	const Z = -.40, k = [kakiRata(.09, Z), kakiRata(-.09, Z)], P = [T("left", [.22, 1.31, .392], [.1, 1, 0], [0, 0, 1], [.9, -1, -.3]), T("right", [-.22, 1.31, .392], [-.1, 1, 0], [0, 0, 1], [-.9, -1, -.3])], r = (t: number): V3 => { const a = (t * Math.PI) / 180; return [0, .79 * (Math.cos(a) - 1) - .004, Z + .037 + .79 * Math.sin(a)]; }, s = (t: number): Sudut => ({ pelvis: [t, 0, 0], neck: [-t * .25, 0, 0] });
	return { id: "rx-wall-pushup", judul: "Push-up dinding", awal: s(9), akar: r(9), alat: [{ k: "wall", p: [0, 0, .425] }], kontak: [...k, ...P], kam: [112, 8], otot: [["pectorals", "triceps"], ["anteriorDeltoids", "abdominals"]], tahap: [{ id: "turun", dt: 1.4, akar: r(22), s: s(22), kontak: [...k, ...P] }, { id: "tahan", dt: .5, akar: r(22), s: s(22), kontak: [...k, ...P] }, { id: "dorong", dt: 1.2 }] };
}
function kusenPintu(): ResepGerak {
	const k = [kakiRata(.09, .26), kakiRata(-.09, -.24)], P = (z: number) => [T("left", [.50, 1.60, z], [0, 1, 0], [0, 0, 1], [1, -1, -.1]), T("right", [-.50, 1.60, z], [0, 1, 0], [0, 0, 1], [-1, -1, -.1])], a: V3 = [0, -.045, -.02], b: V3 = [0, -.075, .13];
	return { id: "rx-doorway", judul: "Peregangan dada di kusen pintu", awal: {}, akar: a, alat: [{ k: "mp-tiang", p: [.52, 0, .155] }, { k: "mp-tiang", p: [-.52, 0, .155] }], kontak: [...k, ...P(.105)], kam: [42, 9], otot: [["pectorals"], ["anteriorDeltoids", "biceps"]], tahap: [{ id: "condong", dt: 1.6, akar: b, s: { chest: [-4, 0, 0] }, kontak: [...k, ...P(.105)] }, { id: "tahan", dt: 4, akar: b, s: { chest: [-4, 0, 0] }, kontak: [...k, ...P(.105)] }, { id: "kembali", dt: 1.4 }] };
}
function lenganAtas(): ResepGerak {
	const P = (x: number, y: number, z: number) => [T("left", [x, y, z], [0, 1, .05], [0, 0, 1], [1, -1, -.2]), T("right", [-x, y, z], [0, 1, .05], [0, 0, 1], [-1, -1, -.2])];
	return { id: "rx-arm-raise", judul: "Angkat lengan ke atas", awal: { ...DUDUK }, akar: RD, alat: [KURSI], kontak: P(.27, 1.12, .09), kam: [34, 9], otot: [["anteriorDeltoids", "lateralDeltoids"], ["triceps", "trapezius"]], tahap: [{ id: "dorong", dt: 1.2, s: { bothClavicle: [0, 0, 9] }, kontak: P(.20, 1.60, .03) }, { id: "tahan", dt: .6, s: { bothClavicle: [0, 0, 9] }, kontak: P(.20, 1.60, .03) }, { id: "turun", dt: 1.7 }] };
}
function bahuSilang(): ResepGerak {
	const P = (z: number, x: number) => [T("left", [x - .30, 1.36, z + .03], [-1, 0, 0], [0, 0, -1], [.6, -.2, 1]), T("right", [x, 1.325, z + .055], [.7, .9, 0], [0, 0, -1], [-.8, -1, .3])];
	return { id: "rx-cross-body", judul: "Peregangan bahu menyilang", awal: { bothUpperArm: [-4, 0, 6], bothForearm: [-10, 0, 0] }, alat: [], kam: [24, 7], otot: [["posteriorDeltoids"], ["trapezius", "rhomboids"]], sisi: KIRI(["posteriorDeltoids"]), tahap: [{ id: "silang", dt: 1.4, s: { leftClavicle: [0, -4, 0] }, kontak: P(.235, -.02) }, { id: "tarik", dt: .9, s: { leftClavicle: [0, -12, 0] }, kontak: P(.165, -.055) }, { id: "tahan", dt: 4, s: { leftClavicle: [0, -12, 0] }, kontak: P(.165, -.055) }, { id: "lepas", dt: 1.6 }] };
}
/** Isometrik leher: depan, kedua sisi, lalu belakang; kepala tetap diam. */
function leherIso(): ResepGerak {
	const D: Kontak = T("right", [-.005, 1.325, .128], [1, .12, .05], [0, 0, -1], [-1, -.7, .4]), KI: Kontak = T("left", [.108, 1.30, .012], [-.12, 1, .1], [-1, 0, 0], [1, -.6, .1]), KA: Kontak = T("right", [-.108, 1.30, .012], [.12, 1, .1], [1, 0, 0], [-1, -.6, .1]), B: Kontak[] = [T("left", [.035, 1.295, -.120], [-1, .25, 0], [0, 0, 1], [1, .2, -.1]), T("right", [-.035, 1.275, -.128], [1, .25, 0], [0, 0, 1], [-1, .2, -.1])], pl = PAHA[0], pr = PAHA[1], buka = [T("left", [.46, 1.27, .16], [.2, 1, 0], [-.3, 0, -1], [1, -.8, -.2]), T("right", [-.46, 1.27, .16], [-.2, 1, 0], [.3, 0, -1], [-1, -.8, -.2])];
	const F = (id: string, k: Kontak[]): Tahap[] => [{ id, dt: 1.1, kontak: k }, { id: "tahan", dt: 2.2, kontak: k }];
	return { id: "rx-neck-iso", judul: "Isometrik leher 4 arah", awal: { ...DUDUK }, akar: RD, alat: [KURSI], kontak: PAHA, kam: [32, 7], kotak: [-.42, .78, -.26, .42, 1.50, .34], otot: [["upperTrapezius"], ["spinalErectors"]], tahap: [...F("dorong-depan", [pl, D]), ...F("dorong-kiri", [KI, pr]), ...F("dorong-kanan", [pl, KA]), { id: "lepas", dt: 1, kontak: buka }, ...F("dorong-belakang", B), { id: "lepas", dt: .9, kontak: buka }, { id: "lepas", dt: 1.2 }] };
}
function pelukLutut(): ResepGerak {
	const s: Sudut = { leftThigh: [-122, 0, 4], leftShin: [122, 0, 0], leftFoot: [12, 0, 0], pelvis: [-92, 0, 0] }, g = [T("left", [.120, .572, -.185], [-1, .05, .1], [0, -1, .15], [1, -.1, -.3]), T("right", [.025, .580, -.150], [1, .05, .1], [0, -1, .15], [-1, -.1, -.3])];
	return { id: "rx-knee-chest", judul: "Lutut ke dada", awal: { ...TEKUK }, akar: RK, alat: [], kam: [64, 12], otot: [["glutes", "spinalErectors"], ["hamstrings"]], sisi: KIRI(["glutes", "hamstrings"]), tahap: [{ id: "tarik", dt: 1.6, s, kontak: g }, { id: "tahan", dt: 4, s, kontak: g }, { id: "turun", dt: 1.5 }] };
}
function sfinks(): ResepGerak {
	const p: Sudut = { pelvis: [90, 0, 0], neck: [-8, 0, 0], head: [-4, 0, 0], bothThigh: [2, 0, 3], bothFoot: [62, 0, 0], bothUpperArm: [3, 0, 7], bothForearm: [-3, 0, 0], bothHand: [0, 60, 0] }, k = [T("left", [.20, .018, .70], [0, 0, 1], [0, -1, 0], [.35, -1, -.6]), T("right", [-.20, .018, .70], [0, 0, 1], [0, -1, 0], [-.35, -1, -.6])], s: Sudut = { pelvis: [86, 0, 0], spine: [-20, 0, 0], chest: [-20, 0, 0], neck: [-12, 0, 0], head: [-6, 0, 0] };
	return { id: "rx-prone-ext", judul: "Ekstensi tengkurap (sphinx)", awal: { ...p }, akar: [0, -.752, 0], alat: [], kam: [66, 11], otot: [["spinalErectors"], ["abdominals"]], napas: [[0, 0], [.004, .008], [0, 0], [.004, .008], [0, 0]], tahap: [{ id: "angkat", dt: 2.4, akar: [0, -.752, 0], s, kontak: k }, { id: "tahan", dt: 2.4, s, akar: [0, -.752, 0], kontak: k }, { id: "tahan", dt: 2.4, s, akar: [0, -.752, 0], kontak: k }, { id: "turun", dt: 2.6 }] };
}
function posisiAnak(): ResepGerak {
	const a: Sudut = { bothUpperArm: [-6, 0, 5], bothForearm: [-46, 0, 0], bothHand: [0, 40, 0], pelvis: [2, 0, 0], bothThigh: [-73, 3, 5], bothShin: [161, 0, 0], bothFoot: [62, 0, 0] }, b: Sudut = { pelvis: [82, 0, 0], spine: [9, 0, 0], chest: [10, 0, 0], neck: [14, 0, 0], head: [16, 0, 0], bothThigh: [-143, 3, 14], bothShin: [156, 0, 0], bothFoot: [62, 0, 0], bothClavicle: [0, 0, 12] }, k = [T("left", [.18, .02, 1.02], [0, 0, 1], [0, -1, 0], [1, .5, 0]), T("right", [-.18, .02, 1.02], [0, 0, 1], [0, -1, 0], [-1, .5, 0])], r: V3 = [0, -.655, -.02];
	return { id: "rx-child-pose", judul: "Child's pose", awal: a, akar: [0, -.686, .02], alat: [{ k: "mp-sajadah", p: [0, 0, .42] }], kam: [70, 11], otot: [["spinalErectors", "lats"], ["glutes"]], napas: [[0, 0], [0, 0], [.004, .012], [0, 0], [0, 0]], tahap: [{ id: "bungkuk", dt: 2, akar: r, s: b, kontak: k }, { id: "tahan", dt: 2.4, akar: r, s: b, kontak: k }, { id: "tahan", dt: 2.4, akar: r, s: b, kontak: k }, { id: "bangun", dt: 2.2 }, { id: "jeda", dt: .5 }] };
}
function putarBaring(): ResepGerak {
	const L: Sudut = { bothUpperArm: [9, 0, 78], bothForearm: [-2, 0, 0] }, s = (a: number): Sudut => ({ ...TEKUK, ...L, pelvis: [-88, 0, -a], spine: [0, -a * .46, 0], chest: [0, -a * .50, 0], leftThigh: [-46, 0, a > 0 ? -4 : 0], rightThigh: [-46, 0, a < 0 ? 4 : 0] });
	return { id: "rx-trunk-rot", judul: "Rotasi batang tubuh berbaring", awal: s(0), akar: RK, alat: [], kam: [34, 24], otot: [["obliques"], ["spinalErectors", "glutes"]], tahap: [{ id: "ke-kiri", dt: 1.6, s: s(42), akar: [.03, -.725, 0] }, { id: "tahan", dt: 1, s: s(42), akar: [.03, -.725, 0] }, { id: "tengah", dt: 1.5 }, { id: "ke-kanan", dt: 1.6, s: s(-42), akar: [-.03, -.725, 0] }, { id: "tahan", dt: 1, s: s(-42), akar: [-.03, -.725, 0] }, { id: "tengah", dt: 1.5 }] };
}
/** Tungkai lurus bersandar di kusen, tungkai lain rata di lantai melewati pintu. */
function hamstringDinding(): ResepGerak {
	const s = (a: number): Sudut => ({ ...TELENTANG, leftThigh: [-a, 0, 3], leftShin: [5, 0, 0], leftFoot: [-4, 0, 0], rightThigh: [-3, 0, 3], rightShin: [4, 0, 0] });
	return { id: "rx-hamstring", judul: "Peregangan hamstring di dinding", awal: s(58), akar: [0, -.745, -.17], alat: [{ k: "mp-tiang", p: [.115, 0, .36] }], kam: [64, 11], otot: [["hamstrings"], ["gastrocnemius"]], sisi: KIRI(["hamstrings", "gastrocnemius"]), tahap: [{ id: "geser", dt: 2, akar: [0, -.745, .085], s: s(77) }, { id: "tahan", dt: 4, akar: [0, -.745, .085], s: s(77) }, { id: "kembali", dt: 1.8 }] };
}
const PITA = (x: number, y: number, z: number, ikut: string, id: string): AlatS => ({ id, k: "strap-cuff", ikut, p: [x, y, z] });
function luruskanLutut(): ResepGerak {
	const k = (d: number): Kontak[] => [{ ...kakiRata(.10, .02), kutub: [0, .1, 1] }, kakiRata(-.10, .02), { ...PEGANG[1], ke: [-.24, 1.045, .30 + d * 0], kutub: [-.7, -1, -.5] }];
	return { id: "rx-tke", judul: "Terminal knee extension dengan pita", awal: { leftThigh: [-24, 0, 0], leftShin: [44, 0, 0], leftUpperArm: [-4, 0, 10], leftForearm: [-10, 0, 0] }, akar: [0, -.046, .03], alat: [{ id: "tiang", k: "mp-tiang", p: [.10, 0, .92] }, { k: "support-rail", p: [-.40, 1.0, .30], q: [0, 90, 0] }, PITA(0, -.02, -.045, "leftShin", "pita")], sambung: [["band", "pita", [.05, 0, .02], "tiang", [.02, .44, 0]], ["band", "pita", [-.05, 0, .02], "tiang", [-.02, .44, 0]]], kontak: k(0), kam: [66, 9], otot: [["quadriceps"], ["glutes"]], sisi: KIRI(["quadriceps"]), tahap: [{ id: "luruskan", dt: .9, akar: [0, -.006, -.005], s: { leftThigh: [0, 0, 0], leftShin: [0, 0, 0] }, kontak: k(0) }, { id: "tahan", dt: 2, akar: [0, -.006, -.005], s: { leftThigh: [0, 0, 0], leftShin: [0, 0, 0] }, kontak: k(0) }, { id: "kembali", dt: 1.4 }] };
}
function abduksiMiring(): ResepGerak {
	const s = (a: number): Sudut => ({ pelvis: [-90, 0, 88], neck: [0, 0, 10], head: [0, 0, 8], leftThigh: [6, 0, a], leftShin: [2, 0, 0], leftFoot: [-6, 0, 0], rightThigh: [-42, 0, 0], rightShin: [74, 0, 0], rightFoot: [6, 0, 0], rightUpperArm: [-150, 0, -14], rightForearm: [-70, 0, 0] }), k = [T("left", [-.32, .018, -.36], [-.2, 0, -1], [0, -1, 0], [-.3, 1, .2])];
	return { id: "rx-side-abd", judul: "Abduksi panggul berbaring miring", awal: s(0), akar: [-.02, -.676, 0], alat: [], kontak: k, kam: [-58, 13], otot: [["hipAbductors"], ["glutes", "obliques"]], sisi: KIRI(["hipAbductors", "glutes"]), tahap: [{ id: "angkat", dt: 1.2, s: s(32), kontak: k }, { id: "tahan", dt: .8, s: s(32), kontak: k }, { id: "turun", dt: 1.7, kontak: k }] };
}
function jalanSamping(): ResepGerak {
	const Y = -.085, S: Sudut = { pelvis: [22, 0, 0], spine: [4, 0, 0], neck: [-12, 0, 0], bothUpperArm: [-32, 0, 8], bothForearm: [-88, 0, 0], ...kepal("left", .55), ...kepal("right", .55) }, ki = (x: number, y = .004): Kontak => ({ e: "leftHeel", ke: [x, y, .02], putar: E(0, 7), kutub: [.25, .1, 1] }), ka = (x: number, y = .004): Kontak => ({ e: "rightHeel", ke: [-x, y, .02], putar: E(0, -7), kutub: [-.25, .1, 1] });
	const t = (id: string, dt: number, x: number, a: Kontak, b: Kontak): Tahap => ({ id, dt, akar: [x, Y, -.045], s: S, kontak: [a, b] });
	return { id: "rx-lat-walk", judul: "Jalan samping dengan pita", awal: S, akar: [0, Y, -.045], alat: [PITA(0, .02, .01, "leftShin", "kiri"), PITA(0, .02, .01, "rightShin", "kanan")], sambung: [["band", "kiri", [0, 0, .045], "kanan", [0, 0, .045]], ["band", "kiri", [0, 0, -.045], "kanan", [0, 0, -.045]]], kontak: [ki(.15), ka(.15)], kam: [16, 9], otot: [["hipAbductors", "glutes"], ["quadriceps"]],
		tahap: [t("langkah-kiri", .45, .06, ki(.29, .05), ka(.15)), t("tapak", .4, .13, ki(.42), ka(.15)), t("susul", .45, .20, ki(.42), ka(.0, .05)), t("tapak", .4, .27, ki(.42), ka(-.12)), t("langkah-kanan", .45, .21, ki(.42), ka(.0, .05)), t("tapak", .4, .14, ki(.42), ka(.15)), t("susul", .45, .07, ki(.29, .05), ka(.15)), t("tapak", .4, 0, ki(.15), ka(.15))] };
}
function pahaDepan(): ResepGerak {
	const a: Kontak[] = [kakiRata(-.09, .02), { ...PEGANG[1], ke: [-.12, 1.045, .45] }], s: Sudut = { leftThigh: [3, 0, 0], leftShin: [150, 0, 0], leftFoot: [42, 0, 0], leftClavicle: [0, 0, -11], spine: [0, 0, -3], chest: [0, 0, -4], neck: [0, 0, 5] }, g = (x: number, y: number, z: number): Kontak => ({ e: "leftGrip", ke: [x, y, z], putar: arahTangan("left", [-.4, -1, 0], [0, .1, 1]), kutub: [1, .1, -1] });
	return { id: "rx-quad-stretch", judul: "Peregangan paha depan", awal: { leftThigh: [4, 0, 0], leftShin: [70, 0, 0], leftFoot: [30, 0, 0], leftUpperArm: [14, 0, 8], leftForearm: [-20, 0, 0] }, akar: [-.025, -.006, 0], alat: [REL], kontak: a, kam: [70, 8], otot: [["quadriceps"], ["hipFlexors"]], sisi: KIRI(["quadriceps", "hipFlexors"]), tahap: [{ id: "tarik", dt: 1.6, s, kontak: [...a, g(.085, .80, -.27)] }, { id: "tahan", dt: 4, s, kontak: [...a, g(.085, .80, -.27)] }, { id: "lepas", dt: 1.4 }] };
}
function betisDinding(): ResepGerak {
	const k: Kontak[] = [{ e: "leftHeel", ke: [.09, .004, -.56], putar: E(0, 3), kutub: [0, .1, 1] }, { e: "rightHeel", ke: [-.09, .004, -.10], putar: E(0, -4), kutub: [0, .1, 1] }, T("left", [.19, 1.33, .392], [.05, 1, 0], [0, 0, 1], [.8, -1, -.3]), T("right", [-.19, 1.33, .392], [-.05, 1, 0], [0, 0, 1], [-.8, -1, -.3])], a: V3 = [0, -.045, -.26], b: V3 = [0, -.075, -.145];
	return { id: "rx-calf-stretch", judul: "Peregangan betis di dinding", awal: { pelvis: [10, 0, 0], neck: [-4, 0, 0] }, akar: a, alat: [{ k: "wall", p: [0, 0, .425] }], kontak: k, kam: [108, 8], otot: [["gastrocnemius", "soleus"], ["hamstrings"]], sisi: KIRI(["gastrocnemius", "soleus"]), tahap: [{ id: "condong", dt: 1.6, akar: b, s: { pelvis: [15, 0, 0], neck: [-6, 0, 0] }, kontak: k }, { id: "tahan", dt: 4, akar: b, s: { pelvis: [15, 0, 0], neck: [-6, 0, 0] }, kontak: k }, { id: "kembali", dt: 1.4 }] };
}
const seimbang = (c: number): Sudut => ({ bothUpperArm: [-4, 0, 26], bothForearm: [-10, 0, 0], spine: [0, 0, c], neck: [0, 0, -c * .6] }), belakang = (z: number): Kontak => ({ e: "leftHeel", ke: [.012, .004, z], putar: E(0, 1), kutub: [.1, .1, 1] }), depan = (z: number): Kontak => ({ e: "rightHeel", ke: [-.012, .004, z], putar: E(0, -1), kutub: [-.1, .1, 1] });
function tandem(): ResepGerak {
	const k = [belakang(-.15), depan(.10)], P = (x: number, c: number): Partial<Tahap> => ({ akar: [x, -.018, .015], s: seimbang(c), kontak: k });
	return { id: "rx-tandem", judul: "Berdiri tandem", awal: seimbang(0), akar: [0, -.018, .015], alat: [{ k: "training-chair", p: [.62, 0, 0], q: [0, -90, 0] }], kontak: k, kam: [36, 10], otot: [["gastrocnemius", "footStabilizers"], ["hipAbductors", "quadriceps"]], tahap: [{ id: "tahan", dt: 1.6, ...P(.012, 1.6) }, { id: "tahan", dt: 2, ...P(-.012, -1.6) }, { id: "tahan", dt: 1.8, ...P(.006, .8) }, { id: "tahan", dt: 1.4 }] as Tahap[] };
}
/** Diperagakan di tempat: kaki penumpu bergeser ke belakang seperti di atas lantai yang berjalan. */
function jalanTandem(): ResepGerak {
	const A = .10, B = -.15, ki = (z: number, y = .004, x = .012, p = 0): Kontak => ({ e: "leftHeel", ke: [x, y, z], putar: E(p, 1), kutub: [.1, .1, 1] }), ka = (z: number, y = .004, x = .012, p = 0): Kontak => ({ e: "rightHeel", ke: [-x, y, z], putar: E(p, -1), kutub: [-.1, .1, 1] }), r = (x: number): V3 => [x, -.018, .015];
	return { id: "rx-tandem-walk", judul: "Jalan tumit ke jari", awal: seimbang(0), akar: r(0), alat: [], kontak: [ki(B), ka(A)], kam: [38, 10], otot: [["gastrocnemius", "footStabilizers"], ["hipAbductors", "quadriceps"]],
		tahap: [{ id: "langkah-kiri", dt: .75, akar: r(-.018), s: seimbang(-2), kontak: [ki(-.02, .085, .10, 6), ka((A + B) / 2)] }, { id: "tapak-kiri", dt: .75, akar: r(0), s: seimbang(0), kontak: [ki(A), ka(B)] }, { id: "tahan", dt: .45, kontak: [ki(A), ka(B)], akar: r(0), s: seimbang(0) }, { id: "langkah-kanan", dt: .75, akar: r(.018), s: seimbang(2), kontak: [ki((A + B) / 2), ka(-.02, .085, .10, 6)] }, { id: "tapak-kanan", dt: .75, akar: r(0), s: seimbang(0), kontak: [ki(B), ka(A)] }, { id: "tahan", dt: .45, kontak: [ki(B), ka(A)], akar: r(0), s: seimbang(0) }] };
}
function alasGoyah(): ResepGerak {
	const Y = .05, k = (c: number): Kontak => ({ e: "leftHeel", ke: [.03, Y + .006, -.03], putar: E(0, 5, c), kutub: [.1, .1, 1] }), s = (c: number): Sudut => ({ rightThigh: [-34, 0, 2], rightShin: [66, 0, 0], rightFoot: [10, 0, 0], bothUpperArm: [-6, 0, 34 + c], bothForearm: [-12, 0, 0], spine: [0, 0, c * .7], neck: [0, 0, -c * .5] }), P = (x: number, c: number): Partial<Tahap> => ({ akar: [x, Y - .016, 0], s: s(c), kontak: [k(-c * .9)] });
	return { id: "rx-wobble", judul: "Berdiri satu kaki di alas tidak stabil", awal: s(0), akar: [.055, Y - .016, 0], alat: [{ k: "balance-block", p: [.04, 0, .035] }, { k: "training-chair", p: [.72, 0, 0], q: [0, -90, 0] }], kontak: [k(0)], kam: [30, 9], otot: [["footStabilizers", "gastrocnemius"], ["hipAbductors", "quadriceps"]], sisi: KIRI(["footStabilizers", "gastrocnemius", "hipAbductors", "quadriceps"]), tahap: [{ id: "tahan", dt: 1, ...P(.066, 3) }, { id: "tahan", dt: 1.2, ...P(.044, -3) }, { id: "tahan", dt: 1.1, ...P(.062, 2) }, { id: "tahan", dt: 1.1, ...P(.050, -1.6) }, { id: "tahan", dt: 1 }] as Tahap[] };
}
export const RESEP_3: Record<string, () => ResepGerak> = {
	"calf-raise": () => angkatTumit("rx-calf-raise", "Jinjit (calf raise)", [J("naik", 1.2, 30, .052, .03), J("tahan", 1.4, 30, .052, .03), J("turun", 2.4, 0, -.004, 0), J("jeda", .4, 0, -.004, 0)]), "calf-hold": () => angkatTumit("rx-calf-hold", "Jinjit isometrik", [J("naik", 1, 17, .031, .017), J("tahan", 5, 17, .031, .017), J("turun", 1.4, 0, -.004, 0)]),
	"wall-pushup": dorongDinding, doorway: kusenPintu, "arm-raise": lenganAtas, "cross-body": bahuSilang, "neck-iso": leherIso, "knee-chest": pelukLutut, "prone-ext": sfinks, "child-pose": posisiAnak, "trunk-rot": putarBaring, hamstring: hamstringDinding, tke: luruskanLutut, "side-abd": abduksiMiring, "lat-walk": jalanSamping, "quad-stretch": pahaDepan, "calf-stretch": betisDinding, tandem, "tandem-walk": jalanTandem, wobble: alasGoyah,
};
/** Latihan pustaka yang geraknya sama dengan resep di atas: id pustaka → id latihan rehab. */
export const SAMA_RX: Record<string, string> = { "cross-body-shoulder-stretch": "cross-body", "wall-push-ups": "wall-pushup", "sphinx-pose": "prone-ext", "childs-pose": "child-pose", "wall-hamstring-stretch": "hamstring", "banded-terminal-knee-extension": "tke", "side-lying-hip-abduction": "side-abd", "banded-lateral-walk": "lat-walk", "standing-quad-stretch": "quad-stretch", "bodyweight-calf-raise": "calf-raise", "calf-raise-hold": "calf-hold", "standing-calf-stretch": "calf-stretch", "tandem-stance": "tandem", "heel-to-toe-walk": "tandem-walk" };
