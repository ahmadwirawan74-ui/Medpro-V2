/**
 * MedPro 5.8 — KLINIS (1): LINTASAN JARUM TINDAKAN & SIMULATOR LESI SARAF TEPI.
 * • Jarum: pungsi lumbal, torakosentesis, WSD, perikardiosentesis, CVC jugularis interna / subklavia / femoralis.
 *   Lintasan dihitung dari geometri model (sinar menembus jaringan sungguhan) → daftar lapisan berurutan dengan
 *   kedalaman (cm), struktur target (hijau) dan struktur yang harus dihindari (merah), jarum 3D yang bisa "ditusukkan".
 * • Lesi saraf tepi: wrist drop, claw hand, tangan berkah/ape hand, CTS, foot drop, skapula bersayap, Erb, Klumpke,
 *   aksilaris — saraf menyala, otot lumpuh merah, area kulit mati rasa, dan postur khas (tangan/kaki benar-benar menekuk).
 */
import { isFemale, nameOf, objects, sysGeo, type AObj } from "../anat3d-store";
import { CUTS, CUT_I, DERMS, skinMap } from "../f-skinmap";
import { Ctx, Mode, regMode } from "./ctx";
import { boundR, extreme, meanWhere, needle, O, rayHits, skinEntry, spans, tissueOf, T, vadd, vcross, vdist, vmul, vnorm, vsub, type V3 } from "./geo58";
import { abdToward, armRig, flexToward, legRig, poseFn, scapRig, setRestSource, type PoseSpec, type Rig } from "./pose58";
import { animate, btn, chips, hex, kv, legend, note, ph, row, sec, slider, tapSound } from "./ui58";

setRestSource((o) => { try { return sysGeo(o.sys).pos; } catch { return null; } });
const objsBy = (re: RegExp, side?: "l" | "r") => objects().filter((o) => re.test(o.base) && (!side || !o.side || o.side === side));
const mkey = () => (isFemale() ? "f" : "m") + objects().length;

