/**
 * Gerak klinis yang tidak tersedia di repositori GitHub mana pun yang ditemukan. Tubuhnya sama dengan paket (tidak diubah);
 * hanya urutan geraknya yang disusun MedPro mengikuti langkah latihan pada data.ts. Status peninjauan medis: BELUM ditinjau klinisi.
 */
import { klipPustaka, paketGerak, type Klip, type V3 } from "./paket";
import { arahTangan, susunKlip, type AlatS, type Kontak, type ResepGerak, type Sudut, type Tahap } from "./susun";
import { DUDUK, E, KANAN_TEKUK, kakiRata, kepal, KURSI, MEJA, PAHA, PEGANG, RD, REL, RK, RS, RT, SELONJOR, TEKUK, TELENTANG, telapakMeja } from "./pose";
import { RESEP_3, SAMA_RX } from "./klinis3";
import { RESEP_2 } from "./klinis2";

function pendulum(): ResepGerak {
	const badan: Sudut = { pelvis: [44, 0, 0], spine: [8, 0, 0], chest: [6, 0, 0], neck: [-14, 0, 0], head: [-10, 0, 0], bothThigh: [-50, 0, 3], bothShin: [20, 0, 0], leftUpperArm: [-58, 0, 0] }, kaki: Kontak[] = [kakiRata(.11, -.24), kakiRata(-.11, .10)];
	const kont: Kontak[] = [...kaki, { e: "rightPalm", ke: [-.24, .735, .50], putar: telapakMeja("right"), kutub: [-1, .1, -.4] }], a = (x: number, z = 0): Sudut => ({ leftUpperArm: [-58 + x, 0, z] });
	return { id: "rx-pendulum", judul: "Pendulum (Codman)", awal: badan, akar: [0, -.055, -.16], kontak: kont, alat: [{ id: "meja", k: "mp-meja", p: [-.42, 0, .72] }], kam: [74, 8], otot: [["rotatorCuff"], ["lateralDeltoids", "anteriorDeltoids", "posteriorDeltoids"]],
		tahap: [["ayun-depan", -24, 0], ["ayun-belakang", 22, 0], ["ayun-depan", -24, 0], ["tengah", 0, 0], ["samping-luar", 0, 20], ["samping-dalam", 0, -17], ["samping-luar", 0, 20], ["lingkar", -14, 9], ["lingkar", -14, -9], ["lingkar", 12, -9], ["lingkar", 12, 9], ["tengah", 0, 0]].map(([id, x, z]) => ({ id: String(id), dt: .75, s: a(+x, +z) })) };
}
function geserMeja(): ResepGerak {
	const tk = (z: number): Kontak => ({ e: "leftPalm", ke: [.18, .752, z], putar: telapakMeja("left"), kutub: [1, -.5, -.6] });
	return { id: "rx-table-slide", judul: "Geser lengan di meja", awal: { ...DUDUK, ...{ neck: [0, 0, 0] } }, akar: RD, alat: [KURSI, MEJA(.74), { id: "handuk", k: "mp-handuk", p: [.18, .728, .47] }], kontak: [tk(.44), PAHA[1]], kam: [66, 14], otot: [["anteriorDeltoids"], ["rotatorCuff", "serratusAnterior"]],
		tahap: [{ id: "dorong", dt: 2, s: { pelvis: [17, 0, 0], spine: [9, 0, 0], chest: [9, 0, 0], neck: [-14, 0, 0], head: [-8, 0, 0], leftThigh: [-92, 4.8, 4.9], rightThigh: [-92, -4.8, -4.9] }, kontak: [tk(.80), PAHA[1]], alat: { handuk: { p: [.18, .728, .83] } } }, { id: "tahan", dt: 1.6, s: { pelvis: [17, 0, 0], spine: [9, 0, 0], chest: [9, 0, 0], neck: [-14, 0, 0], head: [-8, 0, 0], leftThigh: [-92, 4.8, 4.9], rightThigh: [-92, -4.8, -4.9] }, kontak: [tk(.80), PAHA[1]], alat: { handuk: { p: [.18, .728, .83] } } }, { id: "kembali", dt: 1.8 }] };
}
function jalanDinding(): ResepGerak {
	const t = (y: number, n = 0): Kontak => ({ e: "leftPalm", ke: [.17, y, .352], putar: arahTangan("left", [n, 1, .12], [0, -.12, 1]), kutub: [.6, -1, -.1] }), kaki = [kakiRata(.1, -.04), kakiRata(-.1, -.04)]; const Y = [1.14, 1.27, 1.40, 1.53, 1.66, 1.78];
	return { id: "rx-wall-walk", judul: "Jalan jari di dinding", awal: { neck: [-4, 0, 0] }, akar: [0, -.004, 0], alat: [{ id: "dinding", k: "wall", p: [0, 0, .425] }], kontak: [...kaki, t(Y[0])], kam: [118, 8], otot: [["anteriorDeltoids", "serratusAnterior"], ["rotatorCuff", "trapezius"]],
		tahap: [...Y.slice(1).map((y, i): Tahap => ({ id: "naik", dt: .55, s: { leftClavicle: [0, 0, 3 * (i + 1)], neck: [-4 - 2 * i, 0, 0] }, kontak: [...kaki, t(y, i % 2 ? .05 : -.05)] })), { id: "tahan", dt: 1.4, s: { leftClavicle: [0, 0, 16], neck: [-13, 0, 0] }, kontak: [...kaki, t(Y[5])] }, { id: "turun", dt: 2.2 }] };
}
function handukBelakang(): ResepGerak {
	const at = (y: number): Kontak => ({ e: "rightGrip", ke: [-.10, y, -.15], putar: arahTangan("right", [.35, -.9, 0], [0, 0, 1]), kutub: [-1, .5, .1] }), bw = (y: number): Kontak => ({ e: "leftGrip", ke: [-.02, y, -.165], putar: arahTangan("left", [-1, .25, 0], [0, 0, -1]), kutub: [1, -.4, -.5] });
	return { id: "rx-towel-ir", judul: "Peregangan rotasi internal dengan handuk", awal: { ...kepal("left", .9), ...kepal("right", .9), rightClavicle: [0, 0, -10] }, alat: [{ id: "atas", k: "single-handle", p: [-.10, 1.52, -.15] }, { id: "bawah", k: "single-handle", p: [-.02, 1.03, -.165] }], kontak: [at(1.52), bw(1.03)], sambung: [["kain", "atas", [0, 0, 0], "bawah", [0, 0, 0]]], kam: [202, 8], otot: [["rotatorCuff"], ["posteriorDeltoids", "triceps"]],
		tahap: [{ id: "tarik", dt: 2, s: { rightClavicle: [0, 0, -18] }, kontak: [at(1.66), bw(1.17)], alat: { atas: { p: [-.10, 1.66, -.15] }, bawah: { p: [-.02, 1.17, -.165] } } }, { id: "tahan", dt: 1.6, s: { rightClavicle: [0, 0, -18] }, kontak: [at(1.66), bw(1.17)], alat: { atas: { p: [-.10, 1.66, -.15] }, bawah: { p: [-.02, 1.17, -.165] } } }, { id: "turun", dt: 2 }] };
}
function erIso(): ResepGerak {
	const s = (y: number): Sudut => ({ leftUpperArm: [2, y, 3], leftForearm: [-90, 0, 0], leftHand: [0, -88, 0] });
	return { id: "rx-er-iso", judul: "Isometrik rotasi eksternal bahu", awal: s(8), alat: [{ id: "kusen", k: "mp-tiang", p: [.375, 0, .27] }], kam: [-24, 10], otot: [["rotatorCuff"], ["posteriorDeltoids"]], sisi: [["rotatorCuff", "posteriorDeltoids"], [[0, 0, 1.01]]],
		tahap: [{ id: "tekan", dt: 1, s: s(12) }, { id: "tahan", dt: 3, s: s(12) }, { id: "lepas", dt: 1, s: s(8) }] };
}
function scaption(): ResepGerak {
	const s = (e: number): Sudut => { const r = Math.PI / 180, a = Math.asin(.5 * Math.sin(e * r)) / r, b = Math.atan2(Math.sin(e * r) * .866, Math.cos(e * r)) / r; return { bothUpperArm: [-a, 0, b], bothClavicle: [0, 0, e > 40 ? (e - 40) * .16 : 0], ...kepal("left", .92), ...kepal("right", .92) }; };
	const bt = (sisi: string): AlatS => ({ k: "mp-botol", ikut: sisi + "Hand", p: [sisi === "left" ? .01 : -.01, -.072, .05] });
	return { id: "rx-scaption", judul: "Angkat lengan bidang skapula (scaption)", awal: s(6), alat: [bt("left"), bt("right")], kam: [28, 8], otot: [["lateralDeltoids", "rotatorCuff"], ["anteriorDeltoids", "upperTrapezius", "serratusAnterior"]],
		tahap: [{ id: "angkat-1", dt: .8, s: s(48) }, { id: "angkat-2", dt: .8, s: s(90) }, { id: "tahan", dt: .6, s: s(90) }, { id: "turun-1", dt: 1.5, s: s(48) }, { id: "turun-2", dt: 1.5, s: s(6) }] };
}
function pergelanganIso(): ResepGerak {
	const ki = (n: number): Kontak => ({ e: "leftPalm", ke: [.13, .748, .435], putar: arahTangan("left", [0, n, 1], [0, -1, n]), kutub: [1, -.6, -.6] }), ka = (y: number): Kontak => ({ e: "rightPalm", ke: [.10, y, .448], putar: arahTangan("right", [.95, 0, .3], [0, -1, 0]), kutub: [-1, -.2, -.5] });
	return { id: "rx-wrist-iso", judul: "Isometrik ekstensor pergelangan", awal: { ...DUDUK, neck: [12, 0, 0] }, akar: RD, alat: [KURSI, MEJA(.68)], kontak: [ki(0), ka(.785)], kam: [32, 26], kotak: [-.30, .60, -.02, .38, 1.16, .78], otot: [["forearms"], []], sisi: [["forearms"], [[0, 0, 1.01]]],
		tahap: [{ id: "tekan", dt: 1, kontak: [ki(.06), ka(.783)] }, { id: "tahan", dt: 3, kontak: [ki(.06), ka(.783)] }, { id: "lepas", dt: 1 }] };
}
function genggam(id: string, judul: string, alat: string, tahan: number): ResepGerak {
	const l: Kontak = { e: "leftPalm", ke: [.17, .795, .47], putar: arahTangan("left", [-.1, .02, 1], [-1, .35, -.1]), kutub: [1, -.8, -.6] };
	return { id, judul, awal: { ...DUDUK, neck: [10, 0, 0], ...kepal("left", .52) }, akar: RD, alat: [KURSI, MEJA(.70), { k: alat, ikut: "leftHand", p: alat === "mp-bola" ? [.008, -.080, .058] : [.010, -.084, .046], q: alat === "mp-bola" ? [0, 0, 0] : [0, 0, 0] }], kontak: [l, PAHA[1]], kam: [-40, 24], kotak: [-.04, .70, .28, .34, .96, .70], otot: [["forearms"], []], sisi: [["forearms"], [[0, 0, 1.01]]],
		tahap: [{ id: "remas", dt: .9, s: kepal("left", .82) }, { id: "tahan", dt: tahan, s: kepal("left", .82) }, { id: "lepas", dt: .9 }] };
}
function pelvicTilt(): ResepGerak {
	const kaki: Kontak[] = [{ e: "leftHeel", ke: [.10, .004, .44], putar: E(0) }, { e: "rightHeel", ke: [-.10, .004, .44], putar: E(0) }];
	return { id: "rx-pelvic-tilt", judul: "Pelvic tilt", awal: { ...TEKUK, pelvis: [-83, 0, 0], spine: [-10, 0, 0], chest: [3, 0, 0], neck: [4, 0, 0] }, akar: [0, -.735, 0], kontak: kaki, kam: [84, 7], otot: [["abdominals"], ["glutes", "obliques"]],
		tahap: [{ id: "tekan-punggung", dt: 1.4, s: { pelvis: [-101, 0, 0], spine: [11, 0, 0], chest: [0, 0, 0] }, akar: [0, -.740, .008] }, { id: "tahan", dt: 1.8, s: { pelvis: [-101, 0, 0], spine: [11, 0, 0], chest: [0, 0, 0] }, akar: [0, -.740, .008] }, { id: "lepas", dt: 1.4 }] };
}
function quadSet(): ResepGerak {
	return { id: "rx-quad-set", judul: "Quad set (kencangkan paha depan)", awal: { ...SELONJOR, ...{ leftThigh: [-88, 0, 5], leftShin: [17, 0, 0], leftFoot: [2, 0, 0], rightThigh: [-108, 0, -6], rightShin: [84, 0, 0], rightFoot: [32, 0, 0] } }, akar: RS, alat: [{ k: "mp-gulung", p: [.12, .05, .455] }], kam: [52, 15], otot: [["quadriceps"], []], sisi: [["quadriceps"], [[0, 0, 1.01]]],
		tahap: [{ id: "kencangkan", dt: .9, s: { leftThigh: [-84.5, 0, 5], leftShin: [6, 0, 0], leftFoot: [-14, 0, 0] } }, { id: "tahan", dt: 2.6, s: { leftThigh: [-84.5, 0, 5], leftShin: [6, 0, 0], leftFoot: [-14, 0, 0] } }, { id: "lepas", dt: .9 }] };
}
function slr(): ResepGerak {
	const s: Sudut = { leftThigh: [-47, 0, 3], leftShin: [2, 0, 0], leftFoot: [-6, 0, 0] };
	return { id: "rx-slr", judul: "Angkat tungkai lurus (SLR)", awal: { ...TELENTANG, ...KANAN_TEKUK, leftShin: [2, 0, 0], leftFoot: [-6, 0, 0] }, akar: RT, kam: [62, 11], otot: [["quadriceps", "hipFlexors"], ["abdominals"]], sisi: [["quadriceps", "hipFlexors"], [[0, 0, 1.01]]],
		tahap: [{ id: "angkat", dt: 1.2, s }, { id: "tahan", dt: .8, s }, { id: "turun", dt: 1.8 }] };
}
function heelSlide(): ResepGerak {
	const t = (z: number, r: number): Kontak => ({ e: "leftHeel", ke: [.095, .012, z], putar: E(r), kutub: [.05, 1, .1] });
	return { id: "rx-heel-slide", judul: "Geser tumit", awal: { ...TELENTANG, leftThigh: [-9, 0, 3], leftShin: [6, 0, 0] }, akar: RT, kontak: [t(.80, -82)], kam: [66, 11], otot: [["hamstrings"], ["hipFlexors", "quadriceps"]], sisi: [["hamstrings", "hipFlexors", "quadriceps"], [[0, 0, 1.01]]],
		tahap: [{ id: "tekuk", dt: 1.8, s: { leftThigh: [-52, 0, 3], leftShin: [100, 0, 0], leftFoot: [30, 0, 0] }, kontak: [t(.30, -14)] }, { id: "tahan", dt: .7, s: { leftThigh: [-52, 0, 3], leftShin: [100, 0, 0], leftFoot: [30, 0, 0] }, kontak: [t(.30, -14)] }, { id: "luruskan", dt: 1.8 }] };
}
function heelProp(): ResepGerak {
	return { id: "rx-heel-prop", judul: "Ekstensi lutut pasif (tumit diganjal)", awal: { ...SELONJOR, leftThigh: [-96, 0, 5], leftShin: [17, 0, 0], leftFoot: [-2, 0, 0], rightThigh: [-108, 0, -6], rightShin: [84, 0, 0], rightFoot: [32, 0, 0] }, akar: RS, alat: [{ k: "mp-gulung", p: [.13, .05, .875] }], kontak: [{ e: "leftHeel", ke: [.13, .104, .856], putar: E(-84, 4), kutub: [0, 1, 0] }], kam: [58, 13], otot: [["hamstrings"], ["gastrocnemius"]], sisi: [["hamstrings", "gastrocnemius"], [[0, 0, 1.01]]],
		tahap: [{ id: "biarkan-lurus", dt: 2.2, kontak: [{ e: "leftHeel", ke: [.13, .104, .874], putar: E(-88, 4), kutub: [0, 1, 0] }] }, { id: "tahan", dt: 3.2, kontak: [{ e: "leftHeel", ke: [.13, .104, .874], putar: E(-88, 4), kutub: [0, 1, 0] }] }, { id: "ulang", dt: 1.4 }] };
}
function anklePump(): ResepGerak {
	return { id: "rx-ankle-pump", judul: "Pompa pergelangan kaki", awal: { ...SELONJOR, bothThigh: [-86, 0, 5] }, akar: RS, alat: [], kam: [58, 16], kotak: [-.30, -.02, -.22, .34, .90, 1.02], otot: [["gastrocnemius", "tibialisAnterior"], ["soleus"]],
		tahap: [{ id: "tarik", dt: .8, s: { bothFoot: [-24, 0, 0], bothToe: [-10, 0, 0] } }, { id: "tunjuk", dt: 1.1, s: { bothFoot: [34, 0, 0], bothToe: [10, 0, 0] } }, { id: "tengah", dt: .7 }] };
}
function abjad(): ResepGerak {
	const h: [number, number][] = [[22, -13], [-16, 0], [22, 13], [4, 7], [4, -7], [-16, -9], [22, -9], [18, 8], [6, 9], [2, -8], [-6, 9], [-16, 4], [-16, -9], [-15, 12], [-4, -13], [14, -12], [23, 0], [16, 12], [0, 0]];
	return { id: "rx-ankle-abc", judul: "Menulis abjad dengan kaki", awal: { ...DUDUK, leftThigh: [-90, 0, 6], leftShin: [16, 0, 0], leftFoot: [0, 0, 0] }, akar: RD, alat: [KURSI], kontak: PAHA, kam: [48, 14], otot: [["tibialisAnterior", "soleus"], ["gastrocnemius"]], sisi: [["tibialisAnterior", "soleus", "gastrocnemius"], [[0, 0, 1.01]]],
		tahap: h.map(([x, y], i) => ({ id: i < 5 ? "huruf-a" : i < 13 ? "huruf-b" : i < 18 ? "huruf-c" : "tengah", dt: .42, s: { leftFoot: [x, y, 0] } })) };
}
function handukKaki(): ResepGerak {
	const t: Kontak = { e: "leftHeel", ke: [.115, .020, .36], putar: E(0, 4) }; const k = (x: number, a: number): Sudut => ({ leftToe: [x, 0, 0], leftFoot: [a, 0, 0] });
	const tahap: Tahap[] = []; for (let i = 0; i < 3; i++) tahap.push({ id: "genggam", dt: .8, s: k(38, -6), alat: { handuk: { p: [.12, .008, .56 - .05 * (i + 1)] } }, kontak: [{ ...t, putar: E(-7, 4) }, PAHA[1], PAHA[0]] }, { id: "lepas", dt: .55, s: k(-14, 0), alat: { handuk: { p: [.12, .008, .56 - .05 * (i + 1)] } }, kontak: [t, PAHA[1], PAHA[0]] }); tahap.push({ id: "ratakan", dt: .8 });
	return { id: "rx-towel-curl", judul: "Remas handuk dengan jari kaki", awal: { ...DUDUK, leftToe: [-6, 0, 0] }, akar: RD, alat: [KURSI, { id: "handuk", k: "mp-handuk", p: [.12, .008, .56] }], kontak: [t, PAHA[1], PAHA[0]], kam: [52, 20], kotak: [-.24, -.02, .10, .34, .56, .74], otot: [["footStabilizers"], ["soleus"]], sisi: [["footStabilizers", "soleus"], [[0, 0, 1.01]]], tahap };
}
function regangPlantar(): ResepGerak {
	const kaki: Kontak = { e: "leftHeel", ke: [-.12, .585, .36], putar: E(0, 0, -78), kutub: [1, .15, .5] }, th = (x: number, n: number): Kontak => ({ e: "leftPalm", ke: [x, .61, .50], putar: arahTangan("left", [-.7, -.25, n], [-.2, -.3, -1]), kutub: [1, .3, -.4] }), kn: Kontak = { e: "rightPalm", ke: [-.15, .67, .30], putar: arahTangan("right", [.6, -.2, .6], [.1, -1, 0]), kutub: [-1, -.2, -.4] };
	const T: Sudut = { leftToe: [-34, 0, 0] }; return { id: "rx-plantar-stretch", judul: "Peregangan fasia plantar", awal: { ...DUDUK, pelvis: [19, 0, 0], spine: [10, 0, 0], chest: [8, 0, 0], neck: [6, 0, 0], leftThigh: [-97, 10, 48], leftShin: [100, 0, 0], rightThigh: [-94, -4.8, -4.9] }, akar: RD, alat: [KURSI], kontak: [kaki, th(-.10, .3), kn], kam: [30, 14], otot: [["footStabilizers"], ["soleus", "gastrocnemius"]], sisi: [["footStabilizers", "soleus", "gastrocnemius"], [[0, 0, 1.01]]],
		tahap: [{ id: "tarik", dt: 1.2, s: T, kontak: [kaki, th(-.06, .1), kn] }, { id: "tahan", dt: 2.6, s: T, kontak: [kaki, th(-.06, .1), kn] }, { id: "lepas", dt: 1.1 }] };
}
function gulungKaki(): ResepGerak {
	const t = (z: number): Kontak => ({ e: "leftHeel", ke: [.115, .078, z], putar: E(4, 4) }), b = (z: number, q: number) => ({ bola: { p: [.12, .036, z] as V3, q: [q, 0, 0] as V3 } });
	return { id: "rx-foot-roll", judul: "Gulung telapak dengan bola", awal: { ...DUDUK }, akar: RD, alat: [KURSI, { id: "bola", k: "mp-bola", p: [.12, .036, .465] }], kontak: [t(.40), ...PAHA], kam: [56, 14], kotak: [-.24, -.02, .02, .34, .62, .78], otot: [["footStabilizers"], []], sisi: [["footStabilizers"], [[0, 0, 1.01]]],
		tahap: [{ id: "maju", dt: 1, kontak: [t(.49), ...PAHA], alat: b(.51, 78) }, { id: "mundur", dt: 1.7, kontak: [t(.33), ...PAHA], alat: b(.43, -60) }, { id: "tengah", dt: .8 }] };
}
function jinjitHanduk(): ResepGerak {
	const Y = .22, k = (a: number): Kontak => ({ e: "leftBall", ke: [.10, Y + .012, .10], putar: E(a, 5) }), ka: Sudut = { rightThigh: [-8, 0, 0], rightShin: [62, 0, 0], rightFoot: [20, 0, 0] };
	return { id: "rx-heel-raise-towel", judul: "Jinjit dengan handuk di bawah jari", awal: { ...ka, leftToe: [-22, 0, 0] }, akar: [.03, Y - .024, 0], alat: [{ k: "step", p: [0, .11, .20] }, { k: "mp-gulung-kecil", p: [.11, Y + .02, .155] }, { id: "rel", k: "support-rail", p: [0, 1.22, .44] }], kontak: [k(-15), { e: "leftPalm", ke: [.2, 1.265, .43], putar: PEGANG[0].putar, kutub: PEGANG[0].kutub }, { e: "rightPalm", ke: [-.2, 1.265, .43], putar: PEGANG[1].putar, kutub: PEGANG[1].kutub }], kam: [64, 10], otot: [["gastrocnemius", "soleus"], ["footStabilizers"]], sisi: [["gastrocnemius", "soleus", "footStabilizers"], [[0, 0, 1.01]]],
		tahap: (([["naik", 2, 30, .062, .03], ["tahan", 1.2, 30, .062, .03], ["turun", 2.4, -15, 0, 0]]) as [string, number, number, number, number][]).map(([id, dt, a, y, z]) => ({ id, dt, akar: [.03, Y - .024 + y, z] as V3, s: { leftToe: [a > 0 ? -44 : -22, 0, 0] as V3 }, kontak: [k(a), { e: "leftPalm", ke: [.2, 1.265, .43], putar: PEGANG[0].putar, kutub: PEGANG[0].kutub }, { e: "rightPalm", ke: [-.2, 1.265, .43], putar: PEGANG[1].putar, kutub: PEGANG[1].kutub }] })) };
}
/** Pindahkan kaki kanan dari a ke b lewat puncak setinggi h; panggul ikut separuh jalan. */
function langkah(id: string, a: [number, number], b: [number, number], h: number, lain: Kontak, r0: V3, r1: V3, s0: Sudut, s1: Sudut, dt = .42): Tahap[] {
	const e = lain.e.startsWith("left") ? "rightHeel" : "leftHeel", mk = (x: number, y: number, z: number, p: number): Kontak => ({ e, ke: [x, y, z], putar: E(p, e === "leftHeel" ? 7 : -7), kutub: [0, .1, 1] }), t: V3 = [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2 + .01, (r0[2] + r1[2]) / 2], m: Sudut = {}; for (const k of new Set([...Object.keys(s0), ...Object.keys(s1)])) { const p = s0[k] ?? [0, 0, 0], q = s1[k] ?? [0, 0, 0]; m[k] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; }
	return [{ id, dt, akar: t, s: m, kontak: [lain, mk((a[0] + b[0]) / 2, h, (a[1] + b[1]) / 2, 8)] }, { id, dt, akar: r1, s: s1, kontak: [lain, mk(b[0], .004, b[1], 0)] }];
}
function langkahArah(): ResepGerak {
	const L = kakiRata(.1, 0), O: [number, number] = [-.1, 0], r: V3 = [0, -.02, 0], g: Sudut = { bothUpperArm: [-6, 0, 12], bothForearm: [-22, 0, 0] }, T: [string, [number, number], V3][] = [["depan", [-.1, .36], [-.01, -.045, .15]], ["samping", [-.40, 0], [-.13, -.05, 0]], ["belakang", [-.1, -.34], [-.01, -.045, -.13]]];
	return { id: "rx-stepping", judul: "Melangkah ke berbagai arah", awal: g, akar: r, kontak: [L, kakiRata(...O)], alat: [{ k: "training-chair", p: [.48, 0, .02], q: [0, -90, 0] }], kam: [-26, 14], otot: [["quadriceps", "glutes"], ["hipAbductors", "gastrocnemius"]],
		tahap: T.flatMap(([n, b, q]) => [...langkah("langkah-" + n, O, b, .10, L, r, q, g, g), { id: "tahan", dt: .4, akar: q, s: g, kontak: [L, kakiRata(...b)] }, ...langkah("kembali", b, O, .10, L, q, r, g, g)]) };
}
function geserBerat(): ResepGerak {
	const k = [kakiRata(.16, 0), kakiRata(-.16, 0)], P = (x: number, z: number, c: number): Partial<Tahap> => ({ akar: [x, -.028, z], s: { spine: [0, 0, c * .4], chest: [0, 0, c * .4] }, kontak: [...k, ...PEGANG] });
	return { id: "rx-weight-shift", judul: "Geser berat badan", awal: {}, akar: [0, -.03, 0], kontak: [...k, ...PEGANG], alat: [REL], kam: [20, 9], otot: [["glutes", "hipAbductors"], ["quadriceps", "gastrocnemius"]],
		tahap: [{ id: "ke-kiri", dt: 1.1, ...P(.095, 0, 3) }, { id: "tahan", dt: .9, ...P(.095, 0, 3) }, { id: "ke-kanan", dt: 1.6, ...P(-.095, 0, -3) }, { id: "tahan", dt: .9, ...P(-.095, 0, -3) }, { id: "tengah", dt: 1, ...P(0, 0, 0) }, { id: "ke-depan", dt: .9, ...P(0, .045, 0) }, { id: "ke-belakang", dt: 1.2, ...P(0, -.035, 0) }, { id: "tengah", dt: .8 }] as Tahap[] };
}
function raihGenggam(): ResepGerak {
	const q = arahTangan("left", [-.35, -.05, 1], [-1, .05, -.35]), h = (x: number, y: number, z: number): Kontak => ({ e: "leftGrip", ke: [x, y, z], putar: q, kutub: [1, -.6, -.5] }), A: V3 = [.28, .79, .64], B: V3 = [-.05, .79, .52], b = kepal("left", .22), t = kepal("left", .58), c = (x: V3) => ({ gelas: { p: [x[0], x[1] - .012, x[2]] as V3 } }), k = (x: V3, d = 0): Kontak[] => [h(x[0], x[1] + d, x[2]), PAHA[1]];
	const N = (s: Sudut, m: number): Sudut => ({ ...s, pelvis: [m, 0, 0], spine: [m * .5, 0, 0], leftThigh: [-75 - m, 4.84, 4.9], rightThigh: [-75 - m, -4.84, -4.9], neck: [6 - m * .6, 0, 0] });
	return { id: "rx-reach-grasp", judul: "Meraih dan menggenggam benda", awal: { ...DUDUK, ...b }, akar: RD, alat: [KURSI, MEJA(.70), { id: "gelas", k: "mp-gelas", p: [A[0], A[1] - .012, A[2]] }], kontak: k([.17, .80, .40]), kam: [28, 18], otot: [["anteriorDeltoids", "forearms"], ["triceps", "biceps"]], sisi: [["anteriorDeltoids", "forearms", "triceps", "biceps"], [[0, 0, 1.01]]],
		tahap: [{ id: "raih", dt: 1.2, s: N(b, 14), kontak: k(A) }, { id: "genggam", dt: .5, s: N(t, 14), kontak: k(A) }, { id: "angkat", dt: .6, s: N(t, 12), kontak: k(A, .13), alat: c([A[0], A[1] + .13, A[2]]) }, { id: "pindahkan", dt: .9, s: N(t, 9), kontak: k(B, .13), alat: c([B[0], B[1] + .13, B[2]]) }, { id: "letakkan", dt: .6, s: N(t, 9), kontak: k(B), alat: c(B) }, { id: "lepas", dt: .5, s: N(b, 9), kontak: k(B), alat: c(B) }, { id: "kembali", dt: 1, s: N(b, 0), alat: c(B) }] };
}
function langkahBesar(): ResepGerak {
	const ay = (k: number): Sudut => ({ leftUpperArm: [-58 * k, 0, 5], rightUpperArm: [58 * k, 0, -5], leftForearm: [k > 0 ? -30 : -10, 0, 0], rightForearm: [k > 0 ? -10 : -30, 0, 0], chest: [0, -9 * k, 0], pelvis: [0, 5 * k, 0] }), D: V3 = [0, -.004, 0], N: V3 = [0, -.115, .28];
	const kiri = kakiRata(.09, 0), kanan = kakiRata(-.09, 0); const ke: Kontak = { e: "leftBall", ke: [.10, .006, .13], putar: E(34, 5) }, kr: Kontak = { e: "rightBall", ke: [-.10, .006, .13], putar: E(34, -5) };
	const maju = (s: "left" | "right"): Tahap[] => { const e = s + "Heel", x = s === "left" ? .09 : -.09, k = s === "left" ? -1 : 1, diam = s === "left" ? kanan : kiri, ujung = s === "left" ? kr : ke, j = (y: number, z: number, p: number): Kontak => ({ e, ke: [x, y, z], putar: E(p, x > 0 ? 7 : -7), kutub: [0, .15, 1] });
		return [{ id: "ayun-" + s, dt: .5, akar: [0, .0, .08], s: ay(k * .5), kontak: [diam, j(.20, .28, 4)] }, { id: "langkah-" + s, dt: .5, akar: N, s: ay(k), kontak: [ujung, j(.004, .66, 0)] }, { id: "tahan", dt: .5, akar: N, s: ay(k), kontak: [ujung, j(.004, .66, 0)] }, { id: "kembali", dt: .45, akar: [0, -.01, .10], s: ay(k * .4), kontak: [diam, j(.12, .26, 6)] }, { id: "tegak", dt: .4, akar: D, s: ay(0), kontak: [kiri, kanan] }]; };
	return { id: "rx-big-steps", judul: "Langkah besar dan ayunan lengan", awal: ay(0), akar: D, kontak: [kiri, kanan], kam: [58, 9], otot: [["hipFlexors", "glutes"], ["quadriceps", "gastrocnemius", "anteriorDeltoids"]], tahap: [...maju("right"), ...maju("left")] };
}
const DADA_PERUT = (d: number, p: number, y: number): Kontak[] => [{ e: "leftPalm", ke: [.045, y + .255, .125 + d], putar: arahTangan("left", [-1, .12, 0], [0, 0, -1]), kutub: [1, -.6, .1] }, { e: "rightPalm", ke: [-.05, y, .125 + p], putar: arahTangan("right", [1, .05, 0], [0, 0, -1]), kutub: [-1, -.4, .1] }];
function napasPerut(): ResepGerak {
	const Y = .705, k = (d: number, p: number) => DADA_PERUT(d, p, Y); return { id: "rx-diaphragm", judul: "Napas diafragma (perut)", awal: { ...DUDUK }, akar: RD, alat: [KURSI], kontak: k(0, 0), kam: [52, 9], otot: [[], ["abdominals"]], napas: [[0, 0], [.030, .004], [.030, .004], [0, 0], [0, 0]],
		tahap: [{ id: "tarik-napas", dt: 2.4, kontak: k(.003, .026) }, { id: "jeda", dt: .4, kontak: k(.003, .026) }, { id: "embuskan", dt: 4, kontak: k(0, 0) }, { id: "jeda", dt: .5, kontak: k(0, 0) }] };
}
function napasBibir(): ResepGerak {
	return { id: "rx-pursed-lip", judul: "Pursed-lip breathing", awal: { ...DUDUK, pelvis: [6, 0, 0], leftThigh: [-81, 4.84, 4.9], rightThigh: [-81, -4.84, -4.9] }, akar: RD, alat: [KURSI], kontak: PAHA, kam: [58, 7], otot: [[], ["abdominals"]], napas: [[0, 0], [.018, .012], [0, 0], [0, 0]],
		tahap: [{ id: "tarik-napas", dt: 2 }, { id: "embuskan-bibir", dt: 4 }, { id: "jeda", dt: .4 }] };
}
function huff(): ResepGerak {
	const m: Sudut = { pelvis: [16, 0, 0], spine: [8, 0, 0], chest: [4, 0, 0], neck: [-8, 0, 0], leftThigh: [-91, 4.84, 4.9], rightThigh: [-91, -4.84, -4.9] }, t: Sudut = { pelvis: [2, 0, 0], spine: [-3, 0, 0], chest: [-5, 0, 0], bothClavicle: [0, 0, 5] };
	const PH = PAHA.map((k) => ({ ...k, ke: [k.ke[0], k.ke[1] + .004, .325] as V3 })); return { id: "rx-huff", judul: "Ekspansi dada & batuk efektif (huff)", awal: { ...DUDUK }, akar: RD, alat: [KURSI], kontak: PH, kam: [58, 7], otot: [["abdominals", "obliques"], ["serratusAnterior"]], napas: [[0, 0], [.012, .026], [.012, .026], [-.006, -.004], [-.006, -.004], [0, 0]],
		tahap: [{ id: "tarik-dalam", dt: 2, s: t }, { id: "tahan", dt: 3, s: t }, { id: "huff", dt: .6, s: m }, { id: "jeda", dt: .8, s: m }, { id: "tegak", dt: 1 }] };
}
function kegel(): ResepGerak {
	const k: Kontak[] = [{ e: "leftHeel", ke: [.10, .004, .44], putar: E(0) }, { e: "rightHeel", ke: [-.10, .004, .44], putar: E(0) }]; return { id: "rx-kegel", judul: "Latihan otot dasar panggul (Kegel)", awal: { ...TEKUK, neck: [4, 0, 0] }, akar: RK, kontak: k, kam: [66, 10], otot: [[], []], napas: [[0, 0], [.012, .003], [0, 0], [0, 0], [0, 0]], tahap: [{ id: "tarik-napas", dt: 2 }, { id: "kencangkan", dt: 1.2 }, { id: "tahan", dt: 4 }, { id: "lemaskan", dt: 1.8 }] };
}
function hentakTumit(): ResepGerak {
	const k = (a: number, y: number): Kontak[] => [{ e: "leftBall", ke: [.10, .006, .10], putar: E(a, 5) }, { e: "rightBall", ke: [-.10, .006, .10], putar: E(a, -5) }, { ...PEGANG[0], ke: [.2, 1.045, .45] }, { ...PEGANG[1], ke: [-.2, 1.045 + y * 0, .45] }];
	const T = (id: string, dt: number, a: number, y: number, z: number): Tahap => ({ id, dt, akar: [0, y, z], s: { bothToe: [-a, 0, 0] }, kontak: k(a, y) });
	return { id: "rx-heel-impact", judul: "Hentakan tumit", awal: {}, akar: [0, -.004, 0], kontak: k(0, 0), alat: [REL], kam: [64, 9], otot: [["gastrocnemius", "soleus"], ["quadriceps"]], tahap: [T("jinjit", 1, 30, .052, .03), T("tahan", .5, 30, .052, .03), T("jatuhkan", .16, 0, -.014, 0), T("jeda", .5, 0, -.004, 0)] };
}