// ================================================================ 1. LINTASAN JARUM
interface Proc {
	id: string; label: string; icon: string; side?: "l" | "r";
	posisi: string; titik: string; arah: string; alat: string; langkah: string[]; bahaya: string; tips?: string;
	layers: string[]; view: "depan" | "belakang" | "kiri" | "kanan" | "atas"; search: string[];
	target: RegExp; targetName: string; stopBefore?: boolean; avoid: RegExp; forbid?: RegExp; maxD: number;
	gaps?: { after: RegExp; before: RegExp; name: string }[];
	/** ruang yang tidak dimodelkan (mis. kanal vertebra lumbal): disisipkan sebagai lapisan maya; lapisan bertanda `t` = target */
	virt?: { after: RegExp; before: RegExp; layers: [string, number, boolean?][] };
	grid?: { offs: number[]; tilts: number[] };
	feel?: [RegExp, string][];
	base(): { p: V3; d: V3; offAx: V3; tiltAx: V3 } | null;
}
const R = (v: V3) => vnorm(v);
const PROCS: Proc[] = [
	{
		id: "lp", label: "Pungsi lumbal", icon: "🧠", posisi: "Lateral dekubitus (lutut ditekuk ke dada, punggung melengkung) atau duduk membungkuk.",
		titik: "Garis tengah sela L3–L4 (atau L4–L5). Garis Tuffier (antara puncak krista iliaka) melewati prosesus spinosus L4.",
		arah: "Tegak lurus kulit, sedikit ke kranial (±10°) mengarah ke umbilikus; bevel menghadap ke samping (sejajar serat dura).",
		alat: "Jarum spinal 20–22 G (8,9 cm) dengan stilet; manometer; tabung steril.",
		langkah: ["Tandai garis Tuffier → sela L3–L4/L4–L5", "Aseptik & antiseptik, anestesi lokal kulit–ligamen interspinosum", "Tusuk di garis tengah, maju perlahan; cabut stilet berkala", "Terasa tahanan meningkat (lig. flavum) lalu 'pop' menembus dura", "LCS mengalir → ukur tekanan pembukaan, tampung 3–4 tabung", "Pasang kembali stilet sebelum mencabut jarum"],
		bahaya: "Tusukan di atas L2 berisiko mengenai konus medularis (berakhir L1–L2 pada dewasa). Kontraindikasi: tanda TIK meningkat/lesi massa (CT dulu), koagulopati, infeksi di lokasi. Komplikasi: nyeri kepala pasca-pungsi, perdarahan epidural, infeksi.",
		tips: "Bila menyentuh tulang dangkal → lamina/prosesus spinosus: tarik ke subkutan dan arahkan lebih ke kranial.",
		layers: ["1", "3", "4", "7", "9"], view: "kiri", search: ["1", "3", "7"],
		target: /^(Spinal dura|Cauda equina)$/, targetName: "Ruang subaraknoid (LCS, kauda ekuina)", avoid: /^(Abdominal aorta|Inferior vena cava \(abdominal part\)|White matter of spinal cord)$/, forbid: /^Vertebra L\d$/, maxD: 9,
		virt: { after: /^Ligamenta flava$/, before: /^(Posterior longitudinal ligament|Vertebra L\d|Intervertebral disc.*|Nucleus pulposus.*|Anulus fibrosus.*|Cauda equina|Spinal dura)$/, layers: [["Ruang epidural (lemak & pleksus vena)", 0.3], ["Duramater & arakhnoid", 0.08], ["Ruang subaraknoid — LCS & kauda ekuina", 0, true]] },
		feel: [[/^Ligamenta flava$/, "tahanan bertambah (ligamen kenyal)"], [/^Duramater/, "'pop' — kehilangan tahanan, LCS menetes"]],
		base() {
			const L3 = O("Vertebra L3"), L4 = O("Vertebra L4"); if (!L3 || !L4) return null;
			const s3 = extreme(L3, [0, 0, -1]), s4 = extreme(L4, [0, 0, -1]); if (!s3 || !s4) return null;
			return { p: [0, (s3[1] + s4[1]) / 2, (s3[2] + s4[2]) / 2], d: R([0, 0.17, 1]), offAx: [0, 1, 0], tiltAx: [1, 0, 0] };
		},
	},
	{
		id: "toraks", label: "Torakosentesis", icon: "🫁", side: "r", posisi: "Duduk, condong ke depan bertumpu pada meja; lengan dilipat.",
		titik: "Garis skapula/aksila posterior, 1–2 sela iga di bawah batas atas cairan (biasanya sela iga 7–9), TEPAT DI ATAS tepi atas iga bawah.",
		arah: "Tegak lurus dinding dada; tusuk di atas tepi atas iga agar tidak melukai berkas neurovaskular interkostal (berjalan di tepi BAWAH iga).",
		alat: "Jarum/kateter 18–20 G, spuit 50 cc, three-way stopcock, set drainase.",
		langkah: ["Konfirmasi batas cairan (perkusi redup/USG)", "Tandai sela iga di garis skapula", "Anestesi lokal kulit → periosteum tepi atas iga → pleura", "Tusuk menyusuri tepi atas iga sambil aspirasi", "Cairan teraspirasi = rongga pleura; pasang kateter", "Keluarkan ≤ 1–1,5 L sekali tindakan (cegah edema paru re-ekspansi)"],
		bahaya: "Pneumotoraks (paru tertusuk), perdarahan interkostal (bila menusuk tepi bawah iga), laserasi hati/limpa bila terlalu rendah (di bawah iga 9), edema paru re-ekspansi.",
		layers: ["1", "4", "5", "8", "9"], view: "belakang", search: ["1", "8"],
		target: /^(Inferior lobe of right lung|Middle lobe of right lung|Pleura)$/, stopBefore: true, targetName: "Rongga pleura (tempat cairan efusi)",
		avoid: /^(Posterior intercostal arteries|Intercostal nerves|Liver|Diaphragm|Right kidney|Kidney|Spleen)$/, forbid: /^(Seventh|Eighth|Ninth|Tenth) rib$/, maxD: 8,
		base() {
			const sc = O("Scapula", "r"), r9 = O("Ninth rib", "r"); if (!sc || !r9) return null;
			const ang = extreme(sc, [0, -1, 0]); if (!ang) return null;
			const xs = ang[0];
			const top = meanWhere([r9], (p) => Math.abs(p[0] - xs) < 0.012 && p[2] < r9.c[2]);
			if (!top) return null;
			const up = extreme(r9, [0, 1, 0]);
			let yy = -Infinity, zz = 0; try { const g = sysGeo(r9.sys).pos; for (let v = r9.v0; v < r9.v0 + r9.vn; v++) { if (Math.abs(g[v * 3] - xs) < 0.01 && g[v * 3 + 2] < r9.c[2] && g[v * 3 + 1] > yy) { yy = g[v * 3 + 1]; zz = g[v * 3 + 2]; } } } catch { /* */ }
			if (!isFinite(yy)) yy = up ? up[1] : top[1];
			return { p: [xs, yy + 0.004, zz], d: R([0.3, 0, 1]), offAx: [0, 1, 0], tiltAx: [0, 1, 0] };
		},
	},
	{
		id: "wsd", label: "WSD / chest tube", icon: "🩸", side: "r", posisi: "Telentang, lengan sisi tindakan diangkat ke belakang kepala (membuka aksila).",
		titik: "\"Segitiga aman\": tepi lateral m. pektoralis mayor, tepi anterior m. latissimus dorsi, garis horizontal setinggi puting (sela iga 5), di garis aksila tengah/anterior.",
		arah: "Insisi di atas iga 6, diseksi tumpul menyusuri TEPI ATAS iga ke sela iga 5; arah selang ke apeks (pneumotoraks) atau posterior-basal (cairan/darah).",
		alat: "Selang dada 28–32 Fr (hemotoraks) / 20–24 Fr, klem Kelly, pisau no. 10, botol WSD.",
		langkah: ["Tentukan segitiga aman, sela iga 5 garis aksila tengah", "Anestesi lokal lapis demi lapis sampai pleura", "Insisi 2–3 cm sejajar iga, diseksi tumpul di atas tepi atas iga", "Tembus pleura parietal dengan klem, eksplorasi dengan jari (pastikan tidak ada perlekatan/organ)", "Masukkan selang, fiksasi, sambungkan ke WSD — perhatikan undulasi"],
		bahaya: "Terlalu rendah → menembus diafragma, hati (kanan) atau limpa (kiri). Terlalu anterior → a. torasika interna; terlalu posterior → n. torakalis longus. Tepi bawah iga → a./v./n. interkostal.",
		layers: ["1", "4", "5", "8", "9"], view: "kanan", search: ["1", "8"],
		target: /^(Middle lobe of right lung|Superior lobe of right lung|Inferior lobe of right lung|Pleura)$/, stopBefore: true, targetName: "Rongga pleura",
		avoid: /^(Long thoracic nerve|Liver|Diaphragm|Posterior intercostal arteries|Intercostal nerves|Internal thoracic artery)$/, forbid: /^(Fifth|Sixth) rib$/, maxD: 7,
		base() {
			const r6 = O("Sixth rib", "r"); if (!r6) return null;
			const lat = extreme(r6, [-1, 0, 0]); if (!lat) return null;
			let yy = -Infinity; try { const g = sysGeo(r6.sys).pos; for (let v = r6.v0; v < r6.v0 + r6.vn; v++) if (Math.abs(g[v * 3 + 2] - lat[2]) < 0.012 && g[v * 3] < lat[0] + 0.02 && g[v * 3 + 1] > yy) yy = g[v * 3 + 1]; } catch { /* */ }
			if (!isFinite(yy)) yy = lat[1];
			return { p: [lat[0], yy + 0.005, lat[2]], d: R([1, 0.2, -0.08]), offAx: [0, 1, 0], tiltAx: [0, 0, 1] };
		},
	},
	{
		id: "perikard", label: "Perikardiosentesis", icon: "❤️", posisi: "Setengah duduk 30–45° (cairan berkumpul di inferior); monitor EKG.",
		titik: "Subxifoid: 1 cm di bawah & kiri ujung prosesus xifoideus (sudut xifokostal kiri).",
		arah: "Sudut 15–30° terhadap kulit, diarahkan ke BAHU KIRI, sambil aspirasi; idealnya dipandu USG.",
		alat: "Jarum spinal 18 G (8–9 cm) / set pigtail, spuit 20–50 cc, monitor EKG (perubahan ST/ekstrasistol = menyentuh miokardium).",
		langkah: ["Posisikan setengah duduk, konfirmasi efusi dengan USG", "Antiseptik, anestesi lokal subxifoid", "Tusuk di bawah-kiri xifoid, arah bahu kiri, sudut dangkal", "Aspirasi terus; cairan masuk = rongga perikardium", "Pasang kateter (Seldinger), aspirasi bertahap"],
		bahaya: "Menusuk miokardium ventrikel kanan, a. koroner (LAD), hati (lobus kiri) bila terlalu dalam/curam; pneumotoraks; aritmia.",
		layers: ["1", "4", "5", "8", "9"], view: "kiri", search: ["1", "5", "8"],
		target: /^(Right ventricle|Right atrium|Left ventricle)$/, stopBefore: true, targetName: "Rongga perikardium (di depan ventrikel kanan)",
		avoid: /^(Liver|Anterior interventricular artery|Right coronary artery|Internal thoracic artery|Stomach)$/, forbid: /^(Liver|.*segment of liver.*|Stomach)$/, maxD: 10,
		grid: { offs: [0, 0.006, 0.012, -0.006], tilts: [0, -8, -16, -24, 8, 16] },
		base() {
			const xi = O("Xiphoid process"); const sc = O("Scapula", "l"); if (!xi) return null;
			const tip = extreme(xi, [0, -1, 0]); if (!tip) return null;
			const sh: V3 = sc ? (extreme(sc, [0.55, 0.85, 0.1]) ?? sc.c) : [0.18, tip[1] + 0.25, 0];
			const p: V3 = [tip[0] + 0.012, tip[1] - 0.012, tip[2] - 0.01];
			const d0 = vnorm(vsub(sh, p));
			return { p, d: R(vadd(d0, [0, 0, -0.2])), offAx: [1, 0, 0], tiltAx: vcross(d0, [0, 0, 1]) };
		},
	},
	{
		id: "ij", label: "CVC v. jugularis interna", icon: "💉", side: "r", posisi: "Trendelenburg 10–15°, kepala menoleh sedikit ke kiri (≤ 30°).",
		titik: "Pendekatan sentral: puncak segitiga Sedillot (antara kaput sternal & klavikular m. sternokleidomastoideus, di atas klavikula).",
		arah: "Sudut 30–45° terhadap kulit, diarahkan ke PUTING sisi yang sama; a. karotis teraba di medial — jangan menusuk medial dari denyutnya.",
		alat: "Set CVC (Seldinger): jarum introduser 18 G, kawat pemandu J, dilator, kateter 3 lumen; USG dianjurkan.",
		langkah: ["Posisikan, identifikasi segitiga (USG: vena kompresibel, lateral arteri)", "Anestesi lokal, tusuk sambil aspirasi", "Darah gelap tidak berdenyut → masukkan kawat pemandu", "Dilatasi, masukkan kateter (± 13–15 cm kanan)", "Foto toraks: ujung di v. kava superior–atrium kanan; singkirkan pneumotoraks"],
		bahaya: "Tusukan arteri karotis (medial), pneumotoraks (terlalu dalam/rendah ke kubah pleura), emboli udara, aritmia oleh kawat.",
		layers: ["1", "4", "5", "7", "8", "9"], view: "depan", search: ["1", "5"],
		target: /^Internal jugular vein$/, targetName: "V. jugularis interna kanan", avoid: /^(Right common carotid artery|Pleura|Superior lobe of right lung|Vagus nerve \(X\)|Right subclavian artery)$/, forbid: /^(Right common carotid artery|Clavicle)$/, maxD: 6,
		base() {
			const ij = O("Internal jugular vein", "r"), cl = O("Clavicle", "r"), mam = objects().find((o) => o.base === "Mammary region" && o.side === "r"); if (!ij || !cl) return null;
			const med = extreme(cl, [1, 0, 0]); if (!med) return null;
			const y = med[1] + 0.03;
			const c = meanWhere([ij], (p) => Math.abs(p[1] - y) < 0.006); if (!c) return null;
			const nip: V3 = mam ? mam.c : [c[0] - 0.05, c[1] - 0.2, c[2] + 0.1];
			const sk = vnorm([nip[0] - c[0], nip[1] - c[1], 0]);
			const ang = (40 * Math.PI) / 180;
			return { p: c, d: R(vadd(vmul(sk, Math.cos(ang)), [0, 0, -Math.sin(ang)])), offAx: [1, 0, 0], tiltAx: [1, 0, 0] };
		},
	},
	{
		id: "sc", label: "CVC v. subklavia", icon: "💉", side: "r", posisi: "Trendelenburg, gulungan handuk di antara skapula, lengan di samping badan.",
		titik: "Infraklavikular: 1–2 cm di bawah pertemuan sepertiga medial & tengah klavikula.",
		arah: "Jarum hampir sejajar bidang koronal (dangkal), menyusuri bawah klavikula, diarahkan ke INSISURA SUPRASTERNALIS.",
		alat: "Set CVC (Seldinger) seperti IJ.",
		langkah: ["Identifikasi titik di bawah klavikula", "Anestesi lokal sampai periosteum klavikula", "Tusuk mengenai klavikula lalu 'jalan' ke bawahnya, tetap datar", "Arahkan ke insisura suprasternal sambil aspirasi", "Darah vena → kawat pemandu → kateter (± 15–17 cm kanan)"],
		bahaya: "Pneumotoraks (paling sering pada akses ini), tusukan a. subklavia (tidak bisa ditekan!), hemotoraks.",
		layers: ["1", "4", "5", "8", "9"], view: "depan", search: ["1", "5", "8"],
		target: /^Right subclavian vein$/, targetName: "V. subklavia kanan", avoid: /^(Right subclavian artery|Pleura|Superior lobe of right lung)$/, forbid: /^(Pleura|Superior lobe of right lung|Right subclavian artery)$/, maxD: 8,
		base() {
			const cl = O("Clavicle", "r"), sv = O("Right subclavian vein"); if (!cl || !sv) return null;
			const med = extreme(cl, [1, 0, 0]), lat = extreme(cl, [-1, 0, 0]); if (!med || !lat) return null;
			const j: V3 = [med[0] + (lat[0] - med[0]) / 3, med[1] + (lat[1] - med[1]) / 3 - 0.016, med[2] + (lat[2] - med[2]) / 3];
			const E = skinEntry(j, [0, 0, -1]); if (!E) return null;
			const tgt = meanWhere([sv], (q) => q[0] > j[0] + 0.004 && q[0] < j[0] + 0.035) ?? sv.c;
			return { p: tgt, d: R(vsub(tgt, E)), offAx: [1, 0, 0], tiltAx: [1, 0, 0] };
		},
	},
	{
		id: "fem", label: "CVC v. femoralis", icon: "💉", side: "r", posisi: "Telentang, tungkai sedikit abduksi & rotasi eksterna.",
		titik: "2–3 cm di bawah ligamen inguinal, ±1 cm MEDIAL dari denyut a. femoralis (urutan lateral→medial: Nervus–Arteri–Vena–Empty space–Lymph = NAVEL).",
		arah: "Sudut 30–45° ke arah kranial (ke umbilikus), sambil aspirasi.",
		alat: "Set CVC (kateter 20–25 cm), USG.",
		langkah: ["Raba a. femoralis di bawah ligamen inguinal", "Tusuk 1 cm medialnya, arah kranial 45°", "Darah vena → kawat pemandu → kateter"],
		bahaya: "Tusukan a. femoralis (lateral), n. femoralis (paling lateral), hematom retroperitoneal bila menusuk di ATAS ligamen inguinal; risiko infeksi & trombosis lebih tinggi.",
		layers: ["1", "4", "5", "7", "9"], view: "depan", search: ["5", "7"],
		target: /^Femoral vein$/, targetName: "V. femoralis kanan", avoid: /^(Femoral artery|Femoral nerve)$/, forbid: /^Femoral artery$/, maxD: 7,
		base() {
			const fv = O("Femoral vein", "r"), il = O("Inguinal ligament", "r"); if (!fv) return null;
			const top = il ? il.c[1] : extreme(fv, [0, 1, 0])?.[1] ?? fv.c[1];
			const c = meanWhere([fv], (p) => Math.abs(p[1] - (top - 0.035)) < 0.006) ?? fv.c;
			return { p: c, d: R([0, 0.6, -0.8]), offAx: [1, 0, 0], tiltAx: [1, 0, 0] };
		},
	},
];