export const RESEP_KLINIS: Record<string, () => ResepGerak> = {
	pendulum, "table-slide": geserMeja, "wall-walk": jalanDinding, "towel-ir": handukBelakang, "er-iso": erIso, scaption, "wrist-iso": pergelanganIso, grip: () => genggam("rx-grip", "Remas bola/handuk", "mp-bola", 1.8), "iso-grip": () => genggam("rx-iso-grip", "Isometrik genggam (handgrip)", "mp-genggam", 5),
	"pelvic-tilt": pelvicTilt, "quad-set": quadSet, slr, "heel-slide": heelSlide, "heel-prop": heelProp, "ankle-pump": anklePump, "ankle-abc": abjad, "towel-curl": handukKaki, "plantar-stretch": regangPlantar, "foot-roll": gulungKaki, "heel-raise-towel": jinjitHanduk, stepping: langkahArah, "weight-shift": geserBerat, "reach-grasp": raihGenggam, "big-steps": langkahBesar, diaphragm: napasPerut, "pursed-lip": napasBibir, huff, kegel, "heel-impact": hentakTumit,
};
/** Latihan rehabilitasi yang gerakannya sama persis dengan animasi di paket GitHub. */
export const KLIP_REHAB: Record<string, string> = {
	"chin-tuck": "mk-seated-chin-tuck-neck-retraction", "neck-side": "mk-seated-lateral-neck-flexion-hold", walk: "mk-hiking",
	"scap-squeeze": "mk-seated-shoulder-rolls-scapular-retraction", "thoracic-ext": "mk-seated-thoracic-extension-chest-opener", "wrist-stretch": "mk-seated-wrist-extensor-stretch", "forearm-rot": "mk-controlled-forearm-pronation-supination", "ir-band": "mk-band-internal-rotation-endurance-test", "band-ankle": "mk-ankle-eversion",
	"step-up": "mk-step-up", "er-band": "mk-band-external-rotation", "row-band": "band-row", "sl-stand": "mk-single-leg-balance", "heel-drop": "mk-eccentric-calf-lowers", pogo: "mk-pogo-hops", bike: "mk-cycling-warmup", "lari-jalan": "mk-running-cooldown", "hip-hinge": "mk-hip-hinge-drill", "step-bal": "mk-step-down-to-balance", "wrist-flex-st": "mk-seated-wrist-flexor-stretch",
};
/** Bingkai yang didekatkan (kotak minimum dan maksimum, meter) supaya gerak kecil di leher terlihat; tubuh dan geraknya tidak diubah. */
const DEKAT: Record<string, number[]> = { "chin-tuck": [-.34, .78, -.22, .34, 1.44, .26], "neck-side": [-.34, .78, -.22, .34, 1.44, .26] };
/** Alat yang dilepas dari animasi pustaka karena latihan rehabnya memang tanpa beban. */
const LEPAS: Record<string, string> = { "calf-raise-1": "dumbbell", "sl-rdl": "dumbbell" };
const simpan = new Map<string, Klip>();
/** Animasi untuk latihan rehabilitasi terkurasi; null bila memang belum tersedia. */
export function klipRehab(id: string, repdb?: { id: string; n: string; al?: string[] }): Klip | null {
	const g = KLIP_REHAB[id]; if (g) { const k = paketGerak().klip.get(g), b = DEKAT[id]; if (!k || !b) return k ?? null; let t = simpan.get(id); if (!t) { t = { ...k, kotak: b }; simpan.set(id, t); } return t; } const r = RESEP_KLINIS[id] ?? RESEP_2[id] ?? RESEP_3[id];
	if (r) { let k = simpan.get(id); if (!k) { k = susunKlip(r()).klip; simpan.set(id, k); } return k; }
	if (!repdb) return null; const k = klipPustaka(repdb.id, repdb.n, repdb.al), l = LEPAS[id]; if (!k || !l) return k; let t = simpan.get(id); if (!t) { t = { ...k, alat: k.alat.filter((a) => a.k !== l) }; simpan.set(id, t); } return t;
}
/** Animasi untuk latihan pustaka: klip GitHub lebih dulu, lalu gerak yang sama dari latihan rehab. */
const LEPAS_LIB: Record<string, string> = { "single-leg-calf-raise": "dumbbell" };
export function klipLib(id: string, nama: string, alias: string[] = []): Klip | null { const k = klipPustaka(id, nama, alias) ?? (SAMA_RX[id] ? klipRehab(SAMA_RX[id]) : null), l = LEPAS_LIB[id]; if (!k || !l) return k; let t = simpan.get("lib:" + id); if (!t) { t = { ...k, alat: k.alat.filter((a) => a.k !== l) }; simpan.set("lib:" + id, t); } return t; }