interface Layer { o: AObj | null; name: string; d0: number; d1: number; kind: "skin" | "target" | "avoid" | "bone" | "gap" | "normal"; p: V3 }
interface Plan { entry: V3; dir: V3; layers: Layer[]; tDepth: number; score: number; reached: boolean; warn: string[] }
const PLAN = new Map<string, Plan | null>();
function tracePath(p: Proc, entry: V3, d: V3, ids: string[], side?: "l" | "r"): { layers: Layer[]; tDepth: number; reached: boolean; bad: number; warn: string[] } {
	const o0 = vsub(entry, vmul(d, 0.004));
	const sp = spans(rayHits(o0, d, p.maxD / 100 + 0.01, ids, (o) => !o.defHidden || /^(Pleura|Spinal dura|Ligamenta flava|Interspinous ligaments|Supraspinous ligament)$/.test(o.base)));
	const out: Layer[] = []; let tDepth = -1, reached = false, bad = 0; const warn: string[] = [];
	const okSide = (o: AObj) => !side || !o.side || o.side === side;
	let prev: Layer | null = null;
	for (const s of sp) {
		const isSkin = s.o.sys === "9";
		const d0 = Math.max(0, (s.t0 - 0.004) * 100), d1 = Math.max(d0, (s.t1 - 0.004) * 100);
		const isT = p.target.test(s.o.base) && okSide(s.o), isA = p.avoid.test(s.o.base), isB = s.o.sys === "1" && tissueOf(s.o).t === T.BONE;
		const kind: Layer["kind"] = isSkin ? "skin" : isT ? "target" : isA ? "avoid" : isB ? "bone" : "normal";
		if (prev && prev.o && prev.o.base === s.o.base && d0 - prev.d1 < 0.25) { prev.d1 = Math.max(prev.d1, d1); continue; }
		if (isSkin && out.some((l) => l.kind === "skin")) continue;
		// ruang maya (tidak dimodelkan) → lapisan sisipan
		if (p.virt && !reached && prev && prev.o && p.virt.after.test(prev.o.base) && p.virt.before.test(s.o.base) && d0 - prev.d1 > 0.35) {
			let z = prev.d1;
			for (const [nm, th, isT] of p.virt.layers) {
				const e = isT ? d0 : Math.min(d0, z + th);
				out.push({ o: null, name: nm, d0: z, d1: e, kind: isT ? "target" : "gap", p: vadd(entry, vmul(d, (z + 0.02) / 100)) });
				if (isT) { reached = true; tDepth = Math.min(d0 - 0.1, z + 0.35); }
				z = e;
			}
		}
		// celah bernama (ruang epidural, dll.)
		if (prev && p.gaps) for (const g of p.gaps) if (prev.o && g.after.test(prev.o.base) && g.before.test(s.o.base) && d0 - prev.d1 > 0.03) out.push({ o: null, name: g.name, d0: prev.d1, d1: d0, kind: "gap", p: vadd(entry, vmul(d, (prev.d1 + d0) / 200)) });
		if (prev && prev.kind === "skin" && d0 - prev.d1 > 0.25) out.push({ o: null, name: "Jaringan subkutan (lemak)", d0: prev.d1, d1: d0, kind: "gap", p: vadd(entry, vmul(d, (prev.d1 + d0) / 200)) });
		const L: Layer = { o: s.o, name: isSkin ? "Kulit" : nameOf(s.o), d0, d1, kind, p: vadd(entry, vmul(d, (d0 + 0.02) / 100)) };
		if (!reached && isT) {
			reached = true;
			if (p.stopBefore) { const td = Math.max(0, d0 - 0.25); out.push({ o: null, name: p.targetName, d0: td, d1: d0, kind: "target", p: vadd(entry, vmul(d, td / 100)) }); tDepth = td; L.kind = "avoid"; }
			else tDepth = (d0 + Math.min(d1, d0 + 0.8)) / 2;
		}
		if (!reached && p.forbid?.test(s.o.base)) bad += 200;
		if (!reached && isA && !isT) bad += 120;
		if (!reached && isB) bad += 25;
		out.push(L); prev = L;
		if (reached && out.length > 2 && d0 > tDepth + 2.2) break;
	}
	if (!reached) warn.push("Lintasan tidak mencapai target pada model ini.");
	return { layers: out, tDepth: tDepth < 0 ? p.maxD * 0.6 : tDepth, reached, bad, warn };
}
function planFor(p: Proc): Plan | null {
	const key = mkey() + p.id; if (PLAN.has(key)) return PLAN.get(key)!;
	let best: Plan | null = null;
	const b = p.base(); if (!b) { PLAN.set(key, null); return null; }
	const tiltA = vnorm(b.tiltAx);
	const rotate = (v: V3, ax: V3, deg: number): V3 => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); const k = ax; const kv2 = vcross(k, v); const kd = k[0] * v[0] + k[1] * v[1] + k[2] * v[2]; return vnorm([v[0] * c + kv2[0] * s + k[0] * kd * (1 - c), v[1] * c + kv2[1] * s + k[1] * kd * (1 - c), v[2] * c + kv2[2] * s + k[2] * kd * (1 - c)]); };
	const G = p.grid ?? { offs: [0, -0.004, 0.004, -0.008, 0.008], tilts: [0, 7, -7, 14, -14] };
	for (const off of G.offs) for (const tilt of G.tilts) {
		const d = rotate(b.d, tiltA, tilt); const through = vadd(b.p, vmul(b.offAx, off));
		const sk = rayHits(through, vmul(d, -1), 0.16, ["9"]); if (!sk.length) continue;
		const entry = sk[0].p;
		const tr = tracePath(p, entry, d, p.search, p.side);
		const score = (tr.reached ? 0 : 1000) + tr.bad + Math.abs(tilt) * 0.6 + Math.abs(off) * 900;
		if (!best || score < best.score) best = { entry, dir: d, layers: tr.layers, tDepth: tr.tDepth, score, reached: tr.reached, warn: tr.warn };
	}
	if (best) { const full = tracePath(p, best.entry, best.dir, ["1", "3", "4", "5", "7", "8", "9"], p.side); best.layers = full.layers; best.tDepth = full.tDepth; best.reached = full.reached; best.warn = full.warn; }
	PLAN.set(key, best); return best;
}
const JR = { id: "lp", depth: 0, busy: false, stop: null as null | (() => void), prop: null as import("three").Object3D | null };
function curProc() { return PROCS.find((p) => p.id === JR.id) ?? PROCS[0]; }
function layerAt(pl: Plan, d: number): Layer | null { let cur: Layer | null = null; for (const l of pl.layers) if (l.d0 <= d + 1e-3) cur = l; return cur; }
function drawNeedle(c: Ctx, pl: Plan) {
	c.v.removeProp(JR.prop);
	const tip = vadd(pl.entry, vmul(pl.dir, JR.depth / 100));
	const hub = vsub(pl.entry, vmul(pl.dir, 0.02));
	JR.prop = c.v.addProp(needle(hub, tip, 0.0008));
}
function showProc(c: Ctx) {
	const p = curProc(); c.v.clearProps(); JR.prop = null; c.v.pins = []; c.v.lines = []; c.v.setGlow([]); c.v.select(null);
	c.setLayers(p.layers); c.v.showAll(); c.v.setOpacity("9", 0.2); c.v.setOpacity("4", 0.38); c.v.overlay = null; c.v.recolor();
	JR.busy = true; c.redraw();
	window.setTimeout(() => {
		const pl = planFor(p); JR.busy = false;
		if (!pl) { c.toast("Struktur penanda tidak ditemukan pada model ini"); c.redraw(); return; }
		JR.depth = pl.tDepth;
		const fix = (o: AObj | null) => !!o;
		const tgt = pl.layers.filter((l) => l.kind === "target" && fix(l.o)).map((l) => l.o!);
		const avoid = objsBy(p.avoid, p.side).filter((o) => vdist(o.c, pl.entry) < 0.16 + o.r);
		const small = avoid.filter((o) => boundR(o) < 0.035), big = new Set(avoid.filter((o) => boundR(o) >= 0.035).map((o) => o.i));
		c.v.setGlow(small, 0xef4444);
		c.v.overlay = big.size ? (_id, arr, objs) => { for (const o of objs) { if (!big.has(o.i)) continue; for (let v = o.v0; v < o.v0 + o.vn; v++) { arr[v * 3] = arr[v * 3] * 0.45 + 0.5; arr[v * 3 + 1] *= 0.45; arr[v * 3 + 2] *= 0.45; } } } : null;
		c.v.recolor();
		c.v.select(null, [...new Set(pl.layers.filter((l) => l.o && l.kind !== "skin").map((l) => l.o!.i))].concat(tgt.map((o) => o.i)));
		c.v.lines = [{ a: vsub(pl.entry, vmul(pl.dir, 0.03)), b: vadd(pl.entry, vmul(pl.dir, p.maxD / 100)), color: "#94a3b8", dash: true }];
		c.v.pins = pl.layers.map((l, i) => ({ c: l.p, text: String(i + 1), color: l.kind === "target" ? "#22c55e" : l.kind === "avoid" ? "#ef4444" : l.kind === "bone" ? "#e2e8f0" : "#fbbf24", id: "jr:" + i }));
		drawNeedle(c, pl);
		const mid = vadd(pl.entry, vmul(pl.dir, pl.tDepth / 200));
		c.v.view(p.view, true, { c: mid, r: 0.09 });
		c.redraw();
	}, 30);
}
function insert(c: Ctx) {
	const pl = PLAN.get(mkey() + JR.id); if (!pl) return;
	JR.stop?.(); const goal = pl.tDepth; let lastL = "";
	JR.stop = animate(4200, (k) => {
		JR.depth = goal * k; drawNeedle(c, pl);
		const L = layerAt(pl, JR.depth); const nm = L?.name ?? "";
		if (nm !== lastL) { lastL = nm; const f = curProc().feel?.find(([re]) => L && re.test(L.o ? L.o.base : L.name)); if (f) { tapSound(); c.toast(f[1]); } }
		const st = document.querySelector<HTMLElement>(".mp-58-jstat"); if (st) st.setText(`Ujung jarum: ${nm || "di luar kulit"} · ${JR.depth.toFixed(1).replace(".", ",")} cm`);
	}, () => { JR.stop = null; c.redraw(); });
}
const JARUM: Mode = {
	id: "c:jarum", cat: "klinis", icon: "💉", label: "Lintasan jarum tindakan", models: ["m", "f"],
	desc: "Pungsi lumbal, torakosentesis, WSD, perikardiosentesis, CVC (jugularis interna, subklavia, femoralis): jarum 3D menembus model, lapisan yang dilalui + kedalaman (cm), struktur yang harus dihindari menyala merah.",
	layers: ["1", "4", "5", "7", "8", "9"],
	enter: (c) => { c.v.labelOn = false; showProc(c); },
	exit: (c) => { JR.stop?.(); c.v.clearProps(); JR.prop = null; c.v.pins = []; c.v.lines = []; c.v.setGlow([]); c.v.select(null); c.v.setOpacity("9", 1); c.v.setOpacity("4", 1); c.v.overlay = null; c.v.recolor(); c.v.labelOn = true; },
	pin: (c, id) => { const pl = PLAN.get(mkey() + JR.id); const L = pl?.layers[Number(id.slice(3))]; if (L?.o) { c.v.select(L.o); c.toast(`${L.name} — ${L.d0.toFixed(1).replace(".", ",")} cm`); } else if (L) c.toast(L.name); },
	panel(c, el) {
		ph(el, "💉 Lintasan jarum tindakan", "Lintasan dihitung dari geometri model — lapisan & kedalaman nyata pada tubuh 3D ini.");
		chips(el, PROCS.map((p) => ({ id: p.id, label: p.label, icon: p.icon })), JR.id, (id) => { JR.stop?.(); JR.id = id; showProc(c); });
		const p = curProc();
		if (JR.busy) { note(el, "Menghitung lintasan jarum terbaik pada model…"); return; }
		const pl = PLAN.get(mkey() + p.id);
		if (!pl) { note(el, "Penanda anatomi untuk tindakan ini tidak ditemukan pada model aktif.", "warn"); return; }
		kv(el, [["Posisi pasien", p.posisi], ["Titik tusuk", p.titik + (p.side ? " (contoh: sisi kanan)" : "")], ["Arah jarum", p.arah], ["Alat", p.alat]]);
		const st = el.createDiv({ cls: "mp-58-jstat" }); const L0 = layerAt(pl, JR.depth); st.setText(`Ujung jarum: ${L0?.name ?? "di luar kulit"} · ${JR.depth.toFixed(1).replace(".", ",")} cm`);
		slider(el, "Kedalaman jarum", 0, p.maxD, 0.1, JR.depth, (v) => { JR.stop?.(); JR.depth = v; drawNeedle(c, pl); const L = layerAt(pl, v); st.setText(`Ujung jarum: ${L?.name ?? "di luar kulit"} · ${v.toFixed(1).replace(".", ",")} cm`); }, (v) => v.toFixed(1).replace(".", ",") + " cm");
		const r = row(el); btn(r, "▶ Tusuk perlahan", () => insert(c), true); btn(r, "⟲ Ulang", () => { JR.stop?.(); JR.depth = 0; drawNeedle(c, pl); c.redraw(); });
		btn(r, "🎯 Ke target", () => { JR.stop?.(); JR.depth = pl.tDepth; drawNeedle(c, pl); c.redraw(); });
		sec(el, "Lapisan yang ditembus (dari kulit)");
		const tb = el.createDiv("mp-58-ltab");
		pl.layers.forEach((l, i) => {
			const rr = tb.createDiv("mp-58-lrow is-" + l.kind + (JR.depth >= l.d0 && (i === pl.layers.length - 1 || JR.depth < pl.layers[i + 1].d0) ? " is-cur" : ""));
			rr.createSpan({ cls: "mp-58-ln", text: String(i + 1) }); rr.createSpan({ cls: "mp-58-lt", text: l.name });
			rr.createSpan({ cls: "mp-58-ld2", text: l.d0.toFixed(1).replace(".", ",") + " cm" });
			const tag = l.kind === "target" ? "🎯 target" : l.kind === "avoid" ? "⚠ hindari" : l.kind === "bone" ? "🦴 tulang" : ""; if (tag) rr.createSpan({ cls: "mp-58-ltag", text: tag });
			const f = p.feel?.find(([re]) => re.test(l.o ? l.o.base : l.name)); if (f) rr.createDiv({ cls: "mp-58-lfeel", text: "✋ " + f[1] });
			rr.onclick = () => { if (l.o) { c.v.select(l.o); } JR.depth = Math.min(p.maxD, l.d0 + 0.05); drawNeedle(c, pl); c.redraw(); };
		});
		legend(el, [["#22c55e", "target"], ["#ef4444", "harus dihindari"], ["#e2e8f0", "tulang"], ["#fbbf24", "jaringan lain"]]);
		for (const w of pl.warn) note(el, w, "warn");
		note(el, `Target: ${p.targetName} ± ${pl.tDepth.toFixed(1).replace(".", ",")} cm dari kulit pada model ini (kedalaman nyata bervariasi menurut IMT).`, "ok");
		sec(el, "Langkah singkat"); const ol = el.createEl("ol", { cls: "mp-58-steps" }); for (const s of p.langkah) ol.createEl("li", { text: s });
		note(el, "⚠ " + p.bahaya, "bad");
		if (p.tips) note(el, "💡 " + p.tips);
		el.createDiv({ cls: "mp-small mp-muted", text: "Alat bantu belajar anatomi — bukan pengganti supervisi & panduan tindakan resmi (USG bila tersedia)." });
	},
};

// ================================================================ 2. LESI SARAF TEPI
interface Lesi {
	id: string; label: string; icon: string; nerve: RegExp; site: string; at: () => V3 | null; lumpuh: RegExp; lumpuhNote?: string;
	kebas: string[]; derm?: string[]; kebasNot?: RegExp; tanda: string; tes: string; sebab: string; rig?: "arm" | "leg" | "scap"; pose?: PoseSpec; poseLabel?: string; region: "lengan" | "tungkai" | "bahu";
}
const AR = "r";
const LESI: Lesi[] = [
	{ id: "radial", label: "N. radialis — wrist drop", icon: "🖐️", region: "lengan", nerve: /^(Radial nerve|Posterior interosseous nerve of forearm|Posterior antebrachial cutaneous nerve)$/, site: "Sulkus spiralis humerus (fraktur batang humerus, 'Saturday night palsy')",
		at: () => { const h = O("Humerus", AR); return h ? (extreme(h, [0.2, 0, -1]) ?? h.c) : null; },
		lumpuh: /^(Brachioradialis muscle|Extensor carpi radialis longus|Extensor carpi radialis brevis|Extensor digitorum|Extensor digiti minimi|.*extensor carpi ulnaris.*|Extensor carpi ulnaris|Supinator|Abductor pollicis longus|Extensor pollicis brevis|Extensor pollicis longus|Extensor indicis|Anconeus muscle)$/i,
		lumpuhNote: "M. triseps biasanya selamat (cabangnya keluar sebelum sulkus spiralis).", kebas: ["SRN", "PAC"],
		tanda: "Wrist drop: pergelangan & jari tidak bisa diekstensikan (menggantung); genggaman lemah karena pergelangan tidak bisa distabilkan dalam ekstensi.",
		tes: "Minta pasien mengangkat (ekstensi) pergelangan & jari melawan tahanan; periksa sensasi punggung sela jari 1–2 (zona otonom n. radialis).",
		sebab: "Fraktur 1/3 tengah humerus, tekanan lama di lengan atas (tertidur dengan lengan di sandaran kursi), kruk aksila (lesi lebih proksimal: triseps ikut lumpuh).",
		rig: "arm", pose: { hand: { flex: 62 }, p2: { flex: 32 }, p3: { flex: 32 }, p4: { flex: 30 }, p5: { flex: 28 }, i2: { flex: 18 }, i3: { flex: 18 }, i4: { flex: 18 }, i5: { flex: 18 }, m1: { flex: 12 } }, poseLabel: "Wrist drop" },
	{ id: "ulnar", label: "N. ulnaris — claw hand", icon: "🦅", region: "lengan", nerve: /^(Ulnar nerve)$/, site: "Siku di belakang epikondilus medial ('funny bone'), atau kanal Guyon di pergelangan",
		at: () => { const h = O("Humerus", AR); return h ? (extreme(h, [0.7, -0.7, -0.2]) ?? h.c) : null; },
		lumpuh: /flexor carpi ulnaris|^Flexor digitorum profundus$|Abductor digiti minimi of hand|Flexor digiti minimi of hand|Opponens digiti minimi|Palmar interossei|Dorsal interossei muscles of hand|Lumbrical muscles of hand|adductor pollicis|Deep head of flexor pollicis brevis|Palmaris brevis/i,
		lumpuhNote: "FDP & lumbrikal hanya separuh medial (jari 4–5) yang dipersarafi n. ulnaris.", kebas: ["ULN"],
		tanda: "Claw hand (ulnar claw): jari 4–5 hiperekstensi di MCP & fleksi di IP; atrofi hipotenar & interoseus (punggung tangan 'cekung'); tanda Froment positif; tanda Wartenberg (jari 5 abduksi).",
		tes: "Froment: jepit kertas antara ibu jari & telunjuk — ibu jari menekuk (FPL kompensasi m. adduktor polisis). Abduksi-adduksi jari melawan tahanan.",
		sebab: "Trauma/fraktur epikondilus medial, kompresi di terowongan kubiti (sering bertumpu siku), kista/kompresi di kanal Guyon.",
		rig: "arm", pose: { p4: { flex: -25 }, i4: { flex: 75 }, d4: { flex: 45 }, p5: { flex: -30 }, i5: { flex: 82 }, d5: { flex: 50 }, p2: { flex: 6 }, p3: { flex: 8 }, i2: { flex: 10 }, i3: { flex: 12 } }, poseLabel: "Claw hand (jari 4–5)" },
	{ id: "median", label: "N. medianus (siku) — tangan berkah", icon: "🙏", region: "lengan", nerve: /^(Median nerve|Anterior interosseous nerve of forearm)$/, site: "Siku / lengan bawah proksimal (fraktur suprakondiler, cedera siku)",
		at: () => { const h = O("Humerus", AR); return h ? (extreme(h, [0.3, -1, 0.3]) ?? h.c) : null; },
		lumpuh: /pronator teres|Flexor carpi radialis|Palmaris longus|flexor digitorum superficialis|^Flexor digitorum profundus$|Flexor pollicis longus|Pronator quadratus|Abductor pollicis brevis|Opponens pollicis|Superficial head of flexor pollicis brevis|Lumbrical muscles of hand/i,
		lumpuhNote: "FDP & lumbrikal hanya separuh lateral (jari 2–3).", kebas: ["MED"],
		tanda: "Tangan berkah (hand of benediction) SAAT MENGEPAL: jari 2–3 tetap lurus, jari 4–5 menekuk. Ape hand: atrofi tenar, ibu jari sejajar telapak (tidak bisa oposisi).",
		tes: "Minta mengepal; uji oposisi ibu jari (sentuh ujung kelingking); tanda 'OK' (n. interoseus anterior: tidak bisa membuat lingkaran).",
		sebab: "Fraktur suprakondiler humerus (anak), dislokasi siku, luka tusuk lengan bawah.",
		rig: "arm", pose: { p4: { flex: 85 }, i4: { flex: 95 }, d4: { flex: 60 }, p5: { flex: 88 }, i5: { flex: 98 }, d5: { flex: 62 }, p2: { flex: 10 }, i2: { flex: 12 }, p3: { flex: 15 }, i3: { flex: 20 }, m1: { abd: -12 } }, poseLabel: "Tangan berkah (mencoba mengepal)" },
	{ id: "cts", label: "N. medianus (pergelangan) — CTS", icon: "⌚", region: "lengan", nerve: /^(Median nerve)$/, site: "Terowongan karpal (di bawah retinakulum fleksor)",
		at: () => O("Flexor retinaculum of wrist", AR)?.c ?? O("Capitate bone", AR)?.c ?? null,
		lumpuh: /Abductor pollicis brevis|Opponens pollicis|Superficial head of flexor pollicis brevis|Lumbrical muscles of hand/i, lumpuhNote: "Otot lengan bawah normal — hanya otot tenar (LOAF: Lumbrikal 1–2, Oponens, Abduktor & Fleksor polisis brevis).",
		kebas: ["MED"], kebasNot: /^Palm$/,
		tanda: "Kesemutan/baal jari 1–3½ terutama malam hari; telapak tangan sendiri TIDAK baal (cabang kutaneus palmar lewat di atas retinakulum). Atrofi tenar pada kasus lanjut.",
		tes: "Tinel (ketuk pergelangan) & Phalen (fleksi pergelangan 60 detik) → parestesia jari 1–3½; konfirmasi dengan studi konduksi saraf.",
		sebab: "Pekerjaan berulang, kehamilan, hipotiroid, DM, artritis reumatoid, akromegali, amiloidosis.",
		rig: "arm", pose: { m1: { abd: -18 }, p1: { flex: -8 } }, poseLabel: "Ape hand (ibu jari sejajar telapak)" },
	{ id: "peroneal", label: "N. peroneus komunis — foot drop", icon: "🦶", region: "tungkai", nerve: /^(Common fibular nerve|Deep fibular nerve|Superficial fibular nerve)$/, site: "Leher fibula (di bawah lutut lateral)",
		at: () => { const f = O("Fibula", AR); return f ? (extreme(f, [-0.5, 1, 0]) ?? f.c) : null; },
		lumpuh: /^(Tibialis anterior muscle|Extensor hallucis longus|Extensor digitorum longus|Fibularis tertius muscle|Fibularis longus muscle|Fibularis brevis muscle|Extensor digitorum brevis|Extensor hallucis brevis)$/,
		lumpuhNote: "Inversi tetap ada (m. tibialis posterior — n. tibialis) — pembeda dari lesi radiks L5.", kebas: ["LSC", "SPN", "DPN"],
		tanda: "Foot drop: kaki tidak bisa dorsofleksi & eversi; jalan 'steppage' (lutut diangkat tinggi, ujung kaki menyeret).",
		tes: "Dorsofleksi & eversi melawan tahanan; sensasi punggung kaki & sela jari 1–2. Bandingkan dengan inversi (normal pada lesi peroneus, lemah pada radikulopati L5).",
		sebab: "Fraktur leher fibula, gips/pembalut terlalu ketat, duduk bersilang lama, cedera lutut lateral.",
		rig: "leg", pose: { foot: { flex: 32, twist: 8 }, t1: { flex: 12 }, t2: { flex: 15 }, t3: { flex: 15 }, t4: { flex: 15 }, t5: { flex: 15 } }, poseLabel: "Foot drop" },
	{ id: "thoracic", label: "N. torakalis longus — skapula bersayap", icon: "🪽", region: "bahu", nerve: /^(Long thoracic nerve)$/, site: "Dinding dada lateral (garis aksila tengah)",
		at: () => O("Long thoracic nerve", AR)?.c ?? null, lumpuh: /^Serratus anterior muscle$/, kebas: [],
		tanda: "Winged scapula: tepi medial skapula terangkat menjauhi dinding dada, makin jelas saat mendorong dinding; sulit mengangkat lengan di atas kepala.",
		tes: "Minta pasien mendorong dinding dengan kedua telapak — perhatikan skapula dari belakang.", sebab: "Mastektomi/diseksi aksila, pemasangan WSD terlalu posterior, beban berat di bahu (ransel).",
		rig: "scap", pose: { scap: { flex: 22 } }, poseLabel: "Skapula bersayap" },
	{ id: "erb", label: "Erb (C5–C6) — waiter's tip", icon: "🍽️", region: "lengan", nerve: /^(Superior trunk of brachial plexus|Suprascapular nerve|Musculocutaneous nerve|Axillary nerve)$/, site: "Trunkus superior pleksus brakialis (sudut leher-bahu teregang)",
		at: () => O("Superior trunk of brachial plexus", AR)?.c ?? null,
		lumpuh: /deltoid muscle|Supraspinatus muscle|Infraspinatus muscle|Teres minor muscle|biceps brachii|Brachialis muscle|Coracobrachialis muscle|Brachioradialis muscle|^Supinator$/i, kebas: [], derm: ["C5", "C6"],
		tanda: "Waiter's tip: lengan adduksi & rotasi interna, siku ekstensi, lengan bawah pronasi, pergelangan fleksi.",
		tes: "Abduksi bahu, rotasi eksterna, fleksi siku; refleks biseps menurun/hilang; sensasi C5–C6 (lengan & lengan bawah lateral, ibu jari).",
		sebab: "Distosia bahu saat persalinan, jatuh dari motor dengan kepala-bahu terdorong menjauh.",
		rig: "arm", pose: { hum: { twist: 55 }, fa: { twist: 75 }, hand: { flex: 32 }, p2: { flex: 25 }, p3: { flex: 25 }, p4: { flex: 25 }, p5: { flex: 25 } }, poseLabel: "Waiter's tip" },
	{ id: "klumpke", label: "Klumpke (C8–T1) — claw hand total", icon: "✊", region: "lengan", nerve: /^(Inferior trunk of brachial plexus|Ulnar nerve)$/, site: "Trunkus inferior pleksus brakialis",
		at: () => O("Inferior trunk of brachial plexus", AR)?.c ?? null,
		lumpuh: /Palmar interossei|Dorsal interossei muscles of hand|Lumbrical muscles of hand|Abductor pollicis brevis|Opponens pollicis|flexor pollicis brevis|adductor pollicis|Abductor digiti minimi of hand|Flexor digiti minimi of hand|Opponens digiti minimi|^Flexor digitorum profundus$|flexor digitorum superficialis/i,
		kebas: [], derm: ["C8", "T1"],
		tanda: "Claw hand seluruh jari (otot intrinsik tangan lumpuh); bisa disertai sindrom Horner (ptosis, miosis, anhidrosis) bila ramus T1 ikut cedera.",
		tes: "Kekuatan otot intrinsik (abduksi jari, genggam); sensasi sisi medial lengan bawah & tangan; periksa pupil & kelopak mata.",
		sebab: "Tarikan lengan ke atas (meraih saat jatuh, persalinan sungsang), tumor Pancoast di apeks paru, iga servikal.",
		rig: "arm", pose: { p2: { flex: -22 }, i2: { flex: 70 }, d2: { flex: 42 }, p3: { flex: -24 }, i3: { flex: 74 }, d3: { flex: 44 }, p4: { flex: -26 }, i4: { flex: 78 }, d4: { flex: 46 }, p5: { flex: -28 }, i5: { flex: 82 }, d5: { flex: 50 } }, poseLabel: "Claw hand total" },
	{ id: "axillary", label: "N. aksilaris — deltoid", icon: "🦾", region: "bahu", nerve: /^(Axillary nerve|Superior lateral brachial cutaneous nerve)$/, site: "Kolum chirurgicum humerus / dislokasi bahu anterior",
		at: () => { const h = O("Humerus", AR); return h ? (extreme(h, [-0.3, 1, -0.2]) ?? h.c) : null; },
		lumpuh: /deltoid muscle|^Teres minor muscle$/i, kebas: ["AXI"],
		tanda: "Bahu tampak datar (atrofi deltoid), abduksi 15–90° lemah; baal 'regimental badge' (kulit di atas deltoid).",
		tes: "Periksa sensasi regimental badge SEBELUM & SESUDAH reposisi dislokasi bahu; abduksi melawan tahanan.", sebab: "Dislokasi bahu anterior, fraktur kolum chirurgicum humerus, injeksi IM deltoid terlalu rendah/posterior." },
];
const LS = { id: "radial", pose: true, view: "both" as "both" | "otot" | "kulit", rig: null as Rig | null };
function curLesi() { return LESI.find((l) => l.id === LS.id) ?? LESI[0]; }
function showLesi(c: Ctx) {
	const L = curLesi();
	c.v.setPose(null); c.v.pins = []; c.v.lines = []; c.v.select(null);
	const lay = LS.view === "otot" ? ["1", "4", "7"] : LS.view === "kulit" ? ["9", "7"] : ["1", "4", "7", "9"];
	c.setLayers(lay); c.v.showAll(); c.v.setOpacity("9", LS.view === "both" ? 0.42 : 1);
	const nerves = objsBy(L.nerve, AR); c.v.setGlow(nerves, 0xfacc15);
	const mus = new Set(objects().filter((o) => o.sys === "4" && L.lumpuh.test(o.base) && (!o.side || o.side === AR)).map((o) => o.i));
	const sm = L.kebas.length || L.derm?.length ? skinMap() : null;
	const cutSet = new Set(L.kebas.map((k) => CUT_I(k)).filter((k) => k > 0)); const dSet = new Set((L.derm ?? []).map((d) => DERMS.indexOf(d)).filter((k) => k > 0));
	c.v.overlay = (sysId, arr, objs) => {
		if (sysId === "4" && mus.size) for (const o of objs) { if (!mus.has(o.i)) continue; for (let v = o.v0; v < o.v0 + o.vn; v++) { arr[v * 3] = 0.85; arr[v * 3 + 1] = 0.08; arr[v * 3 + 2] = 0.08; } }
		if (sysId === "9" && sm && sm.nv === arr.length / 3) for (const o of objs) {
			if (o.side && o.side !== AR) continue; if (L.kebasNot?.test(o.base)) continue;
			for (let v = o.v0; v < o.v0 + o.vn; v++) if (cutSet.has(sm.cut[v]) || dSet.has(sm.derm[v])) { arr[v * 3] = arr[v * 3] * 0.25 + 0.1; arr[v * 3 + 1] = arr[v * 3 + 1] * 0.25 + 0.42; arr[v * 3 + 2] = arr[v * 3 + 2] * 0.25 + 0.82; }
		}
	};
	c.v.recolor();
	const at = L.at(); if (at) c.v.pins = [{ c: at, text: "✖ Lesi", color: "#ef4444", big: true }];
	if (LS.pose && L.rig && L.pose) {
		const rig = L.rig === "arm" ? armRig(AR) : L.rig === "leg" ? legRig(AR) : scapRig(AR);
		if (rig) c.v.setPose(poseFn(rig, L.pose, flexToward(rig), abdToward(rig)));
	}
	const focusObjs = L.region === "tungkai" ? objsBy(/^(Tibia|Fibula|Talus|Calcaneus)$/, AR) : L.region === "bahu" ? objsBy(/^(Scapula|Humerus|Clavicle)$/, AR) : objsBy(/^(Radius|Ulna|Humerus|Capitate bone|Third metacarpal bone)$/, AR);
	if (focusObjs.length) {
		const ctr = focusObjs.reduce((a, o) => vadd(a, vmul(o.c, 1 / focusObjs.length)), [0, 0, 0] as V3);
		const view = L.id === "thoracic" ? "belakang" : L.id === "peroneal" || L.id === "radial" ? "kanan" : "depan";
		c.v.view(view, true, { c: ctr, r: L.region === "lengan" ? 0.3 : 0.26 });
	}
	c.redraw();
}
const LESIMODE: Mode = {
	id: "c:lesi", cat: "klinis", icon: "🖐️", label: "Simulator lesi saraf tepi", models: ["m", "f"],
	desc: "Wrist drop, claw hand, tangan berkah/ape hand, CTS, foot drop, skapula bersayap, Erb, Klumpke, aksilaris: saraf menyala, otot lumpuh merah, area kulit baal biru, dan postur khas (tangan/kaki menekuk sungguhan).",
	layers: ["1", "4", "7", "9"],
	enter: (c) => { c.v.labelOn = false; showLesi(c); },
	exit: (c) => { c.v.setPose(null); c.v.overlay = null; c.v.recolor(); c.v.setGlow([]); c.v.pins = []; c.v.setOpacity("9", 1); c.v.labelOn = true; },
	pick: (c, o) => { if (o) c.toast(nameOf(o)); },
	panel(c, el) {
		ph(el, "🖐️ Simulator lesi saraf tepi", "Pilih lesi — lihat saraf (kuning), otot lumpuh (merah), kulit baal (biru) & postur khasnya.");
		chips(el, LESI.map((l) => ({ id: l.id, label: l.label, icon: l.icon })), LS.id, (id) => { LS.id = id; showLesi(c); });
		const L = curLesi();
		const r = row(el);
		chips(r, [{ id: "both", label: "Kulit + otot" }, { id: "otot", label: "Otot & saraf" }, { id: "kulit", label: "Kulit (baal)" }], LS.view, (id) => { LS.view = id as typeof LS.view; showLesi(c); }, "is-mini");
		if (L.pose) { const b = btn(row(el), LS.pose ? `✋ Postur: ${L.poseLabel ?? "khas"} (aktif)` : `✋ Tampilkan postur: ${L.poseLabel ?? "khas"}`, () => { LS.pose = !LS.pose; showLesi(c); }, LS.pose); b.addClass("mp-58-wide"); }
		kv(el, [["Lokasi lesi", L.site], ["Tanda klinis", L.tanda], ["Cara memeriksa", L.tes], ["Penyebab tersering", L.sebab]]);
		sec(el, "Otot yang lumpuh");
		const mus = objects().filter((o) => o.sys === "4" && L.lumpuh.test(o.base) && (!o.side || o.side === AR));
		const ol = el.createDiv("mp-58-olist"); const seen = new Set<string>();
		for (const o of mus) { const n = nameOf(o.base); if (seen.has(n)) continue; seen.add(n); const b = ol.createEl("button", { cls: "mp-58-oi is-red", text: n }); b.onclick = () => { c.v.select(o); c.v.focus([o]); }; }
		if (L.lumpuhNote) note(el, L.lumpuhNote);
		if (L.kebas.length || L.derm?.length) { sec(el, "Area kulit baal"); legend(el, [["#1a6bd1", [...L.kebas.map((k) => CUTS[CUT_I(k)]?.n ?? k), ...(L.derm ?? []).map((d) => "dermatom " + d)].join(" · ")]]); }
		else note(el, "Lesi ini murni motorik — tidak ada area baal yang khas.");
		legend(el, [["#facc15", "saraf"], ["#d91414", "otot lumpuh"], ["#ef4444", "titik lesi"]]);
	},
};

export function registerKlinis58() { regMode(JARUM); regMode(LESIMODE); void hex; }
